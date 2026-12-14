/**
 * Multi-slot persistent Save / Load system backed by localStorage.
 * Schema v3: Backward-compatible migration for v1/v2 saves, including Story Campaign state,
 * Owned Boutique Clothing, Opened Chests, Continuous Clock/Season/Weather, and Speedrun tracking.
 */

import type {
  AcademicRecordEntry,
  AcademicState,
  CardHistoryEntry,
  CharacterAppearance,
  CompetitiveProfile,
  DormLifeState,
  DormRoomThemeId,
  ExplorationState,
  FacultyApprovalId,
  GameSettings,
  LivingAcademyState,
  MapId,
  NpcBondState,
  QuestProgressState,
  SaveData,
  SaveSlotSummary,
  SchoolRankTierId,
  SpeedrunState,
  StoryState,
  SubjectId,
  UndergroundState,
} from '../types/game';
import { normalizeAppearance } from '../data/appearance';
import { getMap } from '../data/maps';
import { isTileSolid } from '../engine/tilesetRenderer';
import { type DeckDefinition, STARTER_DECKS } from '../data/tcgCards';
import { resolveCustomDeckAcePasscode, validateStartingCustomDeck } from './startingDeckPolicy';
import { syncStorySaveWithCanonical } from './canonicalCharacter';

const HEIRLOOM_BY_STARTER: Record<string, { cardPasscode: string; sleeveNote: string }> = {
  starter_hero: {
    cardPasscode: '21844576',
    sleeveNote:
      "Worn crimson sleeve with faded gold cornering — tucked with a scrap note: 'Don't save your Fusion for a perfect hand. Spark the comeback.'",
  },
  starter_cyber: {
    cardPasscode: '70095154',
    sleeveNote:
      "Brushed silver sleeve worn along the top edge — 'Precision beats panic. Wait for the open lane.'",
  },
  starter_dark: {
    cardPasscode: '46986414',
    sleeveNote:
      "Scuffed violet tournament sleeve — 'An old partner from Domino Station. Keep it sleeved tight.'",
  },
};

export function getStarterHeirloom(
  starterDeckId = 'starter_hero',
  customAcePasscode?: string
): {
  cardPasscode: string;
  sleeveNote: string;
} {
  if (HEIRLOOM_BY_STARTER[starterDeckId]) {
    return HEIRLOOM_BY_STARTER[starterDeckId];
  }
  if (customAcePasscode) {
    return {
      cardPasscode: customAcePasscode,
      sleeveNote:
        "Custom academy sleeve pressed before your ferry departed — 'Built by hand for Day 1 at Duel Academy.'",
    };
  }
  return {
    cardPasscode: '21844576',
    sleeveNote:
      "Worn hand-me-down sleeve with a bent corner — 'Play what you drew with nerve.'",
  };
}

export function stampCardHistory(
  save: SaveData,
  passcode: string,
  note: string
): Record<string, CardHistoryEntry[]> {
  const prev = save.cardHistory ?? {};
  const existing = prev[passcode] ?? [];
  const entry: CardHistoryEntry = {
    obtainedAt: new Date().toISOString(),
    mapId: save.position?.mapId ?? 'moving_train_car',
    weather: save.academic?.weather ?? save.settings?.weather ?? 'breeze',
    day: save.academic?.day ?? 1,
    note,
  };
  return {
    ...prev,
    [passcode]: [entry, ...existing].slice(0, 6),
  };
}

export const SAVE_SCHEMA_VERSION = 7;
export const MANUAL_SLOTS = ['slot_1', 'slot_2', 'slot_3'] as const;
export const AUTO_SLOT = 'auto_save';
const STORAGE_PREFIX = 'ygo_duelist_unbound_';

const SUBJECT_IDS: SubjectId[] = [
  'duel_theory',
  'monster_studies',
  'spell_trap',
  'fusion_summoning',
  'deck_construction',
  'practical_training',
  'duel_history',
];

export function createDefaultSubjectRecords(): Record<SubjectId, AcademicRecordEntry> {
  const out = {} as Record<SubjectId, AcademicRecordEntry>;
  for (const id of SUBJECT_IDS) {
    out[id] = {
      score: 0,
      classesAttended: 0,
      assignmentsDone: 0,
      missedLessons: 0,
      madeUpLessons: 0,
    };
  }
  return out;
}

export function createInitialAcademicState(): AcademicState {
  return {
    day: 1,
    weekday: 'Mon',
    period: 'Morning',
    minuteOfDay: 495, // 08:15 AM
    month: 4,
    dayOfMonth: 1,
    season: 'Spring',
    weather: 'breeze',
    enrolled: false,
    studentIdCode: 'DA-PENDING',
    termWeek: 1,
    yearLevel: 1,
    attendance: 0,
    missedCount: 0,
    credits: 0,
    examScore: null,
    practicalPassed: false,
    gpa: 0,
    academicRank: 'Entrance Applicant',
    completedSessionKeys: [],
    completedExamIds: [],
    examScores: {},
    subjectRecords: createDefaultSubjectRecords(),
    missedLessons: [],
    assignmentsCompleted: [],
    academicAchievements: [],
    messages: [
      {
        id: 'msg_welcome_notice',
        day: 1,
        from: 'Admissions Office',
        title: 'Entrance Exam Check-In Open',
        body: 'Report to Dr. Vellian Crowler inside the Main Academy Grand Hall to take your Written & Practical Entrance Exam and unlock all Dormitory Quarters & Island Districts.',
        read: false,
        kind: 'announcement',
      },
    ],
    promotionUnlocked: false,
  };
}

export function createInitialStoryState(): StoryState {
  return {
    chapter: 1,
    stage: 1,
    objectiveText:
      'Step down the aisle of the Duelist Express, check the countryside window, and speak with the Conductor or fellow passengers.',
    completedChapters: [],
    epilogueCleared: false,
    newGamePlusCount: 0,
    completedSideQuests: [],
    discoveredSecrets: [],
    wonTournaments: [],
    activeSagaId: 'prologue',
    currentMissionId: 'prologue_01',
    completedMissionIds: [],
    missionChoices: {},
    decisionFlags: {},
    activeCharacterEpisodeId: null,
    completedCharacterEpisodes: [],
    discoveredLoreIds: [],
    endingId: null,
    postGameUnlocked: false,
    completedPostGameIds: [],
    replayingMissionId: null,
  };
}

export function createInitialSpeedrunState(enabled = false): SpeedrunState {
  return {
    enabled,
    runElapsedSeconds: 0,
    splits: [],
    startedAtIso: enabled ? new Date().toISOString() : undefined,
  };
}

export function createInitialUndergroundState(): UndergroundState {
  return {
    reputation: 0,
    wins: 0,
    shadowWins: 0,
    defeatedOpponents: [],
    wonTournaments: [],
    bountiesProgress: {},
    purchasedItems: [],
    discoveredArenaIds: [],
    shadowUnlocked: false,
  };
}

export function createInitialExplorationState(): ExplorationState {
  return {
    discoveredLocations: [],
    keys: {},
    artifacts: [],
    solvedPuzzles: [],
    openedSecrets: [],
    defeatedLegendaries: [],
    legendaryWins: {},
    discoveredHints: [],
  };
}

export function createInitialCompetitiveProfile(): CompetitiveProfile {
  return {
    rp: 0,
    division: 'bronze_beginner',
    bestDivision: 'bronze_beginner',
    wins: 0,
    losses: 0,
    tournamentsWon: 0,
    wonEventIds: [],
    titles: ['Academy Challenger'],
    equippedTitle: 'Academy Challenger',
    acquiredTitles: {},
    unlockedTitleTracks: [],
    equippedProfileFrame: 'standard_steel',
    equippedTitleFx: 'none',
    equippedCardSleeve: 'classic_walnut',
    equippedDeckBox: 'academy_standard',
    equippedShowcasePose: 'academy_salute',
    unlockedHolograms: ['solid_vision_cyan'],
    equippedHologram: 'solid_vision_cyan',
    hologramsEnabled: true,
    matchHistory: [],
    activeRun: null,
  };
}

export function createInitialQuestProgress(day = 1): QuestProgressState {
  return {
    activeQuestIds: [],
    completedQuestIds: [],
    claimedQuestIds: [],
    dailyDay: day,
    claimedDailyIds: [],
    dailyExtraProgress: {},
    questCustomCounters: {},
  };
}

export function resolveAssignedBedroomMeta(
  dorm: string = 'unassigned',
  gender: 'male' | 'female' = 'male'
): { mapId: MapId; roomNumber: string } {
  if (dorm === 'obelisk' || dorm === 'obelisk_blue') {
    return gender === 'female'
      ? { mapId: 'obelisk_girls_player_suite', roomNumber: '201' }
      : { mapId: 'obelisk_boys_player_suite', roomNumber: '302' };
  }
  if (dorm === 'ra' || dorm === 'ra_yellow') {
    return { mapId: 'ra_player_suite', roomNumber: '202' };
  }
  return { mapId: 'student_dorm_room', roomNumber: '106' };
}

export function createInitialDormState(
  dorm: string = 'unassigned',
  gender: 'male' | 'female' = 'male'
): DormLifeState {
  const defaultTheme: DormRoomThemeId =
    dorm === 'obelisk' || dorm === 'obelisk_blue'
      ? 'obelisk_suite'
      : dorm === 'ra' || dorm === 'ra_yellow'
        ? 'ra_scholar'
        : 'slifer_cozy';
  const unlockedThemes: DormRoomThemeId[] = Array.from(
    new Set<DormRoomThemeId>(['slifer_cozy', defaultTheme])
  );
  const bedroom = resolveAssignedBedroomMeta(dorm, gender);
  return {
    roomTheme: defaultTheme,
    poster: 'winged_kuriboh',
    deskSetup: 'standard_desk',
    lamp: 'warm_lamp',
    unlockedThemes,
    unlockedPosters: ['none', 'winged_kuriboh', 'elemental_hero'],
    dormPoints: {
      slifer: 120,
      ra: 155,
      obelisk: 190,
    },
    dormActivitiesCompleted: 0,
    unlockedTrophies: [],
    assignedBedroomMapId: bedroom.mapId,
    assignedBedroomNumber: bedroom.roomNumber,
  };
}

export function createInitialFacultyApprovalMap(
  impressions: Record<string, number> = {}
): Record<FacultyApprovalId, number> {
  return {
    crowler: Math.max(0, Math.min(100, impressions.crowler ?? 40)),
    sheppard: Math.max(0, Math.min(100, impressions.sheppard ?? 55)),
    banner: Math.max(0, Math.min(100, impressions.banner ?? 55)),
    fontaine: Math.max(0, Math.min(100, impressions.fontaine ?? 50)),
    sartyr: Math.max(0, Math.min(100, impressions.sartyr ?? 50)),
    domino_proctor: Math.max(0, Math.min(100, impressions.domino_proctor ?? 50)),
    rulebook_scholar: Math.max(0, Math.min(100, impressions.rulebook_scholar ?? 52)),
    librarian_aria: Math.max(0, Math.min(100, impressions.librarian_aria ?? 52)),
    sanctuary_steward: Math.max(0, Math.min(100, impressions.sanctuary_steward ?? 50)),
  };
}

export function deriveInitialRankTierId(
  enrolled: boolean,
  rankPoints: number
): SchoolRankTierId {
  if (!enrolled) return 'applicant';
  if (rankPoints >= 1400) return 'academy_kaiser';
  if (rankPoints >= 950) return 'dorm_champion';
  if (rankPoints >= 600) return 'honor_duelist';
  if (rankPoints >= 340) return 'campus_contender';
  if (rankPoints >= 140) return 'academy_regular';
  return 'dorm_novice';
}

export function createInitialLivingAcademyState(
  enrolled = false,
  reputation = 0,
  dorm: string = 'unassigned',
  impressions: Record<string, number> = {}
): LivingAcademyState {
  const baseRp = enrolled
    ? dorm === 'obelisk'
      ? 240
      : dorm === 'ra'
        ? 150
        : 60
    : 0;
  return {
    schoolReputation: Math.max(0, reputation),
    reputationHistory: [],
    facultyApproval: createInitialFacultyApprovalMap(impressions),
    facultyHistory: [],
    curfew: {
      warnings: 0,
      detentions: 0,
      successfulEvasions: 0,
    },
    ranking: {
      rankPoints: baseRp,
      tierId: deriveInitialRankTierId(enrolled, baseRp),
      winsAgainstHigherRank: 0,
      challengesIssued: 0,
      challengesAccepted: 0,
      challengesDeclined: 0,
      defeatedRankRivalIds: [],
      lastChallengeDayByNpc: {},
      pendingNpcChallenge: null,
      dormStandingExamHistory: [],
    },
    spectatorMatchesWatched: 0,
  };
}

export function createInitialNpcBonds(
  relationships: Record<string, number> = {}
): Record<string, NpcBondState> {
  const out: Record<string, NpcBondState> = {};
  const cast = [
    'jaden',
    'syrus',
    'alexis',
    'chazz',
    'zane',
    'chumley',
    'kaito',
    'bastion',
    'dorothy',
    'celeste',
    'crowler',
    'banner',
    'fontaine',
    'sartyr',
    'sheppard',
    'camula',
    'yugi_passenger',
    'renji',
    'soraia',
    'darius',
    'librarian_aria',
    'cael_voss',
  ];
  for (const id of cast) {
    const rawRel = relationships[id] ?? 0;
    out[id] = {
      friendship: Math.max(0, rawRel),
      rivalry:
        id === 'chazz' || id === 'kaito' || id === 'zane' || id === 'darius'
          ? 20
          : rawRel < 0
            ? Math.abs(rawRel)
            : 0,
      totalGifts: 0,
      tagPartnerUnlocked: rawRel >= 55,
      claimedMilestones: [],
    };
  }
  return out;
}

export function createInitialGiftInventory(): Record<string, number> {
  return {
    gift_eggwich: 2,
    gift_soda: 2,
    gift_energy_bar: 1,
  };
}

export const DEFAULT_SETTINGS: GameSettings = {
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.22,
  sfxVolume: 0.48,
  textSpeed: 'normal',
  showTouchControls: 'auto',
  timeOfDay: 'morning',
  weather: 'breeze',
  lcdScanlines: false,
  speedrunMode: false,
  autoSkipCutscenes: false,
  holoQuality: 'high',
  holoReducedEffects: false,
  holoSummonSpeed: 'normal',
  holoCombatSpeed: 'normal',
};

export function migrateSave(parsed: SaveData): SaveData {
  const baseAc = createInitialAcademicState();
  const prevAc = parsed.academic as Partial<AcademicState> | undefined;
  const mergedSubjects = createDefaultSubjectRecords();
  if (prevAc?.subjectRecords) {
    for (const id of SUBJECT_IDS) {
      if (prevAc.subjectRecords[id]) {
        mergedSubjects[id] = { ...mergedSubjects[id], ...prevAc.subjectRecords[id] };
      }
    }
  }
  const enrolled = Boolean(prevAc?.enrolled || parsed.flags?.entrance_exam_passed);
  const academic: AcademicState = {
    ...baseAc,
    ...(prevAc ?? {}),
    minuteOfDay: prevAc?.minuteOfDay ?? 495,
    month: prevAc?.month ?? 4,
    dayOfMonth: prevAc?.dayOfMonth ?? Math.max(1, ((prevAc?.day ?? 1) - 1) % 30 + 1),
    season: prevAc?.season ?? 'Spring',
    weather: prevAc?.weather ?? parsed.settings?.weather ?? 'breeze',
    enrolled,
    subjectRecords: mergedSubjects,
    completedSessionKeys: prevAc?.completedSessionKeys ?? [],
    completedExamIds: prevAc?.completedExamIds ?? [],
    examScores: prevAc?.examScores ?? {},
    missedLessons: prevAc?.missedLessons ?? [],
    assignmentsCompleted: prevAc?.assignmentsCompleted ?? [],
    academicAchievements: prevAc?.academicAchievements ?? [],
    onTimeClasses: prevAc?.onTimeClasses ?? prevAc?.attendance ?? 0,
    lateClasses: prevAc?.lateClasses ?? 0,
    attendedEventIds: prevAc?.attendedEventIds ?? [],
    messages: prevAc?.messages && prevAc.messages.length > 0 ? prevAc.messages : baseAc.messages,
  };

  const baseStory = createInitialStoryState();
  const prevStory = parsed.story;
  const derivedChapter = Math.max(1, prevStory?.chapter ?? parsed.storyChapter ?? (enrolled ? 2 : 1));
  const legacyPrologueIds = [
    'prologue_01',
    'prologue_02',
    'prologue_03',
    'prologue_04',
    'prologue_05',
    'prologue_06',
    'prologue_07',
  ];
  const migratedActiveSaga =
    prevStory?.activeSagaId ??
    (prevStory?.epilogueCleared
      ? 'saga_10'
      : enrolled || derivedChapter >= 2
        ? 'saga_1'
        : 'prologue');
  const migratedMissionId =
    prevStory?.currentMissionId ??
    (enrolled || derivedChapter >= 2 ? 'saga1_01' : 'prologue_01');
  const migratedCompletedMissions =
    prevStory?.completedMissionIds ??
    (enrolled || derivedChapter >= 2 ? [...legacyPrologueIds] : []);
  const story: StoryState = {
    ...baseStory,
    ...(prevStory ?? {}),
    chapter: derivedChapter,
    completedChapters:
      prevStory?.completedChapters ??
      (enrolled && derivedChapter >= 2 ? [1] : []),
    completedSideQuests: prevStory?.completedSideQuests ?? [],
    discoveredSecrets: prevStory?.discoveredSecrets ?? [],
    wonTournaments: prevStory?.wonTournaments ?? [],
    activeSagaId: migratedActiveSaga,
    currentMissionId: migratedMissionId,
    completedMissionIds: migratedCompletedMissions,
    missionChoices: { ...(prevStory?.missionChoices ?? {}) },
    decisionFlags: { ...(prevStory?.decisionFlags ?? {}) },
    activeCharacterEpisodeId: prevStory?.activeCharacterEpisodeId ?? null,
    completedCharacterEpisodes: prevStory?.completedCharacterEpisodes ?? [],
    discoveredLoreIds: prevStory?.discoveredLoreIds ?? [],
    endingId: prevStory?.endingId ?? (prevStory?.epilogueCleared ? 'liberation_unbound' : null),
    postGameUnlocked: Boolean(prevStory?.postGameUnlocked || prevStory?.epilogueCleared),
    completedPostGameIds: prevStory?.completedPostGameIds ?? [],
    replayingMissionId: prevStory?.replayingMissionId ?? null,
  };

  const settings: GameSettings = {
    ...DEFAULT_SETTINGS,
    ...(parsed.settings ?? {}),
    weather: academic.weather ?? parsed.settings?.weather ?? 'breeze',
  };

  const mergedRelationships: Record<string, number> = {
    bastion: 0,
    camula: 0,
    celeste: 0,
    ...(parsed.relationships ?? {}),
  };

  const baseBonds = createInitialNpcBonds(mergedRelationships);
  const existingBonds = parsed.npcBonds ?? {};
  const mergedBonds: Record<string, NpcBondState> = { ...baseBonds };
  for (const [npcId, bond] of Object.entries(existingBonds)) {
    mergedBonds[npcId] = {
      ...(baseBonds[npcId] ?? {
        friendship: Math.max(0, mergedRelationships[npcId] ?? 0),
        rivalry: 0,
        totalGifts: 0,
        tagPartnerUnlocked: false,
        claimedMilestones: [],
      }),
      ...bond,
      claimedMilestones: bond.claimedMilestones ?? [],
    };
  }
  for (const [npcId, val] of Object.entries(mergedRelationships)) {
    if (!mergedBonds[npcId]) {
      mergedBonds[npcId] = {
        friendship: Math.max(0, val),
        rivalry: val < 0 ? Math.abs(val) : 0,
        totalGifts: 0,
        tagPartnerUnlocked: val >= 55,
        claimedMilestones: [],
      };
    } else if (val > mergedBonds[npcId].friendship && !existingBonds[npcId]) {
      mergedBonds[npcId].friendship = val;
    }
  }

  const baseQuests = createInitialQuestProgress(academic.day);
  const prevQuests = parsed.quests;
  const quests: QuestProgressState = {
    ...baseQuests,
    ...(prevQuests ?? {}),
    activeQuestIds: prevQuests?.activeQuestIds ?? [],
    completedQuestIds: prevQuests?.completedQuestIds ?? [],
    claimedQuestIds: prevQuests?.claimedQuestIds ?? [],
    dailyDay: prevQuests?.dailyDay ?? academic.day,
    claimedDailyIds: prevQuests?.claimedDailyIds ?? [],
    dailyExtraProgress: { ...(prevQuests?.dailyExtraProgress ?? {}) },
    questCustomCounters: { ...(prevQuests?.questCustomCounters ?? {}) },
  };

  const playerGender = normalizeAppearance(parsed.player?.appearance).gender;
  const baseDorm = createInitialDormState(parsed.player?.dorm ?? 'unassigned', playerGender);
  const prevDorm = parsed.dormState;
  const resolvedBedroom = resolveAssignedBedroomMeta(parsed.player?.dorm ?? 'unassigned', playerGender);
  const dormState: DormLifeState = {
    ...baseDorm,
    ...(prevDorm ?? {}),
    unlockedThemes: Array.from(
      new Set<DormRoomThemeId>([...baseDorm.unlockedThemes, ...(prevDorm?.unlockedThemes ?? [])])
    ),
    unlockedPosters: Array.from(
      new Set([...baseDorm.unlockedPosters, ...(prevDorm?.unlockedPosters ?? [])])
    ),
    dormPoints: {
      ...baseDorm.dormPoints,
      ...(prevDorm?.dormPoints ?? {}),
    },
    unlockedTrophies: prevDorm?.unlockedTrophies ?? [],
    assignedBedroomMapId: prevDorm?.assignedBedroomMapId ?? resolvedBedroom.mapId,
    assignedBedroomNumber: prevDorm?.assignedBedroomNumber ?? resolvedBedroom.roomNumber,
  };

  const baseLiving = createInitialLivingAcademyState(
    enrolled,
    parsed.player?.reputation ?? 0,
    parsed.player?.dorm ?? 'unassigned',
    parsed.professorImpressions ?? {}
  );
  const prevLiving = parsed.livingAcademy;
  const mergedRankPoints = prevLiving?.ranking?.rankPoints ?? baseLiving.ranking.rankPoints;
  const livingAcademy: LivingAcademyState = {
    ...baseLiving,
    ...(prevLiving ?? {}),
    schoolReputation: prevLiving?.schoolReputation ?? baseLiving.schoolReputation,
    reputationHistory: prevLiving?.reputationHistory ?? [],
    facultyApproval: {
      ...baseLiving.facultyApproval,
      ...(prevLiving?.facultyApproval ?? {}),
    },
    facultyHistory: prevLiving?.facultyHistory ?? [],
    curfew: {
      ...baseLiving.curfew,
      ...(prevLiving?.curfew ?? {}),
    },
    ranking: {
      ...baseLiving.ranking,
      ...(prevLiving?.ranking ?? {}),
      rankPoints: mergedRankPoints,
      tierId: prevLiving?.ranking?.tierId ?? deriveInitialRankTierId(enrolled, mergedRankPoints),
      defeatedRankRivalIds: prevLiving?.ranking?.defeatedRankRivalIds ?? [],
      lastChallengeDayByNpc: prevLiving?.ranking?.lastChallengeDayByNpc ?? {},
      pendingNpcChallenge: prevLiving?.ranking?.pendingNpcChallenge ?? null,
      dormStandingExamHistory: prevLiving?.ranking?.dormStandingExamHistory ?? [],
    },
    spectatorMatchesWatched: prevLiving?.spectatorMatchesWatched ?? 0,
  };

  const RETIRED_MAP_REMAP: Record<string, SaveData['position']['mapId']> = {
    slifer_dorm_f2: 'slifer_dorm_interior',
    slifer_room_syrus: 'slifer_room_jaden',
    ra_dorm_f4: 'ra_dorm_f3',
    ra_dorm_f5: 'ra_dorm_f3',
  };
  const remapId = (id: string): SaveData['position']['mapId'] =>
    RETIRED_MAP_REMAP[id] ?? (id as SaveData['position']['mapId']);

  const mappedPosMapId = remapId(parsed.position.mapId);
  const safeMap = getMap(mappedPosMapId) ?? getMap('academy_plaza');
  const rawPos = parsed.position;
  const posBlocked = (() => {
    if (
      !rawPos ||
      !Number.isFinite(rawPos.x) ||
      !Number.isFinite(rawPos.y) ||
      Math.floor(rawPos.x) !== rawPos.x ||
      Math.floor(rawPos.y) !== rawPos.y
    ) {
      return true;
    }
    if (rawPos.x < 1 || rawPos.y < 1 || rawPos.x >= safeMap.width - 1 || rawPos.y >= safeMap.height - 1) return true;
    if (isTileSolid(safeMap.tiles[rawPos.y][rawPos.x])) return true;
    for (const s of safeMap.structures) {
      for (const r of s.solidRects) {
        if (rawPos.x >= r.x && rawPos.x < r.x + r.w && rawPos.y >= r.y && rawPos.y < r.y + r.h) return true;
      }
    }
    if (safeMap.props.some((pr) => pr.solid && pr.x === rawPos.x && pr.y === rawPos.y)) return true;
    return false;
  })();
  const safePosition = posBlocked
    ? {
        mapId: safeMap.id,
        x: safeMap.defaultSpawn.x,
        y: safeMap.defaultSpawn.y,
        facing: safeMap.defaultSpawn.facing,
      }
    : {
        mapId: safeMap.id,
        x: rawPos.x,
        y: rawPos.y,
        facing: rawPos.facing,
      };

  const sanitizedVisited = Array.from(
    new Set((parsed.visitedMaps ?? [safeMap.id]).map((m) => remapId(m)))
  );

  return {
    ...parsed,
    schemaVersion: SAVE_SCHEMA_VERSION,
    position: safePosition,
    storyChapter: derivedChapter,
    story,
    player: {
      ...parsed.player,
      appearance: normalizeAppearance(parsed.player?.appearance),
    },
    settings,
    flags: parsed.flags ?? {},
    relationships: mergedRelationships,
    npcBonds: mergedBonds,
    professorImpressions: {
      crowler: 40,
      banner: 55,
      sheppard: 55,
      fontaine: 50,
      sartyr: 50,
      ...(parsed.professorImpressions ?? {}),
    },
    visitedMaps: sanitizedVisited,
    talkedToNpcs: parsed.talkedToNpcs ?? [],
    ownedClothing: parsed.ownedClothing ?? [],
    openedChests: parsed.openedChests ?? [],
    speedrun: parsed.speedrun ?? createInitialSpeedrunState(Boolean(settings.speedrunMode)),
    underground: {
      ...createInitialUndergroundState(),
      ...(parsed.underground ?? {}),
      defeatedOpponents: parsed.underground?.defeatedOpponents ?? [],
      wonTournaments: parsed.underground?.wonTournaments ?? [],
      bountiesProgress: parsed.underground?.bountiesProgress ?? {},
      purchasedItems: parsed.underground?.purchasedItems ?? [],
      discoveredArenaIds: parsed.underground?.discoveredArenaIds ?? [],
    },
    exploration: {
      ...createInitialExplorationState(),
      ...(parsed.exploration ?? {}),
      discoveredLocations: parsed.exploration?.discoveredLocations ?? [],
      keys: { ...(parsed.exploration?.keys ?? {}) },
      artifacts: parsed.exploration?.artifacts ?? [],
      solvedPuzzles: parsed.exploration?.solvedPuzzles ?? [],
      openedSecrets: parsed.exploration?.openedSecrets ?? [],
      defeatedLegendaries: parsed.exploration?.defeatedLegendaries ?? [],
      legendaryWins: { ...(parsed.exploration?.legendaryWins ?? {}) },
      discoveredHints: parsed.exploration?.discoveredHints ?? [],
    },
    competitive: {
      ...createInitialCompetitiveProfile(),
      ...(parsed.competitive ?? {}),
      wonEventIds: parsed.competitive?.wonEventIds ?? [],
      titles:
        parsed.competitive?.titles && parsed.competitive.titles.length > 0
          ? parsed.competitive.titles
          : ['Academy Challenger'],
      unlockedHolograms:
        parsed.competitive?.unlockedHolograms && parsed.competitive.unlockedHolograms.length > 0
          ? parsed.competitive.unlockedHolograms
          : ['solid_vision_cyan'],
      matchHistory: parsed.competitive?.matchHistory ?? [],
      activeRun: parsed.competitive?.activeRun ?? null,
    },
    academic,
    quests,
    dormState,
    livingAcademy,
    giftInventory: parsed.giftInventory ?? createInitialGiftInventory(),
    activeTagPartnerId: parsed.activeTagPartnerId,
    cardHistory: parsed.cardHistory ?? {},
    npcDuels: parsed.npcDuels ?? {},
    finisherCounts: parsed.finisherCounts ?? {},
    foilStampedCards: parsed.foilStampedCards ?? [],
    merchantStats: parsed.merchantStats ?? {
      shopTxCount: 0,
      shopDpSpent: 0,
      foilStampsApplied: parsed.foilStampedCards?.length ?? 0,
      draftPacksOpened: 0,
      blackMarketTxCount: 0,
    },
    starterHeirloom:
      parsed.starterHeirloom ?? getStarterHeirloom(parsed.starterDeckId ?? 'starter_hero'),
    bikeOwned: parsed.bikeOwned ?? null,
    bikeEquipped: Boolean(parsed.bikeEquipped && parsed.bikeOwned),
  };
}

export function createNewSave(
  name: string,
  appearance: CharacterAppearance,
  slotId = AUTO_SLOT,
  starterDeckId = 'starter_hero',
  customStartingDeck?: DeckDefinition | null
): SaveData {
  const chosenStarter =
    STARTER_DECKS.find((d) => d.id === starterDeckId) ?? STARTER_DECKS[0];

  let resolvedDeckId = chosenStarter.id;
  let initialCollection: Record<string, number> = {};
  let activeCards: string[] = [...chosenStarter.mainDeck, ...chosenStarter.extraDeck];
  let heirloom = getStarterHeirloom(chosenStarter.id);
  let customStartingFlag = false;

  if (customStartingDeck) {
    const policyCheck = validateStartingCustomDeck(customStartingDeck, 'casual', 'standard');
    resolvedDeckId = customStartingDeck.id;
    initialCollection = { ...policyCheck.grantedCollection };
    activeCards = [...customStartingDeck.mainDeck, ...customStartingDeck.extraDeck];
    const aceCode = resolveCustomDeckAcePasscode(customStartingDeck);
    heirloom = getStarterHeirloom(customStartingDeck.id, aceCode);
    customStartingFlag = true;
  } else {
    for (const code of [...chosenStarter.mainDeck, ...chosenStarter.extraDeck]) {
      initialCollection[code] = (initialCollection[code] ?? 0) + 1;
    }
  }

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    slotId,
    savedAt: new Date().toISOString(),
    playTimeSeconds: 0,
    player: {
      name: name.trim() || 'Ren',
      appearance: normalizeAppearance(appearance),
      dorm: 'unassigned',
      reputation: 0,
      dp: 500,
      wins: 0,
      losses: 0,
    },
    position: {
      mapId: 'moving_train_car',
      x: 4,
      y: 5,
      facing: 'right',
    },
    storyChapter: 1,
    story: createInitialStoryState(),
    flags: {
      campaign_started: true,
      story_prologue_active: true,
      ...(customStartingFlag ? { custom_starting_deck: true } : {}),
    },
    relationships: {
      jaden: 5,
      syrus: 5,
      alexis: 0,
      chazz: -10,
      zane: 0,
      chumley: 0,
      kaito: 0,
      bastion: 0,
      dorothy: 5,
      celeste: 5,
      camula: -20,
      yugi_passenger: 10,
      renji: 0,
      soraia: 0,
      darius: -5,
    },
    npcBonds: createInitialNpcBonds({
      jaden: 5,
      syrus: 5,
      alexis: 0,
      chazz: -10,
      zane: 0,
      chumley: 0,
      kaito: 0,
      bastion: 0,
      dorothy: 5,
      celeste: 5,
      camula: -20,
      yugi_passenger: 10,
      renji: 0,
      soraia: 0,
      darius: -5,
    }),
    professorImpressions: {
      crowler: 40,
      banner: 55,
      sheppard: 55,
      fontaine: 50,
      sartyr: 50,
    },
    visitedMaps: ['moving_train_car'],
    talkedToNpcs: [],
    academic: createInitialAcademicState(),
    quests: createInitialQuestProgress(1),
    dormState: createInitialDormState('unassigned', normalizeAppearance(appearance).gender),
    livingAcademy: createInitialLivingAcademyState(false, 0, 'unassigned'),
    giftInventory: createInitialGiftInventory(),
    starterDeckId: resolvedDeckId,
    cardCollection: initialCollection,
    activeDeck: activeCards,
    ownedClothing: [],
    openedChests: [],
    speedrun: createInitialSpeedrunState(false),
    underground: createInitialUndergroundState(),
    exploration: createInitialExplorationState(),
    competitive: createInitialCompetitiveProfile(),
    settings: { ...DEFAULT_SETTINGS },
    starterHeirloom: heirloom,
    cardHistory: {
      [heirloom.cardPasscode]: [
        {
          obtainedAt: new Date().toISOString(),
          mapId: 'moving_train_car',
          weather: 'breeze',
          day: 1,
          note: customStartingFlag
            ? 'Custom Starting Deck Ace · Packed for the Duelist Express'
            : 'Hand-me-down starter ace · Packed aboard the Duelist Express',
        },
      ],
    },
    npcDuels: {},
    finisherCounts: {},
    foilStampedCards: [],
    merchantStats: {
      shopTxCount: 0,
      shopDpSpent: 0,
      foilStampsApplied: 0,
      draftPacksOpened: 0,
      blackMarketTxCount: 0,
    },
    bikeOwned: null,
    bikeEquipped: false,
  };
}

export function saveToSlot(slotId: string, data: SaveData): SaveData {
  const basePayload: SaveData = {
    ...data,
    schemaVersion: SAVE_SCHEMA_VERSION,
    slotId,
    savedAt: new Date().toISOString(),
    player: {
      ...data.player,
      appearance: normalizeAppearance(data.player.appearance),
    },
  };
  const payload = syncStorySaveWithCanonical(basePayload, 'to_canonical');
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${slotId}`, JSON.stringify(payload));
  } catch {
    // Handle storage quota silently
  }
  return payload;
}

export function loadFromSlot(slotId: string): SaveData | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || !parsed.player || !parsed.position) return null;
    return syncStorySaveWithCanonical(migrateSave(parsed), 'from_canonical');
  } catch {
    return null;
  }
}

export function deleteSlot(slotId: string): void {
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
}

export function listSaveSlots(): SaveSlotSummary[] {
  const slots: string[] = [AUTO_SLOT, ...MANUAL_SLOTS];
  return slots.map((slotId) => {
    const data = loadFromSlot(slotId);
    return {
      slotId,
      isAuto: slotId === AUTO_SLOT,
      empty: !data,
      data: data ?? undefined,
    };
  });
}

export function getMostRecentSave(): SaveData | null {
  const all = listSaveSlots()
    .map((s) => s.data)
    .filter((d): d is SaveData => Boolean(d));
  if (all.length === 0) return null;
  all.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
  return all[0];
}

export function formatPlayTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSpeedrunClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function exportSaveJson(data: SaveData): string {
  return JSON.stringify(data, null, 2);
}

export function importSaveJson(raw: string): SaveData | null {
  try {
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || typeof parsed.player?.name !== 'string' || !parsed.position?.mapId) {
      return null;
    }
    return migrateSave(parsed);
  } catch {
    return null;
  }
}
