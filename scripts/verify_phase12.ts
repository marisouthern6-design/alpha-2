import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';

// Polyfill localStorage before importing canonicalCharacter/modeStorage
const memStore = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStore.set(k, String(v));
    },
    removeItem: (k: string) => {
      memStore.delete(k);
    },
    clear: () => memStore.clear(),
  },
  configurable: true,
});

import { DEFAULT_APPEARANCE } from '../src/data/appearance';
import { STARTER_DECKS, TCG_CARDS, type DeckDefinition } from '../src/data/tcgCards';
import { TITLE_BY_ID, TITLE_TRACK_COLLECTIONS } from '../src/data/titleCatalog';
import { getMaxCopiesAllowed, validateDeckDefinition } from '../src/systems/deckValidation';
import { createDuel } from '../src/engine/duelEngine';
import { applyDuelAction, redactDuelStateForViewer } from '../src/engine/duelActions';
import {
  ensureCanonicalFromExisting,
  grantCanonicalCards,
  loadOnlineProfile,
  resolveCanonicalIdentityConflict,
  syncStorySaveWithCanonical,
  unlockCanonicalCosmetics,
} from '../src/systems/canonicalCharacter';
import { loadEndlessRecords, updateEndlessRecords } from '../src/systems/modeStorage';
import { createNewSave } from '../src/systems/saveSystem';
import { createDuelistServer } from '../server';

class TestWsClient {
  public ws: WebSocket;
  public inbox: Array<Record<string, unknown>> = [];
  private waiters: Array<{
    pred: (msg: Record<string, unknown>) => boolean;
    resolve: (msg: Record<string, unknown>) => void;
    reject: (err: Error) => void;
    timer: NodeJS.Timeout;
  }> = [];

  constructor(url: string) {
    this.ws = new WebSocket(url);
    this.ws.on('message', (buf) => {
      try {
        const msg = JSON.parse(buf.toString()) as Record<string, unknown>;
        for (let i = 0; i < this.waiters.length; i++) {
          const w = this.waiters[i];
          if (w.pred(msg)) {
            this.waiters.splice(i, 1);
            clearTimeout(w.timer);
            w.resolve(msg);
            return;
          }
        }
        this.inbox.push(msg);
      } catch {
        // ignore
      }
    });
  }

  async waitOpen(): Promise<void> {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise<void>((resolve, reject) => {
      this.ws.once('open', () => resolve());
      this.ws.once('error', (err) => reject(err));
    });
  }

  send(payload: Record<string, unknown>): void {
    this.ws.send(JSON.stringify(payload));
  }

  async waitFor(
    pred: (msg: Record<string, unknown>) => boolean,
    label: string,
    timeoutMs = 5000
  ): Promise<Record<string, unknown>> {
    const idx = this.inbox.findIndex(pred);
    if (idx >= 0) {
      return this.inbox.splice(idx, 1)[0];
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const wIdx = this.waiters.findIndex((x) => x.resolve === resolve);
        if (wIdx >= 0) this.waiters.splice(wIdx, 1);
        reject(
          new Error(
            `Timed out waiting for ${label}; buffered=[${this.inbox.map((m) => m.type).join(',')}]`
          )
        );
      }, timeoutMs);
      this.waiters.push({ pred, resolve, reject, timer });
    });
  }

  async waitForType(type: string, timeoutMs = 5000): Promise<Record<string, unknown>> {
    return this.waitFor((m) => m.type === type, `type=${type}`, timeoutMs);
  }

  close(): void {
    this.ws.close();
  }
}

async function runCanonicalAndEngineTests() {
  console.log('1) Testing Canonical Character Migration, Mode Isolation & Duel Engine Authority...');
  memStore.clear();

  const baseStory = createNewSave('YukiStory', { ...DEFAULT_APPEARANCE, hairColor: '#d97706' });
  const storySave = {
    ...baseStory,
    savedAt: '2026-12-01T12:00:00.000Z',
    player: {
      ...baseStory.player,
      dp: 1200,
      reputation: 45,
    },
    story: {
      ...baseStory.story!,
      chapter: 3,
    },
    relationships: { ...baseStory.relationships, jaden: 40 },
    cardCollection: { '70095154': 2, '44095762': 1 },
    ownedClothing: ['top:slifer_uniform'],
  };

  memStore.set('ygo_duelist_unbound_auto_save', JSON.stringify(storySave));
  memStore.set(
    'duelist_unbound_online_avatar_v1',
    JSON.stringify({
      playerId: 'duelist_legacy_77',
      name: 'YukiOnline',
      title: 'Bronze Ace',
      rank: 'Silver III',
      onlineDp: 950,
      wins: 6,
      losses: 2,
      reputation: 85,
      appearance: { ...DEFAULT_APPEARANCE, hairColor: '#2563eb' },
      cardCollection: { '70095154': 1, '89631139': 2 },
    })
  );

  const migrated = ensureCanonicalFromExisting();
  assert.ok(migrated, 'Migrated canonical character should exist');
  assert.ok(migrated.pendingIdentityConflict, 'Divergent legacy identities must trigger conflict resolution');
  assert.equal(migrated.cardCollection['70095154'], 2, 'Card merge must take max without duplicating (2, not 3)');
  assert.equal(migrated.cardCollection['89631139'], 2, 'Online card collection should merge into canonical binder');
  assert.ok(migrated.unlockedCosmetics.includes('top:slifer_uniform'));

  const resolved = resolveCanonicalIdentityConflict('online');
  assert.equal(resolved?.name, 'YukiOnline');
  assert.equal(resolved?.pendingIdentityConflict, null);

  // Sync back into Story Save while isolating Story progression
  const hydratedStory = syncStorySaveWithCanonical(storySave, 'from_canonical');
  assert.equal(hydratedStory.player.name, 'YukiOnline');
  assert.equal(hydratedStory.story?.chapter, 3, 'Story chapter must stay isolated');
  assert.equal(hydratedStory.relationships.jaden, 40, 'Story NPC bond must stay isolated');
  assert.equal(hydratedStory.player.dp, 1200, 'Story DP must stay isolated from Online DP');

  const onlineProf = loadOnlineProfile(resolved);
  assert.equal(onlineProf.onlineDp, 950, 'Online DP migrated separately');
  assert.equal(onlineProf.wins, 6, 'Online wins migrated separately');

  // Grant card + cosmetic canonically & verify Endless stays isolated
  unlockCanonicalCosmetics(['jacketStyle:gothic_tailcoat']);
  const afterGrant = grantCanonicalCards(['46986414']);
  assert.equal(afterGrant?.cardCollection['46986414'], 1);
  updateEndlessRecords((r) => ({ ...r, survivalBestStage: 14 }));
  assert.equal(loadEndlessRecords().survivalBestStage, 14);
  assert.equal(loadOnlineProfile().wins, 6, 'Endless survival updates must not mutate Online wins');

  // Authoritative duel action validation & redaction checks
  const d1 = STARTER_DECKS[0];
  const d2 = STARTER_DECKS[1] ?? STARTER_DECKS[0];
  const duel = createDuel('P1', d1, 'P2', d2, { startingLp: 8000, pvpHumanOpponent: true, turnOrderMethod: 'coin' });
  const badTurn = applyDuelAction(duel, 'opponent', { kind: 'advance_phase' });
  assert.equal(badTurn.ok, false, 'Must reject guest acting before coin toss / out of turn');

  const redactedForOpp = redactDuelStateForViewer(duel, 'opponent');
  assert.ok(
    redactedForOpp.player.hand.every((c) => c.passcode === 'HIDDEN_CARD'),
    'Opponent viewer must see HIDDEN_CARD for player hand'
  );
  assert.equal(redactedForOpp.opponent.hand.length, duel.opponent.hand.length);

  // Tag duel redaction hides partner hand/deck from active partner
  const tagDuel = createDuel('Host', d1, 'Boss', d2, {
    startingLp: 16000,
    pvpHumanOpponent: true,
    tagDuel: {
      enabled: true,
      sharedLpPool: 16000,
      partnerNames: ['Host', 'Guest'],
      activePartnerIdx: 0,
      partnerDeck: d2,
    },
  });
  const redactedForHostSeat = redactDuelStateForViewer(tagDuel, 'player', 0);
  assert.ok(
    redactedForHostSeat.tagState?.partnerHands[1].every((c) => c.passcode === 'HIDDEN_CARD'),
    'Tag seat 0 must not see seat 1 private partner hand'
  );
  assert.ok(
    redactedForHostSeat.tagState?.partnerDecks[1].every((p) => p === 'HIDDEN_CARD'),
    'Tag seat 0 must not see seat 1 private partner deck order'
  );
  console.log('   ✓ Canonical unification, mode isolation, and duel redaction passed.');
}

async function runMultiClientServerTests() {
  console.log('2) Starting Isolated Live Server & Real Concurrent Dual-Client Tests...');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-phase12-'));
  const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
  const baseUrl = `http://127.0.0.1:${srv.port}`;
  const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;

  try {
    // Unauthorized WS token check -> 4001
    const unauth = new TestWsClient(wsUrl);
    await unauth.waitOpen();
    const closePromise = new Promise<number>((resolve) => {
      unauth.ws.once('close', (code) => resolve(code));
    });
    unauth.send({ type: 'join', token: 'invalid.token', name: 'BadActor' });
    const closeCode = await closePromise;
    assert.equal(closeCode, 4001, 'Invalid token must close WebSocket with 4001');

    // Build 40-card competitive-legal deck for both players
    const legalPool = TCG_CARDS.filter(
      (c) => c.source !== 'Anime' && c.frame !== 'fusion' && getMaxCopiesAllowed(c.passcode, 'competitive') >= 2
    ).slice(0, 20);
    const main40: string[] = [];
    for (const c of legalPool) {
      if (main40.length >= 40) break;
      main40.push(c.passcode, c.passcode);
    }
    const competitiveDeck: DeckDefinition = {
      ...STARTER_DECKS[0],
      id: 'verify_comp_deck',
      name: 'Competitive Verification Deck',
      mainDeck: main40,
      extraDeck: [],
    };
    const compCheck = validateDeckDefinition(competitiveDeck, 'competitive');
    assert.equal(compCheck.valid, true, `Competitive deck valid: ${compCheck.errors.join(', ')}`);
    const collectionA: Record<string, number> = { '70095154': 2, '44095762': 1 };
    const collectionB: Record<string, number> = { '70095154': 1, '44095762': 2 };
    for (const p of [...competitiveDeck.mainDeck, ...competitiveDeck.extraDeck]) {
      collectionA[p] = Math.max(collectionA[p] ?? 0, 3);
      collectionB[p] = Math.max(collectionB[p] ?? 0, 3);
    }

    // Authenticate Client A & Client B via POST /api/online/auth
    const authResA = await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterId: 'duelist_alpha',
        name: 'JadenAlpha',
        title: 'Academy Challenger',
        cardCollection: collectionA,
        onlineDp: 1000,
      }),
    }).then((r) => r.json() as Promise<{ ok: boolean; token: string }>);
    assert.equal(authResA.ok, true);

    const authResB = await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterId: 'duelist_beta',
        name: 'ChazzBeta',
        title: 'Obelisk Prodigy',
        cardCollection: collectionB,
        onlineDp: 1000,
      }),
    }).then((r) => r.json() as Promise<{ ok: boolean; token: string }>);
    assert.equal(authResB.ok, true);

    const clientA = new TestWsClient(wsUrl);
    const clientB = new TestWsClient(wsUrl);
    await Promise.all([clientA.waitOpen(), clientB.waitOpen()]);

    clientA.send({
      type: 'join',
      token: authResA.token,
      playerId: 'duelist_alpha',
      name: 'JadenAlpha',
      title: 'Academy Challenger',
      deck: competitiveDeck,
      mapId: 'academy_plaza',
      x: 18,
      y: 16,
      facing: 'down',
    });
    const snapA = await clientA.waitForType('world_snapshot');
    assert.equal(snapA.mapId, 'academy_plaza');
    assert.ok(snapA.selfLedger, 'world_snapshot includes selfLedger');
    assert.ok(snapA.season, 'world_snapshot includes active season');

    clientB.send({
      type: 'join',
      token: authResB.token,
      playerId: 'duelist_beta',
      name: 'ChazzBeta',
      title: 'Obelisk Prodigy',
      deck: competitiveDeck,
      mapId: 'academy_plaza',
      x: 19,
      y: 16,
      facing: 'left',
    });
    const [snapB, joinedOnA] = await Promise.all([
      clientB.waitForType('world_snapshot'),
      clientA.waitFor((m) => m.type === 'player_joined' && (m.player as { playerId: string }).playerId === 'duelist_beta', 'player_joined B on A'),
    ]);
    assert.equal((snapB.players as unknown[]).length, 2, 'Both real players visible in same instance');
    assert.ok(joinedOnA);

    // Party Invite + Party Travel across Island Maps
    clientA.send({ type: 'party_invite', targetId: 'duelist_beta' });
    const partyInv = await clientB.waitForType('party_invite_received');
    clientB.send({ type: 'party_response', partyId: partyInv.partyId, accepted: true });
    await Promise.all([clientA.waitForType('party_state'), clientB.waitForType('party_state')]);

    clientA.send({ type: 'move', mapId: 'duel_arena_interior', x: 10, y: 12, facing: 'up', running: true });
    const [instSyncA, partyTravelB] = await Promise.all([
      clientA.waitForType('instance_sync'),
      clientB.waitForType('party_travel'),
    ]);
    assert.equal(instSyncA.mapId, 'duel_arena_interior');
    assert.equal(partyTravelB.mapId, 'duel_arena_interior', 'Party member follows Party Leader map warp');

    // Friends, Multi-Channel Chat, Privacy & Block/Report
    clientA.send({ type: 'friend_request', targetId: 'duelist_beta' });
    await clientB.waitForType('friend_request_received');
    clientB.send({ type: 'friend_response', fromId: 'duelist_alpha', accepted: true });
    const friendsA = await clientA.waitFor((m) => m.type === 'friends_sync' && (m.friends as unknown[]).length === 1, 'friends_sync A');
    assert.equal((friendsA.friends as Array<{ name: string }>)[0].name, 'ChazzBeta');

    clientA.send({ type: 'chat', channel: 'party', text: 'Party squad ready!' });
    const partyChatB = await clientB.waitFor((m) => m.type === 'chat_message' && (m.entry as { channel: string }).channel === 'party', 'party chat on B');
    assert.equal((partyChatB.entry as { text: string }).text, 'Party squad ready!');

    clientA.send({ type: 'privacy_update', privacy: { showDeck: false } });
    await clientA.waitForType('privacy_updated');
    clientB.send({ type: 'profile_view', targetId: 'duelist_alpha' });
    const profB = await clientB.waitForType('profile_data');
    assert.equal((profB.profile as { deckSummary: unknown }).deckSummary, null, 'showDeck=false hides deckSummary');

    // Block prevents whisper & unblock restores
    clientB.send({ type: 'player_block', targetId: 'duelist_alpha' });
    await clientB.waitFor((m) => m.type === 'friends_sync' && (m.blocked as string[]).includes('duelist_alpha'), 'block sync B');
    clientA.send({ type: 'chat', channel: 'whisper', recipientId: 'duelist_beta', text: 'Should be blocked' });
    const blockErr = await clientA.waitForType('error');
    assert.match(String(blockErr.message), /Cannot whisper/);
    clientB.send({ type: 'player_unblock', targetId: 'duelist_alpha' });
    await clientB.waitFor((m) => m.type === 'friends_sync' && (m.blocked as string[]).length === 0, 'unblock sync B');

    // Report persistence
    clientA.send({ type: 'player_report', targetId: 'duelist_beta', targetName: 'ChazzBeta', reason: 'Test report' });
    await clientA.waitForType('report_submitted');

    // Matchmaking + Accept Gate + Authoritative Duel + Coin Toss + Action Rejection + Elo/Season Update
    clientA.send({ type: 'matchmaking_join', queueMode: '1v1_ranked', format: 'competitive', deck: competitiveDeck });
    await clientA.waitForType('matchmaking_status');
    clientB.send({ type: 'matchmaking_join', queueMode: '1v1_ranked', format: 'competitive', deck: competitiveDeck });
    const [foundA, foundB] = await Promise.all([
      clientA.waitForType('matchmaking_found'),
      clientB.waitForType('matchmaking_found'),
    ]);
    clientA.send({ type: 'matchmaking_accept', proposalId: foundA.proposalId, accepted: true });
    clientB.send({ type: 'matchmaking_accept', proposalId: foundB.proposalId, accepted: true });

    const [startA, startB] = await Promise.all([
      clientA.waitForType('duel_started'),
      clientB.waitForType('duel_started'),
    ]);
    const roomId = String(startA.roomId);
    const guestSnapshot = startB.snapshot as { player: { hand: Array<{ passcode: string }> } };
    assert.ok(
      guestSnapshot.player.hand.every((c) => c.passcode === 'HIDDEN_CARD'),
      'Server must redact host hand from guest duel_started snapshot'
    );

    // Out-of-turn action before coin toss must be rejected by server
    clientB.send({ type: 'duel_action', roomId, command: { kind: 'advance_phase' } });
    const rejected = await clientB.waitForType('duel_action_rejected');
    assert.ok(rejected.reason, 'Out-of-turn action rejected with reason');

    // Host calls Coin Toss
    clientA.send({ type: 'duel_coin_toss', roomId, choice: 'HEADS' });
    await Promise.all([clientA.waitForType('duel_coin_result'), clientB.waitForType('duel_coin_result')]);

    // Guest concedes -> authoritative Elo, RP, DP & Season Progress
    clientB.send({ type: 'duel_action', roomId, command: { kind: 'concede' } });
    const [endA, endB] = await Promise.all([
      clientA.waitForType('duel_ended'),
      clientB.waitForType('duel_ended'),
    ]);
    assert.equal(endA.winnerId, 'duelist_alpha');
    assert.equal(endB.winnerId, 'duelist_alpha');
    const ledgerAfterWin = endA.updatedProfile as {
      wins: number;
      mmr: number;
      rp: number;
      seasonChallenges: Record<string, { progress: number }>;
    };
    assert.equal(ledgerAfterWin.wins, 1);
    assert.ok(ledgerAfterWin.mmr > 1000, 'Elo MMR increased for winner');
    assert.ok(ledgerAfterWin.rp > 0, 'RP increased for ranked winner');
    assert.equal(ledgerAfterWin.seasonChallenges.win_1_ranked.progress, 1);

    // Private Room Code Duel + Rematch
    clientA.send({ type: 'private_duel_create', mode: '1v1', lpMode: 8000, format: 'casual', deck: competitiveDeck });
    const privCreated = await clientA.waitForType('private_duel_created');
    clientB.send({ type: 'private_duel_join', code: privCreated.code, deck: competitiveDeck });
    const [privStartA] = await Promise.all([clientA.waitForType('duel_started'), clientB.waitForType('duel_started')]);
    clientB.send({ type: 'duel_action', roomId: privStartA.roomId, command: { kind: 'concede' } });
    await Promise.all([clientA.waitForType('duel_ended'), clientB.waitForType('duel_ended')]);

    // Rematch flow
    clientA.send({ type: 'duel_rematch_request', roomId: privStartA.roomId });
    const rematchReq = await clientB.waitForType('duel_rematch_offer');
    clientB.send({ type: 'duel_rematch_response', roomId: rematchReq.roomId, accepted: true });
    const [rmStartA] = await Promise.all([clientA.waitForType('duel_started'), clientB.waitForType('duel_started')]);
    clientB.send({ type: 'duel_action', roomId: rmStartA.roomId, command: { kind: 'concede' } });
    await Promise.all([clientA.waitForType('duel_ended'), clientB.waitForType('duel_ended')]);

    // Live-Match-Backed Tournament + Season Reward Claim
    clientA.send({ type: 'tournament_create', title: 'Verification GX Cup', format: 'single_elimination' });
    const tourList1 = await clientA.waitForType('online_tournaments_list');
    const tourId = (tourList1.tournaments as Array<{ id: string }>)[0].id;
    clientB.send({ type: 'tournament_join', tournamentId: tourId });
    await clientA.waitFor((m) => m.type === 'online_tournaments_list' && (m.tournaments as Array<{ participants: unknown[] }>)[0].participants.length === 2, 'tour join');
    clientA.send({ type: 'tournament_start', tournamentId: tourId });
    await clientA.waitFor((m) => m.type === 'online_tournaments_list' && (m.tournaments as Array<{ status: string }>)[0].status === 'in_progress', 'tour start');

    clientA.send({ type: 'tournament_launch_match', tournamentId: tourId, matchId: 'finals', deck: competitiveDeck });
    const [tourDuelA] = await Promise.all([clientA.waitForType('duel_started'), clientB.waitForType('duel_started')]);
    clientB.send({ type: 'duel_action', roomId: tourDuelA.roomId, command: { kind: 'concede' } });
    await Promise.all([
      clientA.waitForType('duel_ended'),
      clientB.waitForType('duel_ended'),
      clientA.waitFor((m) => m.type === 'online_tournaments_list' && (m.tournaments as Array<{ status: string; championName?: string }>)[0].championName === 'JadenAlpha', 'champion crowned'),
    ]);

    clientA.send({ type: 'season_claim_reward', challengeId: 'win_1_tournament' });
    const claimed = await clientA.waitForType('season_reward_claimed');
    assert.equal(claimed.rewardTitle, 'Circuit Striker');
    assert.equal(claimed.rewardCosmetic, 'obelisk_coat');

    // Atomic Server-Validated Card Trade
    clientA.send({ type: 'trade_invite', targetId: 'duelist_beta' });
    const tradeReq = await clientB.waitForType('trade_request');
    clientB.send({ type: 'trade_response', roomId: tradeReq.roomId, fromId: 'duelist_alpha', accepted: true });
    await Promise.all([clientA.waitForType('trade_opened'), clientB.waitForType('trade_opened')]);

    // Reject unowned card offer
    clientA.send({ type: 'trade_update', roomId: tradeReq.roomId, passcodes: ['06007213'], dp: 0 });
    await clientA.waitForType('trade_error');

    // Valid offer + 2-step lock + confirm
    clientA.send({ type: 'trade_update', roomId: tradeReq.roomId, passcodes: ['70095154'], dp: 50 });
    await Promise.all([clientA.waitForType('trade_state'), clientB.waitForType('trade_state')]);
    clientB.send({ type: 'trade_update', roomId: tradeReq.roomId, passcodes: ['44095762'], dp: 0 });
    await Promise.all([clientA.waitForType('trade_state'), clientB.waitForType('trade_state')]);

    clientA.send({ type: 'trade_lock', roomId: tradeReq.roomId, locked: true });
    await Promise.all([clientA.waitForType('trade_state'), clientB.waitForType('trade_state')]);
    clientB.send({ type: 'trade_lock', roomId: tradeReq.roomId, locked: true });
    await Promise.all([clientA.waitForType('trade_state'), clientB.waitForType('trade_state')]);

    clientA.send({ type: 'trade_confirm', roomId: tradeReq.roomId });
    await clientA.waitForType('trade_state');
    clientB.send({ type: 'trade_confirm', roomId: tradeReq.roomId });

    const [tradeExecA, tradeExecB] = await Promise.all([
      clientA.waitForType('trade_executed'),
      clientB.waitForType('trade_executed'),
    ]);
    assert.equal((tradeExecA.updatedCollection as Record<string, number>)['70095154'], 1);
    assert.equal((tradeExecA.updatedCollection as Record<string, number>)['44095762'], 2);
    assert.equal((tradeExecB.updatedCollection as Record<string, number>)['70095154'], 2);
    assert.equal((tradeExecB.updatedCollection as Record<string, number>)['44095762'], 1);
    assert.equal(tradeExecA.dpDelta, -50, 'Alpha sent 50 DP');
    assert.equal(tradeExecB.dpDelta, 50, 'Beta received 50 DP');
    const betaLedgerAfter = tradeExecB.updatedProfile as {
      acquiredTitles?: Record<string, unknown>;
      unlockedTitleTracks?: string[];
    } | undefined;
    const titleBonusDp = Object.keys(betaLedgerAfter?.acquiredTitles ?? {}).reduce(
      (sum, tid) => sum + (TITLE_BY_ID[tid]?.rewardDp ?? 0),
      0
    );
    const trackBonusDp = (betaLedgerAfter?.unlockedTitleTracks ?? []).reduce(
      (sum, trId) => sum + (TITLE_TRACK_COLLECTIONS.find((tr) => tr.id === trId)?.bonusDp ?? 0),
      0
    );
    assert.equal(
      tradeExecB.updatedDp,
      1000 + 4 * 70 + 50 + titleBonusDp + trackBonusDp,
      'Beta total DP reflects 4 duel rewards + 50 DP trade + earned title rewards'
    );

    clientA.close();
    clientB.close();
    console.log('   ✓ Real two-client WebSocket multiplayer, PvP, tournaments, season & atomic trading passed.');

    await srv.close();
    // Verify persisted files exist on disk before cleaning up temp dir
    const playersJson = JSON.parse(await fs.readFile(path.join(tmpDir, 'online_players.json'), 'utf8'));
    const stateJson = JSON.parse(await fs.readFile(path.join(tmpDir, 'online_state.json'), 'utf8'));
    assert.ok(
      (playersJson.duelist_alpha?.tournamentsWon ?? 0) >= 1,
      `Tournament win persisted on disk (got ${JSON.stringify({
        exists: Boolean(playersJson.duelist_alpha),
        wins: playersJson.duelist_alpha?.wins,
        mmr: playersJson.duelist_alpha?.mmr,
        onlineDp: playersJson.duelist_alpha?.onlineDp,
        tournamentsWon: playersJson.duelist_alpha?.tournamentsWon,
        matches: playersJson.duelist_alpha?.matchHistory?.length,
        trades: playersJson.duelist_alpha?.tradeHistory?.length,
        updatedAt: playersJson.duelist_alpha?.updatedAt,
      })})`
    );
    assert.ok(stateJson.reports.length >= 1, 'Moderation report persisted on disk');
    console.log('   ✓ Server JSON persistence verified.');
  } finally {
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true });
    console.log('   ✓ Temporary test storage cleaned up.');
  }
}

async function main() {
  await runCanonicalAndEngineTests();
  await runMultiClientServerTests();
  console.log('\nALL PHASE 12 VERIFICATION SUITES PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
