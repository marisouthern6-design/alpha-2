/**
 * Data-Driven Multi-Floor Building & Vertical Traversal Registry
 * Authentic Yu-Gi-Oh! GX Canonical Hierarchy & Standard Floor-Prefix Numbering:
 *  - Slifer Red: 1 Ground Floor (101–106) + Optional Basement (B01) = 7 Total Rooms
 *  - Ra Yellow: 3 Floors (101–102, 201–210, 301–310) = 22 Total Rooms
 *  - Obelisk Boys: 5 Floors (101–103, 201–205, 301–312, 401–412, 501–512) = 44 Total Rooms
 *  - Obelisk Girls: 4 Floors (101–103, 201–210, 301–310, 401–410) = 33 Total Rooms
 *  - Main Academy: Sub-Level (B01–B02) + 5 Floors (101–104, 201–204, 301–306, 401–406, 501–504) = 26 Total Rooms
 *  - Abandoned Dorm (Secluded Forest Landmark): 2 Dilapidated Floors (101–104, 201–204) + Sealed Basement (B01) = 9 Total Rooms
 */

import type { Direction, MapId } from '../types/game';

export type TraversalKind =
  | 'stairs'
  | 'spiral_stair'
  | 'elevator'
  | 'escalator'
  | 'ladder'
  | 'scaffolding'
  | 'bridge'
  | 'doorway'
  | 'trapdoor';

export interface BuildingRoomMeta {
  roomId: string;
  roomNumber: string;
  mapId: MapId;
  name: string;
  occupantNote: string;
  uniqueTheme: string;
}

export interface BuildingConnectionMeta {
  id: string;
  kind: TraversalKind;
  fromMap: MapId;
  toMap: MapId;
  label: string;
}

export interface BuildingFloorMeta {
  floorId: string;
  floorNumber: number;
  floorName: string;
  shortLabel: string;
  mapId: MapId;
  elevatorStop?: {
    x: number;
    y: number;
    facing: Direction;
  };
  rooms: BuildingRoomMeta[];
}

export interface BuildingDefinition {
  buildingId: string;
  name: string;
  districtMapId: MapId;
  architecturalStyle: string;
  hasElevator: boolean;
  floors: BuildingFloorMeta[];
  connections: BuildingConnectionMeta[];
  activities: string[];
}

function makeSuiteRooms(
  prefix: number,
  startNum: number,
  endNum: number,
  floorMapId: MapId,
  overrides: Record<number, Partial<BuildingRoomMeta>> = {},
  defaultLabel = 'Student Quarters',
  defaultOccupant = 'Assigned Resident',
  defaultTheme = 'Furnished dormitory suite with bed, study desk, locker, and balcony view'
): BuildingRoomMeta[] {
  const out: BuildingRoomMeta[] = [];
  for (let n = startNum; n <= endNum; n++) {
    const numStr = `${prefix}${String(n).padStart(2, '0')}`;
    const ov = overrides[n] ?? {};
    out.push({
      roomId: ov.roomId ?? `room_${floorMapId}_${numStr}`,
      roomNumber: numStr,
      mapId: ov.mapId ?? floorMapId,
      name: ov.name ?? `Room ${numStr} · ${defaultLabel}`,
      occupantNote: ov.occupantNote ?? defaultOccupant,
      uniqueTheme: ov.uniqueTheme ?? defaultTheme,
    });
  }
  return out;
}

export const BUILDING_REGISTRY: Record<string, BuildingDefinition> = {
  main_academy: {
    buildingId: 'main_academy',
    name: 'Main Academy Citadel',
    districtMapId: 'academy_plaza',
    architecturalStyle: 'KaibaCorp Sandstone Twin-Spire & Sapphire Dome (Sub-Level + 5 Floors)',
    hasElevator: true,
    floors: [
      {
        floorId: 'main_academy_b1',
        floorNumber: -1,
        floorName: 'Sub-Level · Underground Passage & Spirit Gate Chamber',
        shortLabel: 'B1–B2 Sub-Level',
        mapId: 'academy_basement_b1',
        elevatorStop: { x: 20, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'academy_b01_passage',
            roomNumber: 'B01',
            mapId: 'academy_basement_b1',
            name: 'Room B01 · Underground Passageway',
            occupantNote: 'Restricted Sub-Citadel Access',
            uniqueTheme: 'Subterranean stone maintenance corridor and ancient drainage conduits beneath Main Academy',
          },
          {
            roomId: 'academy_b02_spirit_gate',
            roomNumber: 'B02',
            mapId: 'academy_basement_b2',
            name: 'Room B02 · Shadow Duel & Spirit Gate Chamber',
            occupantNote: 'Sacred Beast Seal / Spirit Gate',
            uniqueTheme: 'Ceremonial Shadow Duel ring and Seven Stars Spirit Gate vault',
          },
        ],
      },
      {
        floorId: 'main_academy_1f',
        floorNumber: 1,
        floorName: '1F · Main Entrance Atrium, Card Shop & Cafeteria',
        shortLabel: '1F Atrium',
        mapId: 'academy_lobby',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'academy_101_atrium',
            roomNumber: '101',
            mapId: 'academy_lobby',
            name: 'Room 101 · Main Entrance Atrium',
            occupantNote: 'Admissions Staff & Student Body',
            uniqueTheme: 'Ceremonial GX foyer, bronze Founder statue, escalators, and Campus Directory kiosk',
          },
          {
            roomId: 'academy_102_card_shop',
            roomNumber: '102',
            mapId: 'card_shop_interior',
            name: "Room 102 · Dorothy's Card Shop",
            occupantNote: 'Dorothy (Shopkeeper)',
            uniqueTheme: 'Booster pack showcases, Golden Eggwich specials, singles counter, and playtest deck table',
          },
          {
            roomId: 'academy_103_cafeteria',
            roomNumber: '103',
            mapId: 'academy_cafeteria',
            name: 'Room 103 · Main Cafeteria',
            occupantNote: 'Chef Sadie, Tom & Hungry Duelists',
            uniqueTheme: 'Open steam-line kitchen, Golden Eggwich racks, and long student dining booths',
          },
          {
            roomId: 'academy_104_courtyard_hall',
            roomNumber: '104',
            mapId: 'academy_lobby',
            name: 'Room 104 · Courtyard Access Hall',
            occupantNote: 'Open Campus Promenade',
            uniqueTheme: 'Sunlit south promenade connecting the Main Atrium directly out onto Central Academy Plaza',
          },
        ],
      },
      {
        floorId: 'main_academy_2f',
        floorNumber: 2,
        floorName: '2F · Duel Arena Concourse, Locker Wing & Infirmary',
        shortLabel: '2F Arena & Clinic',
        mapId: 'academy_floor_2',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'academy_201_duel_arena',
            roomNumber: '201',
            mapId: 'duel_arena_interior',
            name: 'Room 201 · Main Duel Arena / Stadium Floor',
            occupantNote: 'Arena Coordinator & Ranked Challengers',
            uniqueTheme: 'Solid Vision Hologram battle stage with dual spectator tiers and VIP mezzanine catwalk',
          },
          {
            roomId: 'academy_202_locker_prep',
            roomNumber: '202',
            mapId: 'academy_floor_2',
            name: 'Room 202 · Duelist Prep / Locker Room',
            occupantNote: 'Tournament Competitors',
            uniqueTheme: 'Private deck-tuning lockers, holographic tactical console, and hydration station',
          },
          {
            roomId: 'academy_203_infirmary',
            roomNumber: '203',
            mapId: 'academy_infirmary',
            name: 'Room 203 · Academy Infirmary',
            occupantNote: 'Nurse Kenji & Recovering Duelists',
            uniqueTheme: 'Four recovery beds, medical supply cabinets, washroom alcove, and eastern skywalk link',
          },
          {
            roomId: 'academy_204_nurses_office',
            roomNumber: '204',
            mapId: 'academy_floor_2',
            name: "Room 204 · Nurse Fontaine's Office",
            occupantNote: 'Nurse / Coach Fontaine',
            uniqueTheme: 'Private medical consultation bay, duelist health charts, and tonic pantry',
          },
        ],
      },
      {
        floorId: 'main_academy_3f',
        floorNumber: 3,
        floorName: '3F · Classrooms 301–304, Grand Library & Duel Disk Lab',
        shortLabel: '3F Classrooms',
        mapId: 'academy_floor_3',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'academy_301_classroom',
            roomNumber: '301',
            mapId: 'academy_classroom',
            name: "Room 301 · Classroom 301 (Dr. Crowler's Lecture Hall)",
            occupantNote: 'Dr. Vellian Crowler & Exam Candidates',
            uniqueTheme: 'Stepped amphitheater desks, practical exam podium, and tactical blackboard',
          },
          {
            roomId: 'academy_302_banner_class',
            roomNumber: '302',
            mapId: 'academy_floor_3',
            name: "Room 302 · Classroom 302 (Prof. Banner's Alchemy)",
            occupantNote: 'Professor Lyman Banner & Pharaoh',
            uniqueTheme: 'Alchemical Circle charts, elemental chalkboard, and herbal tea shelf',
          },
          {
            roomId: 'academy_303_strategy_class',
            roomNumber: '303',
            mapId: 'academy_floor_3',
            name: 'Room 303 · Classroom 303 (Spell & Trap Seminar)',
            occupantNote: 'Duel Theory Instructors',
            uniqueTheme: 'Chain-resolution study carrels and Trap Card timing diagrams',
          },
          {
            roomId: 'academy_304_fusion_class',
            roomNumber: '304',
            mapId: 'academy_floor_3',
            name: 'Room 304 · Classroom 304 (Fusion & Summoning Lab)',
            occupantNote: 'Practical Dueling Faculty',
            uniqueTheme: 'Polymerization practice mats and mock duel podiums',
          },
          {
            roomId: 'academy_305_library',
            roomNumber: '305',
            mapId: 'academy_library',
            name: 'Room 305 · Main Library',
            occupantNote: 'Archivist Aria & Professor Linus',
            uniqueTheme: 'Two-tier oak archive stacks, quiet study carrels, and Ancient Duel lore vaults',
          },
          {
            roomId: 'academy_306_deck_lab',
            roomNumber: '306',
            mapId: 'academy_deck_lab',
            name: 'Room 306 · Computer / Duel Disk Lab',
            occupantNote: 'Bastion Misawa & KaibaCorp Lab Analysts',
            uniqueTheme: 'KaibaCorp Duel Disk calibration rigs, ratio holo-tables, and network terminals',
          },
        ],
      },
      {
        floorId: 'main_academy_4f',
        floorNumber: 4,
        floorName: '4F · Faculty Lounge, Offices & Duelist Research Lab',
        shortLabel: '4F Faculty',
        mapId: 'academy_floor_4',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'academy_401_faculty_lounge',
            roomNumber: '401',
            mapId: 'academy_faculty_lounge',
            name: 'Room 401 · Faculty Lounge',
            occupantNote: 'Dr. Crowler, Prof. Banner, Sartyr & Bonaparte',
            uniqueTheme: 'Curriculum chalkboard, alchemy teapot nook, pastry pantry, and strategy lounge',
          },
          {
            roomId: 'academy_402_crowler_office',
            roomNumber: '402',
            mapId: 'academy_crowler_office',
            name: "Room 402 · Dr. Crowler's Office",
            occupantNote: 'Dr. Vellian Crowler (Head of Faculty)',
            uniqueTheme: 'Ornate gold-trimmed velvet office, Ancient Gear Golem showcase, and disciplinary files',
          },
          {
            roomId: 'academy_403_banner_office',
            roomNumber: '403',
            mapId: 'academy_floor_4',
            name: "Room 403 · Professor Banner's Faculty Office",
            occupantNote: 'Professor Lyman Banner',
            uniqueTheme: 'Stacks of alchemical scrolls and Shadow Charm research notes',
          },
          {
            roomId: 'academy_404_sartyr_office',
            roomNumber: '404',
            mapId: 'academy_floor_4',
            name: 'Room 404 · Faculty Curriculum Office',
            occupantNote: 'Professor Sartyr / Vice-Principal Desk',
            uniqueTheme: 'Honor dorm grading ledgers and inter-dorm tournament rosters',
          },
          {
            roomId: 'academy_405_admissions_office',
            roomNumber: '405',
            mapId: 'academy_floor_4',
            name: 'Room 405 · Admissions & Records Office',
            occupantNote: 'Academy Registrar',
            uniqueTheme: 'Student exam archives, GPA records, and transfer dossiers',
          },
          {
            roomId: 'academy_406_research_lab',
            roomNumber: '406',
            mapId: 'academy_floor_4',
            name: 'Room 406 · Duelist Research Lab',
            occupantNote: 'Solid Vision Engineering Staff',
            uniqueTheme: 'Biometric Duel Disk diagnostics and Spirit Energy waveform monitors',
          },
        ],
      },
      {
        floorId: 'main_academy_5f',
        floorNumber: 5,
        floorName: "5F · Chancellor's Executive Wing & Observation Deck",
        shortLabel: '5F Executive',
        mapId: 'academy_floor_5',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'academy_501_reception',
            roomNumber: '501',
            mapId: 'academy_floor_5',
            name: "Room 501 · Chancellor's Reception Area",
            occupantNote: 'Executive Secretary & Senior Prefects',
            uniqueTheme: 'Marble executive foyer welcoming guests to the top floor of the Citadel',
          },
          {
            roomId: 'academy_502_sheppard_office',
            roomNumber: '502',
            mapId: 'academy_sheppard_office',
            name: "Room 502 · Chancellor Sheppard's Office",
            occupantNote: 'Chancellor Sheppard',
            uniqueTheme: 'Mahogany executive desk, Seven Stars crest carpet, and Sacred Beast vault shelves',
          },
          {
            roomId: 'academy_503_boardroom',
            roomNumber: '503',
            mapId: 'academy_floor_5',
            name: 'Room 503 · KaibaCorp Boardroom',
            occupantNote: 'Executive Council & KaibaCorp Liaisons',
            uniqueTheme: 'Long conference table with holographic tournament bracket projector',
          },
          {
            roomId: 'academy_504_observation_deck',
            roomNumber: '504',
            mapId: 'academy_rooftop',
            name: 'Room 504 · Observation Deck',
            occupantNote: 'Taichi & Zane Truesdale (Weekends)',
            uniqueTheme: 'Open-air Sapphire Dome terrace with 360-degree view of Duel Academy Island',
          },
        ],
      },
    ],
    connections: [
      { id: 'ma_st_1_b1', kind: 'stairs', fromMap: 'academy_lobby', toMap: 'academy_basement_b1', label: 'Service Stairs -> Sub-Level B01' },
      { id: 'ma_b1_b2', kind: 'doorway', fromMap: 'academy_basement_b1', toMap: 'academy_basement_b2', label: 'Seal Gate -> B02 Spirit Gate Chamber' },
      { id: 'ma_esc_1_2', kind: 'escalator', fromMap: 'academy_lobby', toMap: 'academy_floor_2', label: 'West Escalator -> 2F Concourse' },
      { id: 'ma_st_1_2', kind: 'stairs', fromMap: 'academy_lobby', toMap: 'academy_floor_2', label: 'Marble Staircase -> 2F Concourse' },
      { id: 'ma_esc_2_3', kind: 'escalator', fromMap: 'academy_floor_2', toMap: 'academy_floor_3', label: 'West Escalator -> 3F Classrooms' },
      { id: 'ma_st_2_3', kind: 'stairs', fromMap: 'academy_floor_2', toMap: 'academy_floor_3', label: 'Marble Staircase -> 3F Classrooms' },
      { id: 'ma_esc_3_4', kind: 'escalator', fromMap: 'academy_floor_3', toMap: 'academy_floor_4', label: 'West Escalator -> 4F Faculty Wing' },
      { id: 'ma_st_3_4', kind: 'stairs', fromMap: 'academy_floor_3', toMap: 'academy_floor_4', label: 'Marble Staircase -> 4F Faculty Wing' },
      { id: 'ma_st_4_5', kind: 'stairs', fromMap: 'academy_floor_4', toMap: 'academy_floor_5', label: 'Executive Staircase -> 5F Summit' },
      { id: 'ma_5_obs', kind: 'stairs', fromMap: 'academy_floor_5', toMap: 'academy_rooftop', label: 'Dome Door -> 5F Observation Deck (504)' },
      { id: 'ma_elev', kind: 'elevator', fromMap: 'academy_lobby', toMap: 'academy_floor_5', label: 'KaibaCorp Citadel Elevator (B1–5F)' },
    ],
    activities: ['Lectures & Exams (3F)', 'Card Shop (102) & Library (305)', 'Crowler & Sheppard Offices (4F–5F)', 'Sub-Level Spirit Gate (B1–B2)'],
  },

  duel_arena_hall: {
    buildingId: 'duel_arena_hall',
    name: 'Grand Solid Vision Duel Arena',
    districtMapId: 'academy_plaza',
    architecturalStyle: 'KaibaCorp Octagonal Solid Vision Stadium',
    hasElevator: false,
    floors: [
      {
        floorId: 'arena_1f',
        floorNumber: 1,
        floorName: '1F · Hologram Floor & Spectator Rings',
        shortLabel: '1F Arena',
        mapId: 'duel_arena_interior',
        rooms: [],
      },
      {
        floorId: 'arena_2f',
        floorNumber: 2,
        floorName: '2F · VIP Mezzanine & Projector Catwalk',
        shortLabel: '2F VIP Loft',
        mapId: 'duel_arena_mezzanine',
        rooms: [],
      },
    ],
    connections: [
      { id: 'arena_st_up', kind: 'stairs', fromMap: 'duel_arena_interior', toMap: 'duel_arena_mezzanine', label: 'Arena Stairway -> 2F Balcony' },
      { id: 'arena_ladder', kind: 'ladder', fromMap: 'duel_arena_mezzanine', toMap: 'duel_arena_mezzanine', label: 'Projector Scaffolding Ladder' },
    ],
    activities: ['Tournament Circuit', 'Rival Showdowns', 'Spectator Broadcast Booth'],
  },

  slifer_dorm: {
    buildingId: 'slifer_dorm',
    name: 'Slifer Red Dormitory',
    districtMapId: 'slifer_district',
    architecturalStyle: 'Single-Story Coastal Crimson Timber Lodge & Hidden Sub-Cellar',
    hasElevator: false,
    floors: [
      {
        floorId: 'slifer_b1',
        floorNumber: -1,
        floorName: 'Basement · Secret Luxury Bowling Chamber',
        shortLabel: 'B01 Secret Cellar',
        mapId: 'slifer_basement',
        rooms: [
          {
            roomId: 'slifer_b01_chazz_bowling',
            roomNumber: 'B01',
            mapId: 'slifer_basement',
            name: "Room B01 · Chazz Princeton's Secret Luxury Basement",
            occupantNote: 'Chazz Princeton (Hidden Retreat)',
            uniqueTheme: 'Polished private bowling lane, crystal bar, plush velvet lounge, and secret Ojama stash',
          },
        ],
      },
      {
        floorId: 'slifer_1f',
        floorNumber: 1,
        floorName: '1F · Ground Floor Commons & Student Rooms (101–106)',
        shortLabel: '1F Ground',
        mapId: 'slifer_dorm_interior',
        rooms: [
          {
            roomId: 'slifer_101_porch',
            roomNumber: '101',
            mapId: 'slifer_dorm_interior',
            name: 'Room 101 · Entry Porch',
            occupantNote: 'Front Veranda Welcome',
            uniqueTheme: 'Covered crimson timber porch opening out onto Slifer Red Ridge',
          },
          {
            roomId: 'slifer_102_dining',
            roomNumber: '102',
            mapId: 'slifer_dorm_interior',
            name: 'Room 102 · Dining / Common Room',
            occupantNote: 'Slifer Residents & Pharaoh the Cat',
            uniqueTheme: 'Hearth campfire, shared wooden mess tables, Golden Eggwich rack, and grand piano',
          },
          {
            roomId: 'slifer_bathhouse',
            roomNumber: '103',
            mapId: 'slifer_bathhouse',
            name: 'Room 103 · Kitchen / Bathhouse',
            occupantNote: 'Communal Stove & Soaking Tub',
            uniqueTheme: 'Communal stove & fridge paired with cedar soaking bath and washroom sinks',
          },
          {
            roomId: 'slifer_room_jaden',
            roomNumber: '104',
            mapId: 'slifer_room_jaden',
            name: "Room 104 · Jaden Yuki & Syrus Truesdale's Room",
            occupantNote: 'Jaden Yuki & Syrus Truesdale',
            uniqueTheme: 'Elemental HERO poster & Kuriboh charm paired with Syrus’s Vehicroid workbench & twin bunks',
          },
          {
            roomId: 'slifer_room_chumley',
            roomNumber: '105',
            mapId: 'slifer_room_chumley',
            name: "Room 105 · Chumley Huffington's Room",
            occupantNote: 'Chumley Huffington',
            uniqueTheme: 'Koala sketchbook desk, grilled-cheese hotplate, and oversized timber bunk',
          },
          {
            roomId: 'student_dorm_room',
            roomNumber: '106',
            mapId: 'student_dorm_room',
            name: 'Room 106 · Spare Bunk Room (Your Suite)',
            occupantNote: 'Player Customizable Quarters',
            uniqueTheme: 'Customizable rug, duel poster, trophy shelf, desk lamp, and save/rest bunk',
          },
        ],
      },
    ],
    connections: [
      { id: 'slifer_trap_b01', kind: 'trapdoor', fromMap: 'slifer_dorm_interior', toMap: 'slifer_basement', label: "Cellar Trapdoor -> B01 Chazz's Secret Basement" },
    ],
    activities: ['Rest & Save (106)', 'Customize Room', 'Visit Jaden & Syrus (104)', 'Discover Secret Bowling Basement (B01)'],
  },

  ra_dorm: {
    buildingId: 'ra_dorm',
    name: 'Ra Yellow Dormitory',
    districtMapId: 'ra_district',
    architecturalStyle: 'Sunlit Sandstone & Gold Honor Villa (3 Floors)',
    hasElevator: true,
    floors: [
      {
        floorId: 'ra_1f',
        floorNumber: 1,
        floorName: '1F · Main Lobby/Lounge & Cafeteria/Dining Hall (101–102)',
        shortLabel: '1F Lobby',
        mapId: 'ra_dorm_interior',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'ra_101_lobby',
            roomNumber: '101',
            mapId: 'ra_dorm_interior',
            name: 'Room 101 · Main Lobby / Lounge',
            occupantNote: 'Ra Yellow Honors & Visitors',
            uniqueTheme: 'Golden crest grand foyer, reading sofas, grand piano, and honor trophy showcase',
          },
          {
            roomId: 'ra_102_dining',
            roomNumber: '102',
            mapId: 'ra_dorm_interior',
            name: 'Room 102 · Cafeteria / Dining Hall',
            occupantNote: 'Prof. Sartyr & Honor Residents',
            uniqueTheme: 'Simmering Golden Curry counters, mess tables, and sunlit tea pantry',
          },
        ],
      },
      {
        floorId: 'ra_2f',
        floorNumber: 2,
        floorName: '2F · Student Rooms 201–210 (Bastion Misawa in 201)',
        shortLabel: '2F Suites',
        mapId: 'ra_dorm_f2',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          2,
          1,
          10,
          'ra_dorm_f2',
          {
            1: {
              roomId: 'ra_room_bastion',
              mapId: 'ra_room_bastion',
              name: "Room 201 · Bastion Misawa's Suite",
              occupantNote: 'Bastion Misawa',
              uniqueTheme: 'Six-attribute chalkboards, indexed elemental deck vaults, and hydrology texts',
            },
            2: {
              roomId: 'ra_player_suite',
              mapId: 'ra_player_suite',
              name: 'Room 202 · Ra Yellow Personal Honor Suite',
              occupantNote: 'Assigned Player Suite (Ra Yellow)',
              uniqueTheme: 'Customizable honor rug, study desk, wardrobe, card case, and rest bunk',
            },
            3: { mapId: 'ra_suite_203' },
            4: { mapId: 'ra_suite_204' },
            5: { mapId: 'ra_suite_205' },
            6: { mapId: 'ra_suite_206' },
            7: { mapId: 'ra_suite_207' },
            8: { mapId: 'ra_suite_208' },
            9: { mapId: 'ra_suite_209' },
            10: { mapId: 'ra_suite_210' },
          },
          'Ra Yellow Student Room',
          'Ra Yellow Scholar'
        ),
      },
      {
        floorId: 'ra_3f',
        floorNumber: 3,
        floorName: '3F · Student Rooms 301–310 (Top Floor)',
        shortLabel: '3F Top Wing',
        mapId: 'ra_dorm_f3',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          3,
          1,
          10,
          'ra_dorm_f3',
          {
            1: {
              roomId: 'ra_room_sartyr',
              mapId: 'ra_room_sartyr',
              name: "Room 301 · Dorm Head Sartyr's Quarters",
              occupantNote: 'Professor Sartyr (Dorm Head)',
              uniqueTheme: 'Simmering golden curry cauldron, spice racks, and Don Zaloog honor shrine',
            },
            2: {
              roomId: 'ra_room_honors',
              mapId: 'ra_room_honors',
              name: 'Room 302 · Ra Yellow Senior Honors Suite',
              occupantNote: 'Ra Honor Duelists & Hassleberry',
              uniqueTheme: 'Sandstone study carrels, duel chess corner, wardrobe alcove, and washroom',
            },
            3: { mapId: 'ra_suite_303' },
            4: { mapId: 'ra_suite_304' },
            5: { mapId: 'ra_suite_305' },
            6: { mapId: 'ra_suite_306' },
            7: { mapId: 'ra_suite_307' },
            8: { mapId: 'ra_suite_308' },
            9: { mapId: 'ra_suite_309' },
            10: { mapId: 'ra_suite_310' },
          },
          'Ra Yellow Student Room',
          'Ra Yellow Upperclassman'
        ),
      },
    ],
    connections: [
      { id: 'ra_elev', kind: 'elevator', fromMap: 'ra_dorm_interior', toMap: 'ra_dorm_f3', label: 'Ra Yellow Honor Elevator (1F–3F)' },
      { id: 'ra_st_1_2', kind: 'stairs', fromMap: 'ra_dorm_interior', toMap: 'ra_dorm_f2', label: 'Stairs -> 2F Student Rooms (201–210)' },
      { id: 'ra_st_2_3', kind: 'stairs', fromMap: 'ra_dorm_f2', toMap: 'ra_dorm_f3', label: 'Stairs -> 3F Top Floor (301–310)' },
    ],
    activities: ['Lobby & Curry Dining Hall (1F)', "Bastion's 6-Deck Study (201)", "Sartyr's Quarters (301) & Honors Wing (302–310)"],
  },

  obelisk_dorm_boys: {
    buildingId: 'obelisk_dorm_boys',
    name: "Obelisk Blue Boys' Chateau",
    districtMapId: 'obelisk_district',
    architecturalStyle: 'French Aristocrat Sapphire Chateau & Penthouse Spire (5 Floors)',
    hasElevator: true,
    floors: [
      {
        floorId: 'ob_boys_1f',
        floorNumber: 1,
        floorName: '1F · Grand Lobby, Banquet Hall & Indoor Lounge (101–103)',
        shortLabel: '1F Lobby',
        mapId: 'obelisk_dorm_boys_interior',
        elevatorStop: { x: 25, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'ob_boys_101_lobby',
            roomNumber: '101',
            mapId: 'obelisk_dorm_boys_interior',
            name: 'Room 101 · Grand Lobby',
            occupantNote: 'Obelisk Blue Elite Students',
            uniqueTheme: 'Polished sapphire-and-gold marble atrium beneath twin Obelisk crests',
          },
          {
            roomId: 'ob_boys_102_banquet',
            roomNumber: '102',
            mapId: 'obelisk_dorm_boys_interior',
            name: 'Room 102 · Banquet Dining Hall',
            occupantNote: 'Aristocrat Dining Staff & Residents',
            uniqueTheme: 'Long banquet tables, crystal candelabra, and chef pantry corner',
          },
          {
            roomId: 'obelisk_boys_lounge',
            roomNumber: '103',
            mapId: 'obelisk_boys_lounge',
            name: 'Room 103 · Indoor Lounge / Rec Room',
            occupantNote: 'Obelisk Boys & Attendant',
            uniqueTheme: 'Velvet sofa lounge, grand piano, duel tables, mahogany lockers, and spa bath',
          },
        ],
      },
      {
        floorId: 'ob_boys_2f',
        floorNumber: 2,
        floorName: '2F · Private Duel Rooms (201–203), Study Lounge (204) & Dorm Head Office (205)',
        shortLabel: '2F Duel & Office',
        mapId: 'obelisk_boys_f2',
        elevatorStop: { x: 25, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'ob_boys_201_duel1',
            roomNumber: '201',
            mapId: 'obelisk_boys_f2',
            name: 'Room 201 · Private Duel Room I',
            occupantNote: 'Obelisk Duelists',
            uniqueTheme: 'Solid Vision holo practice bay with sapphire duel mat',
          },
          {
            roomId: 'ob_boys_202_duel2',
            roomNumber: '202',
            mapId: 'obelisk_boys_f2',
            name: 'Room 202 · Private Duel Room II',
            occupantNote: 'Obelisk Duelists',
            uniqueTheme: 'Holographic duel table and spectator seating bay',
          },
          {
            roomId: 'ob_boys_203_duel3',
            roomNumber: '203',
            mapId: 'obelisk_boys_f2',
            name: 'Room 203 · Private Duel Room III',
            occupantNote: 'Honors Challengers',
            uniqueTheme: 'High-stakes training enclosure with tactical terminal',
          },
          {
            roomId: 'ob_boys_204_study',
            roomNumber: '204',
            mapId: 'obelisk_boys_f2',
            name: 'Room 204 · Study Lounge',
            occupantNote: 'Obelisk Honor Scholars',
            uniqueTheme: 'Mahogany bookshelves, chess table, and quiet reading carrels',
          },
          {
            roomId: 'ob_boys_205_head_office',
            roomNumber: '205',
            mapId: 'obelisk_boys_f2',
            name: 'Room 205 · Dorm Head Office',
            occupantNote: 'Obelisk Boys Dorm Head / Senior Prefect',
            uniqueTheme: 'Executive desk, roster archive, and Obelisk crest banner',
          },
        ],
      },
      {
        floorId: 'ob_boys_3f',
        floorNumber: 3,
        floorName: '3F · Private Luxury Suites (301–312)',
        shortLabel: '3F Suites',
        mapId: 'obelisk_boys_f3',
        elevatorStop: { x: 25, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          3,
          1,
          12,
          'obelisk_boys_f3',
          {
            1: {
              roomId: 'obelisk_room_chazz',
              mapId: 'obelisk_room_chazz',
              name: "Room 301 · Chazz Princeton's Luxury Suite",
              occupantNote: 'Chazz Princeton',
              uniqueTheme: 'Gold-trim carpet, Armed Dragon banner, and concealed Ojama spirits',
            },
            2: {
              roomId: 'obelisk_boys_player_suite',
              mapId: 'obelisk_boys_player_suite',
              name: 'Suite 302 · Obelisk Chateau Personal Quarters',
              occupantNote: 'Assigned Player Suite (Obelisk Boys)',
              uniqueTheme: 'Customizable marble suite, duel desk, wardrobe, card case, and rest bunk',
            },
            3: { mapId: 'obelisk_boys_suite_303' },
            4: { mapId: 'obelisk_boys_suite_304' },
            5: { mapId: 'obelisk_boys_suite_305' },
            6: { mapId: 'obelisk_boys_suite_306' },
            7: { mapId: 'obelisk_boys_suite_307' },
            8: { mapId: 'obelisk_boys_suite_308' },
            9: { mapId: 'obelisk_boys_suite_309' },
            10: { mapId: 'obelisk_boys_suite_310' },
            11: { mapId: 'obelisk_boys_suite_311' },
            12: { mapId: 'obelisk_boys_suite_312' },
          },
          'Private Luxury Suite',
          'Obelisk Blue Senior'
        ),
      },
      {
        floorId: 'ob_boys_4f',
        floorNumber: 4,
        floorName: '4F · Private Luxury Suites (401–412 · Atticus Rhodes in 401)',
        shortLabel: '4F Elite Wing',
        mapId: 'obelisk_boys_f4',
        elevatorStop: { x: 25, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          4,
          1,
          12,
          'obelisk_boys_f4',
          {
            1: {
              roomId: 'obelisk_room_atticus',
              mapId: 'obelisk_room_atticus',
              name: "Room 401 · Atticus Rhodes's Suite",
              occupantNote: 'Atticus Rhodes',
              uniqueTheme: 'Red-Eyes Black Dragon showcase, acoustic lounge corner, and crescent keepsakes',
            },
            2: { mapId: 'obelisk_boys_suite_402' },
            3: { mapId: 'obelisk_boys_suite_403' },
            4: { mapId: 'obelisk_boys_suite_404' },
            5: { mapId: 'obelisk_boys_suite_405' },
            6: { mapId: 'obelisk_boys_suite_406' },
            7: { mapId: 'obelisk_boys_suite_407' },
            8: { mapId: 'obelisk_boys_suite_408' },
            9: { mapId: 'obelisk_boys_suite_409' },
            10: { mapId: 'obelisk_boys_suite_410' },
            11: { mapId: 'obelisk_boys_suite_411' },
            12: { mapId: 'obelisk_boys_suite_412' },
          },
          'Private Luxury Suite',
          'Obelisk Blue Elite'
        ),
      },
      {
        floorId: 'ob_boys_5f',
        floorNumber: 5,
        floorName: '5F · Penthouse / Elite Suites (501–512 · Zane Truesdale in 501)',
        shortLabel: '5F Penthouse',
        mapId: 'obelisk_boys_f5',
        elevatorStop: { x: 25, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          5,
          1,
          12,
          'obelisk_boys_f5',
          {
            1: {
              roomId: 'obelisk_room_zane',
              mapId: 'obelisk_room_zane',
              name: "Room 501 · Zane Truesdale's Penthouse Suite",
              occupantNote: 'Zane "Kaiser" Truesdale',
              uniqueTheme: 'Steel-blue sanctuary, Cyber Dragon display pedestal, and lagoon vista terrace',
            },
            2: { mapId: 'obelisk_boys_suite_502' },
            3: { mapId: 'obelisk_boys_suite_503' },
            4: { mapId: 'obelisk_boys_suite_504' },
            5: { mapId: 'obelisk_boys_suite_505' },
            6: { mapId: 'obelisk_boys_suite_506' },
            7: { mapId: 'obelisk_boys_suite_507' },
            8: { mapId: 'obelisk_boys_suite_508' },
            9: { mapId: 'obelisk_boys_suite_509' },
            10: { mapId: 'obelisk_boys_suite_510' },
            11: { mapId: 'obelisk_boys_suite_511' },
            12: { mapId: 'obelisk_boys_suite_512' },
          },
          'Penthouse / Elite Suite',
          'Obelisk Top Elite'
        ),
      },
    ],
    connections: [
      { id: 'obb_elev', kind: 'elevator', fromMap: 'obelisk_dorm_boys_interior', toMap: 'obelisk_boys_f5', label: 'Chateau Elevator (1F–5F)' },
      { id: 'obb_st_1_2', kind: 'stairs', fromMap: 'obelisk_dorm_boys_interior', toMap: 'obelisk_boys_f2', label: 'Marble Stair -> 2F Duel & Office Wing' },
      { id: 'obb_st_2_3', kind: 'stairs', fromMap: 'obelisk_boys_f2', toMap: 'obelisk_boys_f3', label: 'Grand Stair -> 3F Luxury Suites' },
      { id: 'obb_st_3_4', kind: 'stairs', fromMap: 'obelisk_boys_f3', toMap: 'obelisk_boys_f4', label: 'Grand Stair -> 4F Elite Wing' },
      { id: 'obb_st_4_5', kind: 'stairs', fromMap: 'obelisk_boys_f4', toMap: 'obelisk_boys_f5', label: 'Penthouse Stair -> 5F Elite Suites' },
    ],
    activities: ['Chateau Banquet & Rec Room (1F)', 'Private Duel Rooms (2F)', "Atticus's Suite (401)", "Zane's Penthouse (501)"],
  },

  obelisk_dorm_girls: {
    buildingId: 'obelisk_dorm_girls',
    name: "Obelisk Blue Girls' Rose Villa",
    districtMapId: 'obelisk_district',
    architecturalStyle: 'Coastal White-and-Sapphire Peninsula Villa (4 Floors)',
    hasElevator: true,
    floors: [
      {
        floorId: 'ob_girls_1f',
        floorNumber: 1,
        floorName: '1F · Grand Entrance Hall, Resort Dining & Courtyard Lounge (101–103)',
        shortLabel: '1F Entrance',
        mapId: 'obelisk_dorm_girls_interior',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: [
          {
            roomId: 'ob_girls_101_entrance',
            roomNumber: '101',
            mapId: 'obelisk_dorm_girls_interior',
            name: 'Room 101 · Grand Entrance Hall',
            occupantNote: 'Obelisk Blue Residents & Guests',
            uniqueTheme: 'Marble rose conservatory foyer, grand piano, and spiral stair atrium',
          },
          {
            roomId: 'ob_girls_102_dining',
            roomNumber: '102',
            mapId: 'obelisk_dorm_girls_interior',
            name: 'Room 102 · Resort Dining Room',
            occupantNote: 'Rose Villa Culinary Staff & Students',
            uniqueTheme: 'Seaside porcelain dining tables and afternoon pastry bar',
          },
          {
            roomId: 'obelisk_girls_salon',
            roomNumber: '103',
            mapId: 'obelisk_girls_salon',
            name: 'Room 103 · Courtyard Lounge',
            occupantNote: 'Alexis Rhodes, Jasmine & Mindy',
            uniqueTheme: 'Crystal vanity mirrors, boutique dressers, rose tea nook, and spa alcove',
          },
        ],
      },
      {
        floorId: 'ob_girls_2f',
        floorNumber: 2,
        floorName: '2F · Private Suites (201–210)',
        shortLabel: '2F Suites',
        mapId: 'obelisk_girls_f2',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          2,
          1,
          10,
          'obelisk_girls_f2',
          {
            1: {
              roomId: 'obelisk_girls_player_suite',
              mapId: 'obelisk_girls_player_suite',
              name: 'Suite 201 · Rose Villa Personal Suite',
              occupantNote: 'Assigned Player Suite (Obelisk Girls)',
              uniqueTheme: 'Customizable Rose Villa carpet, vanity alcove, duel desk, card case, and rest bunk',
            },
            2: { mapId: 'obelisk_girls_suite_202' },
            3: { mapId: 'obelisk_girls_suite_203' },
            4: { mapId: 'obelisk_girls_suite_204' },
            5: { mapId: 'obelisk_girls_suite_205' },
            6: { mapId: 'obelisk_girls_suite_206' },
            7: { mapId: 'obelisk_girls_suite_207' },
            8: { mapId: 'obelisk_girls_suite_208' },
            9: { mapId: 'obelisk_girls_suite_209' },
            10: { mapId: 'obelisk_girls_suite_210' },
          },
          'Private Suite',
          'Obelisk Blue Resident'
        ),
      },
      {
        floorId: 'ob_girls_3f',
        floorNumber: 3,
        floorName: '3F · Private Suites (301–310 · Jasmine in 301 & Mindy in 302)',
        shortLabel: '3F Suites',
        mapId: 'obelisk_girls_f3',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          3,
          1,
          10,
          'obelisk_girls_f3',
          {
            1: {
              roomId: 'obelisk_room_jasmine',
              mapId: 'obelisk_room_jasmine',
              name: "Room 301 · Jasmine's Suite",
              occupantNote: 'Jasmine',
              uniqueTheme: 'Sapphire vanity alcove, boutique garment racks, and rose tea table',
            },
            2: {
              roomId: 'obelisk_room_mindy',
              mapId: 'obelisk_room_mindy',
              name: "Room 302 · Mindy's Suite",
              occupantNote: 'Mindy',
              uniqueTheme: 'Gilded vanity table, campus fashion archive, and ocean view parlor',
            },
            3: { mapId: 'obelisk_girls_suite_303' },
            4: { mapId: 'obelisk_girls_suite_304' },
            5: { mapId: 'obelisk_girls_suite_305' },
            6: { mapId: 'obelisk_girls_suite_306' },
            7: { mapId: 'obelisk_girls_suite_307' },
            8: { mapId: 'obelisk_girls_suite_308' },
            9: { mapId: 'obelisk_girls_suite_309' },
            10: { mapId: 'obelisk_girls_suite_310' },
          },
          'Private Suite',
          'Obelisk Blue Resident'
        ),
      },
      {
        floorId: 'ob_girls_4f',
        floorNumber: 4,
        floorName: '4F · Top-Floor Suites (401–410 · Alexis Rhodes in 401)',
        shortLabel: '4F Penthouse',
        mapId: 'obelisk_girls_f4',
        elevatorStop: { x: 24, y: 5, facing: 'down' },
        rooms: makeSuiteRooms(
          4,
          1,
          10,
          'obelisk_girls_f4',
          {
            1: {
              roomId: 'obelisk_room_alexis',
              mapId: 'obelisk_room_alexis',
              name: "Room 401 · Alexis Rhodes's Top-Floor Suite",
              occupantNote: 'Alexis Rhodes',
              uniqueTheme: 'Sky-blue canopy suite, Cyber Angel & Cyber Blader showcase, and lagoon horizon deck',
            },
            2: { mapId: 'obelisk_girls_suite_402' },
            3: { mapId: 'obelisk_girls_suite_403' },
            4: { mapId: 'obelisk_girls_suite_404' },
            5: { mapId: 'obelisk_girls_suite_405' },
            6: { mapId: 'obelisk_girls_suite_406' },
            7: { mapId: 'obelisk_girls_suite_407' },
            8: { mapId: 'obelisk_girls_suite_408' },
            9: { mapId: 'obelisk_girls_suite_409' },
            10: { mapId: 'obelisk_girls_suite_410' },
          },
          'Top-Floor Suite',
          'Obelisk Senior Elite'
        ),
      },
    ],
    connections: [
      { id: 'obg_elev', kind: 'elevator', fromMap: 'obelisk_dorm_girls_interior', toMap: 'obelisk_girls_f4', label: 'Rose Villa Elevator (1F–4F)' },
      { id: 'obg_sp_1_2', kind: 'spiral_stair', fromMap: 'obelisk_dorm_girls_interior', toMap: 'obelisk_girls_f2', label: 'Spiral Staircase -> 2F Suites' },
      { id: 'obg_sp_2_3', kind: 'spiral_stair', fromMap: 'obelisk_girls_f2', toMap: 'obelisk_girls_f3', label: 'Spiral Staircase -> 3F (Jasmine & Mindy)' },
      { id: 'obg_sp_3_4', kind: 'spiral_stair', fromMap: 'obelisk_girls_f3', toMap: 'obelisk_girls_f4', label: 'Spiral Staircase -> 4F (Alexis Rhodes)' },
    ],
    activities: ['Resort Dining & Courtyard Lounge (1F)', 'Jasmine (301) & Mindy (302)', "Alexis Rhodes's Suite (401)"],
  },

  harbor_warehouse: {
    buildingId: 'harbor_warehouse',
    name: 'KaibaCorp Harbor Depot',
    districtMapId: 'academy_harbor',
    architecturalStyle: 'Steel Freight Depot with Upper Inspection Catwalk',
    hasElevator: false,
    floors: [
      {
        floorId: 'hw_1f',
        floorNumber: 1,
        floorName: '1F · Cargo Floor & Secret Vault Access',
        shortLabel: '1F Depot',
        mapId: 'harbor_warehouse_interior',
        rooms: [],
      },
    ],
    connections: [
      { id: 'hw_ladder', kind: 'ladder', fromMap: 'harbor_warehouse_interior', toMap: 'harbor_warehouse_interior', label: 'Inspection Catwalk Ladder' },
      { id: 'hw_trap', kind: 'trapdoor', fromMap: 'harbor_warehouse_interior', toMap: 'underground_vault', label: 'Sub-Pier Vault Stairs' },
    ],
    activities: ['Cargo Inspection', 'Underground Black Market Access'],
  },

  abandoned_dorm: {
    buildingId: 'abandoned_dorm',
    name: 'Old Obelisk Blue (Abandoned Dorm)',
    districtMapId: 'abandoned_grounds',
    architecturalStyle: 'Secluded Forest Landmark · 2 Dilapidated Floors & Sealed Basement',
    hasElevator: false,
    floors: [
      {
        floorId: 'ab_b1',
        floorNumber: -1,
        floorName: 'Basement · Sealed Basement (B01)',
        shortLabel: 'B01 Sealed',
        mapId: 'abandoned_dorm_b1',
        rooms: [
          {
            roomId: 'ab_b01_sealed',
            roomNumber: 'B01',
            mapId: 'abandoned_dorm_b1',
            name: 'Room B01 · Sealed Basement',
            occupantNote: 'Locked Shadow Seal & Undercroft Access',
            uniqueTheme: 'Cold stone vault sealed with rusted chains and hidden passage to the Undercroft Colosseum',
          },
        ],
      },
      {
        floorId: 'ab_1f',
        floorNumber: 1,
        floorName: '1F · Dilapidated Ground Floor (Rooms 101–104)',
        shortLabel: '1F Ruin',
        mapId: 'abandoned_dorm_interior',
        rooms: makeSuiteRooms(
          1,
          1,
          4,
          'abandoned_dorm_interior',
          {
            1: { name: 'Room 101 · Ruined Foyer', occupantNote: 'Nightshroud Presence' },
            2: { name: 'Room 102 · Collapsed Study', occupantNote: 'Abandoned Records' },
            3: { name: 'Room 103 · Dusty Parlor', occupantNote: 'Torn Velvet Lounges' },
            4: { name: 'Room 104 · Cracked Archive', occupantNote: 'Shadow Chest' },
          },
          'Dilapidated Wing',
          'Unoccupied Ruin'
        ),
      },
      {
        floorId: 'ab_2f',
        floorNumber: 2,
        floorName: '2F · Dilapidated Upper Floor (Rooms 201–204)',
        shortLabel: '2F Ruin',
        mapId: 'abandoned_dorm_f2',
        rooms: makeSuiteRooms(
          2,
          1,
          4,
          'abandoned_dorm_f2',
          {
            1: { name: 'Room 201 · Sealed Prefect Chamber', occupantNote: 'Missing Student Clues' },
            2: { name: 'Room 202 · Torn Banner Hall', occupantNote: 'Faded Obelisk Crests' },
            3: { name: 'Room 203 · Collapsed Balcony Wing', occupantNote: 'Overgrown Ivy' },
            4: { name: 'Room 204 · Attic Storage', occupantNote: 'Forgotten Duel Gear' },
          },
          'Dilapidated Upper Room',
          'Unoccupied Ruin'
        ),
      },
    ],
    connections: [
      { id: 'ab_st_1_2', kind: 'stairs', fromMap: 'abandoned_dorm_interior', toMap: 'abandoned_dorm_f2', label: 'Creaking Stairs -> 2F (Rooms 201–204)' },
      { id: 'ab_trap_b01', kind: 'trapdoor', fromMap: 'abandoned_dorm_interior', toMap: 'abandoned_dorm_b1', label: 'Floorboard Trapdoor -> Sealed Basement (B01)' },
    ],
    activities: ['Shadow Rider Investigation', 'Search Rooms 101–204', 'Sealed Basement (B01)'],
  },

  abandoned_lab: {
    buildingId: 'abandoned_lab',
    name: 'KaibaCorp Abandoned Research Wing',
    districtMapId: 'abandoned_grounds',
    architecturalStyle: 'Subterranean Bio-Lab Bunker (Levels B2–B3)',
    hasElevator: true,
    floors: [
      {
        floorId: 'ab_lab_b2',
        floorNumber: -2,
        floorName: 'B2 · Sub-Lab F1 (Solid Vision Archive)',
        shortLabel: 'B2 Sub-Lab',
        mapId: 'abandoned_lab_f1',
        elevatorStop: { x: 18, y: 5, facing: 'down' },
        rooms: [],
      },
      {
        floorId: 'ab_lab_b3',
        floorNumber: -3,
        floorName: 'B3 · Prototype Reactor Vault',
        shortLabel: 'B3 Vault',
        mapId: 'abandoned_lab_vault',
        elevatorStop: { x: 18, y: 5, facing: 'down' },
        rooms: [],
      },
    ],
    connections: [
      { id: 'ab_lab_elev', kind: 'elevator', fromMap: 'abandoned_lab_f1', toMap: 'abandoned_lab_vault', label: 'Bio-Lab Freight Elevator (B2–B3)' },
    ],
    activities: ['Cipher Security Console', 'Director Voss Vault'],
  },

  meridian_hq: {
    buildingId: 'meridian_hq',
    name: 'Meridian Syndicate Fortress',
    districtMapId: 'coastal_settlement',
    architecturalStyle: 'Brutalist Hologram Steel Bastion (3 Floors)',
    hasElevator: true,
    floors: [
      {
        floorId: 'm_f1',
        floorNumber: 1,
        floorName: '1F · Security Atrium',
        shortLabel: '1F Gate',
        mapId: 'meridian_hq_f1',
        elevatorStop: { x: 18, y: 5, facing: 'down' },
        rooms: [],
      },
      {
        floorId: 'm_f2',
        floorNumber: 2,
        floorName: '2F · Research Command Deck',
        shortLabel: '2F Command',
        mapId: 'meridian_hq_f2',
        elevatorStop: { x: 18, y: 5, facing: 'down' },
        rooms: [],
      },
      {
        floorId: 'm_core',
        floorNumber: 3,
        floorName: '3F · Reactor Core Chamber',
        shortLabel: '3F Core',
        mapId: 'meridian_hq_core',
        elevatorStop: { x: 18, y: 5, facing: 'down' },
        rooms: [],
      },
    ],
    connections: [
      { id: 'm_elev', kind: 'elevator', fromMap: 'meridian_hq_f1', toMap: 'meridian_hq_core', label: 'Meridian Security Elevator (1F–3F)' },
    ],
    activities: ['Final Syndicate Confrontation'],
  },
};

export interface MapFloorLookup {
  building: BuildingDefinition;
  floor: BuildingFloorMeta;
  room?: BuildingRoomMeta;
}

const MAP_FLOOR_INDEX: Partial<Record<MapId, MapFloorLookup>> = (() => {
  const index: Partial<Record<MapId, MapFloorLookup>> = {};
  for (const building of Object.values(BUILDING_REGISTRY)) {
    for (const floor of building.floors) {
      index[floor.mapId] = { building, floor };
      for (const room of floor.rooms) {
        if (!index[room.mapId]) {
          index[room.mapId] = { building, floor, room };
        }
      }
    }
  }
  return index;
})();

export function getBuildingLocationMeta(mapId: MapId): MapFloorLookup | null {
  return MAP_FLOOR_INDEX[mapId] ?? null;
}

export function getElevatorBuilding(buildingId: string): BuildingDefinition | null {
  return BUILDING_REGISTRY[buildingId] ?? null;
}

export function getTotalRegistryRoomCount(): number {
  let count = 0;
  for (const b of Object.values(BUILDING_REGISTRY)) {
    for (const f of b.floors) {
      count += f.rooms.length;
    }
  }
  return count;
}
