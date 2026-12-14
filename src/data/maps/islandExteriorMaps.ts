/**
 * 1:1 Yu-Gi-Oh! GX Duel Academy Island Exterior Maps (13 Districts)
 * Faithfully arranged to match the official Duel Academy aerial map:
 *   West Offshore Island:   academy_harbor (Twin Helipads, Ferry Pier, Depot, Lighthouse)
 *   Suspension Link:        harbor_bridge (Channel Span & West Coast Cliff Stairs)
 *   NW Coastal Ridge:       slifer_district (Slifer Red Lodge, Cliff Duel Terrace & Outdoor Hearth)
 *   West-Central Terrace:   ra_district (5-Story Honor Villa, Botanical Study Courtyard & Fountain)
 *   Center-North Citadel:   academy_plaza (Main Academy Twin-Spire Citadel, Arena, Shops, Cafeteria, Library)
 *   South Lagoon & Falls:   obelisk_district (Boys Chateau + Lagoon Bridge + Girls Rose Villa + Twin Waterfalls)
 *   SE Sandy Crescent:      beach_cove (White Sand Cove, Lifeguard Tower, Surfboards, Cabanas & Boardwalk)
 *   Far East Headland:      infirmary_cape (Elevated Flying-Saucer Medical Pavilion & Recovery Gardens)
 *   East Woods & Ruin:      abandoned_grounds (Old Obelisk Blue Dorm, Ruin Colonnade & Bunker Access)
 *   North / NE Wilds:       volcano_ridge, forest_lake, spirit_cavern, camula_castle
 */

import type { GameMap } from '../../types/game';
import {
  fillGrid,
  paintEllipse,
  paintRect,
  paintWindingPath,
  seedTerrainVariation,
} from './helpers';

/* ============================================================================
 * 1. ACADEMY HARBOR ISLAND (38 x 26) — Offshore Arrival Isle, Twin Helipads & Ferry Pier
 * ============================================================================ */
export function buildHarborMap(): GameMap {
  const W = 38;
  const H = 26;
  const g = fillGrid(W, H, 'water_deep');

  // Sculpted offshore island shoreline with sandy coves & emerald interior
  paintEllipse(g, 16, 10, 14.5, 9.2, 'water_shallow');
  paintEllipse(g, 16, 10, 12.8, 7.8, 'sand');
  paintEllipse(g, 16, 9.5, 11.6, 6.8, 'grass');
  paintEllipse(g, 29, 7.5, 4.5, 3.8, 'grass');

  // Northwest KaibaCorp Twin-Helipad Landing Apron with sandstone approach curb
  paintRect(g, 5, 3, 12, 7, 'helipad_tile');
  paintRect(g, 6, 10, 10, 1, 'plaza_trim');

  // Paved sandstone & cobble promenades connecting Helipads -> Depot -> Ferry Pier -> Bridge
  paintWindingPath(g, [[10, 11], [16, 11], [17, 14]], 'path_sandstone', 1);
  paintWindingPath(g, [[16, 11], [23, 10], [28, 11], [37, 11]], 'path_cobble', 1);
  paintWindingPath(g, [[16, 10], [21, 7], [23, 7]], 'path_sandstone', 1);
  paintWindingPath(g, [[13, 12], [11, 15], [8, 15]], 'path_dirt', 0);

  // Northeast Harbor Depot Warehouse forecourt
  paintRect(g, 19, 3, 7, 4, 'plaza_marble');
  paintRect(g, 20, 7, 5, 1, 'plaza_paver');
  g[7][22] = 'door_mat';

  // Southern Grand Ferry Pier + Eastern Lighthouse Observation Deck
  paintRect(g, 15, 14, 4, 9, 'pier_wood');
  paintRect(g, 15, 23, 4, 1, 'pier_edge');
  paintRect(g, 11, 14, 4, 3, 'beach_boardwalk'); // Seaside traveler pergola deck

  // Western Secret Spirit-Isle Skiff Mooring
  paintRect(g, 6, 15, 3, 2, 'pier_wood');
  paintRect(g, 6, 17, 3, 1, 'pier_edge');

  // Eastern Lighthouse Bluff
  paintRect(g, 28, 4, 5, 4, 'plaza_marble');
  paintWindingPath(g, [[28, 11], [30, 8]], 'path_sandstone', 0);

  // Suspension Bridge Departure Apron on East Shore
  paintRect(g, 29, 10, 9, 3, 'bridge_cable');

  // Harbor Shuttle Road & Pedestrian Zebra Crosswalk linking Helipads, Depot & Pier
  paintRect(g, 14, 10, 12, 2, 'road_asphalt');
  paintRect(g, 16, 10, 2, 2, 'road_crosswalk');

  seedTerrainVariation(g, 101, { flowerChance: 0.09, cloverChance: 0.15, shellChance: 0.14 });

  return {
    id: 'academy_harbor',
    name: 'Academy Harbor Island',
    subtitle: 'Offshore Arrival Isle · Twin Helipads, Ferry Pier & Bridge',
    isInterior: false,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#1e699c',
    tiles: g,
    defaultSpawn: { x: 16, y: 17, facing: 'up' },
    structures: [
      {
        id: 'helipad_west',
        kind: 'helipad_pad',
        x: 5,
        y: 3,
        w: 5,
        h: 4,
        solidRects: [],
        label: 'Helipad Alpha',
      },
      {
        id: 'helipad_east',
        kind: 'helipad_pad',
        x: 11,
        y: 3,
        w: 5,
        h: 4,
        solidRects: [],
        label: 'Helipad Beta',
      },
      {
        id: 'harbor_depot',
        kind: 'harbor_warehouse',
        x: 19,
        y: 2,
        w: 6,
        h: 5,
        solidRects: [{ x: 19, y: 3, w: 6, h: 4 }],
        label: 'Harbor Logistics Depot',
      },
      {
        id: 'ferry',
        kind: 'ferry_boat',
        x: 19,
        y: 16,
        w: 7,
        h: 4,
        solidRects: [{ x: 19, y: 16, w: 7, h: 4 }],
        label: 'KaibaCorp Express Ferry',
      },
      {
        id: 'harbor_bridge_gate',
        kind: 'suspension_bridge_tower',
        x: 31,
        y: 7,
        w: 5,
        h: 4,
        solidRects: [
          { x: 31, y: 9, w: 1, h: 1 },
          { x: 35, y: 9, w: 1, h: 1 },
        ],
        label: 'West Bridge Tower',
      },
    ],
    props: [
      { id: 'hb_lh', kind: 'lighthouse', x: 30, y: 5, solid: true, interactId: 'harbor_lighthouse_sign' },
      { id: 'hb_gaz', kind: 'gazebo_pergola', x: 12, y: 14, solid: true, interactId: 'harbor_traveler_pergola' },
      { id: 'hb_dtbl', kind: 'duel_table', x: 26, y: 8, solid: true, interactId: 'harbor_duel_table' },
      { id: 'hb_sign', kind: 'sign_post', x: 14, y: 13, solid: true, interactId: 'sign_harbor' },
      { id: 'hb_board', kind: 'notice_board', x: 24, y: 9, solid: true, interactId: 'board_harbor' },
      { id: 'hb_kiosk', kind: 'info_kiosk', x: 13, y: 11, solid: true, interactId: 'kiosk_welcome' },
      { id: 'hb_umb1', kind: 'umbrella_beach', x: 10, y: 15, solid: true },
      { id: 'hb_fb1', kind: 'flower_bed', x: 28, y: 6, solid: true },
      { id: 'hb_palm1', kind: 'tree_palm', x: 8, y: 12, solid: true },
      { id: 'hb_palm2', kind: 'tree_palm', x: 25, y: 14, solid: true },
      { id: 'hb_lamp1', kind: 'streetlamp_glow', x: 15, y: 14, solid: true },
      { id: 'hb_lamp2', kind: 'streetlamp_glow', x: 18, y: 14, solid: true },
      { id: 'hb_lamp3', kind: 'streetlamp_glow', x: 29, y: 9, solid: true },
      { id: 'hb_bol1', kind: 'mooring_bollard', x: 15, y: 19, solid: false },
      { id: 'hb_bol2', kind: 'mooring_bollard', x: 18, y: 19, solid: false },
      { id: 'hb_life', kind: 'lifebuoy', x: 15, y: 16, solid: false },
      { id: 'hb_cr1', kind: 'dock_crate', x: 25, y: 6, solid: true },
      { id: 'hb_anc', kind: 'anchor_prop', x: 18, y: 7, solid: true },
      { id: 'hb_rk1', kind: 'rock', x: 4, y: 14, solid: true },
      { id: 'hb_rk2', kind: 'rock', x: 27, y: 16, solid: true },
      { id: 'hb_taxi', kind: 'parked_taxi', x: 24, y: 12, solid: true, interactId: 'prop_harbor_shuttle_cab' },
      { id: 'hb_bikes', kind: 'bike_rack', x: 14, y: 12, solid: true, interactId: 'prop_harbor_bike_rack' },
    ],
    warps: [
      { id: 'to_bridge_1', x: 37, y: 10, targetMap: 'harbor_bridge', targetX: 2, targetY: 9, targetFacing: 'right', label: 'Suspension Bridge -> Duel Academy Island', triggerOnStep: true },
      { id: 'to_bridge_2', x: 37, y: 11, targetMap: 'harbor_bridge', targetX: 2, targetY: 10, targetFacing: 'right', label: 'Suspension Bridge -> Duel Academy Island', triggerOnStep: true },
      { id: 'to_bridge_3', x: 37, y: 12, targetMap: 'harbor_bridge', targetX: 2, targetY: 11, targetFacing: 'right', label: 'Suspension Bridge -> Duel Academy Island', triggerOnStep: true },
      { id: 'enter_harbor_warehouse', x: 22, y: 7, targetMap: 'harbor_warehouse_interior', targetX: 11, targetY: 14, targetFacing: 'up', label: 'Enter Harbor Logistics Depot', triggerOnStep: true },
      {
        id: 'to_mist_isle_weather',
        x: 6,
        y: 17,
        targetMap: 'misty_spirit_isle',
        targetX: 12,
        targetY: 16,
        targetFacing: 'up',
        label: 'Sail Spirit Skiff (Weather/Compass)',
        triggerOnStep: true,
        condition: {
          allowedWeather: ['fog', 'rain', 'heavy_rain', 'storm'],
          lockedMessage:
            'Sea current is too clear! Sail during Fog, Rain, Storm, Night (east mooring), or with a Spirit Compass.',
        },
      },
      {
        id: 'to_mist_isle_night',
        x: 8,
        y: 17,
        targetMap: 'misty_spirit_isle',
        targetX: 12,
        targetY: 16,
        targetFacing: 'up',
        label: 'Sail Spirit Skiff (Night/Compass)',
        triggerOnStep: true,
        condition: {
          allowedTimes: ['night'],
          lockedMessage:
            'The starlight mooring opens at Night (or use the west mooring in Fog/Rain/Storm, or hold a Spirit Compass).',
        },
      },
      {
        id: 'to_regional_harbor',
        x: 17,
        y: 23,
        targetMap: 'regional_harbor_town',
        targetX: 15,
        targetY: 15,
        targetFacing: 'up',
        label: 'Board Regional Circuit Ferry',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'saga5_unlocked',
          lockedMessage: 'Regional Hydro-Ferry — Opens during Saga 5: The Unbound Circuit.',
        },
      },
      {
        id: 'hb_to_train_lounge',
        x: 15,
        y: 23,
        targetMap: 'moving_train_lounge',
        targetX: 23,
        targetY: 5,
        targetFacing: 'left',
        label: 'Board Parked Express Observation Lounge',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'train_yugi_talked',
          lockedMessage: 'Express Rail Lounge is docked for cleared academy students.',
        },
      },
      {
        id: 'to_domino_express',
        x: 16,
        y: 23,
        targetMap: 'domino_station',
        targetX: 12,
        targetY: 8,
        targetFacing: 'down',
        label: 'Return Ferry to Domino City Station',
        triggerOnStep: true,
      },
      {
        id: 'to_meridian_hq_dock',
        x: 17,
        y: 21,
        targetMap: 'meridian_hq_f1',
        targetX: 13,
        targetY: 17,
        targetFacing: 'up',
        label: 'Board Stealth Craft to Meridian HQ',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'saga10_unlocked',
          lockedMessage: 'Offshore Patrol Zone — Stealth passage unlocks during Saga 10: Crown of Null.',
        },
      },
      {
        id: 'to_sun_crest_oasis',
        x: 18,
        y: 23,
        targetMap: 'sun_crest_oasis',
        targetX: 18,
        targetY: 22,
        targetFacing: 'up',
        label: 'Sail Charter Skiff -> Sun-Crest Oasis & Great Pyramid',
        triggerOnStep: true,
      },
    ],
  };
}

/* ============================================================================
 * 2. HARBOR SUSPENSION BRIDGE & WEST COAST LANDING (36 x 20)
 * ============================================================================ */
export function buildHarborBridgeMap(): GameMap {
  const W = 36;
  const H = 20;
  const g = fillGrid(W, H, 'water_deep');

  // West mainland emerald cliff terrace & sandy tidewater
  paintRect(g, 24, 0, 12, H, 'water_shallow');
  paintEllipse(g, 33, 10, 9.5, 12.5, 'sand');
  paintRect(g, 27, 0, 9, H, 'grass');
  paintRect(g, 26, 2, 1, 16, 'cliff_ledge');
  paintRect(g, 26, 8, 2, 4, 'stairs_stone');

  // Suspension Bridge Span crossing deep ocean strait (x=0..26, y=8..11)
  paintRect(g, 0, 8, 27, 4, 'bridge_cable');

  // Cliff overlook plaza + curved sandstone & dirt routes East -> Ra Terrace & North -> Slifer Ridge
  paintRect(g, 28, 8, 4, 4, 'plaza_paver');
  paintWindingPath(g, [[28, 10], [32, 10], [35, 10]], 'path_sandstone', 1);
  paintWindingPath(g, [[31, 10], [31, 5], [31, 0]], 'cliff_path_step', 1);
  paintRect(g, 30, 0, 3, 2, 'stairs_stone');

  seedTerrainVariation(g, 102, { flowerChance: 0.11, cloverChance: 0.18 });

  return {
    id: 'harbor_bridge',
    name: 'Harbor Suspension Bridge',
    subtitle: 'Channel Span · Linking Offshore Harbor & West Academy Coast',
    isInterior: false,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#1e699c',
    tiles: g,
    defaultSpawn: { x: 14, y: 10, facing: 'right' },
    structures: [
      {
        id: 'bridge_tower_w',
        kind: 'suspension_bridge_tower',
        x: 6,
        y: 5,
        w: 5,
        h: 4,
        solidRects: [{ x: 6, y: 7, w: 5, h: 1 }],
        label: 'West Channel Pylon',
      },
      {
        id: 'bridge_tower_e',
        kind: 'suspension_bridge_tower',
        x: 19,
        y: 5,
        w: 5,
        h: 4,
        solidRects: [{ x: 19, y: 7, w: 5, h: 1 }],
        label: 'East Channel Pylon',
      },
    ],
    props: [
      { id: 'br_lamp1', kind: 'streetlamp_glow', x: 4, y: 8, solid: false },
      { id: 'br_lamp2', kind: 'streetlamp_glow', x: 14, y: 8, solid: false },
      { id: 'br_lamp3', kind: 'streetlamp_glow', x: 24, y: 8, solid: false },
      { id: 'br_life1', kind: 'lifebuoy', x: 10, y: 11, solid: false },
      { id: 'br_life2', kind: 'lifebuoy', x: 21, y: 11, solid: false },
      { id: 'br_sign', kind: 'sign_post', x: 29, y: 12, solid: true, interactId: 'sign_harbor_bridge' },
      { id: 'br_bench', kind: 'bench_h', x: 28, y: 6, solid: true },
      { id: 'br_fb', kind: 'flower_bed', x: 33, y: 7, solid: true },
      { id: 'br_pine1', kind: 'tree_pine', x: 34, y: 3, solid: true },
      { id: 'br_oak1', kind: 'tree_oak', x: 34, y: 15, solid: true },
      { id: 'br_palm1', kind: 'tree_palm', x: 28, y: 15, solid: true },
    ],
    warps: [
      { id: 'br_to_harbor_1', x: 0, y: 9, targetMap: 'academy_harbor', targetX: 35, targetY: 10, targetFacing: 'left', triggerOnStep: true },
      { id: 'br_to_harbor_2', x: 0, y: 10, targetMap: 'academy_harbor', targetX: 35, targetY: 11, targetFacing: 'left', triggerOnStep: true },
      { id: 'br_to_harbor_3', x: 0, y: 11, targetMap: 'academy_harbor', targetX: 35, targetY: 12, targetFacing: 'left', triggerOnStep: true },
      { id: 'br_to_ra_1', x: 35, y: 9, targetMap: 'ra_district', targetX: 2, targetY: 13, targetFacing: 'right', triggerOnStep: true },
      { id: 'br_to_ra_2', x: 35, y: 10, targetMap: 'ra_district', targetX: 2, targetY: 14, targetFacing: 'right', triggerOnStep: true },
      { id: 'br_to_ra_3', x: 35, y: 11, targetMap: 'ra_district', targetX: 2, targetY: 15, targetFacing: 'right', triggerOnStep: true },
      { id: 'br_to_slifer_1', x: 30, y: 0, targetMap: 'slifer_district', targetX: 9, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'br_to_slifer_2', x: 31, y: 0, targetMap: 'slifer_district', targetX: 10, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'br_to_slifer_3', x: 32, y: 0, targetMap: 'slifer_district', targetX: 11, targetY: 25, targetFacing: 'up', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3. SLIFER RED DISTRICT (40 x 28) — NW Ocean Ridge & Wooden Lodge Compound
 * ============================================================================ */
export function buildSliferDistrictMap(): GameMap {
  const W = 40;
  const H = 28;
  const g = fillGrid(W, H, 'grass');

  // NW Ocean cliffs framing the Slifer Red Ridge (matches 1:1 GX aerial map)
  paintRect(g, 0, 0, W, 3, 'water_deep');
  paintRect(g, 0, 0, 5, H, 'water_deep');
  paintEllipse(g, 20, 15, 19, 13, 'water_shallow');
  paintRect(g, 4, 3, W - 4, H - 3, 'grass');
  paintRect(g, 4, 3, W - 4, 2, 'cliff_ledge');
  paintRect(g, 4, 3, 2, H - 3, 'cliff_ledge');

  // Gravel & cliff-step trails descending south to Bridge & Ra District, east to Plaza, NE to Abandoned Woods
  paintRect(g, 15, 10, 12, 4, 'path_dirt');
  paintWindingPath(g, [[10, 27], [11, 21], [17, 13]], 'cliff_path_step', 1);
  paintWindingPath(g, [[20, 13], [20, 21], [20, 27]], 'path_dirt', 1);
  paintWindingPath(g, [[25, 12], [32, 13], [39, 14]], 'path_dirt', 1);
  paintWindingPath(g, [[28, 12], [30, 6], [31, 0]], 'cliff_path_step', 1);
  paintRect(g, 30, 0, 3, 4, 'stairs_stone');

  // Crimson porch mat, outdoor picnic lawn & duel circle terrace
  g[10][18] = 'door_mat';
  g[10][19] = 'door_mat';
  paintRect(g, 16, 15, 6, 4, 'arena_floor');
  paintRect(g, 16, 17, 6, 1, 'arena_line');
  paintRect(g, 9, 15, 5, 4, 'plaza_paver');

  seedTerrainVariation(g, 103, { flowerChance: 0.1, cloverChance: 0.17, mossChance: 0.08 });

  return {
    id: 'slifer_district',
    name: 'Slifer Red Ridge',
    subtitle: 'NW Ocean Cliff · Crimson Lodge & Exterior Duel Terrace',
    isInterior: false,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#7f1d1d',
    tiles: g,
    defaultSpawn: { x: 18, y: 12, facing: 'down' },
    structures: [
      {
        id: 'slifer_dorm_bldg',
        kind: 'slifer_dorm',
        x: 15,
        y: 4,
        w: 8,
        h: 6,
        solidRects: [{ x: 15, y: 5, w: 8, h: 5 }],
        label: 'Slifer Red Lodge',
      },
    ],
    props: [
      { id: 'sr_sign', kind: 'sign_post', x: 15, y: 12, solid: true, interactId: 'sign_slifer' },
      { id: 'sr_board', kind: 'notice_board', x: 23, y: 12, solid: true, interactId: 'board_slifer' },
      { id: 'sr_br1', kind: 'banner_red', x: 14, y: 9, solid: true },
      { id: 'sr_br2', kind: 'banner_red', x: 24, y: 9, solid: true },
      { id: 'sr_gaz', kind: 'gazebo_pergola', x: 10, y: 15, solid: true, interactId: 'slifer_cliff_gazebo' },
      { id: 'sr_fire', kind: 'campfire', x: 12, y: 18, solid: true, interactId: 'campfire_slifer' },
      { id: 'sr_dtbl', kind: 'duel_table', x: 25, y: 16, solid: true, interactId: 'slifer_outdoor_table' },
      { id: 'sr_bench', kind: 'bench_h', x: 9, y: 10, solid: true },
      { id: 'sr_rail1', kind: 'balcony_railing', x: 8, y: 6, solid: true },
      { id: 'sr_rail2', kind: 'balcony_railing', x: 11, y: 6, solid: true },
      { id: 'sr_fb1', kind: 'flower_bed', x: 25, y: 9, solid: true },
      { id: 'sr_t1', kind: 'tree_pine', x: 7, y: 15, solid: true },
      { id: 'sr_t2', kind: 'tree_oak', x: 28, y: 8, solid: true },
      { id: 'sr_t3', kind: 'tree_pine', x: 35, y: 21, solid: true },
      { id: 'sr_t4', kind: 'tree_oak', x: 26, y: 23, solid: true },
      { id: 'sr_duel_bcn', kind: 'duel_ring_beacon', x: 21, y: 17, solid: true, interactId: 'beacon_slifer_duel' },
    ],
    warps: [
      { id: 'enter_slifer_dorm_1', x: 18, y: 10, targetMap: 'slifer_dorm_interior', targetX: 14, targetY: 16, targetFacing: 'up', label: 'Enter Slifer Red Lodge', triggerOnStep: true },
      { id: 'enter_slifer_dorm_2', x: 19, y: 10, targetMap: 'slifer_dorm_interior', targetX: 15, targetY: 16, targetFacing: 'up', label: 'Enter Slifer Red Lodge', triggerOnStep: true },
      { id: 'sr_to_bridge_1', x: 9, y: 27, targetMap: 'harbor_bridge', targetX: 30, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'sr_to_bridge_2', x: 10, y: 27, targetMap: 'harbor_bridge', targetX: 31, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'sr_to_bridge_3', x: 11, y: 27, targetMap: 'harbor_bridge', targetX: 32, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'sr_to_ra_1', x: 19, y: 27, targetMap: 'ra_district', targetX: 18, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'sr_to_ra_2', x: 20, y: 27, targetMap: 'ra_district', targetX: 19, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'sr_to_ra_3', x: 21, y: 27, targetMap: 'ra_district', targetX: 20, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'sr_to_plaza_1', x: 39, y: 13, targetMap: 'academy_plaza', targetX: 2, targetY: 7, targetFacing: 'right', triggerOnStep: true },
      { id: 'sr_to_plaza_2', x: 39, y: 14, targetMap: 'academy_plaza', targetX: 2, targetY: 8, targetFacing: 'right', triggerOnStep: true },
      { id: 'sr_to_plaza_3', x: 39, y: 15, targetMap: 'academy_plaza', targetX: 2, targetY: 9, targetFacing: 'right', triggerOnStep: true },
      { id: 'sr_to_abandoned_1', x: 30, y: 0, targetMap: 'abandoned_grounds', targetX: 6, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'sr_to_abandoned_2', x: 31, y: 0, targetMap: 'abandoned_grounds', targetX: 7, targetY: 25, targetFacing: 'up', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 4. RA YELLOW DISTRICT (40 x 28) — West-Central Terrace Between Bridge & Citadel
 * ============================================================================ */
export function buildRaDistrictMap(): GameMap {
  const W = 40;
  const H = 28;
  const g = fillGrid(W, H, 'grass');

  // Southwest ocean bluff border (matches 1:1 GX aerial map)
  paintRect(g, 0, 21, 15, 7, 'water_deep');
  paintRect(g, 0, 19, 15, 2, 'cliff_ledge');

  // Sunlit sandstone & marble terrace around Ra Yellow 5-Floor Honor Villa
  paintRect(g, 13, 10, 13, 5, 'plaza_marble');
  paintRect(g, 15, 16, 9, 5, 'path_sandstone');
  paintWindingPath(g, [[0, 14], [13, 14], [19, 14], [32, 15], [39, 15]], 'path_sandstone', 1);
  paintWindingPath(g, [[19, 0], [19, 13]], 'path_cobble', 1);
  paintWindingPath(g, [[27, 15], [28, 21], [28, 27]], 'path_cobble', 1);
  paintWindingPath(g, [[29, 14], [30, 6], [30, 0]], 'cliff_path_step', 1);

  // Ornamental hedge borders & front doorway
  paintRect(g, 11, 11, 2, 1, 'hedge');
  paintRect(g, 26, 11, 2, 1, 'hedge');
  g[10][18] = 'door_mat';
  g[10][19] = 'door_mat';

  seedTerrainVariation(g, 104, { flowerChance: 0.13, cloverChance: 0.17 });

  return {
    id: 'ra_district',
    name: 'Ra Yellow Terrace',
    subtitle: 'West-Central Campus · 3-Story Honor Villa & Courtyard',
    isInterior: false,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#a16207',
    tiles: g,
    defaultSpawn: { x: 18, y: 13, facing: 'down' },
    structures: [
      {
        id: 'ra_dorm_bldg',
        kind: 'ra_dorm',
        x: 14,
        y: 3,
        w: 10,
        h: 7,
        solidRects: [{ x: 14, y: 4, w: 10, h: 6 }],
        label: 'Ra Yellow Dormitory (3F)',
      },
      {
        id: 'ra_fountain',
        kind: 'fountain',
        x: 17,
        y: 17,
        w: 4,
        h: 3,
        solidRects: [{ x: 17, y: 17, w: 4, h: 3 }],
        label: 'Sunlit Honor Fountain',
      },
    ],
    props: [
      { id: 'ra_by1', kind: 'banner_yellow', x: 13, y: 9, solid: true },
      { id: 'ra_by2', kind: 'banner_yellow', x: 24, y: 9, solid: true },
      { id: 'ra_sign', kind: 'sign_post', x: 14, y: 13, solid: true, interactId: 'sign_ra' },
      { id: 'ra_board', kind: 'notice_board', x: 24, y: 13, solid: true, interactId: 'board_ra' },
      { id: 'ra_gaz', kind: 'gazebo_pergola', x: 8, y: 8, solid: true, interactId: 'ra_study_gazebo' },
      { id: 'ra_dtbl', kind: 'duel_table', x: 31, y: 18, solid: true, interactId: 'ra_courtyard_duel_table' },
      { id: 'ra_fb1', kind: 'flower_bed', x: 11, y: 12, solid: true },
      { id: 'ra_fb2', kind: 'flower_bed', x: 26, y: 12, solid: true },
      { id: 'ra_sak1', kind: 'tree_sakura', x: 6, y: 5, solid: true },
      { id: 'ra_sak2', kind: 'tree_sakura', x: 35, y: 7, solid: true },
      { id: 'ra_oak1', kind: 'tree_oak', x: 6, y: 16, solid: true },
      { id: 'ra_oak2', kind: 'tree_oak', x: 35, y: 21, solid: true },
      { id: 'ra_bench1', kind: 'bench_h', x: 11, y: 16, solid: true },
      { id: 'ra_lamp1', kind: 'streetlamp_glow', x: 15, y: 14, solid: true },
      { id: 'ra_lamp2', kind: 'streetlamp_glow', x: 22, y: 14, solid: true },
      { id: 'ra_bcn', kind: 'duel_ring_beacon', x: 23, y: 18, solid: true, interactId: 'beacon_ra_duel' },
    ],
    warps: [
      { id: 'enter_ra_dorm_1', x: 18, y: 10, targetMap: 'ra_dorm_interior', targetX: 15, targetY: 17, targetFacing: 'up', label: 'Enter Ra Yellow Dorm (1F–3F)', triggerOnStep: true },
      { id: 'enter_ra_dorm_2', x: 19, y: 10, targetMap: 'ra_dorm_interior', targetX: 16, targetY: 17, targetFacing: 'up', label: 'Enter Ra Yellow Dorm (1F–3F)', triggerOnStep: true },
      { id: 'ra_to_bridge_1', x: 0, y: 13, targetMap: 'harbor_bridge', targetX: 33, targetY: 9, targetFacing: 'left', triggerOnStep: true },
      { id: 'ra_to_bridge_2', x: 0, y: 14, targetMap: 'harbor_bridge', targetX: 33, targetY: 10, targetFacing: 'left', triggerOnStep: true },
      { id: 'ra_to_bridge_3', x: 0, y: 15, targetMap: 'harbor_bridge', targetX: 33, targetY: 11, targetFacing: 'left', triggerOnStep: true },
      { id: 'ra_to_slifer_1', x: 18, y: 0, targetMap: 'slifer_district', targetX: 19, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ra_to_slifer_2', x: 19, y: 0, targetMap: 'slifer_district', targetX: 20, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ra_to_slifer_3', x: 20, y: 0, targetMap: 'slifer_district', targetX: 21, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ra_to_plaza_1', x: 39, y: 14, targetMap: 'academy_plaza', targetX: 2, targetY: 16, targetFacing: 'right', triggerOnStep: true },
      { id: 'ra_to_plaza_2', x: 39, y: 15, targetMap: 'academy_plaza', targetX: 2, targetY: 17, targetFacing: 'right', triggerOnStep: true },
      { id: 'ra_to_plaza_3', x: 39, y: 16, targetMap: 'academy_plaza', targetX: 2, targetY: 18, targetFacing: 'right', triggerOnStep: true },
      { id: 'ra_to_obelisk_1', x: 27, y: 27, targetMap: 'obelisk_district', targetX: 2, targetY: 8, targetFacing: 'right', triggerOnStep: true },
      { id: 'ra_to_obelisk_2', x: 28, y: 27, targetMap: 'obelisk_district', targetX: 2, targetY: 9, targetFacing: 'right', triggerOnStep: true },
      { id: 'ra_to_obelisk_3', x: 29, y: 27, targetMap: 'obelisk_district', targetX: 2, targetY: 10, targetFacing: 'right', triggerOnStep: true },
      { id: 'ra_to_volcano_1', x: 29, y: 0, targetMap: 'volcano_ridge', targetX: 7, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ra_to_volcano_2', x: 30, y: 0, targetMap: 'volcano_ridge', targetX: 8, targetY: 25, targetFacing: 'up', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 5. MAIN ACADEMY PLAZA & CITADEL (50 x 36) — Center-North Heart of Duel Academy
 * ============================================================================ */
export function buildPlazaMap(): GameMap {
  const W = 50;
  const H = 36;
  const g = fillGrid(W, H, 'grass');

  // Volcanic & mountain cliff shoulders flanking the Main Academy Citadel on north edge
  paintRect(g, 0, 0, W, 2, 'cliff_wall');
  paintRect(g, 13, 0, 3, 2, 'stairs_stone');
  paintRect(g, 34, 0, 3, 2, 'stairs_stone');

  // Central Grand Marble & Sandstone Courtyard beneath the Main Academy twin spires
  paintEllipse(g, 25, 18, 11, 6.5, 'plaza_marble');
  paintRect(g, 18, 11, 14, 5, 'path_sandstone');
  paintRect(g, 23, 11, 4, 3, 'stairs_stone');

  // Winding Campus Boulevards linking all 6 campus buildings & all 6 neighboring districts
  paintWindingPath(g, [[25, 14], [25, 25], [25, 35]], 'path_sandstone', 1);
  paintWindingPath(g, [[0, 17], [12, 18], [18, 18]], 'path_cobble', 1);
  paintWindingPath(g, [[32, 18], [40, 18], [46, 13], [49, 12]], 'path_cobble', 1);
  paintWindingPath(g, [[0, 8], [8, 9], [15, 13]], 'path_cobble', 1);
  paintWindingPath(g, [[14, 0], [14, 10], [19, 13]], 'cliff_path_step', 1);
  paintWindingPath(g, [[35, 0], [35, 11], [32, 15]], 'path_dirt', 1);
  paintWindingPath(g, [[40, 20], [44, 25], [49, 25]], 'path_cobble', 1);
  paintWindingPath(g, [[8, 30], [14, 27], [23, 25]], 'path_sandstone', 1);
  paintWindingPath(g, [[6, 19], [14, 19]], 'path_sandstone', 1);
  paintWindingPath(g, [[39, 10], [35, 15]], 'path_sandstone', 1);

  // Outdoor practice ring beside Grand Duel Arena
  paintRect(g, 14, 21, 5, 4, 'arena_floor');
  paintRect(g, 14, 23, 5, 1, 'arena_line');

  // Entry doormats for every campus building
  g[11][24] = 'door_mat';
  g[11][25] = 'door_mat';
  g[9][6] = 'door_mat';
  g[9][7] = 'door_mat';
  g[18][6] = 'door_mat';
  g[18][7] = 'door_mat';
  g[29][8] = 'door_mat';
  g[29][9] = 'door_mat';
  g[10][39] = 'door_mat';
  g[10][40] = 'door_mat';
  g[20][39] = 'door_mat';
  g[20][40] = 'door_mat';

  seedTerrainVariation(g, 105, { flowerChance: 0.12, cloverChance: 0.17 });

  return {
    id: 'academy_plaza',
    name: 'Central Academy Campus',
    subtitle: 'Main Academy Citadel · Shops, Cafeteria, Library & Duel Arena',
    isInterior: false,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#1d4ed8',
    tiles: g,
    defaultSpawn: { x: 25, y: 16, facing: 'down' },
    structures: [
      {
        id: 'main_academy_citadel',
        kind: 'main_academy',
        x: 19,
        y: 2,
        w: 12,
        h: 9,
        solidRects: [{ x: 19, y: 3, w: 12, h: 8 }],
        label: 'Duel Academy Citadel (5F)',
      },
      {
        id: 'boutique_bldg',
        kind: 'boutique_shop',
        x: 4,
        y: 3,
        w: 6,
        h: 6,
        solidRects: [{ x: 4, y: 4, w: 6, h: 5 }],
        label: 'Campus Wardrobe Boutique',
      },
      {
        id: 'card_shop_bldg',
        kind: 'card_shop',
        x: 4,
        y: 12,
        w: 6,
        h: 6,
        solidRects: [{ x: 4, y: 13, w: 6, h: 5 }],
        label: "Dorothy's Card Shop",
      },
      {
        id: 'duel_arena_bldg',
        kind: 'duel_arena_hall',
        x: 4,
        y: 21,
        w: 9,
        h: 8,
        solidRects: [{ x: 4, y: 22, w: 9, h: 7 }],
        label: 'Grand Duel Arena (2F)',
      },
      {
        id: 'cafeteria_bldg',
        kind: 'cafeteria',
        x: 36,
        y: 4,
        w: 7,
        h: 6,
        solidRects: [{ x: 36, y: 5, w: 7, h: 5 }],
        label: 'Academy Cafeteria',
      },
      {
        id: 'library_wing',
        kind: 'library_bldg',
        x: 37,
        y: 14,
        w: 6,
        h: 6,
        solidRects: [{ x: 37, y: 15, w: 6, h: 5 }],
        label: 'Grand Archive Library',
      },
      {
        id: 'plaza_fountain',
        kind: 'fountain',
        x: 23,
        y: 20,
        w: 4,
        h: 3,
        solidRects: [{ x: 23, y: 20, w: 4, h: 3 }],
        label: 'KaibaCorp Founder Fountain',
      },
    ],
    props: [
      { id: 'pl_mon', kind: 'welcome_monument', x: 21, y: 17, solid: true, interactId: 'monument_plaza' },
      { id: 'pl_kiosk', kind: 'info_kiosk', x: 29, y: 17, solid: true, interactId: 'fast_travel_kiosk' },
      { id: 'pl_portal', kind: 'portal_stone', x: 24, y: 19, solid: false },
      { id: 'pl_crest_w', kind: 'academy_crest_pillar', x: 18, y: 12, solid: true },
      { id: 'pl_crest_e', kind: 'academy_crest_pillar', x: 31, y: 12, solid: true },
      { id: 'pl_board', kind: 'notice_board', x: 30, y: 15, solid: true, interactId: 'board_plaza' },
      { id: 'pl_sign_s', kind: 'sign_post', x: 22, y: 30, solid: true, interactId: 'sign_plaza_south' },
      { id: 'pl_sign_e', kind: 'sign_post', x: 45, y: 23, solid: true, interactId: 'sign_infirmary_cape' },
      { id: 'pl_dtbl_shop', kind: 'duel_table', x: 11, y: 15, solid: true, interactId: 'plaza_shop_duel_table' },
      { id: 'pl_cafe_patio1', kind: 'dining_table', x: 44, y: 9, solid: true, interactId: 'cafeteria_patio_table' },
      { id: 'pl_cafe_umb', kind: 'umbrella_beach', x: 45, y: 8, solid: true },
      { id: 'pl_lib_gaz', kind: 'gazebo_pergola', x: 34, y: 22, solid: true, interactId: 'library_reading_pergola' },
      { id: 'pl_fb1', kind: 'flower_bed', x: 17, y: 15, solid: true },
      { id: 'pl_fb2', kind: 'flower_bed', x: 32, y: 15, solid: true },
      { id: 'pl_lamp1', kind: 'streetlamp_glow', x: 19, y: 14, solid: true },
      { id: 'pl_lamp2', kind: 'streetlamp_glow', x: 30, y: 20, solid: true },
      { id: 'pl_lamp3', kind: 'streetlamp_glow', x: 15, y: 26, solid: true },
      { id: 'pl_lamp4', kind: 'streetlamp_glow', x: 34, y: 24, solid: true },
      { id: 'pl_sak1', kind: 'tree_sakura', x: 16, y: 6, solid: true },
      { id: 'pl_sak2', kind: 'tree_sakura', x: 33, y: 6, solid: true },
      { id: 'pl_oak1', kind: 'tree_oak', x: 17, y: 31, solid: true },
      { id: 'pl_oak2', kind: 'tree_oak', x: 33, y: 31, solid: true },
      { id: 'pl_pine1', kind: 'tree_pine', x: 46, y: 5, solid: true },
      { id: 'pl_palm1', kind: 'potted_palm', x: 11, y: 8, solid: true },
      { id: 'pl_bcn', kind: 'duel_ring_beacon', x: 16, y: 21, solid: true, interactId: 'beacon_plaza_duel' },
    ],
    warps: [
      { id: 'enter_lobby_1', x: 24, y: 11, targetMap: 'academy_lobby', targetX: 16, targetY: 18, targetFacing: 'up', label: 'Enter Main Academy Citadel', triggerOnStep: true },
      { id: 'enter_lobby_2', x: 25, y: 11, targetMap: 'academy_lobby', targetX: 17, targetY: 18, targetFacing: 'up', label: 'Enter Main Academy Citadel', triggerOnStep: true },
      { id: 'enter_boutique_1', x: 6, y: 9, targetMap: 'clothing_boutique_interior', targetX: 10, targetY: 13, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_boutique_2', x: 7, y: 9, targetMap: 'clothing_boutique_interior', targetX: 11, targetY: 13, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_card_shop_1', x: 6, y: 18, targetMap: 'card_shop_interior', targetX: 10, targetY: 13, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_card_shop_2', x: 7, y: 18, targetMap: 'card_shop_interior', targetX: 11, targetY: 13, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_arena_1', x: 8, y: 29, targetMap: 'duel_arena_interior', targetX: 14, targetY: 18, targetFacing: 'up', label: 'Enter Grand Duel Arena', triggerOnStep: true },
      { id: 'enter_arena_2', x: 9, y: 29, targetMap: 'duel_arena_interior', targetX: 15, targetY: 18, targetFacing: 'up', label: 'Enter Grand Duel Arena', triggerOnStep: true },
      { id: 'enter_cafeteria_1', x: 39, y: 10, targetMap: 'academy_cafeteria', targetX: 13, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_cafeteria_2', x: 40, y: 10, targetMap: 'academy_cafeteria', targetX: 14, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_library_ext_1', x: 39, y: 20, targetMap: 'academy_library', targetX: 13, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      { id: 'enter_library_ext_2', x: 40, y: 20, targetMap: 'academy_library', targetX: 14, targetY: 15, targetFacing: 'up', triggerOnStep: true },
      {
        id: 'to_postgame_sanctuary',
        x: 24,
        y: 19,
        targetMap: 'postgame_sanctuary',
        targetX: 12,
        targetY: 16,
        targetFacing: 'up',
        label: 'Sanctuary of Unbound Champions',
        triggerOnStep: true,
        condition: {
          requiredFlag: 'postgame_unlocked',
          lockedMessage: 'A dormant stone seal — resonates only after completing The Meridian Conspiracy.',
        },
      },
      // District connections matching 1:1 GX Aerial Map
      { id: 'pl_to_slifer_1', x: 0, y: 7, targetMap: 'slifer_district', targetX: 37, targetY: 13, targetFacing: 'left', triggerOnStep: true },
      { id: 'pl_to_slifer_2', x: 0, y: 8, targetMap: 'slifer_district', targetX: 37, targetY: 14, targetFacing: 'left', triggerOnStep: true },
      { id: 'pl_to_slifer_3', x: 0, y: 9, targetMap: 'slifer_district', targetX: 37, targetY: 15, targetFacing: 'left', triggerOnStep: true },
      { id: 'pl_to_ra_1', x: 0, y: 16, targetMap: 'ra_district', targetX: 37, targetY: 14, targetFacing: 'left', triggerOnStep: true },
      { id: 'pl_to_ra_2', x: 0, y: 17, targetMap: 'ra_district', targetX: 37, targetY: 15, targetFacing: 'left', triggerOnStep: true },
      { id: 'pl_to_ra_3', x: 0, y: 18, targetMap: 'ra_district', targetX: 37, targetY: 16, targetFacing: 'left', triggerOnStep: true },
      { id: 'pl_to_volcano_1', x: 13, y: 0, targetMap: 'volcano_ridge', targetX: 19, targetY: 25, targetFacing: 'up', label: 'Mt. Duel Volcano Trail', triggerOnStep: true },
      { id: 'pl_to_volcano_2', x: 14, y: 0, targetMap: 'volcano_ridge', targetX: 20, targetY: 25, targetFacing: 'up', label: 'Mt. Duel Volcano Trail', triggerOnStep: true },
      { id: 'pl_to_volcano_3', x: 15, y: 0, targetMap: 'volcano_ridge', targetX: 21, targetY: 25, targetFacing: 'up', label: 'Mt. Duel Volcano Trail', triggerOnStep: true },
      { id: 'pl_to_forest_1', x: 34, y: 0, targetMap: 'forest_lake', targetX: 15, targetY: 23, targetFacing: 'up', label: 'Spirit Woods & Lake Trail', triggerOnStep: true },
      { id: 'pl_to_forest_2', x: 35, y: 0, targetMap: 'forest_lake', targetX: 16, targetY: 23, targetFacing: 'up', label: 'Spirit Woods & Lake Trail', triggerOnStep: true },
      { id: 'pl_to_forest_3', x: 36, y: 0, targetMap: 'forest_lake', targetX: 17, targetY: 23, targetFacing: 'up', label: 'Spirit Woods & Lake Trail', triggerOnStep: true },
      { id: 'pl_to_abandoned_1', x: 49, y: 11, targetMap: 'abandoned_grounds', targetX: 2, targetY: 13, targetFacing: 'right', triggerOnStep: true },
      { id: 'pl_to_abandoned_2', x: 49, y: 12, targetMap: 'abandoned_grounds', targetX: 2, targetY: 14, targetFacing: 'right', triggerOnStep: true },
      { id: 'pl_to_abandoned_3', x: 49, y: 13, targetMap: 'abandoned_grounds', targetX: 2, targetY: 15, targetFacing: 'right', triggerOnStep: true },
      { id: 'pl_to_infirmary_1', x: 49, y: 24, targetMap: 'infirmary_cape', targetX: 2, targetY: 7, targetFacing: 'right', label: 'East Coastal Road -> Infirmary Cape', triggerOnStep: true },
      { id: 'pl_to_infirmary_2', x: 49, y: 25, targetMap: 'infirmary_cape', targetX: 2, targetY: 8, targetFacing: 'right', label: 'East Coastal Road -> Infirmary Cape', triggerOnStep: true },
      { id: 'pl_to_infirmary_3', x: 49, y: 26, targetMap: 'infirmary_cape', targetX: 2, targetY: 9, targetFacing: 'right', label: 'East Coastal Road -> Infirmary Cape', triggerOnStep: true },
      { id: 'pl_to_obelisk_1', x: 23, y: 35, targetMap: 'obelisk_district', targetX: 22, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'pl_to_obelisk_2', x: 24, y: 35, targetMap: 'obelisk_district', targetX: 23, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'pl_to_obelisk_3', x: 25, y: 35, targetMap: 'obelisk_district', targetX: 24, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'pl_to_obelisk_4', x: 26, y: 35, targetMap: 'obelisk_district', targetX: 25, targetY: 2, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 6. OBELISK BLUE CLIFF LAGOON & TWIN WATERFALLS (48 x 32)
 * ============================================================================ */
export function buildObeliskDistrictMap(): GameMap {
  const W = 48;
  const H = 32;
  const g = fillGrid(W, H, 'grass');

  // Southern sea cliffs & deep ocean surf beneath Twin Waterfalls
  paintRect(g, 0, 26, W, 6, 'water_deep');
  paintRect(g, 0, 24, W, 2, 'cliff_ledge');
  paintRect(g, 0, 25, W, 1, 'cliff_wall');

  // Central Cliff Lagoon dividing Boys' West Shore & Girls' East Peninsula
  paintEllipse(g, 24, 20, 12.5, 6, 'water_shallow');
  paintEllipse(g, 24, 21, 8.5, 4, 'river_water');
  // Twin Cliff-Face Waterfalls pouring from lagoon off south sea cliffs
  paintRect(g, 14, 23, 3, 5, 'waterfall_cliff');
  paintRect(g, 31, 23, 3, 5, 'waterfall_cliff');

  // Ornate Marble Lagoon Promenade Bridge linking Boys' Dorm <-> Girls' Rose Villa
  paintRect(g, 19, 15, 10, 3, 'bridge_stone');

  // West Chateau Plaza & East Peninsula Rose Terrace
  paintRect(g, 8, 11, 10, 5, 'plaza_marble');
  paintRect(g, 30, 11, 10, 5, 'plaza_marble');
  paintWindingPath(g, [[24, 0], [24, 8], [13, 12]], 'path_sandstone', 1);
  paintWindingPath(g, [[24, 8], [35, 12]], 'path_sandstone', 1);
  paintWindingPath(g, [[0, 9], [7, 11], [10, 12]], 'path_cobble', 1);
  paintWindingPath(g, [[35, 12], [41, 17], [47, 18]], 'path_sandstone', 1);
  paintWindingPath(g, [[37, 11], [41, 5], [41, 0]], 'path_dirt', 1);

  g[11][12] = 'door_mat';
  g[11][13] = 'door_mat';
  g[11][35] = 'door_mat';
  g[11][36] = 'door_mat';

  seedTerrainVariation(g, 106, { flowerChance: 0.14, cloverChance: 0.15 });

  return {
    id: 'obelisk_district',
    name: 'Obelisk Blue Lagoon & Twin Falls',
    subtitle: 'South Peninsula · Boys Chateau, Lagoon Bridge & Girls Rose Villa',
    isInterior: false,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 24, y: 6, facing: 'down' },
    structures: [
      {
        id: 'obelisk_boys_chateau',
        kind: 'obelisk_dorm_boys',
        x: 8,
        y: 3,
        w: 9,
        h: 8,
        solidRects: [{ x: 8, y: 4, w: 9, h: 7 }],
        label: "Obelisk Boys' Chateau (5F)",
      },
      {
        id: 'obelisk_girls_villa',
        kind: 'obelisk_dorm_girls',
        x: 31,
        y: 4,
        w: 9,
        h: 7,
        solidRects: [{ x: 31, y: 5, w: 9, h: 6 }],
        label: "Obelisk Girls' Rose Villa (4F)",
      },
      {
        id: 'obelisk_fountain',
        kind: 'fountain',
        x: 22,
        y: 9,
        w: 4,
        h: 3,
        solidRects: [{ x: 22, y: 9, w: 4, h: 3 }],
        label: 'Sapphire Crest Fountain',
      },
    ],
    props: [
      { id: 'ob_bb1', kind: 'banner_blue', x: 7, y: 10, solid: true },
      { id: 'ob_bb2', kind: 'banner_blue', x: 17, y: 10, solid: true },
      { id: 'ob_bb3', kind: 'banner_blue', x: 30, y: 10, solid: true },
      { id: 'ob_bb4', kind: 'banner_blue', x: 40, y: 10, solid: true },
      { id: 'ob_rose1', kind: 'rose_trellis', x: 30, y: 8, solid: true },
      { id: 'ob_rose2', kind: 'rose_trellis', x: 41, y: 8, solid: true },
      { id: 'ob_gaz', kind: 'gazebo_pergola', x: 41, y: 12, solid: true, interactId: 'obelisk_rose_gazebo' },
      { id: 'ob_dtbl', kind: 'duel_table', x: 6, y: 17, solid: true, interactId: 'obelisk_terrace_duel_table' },
      { id: 'ob_fb1', kind: 'flower_bed', x: 29, y: 14, solid: true },
      { id: 'ob_fb2', kind: 'flower_bed', x: 39, y: 14, solid: true },
      { id: 'ob_sign', kind: 'sign_post', x: 18, y: 12, solid: true, interactId: 'sign_obelisk' },
      { id: 'ob_board', kind: 'notice_board', x: 28, y: 12, solid: true, interactId: 'board_obelisk' },
      { id: 'ob_sak1', kind: 'tree_sakura', x: 4, y: 15, solid: true },
      { id: 'ob_sak2', kind: 'tree_sakura', x: 44, y: 14, solid: true },
      { id: 'ob_pine1', kind: 'tree_pine', x: 4, y: 4, solid: true },
      { id: 'ob_lamp1', kind: 'streetlamp_glow', x: 19, y: 14, solid: true },
      { id: 'ob_lamp2', kind: 'streetlamp_glow', x: 28, y: 14, solid: true },
      { id: 'ob_bcn', kind: 'duel_ring_beacon', x: 10, y: 17, solid: true, interactId: 'beacon_obelisk_duel' },
    ],
    warps: [
      { id: 'enter_ob_boys_1', x: 12, y: 11, targetMap: 'obelisk_dorm_boys_interior', targetX: 15, targetY: 17, targetFacing: 'up', label: "Enter Obelisk Boys' Chateau", triggerOnStep: true },
      { id: 'enter_ob_boys_2', x: 13, y: 11, targetMap: 'obelisk_dorm_boys_interior', targetX: 16, targetY: 17, targetFacing: 'up', label: "Enter Obelisk Boys' Chateau", triggerOnStep: true },
      { id: 'enter_ob_girls_1', x: 35, y: 11, targetMap: 'obelisk_dorm_girls_interior', targetX: 14, targetY: 16, targetFacing: 'up', label: "Enter Obelisk Girls' Rose Villa", triggerOnStep: true },
      { id: 'enter_ob_girls_2', x: 36, y: 11, targetMap: 'obelisk_dorm_girls_interior', targetX: 15, targetY: 16, targetFacing: 'up', label: "Enter Obelisk Girls' Rose Villa", triggerOnStep: true },
      { id: 'ob_to_plaza_1', x: 22, y: 0, targetMap: 'academy_plaza', targetX: 23, targetY: 33, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_plaza_2', x: 23, y: 0, targetMap: 'academy_plaza', targetX: 24, targetY: 33, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_plaza_3', x: 24, y: 0, targetMap: 'academy_plaza', targetX: 25, targetY: 33, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_plaza_4', x: 25, y: 0, targetMap: 'academy_plaza', targetX: 26, targetY: 33, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_ra_1', x: 0, y: 8, targetMap: 'ra_district', targetX: 27, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_ra_2', x: 0, y: 9, targetMap: 'ra_district', targetX: 28, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_ra_3', x: 0, y: 10, targetMap: 'ra_district', targetX: 29, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_forest_1', x: 41, y: 0, targetMap: 'forest_lake', targetX: 24, targetY: 23, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_forest_2', x: 42, y: 0, targetMap: 'forest_lake', targetX: 25, targetY: 23, targetFacing: 'up', triggerOnStep: true },
      { id: 'ob_to_beach_1', x: 47, y: 17, targetMap: 'beach_cove', targetX: 2, targetY: 11, targetFacing: 'right', label: 'East Coastal Trail -> Beach Cove', triggerOnStep: true },
      { id: 'ob_to_beach_2', x: 47, y: 18, targetMap: 'beach_cove', targetX: 2, targetY: 12, targetFacing: 'right', label: 'East Coastal Trail -> Beach Cove', triggerOnStep: true },
      { id: 'ob_to_beach_3', x: 47, y: 19, targetMap: 'beach_cove', targetX: 2, targetY: 13, targetFacing: 'right', label: 'East Coastal Trail -> Beach Cove', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 7. SOUTH-EAST BEACH COVE (40 x 26) — Curved White Beach, Lifeguard Tower, Cabanas & Palms
 * ============================================================================ */
export function buildBeachCoveMap(): GameMap {
  const W = 40;
  const H = 26;
  const g = fillGrid(W, H, 'grass');

  // Sweeping curved sandy crescent beach & cerulean tidepools
  paintRect(g, 0, 18, W, 8, 'water_deep');
  paintEllipse(g, 20, 19, 19, 5.5, 'water_shallow');
  paintEllipse(g, 20, 15, 18, 5, 'sand');
  paintRect(g, 0, 0, W, 10, 'grass');
  paintEllipse(g, 20, 10, 14, 2.5, 'grass');

  // Wooden coastal boardwalk & trails connecting Obelisk East, Abandoned Woods & Infirmary Cape
  paintRect(g, 7, 10, 26, 2, 'beach_boardwalk');
  paintWindingPath(g, [[0, 12], [7, 11]], 'path_sandstone', 1);
  paintWindingPath(g, [[33, 11], [39, 10]], 'path_sandstone', 1);
  paintWindingPath(g, [[19, 10], [19, 0]], 'path_dirt', 1);

  seedTerrainVariation(g, 107, { flowerChance: 0.09, cloverChance: 0.14, shellChance: 0.18 });

  return {
    id: 'beach_cove',
    name: 'Southern Beach Cove',
    subtitle: 'White Sand Crescent · Lifeguard Lookout, Cabanas & Boardwalk',
    isInterior: false,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#0284c7',
    tiles: g,
    defaultSpawn: { x: 19, y: 11, facing: 'down' },
    structures: [],
    props: [
      { id: 'bc_hut_w', kind: 'beach_hut', x: 10, y: 8, solid: true, interactId: 'prop_beach_hut' },
      { id: 'bc_hut_e', kind: 'beach_hut', x: 27, y: 8, solid: true, interactId: 'prop_beach_hut' },
      { id: 'bc_lg_tower', kind: 'lifeguard_tower', x: 22, y: 12, solid: true, interactId: 'beach_lifeguard_watch' },
      { id: 'bc_surf', kind: 'surfboard_rack', x: 25, y: 13, solid: true, interactId: 'beach_surfboards' },
      { id: 'bc_gaz', kind: 'gazebo_pergola', x: 14, y: 7, solid: true, interactId: 'beach_cove_gazebo' },
      { id: 'bc_umb1', kind: 'umbrella_beach', x: 8, y: 15, solid: true },
      { id: 'bc_umb2', kind: 'umbrella_beach', x: 19, y: 16, solid: true },
      { id: 'bc_umb3', kind: 'umbrella_beach', x: 31, y: 15, solid: true },
      { id: 'bc_fire', kind: 'campfire', x: 15, y: 15, solid: true, interactId: 'campfire_beach' },
      { id: 'bc_palm1', kind: 'tree_palm', x: 5, y: 9, solid: true },
      { id: 'bc_palm2', kind: 'tree_palm', x: 16, y: 6, solid: true },
      { id: 'bc_palm3', kind: 'tree_palm', x: 34, y: 8, solid: true },
      { id: 'bc_sign', kind: 'sign_post', x: 21, y: 9, solid: true, interactId: 'sign_beach_cove' },
      { id: 'bc_chest', kind: 'treasure_chest', x: 35, y: 15, solid: true, interactId: 'chest_beach_cove' },
      { id: 'bc_rk1', kind: 'rock', x: 36, y: 14, solid: true },
    ],
    warps: [
      { id: 'bc_to_obelisk_1', x: 0, y: 11, targetMap: 'obelisk_district', targetX: 45, targetY: 17, targetFacing: 'left', triggerOnStep: true },
      { id: 'bc_to_obelisk_2', x: 0, y: 12, targetMap: 'obelisk_district', targetX: 45, targetY: 18, targetFacing: 'left', triggerOnStep: true },
      { id: 'bc_to_obelisk_3', x: 0, y: 13, targetMap: 'obelisk_district', targetX: 45, targetY: 19, targetFacing: 'left', triggerOnStep: true },
      { id: 'bc_to_abandoned_1', x: 18, y: 0, targetMap: 'abandoned_grounds', targetX: 18, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'bc_to_abandoned_2', x: 19, y: 0, targetMap: 'abandoned_grounds', targetX: 19, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'bc_to_abandoned_3', x: 20, y: 0, targetMap: 'abandoned_grounds', targetX: 20, targetY: 25, targetFacing: 'up', triggerOnStep: true },
      { id: 'bc_to_infirmary_1', x: 39, y: 9, targetMap: 'infirmary_cape', targetX: 2, targetY: 15, targetFacing: 'right', triggerOnStep: true },
      { id: 'bc_to_infirmary_2', x: 39, y: 10, targetMap: 'infirmary_cape', targetX: 2, targetY: 16, targetFacing: 'right', triggerOnStep: true },
      { id: 'bc_to_infirmary_3', x: 39, y: 11, targetMap: 'infirmary_cape', targetX: 2, targetY: 17, targetFacing: 'right', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 8. FAR EAST INFIRMARY CAPE (36 x 24) — Elevated White Flying-Saucer Medical Pavilion
 * ============================================================================ */
export function buildInfirmaryCapeMap(): GameMap {
  const W = 36;
  const H = 24;
  const g = fillGrid(W, H, 'water_deep');

  // Eastern coastal cape jutting out over the Pacific surf
  paintEllipse(g, 13, 12, 16, 10, 'water_shallow');
  paintEllipse(g, 12, 12, 14, 9, 'grass');
  paintRect(g, 0, 2, 22, H - 4, 'grass');
  paintRect(g, 22, 4, 2, H - 8, 'cliff_ledge');

  // White marble medical plaza & seaside recovery terrace beneath Saucer Infirmary
  paintEllipse(g, 17, 13, 6, 4, 'plaza_marble');
  paintWindingPath(g, [[0, 8], [10, 11], [17, 13]], 'path_sandstone', 1);
  paintWindingPath(g, [[0, 16], [10, 15], [17, 14]], 'path_cobble', 1);
  g[12][17] = 'door_mat';
  g[12][18] = 'door_mat';

  seedTerrainVariation(g, 108, { flowerChance: 0.16, cloverChance: 0.16 });

  return {
    id: 'infirmary_cape',
    name: 'Eastern Infirmary Cape',
    subtitle: 'Coastal Headland · Elevated Flying-Saucer Medical Pavilion',
    isInterior: false,
    parallaxTheme: 'harbor_sea',
    width: W,
    height: H,
    ambientSky: '#0284c7',
    tiles: g,
    defaultSpawn: { x: 17, y: 14, facing: 'up' },
    structures: [
      {
        id: 'gx_infirmary_saucer',
        kind: 'infirmary_saucer',
        x: 13,
        y: 4,
        w: 9,
        h: 8,
        solidRects: [{ x: 14, y: 6, w: 7, h: 6 }],
        label: 'Duel Academy Medical Pavilion',
      },
    ],
    props: [
      { id: 'ic_sign', kind: 'sign_post', x: 13, y: 13, solid: true, interactId: 'sign_infirmary_cape' },
      { id: 'ic_gaz', kind: 'gazebo_pergola', x: 8, y: 18, solid: true, interactId: 'infirmary_recovery_gazebo' },
      { id: 'ic_bench1', kind: 'bench_h', x: 20, y: 15, solid: true },
      { id: 'ic_lamp1', kind: 'streetlamp_glow', x: 14, y: 15, solid: true },
      { id: 'ic_lamp2', kind: 'streetlamp_glow', x: 20, y: 15, solid: true },
      { id: 'ic_palm1', kind: 'tree_palm', x: 22, y: 7, solid: true },
      { id: 'ic_sak1', kind: 'tree_sakura', x: 7, y: 5, solid: true },
      { id: 'ic_oak1', kind: 'tree_oak', x: 5, y: 19, solid: true },
      { id: 'ic_fb1', kind: 'flower_bed', x: 10, y: 8, solid: true },
      { id: 'ic_fb2', kind: 'flower_bed', x: 11, y: 17, solid: true },
    ],
    warps: [
      { id: 'enter_infirmary_1', x: 17, y: 12, targetMap: 'academy_infirmary', targetX: 11, targetY: 14, targetFacing: 'up', label: 'Enter Academy Medical Pavilion', triggerOnStep: true },
      { id: 'enter_infirmary_2', x: 18, y: 12, targetMap: 'academy_infirmary', targetX: 12, targetY: 14, targetFacing: 'up', label: 'Enter Academy Medical Pavilion', triggerOnStep: true },
      { id: 'ic_to_plaza_1', x: 0, y: 7, targetMap: 'academy_plaza', targetX: 47, targetY: 24, targetFacing: 'left', triggerOnStep: true },
      { id: 'ic_to_plaza_2', x: 0, y: 8, targetMap: 'academy_plaza', targetX: 47, targetY: 25, targetFacing: 'left', triggerOnStep: true },
      { id: 'ic_to_plaza_3', x: 0, y: 9, targetMap: 'academy_plaza', targetX: 47, targetY: 26, targetFacing: 'left', triggerOnStep: true },
      { id: 'ic_to_beach_1', x: 0, y: 15, targetMap: 'beach_cove', targetX: 37, targetY: 9, targetFacing: 'left', triggerOnStep: true },
      { id: 'ic_to_beach_2', x: 0, y: 16, targetMap: 'beach_cove', targetX: 37, targetY: 10, targetFacing: 'left', triggerOnStep: true },
      { id: 'ic_to_beach_3', x: 0, y: 17, targetMap: 'beach_cove', targetX: 37, targetY: 11, targetFacing: 'left', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 9. EAST WOODS & OLD OBELISK BLUE / ABANDONED DORM (40 x 28)
 * ============================================================================ */
export function buildAbandonedGroundsMap(): GameMap {
  const W = 40;
  const H = 28;
  const g = fillGrid(W, H, 'grass_moss');

  // Misty forest paths linking Plaza (W), Slifer (SW), Beach Cove (S), Cavern (E) & Camula Castle (N)
  paintWindingPath(g, [[0, 14], [12, 13], [18, 12], [29, 13], [39, 13]], 'path_dirt', 1);
  paintWindingPath(g, [[18, 12], [19, 20], [19, 27]], 'path_dirt', 1);
  paintWindingPath(g, [[6, 27], [11, 20], [16, 13]], 'cliff_path_step', 1);
  paintWindingPath(g, [[8, 0], [10, 6], [13, 12]], 'path_obsidian', 1);
  paintWindingPath(g, [[24, 12], [32, 6]], 'path_dirt', 1);

  paintRect(g, 15, 11, 6, 3, 'stone_ruin');
  g[11][17] = 'door_mat';
  g[11][18] = 'door_mat';
  paintRect(g, 31, 5, 3, 2, 'floor_steel_grate');
  g[6][32] = 'door_mat';

  seedTerrainVariation(g, 109, { flowerChance: 0.04, cloverChance: 0.12, mossChance: 0.28 });

  return {
    id: 'abandoned_grounds',
    name: 'East Woods & Abandoned Dorm',
    subtitle: 'Old Obelisk Blue Grounds · Haunted Wing & Subterranean Lab',
    isInterior: false,
    parallaxTheme: 'forest_canopy',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 18, y: 15, facing: 'down' },
    structures: [
      {
        id: 'old_obelisk_dorm',
        kind: 'abandoned_dorm',
        x: 14,
        y: 4,
        w: 8,
        h: 7,
        solidRects: [{ x: 14, y: 5, w: 8, h: 6 }],
        label: 'Old Obelisk Blue Dorm',
      },
    ],
    props: [
      { id: 'ab_sign', kind: 'sign_post', x: 14, y: 14, solid: true, interactId: 'sign_abandoned' },
      { id: 'ab_rp1', kind: 'ruin_pillar', x: 12, y: 9, solid: true },
      { id: 'ab_rp2', kind: 'ruin_pillar', x: 23, y: 9, solid: true },
      { id: 'ab_rp3', kind: 'ruin_pillar', x: 14, y: 20, solid: true },
      { id: 'ab_t1', kind: 'torch_stand', x: 16, y: 12, solid: true },
      { id: 'ab_t2', kind: 'torch_stand', x: 19, y: 12, solid: true },
      { id: 'ab_lab_hatch', kind: 'trapdoor_stairs', x: 32, y: 6, solid: false },
      { id: 'ab_pine1', kind: 'tree_pine', x: 5, y: 7, solid: true },
      { id: 'ab_pine2', kind: 'tree_pine', x: 27, y: 6, solid: true },
      { id: 'ab_pine3', kind: 'tree_pine', x: 5, y: 20, solid: true },
      { id: 'ab_pine4', kind: 'tree_pine', x: 33, y: 21, solid: true },
      { id: 'ab_oak1', kind: 'tree_oak', x: 27, y: 19, solid: true },
      { id: 'ab_mush1', kind: 'mushroom_patch', x: 29, y: 16, solid: false },
      { id: 'ab_rk1', kind: 'rock', x: 24, y: 22, solid: true },
    ],
    warps: [
      { id: 'enter_abandoned_1', x: 17, y: 11, targetMap: 'abandoned_dorm_interior', targetX: 11, targetY: 16, targetFacing: 'up', label: 'Enter Old Obelisk Blue Dorm', triggerOnStep: true },
      { id: 'enter_abandoned_2', x: 18, y: 11, targetMap: 'abandoned_dorm_interior', targetX: 12, targetY: 16, targetFacing: 'up', label: 'Enter Old Obelisk Blue Dorm', triggerOnStep: true },
      { id: 'ab_to_plaza_1', x: 0, y: 13, targetMap: 'academy_plaza', targetX: 47, targetY: 11, targetFacing: 'left', triggerOnStep: true },
      { id: 'ab_to_plaza_2', x: 0, y: 14, targetMap: 'academy_plaza', targetX: 47, targetY: 12, targetFacing: 'left', triggerOnStep: true },
      { id: 'ab_to_plaza_3', x: 0, y: 15, targetMap: 'academy_plaza', targetX: 47, targetY: 13, targetFacing: 'left', triggerOnStep: true },
      { id: 'ab_to_slifer_1', x: 6, y: 27, targetMap: 'slifer_district', targetX: 30, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab_to_slifer_2', x: 7, y: 27, targetMap: 'slifer_district', targetX: 31, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab_to_beach_1', x: 18, y: 27, targetMap: 'beach_cove', targetX: 18, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab_to_beach_2', x: 19, y: 27, targetMap: 'beach_cove', targetX: 19, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab_to_beach_3', x: 20, y: 27, targetMap: 'beach_cove', targetX: 20, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab_to_cavern_1', x: 39, y: 12, targetMap: 'spirit_cavern', targetX: 2, targetY: 10, targetFacing: 'right', triggerOnStep: true },
      { id: 'ab_to_cavern_2', x: 39, y: 13, targetMap: 'spirit_cavern', targetX: 2, targetY: 11, targetFacing: 'right', triggerOnStep: true },
      { id: 'ab_to_cavern_3', x: 39, y: 14, targetMap: 'spirit_cavern', targetX: 2, targetY: 12, targetFacing: 'right', triggerOnStep: true },
      { id: 'ab_to_castle_1', x: 8, y: 0, targetMap: 'camula_castle', targetX: 15, targetY: 23, targetFacing: 'up', label: 'Midnight Ridge -> Camula Keep', triggerOnStep: true },
      { id: 'ab_to_castle_2', x: 9, y: 0, targetMap: 'camula_castle', targetX: 16, targetY: 23, targetFacing: 'up', label: 'Midnight Ridge -> Camula Keep', triggerOnStep: true },
      {
        id: 'ab_to_lab_f1',
        x: 32,
        y: 6,
        targetMap: 'abandoned_lab_f1',
        targetX: 12,
        targetY: 15,
        targetFacing: 'up',
        label: 'Descend to Abandoned Research Wing',
        triggerOnStep: true,
        condition: {
          minChapter: 2,
          lockedMessage: 'KaibaCorp Alpha Bunker sealed until Story Chapter 2 (Dorm Trials).',
        },
      },
    ],
  };
}

/* ============================================================================
 * 10. FOREST LAKE & DUEL SPIRIT SHRINE (34 x 26)
 * ============================================================================ */
export function buildForestLakeMap(): GameMap {
  const W = 34;
  const H = 26;
  const g = fillGrid(W, H, 'grass');

  // Curved natural lake basin with timber crossing bridge & hot spring
  paintEllipse(g, 17, 13, 7.5, 4.5, 'river_water');
  paintRect(g, 15, 9, 4, 9, 'bridge_wood');
  paintEllipse(g, 27, 5, 3, 2, 'hot_spring');
  paintWindingPath(g, [[16, 25], [16, 18]], 'path_dirt', 1);
  paintWindingPath(g, [[24, 25], [24, 20], [18, 19]], 'path_dirt', 1);
  paintWindingPath(g, [[16, 8], [16, 5]], 'stone_floor', 1);
  paintWindingPath(g, [[24, 13], [33, 12]], 'path_dirt', 1);

  seedTerrainVariation(g, 110, { flowerChance: 0.12, cloverChance: 0.19, mossChance: 0.11 });

  return {
    id: 'forest_lake',
    name: 'Duel Spirit Forest & Lake',
    subtitle: 'Sacred Spring · Shrine of the Gentle Darkness',
    isInterior: false,
    parallaxTheme: 'forest_canopy',
    width: W,
    height: H,
    ambientSky: '#0f766e',
    tiles: g,
    defaultSpawn: { x: 16, y: 23, facing: 'up' },
    structures: [
      {
        id: 'forest_shrine',
        kind: 'shrine_gate',
        x: 14,
        y: 2,
        w: 6,
        h: 3,
        solidRects: [
          { x: 14, y: 2, w: 1, h: 3 },
          { x: 19, y: 2, w: 1, h: 3 },
        ],
        label: 'Duel Spirit Shrine',
      },
    ],
    props: [
      { id: 'fl_wf', kind: 'waterfall', x: 17, y: 8, solid: true },
      { id: 'fl_gaz', kind: 'gazebo_pergola', x: 8, y: 19, solid: true, interactId: 'forest_meditation_deck' },
      { id: 'fl_t1', kind: 'tree_pine', x: 4, y: 4, solid: true },
      { id: 'fl_t2', kind: 'tree_oak', x: 6, y: 11, solid: true },
      { id: 'fl_t3', kind: 'tree_sakura', x: 10, y: 4, solid: true },
      { id: 'fl_t4', kind: 'tree_oak', x: 28, y: 19, solid: true },
      { id: 'fl_t5', kind: 'tree_pine', x: 4, y: 21, solid: true },
      { id: 'fl_hs1', kind: 'hot_spring_rock', x: 23, y: 4, solid: true },
      { id: 'fl_hs2', kind: 'hot_spring_rock', x: 30, y: 5, solid: true },
      { id: 'fl_ps', kind: 'portal_stone', x: 17, y: 3, solid: true, interactId: 'shrine_forest_lake' },
      { id: 'fl_mp', kind: 'mushroom_patch', x: 7, y: 15, solid: false },
      { id: 'fl_sg', kind: 'sign_post', x: 20, y: 22, solid: true, interactId: 'sign_forest' },
      { id: 'fl_quiet_bench', kind: 'bench_h', x: 28, y: 16, solid: true },
      { id: 'fl_vine1', kind: 'secret_arch_vine', x: 16, y: 4, solid: false, foreground: true },
      { id: 'fl_vine2', kind: 'secret_arch_vine', x: 17, y: 4, solid: false, foreground: true },
    ],
    warps: [
      { id: 'fl_to_plaza_1', x: 15, y: 25, targetMap: 'academy_plaza', targetX: 34, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'fl_to_plaza_2', x: 16, y: 25, targetMap: 'academy_plaza', targetX: 35, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'fl_to_plaza_3', x: 17, y: 25, targetMap: 'academy_plaza', targetX: 36, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'fl_to_obelisk_1', x: 24, y: 25, targetMap: 'obelisk_district', targetX: 41, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'fl_to_obelisk_2', x: 25, y: 25, targetMap: 'obelisk_district', targetX: 42, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'fl_to_cavern_1', x: 33, y: 11, targetMap: 'spirit_cavern', targetX: 14, targetY: 21, targetFacing: 'up', triggerOnStep: true },
      { id: 'fl_to_cavern_2', x: 33, y: 12, targetMap: 'spirit_cavern', targetX: 15, targetY: 21, targetFacing: 'up', triggerOnStep: true },
      { id: 'fl_to_cavern_3', x: 33, y: 13, targetMap: 'spirit_cavern', targetX: 16, targetY: 21, targetFacing: 'up', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 11. SPIRIT CAVERN (30 x 24)
 * ============================================================================ */
export function buildSpiritCavernMap(): GameMap {
  const W = 30;
  const H = 24;
  const g = fillGrid(W, H, 'cavern_floor');

  paintRect(g, 0, 0, W, 2, 'wall_cavern');
  paintRect(g, 0, 0, 2, H, 'wall_cavern');
  paintRect(g, W - 2, 0, 2, H, 'wall_cavern');
  paintRect(g, 0, H - 2, W, 2, 'wall_cavern');

  paintRect(g, 0, 10, 2, 3, 'cavern_floor');
  paintRect(g, 14, H - 2, 3, 2, 'cavern_floor');
  paintEllipse(g, 22, 16, 3, 2, 'river_water');
  paintEllipse(g, 14, 8, 3.5, 2.2, 'stone_floor');
  paintRect(g, 22, 3, 4, 3, 'temple_obsidian');
  g[4][24] = 'temple_rune';

  return {
    id: 'spirit_cavern',
    name: 'Spirit Cavern',
    subtitle: 'Crystal Subterranean Grotto · Twin Resonance Switches',
    isInterior: false,
    parallaxTheme: 'cavern_depths',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 15, y: 21, facing: 'up' },
    structures: [],
    props: [
      { id: 'cv_c1', kind: 'crystal_cluster', x: 5, y: 4, solid: true },
      { id: 'cv_c2', kind: 'crystal_cluster', x: 19, y: 4, solid: true },
      { id: 'cv_c3', kind: 'crystal_cluster', x: 6, y: 18, solid: true },
      { id: 'cv_sw1', kind: 'puzzle_switch', x: 8, y: 8, solid: true, interactId: 'switch_cavern_left' },
      { id: 'cv_sw2', kind: 'puzzle_switch', x: 19, y: 8, solid: true, interactId: 'switch_cavern_right' },
      { id: 'cv_chest', kind: 'treasure_chest', x: 15, y: 5, solid: true, interactId: 'chest_cavern_crystal' },
      { id: 'cv_portal', kind: 'portal_stone', x: 15, y: 3, solid: true, interactId: 'shrine_forest_lake' },
      { id: 'cv_tr1', kind: 'torch_stand', x: 10, y: 6, solid: true },
      { id: 'cv_tr2', kind: 'torch_stand', x: 18, y: 6, solid: true },
      { id: 'cv_temple_stair', kind: 'trapdoor_stairs', x: 24, y: 3, solid: false },
    ],
    warps: [
      { id: 'cv_to_abandoned_1', x: 0, y: 10, targetMap: 'abandoned_grounds', targetX: 37, targetY: 12, targetFacing: 'left', triggerOnStep: true },
      { id: 'cv_to_abandoned_2', x: 0, y: 11, targetMap: 'abandoned_grounds', targetX: 37, targetY: 13, targetFacing: 'left', triggerOnStep: true },
      { id: 'cv_to_abandoned_3', x: 0, y: 12, targetMap: 'abandoned_grounds', targetX: 37, targetY: 14, targetFacing: 'left', triggerOnStep: true },
      { id: 'cv_to_forest_1', x: 14, y: 23, targetMap: 'forest_lake', targetX: 31, targetY: 11, targetFacing: 'left', triggerOnStep: true },
      { id: 'cv_to_forest_2', x: 15, y: 23, targetMap: 'forest_lake', targetX: 31, targetY: 12, targetFacing: 'left', triggerOnStep: true },
      { id: 'cv_to_forest_3', x: 16, y: 23, targetMap: 'forest_lake', targetX: 31, targetY: 13, targetFacing: 'left', triggerOnStep: true },
      { id: 'cv_to_temple_b1', x: 24, y: 3, targetMap: 'obsidian_temple_b1', targetX: 12, targetY: 17, targetFacing: 'up', label: 'Descend to Obsidian Temple B1', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 12. MT. DUEL VOLCANO RIDGE (40 x 28) — Northern Caldera Behind Main Academy
 * ============================================================================ */
export function buildVolcanoRidgeMap(): GameMap {
  const W = 40;
  const H = 28;
  const g = fillGrid(W, H, 'ash_ground');

  // Towering basalt caldera rim & glowing lava fissure pools
  paintRect(g, 0, 0, W, 3, 'wall_volcano');
  paintEllipse(g, 20, 6, 8, 3, 'lava_glow');
  paintEllipse(g, 20, 6, 4, 1.5, 'lava_rock');
  paintEllipse(g, 7, 10, 3, 2, 'lava_glow');
  paintEllipse(g, 33, 10, 3, 2, 'lava_glow');

  // Winding obsidian & cliff-step mountain switchback road + Millennium Sun Arch ruins pocket
  paintWindingPath(g, [[20, 27], [20, 18], [14, 14], [26, 13], [20, 10]], 'path_obsidian', 1);
  paintWindingPath(g, [[8, 27], [11, 21], [20, 19]], 'cliff_path_step', 1);
  paintWindingPath(g, [[14, 15], [4, 15]], 'sandstone_ruin', 1);
  paintRect(g, 3, 13, 3, 4, 'sandstone_ruin');
  g[15][4] = 'temple_rune';

  return {
    id: 'volcano_ridge',
    name: 'Mt. Duel Volcano Caldera',
    subtitle: 'Northern Summit · Smoking Fumaroles & Millennium Sun Gate',
    isInterior: false,
    parallaxTheme: 'volcanic_peak',
    width: W,
    height: H,
    ambientSky: '#7c2d12',
    tiles: g,
    defaultSpawn: { x: 20, y: 24, facing: 'up' },
    structures: [],
    props: [
      { id: 'vl_vent1', kind: 'volcano_smoke_vent', x: 11, y: 7, solid: true },
      { id: 'vl_vent2', kind: 'volcano_smoke_vent', x: 27, y: 7, solid: true },
      { id: 'vl_vent3', kind: 'volcano_smoke_vent', x: 31, y: 18, solid: true },
      { id: 'vl_obelisk', kind: 'academy_crest_pillar', x: 6, y: 13, solid: true },
      { id: 'vl_cact1', kind: 'cactus_volcanic', x: 5, y: 22, solid: true },
      { id: 'vl_cact2', kind: 'cactus_volcanic', x: 34, y: 22, solid: true },
      { id: 'vl_r1', kind: 'rock', x: 16, y: 21, solid: true },
      { id: 'vl_r2', kind: 'rock', x: 25, y: 21, solid: true },
      { id: 'vl_sign', kind: 'sign_post', x: 23, y: 23, solid: true, interactId: 'sign_volcano' },
      { id: 'vl_vine', kind: 'secret_arch_vine', x: 4, y: 14, solid: false, foreground: true },
      { id: 'vl_chest', kind: 'treasure_chest', x: 35, y: 6, solid: true, interactId: 'chest_volcano_flare' },
    ],
    warps: [
      { id: 'vl_to_plaza_1', x: 19, y: 27, targetMap: 'academy_plaza', targetX: 13, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'vl_to_plaza_2', x: 20, y: 27, targetMap: 'academy_plaza', targetX: 14, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'vl_to_plaza_3', x: 21, y: 27, targetMap: 'academy_plaza', targetX: 15, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'vl_to_ra_1', x: 7, y: 27, targetMap: 'ra_district', targetX: 29, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'vl_to_ra_2', x: 8, y: 27, targetMap: 'ra_district', targetX: 30, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      {
        id: 'vl_to_millennium_ruins',
        x: 4,
        y: 15,
        targetMap: 'millennium_ruins',
        targetX: 12,
        targetY: 19,
        targetFacing: 'up',
        label: 'Millennium Sandstone Ruins',
        triggerOnStep: true,
        condition: {
          allowedTimes: ['sunset', 'evening', 'night'],
          lockedMessage:
            'The Sandstone Sun Arch stays dormant in bright daylight. Return at Sunset, Evening, or Night (or carry the Millennium Sun Seal).',
        },
      },
    ],
  };
}

/* ============================================================================
 * 13. CAMULA'S GOTHIC CASTLE COURTYARD (32 x 26)
 * ============================================================================ */
export function buildCamulaCastleMap(): GameMap {
  const W = 32;
  const H = 26;
  const g = fillGrid(W, H, 'stone_floor');

  paintRect(g, 0, 0, W, 2, 'wall_castle');
  paintRect(g, 0, 0, 2, H, 'wall_castle');
  paintRect(g, W - 2, 0, 2, H, 'wall_castle');
  paintRect(g, 3, 10, W - 6, 12, 'path_obsidian');
  paintRect(g, 14, 9, 4, 17, 'carpet_purple');
  g[9][15] = 'door_mat';
  g[9][16] = 'door_mat';

  return {
    id: 'camula_castle',
    name: "Camula's Castle",
    subtitle: 'Midnight Spire · Shadow Rider Stronghold',
    isInterior: false,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 15, y: 23, facing: 'up' },
    structures: [
      {
        id: 'camula_citadel',
        kind: 'camula_castle',
        x: 11,
        y: 2,
        w: 10,
        h: 7,
        solidRects: [{ x: 11, y: 3, w: 10, h: 6 }],
        label: 'Shadow Throne Keep',
      },
    ],
    props: [
      { id: 'cm_t1', kind: 'torch_stand', x: 13, y: 12, solid: true },
      { id: 'cm_t2', kind: 'torch_stand', x: 18, y: 12, solid: true },
      { id: 'cm_t3', kind: 'torch_stand', x: 13, y: 19, solid: true },
      { id: 'cm_t4', kind: 'torch_stand', x: 18, y: 19, solid: true },
      { id: 'cm_p1', kind: 'ruin_pillar', x: 5, y: 8, solid: true },
      { id: 'cm_p2', kind: 'ruin_pillar', x: 26, y: 8, solid: true },
      { id: 'cm_p3', kind: 'ruin_pillar', x: 5, y: 16, solid: true },
      { id: 'cm_p4', kind: 'ruin_pillar', x: 26, y: 16, solid: true },
      { id: 'cm_st1', kind: 'statue', x: 8, y: 20, solid: true },
      { id: 'cm_st2', kind: 'statue', x: 23, y: 20, solid: true },
    ],
    warps: [
      { id: 'cm_to_abandoned_1', x: 15, y: 25, targetMap: 'abandoned_grounds', targetX: 8, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'cm_to_abandoned_2', x: 16, y: 25, targetMap: 'abandoned_grounds', targetX: 9, targetY: 2, targetFacing: 'down', triggerOnStep: true },
      { id: 'cm_enter_throne_1', x: 15, y: 9, targetMap: 'camula_throne_interior', targetX: 11, targetY: 16, targetFacing: 'up', label: 'Enter Shadow Throne Keep', triggerOnStep: true },
      { id: 'cm_enter_throne_2', x: 16, y: 9, targetMap: 'camula_throne_interior', targetX: 12, targetY: 16, targetFacing: 'up', label: 'Enter Shadow Throne Keep', triggerOnStep: true },
    ],
  };
}
