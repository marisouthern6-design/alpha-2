/**
 * Structured Phase 3 Side Quests & Non-Repetitive Rotating Daily Activities
 * across Student Requests, Teacher Assignments, Rival Challenges, Card Collection,
 * Island Exploration, Tournament Prep, Hidden Discoveries, and Character Storylines.
 */

import type { QuestCategory, SaveData, SchoolWeekday } from '../types/game';
import { STORY_CHAPTERS } from './storyCampaign';

export const QUEST_CATEGORY_LABELS: Record<QuestCategory, string> = {
  student_request: 'Student Request',
  teacher_assignment: 'Teacher Assignment',
  rival_challenge: 'Rival Challenge',
  card_collection: 'Card Collection',
  exploration_mission: 'Island Exploration',
  tournament_prep: 'Tournament Prep',
  hidden_discovery: 'Hidden Discovery',
  character_story: 'Character Storyline',
};

export interface SideQuestEntryDef {
  id: string;
  title: string;
  category: QuestCategory;
  categoryLabel: string;
  giverNpcId: string;
  giverName: string;
  location: string;
  description: string;
  targetCount: number;
  rewardDp: number;
  rewardRep: number;
  rewardDormPoints: number;
  rewardCards?: Record<string, number>;
  rewardGifts?: Record<string, number>;
  rewardTitle?: string;
  rewardLabel: string;
  getProgress: (save: SaveData) => number;
}

export const SIDE_QUEST_CATALOG: SideQuestEntryDef[] = [
  {
    id: 'q_student_syrus_spar',
    title: 'Syrus’s Confidence Spar',
    category: 'student_request',
    categoryLabel: 'Student Request',
    giverNpcId: 'syrus',
    giverName: 'Syrus Truesdale',
    location: 'Slifer District / Slifer Dorm',
    description: 'Encourage Syrus and defeat him in a friendly practice duel (or complete his dialogue quest).',
    targetCount: 1,
    rewardDp: 260,
    rewardRep: 8,
    rewardDormPoints: 15,
    rewardGifts: { gift_eggwich: 1 },
    rewardLabel: '260 DP · +15 Dorm Pts · Golden Eggwich',
    getProgress: (save) =>
      save.flags.sq_syrus_done || (save.npcDuels?.syrus?.wins ?? 0) > 0 ? 1 : 0,
  },
  {
    id: 'q_student_chumley_eggwich',
    title: 'The Golden Eggwich Hunt',
    category: 'student_request',
    categoryLabel: 'Student Request',
    giverNpcId: 'chumley',
    giverName: 'Chumley Huffington',
    location: 'Academy Cafeteria',
    description: 'Visit the Academy Cafeteria and uncover the secret Golden Eggwich recipe for Chumley.',
    targetCount: 1,
    rewardDp: 300,
    rewardRep: 10,
    rewardDormPoints: 15,
    rewardGifts: { gift_eggwich: 2 },
    rewardLabel: '300 DP · +15 Dorm Pts · 2x Golden Eggwich',
    getProgress: (save) =>
      save.flags.sq_chumley_done || save.visitedMaps.includes('academy_cafeteria') ? 1 : 0,
  },
  {
    id: 'q_teacher_model_student',
    title: 'Dr. Crowler’s Attendance Standard',
    category: 'teacher_assignment',
    categoryLabel: 'Teacher Assignment',
    giverNpcId: 'crowler',
    giverName: 'Dr. Vellian Crowler',
    location: 'Main Academy Classroom 101',
    description: 'Attend 3 scheduled classes or practical labs to earn Academy academic credits.',
    targetCount: 3,
    rewardDp: 380,
    rewardRep: 12,
    rewardDormPoints: 25,
    rewardCards: { '56094445': 1 }, // Ancient Gear Soldier
    rewardLabel: '380 DP · Ancient Gear Soldier · +25 Dorm Pts',
    getProgress: (save) => Math.min(3, save.academic.credits),
  },
  {
    id: 'q_teacher_banner_alchemy',
    title: 'Prof. Banner’s Monster Synthesis',
    category: 'teacher_assignment',
    categoryLabel: 'Teacher Assignment',
    giverNpcId: 'banner',
    giverName: 'Prof. Lyman Banner',
    location: 'Academy Library / Classroom',
    description: 'Build academic mastery across Monster Studies and Fusion Summoning (2+ lessons or library archive).',
    targetCount: 2,
    rewardDp: 420,
    rewardRep: 14,
    rewardDormPoints: 20,
    rewardCards: { '24094653': 1 }, // Polymerization
    rewardLabel: '420 DP · Polymerization · +20 Dorm Pts',
    getProgress: (save) => {
      const m = save.academic.subjectRecords.monster_studies;
      const f = save.academic.subjectRecords.fusion_summoning;
      return Math.min(
        2,
        m.classesAttended + m.madeUpLessons + f.classesAttended + f.madeUpLessons
      );
    },
  },
  {
    id: 'q_teacher_fontaine_clinic',
    title: 'Infirmary Care & Conditioning',
    category: 'teacher_assignment',
    categoryLabel: 'Teacher Assignment',
    giverNpcId: 'fontaine',
    giverName: 'Coach Fontaine',
    location: 'Academy Infirmary',
    description: 'Check in at the Academy Infirmary and complete Coach Fontaine’s wellness review.',
    targetCount: 1,
    rewardDp: 250,
    rewardRep: 10,
    rewardDormPoints: 15,
    rewardGifts: { gift_spirit_tea: 1 },
    rewardLabel: '250 DP · Alchemy Herbal Tea · +15 Dorm Pts',
    getProgress: (save) =>
      save.flags.sq_fontaine_done || save.visitedMaps.includes('academy_infirmary') ? 1 : 0,
  },
  {
    id: 'q_rival_bastion_formula',
    title: 'Bastion’s Six-Deck Proof',
    category: 'rival_challenge',
    categoryLabel: 'Rival Challenge',
    giverNpcId: 'bastion',
    giverName: 'Bastion Misawa',
    location: 'Ra District / Library',
    description: 'Defeat Ra Yellow strategist Bastion Misawa in a full duel.',
    targetCount: 1,
    rewardDp: 450,
    rewardRep: 15,
    rewardDormPoints: 25,
    rewardCards: { '22587018': 1 }, // Hydrogeddon
    rewardLabel: '450 DP · Hydrogeddon · +25 Dorm Pts',
    getProgress: (save) =>
      save.flags.sq_bastion_done || (save.npcDuels?.bastion?.wins ?? 0) > 0 ? 1 : 0,
  },
  {
    id: 'q_rival_chazz_rematch',
    title: 'North Academy Pride Clash',
    category: 'rival_challenge',
    categoryLabel: 'Rival Challenge',
    giverNpcId: 'chazz',
    giverName: 'Chazz Princeton',
    location: 'Obelisk District / Obelisk Hall',
    description: 'Defeat Chazz Princeton 2 times across campus or championship duels.',
    targetCount: 2,
    rewardDp: 550,
    rewardRep: 18,
    rewardDormPoints: 30,
    rewardCards: { '46384672': 1 }, // Armed Dragon LV5
    rewardLabel: '550 DP · Armed Dragon LV5 · +30 Dorm Pts',
    getProgress: (save) =>
      Math.min(2, (save.npcDuels?.chazz?.wins ?? 0) + (save.flags.ch2_rivals_cleared ? 1 : 0)),
  },
  {
    id: 'q_rival_kaito_volcano',
    title: 'Caldera Heat Gauntlet',
    category: 'rival_challenge',
    categoryLabel: 'Rival Challenge',
    giverNpcId: 'kaito',
    giverName: 'Kaito Vance',
    location: 'Volcano Ridge',
    description: 'Challenge and defeat Kaito Vance on the volcanic ridge trail.',
    targetCount: 1,
    rewardDp: 650,
    rewardRep: 20,
    rewardDormPoints: 35,
    rewardCards: { '74825788': 1 }, // H - Heated Heart
    rewardLabel: '650 DP · H - Heated Heart · +35 Dorm Pts',
    getProgress: (save) => ((save.npcDuels?.kaito?.wins ?? 0) > 0 ? 1 : 0),
  },
  {
    id: 'q_collection_dorothy_album',
    title: 'Card Album Archivist (35 Cards)',
    category: 'card_collection',
    categoryLabel: 'Card Collection',
    giverNpcId: 'dorothy',
    giverName: 'Dorothy (Card Shop)',
    location: 'Campus Card Shop',
    description: 'Expand your personal binder to at least 35 distinct cards through packs, classes, and duels.',
    targetCount: 35,
    rewardDp: 500,
    rewardRep: 14,
    rewardDormPoints: 20,
    rewardGifts: { gift_sleeve_pack: 1 },
    rewardLabel: '500 DP · Holo Sleeves · +14 Rep',
    getProgress: (save) =>
      Math.min(
        35,
        Object.values(save.cardCollection).filter((cnt) => cnt > 0).length
      ),
  },
  {
    id: 'q_collection_fusion_duo',
    title: 'Boutique & Deck Trendsetter',
    category: 'card_collection',
    categoryLabel: 'Card Collection',
    giverNpcId: 'celeste',
    giverName: 'Stylist Celeste',
    location: 'Academy Fashion Boutique',
    description: 'Visit the Fashion Boutique and unlock at least 2 custom wardrobe pieces.',
    targetCount: 2,
    rewardDp: 350,
    rewardRep: 12,
    rewardDormPoints: 15,
    rewardLabel: '350 DP · +12 Rep · +15 Dorm Pts',
    getProgress: (save) =>
      Math.min(
        2,
        (save.flags.sq_celeste_done ? 1 : 0) +
          (save.ownedClothing?.length ?? 0)
      ),
  },
  {
    id: 'q_explore_island_survey',
    title: 'Island Cartographer',
    category: 'exploration_mission',
    categoryLabel: 'Exploration Mission',
    giverNpcId: 'harbor_scout',
    giverName: 'Harbor Navigator',
    location: 'Southern Harbor / Islandwide',
    description: 'Explore and chart 12 distinct locations across Duel Academy Island.',
    targetCount: 12,
    rewardDp: 480,
    rewardRep: 16,
    rewardDormPoints: 20,
    rewardCards: { '73628505': 1 }, // Terraforming
    rewardLabel: '480 DP · Terraforming · +16 Rep',
    getProgress: (save) => Math.min(12, new Set(save.visitedMaps).size),
  },
  {
    id: 'q_explore_dungeon_keys',
    title: 'Relic Hunter of the Mist & Ruins',
    category: 'exploration_mission',
    categoryLabel: 'Exploration Mission',
    giverNpcId: 'banner',
    giverName: 'Prof. Lyman Banner',
    location: 'Spirit Cavern / Ruin Chambers',
    description: 'Recover at least 2 ancient keys or artifacts across island dungeons and secret zones.',
    targetCount: 2,
    rewardDp: 750,
    rewardRep: 24,
    rewardDormPoints: 30,
    rewardTitle: 'Island Relic Hunter',
    rewardLabel: '750 DP · Title "Island Relic Hunter"',
    getProgress: (save) => {
      const arts = save.exploration?.artifacts.length ?? 0;
      const keys = Object.values(save.exploration?.keys ?? {}).reduce((a, b) => a + b, 0);
      return Math.min(2, arts + keys);
    },
  },
  {
    id: 'q_tourney_campus_debut',
    title: 'Tournament Circuit Debut',
    category: 'tournament_prep',
    categoryLabel: 'Tournament Prep',
    giverNpcId: 'arena_attendant',
    giverName: 'Arena Attendant',
    location: 'Duel Arena Hall',
    description: 'Win 3 official matches or earn 250 RP on the Academy Competitive Circuit.',
    targetCount: 3,
    rewardDp: 600,
    rewardRep: 22,
    rewardDormPoints: 35,
    rewardCards: { '05318639': 1 }, // Mystical Space Typhoon
    rewardLabel: '600 DP · Mystical Space Typhoon · +35 Dorm Pts',
    getProgress: (save) =>
      Math.min(
        3,
        (save.competitive?.wins ?? 0) + (save.competitive?.tournamentsWon ?? 0) * 2
      ),
  },
  {
    id: 'q_hidden_island_secrets',
    title: 'Secrets Beyond the Curriculum',
    category: 'hidden_discovery',
    categoryLabel: 'Hidden Discovery',
    giverNpcId: 'librarian_aria',
    giverName: 'Archivist Aria',
    location: 'Academy Library & Island Secrets',
    description: 'Uncover 2 hidden island chests, puzzle seals, or secret shrines.',
    targetCount: 2,
    rewardDp: 650,
    rewardRep: 25,
    rewardDormPoints: 30,
    rewardCards: { '79571449': 1 }, // Graceful Charity
    rewardLabel: '650 DP · Graceful Charity · +25 Rep',
    getProgress: (save) =>
      Math.min(
        2,
        (save.story?.discoveredSecrets.length ?? 0) +
          (save.exploration?.solvedPuzzles.length ?? 0) +
          (save.openedChests?.length ?? 0)
      ),
  },
  {
    id: 'q_story_tag_partner_bond',
    title: 'Tag Force: True Duel Partner',
    category: 'character_story',
    categoryLabel: 'Character Storyline',
    giverNpcId: 'jaden',
    giverName: 'Jaden Yuki',
    location: 'Campus / Dorm Lounge',
    description: 'Reach Tag Partner status (55+ Friendship) with any classmate or rival through gifts, duels & hangouts.',
    targetCount: 1,
    rewardDp: 700,
    rewardRep: 25,
    rewardDormPoints: 35,
    rewardCards: { '35809262': 1 }, // Elemental HERO Flame Wingman
    rewardLabel: '700 DP · Flame Wingman · +35 Dorm Pts',
    getProgress: (save) => {
      const bonds = Object.values(save.npcBonds ?? {});
      return bonds.some((b) => b.tagPartnerUnlocked || b.friendship >= 55) ? 1 : 0;
    },
  },
  {
    id: 'q_story_kaiser_summit',
    title: 'Road to the Island Crown',
    category: 'character_story',
    categoryLabel: 'Character Storyline',
    giverNpcId: 'sheppard',
    giverName: 'Chancellor Sheppard',
    location: 'Main Academy / Duel Arena',
    description: 'Clear Chapter 3 or higher of the main story and reach Gold Reputation (50+ Rep).',
    targetCount: 2,
    rewardDp: 900,
    rewardRep: 30,
    rewardDormPoints: 45,
    rewardTitle: 'Academy Vanguard',
    rewardLabel: '900 DP · Title "Academy Vanguard" · +45 Dorm Pts',
    getProgress: (save) => {
      const ch = save.story?.chapter ?? save.storyChapter ?? 1;
      const doneCh = ch >= 4 || (save.story?.completedChapters.length ?? 0) >= 3 ? 1 : 0;
      const repDone = save.player.reputation >= 50 ? 1 : 0;
      return doneCh + repDone;
    },
  },
];

export interface DailyActivityDef {
  id: string;
  title: string;
  category: 'Academics' | 'Dueling' | 'Social' | 'Campus Life';
  description: string;
  targetCount: number;
  rewardDp: number;
  rewardRep: number;
  rewardDormPoints: number;
  rewardGiftId?: string;
  getProgress: (save: SaveData) => number;
}

const DAILY_ACTIVITY_POOL: DailyActivityDef[] = [
  {
    id: 'daily_class_session',
    title: 'Attend Today’s Lecture or Study Desk',
    category: 'Academics',
    description: 'Complete any class session, make-up lesson, or tutor drill today.',
    targetCount: 1,
    rewardDp: 180,
    rewardRep: 4,
    rewardDormPoints: 15,
    getProgress: (save) => {
      const todayPrefix = `_${save.academic.day}_`;
      const doneToday = save.academic.assignmentsCompleted.some((k) => k.includes(todayPrefix));
      return doneToday ? 1 : 0;
    },
  },
  {
    id: 'daily_win_duel',
    title: 'Sharp Duelist Warmup',
    category: 'Dueling',
    description: 'Win at least 1 duel against any student, rival, or tournament contender today.',
    targetCount: 1,
    rewardDp: 200,
    rewardRep: 5,
    rewardDormPoints: 18,
    rewardGiftId: 'gift_energy_bar',
    getProgress: (save) =>
      (save.quests?.dailyExtraProgress?.duel_wins_today ?? 0) >= 1 ? 1 : 0,
  },
  {
    id: 'daily_social_bond',
    title: 'Campus Camaraderie',
    category: 'Social',
    description: 'Give a gift or hang out with any classmate or professor today.',
    targetCount: 1,
    rewardDp: 160,
    rewardRep: 4,
    rewardDormPoints: 12,
    rewardGiftId: 'gift_soda',
    getProgress: (save) => {
      const day = save.academic.day;
      const bondedToday = Object.values(save.npcBonds ?? {}).some(
        (b) => b.lastGiftDay === day || b.lastHangoutDay === day
      );
      return bondedToday ? 1 : 0;
    },
  },
  {
    id: 'daily_dorm_pride',
    title: 'Evening Dorm Lounge Routine',
    category: 'Campus Life',
    description: 'Complete a Dorm Quarters activity (study, spar prep, snack, or rest) today.',
    targetCount: 1,
    rewardDp: 150,
    rewardRep: 3,
    rewardDormPoints: 20,
    getProgress: (save) => (save.dormState?.lastDormActivityDay === save.academic.day ? 1 : 0),
  },
  {
    id: 'daily_deck_upgrade',
    title: 'Booster & Collection Check',
    category: 'Campus Life',
    description: 'Visit the Card Shop, Boutique, or win a new card on campus today.',
    targetCount: 1,
    rewardDp: 170,
    rewardRep: 4,
    rewardDormPoints: 12,
    rewardGiftId: 'gift_eggwich',
    getProgress: (save) =>
      (save.quests?.dailyExtraProgress?.shop_or_card_today ?? 0) >= 1 ? 1 : 0,
  },
  {
    id: 'daily_explore_walk',
    title: 'Island Patrol Walk',
    category: 'Campus Life',
    description: 'Explore 2 distinct districts or interiors during today’s schedule.',
    targetCount: 2,
    rewardDp: 160,
    rewardRep: 4,
    rewardDormPoints: 15,
    getProgress: (save) => Math.min(2, save.quests?.dailyExtraProgress?.maps_today ?? 0),
  },
];

export function getDailyActivitiesForDay(
  day: number,
  weekday: SchoolWeekday
): DailyActivityDef[] {
  // Always keep 1 Duel + 1 Social + 1 Rotating Study/Explore + 1 Dorm Routine (skipping required lecture on Sunday!)
  const pool = [...DAILY_ACTIVITY_POOL];
  const primary = weekday === 'Sun' ? pool[4] : pool[0];
  const duel = pool[1];
  const social = pool[2];
  const fourth = day % 2 === 0 ? pool[3] : pool[5];
  return [primary, duel, social, fourth];
}

export function getStoryObjectiveNote(save: SaveData): string {
  const ch = save.story?.chapter ?? save.storyChapter ?? 1;
  return (
    STORY_CHAPTERS.find((s) => s.chapter === ch)?.objective ??
    save.story?.objectiveText ??
    'Explore Duel Academy Island.'
  );
}
