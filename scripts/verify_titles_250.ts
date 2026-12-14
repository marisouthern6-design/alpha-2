import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';

// Polyfill localStorage before importing client/shared modules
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
  CARD_SLEEVES,
  DECK_BOXES,
  PROFILE_FRAMES,
  SHOWCASE_POSES,
  TITLE_BY_ID,
  TITLE_CATALOG,
  TITLE_TRACK_COLLECTIONS,
  TITLE_TREATMENTS,
} from '../src/data/titleCatalog';
import {
  ARM_ACCESSORIES,
  BACK_HAIRSTYLES,
  BACK_OPTIONS,
  BELT_STYLES,
  BOTTOM_STYLES,
  COSMETIC_UNLOCKS,
  DEFAULT_APPEARANCE,
  EAR_OPTIONS,
  EYEWEAR_OPTIONS,
  FACE_DETAILS,
  FRONT_HAIRSTYLES,
  GLOVE_STYLES,
  HEADGEAR_OPTIONS,
  JACKET_STYLES,
  LEG_ACCESSORIES,
  NECK_OPTIONS,
  SHOE_STYLES,
  TOP_STYLES,
  UNDERSHIRT_STYLES,
  UNIFORM_PRESETS,
  WRIST_OPTIONS,
  clothingItemKey,
} from '../src/data/appearance';
import { BOARD_THEMES } from '../src/data/duelBoards';
import { ONLINE_EMOTES, ONLINE_SCAVENGE_CACHES } from '../src/data/onlineWorldData';
import { STARTER_DECKS, TCG_CARDS, type DeckDefinition } from '../src/data/tcgCards';
import { MAPS } from '../src/data/maps';
import { isTileSolid } from '../src/engine/tilesetRenderer';
import { createNewSave } from '../src/systems/saveSystem';
import { evaluateAndGrantLocalTitles } from '../src/systems/titleSystem';
import { createDuelistServer } from '../server';

const VALID_HOLOGRAMS = new Set([
  'solid_vision_cyan',
  'obelisk_gold',
  'crimson_flare',
  'cyber_neon',
  'millennium_prism',
  'shadow_obsidian',
]);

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

function buildValidTestDecks(): { deck: DeckDefinition; collection: Record<string, number> } {
  const pool = TCG_CARDS.filter((c) => c.source !== 'Anime' && c.frame !== 'fusion').slice(0, 20);
  const mainDeck: string[] = [];
  const collection: Record<string, number> = {};
  for (const c of pool) {
    mainDeck.push(c.passcode, c.passcode);
    collection[c.passcode] = 4;
  }
  return {
    deck: {
      ...STARTER_DECKS[0],
      id: 'verify_titles_deck',
      name: 'Title Audit Deck',
      mainDeck,
      extraDeck: [],
    },
    collection,
  };
}

function findSpawn(mapId: keyof typeof MAPS) {
  const m = MAPS[mapId];
  for (let y = 1; y < m.height - 1; y++) {
    for (let x = 1; x < m.width - 1; x++) {
      if (!isTileSolid(m.tiles[y][x])) return { x, y };
    }
  }
  return { x: m.defaultSpawn.x, y: m.defaultSpawn.y };
}

function verifyStaticCatalogIntegrity() {
  console.log('\n1) Verifying 250+ Title Catalog, Reward Integrity & Progression Tracks...');
  assert.ok(TITLE_CATALOG.length >= 250, `Expected >= 250 titles, got ${TITLE_CATALOG.length}`);
  assert.equal(TITLE_TRACK_COLLECTIONS.length, 10, 'Expected 10 progression track collections');

  const ids = new Set<string>();
  const names = new Set<string>();
  const validCosmeticKeys = new Set<string>([
    ...FRONT_HAIRSTYLES.map((x) => clothingItemKey('frontHair', x.id)),
    ...BACK_HAIRSTYLES.map((x) => clothingItemKey('backHair', x.id)),
    ...FACE_DETAILS.map((x) => clothingItemKey('faceDetail', x.id)),
    ...UNDERSHIRT_STYLES.map((x) => clothingItemKey('undershirtStyle', x.id)),
    ...TOP_STYLES.map((x) => clothingItemKey('topStyle', x.id)),
    ...JACKET_STYLES.map((x) => clothingItemKey('jacketStyle', x.id)),
    ...BOTTOM_STYLES.map((x) => clothingItemKey('bottomStyle', x.id)),
    ...SHOE_STYLES.map((x) => clothingItemKey('shoeStyle', x.id)),
    ...GLOVE_STYLES.map((x) => clothingItemKey('gloveStyle', x.id)),
    ...BELT_STYLES.map((x) => clothingItemKey('beltStyle', x.id)),
    ...EYEWEAR_OPTIONS.map((x) => clothingItemKey('eyewear', x.id)),
    ...HEADGEAR_OPTIONS.map((x) => clothingItemKey('headgear', x.id)),
    ...NECK_OPTIONS.map((x) => clothingItemKey('neck', x.id)),
    ...WRIST_OPTIONS.map((x) => clothingItemKey('wrist', x.id)),
    ...EAR_OPTIONS.map((x) => clothingItemKey('ear', x.id)),
    ...BACK_OPTIONS.map((x) => clothingItemKey('back', x.id)),
    ...ARM_ACCESSORIES.map((x) => clothingItemKey('armAccessory', x.id)),
    ...LEG_ACCESSORIES.map((x) => clothingItemKey('legAccessory', x.id)),
    ...UNIFORM_PRESETS.map((x) => clothingItemKey('set', x.id)),
    ...COSMETIC_UNLOCKS.map((x) => x.id),
  ]);
  const validBoardIds = new Set<string>(BOARD_THEMES.map((b) => b.id));
  const validEmoteIds = new Set<string>(ONLINE_EMOTES.map((e) => e.id));

  let hiddenCount = 0;
  let seasonalCount = 0;

  for (const t of TITLE_CATALOG) {
    assert.ok(!ids.has(t.id), `Duplicate title ID: ${t.id}`);
    assert.ok(!names.has(t.name), `Duplicate title name: ${t.name}`);
    ids.add(t.id);
    names.add(t.name);

    assert.equal(t.supported, true, `Unsupported title found: ${t.id}`);
    assert.ok(t.target >= 1, `Invalid target on ${t.id}`);
    assert.ok(
      !/reach\s+level/i.test(t.requirementText),
      `Prohibited generic level requirement found on ${t.id}: ${t.requirementText}`
    );
    assert.ok(
      t.rewards.length > 0 || t.rewardDp > 0,
      `Title ${t.id} lacks an associated reward`
    );

    if (t.hidden) hiddenCount += 1;
    if (t.seasonal) seasonalCount += 1;

    for (const r of t.rewards) {
      assert.equal(r.competitiveAdvantage, false, `Pay-to-win reward flagged on ${t.id}`);
      if (r.kind === 'cosmetic') {
        assert.ok(validCosmeticKeys.has(r.key), `Invalid cosmetic key "${r.key}" on ${t.id}`);
      } else if (r.kind === 'board_theme') {
        assert.ok(validBoardIds.has(r.key as typeof BOARD_THEMES[number]['id']), `Invalid board_theme "${r.key}" on ${t.id}`);
      } else if (r.kind === 'card_sleeve') {
        assert.ok(Boolean(CARD_SLEEVES[r.key]), `Invalid card_sleeve "${r.key}" on ${t.id}`);
      } else if (r.kind === 'profile_frame') {
        assert.ok(Boolean(PROFILE_FRAMES[r.key]), `Invalid profile_frame "${r.key}" on ${t.id}`);
      } else if (r.kind === 'title_fx') {
        assert.ok(Boolean(TITLE_TREATMENTS[r.key]), `Invalid title_fx "${r.key}" on ${t.id}`);
      } else if (r.kind === 'deck_box') {
        assert.ok(Boolean(DECK_BOXES[r.key]), `Invalid deck_box "${r.key}" on ${t.id}`);
      } else if (r.kind === 'pose') {
        assert.ok(Boolean(SHOWCASE_POSES[r.key]), `Invalid pose "${r.key}" on ${t.id}`);
      } else if (r.kind === 'emote') {
        assert.ok(validEmoteIds.has(r.key), `Invalid emote "${r.key}" on ${t.id}`);
      } else if (r.kind === 'hologram') {
        assert.ok(VALID_HOLOGRAMS.has(r.key), `Invalid hologram "${r.key}" on ${t.id}`);
      }
    }
  }

  for (const tr of TITLE_TRACK_COLLECTIONS) {
    assert.ok(tr.requiredTitleIds.length >= 4, `Track ${tr.id} needs >= 4 titles`);
    for (const tid of tr.requiredTitleIds) {
      assert.ok(Boolean(TITLE_BY_ID[tid]), `Track ${tr.id} references unknown title ${tid}`);
    }
  }

  assert.ok(hiddenCount >= 8, `Expected >= 8 hidden titles, got ${hiddenCount}`);
  assert.ok(seasonalCount >= 4, `Expected >= 4 seasonal titles, got ${seasonalCount}`);
  assert.equal(ONLINE_SCAVENGE_CACHES.length, 25, 'Expected 25 scavenge caches');

  console.log(
    `   ✓ Verified ${TITLE_CATALOG.length} titles, ${TITLE_TRACK_COLLECTIONS.length} tracks, ${hiddenCount} hidden titles, ${seasonalCount} seasonal titles, 0 invalid rewards.`
  );
}

function verifyLocalEvaluationIdempotency() {
  console.log('\n2) Verifying Local Story/Endless Evaluation & Idempotent Rewards...');
  const save = createNewSave('AuditTester', DEFAULT_APPEARANCE, undefined, 'starter_hero');
  save.openedChests = [...(save.openedChests ?? []), 'chest_1', 'chest_2'];
  save.visitedMaps.push('slifer_district', 'ra_district', 'obelisk_district', 'beach_cove');
  save.merchantStats = {
    shopTxCount: 5,
    shopDpSpent: 1200,
    foilStampsApplied: 1,
    draftPacksOpened: 1,
    blackMarketTxCount: 0,
  };
  save.player.wins = 3;

  const first = evaluateAndGrantLocalTitles(save);
  assert.ok(first.nextSave, 'Expected updated SaveData');
  assert.ok(first.newlyUnlocked.length >= 1, 'Expected Story/Shared titles to unlock');
  assert.ok(
    first.newlyUnlocked.every((t) => t.scope !== 'online'),
    'Online-exclusive titles must NEVER evaluate/grant client-side'
  );
  const dpAfterFirst = first.nextSave.player.dp;

  // Running evaluation a second time must NOT duplicate unlocks or DP
  const second = evaluateAndGrantLocalTitles(first.nextSave);
  assert.equal(second.newlyUnlocked.length, 0, 'Re-running evaluation should unlock 0 duplicate titles');
  assert.equal(second.nextSave?.player.dp, dpAfterFirst, 'Re-running evaluation must not double-grant DP');
  console.log(`   ✓ Local evaluator granted ${first.newlyUnlocked.length} titles idempotently without client-side online spoofing.`);
}

async function verifyServerAuthoritativeE2E() {
  console.log('\n3) Verifying Live Server Scavenge Caches, Anti-Exploit P2P Trades, Authoritative Title Equip & Persistence...');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-titles-250-'));
  const { deck, collection } = buildValidTestDecks();
  const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
  const baseUrl = `http://127.0.0.1:${srv.port}`;
  const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;

  const clientA = new TestWsClient(wsUrl);
  const clientB = new TestWsClient(wsUrl);
  let clientA2: TestWsClient | null = null;

  try {
    await Promise.all([clientA.waitOpen(), clientB.waitOpen()]);

    const [authA, authB] = await Promise.all([
      fetch(`${baseUrl}/api/online/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: 'title_tester_a', name: 'TesterA', cardCollection: collection }),
      }).then((r) => r.json()) as Promise<{ ok: boolean; token: string }>,
      fetch(`${baseUrl}/api/online/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: 'title_tester_b', name: 'TesterB', cardCollection: collection }),
      }).then((r) => r.json()) as Promise<{ ok: boolean; token: string }>,
    ]);
    assert.equal(authA.ok, true);
    assert.equal(authB.ok, true);

    const plazaSpawn = findSpawn('academy_plaza');
    clientA.send({
      type: 'join',
      token: authA.token,
      playerId: 'title_tester_a',
      name: 'TesterA',
      deck,
      cardCollection: collection,
      mapId: 'academy_plaza',
      x: plazaSpawn.x,
      y: plazaSpawn.y,
      facing: 'down',
    });
    clientB.send({
      type: 'join',
      token: authB.token,
      playerId: 'title_tester_b',
      name: 'TesterB',
      deck,
      cardCollection: collection,
      mapId: 'academy_plaza',
      x: plazaSpawn.x,
      y: plazaSpawn.y,
      facing: 'down',
    });

    const [snapA, snapB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'world_snapshot', 'snapA'),
      clientB.waitFor((m) => m.type === 'world_snapshot', 'snapB'),
    ]);
    assert.equal((snapA.scavengeCaches as unknown[]).length, 25, 'world_snapshot should broadcast 25 scavenge caches');
    assert.ok(snapB.selfLedger, 'selfLedger present on join');

    // A) Scavenge wrong map blocked
    clientA.send({ type: 'scavenge_claim', cacheId: 'cache_harbor_crate' });
    const wrongZoneErr = await clientA.waitFor((m) => m.type === 'error', 'wrongZoneErr');
    assert.match(String(wrongZoneErr.message), /Travel to academy_harbor/i);

    // B) Scavenge current map cache succeeds
    clientA.send({ type: 'scavenge_claim', cacheId: 'cache_plaza_fountain' });
    const scavMsg = await clientA.waitFor((m) => m.type === 'scavenge_claimed', 'scavMsg');
    assert.equal(scavMsg.cacheId, 'cache_plaza_fountain');
    const ledgerAfterScav = scavMsg.updatedProfile as { scavengedCaches: string[]; onlineDp: number; acquiredTitles: Record<string, unknown> };
    assert.ok(ledgerAfterScav.scavengedCaches.includes('cache_plaza_fountain'));
    assert.ok(ledgerAfterScav.acquiredTitles.scavenger_finder, 'scavenger_finder unlocked on first scavenge');
    const dpAfterScav = ledgerAfterScav.onlineDp;

    // C) Duplicate scavenge blocked
    clientA.send({ type: 'scavenge_claim', cacheId: 'cache_plaza_fountain' });
    const dupScavErr = await clientA.waitFor((m) => m.type === 'error', 'dupScavErr');
    assert.match(String(dupScavErr.message), /already claimed/i);

    // D) Trade Anti-Exploit: empty zero-value trade rejected, then valid trade succeeds
    clientA.send({ type: 'trade_invite', targetId: 'title_tester_b' });
    const reqB = await clientB.waitFor((m) => m.type === 'trade_request', 'trade_request');
    const roomId = String(reqB.roomId);
    clientB.send({ type: 'trade_response', roomId, fromId: 'title_tester_a', accepted: true });
    await clientA.waitFor((m) => m.type === 'trade_opened', 'trade_opened A');

    // Empty offers locked & confirmed -> must reject with trade_error
    clientA.send({ type: 'trade_update', roomId, passcodes: [], dp: 0 });
    await clientA.waitFor((m) => m.type === 'trade_state', 'empty update A');
    clientB.send({ type: 'trade_update', roomId, passcodes: [], dp: 0 });
    await clientA.waitFor((m) => m.type === 'trade_state', 'empty update B');
    clientA.send({ type: 'trade_lock', roomId, locked: true });
    clientB.send({ type: 'trade_lock', roomId, locked: true });
    await clientA.waitFor((m) => {
      if (m.type !== 'trade_state') return false;
      const r = m.room as { offerA?: { locked?: boolean }; offerB?: { locked?: boolean } } | undefined;
      return Boolean(r?.offerA?.locked && r?.offerB?.locked);
    }, 'empty both locked');
    clientA.send({ type: 'trade_confirm', roomId });
    clientB.send({ type: 'trade_confirm', roomId });
    const emptyErr = await clientA.waitFor((m) => m.type === 'trade_error', 'emptyTradeErr');
    assert.match(String(emptyErr.message), /zero-value/i);
    // Drain any trailing trade_state from emptyErr unlock reset
    await clientA.waitFor(
      (m) => m.type === 'trade_state' && !(m.room as { offerA?: { confirmed?: boolean } })?.offerA?.confirmed,
      'empty reset trade_state'
    );

    // Legitimate card + DP trade -> unlocks merchant_handshake & updates partner metrics
    const tradeCard = deck.mainDeck[0];
    clientA.send({ type: 'trade_update', roomId, passcodes: [tradeCard], dp: 10 });
    await clientA.waitFor((m) => {
      if (m.type !== 'trade_state') return false;
      const r = m.room as { offerA?: { dp?: number; passcodes?: string[]; locked?: boolean } } | undefined;
      return Number(r?.offerA?.dp) === 10 && (r?.offerA?.passcodes?.length ?? 0) === 1 && !r?.offerA?.locked;
    }, 'valid update A');
    clientB.send({ type: 'trade_update', roomId, passcodes: [deck.mainDeck[2]], dp: 0 });
    await clientA.waitFor((m) => {
      if (m.type !== 'trade_state') return false;
      const r = m.room as {
        offerA?: { dp?: number; locked?: boolean };
        offerB?: { passcodes?: string[]; locked?: boolean };
      } | undefined;
      return (
        Number(r?.offerA?.dp) === 10 &&
        (r?.offerB?.passcodes?.length ?? 0) === 1 &&
        !r?.offerA?.locked &&
        !r?.offerB?.locked
      );
    }, 'valid update B');
    clientA.send({ type: 'trade_lock', roomId, locked: true });
    clientB.send({ type: 'trade_lock', roomId, locked: true });
    await clientA.waitFor((m) => {
      if (m.type !== 'trade_state') return false;
      const r = m.room as {
        offerA?: { dp?: number; locked?: boolean };
        offerB?: { passcodes?: string[]; locked?: boolean };
      } | undefined;
      return (
        Number(r?.offerA?.dp) === 10 &&
        (r?.offerB?.passcodes?.length ?? 0) === 1 &&
        Boolean(r?.offerA?.locked && r?.offerB?.locked)
      );
    }, 'valid both locked');
    clientA.send({ type: 'trade_confirm', roomId });
    clientB.send({ type: 'trade_confirm', roomId });

    const tradeDoneA = await clientA.waitFor((m) => m.type === 'trade_executed', 'tradeDoneA');
    const tradeDoneB = await clientB.waitFor((m) => m.type === 'trade_executed', 'tradeDoneB');
    const profA = tradeDoneA.updatedProfile as {
      p2pTradesCompleted: number;
      uniqueTradePartners: string[];
      cardsTradedCount: number;
      acquiredTitles: Record<string, unknown>;
      unlockedCosmetics: string[];
      onlineDp: number;
    };
    const profB = tradeDoneB.updatedProfile as { p2pTradesCompleted: number };
    assert.equal(profA.p2pTradesCompleted, 1);
    assert.equal(profB.p2pTradesCompleted, 1);
    assert.ok(profA.uniqueTradePartners.includes('title_tester_b'));
    assert.equal(profA.cardsTradedCount, 2);
    assert.ok(profA.acquiredTitles.merchant_handshake, 'First legitimate P2P trade unlocks merchant_handshake');
    assert.ok(profA.onlineDp >= dpAfterScav - 10, 'Merchant DP tracked cleanly');

    // E) Authoritative Title Equip Validation
    clientA.send({ type: 'title_equip', title: 'king_of_games_supreme' });
    const unownedTitleErr = await clientA.waitFor((m) => m.type === 'error', 'unownedTitleErr');
    assert.match(String(unownedTitleErr.message), /not unlocked/i);

    clientA.send({ type: 'title_equip', cardSleeve: 'champion_laurel' });
    const unownedSleeveErr = await clientA.waitFor((m) => m.type === 'error', 'unownedSleeveErr');
    assert.match(String(unownedSleeveErr.message), /not unlocked/i);

    // Valid equip of earned title
    clientA.send({ type: 'title_equip', title: 'merchant_handshake' });
    const loadoutOk = await clientA.waitFor((m) => m.type === 'title_loadout_updated', 'loadoutOk');
    const profEquipped = loadoutOk.updatedProfile as { title: string; onlineDp: number };
    assert.equal(profEquipped.title, 'Card Swapper');
    const dpBeforeReconnect = profEquipped.onlineDp;

    // F) Reconnect persistence & no double DP
    clientA.close();
    const authA2 = (await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ characterId: 'title_tester_a', name: 'TesterA', cardCollection: collection }),
    }).then((r) => r.json())) as { ok: boolean; token: string };
    clientA2 = new TestWsClient(wsUrl);
    await clientA2.waitOpen();
    clientA2.send({
      type: 'join',
      token: authA2.token,
      playerId: 'title_tester_a',
      name: 'TesterA',
      deck,
      cardCollection: collection,
      mapId: 'academy_plaza',
      x: plazaSpawn.x,
      y: plazaSpawn.y,
      facing: 'down',
    });
    const resnapA = await clientA2.waitFor((m) => m.type === 'world_snapshot', 'resnapA');
    const persisted = resnapA.selfLedger as {
      title: string;
      scavengedCaches: string[];
      p2pTradesCompleted: number;
      onlineDp: number;
      acquiredTitles: Record<string, { acquiredAt: string; rewardsGranted: boolean }>;
    };
    assert.equal(persisted.title, 'Card Swapper');
    assert.ok(persisted.scavengedCaches.includes('cache_plaza_fountain'));
    assert.equal(persisted.p2pTradesCompleted, 1);
    assert.equal(persisted.onlineDp, dpBeforeReconnect, 'Reconnect must not alter or double-grant DP');
    assert.equal(persisted.acquiredTitles.merchant_handshake?.rewardsGranted, true);

    console.log('   ✓ Server scavenge caches, anti-exploit trade validation, authoritative title_equip & reconnect persistence passed.');
  } finally {
    clientA.close();
    clientB.close();
    clientA2?.close();
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  verifyStaticCatalogIntegrity();
  verifyLocalEvaluationIdempotency();
  await verifyServerAuthoritativeE2E();
  console.log('\nALL SECTION 14 TITLE & REWARD SYSTEM CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
