/**
 * Main Academy Citadel (Sub-Level B1–B2 + Floors 1F–5F = 26 Canonical Rooms)
 * & Grand Duel Arena Stadium (2 Floors)
 *
 * Canonical Main Academy Layout:
 *  - Sub-Level: B01 Underground Passageway (academy_basement_b1), B02 Spirit Gate Chamber (academy_basement_b2)
 *  - 1F: 101 Entrance Atrium (academy_lobby), 102 Card Shop (card_shop_interior),
 *        103 Cafeteria (academy_cafeteria), 104 Courtyard Access Hall (academy_lobby south promenade)
 *  - 2F: 201 Main Duel Arena (duel_arena_interior), 202 Duelist Prep/Locker Room (academy_floor_2),
 *        203 Infirmary (academy_infirmary), 204 Nurse's Office (academy_floor_2)
 *  - 3F: 301–304 Classrooms (301 = academy_classroom Crowler's Hall; 302–304 on academy_floor_3),
 *        305 Main Library (academy_library), 306 Computer/Duel Disk Lab (academy_deck_lab)
 *  - 4F: 401 Faculty Lounge (academy_faculty_lounge), 402 Crowler's Office (academy_crowler_office),
 *        403–405 Faculty Offices & 406 Duelist Research Lab (academy_floor_4)
 *  - 5F: 501 Reception (academy_floor_5), 502 Sheppard's Office (academy_sheppard_office),
 *        503 Boardroom (academy_floor_5), 504 Observation Deck (academy_rooftop)
 *
 * Preserves Crowler Escort clear corridors:
 *   - academy_lobby: [11..21, 3..6]
 *   - academy_classroom: [11, 4..15]
 */

import type { GameMap } from '../../types/game';
import { addInteriorShell, fillGrid, paintRect } from './helpers';

/* ============================================================================
 * B1. MAIN ACADEMY SUB-LEVEL — ROOM B01 UNDERGROUND PASSAGEWAY (30 x 18)
 * ============================================================================ */
export function buildAcademyBasementB1Map(): GameMap {
  const W = 30;
  const H = 18;
  const g = fillGrid(W, H, 'stone_floor');
  paintRect(g, 0, 0, W, 2, 'wall_underground');
  paintRect(g, 0, 2, W, 1, 'wall_interior');
  paintRect(g, 0, 0, 1, H, 'wall_underground');
  paintRect(g, W - 1, 0, 1, H, 'wall_underground');
  paintRect(g, 0, H - 1, W, 1, 'wall_underground');

  // Maintenance grates & ancient stone corridor to Spirit Gate Chamber (B02)
  paintRect(g, 11, 4, 8, 10, 'floor_steel_grate');
  paintRect(g, 13, 3, 4, 12, 'floor_marble_dark');
  paintRect(g, 2, 10, 6, 5, 'floor_underground');
  g[3][14] = 'door_mat';
  g[3][15] = 'door_mat';
  g[4][4] = 'door_mat';
  g[4][20] = 'door_mat';

  return {
    id: 'academy_basement_b1',
    name: 'Main Academy — B01 Underground Passageway',
    subtitle: 'Sub-Level Corridor · Citadel Service Stairs, Elevator & Spirit Gate Access',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: -1,
    parallaxTheme: 'cavern_depths',
    width: W,
    height: H,
    ambientSky: '#09090b',
    tiles: g,
    defaultSpawn: { x: 20, y: 5, facing: 'down' },
    structures: [],
    props: [
      { id: 'ab1_st_up', kind: 'stair_up', x: 4, y: 4, solid: false },
      { id: 'ab1_elev', kind: 'elevator_door', x: 20, y: 3, solid: false },
      { id: 'ab1_sign_b01', kind: 'sign_post', x: 6, y: 5, solid: true, interactId: 'sign_academy_b01' },
      { id: 'ab1_sign_b02', kind: 'sign_post', x: 13, y: 4, solid: true, interactId: 'sign_academy_b02' },
      { id: 'ab1_gate_b02', kind: 'portal_stone', x: 16, y: 4, solid: true, interactId: 'prop_b1_service_log' },
      { id: 'ab1_term', kind: 'archive_terminal', x: 25, y: 6, solid: true, interactId: 'prop_b1_service_log' },
      { id: 'ab1_crate1', kind: 'dock_crate', x: 3, y: 11, solid: true },
      { id: 'ab1_crate2', kind: 'dock_crate', x: 5, y: 11, solid: true },
      { id: 'ab1_barrel', kind: 'barrel', x: 3, y: 13, solid: true },
      { id: 'ab1_rp1', kind: 'ruin_pillar', x: 10, y: 8, solid: true },
      { id: 'ab1_rp2', kind: 'ruin_pillar', x: 19, y: 8, solid: true },
      { id: 'ab1_tr1', kind: 'torch_stand', x: 12, y: 5, solid: true },
      { id: 'ab1_tr2', kind: 'torch_stand', x: 17, y: 5, solid: true },
      { id: 'ab1_clock', kind: 'wall_clock', x: 25, y: 2, solid: false },
    ],
    warps: [
      { id: 'ab1_to_1f', x: 4, y: 4, targetMap: 'academy_lobby', targetX: 6, targetY: 13, targetFacing: 'down', label: 'Service Stairs -> 1F Main Atrium', triggerOnStep: true },
      { id: 'ab1_to_b2_1', x: 14, y: 3, targetMap: 'academy_basement_b2', targetX: 11, targetY: 15, targetFacing: 'up', label: 'Enter Room B02 (Shadow Duel / Spirit Gate Chamber)', triggerOnStep: true },
      { id: 'ab1_to_b2_2', x: 15, y: 3, targetMap: 'academy_basement_b2', targetX: 12, targetY: 15, targetFacing: 'up', label: 'Enter Room B02 (Shadow Duel / Spirit Gate Chamber)', triggerOnStep: true },
      {
        id: 'ab1_elevator_panel',
        x: 20,
        y: 4,
        targetMap: 'academy_lobby',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Citadel Elevator (B1–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'main_academy',
      },
    ],
  };
}

/* ============================================================================
 * B2. MAIN ACADEMY SUB-LEVEL — ROOM B02 SPIRIT GATE CHAMBER (24 x 18)
 * ============================================================================ */
export function buildAcademyBasementB2Map(): GameMap {
  const W = 24;
  const H = 18;
  const g = fillGrid(W, H, 'floor_shadow_rune');
  paintRect(g, 0, 0, W, 2, 'wall_castle');
  paintRect(g, 0, 0, 1, H, 'wall_castle');
  paintRect(g, W - 1, 0, 1, H, 'wall_castle');
  paintRect(g, 0, H - 1, W, 1, 'wall_castle');

  paintRect(g, 7, 5, 10, 8, 'temple_obsidian');
  paintRect(g, 10, 4, 4, 12, 'carpet_purple');
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'academy_basement_b2',
    name: 'Room B02 — Shadow Duel & Spirit Gate Chamber',
    subtitle: 'Sub-Level Vault · Seven Stars Key Seal & Ancient Sacred Beast Gate',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: -1,
    parallaxTheme: 'shadow_void',
    width: W,
    height: H,
    ambientSky: '#140624',
    tiles: g,
    defaultSpawn: { x: 11, y: 15, facing: 'up' },
    structures: [],
    props: [
      { id: 'ab2_gate', kind: 'portal_stone', x: 11, y: 4, solid: true, interactId: 'prop_spirit_gate' },
      { id: 'ab2_altar', kind: 'shadow_altar', x: 12, y: 4, solid: true, interactId: 'prop_shadow_altar' },
      { id: 'ab2_ring', kind: 'underground_ring', x: 12, y: 9, solid: true, interactId: 'prop_spirit_gate' },
      { id: 'ab2_rp1', kind: 'ruin_pillar', x: 5, y: 5, solid: true },
      { id: 'ab2_rp2', kind: 'ruin_pillar', x: 18, y: 5, solid: true },
      { id: 'ab2_rp3', kind: 'ruin_pillar', x: 5, y: 12, solid: true },
      { id: 'ab2_rp4', kind: 'ruin_pillar', x: 18, y: 12, solid: true },
      { id: 'ab2_tr1', kind: 'torch_stand', x: 8, y: 6, solid: true },
      { id: 'ab2_tr2', kind: 'torch_stand', x: 15, y: 6, solid: true },
      { id: 'ab2_tr3', kind: 'torch_stand', x: 8, y: 12, solid: true },
      { id: 'ab2_tr4', kind: 'torch_stand', x: 15, y: 12, solid: true },
      { id: 'ab2_ch', kind: 'treasure_chest', x: 20, y: 14, solid: true, interactId: 'chest_academy_b2' },
    ],
    warps: [
      { id: 'ab2_to_b1_1', x: 11, y: 16, targetMap: 'academy_basement_b1', targetX: 14, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'ab2_to_b1_2', x: 12, y: 16, targetMap: 'academy_basement_b1', targetX: 15, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1. MAIN ACADEMY 1F — ENTRANCE ATRIUM & COURTYARD ACCESS HALL (34 x 21)
 * Houses Room 101 (Main Entrance Atrium), Room 104 (Courtyard Access Hall),
 * Indoor links to Room 102 (Card Shop) & Room 103 (Cafeteria), Sub-Level B01 stairs,
 * 2F Escalator/Stairs, and Citadel Elevator (B1–5F).
 * Preserves Crowler escort corridor [11..21, 3..6].
 * ============================================================================ */
export function buildLobbyMap(): GameMap {
  const W = 34;
  const H = 21;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 11, 15, 22, 28]);

  // Central blue ceremonial runner (101 Atrium -> 104 Courtyard Access Hall)
  paintRect(g, 14, 3, 5, 16, 'carpet_blue');
  paintRect(g, 4, 4, 3, 4, 'floor_steel_grate');
  paintRect(g, 23, 3, 5, 3, 'plaza_marble');

  // West Student Sitting Alcove
  paintRect(g, 2, 9, 7, 1, 'wall_partition');
  paintRect(g, 8, 10, 1, 5, 'wall_partition');
  paintRect(g, 2, 10, 6, 9, 'carpet_gold');

  // East Wing Refreshment & Locker Alcove
  paintRect(g, 26, 12, 6, 7, 'floor_locker');
  paintRect(g, 26, 12, 4, 1, 'wall_partition');

  // Clear Crowler escort lane across [11..21, 3..6]
  paintRect(g, 11, 3, 10, 4, 'floor_marble');
  g[3][8] = 'door_mat';
  g[3][9] = 'door_mat';
  g[3][19] = 'door_mat';
  g[3][20] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][25] = 'door_mat';
  g[5][4] = 'door_mat';
  g[12][6] = 'door_mat';
  g[19][16] = 'door_mat';
  g[19][17] = 'door_mat';

  return {
    id: 'academy_lobby',
    name: 'Main Academy — 1F Entrance Atrium',
    subtitle: 'Room 101 Atrium · Room 102 Card Shop · Room 103 Cafeteria · Room 104 Courtyard Hall',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a5f',
    tiles: g,
    defaultSpawn: { x: 16, y: 17, facing: 'up' },
    structures: [],
    props: [
      { id: 'lb_esc_up', kind: 'escalator_up', x: 4, y: 4, solid: false },
      { id: 'lb_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'lb_st_up', kind: 'stair_up', x: 29, y: 4, solid: false },
      { id: 'lb_st_b1', kind: 'stair_down', x: 6, y: 12, solid: false },
      { id: 'lb_stat', kind: 'statue', x: 16, y: 10, solid: true, interactId: 'statue_lobby' },
      { id: 'lb_kiosk', kind: 'info_kiosk', x: 11, y: 12, solid: true, interactId: 'kiosk_lobby_directory' },
      { id: 'lb_trop1', kind: 'trophy_case', x: 6, y: 7, solid: true, interactId: 'trophy_lobby_champions' },
      { id: 'lb_trop2', kind: 'trophy_case', x: 22, y: 9, solid: true, interactId: 'trophy_lobby_champions' },
      { id: 'lb_p1', kind: 'pillar', x: 10, y: 15, solid: true },
      { id: 'lb_p2', kind: 'pillar', x: 23, y: 15, solid: true },
      { id: 'lb_banner', kind: 'wall_banner_gx', x: 16, y: 2, solid: false },
      { id: 'lb_clock', kind: 'wall_clock', x: 27, y: 2, solid: false },
      // West lounge & basement access signage
      { id: 'lb_sign_shop', kind: 'sign_post', x: 7, y: 4, solid: true, interactId: 'sign_academy_102' },
      { id: 'lb_sign_caf', kind: 'sign_post', x: 21, y: 4, solid: true, interactId: 'sign_academy_103' },
      { id: 'lb_sign_104', kind: 'sign_post', x: 13, y: 17, solid: true, interactId: 'sign_academy_104' },
      { id: 'lb_sofa', kind: 'sofa_blue', x: 3, y: 11, solid: true },
      { id: 'lb_ctbl', kind: 'coffee_table', x: 4, y: 13, solid: true, interactId: 'prop_lobby_magazine' },
      { id: 'lb_arm', kind: 'armchair', x: 5, y: 14, solid: true },
      { id: 'lb_palm_w', kind: 'potted_palm', x: 2, y: 17, solid: true },
      // East locker & duel prep alcove
      { id: 'lb_lock1', kind: 'locker_bank', x: 27, y: 14, solid: true, interactId: 'prop_lobby_lockers' },
      { id: 'lb_lock2', kind: 'locker_bank', x: 29, y: 14, solid: true, interactId: 'prop_lobby_lockers' },
      { id: 'lb_cool', kind: 'water_cooler', x: 31, y: 14, solid: true, interactId: 'prop_water_cooler' },
      { id: 'lb_vm', kind: 'vending_machine', x: 31, y: 17, solid: true },
      { id: 'lb_dtbl', kind: 'duel_table', x: 27, y: 17, solid: true, interactId: 'prop_lobby_duel_table' },
      { id: 'lb_sign_b1', kind: 'sign_post', x: 7, y: 11, solid: true, interactId: 'sign_academy_b01' },
    ],
    warps: [
      { id: 'exit_lobby_1', x: 16, y: 19, targetMap: 'academy_plaza', targetX: 24, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_lobby_2', x: 17, y: 19, targetMap: 'academy_plaza', targetX: 25, targetY: 13, targetFacing: 'down', triggerOnStep: true },
      { id: 'lb_to_shop_1', x: 8, y: 3, targetMap: 'card_shop_interior', targetX: 3, targetY: 5, targetFacing: 'down', label: "Enter Room 102 (Dorothy's Card Shop)", triggerOnStep: true },
      { id: 'lb_to_shop_2', x: 9, y: 3, targetMap: 'card_shop_interior', targetX: 3, targetY: 5, targetFacing: 'down', label: "Enter Room 102 (Dorothy's Card Shop)", triggerOnStep: true },
      { id: 'lb_to_caf_1', x: 19, y: 3, targetMap: 'academy_cafeteria', targetX: 2, targetY: 8, targetFacing: 'right', label: 'Enter Room 103 (Main Cafeteria)', triggerOnStep: true },
      { id: 'lb_to_caf_2', x: 20, y: 3, targetMap: 'academy_cafeteria', targetX: 2, targetY: 8, targetFacing: 'right', label: 'Enter Room 103 (Main Cafeteria)', triggerOnStep: true },
      { id: 'lb_to_b1', x: 6, y: 12, targetMap: 'academy_basement_b1', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Service Stairs -> Sub-Level B01 Passageway', triggerOnStep: true },
      { id: 'lb_esc_to_2f', x: 4, y: 5, targetMap: 'academy_floor_2', targetX: 4, targetY: 13, targetFacing: 'up', label: 'West Escalator -> 2F Arena & Clinic', triggerOnStep: true },
      { id: 'lb_stair_to_2f', x: 29, y: 4, targetMap: 'academy_floor_2', targetX: 29, targetY: 13, targetFacing: 'up', label: 'Marble Stair -> 2F Arena & Clinic', triggerOnStep: true },
      {
        id: 'lb_elevator_panel',
        x: 24,
        y: 4,
        targetMap: 'academy_floor_2',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Citadel Elevator (B1–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'main_academy',
      },
    ],
  };
}

/* ============================================================================
 * 2. MAIN ACADEMY 2F — ARENA CONCOURSE, LOCKERS (202) & NURSE'S OFFICE (204) (34 x 21)
 * ============================================================================ */
export function buildAcademyFloor2Map(): GameMap {
  const W = 34;
  const H = 21;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 13, 21, 30]);

  paintRect(g, 4, 7, 26, 3, 'carpet_gold');
  paintRect(g, 3, 4, 3, 13, 'floor_steel_grate');

  // Room 202: Duelist Prep / Locker Room (x=7..17, y=11..18) — open doorway x=11..12
  paintRect(g, 7, 12, 10, 6, 'floor_locker');
  paintRect(g, 7, 11, 4, 1, 'wall_partition');
  paintRect(g, 13, 11, 4, 1, 'wall_partition');
  paintRect(g, 17, 11, 1, 7, 'wall_partition');

  // Room 204: Nurse's Office (x=18..28, y=11..18) — open doorway x=22..23
  paintRect(g, 18, 12, 10, 6, 'infirmary_tile');
  paintRect(g, 18, 11, 4, 1, 'wall_partition');
  paintRect(g, 24, 11, 4, 1, 'wall_partition');
  paintRect(g, 28, 11, 1, 7, 'wall_partition');

  g[3][15] = 'door_mat';
  g[3][16] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][31] = 'door_mat';
  g[5][4] = 'door_mat';
  g[10][32] = 'door_mat';
  g[15][4] = 'door_mat';
  g[15][29] = 'door_mat';

  return {
    id: 'academy_floor_2',
    name: 'Main Academy — 2F Concourse & Clinic Wing',
    subtitle: "Room 201 Arena · Room 202 Lockers · Room 203 Infirmary · Room 204 Nurse's Office",
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a5f',
    tiles: g,
    defaultSpawn: { x: 16, y: 9, facing: 'down' },
    structures: [],
    props: [
      { id: 'f2_esc_dn', kind: 'escalator_down', x: 4, y: 14, solid: false },
      { id: 'f2_esc_up', kind: 'escalator_up', x: 4, y: 4, solid: false },
      { id: 'f2_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'f2_st_dn', kind: 'stair_down', x: 29, y: 14, solid: false },
      { id: 'f2_st_up', kind: 'stair_up', x: 31, y: 4, solid: false },
      // Signage
      { id: 'f2_sign_201', kind: 'sign_post', x: 14, y: 4, solid: true, interactId: 'sign_academy_201' },
      { id: 'f2_sign_202', kind: 'sign_post', x: 10, y: 10, solid: true, interactId: 'sign_academy_202' },
      { id: 'f2_sign_203', kind: 'sign_post', x: 30, y: 9, solid: true, interactId: 'sign_lobby_infirmary' },
      { id: 'f2_sign_204', kind: 'sign_post', x: 21, y: 10, solid: true, interactId: 'sign_academy_204' },
      { id: 'f2_trop1', kind: 'trophy_pedestal', x: 19, y: 6, solid: true, interactId: 'trophy_lobby_champions' },
      // Room 202 Locker & Prep furnishings
      { id: 'f2_lock1', kind: 'locker_bank', x: 8, y: 13, solid: true, interactId: 'prop_arena_lockers' },
      { id: 'f2_lock2', kind: 'locker_bank', x: 14, y: 13, solid: true, interactId: 'prop_arena_lockers' },
      { id: 'f2_dtbl', kind: 'duel_table', x: 10, y: 16, solid: true, interactId: 'prop_lobby_duel_table' },
      { id: 'f2_cool', kind: 'water_cooler', x: 15, y: 16, solid: true, interactId: 'prop_water_cooler' },
      // Room 204 Nurse's Office furnishings
      { id: 'f2_ndesk', kind: 'study_desk', x: 20, y: 13, solid: true, interactId: 'prop_nurses_office_desk' },
      { id: 'f2_mcab', kind: 'medical_cabinet', x: 26, y: 13, solid: true, interactId: 'prop_medical_cabinet' },
      { id: 'f2_sofa', kind: 'sofa_cream', x: 24, y: 16, solid: true },
      { id: 'f2_bonsai', kind: 'bonsai', x: 9, y: 5, solid: true },
      { id: 'f2_palm', kind: 'potted_palm', x: 21, y: 5, solid: true },
    ],
    warps: [
      { id: 'f2_esc_to_1f', x: 4, y: 15, targetMap: 'academy_lobby', targetX: 4, targetY: 7, targetFacing: 'down', label: 'Escalator -> 1F Entrance Atrium', triggerOnStep: true },
      { id: 'f2_st_to_1f', x: 29, y: 15, targetMap: 'academy_lobby', targetX: 29, targetY: 6, targetFacing: 'down', label: 'Marble Stair -> 1F Entrance Atrium', triggerOnStep: true },
      { id: 'f2_esc_to_3f', x: 4, y: 5, targetMap: 'academy_floor_3', targetX: 4, targetY: 13, targetFacing: 'up', label: 'West Escalator -> 3F Classrooms & Library', triggerOnStep: true },
      { id: 'f2_st_to_3f', x: 31, y: 4, targetMap: 'academy_floor_3', targetX: 31, targetY: 13, targetFacing: 'up', label: 'Marble Stair -> 3F Classrooms & Library', triggerOnStep: true },
      {
        id: 'f2_elevator_panel',
        x: 24,
        y: 4,
        targetMap: 'academy_floor_3',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Citadel Elevator (B1–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'main_academy',
      },
      { id: 'f2_to_arena_1', x: 15, y: 3, targetMap: 'duel_arena_interior', targetX: 3, targetY: 11, targetFacing: 'right', label: 'Enter Room 201 (Main Duel Arena)', triggerOnStep: true },
      { id: 'f2_to_arena_2', x: 16, y: 3, targetMap: 'duel_arena_interior', targetX: 3, targetY: 11, targetFacing: 'right', label: 'Enter Room 201 (Main Duel Arena)', triggerOnStep: true },
      { id: 'f2_to_infirmary', x: 32, y: 10, targetMap: 'academy_infirmary', targetX: 2, targetY: 8, targetFacing: 'right', label: 'Skywalk -> Room 203 (Academy Infirmary)', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3. MAIN ACADEMY 3F — CLASSROOMS 301–304, LIBRARY (305) & DUEL DISK LAB (306) (34 x 21)
 * ============================================================================ */
export function buildAcademyFloor3Map(): GameMap {
  const W = 34;
  const H = 21;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 13, 21, 30]);

  paintRect(g, 4, 7, 26, 3, 'carpet_blue');
  paintRect(g, 3, 4, 3, 13, 'floor_steel_grate');

  // Room 302 (Prof. Banner's Alchemy, x=7..13, y=11..18) — door x=9..10
  paintRect(g, 7, 12, 6, 6, 'wood_floor');
  paintRect(g, 7, 11, 2, 1, 'wall_partition');
  paintRect(g, 11, 11, 2, 1, 'wall_partition');
  paintRect(g, 13, 11, 1, 7, 'wall_partition');

  // Room 303 (Spell & Trap Seminar, x=14..20, y=11..18) — door x=16..17
  paintRect(g, 14, 12, 6, 6, 'wood_floor');
  paintRect(g, 14, 11, 2, 1, 'wall_partition');
  paintRect(g, 18, 11, 2, 1, 'wall_partition');
  paintRect(g, 20, 11, 1, 7, 'wall_partition');

  // Room 304 (Fusion & Summoning Lab, x=21..28, y=11..18) — door x=24..25
  paintRect(g, 21, 12, 7, 6, 'carpet_gold');
  paintRect(g, 21, 11, 3, 1, 'wall_partition');
  paintRect(g, 26, 11, 2, 1, 'wall_partition');
  paintRect(g, 28, 11, 1, 7, 'wall_partition');

  g[3][8] = 'door_mat';
  g[3][9] = 'door_mat';
  g[3][16] = 'door_mat';
  g[3][17] = 'door_mat';
  g[3][27] = 'door_mat';
  g[3][28] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][31] = 'door_mat';
  g[5][4] = 'door_mat';
  g[15][4] = 'door_mat';
  g[15][31] = 'door_mat';

  return {
    id: 'academy_floor_3',
    name: 'Main Academy — 3F Academic & Library Floor',
    subtitle: 'Classrooms 301–304 · Room 305 Main Library · Room 306 Duel Disk Lab',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a5f',
    tiles: g,
    defaultSpawn: { x: 16, y: 9, facing: 'down' },
    structures: [],
    props: [
      { id: 'f3_esc_dn', kind: 'escalator_down', x: 4, y: 14, solid: false },
      { id: 'f3_esc_up', kind: 'escalator_up', x: 4, y: 4, solid: false },
      { id: 'f3_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'f3_st_dn', kind: 'stair_down', x: 31, y: 14, solid: false },
      { id: 'f3_st_up', kind: 'stair_up', x: 31, y: 4, solid: false },
      // Signage
      { id: 'f3_sign_301', kind: 'sign_post', x: 7, y: 4, solid: true, interactId: 'sign_academy_301' },
      { id: 'f3_sign_302', kind: 'sign_post', x: 8, y: 10, solid: true, interactId: 'sign_academy_302' },
      { id: 'f3_sign_303', kind: 'sign_post', x: 15, y: 10, solid: true, interactId: 'sign_academy_303' },
      { id: 'f3_sign_304', kind: 'sign_post', x: 22, y: 10, solid: true, interactId: 'sign_academy_304' },
      { id: 'f3_sign_305', kind: 'sign_post', x: 15, y: 4, solid: true, interactId: 'sign_academy_305' },
      { id: 'f3_sign_306', kind: 'sign_post', x: 26, y: 4, solid: true, interactId: 'sign_deck_lab_door' },
      // Room 302 Banner's Alchemy Props
      { id: 'f3_bb_302', kind: 'blackboard', x: 8, y: 13, solid: true, interactId: 'prop_banner_board' },
      { id: 'f3_tea_302', kind: 'tea_table', x: 11, y: 14, solid: true, interactId: 'prop_banner_tea' },
      { id: 'f3_d_302', kind: 'student_desk', x: 9, y: 16, solid: true },
      // Room 303 Spell/Trap Seminar Props
      { id: 'f3_bb_303', kind: 'blackboard', x: 15, y: 13, solid: true, interactId: 'prop_faculty_curriculum' },
      { id: 'f3_d_303a', kind: 'student_desk', x: 15, y: 16, solid: true },
      { id: 'f3_d_303b', kind: 'student_desk', x: 18, y: 16, solid: true },
      // Room 304 Fusion Lab Props
      { id: 'f3_holo_304', kind: 'holo_table', x: 24, y: 14, solid: true, interactId: 'prop_fusion_bench' },
      { id: 'f3_d_304', kind: 'student_desk', x: 22, y: 16, solid: true },
      { id: 'f3_palm', kind: 'potted_palm', x: 21, y: 5, solid: true },
      { id: 'f3_kiosk', kind: 'info_kiosk', x: 12, y: 5, solid: true, interactId: 'kiosk_lobby_directory' },
    ],
    warps: [
      { id: 'f3_esc_to_2f', x: 4, y: 15, targetMap: 'academy_floor_2', targetX: 4, targetY: 7, targetFacing: 'down', label: 'Escalator -> 2F Arena & Clinic', triggerOnStep: true },
      { id: 'f3_st_to_2f', x: 31, y: 15, targetMap: 'academy_floor_2', targetX: 31, targetY: 6, targetFacing: 'down', label: 'Marble Stair -> 2F Arena & Clinic', triggerOnStep: true },
      { id: 'f3_esc_to_4f', x: 4, y: 5, targetMap: 'academy_floor_4', targetX: 4, targetY: 13, targetFacing: 'up', label: 'West Escalator -> 4F Faculty & Research Wing', triggerOnStep: true },
      { id: 'f3_st_to_4f', x: 31, y: 4, targetMap: 'academy_floor_4', targetX: 31, targetY: 13, targetFacing: 'up', label: 'Marble Stair -> 4F Faculty & Research Wing', triggerOnStep: true },
      {
        id: 'f3_elevator_panel',
        x: 24,
        y: 4,
        targetMap: 'academy_floor_4',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Citadel Elevator (B1–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'main_academy',
      },
      { id: 'f3_to_class_1', x: 8, y: 3, targetMap: 'academy_classroom', targetX: 11, targetY: 14, targetFacing: 'up', label: "Enter Classroom 301 (Dr. Crowler's Hall)", triggerOnStep: true },
      { id: 'f3_to_class_2', x: 9, y: 3, targetMap: 'academy_classroom', targetX: 12, targetY: 14, targetFacing: 'up', label: "Enter Classroom 301 (Dr. Crowler's Hall)", triggerOnStep: true },
      { id: 'f3_to_lib_1', x: 16, y: 3, targetMap: 'academy_library', targetX: 2, targetY: 8, targetFacing: 'right', label: 'Enter Room 305 (Main Library)', triggerOnStep: true },
      { id: 'f3_to_lib_2', x: 17, y: 3, targetMap: 'academy_library', targetX: 2, targetY: 8, targetFacing: 'right', label: 'Enter Room 305 (Main Library)', triggerOnStep: true },
      { id: 'f3_to_lab_1', x: 27, y: 3, targetMap: 'academy_deck_lab', targetX: 10, targetY: 13, targetFacing: 'up', label: 'Enter Room 306 (Computer / Duel Disk Lab)', triggerOnStep: true },
      { id: 'f3_to_lab_2', x: 28, y: 3, targetMap: 'academy_deck_lab', targetX: 11, targetY: 13, targetFacing: 'up', label: 'Enter Room 306 (Computer / Duel Disk Lab)', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 4. MAIN ACADEMY 4F — FACULTY LOUNGE (401), CROWLER OFFICE (402), OFFICES 403–405 & LAB 406 (34 x 21)
 * ============================================================================ */
export function buildAcademyFloor4Map(): GameMap {
  const W = 34;
  const H = 21;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 13, 21, 30]);

  paintRect(g, 4, 7, 26, 3, 'carpet_gold');
  paintRect(g, 3, 12, 3, 4, 'floor_steel_grate');

  // Room 403 Banner's Office (x=7..11) — door x=9
  paintRect(g, 7, 12, 4, 6, 'wood_floor');
  paintRect(g, 7, 11, 2, 1, 'wall_partition');
  paintRect(g, 10, 11, 2, 1, 'wall_partition');
  paintRect(g, 12, 11, 1, 7, 'wall_partition');

  // Room 404 Curriculum Office (x=13..17) — door x=15
  paintRect(g, 13, 12, 4, 6, 'wood_floor');
  paintRect(g, 13, 11, 2, 1, 'wall_partition');
  paintRect(g, 16, 11, 1, 1, 'wall_partition');
  paintRect(g, 17, 11, 1, 7, 'wall_partition');

  // Room 405 Admissions Office (x=18..22) — door x=20
  paintRect(g, 18, 12, 4, 6, 'wood_floor_dark');
  paintRect(g, 18, 11, 2, 1, 'wall_partition');
  paintRect(g, 21, 11, 1, 1, 'wall_partition');
  paintRect(g, 22, 11, 1, 7, 'wall_partition');

  // Room 406 Duelist Research Lab (x=23..29) — door x=25..26
  paintRect(g, 23, 12, 6, 6, 'floor_steel_grate');
  paintRect(g, 23, 11, 2, 1, 'wall_partition');
  paintRect(g, 27, 11, 2, 1, 'wall_partition');
  paintRect(g, 29, 11, 1, 7, 'wall_partition');

  g[3][9] = 'door_mat';
  g[3][10] = 'door_mat';
  g[3][17] = 'door_mat';
  g[3][18] = 'door_mat';
  g[4][6] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][31] = 'door_mat';
  g[15][4] = 'door_mat';
  g[15][31] = 'door_mat';

  return {
    id: 'academy_floor_4',
    name: 'Main Academy — 4F Faculty & Research Wing',
    subtitle: '401 Faculty Lounge · 402 Crowler Office · 403–405 Offices · 406 Research Lab',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a5f',
    tiles: g,
    defaultSpawn: { x: 16, y: 9, facing: 'down' },
    structures: [],
    props: [
      { id: 'f4_esc_dn', kind: 'escalator_down', x: 4, y: 14, solid: false },
      { id: 'f4_st_up_w', kind: 'stair_up', x: 6, y: 4, solid: false },
      { id: 'f4_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'f4_st_dn', kind: 'stair_down', x: 31, y: 14, solid: false },
      { id: 'f4_st_up', kind: 'stair_up', x: 31, y: 4, solid: false },
      // Signage
      { id: 'f4_sign_401', kind: 'sign_post', x: 8, y: 4, solid: true, interactId: 'sign_faculty_door' },
      { id: 'f4_sign_402', kind: 'sign_post', x: 16, y: 4, solid: true, interactId: 'sign_academy_402' },
      { id: 'f4_sign_403', kind: 'sign_post', x: 8, y: 10, solid: true, interactId: 'sign_academy_403' },
      { id: 'f4_sign_404', kind: 'sign_post', x: 14, y: 10, solid: true, interactId: 'sign_academy_404' },
      { id: 'f4_sign_405', kind: 'sign_post', x: 19, y: 10, solid: true, interactId: 'sign_academy_405' },
      { id: 'f4_sign_406', kind: 'sign_post', x: 24, y: 10, solid: true, interactId: 'sign_academy_406' },
      // 403–406 Interiors
      { id: 'f4_desk_403', kind: 'study_desk', x: 8, y: 14, solid: true, interactId: 'prop_banner_office_desk' },
      { id: 'f4_bonsai_403', kind: 'bonsai', x: 10, y: 16, solid: true, interactId: 'prop_bonsai_calm' },
      { id: 'f4_desk_404', kind: 'study_desk', x: 14, y: 14, solid: true, interactId: 'prop_faculty_curriculum' },
      { id: 'f4_book_404', kind: 'bookshelf_tall', x: 16, y: 16, solid: true },
      { id: 'f4_arch_405', kind: 'archive_terminal', x: 19, y: 14, solid: true, interactId: 'prop_admissions_records' },
      { id: 'f4_sofa_405', kind: 'sofa_cream', x: 19, y: 17, solid: true },
      { id: 'f4_holo_406', kind: 'holo_table', x: 24, y: 14, solid: true, interactId: 'prop_research_lab_406' },
      { id: 'f4_con_406', kind: 'lab_console', x: 27, y: 14, solid: true, interactId: 'prop_research_lab_406' },
      { id: 'f4_trop', kind: 'trophy_pedestal', x: 21, y: 5, solid: true, interactId: 'trophy_lobby_champions' },
    ],
    warps: [
      { id: 'f4_esc_to_3f', x: 4, y: 15, targetMap: 'academy_floor_3', targetX: 4, targetY: 7, targetFacing: 'down', label: 'Escalator -> 3F Classrooms', triggerOnStep: true },
      { id: 'f4_st_to_3f', x: 31, y: 15, targetMap: 'academy_floor_3', targetX: 31, targetY: 6, targetFacing: 'down', label: 'Marble Stair -> 3F Classrooms', triggerOnStep: true },
      { id: 'f4_st_w_to_5f', x: 6, y: 4, targetMap: 'academy_floor_5', targetX: 6, targetY: 13, targetFacing: 'up', label: 'Executive Stair -> 5F Summit Wing', triggerOnStep: true },
      { id: 'f4_to_library', x: 7, y: 5, targetMap: 'academy_library', targetX: 19, targetY: 4, targetFacing: 'down', label: 'Spiral Stair -> 3F Main Library', triggerOnStep: true },
      { id: 'f4_st_to_5f', x: 31, y: 4, targetMap: 'academy_floor_5', targetX: 31, targetY: 13, targetFacing: 'up', label: 'Executive Stair -> 5F Summit Wing', triggerOnStep: true },
      {
        id: 'f4_elevator_panel',
        x: 24,
        y: 4,
        targetMap: 'academy_floor_5',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Citadel Elevator (B1–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'main_academy',
      },
      { id: 'f4_to_faculty_1', x: 9, y: 3, targetMap: 'academy_faculty_lounge', targetX: 10, targetY: 12, targetFacing: 'up', label: 'Enter Room 401 (Faculty Lounge)', triggerOnStep: true },
      { id: 'f4_to_faculty_2', x: 10, y: 3, targetMap: 'academy_faculty_lounge', targetX: 11, targetY: 12, targetFacing: 'up', label: 'Enter Room 401 (Faculty Lounge)', triggerOnStep: true },
      { id: 'f4_to_crowler_1', x: 17, y: 3, targetMap: 'academy_crowler_office', targetX: 9, targetY: 12, targetFacing: 'up', label: "Enter Room 402 (Dr. Crowler's Office)", triggerOnStep: true },
      { id: 'f4_to_crowler_2', x: 18, y: 3, targetMap: 'academy_crowler_office', targetX: 10, targetY: 12, targetFacing: 'up', label: "Enter Room 402 (Dr. Crowler's Office)", triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 5. MAIN ACADEMY 5F — RECEPTION (501), SHEPPARD (502), BOARDROOM (503) & OBS. DECK DOOR (504) (34 x 21)
 * ============================================================================ */
export function buildAcademyFloor5Map(): GameMap {
  const W = 34;
  const H = 21;
  const g = fillGrid(W, H, 'floor_marble');
  addInteriorShell(g, W, H, [5, 12, 20, 27]);

  paintRect(g, 4, 6, 26, 3, 'carpet_gold');
  // Room 501: Chancellor's Reception Area (x=2..16, y=10..18)
  paintRect(g, 2, 10, 14, 8, 'carpet_blue');
  // Room 503: KaibaCorp Boardroom (x=18..29, y=11..18) — door x=22..23
  paintRect(g, 18, 12, 11, 6, 'wood_floor_dark');
  paintRect(g, 18, 11, 4, 1, 'wall_partition');
  paintRect(g, 24, 11, 5, 1, 'wall_partition');
  paintRect(g, 29, 11, 1, 7, 'wall_partition');

  g[3][15] = 'door_mat';
  g[3][16] = 'door_mat';
  g[4][24] = 'door_mat';
  g[4][29] = 'door_mat';
  g[15][6] = 'door_mat';
  g[15][31] = 'door_mat';

  return {
    id: 'academy_floor_5',
    name: "Main Academy — 5F Chancellor's Wing",
    subtitle: '501 Reception · 502 Sheppard Office · 503 Boardroom · 504 Observation Deck',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 5,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e3a5f',
    tiles: g,
    defaultSpawn: { x: 24, y: 5, facing: 'down' },
    structures: [],
    props: [
      { id: 'f5_st_dn_w', kind: 'stair_down', x: 6, y: 14, solid: false },
      { id: 'f5_st_dn_e', kind: 'stair_down', x: 31, y: 14, solid: false },
      { id: 'f5_elev', kind: 'elevator_door', x: 24, y: 3, solid: false },
      { id: 'f5_st_obs', kind: 'stair_up', x: 29, y: 4, solid: false },
      // Signage
      { id: 'f5_sign_501', kind: 'sign_post', x: 4, y: 10, solid: true, interactId: 'sign_academy_501' },
      { id: 'f5_sign_502', kind: 'sign_post', x: 14, y: 4, solid: true, interactId: 'sign_sheppard_door' },
      { id: 'f5_sign_503', kind: 'sign_post', x: 21, y: 10, solid: true, interactId: 'sign_academy_503' },
      { id: 'f5_sign_504', kind: 'sign_post', x: 28, y: 5, solid: true, interactId: 'sign_academy_504' },
      // Room 501 Reception
      { id: 'f5_rec_desk', kind: 'study_desk', x: 11, y: 12, solid: true, interactId: 'prop_chancellor_reception' },
      { id: 'f5_rec_sofa', kind: 'sofa_cream', x: 4, y: 13, solid: true },
      { id: 'f5_rec_ctbl', kind: 'coffee_table', x: 4, y: 16, solid: true },
      { id: 'f5_rec_trop', kind: 'trophy_case', x: 14, y: 14, solid: true, interactId: 'trophy_lobby_champions' },
      // Room 503 Boardroom
      { id: 'f5_brd_holo', kind: 'holo_table', x: 23, y: 14, solid: true, interactId: 'prop_boardroom_holo' },
      { id: 'f5_brd_dtbl', kind: 'dining_table', x: 20, y: 14, solid: true },
      { id: 'f5_brd_arm1', kind: 'armchair', x: 20, y: 16, solid: true },
      { id: 'f5_brd_arm2', kind: 'armchair', x: 26, y: 14, solid: true },
      { id: 'f5_palm1', kind: 'potted_palm', x: 2, y: 4, solid: true },
      { id: 'f5_bonsai', kind: 'bonsai', x: 19, y: 5, solid: true },
    ],
    warps: [
      { id: 'f5_st_w_to_4f', x: 6, y: 15, targetMap: 'academy_floor_4', targetX: 6, targetY: 6, targetFacing: 'down', label: 'Stairs -> 4F Faculty Wing', triggerOnStep: true },
      { id: 'f5_st_e_to_4f', x: 31, y: 15, targetMap: 'academy_floor_4', targetX: 31, targetY: 6, targetFacing: 'down', label: 'Stairs -> 4F Faculty Wing', triggerOnStep: true },
      { id: 'f5_to_obs', x: 29, y: 4, targetMap: 'academy_rooftop', targetX: 25, targetY: 11, targetFacing: 'up', label: 'Dome Door -> Room 504 Observation Deck', triggerOnStep: true },
      { id: 'f5_to_sheppard_1', x: 15, y: 3, targetMap: 'academy_sheppard_office', targetX: 9, targetY: 12, targetFacing: 'up', label: "Enter Room 502 (Chancellor Sheppard's Office)", triggerOnStep: true },
      { id: 'f5_to_sheppard_2', x: 16, y: 3, targetMap: 'academy_sheppard_office', targetX: 10, targetY: 12, targetFacing: 'up', label: "Enter Room 502 (Chancellor Sheppard's Office)", triggerOnStep: true },
      {
        id: 'f5_elevator_panel',
        x: 24,
        y: 4,
        targetMap: 'academy_floor_4',
        targetX: 24,
        targetY: 5,
        targetFacing: 'down',
        label: 'Citadel Elevator (B1–5F)',
        triggerOnStep: true,
        elevatorBuildingId: 'main_academy',
      },
    ],
  };
}

/* ============================================================================
 * 5B. ROOM 504 — OBSERVATION DECK / ROOFTOP TERRACE (30 x 18)
 * ============================================================================ */
export function buildAcademyRooftopMap(): GameMap {
  const W = 30;
  const H = 18;
  const g = fillGrid(W, H, 'plaza_marble');

  paintRect(g, 0, 0, W, 2, 'cliff_wall');
  paintRect(g, 0, H - 1, W, 1, 'balustrade_marble');
  paintRect(g, 0, 0, 1, H, 'balustrade_marble');
  paintRect(g, W - 1, 0, 1, H, 'balustrade_marble');
  paintRect(g, 5, 6, 16, 4, 'floor_steel_grate');
  paintRect(g, 11, 10, 8, 5, 'arena_floor');
  paintRect(g, 11, 12, 8, 1, 'arena_line');
  g[13][25] = 'door_mat';

  return {
    id: 'academy_rooftop',
    name: 'Room 504 — Sapphire Observation Deck',
    subtitle: '5F Dome Terrace · Maintenance Scaffolding & Panoramic Island Vista',
    isInterior: false,
    buildingId: 'main_academy',
    floorNumber: 5,
    parallaxTheme: 'island_sky',
    width: W,
    height: H,
    ambientSky: '#38bdf8',
    tiles: g,
    defaultSpawn: { x: 23, y: 10, facing: 'left' },
    structures: [],
    props: [
      { id: 'rf_st_dn', kind: 'stair_down', x: 25, y: 12, solid: false },
      { id: 'rf_scaf1', kind: 'scaffolding_prop', x: 7, y: 6, solid: true, interactId: 'prop_rooftop_scaffolding' },
      { id: 'rf_scaf2', kind: 'scaffolding_prop', x: 18, y: 6, solid: true },
      { id: 'rf_lad', kind: 'ladder_prop', x: 10, y: 6, solid: true },
      { id: 'rf_bcn', kind: 'duel_ring_beacon', x: 15, y: 12, solid: true, interactId: 'beacon_rooftop_duel' },
      { id: 'rf_gaz', kind: 'gazebo_pergola', x: 3, y: 12, solid: true, interactId: 'prop_rooftop_vista' },
      { id: 'rf_dtbl', kind: 'duel_table', x: 21, y: 12, solid: true },
      { id: 'rf_rail1', kind: 'balcony_railing', x: 8, y: 16, solid: true },
      { id: 'rf_rail2', kind: 'balcony_railing', x: 14, y: 16, solid: true },
      { id: 'rf_kiosk', kind: 'info_kiosk', x: 3, y: 5, solid: true, interactId: 'prop_rooftop_vista' },
      { id: 'rf_palm', kind: 'potted_palm', x: 27, y: 4, solid: true },
    ],
    warps: [
      { id: 'rf_st_to_5f', x: 25, y: 13, targetMap: 'academy_floor_5', targetX: 29, targetY: 6, targetFacing: 'down', label: 'Dome Stairwell -> 5F Executive Wing', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 5C. ROOM 502 — CHANCELLOR SHEPPARD'S OFFICE (20 x 15)
 * ============================================================================ */
export function buildSheppardOfficeMap(): GameMap {
  const W = 20;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, [4, 10, 15]);
  paintRect(g, 5, 5, 10, 6, 'carpet_gold');
  paintRect(g, 2, 9, 4, 4, 'floor_tatami');
  g[13][9] = 'door_mat';
  g[13][10] = 'door_mat';

  return {
    id: 'academy_sheppard_office',
    name: "Room 502 — Chancellor Sheppard's Office",
    subtitle: '5F Executive Wing · Cyber Arts & Seven Stars Archive',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 5,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e293b',
    tiles: g,
    defaultSpawn: { x: 9, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'sh_desk', kind: 'study_desk', x: 10, y: 5, solid: true, interactId: 'prop_sheppard_desk' },
      { id: 'sh_arm1', kind: 'armchair', x: 8, y: 7, solid: true },
      { id: 'sh_arm2', kind: 'armchair', x: 12, y: 7, solid: true },
      { id: 'sh_sofa', kind: 'sofa_red', x: 15, y: 8, solid: true },
      { id: 'sh_ctbl', kind: 'coffee_table', x: 15, y: 10, solid: true },
      { id: 'sh_bonsai', kind: 'bonsai', x: 3, y: 10, solid: true, interactId: 'prop_bonsai_calm' },
      { id: 'sh_tea', kind: 'tea_table', x: 4, y: 11, solid: true },
      { id: 'sh_lore1', kind: 'bookshelf_lore', x: 4, y: 3, solid: true, interactId: 'prop_sheppard_vault' },
      { id: 'sh_lore2', kind: 'bookshelf_lore', x: 15, y: 3, solid: true, interactId: 'prop_sheppard_vault' },
      { id: 'sh_ward', kind: 'wardrobe', x: 17, y: 4, solid: true },
      { id: 'sh_clock', kind: 'wall_clock', x: 10, y: 2, solid: false },
      { id: 'sh_trop', kind: 'trophy_pedestal', x: 17, y: 11, solid: true },
      { id: 'sh_plant', kind: 'potted_palm', x: 2, y: 4, solid: true },
    ],
    warps: [
      { id: 'sh_exit_1', x: 9, y: 13, targetMap: 'academy_floor_5', targetX: 15, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'sh_exit_2', x: 10, y: 13, targetMap: 'academy_floor_5', targetX: 16, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 4B. ROOM 401 — FACULTY LOUNGE (22 x 15)
 * ============================================================================ */
export function buildFacultyLoungeMap(): GameMap {
  const W = 22;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [5, 11, 16]);
  paintRect(g, 5, 5, 11, 5, 'carpet_blue');
  paintRect(g, 16, 4, 4, 6, 'floor_kitchen');
  paintRect(g, 15, 4, 1, 4, 'wall_wood_panel');
  g[13][10] = 'door_mat';
  g[13][11] = 'door_mat';

  return {
    id: 'academy_faculty_lounge',
    name: 'Room 401 — Faculty Lounge',
    subtitle: "4F Faculty Wing · Curriculum Board, Banner's Tea & Pantry",
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e293b',
    tiles: g,
    defaultSpawn: { x: 10, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'fc_board', kind: 'blackboard', x: 10, y: 3, solid: true, interactId: 'prop_faculty_curriculum' },
      { id: 'fc_desk_w', kind: 'study_desk', x: 4, y: 6, solid: true, interactId: 'prop_crowler_dossier' },
      { id: 'fc_sofa', kind: 'sofa_cream', x: 6, y: 10, solid: true },
      { id: 'fc_ctbl', kind: 'coffee_table', x: 7, y: 12, solid: true },
      { id: 'fc_tea', kind: 'tea_table', x: 13, y: 7, solid: true, interactId: 'prop_banner_tea' },
      { id: 'fc_kitch', kind: 'kitchen_counter', x: 17, y: 4, solid: true, interactId: 'prop_faculty_pantry' },
      { id: 'fc_fridge', kind: 'fridge', x: 19, y: 4, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'fc_vm', kind: 'vending_machine', x: 19, y: 11, solid: true },
      { id: 'fc_book', kind: 'bookshelf_tall', x: 3, y: 3, solid: true },
      { id: 'fc_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'fc_exit_1', x: 10, y: 13, targetMap: 'academy_floor_4', targetX: 9, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'fc_exit_2', x: 11, y: 13, targetMap: 'academy_floor_4', targetX: 10, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 4C. ROOM 402 — DR. CROWLER'S OFFICE (20 x 15)
 * ============================================================================ */
export function buildCrowlerOfficeMap(): GameMap {
  const W = 20;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, [4, 10, 15]);
  paintRect(g, 5, 5, 10, 6, 'carpet_red');
  paintRect(g, 14, 4, 4, 4, 'plaza_marble');
  g[13][9] = 'door_mat';
  g[13][10] = 'door_mat';

  return {
    id: 'academy_crowler_office',
    name: "Room 402 — Dr. Crowler's Office",
    subtitle: '4F Faculty Wing · Ancient Gear Archive & Disciplinary Ledger',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 4,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#312e81',
    tiles: g,
    defaultSpawn: { x: 9, y: 11, facing: 'up' },
    structures: [],
    props: [
      { id: 'co_desk', kind: 'study_desk', x: 10, y: 5, solid: true, interactId: 'prop_crowler_office_desk' },
      { id: 'co_arm1', kind: 'armchair', x: 8, y: 7, solid: true },
      { id: 'co_arm2', kind: 'armchair', x: 12, y: 7, solid: true },
      { id: 'co_trop', kind: 'trophy_pedestal', x: 16, y: 5, solid: true, interactId: 'prop_crowler_trophy' },
      { id: 'co_book1', kind: 'bookshelf_tall', x: 3, y: 3, solid: true, interactId: 'prop_crowler_dossier' },
      { id: 'co_book2', kind: 'bookshelf_lore', x: 14, y: 3, solid: true, interactId: 'prop_crowler_dossier' },
      { id: 'co_sofa', kind: 'sofa_red', x: 3, y: 9, solid: true },
      { id: 'co_ctbl', kind: 'coffee_table', x: 3, y: 11, solid: true },
      { id: 'co_banner', kind: 'banner_blue', x: 6, y: 3, solid: false },
      { id: 'co_clock', kind: 'wall_clock', x: 10, y: 2, solid: false },
      { id: 'co_palm', kind: 'potted_palm', x: 17, y: 11, solid: true },
    ],
    warps: [
      { id: 'co_exit_1', x: 9, y: 13, targetMap: 'academy_floor_4', targetX: 17, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'co_exit_2', x: 10, y: 13, targetMap: 'academy_floor_4', targetX: 18, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3B. ROOM 301 — CLASSROOM 301 / DR. CROWLER'S LECTURE HALL (26 x 18)
 * Preserves Crowler Escort clear vertical lane x=11, y=4..14
 * ============================================================================ */
export function buildClassroomMap(): GameMap {
  const W = 26;
  const H = 18;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [4, 21]);

  paintRect(g, 3, 4, 20, 2, 'plaza_marble');
  paintRect(g, 4, 7, 18, 7, 'carpet_blue');
  // Clear center aisle at x=10..12
  paintRect(g, 10, 4, 3, 13, 'wood_floor');
  g[16][11] = 'door_mat';
  g[16][12] = 'door_mat';

  return {
    id: 'academy_classroom',
    name: "Room 301 — Dr. Crowler's Lecture Hall",
    subtitle: '3F Academic Wing · Dueling Theory Amphitheater & Practical Exams',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 11, y: 14, facing: 'up' },
    structures: [],
    props: [
      { id: 'cl_bb', kind: 'blackboard', x: 12, y: 2, solid: false, interactId: 'prop_blackboard' },
      { id: 'cl_pod', kind: 'exam_podium', x: 9, y: 4, solid: true, interactId: 'prop_podium' },
      { id: 'cl_d1', kind: 'student_desk', x: 5, y: 8, solid: true },
      { id: 'cl_d2', kind: 'student_desk', x: 8, y: 8, solid: true },
      { id: 'cl_d3', kind: 'student_desk', x: 14, y: 8, solid: true },
      { id: 'cl_d4', kind: 'student_desk', x: 17, y: 8, solid: true },
      { id: 'cl_d5', kind: 'student_desk', x: 5, y: 11, solid: true },
      { id: 'cl_d6', kind: 'student_desk', x: 8, y: 11, solid: true },
      { id: 'cl_d7', kind: 'student_desk', x: 14, y: 11, solid: true },
      { id: 'cl_d8', kind: 'student_desk', x: 17, y: 11, solid: true },
      { id: 'cl_car1', kind: 'study_carrel', x: 22, y: 8, solid: true, interactId: 'prop_study_desk' },
      { id: 'cl_car2', kind: 'study_carrel', x: 22, y: 12, solid: true, interactId: 'prop_study_desk' },
      { id: 'cl_cool', kind: 'water_cooler', x: 2, y: 14, solid: true, interactId: 'prop_water_cooler' },
      { id: 'cl_br', kind: 'banner_red', x: 3, y: 3, solid: true },
      { id: 'cl_bbn', kind: 'banner_blue', x: 22, y: 3, solid: true },
      { id: 'cl_clock', kind: 'wall_clock', x: 18, y: 2, solid: false },
    ],
    warps: [
      { id: 'exit_class_1', x: 11, y: 16, targetMap: 'academy_floor_3', targetX: 8, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_class_2', x: 12, y: 16, targetMap: 'academy_floor_3', targetX: 9, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3C. ROOM 305 — MAIN ARCHIVE LIBRARY (26 x 17)
 * Connects 3F Academic Corridor, 4F Spiral Loft & Central Plaza
 * ============================================================================ */
export function buildLibraryMap(): GameMap {
  const W = 26;
  const H = 17;
  const g = fillGrid(W, H, 'wood_floor_dark');
  addInteriorShell(g, W, H, [5, 11, 19]);

  paintRect(g, 5, 5, 15, 7, 'carpet_green');
  paintRect(g, 20, 10, 4, 4, 'carpet_gold');
  paintRect(g, 19, 10, 1, 3, 'wall_wood_panel');
  g[4][20] = 'door_mat';
  g[15][13] = 'door_mat';
  g[15][14] = 'door_mat';
  g[8][1] = 'door_mat';

  return {
    id: 'academy_library',
    name: 'Room 305 — Main Archive Library',
    subtitle: '3F Academic Wing · Duel History Stacks, Study Carrels & Reading Lounge',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 3,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#1e293b',
    tiles: g,
    defaultSpawn: { x: 13, y: 13, facing: 'up' },
    structures: [],
    props: [
      { id: 'lib_sp_up', kind: 'spiral_stair', x: 20, y: 4, solid: false },
      { id: 'lib_b1', kind: 'bookshelf_lore', x: 4, y: 4, solid: true, interactId: 'prop_library_shelf' },
      { id: 'lib_b2', kind: 'bookshelf_tall', x: 8, y: 4, solid: true, interactId: 'prop_library_shelf' },
      { id: 'lib_b3', kind: 'bookshelf_lore', x: 15, y: 4, solid: true, interactId: 'prop_library_shelf' },
      { id: 'lib_b4', kind: 'bookshelf_tall', x: 22, y: 7, solid: true, interactId: 'prop_library_shelf' },
      { id: 'lib_car1', kind: 'study_carrel', x: 6, y: 9, solid: true, interactId: 'prop_study_desk' },
      { id: 'lib_car2', kind: 'study_carrel', x: 15, y: 9, solid: true, interactId: 'prop_study_desk' },
      { id: 'lib_sofa', kind: 'sofa_cream', x: 21, y: 11, solid: true },
      { id: 'lib_ctbl', kind: 'coffee_table', x: 21, y: 13, solid: true },
      { id: 'lib_bonsai', kind: 'bonsai', x: 11, y: 8, solid: true, interactId: 'prop_bonsai_calm' },
      { id: 'lib_arch', kind: 'archive_terminal', x: 11, y: 4, solid: true, interactId: 'prop_library_archive' },
      { id: 'lib_clock', kind: 'wall_clock', x: 13, y: 2, solid: false },
    ],
    warps: [
      { id: 'lib_to_3f', x: 1, y: 8, targetMap: 'academy_floor_3', targetX: 16, targetY: 5, targetFacing: 'down', label: 'Corridor -> 3F Academic Hall', triggerOnStep: true },
      { id: 'lib_to_4f', x: 20, y: 4, targetMap: 'academy_floor_4', targetX: 7, targetY: 6, targetFacing: 'down', label: 'Spiral Stair -> 4F Faculty Corridor', triggerOnStep: true },
      { id: 'lib_to_plaza_1', x: 13, y: 15, targetMap: 'academy_plaza', targetX: 39, targetY: 21, targetFacing: 'down', triggerOnStep: true },
      { id: 'lib_to_plaza_2', x: 14, y: 15, targetMap: 'academy_plaza', targetX: 40, targetY: 21, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 3D. ROOM 306 — COMPUTER / DUEL DISK SIMULATION LAB (22 x 16)
 * ============================================================================ */
export function buildAcademyDeckLabMap(): GameMap {
  const W = 22;
  const H = 16;
  const g = fillGrid(W, H, 'floor_marble_dark');
  addInteriorShell(g, W, H, [4, 11, 17]);

  paintRect(g, 5, 5, 12, 6, 'floor_steel_grate');
  paintRect(g, 2, 10, 5, 4, 'floor_locker');
  paintRect(g, 16, 10, 4, 4, 'carpet_blue');
  paintRect(g, 15, 9, 5, 1, 'wall_partition');
  g[14][10] = 'door_mat';
  g[14][11] = 'door_mat';

  return {
    id: 'academy_deck_lab',
    name: 'Room 306 — Computer & Duel Disk Lab',
    subtitle: '3F Academic Wing · KaibaCorp Duel Disk Calibration & Ratio Matrix',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 3,
    parallaxTheme: 'stadium_lights',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 10, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'dl_holo', kind: 'holo_table', x: 10, y: 7, solid: true, interactId: 'prop_deck_sim_holo' },
      { id: 'dl_term1', kind: 'duel_terminal', x: 6, y: 4, solid: true, interactId: 'prop_tactical_sim' },
      { id: 'dl_term2', kind: 'duel_terminal', x: 15, y: 4, solid: true, interactId: 'prop_card_shop_terminal' },
      { id: 'dl_arch', kind: 'archive_terminal', x: 11, y: 3, solid: true, interactId: 'prop_library_archive' },
      { id: 'dl_lock1', kind: 'locker_bank', x: 2, y: 10, solid: true, interactId: 'prop_lobby_lockers' },
      { id: 'dl_lock2', kind: 'locker_bank', x: 4, y: 10, solid: true },
      { id: 'dl_cool', kind: 'water_cooler', x: 2, y: 13, solid: true, interactId: 'prop_water_cooler' },
      { id: 'dl_sofa', kind: 'sofa_blue', x: 17, y: 11, solid: true },
      { id: 'dl_ctbl', kind: 'coffee_table', x: 17, y: 13, solid: true },
      { id: 'dl_clock', kind: 'wall_clock', x: 18, y: 2, solid: false },
      { id: 'dl_palm', kind: 'potted_palm', x: 19, y: 4, solid: true },
    ],
    warps: [
      { id: 'dl_exit_1', x: 10, y: 14, targetMap: 'academy_floor_3', targetX: 27, targetY: 5, targetFacing: 'down', triggerOnStep: true },
      { id: 'dl_exit_2', x: 11, y: 14, targetMap: 'academy_floor_3', targetX: 28, targetY: 5, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1B. ROOM 103 — ACADEMY CAFETERIA (28 x 17)
 * Connects 1F Main Atrium & Central Plaza
 * ============================================================================ */
export function buildCafeteriaMap(): GameMap {
  const W = 28;
  const H = 17;
  const g = fillGrid(W, H, 'cafeteria_tile');
  addInteriorShell(g, W, H, [5, 11, 17, 22]);

  paintRect(g, 3, 3, 22, 3, 'floor_kitchen');
  paintRect(g, 20, 10, 6, 4, 'carpet_red');
  g[8][1] = 'door_mat';
  g[15][13] = 'door_mat';
  g[15][14] = 'door_mat';

  return {
    id: 'academy_cafeteria',
    name: 'Room 103 — Main Academy Cafeteria',
    subtitle: '1F Wing · Golden Eggwich Kitchen, Sadie & Tom Dining Hall',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#78350f',
    tiles: g,
    defaultSpawn: { x: 13, y: 13, facing: 'up' },
    structures: [],
    props: [
      { id: 'cf_sc1', kind: 'steam_counter', x: 7, y: 5, solid: true, interactId: 'prop_cafeteria_counter' },
      { id: 'cf_sc2', kind: 'steam_counter', x: 12, y: 5, solid: true, interactId: 'prop_cafeteria_counter' },
      { id: 'cf_egg', kind: 'eggwich_rack', x: 17, y: 5, solid: true, interactId: 'prop_golden_eggwich' },
      { id: 'cf_stove', kind: 'stove_counter', x: 4, y: 3, solid: true },
      { id: 'cf_kitch', kind: 'kitchen_counter', x: 20, y: 3, solid: true },
      { id: 'cf_fridge', kind: 'fridge', x: 23, y: 3, solid: true, interactId: 'prop_fridge_snack' },
      { id: 'cf_tb1', kind: 'dining_table', x: 6, y: 8, solid: true },
      { id: 'cf_tb2', kind: 'dining_table', x: 14, y: 8, solid: true },
      { id: 'cf_tb3', kind: 'dining_booth', x: 6, y: 12, solid: true },
      { id: 'cf_tb4', kind: 'dining_booth', x: 17, y: 12, solid: true },
      { id: 'cf_sofa', kind: 'sofa_red', x: 21, y: 11, solid: true },
      { id: 'cf_cool', kind: 'water_cooler', x: 25, y: 10, solid: true, interactId: 'prop_water_cooler' },
      { id: 'cf_vm', kind: 'vending_machine', x: 25, y: 6, solid: true },
      { id: 'cf_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'cf_to_lobby', x: 1, y: 8, targetMap: 'academy_lobby', targetX: 19, targetY: 5, targetFacing: 'down', label: 'Corridor -> 1F Main Atrium', triggerOnStep: true },
      { id: 'exit_caf_1', x: 13, y: 15, targetMap: 'academy_plaza', targetX: 39, targetY: 11, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_caf_2', x: 14, y: 15, targetMap: 'academy_plaza', targetX: 40, targetY: 11, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 2B. ROOM 203 — ACADEMY INFIRMARY (24 x 16)
 * Connects Eastern Infirmary Cape & Main Academy 2F Skywalk
 * ============================================================================ */
export function buildInfirmaryMap(): GameMap {
  const W = 24;
  const H = 16;
  const g = fillGrid(W, H, 'infirmary_tile');
  addInteriorShell(g, W, H, [4, 11, 18]);
  paintRect(g, 6, 5, 11, 6, 'plaza_marble');
  paintRect(g, 18, 10, 4, 4, 'floor_bath_tile');
  paintRect(g, 18, 9, 3, 1, 'wall_partition');
  paintRect(g, 2, 10, 5, 4, 'carpet_blue');
  g[14][11] = 'door_mat';
  g[14][12] = 'door_mat';
  g[8][1] = 'door_mat';

  return {
    id: 'academy_infirmary',
    name: 'Room 203 — Academy Infirmary',
    subtitle: '2F Medical Pavilion · Recovery Beds, Washroom & Skywalk Link',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 2,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#0284c7',
    tiles: g,
    defaultSpawn: { x: 11, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'inf_bed1', kind: 'infirmary_bed', x: 5, y: 5, solid: true, interactId: 'prop_infirmary_bed' },
      { id: 'inf_bed2', kind: 'infirmary_bed', x: 5, y: 8, solid: true, interactId: 'prop_infirmary_bed' },
      { id: 'inf_bed3', kind: 'infirmary_bed', x: 16, y: 5, solid: true, interactId: 'prop_infirmary_bed' },
      { id: 'inf_bed4', kind: 'infirmary_bed', x: 16, y: 8, solid: true, interactId: 'prop_infirmary_bed' },
      { id: 'inf_cab', kind: 'medical_cabinet', x: 11, y: 4, solid: true, interactId: 'prop_medical_cabinet' },
      { id: 'inf_sofa', kind: 'sofa_cream', x: 3, y: 11, solid: true },
      { id: 'inf_ctbl', kind: 'coffee_table', x: 3, y: 13, solid: true },
      { id: 'inf_sink', kind: 'washroom_sink', x: 19, y: 10, solid: true, interactId: 'prop_washroom_mirror' },
      { id: 'inf_cool', kind: 'water_cooler', x: 21, y: 11, solid: true, interactId: 'prop_water_cooler' },
      { id: 'inf_plant', kind: 'potted_palm', x: 20, y: 4, solid: true },
      { id: 'inf_clock', kind: 'wall_clock', x: 14, y: 2, solid: false },
    ],
    warps: [
      { id: 'exit_inf_1', x: 11, y: 14, targetMap: 'infirmary_cape', targetX: 17, targetY: 13, targetFacing: 'down', label: 'Exit to Eastern Infirmary Cape', triggerOnStep: true },
      { id: 'exit_inf_2', x: 12, y: 14, targetMap: 'infirmary_cape', targetX: 18, targetY: 13, targetFacing: 'down', label: 'Exit to Eastern Infirmary Cape', triggerOnStep: true },
      { id: 'inf_to_2f', x: 1, y: 8, targetMap: 'academy_floor_2', targetX: 30, targetY: 10, targetFacing: 'left', label: 'Medical Skywalk -> Main Academy 2F', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 1C. ROOM 102 — DOROTHY'S CARD SHOP (22 x 15)
 * Connects 1F Main Atrium & Central Plaza
 * ============================================================================ */
export function buildCardShopMap(): GameMap {
  const W = 22;
  const H = 15;
  const g = fillGrid(W, H, 'wood_floor');
  addInteriorShell(g, W, H, [5, 16]);
  paintRect(g, 5, 5, 11, 5, 'carpet_gold');
  paintRect(g, 16, 9, 4, 4, 'floor_locker');
  paintRect(g, 16, 8, 3, 1, 'wall_partition');
  g[3][3] = 'door_mat';
  g[13][10] = 'door_mat';
  g[13][11] = 'door_mat';

  return {
    id: 'card_shop_interior',
    name: "Room 102 — Dorothy's Card Shop",
    subtitle: '1F Wing · Booster Packs, Golden Eggwich Specials & Singles Counter',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 1,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#78350f',
    tiles: g,
    defaultSpawn: { x: 10, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'cs_reg', kind: 'cash_register', x: 10, y: 4, solid: true, interactId: 'prop_card_shop_counter' },
      { id: 'cs_disp1', kind: 'card_display', x: 4, y: 6, solid: true, interactId: 'prop_card_shop_packs' },
      { id: 'cs_disp2', kind: 'card_display', x: 15, y: 6, solid: true, interactId: 'prop_card_shop_packs' },
      { id: 'cs_case', kind: 'card_case', x: 3, y: 10, solid: true },
      { id: 'cs_term', kind: 'duel_terminal', x: 18, y: 4, solid: true, interactId: 'prop_card_shop_terminal' },
      { id: 'cs_dtbl', kind: 'duel_table', x: 18, y: 10, solid: true, interactId: 'prop_lobby_duel_table' },
      { id: 'cs_sofa', kind: 'sofa_blue', x: 4, y: 12, solid: true },
      { id: 'cs_palm', kind: 'potted_palm', x: 19, y: 12, solid: true },
      { id: 'cs_banner', kind: 'wall_banner_gx', x: 11, y: 2, solid: false },
    ],
    warps: [
      { id: 'cs_to_lobby', x: 3, y: 3, targetMap: 'academy_lobby', targetX: 8, targetY: 5, targetFacing: 'down', label: 'Corridor -> 1F Main Atrium', triggerOnStep: true },
      { id: 'exit_cs_1', x: 10, y: 13, targetMap: 'academy_plaza', targetX: 6, targetY: 19, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_cs_2', x: 11, y: 13, targetMap: 'academy_plaza', targetX: 7, targetY: 19, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 11. CAMPUS CLOTHING BOUTIQUE (22 x 15)
 * ============================================================================ */
export function buildBoutiqueMap(): GameMap {
  const W = 22;
  const H = 15;
  const g = fillGrid(W, H, 'boutique_tile');
  addInteriorShell(g, W, H, [5, 16]);
  paintRect(g, 6, 5, 10, 5, 'carpet_purple');
  paintRect(g, 17, 9, 3, 4, 'floor_marble');
  paintRect(g, 17, 8, 2, 1, 'wall_partition');
  g[13][10] = 'door_mat';
  g[13][11] = 'door_mat';

  return {
    id: 'clothing_boutique_interior',
    name: 'Academy Wardrobe Boutique',
    subtitle: 'Dorm Jackets, Accessories, Vanity Mirrors & Fitting Suite',
    isInterior: true,
    parallaxTheme: 'interior_warm',
    width: W,
    height: H,
    ambientSky: '#3b0764',
    tiles: g,
    defaultSpawn: { x: 10, y: 12, facing: 'up' },
    structures: [],
    props: [
      { id: 'bt_man1', kind: 'boutique_mannequin', x: 6, y: 5, solid: true, interactId: 'prop_boutique_wardrobe' },
      { id: 'bt_man2', kind: 'boutique_mannequin', x: 15, y: 5, solid: true, interactId: 'prop_boutique_wardrobe' },
      { id: 'bt_rack1', kind: 'clothing_rack', x: 4, y: 8, solid: true, interactId: 'prop_boutique_wardrobe' },
      { id: 'bt_rack2', kind: 'clothing_rack', x: 14, y: 8, solid: true, interactId: 'prop_boutique_wardrobe' },
      { id: 'bt_reg', kind: 'cash_register', x: 10, y: 4, solid: true, interactId: 'prop_boutique_wardrobe' },
      { id: 'bt_ward', kind: 'wardrobe', x: 2, y: 4, solid: true },
      { id: 'bt_dres', kind: 'dresser', x: 3, y: 12, solid: true },
      { id: 'bt_van', kind: 'vanity_mirror', x: 19, y: 9, solid: true, interactId: 'prop_vanity_mirror' },
      { id: 'bt_sofa', kind: 'sofa_cream', x: 18, y: 12, solid: true },
      { id: 'bt_palm', kind: 'potted_palm', x: 19, y: 4, solid: true },
    ],
    warps: [
      { id: 'exit_bt_1', x: 10, y: 13, targetMap: 'academy_plaza', targetX: 6, targetY: 10, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_bt_2', x: 11, y: 13, targetMap: 'academy_plaza', targetX: 7, targetY: 10, targetFacing: 'down', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 12. ROOM 201 — GRAND SOLID VISION DUEL ARENA (30 x 22)
 * ============================================================================ */
export function buildDuelArenaMap(): GameMap {
  const W = 30;
  const H = 22;
  const g = fillGrid(W, H, 'floor_marble_dark');
  addInteriorShell(g, W, H, [6, 12, 18, 23]);

  paintRect(g, 7, 6, 16, 10, 'arena_floor');
  paintRect(g, 7, 11, 16, 1, 'arena_line');
  paintRect(g, 2, 6, 3, 10, 'stadium_step');
  paintRect(g, 25, 6, 3, 10, 'stadium_step');
  paintRect(g, 2, 16, 4, 4, 'floor_locker');
  paintRect(g, 24, 16, 4, 4, 'floor_locker');
  g[3][14] = 'door_mat';
  g[3][15] = 'door_mat';
  g[4][4] = 'door_mat';
  g[4][25] = 'door_mat';
  g[11][1] = 'door_mat';
  g[20][14] = 'door_mat';
  g[20][15] = 'door_mat';

  return {
    id: 'duel_arena_interior',
    name: 'Room 201 — Main Duel Arena',
    subtitle: '2F Stadium Floor · Solid Vision Ring, VIP Mezzanine & 2F Concourse Skybridge',
    isInterior: true,
    buildingId: 'main_academy',
    floorNumber: 2,
    parallaxTheme: 'stadium_lights',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 14, y: 18, facing: 'up' },
    structures: [],
    props: [
      { id: 'da_st_w', kind: 'stair_up', x: 4, y: 4, solid: false },
      { id: 'da_st_e', kind: 'stair_up', x: 25, y: 4, solid: false },
      { id: 'da_holo1', kind: 'holo_projector', x: 7, y: 11, solid: true },
      { id: 'da_holo2', kind: 'holo_projector', x: 22, y: 11, solid: true },
      { id: 'da_term', kind: 'duel_terminal', x: 11, y: 4, solid: true, interactId: 'prop_tournament_circuit' },
      { id: 'da_spec', kind: 'info_kiosk', x: 18, y: 4, solid: true, interactId: 'prop_spectator_terminal' },
      { id: 'da_tr1', kind: 'trophy_case', x: 6, y: 18, solid: true },
      { id: 'da_tr2', kind: 'trophy_case', x: 23, y: 18, solid: true },
      { id: 'da_lock_w', kind: 'locker_bank', x: 2, y: 17, solid: true, interactId: 'prop_arena_lockers' },
      { id: 'da_lock_e', kind: 'locker_bank', x: 26, y: 17, solid: true, interactId: 'prop_arena_lockers' },
      { id: 'da_cool', kind: 'water_cooler', x: 4, y: 19, solid: true, interactId: 'prop_water_cooler' },
      { id: 'da_dtbl', kind: 'duel_table', x: 25, y: 19, solid: true },
    ],
    warps: [
      { id: 'da_to_2f', x: 1, y: 11, targetMap: 'academy_floor_2', targetX: 15, targetY: 5, targetFacing: 'down', label: 'Skybridge -> 2F Concourse', triggerOnStep: true },
      { id: 'exit_da_1', x: 14, y: 20, targetMap: 'academy_plaza', targetX: 8, targetY: 30, targetFacing: 'down', triggerOnStep: true },
      { id: 'exit_da_2', x: 15, y: 20, targetMap: 'academy_plaza', targetX: 9, targetY: 30, targetFacing: 'down', triggerOnStep: true },
      { id: 'da_to_mez_w', x: 4, y: 4, targetMap: 'duel_arena_mezzanine', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Climb West Stair -> VIP Mezzanine', triggerOnStep: true },
      { id: 'da_to_mez_e', x: 25, y: 4, targetMap: 'duel_arena_mezzanine', targetX: 25, targetY: 6, targetFacing: 'down', label: 'Climb East Stair -> VIP Mezzanine', triggerOnStep: true },
      { id: 'da_to_championship_1', x: 14, y: 3, targetMap: 'championship_stadium', targetX: 13, targetY: 19, targetFacing: 'up', label: 'Grand Summit Tunnel -> Global Championship Stadium', triggerOnStep: true },
      { id: 'da_to_championship_2', x: 15, y: 3, targetMap: 'championship_stadium', targetX: 14, targetY: 19, targetFacing: 'up', label: 'Grand Summit Tunnel -> Global Championship Stadium', triggerOnStep: true },
    ],
  };
}

/* ============================================================================
 * 13. DUEL ARENA — VIP MEZZANINE & PROJECTOR CATWALK (30 x 18)
 * ============================================================================ */
export function buildDuelArenaMezzanineMap(): GameMap {
  const W = 30;
  const H = 18;
  const g = fillGrid(W, H, 'floor_steel_grate');
  addInteriorShell(g, W, H, [5, 11, 18, 24]);

  paintRect(g, 3, 4, 24, 5, 'floor_marble_dark');
  paintRect(g, 6, 9, 18, 5, 'stadium_step');
  g[4][4] = 'door_mat';
  g[4][25] = 'door_mat';

  return {
    id: 'duel_arena_mezzanine',
    name: 'Grand Duel Arena — VIP Mezzanine',
    subtitle: 'VIP Spectator Lounge, Broadcast Booth & Hologram Scaffolding',
    isInterior: true,
    buildingId: 'duel_arena_hall',
    floorNumber: 2,
    parallaxTheme: 'stadium_lights',
    width: W,
    height: H,
    ambientSky: '#0f172a',
    tiles: g,
    defaultSpawn: { x: 15, y: 7, facing: 'down' },
    structures: [],
    props: [
      { id: 'dam_st_w', kind: 'stair_down', x: 4, y: 4, solid: false },
      { id: 'dam_st_e', kind: 'stair_down', x: 25, y: 4, solid: false },
      { id: 'dam_scaf', kind: 'scaffolding_prop', x: 15, y: 12, solid: true, interactId: 'prop_arena_rigging' },
      { id: 'dam_lad', kind: 'ladder_prop', x: 18, y: 12, solid: true },
      { id: 'dam_sp1', kind: 'stadium_spotlight', x: 9, y: 6, solid: true },
      { id: 'dam_sp2', kind: 'stadium_spotlight', x: 20, y: 6, solid: true },
      { id: 'dam_sofa_w', kind: 'sofa_red', x: 6, y: 4, solid: true },
      { id: 'dam_sofa_e', kind: 'sofa_blue', x: 21, y: 4, solid: true },
      { id: 'dam_holo', kind: 'holo_table', x: 12, y: 5, solid: true, interactId: 'prop_spectator_terminal' },
      { id: 'dam_rail1', kind: 'balcony_railing', x: 8, y: 14, solid: true },
      { id: 'dam_rail2', kind: 'balcony_railing', x: 15, y: 14, solid: true },
      { id: 'dam_rail3', kind: 'balcony_railing', x: 21, y: 14, solid: true },
      { id: 'dam_spec', kind: 'info_kiosk', x: 16, y: 4, solid: true, interactId: 'prop_spectator_terminal' },
    ],
    warps: [
      { id: 'dam_to_1f_w', x: 4, y: 4, targetMap: 'duel_arena_interior', targetX: 4, targetY: 6, targetFacing: 'down', label: 'Stairway -> 1F Stadium Floor', triggerOnStep: true },
      { id: 'dam_to_1f_e', x: 25, y: 4, targetMap: 'duel_arena_interior', targetX: 25, targetY: 6, targetFacing: 'down', label: 'Stairway -> 1F Stadium Floor', triggerOnStep: true },
    ],
  };
}
