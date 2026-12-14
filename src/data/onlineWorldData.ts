/**
 * Shared Phase 13 & Phase 14 Living World Data & Constants
 * Pure TypeScript shared by both `server.ts` and the Online frontend so world clocks,
 * shard capacities, emotes, clubs, dorm competitions, event calendars,
 * exploration spots, NPC roster/challenges, competitive rulesets, and activities remain consistent.
 */

import type {
  AcademicState,
  DormId,
  MapId,
  NpcDefinition,
  SchoolPeriod,
  SchoolWeekday,
  SeasonId,
  TimeOfDay,
  WeatherId,
} from '../types/game';
import {
  formatGameClock,
  formatSeasonDate,
  formatTimePhaseLabel,
  formatWeatherLabel,
  getSeasonForMonth,
  minuteToPeriod,
  minuteToTimeOfDay,
} from '../systems/academicSystem';

export const MAX_WORLD_INSTANCE_CAPACITY = 100;
export const MAP_SOFT_DENSITY_CAP = 35;
export const ONLINE_PLACEMENT_MATCHES = 5;

export type ClubCategory =
  | 'Deck-Building'
  | 'Fusion'
  | 'Ritual'
  | 'Competitive'
  | 'Casual'
  | 'Collection'
  | 'Tournament'
  | 'Social';

export type ClubRole = 'leader' | 'officer' | 'member';
export type OnlineTournamentFormat = 'single_elimination' | 'best_of_three' | 'round_robin';
export type OnlineRulesetId =
  | 'standard_8000'
  | 'best_of_three'
  | 'fusion_rush_4000'
  | 'retro_competitive'
  | 'tag_coop';
export type OnlineLeaderboardCategory =
  | 'ranked'
  | 'tournaments'
  | 'streaks'
  | 'dorms'
  | 'clubs'
  | 'events';

export const CLUB_CATEGORIES: ClubCategory[] = [
  'Deck-Building',
  'Fusion',
  'Ritual',
  'Competitive',
  'Casual',
  'Collection',
  'Tournament',
  'Social',
];

export const CLUB_EMBLEMS = [
  '🔥',
  '⚡',
  '🛡️',
  '🐉',
  '🌊',
  '✨',
  '🏆',
  '🃏',
] as const;

export interface OnlineRulesetMeta {
  id: OnlineRulesetId;
  label: string;
  shortLabel: string;
  description: string;
  lpMode: 4000 | 8000 | 16000;
  format: 'casual' | 'competitive';
  bestOf?: 1 | 3;
  mode: '1v1' | 'tag';
  requiresFusion?: boolean;
}

export const ONLINE_COMPETITIVE_RULESETS: Record<OnlineRulesetId, OnlineRulesetMeta> = {
  standard_8000: {
    id: 'standard_8000',
    label: 'Standard PvP (8000 LP)',
    shortLabel: 'Standard 8000',
    description: 'Classic Duel Academy 8000 LP single-game clash.',
    lpMode: 8000,
    format: 'casual',
    bestOf: 1,
    mode: '1v1',
  },
  retro_competitive: {
    id: 'retro_competitive',
    label: 'Ranked Retro Banlist (8000 LP)',
    shortLabel: 'Retro Banlist',
    description: 'Strict competitive banlist (40-60 card deck) for Ranked MMR & RP.',
    lpMode: 8000,
    format: 'competitive',
    bestOf: 1,
    mode: '1v1',
  },
  best_of_three: {
    id: 'best_of_three',
    label: 'Best-of-3 Championship Match',
    shortLabel: 'Best-of-3',
    description: 'Competitive Best-of-3 series — first duelist to 2 wins takes the match.',
    lpMode: 8000,
    format: 'competitive',
    bestOf: 3,
    mode: '1v1',
  },
  fusion_rush_4000: {
    id: 'fusion_rush_4000',
    label: 'GX Fusion Rush (4000 LP)',
    shortLabel: 'Fusion Rush 4000',
    description: 'Timed high-tempo 4000 LP format requiring at least 1 Fusion Monster or Polymerization.',
    lpMode: 4000,
    format: 'casual',
    bestOf: 1,
    mode: '1v1',
    requiresFusion: true,
  },
  tag_coop: {
    id: 'tag_coop',
    label: 'Tag Co-op Raid (16000 LP)',
    shortLabel: 'Tag 16000',
    description: 'Two duelists share 16,000 LP against the Cyber & Armed Tag Boss Duo.',
    lpMode: 16000,
    format: 'casual',
    bestOf: 1,
    mode: 'tag',
  },
};

export interface OnlineRankTierReward {
  divisionId: string;
  tierLabel: string;
  minRp: number;
  rewardDp: number;
  rewardTitle: string;
  rewardCosmetic?: string;
}

export const ONLINE_RANK_TIERS: OnlineRankTierReward[] = [
  {
    divisionId: 'bronze_beginner',
    tierLabel: 'Bronze Division',
    minRp: 0,
    rewardDp: 80,
    rewardTitle: 'Academy Challenger',
  },
  {
    divisionId: 'silver_rising',
    tierLabel: 'Ra Yellow Rising (150+ RP)',
    minRp: 150,
    rewardDp: 180,
    rewardTitle: 'Ra Yellow Tactician',
    rewardCosmetic: 'unlock_cyber_visor_mark',
  },
  {
    divisionId: 'gold_elite',
    tierLabel: 'Obelisk Ace (650+ RP)',
    minRp: 650,
    rewardDp: 320,
    rewardTitle: 'Obelisk Circuit Ace',
    rewardCosmetic: 'unlock_ancient_monocle',
  },
  {
    divisionId: 'platinum_master',
    tierLabel: 'Obelisk Master (1000+ RP)',
    minRp: 1000,
    rewardDp: 480,
    rewardTitle: 'Pro Circuit Master',
    rewardCosmetic: 'unlock_pro_coat',
  },
  {
    divisionId: 'diamond_legend',
    tierLabel: 'Diamond Sovereign (1500+ RP)',
    minRp: 1500,
    rewardDp: 800,
    rewardTitle: 'Diamond Sovereign',
    rewardCosmetic: 'unlock_champion_crown',
  },
];

export interface OnlineTournamentPreset {
  id: string;
  label: string;
  title: string;
  format: OnlineTournamentFormat;
  rulesetId: OnlineRulesetId;
  venueId: string;
  desc: string;
}

export const ONLINE_TOURNAMENT_PRESETS: OnlineTournamentPreset[] = [
  {
    id: 'academy_open',
    label: 'Academy Open',
    title: 'Duel Academy Open Cup',
    format: 'single_elimination',
    rulesetId: 'retro_competitive',
    venueId: 'world_summit_hall',
    desc: 'Fast 2-8 player single-elimination bracket.',
  },
  {
    id: 'bo3_championship',
    label: 'Bo3 Pro Series',
    title: 'Obelisk Bo3 Championship',
    format: 'best_of_three',
    rulesetId: 'best_of_three',
    venueId: 'championship_stadium',
    desc: 'Every bracket round decides winner by Best-of-3.',
  },
  {
    id: 'dorm_cup',
    label: 'Dorm Cup',
    title: 'Inter-Dorm Supremacy League',
    format: 'round_robin',
    rulesetId: 'retro_competitive',
    venueId: 'duel_arena_interior',
    desc: 'Round-robin league boosting Dorm Supremacy points.',
  },
  {
    id: 'club_cup',
    label: 'Club Invitational',
    title: 'Club Invitational Clash',
    format: 'single_elimination',
    rulesetId: 'fusion_rush_4000',
    venueId: 'duel_arena_mezzanine',
    desc: '4000 LP Fusion Rush Club showcase bracket.',
  },
];

export type OnlineEmoteId =
  | 'wave'
  | 'greeting'
  | 'laugh'
  | 'cheer'
  | 'applause'
  | 'thinking'
  | 'confused'
  | 'victory'
  | 'defeat'
  | 'duel_challenge'
  | 'follow_me'
  | 'wait'
  | 'dance'
  | 'sit'
  | 'stand';

export interface OnlineEmoteDef {
  id: OnlineEmoteId;
  label: string;
  bubbleText: string;
  badge: string;
  hangoutState?: 'sitting' | 'standing' | 'dancing';
}

export const ONLINE_EMOTES: OnlineEmoteDef[] = [
  { id: 'wave', label: 'Wave', bubbleText: '👋 *Waves hello!*', badge: '👋' },
  { id: 'greeting', label: 'Greeting', bubbleText: 'Get your game on!', badge: '🤝' },
  { id: 'cheer', label: 'Cheer', bubbleText: '📣 *Cheers loudly!*', badge: '📣' },
  { id: 'applause', label: 'Applause', bubbleText: '👏 *Bravo! Great duel!*', badge: '👏' },
  { id: 'laugh', label: 'Laugh', bubbleText: '😄 *Haha!*', badge: '😄' },
  { id: 'thinking', label: 'Thinking', bubbleText: '🤔 *Calculating plays...*', badge: '🤔' },
  { id: 'confused', label: 'Confused', bubbleText: '❓ *Wait, what?!*', badge: '❓' },
  { id: 'victory', label: 'Victory', bubbleText: '🏆 *Victory pose!*', badge: '🏆' },
  { id: 'defeat', label: 'Defeat', bubbleText: '😮‍💨 *Tough loss!*', badge: '😮‍💨' },
  { id: 'duel_challenge', label: 'Challenge', bubbleText: '⚔ *Ready to duel!*', badge: '⚔' },
  { id: 'follow_me', label: 'Follow Me', bubbleText: '🚩 *Follow me!*', badge: '🚩' },
  { id: 'wait', label: 'Wait', bubbleText: '✋ *Hold on a sec!*', badge: '✋' },
  { id: 'dance', label: 'Dance', bubbleText: '💃 *Academy groove!*', badge: '💃', hangoutState: 'dancing' },
  { id: 'sit', label: 'Sit', bubbleText: '🪑 *Takes a seat*', badge: '🪑', hangoutState: 'sitting' },
  { id: 'stand', label: 'Stand', bubbleText: '🧍 *Stands up*', badge: '🧍', hangoutState: 'standing' },
];

export const SITTABLE_PROP_KINDS = new Set<string>([
  'bench_h',
  'armchair',
  'dining_table',
  'duel_table',
  'gazebo_pergola',
  'campfire',
  'study_desk',
  'dorm_bed',
]);

export type OnlineDormId = Exclude<DormId, 'unassigned'>;

export interface OnlineDormMeta {
  id: OnlineDormId;
  name: string;
  shortName: string;
  motto: string;
  mapId: MapId;
  accentHex: string;
  badgeBg: string;
}

export const ONLINE_DORMS: Record<OnlineDormId, OnlineDormMeta> = {
  slifer: {
    id: 'slifer',
    name: 'Slifer Red',
    shortName: 'Slifer',
    motto: 'Heart of the Duel & Fearless Underdogs',
    mapId: 'slifer_district',
    accentHex: '#ef4444',
    badgeBg: '#7f1d1d',
  },
  ra: {
    id: 'ra',
    name: 'Ra Yellow',
    shortName: 'Ra',
    motto: 'Tactical Mastery & Analytical Precision',
    mapId: 'ra_district',
    accentHex: '#eab308',
    badgeBg: '#713f12',
  },
  obelisk: {
    id: 'obelisk',
    name: 'Obelisk Blue',
    shortName: 'Obelisk',
    motto: 'Elite Discipline & Championship Prestige',
    mapId: 'obelisk_district',
    accentHex: '#3b82f6',
    badgeBg: '#1e3a8a',
  },
};

export interface OnlineDormObjectiveDef {
  id: string;
  dormId: OnlineDormId | 'all';
  title: string;
  desc: string;
  requiredContrib: number;
  rewardDp: number;
  rewardXp: number;
  rewardDormPts: number;
}

export const ONLINE_DORM_OBJECTIVES: OnlineDormObjectiveDef[] = [
  {
    id: 'dorm_obj_banner',
    dormId: 'all',
    title: 'Dorm Banner Rally',
    desc: 'Contribute 25 Dorm Pts this cycle through duels, events, or activities.',
    requiredContrib: 25,
    rewardDp: 140,
    rewardXp: 70,
    rewardDormPts: 20,
  },
  {
    id: 'dorm_obj_vanguard',
    dormId: 'all',
    title: 'Campus Vanguard',
    desc: 'Contribute 75 Dorm Pts across Ranked, Casual, or NPC challenges.',
    requiredContrib: 75,
    rewardDp: 260,
    rewardXp: 130,
    rewardDormPts: 40,
  },
  {
    id: 'dorm_obj_champion',
    dormId: 'all',
    title: 'Honor of the Dorm',
    desc: 'Contribute 150 Dorm Pts to propel your Dorm in the weekly standings.',
    requiredContrib: 150,
    rewardDp: 420,
    rewardXp: 210,
    rewardDormPts: 70,
  },
];

export interface OnlineClubChallengeDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  kind: 'club_wins' | 'club_chat' | 'club_events';
  rewardClubXp: number;
  rewardClubPts: number;
  rewardMemberDp: number;
}

export const ONLINE_CLUB_CHALLENGES: OnlineClubChallengeDef[] = [
  {
    id: 'club_ch_sparring',
    title: 'Club PvP Victories',
    desc: 'Win 5 PvP or Tournament matches as club members.',
    target: 5,
    kind: 'club_wins',
    rewardClubXp: 180,
    rewardClubPts: 90,
    rewardMemberDp: 150,
  },
  {
    id: 'club_ch_meetup',
    title: 'Strategy Briefing',
    desc: 'Exchange 6 messages or announcements in Club chat.',
    target: 6,
    kind: 'club_chat',
    rewardClubXp: 120,
    rewardClubPts: 60,
    rewardMemberDp: 100,
  },
  {
    id: 'club_ch_events',
    title: 'Academy Representation',
    desc: 'Participate in 3 World Events or Bracket matches as club members.',
    target: 3,
    kind: 'club_events',
    rewardClubXp: 220,
    rewardClubPts: 120,
    rewardMemberDp: 180,
  },
];

export interface OnlineClubPerk {
  level: number;
  title: string;
  perkDesc: string;
}

export const ONLINE_CLUB_PERKS: OnlineClubPerk[] = [
  { level: 1, title: 'Chartered Society', perkDesc: 'Dedicated Club Chat & Member Roster (up to 100).' },
  { level: 2, title: 'Unified Banner', perkDesc: '+15% Club Points earned from PvP victories.' },
  { level: 3, title: 'Tactical Archive', perkDesc: 'Weekly Club Challenges unlock bonus DP payouts.' },
  { level: 5, title: 'Vanguard Prestige', perkDesc: 'Club Emblem featured in Championship Leaderboards.' },
];

export function computeClubLevelFromXp(xp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
} {
  let level = 1;
  let rem = Math.max(0, Math.floor(xp || 0));
  while (level < 20) {
    const need = 150 + (level - 1) * 100;
    if (rem < need) {
      return { level, xpIntoLevel: rem, xpForNext: need };
    }
    rem -= need;
    level += 1;
  }
  return { level: 20, xpIntoLevel: rem, xpForNext: 2050 };
}

export interface OnlineTravelZone {
  mapId: MapId;
  label: string;
  region: 'Campus Core' | 'Dorms' | 'Academy Hall' | 'Island Wilds' | 'Special Venues';
  transportLabel?: string;
}

export const ONLINE_TRAVEL_ZONES: OnlineTravelZone[] = [
  { mapId: 'academy_plaza', label: 'Central Campus Plaza', region: 'Campus Core', transportLabel: 'Campus Hub' },
  { mapId: 'academy_harbor', label: 'Southern Harbor', region: 'Campus Core', transportLabel: 'KaibaCorp Ferry' },
  { mapId: 'harbor_bridge', label: 'Harbor Bridge Walk', region: 'Campus Core', transportLabel: 'Harbor Causeway' },
  { mapId: 'slifer_district', label: 'Slifer Red District', region: 'Dorms', transportLabel: 'Slifer Cliff Path' },
  { mapId: 'slifer_dorm_interior', label: 'Slifer Dorm Common Hall', region: 'Dorms' },
  { mapId: 'ra_district', label: 'Ra Yellow District', region: 'Dorms', transportLabel: 'Ra Courtyard Tram' },
  { mapId: 'ra_dorm_interior', label: 'Ra Dorm Lobby', region: 'Dorms' },
  { mapId: 'obelisk_district', label: 'Obelisk Blue District', region: 'Dorms', transportLabel: 'Obelisk Shuttle' },
  { mapId: 'obelisk_boys_lounge', label: 'Obelisk Lounge', region: 'Dorms' },
  { mapId: 'academy_lobby', label: 'Main Academy Hall (1F)', region: 'Academy Hall' },
  { mapId: 'academy_classroom', label: 'Classroom 301', region: 'Academy Hall' },
  { mapId: 'academy_library', label: 'Academy Library (3F)', region: 'Academy Hall' },
  { mapId: 'academy_cafeteria', label: 'Campus Cafeteria', region: 'Academy Hall' },
  { mapId: 'duel_arena_interior', label: 'Academy Duel Arena', region: 'Special Venues' },
  { mapId: 'duel_arena_mezzanine', label: 'Duel Arena Mezzanine (Spectator Deck)', region: 'Special Venues' },
  { mapId: 'card_shop_interior', label: 'Card Shop', region: 'Academy Hall' },
  { mapId: 'clothing_boutique_interior', label: 'Academy Boutique', region: 'Academy Hall' },
  { mapId: 'championship_stadium', label: 'Global Championship Stadium', region: 'Special Venues' },
  { mapId: 'underground_vault', label: 'Harbor Smuggler Pit', region: 'Special Venues' },
  { mapId: 'beach_cove', label: 'Sunset Beach Cove', region: 'Island Wilds', transportLabel: 'Coastal Trail' },
  { mapId: 'forest_lake', label: 'Mist Forest Lake', region: 'Island Wilds', transportLabel: 'Forest Path' },
  { mapId: 'spirit_cavern', label: 'Spirit Cavern', region: 'Island Wilds' },
  { mapId: 'volcano_ridge', label: 'Volcano Ridge', region: 'Island Wilds', transportLabel: 'Volcano Lift' },
  { mapId: 'abandoned_grounds', label: 'Abandoned Dorm Grounds', region: 'Island Wilds' },
  { mapId: 'misty_spirit_isle', label: 'Misty Spirit Isle', region: 'Island Wilds', transportLabel: 'Mist Skiff' },
  { mapId: 'domino_station', label: 'Domino City Station (Monorail)', region: 'Special Venues', transportLabel: 'Mainland Ferry' },
];

export function computeOnlineXpForNextLevel(level: number): number {
  return Math.max(100, Math.floor(100 + (level - 1) * 65 + Math.pow(Math.max(0, level - 1), 1.35) * 18));
}

export function computeOnlineLevelFromXp(totalXp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
} {
  let lvl = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (lvl < 99) {
    const need = computeOnlineXpForNextLevel(lvl);
    if (remaining < need) {
      return { level: lvl, xpIntoLevel: remaining, xpForNext: need };
    }
    remaining -= need;
    lvl += 1;
  }
  return { level: 99, xpIntoLevel: remaining, xpForNext: computeOnlineXpForNextLevel(99) };
}

export interface ServerAcademicClock {
  enrolled: boolean;
  day: number;
  weekday: SchoolWeekday;
  period: SchoolPeriod;
  timeOfDay: TimeOfDay;
  minuteOfDay: number;
  month: number;
  dayOfMonth: number;
  season: SeasonId;
  weather: WeatherId;
  gpa: number;
  clockLabel: string;
  dateLabel: string;
  phaseLabel: string;
  weatherLabel: string;
}

/**
 * Deterministic Academy World Clock synchronized across server and all connected clients.
 * Cycles 1 in-game day every 96 real minutes (15 in-game minutes per real minute).
 */
export function computeServerAcademicState(nowMs = Date.now()): ServerAcademicClock {
  const weekdays: SchoolWeekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weathers: WeatherId[] = ['clear', 'breeze', 'clear', 'cloudy', 'breeze', 'rain', 'clear'];

  const totalGameMinutes = Math.floor((nowMs / 1000) * 0.25); // 15 game-min per real-min
  const dayNumber = Math.floor(totalGameMinutes / 1440);
  const minuteOfDay = ((totalGameMinutes % 1440) + 1440) % 1440;
  const weekday = weekdays[dayNumber % weekdays.length];
  const month = ((Math.floor(dayNumber / 28) + 3) % 12) + 1;
  const dayOfMonth = (dayNumber % 28) + 1;
  const season = getSeasonForMonth(month);
  const timeOfDay = minuteToTimeOfDay(minuteOfDay);
  const period = minuteToPeriod(minuteOfDay);
  const weatherSlot = Math.floor(totalGameMinutes / 360);
  const weather = weathers[weatherSlot % weathers.length];

  const base = {
    enrolled: true,
    day: (dayNumber % 360) + 1,
    weekday,
    period,
    timeOfDay,
    minuteOfDay,
    month,
    dayOfMonth,
    season,
    weather,
    gpa: 3.4,
  };

  return {
    ...base,
    clockLabel: formatGameClock(minuteOfDay),
    dateLabel: formatSeasonDate(base as unknown as AcademicState),
    phaseLabel: formatTimePhaseLabel(timeOfDay),
    weatherLabel: formatWeatherLabel(weather),
  };
}

export interface OnlineActivityDef {
  id: string;
  cadence: 'daily' | 'weekly';
  title: string;
  desc: string;
  kind:
    | 'play_pvp'
    | 'win_pvp'
    | 'win_npc'
    | 'visit_zones'
    | 'attend_exhibition'
    | 'club_activity'
    | 'explore_spot'
    | 'coop_explore'
    | 'tournament_match';
  target: number;
  rewardDp: number;
  rewardXp: number;
  rewardDormPts: number;
}

export const ONLINE_ACTIVITIES: OnlineActivityDef[] = [
  {
    id: 'daily_pvp_duel',
    cadence: 'daily',
    title: 'Daily Campus Clash',
    desc: 'Complete 1 PvP duel or Tag Duel against human duelists.',
    kind: 'play_pvp',
    target: 1,
    rewardDp: 180,
    rewardXp: 90,
    rewardDormPts: 25,
  },
  {
    id: 'daily_npc_sparring',
    cadence: 'daily',
    title: 'Academy Sparring Drill',
    desc: 'Defeat 1 Duel Academy NPC Duelist in Online Mode.',
    kind: 'win_npc',
    target: 1,
    rewardDp: 140,
    rewardXp: 75,
    rewardDormPts: 20,
  },
  {
    id: 'daily_island_patrol',
    cadence: 'daily',
    title: 'Island Explorer Route',
    desc: 'Visit 3 distinct island zones today.',
    kind: 'visit_zones',
    target: 3,
    rewardDp: 110,
    rewardXp: 60,
    rewardDormPts: 15,
  },
  {
    id: 'daily_exhibition_cheer',
    cadence: 'daily',
    title: 'Exhibition Supporter',
    desc: 'Cheer or spectate at an Arena or Harbor Duel Exhibition.',
    kind: 'attend_exhibition',
    target: 1,
    rewardDp: 100,
    rewardXp: 55,
    rewardDormPts: 15,
  },
  {
    id: 'daily_coop_expedition',
    cadence: 'daily',
    title: 'Squad Scout Bonus',
    desc: 'Discover a landmark while another duelist or party member shares the zone.',
    kind: 'coop_explore',
    target: 1,
    rewardDp: 160,
    rewardXp: 85,
    rewardDormPts: 25,
  },
  {
    id: 'weekly_ranked_circuit',
    cadence: 'weekly',
    title: 'Weekly Pro Circuit',
    desc: 'Win 3 PvP duels across any Online Duel mode.',
    kind: 'win_pvp',
    target: 3,
    rewardDp: 450,
    rewardXp: 240,
    rewardDormPts: 80,
  },
  {
    id: 'weekly_club_rally',
    cadence: 'weekly',
    title: 'Club Spirit Rally',
    desc: 'Participate in 2 club chat messages or club activities.',
    kind: 'club_activity',
    target: 2,
    rewardDp: 250,
    rewardXp: 150,
    rewardDormPts: 50,
  },
  {
    id: 'weekly_relic_hunt',
    cadence: 'weekly',
    title: 'Island Relic Hunter',
    desc: 'Discover 2 World Event landmarks or exploration markers.',
    kind: 'explore_spot',
    target: 2,
    rewardDp: 320,
    rewardXp: 180,
    rewardDormPts: 60,
  },
  {
    id: 'weekly_tournament_entrant',
    cadence: 'weekly',
    title: 'Bracket Contender',
    desc: 'Complete 1 live Online Tournament bracket match.',
    kind: 'tournament_match',
    target: 1,
    rewardDp: 380,
    rewardXp: 210,
    rewardDormPts: 75,
  },
];

export function getActivityPeriodKeys(nowMs = Date.now()): {
  dailyKey: string;
  weeklyKey: string;
} {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const dailyKey = `${y}-${m}-${day}`;

  // ISO week number
  const tmp = new Date(Date.UTC(y, d.getUTCMonth(), d.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  const weeklyKey = `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  return { dailyKey, weeklyKey };
}

export interface OnlineWorldEventDef {
  id: string;
  title: string;
  category: 'Daily' | 'Weekly' | 'Special' | 'Seasonal' | 'Exhibition' | 'Tournament';
  mapId: MapId;
  locationLabel: string;
  description: string;
  rulesSummary: string;
  rewardSummary: string;
  rewardDp: number;
  rewardXp: number;
  rewardDormPts: number;
  featuredNpcId?: string;
}

export interface OnlineWorldEventInstance extends OnlineWorldEventDef {
  status: 'live' | 'upcoming' | 'ended';
  startsAt: string;
  endsAt: string;
  participantCount: number;
  cheerCount: number;
  userRegistered: boolean;
  userClaimed: boolean;
}

export const WORLD_EVENT_TEMPLATES: OnlineWorldEventDef[] = [
  {
    id: 'harbor_duel_exhibition',
    title: 'Harbor Duel Exhibition',
    category: 'Exhibition',
    mapId: 'academy_harbor',
    locationLabel: 'Southern Harbor Pier',
    description: 'Open-air exhibition matches by the KaibaCorp Ferry. Duel, spectate, or cheer from the pier!',
    rulesSummary: 'Standard 8000 LP · Spectating & Cheering grants participation credit.',
    rewardSummary: '+180 DP · +110 XP · +30 Dorm Pts',
    rewardDp: 180,
    rewardXp: 110,
    rewardDormPts: 30,
    featuredNpcId: 'harbor_scout',
  },
  {
    id: 'beach_cove_cup',
    title: 'Sunset Beach Cove Open',
    category: 'Special',
    mapId: 'beach_cove',
    locationLabel: 'Sunset Beach Cove',
    description: 'Coastal showcase on the southern sands featuring wave-deck challengers and beach hangouts.',
    rulesSummary: 'Casual or Competitive decks · Earn bonus XP on Beach Cove matches.',
    rewardSummary: '+220 DP · +140 XP · +35 Dorm Pts',
    rewardDp: 220,
    rewardXp: 140,
    rewardDormPts: 35,
    featuredNpcId: 'bastion',
  },
  {
    id: 'dorm_supremacy_rally',
    title: 'Inter-Dorm Supremacy Rally',
    category: 'Weekly',
    mapId: 'academy_plaza',
    locationLabel: 'Central Campus Plaza',
    description: 'Slifer Red, Ra Yellow, and Obelisk Blue clash across campus to lead the weekly Dorm Standings!',
    rulesSummary: 'All PvP & NPC wins contribute Dorm Points to your affiliated dorm.',
    rewardSummary: '+260 DP · +160 XP · +50 Dorm Pts',
    rewardDp: 260,
    rewardXp: 160,
    rewardDormPts: 50,
    featuredNpcId: 'jaden',
  },
  {
    id: 'mystery_volcano_duelist',
    title: 'Mystery Duelist: Volcano Ridge',
    category: 'Daily',
    mapId: 'volcano_ridge',
    locationLabel: 'Volcano Ridge Overlook',
    description: 'A high-tier challenger awaits bold duelists along the geothermal ridge.',
    rulesSummary: 'Challenge Kaito or Zane on the Volcano trail or inspect the summit marker.',
    rewardSummary: '+240 DP · +150 XP · +40 Dorm Pts',
    rewardDp: 240,
    rewardXp: 150,
    rewardDormPts: 40,
    featuredNpcId: 'kaito',
  },
  {
    id: 'arena_grand_exhibition',
    title: 'Grand Arena Pro Showcase',
    category: 'Tournament',
    mapId: 'duel_arena_interior',
    locationLabel: 'Academy Duel Arena',
    description: 'Spotlight matches in the main stadium with live spectator cheering and commentator feeds.',
    rulesSummary: 'Spectate or compete in the Duel Arena for live Exhibition rewards.',
    rewardSummary: '+300 DP · +190 XP · +45 Dorm Pts',
    rewardDp: 300,
    rewardXp: 190,
    rewardDormPts: 45,
    featuredNpcId: 'zane',
  },
  {
    id: 'gx_fusion_festival',
    title: 'GX Fusion Circuit Festival',
    category: 'Seasonal',
    mapId: 'championship_stadium',
    locationLabel: 'Championship Stadium',
    description: 'Season 1 marquee island celebration rewarding Fusion duels, club exhibitions, and island discoveries.',
    rulesSummary: 'Seasonal circuit open all week across Duel Academy Island.',
    rewardSummary: '+350 DP · +220 XP · +60 Dorm Pts',
    rewardDp: 350,
    rewardXp: 220,
    rewardDormPts: 60,
    featuredNpcId: 'alexis',
  },
  {
    id: 'academy_club_festival',
    title: 'Academy Club Exhibition Festival',
    category: 'Weekly',
    mapId: 'academy_lobby',
    locationLabel: 'Main Academy Hall',
    description: 'Chartered Duel Clubs gather in the Main Hall for showcase matches, recruitment, and club rallies!',
    rulesSummary: 'Register or cheer in the Main Hall to boost both Dorm & Club standings.',
    rewardSummary: '+240 DP · +150 XP · +45 Dorm Pts',
    rewardDp: 240,
    rewardXp: 150,
    rewardDormPts: 45,
    featuredNpcId: 'crowler',
  },
  {
    id: 'coop_discovery_surge',
    title: 'Island Co-op Exploration Surge',
    category: 'Special',
    mapId: 'forest_lake',
    locationLabel: 'Mist Forest Lake',
    description: 'Squad up with duelists in the wilds! Shared exploration zones award party bonus DP.',
    rulesSummary: 'Travel with friends or party members to claim co-op landmark discoveries.',
    rewardSummary: '+220 DP · +150 XP · +40 Dorm Pts',
    rewardDp: 220,
    rewardXp: 150,
    rewardDormPts: 40,
    featuredNpcId: 'syrus',
  },
  {
    id: 'timed_ranked_qualifier',
    title: 'World Summit Ranked Qualifier',
    category: 'Tournament',
    mapId: 'duel_arena_mezzanine',
    locationLabel: 'Duel Arena Mezzanine',
    description: 'Competitive banlist and Best-of-3 qualifiers warming up for Season 1 Championship crowns.',
    rulesSummary: 'Play Ranked or Best-of-3 matches and cheer live bracket contenders.',
    rewardSummary: '+320 DP · +200 XP · +55 Dorm Pts',
    rewardDp: 320,
    rewardXp: 200,
    rewardDormPts: 55,
    featuredNpcId: 'tourney_contender_1',
  },
];

export function computeWorldEventScheduleWindows(nowMs = Date.now()): Array<{
  def: OnlineWorldEventDef;
  status: 'live' | 'upcoming' | 'ended';
  startsAt: string;
  endsAt: string;
}> {
  const hourMs = 3_600_000;
  const anchorHour = Math.floor(nowMs / hourMs) * hourMs;
  const rotationIdx = Math.floor(nowMs / hourMs) % WORLD_EVENT_TEMPLATES.length;

  return WORLD_EVENT_TEMPLATES.map((def, i) => {
    const rel = (i - rotationIdx + WORLD_EVENT_TEMPLATES.length) % WORLD_EVENT_TEMPLATES.length;
    if (rel < 3) {
      return {
        def,
        status: 'live',
        startsAt: new Date(anchorHour).toISOString(),
        endsAt: new Date(anchorHour + 2 * hourMs).toISOString(),
      };
    }
    if (rel < 6) {
      return {
        def,
        status: 'upcoming',
        startsAt: new Date(anchorHour + 2 * hourMs).toISOString(),
        endsAt: new Date(anchorHour + 4 * hourMs).toISOString(),
      };
    }
    return {
      def,
      status: 'ended',
      startsAt: new Date(anchorHour - 2 * hourMs).toISOString(),
      endsAt: new Date(anchorHour).toISOString(),
    };
  });
}

export interface OnlineExplorationSpot {
  id: string;
  title: string;
  district: 'Campus Core' | 'Dorms' | 'Academy Hall' | 'Special Venues' | 'Island Wilds';
  rarity: 'Common' | 'Rare' | 'Mythic';
  mapId: MapId;
  x: number;
  y: number;
  hint: string;
  rewardDp: number;
  rewardXp: number;
  partyBonusDp: number;
  rewardTitle?: string;
  rewardCosmetic?: string;
}

export const ONLINE_EXPLORATION_SPOTS: OnlineExplorationSpot[] = [
  {
    id: 'spot_harbor_lighthouse',
    title: 'Harbor Lighthouse Beacon',
    district: 'Campus Core',
    rarity: 'Common',
    mapId: 'academy_harbor',
    x: 30,
    y: 5,
    hint: 'Inspect the KaibaCorp Lighthouse on the eastern pier of Southern Harbor.',
    rewardDp: 120,
    rewardXp: 70,
    partyBonusDp: 35,
  },
  {
    id: 'spot_plaza_monument',
    title: 'Academy Founder Monument',
    district: 'Campus Core',
    rarity: 'Common',
    mapId: 'academy_plaza',
    x: 21,
    y: 17,
    hint: 'Visit the central Duel Academy Monument in Campus Plaza.',
    rewardDp: 100,
    rewardXp: 60,
    partyBonusDp: 30,
  },
  {
    id: 'spot_beach_treasure',
    title: 'Sunset Cove Drift Cache',
    district: 'Island Wilds',
    rarity: 'Rare',
    mapId: 'beach_cove',
    x: 35,
    y: 15,
    hint: 'Search the eastern shoreline chest in Sunset Beach Cove.',
    rewardDp: 160,
    rewardXp: 95,
    partyBonusDp: 45,
  },
  {
    id: 'spot_forest_shrine',
    title: 'Mist Lake Spirit Altar',
    district: 'Island Wilds',
    rarity: 'Rare',
    mapId: 'forest_lake',
    x: 17,
    y: 3,
    hint: 'Explore the north lakeside portal stone in Mist Forest Lake.',
    rewardDp: 175,
    rewardXp: 105,
    partyBonusDp: 50,
  },
  {
    id: 'spot_volcano_summit',
    title: 'Geothermal Caldera Crest',
    district: 'Island Wilds',
    rarity: 'Mythic',
    mapId: 'volcano_ridge',
    x: 13,
    y: 17,
    hint: 'Reach the upper trail overlooking the Volcano Ridge overlook.',
    rewardDp: 200,
    rewardXp: 120,
    partyBonusDp: 60,
    rewardTitle: 'Island Pathfinder',
  },
  {
    id: 'spot_arena_mezzanine',
    title: 'Duel Arena VIP Overlook',
    district: 'Special Venues',
    rarity: 'Rare',
    mapId: 'duel_arena_mezzanine',
    x: 10,
    y: 6,
    hint: 'Visit the Duel Arena Mezzanine spectator deck.',
    rewardDp: 150,
    rewardXp: 90,
    partyBonusDp: 45,
  },
  {
    id: 'spot_slifer_cliff',
    title: 'Slifer Cliff Campfire Crest',
    district: 'Dorms',
    rarity: 'Common',
    mapId: 'slifer_district',
    x: 20,
    y: 14,
    hint: 'Explore the heart of Slifer Red Dormitory overlooking the cliffside.',
    rewardDp: 130,
    rewardXp: 75,
    partyBonusDp: 35,
    rewardCosmetic: 'unlock_crimson_flare',
  },
  {
    id: 'spot_ra_courtyard',
    title: 'Ra Yellow Sundial Plaza',
    district: 'Dorms',
    rarity: 'Common',
    mapId: 'ra_district',
    x: 20,
    y: 14,
    hint: 'Examine the Ra Yellow Honor Courtyard fountain.',
    rewardDp: 135,
    rewardXp: 80,
    partyBonusDp: 35,
  },
  {
    id: 'spot_obelisk_plaza',
    title: 'Obelisk Sea-Marble Pillar',
    district: 'Dorms',
    rarity: 'Rare',
    mapId: 'obelisk_district',
    x: 24,
    y: 16,
    hint: 'Step into the grand marble promenade of the Obelisk Blue District.',
    rewardDp: 155,
    rewardXp: 90,
    partyBonusDp: 45,
    rewardCosmetic: 'unlock_kaiser_scarf',
  },
  {
    id: 'spot_library_archive',
    title: 'Restricted Fusion Folio',
    district: 'Academy Hall',
    rarity: 'Rare',
    mapId: 'academy_library',
    x: 13,
    y: 8,
    hint: 'Check the upper duel-strategy stacks inside Academy Library (3F).',
    rewardDp: 150,
    rewardXp: 95,
    partyBonusDp: 40,
  },
  {
    id: 'spot_cafeteria_counter',
    title: 'Golden Eggwich Legend Plaque',
    district: 'Academy Hall',
    rarity: 'Common',
    mapId: 'academy_cafeteria',
    x: 14,
    y: 8,
    hint: 'Visit the Campus Cafeteria during any period to spot Dorothy’s plaque.',
    rewardDp: 125,
    rewardXp: 70,
    partyBonusDp: 35,
  },
  {
    id: 'spot_rooftop_view',
    title: 'Academy Rooftop Wind Vane',
    district: 'Academy Hall',
    rarity: 'Rare',
    mapId: 'academy_rooftop',
    x: 15,
    y: 9,
    hint: 'Climb to the Main Academy Rooftop for a panoramic island vista.',
    rewardDp: 170,
    rewardXp: 100,
    partyBonusDp: 50,
  },
  {
    id: 'spot_championship_stage',
    title: 'World Summit Duel Podium',
    district: 'Special Venues',
    rarity: 'Mythic',
    mapId: 'championship_stadium',
    x: 15,
    y: 11,
    hint: 'Stand center-stage inside Global Championship Stadium.',
    rewardDp: 220,
    rewardXp: 130,
    partyBonusDp: 65,
    rewardTitle: 'Summit Contender',
    rewardCosmetic: 'unlock_gold_disk',
  },
  {
    id: 'spot_spirit_cavern_crystal',
    title: 'Resonant Spirit Geode',
    district: 'Island Wilds',
    rarity: 'Rare',
    mapId: 'spirit_cavern',
    x: 15,
    y: 12,
    hint: 'Investigate the glowing Spirit Cavern crystal chamber.',
    rewardDp: 185,
    rewardXp: 110,
    partyBonusDp: 50,
  },
  {
    id: 'spot_abandoned_bunker',
    title: 'Abandoned Dorm Time Capsule',
    district: 'Island Wilds',
    rarity: 'Mythic',
    mapId: 'abandoned_grounds',
    x: 20,
    y: 14,
    hint: 'Walk past the shadowed courtyard of the Abandoned Dorm Grounds.',
    rewardDp: 210,
    rewardXp: 125,
    partyBonusDp: 60,
    rewardCosmetic: 'unlock_shadow_crest',
  },
  {
    id: 'spot_misty_isle_altar',
    title: 'Misty Spirit Isle Tide Seal',
    district: 'Island Wilds',
    rarity: 'Mythic',
    mapId: 'misty_spirit_isle',
    x: 13,
    y: 9,
    hint: 'Discover the ancient Tidal Seal on Misty Spirit Isle.',
    rewardDp: 250,
    rewardXp: 150,
    partyBonusDp: 75,
    rewardTitle: 'Spirit Navigator',
    rewardCosmetic: 'unlock_sacred_mantle',
  },
];

export type OnlineNpcTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | 'Elite' | 'Legendary';

export interface OnlineNpcRosterEntry {
  npcId: string;
  name: string;
  tier: OnlineNpcTier;
  aiDifficulty: 'rookie' | 'rival' | 'boss';
  mapId: MapId;
  deckTheme: string;
  rewardDp: number;
  rewardXp: number;
  dailyBonusDp: number;
}

export const ONLINE_NPC_ROSTER: OnlineNpcRosterEntry[] = [
  { npcId: 'plaza_rookie', name: 'Leo', tier: 'Beginner', aiDifficulty: 'rookie', mapId: 'academy_plaza', deckTheme: 'Slifer Starter Beatdown', rewardDp: 110, rewardXp: 55, dailyBonusDp: 50 },
  { npcId: 'harbor_scout', name: 'Toby', tier: 'Beginner', aiDifficulty: 'rookie', mapId: 'academy_harbor', deckTheme: 'Harbor Sea Beatdown', rewardDp: 120, rewardXp: 60, dailyBonusDp: 50 },
  { npcId: 'syrus', name: 'Syrus Truesdale', tier: 'Beginner', aiDifficulty: 'rookie', mapId: 'slifer_district', deckTheme: 'Vehicroid / Machine Tactician', rewardDp: 135, rewardXp: 70, dailyBonusDp: 60 },
  { npcId: 'mindy', name: 'Mindy', tier: 'Intermediate', aiDifficulty: 'rival', mapId: 'obelisk_district', deckTheme: 'Fairy Light Control', rewardDp: 145, rewardXp: 75, dailyBonusDp: 60 },
  { npcId: 'jasmine', name: 'Jasmine', tier: 'Intermediate', aiDifficulty: 'rival', mapId: 'obelisk_district', deckTheme: 'Sacred Light Tempo', rewardDp: 145, rewardXp: 75, dailyBonusDp: 60 },
  { npcId: 'slifer_sparring_1', name: 'Ryo', tier: 'Intermediate', aiDifficulty: 'rival', mapId: 'slifer_district', deckTheme: 'Elemental HERO Sparring', rewardDp: 150, rewardXp: 80, dailyBonusDp: 65 },
  { npcId: 'ra_tactics_duelist', name: 'Tyson', tier: 'Intermediate', aiDifficulty: 'rival', mapId: 'ra_district', deckTheme: 'Ancient Gear Discipline', rewardDp: 155, rewardXp: 80, dailyBonusDp: 65 },
  { npcId: 'library_scholar', name: 'Devon', tier: 'Advanced', aiDifficulty: 'rival', mapId: 'academy_library', deckTheme: 'Cyber Angel Rituals', rewardDp: 170, rewardXp: 90, dailyBonusDp: 75 },
  { npcId: 'bastion', name: 'Bastion Misawa', tier: 'Advanced', aiDifficulty: 'rival', mapId: 'ra_dorm_interior', deckTheme: 'Water Dragon Formula', rewardDp: 185, rewardXp: 100, dailyBonusDp: 80 },
  { npcId: 'alexis', name: 'Alexis Rhodes', tier: 'Advanced', aiDifficulty: 'rival', mapId: 'duel_arena_interior', deckTheme: 'Cyber Angel Ritual Rush', rewardDp: 190, rewardXp: 105, dailyBonusDp: 85 },
  { npcId: 'jaden', name: 'Jaden Yuki', tier: 'Expert', aiDifficulty: 'rival', mapId: 'slifer_dorm_interior', deckTheme: 'Elemental HERO Fusion', rewardDp: 210, rewardXp: 115, dailyBonusDp: 95 },
  { npcId: 'chazz', name: 'Chazz Princeton', tier: 'Expert', aiDifficulty: 'rival', mapId: 'obelisk_boys_lounge', deckTheme: 'Armed Dragon Assault', rewardDp: 215, rewardXp: 120, dailyBonusDp: 95 },
  { npcId: 'crowler', name: 'Dr. Vellian Crowler', tier: 'Expert', aiDifficulty: 'boss', mapId: 'academy_lobby', deckTheme: 'Ancient Gear Golem Siege', rewardDp: 225, rewardXp: 125, dailyBonusDp: 100 },
  { npcId: 'tourney_contender_1', name: 'Soren', tier: 'Elite', aiDifficulty: 'boss', mapId: 'duel_arena_mezzanine', deckTheme: 'Dragon Strike Circuit', rewardDp: 245, rewardXp: 135, dailyBonusDp: 110 },
  { npcId: 'kaito', name: 'Kaito Vance', tier: 'Elite', aiDifficulty: 'boss', mapId: 'volcano_ridge', deckTheme: 'Armed Vanguard Control', rewardDp: 260, rewardXp: 145, dailyBonusDp: 120 },
  { npcId: 'zane', name: 'Zane Truesdale', tier: 'Elite', aiDifficulty: 'boss', mapId: 'championship_stadium', deckTheme: 'Cyber End Power Bond', rewardDp: 280, rewardXp: 160, dailyBonusDp: 130 },
  { npcId: 'legend_mist_siren', name: 'Siren Asteria', tier: 'Legendary', aiDifficulty: 'boss', mapId: 'misty_spirit_isle', deckTheme: 'Misty Tide Mythic', rewardDp: 340, rewardXp: 190, dailyBonusDp: 150 },
  { npcId: 'legend_apex_champion', name: 'Apex Champion', tier: 'Legendary', aiDifficulty: 'boss', mapId: 'championship_stadium', deckTheme: 'Grand Summit Overlord', rewardDp: 380, rewardXp: 210, dailyBonusDp: 175 },
];

export interface OnlineNpcChallengeDef {
  id: string;
  npcId: string;
  title: string;
  desc: string;
  lpMode: 4000 | 8000;
  format: 'casual' | 'competitive';
  maxTurns?: number;
  minRemainingLp?: number;
  rewardDp: number;
  rewardXp: number;
  rewardTitle?: string;
  rewardCosmetic?: string;
}

export const ONLINE_NPC_CHALLENGES: OnlineNpcChallengeDef[] = [
  {
    id: 'npc_ch_speed_jaden',
    npcId: 'jaden',
    title: 'Slifer Hero Speed Trial',
    desc: 'Defeat Jaden Yuki in 4000 LP Speed Rules within 7 turns.',
    lpMode: 4000,
    format: 'casual',
    maxTurns: 7,
    rewardDp: 260,
    rewardXp: 140,
    rewardTitle: 'Fusion Turbo',
  },
  {
    id: 'npc_ch_clean_alexis',
    npcId: 'alexis',
    title: 'Flawless Ritual Counter',
    desc: 'Defeat Alexis Rhodes (8000 LP) while keeping at least 6000 LP.',
    lpMode: 8000,
    format: 'casual',
    minRemainingLp: 6000,
    rewardDp: 280,
    rewardXp: 150,
    rewardTitle: 'Obelisk Precision',
  },
  {
    id: 'npc_ch_blitz_chazz',
    npcId: 'chazz',
    title: 'Out-Chazz Blitz',
    desc: 'Defeat Chazz Princeton in 4000 LP Speed Rules within 6 turns.',
    lpMode: 4000,
    format: 'casual',
    maxTurns: 6,
    rewardDp: 290,
    rewardXp: 160,
  },
  {
    id: 'npc_ch_comp_crowler',
    npcId: 'crowler',
    title: 'Faculty Banlist Exam',
    desc: 'Defeat Dr. Crowler using a strictly Competitive Banlist deck (8000 LP).',
    lpMode: 8000,
    format: 'competitive',
    rewardDp: 320,
    rewardXp: 180,
    rewardTitle: 'Dean’s Honor Roll',
  },
  {
    id: 'npc_ch_cyber_zane',
    npcId: 'zane',
    title: 'Kaiser Endurance Test',
    desc: 'Defeat Zane Truesdale (8000 LP) with at least 4000 LP remaining.',
    lpMode: 8000,
    format: 'competitive',
    minRemainingLp: 4000,
    rewardDp: 380,
    rewardXp: 210,
    rewardCosmetic: 'unlock_pro_coat',
  },
  {
    id: 'npc_ch_legend_siren',
    npcId: 'legend_mist_siren',
    title: 'Tide Altar Ascension',
    desc: 'Defeat Legendary Siren Asteria under Competitive Rules (8000 LP).',
    lpMode: 8000,
    format: 'competitive',
    rewardDp: 450,
    rewardXp: 250,
    rewardTitle: 'Siren Conqueror',
    rewardCosmetic: 'unlock_pharaoh_spikes',
  },
];

export const ONLINE_DUELIST_NPC_IDS = new Set<string>([
  ...ONLINE_NPC_ROSTER.map((r) => r.npcId),
  'pro_arena_ace',
  'obelisk_honor_duelist',
  'nightshroud',
  'camula',
  'kagemaru',
  'legend_priest_seto',
  'legend_dr_kronos',
  'legend_pharaoh_echo',
]);

export function canChallengeNpcOnline(npc: NpcDefinition): boolean {
  if (ONLINE_DUELIST_NPC_IDS.has(npc.id)) return true;
  return Object.values(npc.dialogue ?? {}).some((node) => Boolean(node.openShowcaseOpponent));
}

export function buildOnlineNpcGreeting(
  npc: NpcDefinition,
  ctx: {
    playerName: string;
    onlineRank: string;
    onlineLevel: number;
    onlineWins: number;
    dormName: string;
    clockLabel: string;
    weatherLabel: string;
  }
): { greeting: string; roleLine: string; canDuel: boolean } {
  const canDuel = canChallengeNpcOnline(npc);
  const roleMap: Record<string, string> = {
    slifer: 'Slifer Red Dorm',
    ra: 'Ra Yellow Dorm',
    obelisk: 'Obelisk Blue Dorm',
    faculty: 'Academy Faculty',
    staff: 'Campus Staff',
    merchant: 'Island Vendor',
    rival: 'Island Rival',
    legend: 'Legendary Duelist',
    shadow: 'Shadow Challenger',
    boss: 'Tournament Ace',
  };
  const roleLine = `${npc.title} · ${roleMap[npc.role] ?? 'Academy Resident'}`;

  if (npc.id === 'jaden') {
    return {
      greeting: `Hey ${ctx.playerName}! Awesome seeing ${ctx.dormName} duelists active online at ${ctx.clockLabel}! With ${ctx.onlineWins} wins under your belt (${ctx.onlineRank}), wanna throw down right now?`,
      roleLine,
      canDuel,
    };
  }
  if (npc.id === 'zane') {
    return {
      greeting: `${ctx.playerName} — Lv.${ctx.onlineLevel} (${ctx.onlineRank}). Show me whether your online record reflects true discipline beneath the ${ctx.weatherLabel.toLowerCase()} sky.`,
      roleLine,
      canDuel,
    };
  }
  if (npc.id === 'alexis') {
    return {
      greeting: `Good timing, ${ctx.playerName}. The campus circuits are lively today — let me know if you want a clean Cyber Angel practice duel or event tips.`,
      roleLine,
      canDuel,
    };
  }
  if (npc.id === 'chazz') {
    return {
      greeting: `Hmph! Lv.${ctx.onlineLevel} ${ctx.dormName}, ${ctx.playerName}? Step up if you think you can handle The Chazz in an official online match!`,
      roleLine,
      canDuel,
    };
  }
  if (npc.id === 'crowler') {
    return {
      greeting: `Ahem! Mind Academy standards in the Online Circuit, ${ctx.playerName}! Keep representing ${ctx.dormName} properly — or test your deck against my Ancient Gears!`,
      roleLine,
      canDuel,
    };
  }
  return {
    greeting: canDuel
      ? `Welcome, ${ctx.playerName} (${ctx.onlineRank})! It's ${ctx.clockLabel} (${ctx.weatherLabel}) across Duel Academy Island. Care for a ranked-rules sparring duel?`
      : `Good to see you around campus at ${ctx.clockLabel}, ${ctx.playerName}! Check the Online PDA for live exhibitions, club rallies, and island discoveries.`,
    roleLine,
    canDuel,
  };
}

export interface OnlineScavengeCache {
  id: string;
  name: string;
  district: 'Campus Core' | 'Dorms' | 'Academy Hall' | 'Island Wilds' | 'Special Venues';
  rarity: 'Common' | 'Rare' | 'Relic';
  mapId: MapId;
  x: number;
  y: number;
  hint: string;
  rewardDp: number;
  rewardXp: number;
}

export const ONLINE_SCAVENGE_CACHES: OnlineScavengeCache[] = [
  { id: 'cache_harbor_crate', name: 'Harbor Manifest Crate', district: 'Campus Core', rarity: 'Common', mapId: 'academy_harbor', x: 11, y: 15, hint: 'Tucked beside the incoming KaibaCorp ferry cargo stacks in Southern Harbor.', rewardDp: 75, rewardXp: 40 },
  { id: 'cache_bridge_satchel', name: 'Causeway Courier Satchel', district: 'Campus Core', rarity: 'Common', mapId: 'harbor_bridge', x: 18, y: 10, hint: 'Dropped beside the stone railing midway across Harbor Bridge Walk.', rewardDp: 80, rewardXp: 45 },
  { id: 'cache_plaza_fountain', name: 'Plaza Fountain Tin', district: 'Campus Core', rarity: 'Common', mapId: 'academy_plaza', x: 25, y: 15, hint: 'Hidden near the decorative shrubs east of Central Campus Plaza.', rewardDp: 80, rewardXp: 45 },
  { id: 'cache_domino_locker', name: 'Monorail Lost Locker', district: 'Special Venues', rarity: 'Rare', mapId: 'domino_station', x: 14, y: 9, hint: 'Left inside an unclaimed commuter locker at Domino City Station.', rewardDp: 110, rewardXp: 65 },
  { id: 'cache_slifer_cliff', name: 'Slifer Cliff Supply Box', district: 'Dorms', rarity: 'Common', mapId: 'slifer_district', x: 16, y: 12, hint: 'Stashed behind the Slifer Red outdoor training cones.', rewardDp: 85, rewardXp: 45 },
  { id: 'cache_slifer_hearth', name: 'Slifer Dorm Kettle Cache', district: 'Dorms', rarity: 'Common', mapId: 'slifer_dorm_interior', x: 16, y: 10, hint: 'Beneath the notice board inside Slifer Dorm Common Hall.', rewardDp: 85, rewardXp: 45 },
  { id: 'cache_ra_sundial', name: 'Ra Yellow Study Case', district: 'Dorms', rarity: 'Common', mapId: 'ra_district', x: 22, y: 12, hint: 'Tucked next to the Ra Courtyard bench.', rewardDp: 90, rewardXp: 50 },
  { id: 'cache_ra_lobby', name: 'Ra Formula Folio', district: 'Dorms', rarity: 'Rare', mapId: 'ra_dorm_interior', x: 17, y: 9, hint: 'Inside a brass tray in the Ra Dorm Lobby.', rewardDp: 115, rewardXp: 65 },
  { id: 'cache_obelisk_pillar', name: 'Obelisk Blue Ribbon Box', district: 'Dorms', rarity: 'Rare', mapId: 'obelisk_district', x: 21, y: 18, hint: 'Beside the sculpted marble hedge in Obelisk Blue District.', rewardDp: 120, rewardXp: 70 },
  { id: 'cache_obelisk_lounge', name: 'VIP Lounge Valet Case', district: 'Dorms', rarity: 'Rare', mapId: 'obelisk_boys_lounge', x: 11, y: 7, hint: 'Resting beside the velvet sofa inside Obelisk Lounge.', rewardDp: 125, rewardXp: 70 },
  { id: 'cache_lobby_atrium', name: 'Atrium Banner Coffer', district: 'Academy Hall', rarity: 'Common', mapId: 'academy_lobby', x: 17, y: 11, hint: 'Behind the reception pillar in Main Academy Hall (1F).', rewardDp: 85, rewardXp: 50 },
  { id: 'cache_classroom_desk', name: 'Desk 301 Secret Binder', district: 'Academy Hall', rarity: 'Common', mapId: 'academy_classroom', x: 13, y: 9, hint: 'Tucked under a back-row desk in Classroom 301.', rewardDp: 90, rewardXp: 50 },
  { id: 'cache_library_stacks', name: 'Banned-Era Archive Box', district: 'Academy Hall', rarity: 'Relic', mapId: 'academy_library', x: 14, y: 6, hint: 'Upper reading corner in Academy Library (3F).', rewardDp: 155, rewardXp: 95 },
  { id: 'cache_cafeteria_tin', name: 'Golden Eggwich Spice Tin', district: 'Academy Hall', rarity: 'Common', mapId: 'academy_cafeteria', x: 16, y: 9, hint: 'On the corner counter tray in Campus Cafeteria.', rewardDp: 85, rewardXp: 45 },
  { id: 'cache_shop_crate', name: 'Shopkeeper Promo Sample', district: 'Academy Hall', rarity: 'Rare', mapId: 'card_shop_interior', x: 11, y: 8, hint: 'Beside the unopened booster crate at Card Shop.', rewardDp: 120, rewardXp: 65 },
  { id: 'cache_boutique_trunk', name: 'Tailor Velvet Trunk', district: 'Academy Hall', rarity: 'Rare', mapId: 'clothing_boutique_interior', x: 11, y: 8, hint: 'Next to the fitting mirror inside Academy Boutique.', rewardDp: 120, rewardXp: 65 },
  { id: 'cache_arena_locker', name: 'Duelist Prep Locker', district: 'Special Venues', rarity: 'Rare', mapId: 'duel_arena_interior', x: 15, y: 11, hint: 'Along the warm-up corridor inside Academy Duel Arena.', rewardDp: 125, rewardXp: 75 },
  { id: 'cache_stadium_vault', name: 'Summit Champion Chest', district: 'Special Venues', rarity: 'Relic', mapId: 'championship_stadium', x: 16, y: 9, hint: 'Behind the championship pedestal at Global Championship Stadium.', rewardDp: 185, rewardXp: 110 },
  { id: 'cache_smuggler_stash', name: 'Harbor Smuggler Strongbox', district: 'Special Venues', rarity: 'Relic', mapId: 'underground_vault', x: 11, y: 9, hint: 'Tucked under a lantern barrel inside Harbor Smuggler Pit.', rewardDp: 175, rewardXp: 105 },
  { id: 'cache_beach_drift', name: 'Tidepool Glass Vial', district: 'Island Wilds', rarity: 'Common', mapId: 'beach_cove', x: 24, y: 14, hint: 'Washed up by the palm cove in Sunset Beach Cove.', rewardDp: 95, rewardXp: 55 },
  { id: 'cache_forest_hollow', name: 'Ancient Oak Hollow', district: 'Island Wilds', rarity: 'Relic', mapId: 'forest_lake', x: 19, y: 12, hint: 'Inside the moss-covered root hollow at Mist Forest Lake.', rewardDp: 160, rewardXp: 95 },
  { id: 'cache_cavern_crystal', name: 'Amethyst Resonance Shard', district: 'Island Wilds', rarity: 'Relic', mapId: 'spirit_cavern', x: 16, y: 10, hint: 'Embedded beside a glowing crystal pillar inside Spirit Cavern.', rewardDp: 175, rewardXp: 105 },
  { id: 'cache_volcano_ember', name: 'Volcanic Basalt Urn', district: 'Island Wilds', rarity: 'Relic', mapId: 'volcano_ridge', x: 19, y: 15, hint: 'Cooling beside the obsidian cairn on Volcano Ridge.', rewardDp: 185, rewardXp: 110 },
  { id: 'cache_abandoned_relic', name: 'Shadow Seal Reliquary', district: 'Island Wilds', rarity: 'Relic', mapId: 'abandoned_grounds', x: 18, y: 15, hint: 'Half-buried beside the rusted iron fence in Abandoned Dorm Grounds.', rewardDp: 180, rewardXp: 110 },
  { id: 'cache_misty_tide_relic', name: 'Misty Spirit Tide Reliquary', district: 'Island Wilds', rarity: 'Relic', mapId: 'misty_spirit_isle', x: 13, y: 11, hint: 'Resting in the shrine tide-pool on Misty Spirit Isle.', rewardDp: 210, rewardXp: 125 },
];


