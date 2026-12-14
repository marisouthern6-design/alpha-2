/**
 * Complete 6-Chapter Story Campaign, Optional Side Quests, Hidden Island Secrets,
 * Arena Tournaments, New Game+, and Split Story% vs 100% Completion Calculator.
 */

import type { MapId, SaveData } from '../types/game';
import { COSMETIC_UNLOCKS } from './appearance';
import { BOARD_THEMES } from './duelBoards';
import { buildUnlockContext } from '../systems/boardStorage';

export interface StoryChapterDef {
  chapter: number;
  title: string;
  subtitle: string;
  location: string;
  keyNpcId: string;
  bossOpponentId?: string;
  flagKey: string;
  objective: string;
  rewardDp: number;
  rewardRep: number;
  rewardBoardId?: string;
  rewardClothing?: string[];
  summary: string;
}

export const STORY_CHAPTERS: StoryChapterDef[] = [
  {
    chapter: 1,
    title: 'Chapter 1: Dash Across Domino City',
    subtitle: 'Domino Station · Mysterious Duelist · Entrance Exam',
    location: 'Domino Station → Domino City → Entrance Exam Hall',
    keyNpcId: 'crowler',
    bossOpponentId: 'crowler',
    flagKey: 'entrance_exam_passed',
    objective:
      'Leave Domino Station and sprint south across Domino City toward the Entrance Exam Hall. Speak with the Mysterious Man for a random card—or avoid him and rush straight in to arrive on time!',
    rewardDp: 400,
    rewardRep: 10,
    summary:
      'Step off the commuter train into Domino City, cross busy traffic and shops, decide whether to stop for a stranger’s random gift card, and earn your Duel Academy dorm placement.',
  },
  {
    chapter: 2,
    title: 'Chapter 2: Dorm Trials & Campus Rivals',
    subtitle: 'Slifer Motel, Ra Villa & Obelisk Castles',
    location: 'Slifer, Ra & Obelisk Districts',
    keyNpcId: 'chazz',
    bossOpponentId: 'chazz',
    flagKey: 'ch2_rivals_cleared',
    objective:
      'Tour the three Dorm Districts, challenge Bastion in Ra District and Chazz in Obelisk District to prove your freshman standing.',
    rewardDp: 600,
    rewardRep: 20,
    rewardClothing: ['jacketStyle:varsity_jacket'],
    summary:
      'Establish your reputation across Slifer Red, Ra Yellow, and Obelisk Blue by outdueling top student rivals.',
  },
  {
    chapter: 3,
    title: 'Chapter 3: Mystery of the Abandoned Dorm',
    subtitle: 'Shadows Beyond the North Gate',
    location: 'Abandoned Grounds → Abandoned Dorm Interior',
    keyNpcId: 'banner',
    bossOpponentId: 'nightshroud',
    flagKey: 'ch3_abandoned_cleared',
    objective:
      'Investigate rumors in the Abandoned Grounds north of Slifer District, uncover Nightshroud inside the Abandoned Dorm, and defeat him.',
    rewardDp: 850,
    rewardRep: 30,
    rewardClothing: ['jacketStyle:gothic_tailcoat'],
    summary:
      'Follow Prof. Banner’s clue into the sealed crimson ruins and confront the masked Shadow Rider, Nightshroud.',
  },
  {
    chapter: 4,
    title: 'Chapter 4: Spirit Cavern & Camula’s Castle',
    subtitle: 'Seal of the Forest Lake & Gothic Keep',
    location: 'Forest Lake → Spirit Cavern → Camula’s Castle',
    keyNpcId: 'alexis',
    bossOpponentId: 'camula',
    flagKey: 'ch4_camula_cleared',
    objective:
      'Activate the twin Crystal Switches in Spirit Cavern to unseal the north bridge to Camula’s Castle and defeat Shadow Rider Camula.',
    rewardDp: 1100,
    rewardRep: 40,
    rewardClothing: ['back:demon_wings'],
    summary:
      'Solve the glowing Spirit Cavern rune lock and storm Camula’s moonlit castle to rescue trapped academy spirits.',
  },
  {
    chapter: 5,
    title: 'Chapter 5: Volcano Ridge & Sacred Beast Crisis',
    subtitle: 'Ash Trails & The Sealed Vault',
    location: 'Volcano Ridge Summit',
    keyNpcId: 'kaito',
    bossOpponentId: 'kagemaru',
    flagKey: 'ch5_volcano_cleared',
    objective:
      'Climb Volcano Ridge east of Spirit Cavern, duel Kaito Vance at the caldera trail, and stop Superintendent Kagemaru’s Sacred Beast awakening.',
    rewardDp: 1400,
    rewardRep: 55,
    rewardClothing: ['topStyle:unlock_sacred_mantle'],
    summary:
      'Ascend the volcanic cliffs alongside rival Kaito Vance and overcome Kagemaru at the island’s fiery heart.',
  },
  {
    chapter: 6,
    title: 'Chapter 6: Grand Academy Championship',
    subtitle: 'Duel Arena Finale vs. Kaiser Zane',
    location: 'Duel Arena Hall (Central Plaza / Arena Wing)',
    keyNpcId: 'zane',
    bossOpponentId: 'zane',
    flagKey: 'ch6_finale_cleared',
    objective:
      'Enter the Duel Arena Hall Championship Stage and defeat Obelisk Blue Kaiser Zane Truesdale to claim the Island Crown!',
    rewardDp: 2500,
    rewardRep: 100,
    rewardClothing: ['headgear:unlock_champion_crown', 'jacketStyle:champion_mantle'],
    summary:
      'Face Duel Academy’s undefeated Kaiser under roaring Solid Vision lights to complete the 6-chapter campaign and unlock New Game+.',
  },
];

export interface SideQuestDef {
  id: string;
  title: string;
  giverNpcId: string;
  location: string;
  description: string;
  rewardLabel: string;
}

export const SIDE_QUESTS: SideQuestDef[] = [
  {
    id: 'sq_syrus_confidence',
    title: 'Syrus’s Confidence Spar',
    giverNpcId: 'syrus',
    location: 'Slifer District / Slifer Dorm',
    description: 'Encourage Syrus Truesdale and give him a friendly practice duel to boost his confidence.',
    rewardLabel: '250 DP · Friendship',
  },
  {
    id: 'sq_chumley_eggwich',
    title: 'The Golden Eggwich Hunt',
    giverNpcId: 'chumley',
    location: 'Academy Cafeteria',
    description: 'Visit the Academy Cafeteria and uncover the secret Golden Eggwich recipe for Chumley.',
    rewardLabel: '300 DP · +15 Rep',
  },
  {
    id: 'sq_bastion_formula',
    title: 'Bastion’s Six-Deck Test',
    giverNpcId: 'bastion',
    location: 'Ra District / Library',
    description: 'Test your strategy against Bastion Misawa’s Water Dragon formula deck.',
    rewardLabel: '400 DP · Rare Card',
  },
  {
    id: 'sq_fontaine_supplies',
    title: 'Infirmary Care Package',
    giverNpcId: 'fontaine',
    location: 'Academy Infirmary',
    description: 'Check in at the Academy Infirmary and complete Coach Fontaine’s wellness & field check.',
    rewardLabel: '250 DP · +15 Rep',
  },
  {
    id: 'sq_celeste_showcase',
    title: 'Boutique Trendsetter',
    giverNpcId: 'celeste',
    location: 'Academy Fashion Boutique',
    description: 'Speak with Stylist Celeste inside the Boutique and browse custom island fashion.',
    rewardLabel: '350 DP · Free Scarf',
  },
  {
    id: 'sq_library_archive',
    title: 'Lost Spirit Tablet Lore',
    giverNpcId: 'banner',
    location: 'Academy Library',
    description: 'Research the ancient Sacred Beast & Shadow Charm records in the Academy Library.',
    rewardLabel: '300 DP · +20 Rep',
  },
];

export interface IslandSecretDef {
  id: string;
  title: string;
  mapId: MapId;
  hint: string;
}

export const ISLAND_SECRETS: IslandSecretDef[] = [
  {
    id: 'secret_harbor_chest',
    title: 'Harbor Lighthouse Cache',
    mapId: 'academy_harbor',
    hint: 'Hidden near the eastern bluff beside the Lighthouse.',
  },
  {
    id: 'secret_abandoned_vault',
    title: 'Abandoned Dorm Locked Chest',
    mapId: 'abandoned_dorm_interior',
    hint: 'Tucked in the crumbling north chamber of the Abandoned Dorm.',
  },
  {
    id: 'secret_forest_shrine',
    title: 'Forest Lake Hot Spring Stone',
    mapId: 'forest_lake',
    hint: 'Inspect the ancient portal shrine north of the misty hot spring.',
  },
  {
    id: 'secret_cavern_crystal',
    title: 'Spirit Cavern Crystal Reliquary',
    mapId: 'spirit_cavern',
    hint: 'Found inside the glowing amethyst cavern chamber.',
  },
  {
    id: 'secret_volcano_summit',
    title: 'Volcano Caldera Treasure',
    mapId: 'volcano_ridge',
    hint: 'Guarded by volcanic ash boulders near the fiery ridge crest.',
  },
];

export interface TournamentDef {
  id: string;
  name: string;
  opponentId: string;
  difficulty: 'academy' | 'rival' | 'boss';
  rewardDp: number;
  rewardRep: number;
  desc: string;
}

export const OPTIONAL_TOURNAMENTS: TournamentDef[] = [
  {
    id: 'cup_freshman',
    name: 'Freshman Island Cup',
    opponentId: 'jaden',
    difficulty: 'rival',
    rewardDp: 450,
    rewardRep: 20,
    desc: 'Fast 8000 LP arena clash against Elemental HERO prodigy Jaden Yuki.',
  },
  {
    id: 'cup_tridorm',
    name: 'Tri-Dorm Invitational',
    opponentId: 'alexis',
    difficulty: 'rival',
    rewardDp: 650,
    rewardRep: 30,
    desc: 'Elite student exhibition match against Obelisk Blue’s Alexis Rhodes.',
  },
  {
    id: 'cup_kaiba',
    name: 'KaibaCorp Grand Exhibition',
    opponentId: 'kaito',
    difficulty: 'boss',
    rewardDp: 950,
    rewardRep: 45,
    desc: 'High-stakes Solid Vision showdown against transfer rival Kaito Vance.',
  },
];

export const ALL_EXPLORABLE_MAPS: MapId[] = [
  // Exterior Duel Academy Island & Harbor (13)
  'academy_harbor',
  'harbor_bridge',
  'slifer_district',
  'ra_district',
  'academy_plaza',
  'obelisk_district',
  'beach_cove',
  'infirmary_cape',
  'abandoned_grounds',
  'forest_lake',
  'spirit_cavern',
  'volcano_ridge',
  'camula_castle',
  // Main Academy Citadel (Sub-Level + 5F + Rooms) & Campus Facilities (20)
  'academy_basement_b1',
  'academy_basement_b2',
  'academy_lobby',
  'academy_floor_2',
  'academy_floor_3',
  'academy_floor_4',
  'academy_floor_5',
  'academy_rooftop',
  'academy_sheppard_office',
  'academy_faculty_lounge',
  'academy_crowler_office',
  'academy_deck_lab',
  'academy_classroom',
  'academy_library',
  'academy_cafeteria',
  'academy_infirmary',
  'card_shop_interior',
  'clothing_boutique_interior',
  'duel_arena_interior',
  'duel_arena_mezzanine',
  // Slifer Red Dormitory (1F + Optional B01 = 7 Total Rooms)
  'slifer_basement',
  'slifer_dorm_interior',
  'slifer_bathhouse',
  'student_dorm_room',
  'slifer_room_jaden',
  'slifer_room_chumley',
  // Ra Yellow 3-Floor Dormitory (3F, 22 Total Rooms)
  'ra_dorm_interior',
  'ra_dorm_f2',
  'ra_dorm_f3',
  'ra_room_bastion',
  'ra_room_sartyr',
  'ra_room_honors',
  // Obelisk Blue Boys' 5-Floor Chateau (5F, 44 Rooms) & Girls' 4-Floor Rose Villa (4F, 33 Rooms)
  'obelisk_dorm_boys_interior',
  'obelisk_boys_lounge',
  'obelisk_boys_f2',
  'obelisk_boys_f3',
  'obelisk_boys_f4',
  'obelisk_boys_f5',
  'obelisk_room_chazz',
  'obelisk_room_atticus',
  'obelisk_room_zane',
  'obelisk_dorm_girls_interior',
  'obelisk_girls_salon',
  'obelisk_girls_f2',
  'obelisk_girls_f3',
  'obelisk_girls_f4',
  'obelisk_room_jasmine',
  'obelisk_room_mindy',
  'obelisk_room_alexis',
  // Abandoned Dorm (Separate 2F + Sealed B01), Underground, Cities & Meridian HQ (21)
  'abandoned_dorm_interior',
  'abandoned_dorm_f2',
  'abandoned_dorm_b1',
  'harbor_warehouse_interior',
  'camula_throne_interior',
  'underground_vault',
  'underground_colosseum',
  'shadow_sanctum',
  'championship_stadium',
  'domino_station',
  'domino_city',
  'domino_exam_hall',
  'moving_train_car',
  'moving_train_lounge',
  'regional_harbor_town',
  'regional_circuit_arena',
  'mountain_research_station',
  'coastal_settlement',
  'meridian_hq_f1',
  'meridian_hq_f2',
  'meridian_hq_core',
  'postgame_sanctuary',
  'kaiba_limo_interior',
  'sun_crest_oasis',
  'pyramid_chamber_f1',
  'pyramid_throne_sanctum',
  'sky_observatory_terrace',
];

export interface CompletionStats {
  mainStoryPct: number;
  fullCompletionPct: number;
  chaptersDone: number;
  totalChapters: number;
  missionsDone: number;
  totalMissions: number;
  episodesDone: number;
  totalEpisodes: number;
  loreFound: number;
  totalLore: number;
  postGameDone: number;
  totalPostGame: number;
  sideQuestsDone: number;
  totalSideQuests: number;
  secretsFound: number;
  totalSecrets: number;
  tournamentsWon: number;
  totalTournaments: number;
  mapsVisited: number;
  totalMaps: number;
  cosmeticsUnlocked: number;
  totalCosmetics: number;
  boardsUnlocked: number;
  totalBoards: number;
}

export function computeCompletionStats(save: SaveData): CompletionStats {
  const story = save.story;
  const completedChapters = new Set<number>(story?.completedChapters ?? []);
  for (const ch of STORY_CHAPTERS) {
    if (save.flags[ch.flagKey]) completedChapters.add(ch.chapter);
  }
  const chaptersDone = Math.min(STORY_CHAPTERS.length, completedChapters.size);

  const totalMissions = 80;
  const missionsDone = Math.min(totalMissions, story?.completedMissionIds?.length ?? 0);
  const totalEpisodes = 30;
  const episodesDone = Math.min(totalEpisodes, story?.completedCharacterEpisodes?.length ?? 0);
  const totalLore = 14;
  const loreFound = Math.min(totalLore, story?.discoveredLoreIds?.length ?? 0);
  const totalPostGame = 16;
  const postGameDone = Math.min(totalPostGame, story?.completedPostGameIds?.length ?? 0);

  const mainStoryPct =
    missionsDone > 0
      ? Math.round((missionsDone / totalMissions) * 100)
      : Math.round((chaptersDone / STORY_CHAPTERS.length) * 100);

  const sideQuestsDone = Math.min(
    SIDE_QUESTS.length,
    story?.completedSideQuests?.length ?? 0
  );
  const secretsFound = Math.min(
    ISLAND_SECRETS.length,
    story?.discoveredSecrets?.length ?? 0
  );
  const tournamentsWon = Math.min(
    OPTIONAL_TOURNAMENTS.length,
    story?.wonTournaments?.length ?? 0
  );
  const mapsVisited = Math.min(
    ALL_EXPLORABLE_MAPS.length,
    new Set(save.visitedMaps).size
  );
  const cosmeticsUnlocked = COSMETIC_UNLOCKS.filter((u) => u.isUnlocked(save)).length;
  const boardCtx = buildUnlockContext(save);
  const boardsUnlocked = BOARD_THEMES.filter((b) => b.isUnlocked(boardCtx)).length;

  // Weighted 100% completion across main story missions, character episodes, post-game, quests, secrets, tournaments, exploration, and unlocks
  const storyWeight = (missionsDone / totalMissions) * 32;
  const episodeWeight = (episodesDone / totalEpisodes) * 14;
  const postGameWeight = (postGameDone / totalPostGame) * 10;
  const sqWeight = (sideQuestsDone / SIDE_QUESTS.length) * 12;
  const secretWeight = (secretsFound / ISLAND_SECRETS.length) * 10;
  const tourneyWeight = (tournamentsWon / OPTIONAL_TOURNAMENTS.length) * 8;
  const mapWeight = (mapsVisited / ALL_EXPLORABLE_MAPS.length) * 8;
  const unlockWeight =
    ((cosmeticsUnlocked + boardsUnlocked) /
      Math.max(1, COSMETIC_UNLOCKS.length + BOARD_THEMES.length)) *
    6;

  const fullCompletionPct = Math.min(
    100,
    Math.round(
      storyWeight +
        episodeWeight +
        postGameWeight +
        sqWeight +
        secretWeight +
        tourneyWeight +
        mapWeight +
        unlockWeight
    )
  );

  return {
    mainStoryPct,
    fullCompletionPct,
    chaptersDone,
    totalChapters: STORY_CHAPTERS.length,
    missionsDone,
    totalMissions,
    episodesDone,
    totalEpisodes,
    loreFound,
    totalLore,
    postGameDone,
    totalPostGame,
    sideQuestsDone,
    totalSideQuests: SIDE_QUESTS.length,
    secretsFound,
    totalSecrets: ISLAND_SECRETS.length,
    tournamentsWon,
    totalTournaments: OPTIONAL_TOURNAMENTS.length,
    mapsVisited,
    totalMaps: ALL_EXPLORABLE_MAPS.length,
    cosmeticsUnlocked,
    totalCosmetics: COSMETIC_UNLOCKS.length,
    boardsUnlocked,
    totalBoards: BOARD_THEMES.length,
  };
}

export function advanceStoryOnBossVictory(
  save: SaveData,
  opponentId: string
): { next: SaveData; completedChapter?: StoryChapterDef; campaignFinished?: boolean } {
  const curStory = save.story ?? {
    chapter: save.storyChapter || 1,
    stage: 1,
    objectiveText: STORY_CHAPTERS[0].objective,
    completedChapters: [],
    epilogueCleared: false,
    newGamePlusCount: 0,
    completedSideQuests: [],
    discoveredSecrets: [],
    wonTournaments: [],
  };

  const activeDef = STORY_CHAPTERS.find((c) => c.chapter === curStory.chapter);
  if (!activeDef || activeDef.bossOpponentId !== opponentId) {
    return { next: save };
  }

  const completed = Array.from(new Set([...curStory.completedChapters, activeDef.chapter]));
  const isFinal = activeDef.chapter >= 6;
  const nextChapterNum = isFinal ? 6 : activeDef.chapter + 1;
  const nextDef = STORY_CHAPTERS.find((c) => c.chapter === nextChapterNum) ?? activeDef;

  const nextClothing = Array.from(
    new Set([...(save.ownedClothing ?? []), ...(activeDef.rewardClothing ?? [])])
  );

  const next: SaveData = {
    ...save,
    storyChapter: nextChapterNum,
    flags: {
      ...save.flags,
      [activeDef.flagKey]: true,
    },
    player: {
      ...save.player,
      dp: save.player.dp + activeDef.rewardDp,
      reputation: save.player.reputation + activeDef.rewardRep,
    },
    ownedClothing: nextClothing,
    story: {
      ...curStory,
      chapter: nextChapterNum,
      completedChapters: completed,
      epilogueCleared: isFinal ? true : curStory.epilogueCleared,
      objectiveText: isFinal
        ? 'Campaign Complete! Explore free play, 100% quests, or start New Game+.'
        : nextDef.objective,
    },
  };

  return {
    next,
    completedChapter: activeDef,
    campaignFinished: isFinal,
  };
}
