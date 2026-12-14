/**
 * All 29 Dormitory Floor & Suite Maps (Canonical Yu-Gi-Oh! GX Hierarchy):
 *  - Slifer Red Lodge (Ground 1F Rooms 101–106 + Optional Hidden Basement B01 = 7 Total Rooms, zero upper floors)
 *  - Ra Yellow Villa (3 Floors: 1F 101–102, 2F 201–210 w/ Bastion in 201, 3F 301–310 w/ Sartyr & Honors = 22 Total Rooms)
 *  - Obelisk Boys' Chateau (5 Floors: 1F 101–103, 2F 201–205, 3F 301–312, 4F 401–412 w/ Atticus in 401, 5F 501–512 w/ Zane in 501 = 44 Total Rooms)
 *  - Obelisk Girls' Rose Villa (4 Floors: 1F 101–103, 2F 201–210, 3F 301–310 w/ Jasmine 301 & Mindy 302, 4F 401–410 w/ Alexis 401 = 33 Total Rooms)
 * Preserves OverworldView customizer anchor coords in student_dorm_room (rug [5..10, 6..9], poster, lamp, trophy).
 */

import type { GameMap, MapProp, MapWarp } from '../../types/game';
import { addInteriorShell, fillGrid, paintEllipse, paintRect } from './helpers';

/* ============================================================================
 * 1. SLIFER RED — 1F GROUND FLOOR COMMONS & PORCH (32 x 19)
 * Houses Room 101 (Entry Porch), Room 102 (Dining/Common Room),
 * Doors to Rooms 103–106, and Secret Cellar Trapdoor -> Room B01.
 * Zero upper-floor staircases or elevators.
 * ============================================================================ */
export function buildSliferDormInterior(): GameMap {
  const W = 32;
  const H = 19;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [7, 15, 23]);

  // Room 102: Dining / Common Room main crimson rug
  paintRect(g, 5, 5, 22, 8, 'carpet_red');
  paintRect(g, 12, 7, 8, 3, 'wood_floor_dark');
  // Room 101: South Entry Porch apron
  paintRect(g, 11, 14, 10, 4, 'wood_floor_dark');
  paintRect(g, 2, 4, 4, 4, 'floor_kitchen');
  // North wing door mats: 103 (4..5), 104 (11..12), 105 (19..20), 106 (26..27)
  g[3][4] = 'door_mat';
  g[3][5] = 'door_mat';
  g[3][11] = 'door_mat';
  g[3][12] = 'door_mat';
  g[3][19] = 'door_mat';
  g[3][20] = 'door_mat';
  g[3][26] = 'door_mat';
  g[3][27] = 'door_mat';
  // Hidden trapdoor mat to Room B01 in SE corner
  g[15][28] = 'door_mat';
  // South Entrance Entry Porch doors (101)
  g[17][15] = 'door_mat';
  g[17][16] = 'door_mat';

  return {
    id: 'slifer_dorm_interior',
    name: 'Slifer Red — 1F Common Room & Porch',
    subtitle: 'Ground Floor (101 Porch · 102 Commons · Rooms 103–106 · B01 Cellar)',
    isInterior: true,
    buildingId: 'slifer_dorm',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#450a0a',
    tiles: g,
    defaultSpawn: { x: 15, y: 15, facing: 'up' },
    structures: [],
    props: [
      // Room signs
      { id: 'sl1_sign_101', kind: 'sign_post', x: 13, y: 15, solid: true, interactId: 'sign_slifer_101' },
      { id: 'sl1_sign_102', kind: 'sign_post', x: 17, y: 12, solid: true, interactId: 'sign_slifer_102' },
      { id: 'sl1_sign_103', kind: 'sign_post', x: 3, y: 4, solid: true, interactId: 'sign_slifer_bathhouse' },
      { id: 'sl1_sign_104', kind: 'sign_post', x: 10, y: 4, solid: true, interactId: 'sign_room_jaden' },
      { id: 'sl1_sign_105', kind: 'sign_post', x: 18, y: 4, solid: true, interactId: 'sign_room_chumley' },
      { id: 'sl1_sign_106', kind: 'sign_post', x: 25, y: 4, solid: true, interactId: 'sign_room_player' },
      { id: 'sl1_sign_b01', kind: 'sign_post', x: 27, y: 15, solid: true, interactId: 'sign_slifer_b01' },
      { id: 'sl1_trap', kind: 'trapdoor_stairs', x: 28, y: 15, solid: false },
      // Porch & Lounge furnishings
      { id: 'sl1_fire', kind: 'campfire', x: 15, y: 5, solid: true, interactId: 'campfire_slifer' },
      { id: 'sl1_tb1', kind: 'dining_table', x: 8, y: 9, solid: true },
      { id: 'sl1_tb2', kind: 'dining_table', x: 22, y: 9, solid: true },
      { id: 'sl1_egg', kind: 'eggwich_rack', x: 7, y: 4, solid: true, interactId: 'prop_golden_eggwich' },
      { id: 'sl1_fridge', kind: 'fridge', x: 2, y: 5, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'sl1_sofa', kind: 'sofa_red', x: 12, y: 11, solid: true },
      { id: 'sl1_ctbl', kind: 'coffee_table', x: 15, y: 11, solid: true },
      { id: 'sl1_piano', kind: 'piano_grand', x: 25, y: 11, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'sl1_bn1', kind: 'banner_red', x: 9, y: 3, solid: false },
      { id: 'sl1_bn2', kind: 'banner_red', x: 23, y: 3, solid: false },
      { id: 'sl1_desk', kind: 'study_desk', x: 3, y: 14, solid: true, interactId: 'prop_study_desk' },
      { id: 'sl1_vm', kind: 'vending_machine', x: 29, y: 11, solid: true },
      { id: 'sl1_palm', kind: 'potted_palm', x: 11, y: 16, solid: true },
    ],
    warps: [
      { id: 'exit_slifer_1', x: 15, y: 17, targetMap: 'slifer_district', targetX: 18, targetY: 12, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_slifer_2', x: 16, y: 17, targetMap: 'slifer_district', targetX: 19, targetY: 12, targetFacing: 'down', triggerOnStep: true },
      { id: 'slifer_to_103_1', x: 4, y: 3, targetMap: 'slifer_bathhouse', targetX: 9, targetY: 12, targetFacing: 'up', label: 'Enter Room 103 (Kitchen & Bathhouse)', triggerOnStep: true },
      { id: 'slifer_to_103_2', x: 5, y: 3, targetMap: 'slifer_bathhouse', targetX: 10, targetY: 12, targetFacing: 'up', label: 'Enter Room 103 (Kitchen & Bathhouse)', triggerOnStep: true },
      { id: 'slifer_to_104_1', x: 11, y: 3, targetMap: 'slifer_room_jaden', targetX: 9, targetY: 11, targetFacing: 'up', label: 'Enter Room 104 (Jaden & Syrus)', triggerOnStep: true },
      { id: 'slifer_to_104_2', x: 12, y: 3, targetMap: 'slifer_room_jaden', targetX: 10, targetY: 11, targetFacing: 'up', label: 'Enter Room 104 (Jaden & Syrus)', triggerOnStep: true },
      { id: 'slifer_to_105_1', x: 19, y: 3, targetMap: 'slifer_room_chumley', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Room 105 (Chumley's Room)", triggerOnStep: true },
      { id: 'slifer_to_105_2', x: 20, y: 3, targetMap: 'slifer_room_chumley', targetX: 9, targetY: 11, targetFacing: 'up', label: "Enter Room 105 (Chumley's Room)", triggerOnStep: true },
      { id: 'slifer_to_106_1', x: 26, y: 3, targetMap: 'student_dorm_room', targetX: 7, targetY: 12, targetFacing: 'up', label: 'Enter Room 106 (Spare Bunk / Your Suite)', triggerOnStep: true },
      { id: 'slifer_to_106_2', x: 27, y: 3, targetMap: 'student_dorm_room', targetX: 8, targetY: 12, targetFacing: 'up', label: 'Enter Room 106 (Spare Bunk / Your Suite)', triggerOnStep: true },
      { id: 'slifer_to_b01', x: 28, y: 15, targetMap: 'slifer_basement', targetX: 4, targetY: 12, targetFacing: 'right', label: "Descend Trapdoor -> Room B01 (Chazz's Secret Basement)", triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1B. SLIFER RED — ROOM B01 CHAZZ'S SECRET LUXURY BASEMENT / BOWLING ROOM (24 x 16)
 * ============================================================================ */
export function buildSliferBasementMap(): GameMap {
  const W = 24;
  const H = 16;
  const g = fillGrid(W, H, 'floor_marble_dark');
  addInteriorShell(g, W, H, [5, 12, 19]);

  // Polished hardwood bowling lane along north-center strip
  paintRect(g, 5, 5, 14, 3, 'wood_floor');
  paintRect(g, 5, 5, 14, 1, 'neon_line');
  paintRect(g, 5, 7, 14, 1, 'neon_line');
  // Plush velvet luxury seating lounge
  paintRect(g, 6, 9, 12, 4, 'carpet_gold');
  g[13][4] = 'door_mat';

  return {
    id: 'slifer_basement',
    name: "Room B01 — Chazz's Secret Luxury Basement",
    subtitle: 'Slifer Underground · Private Bowling Lane, Velvet Bar & Ojama Stash',
    isInterior: true,
    buildingId: 'slifer_dorm',
    floorNumber: -1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e1b4b',
    tiles: g,
    defaultSpawn: { x: 4, y: 12, facing: 'right' },
    structures: [],
    props: [
      { id: 'sb01_trap', kind: 'trapdoor_stairs', x: 4, y: 13, solid: false },
      { id: 'sb01_scorer', kind: 'holo_table', x: 4, y: 6, solid: true, interactId: 'prop_chazz_bowling' },
      { id: 'sb01_pins', kind: 'trophy_pedestal', x: 20, y: 6, solid: true, interactId: 'prop_chazz_bowling' },
      { id: 'sb01_poster', kind: 'duel_poster', x: 10, y: 3, solid: false, interactId: 'prop_chazz_banner' },
      { id: 'sb01_ojama', kind: 'deck_case_personal', x: 14, y: 3, solid: true, interactId: 'prop_chazz_ojama' },
      { id: 'sb01_sofa1', kind: 'sofa_blue', x: 8, y: 10, solid: true },
      { id: 'sb01_sofa2', kind: 'sofa_red', x: 14, y: 10, solid: true },
      { id: 'sb01_ctbl', kind: 'coffee_table', x: 11, y: 11, solid: true },
      { id: 'sb01_piano', kind: 'piano_grand', x: 19, y: 10, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'sb01_fridge', kind: 'fridge', x: 21, y: 4, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'sb01_palm', kind: 'potted_palm', x: 2, y: 4, solid: true },
    ],
    warps: [
      { id: 'sb01_to_1f', x: 4, y: 13, targetMap: 'slifer_dorm_interior', targetX: 28, targetY: 14, targetFacing: 'up', label: 'Climb Ladder -> Slifer 1F Commons', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1C. SLIFER RED — ROOM 103 KITCHEN / BATHHOUSE (20 x 15)
 * ============================================================================ */
export function buildSliferBathhouseMap(): GameMap {
  const W = 20;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 15]);

  paintRect(g, 2, 4, 7, 7, 'floor_kitchen');
  paintRect(g, 9, 4, 1, 6, 'wall_wood_panel');
  paintRect(g, 10, 4, 8, 9, 'floor_bath_tile');
  paintEllipse(g, 14, 7, 2, 1.5, 'hot_spring');
  g[13][9] = 'door_mat';
  g[13][10] = 'door_mat';

  return {
    id: 'slifer_bathhouse',
    name: 'Room 103 — Slifer Kitchen & Bathhouse',
    subtitle: 'Ground Floor · Communal Stove, Washroom Sinks & Cedar Soak',
    isInterior: true,
    buildingId: 'slifer_dorm',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#450a0a',
    tiles: g,
    defaultSpawn: { x: 9, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'sb_kitch', kind: 'kitchen_counter', x: 3, y: 4, solid: true, interactId: 'prop_slifer_kitchen' },
      { id: 'sb_stove', kind: 'stove_counter', x: 5, y: 4, solid: true, interactId: 'prop_slifer_kitchen' },
      { id: 'sb_fridge', kind: 'fridge', x: 7, y: 4, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'sb_dtbl', kind: 'dining_table', x: 5, y: 8, solid: true },
      { id: 'sb_sink1', kind: 'washroom_sink', x: 11, y: 4, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'sb_show1', kind: 'shower_stall', x: 16, y: 4, solid: true },
      { id: 'sb_lock', kind: 'locker_bank', x: 11, y: 11, solid: true },
      { id: 'sb_hsr1', kind: 'hot_spring_rock', x: 12, y: 7, solid: true },
      { id: 'sb_hsr2', kind: 'hot_spring_rock', x: 16, y: 7, solid: true },
      { id: 'sb_cool', kind: 'water_cooler', x: 2, y: 11, solid: true, interactId: 'prop_water_cooler' },
    ],
    warps: [
      { id: 'sb_exit_1', x: 9, y: 13, targetMap: 'slifer_dorm_interior', targetX: 4, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'sb_exit_2', x: 10, y: 13, targetMap: 'slifer_dorm_interior', targetX: 5, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 2. SLIFER RED — ROOM 104: JADEN YUKI & SYRUS TRUESDALE'S ROOM (20 x 14)
 * ============================================================================ */
export function buildSliferRoomJadenMap(): GameMap {
  const W = 20;
  const H = 14;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 15]);
  paintRect(g, 2, 5, 7, 5, 'carpet_red');
  paintRect(g, 11, 5, 7, 5, 'carpet_blue');
  g[12][9] = 'door_mat';
  g[12][10] = 'door_mat';

  return {
    id: 'slifer_room_jaden',
    name: 'Room 104 — Jaden Yuki & Syrus Truesdale',
    subtitle: 'Ground Floor · HERO Bunk, Winged Kuriboh & Vehicroid Workbench',
    isInterior: true,
    buildingId: 'slifer_dorm',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#450a0a',
    tiles: g,
    defaultSpawn: { x: 9, y: 11, facing: 'up' },
    structures: [],
    props: [
      // Jaden's west side
      { id: 'jr_bed', kind: 'bed_personal', x: 3, y: 4, solid: true, interactId: 'prop_jaden_bunk' },
      { id: 'jr_poster', kind: 'duel_poster', x: 6, y: 3, solid: false, interactId: 'prop_jaden_poster' },
      { id: 'jr_deck', kind: 'deck_case_personal', x: 8, y: 4, solid: true, interactId: 'prop_jaden_deck' },
      { id: 'jr_fridge', kind: 'fridge', x: 2, y: 10, solid: true, interactId: 'prop_jaden_snacks' },
      { id: 'jr_crate', kind: 'dock_crate', x: 4, y: 10, solid: true, interactId: 'prop_jaden_snacks' },
      { id: 'jr_bn', kind: 'banner_red', x: 10, y: 3, solid: false },
      // Syrus's east side
      { id: 'sr_bed', kind: 'bed_personal', x: 16, y: 4, solid: true },
      { id: 'sr_desk', kind: 'study_desk', x: 13, y: 4, solid: true, interactId: 'prop_syrus_workbench' },
      { id: 'sr_book', kind: 'bookshelf_tall', x: 11, y: 3, solid: true, interactId: 'prop_syrus_notes' },
      { id: 'sr_ward', kind: 'wardrobe', x: 17, y: 7, solid: true },
      { id: 'sr_arm', kind: 'armchair', x: 14, y: 9, solid: true },
      { id: 'sr_deck', kind: 'deck_case_personal', x: 16, y: 10, solid: true },
    ],
    warps: [
      { id: 'jr_exit_1', x: 9, y: 12, targetMap: 'slifer_dorm_interior', targetX: 11, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'jr_exit_2', x: 10, y: 12, targetMap: 'slifer_dorm_interior', targetX: 12, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3. SLIFER RED — ROOM 105: CHUMLEY HUFFINGTON'S ROOM (18 x 14)
 * ============================================================================ */
export function buildSliferRoomChumleyMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_gold');
  paintRect(g, 13, 9, 3, 3, 'floor_kitchen');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'slifer_room_chumley',
    name: "Room 105 — Chumley Huffington's Quarters",
    subtitle: 'Ground Floor · Koala Card Sketchbooks & Grilled Cheese Kitchenette',
    isInterior: true,
    buildingId: 'slifer_dorm',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#78350f',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'ch_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'ch_desk', kind: 'study_desk', x: 12, y: 4, solid: true, interactId: 'prop_chumley_sketchbook' },
      { id: 'ch_stove', kind: 'stove_counter', x: 14, y: 9, solid: true, interactId: 'prop_chumley_grill' },
      { id: 'ch_fridge', kind: 'fridge', x: 15, y: 4, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'ch_tea', kind: 'tea_table', x: 8, y: 7, solid: true, interactId: 'prop_chumley_grill' },
      { id: 'ch_sofa', kind: 'sofa_cream', x: 3, y: 10, solid: true },
      { id: 'ch_poster', kind: 'duel_poster', x: 8, y: 3, solid: false },
      { id: 'ch_plant', kind: 'potted_palm', x: 2, y: 12, solid: true },
    ],
    warps: [
      { id: 'chm_exit_1', x: 8, y: 12, targetMap: 'slifer_dorm_interior', targetX: 19, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'chm_exit_2', x: 9, y: 12, targetMap: 'slifer_dorm_interior', targetX: 20, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 4. SLIFER RED — ROOM 106: SPARE BUNK / YOUR DORM SUITE (18 x 15)
 * Preserves exact OverworldView customizer rug [5..10, 6..9], poster, lamp, trophy coords
 * ============================================================================ */
export function buildDormRoomMap(): GameMap {
  const W = 18;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 11, 15]);
  paintRect(g, 5, 6, 6, 4, 'carpet_red');
  paintRect(g, 2, 10, 3, 3, 'floor_bath_tile');
  g[13][7] = 'door_mat';
  g[13][8] = 'door_mat';

  return {
    id: 'student_dorm_room',
    name: 'Room 106 — Spare Bunk / Your Suite',
    subtitle: 'Ground Floor Slifer Quarters · Wardrobe, Washroom, Desk & Rest',
    isInterior: true,
    buildingId: 'slifer_dorm',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 8, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'bed1', kind: 'dorm_bed', x: 3, y: 4, solid: true, interactId: 'prop_dorm_bed' },
      { id: 'desk1', kind: 'study_desk', x: 12, y: 4, solid: true, interactId: 'prop_study_desk' },
      { id: 'd_book', kind: 'bookshelf_tall', x: 8, y: 3, solid: true, interactId: 'prop_study_desk' },
      { id: 'd_case', kind: 'card_case', x: 13, y: 9, solid: true, interactId: 'case_hero' },
      { id: 'd_ward', kind: 'wardrobe', x: 15, y: 4, solid: true, interactId: 'prop_dorm_wardrobe' },
      { id: 'd_sofa', kind: 'sofa_red', x: 14, y: 11, solid: true },
      { id: 'd_sink', kind: 'washroom_sink', x: 2, y: 10, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'd_dres', kind: 'dresser', x: 3, y: 7, solid: true },
      { id: 'd_plant', kind: 'potted_palm', x: 15, y: 12, solid: true },
      { id: 'd_bn', kind: 'banner_red', x: 6, y: 3, solid: false },
      { id: 'd_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'exit_dorm_1', x: 7, y: 13, targetMap: 'slifer_dorm_interior', targetX: 26, targetY: 5, targetFacing: 'down', label: 'Exit to Slifer 1F Commons', triggerOnStep: true },
      { id: 'exit_dorm_2', x: 8, y: 13, targetMap: 'slifer_dorm_interior', targetX: 27, targetY: 5, targetFacing: 'down', label: 'Exit to Slifer 1F Commons', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 5. RA YELLOW — 1F LOBBY/LOUNGE (101) & CAFETERIA/DINING HALL (102) (34 x 19)
 * Elevator at (24, 3)/(24, 4) -> elevatorStop (24, 5)
 * ============================================================================ */
export function buildRaDormInterior(): GameMap {
  const W = 34;
  const H = 19;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 11, 17, 29]);

  // West Half: Room 101 Main Lobby / Lounge
  paintRect(g, 2, 5, 14, 11, 'carpet_yellow');
  paintRect(g, 4, 8, 9, 5, 'carpet_gold');
  // Central divider wall with wide doorway between 101 Lounge and 102 Dining Hall
  paintRect(g, 17, 3, 1, 5, 'wall_partition');
  paintRect(g, 17, 13, 1, 5, 'wall_partition');
  // East Half: Room 102 Cafeteria / Dining Hall
  paintRect(g, 19, 6, 13, 10, 'wood_floor');
  paintRect(g, 24, 12, 7, 5, 'floor_kitchen');

  g[4][24] = 'door_mat';
  g[4][29] = 'door_mat';
  g[17][10] = 'door_mat';
  g[17][11] = 'door_mat';

  return {
    id: 'ra_dorm_interior',
    name: 'Ra Yellow Villa — 1F Lobby & Dining Hall',
    subtitle: 'Room 101 Main Lobby/Lounge · Room 102 Cafeteria/Dining · Elevator (1F–3F)',
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 10, y: 16, facing: 'up' },
    structures: [],
    props: [
      { id: 'ra1_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'ra1_st_up', kind: 'stair_up', x: 29, y: 4, solid: false },
      { id: 'ra1_sign_101', kind: 'sign_post', x: 8, y: 15, solid: true, interactId: 'sign_ra_101' },
      { id: 'ra1_sign_102', kind: 'sign_post', x: 19, y: 10, solid: true, interactId: 'sign_ra_102' },
      { id: 'ra1_bn1', kind: 'banner_yellow', x: 8, y: 3, solid: false },
      { id: 'ra1_bn2', kind: 'banner_yellow', x: 19, y: 3, solid: false },
      { id: 'ra1_trop', kind: 'trophy_case', x: 12, y: 3, solid: true },
      { id: 'ra1_desk', kind: 'study_desk', x: 4, y: 5, solid: true, interactId: 'prop_study_desk' },
      { id: 'ra1_sofa', kind: 'sofa_cream', x: 4, y: 10, solid: true },
      { id: 'ra1_ctbl', kind: 'coffee_table', x: 6, y: 12, solid: true },
      { id: 'ra1_piano', kind: 'piano_grand', x: 13, y: 8, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'ra1_tbl1', kind: 'dining_table', x: 20, y: 8, solid: true },
      { id: 'ra1_tbl2', kind: 'dining_table', x: 26, y: 8, solid: true },
      { id: 'ra1_curry', kind: 'curry_pot', x: 24, y: 13, solid: true, interactId: 'prop_ra_curry_special' },
      { id: 'ra1_sc', kind: 'steam_counter', x: 27, y: 13, solid: true, interactId: 'prop_cafeteria_counter' },
      { id: 'ra1_fridge', kind: 'fridge', x: 30, y: 13, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'ra1_vm', kind: 'vending_machine', x: 31, y: 7, solid: true },
      { id: 'ra1_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'exit_ra_1', x: 10, y: 17, targetMap: 'ra_district', targetX: 18, targetY: 12, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_ra_2', x: 11, y: 17, targetMap: 'ra_district', targetX: 19, targetY: 12, targetFacing: 'down', triggerOnStep: true },
      { id: 'ra1_st_to_2f', x: 29, y: 4, targetMap: 'ra_dorm_f2', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Stairs -> 2F Student Rooms (201–210)', triggerOnStep: true },
      {
        id: 'ra1_elevator',
        x: 24,
        y: 4,
        targetMap: 'ra_dorm_f2',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Ra Honor Elevator (1F–3F)',
        triggerOnStep: true,
        elevatorBuildingId: 'ra_dorm',
      },
    ],
  };
}

/* Helper to paint a corridor of 10-12 numbered suite doors cleanly */
function buildWingDoorProps(
  prefix: string,
  startNum: number,
  northCoords: number[],
  southCoords: number[],
  signPrefix: string
): MapProp[] {
  const props: MapProp[] = [];
  northCoords.forEach((nx, i) => {
    const num = startNum + i;
    props.push({
      id: `${prefix}_sign_${num}`,
      kind: 'sign_post',
      x: nx - 1,
      y: 4,
      solid: true,
      interactId: `${signPrefix}_${num}`,
    });
  });
  southCoords.forEach((sx, i) => {
    const num = startNum + northCoords.length + i;
    props.push({
      id: `${prefix}_sign_${num}`,
      kind: 'sign_post',
      x: sx - 1,
      y: 13,
      solid: true,
      interactId: `${signPrefix}_${num}`,
    });
  });
  return props;
}

/* ============================================================================
 * 6. RA YELLOW — 2F STUDENT ROOMS 201–210 (36 x 18) — Bastion Misawa in Room 201
 * ============================================================================ */
export function buildRaDormF2Map(): GameMap {
  const W = 36;
  const H = 18;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [9, 17, 27]);

  paintRect(g, 3, 7, 30, 4, 'carpet_yellow');
  const northX = [7, 11, 15, 19, 29];
  const southX = [7, 13, 19, 25, 31];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][33] = 'door_mat';

  return {
    id: 'ra_dorm_f2',
    name: 'Ra Yellow Villa — 2F Student Wing (201–210)',
    subtitle: "Bastion Misawa's Suite (201) & Honor Student Quarters (202–210)",
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 15, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'ra2_st_dn', kind: 'stair_down', x: 3, y: 4, solid: false },
      { id: 'ra2_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'ra2_st_up', kind: 'stair_up', x: 33, y: 4, solid: false },
      ...buildWingDoorProps('ra2', 201, northX, southX, 'sign_ra'),
      { id: 'ra2_bb', kind: 'blackboard', x: 21, y: 3, solid: true, interactId: 'prop_blackboard' },
      { id: 'ra2_bs1', kind: 'bookshelf_lore', x: 9, y: 11, solid: true, interactId: 'prop_library_shelf' },
      { id: 'ra2_car', kind: 'study_carrel', x: 15, y: 11, solid: true, interactId: 'prop_study_desk' },
      { id: 'ra2_sofa', kind: 'sofa_cream', x: 21, y: 11, solid: true },
      { id: 'ra2_palm', kind: 'potted_palm', x: 32, y: 11, solid: true },
    ],
    warps: [
      { id: 'ra2_to_1f', x: 3, y: 4, targetMap: 'ra_dorm_interior', targetX: 29, targetY: 6, targetFacing: 'down', label: 'Stairs -> 1F Lobby & Dining', triggerOnStep: true },
      { id: 'ra2_to_3f', x: 33, y: 4, targetMap: 'ra_dorm_f3', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Stairs -> 3F Student Wing (301–310)', triggerOnStep: true },
      { id: 'ra2_to_bastion', x: 7, y: 3, targetMap: 'ra_room_bastion', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Room 201 (Bastion Misawa's Suite)", triggerOnStep: true },
      { id: 'ra2_to_202', x: 11, y: 3, targetMap: 'ra_player_suite', targetX: 8, targetY: 12, targetFacing: 'up', label: 'Enter Room 202 (Ra Yellow Honor Suite)', triggerOnStep: true },
      { id: 'ra2_to_203', x: 15, y: 3, targetMap: 'ra_suite_203', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 203 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_204', x: 19, y: 3, targetMap: 'ra_suite_204', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 204 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_205', x: 29, y: 3, targetMap: 'ra_suite_205', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 205 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_206', x: 7, y: 14, targetMap: 'ra_suite_206', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 206 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_207', x: 13, y: 14, targetMap: 'ra_suite_207', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 207 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_208', x: 19, y: 14, targetMap: 'ra_suite_208', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 208 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_209', x: 25, y: 14, targetMap: 'ra_suite_209', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 209 (Ra Student Suite)', triggerOnStep: true },
      { id: 'ra2_to_210', x: 31, y: 14, targetMap: 'ra_suite_210', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 210 (Ra Student Suite)', triggerOnStep: true },
      {
        id: 'ra2_elevator',
        x: 24,
        y: 4,
        targetMap: 'ra_dorm_f3',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Ra Honor Elevator (1F–3F)',
        triggerOnStep: true,
        elevatorBuildingId: 'ra_dorm',
      },
    ],
  };
}

/* ============================================================================
 * 7. RA YELLOW — ROOM 201 BASTION MISAWA'S SUITE (18 x 14)
 * ============================================================================ */
export function buildRaRoomBastionMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_green');
  paintRect(g, 13, 9, 3, 3, 'floor_tatami');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'ra_room_bastion',
    name: "Room 201 — Bastion Misawa's Suite",
    subtitle: 'Six Elemental Deck Vaults & Analytical Equation Boards',
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'bs_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'bs_bb', kind: 'blackboard', x: 7, y: 3, solid: true, interactId: 'prop_bastion_formula' },
      { id: 'bs_lore', kind: 'bookshelf_lore', x: 12, y: 4, solid: true, interactId: 'prop_bastion_volumes' },
      { id: 'bs_ward', kind: 'wardrobe', x: 15, y: 4, solid: true },
      { id: 'bs_deck1', kind: 'deck_case_personal', x: 14, y: 7, solid: true, interactId: 'prop_bastion_six_decks' },
      { id: 'bs_bonsai', kind: 'bonsai', x: 14, y: 10, solid: true, interactId: 'prop_bonsai_calm' },
      { id: 'bs_desk', kind: 'study_carrel', x: 3, y: 9, solid: true, interactId: 'prop_study_desk' },
      { id: 'bs_chess', kind: 'chess_table', x: 5, y: 10, solid: true, interactId: 'prop_duel_chess' },
    ],
    warps: [
      { id: 'bs_exit_1', x: 8, y: 12, targetMap: 'ra_dorm_f2', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'bs_exit_2', x: 9, y: 12, targetMap: 'ra_dorm_f2', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 8. RA YELLOW — 3F TOP FLOOR STUDENT ROOMS 301–310 (36 x 18)
 * Capped at Floor 3 (No upward stairs). Sartyr in 301, Honors Suite in 302.
 * ============================================================================ */
export function buildRaDormF3Map(): GameMap {
  const W = 36;
  const H = 18;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [9, 17, 27]);

  paintRect(g, 3, 7, 30, 4, 'carpet_yellow');
  paintRect(g, 19, 4, 4, 3, 'floor_kitchen');
  const northX = [7, 12, 16, 28, 32];
  const southX = [7, 13, 19, 25, 31];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][24] = 'door_mat';

  return {
    id: 'ra_dorm_f3',
    name: 'Ra Yellow Villa — 3F Top Floor (301–310)',
    subtitle: "Dorm Head Sartyr's Suite (301), Honors Suite (302) & Rooms 303–310",
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 15, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'ra3_st_dn', kind: 'stair_down', x: 3, y: 4, solid: false },
      { id: 'ra3_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      ...buildWingDoorProps('ra3', 301, northX, southX, 'sign_ra'),
      { id: 'ra3_curry', kind: 'curry_pot', x: 20, y: 4, solid: true, interactId: 'prop_ra_curry_special' },
      { id: 'ra3_stove', kind: 'stove_counter', x: 22, y: 4, solid: true },
      { id: 'ra3_term', kind: 'duel_terminal', x: 16, y: 11, solid: true, interactId: 'prop_tactical_sim' },
      { id: 'ra3_lore', kind: 'bookshelf_lore', x: 9, y: 11, solid: true, interactId: 'prop_ra_honor_archive' },
      { id: 'ra3_sofa', kind: 'sofa_cream', x: 22, y: 11, solid: true },
      { id: 'ra3_bcn', kind: 'duel_ring_beacon', x: 28, y: 11, solid: true, interactId: 'beacon_ra_duel' },
    ],
    warps: [
      { id: 'ra3_to_2f', x: 3, y: 4, targetMap: 'ra_dorm_f2', targetX: 33, targetY: 6, targetFacing: 'down', label: 'Stairs -> 2F Student Wing', triggerOnStep: true },
      { id: 'ra3_to_sartyr', x: 7, y: 3, targetMap: 'ra_room_sartyr', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Room 301 (Dorm Head Sartyr)", triggerOnStep: true },
      { id: 'ra3_to_honors', x: 12, y: 3, targetMap: 'ra_room_honors', targetX: 9, targetY: 11, targetFacing: 'up', label: 'Enter Room 302 (Ra Honors Suite)', triggerOnStep: true },
      { id: 'ra3_to_303', x: 16, y: 3, targetMap: 'ra_suite_303', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 303 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_304', x: 28, y: 3, targetMap: 'ra_suite_304', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 304 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_305', x: 32, y: 3, targetMap: 'ra_suite_305', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 305 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_306', x: 7, y: 14, targetMap: 'ra_suite_306', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 306 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_307', x: 13, y: 14, targetMap: 'ra_suite_307', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 307 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_308', x: 19, y: 14, targetMap: 'ra_suite_308', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 308 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_309', x: 25, y: 14, targetMap: 'ra_suite_309', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 309 (Ra Senior Suite)', triggerOnStep: true },
      { id: 'ra3_to_310', x: 31, y: 14, targetMap: 'ra_suite_310', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Room 310 (Ra Senior Suite)', triggerOnStep: true },
      {
        id: 'ra3_elevator',
        x: 24,
        y: 4,
        targetMap: 'ra_dorm_interior',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Ra Honor Elevator (1F–3F)',
        triggerOnStep: true,
        elevatorBuildingId: 'ra_dorm',
      },
    ],
  };
}

/* ============================================================================
 * 9. RA YELLOW — ROOM 301 SARTYR'S DORM MASTER QUARTERS (18 x 14)
 * ============================================================================ */
export function buildRaRoomSartyrMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_gold');
  paintRect(g, 11, 4, 5, 4, 'floor_kitchen');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'ra_room_sartyr',
    name: "Room 301 — Sartyr's Dorm Master Quarters",
    subtitle: 'Simmering Golden Curry Cauldron & Don Zaloog Shrine',
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'st_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'st_curry', kind: 'curry_pot', x: 12, y: 4, solid: true, interactId: 'prop_sartyr_cauldron' },
      { id: 'st_stove', kind: 'stove_counter', x: 14, y: 4, solid: true },
      { id: 'st_fridge', kind: 'fridge', x: 15, y: 6, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'st_tea', kind: 'dining_table', x: 8, y: 7, solid: true, interactId: 'prop_sartyr_spices' },
      { id: 'st_arm', kind: 'armchair', x: 4, y: 10, solid: true },
      { id: 'st_poster', kind: 'duel_poster', x: 7, y: 3, solid: false, interactId: 'prop_sartyr_idol' },
      { id: 'st_book', kind: 'bookshelf_tall', x: 14, y: 10, solid: true },
    ],
    warps: [
      { id: 'srt_exit_1', x: 8, y: 12, targetMap: 'ra_dorm_f3', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'srt_exit_2', x: 9, y: 12, targetMap: 'ra_dorm_f3', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 10. RA YELLOW — ROOM 302 SENIOR HONORS SUITE (20 x 14)
 * ============================================================================ */
export function buildRaRoomHonorsMap(): GameMap {
  const W = 20;
  const H = 14;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [5, 11, 16]);
  paintRect(g, 5, 5, 8, 5, 'carpet_yellow');
  paintRect(g, 14, 4, 4, 5, 'floor_bath_tile');
  paintRect(g, 13, 4, 1, 3, 'wall_partition');
  paintRect(g, 2, 9, 4, 3, 'floor_tatami');
  g[12][9] = 'door_mat';
  g[12][10] = 'door_mat';

  return {
    id: 'ra_room_honors',
    name: 'Room 302 — Ra Yellow Honors Lounge',
    subtitle: '3F Wing · Study Carrels, Duel Chess Corner & Private Washroom',
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 9, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'rh_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'rh_car', kind: 'study_carrel', x: 7, y: 4, solid: true, interactId: 'prop_study_desk' },
      { id: 'rh_ward', kind: 'wardrobe', x: 10, y: 4, solid: true },
      { id: 'rh_sink', kind: 'washroom_sink', x: 15, y: 4, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'rh_show', kind: 'shower_stall', x: 17, y: 4, solid: true },
      { id: 'rh_bonsai', kind: 'bonsai', x: 3, y: 10, solid: true, interactId: 'prop_bonsai_calm' },
      { id: 'rh_chess', kind: 'chess_table', x: 15, y: 10, solid: true, interactId: 'prop_duel_chess' },
      { id: 'rh_sofa', kind: 'sofa_cream', x: 7, y: 8, solid: true },
      { id: 'rh_ctbl', kind: 'coffee_table', x: 9, y: 8, solid: true },
      { id: 'rh_clock', kind: 'wall_clock', x: 12, y: 2, solid: false },
    ],
    warps: [
      { id: 'rh_exit_1', x: 9, y: 12, targetMap: 'ra_dorm_f3', targetX: 12, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'rh_exit_2', x: 10, y: 12, targetMap: 'ra_dorm_f3', targetX: 12, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 11. OBELISK BOYS' CHATEAU — 1F GRAND LOBBY (101) & BANQUET HALL (102) (36 x 20)
 * Links to Room 103 Indoor Lounge / Rec Room, Marble Stairs & Elevator (1F–5F)
 * ============================================================================ */
export function buildObeliskBoysInterior(): GameMap {
  const W = 36;
  const H = 20;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 12, 18, 29]);

  // West/Center Room 101 Grand Lobby
  paintRect(g, 9, 5, 11, 11, 'carpet_blue');
  paintRect(g, 2, 11, 6, 6, 'carpet_gold');
  // Partitioned Banquet Dining Hall (East Room 102)
  paintRect(g, 22, 6, 1, 5, 'wall_partition');
  paintRect(g, 22, 14, 1, 4, 'wall_partition');
  paintRect(g, 23, 7, 11, 11, 'wood_floor_dark');
  paintRect(g, 28, 13, 6, 5, 'floor_kitchen');

  g[3][6] = 'door_mat';
  g[3][7] = 'door_mat';
  g[4][25] = 'door_mat';
  g[4][31] = 'door_mat';
  g[18][14] = 'door_mat';
  g[18][15] = 'door_mat';

  return {
    id: 'obelisk_dorm_boys_interior',
    name: "Obelisk Boys' Chateau — 1F Lobby & Banquet",
    subtitle: 'Room 101 Grand Lobby · Room 102 Banquet Hall · Room 103 Rec Lounge · Elevator (1F–5F)',
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 14, y: 17, facing: 'up' },
    structures: [],
    props: [
      { id: 'obb1_elev', kind: 'elevator_door', x: 25, y: 3, solid: false },
      { id: 'obb1_st_up', kind: 'stair_up', x: 31, y: 4, solid: false },
      { id: 'obb1_sign_101', kind: 'sign_post', x: 12, y: 16, solid: true, interactId: 'sign_obb_101' },
      { id: 'obb1_sign_102', kind: 'sign_post', x: 23, y: 12, solid: true, interactId: 'sign_obb_102' },
      { id: 'obb1_sign_lng', kind: 'sign_post', x: 5, y: 5, solid: true, interactId: 'sign_obelisk_lounge' },
      { id: 'obb1_stat', kind: 'statue', x: 15, y: 4, solid: true, interactId: 'statue_obelisk' },
      { id: 'obb1_p1', kind: 'pillar', x: 9, y: 7, solid: true },
      { id: 'obb1_p2', kind: 'pillar', x: 20, y: 7, solid: true },
      { id: 'obb1_tr', kind: 'trophy_case', x: 3, y: 4, solid: true },
      { id: 'obb1_sofa', kind: 'sofa_blue', x: 3, y: 13, solid: true },
      { id: 'obb1_ctbl', kind: 'coffee_table', x: 4, y: 15, solid: true },
      { id: 'obb1_bnq1', kind: 'dining_table', x: 25, y: 9, solid: true },
      { id: 'obb1_bnq2', kind: 'dining_table', x: 30, y: 9, solid: true },
      { id: 'obb1_sc', kind: 'steam_counter', x: 28, y: 14, solid: true, interactId: 'prop_cafeteria_counter' },
      { id: 'obb1_fridge', kind: 'fridge', x: 32, y: 14, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'obb1_bb1', kind: 'banner_blue', x: 11, y: 3, solid: false },
      { id: 'obb1_bb2', kind: 'banner_blue', x: 19, y: 3, solid: false },
      { id: 'obb1_clock', kind: 'wall_clock', x: 15, y: 2, solid: false },
    ],
    warps: [
      { id: 'exit_obb_1', x: 14, y: 18, targetMap: 'obelisk_district', targetX: 12, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_obb_2', x: 15, y: 18, targetMap: 'obelisk_district', targetX: 13, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'obb1_to_lounge_1', x: 6, y: 3, targetMap: 'obelisk_boys_lounge', targetX: 10, targetY: 12, targetFacing: 'up', label: 'Enter Room 103 (Indoor Lounge & Rec Room)', triggerOnStep: true },
      { id: 'obb1_to_lounge_2', x: 7, y: 3, targetMap: 'obelisk_boys_lounge', targetX: 11, targetY: 12, targetFacing: 'up', label: 'Enter Room 103 (Indoor Lounge & Rec Room)', triggerOnStep: true },
      { id: 'obb1_to_2f', x: 31, y: 4, targetMap: 'obelisk_boys_f2', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Marble Stair -> 2F Duel & Dorm Head Wing', triggerOnStep: true },
      {
        id: 'obb1_elevator',
        x: 25,
        y: 4,
        targetMap: 'obelisk_boys_f2',
        targetX: 25,
        targetY: 5,
        targetFacing: 'down',
        label: 'Chateau Elevator (1F–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_boys',
      },
    ],
  };
}

/* ============================================================================
 * 11B. OBELISK BOYS' — ROOM 103 INDOOR LOUNGE / REC ROOM (22 x 15)
 * ============================================================================ */
export function buildObeliskBoysLoungeMap(): GameMap {
  const W = 22;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, [5, 11, 17]);

  paintRect(g, 3, 5, 9, 6, 'carpet_blue');
  paintRect(g, 14, 4, 6, 9, 'floor_locker');
  paintRect(g, 16, 4, 4, 4, 'floor_bath_tile');
  paintRect(g, 13, 4, 1, 6, 'wall_wood_panel');
  g[13][10] = 'door_mat';
  g[13][11] = 'door_mat';

  return {
    id: 'obelisk_boys_lounge',
    name: 'Room 103 — Obelisk Indoor Lounge & Rec Room',
    subtitle: '1F Wing · Grand Piano, Duel Tables & Mahogany Locker Room',
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 10, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'obl_piano', kind: 'piano_grand', x: 3, y: 4, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'obl_dtbl', kind: 'duel_table', x: 8, y: 5, solid: true, interactId: 'prop_lobby_duel_table' },
      { id: 'obl_chess', kind: 'chess_table', x: 10, y: 8, solid: true, interactId: 'prop_duel_chess' },
      { id: 'obl_sofa', kind: 'sofa_blue', x: 4, y: 9, solid: true },
      { id: 'obl_ctbl', kind: 'coffee_table', x: 6, y: 11, solid: true },
      { id: 'obl_kitch', kind: 'kitchen_counter', x: 2, y: 12, solid: true },
      { id: 'obl_fridge', kind: 'fridge', x: 4, y: 12, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'obl_sink', kind: 'washroom_sink', x: 17, y: 4, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'obl_show', kind: 'shower_stall', x: 19, y: 4, solid: true },
      { id: 'obl_lock1', kind: 'locker_bank', x: 15, y: 10, solid: true, interactId: 'prop_lobby_lockers' },
      { id: 'obl_lock2', kind: 'locker_bank', x: 17, y: 10, solid: true },
      { id: 'obl_cool', kind: 'water_cooler', x: 19, y: 11, solid: true, interactId: 'prop_water_cooler' },
    ],
    warps: [
      { id: 'obl_exit_1', x: 10, y: 13, targetMap: 'obelisk_dorm_boys_interior', targetX: 6, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'obl_exit_2', x: 11, y: 13, targetMap: 'obelisk_dorm_boys_interior', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 12. OBELISK BOYS' CHATEAU — 2F DUEL ROOMS (201–203), STUDY (204) & OFFICE (205) (36 x 19)
 * ============================================================================ */
export function buildObeliskBoysF2Map(): GameMap {
  const W = 36;
  const H = 19;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [6, 13, 20, 29]);

  // Center corridor
  paintRect(g, 3, 8, 30, 3, 'carpet_blue');
  // Rooms 201–203 Private Duel Bays along north side
  paintRect(g, 6, 3, 5, 4, 'arena_floor');
  paintRect(g, 11, 3, 1, 4, 'wall_partition');
  paintRect(g, 12, 3, 5, 4, 'arena_floor');
  paintRect(g, 17, 3, 1, 4, 'wall_partition');
  paintRect(g, 18, 3, 5, 4, 'arena_floor');
  // Room 204 Study Lounge (SW bay) & Room 205 Dorm Head Office (SE bay)
  paintRect(g, 2, 12, 13, 5, 'wood_floor_dark');
  paintRect(g, 16, 12, 1, 5, 'wall_partition');
  paintRect(g, 18, 12, 15, 5, 'carpet_gold');

  g[4][3] = 'door_mat';
  g[4][25] = 'door_mat';
  g[4][32] = 'door_mat';

  return {
    id: 'obelisk_boys_f2',
    name: "Obelisk Boys' Chateau — 2F Duel & Admin Wing",
    subtitle: 'Private Duel Rooms (201–203) · Study Lounge (204) · Dorm Head Office (205)',
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 15, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'obb2_st_dn', kind: 'stair_down', x: 3, y: 4, solid: false },
      { id: 'obb2_elev', kind: 'elevator_door', x: 25, y: 3, solid: false },
      { id: 'obb2_st_up', kind: 'stair_up', x: 32, y: 4, solid: false },
      // 201-203 Duel Rooms
      { id: 'obb2_s201', kind: 'sign_post', x: 6, y: 7, solid: true, interactId: 'sign_obb_201' },
      { id: 'obb2_d201', kind: 'duel_table', x: 8, y: 4, solid: true, interactId: 'prop_lobby_duel_table' },
      { id: 'obb2_s202', kind: 'sign_post', x: 12, y: 7, solid: true, interactId: 'sign_obb_202' },
      { id: 'obb2_d202', kind: 'holo_table', x: 14, y: 4, solid: true, interactId: 'prop_deck_sim_holo' },
      { id: 'obb2_s203', kind: 'sign_post', x: 18, y: 7, solid: true, interactId: 'sign_obb_203' },
      { id: 'obb2_bcn203', kind: 'duel_ring_beacon', x: 20, y: 4, solid: true, interactId: 'beacon_obelisk_duel' },
      // 204 Study Lounge
      { id: 'obb2_s204', kind: 'sign_post', x: 3, y: 12, solid: true, interactId: 'sign_obb_204' },
      { id: 'obb2_car1', kind: 'study_carrel', x: 6, y: 13, solid: true, interactId: 'prop_study_desk' },
      { id: 'obb2_book', kind: 'bookshelf_lore', x: 10, y: 13, solid: true, interactId: 'prop_library_shelf' },
      { id: 'obb2_chess', kind: 'chess_table', x: 13, y: 15, solid: true, interactId: 'prop_duel_chess' },
      // 205 Dorm Head Office
      { id: 'obb2_s205', kind: 'sign_post', x: 19, y: 12, solid: true, interactId: 'sign_obb_205' },
      { id: 'obb2_hdesk', kind: 'study_desk', x: 25, y: 14, solid: true, interactId: 'prop_obelisk_head_desk' },
      { id: 'obb2_trop', kind: 'trophy_pedestal', x: 29, y: 13, solid: true },
      { id: 'obb2_sofa', kind: 'sofa_blue', x: 21, y: 15, solid: true },
      { id: 'obb2_plant', kind: 'potted_palm', x: 32, y: 15, solid: true },
    ],
    warps: [
      { id: 'obb2_to_1f', x: 3, y: 4, targetMap: 'obelisk_dorm_boys_interior', targetX: 31, targetY: 6, targetFacing: 'down', triggerOnStep: true },
      { id: 'obb2_to_3f', x: 32, y: 4, targetMap: 'obelisk_boys_f3', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Grand Stair -> 3F Luxury Suites (301–312)', triggerOnStep: true },
      {
        id: 'obb2_elevator',
        x: 25,
        y: 4,
        targetMap: 'obelisk_boys_f3',
        targetX: 25,
        targetY: 5,
        targetFacing: 'down',
        label: 'Chateau Elevator (1F–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_boys',
      },
    ],
  };
}

/* ============================================================================
 * 13. OBELISK BOYS' CHATEAU — 3F LUXURY SUITES 301–312 (38 x 18)
 * ============================================================================ */
export function buildObeliskBoysF3Map(): GameMap {
  const W = 38;
  const H = 18;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [6, 13, 21, 30]);

  paintRect(g, 3, 7, 32, 4, 'carpet_blue');
  const northX = [7, 11, 15, 19, 29, 32];
  const southX = [6, 12, 18, 24, 29, 34];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][25] = 'door_mat';
  g[4][34] = 'door_mat';

  return {
    id: 'obelisk_boys_f3',
    name: "Obelisk Boys' Chateau — 3F Luxury Suites (301–312)",
    subtitle: "Chazz Princeton's Aristocrat Suite (301) & Luxury Wing (302–312)",
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 16, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'ob3_st_dn', kind: 'stair_down', x: 3, y: 4, solid: false },
      { id: 'ob3_elev', kind: 'elevator_door', x: 25, y: 3, solid: false },
      { id: 'ob3_st_up', kind: 'stair_up', x: 34, y: 4, solid: false },
      ...buildWingDoorProps('ob3', 301, northX, southX, 'sign_obb'),
      { id: 'ob3_trop', kind: 'trophy_pedestal', x: 14, y: 11, solid: true, interactId: 'trophy_lobby_champions' },
      { id: 'ob3_sofa', kind: 'sofa_blue', x: 20, y: 11, solid: true },
      { id: 'ob3_palm', kind: 'potted_palm', x: 35, y: 11, solid: true },
    ],
    warps: [
      { id: 'ob3_to_2f', x: 3, y: 4, targetMap: 'obelisk_boys_f2', targetX: 32, targetY: 6, targetFacing: 'down', label: 'Grand Stair -> 2F Duel Wing', triggerOnStep: true },
      { id: 'ob3_to_4f', x: 34, y: 4, targetMap: 'obelisk_boys_f4', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Grand Stair -> 4F Elite Wing (401–412)', triggerOnStep: true },
      { id: 'ob3_to_chazz', x: 7, y: 3, targetMap: 'obelisk_room_chazz', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Suite 301 (Chazz Princeton)", triggerOnStep: true },
      { id: 'ob3_to_302', x: 11, y: 3, targetMap: 'obelisk_boys_player_suite', targetX: 8, targetY: 12, targetFacing: 'up', label: 'Enter Suite 302 (Obelisk Luxury Suite)', triggerOnStep: true },
      { id: 'ob3_to_303', x: 15, y: 3, targetMap: 'obelisk_boys_suite_303', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 303', triggerOnStep: true },
      { id: 'ob3_to_304', x: 19, y: 3, targetMap: 'obelisk_boys_suite_304', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 304', triggerOnStep: true },
      { id: 'ob3_to_305', x: 29, y: 3, targetMap: 'obelisk_boys_suite_305', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 305', triggerOnStep: true },
      { id: 'ob3_to_306', x: 32, y: 3, targetMap: 'obelisk_boys_suite_306', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 306', triggerOnStep: true },
      { id: 'ob3_to_307', x: 6, y: 14, targetMap: 'obelisk_boys_suite_307', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 307', triggerOnStep: true },
      { id: 'ob3_to_308', x: 12, y: 14, targetMap: 'obelisk_boys_suite_308', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 308', triggerOnStep: true },
      { id: 'ob3_to_309', x: 18, y: 14, targetMap: 'obelisk_boys_suite_309', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 309', triggerOnStep: true },
      { id: 'ob3_to_310', x: 24, y: 14, targetMap: 'obelisk_boys_suite_310', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 310', triggerOnStep: true },
      { id: 'ob3_to_311', x: 29, y: 14, targetMap: 'obelisk_boys_suite_311', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 311', triggerOnStep: true },
      { id: 'ob3_to_312', x: 34, y: 14, targetMap: 'obelisk_boys_suite_312', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 312', triggerOnStep: true },
      {
        id: 'ob3_elevator',
        x: 25,
        y: 4,
        targetMap: 'obelisk_boys_f4',
        targetX: 25,
        targetY: 5,
        targetFacing: 'down',
        label: 'Chateau Elevator (1F–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_boys',
      },
    ],
  };
}

/* ============================================================================
 * 14. OBELISK BOYS' CHATEAU — 4F ELITE SUITES 401–412 (38 x 18)
 * Atticus Rhodes in Room 401
 * ============================================================================ */
export function buildObeliskBoysF4Map(): GameMap {
  const W = 38;
  const H = 18;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [6, 13, 21, 30]);

  paintRect(g, 3, 7, 32, 4, 'carpet_blue');
  const northX = [7, 11, 15, 19, 29, 32];
  const southX = [6, 12, 18, 24, 29, 34];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][25] = 'door_mat';
  g[4][34] = 'door_mat';

  return {
    id: 'obelisk_boys_f4',
    name: "Obelisk Boys' Chateau — 4F Luxury Suites (401–412)",
    subtitle: "Atticus Rhodes's Suite (401) & Senior Elite Quarters (402–412)",
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 16, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'ob4_st_dn', kind: 'stair_down', x: 3, y: 4, solid: false },
      { id: 'ob4_elev', kind: 'elevator_door', x: 25, y: 3, solid: false },
      { id: 'ob4_st_up', kind: 'stair_up', x: 34, y: 4, solid: false },
      ...buildWingDoorProps('ob4', 401, northX, southX, 'sign_obb'),
      { id: 'ob4_stat', kind: 'trophy_pedestal', x: 14, y: 11, solid: true, interactId: 'trophy_lobby_champions' },
      { id: 'ob4_sofa', kind: 'sofa_cream', x: 20, y: 11, solid: true },
      { id: 'ob4_palm', kind: 'potted_palm', x: 35, y: 11, solid: true },
    ],
    warps: [
      { id: 'ob4_to_3f', x: 3, y: 4, targetMap: 'obelisk_boys_f3', targetX: 34, targetY: 6, targetFacing: 'down', label: 'Grand Stair -> 3F Luxury Suites', triggerOnStep: true },
      { id: 'ob4_to_5f', x: 34, y: 4, targetMap: 'obelisk_boys_f5', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Penthouse Stair -> 5F Elite Suites (501–512)', triggerOnStep: true },
      { id: 'ob4_to_atticus', x: 7, y: 3, targetMap: 'obelisk_room_atticus', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Suite 401 (Atticus Rhodes)", triggerOnStep: true },
      { id: 'ob4_to_402', x: 11, y: 3, targetMap: 'obelisk_boys_suite_402', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 402', triggerOnStep: true },
      { id: 'ob4_to_403', x: 15, y: 3, targetMap: 'obelisk_boys_suite_403', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 403', triggerOnStep: true },
      { id: 'ob4_to_404', x: 19, y: 3, targetMap: 'obelisk_boys_suite_404', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 404', triggerOnStep: true },
      { id: 'ob4_to_405', x: 29, y: 3, targetMap: 'obelisk_boys_suite_405', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 405', triggerOnStep: true },
      { id: 'ob4_to_406', x: 32, y: 3, targetMap: 'obelisk_boys_suite_406', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 406', triggerOnStep: true },
      { id: 'ob4_to_407', x: 6, y: 14, targetMap: 'obelisk_boys_suite_407', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 407', triggerOnStep: true },
      { id: 'ob4_to_408', x: 12, y: 14, targetMap: 'obelisk_boys_suite_408', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 408', triggerOnStep: true },
      { id: 'ob4_to_409', x: 18, y: 14, targetMap: 'obelisk_boys_suite_409', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 409', triggerOnStep: true },
      { id: 'ob4_to_410', x: 24, y: 14, targetMap: 'obelisk_boys_suite_410', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 410', triggerOnStep: true },
      { id: 'ob4_to_411', x: 29, y: 14, targetMap: 'obelisk_boys_suite_411', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 411', triggerOnStep: true },
      { id: 'ob4_to_412', x: 34, y: 14, targetMap: 'obelisk_boys_suite_412', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 412', triggerOnStep: true },
      {
        id: 'ob4_elevator',
        x: 25,
        y: 4,
        targetMap: 'obelisk_boys_f5',
        targetX: 25,
        targetY: 5,
        targetFacing: 'down',
        label: 'Chateau Elevator (1F–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_boys',
      },
    ],
  };
}

/* ============================================================================
 * 15. OBELISK BOYS' CHATEAU — 5F PENTHOUSE / ELITE SUITES 501–512 (38 x 18)
 * Zane Truesdale in Room 501. Top floor (no upward stairs).
 * ============================================================================ */
export function buildObeliskBoysF5Map(): GameMap {
  const W = 38;
  const H = 18;
  const g = fillGrid(W, H, 'floor_marble_dark');
  addInteriorShell(g, W, H, [6, 13, 21, 30]);

  paintRect(g, 3, 7, 32, 4, 'carpet_blue');
  const northX = [7, 11, 15, 19, 29, 32];
  const southX = [6, 12, 18, 24, 29, 34];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][25] = 'door_mat';

  return {
    id: 'obelisk_boys_f5',
    name: "Obelisk Boys' Chateau — 5F Penthouse Suites (501–512)",
    subtitle: "Zane Truesdale's Cyber Penthouse (501) & Top-Tier Elites (502–512)",
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 5,
    parallaxTheme: 'stadium_lights',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 16, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'ob5_st_dn', kind: 'stair_down', x: 3, y: 4, solid: false },
      { id: 'ob5_elev', kind: 'elevator_door', x: 25, y: 3, solid: false },
      ...buildWingDoorProps('ob5', 501, northX, southX, 'sign_obb'),
      { id: 'ob5_holo', kind: 'holo_table', x: 14, y: 11, solid: true, interactId: 'prop_deck_sim_holo' },
      { id: 'ob5_bcn', kind: 'duel_ring_beacon', x: 21, y: 11, solid: true, interactId: 'beacon_obelisk_duel' },
      { id: 'ob5_trop', kind: 'trophy_pedestal', x: 27, y: 11, solid: true, interactId: 'trophy_lobby_champions' },
    ],
    warps: [
      { id: 'ob5_to_4f', x: 3, y: 4, targetMap: 'obelisk_boys_f4', targetX: 34, targetY: 6, targetFacing: 'down', label: 'Grand Stair -> 4F Elite Wing', triggerOnStep: true },
      { id: 'ob5_to_zane', x: 7, y: 3, targetMap: 'obelisk_room_zane', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Suite 501 (Zane Truesdale's Penthouse)", triggerOnStep: true },
      { id: 'ob5_to_502', x: 11, y: 3, targetMap: 'obelisk_boys_suite_502', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 502', triggerOnStep: true },
      { id: 'ob5_to_503', x: 15, y: 3, targetMap: 'obelisk_boys_suite_503', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 503', triggerOnStep: true },
      { id: 'ob5_to_504', x: 19, y: 3, targetMap: 'obelisk_boys_suite_504', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 504', triggerOnStep: true },
      { id: 'ob5_to_505', x: 29, y: 3, targetMap: 'obelisk_boys_suite_505', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 505', triggerOnStep: true },
      { id: 'ob5_to_506', x: 32, y: 3, targetMap: 'obelisk_boys_suite_506', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 506', triggerOnStep: true },
      { id: 'ob5_to_507', x: 6, y: 14, targetMap: 'obelisk_boys_suite_507', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 507', triggerOnStep: true },
      { id: 'ob5_to_508', x: 12, y: 14, targetMap: 'obelisk_boys_suite_508', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 508', triggerOnStep: true },
      { id: 'ob5_to_509', x: 18, y: 14, targetMap: 'obelisk_boys_suite_509', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 509', triggerOnStep: true },
      { id: 'ob5_to_510', x: 24, y: 14, targetMap: 'obelisk_boys_suite_510', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 510', triggerOnStep: true },
      { id: 'ob5_to_511', x: 29, y: 14, targetMap: 'obelisk_boys_suite_511', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 511', triggerOnStep: true },
      { id: 'ob5_to_512', x: 34, y: 14, targetMap: 'obelisk_boys_suite_512', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Penthouse 512', triggerOnStep: true },
      {
        id: 'ob5_elevator',
        x: 25,
        y: 4,
        targetMap: 'obelisk_dorm_boys_interior',
        targetX: 25,
        targetY: 5,
        targetFacing: 'down',
        label: 'Chateau Elevator (1F–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_boys',
      },
    ],
  };
}

/* ============================================================================
 * 16. CHAZZ PRINCETON'S SUITE (SUITE 301 — 18 x 14)
 * ============================================================================ */
export function buildObeliskRoomChazzMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_gold');
  paintRect(g, 13, 9, 3, 3, 'floor_bath_tile');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'obelisk_room_chazz',
    name: "Suite 301 — Chazz Princeton's Quarters",
    subtitle: '3F Aristocrat Suite · Hidden Ojama Spirits & Armed Dragon Banner',
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'cz_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'cz_poster', kind: 'duel_poster', x: 7, y: 3, solid: false, interactId: 'prop_chazz_banner' },
      { id: 'cz_deck', kind: 'deck_case_personal', x: 12, y: 4, solid: true, interactId: 'prop_chazz_ojama' },
      { id: 'cz_ward', kind: 'wardrobe', x: 15, y: 4, solid: true },
      { id: 'cz_sofa', kind: 'sofa_blue', x: 3, y: 10, solid: true },
      { id: 'cz_ctbl', kind: 'coffee_table', x: 5, y: 11, solid: true },
      { id: 'cz_sink', kind: 'washroom_sink', x: 14, y: 9, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'cz_trop', kind: 'trophy_pedestal', x: 15, y: 11, solid: true },
    ],
    warps: [
      { id: 'cz_exit_1', x: 8, y: 12, targetMap: 'obelisk_boys_f3', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'cz_exit_2', x: 9, y: 12, targetMap: 'obelisk_boys_f3', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 17. ATTICUS RHODES'S SUITE (SUITE 401 — 18 x 14)
 * ============================================================================ */
export function buildObeliskRoomAtticusMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_red');
  paintRect(g, 2, 9, 4, 3, 'carpet_gold');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'obelisk_room_atticus',
    name: "Suite 401 — Atticus Rhodes's Quarters",
    subtitle: '4F Elite Wing · Red-Eyes Showcase, Grand Piano & Moon Keepsake',
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'at_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'at_deck', kind: 'deck_case_personal', x: 8, y: 4, solid: true, interactId: 'prop_atticus_redeyes' },
      { id: 'at_poster', kind: 'duel_poster', x: 11, y: 3, solid: false, interactId: 'prop_atticus_redeyes' },
      { id: 'at_ward', kind: 'wardrobe', x: 15, y: 4, solid: true },
      { id: 'at_piano', kind: 'piano_grand', x: 13, y: 9, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'at_tea', kind: 'tea_table', x: 4, y: 10, solid: true, interactId: 'prop_alexis_keepsake' },
      { id: 'at_palm', kind: 'potted_palm', x: 2, y: 11, solid: true },
    ],
    warps: [
      { id: 'at_exit_1', x: 8, y: 12, targetMap: 'obelisk_boys_f4', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'at_exit_2', x: 9, y: 12, targetMap: 'obelisk_boys_f4', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 18. ZANE TRUESDALE'S PENTHOUSE SUITE (SUITE 501 — 18 x 14)
 * ============================================================================ */
export function buildObeliskRoomZaneMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'floor_marble_dark');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_blue');
  paintRect(g, 2, 9, 4, 3, 'floor_tatami');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'obelisk_room_zane',
    name: "Suite 501 — Zane Truesdale's Cyber Penthouse",
    subtitle: '5F Penthouse Wing · Cyber Dragon Shrine & Holo Matrix',
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 5,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'zn_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'zn_deck', kind: 'deck_case_personal', x: 8, y: 4, solid: true, interactId: 'prop_zane_cyber_deck' },
      { id: 'zn_trop', kind: 'trophy_pedestal', x: 12, y: 4, solid: true, interactId: 'prop_zane_medal' },
      { id: 'zn_ward', kind: 'wardrobe', x: 15, y: 4, solid: true },
      { id: 'zn_holo', kind: 'holo_table', x: 14, y: 9, solid: true, interactId: 'prop_deck_sim_holo' },
      { id: 'zn_bonsai', kind: 'bonsai', x: 3, y: 10, solid: true, interactId: 'prop_bonsai_calm' },
      { id: 'zn_book', kind: 'bookshelf_lore', x: 15, y: 11, solid: true },
    ],
    warps: [
      { id: 'zn_exit_1', x: 8, y: 12, targetMap: 'obelisk_boys_f5', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'zn_exit_2', x: 9, y: 12, targetMap: 'obelisk_boys_f5', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 19. OBELISK GIRLS' ROSE VILLA — 1F ENTRANCE (101) & RESORT DINING (102) (34 x 19)
 * Links to Room 103 Courtyard Lounge (obelisk_girls_salon), Spiral Stairs & Elevator (1F–4F)
 * ============================================================================ */
export function buildObeliskGirlsInterior(): GameMap {
  const W = 34;
  const H = 19;
  const g = fillGrid(W, H, 'plaza_marble');
  addInteriorShell(g, W, H, [4, 11, 17, 29]);

  // Room 101 Grand Entrance Hall (west/center)
  paintRect(g, 9, 5, 11, 10, 'carpet_blue');
  paintRect(g, 2, 7, 5, 6, 'carpet_purple');
  // Partition divider to East Room 102 Resort Dining Room
  paintRect(g, 21, 3, 1, 5, 'wall_partition');
  paintRect(g, 21, 13, 1, 5, 'wall_partition');
  paintRect(g, 22, 7, 10, 10, 'wood_floor');
  paintRect(g, 26, 13, 6, 4, 'floor_kitchen');

  g[3][6] = 'door_mat';
  g[3][7] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][29] = 'door_mat';
  g[17][14] = 'door_mat';
  g[17][15] = 'door_mat';

  return {
    id: 'obelisk_dorm_girls_interior',
    name: "Obelisk Girls' Rose Villa — 1F Entrance & Dining",
    subtitle: 'Room 101 Entrance Hall · Room 102 Resort Dining · Room 103 Courtyard Lounge · Lift (1F–4F)',
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 14, y: 16, facing: 'up' },
    structures: [],
    props: [
      { id: 'obg1_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'obg1_sp', kind: 'spiral_stair', x: 29, y: 4, solid: false },
      { id: 'obg1_sign_101', kind: 'sign_post', x: 12, y: 15, solid: true, interactId: 'sign_obg_101' },
      { id: 'obg1_sign_102', kind: 'sign_post', x: 22, y: 11, solid: true, interactId: 'sign_obg_102' },
      { id: 'obg1_sign_sal', kind: 'sign_post', x: 5, y: 5, solid: true, interactId: 'sign_obelisk_salon' },
      { id: 'obg1_rt1', kind: 'rose_trellis', x: 3, y: 4, solid: true },
      { id: 'obg1_rt2', kind: 'rose_trellis', x: 19, y: 4, solid: true },
      { id: 'obg1_tea', kind: 'tea_table', x: 4, y: 9, solid: true, interactId: 'prop_rose_tea_set' },
      { id: 'obg1_sofa', kind: 'sofa_cream', x: 3, y: 13, solid: true },
      { id: 'obg1_piano', kind: 'piano_grand', x: 11, y: 6, solid: true, interactId: 'prop_dorm_piano' },
      { id: 'obg1_dt1', kind: 'dining_table', x: 25, y: 8, solid: true },
      { id: 'obg1_dt2', kind: 'dining_table', x: 29, y: 8, solid: true },
      { id: 'obg1_kitch', kind: 'kitchen_counter', x: 27, y: 13, solid: true },
      { id: 'obg1_fridge', kind: 'fridge', x: 30, y: 13, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'obg1_bn', kind: 'banner_blue', x: 14, y: 3, solid: false },
      { id: 'obg1_palm', kind: 'potted_palm', x: 18, y: 14, solid: true },
    ],
    warps: [
      { id: 'exit_obg_1', x: 14, y: 17, targetMap: 'obelisk_district', targetX: 35, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_obg_2', x: 15, y: 17, targetMap: 'obelisk_district', targetX: 36, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'obg1_to_salon_1', x: 6, y: 3, targetMap: 'obelisk_girls_salon', targetX: 9, targetY: 12, targetFacing: 'up', label: 'Enter Room 103 (Courtyard Lounge & Spa)', triggerOnStep: true },
      { id: 'obg1_to_salon_2', x: 7, y: 3, targetMap: 'obelisk_girls_salon', targetX: 10, targetY: 12, targetFacing: 'up', label: 'Enter Room 103 (Courtyard Lounge & Spa)', triggerOnStep: true },
      { id: 'obg1_to_2f', x: 29, y: 4, targetMap: 'obelisk_girls_f2', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 2F Suites (201–210)', triggerOnStep: true },
      {
        id: 'obg1_elevator',
        x: 24,
        y: 4,
        targetMap: 'obelisk_girls_f2',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Rose Villa Elevator (1F–4F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_girls',
      },
    ],
  };
}

/* ============================================================================
 * 19B. OBELISK GIRLS' — ROOM 103 COURTYARD LOUNGE & SPA (20 x 15)
 * ============================================================================ */
export function buildObeliskGirlsSalonMap(): GameMap {
  const W = 20;
  const H = 15;
  const g = fillGrid(W, H, 'boutique_tile');
  addInteriorShell(g, W, H, [4, 15]);

  paintRect(g, 3, 5, 7, 6, 'carpet_purple');
  paintRect(g, 11, 4, 7, 9, 'floor_bath_tile');
  paintRect(g, 10, 4, 1, 6, 'wall_partition');
  paintEllipse(g, 15, 7, 2, 1.5, 'hot_spring');
  g[13][9] = 'door_mat';
  g[13][10] = 'door_mat';

  return {
    id: 'obelisk_girls_salon',
    name: 'Room 103 — Courtyard Lounge & Rose Spa',
    subtitle: '1F Wing · Crystal Mirrors, Wardrobe Dressers & Thermal Bath',
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#581c87',
    tiles: g,
    defaultSpawn: { x: 9, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'ogs_van1', kind: 'vanity_mirror', x: 3, y: 4, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'ogs_van2', kind: 'vanity_mirror', x: 6, y: 4, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'ogs_ward', kind: 'wardrobe', x: 2, y: 7, solid: true, interactId: 'prop_boutique_wardrobe' },
      { id: 'ogs_dres', kind: 'dresser', x: 2, y: 10, solid: true },
      { id: 'ogs_sofa', kind: 'sofa_cream', x: 5, y: 9, solid: true },
      { id: 'ogs_tea', kind: 'tea_table', x: 7, y: 10, solid: true, interactId: 'prop_rose_tea_set' },
      { id: 'ogs_sink', kind: 'washroom_sink', x: 12, y: 4, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'ogs_show', kind: 'shower_stall', x: 17, y: 4, solid: true },
      { id: 'ogs_rt', kind: 'rose_trellis', x: 12, y: 11, solid: true },
      { id: 'ogs_palm', kind: 'potted_palm', x: 17, y: 11, solid: true },
    ],
    warps: [
      { id: 'ogs_exit_1', x: 9, y: 13, targetMap: 'obelisk_dorm_girls_interior', targetX: 6, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'ogs_exit_2', x: 10, y: 13, targetMap: 'obelisk_dorm_girls_interior', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 20. OBELISK GIRLS' ROSE VILLA — 2F PRIVATE SUITES 201–210 (36 x 18)
 * ============================================================================ */
export function buildObeliskGirlsF2Map(): GameMap {
  const W = 36;
  const H = 18;
  const g = fillGrid(W, H, 'plaza_marble');
  addInteriorShell(g, W, H, [7, 15, 27]);

  paintRect(g, 3, 7, 30, 4, 'carpet_purple');
  const northX = [7, 11, 15, 19, 29];
  const southX = [7, 13, 19, 25, 31];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][33] = 'door_mat';

  return {
    id: 'obelisk_girls_f2',
    name: "Obelisk Girls' Rose Villa — 2F Suites (201–210)",
    subtitle: 'Private Sophomore Suites · Spiral Stairs & Elevator (1F–4F)',
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 15, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'obg2_sp_dn', kind: 'spiral_stair', x: 3, y: 4, solid: false },
      { id: 'obg2_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'obg2_sp_up', kind: 'spiral_stair', x: 33, y: 4, solid: false },
      ...buildWingDoorProps('obg2', 201, northX, southX, 'sign_obg'),
      { id: 'obg2_rt', kind: 'rose_trellis', x: 9, y: 11, solid: true },
      { id: 'obg2_sofa', kind: 'sofa_cream', x: 15, y: 11, solid: true },
      { id: 'obg2_tea', kind: 'tea_table', x: 21, y: 11, solid: true, interactId: 'prop_rose_tea_set' },
      { id: 'obg2_palm', kind: 'potted_palm', x: 32, y: 11, solid: true },
    ],
    warps: [
      { id: 'obg2_to_1f', x: 3, y: 4, targetMap: 'obelisk_dorm_girls_interior', targetX: 29, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 1F Entrance & Dining', triggerOnStep: true },
      { id: 'obg2_to_3f', x: 33, y: 4, targetMap: 'obelisk_girls_f3', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 3F Suites (301–310)', triggerOnStep: true },
      { id: 'obg2_to_201', x: 7, y: 3, targetMap: 'obelisk_girls_player_suite', targetX: 8, targetY: 12, targetFacing: 'up', label: 'Enter Suite 201 (Rose Villa Suite)', triggerOnStep: true },
      { id: 'obg2_to_202', x: 11, y: 3, targetMap: 'obelisk_girls_suite_202', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 202', triggerOnStep: true },
      { id: 'obg2_to_203', x: 15, y: 3, targetMap: 'obelisk_girls_suite_203', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 203', triggerOnStep: true },
      { id: 'obg2_to_204', x: 19, y: 3, targetMap: 'obelisk_girls_suite_204', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 204', triggerOnStep: true },
      { id: 'obg2_to_205', x: 29, y: 3, targetMap: 'obelisk_girls_suite_205', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 205', triggerOnStep: true },
      { id: 'obg2_to_206', x: 7, y: 14, targetMap: 'obelisk_girls_suite_206', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 206', triggerOnStep: true },
      { id: 'obg2_to_207', x: 13, y: 14, targetMap: 'obelisk_girls_suite_207', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 207', triggerOnStep: true },
      { id: 'obg2_to_208', x: 19, y: 14, targetMap: 'obelisk_girls_suite_208', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 208', triggerOnStep: true },
      { id: 'obg2_to_209', x: 25, y: 14, targetMap: 'obelisk_girls_suite_209', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 209', triggerOnStep: true },
      { id: 'obg2_to_210', x: 31, y: 14, targetMap: 'obelisk_girls_suite_210', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 210', triggerOnStep: true },
      {
        id: 'obg2_elevator',
        x: 24,
        y: 4,
        targetMap: 'obelisk_girls_f3',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Rose Villa Elevator (1F–4F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_girls',
      },
    ],
  };
}

/* ============================================================================
 * 21. OBELISK GIRLS' ROSE VILLA — 3F PRIVATE SUITES 301–310 (36 x 18)
 * Jasmine in Room 301, Mindy in Room 302
 * ============================================================================ */
export function buildObeliskGirlsF3Map(): GameMap {
  const W = 36;
  const H = 18;
  const g = fillGrid(W, H, 'plaza_marble');
  addInteriorShell(g, W, H, [7, 15, 27]);

  paintRect(g, 3, 7, 30, 4, 'carpet_purple');
  const northX = [7, 12, 16, 20, 29];
  const southX = [7, 13, 19, 25, 31];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][33] = 'door_mat';

  return {
    id: 'obelisk_girls_f3',
    name: "Obelisk Girls' Rose Villa — 3F Suites (301–310)",
    subtitle: "Jasmine's Suite (301), Mindy's Suite (302) & Private Suites (303–310)",
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 15, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'obg3_sp_dn', kind: 'spiral_stair', x: 3, y: 4, solid: false },
      { id: 'obg3_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'obg3_sp_up', kind: 'spiral_stair', x: 33, y: 4, solid: false },
      ...buildWingDoorProps('obg3', 301, northX, southX, 'sign_obg'),
      { id: 'obg3_rt', kind: 'rose_trellis', x: 9, y: 11, solid: true },
      { id: 'obg3_sofa', kind: 'sofa_cream', x: 15, y: 11, solid: true },
      { id: 'obg3_man', kind: 'boutique_mannequin', x: 21, y: 11, solid: true },
      { id: 'obg3_palm', kind: 'potted_palm', x: 32, y: 11, solid: true },
    ],
    warps: [
      { id: 'obg3_to_2f', x: 3, y: 4, targetMap: 'obelisk_girls_f2', targetX: 33, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 2F Suites', triggerOnStep: true },
      { id: 'obg3_to_4f', x: 33, y: 4, targetMap: 'obelisk_girls_f4', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 4F Top Suites (401–410)', triggerOnStep: true },
      { id: 'obg3_to_jasmine', x: 7, y: 3, targetMap: 'obelisk_room_jasmine', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Suite 301 (Jasmine)", triggerOnStep: true },
      { id: 'obg3_to_mindy', x: 12, y: 3, targetMap: 'obelisk_room_mindy', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Suite 302 (Mindy)", triggerOnStep: true },
      { id: 'obg3_to_303', x: 16, y: 3, targetMap: 'obelisk_girls_suite_303', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 303', triggerOnStep: true },
      { id: 'obg3_to_304', x: 20, y: 3, targetMap: 'obelisk_girls_suite_304', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 304', triggerOnStep: true },
      { id: 'obg3_to_305', x: 29, y: 3, targetMap: 'obelisk_girls_suite_305', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 305', triggerOnStep: true },
      { id: 'obg3_to_306', x: 7, y: 14, targetMap: 'obelisk_girls_suite_306', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 306', triggerOnStep: true },
      { id: 'obg3_to_307', x: 13, y: 14, targetMap: 'obelisk_girls_suite_307', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 307', triggerOnStep: true },
      { id: 'obg3_to_308', x: 19, y: 14, targetMap: 'obelisk_girls_suite_308', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 308', triggerOnStep: true },
      { id: 'obg3_to_309', x: 25, y: 14, targetMap: 'obelisk_girls_suite_309', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 309', triggerOnStep: true },
      { id: 'obg3_to_310', x: 31, y: 14, targetMap: 'obelisk_girls_suite_310', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 310', triggerOnStep: true },
      {
        id: 'obg3_elevator',
        x: 24,
        y: 4,
        targetMap: 'obelisk_girls_f4',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Rose Villa Elevator (1F–4F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_girls',
      },
    ],
  };
}

/* ============================================================================
 * 22. OBELISK GIRLS' ROSE VILLA — 4F TOP-FLOOR SUITES 401–410 (36 x 18)
 * Alexis Rhodes in Room 401. Top floor (no upward stairs).
 * ============================================================================ */
export function buildObeliskGirlsF4Map(): GameMap {
  const W = 36;
  const H = 18;
  const g = fillGrid(W, H, 'plaza_marble');
  addInteriorShell(g, W, H, [7, 15, 27]);

  paintRect(g, 3, 7, 30, 4, 'carpet_blue');
  const northX = [7, 12, 16, 20, 29];
  const southX = [7, 13, 19, 25, 31];
  for (const x of northX) g[3][x] = 'door_mat';
  for (const x of southX) g[14][x] = 'door_mat';
  g[4][3] = 'door_mat';
  g[4][24] = 'door_mat';

  return {
    id: 'obelisk_girls_f4',
    name: "Obelisk Girls' Rose Villa — 4F Top-Floor Suites (401–410)",
    subtitle: "Alexis Rhodes's Suite (401) & Senior Top-Floor Wing (402–410)",
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 15, y: 10, facing: 'up' },
    structures: [],
    props: [
      { id: 'obg4_sp_dn', kind: 'spiral_stair', x: 3, y: 4, solid: false },
      { id: 'obg4_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      ...buildWingDoorProps('obg4', 401, northX, southX, 'sign_obg'),
      { id: 'obg4_rt', kind: 'rose_trellis', x: 9, y: 11, solid: true },
      { id: 'obg4_sofa', kind: 'sofa_blue', x: 15, y: 11, solid: true },
      { id: 'obg4_tea', kind: 'tea_table', x: 21, y: 11, solid: true, interactId: 'prop_rose_tea_set' },
      { id: 'obg4_trop', kind: 'trophy_pedestal', x: 27, y: 11, solid: true, interactId: 'trophy_lobby_champions' },
    ],
    warps: [
      { id: 'obg4_to_3f', x: 3, y: 4, targetMap: 'obelisk_girls_f3', targetX: 33, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 3F Suites', triggerOnStep: true },
      { id: 'obg4_to_alexis', x: 7, y: 3, targetMap: 'obelisk_room_alexis', targetX: 8, targetY: 11, targetFacing: 'up', label: "Enter Suite 401 (Alexis Rhodes)", triggerOnStep: true },
      { id: 'obg4_to_402', x: 12, y: 3, targetMap: 'obelisk_girls_suite_402', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 402', triggerOnStep: true },
      { id: 'obg4_to_403', x: 16, y: 3, targetMap: 'obelisk_girls_suite_403', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 403', triggerOnStep: true },
      { id: 'obg4_to_404', x: 20, y: 3, targetMap: 'obelisk_girls_suite_404', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 404', triggerOnStep: true },
      { id: 'obg4_to_405', x: 29, y: 3, targetMap: 'obelisk_girls_suite_405', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 405', triggerOnStep: true },
      { id: 'obg4_to_406', x: 7, y: 14, targetMap: 'obelisk_girls_suite_406', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 406', triggerOnStep: true },
      { id: 'obg4_to_407', x: 13, y: 14, targetMap: 'obelisk_girls_suite_407', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 407', triggerOnStep: true },
      { id: 'obg4_to_408', x: 19, y: 14, targetMap: 'obelisk_girls_suite_408', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 408', triggerOnStep: true },
      { id: 'obg4_to_409', x: 25, y: 14, targetMap: 'obelisk_girls_suite_409', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 409', triggerOnStep: true },
      { id: 'obg4_to_410', x: 31, y: 14, targetMap: 'obelisk_girls_suite_410', targetX: 8, targetY: 11, targetFacing: 'up', label: 'Enter Suite 410', triggerOnStep: true },
      {
        id: 'obg4_elevator',
        x: 24,
        y: 4,
        targetMap: 'obelisk_dorm_girls_interior',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Rose Villa Elevator (1F–4F)',
        triggerOnStep: true,
        elevatorBuildingId: 'obelisk_dorm_girls',
      },
    ],
  };
}

/* ============================================================================
 * 23. JASMINE'S SUITE (SUITE 301 — 18 x 14)
 * ============================================================================ */
export function buildObeliskRoomJasmineMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'boutique_tile');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_purple');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'obelisk_room_jasmine',
    name: "Suite 301 — Jasmine's Quarters",
    subtitle: '3F Rose Villa · Sapphire Vanity, Boutique Racks & Rose Tea Set',
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#581c87',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'jm_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'jm_van', kind: 'vanity_mirror', x: 8, y: 3, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'jm_ward', kind: 'wardrobe', x: 14, y: 4, solid: true },
      { id: 'jm_rack', kind: 'clothing_rack', x: 3, y: 9, solid: true },
      { id: 'jm_tea', kind: 'tea_table', x: 8, y: 7, solid: true, interactId: 'prop_rose_tea_set' },
      { id: 'jm_sofa', kind: 'sofa_cream', x: 13, y: 10, solid: true },
      { id: 'jm_palm', kind: 'potted_palm', x: 15, y: 11, solid: true },
    ],
    warps: [
      { id: 'jm_exit_1', x: 8, y: 12, targetMap: 'obelisk_girls_f3', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'jm_exit_2', x: 9, y: 12, targetMap: 'obelisk_girls_f3', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 24. MINDY'S SUITE (SUITE 302 — 18 x 14)
 * ============================================================================ */
export function buildObeliskRoomMindyMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'boutique_tile');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_purple');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'obelisk_room_mindy',
    name: "Suite 302 — Mindy's Quarters",
    subtitle: '3F Rose Villa · Gilded Vanity, Fashion Wardrobe & Campus Chronicle',
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#581c87',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'mn_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'mn_van1', kind: 'vanity_mirror', x: 7, y: 3, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'mn_dres', kind: 'dresser', x: 11, y: 3, solid: true },
      { id: 'mn_rack', kind: 'clothing_rack', x: 3, y: 9, solid: true },
      { id: 'mn_sofa', kind: 'sofa_cream', x: 3, y: 11, solid: true },
      { id: 'mn_tea', kind: 'tea_table', x: 8, y: 7, solid: true, interactId: 'prop_mindy_journal' },
      { id: 'mn_man', kind: 'boutique_mannequin', x: 15, y: 9, solid: true },
      { id: 'mn_palm', kind: 'potted_palm', x: 15, y: 11, solid: true },
    ],
    warps: [
      { id: 'mn_exit_1', x: 8, y: 12, targetMap: 'obelisk_girls_f3', targetX: 12, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'mn_exit_2', x: 9, y: 12, targetMap: 'obelisk_girls_f3', targetX: 12, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 25. ALEXIS RHODES'S TOP-FLOOR SUITE (SUITE 401 — 18 x 14)
 * ============================================================================ */
export function buildObeliskRoomAlexisMap(): GameMap {
  const W = 18;
  const H = 14;
  const g = fillGrid(W, H, 'plaza_marble');
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, 'carpet_blue');
  paintRect(g, 13, 9, 3, 3, 'floor_bath_tile');
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  return {
    id: 'obelisk_room_alexis',
    name: "Suite 401 — Alexis Rhodes's Cyber Suite",
    subtitle: '4F Top-Floor Penthouse · Cyber Angel Showcase & Lagoon Horizon',
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'al_bed', kind: 'bed_personal', x: 3, y: 4, solid: true },
      { id: 'al_van', kind: 'vanity_mirror', x: 8, y: 3, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'al_deck', kind: 'deck_case_personal', x: 12, y: 4, solid: true, interactId: 'prop_alexis_deck' },
      { id: 'al_ward', kind: 'wardrobe', x: 15, y: 4, solid: true },
      { id: 'al_sofa', kind: 'sofa_blue', x: 3, y: 10, solid: true },
      { id: 'al_tea', kind: 'tea_table', x: 8, y: 7, solid: true, interactId: 'prop_alexis_keepsake' },
      { id: 'al_sink', kind: 'washroom_sink', x: 14, y: 9, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'al_rt', kind: 'rose_trellis', x: 15, y: 11, solid: true },
    ],
    warps: [
      { id: 'al_exit_1', x: 8, y: 12, targetMap: 'obelisk_girls_f4', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'al_exit_2', x: 9, y: 12, targetMap: 'obelisk_girls_f4', targetX: 7, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 26. PERSONAL PLAYER SUITES FOR RA YELLOW & OBELISK BLUE (18 x 15)
 * Mirrors student_dorm_room's customizer rug [5..10, 6..9] and suite interactives
 * ============================================================================ */
export function buildRaPlayerSuiteMap(): GameMap {
  const W = 18;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 11, 15]);
  paintRect(g, 5, 6, 6, 4, 'carpet_yellow');
  paintRect(g, 2, 10, 3, 3, 'floor_bath_tile');
  g[13][7] = 'door_mat';
  g[13][8] = 'door_mat';

  return {
    id: 'ra_player_suite',
    name: 'Room 202 — Your Ra Yellow Honor Suite',
    subtitle: '2F Ra Villa · Private Honor Desk, Wardrobe, Washroom & Rest Bunk',
    isInterior: true,
    buildingId: 'ra_dorm',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#713f12',
    tiles: g,
    defaultSpawn: { x: 8, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'rap_bed', kind: 'bed_personal', x: 3, y: 4, solid: true, interactId: 'prop_dorm_bed' },
      { id: 'rap_desk', kind: 'study_desk', x: 12, y: 4, solid: true, interactId: 'prop_study_desk' },
      { id: 'rap_book', kind: 'bookshelf_lore', x: 8, y: 3, solid: true, interactId: 'prop_study_desk' },
      { id: 'rap_case', kind: 'card_case', x: 13, y: 9, solid: true, interactId: 'case_hero' },
      { id: 'rap_ward', kind: 'wardrobe', x: 15, y: 4, solid: true, interactId: 'prop_dorm_wardrobe' },
      { id: 'rap_sofa', kind: 'sofa_cream', x: 14, y: 11, solid: true },
      { id: 'rap_sink', kind: 'washroom_sink', x: 2, y: 10, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'rap_dres', kind: 'dresser', x: 3, y: 7, solid: true },
      { id: 'rap_plant', kind: 'potted_palm', x: 15, y: 12, solid: true },
      { id: 'rap_bn', kind: 'banner_yellow', x: 6, y: 3, solid: false },
      { id: 'rap_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'rap_exit_1', x: 7, y: 13, targetMap: 'ra_dorm_f2', targetX: 11, targetY: 5, targetFacing: 'down', label: 'Exit to Ra 2F Wing', triggerOnStep: true },
      { id: 'rap_exit_2', x: 8, y: 13, targetMap: 'ra_dorm_f2', targetX: 11, targetY: 5, targetFacing: 'down', label: 'Exit to Ra 2F Wing', triggerOnStep: true },
    ],
  };
}

export function buildObeliskBoysPlayerSuiteMap(): GameMap {
  const W = 18;
  const H = 15;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [4, 11, 15]);
  paintRect(g, 5, 6, 6, 4, 'carpet_blue');
  paintRect(g, 2, 10, 3, 3, 'floor_bath_tile');
  g[13][7] = 'door_mat';
  g[13][8] = 'door_mat';

  return {
    id: 'obelisk_boys_player_suite',
    name: 'Suite 302 — Your Obelisk Chateau Quarters',
    subtitle: "3F Obelisk Boys' Chateau · Marble Suite, Duel Desk & Private Bath",
    isInterior: true,
    buildingId: 'obelisk_dorm_boys',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 8, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'obp_bed', kind: 'bed_personal', x: 3, y: 4, solid: true, interactId: 'prop_dorm_bed' },
      { id: 'obp_desk', kind: 'study_desk', x: 12, y: 4, solid: true, interactId: 'prop_study_desk' },
      { id: 'obp_book', kind: 'bookshelf_tall', x: 8, y: 3, solid: true, interactId: 'prop_study_desk' },
      { id: 'obp_case', kind: 'deck_case_personal', x: 13, y: 9, solid: true, interactId: 'case_hero' },
      { id: 'obp_ward', kind: 'wardrobe', x: 15, y: 4, solid: true, interactId: 'prop_dorm_wardrobe' },
      { id: 'obp_sofa', kind: 'sofa_blue', x: 14, y: 11, solid: true },
      { id: 'obp_sink', kind: 'washroom_sink', x: 2, y: 10, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'obp_dres', kind: 'dresser', x: 3, y: 7, solid: true },
      { id: 'obp_plant', kind: 'potted_palm', x: 15, y: 12, solid: true },
      { id: 'obp_bn', kind: 'banner_blue', x: 6, y: 3, solid: false },
      { id: 'obp_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'obp_exit_1', x: 7, y: 13, targetMap: 'obelisk_boys_f3', targetX: 11, targetY: 5, targetFacing: 'down', label: 'Exit to 3F Luxury Wing', triggerOnStep: true },
      { id: 'obp_exit_2', x: 8, y: 13, targetMap: 'obelisk_boys_f3', targetX: 11, targetY: 5, targetFacing: 'down', label: 'Exit to 3F Luxury Wing', triggerOnStep: true },
    ],
  };
}

export function buildObeliskGirlsPlayerSuiteMap(): GameMap {
  const W = 18;
  const H = 15;
  const g = fillGrid(W, H, 'plaza_marble');
  addInteriorShell(g, W, H, [4, 11, 15]);
  paintRect(g, 5, 6, 6, 4, 'carpet_purple');
  paintRect(g, 2, 10, 3, 3, 'floor_bath_tile');
  g[13][7] = 'door_mat';
  g[13][8] = 'door_mat';

  return {
    id: 'obelisk_girls_player_suite',
    name: 'Suite 201 — Your Obelisk Rose Villa Suite',
    subtitle: "2F Obelisk Girls' Rose Villa · Vanity Alcove, Study Desk & Private Suite",
    isInterior: true,
    buildingId: 'obelisk_dorm_girls',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 8, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'ogp_bed', kind: 'bed_personal', x: 3, y: 4, solid: true, interactId: 'prop_dorm_bed' },
      { id: 'ogp_desk', kind: 'study_desk', x: 12, y: 4, solid: true, interactId: 'prop_study_desk' },
      { id: 'ogp_van', kind: 'vanity_mirror', x: 8, y: 3, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'ogp_case', kind: 'deck_case_personal', x: 13, y: 9, solid: true, interactId: 'case_hero' },
      { id: 'ogp_ward', kind: 'wardrobe', x: 15, y: 4, solid: true, interactId: 'prop_dorm_wardrobe' },
      { id: 'ogp_sofa', kind: 'sofa_cream', x: 14, y: 11, solid: true },
      { id: 'ogp_sink', kind: 'washroom_sink', x: 2, y: 10, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'ogp_dres', kind: 'dresser', x: 3, y: 7, solid: true },
      { id: 'ogp_plant', kind: 'rose_trellis', x: 15, y: 12, solid: true },
      { id: 'ogp_bn', kind: 'banner_blue', x: 6, y: 3, solid: false },
      { id: 'ogp_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'ogp_exit_1', x: 7, y: 13, targetMap: 'obelisk_girls_f2', targetX: 7, targetY: 5, targetFacing: 'down', label: 'Exit to 2F Rose Villa Wing', triggerOnStep: true },
      { id: 'ogp_exit_2', x: 8, y: 13, targetMap: 'obelisk_girls_f2', targetX: 7, targetY: 5, targetFacing: 'down', label: 'Exit to 2F Rose Villa Wing', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 27. FURNISHED WING SUITE BUILDER FOR ALL REMAINING DORM SUITES
 * Ensures every single numbered doorway across Ra & Obelisk Boys/Girls wings
 * leads to a unique, furnished room with an exact bidirectional return warp.
 * ============================================================================ */
export interface WingSuiteConfig {
  id: GameMap['id'];
  dormWing: 'ra' | 'obelisk_boys' | 'obelisk_girls';
  roomNumber: number;
  floorNumber: number;
  returnMap: GameMap['id'];
  returnX: number;
  returnY: number;
  occupantLabel: string;
}

const SUITE_FLAVORS: Array<{
  tagline: string;
  accentKind: MapProp['kind'];
  accentInteract?: string;
}> = [
  { tagline: 'Tactical Ratio Notebooks & Duel Chess Corner', accentKind: 'chess_table', accentInteract: 'prop_duel_chess' },
  { tagline: 'Solid Vision Hologram Desk & Deck Calibrator', accentKind: 'holo_table', accentInteract: 'prop_deck_sim_holo' },
  { tagline: 'Acoustic Tea Table & Botanical Study Corner', accentKind: 'tea_table', accentInteract: 'prop_rose_tea_set' },
  { tagline: 'Tournament Trophy Shelf & Duel Replay Terminal', accentKind: 'trophy_pedestal', accentInteract: 'trophy_lobby_champions' },
  { tagline: 'Archival Lore Shelves & Quiet Reading Parlor', accentKind: 'bookshelf_lore', accentInteract: 'prop_library_shelf' },
];

export function buildDormWingSuiteMap(cfg: WingSuiteConfig): GameMap {
  const W = 18;
  const H = 14;
  const isRa = cfg.dormWing === 'ra';
  const isGirls = cfg.dormWing === 'obelisk_girls';
  const variant = cfg.roomNumber % SUITE_FLAVORS.length;
  const flavor = SUITE_FLAVORS[variant];

  const floorBase = isRa
    ? variant % 2 === 0
      ? 'wood_floor'
      : 'floor_marble'
    : isGirls
      ? variant % 2 === 0
        ? 'boutique_tile'
        : 'plaza_marble'
      : cfg.floorNumber >= 5
        ? 'floor_marble_dark'
        : 'floor_marble';
  const carpet = isRa
    ? variant % 2 === 0
      ? 'carpet_yellow'
      : 'carpet_gold'
    : isGirls
      ? variant % 2 === 0
        ? 'carpet_purple'
        : 'carpet_blue'
      : variant % 2 === 0
        ? 'carpet_blue'
        : 'carpet_gold';

  const g = fillGrid(W, H, floorBase);
  addInteriorShell(g, W, H, [4, 13]);
  paintRect(g, 5, 5, 7, 4, carpet);
  if (variant % 2 === 1) {
    paintRect(g, 13, 9, 3, 3, 'floor_bath_tile');
  } else {
    paintRect(g, 2, 9, 3, 3, 'floor_tatami');
  }
  g[12][8] = 'door_mat';
  g[12][9] = 'door_mat';

  const buildingId = isRa
    ? 'ra_dorm'
    : isGirls
      ? 'obelisk_dorm_girls'
      : 'obelisk_dorm_boys';
  const dormTitle = isRa
    ? 'Ra Yellow Villa'
    : isGirls
      ? "Obelisk Girls' Rose Villa"
      : "Obelisk Boys' Chateau";
  const prefix = isRa ? 'Room' : 'Suite';
  const bannerKind: MapProp['kind'] = isRa ? 'banner_yellow' : 'banner_blue';
  const sofaKind: MapProp['kind'] = isRa || isGirls ? 'sofa_cream' : 'sofa_blue';

  const props: MapProp[] = [
    { id: `${cfg.id}_bed`, kind: 'bed_personal', x: 3, y: 4, solid: true },
    { id: `${cfg.id}_desk`, kind: 'study_desk', x: 12, y: 4, solid: true, interactId: 'prop_study_desk' },
    { id: `${cfg.id}_ward`, kind: 'wardrobe', x: 15, y: 4, solid: true },
    { id: `${cfg.id}_bn`, kind: bannerKind, x: 7, y: 3, solid: false },
    { id: `${cfg.id}_clock`, kind: 'wall_clock', x: 10, y: 2, solid: false },
    { id: `${cfg.id}_sofa`, kind: sofaKind, x: 3, y: 10, solid: true },
    { id: `${cfg.id}_case`, kind: 'deck_case_personal', x: 15, y: 7, solid: true },
    {
      id: `${cfg.id}_accent`,
      kind: flavor.accentKind,
      x: 8,
      y: 7,
      solid: true,
      ...(flavor.accentInteract ? { interactId: flavor.accentInteract } : {}),
    },
    variant % 2 === 1
      ? { id: `${cfg.id}_sink`, kind: 'washroom_sink', x: 14, y: 9, solid: true, interactId: 'prop_washroom_mirror' }
      : { id: `${cfg.id}_bonsai`, kind: 'bonsai', x: 3, y: 8, solid: true, interactId: 'prop_bonsai_calm' },
    isGirls
      ? { id: `${cfg.id}_van`, kind: 'vanity_mirror', x: 9, y: 3, solid: true, interactId: 'prop_vanity_mirror' }
      : { id: `${cfg.id}_palm`, kind: 'potted_palm', x: 15, y: 11, solid: true },
  ];

  return {
    id: cfg.id,
    name: `${prefix} ${cfg.roomNumber} — ${cfg.occupantLabel}`,
    subtitle: `${dormTitle} (${cfg.floorNumber}F) · ${flavor.tagline}`,
    isInterior: true,
    buildingId,
    floorNumber: cfg.floorNumber,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: isRa ? '#713f12' : isGirls ? '#312e81' : '#1e3a8a',
    tiles: g,
    defaultSpawn: { x: 8, y: 11, facing: 'up' },
    structures: [],
    props,
    warps: [
      {
        id: `${cfg.id}_exit_1`,
        x: 8,
        y: 12,
        targetMap: cfg.returnMap,
        targetX: cfg.returnX,
        targetY: cfg.returnY,
        targetFacing: 'down',
        label: `Return to ${cfg.floorNumber}F Wing`,
        triggerOnStep: true,
      },
      {
        id: `${cfg.id}_exit_2`,
        x: 9,
        y: 12,
        targetMap: cfg.returnMap,
        targetX: cfg.returnX,
        targetY: cfg.returnY,
        targetFacing: 'down',
        label: `Return to ${cfg.floorNumber}F Wing`,
        triggerOnStep: true,
      },
    ],
  };
}

export const WING_SUITE_CONFIGS: WingSuiteConfig[] = [
  // Ra Yellow 2F (203..210)
  { id: 'ra_suite_203', dormWing: 'ra', roomNumber: 203, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 15, returnY: 5, occupantLabel: 'Ra Tactics Resident' },
  { id: 'ra_suite_204', dormWing: 'ra', roomNumber: 204, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 19, returnY: 5, occupantLabel: 'Ra Fusion Scholar' },
  { id: 'ra_suite_205', dormWing: 'ra', roomNumber: 205, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 29, returnY: 5, occupantLabel: 'Ra Mechanics Aide' },
  { id: 'ra_suite_206', dormWing: 'ra', roomNumber: 206, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 7, returnY: 12, occupantLabel: 'Ra Deck Theorist' },
  { id: 'ra_suite_207', dormWing: 'ra', roomNumber: 207, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 13, returnY: 12, occupantLabel: 'Ra Trap Specialist' },
  { id: 'ra_suite_208', dormWing: 'ra', roomNumber: 208, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 19, returnY: 12, occupantLabel: 'Ra Ritual Researcher' },
  { id: 'ra_suite_209', dormWing: 'ra', roomNumber: 209, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 25, returnY: 12, occupantLabel: 'Ra Attribute Analyst' },
  { id: 'ra_suite_210', dormWing: 'ra', roomNumber: 210, floorNumber: 2, returnMap: 'ra_dorm_f2', returnX: 31, returnY: 12, occupantLabel: 'Ra Archivist' },
  // Ra Yellow 3F (303..310)
  { id: 'ra_suite_303', dormWing: 'ra', roomNumber: 303, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 16, returnY: 5, occupantLabel: 'Senior Scholar Quarters' },
  { id: 'ra_suite_304', dormWing: 'ra', roomNumber: 304, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 28, returnY: 5, occupantLabel: 'Ra Exam Proctor Study' },
  { id: 'ra_suite_305', dormWing: 'ra', roomNumber: 305, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 32, returnY: 5, occupantLabel: 'Ra Prefect Suite' },
  { id: 'ra_suite_306', dormWing: 'ra', roomNumber: 306, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 7, returnY: 12, occupantLabel: 'Senior Strategist Room' },
  { id: 'ra_suite_307', dormWing: 'ra', roomNumber: 307, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 13, returnY: 12, occupantLabel: 'Dinosaur Deck Suite' },
  { id: 'ra_suite_308', dormWing: 'ra', roomNumber: 308, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 19, returnY: 12, occupantLabel: 'Senior Honors Annex' },
  { id: 'ra_suite_309', dormWing: 'ra', roomNumber: 309, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 25, returnY: 12, occupantLabel: 'Solid Vision Fellows' },
  { id: 'ra_suite_310', dormWing: 'ra', roomNumber: 310, floorNumber: 3, returnMap: 'ra_dorm_f3', returnX: 31, returnY: 12, occupantLabel: 'East Terrace Corner Suite' },
  // Obelisk Boys 3F (303..312)
  { id: 'obelisk_boys_suite_303', dormWing: 'obelisk_boys', roomNumber: 303, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 15, returnY: 5, occupantLabel: 'Obelisk Prefect Quarters' },
  { id: 'obelisk_boys_suite_304', dormWing: 'obelisk_boys', roomNumber: 304, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 19, returnY: 5, occupantLabel: 'KaibaCorp Fellow Suite' },
  { id: 'obelisk_boys_suite_305', dormWing: 'obelisk_boys', roomNumber: 305, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 29, returnY: 5, occupantLabel: 'Obelisk Senior Quarters' },
  { id: 'obelisk_boys_suite_306', dormWing: 'obelisk_boys', roomNumber: 306, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 32, returnY: 5, occupantLabel: 'Chateau East Corner Suite' },
  { id: 'obelisk_boys_suite_307', dormWing: 'obelisk_boys', roomNumber: 307, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 6, returnY: 12, occupantLabel: 'Aristocrat Duelist Suite' },
  { id: 'obelisk_boys_suite_308', dormWing: 'obelisk_boys', roomNumber: 308, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 12, returnY: 12, occupantLabel: 'Obelisk Honor Quarters' },
  { id: 'obelisk_boys_suite_309', dormWing: 'obelisk_boys', roomNumber: 309, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 18, returnY: 12, occupantLabel: 'Dragon Tamer Suite' },
  { id: 'obelisk_boys_suite_310', dormWing: 'obelisk_boys', roomNumber: 310, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 24, returnY: 12, occupantLabel: 'Tactical Envoy Suite' },
  { id: 'obelisk_boys_suite_311', dormWing: 'obelisk_boys', roomNumber: 311, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 29, returnY: 12, occupantLabel: 'Obelisk Duel Scholar' },
  { id: 'obelisk_boys_suite_312', dormWing: 'obelisk_boys', roomNumber: 312, floorNumber: 3, returnMap: 'obelisk_boys_f3', returnX: 34, returnY: 12, occupantLabel: 'Sapphire Balcony Suite' },
  // Obelisk Boys 4F (402..412)
  { id: 'obelisk_boys_suite_402', dormWing: 'obelisk_boys', roomNumber: 402, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 11, returnY: 5, occupantLabel: 'Obelisk Elite Quarters' },
  { id: 'obelisk_boys_suite_403', dormWing: 'obelisk_boys', roomNumber: 403, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 15, returnY: 5, occupantLabel: 'Senior Fusion Duelist' },
  { id: 'obelisk_boys_suite_404', dormWing: 'obelisk_boys', roomNumber: 404, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 19, returnY: 5, occupantLabel: 'Domino League Alumni' },
  { id: 'obelisk_boys_suite_405', dormWing: 'obelisk_boys', roomNumber: 405, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 29, returnY: 5, occupantLabel: 'Championship Contender' },
  { id: 'obelisk_boys_suite_406', dormWing: 'obelisk_boys', roomNumber: 406, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 32, returnY: 5, occupantLabel: 'Grand View Suite' },
  { id: 'obelisk_boys_suite_407', dormWing: 'obelisk_boys', roomNumber: 407, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 6, returnY: 12, occupantLabel: 'Elite Strategist Suite' },
  { id: 'obelisk_boys_suite_408', dormWing: 'obelisk_boys', roomNumber: 408, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 12, returnY: 12, occupantLabel: 'Machine Deck Specialist' },
  { id: 'obelisk_boys_suite_409', dormWing: 'obelisk_boys', roomNumber: 409, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 18, returnY: 12, occupantLabel: 'Warrior Guild Suite' },
  { id: 'obelisk_boys_suite_410', dormWing: 'obelisk_boys', roomNumber: 410, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 24, returnY: 12, occupantLabel: 'High Prefect Suite' },
  { id: 'obelisk_boys_suite_411', dormWing: 'obelisk_boys', roomNumber: 411, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 29, returnY: 12, occupantLabel: 'Top-Seed Suite' },
  { id: 'obelisk_boys_suite_412', dormWing: 'obelisk_boys', roomNumber: 412, floorNumber: 4, returnMap: 'obelisk_boys_f4', returnX: 34, returnY: 12, occupantLabel: 'Royal Chateau Wing' },
  // Obelisk Boys 5F (502..512)
  { id: 'obelisk_boys_suite_502', dormWing: 'obelisk_boys', roomNumber: 502, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 11, returnY: 5, occupantLabel: 'Cyber Wing Penthouse' },
  { id: 'obelisk_boys_suite_503', dormWing: 'obelisk_boys', roomNumber: 503, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 15, returnY: 5, occupantLabel: 'Kaiser Honor Guard' },
  { id: 'obelisk_boys_suite_504', dormWing: 'obelisk_boys', roomNumber: 504, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 19, returnY: 5, occupantLabel: 'Top Rank Penthouse' },
  { id: 'obelisk_boys_suite_505', dormWing: 'obelisk_boys', roomNumber: 505, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 29, returnY: 5, occupantLabel: 'Solid Vision Lab Suite' },
  { id: 'obelisk_boys_suite_506', dormWing: 'obelisk_boys', roomNumber: 506, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 32, returnY: 5, occupantLabel: 'Ocean Spire Penthouse' },
  { id: 'obelisk_boys_suite_507', dormWing: 'obelisk_boys', roomNumber: 507, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 6, returnY: 12, occupantLabel: 'Pro League Prospect' },
  { id: 'obelisk_boys_suite_508', dormWing: 'obelisk_boys', roomNumber: 508, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 12, returnY: 12, occupantLabel: 'Summit Elite Suite' },
  { id: 'obelisk_boys_suite_509', dormWing: 'obelisk_boys', roomNumber: 509, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 18, returnY: 12, occupantLabel: 'Archfiend Strategist' },
  { id: 'obelisk_boys_suite_510', dormWing: 'obelisk_boys', roomNumber: 510, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 24, returnY: 12, occupantLabel: 'Championship Seed' },
  { id: 'obelisk_boys_suite_511', dormWing: 'obelisk_boys', roomNumber: 511, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 29, returnY: 12, occupantLabel: 'Valedictorian Suite' },
  { id: 'obelisk_boys_suite_512', dormWing: 'obelisk_boys', roomNumber: 512, floorNumber: 5, returnMap: 'obelisk_boys_f5', returnX: 34, returnY: 12, occupantLabel: 'Horizon Penthouse' },
  // Obelisk Girls 2F (202..210)
  { id: 'obelisk_girls_suite_202', dormWing: 'obelisk_girls', roomNumber: 202, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 11, returnY: 5, occupantLabel: 'Rose Villa Resident' },
  { id: 'obelisk_girls_suite_203', dormWing: 'obelisk_girls', roomNumber: 203, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 15, returnY: 5, occupantLabel: 'Rose Villa Resident' },
  { id: 'obelisk_girls_suite_204', dormWing: 'obelisk_girls', roomNumber: 204, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 19, returnY: 5, occupantLabel: 'Floral Parlor Suite' },
  { id: 'obelisk_girls_suite_205', dormWing: 'obelisk_girls', roomNumber: 205, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 29, returnY: 5, occupantLabel: 'Seaside Honor Suite' },
  { id: 'obelisk_girls_suite_206', dormWing: 'obelisk_girls', roomNumber: 206, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 7, returnY: 12, occupantLabel: 'Fairy Deck Resident' },
  { id: 'obelisk_girls_suite_207', dormWing: 'obelisk_girls', roomNumber: 207, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 13, returnY: 12, occupantLabel: 'Rose Duelist Suite' },
  { id: 'obelisk_girls_suite_208', dormWing: 'obelisk_girls', roomNumber: 208, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 19, returnY: 12, occupantLabel: 'Coastal Study Suite' },
  { id: 'obelisk_girls_suite_209', dormWing: 'obelisk_girls', roomNumber: 209, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 25, returnY: 12, occupantLabel: 'Spellcaster Salon Suite' },
  { id: 'obelisk_girls_suite_210', dormWing: 'obelisk_girls', roomNumber: 210, floorNumber: 2, returnMap: 'obelisk_girls_f2', returnX: 31, returnY: 12, occupantLabel: 'Terrace Garden Suite' },
  // Obelisk Girls 3F (303..310)
  { id: 'obelisk_girls_suite_303', dormWing: 'obelisk_girls', roomNumber: 303, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 16, returnY: 5, occupantLabel: 'Obelisk Junior Prefect' },
  { id: 'obelisk_girls_suite_304', dormWing: 'obelisk_girls', roomNumber: 304, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 20, returnY: 5, occupantLabel: 'Harpie Tactician Suite' },
  { id: 'obelisk_girls_suite_305', dormWing: 'obelisk_girls', roomNumber: 305, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 29, returnY: 5, occupantLabel: 'Junior Honors Suite' },
  { id: 'obelisk_girls_suite_306', dormWing: 'obelisk_girls', roomNumber: 306, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 7, returnY: 12, occupantLabel: 'Cyber Gymnast Suite' },
  { id: 'obelisk_girls_suite_307', dormWing: 'obelisk_girls', roomNumber: 307, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 13, returnY: 12, occupantLabel: 'Rose Honor Quarters' },
  { id: 'obelisk_girls_suite_308', dormWing: 'obelisk_girls', roomNumber: 308, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 19, returnY: 12, occupantLabel: 'Crystal Garden Suite' },
  { id: 'obelisk_girls_suite_309', dormWing: 'obelisk_girls', roomNumber: 309, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 25, returnY: 12, occupantLabel: 'Boutique Atelier Suite' },
  { id: 'obelisk_girls_suite_310', dormWing: 'obelisk_girls', roomNumber: 310, floorNumber: 3, returnMap: 'obelisk_girls_f3', returnX: 31, returnY: 12, occupantLabel: 'Lagoon Overlook Suite' },
  // Obelisk Girls 4F (402..410)
  { id: 'obelisk_girls_suite_402', dormWing: 'obelisk_girls', roomNumber: 402, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 12, returnY: 5, occupantLabel: 'Senior Prefect Suite' },
  { id: 'obelisk_girls_suite_403', dormWing: 'obelisk_girls', roomNumber: 403, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 16, returnY: 5, occupantLabel: 'Ritual Mastery Suite' },
  { id: 'obelisk_girls_suite_404', dormWing: 'obelisk_girls', roomNumber: 404, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 20, returnY: 5, occupantLabel: 'Rose Elite Quarters' },
  { id: 'obelisk_girls_suite_405', dormWing: 'obelisk_girls', roomNumber: 405, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 29, returnY: 5, occupantLabel: 'Sapphire Top Suite' },
  { id: 'obelisk_girls_suite_406', dormWing: 'obelisk_girls', roomNumber: 406, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 7, returnY: 12, occupantLabel: 'Rose Valedictorian' },
  { id: 'obelisk_girls_suite_407', dormWing: 'obelisk_girls', roomNumber: 407, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 13, returnY: 12, occupantLabel: 'Angel Deck Specialist' },
  { id: 'obelisk_girls_suite_408', dormWing: 'obelisk_girls', roomNumber: 408, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 19, returnY: 12, occupantLabel: 'Pearl Conservatory Suite' },
  { id: 'obelisk_girls_suite_409', dormWing: 'obelisk_girls', roomNumber: 409, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 25, returnY: 12, occupantLabel: 'Senior Council Suite' },
  { id: 'obelisk_girls_suite_410', dormWing: 'obelisk_girls', roomNumber: 410, floorNumber: 4, returnMap: 'obelisk_girls_f4', returnX: 31, returnY: 12, occupantLabel: 'Sunset Lagoon Penthouse' },
];

export function buildAllDormWingSuites(): Partial<Record<GameMap['id'], GameMap>> {
  const out: Partial<Record<GameMap['id'], GameMap>> = {};
  for (const cfg of WING_SUITE_CONFIGS) {
    out[cfg.id] = buildDormWingSuiteMap(cfg);
  }
  return out;
}
