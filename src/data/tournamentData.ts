/**
 * Global Tournament Circuit, Competitive Divisions (Bronze -> King of Games),
 * Championship Venues, Hologram Catalog, and Contender Rosters.
 * All rewards use authentic Yu-Gi-Oh! TCG cards from tcgCards.ts and existing CAC items.
 */

import type {
  ArenaVenueId,
  CharacterAppearance,
  CompetitiveDivisionId,
  HologramStyleId,
  TournamentCategoryId,
  TournamentFormatId,
} from '../types/game';
import type { BoardThemeId } from './duelBoards';
import { getDeckForNpc, STARTER_DECKS, type DeckDefinition } from './tcgCards';
import { LEGENDARY_DUELISTS } from './explorationData';

export interface DivisionMeta {
  id: CompetitiveDivisionId;
  name: string;
  shortLabel: string;
  minRp: number;
  badgeHex: string;
  bgHex: string;
  perkSummary: string;
  unlockTitle: string;
}

export const COMPETITIVE_DIVISIONS: DivisionMeta[] = [
  {
    id: 'bronze_beginner',
    name: 'Bronze Beginner',
    shortLabel: 'BRONZE',
    minRp: 0,
    badgeHex: '#cd7f32',
    bgHex: '#2b1408',
    perkSummary: 'Access to Weekly Open & School Dormitory Tournaments',
    unlockTitle: 'Academy Challenger',
  },
  {
    id: 'silver_intermediate',
    name: 'Silver Intermediate',
    shortLabel: 'SILVER',
    minRp: 250,
    badgeHex: '#cbd5e1',
    bgHex: '#1e293b',
    perkSummary: 'Unlocks Island Colosseum Double-Elimination Circuit',
    unlockTitle: 'Silver Tactician',
  },
  {
    id: 'gold_advanced',
    name: 'Gold Advanced',
    shortLabel: 'GOLD',
    minRp: 600,
    badgeHex: '#facc15',
    bgHex: '#422006',
    perkSummary: 'Unlocks Kaiba Dome Best-of-Three & Seasonal Specials',
    unlockTitle: 'Gold Vanguard',
  },
  {
    id: 'platinum_elite',
    name: 'Platinum Elite',
    shortLabel: 'PLATINUM',
    minRp: 1100,
    badgeHex: '#22d3ee',
    bgHex: '#083344',
    perkSummary: 'Unlocks Shadow Invitational Tag-Team & World Gauntlet',
    unlockTitle: 'Platinum Ace',
  },
  {
    id: 'diamond_master',
    name: 'Diamond Master',
    shortLabel: 'DIAMOND',
    minRp: 1750,
    badgeHex: '#c084fc',
    bgHex: '#2e1065',
    perkSummary: 'Championship Stage Spotlight & +25% Tournament DP Bonus',
    unlockTitle: 'Diamond Sovereign',
  },
  {
    id: 'king_of_games',
    name: 'King of Games Champion',
    shortLabel: 'KOG',
    minRp: 2500,
    badgeHex: '#fde047',
    bgHex: '#7c2d12',
    perkSummary: 'Supreme Global Rank · Crowned Champion of Duel Academy World Circuit',
    unlockTitle: 'Circuit Grandmaster',
  },
];

export interface ArenaVenueMeta {
  id: ArenaVenueId;
  name: string;
  subtitle: string;
  boardThemeId: BoardThemeId;
  crowdLabel: string;
  lightingDesc: string;
  accentHex: string;
}

export const ARENA_VENUES: Record<ArenaVenueId, ArenaVenueMeta> = {
  academy_stadium: {
    id: 'academy_stadium',
    name: 'Duel Academy Main Stadium',
    subtitle: 'Campus Floodlit Championship Floor',
    boardThemeId: 'gx_duel_academy',
    crowdLabel: 'All Three Dorms Cheering',
    lightingDesc: 'Golden Academy Beams & Banner Flags',
    accentHex: '#38bdf8',
  },
  kaiba_dome: {
    id: 'kaiba_dome',
    name: 'KaibaCorp Dome Arena',
    subtitle: 'High-Altitude Solid Vision Coliseum',
    boardThemeId: 'cybernetic',
    crowdLabel: 'Pro Circuit Broadcast Crowd',
    lightingDesc: 'Cyan Laser Rigs & Floating Holo Screens',
    accentHex: '#22d3ee',
  },
  island_colosseum: {
    id: 'island_colosseum',
    name: 'Island Stone Colosseum',
    subtitle: 'Cliffside Ancient Amphitheater',
    boardThemeId: 'ancient_egyptian',
    crowdLabel: 'Island Challengers & Scouts',
    lightingDesc: 'Brazier Torches & Sea Mist Spotlights',
    accentHex: '#f59e0b',
  },
  shadow_arena: {
    id: 'shadow_arena',
    name: 'Shadow Invitational Sanctum',
    subtitle: 'Subterranean Violet Rune Ring',
    boardThemeId: 'shadow_realm',
    crowdLabel: 'Masked High-Stakes Spectators',
    lightingDesc: 'Violet Arcane Pillars & Obsidian Mist',
    accentHex: '#a855f7',
  },
  world_summit_hall: {
    id: 'world_summit_hall',
    name: 'World Summit Championship Hall',
    subtitle: 'Pinnacle Global Finals Stage',
    boardThemeId: 'tournament_arena',
    crowdLabel: 'Packed Global Championship Audience',
    lightingDesc: 'Crimson & Gold Grand Spotlights',
    accentHex: '#facc15',
  },
};

export interface HologramStyleMeta {
  id: HologramStyleId;
  name: string;
  description: string;
  unlockHint: string;
  badgeHex: string;
}

export const HOLOGRAM_CATALOG: HologramStyleMeta[] = [
  {
    id: 'solid_vision_cyan',
    name: 'KaibaCorp Cyan Prism',
    description: 'Standard Academy Solid Vision holographic emitter beam.',
    unlockHint: 'Default Emitter',
    badgeHex: '#38bdf8',
  },
  {
    id: 'obelisk_gold',
    name: 'Obelisk Gold Halo',
    description: 'Royal championship gold projection grid with gilded scanlines.',
    unlockHint: 'High Priest Seto-Rei or Gold/Monthly Tournament',
    badgeHex: '#facc15',
  },
  {
    id: 'crimson_flare',
    name: 'Crimson Flare Overdrive',
    description: 'Blazing Slifer & World Summit tournament projection aura.',
    unlockHint: 'Grandmaster Vaelen or World Championship Gauntlet',
    badgeHex: '#ef4444',
  },
  {
    id: 'cyber_neon',
    name: 'Cyber Neon Matrix',
    description: 'High-contrast cybernetic emerald/lime tactical projection lines.',
    unlockHint: 'Director Voss (Lab Vault) or Kaiba Dome Classic',
    badgeHex: '#4ade80',
  },
  {
    id: 'millennium_prism',
    name: 'Millennium Sun Prism',
    description: 'Warm amber hieroglyphic projection field from ancient ruins.',
    unlockHint: 'Shadow Pharaoh Echo or Equinox Seasonal Special',
    badgeHex: '#fbbf24',
  },
  {
    id: 'shadow_obsidian',
    name: 'Shadow Obsidian Veil',
    description: 'Deep violet Solid Vision wave forged in Invitational Sanctum.',
    unlockHint: 'Shadow Invitational Tag Cup',
    badgeHex: '#a855f7',
  },
];

export interface TournamentOpponentProfile {
  id: string;
  name: string;
  title: string;
  boardThemeId: BoardThemeId;
  aiDifficulty: 'academy' | 'rival' | 'boss';
  deck: DeckDefinition;
  appearance: Partial<CharacterAppearance>;
}

const DEFAULT_RIVAL_LOOK: Partial<CharacterAppearance> = {
  gender: 'male',
  frontHair: 'swept_rival',
  backHair: 'cropped',
  hairColor: '#1e293b',
  skinTone: '#f1c29b',
  eyeColor: '#2563eb',
  topStyle: 'obelisk_coat',
  bottomStyle: 'formal_tux_pants',
  shoeStyle: 'tall_boots',
};

export const TOURNAMENT_CONTENDERS: Record<string, TournamentOpponentProfile> = {
  'Syrus Truesdale': {
    id: 'syrus',
    name: 'Syrus Truesdale',
    title: 'Slifer Vehicroid Ace',
    boardThemeId: 'slifer_red',
    aiDifficulty: 'academy',
    deck: getDeckForNpc('syrus'),
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      hairColor: '#38bdf8',
      topStyle: 'slifer_jacket',
    },
  },
  'Alexis Rhodes': {
    id: 'alexis',
    name: 'Alexis Rhodes',
    title: 'Obelisk Cyber Angel',
    boardThemeId: 'obelisk_blue',
    aiDifficulty: 'rival',
    deck: getDeckForNpc('alexis'),
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      gender: 'female',
      frontHair: 'hime_cut',
      backHair: 'wavy_long',
      hairColor: '#fde047',
      topStyle: 'corset_top',
    },
  },
  'Bastion Misawa': {
    id: 'bastion',
    name: 'Bastion Misawa',
    title: 'Ra Yellow Strategist',
    boardThemeId: 'ra_yellow',
    aiDifficulty: 'rival',
    deck: getDeckForNpc('bastion'),
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      hairColor: '#472a18',
      topStyle: 'ra_blazer',
    },
  },
  'Jaden Yuki': {
    id: 'jaden',
    name: 'Jaden Yuki',
    title: 'Slifer HERO Prodigy',
    boardThemeId: 'elemental_hero',
    aiDifficulty: 'rival',
    deck: STARTER_DECKS[0],
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      hairColor: '#5c3a21',
      topStyle: 'slifer_jacket',
    },
  },
  'Chazz Princeton': {
    id: 'chazz',
    name: 'Chazz Princeton',
    title: 'North Academy Armed Lord',
    boardThemeId: 'red_eyes',
    aiDifficulty: 'rival',
    deck: STARTER_DECKS[3],
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      hairColor: '#0f172a',
      topStyle: 'obelisk_coat',
      jacketStyle: 'long_duster',
      jacketColor: '#111827',
    },
  },
  'Zane Truesdale': {
    id: 'zane',
    name: 'Zane Truesdale',
    title: 'Kaiser Cyber Legend',
    boardThemeId: 'cyber_dragon',
    aiDifficulty: 'boss',
    deck: STARTER_DECKS[1],
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      frontHair: 'kaiser_part',
      hairColor: '#1e3a8a',
      jacketStyle: 'long_duster',
      jacketColor: '#0f172a',
    },
  },
  'Dr. Crowler': {
    id: 'crowler',
    name: 'Dr. Crowler',
    title: 'Ancient Gear Dean',
    boardThemeId: 'gx_duel_academy',
    aiDifficulty: 'rival',
    deck: STARTER_DECKS[4],
    appearance: {
      ...DEFAULT_RIVAL_LOOK,
      hairColor: '#facc15',
      topStyle: 'duel_tunic',
    },
  },
  'Siren Asteria': {
    id: 'legend_mist_siren',
    name: 'Siren Asteria',
    title: 'Misty Isle Keeper',
    boardThemeId: 'ancient_egyptian',
    aiDifficulty: 'rival',
    deck: LEGENDARY_DUELISTS[0].deck,
    appearance: LEGENDARY_DUELISTS[0].appearance,
  },
  'High Priest Seto-Rei': {
    id: 'legend_priest_seto',
    name: 'High Priest Seto-Rei',
    title: 'Obsidian Sanctum Guardian',
    boardThemeId: 'blue_eyes',
    aiDifficulty: 'boss',
    deck: LEGENDARY_DUELISTS[1].deck,
    appearance: LEGENDARY_DUELISTS[1].appearance,
  },
  'Director Voss': {
    id: 'legend_dr_kronos',
    name: 'Director Voss',
    title: 'Solid Vision Architect',
    boardThemeId: 'cybernetic',
    aiDifficulty: 'boss',
    deck: LEGENDARY_DUELISTS[2].deck,
    appearance: LEGENDARY_DUELISTS[2].appearance,
  },
  'Shadow Pharaoh Echo': {
    id: 'legend_pharaoh_echo',
    name: 'Shadow Pharaoh Echo',
    title: 'Ancient Ruins Monarch',
    boardThemeId: 'ancient_egyptian',
    aiDifficulty: 'boss',
    deck: LEGENDARY_DUELISTS[3].deck,
    appearance: LEGENDARY_DUELISTS[3].appearance,
  },
  'Grandmaster Vaelen': {
    id: 'legend_apex_champion',
    name: 'Grandmaster Vaelen',
    title: 'World Summit Legend',
    boardThemeId: 'tournament_arena',
    aiDifficulty: 'boss',
    deck: LEGENDARY_DUELISTS[4].deck,
    appearance: LEGENDARY_DUELISTS[4].appearance,
  },
};

export interface CircuitEventDef {
  id: string;
  title: string;
  category: TournamentCategoryId;
  format: TournamentFormatId;
  venueId: ArenaVenueId;
  minDivision: CompetitiveDivisionId;
  startingLp: 4000 | 8000;
  description: string;
  tagPartnerName?: string;
  contenders: string[];
  rewardDp: number;
  rewardRp: number;
  rewardRep: number;
  rewardCards: Record<string, number>;
  rewardTitle: string;
  rewardHologramId?: HologramStyleId;
  rewardBoardThemeId?: BoardThemeId;
  rewardClothing?: string[];
}

export const FORMAT_LABELS: Record<TournamentFormatId, string> = {
  single_elimination: 'Single Elimination',
  double_elimination: 'Double Elimination',
  round_robin: 'Round Robin League',
  best_of_three: 'Best-of-Three Match Play',
  tag_team: 'Tag-Team Pairs Cup',
  battle_royale: 'Battle Royale Gauntlet',
};

export const CATEGORY_LABELS: Record<TournamentCategoryId, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  school: 'School Cup',
  island: 'Island Circuit',
  invitational: 'Invitational',
  world_championship: 'World Champ',
  seasonal_special: 'Seasonal',
};

export const CIRCUIT_EVENTS: CircuitEventDef[] = [
  {
    id: 'weekly_academy_open',
    title: 'Weekly Academy Open',
    category: 'weekly',
    format: 'single_elimination',
    venueId: 'academy_stadium',
    minDivision: 'bronze_beginner',
    startingLp: 8000,
    description:
      '8-duelist campus open bracket held in Duel Academy Stadium. Win 3 straight knockouts to claim the weekly trophy!',
    contenders: [
      'Syrus Truesdale',
      'Bastion Misawa',
      'Dr. Crowler',
      'Alexis Rhodes',
      'Jaden Yuki',
      'Chazz Princeton',
      'Siren Asteria',
    ],
    rewardDp: 450,
    rewardRp: 120,
    rewardRep: 35,
    rewardCards: { '40044918': 1, '05318639': 1 },
    rewardTitle: 'Weekly Open Victor',
    rewardBoardThemeId: 'gx_duel_academy',
  },
  {
    id: 'school_dorm_round_robin',
    title: 'Inter-Dorm Round Robin Cup',
    category: 'school',
    format: 'round_robin',
    venueId: 'academy_stadium',
    minDivision: 'bronze_beginner',
    startingLp: 8000,
    description:
      'Official Duel Academy League! Face every dorm representative in a 4-duelist Round Robin standings table.',
    contenders: ['Syrus Truesdale', 'Bastion Misawa', 'Alexis Rhodes'],
    rewardDp: 600,
    rewardRp: 150,
    rewardRep: 45,
    rewardCards: { '83764718': 1, '55144522': 1 },
    rewardTitle: 'Academy League Champion',
    rewardClothing: ['topStyle:unlock_pro_coat'],
  },
  {
    id: 'island_colosseum_double',
    title: 'Island Colosseum Double-Elim',
    category: 'island',
    format: 'double_elimination',
    venueId: 'island_colosseum',
    minDivision: 'silver_intermediate',
    startingLp: 8000,
    description:
      'Island-wide 8000 LP Double Elimination tournament. A single defeat drops you into the Losers Bracket rather than ending your run!',
    contenders: ['Chazz Princeton', 'Siren Asteria', 'Jaden Yuki'],
    rewardDp: 950,
    rewardRp: 220,
    rewardRep: 65,
    rewardCards: { '85066822': 1, '70095154': 1 },
    rewardTitle: 'Colosseum Survivor',
    rewardBoardThemeId: 'ancient_egyptian',
  },
  {
    id: 'monthly_kaiba_dome_bo3',
    title: 'Monthly Kaiba Dome Classic',
    category: 'monthly',
    format: 'best_of_three',
    venueId: 'kaiba_dome',
    minDivision: 'gold_advanced',
    startingLp: 8000,
    description:
      'Premier Best-of-Three Championship inside KaibaCorp Dome. First duelist to win 2 games advances through the Semifinals and Finals.',
    contenders: ['Director Voss', 'Zane Truesdale', 'Alexis Rhodes'],
    rewardDp: 1400,
    rewardRp: 310,
    rewardRep: 90,
    rewardCards: { '74157028': 1, '37630732': 1 },
    rewardTitle: 'Kaiba Dome Champion',
    rewardHologramId: 'cyber_neon',
    rewardBoardThemeId: 'cybernetic',
  },
  {
    id: 'shadow_invitational_tag',
    title: 'Shadow Invitational Tag-Team',
    category: 'invitational',
    format: 'tag_team',
    venueId: 'shadow_arena',
    minDivision: 'platinum_elite',
    startingLp: 8000,
    tagPartnerName: 'Jaden Yuki',
    description:
      'High-stakes Invitational Tag Cup! Team up with Jaden Yuki in the Shadow Sanctum against elite Pro-Circuit duos.',
    contenders: [
      'Zane Truesdale & Chazz Princeton',
      'Director Voss & Dr. Crowler',
      'High Priest Seto-Rei & Shadow Pharaoh Echo',
    ],
    rewardDp: 1850,
    rewardRp: 380,
    rewardRep: 120,
    rewardCards: { '35809262': 1, '44095762': 1 },
    rewardTitle: 'Shadow Pact Partner',
    rewardHologramId: 'shadow_obsidian',
    rewardBoardThemeId: 'shadow_realm',
    rewardClothing: ['faceDetail:unlock_shadow_crest'],
  },
  {
    id: 'equinox_starlight_special',
    title: 'Equinox Starlight Special',
    category: 'seasonal_special',
    format: 'best_of_three',
    venueId: 'world_summit_hall',
    minDivision: 'gold_advanced',
    startingLp: 8000,
    description:
      'Limited seasonal Best-of-Three exhibition uniting top campus stars and ancient ruin guardians under the summit lights.',
    contenders: ['Shadow Pharaoh Echo', 'High Priest Seto-Rei', 'Jaden Yuki'],
    rewardDp: 1700,
    rewardRp: 350,
    rewardRep: 110,
    rewardCards: { '46986414': 1, '38033121': 1 },
    rewardTitle: 'Equinox Starlight',
    rewardHologramId: 'millennium_prism',
    rewardBoardThemeId: 'tournament_arena',
    rewardClothing: ['eyewear:unlock_ancient_monocle'],
  },
  {
    id: 'world_championship_gauntlet',
    title: 'World Championship Battle Royale',
    category: 'world_championship',
    format: 'battle_royale',
    venueId: 'world_summit_hall',
    minDivision: 'platinum_elite',
    startingLp: 8000,
    description:
      'The ultimate 5-Stage World Championship Battle Royale Gauntlet! Defeat every champion consecutively without falling to claim the Global Crown.',
    contenders: [
      'Bastion Misawa',
      'Zane Truesdale',
      'High Priest Seto-Rei',
      'Shadow Pharaoh Echo',
      'Grandmaster Vaelen',
    ],
    rewardDp: 3200,
    rewardRp: 650,
    rewardRep: 220,
    rewardCards: { '89631139': 1, '89943723': 1, '62279055': 1 },
    rewardTitle: 'World Circuit Sovereign',
    rewardHologramId: 'crimson_flare',
    rewardBoardThemeId: 'tournament_arena',
    rewardClothing: ['headgear:unlock_champion_crown', 'neck:unlock_kaiser_scarf'],
  },
];

export function resolveOpponentProfile(displayName: string): TournamentOpponentProfile {
  const exact = TOURNAMENT_CONTENDERS[displayName];
  if (exact) return exact;
  const primary = displayName.split('&')[0]?.trim() ?? '';
  if (TOURNAMENT_CONTENDERS[primary]) {
    const base = TOURNAMENT_CONTENDERS[primary];
    return {
      ...base,
      name: displayName,
      title: `Tag Duo · ${base.title}`,
    };
  }
  return TOURNAMENT_CONTENDERS['Jaden Yuki'];
}
