/**
 * All 26 Remote, Subterranean, Dungeon, Train, Domino City, Regional, Meridian HQ & Post-Game Maps
 * Rebuilt & enriched with functional interior zoning, furniture, organic shores,
 * and 1:1 synchronized bidirectional warps across all 79 maps.
 */

import type { GameMap } from '../../types/game';
import {
  addInteriorShell,
  fillGrid,
  paintEllipse,
  paintRect,
  paintWindingPath,
  seedTerrainVariation,
} from './helpers';

/* ============================================================================
 * 1. ABANDONED DORM — 1F DILAPIDATED GROUND FLOOR (Rooms 101–104, 24 x 18)
 * ============================================================================ */
export function buildAbandonedDormInteriorMap(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, []);

  // Ruined nave + collapsed east study parlor + subterranean undercroft corner
  paintRect(g, 8, 5, 8, 8, 'stone_ruin');
  paintRect(g, 15, 3, 1, 7, 'wall_partition');
  paintRect(g, 16, 3, 6, 7, 'floor_tatami');
  g[4][4] = 'door_mat';
  g[12][20] = 'door_mat';
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'abandoned_dorm_interior',
    name: 'Old Obelisk Blue — 1F Ruined Floor',
    subtitle: 'Secluded Forest Landmark · Rooms 101–104, Creaking 2F Stairs & Sealed B01',
    isInterior: true,
    buildingId: 'abandoned_dorm',
    floorNumber: 1,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#09090b',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'abd_p1', kind: 'ruin_pillar', x: 7, y: 5, solid: true },
      { id: 'abd_p2', kind: 'ruin_pillar', x: 14, y: 5, solid: true },
      { id: 'abd_t1', kind: 'torch_stand', x: 7, y: 12, solid: true },
      { id: 'abd_t2', kind: 'torch_stand', x: 16, y: 12, solid: true },
      { id: 'abd_pt', kind: 'portal_stone', x: 11, y: 4, solid: true },
      { id: 'abd_trap', kind: 'trapdoor_stairs', x: 4, y: 4, solid: false },
      { id: 'abd_st_up', kind: 'stair_up', x: 20, y: 12, solid: false },
      { id: 'abd_sign_1f', kind: 'sign_post', x: 10, y: 14, solid: true, interactId: 'sign_abandoned_1f' },
      { id: 'abd_sofa', kind: 'sofa_red', x: 3, y: 9, solid: true },
      { id: 'abd_tbl', kind: 'coffee_table', x: 3, y: 11, solid: true },
      { id: 'abd_shelf', kind: 'bookshelf_tall', x: 17, y: 3, solid: true },
      { id: 'abd_desk', kind: 'study_desk', x: 19, y: 4, solid: true },
      { id: 'abd_chair', kind: 'armchair', x: 19, y: 6, solid: true },
      { id: 'abd_ch', kind: 'treasure_chest', x: 21, y: 4, solid: true, interactId: 'chest_abandoned_vault' },
    ],
    warps: [
      { id: 'exit_ab_1', x: 11, y: 16, targetMap: 'abandoned_grounds', targetX: 17, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_ab_2', x: 12, y: 16, targetMap: 'abandoned_grounds', targetX: 18, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab_to_f2', x: 20, y: 12, targetMap: 'abandoned_dorm_f2', targetX: 20, targetY: 11, targetFacing: 'up', label: 'Creaking Stairs -> 2F (Rooms 201–204)', triggerOnStep: true },
      { id: 'ab_to_b1', x: 4, y: 4, targetMap: 'abandoned_dorm_b1', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Floorboard Trapdoor -> Sealed Basement (B01)', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1B. ABANDONED DORM — 2F DILAPIDATED UPPER FLOOR (Rooms 201–204, 24 x 16)
 * ============================================================================ */
export function buildAbandonedDormF2Map(): GameMap {
  const W = 24;
  const H = 16;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, [6, 17]);

  // Shattered upper corridor & 4 dilapidated room bays (201–204)
  paintRect(g, 3, 6, 18, 3, 'stone_ruin');
  paintRect(g, 6, 3, 1, 3, 'wall_partition');
  paintRect(g, 12, 3, 1, 3, 'wall_partition');
  paintRect(g, 17, 3, 1, 3, 'wall_partition');
  g[12][20] = 'door_mat';

  return {
    id: 'abandoned_dorm_f2',
    name: 'Old Obelisk Blue — 2F Upper Ruin',
    subtitle: 'Secluded Forest Landmark · Dilapidated Rooms 201–204',
    isInterior: true,
    buildingId: 'abandoned_dorm',
    floorNumber: 2,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#09090b',
    tiles: g,
    defaultSpawn: { x: 20, y: 11, facing: 'left' },
    structures: [],
    props: [
      { id: 'ab2_st_dn', kind: 'stair_down', x: 20, y: 12, solid: false },
      { id: 'ab2_sign_2f', kind: 'sign_post', x: 5, y: 5, solid: true, interactId: 'sign_abandoned_2f' },
      { id: 'ab2_bed1', kind: 'bed_personal', x: 3, y: 3, solid: true },
      { id: 'ab2_desk1', kind: 'study_desk', x: 8, y: 3, solid: true },
      { id: 'ab2_bed2', kind: 'bed_personal', x: 14, y: 3, solid: true },
      { id: 'ab2_ward', kind: 'wardrobe', x: 19, y: 3, solid: true },
      { id: 'ab2_rp1', kind: 'ruin_pillar', x: 7, y: 10, solid: true },
      { id: 'ab2_rp2', kind: 'ruin_pillar', x: 14, y: 10, solid: true },
      { id: 'ab2_sofa', kind: 'sofa_red', x: 3, y: 11, solid: true },
      { id: 'ab2_ch', kind: 'treasure_chest', x: 10, y: 12, solid: true, interactId: 'chest_abandoned_f2' },
    ],
    warps: [
      { id: 'ab2_to_1f', x: 20, y: 12, targetMap: 'abandoned_dorm_interior', targetX: 19, targetY: 12, targetFacing: 'left', label: 'Descend Creaking Stairs -> 1F', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1C. ABANDONED DORM — SEALED BASEMENT B01 (22 x 16)
 * ============================================================================ */
export function buildAbandonedDormB1Map(): GameMap {
  const W = 22;
  const H = 16;
  const g = fillGrid(W, H, 'stone_floor');
  paintRect(g, 0, 0, W, 2, 'wall_castle');
  paintRect(g, 0, 0, 1, H, 'wall_castle');
  paintRect(g, W - 1, 0, 1, H, 'wall_castle');
  paintRect(g, 0, H - 1, W, 1, 'wall_castle');

  paintRect(g, 6, 5, 10, 6, 'floor_shadow_rune');
  g[4][4] = 'door_mat';
  g[12][17] = 'door_mat';

  return {
    id: 'abandoned_dorm_b1',
    name: 'Old Obelisk Blue — Room B01 Sealed Basement',
    subtitle: 'Secluded Forest Landmark · Chained Seal & Undercroft Passage',
    isInterior: true,
    buildingId: 'abandoned_dorm',
    floorNumber: -1,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#09090b',
    tiles: g,
    defaultSpawn: { x: 4, y: 6, facing: 'down' },
    structures: [],
    props: [
      { id: 'abb_up', kind: 'trapdoor_stairs', x: 4, y: 4, solid: false },
      { id: 'abb_dn', kind: 'trapdoor_stairs', x: 17, y: 12, solid: false },
      { id: 'abb_sign', kind: 'sign_post', x: 6, y: 4, solid: true, interactId: 'sign_abandoned_b01' },
      { id: 'abb_altar', kind: 'shadow_altar', x: 11, y: 4, solid: true, interactId: 'prop_shadow_altar' },
      { id: 'abb_rp1', kind: 'ruin_pillar', x: 7, y: 9, solid: true },
      { id: 'abb_rp2', kind: 'ruin_pillar', x: 14, y: 9, solid: true },
      { id: 'abb_tr1', kind: 'torch_stand', x: 8, y: 6, solid: true },
      { id: 'abb_tr2', kind: 'torch_stand', x: 13, y: 6, solid: true },
      { id: 'abb_crate', kind: 'dock_crate', x: 3, y: 11, solid: true },
    ],
    warps: [
      { id: 'abb_to_1f', x: 4, y: 4, targetMap: 'abandoned_dorm_interior', targetX: 5, targetY: 4, targetFacing: 'right', label: 'Climb Ladder -> 1F Abandoned Dorm', triggerOnStep: true },
      { id: 'abb_to_colosseum', x: 17, y: 12, targetMap: 'underground_colosseum', targetX: 11, targetY: 15, targetFacing: 'up', label: 'Descend to Undercroft Colosseum', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 2. HARBOR DEPOT WAREHOUSE INTERIOR (22 x 16)
 * ============================================================================ */
export function buildHarborWarehouseInteriorMap(): GameMap {
  const W = 22;
  const H = 16;
  const g = fillGrid(W, H, 'floor_steel_grate');
  addInteriorShell(g, W, H, [5, 16]);

  // Central freight floor + NW Quartermaster Office + NE Breakroom & Lockers
  paintRect(g, 3, 5, 12, 7, 'wood_floor_dark');
  paintRect(g, 7, 3, 1, 5, 'wall_partition');
  paintRect(g, 1, 3, 6, 4, 'wood_floor');
  paintRect(g, 15, 9, 6, 5, 'floor_locker');
  g[4][18] = 'door_mat';
  g[14][10] = 'door_mat';
  g[14][11] = 'door_mat';

  return {
    id: 'harbor_warehouse_interior',
    name: 'Harbor Logistics Depot',
    subtitle: 'KaibaCorp Freight Storage · Dispatch Office & Sub-Pier Trapdoor',
    isInterior: true,
    buildingId: 'harbor_warehouse',
    floorNumber: 1,
    parallaxTheme: 'cyber_lab',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 11, y: 13, facing: 'up' },
    structures: [],
    props: [
      { id: 'hw_desk', kind: 'study_desk', x: 3, y: 4, solid: true, interactId: 'prop_warehouse_false_rumor' },
      { id: 'hw_holo', kind: 'holo_table', x: 5, y: 5, solid: true },
      { id: 'hw_c1', kind: 'dock_crate', x: 9, y: 6, solid: true, interactId: 'prop_warehouse_false_rumor' },
      { id: 'hw_c2', kind: 'dock_crate', x: 9, y: 9, solid: true },
      { id: 'hw_b1', kind: 'barrel', x: 2, y: 12, solid: true },
      { id: 'hw_b2', kind: 'barrel', x: 13, y: 10, solid: true },
      { id: 'hw_anc', kind: 'anchor_prop', x: 15, y: 4, solid: true },
      { id: 'hw_lad', kind: 'ladder_prop', x: 11, y: 3, solid: true },
      { id: 'hw_lock', kind: 'locker_bank', x: 19, y: 10, solid: true },
      { id: 'hw_cool', kind: 'water_cooler', x: 16, y: 10, solid: true, interactId: 'prop_water_cooler' },
      { id: 'hw_fridge', kind: 'fridge', x: 19, y: 12, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'hw_trap', kind: 'trapdoor_stairs', x: 18, y: 4, solid: false },
    ],
    warps: [
      { id: 'exit_hw_1', x: 10, y: 14, targetMap: 'academy_harbor', targetX: 22, targetY: 9, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_hw_2', x: 11, y: 14, targetMap: 'academy_harbor', targetX: 22, targetY: 9, targetFacing: 'down', triggerOnStep: true },
      { id: 'hw_to_vault', x: 18, y: 4, targetMap: 'underground_vault', targetX: 10, targetY: 15, targetFacing: 'up', label: 'Descend to Harbor Smuggler Pit', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3. CAMULA'S THRONE HALL INTERIOR (24 x 18)
 * ============================================================================ */
export function buildCamulaThroneInteriorMap(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'stone_floor');
  paintRect(g, 0, 0, W, 2, 'wall_castle');
  paintRect(g, 0, 2, W, 1, 'wall_interior');
  paintRect(g, 0, 0, 1, H, 'wall_castle');
  paintRect(g, W - 1, 0, 1, H, 'wall_castle');
  paintRect(g, 0, H - 1, W, 1, 'wall_castle');

  paintRect(g, 4, 6, 16, 5, 'floor_marble_dark');
  paintRect(g, 10, 4, 4, 12, 'carpet_purple');
  g[4][11] = 'door_mat';
  g[4][12] = 'door_mat';
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'camula_throne_interior',
    name: "Camula's Throne Hall",
    subtitle: 'Gothic Keep · Velvet Banquet Hall & Descent to Shadow Sanctum',
    isInterior: true,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'ct_p1', kind: 'ruin_pillar', x: 6, y: 5, solid: true },
      { id: 'ct_p2', kind: 'ruin_pillar', x: 17, y: 5, solid: true },
      { id: 'ct_t1', kind: 'torch_stand', x: 8, y: 12, solid: true },
      { id: 'ct_t2', kind: 'torch_stand', x: 15, y: 12, solid: true },
      { id: 'ct_st1', kind: 'statue', x: 3, y: 13, solid: true },
      { id: 'ct_st2', kind: 'statue', x: 20, y: 13, solid: true },
      { id: 'ct_piano', kind: 'piano_grand', x: 3, y: 4, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'ct_table', kind: 'dining_table', x: 19, y: 7, solid: true },
      { id: 'ct_clock', kind: 'wall_clock', x: 14, y: 3, solid: false },
      { id: 'ct_trap', kind: 'trapdoor_stairs', x: 11, y: 4, solid: false },
      { id: 'ct_altar', kind: 'shadow_altar', x: 17, y: 4, solid: true, interactId: 'prop_shadow_altar' },
    ],
    warps: [
      { id: 'exit_ct_1', x: 11, y: 16, targetMap: 'camula_castle', targetX: 15, targetY: 11, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_ct_2', x: 12, y: 16, targetMap: 'camula_castle', targetX: 16, targetY: 11, targetFacing: 'down', triggerOnStep: true },
      { id: 'ct_to_sanctum_1', x: 11, y: 4, targetMap: 'shadow_sanctum', targetX: 11, targetY: 15, targetFacing: 'up', label: 'Descend to Shadow Caldera Sanctum', triggerOnStep: true },
      { id: 'ct_to_sanctum_2', x: 12, y: 4, targetMap: 'shadow_sanctum', targetX: 12, targetY: 15, targetFacing: 'up', label: 'Descend to Shadow Caldera Sanctum', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 4. HARBOR SMUGGLER PIT (22 x 18)
 * ============================================================================ */
export function buildUndergroundVaultMap(): GameMap {
  const W = 22;
  const H = 18;
  const g = fillGrid(W, H, 'floor_steel_grate');
  paintRect(g, 0, 0, W, 2, 'wall_underground');
  paintRect(g, 0, 0, 1, H, 'wall_underground');
  paintRect(g, W - 1, 0, 1, H, 'wall_underground');
  paintRect(g, 0, H - 1, W, 1, 'wall_underground');

  paintRect(g, 6, 5, 10, 8, 'floor_underground');
  paintRect(g, 7, 5, 8, 1, 'neon_line');
  paintRect(g, 7, 12, 8, 1, 'neon_line');
  paintRect(g, 1, 11, 5, 5, 'floor_locker');
  g[16][10] = 'door_mat';
  g[8][20] = 'door_mat';

  return {
    id: 'underground_vault',
    name: 'Harbor Smuggler Pit',
    subtitle: 'Underground Network · Tier 1 Sub-Pier Arena & Black Market',
    isInterior: true,
    buildingId: 'harbor_warehouse',
    floorNumber: -1,
    parallaxTheme: 'cyber_lab',
    width: W,
    height: H,
    ambientSky: '#020617',
    tiles: g,
    defaultSpawn: { x: 10, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'ugv_ring', kind: 'underground_ring', x: 11, y: 9, solid: true, interactId: 'prop_underground_ring' },
      { id: 'ugv_bm', kind: 'black_market_stall', x: 4, y: 5, solid: true, interactId: 'prop_black_market' },
      { id: 'ugv_bb', kind: 'bounty_board', x: 17, y: 5, solid: true, interactId: 'prop_bounty_board' },
      { id: 'ugv_sofa', kind: 'sofa_red', x: 2, y: 12, solid: true },
      { id: 'ugv_tbl', kind: 'coffee_table', x: 2, y: 14, solid: true },
      { id: 'ugv_crate', kind: 'dock_crate', x: 4, y: 15, solid: true },
      { id: 'ugv_ch', kind: 'treasure_chest', x: 19, y: 14, solid: true, interactId: 'secret_underground_vault_cache' },
      { id: 'ugv_up', kind: 'trapdoor_stairs', x: 10, y: 16, solid: false },
      { id: 'ugv_lift', kind: 'trapdoor_stairs', x: 20, y: 8, solid: false },
    ],
    warps: [
      { id: 'ugv_to_hw', x: 10, y: 16, targetMap: 'harbor_warehouse_interior', targetX: 18, targetY: 5, targetFacing: 'down', label: 'Return to Harbor Depot', triggerOnStep: true },
      { id: 'ugv_to_colosseum', x: 20, y: 8, targetMap: 'underground_colosseum', targetX: 2, targetY: 8, targetFacing: 'right', label: 'Tunnel to Undercroft Colosseum', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 5. UNDERCROFT DUEL COLOSSEUM (26 x 18)
 * ============================================================================ */
export function buildUndergroundColosseumMap(): GameMap {
  const W = 26;
  const H = 18;
  const g = fillGrid(W, H, 'floor_underground');
  paintRect(g, 0, 0, W, 2, 'wall_underground');
  paintRect(g, 0, 0, 1, H, 'wall_underground');
  paintRect(g, W - 1, 0, 1, H, 'wall_underground');
  paintRect(g, 0, H - 1, W, 1, 'wall_underground');

  paintRect(g, 7, 4, 12, 9, 'arena_floor');
  paintRect(g, 7, 8, 12, 1, 'arena_line');
  paintRect(g, 11, 14, 4, 3, 'carpet_red');
  paintRect(g, 2, 11, 4, 5, 'floor_locker');
  g[16][11] = 'door_mat';
  g[8][1] = 'door_mat';
  g[8][24] = 'door_mat';

  return {
    id: 'underground_colosseum',
    name: 'Undercroft Duel Colosseum',
    subtitle: 'Underground Network · High-Stakes Ring & Challenger Prep',
    isInterior: true,
    parallaxTheme: 'cyber_lab',
    width: W,
    height: H,
    ambientSky: '#09090b',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'ugc_ring', kind: 'underground_ring', x: 13, y: 8, solid: true, interactId: 'prop_underground_ring' },
      { id: 'ugc_bm', kind: 'black_market_stall', x: 4, y: 4, solid: true, interactId: 'prop_black_market' },
      { id: 'ugc_bb', kind: 'bounty_board', x: 21, y: 4, solid: true, interactId: 'prop_bounty_board' },
      { id: 'ugc_lock', kind: 'locker_bank', x: 2, y: 12, solid: true, interactId: 'prop_arena_lockers' },
      { id: 'ugc_cool', kind: 'water_cooler', x: 4, y: 12, solid: true, interactId: 'prop_water_cooler' },
      { id: 'ugc_tr1', kind: 'torch_stand', x: 6, y: 13, solid: true },
      { id: 'ugc_tr2', kind: 'torch_stand', x: 19, y: 13, solid: true },
      { id: 'ugc_up', kind: 'trapdoor_stairs', x: 11, y: 16, solid: false },
      { id: 'ugc_west', kind: 'trapdoor_stairs', x: 1, y: 8, solid: false },
      { id: 'ugc_east', kind: 'trapdoor_stairs', x: 24, y: 8, solid: false },
    ],
    warps: [
      { id: 'ugc_to_abd', x: 11, y: 16, targetMap: 'abandoned_dorm_b1', targetX: 16, targetY: 12, targetFacing: 'left', label: 'Climb to Sealed Basement (B01)', triggerOnStep: true },
      { id: 'ugc_to_vault', x: 1, y: 8, targetMap: 'underground_vault', targetX: 19, targetY: 8, targetFacing: 'left', label: 'Tunnel to Harbor Smuggler Pit', triggerOnStep: true },
      { id: 'ugc_to_sanctum', x: 24, y: 8, targetMap: 'shadow_sanctum', targetX: 2, targetY: 9, targetFacing: 'right', label: 'Descend to Shadow Caldera Sanctum', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 6. SHADOW CALDERA SANCTUM (24 x 18)
 * ============================================================================ */
export function buildShadowSanctumMap(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'floor_shadow_rune');
  paintRect(g, 0, 0, W, 2, 'wall_castle');
  paintRect(g, 0, 0, 1, H, 'wall_castle');
  paintRect(g, W - 1, 0, 1, H, 'wall_castle');
  paintRect(g, 0, H - 1, W, 1, 'wall_castle');

  paintRect(g, 8, 5, 8, 8, 'stone_floor');
  paintRect(g, 10, 4, 4, 12, 'carpet_purple');
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';
  g[9][1] = 'door_mat';

  return {
    id: 'shadow_sanctum',
    name: 'Shadow Caldera Sanctum',
    subtitle: 'Forbidden Sub-Level · Shadow Duels & Sovereign Championship',
    isInterior: true,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#140624',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'ss_altar', kind: 'shadow_altar', x: 12, y: 4, solid: true, interactId: 'prop_shadow_altar' },
      { id: 'ss_ring', kind: 'underground_ring', x: 12, y: 9, solid: true, interactId: 'prop_shadow_altar' },
      { id: 'ss_bm', kind: 'black_market_stall', x: 4, y: 5, solid: true, interactId: 'prop_black_market' },
      { id: 'ss_bb', kind: 'bounty_board', x: 19, y: 5, solid: true, interactId: 'prop_bounty_board' },
      { id: 'ss_tr1', kind: 'torch_stand', x: 7, y: 12, solid: true },
      { id: 'ss_tr2', kind: 'torch_stand', x: 16, y: 12, solid: true },
      { id: 'ss_rp1', kind: 'ruin_pillar', x: 5, y: 13, solid: true },
      { id: 'ss_rp2', kind: 'ruin_pillar', x: 18, y: 13, solid: true },
      { id: 'ss_up1', kind: 'trapdoor_stairs', x: 11, y: 16, solid: false },
      { id: 'ss_up2', kind: 'trapdoor_stairs', x: 12, y: 16, solid: false },
      { id: 'ss_west', kind: 'trapdoor_stairs', x: 1, y: 9, solid: false },
    ],
    warps: [
      { id: 'ss_to_throne_1', x: 11, y: 16, targetMap: 'camula_throne_interior', targetX: 11, targetY: 5, targetFacing: 'down', label: "Ascend to Camula's Throne Hall", triggerOnStep: true },
      { id: 'ss_to_throne_2', x: 12, y: 16, targetMap: 'camula_throne_interior', targetX: 12, targetY: 5, targetFacing: 'down', label: "Ascend to Camula's Throne Hall", triggerOnStep: true },
      { id: 'ss_to_colosseum', x: 1, y: 9, targetMap: 'underground_colosseum', targetX: 23, targetY: 8, targetFacing: 'left', label: 'Tunnel to Undercroft Colosseum', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 7. MISTY SPIRIT ISLE (26 x 18)
 * ============================================================================ */
export function buildMistySpiritIsleMap(): GameMap {
  const W = 26;
  const H = 18;
  const g = fillGrid(W, H, 'water_shallow');
  paintRect(g, 0, 0, W, 2, 'water_deep');
  paintRect(g, 0, H - 2, W, 2, 'water_deep');
  paintEllipse(g, 13, 9, 10.5, 6.2, 'sand');
  paintEllipse(g, 13, 8.5, 8.2, 4.6, 'grass_moss');
  paintRect(g, 11, 4, 4, 11, 'stone_floor');
  paintRect(g, 12, 15, 2, 3, 'pier_wood');
  g[17][12] = 'pier_edge';
  g[17][13] = 'pier_edge';
  seedTerrainVariation(g, 207, { flowerChance: 0.14, shellChance: 0.15 });

  return {
    id: 'misty_spirit_isle',
    name: 'Misty Spirit Isle',
    subtitle: 'Secret Tide Sanctuary · Keeper Siren Asteria',
    isInterior: false,
    isSecret: true,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#0f766e',
    tiles: g,
    defaultSpawn: { x: 12, y: 16, facing: 'up' },
    structures: [
      {
        id: 'mist_obelisk',
        kind: 'ancient_obelisk',
        x: 11,
        y: 2,
        w: 4,
        h: 3,
        solidRects: [{ x: 11, y: 3, w: 4, h: 2 }],
        label: 'Tide Spirit Obelisk',
      },
    ],
    props: [
      { id: 'ms_t1', kind: 'tree_palm', x: 5, y: 5, solid: true },
      { id: 'ms_t2', kind: 'tree_palm', x: 20, y: 5, solid: true },
      { id: 'ms_gaz', kind: 'gazebo_pergola', x: 18, y: 10, solid: true },
      { id: 'ms_vine1', kind: 'secret_arch_vine', x: 12, y: 5, solid: false, foreground: true },
      { id: 'ms_vine2', kind: 'secret_arch_vine', x: 13, y: 5, solid: false, foreground: true },
      { id: 'ms_c1', kind: 'crystal_cluster', x: 9, y: 7, solid: true },
      { id: 'ms_c2', kind: 'crystal_cluster', x: 16, y: 7, solid: true },
      { id: 'ms_ch', kind: 'treasure_chest', x: 6, y: 9, solid: true, interactId: 'chest_mist_isle' },
      { id: 'ms_mb', kind: 'mooring_bollard', x: 11, y: 15, solid: false },
    ],
    warps: [
      { id: 'ms_to_harbor_1', x: 12, y: 17, targetMap: 'academy_harbor', targetX: 7, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      { id: 'ms_to_harbor_2', x: 13, y: 17, targetMap: 'academy_harbor', targetX: 8, targetY: 15, targetFacing: 'up', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 8. OBSIDIAN TEMPLE — B1 (26 x 20)
 * ============================================================================ */
export function buildObsidianTempleB1Map(): GameMap {
  const W = 26;
  const H = 20;
  const g = fillGrid(W, H, 'temple_obsidian');
  paintRect(g, 0, 0, W, 2, 'wall_cavern');
  paintRect(g, 0, 0, 2, H, 'wall_cavern');
  paintRect(g, W - 2, 0, 2, H, 'wall_cavern');
  paintRect(g, 0, H - 2, W, 2, 'wall_cavern');

  paintRect(g, 11, 17, 3, 2, 'temple_obsidian');
  paintRect(g, 11, 3, 4, 14, 'stone_floor');
  // Subtle wing alcoves for the East & West Rune Pedestals
  paintRect(g, 8, 4, 1, 4, 'wall_partition');
  paintRect(g, 17, 4, 1, 4, 'wall_partition');
  g[6][5] = 'temple_rune';
  g[6][20] = 'temple_rune';
  g[12][12] = 'temple_rune';
  g[3][12] = 'door_mat';
  g[3][13] = 'door_mat';

  return {
    id: 'obsidian_temple_b1',
    name: 'Obsidian Temple — B1',
    subtitle: 'Subterranean Dungeon · Align the 3 Obsidian Runes',
    isInterior: true,
    isSecret: true,
    dungeonFloor: 'B1',
    parallaxTheme: 'cavern_depths',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 12, y: 17, facing: 'up' },
    structures: [],
    props: [
      { id: 'ot_r1', kind: 'rune_pedestal', x: 5, y: 6, solid: true, interactId: 'temple_rune_1' },
      { id: 'ot_r2', kind: 'rune_pedestal', x: 20, y: 6, solid: true, interactId: 'temple_rune_2' },
      { id: 'ot_r3', kind: 'rune_pedestal', x: 12, y: 12, solid: true, interactId: 'temple_rune_3' },
      { id: 'ot_gate', kind: 'locked_gate', x: 12, y: 3, solid: false },
      { id: 'ot_ch', kind: 'treasure_chest', x: 4, y: 3, solid: true, interactId: 'chest_temple_b1' },
      { id: 'ot_tr1', kind: 'torch_stand', x: 10, y: 5, solid: true },
      { id: 'ot_tr2', kind: 'torch_stand', x: 15, y: 5, solid: true },
      { id: 'ot_st1', kind: 'statue', x: 4, y: 14, solid: true },
      { id: 'ot_st2', kind: 'statue', x: 21, y: 14, solid: true },
      { id: 'ot_up', kind: 'trapdoor_stairs', x: 12, y: 18, solid: false },
    ],
    warps: [
      { id: 'ot_to_cavern_1', x: 11, y: 18, targetMap: 'spirit_cavern', targetX: 24, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'ot_to_cavern_2', x: 12, y: 18, targetMap: 'spirit_cavern', targetX: 24, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      {
        id: 'ot_to_sanctum_1',
        x: 12,
        y: 3,
        targetMap: 'obsidian_temple_sanctum',
        targetX: 11,
        targetY: 15,
        targetFacing: 'up',
        label: 'Obsidian Sanctum (B2)',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'temple_runes_solved',
          requiredKey: 'obsidian_key',
          lockedMessage: 'Sanctum Gate Sealed! Activate all 3 Rune Pedestals on B1 and recover the Obsidian Sanctum Key from the NW chest.',
        },
      },
      {
        id: 'ot_to_sanctum_2',
        x: 13,
        y: 3,
        targetMap: 'obsidian_temple_sanctum',
        targetX: 12,
        targetY: 15,
        targetFacing: 'up',
        label: 'Obsidian Sanctum (B2)',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'temple_runes_solved',
          requiredKey: 'obsidian_key',
          lockedMessage: 'Sanctum Gate Sealed! Activate all 3 Rune Pedestals on B1 and recover the Obsidian Sanctum Key from the NW chest.',
        },
      },
    ],
  };
}

/* ============================================================================
 * 9. OBSIDIAN TEMPLE — SANCTUM B2 (24 x 18)
 * ============================================================================ */
export function buildObsidianTempleSanctumMap(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'temple_obsidian');
  paintRect(g, 0, 0, W, 2, 'wall_castle');
  paintRect(g, 0, 0, 1, H, 'wall_castle');
  paintRect(g, W - 1, 0, 1, H, 'wall_castle');
  paintRect(g, 0, H - 1, W, 1, 'wall_castle');

  paintRect(g, 9, 5, 6, 11, 'temple_rune');
  paintRect(g, 10, 6, 4, 10, 'carpet_purple');
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'obsidian_temple_sanctum',
    name: 'Obsidian Temple — Sanctum',
    subtitle: 'Floor B2 · High Priest Seto-Rei Boss Chamber',
    isInterior: true,
    isSecret: true,
    dungeonFloor: 'B2',
    parallaxTheme: 'cavern_depths',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [
      {
        id: 'sanctum_obelisk',
        kind: 'ancient_obelisk',
        x: 10,
        y: 2,
        w: 4,
        h: 3,
        solidRects: [{ x: 10, y: 3, w: 4, h: 2 }],
        label: 'White Dragon Altar',
      },
    ],
    props: [
      { id: 'ots_tr1', kind: 'torch_stand', x: 8, y: 6, solid: true },
      { id: 'ots_tr2', kind: 'torch_stand', x: 15, y: 6, solid: true },
      { id: 'ots_tr3', kind: 'torch_stand', x: 8, y: 12, solid: true },
      { id: 'ots_tr4', kind: 'torch_stand', x: 15, y: 12, solid: true },
      { id: 'ots_rp1', kind: 'ruin_pillar', x: 4, y: 5, solid: true },
      { id: 'ots_rp2', kind: 'ruin_pillar', x: 19, y: 5, solid: true },
      { id: 'ots_ch', kind: 'treasure_chest', x: 19, y: 13, solid: true, interactId: 'chest_temple_sanctum' },
    ],
    warps: [
      { id: 'ots_to_b1_1', x: 11, y: 16, targetMap: 'obsidian_temple_b1', targetX: 12, targetY: 4, targetFacing: 'down', triggerOnStep: true },
      { id: 'ots_to_b1_2', x: 12, y: 16, targetMap: 'obsidian_temple_b1', targetX: 13, targetY: 4, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 10. ABANDONED RESEARCH WING — B2 LAB F1 (24 x 18)
 * ============================================================================ */
export function buildAbandonedLabF1Map(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'lab_panel');
  paintRect(g, 0, 0, W, 2, 'wall_underground');
  paintRect(g, 0, 0, 1, H, 'wall_underground');
  paintRect(g, W - 1, 0, 1, H, 'wall_underground');
  paintRect(g, 0, H - 1, W, 1, 'wall_underground');

  paintRect(g, 8, 4, 8, 10, 'floor_steel_grate');
  paintRect(g, 11, 3, 2, 2, 'lab_hazard');
  paintRect(g, 2, 11, 5, 5, 'floor_locker');
  g[3][11] = 'door_mat';
  g[3][12] = 'door_mat';
  g[4][18] = 'door_mat';
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'abandoned_lab_f1',
    name: 'Abandoned Research Wing — B2',
    subtitle: 'KaibaCorp Sub-Lab F1 · Solid Vision Archive & Freight Lift',
    isInterior: true,
    isSecret: true,
    buildingId: 'abandoned_lab',
    floorNumber: -2,
    dungeonFloor: 'F1',
    parallaxTheme: 'cyber_lab',
    width: W,
    height: H,
    ambientSky: '#020617',
    tiles: g,
    defaultSpawn: { x: 12, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'lf_con', kind: 'lab_console', x: 5, y: 5, solid: true, interactId: 'lab_console_cipher' },
      { id: 'lf_htbl', kind: 'holo_table', x: 4, y: 7, solid: true },
      { id: 'lf_holo1', kind: 'holo_projector', x: 9, y: 8, solid: true },
      { id: 'lf_holo2', kind: 'holo_projector', x: 14, y: 8, solid: true },
      { id: 'lf_lock', kind: 'locker_bank', x: 2, y: 12, solid: true },
      { id: 'lf_cool', kind: 'water_cooler', x: 5, y: 12, solid: true, interactId: 'prop_water_cooler' },
      { id: 'lf_ch', kind: 'treasure_chest', x: 19, y: 9, solid: true, interactId: 'chest_lab_f1' },
      { id: 'lf_gate', kind: 'locked_gate', x: 11, y: 3, solid: false },
      { id: 'lf_elev', kind: 'elevator_door', x: 18, y: 3, solid: false },
    ],
    warps: [
      { id: 'lf_to_grounds_1', x: 11, y: 16, targetMap: 'abandoned_grounds', targetX: 32, targetY: 8, targetFacing: 'down', triggerOnStep: true },
      { id: 'lf_to_grounds_2', x: 12, y: 16, targetMap: 'abandoned_grounds', targetX: 32, targetY: 8, targetFacing: 'down', triggerOnStep: true },
      {
        id: 'lf_to_vault_1',
        x: 11,
        y: 3,
        targetMap: 'abandoned_lab_vault',
        targetX: 11,
        targetY: 15,
        targetFacing: 'up',
        label: 'Prototype Reactor Vault',
        triggerOnStep: true,
        condition: {
          requiredKey: 'lab_keycard',
          lockedMessage: 'Elevator Locked! Crack the Research Security Console to claim the KaibaCorp Alpha Keycard.',
        },
      },
      {
        id: 'lf_to_vault_2',
        x: 12,
        y: 3,
        targetMap: 'abandoned_lab_vault',
        targetX: 12,
        targetY: 15,
        targetFacing: 'up',
        label: 'Prototype Reactor Vault',
        triggerOnStep: true,
        condition: {
          requiredKey: 'lab_keycard',
          lockedMessage: 'Elevator Locked! Crack the Research Security Console to claim the KaibaCorp Alpha Keycard.',
        },
      },
      {
        id: 'lf_elev_panel',
        x: 18,
        y: 4,
        targetMap: 'abandoned_lab_vault',
        targetX: 18,
        targetY: 5,
        targetFacing: 'down',
        label: 'Bio-Lab Freight Elevator (B2–B3)',
        triggerOnStep: true,
        elevatorBuildingId: 'abandoned_lab',
        condition: {
          requiredKey: 'lab_keycard',
          lockedMessage: 'Elevator Locked! Crack the Research Security Console to claim the KaibaCorp Alpha Keycard.',
        },
      },
    ],
  };
}

/* ============================================================================
 * 11. ABANDONED LAB — PROTOTYPE VAULT B3 (24 x 18)
 * ============================================================================ */
export function buildAbandonedLabVaultMap(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'lab_panel');
  paintRect(g, 0, 0, W, 2, 'wall_underground');
  paintRect(g, 0, 0, 1, H, 'wall_underground');
  paintRect(g, W - 1, 0, 1, H, 'wall_underground');
  paintRect(g, 0, H - 1, W, 1, 'wall_underground');

  paintRect(g, 7, 5, 10, 8, 'floor_underground');
  paintRect(g, 8, 5, 8, 1, 'neon_line');
  paintRect(g, 8, 12, 8, 1, 'neon_line');
  g[4][18] = 'door_mat';
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'abandoned_lab_vault',
    name: 'Solid Vision Prototype Vault — B3',
    subtitle: 'Deep Experiment Vault · Director Voss & Cyber Reactor',
    isInterior: true,
    isSecret: true,
    buildingId: 'abandoned_lab',
    floorNumber: -3,
    dungeonFloor: 'B1',
    parallaxTheme: 'cyber_lab',
    width: W,
    height: H,
    ambientSky: '#020617',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [
      {
        id: 'lab_reactor_core',
        kind: 'cyber_reactor',
        x: 10,
        y: 2,
        w: 4,
        h: 3,
        solidRects: [{ x: 10, y: 3, w: 4, h: 2 }],
        label: 'Mk-Zero Hologram Reactor',
      },
    ],
    props: [
      { id: 'lv_holo1', kind: 'holo_projector', x: 8, y: 8, solid: true },
      { id: 'lv_holo2', kind: 'holo_projector', x: 15, y: 8, solid: true },
      { id: 'lv_htbl', kind: 'holo_table', x: 3, y: 8, solid: true },
      { id: 'lv_con', kind: 'lab_console', x: 3, y: 5, solid: true },
      { id: 'lv_ch', kind: 'treasure_chest', x: 20, y: 9, solid: true, interactId: 'chest_lab_vault' },
      { id: 'lv_elev', kind: 'elevator_door', x: 18, y: 3, solid: false },
    ],
    warps: [
      { id: 'lv_to_f1_1', x: 11, y: 16, targetMap: 'abandoned_lab_f1', targetX: 11, targetY: 4, targetFacing: 'down', triggerOnStep: true },
      { id: 'lv_to_f1_2', x: 12, y: 16, targetMap: 'abandoned_lab_f1', targetX: 12, targetY: 4, targetFacing: 'down', triggerOnStep: true },
      {
        id: 'lv_elev_panel',
        x: 18,
        y: 4,
        targetMap: 'abandoned_lab_f1',
        targetX: 18,
        targetY: 5,
        targetFacing: 'down',
        label: 'Bio-Lab Freight Elevator (B2–B3)',
        triggerOnStep: true,
        elevatorBuildingId: 'abandoned_lab',
      },
    ],
  };
}

/* ============================================================================
 * 12. MILLENNIUM SANDSTONE RUINS (28 x 22)
 * ============================================================================ */
export function buildMillenniumRuinsMap(): GameMap {
  const W = 28;
  const H = 22;
  const g = fillGrid(W, H, 'sandstone_ruin');
  paintRect(g, 0, 0, W, 2, 'cliff_wall');
  paintRect(g, 0, 0, 2, H, 'cliff_wall');
  paintRect(g, W - 2, 0, 2, H, 'cliff_wall');
  paintEllipse(g, 14, 12, 7, 7, 'stone_floor');
  paintRect(g, 12, 18, 4, 4, 'sandstone_ruin');
  g[21][13] = 'stairs_stone';
  g[21][14] = 'stairs_stone';

  return {
    id: 'millennium_ruins',
    name: 'Millennium Sandstone Ruins',
    subtitle: 'Ruined Civilization · Shadow Pharaoh Echo Altar',
    isInterior: false,
    isSecret: true,
    parallaxTheme: 'ancient_ruins',
    width: W,
    height: H,
    ambientSky: '#b45309',
    tiles: g,
    defaultSpawn: { x: 12, y: 19, facing: 'up' },
    structures: [
      {
        id: 'ruins_obelisk',
        kind: 'ancient_obelisk',
        x: 12,
        y: 2,
        w: 4,
        h: 3,
        solidRects: [{ x: 12, y: 3, w: 4, h: 2 }],
        label: 'Millennium Sun Obelisk',
      },
    ],
    props: [
      { id: 'mr_p1', kind: 'rune_pedestal', x: 5, y: 8, solid: true, interactId: 'ruins_pillar_1' },
      { id: 'mr_p2', kind: 'rune_pedestal', x: 22, y: 8, solid: true, interactId: 'ruins_pillar_2' },
      { id: 'mr_p3', kind: 'rune_pedestal', x: 14, y: 14, solid: true, interactId: 'ruins_pillar_3' },
      { id: 'mr_vine1', kind: 'secret_arch_vine', x: 13, y: 5, solid: false, foreground: true },
      { id: 'mr_vine2', kind: 'secret_arch_vine', x: 14, y: 5, solid: false, foreground: true },
      { id: 'mr_ch', kind: 'treasure_chest', x: 21, y: 15, solid: true, interactId: 'chest_ruins_vault' },
      { id: 'mr_rp1', kind: 'ruin_pillar', x: 9, y: 11, solid: true },
      { id: 'mr_rp2', kind: 'ruin_pillar', x: 18, y: 11, solid: true },
      { id: 'mr_tr1', kind: 'torch_stand', x: 11, y: 17, solid: true },
      { id: 'mr_tr2', kind: 'torch_stand', x: 16, y: 17, solid: true },
      { id: 'mr_palm1', kind: 'tree_palm', x: 4, y: 17, solid: true },
      { id: 'mr_palm2', kind: 'tree_palm', x: 23, y: 17, solid: true },
    ],
    warps: [
      { id: 'mr_to_volcano_1', x: 13, y: 21, targetMap: 'volcano_ridge', targetX: 4, targetY: 16, targetFacing: 'down', triggerOnStep: true },
      { id: 'mr_to_volcano_2', x: 14, y: 21, targetMap: 'volcano_ridge', targetX: 5, targetY: 16, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 13. GLOBAL CHAMPIONSHIP STADIUM (30 x 22)
 * ============================================================================ */
export function buildChampionshipStadiumMap(): GameMap {
  const W = 30;
  const H = 22;
  const g = fillGrid(W, H, 'stadium_turf');
  paintRect(g, 0, 0, W, 2, 'plaza_marble');
  paintRect(g, 6, 5, 18, 12, 'arena_floor');
  paintRect(g, 6, 10, 18, 1, 'arena_line');
  paintRect(g, 11, 17, 6, 4, 'carpet_gold');
  g[20][13] = 'door_mat';
  g[20][14] = 'door_mat';

  return {
    id: 'championship_stadium',
    name: 'Global Championship Stadium',
    subtitle: 'KaibaCorp World Circuit · Ranked Brackets & Live Spectator',
    isInterior: false,
    parallaxTheme: 'stadium_lights',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 13, y: 19, facing: 'up' },
    structures: [
      {
        id: 'stadium_grand_arch',
        kind: 'championship_arch',
        x: 11,
        y: 1,
        w: 8,
        h: 3,
        solidRects: [
          { x: 11, y: 2, w: 2, h: 2 },
          { x: 17, y: 2, w: 2, h: 2 },
        ],
        label: 'World Summit Gate',
      },
    ],
    props: [
      { id: 'st_sp1', kind: 'stadium_spotlight', x: 4, y: 4, solid: true },
      { id: 'st_sp2', kind: 'stadium_spotlight', x: 25, y: 4, solid: true },
      { id: 'st_sp3', kind: 'stadium_spotlight', x: 4, y: 17, solid: true },
      { id: 'st_sp4', kind: 'stadium_spotlight', x: 25, y: 17, solid: true },
      { id: 'st_holo1', kind: 'holo_projector', x: 12, y: 9, solid: true },
      { id: 'st_holo2', kind: 'holo_projector', x: 17, y: 9, solid: true },
      { id: 'st_tourney', kind: 'duel_terminal', x: 8, y: 6, solid: true, interactId: 'prop_tournament_circuit' },
      { id: 'st_spec', kind: 'info_kiosk', x: 21, y: 6, solid: true, interactId: 'prop_spectator_terminal' },
      { id: 'st_tc1', kind: 'trophy_case', x: 6, y: 4, solid: true },
      { id: 'st_tc2', kind: 'trophy_case', x: 23, y: 4, solid: true },
      { id: 'st_sofa_w', kind: 'sofa_cream', x: 2, y: 9, solid: true },
      { id: 'st_sofa_e', kind: 'sofa_cream', x: 26, y: 9, solid: true },
    ],
    warps: [
      { id: 'st_to_arena_1', x: 13, y: 20, targetMap: 'duel_arena_interior', targetX: 14, targetY: 4, targetFacing: 'down', triggerOnStep: true },
      { id: 'st_to_arena_2', x: 14, y: 20, targetMap: 'duel_arena_interior', targetX: 15, targetY: 4, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 14. DOMINO STATION PLATFORM (28 x 18)
 * ============================================================================ */
export function buildDominoStationMap(): GameMap {
  const W = 28;
  const H = 18;
  const g = fillGrid(W, H, 'sidewalk_city');

  paintRect(g, 0, 0, W, 3, 'train_track');
  paintRect(g, 0, 3, W, 3, 'train_platform');
  paintRect(g, 2, 7, W - 4, 8, 'plaza_marble');
  paintRect(g, 11, 6, 4, 12, 'carpet_blue');
  paintRect(g, 0, 6, 2, H - 6, 'hedge');
  paintRect(g, W - 2, 6, 2, H - 6, 'hedge');
  paintRect(g, 2, H - 1, 9, 1, 'hedge');
  paintRect(g, 15, H - 1, W - 17, 1, 'hedge');
  g[4][8] = 'door_mat';
  g[4][12] = 'door_mat';
  g[4][13] = 'door_mat';
  g[4][17] = 'door_mat';
  g[17][11] = 'door_mat';
  g[17][12] = 'door_mat';
  g[17][13] = 'door_mat';
  g[17][14] = 'door_mat';

  return {
    id: 'domino_station',
    name: 'Domino Station',
    subtitle: 'Domino City Express Platform · Morning Concourse',
    isInterior: false,
    width: W,
    height: H,
    ambientSky: '#3b82f6',
    tiles: g,
    defaultSpawn: { x: 12, y: 8, facing: 'down' },
    structures: [],
    props: [
      { id: 'ds_train_w', kind: 'commuter_train', x: 5, y: 2, solid: true },
      { id: 'ds_train_e', kind: 'commuter_train', x: 19, y: 2, solid: true },
      { id: 'ds_bench_1', kind: 'bench_h', x: 5, y: 4, solid: true },
      { id: 'ds_bench_2', kind: 'bench_h', x: 20, y: 4, solid: true },
      { id: 'ds_vm', kind: 'vending_machine', x: 4, y: 8, solid: true },
      { id: 'ds_bin', kind: 'trash_bin', x: 6, y: 8, solid: true },
      { id: 'ds_kiosk', kind: 'info_kiosk', x: 9, y: 10, solid: true, interactId: 'board_domino_station' },
      { id: 'ds_board', kind: 'notice_board', x: 17, y: 10, solid: true, interactId: 'board_domino_station' },
      { id: 'ds_cafe', kind: 'steam_counter', x: 21, y: 9, solid: true },
      { id: 'ds_palm', kind: 'potted_palm', x: 24, y: 8, solid: true },
      { id: 'ds_lamp_1', kind: 'streetlamp_glow', x: 10, y: 14, solid: true },
      { id: 'ds_lamp_2', kind: 'streetlamp_glow', x: 15, y: 14, solid: true },
      { id: 'ds_sign', kind: 'sign_post', x: 15, y: 15, solid: true, interactId: 'sign_domino_city' },
    ],
    warps: [
      {
        id: 'ds_to_train_lounge',
        x: 8,
        y: 4,
        targetMap: 'moving_train_lounge',
        targetX: 22,
        targetY: 5,
        targetFacing: 'left',
        label: 'Board Parked Duelist Express Lounge',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'train_yugi_talked',
          lockedMessage: 'Rail boarding gate opens after completing your arrival journey.',
        },
      },
      { id: 'ds_to_academy_1', x: 12, y: 4, targetMap: 'academy_harbor', targetX: 16, targetY: 17, targetFacing: 'up', label: 'Express Shuttle to Duel Academy', triggerOnStep: true },
      { id: 'ds_to_academy_2', x: 13, y: 4, targetMap: 'academy_harbor', targetX: 16, targetY: 17, targetFacing: 'up', label: 'Express Shuttle to Duel Academy', triggerOnStep: true },
      {
        id: 'ds_to_regional_harbor',
        x: 17,
        y: 4,
        targetMap: 'regional_harbor_town',
        targetX: 15,
        targetY: 15,
        targetFacing: 'up',
        label: 'Mainland Express Ferry -> Port Meridian',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'saga5_unlocked',
          lockedMessage: 'Regional Express Charter — Opens during Saga 5: The Unbound Circuit.',
        },
      },
      { id: 'ds_to_city_1', x: 11, y: 17, targetMap: 'domino_city', targetX: 5, targetY: 7, targetFacing: 'down', label: 'Exit to Domino City', triggerOnStep: true },
      { id: 'ds_to_city_2', x: 12, y: 17, targetMap: 'domino_city', targetX: 5, targetY: 7, targetFacing: 'down', label: 'Exit to Domino City', triggerOnStep: true },
      { id: 'ds_to_city_3', x: 13, y: 17, targetMap: 'domino_city', targetX: 5, targetY: 7, targetFacing: 'down', label: 'Exit to Domino City', triggerOnStep: true },
      { id: 'ds_to_city_4', x: 14, y: 17, targetMap: 'domino_city', targetX: 5, targetY: 7, targetFacing: 'down', label: 'Exit to Domino City', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 15. DOMINO CITY BOULEVARD (40 x 24)
 * Note: Preserves continuous vehicle lanes y = 8..12 across x = 2..38
 * ============================================================================ */
export function buildDominoCityMap(): GameMap {
  const W = 40;
  const H = 24;
  const g = fillGrid(W, H, 'sidewalk_city');

  paintRect(g, 0, 0, W, 2, 'grass');
  paintRect(g, 0, 0, 2, H, 'hedge');
  paintRect(g, W - 2, 0, 2, H, 'hedge');
  paintRect(g, 0, H - 2, W, 2, 'hedge');

  // Clear horizontal traffic lanes preserved for Domino City cars
  paintRect(g, 2, 8, W - 4, 2, 'road_asphalt');
  paintRect(g, 2, 10, W - 4, 1, 'road_lane_h');
  paintRect(g, 2, 11, W - 4, 2, 'road_asphalt');

  paintRect(g, 13, 8, 2, 5, 'road_crosswalk');
  paintRect(g, 28, 8, 2, 5, 'road_crosswalk');
  paintRect(g, 5, 8, 2, 5, 'road_crosswalk');
  paintRect(g, 34, 8, 2, 5, 'road_crosswalk');

  paintEllipse(g, 29, 18.5, 6.5, 2.8, 'grass');
  paintRect(g, 25, 17, 9, 3, 'plaza_marble');
  g[16][24] = 'grass_flower';
  g[19][34] = 'grass_flower';
  g[20][26] = 'grass_flower';

  g[6][5] = 'door_mat';
  g[7][34] = 'door_mat';
  g[7][35] = 'door_mat';

  return {
    id: 'domino_city',
    name: 'Domino City Boulevard',
    subtitle: 'KaibaCorp District · Sprint East to the Entrance Exam!',
    isInterior: false,
    width: W,
    height: H,
    ambientSky: '#38bdf8',
    tiles: g,
    defaultSpawn: { x: 5, y: 7, facing: 'down' },
    structures: [
      {
        id: 'dc_station',
        kind: 'train_station',
        x: 2,
        y: 1,
        w: 7,
        h: 5,
        solidRects: [{ x: 2, y: 2, w: 7, h: 4 }],
        label: 'Domino Station',
      },
      {
        id: 'dc_burger',
        kind: 'burger_shop',
        x: 11,
        y: 1,
        w: 6,
        h: 5,
        solidRects: [{ x: 11, y: 2, w: 6, h: 4 }],
        label: 'Duel Burger',
      },
      {
        id: 'dc_mart',
        kind: 'convenience_store',
        x: 20,
        y: 1,
        w: 6,
        h: 5,
        solidRects: [{ x: 20, y: 2, w: 6, h: 4 }],
        label: 'Domino Card & Snack Mart',
      },
      {
        id: 'dc_tower',
        kind: 'city_tower',
        x: 31,
        y: 1,
        w: 7,
        h: 6,
        solidRects: [{ x: 31, y: 2, w: 7, h: 5 }],
        label: 'KaibaCorp Exam Arena',
      },
    ],
    props: [
      { id: 'dc_billboard', kind: 'billboard_kaiba', x: 18, y: 5, solid: true, interactId: 'prop_domino_billboard' },
      { id: 'dc_ramen', kind: 'ramen_stand', x: 18, y: 15, solid: true, interactId: 'prop_domino_ramen' },
      { id: 'dc_patio', kind: 'dining_table', x: 14, y: 16, solid: true },
      { id: 'dc_umb', kind: 'umbrella_beach', x: 15, y: 15, solid: true },
      { id: 'dc_gaz', kind: 'gazebo_pergola', x: 31, y: 15, solid: true },
      { id: 'dc_tl1', kind: 'traffic_light', x: 12, y: 7, solid: true },
      { id: 'dc_tl2', kind: 'traffic_light', x: 15, y: 13, solid: true },
      { id: 'dc_tl3', kind: 'traffic_light', x: 27, y: 7, solid: true },
      { id: 'dc_tl4', kind: 'traffic_light', x: 30, y: 13, solid: true },
      { id: 'dc_vm', kind: 'vending_machine', x: 9, y: 6, solid: true },
      { id: 'dc_hyd1', kind: 'fire_hydrant', x: 10, y: 7, solid: true },
      { id: 'dc_hyd2', kind: 'fire_hydrant', x: 26, y: 13, solid: true },
      { id: 'dc_bin1', kind: 'trash_bin', x: 17, y: 6, solid: true },
      { id: 'dc_bin2', kind: 'trash_bin', x: 22, y: 14, solid: true },
      { id: 'dc_bn1', kind: 'bench_h', x: 9, y: 15, solid: true },
      { id: 'dc_bn2', kind: 'bench_h', x: 28, y: 18, solid: true },
      { id: 'dc_fb1', kind: 'flower_bed', x: 25, y: 16, solid: true },
      { id: 'dc_lamp1', kind: 'streetlamp_glow', x: 8, y: 7, solid: true },
      { id: 'dc_lamp2', kind: 'streetlamp_glow', x: 21, y: 7, solid: true },
      { id: 'dc_lamp3', kind: 'streetlamp_glow', x: 32, y: 13, solid: true },
      { id: 'dc_tree1', kind: 'tree_sakura', x: 5, y: 17, solid: true },
      { id: 'dc_tree2', kind: 'tree_oak', x: 24, y: 19, solid: true },
      { id: 'dc_tree3', kind: 'tree_sakura', x: 35, y: 19, solid: true },
      { id: 'dc_sign_exam', kind: 'sign_post', x: 30, y: 7, solid: true, interactId: 'sign_domino_exam' },
      { id: 'dc_taxi_curb', kind: 'parked_taxi', x: 17, y: 7, solid: true, interactId: 'prop_domino_taxi' },
      { id: 'dc_limo_curb', kind: 'parked_limo', x: 31, y: 14, solid: true, interactId: 'prop_domino_limo' },
      { id: 'dc_bike_rack', kind: 'bike_rack', x: 10, y: 14, solid: true, interactId: 'prop_domino_bike_rack' },
    ],
    warps: [
      { id: 'dc_to_station', x: 5, y: 6, targetMap: 'domino_station', targetX: 12, targetY: 16, targetFacing: 'up', label: 'Domino Station', triggerOnStep: true },
      { id: 'dc_to_exam_1', x: 34, y: 7, targetMap: 'domino_exam_hall', targetX: 11, targetY: 14, targetFacing: 'up', label: 'Enter KC Exam Hall', triggerOnStep: true },
      { id: 'dc_to_exam_2', x: 35, y: 7, targetMap: 'domino_exam_hall', targetX: 12, targetY: 14, targetFacing: 'up', label: 'Enter KC Exam Hall', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 16. DOMINO ENTRANCE EXAM HALL (26 x 18)
 * ============================================================================ */
export function buildDominoExamHallMap(): GameMap {
  const W = 26;
  const H = 18;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [6, 10, 15, 19]);

  // Arena core + side examinee waiting bays & deck check carrels
  paintRect(g, 6, 5, 14, 7, 'arena_floor');
  paintRect(g, 6, 8, 14, 1, 'arena_line');
  paintRect(g, 11, 12, 4, 5, 'carpet_blue');
  paintRect(g, 2, 12, 5, 4, 'floor_locker');
  g[16][12] = 'door_mat';
  g[16][13] = 'door_mat';

  return {
    id: 'domino_exam_hall',
    name: 'Domino City Exam Arena',
    subtitle: 'KaibaCorp Duel Academy Placement Testing Hall',
    isInterior: true,
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 11, y: 14, facing: 'up' },
    structures: [],
    props: [
      { id: 'eh_podium', kind: 'exam_podium', x: 12, y: 4, solid: true, interactId: 'prop_exam_podium' },
      { id: 'eh_holo1', kind: 'holo_projector', x: 7, y: 6, solid: true },
      { id: 'eh_holo2', kind: 'holo_projector', x: 18, y: 6, solid: true },
      { id: 'eh_b1', kind: 'banner_blue', x: 4, y: 3, solid: true },
      { id: 'eh_b2', kind: 'banner_yellow', x: 21, y: 3, solid: true },
      { id: 'eh_b3', kind: 'banner_red', x: 9, y: 3, solid: true },
      { id: 'eh_b4', kind: 'banner_blue', x: 16, y: 3, solid: true },
      { id: 'eh_lock', kind: 'locker_bank', x: 2, y: 13, solid: true },
      { id: 'eh_cool', kind: 'water_cooler', x: 5, y: 13, solid: true, interactId: 'prop_water_cooler' },
      { id: 'eh_sofa', kind: 'sofa_blue', x: 21, y: 13, solid: true },
      { id: 'eh_carrel', kind: 'study_carrel', x: 23, y: 6, solid: true },
      { id: 'eh_kiosk', kind: 'info_kiosk', x: 3, y: 8, solid: true, interactId: 'prop_exam_podium' },
    ],
    warps: [
      { id: 'eh_to_city_1', x: 12, y: 16, targetMap: 'domino_city', targetX: 34, targetY: 8, targetFacing: 'down', triggerOnStep: true },
      { id: 'eh_to_city_2', x: 13, y: 16, targetMap: 'domino_city', targetX: 35, targetY: 8, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 17. MOVING PASSENGER TRAIN — COACH CAR 01 (26 x 11) — Preserved Prologue
 * ============================================================================ */
export function buildMovingTrainCarMap(): GameMap {
  const W = 26;
  const H = 11;
  const g = fillGrid(W, H, 'train_floor');
  paintRect(g, 0, 0, W, 2, 'train_wall');
  paintRect(g, 0, H - 1, W, 1, 'train_wall');
  paintRect(g, 0, 0, 1, H, 'train_wall');
  paintRect(g, W - 1, 0, 1, H, 'train_wall');
  for (let wx = 2; wx < W - 2; wx += 3) {
    g[1][wx] = 'train_window';
    g[1][wx + 1] = 'train_window';
  }
  paintRect(g, 1, 5, W - 2, 1, 'train_carpet');
  g[4][12] = 'train_carpet';
  g[6][12] = 'train_carpet';
  for (let sx = 4; sx <= 20; sx += 4) {
    g[3][sx] = 'train_seat';
    g[3][sx + 1] = 'train_seat';
    g[7][sx] = 'train_seat';
    g[7][sx + 1] = 'train_seat';
  }
  g[5][W - 2] = 'door_mat';

  return {
    id: 'moving_train_car',
    name: 'Duelist Express — Car 01',
    subtitle: 'First-Class Coach · En Route to Duel Academy Island',
    isInterior: true,
    parallaxTheme: 'train_countryside',
    width: W,
    height: H,
    ambientSky: '#0b1e38',
    tiles: g,
    defaultSpawn: { x: 4, y: 5, facing: 'right' },
    structures: [],
    props: [
      { id: 'mt1_rack_w', kind: 'train_luggage_rack', x: 2, y: 3, solid: true, interactId: 'prop_train_luggage' },
      { id: 'mt1_desk', kind: 'train_conductor_desk', x: 6, y: 2, solid: true, interactId: 'prop_train_conductor_desk' },
      { id: 'mt1_clock_w', kind: 'wall_clock', x: 9, y: 2, solid: false },
      { id: 'mt1_tea', kind: 'tea_cart', x: 10, y: 3, solid: true, interactId: 'prop_train_refreshments' },
      { id: 'mt1_notice', kind: 'info_kiosk', x: 14, y: 2, solid: true, interactId: 'prop_train_window' },
      { id: 'mt1_banner', kind: 'wall_banner_gx', x: 17, y: 2, solid: false },
      { id: 'mt1_rack_e', kind: 'train_luggage_rack', x: 22, y: 3, solid: true, interactId: 'prop_train_window' },
      { id: 'mt1_armchair', kind: 'armchair', x: 2, y: 7, solid: true },
      { id: 'mt1_coffee_w', kind: 'coffee_table', x: 3, y: 7, solid: true },
      { id: 'mt1_coffee_m', kind: 'coffee_table', x: 10, y: 7, solid: true },
      { id: 'mt1_coffee_e', kind: 'coffee_table', x: 18, y: 7, solid: true },
      { id: 'mt1_palm', kind: 'potted_palm', x: 23, y: 7, solid: true },
    ],
    warps: [
      {
        id: 'mt1_to_lounge',
        x: 24,
        y: 5,
        targetMap: 'moving_train_lounge',
        targetX: 2,
        targetY: 5,
        targetFacing: 'right',
        label: 'Observation Car 02',
        triggerOnStep: true,
      },
    ],
  };
}

/* ============================================================================
 * 18. MOVING PASSENGER TRAIN — OBSERVATION LOUNGE (26 x 11)
 * ============================================================================ */
export function buildMovingTrainLoungeMap(): GameMap {
  const W = 26;
  const H = 11;
  const g = fillGrid(W, H, 'train_floor');
  paintRect(g, 0, 0, W, 2, 'train_wall');
  paintRect(g, 0, H - 1, W, 1, 'train_wall');
  paintRect(g, 0, 0, 1, H, 'train_wall');
  paintRect(g, W - 1, 0, 1, H, 'train_wall');
  for (let wx = 2; wx < W - 2; wx += 2) {
    g[1][wx] = 'train_window';
  }
  paintRect(g, 1, 5, W - 2, 1, 'train_carpet');
  paintRect(g, 12, 4, 3, 3, 'train_carpet');
  paintRect(g, 8, 7, 4, 2, 'train_seat');
  paintRect(g, 16, 7, 4, 2, 'train_seat');
  g[5][1] = 'door_mat';
  g[5][W - 2] = 'door_mat';

  return {
    id: 'moving_train_lounge',
    name: 'Duelist Express — Lounge Car',
    subtitle: 'First-Class Observation Salon · Coastal Tunnel Crossing',
    isInterior: true,
    parallaxTheme: 'train_countryside',
    width: W,
    height: H,
    ambientSky: '#0e294d',
    tiles: g,
    defaultSpawn: { x: 2, y: 5, facing: 'right' },
    structures: [],
    props: [
      { id: 'mt2_piano', kind: 'piano_grand', x: 3, y: 3, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'mt2_booth1', kind: 'dining_booth', x: 6, y: 3, solid: true },
      { id: 'mt2_tea', kind: 'tea_cart', x: 10, y: 3, solid: true, interactId: 'prop_train_refreshments' },
      { id: 'mt2_banner', kind: 'wall_banner_gx', x: 12, y: 2, solid: false },
      { id: 'mt2_booth2', kind: 'dining_booth', x: 14, y: 3, solid: true },
      { id: 'mt2_clock', kind: 'wall_clock', x: 19, y: 2, solid: false },
      { id: 'mt2_vm', kind: 'vending_machine', x: 21, y: 3, solid: true, interactId: 'prop_train_refreshments' },
      { id: 'mt2_lore', kind: 'bookshelf_lore', x: 23, y: 3, solid: true },
      { id: 'mt2_sofa', kind: 'sofa_cream', x: 3, y: 8, solid: true },
      { id: 'mt2_plant', kind: 'potted_palm', x: 5, y: 7, solid: true },
      { id: 'mt2_chess', kind: 'chess_table', x: 13, y: 7, solid: true, interactId: 'prop_duel_chess' },
      { id: 'mt2_coffee', kind: 'coffee_table', x: 14, y: 8, solid: true },
      { id: 'mt2_scope', kind: 'info_kiosk', x: 22, y: 8, solid: true, interactId: 'prop_train_route_map' },
    ],
    warps: [
      {
        id: 'mt2_to_car1',
        x: 1,
        y: 5,
        targetMap: 'moving_train_car',
        targetX: 23,
        targetY: 5,
        targetFacing: 'left',
        label: 'Coach Car 01',
        triggerOnStep: true,
      },
      {
        id: 'mt2_to_domino',
        x: 22,
        y: 4,
        targetMap: 'domino_station',
        targetX: 8,
        targetY: 5,
        targetFacing: 'down',
        label: 'Disembark to Domino Station Platform',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'train_yugi_talked',
          lockedMessage: 'Rail platform exit opens once you have spoken with the legend in the Lounge Car.',
        },
      },
      {
        id: 'mt2_to_pier',
        x: 24,
        y: 5,
        targetMap: 'academy_harbor',
        targetX: 16,
        targetY: 17,
        targetFacing: 'up',
        label: 'Step onto Academy Ferry Pier',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'train_yugi_talked',
          lockedMessage:
            'Conductor: "Stay inside until we clear the coastal bridge! Speak with the gentleman at the back of the Lounge Car before disembarking."',
        },
      },
    ],
  };
}

/* ============================================================================
 * 19. REGIONAL HARBOR TOWN — PORT MERIDIAN (34 x 22)
 * ============================================================================ */
export function buildRegionalHarborTownMap(): GameMap {
  const W = 34;
  const H = 22;
  const g = fillGrid(W, H, 'path_cobble');
  paintRect(g, 0, 17, W, 5, 'water_deep');
  paintRect(g, 0, 15, W, 2, 'water_shallow');
  paintRect(g, 0, 14, W, 1, 'water_foam_n');
  paintRect(g, 14, 14, 5, 6, 'pier_wood');
  paintRect(g, 14, 20, 5, 1, 'pier_edge');
  paintEllipse(g, 5, 3, 4.5, 2, 'grass_clover');
  paintEllipse(g, 28, 3, 4.5, 2, 'grass_flower');
  paintRect(g, 14, 6, 5, 8, 'plaza_marble');
  paintWindingPath(g, [[2, 1], [10, 7], [16, 8]], 'path_sandstone', 1);
  paintWindingPath(g, [[31, 1], [23, 7], [18, 8]], 'path_sandstone', 1);
  // Harbor Waterfront Road & Pedestrian Zebra Crosswalks
  paintRect(g, 3, 12, 28, 2, 'road_asphalt');
  paintRect(g, 15, 12, 4, 2, 'road_crosswalk');
  paintRect(g, 7, 12, 2, 2, 'road_crosswalk');
  paintRect(g, 25, 12, 2, 2, 'road_crosswalk');
  g[7][16] = 'door_mat';
  g[7][17] = 'door_mat';
  g[1][2] = 'door_mat';
  g[1][31] = 'door_mat';

  return {
    id: 'regional_harbor_town',
    name: 'Port Meridian Waterfront',
    subtitle: 'Unbound Circuit Regional Ferry Port',
    isInterior: false,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#155e75',
    tiles: g,
    defaultSpawn: { x: 16, y: 15, facing: 'up' },
    structures: [
      {
        id: 'rm_arena_hall',
        kind: 'duel_arena_hall',
        x: 12,
        y: 1,
        w: 10,
        h: 6,
        solidRects: [{ x: 12, y: 2, w: 10, h: 5 }],
        label: 'Unbound Regional Arena',
      },
      {
        id: 'rm_cafe',
        kind: 'cafeteria',
        x: 2,
        y: 8,
        w: 7,
        h: 5,
        solidRects: [{ x: 2, y: 9, w: 7, h: 4 }],
        label: 'Harbor Roast Cafe',
      },
      {
        id: 'rm_shop',
        kind: 'card_shop',
        x: 25,
        y: 8,
        w: 7,
        h: 5,
        solidRects: [{ x: 25, y: 9, w: 7, h: 4 }],
        label: 'Circuit Card Exchange',
      },
    ],
    props: [
      { id: 'rm_board', kind: 'notice_board', x: 20, y: 9, solid: true, interactId: 'prop_regional_board' },
      { id: 'rm_gaz', kind: 'gazebo_pergola', x: 21, y: 12, solid: true },
      { id: 'rm_dtbl', kind: 'duel_table', x: 10, y: 12, solid: true },
      { id: 'rm_fb1', kind: 'flower_bed', x: 11, y: 8, solid: true },
      { id: 'rm_fb2', kind: 'flower_bed', x: 22, y: 8, solid: true },
      { id: 'rm_lamp1', kind: 'streetlamp_glow', x: 12, y: 9, solid: true },
      { id: 'rm_lamp2', kind: 'streetlamp_glow', x: 22, y: 9, solid: true },
      { id: 'rm_crate1', kind: 'dock_crate', x: 12, y: 15, solid: true },
      { id: 'rm_crate2', kind: 'dock_crate', x: 20, y: 15, solid: true },
      { id: 'rm_sign_n', kind: 'sign_post', x: 5, y: 2, solid: true, interactId: 'prop_regional_sign' },
      { id: 'rm_limo', kind: 'parked_limo', x: 23, y: 11, solid: true, interactId: 'prop_regional_limo' },
    ],
    warps: [
      { id: 'rm_to_arena_1', x: 16, y: 7, targetMap: 'regional_circuit_arena', targetX: 12, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      { id: 'rm_to_arena_2', x: 17, y: 7, targetMap: 'regional_circuit_arena', targetX: 13, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      { id: 'rm_to_mountain', x: 2, y: 1, targetMap: 'mountain_research_station', targetX: 14, targetY: 17, targetFacing: 'up', label: 'Alpine Cableway to Research Station', triggerOnStep: true },
      { id: 'rm_to_coastal', x: 31, y: 1, targetMap: 'coastal_settlement', targetX: 14, targetY: 16, targetFacing: 'up', label: 'East Road to Tidecrest Village', triggerOnStep: true },
      { id: 'rm_to_domino', x: 15, y: 19, targetMap: 'domino_station', targetX: 12, targetY: 8, targetFacing: 'down', label: 'Mainland Express Ferry to Domino City', triggerOnStep: true },
      { id: 'rm_to_academy', x: 16, y: 19, targetMap: 'academy_harbor', targetX: 16, targetY: 17, targetFacing: 'up', label: 'Academy Hydro-Ferry', triggerOnStep: true },
      { id: 'rm_to_oasis', x: 17, y: 19, targetMap: 'sun_crest_oasis', targetX: 18, targetY: 22, targetFacing: 'up', label: 'Southern Charter Boat -> Sun-Crest Oasis', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 20. REGIONAL CIRCUIT ARENA (26 x 18)
 * ============================================================================ */
export function buildRegionalCircuitArenaMap(): GameMap {
  const W = 26;
  const H = 18;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [6, 11, 15, 20]);
  paintRect(g, 6, 5, 14, 7, 'arena_floor');
  paintRect(g, 6, 8, 14, 1, 'arena_line');
  paintRect(g, 11, 12, 4, 5, 'carpet_gold');
  paintRect(g, 2, 11, 4, 5, 'floor_locker');
  g[16][12] = 'door_mat';
  g[16][13] = 'door_mat';

  return {
    id: 'regional_circuit_arena',
    name: 'Unbound Circuit Regional Stage',
    subtitle: 'Port Meridian Qualifier & Finals Arena',
    isInterior: true,
    parallaxTheme: 'stadium_lights',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 12, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'rca_pod', kind: 'exam_podium', x: 12, y: 4, solid: true, interactId: 'prop_regional_podium' },
      { id: 'rca_holo1', kind: 'holo_projector', x: 5, y: 6, solid: true },
      { id: 'rca_holo2', kind: 'holo_projector', x: 20, y: 6, solid: true },
      { id: 'rca_term', kind: 'duel_terminal', x: 3, y: 8, solid: true, interactId: 'prop_regional_board' },
      { id: 'rca_lock', kind: 'locker_bank', x: 2, y: 12, solid: true },
      { id: 'rca_cool', kind: 'water_cooler', x: 4, y: 12, solid: true, interactId: 'prop_water_cooler' },
      { id: 'rca_sofa', kind: 'sofa_cream', x: 21, y: 13, solid: true },
      { id: 'rca_trophy', kind: 'trophy_case', x: 22, y: 10, solid: true },
    ],
    warps: [
      { id: 'rca_to_town_1', x: 12, y: 16, targetMap: 'regional_harbor_town', targetX: 16, targetY: 8, targetFacing: 'down', triggerOnStep: true },
      { id: 'rca_to_town_2', x: 13, y: 16, targetMap: 'regional_harbor_town', targetX: 17, targetY: 8, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 21. MOUNTAIN RESEARCH STATION (28 x 20)
 * ============================================================================ */
export function buildMountainResearchStationMap(): GameMap {
  const W = 28;
  const H = 20;
  const g = fillGrid(W, H, 'stone_floor');
  paintRect(g, 0, 0, W, 2, 'cliff_wall');
  paintRect(g, 0, 0, 1, H, 'cliff_wall');
  paintRect(g, W - 1, 0, 1, H, 'cliff_wall');
  paintRect(g, 6, 4, 16, 10, 'lab_panel');
  paintWindingPath(g, [[14, 14], [14, 18]], 'cliff_path_step', 1);
  // North Alpine Summit path leading to Starlight Observatory Terrace
  g[2][13] = 'cliff_path_step';
  g[2][14] = 'cliff_path_step';
  g[1][13] = 'stairs_stone';
  g[1][14] = 'stairs_stone';
  g[18][13] = 'door_mat';
  g[18][14] = 'door_mat';

  return {
    id: 'mountain_research_station',
    name: 'Alpine Decision Research Outpost',
    subtitle: 'Original Meridian Behavioral Study Site',
    isInterior: false,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#1e3a5f',
    tiles: g,
    defaultSpawn: { x: 14, y: 17, facing: 'up' },
    structures: [
      {
        id: 'mrs_reactor',
        kind: 'cyber_reactor',
        x: 11,
        y: 3,
        w: 6,
        h: 4,
        solidRects: [{ x: 11, y: 3, w: 6, h: 4 }],
        label: 'Mk-I Array Spire',
      },
    ],
    props: [
      { id: 'mrs_arch1', kind: 'archive_terminal', x: 8, y: 8, solid: true, interactId: 'prop_horizon_log_1' },
      { id: 'mrs_arch2', kind: 'archive_terminal', x: 19, y: 8, solid: true, interactId: 'prop_horizon_log_2' },
      { id: 'mrs_htbl', kind: 'holo_table', x: 14, y: 9, solid: true },
      { id: 'mrs_pine1', kind: 'tree_pine', x: 3, y: 5, solid: true },
      { id: 'mrs_pine2', kind: 'tree_pine', x: 24, y: 5, solid: true },
      { id: 'mrs_pine3', kind: 'tree_pine', x: 4, y: 15, solid: true },
      { id: 'mrs_pine4', kind: 'tree_pine', x: 23, y: 15, solid: true },
    ],
    warps: [
      { id: 'mrs_to_town_1', x: 13, y: 18, targetMap: 'regional_harbor_town', targetX: 2, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'mrs_to_town_2', x: 14, y: 18, targetMap: 'regional_harbor_town', targetX: 2, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'mrs_to_obs_1', x: 13, y: 2, targetMap: 'sky_observatory_terrace', targetX: 12, targetY: 15, targetFacing: 'up', label: 'Ascend to Starlight Observatory', triggerOnStep: true },
      { id: 'mrs_to_obs_2', x: 14, y: 2, targetMap: 'sky_observatory_terrace', targetX: 13, targetY: 15, targetFacing: 'up', label: 'Ascend to Starlight Observatory', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 22. TIDECREST COASTAL SETTLEMENT (30 x 20)
 * ============================================================================ */
export function buildCoastalSettlementMap(): GameMap {
  const W = 30;
  const H = 20;
  const g = fillGrid(W, H, 'grass');
  paintRect(g, 0, 16, W, 4, 'water_deep');
  paintEllipse(g, 15, 16, 15, 3, 'water_shallow');
  paintEllipse(g, 15, 12.5, 15, 2.8, 'sand');
  paintRect(g, 13, 2, 4, 15, 'pier_wood');
  paintRect(g, 13, 17, 4, 1, 'pier_edge');
  paintRect(g, 7, 10, 16, 2, 'beach_boardwalk');
  paintWindingPath(g, [[4, 6], [15, 6], [25, 6]], 'path_sandstone', 1);
  g[2][14] = 'door_mat';
  g[2][15] = 'door_mat';
  seedTerrainVariation(g, 222, { flowerChance: 0.1, shellChance: 0.15 });

  return {
    id: 'coastal_settlement',
    name: 'Tidecrest Fishing Village',
    subtitle: 'Independent Duelist Haven Outside Meridian Coverage',
    isInterior: false,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#0f5e7a',
    tiles: g,
    defaultSpawn: { x: 14, y: 16, facing: 'up' },
    structures: [
      {
        id: 'cs_hut_w',
        kind: 'harbor_warehouse',
        x: 4,
        y: 2,
        w: 6,
        h: 4,
        solidRects: [{ x: 4, y: 3, w: 6, h: 3 }],
        label: 'Tidecrest Boatyard',
      },
      {
        id: 'cs_shrine_e',
        kind: 'shrine_gate',
        x: 20,
        y: 2,
        w: 5,
        h: 4,
        solidRects: [{ x: 20, y: 3, w: 5, h: 3 }],
        label: 'Seaside Duel Shrine',
      },
    ],
    props: [
      { id: 'cs_palm1', kind: 'tree_palm', x: 2, y: 9, solid: true },
      { id: 'cs_palm2', kind: 'tree_palm', x: 27, y: 9, solid: true },
      { id: 'cs_lg', kind: 'lifeguard_tower', x: 8, y: 12, solid: true },
      { id: 'cs_surf', kind: 'surfboard_rack', x: 20, y: 12, solid: true },
      { id: 'cs_gaz', kind: 'gazebo_pergola', x: 5, y: 8, solid: true },
      { id: 'cs_fire', kind: 'campfire', x: 22, y: 9, solid: true, interactId: 'prop_tidecrest_fire' },
      { id: 'cs_chest', kind: 'treasure_chest', x: 26, y: 4, solid: true, interactId: 'chest_tidecrest_cove' },
    ],
    warps: [
      { id: 'cs_to_town_1', x: 14, y: 2, targetMap: 'regional_harbor_town', targetX: 31, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'cs_to_town_2', x: 15, y: 2, targetMap: 'regional_harbor_town', targetX: 31, targetY: 2, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 23. MERIDIAN HQ — 1F SECURITY CONCOURSE (28 x 20)
 * ============================================================================ */
export function buildMeridianHqF1Map(): GameMap {
  const W = 28;
  const H = 20;
  const g = fillGrid(W, H, 'meridian_floor');
  paintRect(g, 0, 0, W, 2, 'meridian_wall');
  paintRect(g, 0, H - 1, W, 1, 'meridian_wall');
  paintRect(g, 0, 0, 1, H, 'meridian_wall');
  paintRect(g, W - 1, 0, 1, H, 'meridian_wall');

  paintRect(g, 11, 3, 6, 15, 'meridian_grid');
  paintRect(g, 4, 8, 20, 2, 'meridian_grid');
  paintRect(g, 2, 12, 5, 6, 'floor_locker');
  g[3][13] = 'door_mat';
  g[3][14] = 'door_mat';
  g[4][18] = 'door_mat';
  g[18][13] = 'door_mat';
  g[18][14] = 'door_mat';

  return {
    id: 'meridian_hq_f1',
    name: 'Meridian HQ — Security Concourse',
    subtitle: 'Crown of Null Infiltration · Sector 1 & Security Elevator',
    isInterior: true,
    buildingId: 'meridian_hq',
    floorNumber: 1,
    dungeonFloor: 'F1',
    parallaxTheme: 'meridian_fortress',
    width: W,
    height: H,
    ambientSky: '#050b18',
    tiles: g,
    defaultSpawn: { x: 13, y: 17, facing: 'up' },
    structures: [],
    props: [
      { id: 'mf1_elev', kind: 'elevator_door', x: 18, y: 3, solid: false },
      { id: 'mf1_term_w', kind: 'archive_terminal', x: 5, y: 5, solid: true, interactId: 'prop_meridian_f1_term' },
      { id: 'mf1_term_e', kind: 'archive_terminal', x: 22, y: 5, solid: true, interactId: 'prop_meridian_f1_log' },
      { id: 'mf1_htbl_e', kind: 'holo_table', x: 22, y: 13, solid: true },
      { id: 'mf1_sofa', kind: 'sofa_blue', x: 21, y: 16, solid: true },
      { id: 'mf1_lock', kind: 'locker_bank', x: 2, y: 13, solid: true },
      { id: 'mf1_cool', kind: 'water_cooler', x: 5, y: 13, solid: true, interactId: 'prop_water_cooler' },
      { id: 'mf1_node1', kind: 'meridian_node', x: 9, y: 12, solid: true },
      { id: 'mf1_node2', kind: 'meridian_node', x: 18, y: 12, solid: true },
    ],
    warps: [
      {
        id: 'mf1_to_f2_1',
        x: 13,
        y: 3,
        targetMap: 'meridian_hq_f2',
        targetX: 13,
        targetY: 16,
        targetFacing: 'up',
        label: 'Ascend to Archive Floor',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'meridian_f1_cleared',
          lockedMessage: 'Blast Elevator Locked — override Security Terminal or defeat Operative Kieran first.',
        },
      },
      {
        id: 'mf1_to_f2_2',
        x: 14,
        y: 3,
        targetMap: 'meridian_hq_f2',
        targetX: 14,
        targetY: 16,
        targetFacing: 'up',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'meridian_f1_cleared',
          lockedMessage: 'Blast Elevator Locked — override Security Terminal or defeat Operative Kieran first.',
        },
      },
      {
        id: 'mf1_elev_panel',
        x: 18,
        y: 4,
        targetMap: 'meridian_hq_f2',
        targetX: 18,
        targetY: 5,
        targetFacing: 'down',
        label: 'Meridian Security Elevator (1F–3F)',
        triggerOnStep: true,
        elevatorBuildingId: 'meridian_hq',
        condition: {
          requiredFlag: 'meridian_f1_cleared',
          lockedMessage: 'Blast Elevator Locked — override Security Terminal or defeat Operative Kieran first.',
        },
      },
      { id: 'mf1_to_harbor_1', x: 13, y: 18, targetMap: 'academy_harbor', targetX: 16, targetY: 20, targetFacing: 'up', triggerOnStep: true },
      { id: 'mf1_to_harbor_2', x: 14, y: 18, targetMap: 'academy_harbor', targetX: 17, targetY: 20, targetFacing: 'up', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 24. MERIDIAN HQ — 2F COGNITIVE ARCHIVES (28 x 20)
 * ============================================================================ */
export function buildMeridianHqF2Map(): GameMap {
  const W = 28;
  const H = 20;
  const g = fillGrid(W, H, 'meridian_floor');
  paintRect(g, 0, 0, W, 2, 'meridian_wall');
  paintRect(g, 0, H - 1, W, 1, 'meridian_wall');
  paintRect(g, 0, 0, 1, H, 'meridian_wall');
  paintRect(g, W - 1, 0, 1, H, 'meridian_wall');
  paintRect(g, 11, 3, 6, 15, 'meridian_grid');
  paintRect(g, 3, 9, 22, 2, 'lab_hazard');
  g[3][13] = 'door_mat';
  g[3][14] = 'door_mat';
  g[4][18] = 'door_mat';
  g[18][13] = 'door_mat';
  g[18][14] = 'door_mat';

  return {
    id: 'meridian_hq_f2',
    name: 'Meridian HQ — Cognitive Archives',
    subtitle: 'Crown of Null Infiltration · Sector 2 & Security Elevator',
    isInterior: true,
    buildingId: 'meridian_hq',
    floorNumber: 2,
    dungeonFloor: 'F2',
    parallaxTheme: 'meridian_fortress',
    width: W,
    height: H,
    ambientSky: '#070f21',
    tiles: g,
    defaultSpawn: { x: 13, y: 16, facing: 'up' },
    structures: [],
    props: [
      { id: 'mf2_elev', kind: 'elevator_door', x: 18, y: 3, solid: false },
      { id: 'mf2_arch_w', kind: 'archive_terminal', x: 5, y: 5, solid: true, interactId: 'prop_meridian_f2_west' },
      { id: 'mf2_arch_e', kind: 'archive_terminal', x: 22, y: 5, solid: true, interactId: 'prop_meridian_f2_east' },
      { id: 'mf2_carrel_w', kind: 'study_carrel', x: 2, y: 4, solid: true },
      { id: 'mf2_carrel_e', kind: 'study_carrel', x: 24, y: 4, solid: true },
      { id: 'mf2_holo_c', kind: 'holo_projector', x: 14, y: 11, solid: true },
      { id: 'mf2_htbl', kind: 'holo_table', x: 4, y: 16, solid: true },
      { id: 'mf2_node_w', kind: 'meridian_node', x: 7, y: 14, solid: true },
      { id: 'mf2_node_e', kind: 'meridian_node', x: 21, y: 14, solid: true },
    ],
    warps: [
      {
        id: 'mf2_to_core_1',
        x: 13,
        y: 3,
        targetMap: 'meridian_hq_core',
        targetX: 12,
        targetY: 16,
        targetFacing: 'up',
        label: 'Enter Crown of Null Core',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'meridian_f2_cleared',
          lockedMessage: 'Core Airlock Sealed — disable Archive Lock or defeat Operative Sable.',
        },
      },
      {
        id: 'mf2_to_core_2',
        x: 14,
        y: 3,
        targetMap: 'meridian_hq_core',
        targetX: 13,
        targetY: 16,
        targetFacing: 'up',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'meridian_f2_cleared',
          lockedMessage: 'Core Airlock Sealed — disable Archive Lock or defeat Operative Sable.',
        },
      },
      {
        id: 'mf2_elev_panel',
        x: 18,
        y: 4,
        targetMap: 'meridian_hq_core',
        targetX: 18,
        targetY: 5,
        targetFacing: 'down',
        label: 'Meridian Security Elevator (1F–3F)',
        triggerOnStep: true,
        elevatorBuildingId: 'meridian_hq',
        condition: {
          requiredFlag: 'meridian_f2_cleared',
          lockedMessage: 'Core Airlock Sealed — disable Archive Lock or defeat Operative Sable.',
        },
      },
      { id: 'mf2_to_f1_1', x: 13, y: 18, targetMap: 'meridian_hq_f1', targetX: 13, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'mf2_to_f1_2', x: 14, y: 18, targetMap: 'meridian_hq_f1', targetX: 14, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 25. MERIDIAN HQ — 3F CROWN OF NULL CORE (26 x 19)
 * ============================================================================ */
export function buildMeridianHqCoreMap(): GameMap {
  const W = 26;
  const H = 19;
  const g = fillGrid(W, H, 'meridian_floor');
  paintRect(g, 0, 0, W, 2, 'meridian_wall');
  paintRect(g, 0, H - 1, W, 1, 'meridian_wall');
  paintRect(g, 0, 0, 1, H, 'meridian_wall');
  paintRect(g, W - 1, 0, 1, H, 'meridian_wall');
  paintRect(g, 6, 4, 14, 9, 'arena_floor');
  paintRect(g, 6, 8, 14, 1, 'meridian_grid');
  paintRect(g, 11, 13, 4, 5, 'meridian_grid');
  g[4][18] = 'door_mat';
  g[17][12] = 'door_mat';
  g[17][13] = 'door_mat';

  return {
    id: 'meridian_hq_core',
    name: 'Crown of Null — Central Core',
    subtitle: 'Meridian Prediction Nexus · Final Confrontation',
    isInterior: true,
    buildingId: 'meridian_hq',
    floorNumber: 3,
    dungeonFloor: 'CORE',
    parallaxTheme: 'meridian_fortress',
    width: W,
    height: H,
    ambientSky: '#020617',
    tiles: g,
    defaultSpawn: { x: 12, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'mcore_elev', kind: 'elevator_door', x: 18, y: 3, solid: false },
      { id: 'mcore_node_nw', kind: 'meridian_node', x: 4, y: 4, solid: true },
      { id: 'mcore_node_ne', kind: 'meridian_node', x: 21, y: 4, solid: true },
      { id: 'mcore_node_sw', kind: 'meridian_node', x: 4, y: 13, solid: true },
      { id: 'mcore_node_se', kind: 'meridian_node', x: 21, y: 13, solid: true },
      { id: 'mcore_console', kind: 'archive_terminal', x: 13, y: 3, solid: true, interactId: 'prop_crown_control_console' },
    ],
    warps: [
      { id: 'mcore_to_f2_1', x: 12, y: 17, targetMap: 'meridian_hq_f2', targetX: 13, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'mcore_to_f2_2', x: 13, y: 17, targetMap: 'meridian_hq_f2', targetX: 14, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      {
        id: 'mcore_elev_panel',
        x: 18,
        y: 4,
        targetMap: 'meridian_hq_f2',
        targetX: 18,
        targetY: 5,
        targetFacing: 'down',
        label: 'Meridian Security Elevator (1F–3F)',
        triggerOnStep: true,
        elevatorBuildingId: 'meridian_hq',
      },
    ],
  };
}

/* ============================================================================
 * 26. POST-GAME DUELIST SANCTUARY (28 x 20)
 * ============================================================================ */
export function buildPostGameSanctuaryMap(): GameMap {
  const W = 28;
  const H = 20;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [6, 11, 16, 21]);
  paintRect(g, 6, 5, 16, 8, 'temple_obsidian');
  paintRect(g, 11, 13, 6, 5, 'carpet_gold');
  g[18][13] = 'door_mat';
  g[18][14] = 'door_mat';

  return {
    id: 'postgame_sanctuary',
    name: 'Sanctuary of Unbound Champions',
    subtitle: 'Post-Game Challenge Sanctum & Legacy Hall',
    isInterior: true,
    isSecret: true,
    parallaxTheme: 'ancient_ruins',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 13, y: 16, facing: 'up' },
    structures: [],
    props: [
      { id: 'pg_pillar_nw', kind: 'pillar', x: 5, y: 5, solid: true },
      { id: 'pg_pillar_ne', kind: 'pillar', x: 22, y: 5, solid: true },
      { id: 'pg_trophy_w', kind: 'trophy_case', x: 9, y: 4, solid: true, interactId: 'prop_sanctuary_chronicle' },
      { id: 'pg_trophy_e', kind: 'trophy_case', x: 18, y: 4, solid: true, interactId: 'prop_sanctuary_chronicle' },
      { id: 'pg_portal', kind: 'portal_stone', x: 13, y: 4, solid: true, interactId: 'prop_sanctuary_monolith' },
      { id: 'pg_sofa_w', kind: 'sofa_cream', x: 2, y: 10, solid: true },
      { id: 'pg_piano', kind: 'piano_grand', x: 24, y: 5, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'pg_chess', kind: 'chess_table', x: 24, y: 13, solid: true, interactId: 'prop_duel_chess' },
      { id: 'pg_palm_w', kind: 'potted_palm', x: 2, y: 16, solid: true },
      { id: 'pg_palm_e', kind: 'potted_palm', x: 25, y: 16, solid: true },
    ],
    warps: [
      // Returns north of plaza_fountain (solidRects x:23..26, y:20..22) onto unobstructed marble plaza
      { id: 'pg_to_plaza_1', x: 13, y: 18, targetMap: 'academy_plaza', targetX: 24, targetY: 17, targetFacing: 'down', triggerOnStep: true },
      { id: 'pg_to_plaza_2', x: 14, y: 18, targetMap: 'academy_plaza', targetX: 25, targetY: 17, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 27. KAIBACORP CHAUFFEUR LIMO INTERIOR (14 x 9) — Accessible Vehicle Cabin
 * ============================================================================ */
export function buildKaibaLimoInteriorMap(): GameMap {
  const W = 14;
  const H = 9;
  const g = fillGrid(W, H, 'wood_floor_dark');
  paintRect(g, 0, 0, W, 2, 'train_wall');
  paintRect(g, 0, H - 1, W, 1, 'train_wall');
  paintRect(g, 0, 0, 1, H, 'train_wall');
  paintRect(g, W - 1, 0, 1, H, 'train_wall');
  for (let wx = 3; wx <= 10; wx += 2) {
    g[1][wx] = 'train_window';
  }
  paintRect(g, 2, 4, W - 4, 1, 'carpet_blue');
  g[7][6] = 'door_mat';
  g[7][7] = 'door_mat';

  return {
    id: 'kaiba_limo_interior',
    name: 'KaibaCorp Chauffeur Limo',
    subtitle: 'Executive Duel Transit Cabin · Holo-GPS Navigation',
    isInterior: true,
    parallaxTheme: 'train_countryside',
    width: W,
    height: H,
    ambientSky: '#091529',
    tiles: g,
    defaultSpawn: { x: 6, y: 6, facing: 'up' },
    structures: [],
    props: [
      { id: 'limo_gps', kind: 'duel_terminal', x: 6, y: 2, solid: true, interactId: 'prop_limo_gps' },
      { id: 'limo_sofa_l', kind: 'sofa_blue', x: 3, y: 3, solid: true },
      { id: 'limo_sofa_r', kind: 'sofa_blue', x: 10, y: 3, solid: true },
      { id: 'limo_tea', kind: 'coffee_table', x: 6, y: 3, solid: true, interactId: 'prop_train_refreshments' },
      { id: 'limo_case', kind: 'deck_case_personal', x: 11, y: 6, solid: true },
    ],
    warps: [
      { id: 'limo_exit_1', x: 6, y: 7, targetMap: 'domino_city', targetX: 31, targetY: 15, targetFacing: 'down', label: 'Step Out to Domino City', triggerOnStep: true },
      { id: 'limo_exit_2', x: 7, y: 7, targetMap: 'domino_city', targetX: 31, targetY: 15, targetFacing: 'down', label: 'Step Out to Domino City', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 28. SUN-CREST OASIS & GREAT PYRAMID FORECOURT (38 x 26)
 * ============================================================================ */
export function buildSunCrestOasisMap(): GameMap {
  const W = 38;
  const H = 26;
  const g = fillGrid(W, H, 'desert_sand_dune');
  paintRect(g, 0, 21, W, 5, 'water_deep');
  paintRect(g, 0, 19, W, 2, 'water_shallow');
  paintRect(g, 0, 18, W, 1, 'sand');
  paintEllipse(g, 8, 12, 4.5, 2.8, 'water_shallow');
  paintEllipse(g, 8, 12, 5.8, 3.6, 'grass_moss');
  paintEllipse(g, 8, 12, 4.0, 2.3, 'water_shallow');
  // Sandstone ceremonial causeway leading to Great Pyramid portal
  paintRect(g, 16, 10, 6, 9, 'path_sandstone');
  paintRect(g, 15, 11, 8, 2, 'pyramid_stone');
  paintWindingPath(g, [[16, 14], [11, 14]], 'path_sandstone', 0);
  paintWindingPath(g, [[22, 14], [29, 13]], 'path_sandstone', 1);
  // Charter boat pier on south shore
  paintRect(g, 17, 19, 3, 5, 'pier_wood');
  paintRect(g, 17, 24, 3, 1, 'pier_edge');
  g[10][18] = 'door_mat';
  g[10][19] = 'door_mat';

  return {
    id: 'sun_crest_oasis',
    name: 'Sun-Crest Oasis & Great Pyramid',
    subtitle: 'Golden Sands Colonnade · Ancient Duel Monument',
    isInterior: false,
    parallaxTheme: 'ancient_ruins',
    width: W,
    height: H,
    ambientSky: '#d97706',
    tiles: g,
    defaultSpawn: { x: 18, y: 21, facing: 'up' },
    structures: [
      {
        id: 'sco_pyramid',
        kind: 'great_pyramid',
        x: 13,
        y: 2,
        w: 12,
        h: 8,
        solidRects: [{ x: 13, y: 3, w: 12, h: 7 }],
        label: 'Great Pyramid of Sun-Crest',
      },
    ],
    props: [
      { id: 'sco_sphinx_w', kind: 'sphinx_statue', x: 14, y: 12, solid: true, interactId: 'prop_oasis_sphinx_w' },
      { id: 'sco_sphinx_e', kind: 'sphinx_statue', x: 23, y: 12, solid: true, interactId: 'prop_oasis_sphinx_e' },
      { id: 'sco_palm1', kind: 'tree_palm', x: 4, y: 10, solid: true },
      { id: 'sco_palm2', kind: 'tree_palm', x: 12, y: 9, solid: true },
      { id: 'sco_palm3', kind: 'tree_palm', x: 5, y: 16, solid: true },
      { id: 'sco_palm4', kind: 'tree_palm', x: 28, y: 16, solid: true },
      { id: 'sco_ruin1', kind: 'ruin_pillar', x: 15, y: 16, solid: true },
      { id: 'sco_ruin2', kind: 'ruin_pillar', x: 22, y: 16, solid: true },
      { id: 'sco_umb', kind: 'umbrella_beach', x: 28, y: 12, solid: true },
      { id: 'sco_tea', kind: 'tea_table', x: 29, y: 14, solid: true },
      { id: 'sco_fire', kind: 'campfire', x: 31, y: 14, solid: true },
      { id: 'sco_chest', kind: 'treasure_chest', x: 33, y: 9, solid: true, interactId: 'chest_sun_crest_oasis' },
      { id: 'sco_sign', kind: 'sign_post', x: 15, y: 18, solid: true, interactId: 'sign_sun_crest_oasis' },
      { id: 'sco_limo', kind: 'parked_limo', x: 25, y: 17, solid: true, interactId: 'prop_oasis_limo' },
    ],
    warps: [
      { id: 'sco_enter_pyr_1', x: 18, y: 10, targetMap: 'pyramid_chamber_f1', targetX: 12, targetY: 16, targetFacing: 'up', label: 'Enter Great Pyramid Hall', triggerOnStep: true },
      { id: 'sco_enter_pyr_2', x: 19, y: 10, targetMap: 'pyramid_chamber_f1', targetX: 13, targetY: 16, targetFacing: 'up', label: 'Enter Great Pyramid Hall', triggerOnStep: true },
      { id: 'sco_to_harbor', x: 18, y: 24, targetMap: 'academy_harbor', targetX: 18, targetY: 22, targetFacing: 'up', label: 'Charter Boat -> Academy Harbor', triggerOnStep: true },
      { id: 'sco_to_regional', x: 19, y: 24, targetMap: 'regional_harbor_town', targetX: 17, targetY: 18, targetFacing: 'up', label: 'Charter Boat -> Port Meridian', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 29. GREAT PYRAMID — HALL OF JUDGMENT F1 (26 x 20)
 * ============================================================================ */
export function buildPyramidChamberF1Map(): GameMap {
  const W = 26;
  const H = 20;
  const g = fillGrid(W, H, 'pyramid_stone');
  paintRect(g, 0, 0, W, 2, 'pyramid_wall');
  paintRect(g, 0, H - 1, W, 1, 'pyramid_wall');
  paintRect(g, 0, 0, 1, H, 'pyramid_wall');
  paintRect(g, W - 1, 0, 1, H, 'pyramid_wall');
  paintRect(g, 11, 3, 4, 15, 'pyramid_carpet');
  paintRect(g, 5, 9, 16, 2, 'pyramid_carpet');
  g[3][12] = 'door_mat';
  g[3][13] = 'door_mat';
  g[18][12] = 'door_mat';
  g[18][13] = 'door_mat';

  return {
    id: 'pyramid_chamber_f1',
    name: 'Great Pyramid — Hall of Judgment',
    subtitle: 'Sun-Crest Pyramid · Trial of Ma’at & Ancient Relics',
    isInterior: true,
    parallaxTheme: 'ancient_ruins',
    width: W,
    height: H,
    ambientSky: '#291a0a',
    tiles: g,
    defaultSpawn: { x: 12, y: 16, facing: 'up' },
    structures: [],
    props: [
      { id: 'pf1_scales', kind: 'maat_scales', x: 12, y: 6, solid: true, interactId: 'prop_pyramid_maat_scales' },
      { id: 'pf1_sphinx_w', kind: 'sphinx_statue', x: 7, y: 6, solid: true },
      { id: 'pf1_sphinx_e', kind: 'sphinx_statue', x: 18, y: 6, solid: true },
      { id: 'pf1_sarc_w', kind: 'pharaoh_sarcophagus', x: 4, y: 13, solid: true, interactId: 'prop_pyramid_tablet_w' },
      { id: 'pf1_sarc_e', kind: 'pharaoh_sarcophagus', x: 21, y: 13, solid: true, interactId: 'prop_pyramid_tablet_e' },
      { id: 'pf1_torch_nw', kind: 'torch_stand', x: 9, y: 4, solid: true },
      { id: 'pf1_torch_ne', kind: 'torch_stand', x: 16, y: 4, solid: true },
      { id: 'pf1_torch_sw', kind: 'torch_stand', x: 9, y: 15, solid: true },
      { id: 'pf1_torch_se', kind: 'torch_stand', x: 16, y: 15, solid: true },
      { id: 'pf1_chest', kind: 'treasure_chest', x: 3, y: 4, solid: true, interactId: 'chest_pyramid_f1' },
    ],
    warps: [
      {
        id: 'pf1_to_sanctum_1',
        x: 12,
        y: 3,
        targetMap: 'pyramid_throne_sanctum',
        targetX: 12,
        targetY: 16,
        targetFacing: 'up',
        label: 'Enter Sun-King Sanctum',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'pyramid_scales_solved',
          lockedMessage: 'Golden Sandstone Seal: Inspect the Scales of Ma’at at center hall to balance Truth and pass.',
        },
      },
      {
        id: 'pf1_to_sanctum_2',
        x: 13,
        y: 3,
        targetMap: 'pyramid_throne_sanctum',
        targetX: 13,
        targetY: 16,
        targetFacing: 'up',
        label: 'Enter Sun-King Sanctum',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'pyramid_scales_solved',
          lockedMessage: 'Golden Sandstone Seal: Inspect the Scales of Ma’at at center hall to balance Truth and pass.',
        },
      },
      { id: 'pf1_to_oasis_1', x: 12, y: 18, targetMap: 'sun_crest_oasis', targetX: 18, targetY: 11, targetFacing: 'down', triggerOnStep: true },
      { id: 'pf1_to_oasis_2', x: 13, y: 18, targetMap: 'sun_crest_oasis', targetX: 19, targetY: 11, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 30. GREAT PYRAMID — SUN-KING SANCTUM (26 x 20)
 * ============================================================================ */
export function buildPyramidThroneSanctumMap(): GameMap {
  const W = 26;
  const H = 20;
  const g = fillGrid(W, H, 'pyramid_stone');
  paintRect(g, 0, 0, W, 2, 'pyramid_wall');
  paintRect(g, 0, H - 1, W, 1, 'pyramid_wall');
  paintRect(g, 0, 0, 1, H, 'pyramid_wall');
  paintRect(g, W - 1, 0, 1, H, 'pyramid_wall');
  paintRect(g, 6, 5, 14, 9, 'temple_obsidian');
  paintRect(g, 11, 12, 4, 6, 'pyramid_carpet');
  g[18][12] = 'door_mat';
  g[18][13] = 'door_mat';

  return {
    id: 'pyramid_throne_sanctum',
    name: 'Great Pyramid — Sun-King Sanctum',
    subtitle: 'Inner Royal Chamber · Throne of Horus & Guardian Trial',
    isInterior: true,
    parallaxTheme: 'ancient_ruins',
    width: W,
    height: H,
    ambientSky: '#1c1008',
    tiles: g,
    defaultSpawn: { x: 12, y: 16, facing: 'up' },
    structures: [],
    props: [
      { id: 'pts_sarc', kind: 'pharaoh_sarcophagus', x: 12, y: 4, solid: true, interactId: 'prop_sanctum_throne' },
      { id: 'pts_scales_w', kind: 'maat_scales', x: 8, y: 5, solid: true },
      { id: 'pts_scales_e', kind: 'maat_scales', x: 17, y: 5, solid: true },
      { id: 'pts_torch1', kind: 'torch_stand', x: 6, y: 6, solid: true },
      { id: 'pts_torch2', kind: 'torch_stand', x: 19, y: 6, solid: true },
      { id: 'pts_torch3', kind: 'torch_stand', x: 6, y: 13, solid: true },
      { id: 'pts_torch4', kind: 'torch_stand', x: 19, y: 13, solid: true },
      { id: 'pts_chest', kind: 'treasure_chest', x: 22, y: 4, solid: true, interactId: 'chest_pyramid_sanctum' },
    ],
    warps: [
      { id: 'pts_to_f1_1', x: 12, y: 18, targetMap: 'pyramid_chamber_f1', targetX: 12, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'pts_to_f1_2', x: 13, y: 18, targetMap: 'pyramid_chamber_f1', targetX: 13, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 31. ALPINE STARLIGHT OBSERVATORY TERRACE (26 x 18)
 * ============================================================================ */
export function buildSkyObservatoryTerraceMap(): GameMap {
  const W = 26;
  const H = 18;
  const g = fillGrid(W, H, 'stone_floor');
  paintRect(g, 0, 0, W, 2, 'balustrade_marble');
  paintRect(g, 0, 0, 1, H, 'balustrade_marble');
  paintRect(g, W - 1, 0, 1, H, 'balustrade_marble');
  paintRect(g, 7, 5, 12, 8, 'plaza_marble');
  paintRect(g, 11, 13, 4, 4, 'stairs_stone');
  g[16][12] = 'door_mat';
  g[16][13] = 'door_mat';

  return {
    id: 'sky_observatory_terrace',
    name: 'Alpine Starlight Observatory',
    subtitle: 'Summit Celestial Deck · High-Altitude Duel Vantage',
    isInterior: false,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 12, y: 15, facing: 'up' },
    structures: [
      {
        id: 'sot_dome',
        kind: 'observatory_dome',
        x: 9,
        y: 2,
        w: 8,
        h: 6,
        solidRects: [{ x: 9, y: 3, w: 8, h: 5 }],
        label: 'Celestial Observatory Dome',
      },
    ],
    props: [
      { id: 'sot_scope_w', kind: 'telescope_solid', x: 5, y: 6, solid: true, interactId: 'prop_sky_telescope' },
      { id: 'sot_scope_e', kind: 'telescope_solid', x: 20, y: 6, solid: true, interactId: 'prop_sky_telescope' },
      { id: 'sot_chart', kind: 'star_chart_console', x: 12, y: 9, solid: true, interactId: 'prop_star_chart_console' },
      { id: 'sot_bench_w', kind: 'bench_h', x: 4, y: 12, solid: true },
      { id: 'sot_bench_e', kind: 'bench_h', x: 19, y: 12, solid: true },
      { id: 'sot_chest', kind: 'treasure_chest', x: 22, y: 4, solid: true, interactId: 'chest_sky_observatory' },
      { id: 'sot_pine1', kind: 'tree_pine', x: 3, y: 4, solid: true },
      { id: 'sot_pine2', kind: 'tree_pine', x: 23, y: 10, solid: true },
    ],
    warps: [
      { id: 'sot_to_mrs_1', x: 12, y: 16, targetMap: 'mountain_research_station', targetX: 13, targetY: 3, targetFacing: 'down', triggerOnStep: true },
      { id: 'sot_to_mrs_2', x: 13, y: 16, targetMap: 'mountain_research_station', targetX: 14, targetY: 3, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}
