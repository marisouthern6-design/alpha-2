import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { WebSocket } from 'ws';

// Polyfill localStorage before importing browser/shared helpers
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
import { ONLINE_ACTIVITIES } from '../src/data/onlineWorldData';
import { getMaxCopiesAllowed } from '../src/systems/deckValidation';
import { createDuelistServer } from '../server';

class TestWsClient {
  public ws: WebSocket;
  public inbox: Array<Record<string, unknown>> = [];
  public messageCount = 0;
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
      this.messageCount += 1;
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
    this.ws.on('error', (err) => {
      this.errors.push(err.message);
    });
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
            `Timed out waiting for ${label}; buffered=[${this.inbox.slice(-12).map((m) => m.type).join(',')}]`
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

function buildTestDeck(): { deck: DeckDefinition; collection: Record<string, number> } {
  const legalPool = TCG_CARDS.filter(
    (c) => c.source !== 'Anime' && c.frame !== 'fusion' && getMaxCopiesAllowed(c.passcode, 'competitive') >= 2
  ).slice(0, 20);
  const main40: string[] = [];
  for (const c of legalPool) {
    if (main40.length >= 40) break;
    main40.push(c.passcode, c.passcode);
  }
  const deck: DeckDefinition = {
    ...STARTER_DECKS[0],
    id: 'verify_p13_deck',
    name: 'Phase 13 Verification Deck',
    mainDeck: main40,
    extraDeck: [],
  };
  const collection: Record<string, number> = {};
  for (const p of main40) collection[p] = 3;
  return { deck, collection };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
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

function findAdjacentWalkableAndSolid(
  mapId: keyof typeof MAPS
): { walkable: { x: number; y: number }; solid: { x: number; y: number } } | null {
  const m = MAPS[mapId];
  for (let y = 1; y < m.height - 1; y++) {
    for (let x = 1; x < m.width - 1; x++) {
      if (isTileSolid(m.tiles[y][x])) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const sx = x + dx;
        const sy = y + dy;
        if (isTileSolid(m.tiles[sy][sx])) {
          return { walkable: { x, y }, solid: { x: sx, y: sy } };
        }
      }
    }
  }
  return null;
}

interface TierResult {
  concurrency: number;
  joinDurationMs: number;
  burstDurationMs: number;
  moveAckP50Ms: number;
  moveAckP95Ms: number;
  localChatP95Ms: number;
  droppedSockets: number;
  heapMb: number;
  rssMb: number;
  cpuMs: number;
}

async function runProgressiveLoadTier(
  tierSize: number,
  keepOpenAfter: boolean
): Promise<{
  result: TierResult;
  srv?: Awaited<ReturnType<typeof createDuelistServer>>;
  tmpDir?: string;
  clients?: Array<{ id: string; name: string; mapId: string; x: number; y: number; client: TestWsClient; token: string }>;
}> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `duelist-load-${tierSize}-`));
  const srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
  const baseUrl = `http://127.0.0.1:${srv.port}`;
  const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;
  const { deck, collection } = buildTestDeck();
  const mapCycle: Array<keyof typeof MAPS> = [
    'academy_plaza',
    'academy_harbor',
    'duel_arena_interior',
    'slifer_district',
  ];

  const clients: Array<{
    id: string;
    name: string;
    mapId: string;
    x: number;
    y: number;
    client: TestWsClient;
    token: string;
  }> = [];

  try {
    const cpuStart = process.cpuUsage();
    const joinT0 = performance.now();

    // Authenticate and connect in controlled batches of 20 so local HTTP+WS handshake stays smooth
    for (let offset = 0; offset < tierSize; offset += 20) {
      const batchEnd = Math.min(tierSize, offset + 20);
      const batchIndices = Array.from({ length: batchEnd - offset }, (_, k) => offset + k);

      const authList = await Promise.all(
        batchIndices.map(async (idx) => {
          const id = `load_bot_${idx + 1}`;
          const name = `Bot${String(idx + 1).padStart(3, '0')}`;
          const authRes = (await fetch(`${baseUrl}/api/online/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              characterId: id,
              name,
              title: 'Circuit Tester',
              cardCollection: collection,
              onlineDp: 800,
              dormAffiliation: idx % 3 === 0 ? 'slifer' : idx % 3 === 1 ? 'ra' : 'obelisk',
            }),
          }).then((r) => r.json())) as { ok: boolean; token: string };
          assert.equal(authRes.ok, true, `Auth ok for ${id}`);
          return { idx, id, name, token: authRes.token };
        })
      );

      await Promise.all(
        authList.map(async ({ idx, id, name, token }) => {
          const mapId = mapCycle[idx % mapCycle.length];
          const spawn = findWalkableTileNear(mapId, MAPS[mapId].defaultSpawn.x, MAPS[mapId].defaultSpawn.y);
          const client = new TestWsClient(wsUrl);
          await client.waitOpen();
          client.send({
            type: 'join',
            token,
            playerId: id,
            name,
            title: 'Circuit Tester',
            deck,
            mapId,
            x: spawn.x,
            y: spawn.y,
            facing: 'down',
          });
          const snap = await client.waitForType('world_snapshot', 12_000);
          assert.equal(snap.worldInstanceId, 1, `${id} placed in World #1`);
          clients.push({ id, name, mapId, x: spawn.x, y: spawn.y, client, token });
        })
      );
    }

    const joinDurationMs = Math.round(performance.now() - joinT0);

    // Clear join backlog before measuring steady-state burst fanout
    for (const c of clients) c.client.clearInbox();

    const burstT0 = performance.now();
    const moveLatencies: number[] = [];

    // Every connected client performs 3 rapid movements + 1 emote across campus
    for (let step = 0; step < 3; step++) {
      await Promise.all(
        clients.map(async (entry, idx) => {
          const m = MAPS[entry.mapId as keyof typeof MAPS];
          const candX = Math.min(m.width - 2, Math.max(1, entry.x + ((idx + step) % 2 === 0 ? 1 : -1)));
          const candY = entry.y;
          const nextX = !isTileSolid(m.tiles[candY][candX]) ? candX : entry.x;
          entry.x = nextX;
          const tSend = performance.now();
          entry.client.send({
            type: 'move',
            mapId: entry.mapId,
            x: nextX,
            y: entry.y,
            facing: step % 2 === 0 ? 'right' : 'left',
            running: true,
          });
          // Measure peer delivery latency on representative watcher per map
          if (idx % Math.max(1, Math.floor(tierSize / 10)) === 0) {
            const peer = clients.find((p, pIdx) => pIdx !== idx && p.mapId === entry.mapId);
            if (peer) {
              await peer.client.waitFor(
                (msg) => msg.type === 'player_moved' && msg.playerId === entry.id,
                `move ack ${entry.id}`,
                8000
              );
              moveLatencies.push(performance.now() - tSend);
            }
          }
        })
      );
    }

    // Measure local chat fanout between peers on academy_plaza
    const chatLatencies: number[] = [];
    const plazaAll = clients.filter((c) => c.mapId === 'academy_plaza');
    const plazaReceiver = plazaAll[plazaAll.length - 1];
    const plazaSenders = plazaAll.slice(0, Math.min(5, Math.max(0, plazaAll.length - 1)));
    if (plazaReceiver && plazaSenders.length > 0) {
      for (const s of plazaSenders) {
        const tag = `load_ping_${s.id}_${Date.now()}`;
        const t0 = performance.now();
        s.client.send({ type: 'chat', channel: 'local', text: tag });
        await plazaReceiver.client.waitFor(
          (msg) =>
            msg.type === 'chat_message' &&
            (msg.entry as { text?: string })?.text === tag,
          `chat delivery ${tag}`,
          8000
        );
        chatLatencies.push(performance.now() - t0);
      }
    }

    // Sample emotes across 10 clients
    for (const c of clients.slice(0, Math.min(10, clients.length))) {
      c.client.send({ type: 'emote', emoteId: 'cheer' });
    }
    await new Promise((r) => setTimeout(r, 120));

    const burstDurationMs = Math.round(performance.now() - burstT0);
    const cpuDelta = process.cpuUsage(cpuStart);
    const mem = process.memoryUsage();
    const droppedSockets = clients.filter((c) => c.client.closed || c.client.errors.length > 0).length;

    moveLatencies.sort((a, b) => a - b);
    chatLatencies.sort((a, b) => a - b);

    const result: TierResult = {
      concurrency: tierSize,
      joinDurationMs,
      burstDurationMs,
      moveAckP50Ms: Number(percentile(moveLatencies, 0.5).toFixed(2)),
      moveAckP95Ms: Number(percentile(moveLatencies, 0.95).toFixed(2)),
      localChatP95Ms: Number(percentile(chatLatencies, 0.95).toFixed(2)),
      droppedSockets,
      heapMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
      rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      cpuMs: Math.round((cpuDelta.user + cpuDelta.system) / 1000),
    };

    assert.equal(droppedSockets, 0, `Tier ${tierSize} must have 0 dropped sockets`);

    if (keepOpenAfter) {
      return { result, srv, tmpDir, clients };
    }

    for (const c of clients) c.client.close();
    await srv.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
    return { result };
  } catch (err) {
    for (const c of clients) c.client.close();
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
    throw err;
  }
}

async function runOverflowInterestAndAntiSplitTests() {
  console.log('\n1) Running Progressive Concurrent Load Tests (10 -> 25 -> 50 -> 100 players)...');
  const results: TierResult[] = [];

  for (const tier of [10, 25, 50] as const) {
    const { result } = await runProgressiveLoadTier(tier, false);
    results.push(result);
    console.log(
      `   ✓ Tier ${tier}: join=${result.joinDurationMs}ms | burst=${result.burstDurationMs}ms | move p50=${result.moveAckP50Ms}ms p95=${result.moveAckP95Ms}ms | chat p95=${result.localChatP95Ms}ms | heap=${result.heapMb}MB rss=${result.rssMb}MB | dropped=${result.droppedSockets}`
    );
  }

  // Run 100-player tier and keep sockets open to test 101st-player overflow, interest filtering, and party anti-split!
  const tier100 = await runProgressiveLoadTier(100, true);
  results.push(tier100.result);
  console.log(
    `   ✓ Tier 100: join=${tier100.result.joinDurationMs}ms | burst=${tier100.result.burstDurationMs}ms | move p50=${tier100.result.moveAckP50Ms}ms p95=${tier100.result.moveAckP95Ms}ms | chat p95=${tier100.result.localChatP95Ms}ms | heap=${tier100.result.heapMb}MB rss=${tier100.result.rssMb}MB | dropped=${tier100.result.droppedSockets}`
  );

  const srv = tier100.srv!;
  const tmpDir = tier100.tmpDir!;
  const clients100 = tier100.clients!;
  const baseUrl = `http://127.0.0.1:${srv.port}`;
  const wsUrl = `ws://127.0.0.1:${srv.port}/ws`;
  const { deck, collection } = buildTestDeck();

  const extraClients: TestWsClient[] = [];
  try {
    console.log('\n2) Testing 101st-Player World #2 Overflow, Interest Filtering & Party Anti-Split Switching...');
    // Connect #101 -> must automatically overflow into World #2 while World #1 is 100/100 FULL
    const connectOverflowUser = async (id: string, name: string, mapId: keyof typeof MAPS) => {
      const auth = (await fetch(`${baseUrl}/api/online/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: id, name, title: 'Overflow Duelist', cardCollection: collection }),
      }).then((r) => r.json())) as { ok: boolean; token: string };
      assert.equal(auth.ok, true);
      const c = new TestWsClient(wsUrl);
      extraClients.push(c);
      await c.waitOpen();
      const spawn = findWalkableTileNear(mapId, MAPS[mapId].defaultSpawn.x, MAPS[mapId].defaultSpawn.y);
      c.send({
        type: 'join',
        token: auth.token,
        playerId: id,
        name,
        title: 'Overflow Duelist',
        deck,
        mapId,
        x: spawn.x,
        y: spawn.y,
        facing: 'down',
      });
      const snap = await c.waitForType('world_snapshot', 10_000);
      return { c, snap, spawn };
    };

    const user101 = await connectOverflowUser('overflow_101', 'YugiOverflow', 'academy_plaza');
    assert.equal(user101.snap.worldInstanceId, 2, '101st player must overflow into World #2');
    const shards = user101.snap.worldShards as Array<{ worldId: number; playerCount: number; capacity: number; statusLabel: string }>;
    const w1 = shards.find((s) => s.worldId === 1);
    assert.equal(w1?.playerCount, 100);
    assert.equal(w1?.statusLabel, 'FULL');

    const user102 = await connectOverflowUser('overflow_102', 'JoeyOverflow', 'academy_plaza');
    assert.equal(user102.snap.worldInstanceId, 2, '102nd player also placed in World #2');

    // Interest Filtering check: harbor move in World #1 does NOT leak to plaza in World #1 or plaza in World #2
    const harborWatcher = clients100.find((c) => c.mapId === 'academy_harbor')!;
    const harborMover = clients100.find((c) => c.mapId === 'academy_harbor' && c.id !== harborWatcher.id)!;
    const plazaWatcher = clients100.find((c) => c.mapId === 'academy_plaza')!;
    harborWatcher.client.clearInbox();
    plazaWatcher.client.clearInbox();
    user101.c.clearInbox();

    const nextHarborX = harborMover.x + 1;
    harborMover.client.send({
      type: 'move',
      mapId: 'academy_harbor',
      x: nextHarborX,
      y: harborMover.y,
      facing: 'right',
      running: false,
    });
    await harborWatcher.client.waitFor(
      (m) => m.type === 'player_moved' && m.playerId === harborMover.id,
      'same-map harbor move received'
    );
    await new Promise((r) => setTimeout(r, 150));
    assert.equal(
      plazaWatcher.client.inbox.some((m) => m.type === 'player_moved' && m.playerId === harborMover.id),
      false,
      'Movement in academy_harbor must not leak to academy_plaza'
    );
    assert.equal(
      user101.c.inbox.some((m) => m.type === 'player_moved' && m.playerId === harborMover.id),
      false,
      'Movement in World #1 must not leak to World #2'
    );

    // Party-Aware Anti-Split Shard Switch
    user101.c.send({ type: 'party_invite', targetId: 'overflow_102' });
    const pInv = await user102.c.waitForType('party_invite_received');
    user102.c.send({ type: 'party_response', partyId: pInv.partyId, accepted: true });
    await Promise.all([user101.c.waitForType('party_state'), user102.c.waitForType('party_state')]);

    // Disconnect 1 player from World #1 -> World #1 is now 99/100 (enough for 1 solo, NOT enough for party of 2!)
    clients100.pop()!.client.close();
    await new Promise((r) => setTimeout(r, 200));

    user101.c.send({
      type: 'instance_switch',
      worldInstanceId: 1,
      mapId: 'academy_plaza',
      x: user101.spawn.x,
      y: user101.spawn.y,
      facing: 'down',
    });
    const antiSplitErr = await user101.c.waitForType('error');
    assert.match(String(antiSplitErr.message), /cannot fit your party of 2/i);

    // Non-leader also blocked from switching shard without leaving party
    user102.c.send({
      type: 'instance_switch',
      worldInstanceId: 1,
      mapId: 'academy_plaza',
      x: user102.spawn.x,
      y: user102.spawn.y,
      facing: 'down',
    });
    const nonLeaderErr = await user102.c.waitForType('error');
    assert.match(String(nonLeaderErr.message), /Party Leader/i);

    // Free 1 more slot -> World #1 is 98/100; party of 2 now moves atomically into World #1
    clients100.pop()!.client.close();
    await new Promise((r) => setTimeout(r, 200));

    user101.c.send({
      type: 'instance_switch',
      worldInstanceId: 1,
      mapId: 'academy_plaza',
      x: user101.spawn.x,
      y: user101.spawn.y,
      facing: 'down',
    });
    const [sync101, travel102] = await Promise.all([
      user101.c.waitForType('instance_sync'),
      user102.c.waitForType('party_travel'),
    ]);
    assert.equal(sync101.worldInstanceId, 1, 'Party Leader moved to World #1');
    assert.equal(travel102.worldInstanceId, 1, 'Party Member moved together to World #1 without splitting');

    console.log('   ✓ 101st-player overflow, map+shard interest filtering, and party anti-split shard switch passed.');
    return results;
  } finally {
    for (const c of extraClients) c.close();
    for (const c of clients100) c.client.close();
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function runPhase13FunctionalAndPersistenceTests() {
  console.log('\n3) Running Phase 13 Living World, NPC Duel, Clubs, Events, Dorms, Round-Robin & Privacy Tests...');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-p13-func-'));
  let srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
  const { deck, collection } = buildTestDeck();

  const authAndJoin = async (
    baseUrl: string,
    wsUrl: string,
    id: string,
    name: string,
    dormAffiliation: 'slifer' | 'ra' | 'obelisk' = 'slifer'
  ) => {
    const auth = (await fetch(`${baseUrl}/api/online/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterId: id,
        name,
        title: 'Academy Challenger',
        cardCollection: collection,
        onlineDp: 1000,
        dormAffiliation,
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
    let baseUrl = `http://127.0.0.1:${srv.port}`;
    let wsUrl = `ws://127.0.0.1:${srv.port}/ws`;

    const alpha = await authAndJoin(baseUrl, wsUrl, 'p13_alpha', 'JadenP13', 'slifer');
    const beta = await authAndJoin(baseUrl, wsUrl, 'p13_beta', 'AlexisP13', 'obelisk');
    const gamma = await authAndJoin(baseUrl, wsUrl, 'p13_gamma', 'BastionP13', 'ra');

    assert.ok(alpha.snap.academicClock, 'world_snapshot includes live academicClock');
    assert.ok(Array.isArray(alpha.snap.clubs), 'world_snapshot includes clubs');
    assert.ok(Array.isArray(alpha.snap.worldEvents), 'world_snapshot includes worldEvents');
    assert.ok(alpha.snap.dormCompetition, 'world_snapshot includes dormCompetition');
    assert.ok(alpha.snap.activities, 'world_snapshot includes activities');

    // A. Server Movement Sanity Guard (Teleport & Solid Wall)
    alpha.client.send({
      type: 'move',
      mapId: 'academy_plaza',
      x: Math.min(MAPS.academy_plaza.width - 1, alpha.spawn.x + 25),
      y: alpha.spawn.y,
      facing: 'right',
    });
    const snapBack = await alpha.client.waitFor(
      (m) => m.type === 'player_moved' && m.playerId === 'p13_alpha',
      'teleport snapback'
    );
    assert.equal(snapBack.x, alpha.spawn.x, 'Server rejects intra-map teleport jump');

    const wallPair = findAdjacentWalkableAndSolid('duel_arena_interior');
    assert.ok(wallPair, 'Found adjacent walkable+solid pair in duel_arena_interior');
    alpha.client.send({
      type: 'move',
      mapId: 'duel_arena_interior',
      x: wallPair.walkable.x,
      y: wallPair.walkable.y,
      facing: 'up',
    });
    beta.client.send({
      type: 'move',
      mapId: 'duel_arena_interior',
      x: wallPair.walkable.x,
      y: wallPair.walkable.y,
      facing: 'down',
    });
    await Promise.all([alpha.client.waitForType('instance_sync'), beta.client.waitForType('instance_sync')]);
    beta.client.clearInbox();

    alpha.client.send({
      type: 'move',
      mapId: 'duel_arena_interior',
      x: wallPair.solid.x,
      y: wallPair.solid.y,
      facing: 'up',
    });
    const blockedStep = await beta.client.waitFor(
      (m) => m.type === 'player_moved' && m.playerId === 'p13_alpha',
      'solid tile rejection broadcast'
    );
    assert.equal(blockedStep.x, wallPair.walkable.x, 'Solid tile X rejected by server');
    assert.equal(blockedStep.y, wallPair.walkable.y, 'Solid tile Y rejected by server');

    alpha.client.send({
      type: 'move',
      mapId: 'academy_plaza',
      x: alpha.spawn.x,
      y: alpha.spawn.y,
      facing: 'down',
    });
    beta.client.send({
      type: 'move',
      mapId: 'academy_plaza',
      x: beta.spawn.x,
      y: beta.spawn.y,
      facing: 'down',
    });
    await Promise.all([alpha.client.waitForType('instance_sync'), beta.client.waitForType('instance_sync')]);

    // B. Online NPC Duelist Match (Strictly Isolated Online Ledger Progression)
    alpha.client.send({
      type: 'npc_duel_start',
      npcId: 'jaden',
      lpMode: 8000,
      format: 'casual',
      deck,
    });
    const npcStart = await alpha.client.waitForType('duel_started');
    assert.equal(npcStart.mode, 'npc');
    alpha.client.send({ type: 'duel_action', roomId: npcStart.roomId, command: { kind: 'concede' } });
    const npcEnd = await alpha.client.waitForType('duel_ended');
    assert.equal(npcEnd.winnerId, 'npc_jaden');
    assert.ok(npcEnd.dormCompetition, 'NPC duel returns updated dormCompetition');
    const npcLedger = npcEnd.updatedProfile as { onlineDp: number; onlineXp: number };
    assert.ok(npcLedger.onlineDp >= 1045, 'NPC duel grants online DP on server ledger');
    assert.ok(npcLedger.onlineXp >= 25, 'NPC duel grants online XP on server ledger');

    // C. Clubs Full Lifecycle + Officer Promotion + Club Announcement + Permission Enforcement
    alpha.client.send({
      type: 'club_create',
      name: 'Slifer Test Squadron',
      tag: 'STS',
      emblem: '🔥',
      category: 'Fusion',
      description: 'Phase 13 automated test club',
    });
    const clubsSync1 = await alpha.client.waitFor(
      (m) =>
        m.type === 'clubs_sync' &&
        (m.clubs as Array<{ name: string }>).some((c) => c.name === 'Slifer Test Squadron'),
      'club created'
    );
    const createdClub = (clubsSync1.clubs as Array<{ id: string; name: string }>).find(
      (c) => c.name === 'Slifer Test Squadron'
    )!;

    alpha.client.send({ type: 'club_invite', targetId: 'p13_beta' });
    const cInv = await beta.client.waitForType('club_invite_received');
    assert.equal(cInv.clubId, createdClub.id);
    beta.client.send({ type: 'club_invite_response', clubId: createdClub.id, accepted: true });
    await Promise.all([
      alpha.client.waitFor(
        (m) =>
          m.type === 'clubs_sync' &&
          ((m.clubs as Array<{ id: string; memberCount: number }>).find((c) => c.id === createdClub.id)
            ?.memberCount ?? 0) === 2,
        'club member joined'
      ),
      beta.client.waitForType('ledger_synced'),
    ]);

    // Member (non-officer) cannot post club_announce
    beta.client.send({ type: 'club_announce', text: 'Unauthorized notice' });
    const clubPermErr = await beta.client.waitForType('error');
    assert.match(String(clubPermErr.message), /Only Club Leaders or Officers/i);

    // Promote Beta to Officer -> Beta posts club_announce
    alpha.client.send({ type: 'club_set_role', targetId: 'p13_beta', role: 'officer' });
    await alpha.client.waitFor(
      (m) =>
        m.type === 'clubs_sync' &&
        (m.clubs as Array<{ id: string; members: Array<{ playerId: string; role: string }> }>)
          .find((c) => c.id === createdClub.id)
          ?.members.some((mem) => mem.playerId === 'p13_beta' && mem.role === 'officer') === true,
      'beta promoted to officer'
    );

    beta.client.send({ type: 'club_announce', text: 'Club Scrims at 8PM Academy Time!' });
    const [clubsWithAnnounce, clubNoticeChat] = await Promise.all([
      alpha.client.waitFor(
        (m) =>
          m.type === 'clubs_sync' &&
          (m.clubs as Array<{ id: string; announcement?: { text: string } }>).find(
            (c) => c.id === createdClub.id
          )?.announcement?.text === 'Club Scrims at 8PM Academy Time!',
        'club announcement saved'
      ),
      alpha.client.waitFor(
        (m) =>
          m.type === 'chat_message' &&
          (m.entry as { channel?: string; text?: string }).channel === 'club' &&
          String((m.entry as { text?: string }).text).includes('Club Scrims at 8PM Academy Time!'),
        'club notice chat broadcast'
      ),
    ]);
    assert.ok(clubsWithAnnounce);
    assert.ok(clubNoticeChat);

    // D. World Events + Exploration + Activities + Dorm Milestones + Idempotency + Notification Prefs
    const liveEvents = (alpha.snap.worldEvents as Array<{ id: string; status: string; rewardDormPts: number }>).filter(
      (e) => e.status === 'live'
    );
    assert.ok(liveEvents.length > 0, 'At least one world event is live');
    const targetEvent = liveEvents[0];

    alpha.client.send({ type: 'event_register', eventId: targetEvent.id });
    await alpha.client.waitForType('world_events_sync');
    alpha.client.send({ type: 'event_cheer', eventId: targetEvent.id });
    await alpha.client.waitForType('world_events_sync');
    alpha.client.send({ type: 'event_claim', eventId: targetEvent.id });
    const evClaim = await alpha.client.waitForType('event_reward_claimed');
    assert.equal(evClaim.eventId, targetEvent.id);

    // Idempotent re-claim guard
    alpha.client.send({ type: 'event_claim', eventId: targetEvent.id });
    const dupEvErr = await alpha.client.waitForType('error');
    assert.match(String(dupEvErr.message), /already claimed/i);

    // Exploration spots (2 spots -> completes explore_spot daily activity!)
    alpha.client.send({ type: 'explore_claim', spotId: 'spot_plaza_monument' });
    const exp1 = await alpha.client.waitForType('exploration_claimed');
    assert.equal(exp1.spotId, 'spot_plaza_monument');

    // Duplicate exploration claim blocked
    alpha.client.send({ type: 'explore_claim', spotId: 'spot_plaza_monument' });
    const dupExpErr = await alpha.client.waitForType('error');
    assert.match(String(dupExpErr.message), /already discovered/i);

    // Warp to harbor & claim second spot
    const harborSpawn = findWalkableTileNear('academy_harbor', MAPS.academy_harbor.defaultSpawn.x, MAPS.academy_harbor.defaultSpawn.y);
    alpha.client.send({ type: 'move', mapId: 'academy_harbor', x: harborSpawn.x, y: harborSpawn.y, facing: 'down' });
    await alpha.client.waitForType('instance_sync');

    alpha.client.send({ type: 'explore_claim', spotId: 'spot_harbor_lighthouse' });
    const exp2 = await alpha.client.waitForType('exploration_claimed');
    assert.equal(exp2.spotId, 'spot_harbor_lighthouse');

    // Also travel to beach cove for 3rd spot if explore_spot target > 2
    const exploreDef = ONLINE_ACTIVITIES.find((a) => a.kind === 'explore_spot')!;
    if (exploreDef.target > 2) {
      const beachSpawn = findWalkableTileNear('beach_cove', MAPS.beach_cove.defaultSpawn.x, MAPS.beach_cove.defaultSpawn.y);
      alpha.client.send({ type: 'move', mapId: 'beach_cove', x: beachSpawn.x, y: beachSpawn.y, facing: 'down' });
      await alpha.client.waitForType('instance_sync');
      alpha.client.send({ type: 'explore_claim', spotId: 'spot_beach_treasure' });
      await alpha.client.waitForType('exploration_claimed');
    }

    // Claim completed weekly_relic_hunt activity
    alpha.client.send({ type: 'activity_claim', activityId: exploreDef.id });
    const actClaim = await alpha.client.waitForType('activity_claimed');
    assert.equal(actClaim.activityId, exploreDef.id);

    // Also claim second live event if dorm points < 200 to push Slifer >= 200
    if (liveEvents.length > 1) {
      alpha.client.send({ type: 'event_register', eventId: liveEvents[1].id });
      await alpha.client.waitForType('world_events_sync');
      alpha.client.send({ type: 'event_claim', eventId: liveEvents[1].id });
      await alpha.client.waitForType('event_reward_claimed');
    }

    // Claim dorm_200 milestone!
    alpha.client.send({ type: 'dorm_claim_milestone', milestoneId: 'dorm_200' });
    const dormSync = await alpha.client.waitForType('dorm_competition_sync');
    assert.ok(
      ((dormSync.updatedProfile as { dormClaims: string[] }).dormClaims ?? []).includes('dorm_200'),
      'Slifer dorm_200 milestone claimed'
    );

    // Notification preferences persistence
    alpha.client.send({
      type: 'notifications_update',
      prefs: { exhibitions: false, clubChat: true, events: true },
    });
    const notifAck = await alpha.client.waitForType('notifications_updated');
    assert.equal((notifAck.prefs as { exhibitions: boolean }).exhibitions, false);

    // E. Round-Robin Tournament + Tournament Forfeit + Privacy/Block Checks
    alpha.client.send({
      type: 'tournament_create',
      title: 'Round Robin Showcase',
      format: 'round_robin',
    });
    const rrList1 = await alpha.client.waitFor(
      (m) =>
        m.type === 'online_tournaments_list' &&
        (m.tournaments as Array<{ title: string }>).some((t) => t.title === 'Round Robin Showcase'),
      'round robin created'
    );
    const rrId = (rrList1.tournaments as Array<{ id: string; title: string }>).find(
      (t) => t.title === 'Round Robin Showcase'
    )!.id;
    beta.client.send({ type: 'tournament_join', tournamentId: rrId });
    gamma.client.send({ type: 'tournament_join', tournamentId: rrId });
    await alpha.client.waitFor(
      (m) =>
        m.type === 'online_tournaments_list' &&
        (m.tournaments as Array<{ id: string; participants: unknown[] }>).find((t) => t.id === rrId)?.participants
          .length === 3,
      '3 entrants in round robin'
    );
    alpha.client.send({ type: 'tournament_start', tournamentId: rrId });
    const rrStarted = await alpha.client.waitFor(
      (m) =>
        m.type === 'online_tournaments_list' &&
        (m.tournaments as Array<{ id: string; status: string }>).find((t) => t.id === rrId)?.status === 'in_progress',
      'round robin started'
    );
    const rrTour = (rrStarted.tournaments as Array<{ id: string; matches: Array<{ id: string; playerAId?: string; playerBId?: string }>; standings?: unknown[] }>).find(
      (t) => t.id === rrId
    )!;
    assert.equal(rrTour.matches.length, 3, '3-player round-robin generates 3 pairings');
    assert.equal(rrTour.standings?.length, 3, 'Round-robin initializes 3 standings rows');

    // Gamma forfeits -> active matches involving Gamma resolve cleanly without softlock
    gamma.client.send({ type: 'tournament_forfeit', tournamentId: rrId });
    const rrAfterForfeit = await alpha.client.waitFor(
      (m) =>
        m.type === 'online_tournaments_list' &&
        ((m.tournaments as Array<{ id: string; matches: Array<{ status: string; playerAId?: string; playerBId?: string }> }>)
          .find((t) => t.id === rrId)
          ?.matches.some((mx) => mx.status === 'done' && (mx.playerAId === 'p13_gamma' || mx.playerBId === 'p13_gamma')) ??
          false),
      'tournament forfeit resolved'
    );
    assert.ok(rrAfterForfeit);

    // Block stops pending duel_response & trade_response
    alpha.client.clearInbox();
    alpha.client.send({
      type: 'duel_challenge',
      targetId: 'p13_beta',
      mode: '1v1',
      lpMode: 8000,
      format: 'casual',
      deck,
    });
    const duelInv = await beta.client.waitForType('duel_invite');
    beta.client.send({ type: 'player_block', targetId: 'p13_alpha' });
    await beta.client.waitFor(
      (m) => m.type === 'friends_sync' && (m.blocked as string[]).includes('p13_alpha'),
      'beta blocked alpha'
    );
    beta.client.send({
      type: 'duel_response',
      roomId: duelInv.roomId,
      fromId: 'p13_alpha',
      accepted: true,
      deck,
    });
    // Ensure no duel_started fires between blocked players
    await new Promise((r) => setTimeout(r, 150));
    assert.equal(
      alpha.client.inbox.some((m) => m.type === 'duel_started'),
      false,
      'Blocked user duel_response cannot start match'
    );
    beta.client.send({ type: 'player_unblock', targetId: 'p13_alpha' });
    await beta.client.waitForType('friends_sync');

    alpha.client.close();
    beta.client.close();
    gamma.client.close();

    // F. Restart Server on SAME dataDir and verify all Phase 13 state persists!
    await srv.close();
    srv = await createDuelistServer({ port: 0, dataDir: tmpDir, attachVite: false });
    baseUrl = `http://127.0.0.1:${srv.port}`;
    wsUrl = `ws://127.0.0.1:${srv.port}/ws`;

    const alphaReloaded = await authAndJoin(baseUrl, wsUrl, 'p13_alpha', 'JadenP13', 'slifer');
    const reloadedSelf = alphaReloaded.snap.selfLedger as {
      clubId?: string;
      discoveredSpots: string[];
      dormClaims: string[];
      notificationPrefs: { exhibitions: boolean };
    };
    assert.ok(reloadedSelf.clubId, 'Club membership persisted across restart');
    assert.ok(reloadedSelf.discoveredSpots.includes('spot_plaza_monument'), 'Exploration discovery persisted');
    assert.ok(reloadedSelf.dormClaims.includes('dorm_200'), 'Dorm milestone claim persisted');
    assert.equal(reloadedSelf.notificationPrefs.exhibitions, false, 'Notification prefs persisted');
    alphaReloaded.client.close();

    console.log('   ✓ Living world clocks, NPC duel isolation, club roles/announcements, events, exploration, dorms, round-robin/forfeit, block enforcement & restart persistence passed.');
  } finally {
    await srv.close().catch(() => undefined);
    await fs.rm(tmpDir, { recursive: true, force: true });
    console.log('   ✓ Temporary Phase 13 test storage cleaned up.');
  }
}

async function main() {
  const tierResults = await runOverflowInterestAndAntiSplitTests();
  await runPhase13FunctionalAndPersistenceTests();

  console.log('\n=== PHASE 13 PROGRESSIVE LOAD BENCHMARK SUMMARY ===');
  for (const r of tierResults) {
    console.log(
      `${String(r.concurrency).padStart(3)} players | join=${String(r.joinDurationMs).padStart(5)}ms | burst=${String(r.burstDurationMs).padStart(4)}ms | move_p50=${String(r.moveAckP50Ms).padStart(5)}ms | move_p95=${String(r.moveAckP95Ms).padStart(5)}ms | chat_p95=${String(r.localChatP95Ms).padStart(5)}ms | heap=${r.heapMb}MB | rss=${r.rssMb}MB | cpu=${r.cpuMs}ms | dropped=${r.droppedSockets}`
    );
  }
  console.log('\nALL PHASE 13 VERIFICATION SUITES PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
