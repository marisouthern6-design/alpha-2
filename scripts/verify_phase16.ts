import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';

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

import {
  ALL_MAIN_MISSIONS,
  ALL_SAGAS,
  CAMPAIGN_ENDINGS,
  CHARACTER_EPISODES,
  POSTGAME_CONTRACTS,
} from '../src/data/campaign';
import { MAPS } from '../src/data/maps';
import { NPCS } from '../src/data/npcs';
import { CARD_BY_PASSCODE, STARTER_DECKS, TCG_CARDS, type DeckDefinition } from '../src/data/tcgCards';
import { COMPETITIVE_DIVISIONS, CIRCUIT_EVENTS } from '../src/data/tournamentData';
import { ONLINE_RANK_TIERS } from '../src/data/onlineWorldData';
import { TITLE_BY_NAME, TITLE_CATALOG, TITLE_TRACK_COLLECTIONS } from '../src/data/titleCatalog';
import { DEFAULT_APPEARANCE } from '../src/data/appearance';
import { classifyCardFrame } from '../src/systems/cardFrameTheme';
import { getMaxCopiesAllowed, validateDeckDefinition } from '../src/systems/deckValidation';
import { createNewSave, migrateSave } from '../src/systems/saveSystem';
import {
  applyCampaignEnding,
  completeCharacterEpisode,
  completePostGameContract,
  completeStoryMission,
  resetStoryForNewGamePlus,
} from '../src/systems/storyMissionSystem';
import {
  buildRoguelikeShopInventory,
  ENDLESS_BOSS_CHALLENGES,
  generateRoguelikeRoutes,
  SPECIAL_CHALLENGES,
} from '../src/systems/endlessSystem';
import {
  ensureCanonicalFromExisting,
  loadOnlineProfile,
  syncStorySaveWithCanonical,
} from '../src/systems/canonicalCharacter';
import { loadEndlessRecords, updateEndlessRecords, type SavedRoguelikeRun } from '../src/systems/modeStorage';
import { evaluateAndGrantLocalTitles } from '../src/systems/titleSystem';
import {
  advancePhase,
  concedeDuel,
  createDuel,
  resolveCoinToss,
  runOpponentTurn,
  summonMonster,
} from '../src/engine/duelEngine';
import { applyDuelAction } from '../src/engine/duelActions';
import { isTileSolid } from '../src/engine/tilesetRenderer';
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

  constructor(url: string, headers?: Record<string, string>) {
    this.ws = new WebSocket(url, headers ? { headers } : undefined);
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
      const t = setTimeout(() => reject(new Error('WS open timeout')), 8000);
      this.ws.once('open', () => {
        clearTimeout(t);
        resolve();
      });
      this.ws.once('error', (err) => {
        clearTimeout(t);
        reject(err);
      });
    });
  }

  sendRaw(raw: string): void {
    this.ws.send(raw);
  }

  send(payload: Record<string, unknown>): void {
    this.ws.send(JSON.stringify(payload));
  }

  async waitFor(
    pred: (msg: Record<string, unknown>) => boolean,
    label: string,
    timeoutMs = 8000
  ): Promise<Record<string, unknown>> {
    const idx = this.inbox.findIndex(pred);
    if (idx >= 0) return this.inbox.splice(idx, 1)[0];
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const wIdx = this.waiters.findIndex((w) => w.resolve === resolve);
        if (wIdx >= 0) this.waiters.splice(wIdx, 1);
        reject(new Error(`Timeout waiting for ${label}; buffered=${this.inbox.map((m) => m.type).join(',')}`));
      }, timeoutMs);
      this.waiters.push({ pred, resolve, reject, timer });
    });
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

function verifyStoryCampaignAndNpcIntegrity() {
  console.log('\n1) Verifying 80-Mission Story Campaign, 30 Character Episodes, 3 Endings & NG+...');
  assert.equal(ALL_SAGAS.length, 11, 'Expected Prologue + 10 Sagas (11 saga entries)');
  assert.equal(ALL_MAIN_MISSIONS.length, 80, `Expected 80 main missions, got ${ALL_MAIN_MISSIONS.length}`);
  assert.equal(CHARACTER_EPISODES.length, 30, `Expected 30 character episodes, got ${CHARACTER_EPISODES.length}`);
  assert.equal(CAMPAIGN_ENDINGS.length, 3, 'Expected 3 campaign endings');
  assert.ok(POSTGAME_CONTRACTS.length >= 6, 'Expected post-game contracts');
  assert.ok(Object.keys(NPCS).length >= 112, `Expected >= 112 NPCs, got ${Object.keys(NPCS).length}`);
  assert.ok(Object.keys(MAPS).length >= 150, `Expected >= 150 maps, got ${Object.keys(MAPS).length}`);

  for (const m of ALL_MAIN_MISSIONS) {
    assert.ok(Boolean(MAPS[m.locationMapId]), `Mission ${m.id} references valid map ${m.locationMapId}`);
    if (m.rewardCards) {
      for (const code of Object.keys(m.rewardCards)) {
        assert.ok(Boolean(CARD_BY_PASSCODE[code]), `Mission ${m.id} references unknown card ${code}`);
      }
    }
  }
  for (const ep of CHARACTER_EPISODES) {
    assert.ok(Boolean(MAPS[ep.locationMapId]), `Episode ${ep.id} references valid map ${ep.locationMapId}`);
  }

  // Run full progression simulation across Story -> Ending -> Post-Game -> NG+
  let save = createNewSave('AlphaTester', DEFAULT_APPEARANCE, undefined, 'starter_hero');
  save.cardCollection['89631139'] = 2;
  const startCardsCount = Object.keys(save.cardCollection).length;
  for (const m of ALL_MAIN_MISSIONS) {
    if (m.id === 'saga10_08') {
      save = applyCampaignEnding(save, 'synthesis_reconciled').next;
    }
    const res = completeStoryMission(save, m.id, m.branchChoices?.[0]?.id);
    save = res.next;
  }
  assert.equal(save.story?.completedMissionIds?.length, 80, 'All 80 missions completed');
  assert.equal(save.story?.epilogueCleared, true, 'Epilogue cleared');
  assert.equal(save.story?.endingId, 'synthesis_reconciled', 'Chosen campaign ending persisted');
  assert.equal(save.story?.postGameUnlocked, true, 'Post-game unlocked');

  const epRes = completeCharacterEpisode(save, CHARACTER_EPISODES[0].id);
  save = epRes.next;
  assert.ok(save.story?.completedCharacterEpisodes?.includes(CHARACTER_EPISODES[0].id));

  const pgRes = completePostGameContract(save, POSTGAME_CONTRACTS[0].id);
  save = pgRes.next;
  assert.ok(save.story?.completedPostGameIds?.includes(POSTGAME_CONTRACTS[0].id));

  const dpBeforeNgPlus = save.player.dp;
  const ngPlus = resetStoryForNewGamePlus(save);
  assert.equal(ngPlus.story?.newGamePlusCount, 1, 'NG+ counter incremented');
  assert.equal(ngPlus.story?.completedMissionIds?.length, 0, 'Mission list reset for NG+');
  assert.equal(ngPlus.player.dp, dpBeforeNgPlus, 'NG+ preserves DP');
  assert.ok(Object.keys(ngPlus.cardCollection).length >= startCardsCount, 'NG+ preserves full card collection');
  console.log('   ✓ 80 missions, 30 episodes, 3 endings, post-game & NG+ verified cleanly.');
}

function verifyCardDatabaseFramesAndDuelEngine() {
  console.log('\n2) Verifying 3,239-Card Database, Frames, Competitive Rules, Endless & Duel Engine...');
  assert.equal(TCG_CARDS.length, 3239, `Expected 3239 cards, got ${TCG_CARDS.length}`);
  assert.ok(STARTER_DECKS.length >= 5, `Expected >= 5 starter decks, got ${STARTER_DECKS.length}`);

  for (const s of STARTER_DECKS) {
    assert.ok(s.mainDeck.length >= 40 && s.mainDeck.length <= 60, `Starter ${s.id} mainDeck valid size`);
  }

  // Check card frame classification across all frames
  const frames = new Set(TCG_CARDS.map((c) => classifyCardFrame(c).id));
  for (const expected of ['normal', 'effect', 'ritual', 'fusion', 'spell', 'trap'] as const) {
    assert.ok(frames.has(expected), `Frame classification covers ${expected}`);
  }

  // Competitive validator rejects anime-only cards
  const animeCard = TCG_CARDS.find((c) => c.source === 'Anime');
  if (animeCard) {
    const badDeck: DeckDefinition = {
      ...STARTER_DECKS[0],
      mainDeck: [animeCard.passcode, ...STARTER_DECKS[0].mainDeck.slice(1)],
    };
    const res = validateDeckDefinition(badDeck, 'competitive');
    assert.equal(res.valid, false, 'Competitive validator must reject Anime-only cards');
  }

  // Endless mode & Roguelike generation sanity
  const endlessRecords = loadEndlessRecords();
  const routes = generateRoguelikeRoutes(1, 'normal', endlessRecords);
  assert.ok(routes.length >= 2, 'Roguelike expedition generates routes');
  const mockRun: SavedRoguelikeRun = {
    id: 'p16_run',
    startedAt: new Date().toISOString(),
    difficulty: 'normal',
    lpMode: 8000,
    stage: 1,
    act: 1,
    bosses: 0,
    gold: 250,
    goldMultiplier: 1,
    bankableDp: 0,
    baseDeckName: STARTER_DECKS[0].name,
    runDeck: STARTER_DECKS[0],
    atkBonus: 0,
    bonusCards: 0,
    bonusLp: 0,
    reviveCharm: false,
    relicIds: [],
    routes,
    phase: 'SHOP',
    activeRoute: null,
    draftChoices: [],
    shopInventory: [],
    eventResult: null,
  };
  const rogueShop = buildRoguelikeShopInventory(mockRun);
  assert.ok(rogueShop.length >= 3, 'Roguelike shop generates inventory');
  assert.ok(ENDLESS_BOSS_CHALLENGES.length >= 4, 'Endless boss gauntlet populated');
  assert.ok(SPECIAL_CHALLENGES.length >= 4, 'Endless special challenges populated');

  // Duel engine: coin toss, summon, phase advance, AI turn, concede
  let duel = createDuel('Jaden', STARTER_DECKS[0], 'Chazz', STARTER_DECKS[1] ?? STARTER_DECKS[0], {
    startingLp: 8000,
    turnOrderMethod: 'coin',
  });
  duel = resolveCoinToss(duel, 'player', 'HEADS', 'HEADS');
  assert.equal(duel.turnOrder?.resolved, true, 'Coin toss resolves turn order');
  assert.equal(duel.activeSide, 'player', 'Matching coin call grants turn 1');

  const summonableIdx = duel.player.hand.findIndex((c) => {
    const meta = CARD_BY_PASSCODE[c.passcode];
    return meta?.category === 'monster' && (meta.level ?? 4) <= 4;
  });
  if (summonableIdx >= 0) {
    duel = summonMonster(duel, 'player', summonableIdx, 'ATK');
    assert.ok(duel.player.monsters.some((m) => m !== null), 'Normal Summon places monster on board');
  }

  const endPhaseRes = applyDuelAction(duel, 'player', { kind: 'advance_phase', target: 'EP' });
  assert.equal(endPhaseRes.ok, true);
  if (endPhaseRes.ok) {
    duel = runOpponentTurn(endPhaseRes.nextState);
  }
  assert.equal(duel.turn >= 2, true, 'AI turn executes and advances duel');

  duel = concedeDuel(duel, 'opponent');
  assert.equal(duel.winner, 'player', 'Concede resolves winner cleanly');
  console.log('   ✓ 3,239 cards, card frames, competitive banlist, Endless & Duel Engine verified.');
}

function verifySaveMigrationModeIsolationAndTitles() {
  console.log('\n3) Verifying Save Migration (including NaN Coords), Mode Isolation & Prestige Title Gates...');
  memStore.clear();

  // Corrupt/NaN coordinates in legacy save must safely recover to defaultSpawn without TypeError
  const base = createNewSave('MigTest', DEFAULT_APPEARANCE, undefined, 'starter_hero');
  const corruptSave = {
    ...base,
    schemaVersion: 1,
    position: { mapId: 'slifer_dorm_f2', x: Number.NaN, y: undefined as unknown as number, facing: 'down' as const },
  };
  const migrated = migrateSave(corruptSave as unknown as ReturnType<typeof createNewSave>);
  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.position.mapId, 'slifer_dorm_interior');
  assert.ok(Number.isFinite(migrated.position.x) && Number.isFinite(migrated.position.y), 'Migrated coordinates finite & valid');

  // Verify mode isolation
  memStore.set('ygo_duelist_unbound_auto_save', JSON.stringify(migrated));
  const canon = ensureCanonicalFromExisting();
  assert.ok(canon);
  updateEndlessRecords((r) => ({ ...r, survivalBestStage: 22 }));
  assert.equal(loadEndlessRecords().survivalBestStage, 22);
  assert.equal(loadOnlineProfile(canon).wins, 0, 'Endless update must not affect Online wins');
  const synced = syncStorySaveWithCanonical(migrated, 'from_canonical');
  assert.equal(synced.player.dp, migrated.player.dp, 'Story DP preserved during canonical sync');

  // Verify zero accidental prestige title collisions in static definitions
  for (const tier of ONLINE_RANK_TIERS) {
    assert.notEqual(tier.rewardTitle, 'King of Games', 'ONLINE_RANK_TIERS must not grant King of Games early');
  }
  for (const div of COMPETITIVE_DIVISIONS) {
    assert.notEqual(div.unlockTitle, 'King of Games', 'COMPETITIVE_DIVISIONS must not grant King of Games early');
  }
  for (const ev of CIRCUIT_EVENTS) {
    if (TITLE_BY_NAME[ev.rewardTitle]) {
      throw new Error(`Circuit event ${ev.id} rewardTitle "${ev.rewardTitle}" collides with Title Catalog entry!`);
    }
  }

  // Verify Title Vault & catalog integrity
  assert.equal(TITLE_CATALOG.length, 278, `Expected 278 titles, got ${TITLE_CATALOG.length}`);
  assert.equal(TITLE_TRACK_COLLECTIONS.length, 10, 'Expected 10 tracks');
  const evalLocal = evaluateAndGrantLocalTitles(migrated);
  assert.ok(evalLocal.nextSave);
  console.log('   ✓ Save migration, mode isolation & prestige title collision checks passed.');
}

async function verifyServerSecurityPrestigeAndReadiness() {
  console.log('\n4) Verifying Server Security, Origin Checks, Account Secrets, KOG Prestige Gate & Persistence...');
  const prevAllowed = process.env.ALLOWED_ORIGIN;
  process.env.ALLOWED_ORIGIN = 'https://alpha.example.com';

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-p16-srv-'));
  const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
  const baseUrl = `http://127.0.0.1:${srv.port}`;
  const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;

  const nonFusionPool = TCG_CARDS.filter(
    (c) => c.source !== 'Anime' && c.frame !== 'fusion' && getMaxCopiesAllowed(c.passcode, 'competitive') >= 2
  ).slice(0, 20);
  const mainDeck: string[] = [];
  const collection: Record<string, number> = {};
  for (const c of nonFusionPool) {
    mainDeck.push(c.passcode, c.passcode);
    collection[c.passcode] = 4;
  }
  const deck: DeckDefinition = {
    ...STARTER_DECKS[0],
    id: 'p16_comp_deck',
    name: 'Phase 16 Audit Deck',
    mainDeck,
    extraDeck: [],
  };

  try {
    // A) Health & Readiness
    const health = (await fetch(`${baseUrl}/api/health`).then((r) => r.json())) as { ok: boolean };
    assert.equal(health.ok, true);
    const readiness = (await fetch(`${baseUrl}/api/readiness`).then((r) => r.json())) as {
      ready: boolean;
      schemaVersion: number;
    };
    assert.equal(readiness.ready, true);
    assert.equal(readiness.schemaVersion, 2);

    // B) CORS / Origin checks
    const badOriginRes = await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example.net' },
      body: JSON.stringify({ characterId: 'evil_1', name: 'Evil' }),
    });
    assert.equal(badOriginRes.status, 403, 'Disallowed Origin rejected with 403');

    const badWsBlocked = await new Promise<boolean>((resolve) => {
      const wsBad = new WebSocket(wsUrl, { headers: { Origin: 'https://evil.example.net' } });
      wsBad.on('error', () => resolve(true));
      wsBad.on('unexpected-response', () => resolve(true));
      wsBad.on('open', () => {
        wsBad.close();
        resolve(false);
      });
    });
    assert.equal(badWsBlocked, true, 'Disallowed WS Origin rejected on upgrade');

    // C) AccountSecret Binding protects characterId from spoofing
    const secretA = 'p16_super_secret_key_alpha_001';
    const authA = (await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://alpha.example.com' },
      body: JSON.stringify({
        characterId: 'p16_player_a',
        accountSecret: secretA,
        name: 'JadenAlpha',
        cardCollection: collection,
      }),
    }).then((r) => r.json())) as { ok: boolean; token: string };
    assert.equal(authA.ok, true);

    const spoofRes = await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://alpha.example.com' },
      body: JSON.stringify({
        characterId: 'p16_player_a',
        accountSecret: 'wrong_secret_attempt_123456',
        name: 'Spoofer',
      }),
    });
    assert.equal(spoofRes.status, 403, 'Mismatched accountSecret rejected with 403');

    // D) Connect client A + malformed WS frame resilience + Prestige Gate enforcement
    const clientA = new TestWsClient(wsUrl, { Origin: 'https://alpha.example.com' });
    await clientA.waitOpen();
    clientA.sendRaw('{not-valid-json'); // Must not crash server

    const spawn = (() => {
      const m = MAPS.academy_plaza;
      for (let y = 1; y < m.height - 1; y++) {
        for (let x = 1; x < m.width - 1; x++) {
          if (!isTileSolid(m.tiles[y][x])) return { x, y };
        }
      }
      return { x: m.defaultSpawn.x, y: m.defaultSpawn.y };
    })();

    clientA.send({
      type: 'join',
      token: authA.token,
      playerId: 'p16_player_a',
      name: 'JadenAlpha',
      deck,
      cardCollection: collection,
      mapId: 'academy_plaza',
      x: spawn.x,
      y: spawn.y,
      facing: 'down',
    });
    const snapA = await clientA.waitFor((m) => m.type === 'world_snapshot', 'snapA');
    assert.equal(snapA.worldInstanceId, 1);

    // Try claiming diamond_legend (1500 RP) with 0 RP -> rejected
    clientA.send({ type: 'season_claim_tier', divisionId: 'diamond_legend' });
    const tierReject = await clientA.waitFor((m) => m.type === 'error', 'tierReject');
    assert.match(String(tierReject.message), /1500 RP/i);

    // Try equipping King of Games unearned -> rejected
    clientA.send({ type: 'title_equip', title: 'King of Games' });
    const kogReject = await clientA.waitFor((m) => m.type === 'error', 'kogReject');
    assert.match(String(kogReject.message), /not unlocked/i);

    // Duplicate session kick check: second client joins same playerId with valid secret
    const authA2 = (await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://alpha.example.com' },
      body: JSON.stringify({
        characterId: 'p16_player_a',
        accountSecret: secretA,
        name: 'JadenAlpha',
        cardCollection: collection,
      }),
    }).then((r) => r.json())) as { ok: boolean; token: string };
    assert.equal(authA2.ok, true);

    const clientA2 = new TestWsClient(wsUrl, { Origin: 'https://alpha.example.com' });
    await clientA2.waitOpen();
    const kickedPromise = new Promise<number>((resolve) => {
      clientA.ws.once('close', (code) => resolve(code));
    });
    clientA2.send({
      type: 'join',
      token: authA2.token,
      playerId: 'p16_player_a',
      name: 'JadenAlpha',
      deck,
      cardCollection: collection,
      mapId: 'academy_plaza',
      x: spawn.x,
      y: spawn.y,
      facing: 'down',
    });
    const kickCode = await kickedPromise;
    assert.equal(kickCode, 4002, 'Old duplicate session cleanly closed with 4002');
    const snapA2 = await clientA2.waitFor((m) => m.type === 'world_snapshot', 'snapA2');
    assert.ok(snapA2.selfLedger);

    clientA.close();
    clientA2.close();
    await srv.close();

    // Verify online_secrets.json exists and online_players.json never exposes secrets
    const secretsJson = await fs.readFile(path.join(tmpDir, 'online_secrets.json'), 'utf8');
    assert.ok(secretsJson.includes('p16_player_a'), 'Account secret hash persisted');
    const playersJson = await fs.readFile(path.join(tmpDir, 'online_players.json'), 'utf8');
    assert.equal(playersJson.includes(secretA), false, 'Plaintext account secret must never be persisted');
    console.log('   ✓ Server security, Origin enforcement, secret binding, duplicate kick & persistence passed.');
  } finally {
    if (prevAllowed === undefined) {
      delete process.env.ALLOWED_ORIGIN;
    } else {
      process.env.ALLOWED_ORIGIN = prevAllowed;
    }
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  verifyStoryCampaignAndNpcIntegrity();
  verifyCardDatabaseFramesAndDuelEngine();
  verifySaveMigrationModeIsolationAndTitles();
  await verifyServerSecurityPrestigeAndReadiness();
  console.log('\nALL PHASE 16 CLOSED ALPHA INTEGRATION CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
