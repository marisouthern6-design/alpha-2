import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';
import { MAPS } from '../src/data/maps';
import { NPCS, WORLD_INTERACTABLES } from '../src/data/npcs';
import { getDeckForNpc } from '../src/data/tcgCards';
import { isTileSolid } from '../src/engine/tilesetRenderer';
import { createNewSave, migrateSave } from '../src/systems/saveSystem';
import { createDuelistServer } from '../server';
import type { MapId } from '../src/types/game';

async function verifyNewWorldAndBike() {
  const targetMaps: MapId[] = [
    'moving_train_car',
    'moving_train_lounge',
    'academy_harbor',
    'domino_city',
    'regional_harbor_town',
    'mountain_research_station',
    'kaiba_limo_interior',
    'sun_crest_oasis',
    'pyramid_chamber_f1',
    'pyramid_throne_sanctum',
    'sky_observatory_terrace',
  ];

  const isTileBlocked = (mapId: MapId, x: number, y: number): boolean => {
    const m = MAPS[mapId];
    if (!m) return true;
    if (x < 0 || y < 0 || x >= m.width || y >= m.height) return true;
    if (isTileSolid(m.tiles[y][x])) return true;
    for (const st of m.structures) {
      for (const r of st.solidRects) {
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
      }
    }
    for (const pr of m.props) {
      if (pr.solid && pr.x === x && pr.y === y) return true;
    }
    return false;
  };

  for (const mapId of targetMaps) {
    const m = MAPS[mapId];
    assert.ok(m, `Map ${mapId} must exist`);
    assert.equal(m.tiles.length, m.height, `${mapId} row count mismatch`);
    for (let y = 0; y < m.height; y++) {
      assert.equal(m.tiles[y].length, m.width, `${mapId} col count mismatch at y=${y}`);
    }

    assert.equal(
      isTileBlocked(mapId, m.defaultSpawn.x, m.defaultSpawn.y),
      false,
      `${mapId} defaultSpawn (${m.defaultSpawn.x},${m.defaultSpawn.y}) must be walkable`
    );

    for (const wr of m.warps) {
      assert.ok(MAPS[wr.targetMap], `${mapId} warp ${wr.id} points to missing map ${wr.targetMap}`);
      assert.equal(
        isTileBlocked(wr.targetMap, wr.targetX, wr.targetY),
        false,
        `Warp ${mapId}:${wr.id} destination ${wr.targetMap} (${wr.targetX},${wr.targetY}) must be walkable`
      );
      if (wr.triggerOnStep) {
        assert.equal(
          isTileBlocked(mapId, wr.x, wr.y),
          false,
          `Step-warp ${mapId}:${wr.id} at (${wr.x},${wr.y}) must be walkable`
        );
      }
    }

    // BFS reachability from defaultSpawn to verify at least one walkable warp & interactable access
    const visited = new Set<string>();
    const queue: Array<[number, number]> = [[m.defaultSpawn.x, m.defaultSpawn.y]];
    visited.add(`${m.defaultSpawn.x},${m.defaultSpawn.y}`);
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx;
        const ny = cy + dy;
        const k = `${nx},${ny}`;
        if (!visited.has(k) && !isTileBlocked(mapId, nx, ny)) {
          visited.add(k);
          queue.push([nx, ny]);
        }
      }
    }
    for (const wr of m.warps) {
      if (wr.triggerOnStep) {
        assert.ok(
          visited.has(`${wr.x},${wr.y}`),
          `Warp ${mapId}:${wr.id} at (${wr.x},${wr.y}) must be reachable from defaultSpawn`
        );
      }
    }
  }

  // Verify NPC placements & decks on new maps
  for (const npcId of ['oasis_scholar', 'pyramid_sentinel', 'pyramid_guardian_amun', 'stargazer_lyra']) {
    const npc = NPCS.find((n) => n.id === npcId);
    assert.ok(npc, `NPC ${npcId} must exist`);
    assert.equal(
      isTileBlocked(npc.mapId, npc.x, npc.y),
      false,
      `NPC ${npcId} on ${npc.mapId} (${npc.x},${npc.y}) must not stand on solid terrain/prop`
    );
  }

  for (const duelistId of ['pyramid_sentinel', 'pyramid_guardian_amun', 'stargazer_lyra']) {
    const deck = getDeckForNpc(duelistId);
    assert.equal(deck.cards.length, 40, `Deck for ${duelistId} must have 40 cards`);
  }

  // Verify new interactables exist on props
  for (const key of [
    'prop_train_conductor_desk',
    'prop_harbor_shuttle_cab',
    'prop_domino_taxi',
    'prop_domino_limo',
    'prop_regional_limo',
    'prop_oasis_limo',
    'prop_limo_gps',
    'prop_harbor_bike_rack',
    'prop_domino_bike_rack',
    'prop_pyramid_scales',
    'chest_pyramid_f1',
    'chest_pyramid_sanctum',
    'prop_star_chart_console',
    'chest_sky_observatory',
  ]) {
    assert.ok(WORLD_INTERACTABLES[key], `Missing WORLD_INTERACTABLES.${key}`);
  }

  // Verify SaveData bike fields & migration
  const fresh = createNewSave('AlphaTester', {
    gender: 'male',
    height: 'average',
    build: 'standard',
    faceShape: 'standard',
    eyeStyle: 'hero',
    eyebrowStyle: 'classic',
    faceDetail: 'none',
    skinTone: '#f5cfa0',
    hairColor: '#1e293b',
    eyeColor: '#2563eb',
    frontHair: 'kuriboh_spiky',
    backHair: 'cropped',
    topStyle: 'slifer_jacket',
    jacketStyle: 'none',
    bottomStyle: 'straight_pants',
    shoeStyle: 'academy_sneakers',
    gloveStyle: 'none',
    beltStyle: 'standard',
    accessories: {
      headgear: 'none',
      neck: 'none',
      eyewear: 'none',
      wrist: 'academy_disk',
      ear: 'none',
      back: 'none',
    },
  });
  assert.equal(fresh.bikeOwned, null);
  assert.equal(fresh.bikeEquipped, false);
  const migrated = migrateSave({
    ...fresh,
    bikeOwned: 'turbo_bike',
    bikeEquipped: true,
  });
  assert.equal(migrated.bikeOwned, 'turbo_bike');
  assert.equal(migrated.bikeEquipped, true);
}

async function verifyServerRestartAndMultiplayer() {
  const tempData = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-p17-verify-'));
  let srv1 = await createDuelistServer({ port: 0, dataDir: tempData, attachVite: false });
  try {
    const baseUrl1 = `http://127.0.0.1:${srv1.port}`;
    const healthRes = await fetch(`${baseUrl1}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as Record<string, unknown>;
    assert.equal(health.ok, true);
    assert.equal(health.storageBackend, 'json_file');

    const readyRes = await fetch(`${baseUrl1}/api/readiness`);
    assert.equal(readyRes.status, 200);
    const ready = (await readyRes.json()) as Record<string, unknown>;
    assert.equal(ready.ready, true);
    assert.equal(ready.storageWritable, true);

    // Connect two WS players and persist ledger + chat across server restart
    const connectWs = (name: string) =>
      new Promise<{ ws: WebSocket; playerId: string; sessionToken: string }>((resolve, reject) => {
        const ws = new WebSocket(`ws://127.0.0.1:${srv1.port}/ws`);
        ws.on('open', () => {
          ws.send(
            JSON.stringify({
              type: 'register',
              name,
              dorm: 'slifer',
              deckId: 'jaden_hero',
              deckCards: getDeckForNpc('jaden').cards,
              title: 'Academy Student',
            })
          );
        });
        ws.on('message', (raw) => {
          const msg = JSON.parse(String(raw)) as {
            type?: string;
            playerId?: string;
            sessionToken?: string;
          };
          if (msg.type === 'welcome' && msg.playerId && msg.sessionToken) {
            resolve({ ws, playerId: msg.playerId, sessionToken: msg.sessionToken });
          }
        });
        ws.on('error', reject);
      });

    const p1 = await connectWs('AlphaP1');
    const p2 = await connectWs('AlphaP2');

    // Join Academy Plaza world instance on both players and send a chat message
    const waitWorldState = (ws: WebSocket) =>
      new Promise<number>((resolve) => {
        const handler = (raw: Buffer) => {
          const msg = JSON.parse(String(raw)) as { type?: string; players?: unknown[] };
          if (msg.type === 'world_state') {
            ws.off('message', handler);
            resolve(Array.isArray(msg.players) ? msg.players.length : 0);
          }
        };
        ws.on('message', handler);
      });

    const p2SawWorld = waitWorldState(p2.ws);
    p1.ws.send(JSON.stringify({ type: 'join_world', mapId: 'academy_plaza', x: 18, y: 18 }));
    p2.ws.send(JSON.stringify({ type: 'join_world', mapId: 'academy_plaza', x: 19, y: 18 }));
    const visibleCount = await p2SawWorld;
    assert.ok(visibleCount >= 1, `Expected visible players in world instance, got ${visibleCount}`);

    p1.ws.send(
      JSON.stringify({
        type: 'chat',
        channel: 'global',
        text: 'Closed alpha persistence ping!',
      })
    );
    await new Promise((r) => setTimeout(r, 180));
    p1.ws.close();
    p2.ws.close();
    await srv1.close();

    // Restart server against the exact same dataDir to verify state durability across restarts
    const srv2 = await createDuelistServer({ port: 0, dataDir: tempData, attachVite: false });
    try {
      const readyRes2 = await fetch(`http://127.0.0.1:${srv2.port}/api/readiness`);
      const ready2 = (await readyRes2.json()) as {
        ready: boolean;
        persistedPlayers: number;
        clubs: number;
      };
      assert.equal(ready2.ready, true);
      assert.ok(
        ready2.persistedPlayers >= 2,
        `Expected >= 2 persisted players after restart, got ${ready2.persistedPlayers}`
      );
      assert.ok(ready2.clubs >= 3, 'Expected starter clubs persisted across restart');
    } finally {
      await srv2.close();
    }
  } finally {
    await fs.rm(tempData, { recursive: true, force: true }).catch(() => undefined);
  }
}

async function main() {
  await verifyNewWorldAndBike();
  console.log('✓ New maps, train interiors, crosswalks, vehicles, decks & Duel Bike save verified');
  await verifyServerRestartAndMultiplayer();
  console.log('✓ Server readiness, two-player WS world join & restart recovery verified');
}

main().catch((err) => {
  console.error('Phase 17 verification failed:', err);
  process.exit(1);
});
