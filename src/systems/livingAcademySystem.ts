/**
 * Phase 9 Part A: Living Duel Academy Systems
 * - Personal Dorm Bedroom Assignment across Slifer 106 / Ra 202 / Obelisk Boys 302 / Obelisk Girls 201
 * - School-Wide Reputation Tiers & Capped History
 * - Per-Faculty Approval, Capped Curfew Leniency (No Infinite Immunity) & Shop Discounts
 * - 10 PM – 05:59 AM Curfew Enforcement & Supervising Night Patrols (Every Occupied Dorm Floor + Main Academy 1F-5F)
 * - Competitive School Rankings, Player & NPC-Initiated Challenges (0 Decline Penalty) & Dorm-Standing Exams
 * - Campus Event Schedule & Real Engine NPC-vs-NPC Exhibition Generator
 */

import { getActiveSchoolEvent } from '../data/academyData';
import { CARD_BY_PASSCODE, getDeckForNpc } from '../data/tcgCards';
import {
  advancePhase,
  createDuel,
  passResponseWindow,
  resolvePendingChoice,
  runOpponentTurn,
  type DuelState,
} from '../engine/duelEngine';
import {
  createInitialFacultyApprovalMap,
  createInitialLivingAcademyState,
  deriveInitialRankTierId,
  resolveAssignedBedroomMeta,
} from './saveSystem';
import type {
  CurfewState,
  Direction,
  DormId,
  FacultyApprovalId,
  FacultyApprovalLogEntry,
  Gender,
  LivingAcademyState,
  MapId,
  NpcDefinition,
  NpcRankChallengeOffer,
  SaveData,
  SchoolRankTierId,
  SchoolReputationLogEntry,
} from '../types/game';

/* ==================== 1. ASSIGNED PERSONAL DORM SUITE ==================== */

export const PERSONAL_SUITE_MAP_IDS = new Set<MapId>([
  'student_dorm_room',
  'ra_player_suite',
  'obelisk_boys_player_suite',
  'obelisk_girls_player_suite',
]);

export function getPlayerDormBedroom(save: SaveData): {
  mapId: MapId;
  roomNumber: string;
  dorm: DormId;
  label: string;
  wingNote: string;
  warpSpawn: { x: number; y: number; facing: Direction };
} {
  const dorm = save.player.dorm;
  const gender: Gender = save.player.appearance?.gender === 'female' ? 'female' : 'male';
  const meta = resolveAssignedBedroomMeta(dorm, gender);
  const resolvedMap = save.dormState?.assignedBedroomMapId ?? meta.mapId;
  const resolvedRoom = save.dormState?.assignedBedroomNumber ?? meta.roomNumber;

  if (resolvedMap === 'ra_player_suite') {
    return {
      mapId: 'ra_player_suite',
      roomNumber: resolvedRoom || 'Room 202',
      dorm: 'ra',
      label: 'Ra Yellow Villa — Room 202',
      wingNote: 'Ra Yellow 2F Student Wing (Next to Bastion Misawa in Room 201)',
      warpSpawn: { x: 8, y: 11, facing: 'up' },
    };
  }
  if (resolvedMap === 'obelisk_boys_player_suite') {
    return {
      mapId: 'obelisk_boys_player_suite',
      roomNumber: resolvedRoom || 'Suite 302',
      dorm: 'obelisk',
      label: "Obelisk Boys' Chateau — Suite 302",
      wingNote: 'Obelisk Boys 3F Luxury Wing (Next to Chazz Princeton in Suite 301)',
      warpSpawn: { x: 8, y: 11, facing: 'up' },
    };
  }
  if (resolvedMap === 'obelisk_girls_player_suite') {
    return {
      mapId: 'obelisk_girls_player_suite',
      roomNumber: resolvedRoom || 'Suite 201',
      dorm: 'obelisk',
      label: "Obelisk Girls' Rose Villa — Suite 201",
      wingNote: "Obelisk Girls' 2F Private Wing",
      warpSpawn: { x: 8, y: 11, facing: 'up' },
    };
  }
  return {
    mapId: 'student_dorm_room',
    roomNumber: resolvedRoom || 'Room 106',
    dorm: dorm === 'unassigned' ? 'slifer' : dorm,
    label: 'Slifer Red Lodge — Room 106',
    wingNote: 'Slifer Red 1F Ground Floor (Next to Chumley in 105 & Jaden/Syrus in 104)',
    warpSpawn: { x: 8, y: 11, facing: 'up' },
  };
}

export function isPlayerPersonalSuite(save: SaveData, mapId: MapId): boolean {
  if (!PERSONAL_SUITE_MAP_IDS.has(mapId)) return false;
  return getPlayerDormBedroom(save).mapId === mapId;
}

export function assignPlayerDormAndBedroom(
  save: SaveData,
  targetDorm: Exclude<DormId, 'unassigned'>
): SaveData {
  const gender: Gender = save.player.appearance?.gender === 'female' ? 'female' : 'male';
  const bedroom = resolveAssignedBedroomMeta(targetDorm, gender);
  const existingDormState = save.dormState ?? {
    roomTheme:
      targetDorm === 'obelisk'
        ? 'obelisk_suite'
        : targetDorm === 'ra'
          ? 'ra_scholar'
          : 'slifer_cozy',
    poster: 'none',
    deskSetup: 'standard_desk',
    lamp: 'warm_lamp',
    unlockedThemes: ['slifer_cozy', 'ra_scholar', 'obelisk_suite'],
    unlockedPosters: ['none'],
    dormPoints: { slifer: 120, ra: 160, obelisk: 190 },
    dormActivitiesCompleted: 0,
    unlockedTrophies: [],
  };

  return {
    ...save,
    player: {
      ...save.player,
      dorm: targetDorm,
    },
    dormState: {
      ...existingDormState,
      assignedBedroomMapId: bedroom.mapId,
      assignedBedroomNumber: bedroom.roomNumber,
    },
    flags: {
      ...save.flags,
      assigned_dorm: targetDorm,
      assigned_bedroom: bedroom.mapId,
    },
  };
}

/* ==================== 2. STATE ENSURE HELPER ==================== */

export function ensureLivingAcademy(save: SaveData): LivingAcademyState {
  if (save.livingAcademy) return save.livingAcademy;
  return createInitialLivingAcademyState(
    save.academic?.enrolled ?? false,
    save.player?.reputation ?? 0,
    save.player?.dorm ?? 'unassigned',
    save.professorImpressions
  );
}

/* ==================== 3. SCHOOL-WIDE REPUTATION ==================== */

export interface SchoolReputationTier {
  id: string;
  title: string;
  minScore: number;
  badgeColor: string;
  summary: string;
}

export const SCHOOL_REPUTATION_TIERS: SchoolReputationTier[] = [
  {
    id: 'unknown_transfer',
    title: 'Unknown Transfer',
    minScore: 0,
    badgeColor: '#64748b',
    summary: 'Still making a first impression across Duel Academy Island.',
  },
  {
    id: 'noticed_duelist',
    title: 'Noticed Duelist',
    minScore: 25,
    badgeColor: '#0284c7',
    summary: 'Upperclassmen recognize your name in the Atrium and Cafeteria.',
  },
  {
    id: 'trusted_classmate',
    title: 'Trusted Classmate',
    minScore: 60,
    badgeColor: '#16a34a',
    summary: 'Students across all three dorms seek your advice and deck insight.',
  },
  {
    id: 'campus_standout',
    title: 'Campus Standout',
    minScore: 110,
    badgeColor: '#ca8a04',
    summary: 'Your matches draw arena crowds and feature in campus commentary.',
  },
  {
    id: 'academy_celebrity',
    title: 'Academy Standout Elite',
    minScore: 175,
    badgeColor: '#7c3aed',
    summary: 'Revered across Slifer, Ra, and Obelisk for composure and dueling skill.',
  },
  {
    id: 'island_legend',
    title: 'Island Icon',
    minScore: 260,
    badgeColor: '#dc2626',
    summary: 'A living benchmark of Duel Academy history alongside Zane and Jaden.',
  },
];

export function getSchoolReputationTier(score: number): SchoolReputationTier {
  let current = SCHOOL_REPUTATION_TIERS[0];
  for (const tier of SCHOOL_REPUTATION_TIERS) {
    if (score >= tier.minScore) current = tier;
  }
  return current;
}

export function adjustSchoolReputation(
  save: SaveData,
  delta: number,
  reason: string
): SaveData {
  if (!delta) return save;
  const la = ensureLivingAcademy(save);
  const nextScore = Math.max(0, Math.min(999, la.schoolReputation + Math.round(delta)));
  const entry: SchoolReputationLogEntry = {
    id: `rep_${save.academic.day}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    day: save.academic.day,
    delta: Math.round(delta),
    reason,
    totalAfter: nextScore,
  };
  return {
    ...save,
    player: {
      ...save.player,
      reputation: Math.max(0, (save.player.reputation ?? 0) + Math.round(delta)),
    },
    livingAcademy: {
      ...la,
      schoolReputation: nextScore,
      reputationHistory: [entry, ...la.reputationHistory].slice(0, 30),
    },
  };
}

export function getNpcReputationReaction(save: SaveData, npcName: string): string {
  const la = ensureLivingAcademy(save);
  const tier = getSchoolReputationTier(la.schoolReputation);
  if (la.schoolReputation >= 175) {
    return `${npcName}: "Everyone on campus talks about your duels now—even Obelisk seniors pay attention when ${save.player.name} steps onto a mat."`;
  }
  if (la.schoolReputation >= 110) {
    return `${npcName}: "You've become a real ${tier.title} around here. Classes and dorm halls both run brighter with you active."`;
  }
  if (la.schoolReputation >= 60) {
    return `${npcName}: "Word gets around fast in the Cafeteria—people trust you as a steady classmate."`;
  }
  return `${npcName}: "Keep showing up to classes, events, and campus matches—your school standing will climb quickly."`;
}

/* ==================== 4. FACULTY RELATIONSHIPS & APPROVAL ==================== */

export interface FacultyProfile {
  id: FacultyApprovalId;
  name: string;
  roleTitle: string;
  dormAffiliation: string;
  strictness: number; // 1..5
  perkNote: string;
}

export const FACULTY_PROFILES: FacultyProfile[] = [
  {
    id: 'crowler',
    name: 'Dr. Vellian Crowler',
    roleTitle: 'Head of Duelist Evaluations',
    dormAffiliation: 'Obelisk Advisor',
    strictness: 5,
    perkNote: 'Higher approval grants first-offense curfew warning leniency & Exam feedback.',
  },
  {
    id: 'sheppard',
    name: 'Chancellor Sheppard',
    roleTitle: 'Chancellor of Duel Academy',
    dormAffiliation: 'All Dorms',
    strictness: 2,
    perkNote: 'High standing unlocks warm executive mentoring & Dorm-Standing endorsement.',
  },
  {
    id: 'banner',
    name: 'Prof. Lyman Banner',
    roleTitle: 'Alchemy & Slifer Head',
    dormAffiliation: 'Slifer Advisor',
    strictness: 1,
    perkNote: 'Gentle curfew counsel & scholarly tips.',
  },
  {
    id: 'fontaine',
    name: 'Nurse Fontaine',
    roleTitle: 'Head Infirmary Officer',
    dormAffiliation: 'Clinic & 2F Hall',
    strictness: 3,
    perkNote: 'High approval boosts Card Shop/Boutique student care discounts & late-study empathy.',
  },
  {
    id: 'sartyr',
    name: 'Prof. Sartyr',
    roleTitle: 'Ra Yellow Dorm Head',
    dormAffiliation: 'Ra Villa',
    strictness: 2,
    perkNote: 'Ra Dorm privileges & extra culinary/shop kindness.',
  },
  {
    id: 'domino_proctor',
    name: 'Proctor Sartorius-Aide',
    roleTitle: 'Domino Admissions Proctor',
    dormAffiliation: 'Admissions',
    strictness: 4,
    perkNote: 'Tracks academic rigor from Day 1.',
  },
  {
    id: 'rulebook_scholar',
    name: 'Prof. Linus',
    roleTitle: 'Rules & Chain Timing Faculty',
    dormAffiliation: 'Library Wing',
    strictness: 3,
    perkNote: 'High approval assists with study tutoring.',
  },
  {
    id: 'librarian_aria',
    name: 'Librarian Aria',
    roleTitle: 'Head Archivist (Room 305)',
    dormAffiliation: 'Main Library',
    strictness: 2,
    perkNote: 'Quiet-hours understanding in Main Academy 3F.',
  },
  {
    id: 'sanctuary_steward',
    name: 'Sanctuary Steward',
    roleTitle: 'Post-Game Island Custodian',
    dormAffiliation: 'Sanctuary',
    strictness: 1,
    perkNote: 'Respects honored graduates and duelists.',
  },
];

export function getFacultyApprovalTier(score: number): {
  label: string;
  color: string;
} {
  if (score >= 85) return { label: 'Trusted Honor Student', color: '#15803d' };
  if (score >= 68) return { label: 'Favorable Standing', color: '#0284c7' };
  if (score >= 45) return { label: 'Neutral Standing', color: '#ca8a04' };
  if (score >= 25) return { label: 'On Probation Watch', color: '#ea580c' };
  return { label: 'Disciplinary Scrutiny', color: '#dc2626' };
}

export function adjustFacultyApproval(
  save: SaveData,
  facultyId: FacultyApprovalId,
  delta: number,
  reason: string
): SaveData {
  if (!delta) return save;
  const la = ensureLivingAcademy(save);
  const baseMap = createInitialFacultyApprovalMap(save.professorImpressions);
  const current = la.facultyApproval?.[facultyId] ?? baseMap[facultyId] ?? 50;
  const nextVal = Math.max(0, Math.min(100, current + Math.round(delta)));
  const logEntry: FacultyApprovalLogEntry = {
    id: `fac_${facultyId}_${save.academic.day}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    facultyId,
    day: save.academic.day,
    delta: Math.round(delta),
    reason,
  };

  return {
    ...save,
    professorImpressions: {
      ...save.professorImpressions,
      [facultyId]: nextVal,
    },
    livingAcademy: {
      ...la,
      facultyApproval: {
        ...baseMap,
        ...la.facultyApproval,
        [facultyId]: nextVal,
      },
      facultyHistory: [logEntry, ...la.facultyHistory].slice(0, 30),
    },
  };
}

/** Strictly capped [0, 0.45] so even max approval NEVER grants infinite curfew immunity. */
export function getFacultyLeniencyChance(save: SaveData, facultyId: FacultyApprovalId): number {
  const la = ensureLivingAcademy(save);
  const score = la.facultyApproval?.[facultyId] ?? 50;
  if (score < 55) return 0;
  const raw = ((score - 50) / 50) * 0.45;
  return Math.max(0, Math.min(0.45, raw));
}

/** Combined faculty goodwill gives 0%..15% discount in Campus Card Shop & Boutique. */
export function getFacultyShopDiscount(save: SaveData): number {
  const la = ensureLivingAcademy(save);
  const avg =
    ((la.facultyApproval?.crowler ?? 45) +
      (la.facultyApproval?.sheppard ?? 55) +
      (la.facultyApproval?.fontaine ?? 55) +
      (la.facultyApproval?.sartyr ?? 50)) /
    4;
  if (avg < 60) return 0;
  return Math.min(0.15, Math.round(((avg - 60) / 40) * 15) / 100);
}

/* ==================== 5. 10 PM CURFEW & SUPERVISING NIGHT PATROLS ==================== */

export const CURFEW_START_MINUTE = 1320; // 22:00 (10:00 PM)
export const CURFEW_END_MINUTE = 360; // 06:00 AM

export function isCurfewActive(save: SaveData): boolean {
  if (!save.academic?.enrolled) return false;
  const min = ((Math.floor(save.academic.minuteOfDay ?? 495) % 1440) + 1440) % 1440;
  return min >= CURFEW_START_MINUTE || min < CURFEW_END_MINUTE;
}

export function isCurfewExempt(save: SaveData, mapId: MapId): {
  exempt: boolean;
  reason?: string;
} {
  if (!save.academic?.enrolled) {
    return { exempt: true, reason: 'Entrance applicant — dorm assignment pending.' };
  }
  if (isPlayerPersonalSuite(save, mapId)) {
    return { exempt: true, reason: 'Inside your assigned dormitory quarters.' };
  }
  const la = ensureLivingAcademy(save);
  if (
    la.curfew.hasNightPassUntilDay !== undefined &&
    la.curfew.hasNightPassUntilDay >= save.academic.day
  ) {
    return {
      exempt: true,
      reason: la.curfew.activePassReason ?? 'Authorized Faculty Night Research Pass active.',
    };
  }
  if (
    save.flags.curfew_night_pass ||
    save.flags.authorized_night_mission ||
    save.story?.activeCharacterEpisodeId
  ) {
    return { exempt: true, reason: 'Authorized story / campus mission pass.' };
  }
  const activeMission = save.story?.currentMissionId ?? '';
  if (
    activeMission.includes('shadow') ||
    activeMission.includes('abandoned') ||
    activeMission.includes('meridian') ||
    activeMission.includes('night')
  ) {
    return { exempt: true, reason: 'Active Shadow / Meridian emergency clearance.' };
  }
  return { exempt: false };
}

export interface CurfewPatrolConfig {
  id: string;
  facultyId: FacultyApprovalId;
  name: string;
  title: string;
  mapId: MapId;
  startX: number;
  startY: number;
  facing: Direction;
  patrol: Array<{ dir: Direction; steps: number; pauseMs: number }>;
  variant: NonNullable<NpcDefinition['appearance']['npcVariant']>;
  gender: Gender;
  topColor: string;
}

/**
 * Guaranteed obstacle-free corridor patrol routes covering:
 * - EVERY occupied Dormitory Interior / Floor (13 maps across Slifer, Ra, Obelisk Boys, Obelisk Girls)
 * - EVERY Main Academy Floor 1F–5F (5 maps)
 */
export const CURFEW_PATROL_ROUTES: CurfewPatrolConfig[] = [
  // Slifer Red Lodge (1F)
  {
    id: 'patrol_slifer_1f',
    facultyId: 'banner',
    name: 'Prof. Banner (Night Watch)',
    title: 'Slifer Curfew Monitor',
    mapId: 'slifer_dorm_interior',
    startX: 6,
    startY: 7,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 18, pauseMs: 1100 },
      { dir: 'left', steps: 18, pauseMs: 1100 },
    ],
    variant: 'banner',
    gender: 'male',
    topColor: '#b91c1c',
  },
  // Ra Yellow Villa (1F, 2F, 3F)
  {
    id: 'patrol_ra_1f',
    facultyId: 'sartyr',
    name: 'Prof. Sartyr (Night Watch)',
    title: 'Ra 1F Curfew Monitor',
    mapId: 'ra_dorm_interior',
    startX: 10,
    startY: 11,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 16, pauseMs: 1000 },
      { dir: 'left', steps: 16, pauseMs: 1000 },
    ],
    variant: 'sartyr',
    gender: 'male',
    topColor: '#ca8a04',
  },
  {
    id: 'patrol_ra_2f',
    facultyId: 'sartyr',
    name: 'Ra 2F Hall Supervisor',
    title: 'Ra 2F Night Patrol',
    mapId: 'ra_dorm_f2',
    startX: 6,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 950 },
      { dir: 'left', steps: 20, pauseMs: 950 },
    ],
    variant: 'student_yellow',
    gender: 'male',
    topColor: '#eab308',
  },
  {
    id: 'patrol_ra_3f',
    facultyId: 'sartyr',
    name: 'Ra 3F Top-Wing Monitor',
    title: 'Ra 3F Night Patrol',
    mapId: 'ra_dorm_f3',
    startX: 8,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 18, pauseMs: 950 },
      { dir: 'left', steps: 18, pauseMs: 950 },
    ],
    variant: 'sartyr',
    gender: 'male',
    topColor: '#ca8a04',
  },
  // Obelisk Boys' Chateau (1F..5F)
  {
    id: 'patrol_obb_1f',
    facultyId: 'crowler',
    name: 'Chateau Warden (1F)',
    title: 'Obelisk Boys 1F Patrol',
    mapId: 'obelisk_dorm_boys_interior',
    startX: 8,
    startY: 11,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 18, pauseMs: 950 },
      { dir: 'left', steps: 18, pauseMs: 950 },
    ],
    variant: 'student_blue',
    gender: 'male',
    topColor: '#1d4ed8',
  },
  {
    id: 'patrol_obb_2f',
    facultyId: 'crowler',
    name: 'Dr. Crowler (2F Inspection)',
    title: 'Obelisk 2F Night Watch',
    mapId: 'obelisk_boys_f2',
    startX: 6,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 900 },
      { dir: 'left', steps: 20, pauseMs: 900 },
    ],
    variant: 'crowler',
    gender: 'male',
    topColor: '#1e3a8a',
  },
  {
    id: 'patrol_obb_3f',
    facultyId: 'crowler',
    name: 'Obelisk 3F Night Prefect',
    title: 'Luxury Wing Patrol',
    mapId: 'obelisk_boys_f3',
    startX: 6,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 22, pauseMs: 900 },
      { dir: 'left', steps: 22, pauseMs: 900 },
    ],
    variant: 'student_blue',
    gender: 'male',
    topColor: '#1e40af',
  },
  {
    id: 'patrol_obb_4f',
    facultyId: 'crowler',
    name: 'Obelisk 4F Elite Monitor',
    title: 'Elite Wing Patrol',
    mapId: 'obelisk_boys_f4',
    startX: 8,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 950 },
      { dir: 'left', steps: 20, pauseMs: 950 },
    ],
    variant: 'student_blue',
    gender: 'male',
    topColor: '#1e3a8a',
  },
  {
    id: 'patrol_obb_5f',
    facultyId: 'crowler',
    name: 'Obelisk Penthouse Proctor',
    title: '5F Night Patrol',
    mapId: 'obelisk_boys_f5',
    startX: 6,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 22, pauseMs: 950 },
      { dir: 'left', steps: 22, pauseMs: 950 },
    ],
    variant: 'domino_proctor' as unknown as NonNullable<NpcDefinition['appearance']['npcVariant']>,
    gender: 'male',
    topColor: '#0f172a',
  },
  // Obelisk Girls' Rose Villa (1F..4F)
  {
    id: 'patrol_obg_1f',
    facultyId: 'fontaine',
    name: 'Rose Villa Matron (1F)',
    title: 'Obelisk Girls 1F Patrol',
    mapId: 'obelisk_dorm_girls_interior',
    startX: 8,
    startY: 10,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 18, pauseMs: 1000 },
      { dir: 'left', steps: 18, pauseMs: 1000 },
    ],
    variant: 'fontaine',
    gender: 'female',
    topColor: '#312e81',
  },
  {
    id: 'patrol_obg_2f',
    facultyId: 'fontaine',
    name: 'Nurse Fontaine (2F Round)',
    title: 'Rose Villa 2F Patrol',
    mapId: 'obelisk_girls_f2',
    startX: 6,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 950 },
      { dir: 'left', steps: 20, pauseMs: 950 },
    ],
    variant: 'fontaine',
    gender: 'female',
    topColor: '#4338ca',
  },
  {
    id: 'patrol_obg_3f',
    facultyId: 'fontaine',
    name: 'Rose Villa 3F Prefect',
    title: 'Rose Villa 3F Patrol',
    mapId: 'obelisk_girls_f3',
    startX: 8,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 18, pauseMs: 950 },
      { dir: 'left', steps: 18, pauseMs: 950 },
    ],
    variant: 'student_blue',
    gender: 'female',
    topColor: '#3730a3',
  },
  {
    id: 'patrol_obg_4f',
    facultyId: 'fontaine',
    name: 'Rose Villa 4F Monitor',
    title: 'Rose Villa 4F Patrol',
    mapId: 'obelisk_girls_f4',
    startX: 6,
    startY: 9,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 1000 },
      { dir: 'left', steps: 20, pauseMs: 1000 },
    ],
    variant: 'student_blue',
    gender: 'female',
    topColor: '#1e3a8a',
  },
  // Main Academy 1F – 5F
  {
    id: 'patrol_acad_1f',
    facultyId: 'crowler',
    name: 'Dr. Crowler (Atrium Patrol)',
    title: '1F Night Monitor',
    mapId: 'academy_lobby',
    startX: 10,
    startY: 7,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 16, pauseMs: 950 },
      { dir: 'left', steps: 16, pauseMs: 950 },
    ],
    variant: 'crowler',
    gender: 'male',
    topColor: '#1e3a8a',
  },
  {
    id: 'patrol_acad_2f',
    facultyId: 'fontaine',
    name: 'Nurse Fontaine (2F Hall)',
    title: '2F Night Monitor',
    mapId: 'academy_floor_2',
    startX: 6,
    startY: 8,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 950 },
      { dir: 'left', steps: 20, pauseMs: 950 },
    ],
    variant: 'fontaine',
    gender: 'female',
    topColor: '#0284c7',
  },
  {
    id: 'patrol_acad_3f',
    facultyId: 'librarian_aria',
    name: 'Librarian Aria (3F Round)',
    title: '3F Quiet-Hours Watch',
    mapId: 'academy_floor_3',
    startX: 6,
    startY: 8,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 22, pauseMs: 1000 },
      { dir: 'left', steps: 22, pauseMs: 1000 },
    ],
    variant: 'student_boutique',
    gender: 'female',
    topColor: '#4338ca',
  },
  {
    id: 'patrol_acad_4f',
    facultyId: 'rulebook_scholar',
    name: 'Prof. Linus (4F Faculty Watch)',
    title: '4F Night Monitor',
    mapId: 'academy_floor_4',
    startX: 6,
    startY: 8,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 22, pauseMs: 950 },
      { dir: 'left', steps: 22, pauseMs: 950 },
    ],
    variant: 'student_yellow',
    gender: 'male',
    topColor: '#1e293b',
  },
  {
    id: 'patrol_acad_5f',
    facultyId: 'sheppard',
    name: 'Chancellor Sheppard (5F Round)',
    title: '5F Night Monitor',
    mapId: 'academy_floor_5',
    startX: 6,
    startY: 7,
    facing: 'right',
    patrol: [
      { dir: 'right', steps: 20, pauseMs: 1050 },
      { dir: 'left', steps: 20, pauseMs: 1050 },
    ],
    variant: 'sheppard',
    gender: 'male',
    topColor: '#0f172a',
  },
];

export function getCurfewPatrolDefsForMap(
  mapId: MapId,
  save: SaveData
): Array<{
  cfg: CurfewPatrolConfig;
  npcDef: NpcDefinition;
}> {
  if (!isCurfewActive(save)) return [];
  return CURFEW_PATROL_ROUTES.filter((r) => r.mapId === mapId).map((cfg) => {
    const safeVariant: NpcDefinition['appearance']['npcVariant'] =
      cfg.variant === ('domino_proctor' as unknown) ? 'student_blue' : cfg.variant;
    const npcDef: NpcDefinition = {
      id: cfg.id,
      name: cfg.name,
      title: cfg.title,
      role: 'faculty',
      mapId: cfg.mapId,
      x: cfg.startX,
      y: cfg.startY,
      facing: cfg.facing,
      patrol: cfg.patrol,
      appearance: {
        gender: cfg.gender,
        hairColor: cfg.gender === 'female' ? '#312e81' : '#334155',
        skinTone: '#f3d2b3',
        eyeColor: '#1e3a8a',
        topColor: cfg.topColor,
        npcVariant: safeVariant,
      },
      getEntryNode: () => 'patrol_greet',
      dialogue: {
        patrol_greet: {
          id: 'patrol_greet',
          speaker: cfg.name,
          speakerRole: 'faculty',
          expression: 'determined',
          text: "It's past 10:00 PM curfew! Students without Night Pass clearance should head straight back to their dorm bedroom.",
        },
      },
    };
    return { cfg, npcDef };
  });
}

export type CurfewResolutionChoice = 'cooperate' | 'explain' | 'show_pass' | 'evade';

export function resolveCurfewEncounter(
  save: SaveData,
  facultyId: FacultyApprovalId,
  choice: CurfewResolutionChoice
): {
  next: SaveData;
  message: string;
  escaped: boolean;
  detained: boolean;
  warpTarget?: { mapId: MapId; x: number; y: number; facing: Direction };
} {
  const la = ensureLivingAcademy(save);
  const bedroom = getPlayerDormBedroom(save);
  const faculty = FACULTY_PROFILES.find((f) => f.id === facultyId) ?? FACULTY_PROFILES[0];
  const currentWarnings = la.curfew.warnings ?? 0;

  // Check explicit Night Pass first
  const hasPass =
    Boolean(save.flags.curfew_night_pass) ||
    Boolean(save.flags.authorized_night_mission) ||
    (la.curfew.hasNightPassUntilDay !== undefined && la.curfew.hasNightPassUntilDay >= save.academic.day);

  if (choice === 'show_pass') {
    if (hasPass) {
      const next = adjustFacultyApproval(save, facultyId, 2, 'Presented valid Night Pass on curfew patrol');
      return {
        next,
        escaped: true,
        detained: false,
        message: `${faculty.name} inspects your Night Research Pass and nods: "Carry on carefully, and return to ${bedroom.roomNumber} once your task is done."`,
      };
    }
    return resolveCurfewEncounter(save, facultyId, 'cooperate');
  }

  if (choice === 'explain') {
    const leniency = getFacultyLeniencyChance(save, facultyId);
    const seed = ((save.academic.day * 37 + (save.academic.minuteOfDay ?? 1320)) % 100) / 100;
    // Allow first-time grace warning or capped leniency roll (never infinite immunity: >=3 warnings always escorts)
    if (currentWarnings < 2 || seed < leniency) {
      let next: SaveData = {
        ...save,
        livingAcademy: {
          ...la,
          curfew: {
            ...la.curfew,
            warnings: currentWarnings + 1,
            lastWarningDay: save.academic.day,
          },
        },
      };
      next = adjustFacultyApproval(next, facultyId, -2, 'Late-night curfew warning issued');
      return {
        next,
        escaped: true,
        detained: false,
        message: `${faculty.name} lets you off with Warning #${currentWarnings + 1}: "Consider this faculty leniency (${Math.round(leniency * 100)}% cap)—head back to ${bedroom.label} before my next sweep."`,
      };
    }
    // Too many prior warnings -> escalates to escort/detention
    let next: SaveData = {
      ...save,
      livingAcademy: {
        ...la,
        curfew: {
          ...la.curfew,
          warnings: currentWarnings + 1,
          detentions: la.curfew.detentions + 1,
          lastWarningDay: save.academic.day,
        },
      },
    };
    next = adjustFacultyApproval(next, facultyId, -6, 'Repeated curfew violation after warnings');
    next = adjustSchoolReputation(next, -4, 'Curfew escort back to dormitory');
    return {
      next,
      escaped: false,
      detained: true,
      warpTarget: {
        mapId: bedroom.mapId,
        x: bedroom.warpSpawn.x,
        y: bedroom.warpSpawn.y,
        facing: bedroom.warpSpawn.facing,
      },
      message: `${faculty.name}: "You've exhausted tonight's warnings! You are being escorted straight back to ${bedroom.label}." (-6 ${faculty.name} approval, -4 School Rep)`,
    };
  }

  if (choice === 'evade') {
    const evasionSeed = (save.academic.day * 19 + la.curfew.successfulEvasions * 13 + (save.academic.minuteOfDay ?? 0)) % 10;
    const success = evasionSeed >= 4; // 60% nimble slip-away chance, 40% caught
    if (success) {
      let next: SaveData = {
        ...save,
        livingAcademy: {
          ...la,
          curfew: {
            ...la.curfew,
            successfulEvasions: la.curfew.successfulEvasions + 1,
          },
        },
      };
      return {
        next,
        escaped: true,
        detained: false,
        message: `You duck behind a corridor pillar just before ${faculty.name}'s flashlight sweeps past! Stay sharp!`,
      };
    }
    let next: SaveData = {
      ...save,
      livingAcademy: {
        ...la,
        curfew: {
          ...la.curfew,
          warnings: currentWarnings + 1,
          detentions: la.curfew.detentions + 1,
          lastWarningDay: save.academic.day,
        },
      },
    };
    next = adjustFacultyApproval(next, facultyId, -8, 'Attempted to evade night patrol');
    next = adjustSchoolReputation(next, -5, 'Caught slipping past curfew patrol');
    return {
      next,
      escaped: false,
      detained: true,
      warpTarget: {
        mapId: bedroom.mapId,
        x: bedroom.warpSpawn.x,
        y: bedroom.warpSpawn.y,
        facing: bedroom.warpSpawn.facing,
      },
      message: `${faculty.name} spots your sprint down the hall! "Detention slip filed—escorting you to ${bedroom.label} right now." (-8 Faculty Approval, -5 School Rep)`,
    };
  }

  // 'cooperate': polite escort back to personal bedroom, minimal penalty
  let next: SaveData = {
    ...save,
    livingAcademy: {
      ...la,
      curfew: {
        ...la.curfew,
        warnings: currentWarnings + 1,
        lastWarningDay: save.academic.day,
      },
    },
  };
  next = adjustFacultyApproval(next, facultyId, -1, 'Cooperated politely during curfew escort');
  return {
    next,
    escaped: false,
    detained: true,
    warpTarget: {
      mapId: bedroom.mapId,
      x: bedroom.warpSpawn.x,
      y: bedroom.warpSpawn.y,
      facing: bedroom.warpSpawn.facing,
    },
    message: `You nod politely and follow ${faculty.name} back to ${bedroom.label}. (-1 Faculty Approval, zero detention record)`,
  };
}

/* ==================== 6. COMPETITIVE SCHOOL RANKINGS & CHALLENGES ==================== */

export interface SchoolRankTierDef {
  id: SchoolRankTierId;
  title: string;
  minPoints: number;
  minWinsVsHigher: number;
  summary: string;
}

export const SCHOOL_RANK_TIERS: SchoolRankTierDef[] = [
  {
    id: 'applicant',
    title: 'Transfer Applicant',
    minPoints: 0,
    minWinsVsHigher: 0,
    summary: 'Complete the Entrance Exam to join the Campus Duel Ladder.',
  },
  {
    id: 'dorm_novice',
    title: 'Dorm Novice',
    minPoints: 100,
    minWinsVsHigher: 0,
    summary: 'Freshly ranked member of the Duel Academy ladder.',
  },
  {
    id: 'academy_regular',
    title: 'Academy Regular',
    minPoints: 220,
    minWinsVsHigher: 1,
    summary: 'Proven in campus challenges against classmate duelists.',
  },
  {
    id: 'campus_contender',
    title: 'Campus Contender',
    minPoints: 360,
    minWinsVsHigher: 2,
    summary: 'Top-half academy contender qualified for formal Dorm-Standing advancement.',
  },
  {
    id: 'honor_duelist',
    title: 'Honor Duelist',
    minPoints: 520,
    minWinsVsHigher: 3,
    summary: 'Respected specialist capable of challenging Dorm Queens and Rivals.',
  },
  {
    id: 'dorm_champion',
    title: 'Dorm Champion',
    minPoints: 700,
    minWinsVsHigher: 4,
    summary: 'Apex representative of your dormitory on the island circuit.',
  },
  {
    id: 'academy_kaiser',
    title: 'Academy Kaiser',
    minPoints: 900,
    minWinsVsHigher: 5,
    summary: 'The highest competitive school title at Duel Academy.',
  },
];

export interface RankLadderRival {
  npcId: string;
  name: string;
  rankTitle: string;
  tierRequired: SchoolRankTierId;
  rewardPoints: number;
  dormLabel: string;
}

export const RANK_LADDER_RIVALS: RankLadderRival[] = [
  { npcId: 'syrus', name: 'Syrus Truesdale', rankTitle: 'Slifer Challenger (#28)', tierRequired: 'dorm_novice', rewardPoints: 45, dormLabel: 'Slifer Red' },
  { npcId: 'slifer_sparring_1', name: 'Slifer Rival Leo', rankTitle: 'Slifer Bracket Guard (#22)', tierRequired: 'dorm_novice', rewardPoints: 50, dormLabel: 'Slifer Red' },
  { npcId: 'jaden', name: 'Jaden Yuki', rankTitle: 'Slifer Ace (#14)', tierRequired: 'academy_regular', rewardPoints: 75, dormLabel: 'Slifer Red' },
  { npcId: 'ra_tactics_duelist', name: 'Ra Tactician', rankTitle: 'Ra Yellow Seed (#12)', tierRequired: 'academy_regular', rewardPoints: 70, dormLabel: 'Ra Yellow' },
  { npcId: 'bastion', name: 'Bastion Misawa', rankTitle: 'Ra Honor Scholar (#7)', tierRequired: 'campus_contender', rewardPoints: 90, dormLabel: 'Ra Yellow' },
  { npcId: 'alexis', name: 'Alexis Rhodes', rankTitle: 'Obelisk Cyber Queen (#4)', tierRequired: 'honor_duelist', rewardPoints: 105, dormLabel: 'Obelisk Blue' },
  { npcId: 'chazz', name: 'Chazz Princeton', rankTitle: 'Obelisk Aristocrat (#3)', tierRequired: 'honor_duelist', rewardPoints: 110, dormLabel: 'Obelisk Blue' },
  { npcId: 'kaito', name: 'Kaito Vance', rankTitle: 'Regional Rival (#2)', tierRequired: 'dorm_champion', rewardPoints: 130, dormLabel: 'Visiting Pro' },
  { npcId: 'zane', name: 'Zane Truesdale', rankTitle: 'Kaiser of Duel Academy (#1)', tierRequired: 'dorm_champion', rewardPoints: 150, dormLabel: 'Obelisk Blue' },
];

export function getSchoolRankTier(save: SaveData): SchoolRankTierDef {
  const la = ensureLivingAcademy(save);
  const pts = la.ranking.rankPoints ?? 0;
  const winsHigher = la.ranking.winsAgainstHigherRank ?? 0;
  let best = SCHOOL_RANK_TIERS[0];
  for (const t of SCHOOL_RANK_TIERS) {
    if (t.id === 'applicant') continue;
    if (save.academic.enrolled && pts >= t.minPoints && winsHigher >= t.minWinsVsHigher) {
      best = t;
    }
  }
  return best;
}

export function canPlayerChallengeNpc(save: SaveData, npcId: string): {
  eligible: boolean;
  reason?: string;
} {
  if (!save.academic.enrolled) {
    return { eligible: false, reason: 'Pass the Entrance Exam before challenging campus ranks.' };
  }
  const la = ensureLivingAcademy(save);
  const lastDay = la.ranking.lastChallengeDayByNpc?.[npcId];
  if (lastDay !== undefined && save.academic.day - lastDay < 1) {
    return { eligible: false, reason: 'Already challenged today (resets tomorrow).' };
  }
  return { eligible: true };
}

export function getChallengeableRankRivals(save: SaveData): Array<{
  rival: RankLadderRival;
  eligible: boolean;
  defeated: boolean;
  reason?: string;
}> {
  const la = ensureLivingAcademy(save);
  return RANK_LADDER_RIVALS.map((rival) => {
    const check = canPlayerChallengeNpc(save, rival.npcId);
    return {
      rival,
      eligible: check.eligible,
      defeated: la.ranking.defeatedRankRivalIds.includes(rival.npcId),
      reason: check.reason,
    };
  });
}

export function resolveSchoolRankChallengeResult(
  save: SaveData,
  npcId: string,
  won: boolean,
  opponentName: string
): { next: SaveData; promotedTier?: SchoolRankTierDef; pointsDelta: number } {
  const la = ensureLivingAcademy(save);
  const rival = RANK_LADDER_RIVALS.find((r) => r.npcId === npcId);
  const prevTier = getSchoolRankTier(save);
  const delta = won ? (rival?.rewardPoints ?? 60) : 12;
  const nextPts = Math.max(0, la.ranking.rankPoints + delta);
  const nextWinsHigher = won
    ? la.ranking.winsAgainstHigherRank + 1
    : la.ranking.winsAgainstHigherRank;

  const updatedRanking = {
    ...la.ranking,
    rankPoints: nextPts,
    winsAgainstHigherRank: nextWinsHigher,
    challengesIssued: la.ranking.challengesIssued + 1,
    defeatedRankRivalIds: won
      ? Array.from(new Set([...la.ranking.defeatedRankRivalIds, npcId]))
      : la.ranking.defeatedRankRivalIds,
    lastChallengeDayByNpc: {
      ...la.ranking.lastChallengeDayByNpc,
      [npcId]: save.academic.day,
    },
    pendingNpcChallenge:
      la.ranking.pendingNpcChallenge?.challengerNpcId === npcId
        ? { ...la.ranking.pendingNpcChallenge, status: 'resolved' as const }
        : la.ranking.pendingNpcChallenge,
  };

  let next: SaveData = {
    ...save,
    livingAcademy: {
      ...la,
      ranking: updatedRanking,
    },
  };
  const newTier = getSchoolRankTier(next);
  next = {
    ...next,
    livingAcademy: {
      ...next.livingAcademy!,
      ranking: {
        ...next.livingAcademy!.ranking,
        tierId: newTier.id,
      },
    },
  };

  if (won) {
    next = adjustSchoolReputation(next, 6, `Ranked campus victory over ${opponentName}`);
  }
  const promotedTier = newTier.id !== prevTier.id ? newTier : undefined;
  return { next, promotedTier, pointsDelta: delta };
}

export function maybeGenerateNpcRankChallenge(save: SaveData): SaveData {
  if (!save.academic.enrolled) return save;
  const la = ensureLivingAcademy(save);
  if (la.ranking.pendingNpcChallenge?.status === 'pending') return save;
  // Offer at most one challenge per new day on campus days >= 2
  const idx = (save.academic.day + save.player.wins) % RANK_LADDER_RIVALS.length;
  const rival = RANK_LADDER_RIVALS[idx];
  if (la.ranking.pendingNpcChallenge?.offeredDay === save.academic.day) return save;

  const offer: NpcRankChallengeOffer = {
    id: `npc_chal_${save.academic.day}_${rival.npcId}`,
    challengerNpcId: rival.npcId,
    challengerName: rival.name,
    challengerRankTitle: rival.rankTitle,
    stakesLabel: `+${rival.rewardPoints} School Rank Pts · +6 School Rep (Zero penalty to decline)`,
    offeredDay: save.academic.day,
    status: 'pending',
  };

  return {
    ...save,
    livingAcademy: {
      ...la,
      ranking: {
        ...la.ranking,
        pendingNpcChallenge: offer,
      },
    },
  };
}

/** Explicit Accept/Decline handling — declining strictly incurs ZERO RP/Rep/Dorm penalty. */
export function respondToNpcRankChallenge(
  save: SaveData,
  accept: boolean
): { next: SaveData; acceptedOffer?: NpcRankChallengeOffer } {
  const la = ensureLivingAcademy(save);
  const offer = la.ranking.pendingNpcChallenge;
  if (!offer || offer.status !== 'pending') return { next: save };

  if (!accept) {
    return {
      next: {
        ...save,
        livingAcademy: {
          ...la,
          ranking: {
            ...la.ranking,
            challengesDeclined: la.ranking.challengesDeclined + 1,
            pendingNpcChallenge: { ...offer, status: 'declined' },
          },
        },
      },
    };
  }

  return {
    next: {
      ...save,
      livingAcademy: {
        ...la,
        ranking: {
          ...la.ranking,
          challengesAccepted: la.ranking.challengesAccepted + 1,
          pendingNpcChallenge: { ...offer, status: 'accepted' },
        },
      },
    },
    acceptedOffer: offer,
  };
}

/* ==================== 7. FORMAL DORM-STANDING EXAMINATIONS (CAN PROMOTE OR DEMOTE) ==================== */

export function canAttemptDormStandingExam(save: SaveData): {
  allowed: boolean;
  warningText: string;
} {
  if (!save.academic.enrolled) {
    return {
      allowed: false,
      warningText: 'Complete your initial Entrance Exam first before taking a Dorm-Standing Re-Evaluation.',
    };
  }
  const dorm = save.player.dorm;
  if (dorm === 'obelisk') {
    return {
      allowed: true,
      warningText:
        'WARNING: Formal Obelisk Defense Exam! Scoring below 65% or losing the practical evaluation will demote you to Ra Yellow and relocate your dorm suite.',
    };
  }
  if (dorm === 'ra') {
    return {
      allowed: true,
      warningText:
        'WARNING: Formal Ra Standing Exam! Score 85%+ with a Practical Win to promote to Obelisk Blue — scoring below 50% demotes to Slifer Red and relocates your room.',
    };
  }
  return {
    allowed: true,
    warningText:
      'Formal Slifer Advancement Exam: Score 68%+ to promote to Ra Yellow (or 88%+ with Practical Win for Obelisk Blue).',
  };
}

export function resolveDormStandingExam(
  save: SaveData,
  writtenPct: number,
  practicalWon: boolean
): {
  next: SaveData;
  combinedScore: number;
  outcome: 'passed' | 'held' | 'demoted';
  fromDorm: Exclude<DormId, 'unassigned'>;
  toDorm: Exclude<DormId, 'unassigned'>;
  summary: string;
} {
  const fromDorm: Exclude<DormId, 'unassigned'> =
    save.player.dorm === 'obelisk'
      ? 'obelisk'
      : save.player.dorm === 'ra'
        ? 'ra'
        : 'slifer';
  const combinedScore = Math.round(writtenPct * 0.4 + (practicalWon ? 60 : 22));

  let toDorm: Exclude<DormId, 'unassigned'> = fromDorm;
  let outcome: 'passed' | 'held' | 'demoted' = 'held';

  if (fromDorm === 'slifer') {
    if (combinedScore >= 88 && practicalWon) {
      toDorm = 'obelisk';
      outcome = 'passed';
    } else if (combinedScore >= 68) {
      toDorm = 'ra';
      outcome = 'passed';
    }
  } else if (fromDorm === 'ra') {
    if (combinedScore >= 85 && practicalWon) {
      toDorm = 'obelisk';
      outcome = 'passed';
    } else if (combinedScore < 50) {
      toDorm = 'slifer';
      outcome = 'demoted';
    }
  } else if (fromDorm === 'obelisk') {
    if (combinedScore < 65 || !practicalWon) {
      toDorm = 'ra';
      outcome = 'demoted';
    }
  }

  let next = assignPlayerDormAndBedroom(save, toDorm);
  const la = ensureLivingAcademy(next);
  const newBedroom = getPlayerDormBedroom(next);

  const historyEntry = {
    day: next.academic.day,
    fromDorm: fromDorm as DormId,
    toDorm: toDorm as DormId,
    score: combinedScore,
    outcome,
  };

  next = {
    ...next,
    academic: {
      ...next.academic,
      credits: next.academic.credits + (outcome === 'demoted' ? 0 : 1),
      messages: [
        {
          id: `msg_dorm_standing_${next.academic.day}_${Date.now()}`,
          day: next.academic.day,
          from: 'Dorm Standing Board',
          title:
            outcome === 'passed'
              ? `Dorm Promotion: ${toDorm.toUpperCase()}!`
              : outcome === 'demoted'
                ? `Dorm Reassignment: ${toDorm.toUpperCase()}`
                : `Dorm Standing Confirmed: ${toDorm.toUpperCase()}`,
          body:
            outcome === 'passed'
              ? `You scored ${combinedScore}% on the Dorm-Standing Evaluation and promoted from ${fromDorm.toUpperCase()} to ${toDorm.toUpperCase()}! Your personal quarters are now ${newBedroom.label}.`
              : outcome === 'demoted'
                ? `Score ${combinedScore}% fell below retention standards for ${fromDorm.toUpperCase()}. You have been reassigned to ${toDorm.toUpperCase()} (${newBedroom.label}).`
                : `You scored ${combinedScore}% and maintained your standing in ${toDorm.toUpperCase()} (${newBedroom.label}).`,
          read: false,
          kind: 'dorm' as const,
        },
        ...next.academic.messages,
      ],
    },
    livingAcademy: {
      ...la,
      ranking: {
        ...la.ranking,
        dormStandingExamHistory: [historyEntry, ...la.ranking.dormStandingExamHistory].slice(0, 20),
      },
    },
  };

  if (outcome === 'passed') {
    next = adjustFacultyApproval(next, 'crowler', 8, `Promoted to ${toDorm.toUpperCase()}`);
    next = adjustFacultyApproval(next, 'sheppard', 10, `Formal Dorm-Standing promotion`);
    next = adjustSchoolReputation(next, 14, `Promoted to ${toDorm.toUpperCase()} Dorm`);
  } else if (outcome === 'demoted') {
    next = adjustFacultyApproval(next, 'crowler', -8, `Demoted from ${fromDorm.toUpperCase()}`);
    next = adjustSchoolReputation(next, -8, `Demoted in Dorm-Standing Exam`);
  } else {
    next = adjustFacultyApproval(next, 'sheppard', 2, `Maintained ${toDorm.toUpperCase()} standing`);
  }

  return {
    next,
    combinedScore,
    outcome,
    fromDorm,
    toDorm,
    summary:
      outcome === 'passed'
        ? `Promoted to ${toDorm.toUpperCase()} (${combinedScore}%) · New Quarters: ${newBedroom.label}`
        : outcome === 'demoted'
          ? `Demoted to ${toDorm.toUpperCase()} (${combinedScore}%) · Relocated to ${newBedroom.label}`
          : `Maintained ${toDorm.toUpperCase()} Standing (${combinedScore}%)`,
  };
}

/* ==================== 8. CAMPUS EVENTS & REAL ENGINE LIVE SPECTATOR ==================== */

export interface CampusScheduleSummary {
  activeEventTitle: string;
  activeEventLocation: string;
  crowdMapId: MapId;
  announcerNote: string;
  curfewNotice: string;
}

export function getCampusEventSchedule(save: SaveData): CampusScheduleSummary {
  const ev = getActiveSchoolEvent(save.academic.day, save.academic.weekday);
  const curfewOn = isCurfewActive(save);
  if (ev) {
    const crowdMapId =
      ev.gatherMapId ??
      (ev.id === 'kaiba_tech_expo' || ev.id === 'championship_eve'
        ? 'duel_arena_interior'
        : 'academy_plaza');
    const eventLocationLabel =
      crowdMapId === 'duel_arena_interior'
        ? 'Room 201 Main Duel Arena'
        : crowdMapId === 'championship_stadium'
          ? 'Championship Stadium'
          : crowdMapId === 'academy_classroom'
            ? 'Academy Classroom'
            : 'Central Academy Plaza';
    return {
      activeEventTitle: ev.title,
      activeEventLocation: eventLocationLabel,
      crowdMapId,
      announcerNote: `${ev.shortTitle}: ${ev.dpMultiplierNote}`,
      curfewNotice: curfewOn
        ? '10:00 PM Curfew Active — Supervising teachers patrolling dorm & Academy floors!'
        : 'Campus open — Curfew begins at 10:00 PM (22:00).',
    };
  }
  return {
    activeEventTitle: 'Daily Arena Exhibition Circuit',
    activeEventLocation: 'Room 201 Main Duel Arena',
    crowdMapId: 'duel_arena_interior',
    announcerNote: 'MC Helios is calling live NPC-vs-NPC campus exhibition matches in the Arena!',
    curfewNotice: curfewOn
      ? '10:00 PM Curfew Active — Return to your dorm suite or carry a Night Pass!'
      : 'Campus open — Classes & Arena Exhibitions running on schedule.',
  };
}

export interface LiveExhibitionTurnSnapshot {
  turnNumber: number;
  actorName: string;
  p1Lp: number;
  p2Lp: number;
  p1FieldNames: string[];
  p2FieldNames: string[];
  p1SpellTrapCount: number;
  p2SpellTrapCount: number;
  commentary: string;
  highlightCardName?: string;
}

export interface LiveExhibitionSimulation {
  matchId: string;
  title: string;
  duelistAName: string;
  duelistBName: string;
  duelistARank: string;
  duelistBRank: string;
  winnerName: string;
  loserName: string;
  finalLpA: number;
  finalLpB: number;
  turns: LiveExhibitionTurnSnapshot[];
}

export function generateLiveExhibitionMatchup(
  save: SaveData,
  pairIndex?: number
): LiveExhibitionSimulation {
  const matchups: Array<{ aId: string; aName: string; aRank: string; bId: string; bName: string; bRank: string; title: string }> = [
    { aId: 'jaden', aName: 'Jaden Yuki', aRank: 'Slifer Ace', bId: 'chazz', bName: 'Chazz Princeton', bRank: 'Obelisk #3', title: 'Inter-Dorm Rivalry Showcase' },
    { aId: 'bastion', aName: 'Bastion Misawa', aRank: 'Ra Scholar #7', bId: 'alexis', bName: 'Alexis Rhodes', bRank: 'Obelisk Queen #4', title: 'Cyber Angel vs Six-Deck Calculus' },
    { aId: 'zane', aName: 'Zane Truesdale', aRank: 'Academy Kaiser #1', bId: 'kaito', bName: 'Kaito Vance', bRank: 'Visiting Pro #2', title: 'Main Arena Apex Exhibition' },
    { aId: 'syrus', aName: 'Syrus Truesdale', aRank: 'Slifer Rising', bId: 'ra_tactics_duelist', bName: 'Ra Tactician', bRank: 'Ra Seed #12', title: 'Vehicroid vs Ra Defense Bracket' },
  ];
  const pick = matchups[(pairIndex ?? save.academic.day) % matchups.length];
  const deckA = getDeckForNpc(pick.aId);
  const deckB = getDeckForNpc(pick.bId);

  let duel = createDuel(pick.aName, deckA, pick.bName, deckB, {
    aiDifficulty: 'rival',
    startingLp: 8000,
    skipOpeningCoinToss: true,
  });

  const turns: LiveExhibitionTurnSnapshot[] = [];
  let safety = 0;

  // Run genuine duelEngine turns for both sides deterministically
  while (!duel.winner && safety < 24) {
    safety += 1;
    const prevLogLen = duel.log.length;
    const actingA = duel.activeSide === 'player';

    if (actingA) {
      // Simulate Duelist A cleanly through opponent AI by swapping perspective
      let swapped: DuelState = {
        ...duel,
        activeSide: 'opponent',
        player: duel.opponent,
        opponent: duel.player,
      };
      swapped = runOpponentTurn(swapped);
      for (let g = 0; g < 6 && !swapped.winner && (swapped.responseWindow || swapped.pendingChoice); g++) {
        if (swapped.responseWindow) {
          swapped = passResponseWindow(swapped);
        } else if (swapped.pendingChoice) {
          const opts = swapped.pendingChoice.options.slice(0, Math.max(1, swapped.pendingChoice.minSelect));
          swapped = resolvePendingChoice(swapped, opts.map((o) => o.id));
        }
      }
      duel = {
        ...swapped,
        player: swapped.opponent,
        opponent: swapped.player,
        activeSide: swapped.activeSide === 'opponent' ? 'player' : 'opponent',
      };
      if (!duel.winner && duel.activeSide === 'player') {
        duel = advancePhase(duel, 'EP');
      }
    } else {
      duel = runOpponentTurn(duel);
      for (let g = 0; g < 6 && !duel.winner && (duel.responseWindow || duel.pendingChoice); g++) {
        if (duel.responseWindow) {
          duel = passResponseWindow(duel);
        } else if (duel.pendingChoice) {
          const opts = duel.pendingChoice.options.slice(0, Math.max(1, duel.pendingChoice.minSelect));
          duel = resolvePendingChoice(duel, opts.map((o) => o.id));
        }
      }
      if (!duel.winner && duel.activeSide === 'opponent') {
        duel = advancePhase(duel, 'EP');
      }
    }

    const actorName = actingA ? pick.aName : pick.bName;
    const newLogs = duel.log.slice(prevLogLen).slice(-3);
    const p1FieldNames = duel.player.monsters
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => (m.faceDown ? 'Face-Down Monster' : CARD_BY_PASSCODE[m.passcode]?.name ?? m.passcode));
    const p2FieldNames = duel.opponent.monsters
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => (m.faceDown ? 'Face-Down Monster' : CARD_BY_PASSCODE[m.passcode]?.name ?? m.passcode));
    const highlightCardName = p1FieldNames[0] ?? p2FieldNames[0];

    const commentary =
      newLogs.length > 0
        ? newLogs.join(' · ')
        : `${actorName} calibrates their Duel Disk lineups (${duel.player.lp} LP vs ${duel.opponent.lp} LP).`;

    turns.push({
      turnNumber: safety,
      actorName,
      p1Lp: duel.player.lp,
      p2Lp: duel.opponent.lp,
      p1FieldNames,
      p2FieldNames,
      p1SpellTrapCount: duel.player.spellTraps.filter(Boolean).length,
      p2SpellTrapCount: duel.opponent.spellTraps.filter(Boolean).length,
      commentary,
      highlightCardName,
    });
  }

  const aWon = duel.winner === 'player' || (!duel.winner && duel.player.lp >= duel.opponent.lp);
  return {
    matchId: `exh_${save.academic.day}_${pick.aId}_vs_${pick.bId}`,
    title: pick.title,
    duelistAName: pick.aName,
    duelistBName: pick.bName,
    duelistARank: pick.aRank,
    duelistBRank: pick.bRank,
    winnerName: aWon ? pick.aName : pick.bName,
    loserName: aWon ? pick.bName : pick.aName,
    finalLpA: duel.player.lp,
    finalLpB: duel.opponent.lp,
    turns,
  };
}

export function claimSpectatorMatchReward(save: SaveData, matchId: string): {
  next: SaveData;
  dpGranted: number;
  repGranted: number;
} {
  const la = ensureLivingAcademy(save);
  const alreadyToday = la.spectatorRewardsClaimedDay === save.academic.day;
  const dpGranted = alreadyToday ? 0 : 75;
  const repGranted = alreadyToday ? 0 : 2;
  let next: SaveData = {
    ...save,
    player: {
      ...save.player,
      dp: save.player.dp + dpGranted,
    },
    livingAcademy: {
      ...la,
      spectatorRewardsClaimedDay: save.academic.day,
      spectatorMatchesWatched: la.spectatorMatchesWatched + 1,
    },
  };
  if (repGranted > 0) {
    next = adjustSchoolReputation(next, repGranted, `Watched Live Arena Match (${matchId})`);
  }
  return { next, dpGranted, repGranted };
}
