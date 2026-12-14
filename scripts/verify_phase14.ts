import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { WebSocket } from 'ws';

// Polyfill localStorage before importing browser/shared modules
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

import { STARTER_DECKS, TCG_CARDS, type DeckDefinition } from '../src/data/tcgCards';
import { MAPS } from '../src/data/maps';
import { isTileSolid } from '../src/engine/tilesetRenderer';
import { classifyCardFrame } from '../src/systems/cardFrameTheme';
import { getMaxCopiesAllowed } from '../src/systems/deckValidation';
import {
  ONLINE_EXPLORATION_SPOTS,
  ONLINE_NPC_CHALLENGES,
  ONLINE_NPC_ROSTER,
  ONLINE_PLACEMENT_MATCHES,
} from '../src/data/onlineWorldData';
import { createDuelistServer } from '../server';

class TestWsClient {
  public ws: WebSocket;
  public inbox: Array<Record<string, unknown>> = [];
  public closed = false;
  public errors: string[] = [];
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
        if (this.inbox.length > 250) {
          this.inbox.splice(0, this.inbox.length - 250);
        }
      } catch {
        // ignore parse errors
      }
    });
    this.ws.on('error', (err) => this.errors.push(err.message));
    this.ws.on('close', () => {
      this.closed = true;
    });
  }

  async waitOpen(timeoutMs = 10_000): Promise<void> {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('WebSocket open timeout')), timeoutMs);
      this.ws.once('open', () => {
        clearTimeout(timer);
        resolve();
      });
      this.ws.once('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  send(payload: Record<string, unknown>): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  clearInbox(): void {
    this.inbox.length = 0;
  }

  async waitFor(
    pred: (msg: Record<string, unknown>) => boolean,
    label: string,
    timeoutMs = 8000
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
            `Timed out waiting for ${label}; buffered=[${this.inbox
              .slice(-10)
              .map((m) => (m.type === 'error' ? `error(${String(m.message ?? '')})` : String(m.type)))
              .join(',')}]`
          )
        );
      }, timeoutMs);
      this.waiters.push({ pred, resolve, reject, timer });
    });
  }

  async waitForType(type: string, timeoutMs = 8000): Promise<Record<string, unknown>> {
    return this.waitFor((m) => m.type === type, `type=${type}`, timeoutMs);
  }

  close(): void {
    for (const w of this.waiters) clearTimeout(w.timer);
    this.waiters = [];
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function buildTestDecks() {
  const nonFusionPool = TCG_CARDS.filter(
    (c) =>
      c.source !== 'Anime' &&
      c.frame !== 'fusion' &&
      c.frame !== 'synchro' &&
      c.frame !== 'xyz' &&
      c.frame !== 'link' &&
      c.passcode !== '24094653' &&
      c.passcode !== '37630732' &&
      !c.name.toLowerCase().includes('fusion') &&
      getMaxCopiesAllowed(c.passcode, 'competitive') >= 2
  ).slice(0, 20);
  const main40: string[] = [];
  for (const c of nonFusionPool) {
    if (main40.length >= 40) break;
    main40.push(c.passcode, c.passcode);
  }

  const nonFusionDeck: DeckDefinition = {
    ...STARTER_DECKS[0],
    id: 'verify_p14_nonfusion',
    name: 'Phase 14 Competitive Non-Fusion',
    mainDeck: main40,
    extraDeck: [],
  };

  // Fusion deck based on nonFusionDeck + Polymerization & Elemental HERO Flame Wingman
  const fusionMain = ['24094653', ...main40.slice(1)];
  const fusionDeck: DeckDefinition = {
    ...nonFusionDeck,
    id: 'verify_p14_fusion',
    name: 'Phase 14 Fusion Competitive',
    mainDeck: fusionMain,
    extraDeck: ['35809262'], // Elemental HERO Flame Wingman
  };

  const collection: Record<string, number> = {};
  for (const p of [...main40, ...fusionMain, '35809262']) {
    collection[p] = 3;
  }

  return { nonFusionDeck, fusionDeck, collection };
}

function findWalkableTileNear(mapId: keyof typeof MAPS, baseX: number, baseY: number): { x: number; y: number } {
  const m = MAPS[mapId];
  for (let dy = 0; dy <= 4; dy++) {
    for (let dx = 0; dx <= 4; dx++) {
      const tx = Math.min(m.width - 2, Math.max(1, baseX + dx));
      const ty = Math.min(m.height - 2, Math.max(1, baseY + dy));
      if (!isTileSolid(m.tiles[ty][tx])) return { x: tx, y: ty };
    }
  }
  return { x: m.defaultSpawn.x, y: m.defaultSpawn.y };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

function verifyAuthenticCardFrames() {
  console.log('\n1) Verifying Canonical Yu-Gi-Oh! Card Frame Classification...');
  assert.equal(classifyCardFrame({ category: 'monster', frame: 'normal' }).id, 'normal');
  assert.equal(classifyCardFrame({ category: 'monster', frame: 'effect' }).id, 'effect');
  assert.equal(classifyCardFrame({ category: 'monster', frame: 'ritual' }).id, 'ritual');
  assert.equal(classifyCardFrame({ category: 'monster', frame: 'fusion' }).isExtraDeck, true);
  assert.equal(classifyCardFrame({ category: 'monster', frame: 'synchro' }).id, 'synchro');
  const xyzTheme = classifyCardFrame({ category: 'monster', frame: 'xyz', rank: 4 });
  assert.equal(xyzTheme.id, 'xyz');
  assert.equal(xyzTheme.starAlign, 'left');
  assert.equal(classifyCardFrame({ category: 'monster', frame: 'link', linkRating: 2 }).id, 'link');
  assert.equal(classifyCardFrame({ category: 'spell', frame: 'spell' }).id, 'spell');
  assert.equal(classifyCardFrame({ category: 'trap', frame: 'trap' }).id, 'trap');
  const pend = classifyCardFrame({ category: 'monster', frame: 'effect', isPendulum: true, pendulumScale: 8 });
  assert.equal(pend.isPendulum, true);
  const div = classifyCardFrame({ category: 'monster', frame: 'effect', divineAttribute: true });
  assert.equal(div.isDivine, true);

  assert.equal(ONLINE_EXPLORATION_SPOTS.length, 16, '16 campus exploration discoveries registered');
  assert.equal(ONLINE_NPC_ROSTER.length, 18, '18-duelist tiered NPC roster registered');
  assert.equal(ONLINE_NPC_CHALLENGES.length, 6, '6 special NPC contracts registered');
  console.log('   ✓ All card frame themes (Normal/Effect/Ritual/Fusion/Synchro/Xyz/Link/Spell/Trap/Pendulum/Divine) verified.');
}

async function verifySchemaMigration() {
  console.log('\n2) Verifying Phase 12/13 -> Phase 14 Schema v2 Persistence Migration...');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-p14-mig-'));
  const { nonFusionDeck, collection } = buildTestDecks();
  try {
    // Write a legacy v1 world-state and v1 player ledger missing Phase 14 fields
    await fs.writeFile(
      path.join(tmpDir, 'online_state.json'),
      JSON.stringify({
        leaderboard: [
          {
            playerId: 'legacy_duelist_1',
            name: 'LegacyYugi',
            title: 'Legacy Champion',
            rank: 'Obelisk Blue',
            mmr: 1240,
            rp: 420,
            wins: 12,
            losses: 3,
            reputation: 90,
            undergroundRep: 20,
            undergroundWins: 1,
            seasonPoints: 150,
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        ],
        clubs: [
          {
            id: 'club_legacy_1',
            name: 'Legacy Fusion Guild',
            tag: 'LFG',
            emblem: '🔥',
            category: 'Fusion',
            description: 'Migrated club',
            leaderId: 'legacy_duelist_1',
            leaderName: 'LegacyYugi',
            members: [{ playerId: 'legacy_duelist_1', name: 'LegacyYugi', role: 'leader', joinedAt: '2026-12-01T00:00:00.000Z' }],
            chat: [],
            clubPoints: 250,
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      })
    );
    await fs.writeFile(
      path.join(tmpDir, 'online_players.json'),
      JSON.stringify({
        legacy_duelist_1: {
          playerId: 'legacy_duelist_1',
          name: 'LegacyYugi',
          title: 'Legacy Champion',
          titles: ['Academy Challenger'],
          rank: 'Obelisk Blue',
          division: 'Gold Division',
          mmr: 1240,
          rp: 420,
          wins: 12,
          losses: 3,
          rankedWins: 10,
          rankedLosses: 2,
          casualWins: 2,
          casualLosses: 1,
          tournamentsWon: 1,
          onlineDp: 1850,
          reputation: 90,
          honor: 10,
          undergroundRep: 20,
          undergroundWins: 1,
          cardCollection: collection,
          friends: [],
          blocked: [],
          privacy: { allowChallenges: true, allowTrades: true, showDeck: true, showMatchHistory: true },
          clubId: 'club_legacy_1',
          clubName: 'Legacy Fusion Guild',
          clubRole: 'leader',
          seasonId: 'season_1',
          seasonPoints: 150,
          seasonChallenges: {},
          achievements: [],
          discoveredSpots: ['spot_plaza_monument'],
          matchHistory: [],
          tournamentHistory: [],
          tradeHistory: [],
          lastMapId: 'academy_plaza',
        },
      })
    );

    const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
    try {
      const readiness = (await fetch(`http://127.0.0.1:${srv.port}/api/readiness`).then((r) =>
        r.json()
      )) as { ready: boolean; schemaVersion: number };
      assert.equal(readiness.ready, true);
      assert.equal(readiness.schemaVersion, 2);

      const auth = (await fetch(`http://127.0.0.1:${srv.port}/api/online/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: 'legacy_duelist_1', name: 'LegacyYugi', cardCollection: collection }),
      }).then((r) => r.json())) as { ok: boolean; token: string };
      assert.equal(auth.ok, true);

      const ws = new TestWsClient(`ws://127.0.0.1:${srv.port}/ws`);
      await ws.waitOpen();
      const spawn = findWalkableTileNear('academy_plaza', MAPS.academy_plaza.defaultSpawn.x, MAPS.academy_plaza.defaultSpawn.y);
      ws.send({
        type: 'join',
        token: auth.token,
        playerId: 'legacy_duelist_1',
        name: 'LegacyYugi',
        deck: nonFusionDeck,
        mapId: 'academy_plaza',
        x: spawn.x,
        y: spawn.y,
        facing: 'down',
      });
      const snap = await ws.waitForType('world_snapshot');
      const ledger = snap.selfLedger as Record<string, unknown>;
      assert.equal(ledger.onlineDp, 1850, 'Migrated DP preserved');
      assert.equal(ledger.wins, 12, 'Migrated wins preserved');
      assert.equal(typeof ledger.placementPlayed, 'number', 'Phase 14 placementPlayed initialized');
      assert.equal(typeof ledger.bestWinStreak, 'number', 'Phase 14 bestWinStreak initialized');
      assert.ok(Array.isArray(ledger.unlockedCosmetics), 'Phase 14 unlockedCosmetics initialized');
      assert.ok(Array.isArray(ledger.seasonTierClaims), 'Phase 14 seasonTierClaims initialized');
      const clubs = snap.clubs as Array<{ id: string; clubLevel?: number; challengeProgress?: unknown }>;
      const migratedClub = clubs.find((c) => c.id === 'club_legacy_1')!;
      assert.ok(migratedClub && (migratedClub.clubLevel ?? 0) >= 1, 'Migrated club gained clubLevel');
      ws.close();
    } finally {
      await srv.close();
    }
    console.log('   ✓ Legacy Phase 12/13 save data cleanly migrated to Schema v2 with zero data loss.');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function verifyPhase14Ecosystem() {
  console.log('\n3) Verifying Phase 14 Competitive Ecosystem, Bo3, Fusion Rush, Co-op Exploration, Clubs & Leaderboards...');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-p14-eco-'));
  const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
  const baseUrl = `http://127.0.0.1:${srv.port}`;
  const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;
  const { nonFusionDeck, fusionDeck, collection } = buildTestDecks();

  const authAndJoin = async (id: string, name: string, deck: DeckDefinition) => {
    const auth = (await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterId: id,
        name,
        title: 'Academy Challenger',
        cardCollection: collection,
        onlineDp: 1000,
        dormAffiliation: 'slifer',
      }),
    }).then((r) => r.json())) as { ok: boolean; token: string };
    assert.equal(auth.ok, true);
    const client = new TestWsClient(wsUrl);
    await client.waitOpen();
    const spawn = findWalkableTileNear('academy_plaza', MAPS.academy_plaza.defaultSpawn.x, MAPS.academy_plaza.defaultSpawn.y);
    client.send({
      type: 'join',
      token: auth.token,
      playerId: id,
      name,
      title: 'Academy Challenger',
      deck,
      mapId: 'academy_plaza',
      x: spawn.x,
      y: spawn.y,
      facing: 'down',
    });
    const snap = await client.waitForType('world_snapshot');
    return { client, snap, spawn, token: auth.token };
  };

  try {
    const alpha = await authAndJoin('p14_alpha', 'JadenP14', fusionDeck);
    const beta = await authAndJoin('p14_beta', 'ChazzP14', nonFusionDeck);
    const gamma = await authAndJoin('p14_gamma', 'ZaneP14', nonFusionDeck);

    // A. Fusion Rush 4000 ruleset validation (rejects non-Fusion deck, accepts Fusion deck)
    beta.client.send({
      type: 'private_duel_create',
      mode: '1v1',
      lpMode: 4000,
      format: 'casual',
      rulesetId: 'fusion_rush_4000',
      deck: nonFusionDeck,
    });
    const fusionReject = await beta.client.waitForType('error');
    assert.match(String(fusionReject.message), /Fusion/i, 'Non-fusion deck rejected by fusion_rush_4000');

    alpha.client.send({
      type: 'private_duel_create',
      mode: '1v1',
      lpMode: 4000,
      format: 'casual',
      rulesetId: 'fusion_rush_4000',
      deck: fusionDeck,
    });
    const privCreated = await alpha.client.waitForType('private_duel_created');
    assert.ok(privCreated.code, 'Fusion deck accepted for fusion_rush_4000 room');

    // B. Best-of-3 series match transition + 2-0 match completion
    alpha.client.send({
      type: 'private_duel_create',
      mode: '1v1',
      lpMode: 8000,
      format: 'competitive',
      rulesetId: 'best_of_three',
      deck: fusionDeck,
    });
    const bo3Room = await alpha.client.waitForType('private_duel_created');
    beta.client.send({
      type: 'private_duel_join',
      code: bo3Room.code,
      deck: nonFusionDeck,
    });
    const [bo3StartA, bo3StartB] = await Promise.all([
      alpha.client.waitForType('duel_started'),
      beta.client.waitForType('duel_started'),
    ]);
    assert.equal(bo3StartA.rulesetId, 'best_of_three');
    assert.equal(bo3StartA.seriesGame, 1);

    // Beta concedes Game 1 -> series_game_transition to Game 2 (1-0)
    beta.client.send({ type: 'duel_action', roomId: bo3StartB.roomId, command: { kind: 'concede' } });
    const [transA, transB] = await Promise.all([
      alpha.client.waitForType('series_game_transition'),
      beta.client.waitForType('series_game_transition'),
    ]);
    assert.equal(transA.nextGame, 2, 'Best-of-3 transitions to Game 2');
    assert.deepEqual(transB.seriesScore, { hostWins: 1, guestWins: 0 });

    // Beta concedes Game 2 -> duel_ended 2-0!
    beta.client.send({ type: 'duel_action', roomId: bo3StartB.roomId, command: { kind: 'concede' } });
    const [bo3EndA] = await Promise.all([
      alpha.client.waitForType('duel_ended'),
      beta.client.waitForType('duel_ended'),
    ]);
    assert.equal(bo3EndA.winnerId, 'p14_alpha');
    assert.deepEqual(bo3EndA.seriesScore, { hostWins: 2, guestWins: 0 });

    // C. Ranked Placement Calibration (5/5 matches) + Anti-Win-Trade Dampening + Season Tier Claim
    // Alpha already has 1 ranked win from the Bo3 above against Beta. Play 4 more ranked wins vs Gamma (and Beta)
    const runQuickRankedMatch = async (
      pWinner: typeof alpha,
      pLoser: typeof beta,
      loserDeck: DeckDefinition
    ) => {
      pWinner.client.send({
        type: 'duel_challenge',
        targetId: pLoser === beta ? 'p14_beta' : 'p14_gamma',
        mode: '1v1',
        lpMode: 8000,
        format: 'competitive',
        rulesetId: 'retro_competitive',
        deck: fusionDeck,
      });
      const inv = await pLoser.client.waitForType('duel_invite');
      pLoser.client.send({
        type: 'duel_response',
        roomId: inv.roomId,
        fromId: 'p14_alpha',
        fromDeck: fusionDeck,
        deck: loserDeck,
        mode: '1v1',
        lpMode: 8000,
        format: 'competitive',
        accepted: true,
      });
      const [, startLoser] = await Promise.all([
        pWinner.client.waitForType('duel_started'),
        pLoser.client.waitForType('duel_started'),
      ]);
      pLoser.client.send({ type: 'duel_action', roomId: startLoser.roomId, command: { kind: 'concede' } });
      const [endW] = await Promise.all([
        pWinner.client.waitForType('duel_ended'),
        pLoser.client.waitForType('duel_ended'),
      ]);
      return endW;
    };

    const m1 = await runQuickRankedMatch(alpha, gamma, nonFusionDeck); // placement 1/5 (vs gamma)
    const m2 = await runQuickRankedMatch(alpha, gamma, nonFusionDeck); // placement 2/5 (vs gamma)
    const m3 = await runQuickRankedMatch(alpha, gamma, nonFusionDeck); // placement 3/5 (vs gamma)
    const m4 = await runQuickRankedMatch(alpha, gamma, nonFusionDeck); // placement 4/5 (4th recent vs gamma -> win-trade dampened!)
    const m5 = await runQuickRankedMatch(alpha, beta, nonFusionDeck);  // placement 5/5 -> calibration bonus!

    assert.equal(m5.placementCompletedBonus, 110, '5/5 ranked placement awards +110 RP calibration bonus');
    const alphaLedgerAfter5 = m5.updatedProfile as {
      placementPlayed: number;
      currentWinStreak: number;
      bestWinStreak: number;
      rp: number;
      matchHistory: Array<{ mmrDelta: number }>;
    };
    assert.equal(alphaLedgerAfter5.placementPlayed, ONLINE_PLACEMENT_MATCHES);
    assert.equal(alphaLedgerAfter5.currentWinStreak, 6, '6-win streak tracked across Bo3 + 5 ranked');
    assert.equal(alphaLedgerAfter5.bestWinStreak, 6, 'Best win streak tracked');
    const normalDeltaVsGamma = (m1.updatedProfile as { matchHistory: Array<{ mmrDelta: number }> }).matchHistory[0].mmrDelta;
    const dampenedDeltaVsGamma = (m4.updatedProfile as { matchHistory: Array<{ mmrDelta: number }> }).matchHistory[0].mmrDelta;
    assert.ok(dampenedDeltaVsGamma < normalDeltaVsGamma, `Anti-win-trade dampened repeated matchup (${dampenedDeltaVsGamma} < ${normalDeltaVsGamma})`);
    void m2;
    void m3;

    // Claim Bronze Tier milestone
    alpha.client.send({ type: 'season_claim_tier', divisionId: 'bronze_beginner' });
    const tierClaim = await alpha.client.waitForType('season_tier_claimed');
    assert.equal(tierClaim.divisionId, 'bronze_beginner');

    // D. Co-op Exploration Spot (Alpha + Beta together on academy_plaza -> partyBonusDp!)
    alpha.client.send({ type: 'explore_claim', spotId: 'spot_plaza_monument' });
    const coopExplore = await alpha.client.waitForType('exploration_claimed');
    assert.ok(Number(coopExplore.partyBonusDp) > 0, 'Same-map co-op player grants exploration partyBonusDp');

    // Also unlock cosmetic from Obelisk Sea-Marble Pillar
    const obSpawn = findWalkableTileNear('obelisk_district', MAPS.obelisk_district.defaultSpawn.x, MAPS.obelisk_district.defaultSpawn.y);
    alpha.client.send({ type: 'move', mapId: 'obelisk_district', x: obSpawn.x, y: obSpawn.y, facing: 'down' });
    await alpha.client.waitForType('instance_sync');
    alpha.client.send({ type: 'explore_claim', spotId: 'spot_obelisk_plaza' });
    const obExplore = await alpha.client.waitForType('exploration_claimed');
    assert.equal(obExplore.rewardCosmetic, 'unlock_kaiser_scarf');

    // E. Club XP/Level & Weekly Club Challenge Claim (`club_ch_meetup` requires 6 club messages)
    alpha.client.clearInbox();
    alpha.client.send({
      type: 'club_create',
      name: 'Phase 14 Champions',
      tag: 'P14',
      emblem: '🏆',
      category: 'Competitive',
      description: 'Phase 14 verification club',
    });
    await alpha.client.waitFor(
      (m) =>
        m.type === 'clubs_sync' &&
        Array.isArray(m.clubs) &&
        m.clubs.some((c) => (c as { name?: string }).name === 'Phase 14 Champions'),
      'club_create clubs_sync'
    );
    for (let i = 1; i <= 6; i++) {
      alpha.client.send({ type: 'chat', channel: 'club', text: `Club rally ping #${i}` });
      await alpha.client.waitFor(
        (m) => m.type === 'chat_message' && (m.entry as { channel?: string } | undefined)?.channel === 'club',
        `club chat #${i}`
      );
    }
    alpha.client.send({ type: 'club_claim_challenge', challengeId: 'club_ch_meetup' });
    const clubClaim = await alpha.client.waitForType('club_challenge_claimed');
    assert.equal(clubClaim.challengeId, 'club_ch_meetup');
    assert.ok(Number(clubClaim.rewardClubXp) > 0, 'Club challenge awards Club XP');

    // F. Dorm Weekly Objective Claim (`dorm_obj_banner` requires 25 contrib pts — Alpha earned >25 from ranked duels)
    alpha.client.send({ type: 'dorm_weekly_claim', objectiveId: 'dorm_obj_banner' });
    const dormWeekly = await alpha.client.waitForType('dorm_weekly_claimed');
    assert.equal(dormWeekly.objectiveId, 'dorm_obj_banner');
    assert.equal(dormWeekly.rewardDormPts, 40);

    // G. 6-Category Leaderboards via HTTP & WS
    for (const cat of ['ranked', 'tournaments', 'streaks', 'dorms', 'clubs', 'events'] as const) {
      const httpRes = (await fetch(`${baseUrl}/api/online/leaderboard?category=${cat}`).then((r) =>
        r.json()
      )) as { category: string; entries: unknown[] };
      assert.equal(httpRes.category, cat);
      assert.ok(Array.isArray(httpRes.entries) && httpRes.entries.length > 0, `HTTP leaderboard ${cat} non-empty`);

      alpha.client.send({ type: 'leaderboard_query', category: cat });
      const wsLb = await alpha.client.waitFor((m) => m.type === 'leaderboard_data' && m.category === cat, `lb ${cat}`);
      assert.ok(Array.isArray(wsLb.entries) && (wsLb.entries as unknown[]).length > 0, `WS leaderboard ${cat} non-empty`);
    }

    alpha.client.close();
    beta.client.close();
    gamma.client.close();
    console.log('   ✓ Best-of-3, Fusion Rush 4000, 5/5 calibration + streaks + anti-win-trade, Co-op exploration, Club challenges, Dorm weeklies & 6-category leaderboards passed.');
  } finally {
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function runProgressiveLoadAndOverflowTests() {
  console.log('\n4) Running Progressive Load Tests (10 -> 25 -> 50 -> 75 -> 100 players + 101st Overflow)...');
  const { nonFusionDeck, collection } = buildTestDecks();
  const mapCycle: Array<keyof typeof MAPS> = ['academy_plaza', 'academy_harbor', 'duel_arena_interior', 'slifer_district'];

  const runTier = async (tierSize: number, keepOpen: boolean) => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `duelist-p14-load-${tierSize}-`));
    const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
    const baseUrl = `http://127.0.0.1:${srv.port}`;
    const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;
    const clients: Array<{ id: string; mapId: string; x: number; y: number; client: TestWsClient }> = [];
    try {
      const tJoin0 = performance.now();
      for (let offset = 0; offset < tierSize; offset += 25) {
        const batchEnd = Math.min(tierSize, offset + 25);
        const batch = Array.from({ length: batchEnd - offset }, (_, k) => offset + k);
        const auths = await Promise.all(
          batch.map(async (idx) => {
            const id = `p14_bot_${idx + 1}`;
            const name = `Bot14_${String(idx + 1).padStart(3, '0')}`;
            const res = (await fetch(`${baseUrl}/api/online/auth`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ characterId: id, name, cardCollection: collection }),
            }).then((r) => r.json())) as { ok: boolean; token: string };
            assert.equal(res.ok, true);
            return { idx, id, name, token: res.token };
          })
        );
        await Promise.all(
          auths.map(async ({ idx, id, name, token }) => {
            const mapId = mapCycle[idx % mapCycle.length];
            const spawn = findWalkableTileNear(mapId, MAPS[mapId].defaultSpawn.x, MAPS[mapId].defaultSpawn.y);
            const client = new TestWsClient(wsUrl);
            await client.waitOpen();
            client.send({
              type: 'join',
              token,
              playerId: id,
              name,
              deck: nonFusionDeck,
              mapId,
              x: spawn.x,
              y: spawn.y,
              facing: 'down',
            });
            const snap = await client.waitForType('world_snapshot', 12_000);
            assert.equal(snap.worldInstanceId, 1);
            clients.push({ id, mapId, x: spawn.x, y: spawn.y, client });
          })
        );
      }
      const joinMs = Math.round(performance.now() - tJoin0);
      for (const c of clients) c.client.clearInbox();

      const moveLatencies: number[] = [];
      await Promise.all(
        clients.map(async (entry, idx) => {
          const m = MAPS[entry.mapId as keyof typeof MAPS];
          const candX = Math.min(m.width - 2, Math.max(1, entry.x + (idx % 2 === 0 ? 1 : -1)));
          const nextX = !isTileSolid(m.tiles[entry.y][candX]) ? candX : entry.x;
          entry.x = nextX;
          const t0 = performance.now();
          entry.client.send({ type: 'move', mapId: entry.mapId, x: nextX, y: entry.y, facing: 'right', running: true });
          if (idx % Math.max(1, Math.floor(tierSize / 10)) === 0) {
            const peer = clients.find((p, pIdx) => pIdx !== idx && p.mapId === entry.mapId);
            if (peer) {
              await peer.client.waitFor((msg) => msg.type === 'player_moved' && msg.playerId === entry.id, `move ${entry.id}`, 8000);
              moveLatencies.push(performance.now() - t0);
            }
          }
        })
      );
      moveLatencies.sort((a, b) => a - b);
      const rssMb = Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1));
      const dropped = clients.filter((c) => c.client.closed || c.client.errors.length > 0).length;
      assert.equal(dropped, 0, `Zero dropped sockets at ${tierSize} players`);
      console.log(
        `   ✓ ${String(tierSize).padStart(3)} players | join=${joinMs}ms | move_p50=${percentile(moveLatencies, 0.5).toFixed(1)}ms | move_p95=${percentile(moveLatencies, 0.95).toFixed(1)}ms | rss=${rssMb}MB | dropped=${dropped}`
      );
      if (keepOpen) return { srv, tmpDir, clients };
      for (const c of clients) c.client.close();
      await srv.close();
      await fs.rm(tmpDir, { recursive: true, force: true });
      return null;
    } catch (err) {
      for (const c of clients) c.client.close();
      await srv.close().catch(() => undefined);
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
      throw err;
    }
  };

  for (const t of [10, 25, 50, 75] as const) {
    await runTier(t, false);
  }
  const open100 = (await runTier(100, true))!;
  const extraClients: TestWsClient[] = [];
  try {
    const baseUrl = `http://127.0.0.1:${open100.srv.port}`;
    const wsUrl = `ws://127.0.0.1:${open100.srv.port}/ws`;
    const auth101 = (await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ characterId: 'p14_overflow_101', name: 'Overflow101', cardCollection: collection }),
    }).then((r) => r.json())) as { ok: boolean; token: string };
    const c101 = new TestWsClient(wsUrl);
    extraClients.push(c101);
    await c101.waitOpen();
    const spawn = findWalkableTileNear('academy_plaza', MAPS.academy_plaza.defaultSpawn.x, MAPS.academy_plaza.defaultSpawn.y);
    c101.send({
      type: 'join',
      token: auth101.token,
      playerId: 'p14_overflow_101',
      name: 'Overflow101',
      deck: nonFusionDeck,
      mapId: 'academy_plaza',
      x: spawn.x,
      y: spawn.y,
      facing: 'down',
    });
    const snap101 = await c101.waitForType('world_snapshot', 10_000);
    assert.equal(snap101.worldInstanceId, 2, '101st player automatically routed to World #2');
    console.log('   ✓ 101st-player automatic World #2 overflow verified.');
  } finally {
    for (const c of extraClients) c.close();
    for (const c of open100.clients) c.client.close();
    await open100.srv.close().catch(() => undefined);
    await fs.rm(open100.tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  verifyAuthenticCardFrames();
  await verifySchemaMigration();
  await verifyPhase14Ecosystem();
  await runProgressiveLoadAndOverflowTests();
  console.log('\nALL PHASE 14 VERIFICATION SUITES PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
