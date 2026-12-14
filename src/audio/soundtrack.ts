/**
 * Complete Yu-Gi-Oh! Franchise Multi-Channel Web Audio Soundtrack Catalog.
 * - Preserves all 23 original Yu-Gi-Oh! GX compositions as the default Story Mode identity
 * - Adds original series-inspired synth compositions across all 9 Yu-Gi-Oh! series
 * - Organizes tracks across all 13 franchise music categories
 * - Supports licensed/user-provided audio replacement slots with honest placeholder tracking
 *   (Zero copyrighted recordings downloaded or embedded; replaceable audio refs + IndexedDB uploads)
 */

import type { MapId, TimeOfDay } from '../types/game';

export type FranchiseSeriesId =
  | 'dm'
  | 'gx'
  | '5ds'
  | 'zexal'
  | 'arcv'
  | 'vrains'
  | 'sevens'
  | 'gorush'
  | 'movies';

export type FranchiseCategory =
  | 'title_startup'
  | 'main_menu'
  | 'character_creation'
  | 'overworld'
  | 'academy_location'
  | 'normal_duel'
  | 'rival_duel'
  | 'boss_duel'
  | 'tournament'
  | 'story_cutscene'
  | 'victory_defeat'
  | 'emotional_dramatic'
  | 'special_event';

/** Legacy coarse category preserved for backward compatibility */
export type TrackCategory = 'title' | 'exploration' | 'duels' | 'story';

export type AudioSourceKind = 'synth_original' | 'external_placeholder';

export type TrackId =
  // Title & Menus (GX Core - 4)
  | 'cinematic_intro'
  | 'main_title'
  | 'main_menu'
  | 'character_creator'
  // Exploration (GX Core - 12)
  | 'campus'
  | 'harbor'
  | 'campus_plaza'
  | 'academy_interior'
  | 'cafeteria'
  | 'dormitories'
  | 'slifer_dorm'
  | 'ra_dorm'
  | 'obelisk_dorm'
  | 'forest_wilds'
  | 'nighttime_campus'
  | 'mystery_exploration'
  // Duels (GX Core - 7)
  | 'duel_standard'
  | 'duel_rival'
  | 'duel_tournament'
  | 'duel_elite'
  | 'duel_shadow'
  | 'duel_boss'
  | 'duel_final'
  // Story & Events (GX Core - 7)
  | 'story_friendship'
  | 'story_emotional'
  | 'story_mystery'
  | 'story_revelation'
  | 'story_victory'
  | 'story_defeat'
  | 'gx_special_event'
  | 'gx_licensed_opening_slot'
  // Original Yu-Gi-Oh! (DM)
  | 'dm_millennium_dawn'
  | 'dm_domino_streets'
  | 'dm_battle_city_duel'
  | 'dm_kaiba_rival'
  | 'dm_pharaoh_destiny'
  | 'dm_licensed_theme_slot'
  // Yu-Gi-Oh! 5D's
  | '5ds_turbo_horizon'
  | '5ds_neo_domino_highway'
  | '5ds_clear_mind_duel'
  | '5ds_fortune_cup'
  | '5ds_crimson_signer_boss'
  | '5ds_licensed_slot'
  // Yu-Gi-Oh! ZEXAL
  | 'zexal_astral_gate'
  | 'zexal_kattobingu_duel'
  | 'zexal_barian_clash'
  | 'zexal_licensed_slot'
  // Yu-Gi-Oh! ARC-V
  | 'arcv_pendulum_plaza'
  | 'arcv_action_curtain'
  | 'arcv_dimension_rivalry'
  | 'arcv_licensed_slot'
  // Yu-Gi-Oh! VRAINS
  | 'vrains_link_network'
  | 'vrains_speed_duel'
  | 'vrains_ignis_boss'
  | 'vrains_licensed_slot'
  // Yu-Gi-Oh! SEVENS
  | 'sevens_goha_streets'
  | 'sevens_rush_road'
  | 'sevens_licensed_slot'
  // Yu-Gi-Oh! GO RUSH!!
  | 'gorush_mutsuba_station'
  | 'gorush_galaxy_rush'
  | 'gorush_velgear_boss'
  | 'gorush_licensed_slot'
  // Yu-Gi-Oh! Movies & Special Projects
  | 'movies_pyramid_awakening'
  | 'movies_dark_side_climax'
  | 'movies_bonds_beyond_time'
  | 'movies_licensed_slot'
  // Duelist Unbound Definitive Anime Reference Tracks (5 Categories, 20 Tracks)
  | 'anime_rockman_kaze'
  | 'anime_skys_the_limit'
  | 'anime_resonance'
  | 'anime_peaceful_message'
  | 'anime_cheerful'
  | 'anime_deathcity'
  | 'anime_smile_bomb'
  | 'anime_reach_out_truth'
  | 'anime_be_somewhere'
  | 'anime_combat_license'
  | 'anime_black_star'
  | 'anime_lets_beyblade'
  | 'anime_number_one'
  | 'anime_jet_set_run'
  | 'anime_clavar_la_espada'
  | 'anime_time_make_history'
  | 'anime_treachery'
  | 'anime_precipice_defeat'
  | 'anime_you_say_run'
  | 'anime_ill_face_myself'
  // Secret Locations, Multi-Floor Dungeons & Championship Arenas (Bundled Real WAV Files)
  | 'secret_isle_mist'
  | 'dungeon_obsidian_temple'
  | 'dungeon_abandoned_lab'
  | 'arena_world_championship'
  | 'duel_legendary_boss';

export type LeadVoice = 'guitar' | 'synth' | 'brass' | 'bell' | 'organ';
export type DrumStyle = 'rock' | 'electro' | 'march' | 'chill' | 'breeze' | 'suspense' | 'double' | 'none';

export interface TrackSpec {
  id: TrackId;
  title: string;
  series: FranchiseSeriesId;
  category: TrackCategory;
  franchiseCategory: FranchiseCategory;
  audioSource: AudioSourceKind;
  /** Replaceable relative asset path reference for licensed/user-supplied audio */
  assetRef: string;
  /** Optional synth fallback id when an external_placeholder has no attached user file yet */
  fallbackSynthId?: TrackId;
  bpm: number;
  keyLabel: string;
  mood: string;
  leadVoice: LeadVoice;
  counterVoice?: LeadVoice;
  drumStyle: DrumStyle;
  /** MIDI notes (0 = rest), 32 eighth-note steps (4 bars) */
  melody: number[];
  /** Optional counter-melody / harmony, 32 eighth-note steps */
  harmony?: number[];
  /** Bass root MIDI notes, 16 quarter-note steps (4 bars) */
  bass: number[];
  /** 4-bar chord roots + triad offsets for pad/arpeggio */
  chords: Array<[number, number, number]>;
  /** Enable 16th-note electronic GX arpeggio shimmer */
  useArp?: boolean;
  /** Energy multiplier for bass/drums */
  intensity?: number;
}

export const SERIES_INFO: Array<{
  id: FranchiseSeriesId;
  name: string;
  shortName: string;
  eraLabel: string;
}> = [
  { id: 'gx', name: 'Yu-Gi-Oh! GX', shortName: 'GX', eraLabel: 'Duel Academy Era (Primary)' },
  { id: 'dm', name: 'Original Yu-Gi-Oh!', shortName: 'DM', eraLabel: 'Duelist Kingdom & Battle City' },
  { id: '5ds', name: "Yu-Gi-Oh! 5D's", shortName: "5D's", eraLabel: 'Turbo Duel & Signer Era' },
  { id: 'zexal', name: 'Yu-Gi-Oh! ZEXAL', shortName: 'ZEXAL', eraLabel: 'Astral World & Numbers Era' },
  { id: 'arcv', name: 'Yu-Gi-Oh! ARC-V', shortName: 'ARC-V', eraLabel: 'Action Duel & Four Dimensions' },
  { id: 'vrains', name: 'Yu-Gi-Oh! VRAINS', shortName: 'VRAINS', eraLabel: 'LINK VRAINS Cyberspace' },
  { id: 'sevens', name: 'Yu-Gi-Oh! SEVENS', shortName: 'SEVENS', eraLabel: 'Goha Rush Duel Era' },
  { id: 'gorush', name: 'Yu-Gi-Oh! GO RUSH!!', shortName: 'GO RUSH!!', eraLabel: 'Mutsuba Galaxy Era' },
  { id: 'movies', name: 'Yu-Gi-Oh! Movies & Specials', shortName: 'Movies', eraLabel: 'Theatrical & Special Projects' },
];

export const SERIES_MAP: Record<FranchiseSeriesId, (typeof SERIES_INFO)[number]> =
  SERIES_INFO.reduce((acc, s) => {
    acc[s.id] = s;
    return acc;
  }, {} as Record<FranchiseSeriesId, (typeof SERIES_INFO)[number]>);

export const FRANCHISE_CATEGORY_LABELS: Record<FranchiseCategory, string> = {
  title_startup: 'Title & Startup',
  main_menu: 'Main Menu',
  character_creation: 'Character Creation',
  overworld: 'Overworld Exploration',
  academy_location: 'Academy & Locations',
  normal_duel: 'Normal Duel',
  rival_duel: 'Rival Duel',
  boss_duel: 'Boss Duel',
  tournament: 'Tournament',
  story_cutscene: 'Story Cutscene',
  victory_defeat: 'Victory & Defeat',
  emotional_dramatic: 'Emotional & Dramatic',
  special_event: 'Special Event',
};

export const FRANCHISE_CATEGORIES = Object.keys(FRANCHISE_CATEGORY_LABELS) as FranchiseCategory[];

export const CATEGORY_LABELS: Record<TrackCategory, string> = {
  title: 'Title & Menus',
  exploration: 'Exploration',
  duels: 'Duels & Battles',
  story: 'Story & Events',
};

export function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export const SOUNDTRACK_CATALOG: TrackSpec[] = [
  /* ===================== YU-GI-OH! GX — TITLE & MENUS ===================== */
  {
    id: 'cinematic_intro',
    title: 'Get Your Game On! (GX Opening Overture)',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/cinematic_intro.wav',
    bpm: 152,
    keyLabel: 'E Minor / G Major',
    mood: 'High-Octane Anime Opening Rock Anthem',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.08,
    melody: [
      76, 0, 79, 83, 88, 0, 86, 83,
      81, 79, 76, 79, 83, 0, 79, 0,
      79, 0, 83, 86, 88, 0, 91, 88,
      86, 83, 81, 83, 88, 0, 0, 0,
    ],
    harmony: [
      71, 0, 76, 79, 83, 0, 81, 79,
      76, 74, 71, 74, 79, 0, 76, 0,
      74, 0, 79, 81, 83, 0, 86, 83,
      81, 79, 76, 79, 83, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 45, 45, 52, 45, 47, 47, 50, 47],
    chords: [
      [52, 55, 59],
      [55, 59, 62],
      [48, 52, 55],
      [50, 54, 57],
    ],
  },
  {
    id: 'main_title',
    title: 'Academy Horizon (Startup & Title)',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/main_title.wav',
    bpm: 138,
    keyLabel: 'D Major',
    mood: 'Heroic Anime Electronic-Rock',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      74, 0, 78, 81, 86, 0, 81, 0,
      79, 78, 76, 78, 74, 0, 69, 0,
      71, 0, 74, 78, 79, 0, 81, 79,
      78, 0, 76, 74, 76, 0, 0, 0,
    ],
    harmony: [
      69, 0, 74, 78, 81, 0, 78, 0,
      74, 74, 71, 74, 69, 0, 66, 0,
      67, 0, 71, 74, 74, 0, 76, 74,
      74, 0, 73, 71, 73, 0, 0, 0,
    ],
    bass: [38, 38, 50, 38, 43, 43, 55, 43, 47, 47, 43, 43, 45, 45, 57, 45],
    chords: [
      [50, 54, 57],
      [55, 59, 62],
      [47, 50, 54],
      [45, 49, 52],
    ],
  },
  {
    id: 'main_menu',
    title: 'Duel Disk Ready (Main Menu)',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'main_menu',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/main_menu.wav',
    bpm: 124,
    keyLabel: 'A Minor',
    mood: 'Sleek Upbeat Electronic',
    leadVoice: 'synth',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.78,
    melody: [
      69, 0, 72, 76, 0, 79, 76, 0,
      74, 0, 72, 71, 72, 0, 69, 0,
      65, 0, 69, 72, 0, 76, 74, 0,
      76, 0, 79, 76, 74, 72, 71, 0,
    ],
    bass: [45, 45, 48, 45, 43, 43, 47, 43, 41, 41, 45, 41, 40, 40, 44, 47],
    chords: [
      [57, 60, 64],
      [55, 59, 62],
      [53, 57, 60],
      [52, 56, 59],
    ],
  },
  {
    id: 'character_creator',
    title: 'Freshman Roster (Character Creator)',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'character_creation',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/freshman_roster.ogg',
    bpm: 116,
    keyLabel: 'F Major',
    mood: 'Stylish Groovy Synth-Pop',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'chill',
    useArp: true,
    intensity: 0.65,
    melody: [
      72, 0, 74, 77, 0, 76, 72, 0,
      69, 72, 74, 0, 72, 0, 0, 0,
      70, 0, 74, 77, 0, 79, 77, 0,
      76, 74, 72, 74, 72, 0, 69, 0,
    ],
    bass: [41, 0, 45, 48, 46, 0, 46, 43, 48, 0, 48, 43, 41, 45, 48, 45],
    chords: [
      [53, 57, 60],
      [58, 62, 65],
      [48, 52, 55],
      [53, 57, 60],
    ],
  },

  /* ===================== YU-GI-OH! GX — EXPLORATION & LOCATIONS ===================== */
  {
    id: 'campus',
    title: 'Duel Academy Island',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_academy_island.ogg',
    bpm: 122,
    keyLabel: 'C Major',
    mood: 'Bright Adventurous GBA Theme',
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'breeze',
    useArp: false,
    intensity: 0.72,
    melody: [
      72, 0, 76, 79, 76, 0, 74, 72,
      69, 72, 74, 0, 76, 0, 0, 0,
      77, 0, 76, 74, 72, 0, 74, 76,
      79, 76, 74, 72, 74, 0, 0, 0,
    ],
    bass: [48, 48, 43, 48, 45, 45, 40, 45, 41, 41, 48, 41, 43, 43, 47, 43],
    chords: [
      [48, 52, 55],
      [45, 48, 52],
      [53, 57, 60],
      [55, 59, 62],
    ],
  },
  {
    id: 'harbor',
    title: 'Southern Harbor Breeze',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/harbor.wav',
    bpm: 112,
    keyLabel: 'G Major',
    mood: 'Sunny Coastal Arrival',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.66,
    melody: [
      74, 0, 79, 78, 79, 0, 83, 0,
      81, 79, 76, 0, 74, 0, 71, 0,
      72, 0, 74, 76, 79, 0, 76, 74,
      76, 78, 79, 0, 74, 0, 0, 0,
    ],
    bass: [43, 0, 47, 50, 40, 0, 43, 47, 48, 0, 48, 43, 50, 0, 45, 50],
    chords: [
      [55, 59, 62],
      [52, 55, 59],
      [48, 52, 55],
      [50, 54, 57],
    ],
  },
  {
    id: 'campus_plaza',
    title: 'Central Campus Plaza',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/campus_plaza.wav',
    bpm: 126,
    keyLabel: 'G Major',
    mood: 'Lively Student Crossroads',
    leadVoice: 'synth',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.75,
    melody: [
      79, 0, 78, 79, 83, 0, 81, 79,
      76, 0, 79, 76, 74, 0, 0, 0,
      72, 74, 76, 79, 78, 0, 74, 78,
      79, 0, 81, 83, 79, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 48, 48, 43, 48, 45, 45, 50, 50, 43, 47, 50, 43],
    chords: [
      [55, 59, 62],
      [48, 52, 55],
      [45, 48, 52],
      [50, 54, 57],
    ],
  },
  {
    id: 'academy_interior',
    title: 'Main Academy Grand Hall',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/academy_interior.wav',
    bpm: 102,
    keyLabel: 'E Minor / G',
    mood: 'Prestigious Marble & Brass',
    leadVoice: 'brass',
    counterVoice: 'bell',
    drumStyle: 'chill',
    useArp: false,
    intensity: 0.56,
    melody: [
      71, 0, 74, 0, 79, 0, 78, 76,
      74, 0, 71, 0, 69, 0, 0, 0,
      72, 0, 76, 0, 79, 0, 78, 0,
      76, 74, 72, 71, 69, 0, 0, 0,
    ],
    bass: [40, 0, 47, 0, 43, 0, 50, 0, 48, 0, 43, 0, 45, 0, 47, 0],
    chords: [
      [52, 55, 59],
      [55, 59, 62],
      [48, 52, 55],
      [50, 54, 57],
    ],
  },
  {
    id: 'cafeteria',
    title: 'Golden Eggwich Break (Cafeteria)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/cafeteria_golden_eggwich.ogg',
    bpm: 118,
    keyLabel: 'F Major',
    mood: 'Cheerful Bustling Lunchtime Groove',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: false,
    intensity: 0.68,
    melody: [
      77, 0, 76, 77, 81, 0, 77, 0,
      79, 77, 74, 0, 72, 0, 76, 0,
      77, 0, 81, 84, 82, 0, 81, 79,
      77, 74, 72, 76, 77, 0, 0, 0,
    ],
    bass: [41, 0, 48, 41, 46, 0, 46, 43, 48, 0, 48, 43, 41, 45, 48, 41],
    chords: [
      [53, 57, 60],
      [58, 62, 65],
      [48, 52, 55],
      [53, 57, 60],
    ],
  },
  {
    id: 'dormitories',
    title: 'Dormitory Evening',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/dormitories.ogg',
    bpm: 98,
    keyLabel: 'C Major',
    mood: 'Warm Relaxed Slice-of-Life',
    leadVoice: 'bell',
    drumStyle: 'chill',
    useArp: false,
    intensity: 0.52,
    melody: [
      67, 0, 72, 74, 76, 0, 72, 0,
      74, 0, 72, 69, 67, 0, 0, 0,
      69, 0, 72, 76, 77, 0, 76, 74,
      72, 0, 74, 72, 72, 0, 0, 0,
    ],
    bass: [48, 0, 48, 0, 45, 0, 45, 0, 41, 0, 41, 0, 43, 0, 48, 0],
    chords: [
      [48, 52, 55],
      [45, 48, 52],
      [53, 57, 60],
      [55, 59, 62],
    ],
  },
  {
    id: 'slifer_dorm',
    title: 'Crimson Hearth (Slifer Red Dorm)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/slifer_red_dorm.ogg',
    bpm: 106,
    keyLabel: 'G Major',
    mood: 'Hearty Underdog Spirit & Warm Acoustic Synth',
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'chill',
    useArp: false,
    intensity: 0.6,
    melody: [
      71, 0, 74, 79, 76, 0, 74, 0,
      72, 74, 76, 0, 74, 0, 71, 0,
      67, 0, 71, 74, 79, 0, 78, 76,
      74, 72, 71, 74, 79, 0, 0, 0,
    ],
    bass: [43, 0, 47, 50, 48, 0, 48, 43, 45, 0, 50, 45, 43, 47, 50, 43],
    chords: [
      [55, 59, 62],
      [48, 52, 55],
      [45, 48, 52],
      [50, 54, 57],
    ],
  },
  {
    id: 'ra_dorm',
    title: 'Sunlit Scholars (Ra Yellow Dorm)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/ra_yellow_dorm.ogg',
    bpm: 114,
    keyLabel: 'D Major',
    mood: 'Focused Golden Courtyard Harmony',
    leadVoice: 'bell',
    counterVoice: 'brass',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.64,
    melody: [
      74, 0, 78, 81, 83, 0, 81, 78,
      76, 0, 79, 78, 74, 0, 0, 0,
      78, 0, 81, 85, 86, 0, 83, 81,
      79, 78, 76, 79, 78, 0, 0, 0,
    ],
    bass: [38, 0, 45, 38, 43, 0, 47, 43, 45, 0, 49, 45, 38, 45, 50, 38],
    chords: [
      [50, 54, 57],
      [55, 59, 62],
      [45, 49, 52],
      [50, 54, 57],
    ],
  },
  {
    id: 'obelisk_dorm',
    title: 'Sapphire Prestige (Obelisk Blue Dorm)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/obelisk_blue_dorm.ogg',
    bpm: 100,
    keyLabel: 'A Minor',
    mood: 'Regal Aristocratic Brass & Strings',
    leadVoice: 'brass',
    counterVoice: 'organ',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.7,
    melody: [
      76, 0, 81, 0, 80, 0, 76, 0,
      74, 72, 71, 72, 76, 0, 0, 0,
      77, 0, 81, 84, 83, 0, 81, 79,
      76, 74, 72, 71, 69, 0, 0, 0,
    ],
    bass: [45, 0, 52, 45, 40, 0, 47, 40, 41, 0, 48, 41, 40, 44, 47, 40],
    chords: [
      [57, 60, 64],
      [52, 56, 59],
      [53, 57, 60],
      [52, 55, 59],
    ],
  },
  {
    id: 'forest_wilds',
    title: 'Spirit Woods & Volcano Trail',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/spirit_woods_trail.ogg',
    bpm: 104,
    keyLabel: 'E Minor',
    mood: 'Mystic Wilderness & Spirit Resonance',
    leadVoice: 'bell',
    counterVoice: 'organ',
    drumStyle: 'suspense',
    useArp: true,
    intensity: 0.62,
    melody: [
      71, 0, 76, 79, 78, 0, 74, 0,
      72, 0, 74, 76, 71, 0, 0, 0,
      74, 0, 79, 81, 79, 0, 76, 74,
      72, 71, 69, 71, 76, 0, 0, 0,
    ],
    bass: [40, 0, 47, 0, 43, 0, 50, 0, 48, 0, 43, 0, 47, 0, 40, 0],
    chords: [
      [52, 55, 59],
      [55, 59, 62],
      [48, 52, 55],
      [47, 51, 54],
    ],
  },
  {
    id: 'nighttime_campus',
    title: 'Starlit Campus Night',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/nighttime_campus.ogg',
    bpm: 90,
    keyLabel: 'D Minor',
    mood: 'Calm Nocturnal Synth',
    leadVoice: 'bell',
    drumStyle: 'none',
    useArp: true,
    intensity: 0.45,
    melody: [
      69, 0, 72, 0, 74, 0, 77, 0,
      76, 0, 72, 0, 69, 0, 0, 0,
      70, 0, 74, 0, 76, 0, 72, 0,
      69, 0, 67, 0, 69, 0, 0, 0,
    ],
    bass: [38, 0, 45, 0, 46, 0, 46, 0, 48, 0, 48, 0, 45, 0, 38, 0],
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [48, 52, 55],
      [45, 48, 52],
    ],
  },
  {
    id: 'mystery_exploration',
    title: 'Abandoned Dorm Shadows',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/abandoned_dorm.ogg',
    bpm: 96,
    keyLabel: 'C# Minor',
    mood: 'Eerie Suspenseful Investigation',
    leadVoice: 'organ',
    drumStyle: 'suspense',
    useArp: true,
    intensity: 0.58,
    melody: [
      68, 0, 0, 69, 68, 0, 64, 0,
      63, 0, 0, 64, 61, 0, 0, 0,
      71, 0, 0, 73, 71, 0, 68, 0,
      66, 0, 64, 63, 61, 0, 0, 0,
    ],
    bass: [37, 0, 0, 37, 36, 0, 0, 36, 35, 0, 0, 35, 32, 0, 37, 0],
    chords: [
      [49, 52, 56],
      [48, 51, 56],
      [47, 51, 54],
      [44, 48, 51],
    ],
  },

  /* ===================== YU-GI-OH! GX — DUELS ===================== */
  {
    id: 'duel_standard',
    title: 'Game On! (Standard Duel)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_standard.ogg',
    bpm: 146,
    keyLabel: 'E Minor',
    mood: 'High-Energy GX Electronic-Rock',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      76, 0, 79, 81, 83, 0, 81, 79,
      78, 79, 76, 0, 71, 0, 74, 76,
      79, 0, 81, 83, 86, 0, 83, 81,
      79, 78, 76, 78, 79, 0, 83, 0,
    ],
    harmony: [
      71, 0, 74, 76, 79, 0, 76, 74,
      74, 74, 71, 0, 67, 0, 71, 71,
      74, 0, 76, 79, 81, 0, 79, 76,
      74, 74, 71, 74, 74, 0, 79, 0,
    ],
    bass: [40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 47, 47, 45, 43],
    chords: [
      [52, 55, 59],
      [55, 59, 62],
      [45, 48, 52],
      [47, 50, 54],
    ],
  },
  {
    id: 'duel_rival',
    title: 'Thunder Strike (Rival Duel)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_rival.ogg',
    bpm: 152,
    keyLabel: 'F# Minor',
    mood: 'Aggressive Rival Synth-Rock',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.05,
    melody: [
      78, 78, 0, 81, 80, 0, 78, 76,
      78, 0, 83, 0, 81, 80, 78, 0,
      74, 74, 0, 78, 76, 0, 74, 73,
      76, 78, 80, 81, 80, 0, 73, 0,
    ],
    bass: [42, 42, 42, 45, 42, 42, 49, 47, 38, 38, 38, 42, 40, 40, 49, 44],
    chords: [
      [54, 57, 61],
      [54, 57, 61],
      [50, 54, 57],
      [49, 53, 56],
    ],
  },
  {
    id: 'duel_tournament',
    title: 'Arena Clash (Tournament Duel)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'tournament',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_tournament.ogg',
    bpm: 148,
    keyLabel: 'B Minor',
    mood: 'Driving Stadium Anthem',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      71, 0, 74, 78, 83, 0, 81, 0,
      78, 0, 76, 74, 76, 78, 74, 0,
      79, 0, 81, 83, 86, 0, 83, 81,
      78, 79, 81, 0, 83, 0, 0, 0,
    ],
    bass: [47, 47, 50, 47, 43, 43, 47, 43, 45, 45, 49, 45, 42, 42, 46, 42],
    chords: [
      [47, 50, 54],
      [55, 59, 62],
      [45, 49, 52],
      [54, 58, 61],
    ],
  },
  {
    id: 'duel_elite',
    title: 'Cyber Overdrive (Elite Duelist)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_elite.ogg',
    bpm: 150,
    keyLabel: 'C Minor',
    mood: 'Sleek High-Tech Arpeggio Rock',
    leadVoice: 'synth',
    counterVoice: 'guitar',
    drumStyle: 'electro',
    useArp: true,
    intensity: 1.02,
    melody: [
      72, 75, 79, 0, 84, 0, 82, 79,
      77, 79, 75, 0, 74, 0, 72, 74,
      75, 0, 79, 82, 84, 0, 86, 84,
      82, 79, 77, 75, 74, 0, 79, 0,
    ],
    bass: [48, 48, 36, 48, 44, 44, 32, 44, 46, 46, 34, 46, 43, 43, 47, 43],
    chords: [
      [48, 51, 55],
      [44, 48, 51],
      [46, 50, 53],
      [43, 47, 50],
    ],
  },
  {
    id: 'duel_shadow',
    title: 'Veil of Shadows (Shadow Duel)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_shadow.ogg',
    bpm: 132,
    keyLabel: 'D Minor',
    mood: 'Dark Gothic Organ & Electro-Rock',
    leadVoice: 'organ',
    counterVoice: 'guitar',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.96,
    melody: [
      74, 0, 77, 76, 74, 0, 73, 0,
      74, 77, 81, 0, 82, 0, 81, 0,
      79, 0, 77, 76, 74, 0, 70, 0,
      69, 73, 76, 79, 76, 0, 73, 0,
    ],
    bass: [38, 38, 38, 41, 38, 38, 37, 37, 46, 46, 43, 43, 45, 45, 49, 45],
    chords: [
      [50, 53, 57],
      [49, 52, 55],
      [46, 50, 53],
      [45, 49, 52],
    ],
  },
  {
    id: 'duel_boss',
    title: 'Ancient Mechanism (Major Boss)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_boss.ogg',
    bpm: 144,
    keyLabel: 'A Minor',
    mood: 'Dramatic Orchestral-Rock',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.08,
    melody: [
      69, 0, 76, 0, 77, 76, 74, 72,
      71, 0, 76, 0, 80, 0, 76, 0,
      81, 0, 83, 84, 83, 81, 79, 77,
      76, 0, 79, 77, 76, 0, 71, 0,
    ],
    harmony: [
      64, 0, 72, 0, 72, 72, 69, 69,
      68, 0, 71, 0, 76, 0, 71, 0,
      76, 0, 79, 81, 79, 76, 74, 72,
      71, 0, 74, 72, 71, 0, 68, 0,
    ],
    bass: [45, 45, 45, 48, 40, 40, 44, 47, 41, 41, 43, 43, 40, 40, 44, 40],
    chords: [
      [57, 60, 64],
      [52, 56, 59],
      [53, 57, 60],
      [52, 56, 59],
    ],
  },
  {
    id: 'duel_final',
    title: 'Sacred Ascension (Final Boss)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/duel_final.ogg',
    bpm: 158,
    keyLabel: 'E Minor',
    mood: 'Epic Climax Symphonic Metal',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.12,
    melody: [
      76, 79, 83, 88, 0, 86, 84, 83,
      81, 83, 84, 83, 81, 79, 78, 0,
      76, 79, 83, 88, 0, 91, 90, 88,
      86, 83, 84, 81, 83, 0, 88, 0,
    ],
    harmony: [
      71, 74, 79, 83, 0, 81, 79, 78,
      76, 78, 79, 78, 76, 74, 73, 0,
      71, 74, 79, 83, 0, 86, 84, 83,
      81, 79, 79, 76, 78, 0, 83, 0,
    ],
    bass: [40, 40, 40, 43, 45, 45, 47, 47, 48, 48, 50, 50, 47, 47, 51, 47],
    chords: [
      [52, 55, 59],
      [45, 48, 52],
      [48, 52, 55],
      [47, 51, 54],
    ],
  },

  /* ===================== YU-GI-OH! GX — STORY & EVENTS ===================== */
  {
    id: 'story_friendship',
    title: 'Bonds of the Dorm (Friendship)',
    series: 'gx',
    category: 'story',
    franchiseCategory: 'story_cutscene',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/story_friendship.ogg',
    bpm: 114,
    keyLabel: 'F Major',
    mood: 'Heartfelt Cheerful Anime Theme',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: false,
    intensity: 0.62,
    melody: [
      77, 0, 76, 74, 72, 0, 69, 0,
      70, 72, 74, 77, 76, 0, 0, 0,
      81, 0, 79, 77, 74, 0, 72, 74,
      76, 74, 72, 70, 69, 0, 0, 0,
    ],
    bass: [41, 0, 45, 0, 46, 0, 48, 0, 41, 0, 46, 0, 48, 0, 41, 0],
    chords: [
      [53, 57, 60],
      [58, 62, 65],
      [53, 57, 60],
      [48, 52, 55],
    ],
  },
  {
    id: 'story_emotional',
    title: 'Across the Sea (Emotional)',
    series: 'gx',
    category: 'story',
    franchiseCategory: 'emotional_dramatic',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/story_emotional.ogg',
    bpm: 82,
    keyLabel: 'A Minor',
    mood: 'Tender Nostalgic Ballad',
    leadVoice: 'bell',
    drumStyle: 'none',
    useArp: false,
    intensity: 0.48,
    melody: [
      76, 0, 0, 74, 72, 0, 71, 0,
      69, 0, 0, 72, 74, 0, 0, 0,
      77, 0, 0, 76, 74, 0, 72, 0,
      71, 0, 72, 71, 69, 0, 0, 0,
    ],
    bass: [45, 0, 0, 45, 41, 0, 0, 41, 48, 0, 0, 48, 43, 0, 40, 0],
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [52, 56, 59],
    ],
  },
  {
    id: 'story_mystery',
    title: 'Spirit Keys (Mystery)',
    series: 'gx',
    category: 'story',
    franchiseCategory: 'story_cutscene',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/story_mystery.ogg',
    bpm: 94,
    keyLabel: 'E Minor',
    mood: 'Intriguing Whispers',
    leadVoice: 'organ',
    drumStyle: 'suspense',
    useArp: true,
    intensity: 0.52,
    melody: [
      71, 0, 72, 0, 71, 0, 67, 0,
      66, 0, 67, 0, 64, 0, 0, 0,
      76, 0, 75, 0, 76, 0, 71, 0,
      70, 0, 71, 0, 67, 0, 0, 0,
    ],
    bass: [40, 0, 0, 40, 39, 0, 0, 39, 38, 0, 0, 38, 35, 0, 39, 0],
    chords: [
      [52, 55, 59],
      [51, 54, 59],
      [50, 54, 57],
      [47, 51, 54],
    ],
  },
  {
    id: 'story_revelation',
    title: 'Truth Unveiled (Major Revelation)',
    series: 'gx',
    category: 'story',
    franchiseCategory: 'emotional_dramatic',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/story_revelation.ogg',
    bpm: 118,
    keyLabel: 'C Minor',
    mood: 'Dramatic Tension & Brass',
    leadVoice: 'brass',
    counterVoice: 'organ',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.85,
    melody: [
      72, 0, 0, 75, 79, 0, 78, 0,
      79, 0, 0, 84, 83, 0, 0, 0,
      80, 0, 0, 79, 77, 0, 75, 0,
      74, 0, 75, 74, 72, 0, 0, 0,
    ],
    bass: [36, 36, 48, 36, 43, 43, 47, 43, 44, 44, 41, 41, 43, 43, 47, 43],
    chords: [
      [48, 51, 55],
      [43, 47, 50],
      [44, 48, 51],
      [43, 47, 50],
    ],
  },
  {
    id: 'story_victory',
    title: "That's Game! (Victory Celebration)",
    series: 'gx',
    category: 'story',
    franchiseCategory: 'victory_defeat',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/story_victory.ogg',
    bpm: 136,
    keyLabel: 'D Major',
    mood: 'Triumphant Uplifting Fanfare',
    leadVoice: 'brass',
    counterVoice: 'bell',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.9,
    melody: [
      74, 74, 78, 81, 86, 0, 86, 0,
      83, 81, 79, 81, 83, 0, 0, 0,
      81, 79, 78, 76, 74, 78, 81, 86,
      85, 83, 81, 85, 86, 0, 0, 0,
    ],
    bass: [38, 38, 42, 45, 43, 43, 47, 43, 45, 45, 49, 45, 38, 45, 50, 38],
    chords: [
      [50, 54, 57],
      [55, 59, 62],
      [45, 49, 52],
      [50, 54, 57],
    ],
  },
  {
    id: 'story_defeat',
    title: 'Next Time (Defeat & Reflection)',
    series: 'gx',
    category: 'story',
    franchiseCategory: 'victory_defeat',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/story_defeat.ogg',
    bpm: 78,
    keyLabel: 'G Minor',
    mood: 'Quiet Somber Resolve',
    leadVoice: 'bell',
    drumStyle: 'none',
    useArp: false,
    intensity: 0.44,
    melody: [
      74, 0, 0, 72, 70, 0, 69, 0,
      67, 0, 0, 69, 70, 0, 0, 0,
      72, 0, 0, 70, 69, 0, 67, 0,
      66, 0, 67, 66, 67, 0, 0, 0,
    ],
    bass: [43, 0, 0, 43, 39, 0, 0, 39, 48, 0, 0, 48, 42, 0, 43, 0],
    chords: [
      [55, 58, 62],
      [51, 55, 58],
      [48, 51, 55],
      [50, 54, 57],
    ],
  },
  {
    id: 'gx_special_event',
    title: 'Tag Force Festival (Special Event)',
    series: 'gx',
    category: 'story',
    franchiseCategory: 'special_event',
    audioSource: 'synth_original',
    assetRef: 'audio/gx/special_event.ogg',
    bpm: 130,
    keyLabel: 'C Major',
    mood: 'Festive Campus Event Groove',
    leadVoice: 'brass',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.88,
    melody: [
      72, 76, 79, 84, 0, 83, 81, 79,
      77, 0, 76, 74, 72, 0, 74, 76,
      79, 81, 83, 84, 0, 86, 84, 83,
      81, 79, 76, 74, 72, 0, 0, 0,
    ],
    bass: [48, 48, 55, 48, 45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 55, 43],
    chords: [
      [48, 52, 55],
      [45, 48, 52],
      [53, 57, 60],
      [55, 59, 62],
    ],
  },
  {
    id: 'gx_licensed_opening_slot',
    title: 'GX Licensed Opening / Vocal Slot',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/gx_opening_custom.ogg',
    fallbackSynthId: 'main_title',
    bpm: 138,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed GX Recording',
    leadVoice: 'guitar',
    drumStyle: 'rock',
    melody: [74, 0, 78, 81, 86, 0, 81, 0, 79, 78, 76, 78, 74, 0, 69, 0, 71, 0, 74, 78, 79, 0, 81, 79, 78, 0, 76, 74, 76, 0, 0, 0],
    bass: [38, 38, 50, 38, 43, 43, 55, 43, 47, 47, 43, 43, 45, 45, 57, 45],
    chords: [[50, 54, 57], [55, 59, 62], [47, 50, 54], [45, 49, 52]],
  },

  /* ===================== ORIGINAL YU-GI-OH! (DUEL MONSTERS) ===================== */
  {
    id: 'dm_millennium_dawn',
    title: 'Millennium Dawn (Classic Title Synth)',
    series: 'dm',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'synth_original',
    assetRef: 'audio/dm/millennium_dawn.ogg',
    bpm: 118,
    keyLabel: 'D Harmonic Minor',
    mood: 'Ancient Egyptian Brass & Organ',
    leadVoice: 'brass',
    counterVoice: 'organ',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.9,
    melody: [
      74, 0, 76, 77, 81, 0, 82, 81,
      79, 77, 76, 73, 74, 0, 69, 0,
      74, 0, 77, 81, 85, 0, 86, 81,
      82, 81, 77, 76, 74, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 46, 46, 45, 37, 38, 38, 45, 38, 45, 45, 37, 38],
    chords: [[50, 53, 57], [46, 50, 53], [45, 49, 52], [50, 53, 57]],
  },
  {
    id: 'dm_domino_streets',
    title: 'Domino City Twilight (Classic Overworld)',
    series: 'dm',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/dm/domino_streets.ogg',
    bpm: 116,
    keyLabel: 'A Minor',
    mood: 'Retro Mystery & Urban Pulse',
    leadVoice: 'bell',
    counterVoice: 'brass',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.68,
    melody: [
      69, 0, 72, 76, 74, 0, 72, 71,
      69, 0, 67, 69, 71, 0, 0, 0,
      72, 0, 76, 79, 77, 0, 76, 74,
      72, 74, 71, 69, 69, 0, 0, 0,
    ],
    bass: [45, 0, 48, 45, 43, 0, 47, 43, 41, 0, 45, 41, 40, 0, 47, 40],
    chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]],
  },
  {
    id: 'dm_battle_city_duel',
    title: 'Shadow Game Showdown (Classic Duel)',
    series: 'dm',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/dm/battle_city_duel.ogg',
    bpm: 142,
    keyLabel: 'C Minor',
    mood: 'Urgent Battle City Synth-Orchestra',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      72, 75, 79, 0, 78, 79, 75, 74,
      72, 0, 74, 75, 74, 0, 71, 0,
      72, 75, 79, 84, 83, 79, 80, 79,
      77, 75, 74, 72, 74, 0, 79, 0,
    ],
    bass: [48, 48, 36, 48, 44, 44, 43, 43, 41, 41, 48, 41, 43, 43, 47, 43],
    chords: [[48, 51, 55], [44, 48, 51], [41, 44, 48], [43, 47, 50]],
  },
  {
    id: 'dm_kaiba_rival',
    title: 'White Dragon Pride (Classic Rival)',
    series: 'dm',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/dm/kaiba_rival.ogg',
    bpm: 150,
    keyLabel: 'E Minor',
    mood: 'Sharp Aristocratic Power Chord',
    leadVoice: 'guitar',
    counterVoice: 'organ',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.05,
    melody: [
      76, 76, 79, 83, 81, 0, 79, 78,
      76, 0, 74, 76, 78, 0, 71, 0,
      83, 83, 81, 79, 81, 0, 84, 83,
      81, 79, 78, 76, 78, 0, 83, 0,
    ],
    bass: [40, 40, 40, 43, 45, 45, 47, 43, 48, 48, 45, 45, 47, 47, 51, 47],
    chords: [[52, 55, 59], [45, 48, 52], [48, 52, 55], [47, 51, 54]],
  },
  {
    id: 'dm_pharaoh_destiny',
    title: "Pharaoh's Awakening (Classic Boss)",
    series: 'dm',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/dm/pharaoh_destiny.ogg',
    bpm: 138,
    keyLabel: 'A Harmonic Minor',
    mood: 'Heroic Egyptian God Fanfare',
    leadVoice: 'brass',
    counterVoice: 'organ',
    drumStyle: 'march',
    useArp: true,
    intensity: 1.1,
    melody: [
      69, 0, 76, 77, 81, 0, 80, 0,
      81, 83, 84, 81, 80, 0, 76, 0,
      84, 0, 83, 81, 80, 81, 77, 76,
      77, 76, 74, 72, 71, 0, 69, 0,
    ],
    bass: [45, 45, 48, 45, 40, 40, 44, 40, 41, 41, 45, 41, 40, 40, 44, 45],
    chords: [[57, 60, 64], [52, 56, 59], [53, 57, 60], [52, 56, 59]],
  },
  {
    id: 'dm_licensed_theme_slot',
    title: 'DM Licensed Soundtrack Slot',
    series: 'dm',
    category: 'story',
    franchiseCategory: 'special_event',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/dm_theme_custom.ogg',
    fallbackSynthId: 'dm_pharaoh_destiny',
    bpm: 138,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed DM Recording',
    leadVoice: 'brass',
    drumStyle: 'march',
    melody: [69, 0, 76, 77, 81, 0, 80, 0, 81, 83, 84, 81, 80, 0, 76, 0, 84, 0, 83, 81, 80, 81, 77, 76, 77, 76, 74, 72, 71, 0, 69, 0],
    bass: [45, 45, 48, 45, 40, 40, 44, 40, 41, 41, 45, 41, 40, 40, 44, 45],
    chords: [[57, 60, 64], [52, 56, 59], [53, 57, 60], [52, 56, 59]],
  },

  /* ===================== YU-GI-OH! 5D'S ===================== */
  {
    id: '5ds_turbo_horizon',
    title: "Overdrive Runner (5D's Title Synth)",
    series: '5ds',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'synth_original',
    assetRef: 'audio/5ds/turbo_horizon.ogg',
    bpm: 152,
    keyLabel: 'D Minor',
    mood: 'High-Speed Synchro Synth-Rock',
    leadVoice: 'synth',
    counterVoice: 'guitar',
    drumStyle: 'electro',
    useArp: true,
    intensity: 1.0,
    melody: [
      74, 0, 77, 81, 86, 0, 84, 81,
      79, 81, 77, 0, 74, 0, 76, 77,
      81, 0, 84, 86, 88, 0, 86, 84,
      81, 79, 77, 76, 74, 0, 81, 0,
    ],
    bass: [38, 38, 50, 38, 46, 46, 58, 46, 43, 43, 55, 43, 45, 45, 57, 45],
    chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
  },
  {
    id: '5ds_neo_domino_highway',
    title: "Neo Domino Highway (5D's Overworld)",
    series: '5ds',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/5ds/neo_domino_highway.ogg',
    bpm: 132,
    keyLabel: 'B Minor',
    mood: 'Sleek Neon Motorway Pulse',
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.78,
    melody: [
      71, 0, 74, 78, 79, 0, 78, 74,
      73, 0, 74, 76, 74, 0, 71, 0,
      74, 0, 78, 81, 83, 0, 81, 78,
      76, 74, 73, 71, 73, 0, 0, 0,
    ],
    bass: [47, 47, 50, 47, 43, 43, 47, 43, 45, 45, 49, 45, 42, 42, 46, 42],
    chords: [[47, 50, 54], [43, 47, 50], [45, 49, 52], [42, 46, 49]],
  },
  {
    id: '5ds_clear_mind_duel',
    title: "Clear Velocity (5D's Turbo Duel)",
    series: '5ds',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/5ds/clear_mind_duel.ogg',
    bpm: 162,
    keyLabel: 'E Minor',
    mood: 'Blistering Speed Synth & Guitar',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.08,
    melody: [
      76, 79, 83, 86, 83, 0, 81, 79,
      78, 79, 81, 83, 79, 0, 76, 0,
      79, 81, 83, 86, 88, 0, 86, 83,
      81, 79, 78, 76, 78, 0, 83, 0,
    ],
    bass: [40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 47, 47, 59, 47],
    chords: [[52, 55, 59], [55, 59, 62], [45, 48, 52], [47, 50, 54]],
  },
  {
    id: '5ds_fortune_cup',
    title: "Fortune Stadium Circuit (5D's Tournament)",
    series: '5ds',
    category: 'duels',
    franchiseCategory: 'tournament',
    audioSource: 'synth_original',
    assetRef: 'audio/5ds/fortune_cup.ogg',
    bpm: 154,
    keyLabel: 'A Minor',
    mood: 'Roaring Arena Synchro Clash',
    leadVoice: 'brass',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      69, 72, 76, 81, 0, 79, 76, 74,
      72, 74, 76, 79, 76, 0, 72, 0,
      77, 79, 81, 84, 0, 83, 81, 79,
      76, 79, 81, 83, 81, 0, 76, 0,
    ],
    bass: [45, 45, 48, 45, 43, 43, 47, 43, 41, 41, 45, 41, 40, 40, 44, 40],
    chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]],
  },
  {
    id: '5ds_crimson_signer_boss',
    title: "Crimson Signer Summit (5D's Boss)",
    series: '5ds',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/5ds/crimson_signer_boss.ogg',
    bpm: 164,
    keyLabel: 'F# Minor',
    mood: 'Symphonic Speed Metal',
    leadVoice: 'guitar',
    counterVoice: 'organ',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.12,
    melody: [
      78, 81, 85, 90, 0, 88, 85, 83,
      81, 83, 85, 81, 80, 0, 78, 0,
      74, 78, 81, 86, 0, 85, 83, 81,
      80, 81, 83, 85, 88, 0, 90, 0,
    ],
    bass: [42, 42, 45, 42, 49, 49, 47, 45, 38, 38, 42, 38, 40, 40, 44, 42],
    chords: [[54, 57, 61], [49, 53, 56], [50, 54, 57], [49, 52, 56]],
  },
  {
    id: '5ds_licensed_slot',
    title: "5D's Licensed Soundtrack Slot",
    series: '5ds',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/5ds_theme_custom.ogg',
    fallbackSynthId: '5ds_clear_mind_duel',
    bpm: 158,
    keyLabel: 'User Audio Slot',
    mood: "Attach Official / User-Licensed 5D's Recording",
    leadVoice: 'guitar',
    drumStyle: 'double',
    melody: [76, 79, 83, 86, 83, 0, 81, 79, 78, 79, 81, 83, 79, 0, 76, 0, 79, 81, 83, 86, 88, 0, 86, 83, 81, 79, 78, 76, 78, 0, 83, 0],
    bass: [40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 47, 47, 59, 47],
    chords: [[52, 55, 59], [55, 59, 62], [45, 48, 52], [47, 50, 54]],
  },

  /* ===================== YU-GI-OH! ZEXAL ===================== */
  {
    id: 'zexal_astral_gate',
    title: 'Astral Gateways (ZEXAL Overworld)',
    series: 'zexal',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/zexal/astral_gate.ogg',
    bpm: 124,
    keyLabel: 'F Major',
    mood: 'Cosmic Hopeful Synth Chimes',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.72,
    melody: [
      72, 0, 77, 81, 79, 0, 77, 74,
      72, 0, 74, 76, 77, 0, 0, 0,
      74, 0, 79, 82, 81, 0, 79, 77,
      76, 74, 72, 74, 77, 0, 0, 0,
    ],
    bass: [41, 0, 48, 41, 46, 0, 48, 41, 43, 0, 48, 43, 48, 0, 41, 48],
    chords: [[53, 57, 60], [58, 62, 65], [55, 58, 62], [48, 52, 55]],
  },
  {
    id: 'zexal_kattobingu_duel',
    title: 'High Five Sky (ZEXAL Duel)',
    series: 'zexal',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/zexal/kattobingu_duel.ogg',
    bpm: 148,
    keyLabel: 'G Major',
    mood: 'Upbeat Brass & Heroic Electro',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      79, 0, 83, 86, 84, 0, 83, 81,
      79, 81, 83, 0, 74, 0, 78, 79,
      83, 0, 86, 88, 86, 0, 84, 83,
      81, 79, 78, 79, 83, 0, 86, 0,
    ],
    bass: [43, 43, 50, 43, 48, 48, 55, 48, 45, 45, 50, 45, 43, 47, 50, 43],
    chords: [[55, 59, 62], [48, 52, 55], [45, 48, 52], [50, 54, 57]],
  },
  {
    id: 'zexal_barian_clash',
    title: 'Chaos Rank-Up (ZEXAL Boss)',
    series: 'zexal',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/zexal/barian_clash.ogg',
    bpm: 152,
    keyLabel: 'C# Minor',
    mood: 'Intense Barian Chaos Choir-Synth',
    leadVoice: 'organ',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.08,
    melody: [
      73, 0, 76, 80, 85, 0, 83, 80,
      78, 80, 76, 0, 75, 0, 73, 0,
      76, 0, 80, 83, 85, 0, 88, 85,
      83, 80, 78, 76, 75, 0, 80, 0,
    ],
    bass: [37, 37, 44, 37, 40, 40, 44, 40, 42, 42, 45, 42, 39, 39, 44, 39],
    chords: [[49, 52, 56], [52, 56, 59], [54, 57, 61], [51, 55, 58]],
  },
  {
    id: 'zexal_licensed_slot',
    title: 'ZEXAL Licensed Soundtrack Slot',
    series: 'zexal',
    category: 'duels',
    franchiseCategory: 'tournament',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/zexal_theme_custom.ogg',
    fallbackSynthId: 'zexal_kattobingu_duel',
    bpm: 148,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed ZEXAL Recording',
    leadVoice: 'brass',
    drumStyle: 'rock',
    melody: [79, 0, 83, 86, 84, 0, 83, 81, 79, 81, 83, 0, 74, 0, 78, 79, 83, 0, 86, 88, 86, 0, 84, 83, 81, 79, 78, 79, 83, 0, 86, 0],
    bass: [43, 43, 50, 43, 48, 48, 55, 48, 45, 45, 50, 45, 43, 47, 50, 43],
    chords: [[55, 59, 62], [48, 52, 55], [45, 48, 52], [50, 54, 57]],
  },

  /* ===================== YU-GI-OH! ARC-V ===================== */
  {
    id: 'arcv_pendulum_plaza',
    title: 'Paradise Courtyard (ARC-V Location)',
    series: 'arcv',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/arcv/pendulum_plaza.ogg',
    bpm: 126,
    keyLabel: 'E Major',
    mood: 'Theatrical Swinging Promenade',
    leadVoice: 'bell',
    counterVoice: 'brass',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.74,
    melody: [
      76, 0, 80, 83, 81, 0, 80, 78,
      76, 78, 80, 0, 75, 0, 71, 0,
      73, 0, 76, 80, 81, 0, 80, 78,
      80, 81, 83, 80, 76, 0, 0, 0,
    ],
    bass: [40, 0, 47, 40, 45, 0, 47, 45, 44, 0, 49, 44, 47, 0, 40, 47],
    chords: [[52, 56, 59], [45, 49, 52], [44, 47, 52], [47, 51, 54]],
  },
  {
    id: 'arcv_action_curtain',
    title: 'Ladies & Gentlemen! (ARC-V Action Duel)',
    series: 'arcv',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/arcv/action_curtain.ogg',
    bpm: 150,
    keyLabel: 'D Minor',
    mood: 'Dynamic Circus-Rock Showtime',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      74, 77, 81, 0, 84, 82, 81, 79,
      77, 79, 81, 0, 76, 0, 74, 0,
      77, 81, 84, 86, 0, 84, 82, 81,
      79, 81, 77, 76, 74, 0, 81, 0,
    ],
    bass: [38, 38, 45, 38, 46, 46, 48, 46, 41, 41, 48, 41, 45, 45, 49, 45],
    chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [45, 49, 52]],
  },
  {
    id: 'arcv_dimension_rivalry',
    title: 'Four-Dimension Clash (ARC-V Rival)',
    series: 'arcv',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/arcv/dimension_rivalry.ogg',
    bpm: 156,
    keyLabel: 'G Minor',
    mood: 'Dramatic Cross-Dimension Fury',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.06,
    melody: [
      79, 0, 82, 86, 84, 82, 81, 79,
      77, 79, 81, 0, 74, 0, 78, 0,
      79, 82, 86, 89, 87, 86, 84, 82,
      81, 82, 79, 78, 79, 0, 86, 0,
    ],
    bass: [43, 43, 50, 43, 48, 48, 55, 48, 46, 46, 50, 46, 50, 50, 54, 50],
    chords: [[55, 58, 62], [48, 51, 55], [46, 50, 53], [50, 54, 57]],
  },
  {
    id: 'arcv_licensed_slot',
    title: 'ARC-V Licensed Soundtrack Slot',
    series: 'arcv',
    category: 'story',
    franchiseCategory: 'story_cutscene',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/arcv_theme_custom.ogg',
    fallbackSynthId: 'arcv_action_curtain',
    bpm: 150,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed ARC-V Recording',
    leadVoice: 'brass',
    drumStyle: 'rock',
    melody: [74, 77, 81, 0, 84, 82, 81, 79, 77, 79, 81, 0, 76, 0, 74, 0, 77, 81, 84, 86, 0, 84, 82, 81, 79, 81, 77, 76, 74, 0, 81, 0],
    bass: [38, 38, 45, 38, 46, 46, 48, 46, 41, 41, 48, 41, 45, 45, 49, 45],
    chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [45, 49, 52]],
  },

  /* ===================== YU-GI-OH! VRAINS ===================== */
  {
    id: 'vrains_link_network',
    title: 'Into the VRAINS Grid (Main Menu Synth)',
    series: 'vrains',
    category: 'title',
    franchiseCategory: 'main_menu',
    audioSource: 'synth_original',
    assetRef: 'audio/vrains/link_network.ogg',
    bpm: 136,
    keyLabel: 'C Minor',
    mood: 'Sleek Cyberspace Trance',
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.85,
    melody: [
      72, 0, 75, 79, 0, 84, 82, 79,
      77, 0, 75, 74, 75, 0, 72, 0,
      74, 0, 77, 80, 0, 84, 82, 80,
      79, 77, 75, 74, 72, 0, 79, 0,
    ],
    bass: [48, 48, 36, 48, 44, 44, 32, 44, 41, 41, 48, 41, 43, 43, 47, 43],
    chords: [[48, 51, 55], [44, 48, 51], [41, 44, 48], [43, 47, 50]],
  },
  {
    id: 'vrains_speed_duel',
    title: 'Data Storm Access (VRAINS Duel)',
    series: 'vrains',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/vrains/speed_duel.ogg',
    bpm: 160,
    keyLabel: 'A Minor',
    mood: 'High-Voltage Cyber Drum-and-Synth',
    leadVoice: 'synth',
    counterVoice: 'guitar',
    drumStyle: 'electro',
    useArp: true,
    intensity: 1.05,
    melody: [
      76, 81, 84, 0, 83, 81, 79, 76,
      77, 79, 81, 0, 76, 0, 72, 0,
      79, 81, 84, 88, 0, 86, 84, 83,
      81, 79, 77, 76, 79, 0, 84, 0,
    ],
    bass: [45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43, 40, 40, 52, 40],
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
  },
  {
    id: 'vrains_ignis_boss',
    title: 'Circuit of Eternity (VRAINS Boss)',
    series: 'vrains',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/vrains/ignis_boss.ogg',
    bpm: 166,
    keyLabel: 'E Minor',
    mood: 'Cybernetic Final Link Climax',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.1,
    melody: [
      76, 79, 83, 88, 86, 84, 83, 81,
      79, 83, 86, 84, 83, 0, 78, 0,
      81, 83, 84, 88, 91, 88, 86, 84,
      83, 81, 79, 78, 83, 0, 88, 0,
    ],
    bass: [40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 47, 47, 59, 47],
    chords: [[52, 55, 59], [55, 59, 62], [45, 48, 52], [47, 51, 54]],
  },
  {
    id: 'vrains_licensed_slot',
    title: 'VRAINS Licensed Soundtrack Slot',
    series: 'vrains',
    category: 'story',
    franchiseCategory: 'special_event',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/vrains_theme_custom.ogg',
    fallbackSynthId: 'vrains_speed_duel',
    bpm: 160,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed VRAINS Recording',
    leadVoice: 'synth',
    drumStyle: 'electro',
    melody: [76, 81, 84, 0, 83, 81, 79, 76, 77, 79, 81, 0, 76, 0, 72, 0, 79, 81, 84, 88, 0, 86, 84, 83, 81, 79, 77, 76, 79, 0, 84, 0],
    bass: [45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43, 40, 40, 52, 40],
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
  },

  /* ===================== YU-GI-OH! SEVENS ===================== */
  {
    id: 'sevens_goha_streets',
    title: 'Goha Town Beat (SEVENS Overworld)',
    series: 'sevens',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/sevens/goha_streets.ogg',
    bpm: 132,
    keyLabel: 'C Major',
    mood: 'Bright Arcade Chiptune Hop',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.78,
    melody: [
      72, 76, 79, 0, 84, 0, 81, 79,
      77, 76, 74, 0, 72, 0, 76, 0,
      74, 77, 81, 0, 83, 0, 81, 79,
      76, 74, 72, 74, 72, 0, 0, 0,
    ],
    bass: [48, 48, 43, 48, 41, 41, 48, 41, 43, 43, 47, 43, 48, 48, 43, 48],
    chords: [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]],
  },
  {
    id: 'sevens_rush_road',
    title: 'Seventh Road Spark (SEVENS Rush Duel)',
    series: 'sevens',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/sevens/rush_road.ogg',
    bpm: 158,
    keyLabel: 'D Major',
    mood: 'Playful Turbo Chiptune Rock',
    leadVoice: 'synth',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      74, 78, 81, 86, 0, 84, 83, 81,
      79, 81, 78, 0, 74, 0, 78, 81,
      83, 86, 88, 86, 83, 0, 81, 79,
      78, 79, 81, 85, 86, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 43, 43, 47, 43, 45, 45, 49, 45, 38, 45, 50, 38],
    chords: [[50, 54, 57], [55, 59, 62], [45, 49, 52], [50, 54, 57]],
  },
  {
    id: 'sevens_licensed_slot',
    title: 'SEVENS Licensed Soundtrack Slot',
    series: 'sevens',
    category: 'story',
    franchiseCategory: 'victory_defeat',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/sevens_theme_custom.ogg',
    fallbackSynthId: 'sevens_rush_road',
    bpm: 158,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed SEVENS Recording',
    leadVoice: 'synth',
    drumStyle: 'rock',
    melody: [74, 78, 81, 86, 0, 84, 83, 81, 79, 81, 78, 0, 74, 0, 78, 81, 83, 86, 88, 86, 83, 0, 81, 79, 78, 79, 81, 85, 86, 0, 0, 0],
    bass: [38, 38, 45, 38, 43, 43, 47, 43, 45, 45, 49, 45, 38, 45, 50, 38],
    chords: [[50, 54, 57], [55, 59, 62], [45, 49, 52], [50, 54, 57]],
  },

  /* ===================== YU-GI-OH! GO RUSH!! ===================== */
  {
    id: 'gorush_mutsuba_station',
    title: 'Mutsuba Spaceport (GO RUSH!! Location)',
    series: 'gorush',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/gorush/mutsuba_station.ogg',
    bpm: 128,
    keyLabel: 'G Major',
    mood: 'Retro Sci-Fi Frontier Groove',
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.76,
    melody: [
      74, 0, 79, 83, 81, 0, 79, 76,
      74, 0, 76, 78, 79, 0, 0, 0,
      76, 0, 81, 84, 83, 0, 81, 78,
      79, 78, 76, 74, 79, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 48, 48, 43, 48, 45, 45, 50, 45, 43, 47, 50, 43],
    chords: [[55, 59, 62], [48, 52, 55], [45, 48, 52], [50, 54, 57]],
  },
  {
    id: 'gorush_galaxy_rush',
    title: 'Starship Galactica (GO RUSH!! Duel)',
    series: 'gorush',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gorush/galaxy_rush.ogg',
    bpm: 162,
    keyLabel: 'B Minor',
    mood: 'Cosmic Arcade Guitar Synth',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'electro',
    useArp: true,
    intensity: 1.04,
    melody: [
      71, 74, 78, 83, 0, 81, 79, 78,
      76, 78, 79, 81, 78, 0, 74, 0,
      79, 81, 83, 86, 0, 84, 83, 81,
      78, 79, 81, 85, 83, 0, 86, 0,
    ],
    bass: [47, 47, 54, 47, 43, 43, 50, 43, 45, 45, 52, 45, 42, 42, 49, 42],
    chords: [[47, 50, 54], [43, 47, 50], [45, 49, 52], [42, 46, 49]],
  },
  {
    id: 'gorush_velgear_boss',
    title: 'Velgear Horizon (GO RUSH!! Boss)',
    series: 'gorush',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/gorush/velgear_boss.ogg',
    bpm: 164,
    keyLabel: 'C Minor',
    mood: 'Galactic Boss Synth-Brass',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.08,
    melody: [
      72, 75, 79, 84, 0, 83, 80, 79,
      77, 79, 75, 0, 74, 0, 79, 0,
      80, 82, 84, 87, 0, 86, 84, 82,
      79, 82, 84, 86, 84, 0, 87, 0,
    ],
    bass: [48, 48, 36, 48, 44, 44, 32, 44, 41, 41, 48, 41, 43, 43, 47, 43],
    chords: [[48, 51, 55], [44, 48, 51], [41, 44, 48], [43, 47, 50]],
  },
  {
    id: 'gorush_licensed_slot',
    title: 'GO RUSH!! Licensed Soundtrack Slot',
    series: 'gorush',
    category: 'story',
    franchiseCategory: 'special_event',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/gorush_theme_custom.ogg',
    fallbackSynthId: 'gorush_galaxy_rush',
    bpm: 162,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed GO RUSH!! Recording',
    leadVoice: 'guitar',
    drumStyle: 'electro',
    melody: [71, 74, 78, 83, 0, 81, 79, 78, 76, 78, 79, 81, 78, 0, 74, 0, 79, 81, 83, 86, 0, 84, 83, 81, 78, 79, 81, 85, 83, 0, 86, 0],
    bass: [47, 47, 54, 47, 43, 43, 50, 43, 45, 45, 52, 45, 42, 42, 49, 42],
    chords: [[47, 50, 54], [43, 47, 50], [45, 49, 52], [42, 46, 49]],
  },

  /* ===================== YU-GI-OH! MOVIES & SPECIAL PROJECTS ===================== */
  {
    id: 'movies_pyramid_awakening',
    title: 'Pyramid of Radiance (Theatrical Drama)',
    series: 'movies',
    category: 'story',
    franchiseCategory: 'emotional_dramatic',
    audioSource: 'synth_original',
    assetRef: 'audio/movies/pyramid_awakening.ogg',
    bpm: 108,
    keyLabel: 'D Minor',
    mood: 'Sweeping Cinematic Brass & Bells',
    leadVoice: 'brass',
    counterVoice: 'bell',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.86,
    melody: [
      74, 0, 0, 77, 81, 0, 84, 0,
      82, 0, 81, 79, 77, 0, 76, 0,
      74, 0, 77, 81, 86, 0, 84, 0,
      81, 79, 77, 76, 74, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 46, 46, 48, 46, 41, 41, 48, 41, 45, 45, 37, 38],
    chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [45, 49, 52]],
  },
  {
    id: 'movies_dark_side_climax',
    title: 'Dimension Finale (Theatrical Boss)',
    series: 'movies',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/movies/dark_side_climax.ogg',
    bpm: 154,
    keyLabel: 'E Minor',
    mood: 'Monumental Cinema Battle Score',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.12,
    melody: [
      76, 0, 83, 84, 83, 81, 79, 78,
      76, 79, 83, 0, 88, 0, 86, 0,
      84, 0, 83, 81, 79, 81, 83, 79,
      78, 79, 81, 83, 88, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 48, 48, 47, 45, 43, 43, 50, 43, 47, 47, 51, 47],
    chords: [[52, 55, 59], [48, 52, 55], [55, 59, 62], [47, 51, 54]],
  },
  {
    id: 'movies_bonds_beyond_time',
    title: 'Crossover Horizon (Special Project)',
    series: 'movies',
    category: 'story',
    franchiseCategory: 'special_event',
    audioSource: 'synth_original',
    assetRef: 'audio/movies/bonds_beyond_time.ogg',
    bpm: 144,
    keyLabel: 'D Major',
    mood: 'Triumphant Generation-Spanning Anthem',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.0,
    melody: [
      74, 0, 78, 81, 86, 0, 85, 86,
      83, 81, 79, 78, 76, 0, 74, 0,
      79, 0, 81, 83, 86, 0, 88, 86,
      85, 83, 81, 85, 86, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 43, 43, 47, 43, 45, 45, 49, 45, 38, 45, 50, 38],
    chords: [[50, 54, 57], [55, 59, 62], [45, 49, 52], [50, 54, 57]],
  },
  {
    id: 'movies_licensed_slot',
    title: 'Movies & Specials Licensed Slot',
    series: 'movies',
    category: 'story',
    franchiseCategory: 'story_cutscene',
    audioSource: 'external_placeholder',
    assetRef: 'audio/licensed/movies_theme_custom.ogg',
    fallbackSynthId: 'movies_pyramid_awakening',
    bpm: 108,
    keyLabel: 'User Audio Slot',
    mood: 'Attach Official / User-Licensed Movie Recording',
    leadVoice: 'brass',
    drumStyle: 'march',
    melody: [74, 0, 0, 77, 81, 0, 84, 0, 82, 0, 81, 79, 77, 0, 76, 0, 74, 0, 77, 81, 86, 0, 84, 0, 81, 79, 77, 76, 74, 0, 0, 0],
    bass: [38, 38, 45, 38, 46, 46, 48, 46, 41, 41, 48, 41, 45, 45, 37, 38],
    chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [45, 49, 52]],
  },

  /* ===================== DUELIST UNBOUND ANIME REFERENCE SOUNDTRACK ===================== */
  // 1. Title Screen & Main Menu
  {
    id: 'anime_rockman_kaze',
    title: 'Rockman no Theme ~ Kaze wo Tsukinukete (Mega Man NT Warrior)',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/rockman_kaze_wo_tsukinukete.ogg',
    bpm: 158,
    keyLabel: 'E Minor',
    mood: 'Fast Mid-2000s Synth-Rock Handheld Card-Battler Opening',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.06,
    melody: [
      76, 0, 79, 83, 88, 0, 86, 83,
      81, 83, 86, 83, 79, 0, 76, 0,
      79, 0, 83, 86, 91, 0, 88, 86,
      83, 81, 79, 81, 83, 0, 0, 0,
    ],
    harmony: [
      71, 0, 76, 79, 83, 0, 81, 79,
      76, 79, 81, 79, 74, 0, 71, 0,
      74, 0, 79, 81, 86, 0, 83, 81,
      79, 76, 74, 76, 79, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 48, 48, 43, 48, 47, 47, 50, 47],
    chords: [[52, 55, 59], [55, 59, 62], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'anime_skys_the_limit',
    title: "Sky's The Limit (Persona 4: The Animation)",
    series: 'gx',
    category: 'title',
    franchiseCategory: 'main_menu',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/skys_the_limit.ogg',
    bpm: 132,
    keyLabel: 'D Major',
    mood: 'Bright Upbeat J-Pop Brass & Guitar School-Life Tone',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.94,
    melody: [
      74, 78, 81, 0, 86, 0, 85, 81,
      79, 78, 76, 78, 74, 0, 0, 0,
      78, 81, 83, 0, 86, 85, 83, 81,
      79, 78, 76, 74, 76, 0, 0, 0,
    ],
    harmony: [
      69, 74, 78, 0, 81, 0, 81, 78,
      74, 74, 73, 74, 69, 0, 0, 0,
      74, 78, 79, 0, 83, 81, 79, 78,
      74, 73, 71, 69, 73, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 43, 43, 47, 43, 45, 45, 49, 45, 38, 42, 45, 38],
    chords: [[50, 54, 57], [55, 59, 62], [45, 49, 52], [50, 54, 57]],
  },
  {
    id: 'anime_resonance',
    title: 'Resonance (Soul Eater)',
    series: 'gx',
    category: 'title',
    franchiseCategory: 'title_startup',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/resonance.ogg',
    bpm: 164,
    keyLabel: 'C# Minor',
    mood: 'Punchy High-Tempo Rock Riff & GBA Square-Wave Lead',
    leadVoice: 'synth',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.08,
    melody: [
      73, 76, 80, 85, 0, 83, 80, 76,
      80, 0, 78, 76, 75, 76, 73, 0,
      76, 80, 83, 85, 0, 88, 85, 83,
      80, 78, 76, 78, 80, 0, 0, 0,
    ],
    harmony: [
      68, 73, 76, 80, 0, 78, 76, 73,
      76, 0, 75, 73, 71, 73, 68, 0,
      73, 76, 80, 81, 0, 83, 81, 80,
      76, 75, 73, 75, 76, 0, 0, 0,
    ],
    bass: [49, 49, 44, 49, 45, 45, 40, 45, 47, 47, 42, 47, 44, 44, 47, 44],
    chords: [[49, 52, 56], [45, 49, 52], [47, 51, 54], [44, 47, 51]],
  },

  // 2. Walking Around Duel Academy (Daytime / Dorms / Shop)
  {
    id: 'anime_peaceful_message',
    title: 'Peaceful Message (Persona 4: The Animation)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/peaceful_message.ogg',
    bpm: 104,
    keyLabel: 'F Major',
    mood: 'Laid-Back Groovy Loop for Slifer Red & Dorms',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'chill',
    useArp: true,
    intensity: 0.64,
    melody: [
      72, 0, 76, 77, 0, 81, 79, 77,
      76, 0, 74, 72, 74, 0, 0, 0,
      70, 0, 74, 77, 0, 79, 77, 74,
      76, 74, 72, 69, 72, 0, 0, 0,
    ],
    harmony: [
      69, 0, 72, 74, 0, 77, 76, 74,
      72, 0, 70, 69, 70, 0, 0, 0,
      67, 0, 70, 74, 0, 76, 74, 70,
      72, 70, 69, 65, 69, 0, 0, 0,
    ],
    bass: [41, 0, 45, 48, 46, 0, 46, 43, 48, 0, 48, 43, 41, 45, 48, 45],
    chords: [[53, 57, 60], [58, 62, 65], [48, 52, 55], [53, 57, 60]],
  },
  {
    id: 'anime_cheerful',
    title: 'Cheerful (Persona 4: The Animation)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/cheerful.ogg',
    bpm: 126,
    keyLabel: 'G Major',
    mood: 'Upbeat Bouncy Rhythm for Card Shop & Deck Builder',
    leadVoice: 'bell',
    counterVoice: 'brass',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.76,
    melody: [
      79, 0, 83, 81, 79, 76, 74, 0,
      76, 79, 81, 83, 81, 0, 0, 0,
      79, 83, 86, 84, 83, 81, 79, 76,
      74, 76, 79, 81, 79, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 48, 48, 43, 48, 45, 45, 50, 45, 43, 47, 50, 43],
    chords: [[55, 59, 62], [48, 52, 55], [45, 48, 52], [50, 54, 57]],
  },
  {
    id: 'anime_deathcity',
    title: 'DEATHCITY (Soul Eater)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/deathcity.ogg',
    bpm: 114,
    keyLabel: 'A Minor',
    mood: 'Quirky Rhythmic Bassline for Night Campus & Eccentric NPCs',
    leadVoice: 'organ',
    counterVoice: 'synth',
    drumStyle: 'electro',
    useArp: false,
    intensity: 0.72,
    melody: [
      69, 0, 72, 76, 75, 0, 72, 69,
      68, 0, 71, 74, 72, 0, 69, 0,
      76, 0, 79, 81, 80, 0, 76, 72,
      74, 72, 71, 68, 69, 0, 0, 0,
    ],
    bass: [45, 48, 52, 51, 48, 45, 43, 40, 41, 45, 48, 47, 40, 44, 47, 40],
    chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]],
  },
  {
    id: 'anime_smile_bomb',
    title: 'Smile Bomb (Yu Yu Hakusho)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/smile_bomb.ogg',
    bpm: 136,
    keyLabel: 'C Major',
    mood: 'Nostalgic Upbeat Anime Energy for Daytime Island Exploration',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.88,
    melody: [
      72, 76, 79, 0, 84, 0, 83, 79,
      77, 76, 74, 76, 72, 0, 0, 0,
      74, 77, 81, 0, 84, 83, 81, 79,
      76, 77, 79, 83, 84, 0, 0, 0,
    ],
    harmony: [
      67, 72, 76, 0, 79, 0, 79, 76,
      74, 72, 71, 72, 67, 0, 0, 0,
      69, 74, 77, 0, 81, 79, 77, 76,
      72, 74, 76, 79, 81, 0, 0, 0,
    ],
    bass: [48, 48, 43, 48, 45, 45, 40, 45, 41, 41, 48, 41, 43, 43, 47, 43],
    chords: [[48, 52, 55], [45, 48, 52], [53, 57, 60], [55, 59, 62]],
  },

  // 3. Standard Duels & Class Matches
  {
    id: 'anime_reach_out_truth',
    title: 'Reach Out To The Truth (Persona 4: The Animation)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/reach_out_to_the_truth.ogg',
    bpm: 144,
    keyLabel: 'A Minor',
    mood: 'Energetic Guitar & Synth Melody Built for Battle Loops',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.98,
    melody: [
      76, 0, 79, 81, 84, 0, 83, 81,
      79, 76, 74, 76, 72, 0, 69, 0,
      74, 0, 76, 79, 81, 0, 84, 83,
      81, 79, 76, 79, 81, 0, 0, 0,
    ],
    harmony: [
      72, 0, 76, 77, 81, 0, 79, 77,
      76, 72, 71, 72, 69, 0, 64, 0,
      71, 0, 72, 76, 77, 0, 81, 79,
      77, 76, 72, 76, 77, 0, 0, 0,
    ],
    bass: [45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43, 40, 40, 47, 40],
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
  },
  {
    id: 'anime_be_somewhere',
    title: 'Be Somewhere (Mega Man NT Warrior: Stream)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/be_somewhere.ogg',
    bpm: 156,
    keyLabel: 'F# Minor',
    mood: 'Driving Mid-2000s Anime Battle Rock with Loopable Chorus',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.02,
    melody: [
      78, 81, 85, 0, 88, 0, 86, 85,
      83, 81, 78, 81, 83, 0, 0, 0,
      81, 85, 86, 0, 90, 0, 88, 86,
      85, 83, 81, 83, 85, 0, 0, 0,
    ],
    bass: [42, 42, 49, 42, 47, 47, 50, 47, 45, 45, 52, 45, 49, 49, 53, 49],
    chords: [[54, 57, 61], [50, 54, 57], [45, 49, 52], [49, 53, 56]],
  },
  {
    id: 'anime_combat_license',
    title: 'Combat License (My Hero Academia)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/combat_license.ogg',
    bpm: 140,
    keyLabel: 'D Minor',
    mood: 'Snappy Competitive Rhythm for Sparring & Practical Exams',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'march',
    useArp: false,
    intensity: 0.94,
    melody: [
      74, 74, 77, 81, 0, 79, 77, 76,
      74, 0, 77, 79, 81, 0, 0, 0,
      82, 81, 79, 77, 79, 0, 77, 76,
      74, 76, 77, 81, 74, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 46, 46, 48, 46, 41, 41, 48, 41, 45, 45, 40, 45],
    chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [45, 49, 52]],
  },
  {
    id: 'anime_black_star',
    title: 'Black★Star (Never Lose Myself) (Soul Eater)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/black_star.ogg',
    bpm: 150,
    keyLabel: 'E Minor',
    mood: 'Upbeat Confident Rock Beat for Energetic Rivals',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 0.96,
    melody: [
      76, 76, 79, 83, 0, 81, 79, 76,
      83, 0, 81, 79, 78, 79, 76, 0,
      79, 81, 83, 86, 0, 83, 81, 79,
      81, 83, 86, 88, 83, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 48, 48, 43, 48, 47, 47, 50, 47],
    chords: [[52, 55, 59], [55, 59, 62], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'anime_lets_beyblade',
    title: "Let's Beyblade! (Beyblade)",
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'normal_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/lets_beyblade.ogg',
    bpm: 160,
    keyLabel: 'G Minor',
    mood: 'High-Energy Nostalgic Saturday-Morning Fast-Paced Battle Rock',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.02,
    melody: [
      79, 79, 82, 86, 0, 84, 82, 79,
      77, 79, 82, 0, 79, 0, 74, 0,
      82, 84, 86, 89, 0, 87, 86, 84,
      82, 84, 86, 89, 91, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 41, 41, 48, 41, 39, 39, 46, 39, 46, 46, 50, 46],
    chords: [[55, 58, 62], [53, 57, 60], [51, 55, 58], [50, 54, 57]],
  },

  // 4. Rival Showdowns & Tournament Finals
  {
    id: 'anime_number_one',
    title: 'Number One (Bleach)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/number_one.ogg',
    bpm: 134,
    keyLabel: 'E Minor',
    mood: 'Swaggering Guitar & Beat Drop for Ace Monster Turnarounds',
    leadVoice: 'guitar',
    counterVoice: 'brass',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.08,
    melody: [
      76, 0, 76, 79, 83, 0, 81, 79,
      83, 0, 88, 0, 86, 83, 81, 0,
      79, 0, 81, 83, 86, 0, 83, 81,
      79, 76, 79, 83, 88, 0, 0, 0,
    ],
    harmony: [
      71, 0, 71, 76, 79, 0, 76, 74,
      79, 0, 83, 0, 81, 79, 76, 0,
      74, 0, 76, 79, 81, 0, 79, 76,
      74, 71, 74, 79, 83, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 45, 45, 52, 45, 47, 47, 50, 47],
    chords: [[52, 55, 59], [55, 59, 62], [45, 48, 52], [47, 51, 54]],
  },
  {
    id: 'anime_jet_set_run',
    title: 'Jet Set Run (My Hero Academia)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'tournament',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/jet_set_run.ogg',
    bpm: 154,
    keyLabel: 'C Minor',
    mood: 'Fast-Paced Heroic Rock-Orchestra Hybrid for Tournament Brackets',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.08,
    melody: [
      72, 75, 79, 84, 0, 82, 80, 79,
      77, 79, 80, 84, 82, 0, 79, 0,
      80, 82, 84, 87, 0, 86, 84, 82,
      84, 86, 87, 91, 96, 0, 0, 0,
    ],
    bass: [48, 48, 36, 48, 44, 44, 32, 44, 46, 46, 34, 46, 43, 43, 47, 43],
    chords: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]],
  },
  {
    id: 'anime_clavar_la_espada',
    title: 'Clavar La Espada (Bleach)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'rival_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/clavar_la_espada.ogg',
    bpm: 148,
    keyLabel: 'A Phrygian',
    mood: 'Fast Spanish-Guitar Flair for Flashy Dramatic Rivals',
    leadVoice: 'guitar',
    counterVoice: 'bell',
    drumStyle: 'march',
    useArp: true,
    intensity: 1.04,
    melody: [
      76, 77, 79, 77, 76, 74, 72, 70,
      69, 70, 72, 74, 76, 0, 74, 0,
      76, 77, 79, 81, 82, 81, 79, 77,
      76, 74, 72, 70, 69, 0, 0, 0,
    ],
    harmony: [
      72, 74, 76, 74, 72, 70, 69, 65,
      64, 65, 69, 70, 72, 0, 70, 0,
      72, 74, 76, 77, 79, 77, 76, 74,
      72, 70, 69, 65, 64, 0, 0, 0,
    ],
    bass: [45, 45, 52, 45, 46, 46, 53, 46, 48, 48, 43, 48, 46, 46, 45, 40],
    chords: [[57, 61, 64], [58, 62, 65], [55, 59, 62], [57, 61, 64]],
  },
  {
    id: 'anime_time_make_history',
    title: 'Time To Make History (Persona 4: The Animation)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'tournament',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/time_to_make_history.ogg',
    bpm: 152,
    keyLabel: 'D Minor',
    mood: 'Punchy High-Tempo Battle Track for Tournament Duels',
    leadVoice: 'guitar',
    counterVoice: 'synth',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.04,
    melody: [
      74, 77, 81, 0, 84, 81, 79, 77,
      79, 81, 84, 86, 81, 0, 0, 0,
      86, 84, 81, 79, 81, 0, 79, 77,
      76, 77, 79, 81, 86, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 43, 43, 50, 43, 46, 46, 53, 46, 45, 45, 52, 45],
    chords: [[50, 53, 57], [55, 58, 62], [46, 50, 53], [45, 49, 52]],
  },

  // 5. Boss Duels & Shadow Riders / High Stakes
  {
    id: 'anime_treachery',
    title: 'Treachery (Bleach)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/treachery.ogg',
    bpm: 128,
    keyLabel: 'C Minor',
    mood: 'Menacing Dramatic Orchestral Tension for Villain Reveals & Final Bosses',
    leadVoice: 'organ',
    counterVoice: 'brass',
    drumStyle: 'march',
    useArp: true,
    intensity: 1.08,
    melody: [
      72, 0, 0, 75, 79, 0, 78, 0,
      77, 0, 75, 74, 72, 0, 71, 0,
      72, 0, 75, 79, 84, 0, 83, 0,
      80, 79, 77, 75, 74, 0, 0, 0,
    ],
    harmony: [
      60, 0, 0, 63, 67, 0, 66, 0,
      65, 0, 63, 62, 60, 0, 59, 0,
      60, 0, 63, 67, 72, 0, 71, 0,
      68, 67, 65, 63, 62, 0, 0, 0,
    ],
    bass: [36, 36, 43, 36, 41, 41, 48, 41, 44, 44, 39, 44, 43, 43, 47, 43],
    chords: [[48, 51, 55], [41, 44, 48], [44, 48, 51], [43, 47, 50]],
  },
  {
    id: 'anime_precipice_defeat',
    title: 'On The Precipice of Defeat (Bleach)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/on_the_precipice_of_defeat.ogg',
    bpm: 146,
    keyLabel: 'D Minor',
    mood: 'Tense Driving Rhythm for Low-LP Comebacks & Shadow Duels',
    leadVoice: 'guitar',
    counterVoice: 'organ',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.12,
    melody: [
      74, 76, 77, 0, 81, 0, 79, 77,
      76, 77, 79, 81, 74, 0, 0, 0,
      82, 81, 79, 77, 79, 0, 81, 82,
      86, 84, 82, 81, 85, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 46, 46, 53, 46, 43, 43, 50, 43, 45, 45, 52, 45],
    chords: [[50, 53, 57], [46, 50, 53], [55, 58, 62], [45, 49, 52]],
  },
  {
    id: 'anime_you_say_run',
    title: 'You Say Run (My Hero Academia)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'emotional_dramatic',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/you_say_run.ogg',
    bpm: 156,
    keyLabel: 'F Major / D Minor',
    mood: 'Emotional Rising Heroic Climax for Story-Defining Final Turns',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.15,
    melody: [
      74, 0, 77, 81, 84, 0, 86, 88,
      89, 0, 88, 86, 84, 0, 81, 0,
      82, 0, 84, 86, 89, 0, 91, 89,
      88, 86, 84, 88, 93, 0, 0, 0,
    ],
    harmony: [
      69, 0, 74, 77, 81, 0, 82, 84,
      86, 0, 84, 82, 81, 0, 77, 0,
      77, 0, 81, 82, 86, 0, 88, 86,
      84, 82, 81, 84, 89, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 46, 46, 53, 46, 48, 48, 55, 48, 41, 41, 48, 45],
    chords: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [53, 57, 60]],
  },
  {
    id: 'anime_ill_face_myself',
    title: "I'll Face Myself (Battle) (Persona 4: The Animation)",
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/anime/ill_face_myself_battle.ogg',
    bpm: 150,
    keyLabel: 'B Minor',
    mood: 'Intense Piano-and-Rock Boss Theme for Corrupted Dark-Side Rivals',
    leadVoice: 'bell',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.1,
    melody: [
      71, 74, 78, 83, 0, 81, 78, 74,
      79, 78, 76, 74, 73, 74, 71, 0,
      74, 78, 81, 83, 0, 86, 83, 81,
      78, 79, 81, 85, 83, 0, 0, 0,
    ],
    harmony: [
      66, 71, 74, 78, 0, 76, 74, 71,
      74, 73, 71, 69, 68, 71, 66, 0,
      71, 74, 78, 79, 0, 83, 79, 78,
      74, 76, 78, 81, 78, 0, 0, 0,
    ],
    bass: [47, 47, 54, 47, 43, 43, 50, 43, 45, 45, 52, 45, 42, 42, 49, 42],
    chords: [[47, 50, 54], [43, 47, 50], [45, 49, 52], [42, 46, 49]],
  },
  // Secret Locations, Dungeons & Championship Arena Stems (Bundled Playable WAV Audio)
  {
    id: 'secret_isle_mist',
    title: 'Misty Spirit Isle (Hidden Cove Theme)',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'overworld',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/secret_isle_mist.wav',
    bpm: 108,
    keyLabel: 'E Minor / Lydian Mist',
    mood: 'Ethereal Sea Fog, Spirit Lanterns & Hidden Reef Exploration',
    leadVoice: 'bell',
    counterVoice: 'synth',
    drumStyle: 'breeze',
    useArp: true,
    intensity: 0.78,
    melody: [
      76, 0, 79, 83, 81, 0, 79, 76,
      74, 0, 76, 79, 76, 0, 71, 0,
      76, 0, 79, 83, 86, 0, 84, 83,
      81, 79, 76, 74, 76, 0, 0, 0,
    ],
    harmony: [
      67, 0, 71, 76, 74, 0, 71, 69,
      67, 0, 71, 72, 71, 0, 67, 0,
      67, 0, 72, 76, 79, 0, 78, 76,
      74, 72, 71, 69, 71, 0, 0, 0,
    ],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 45, 45, 52, 45, 47, 47, 43, 40],
    chords: [[52, 55, 59], [55, 59, 62], [57, 60, 64], [54, 59, 62]],
  },
  {
    id: 'dungeon_obsidian_temple',
    title: 'Obsidian Sanctum & Forgotten Ruins',
    series: 'dm',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/dungeon_obsidian_temple.wav',
    bpm: 118,
    keyLabel: 'D Phrygian',
    mood: 'Ancient Stone Pillars, Rune Mechanisms & Subterranean Torches',
    leadVoice: 'organ',
    counterVoice: 'bell',
    drumStyle: 'march',
    useArp: true,
    intensity: 0.92,
    melody: [
      74, 0, 75, 74, 72, 0, 70, 69,
      70, 0, 72, 74, 75, 0, 74, 0,
      77, 0, 79, 77, 75, 0, 74, 72,
      74, 75, 74, 70, 69, 0, 0, 0,
    ],
    harmony: [
      62, 0, 64, 62, 60, 0, 58, 57,
      58, 0, 60, 62, 64, 0, 62, 0,
      65, 0, 67, 65, 64, 0, 62, 60,
      62, 64, 62, 58, 57, 0, 0, 0,
    ],
    bass: [38, 38, 45, 38, 39, 39, 46, 39, 41, 41, 48, 41, 38, 38, 45, 38],
    chords: [[50, 53, 57], [51, 55, 58], [53, 57, 60], [50, 53, 57]],
  },
  {
    id: 'dungeon_abandoned_lab',
    title: 'Abandoned KaibaCorp Sector B1',
    series: 'gx',
    category: 'exploration',
    franchiseCategory: 'academy_location',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/dungeon_abandoned_lab.wav',
    bpm: 126,
    keyLabel: 'C# Minor',
    mood: 'Flickering Reactor Terminals, Encrypted Doors & Solid Vision Vaults',
    leadVoice: 'synth',
    counterVoice: 'bell',
    drumStyle: 'electro',
    useArp: true,
    intensity: 0.88,
    melody: [
      73, 0, 76, 80, 79, 0, 76, 73,
      71, 0, 73, 76, 73, 0, 68, 0,
      73, 0, 76, 80, 83, 0, 81, 80,
      76, 78, 80, 76, 73, 0, 0, 0,
    ],
    bass: [37, 37, 44, 37, 35, 35, 42, 35, 33, 33, 40, 33, 44, 44, 49, 44],
    chords: [[49, 52, 56], [47, 51, 54], [45, 49, 52], [44, 48, 51]],
  },
  {
    id: 'arena_world_championship',
    title: 'Global Circuit Grand Stadium',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'tournament',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/arena_world_championship.wav',
    bpm: 148,
    keyLabel: 'G Major / E Minor',
    mood: 'Roaring Stadium Spotlights, Bracket Ceremonies & Championship Glory',
    leadVoice: 'brass',
    counterVoice: 'guitar',
    drumStyle: 'rock',
    useArp: true,
    intensity: 1.06,
    melody: [
      79, 0, 83, 86, 91, 0, 88, 86,
      83, 0, 86, 88, 91, 0, 0, 0,
      88, 86, 83, 81, 79, 0, 83, 86,
      88, 91, 93, 95, 91, 0, 0, 0,
    ],
    harmony: [
      71, 0, 74, 79, 83, 0, 81, 79,
      76, 0, 79, 81, 83, 0, 0, 0,
      81, 79, 76, 74, 71, 0, 74, 79,
      81, 83, 86, 88, 83, 0, 0, 0,
    ],
    bass: [43, 43, 50, 43, 40, 40, 47, 40, 48, 48, 55, 48, 50, 50, 57, 50],
    chords: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]],
  },
  {
    id: 'duel_legendary_boss',
    title: 'Mythic Duelist Overdrive (Boss Climax)',
    series: 'gx',
    category: 'duels',
    franchiseCategory: 'boss_duel',
    audioSource: 'synth_original',
    assetRef: 'audio/originals/duel_legendary_boss.wav',
    bpm: 158,
    keyLabel: 'C Minor',
    mood: 'Apex Legendary Boss Confrontation with Double-Time Guitars & Organ',
    leadVoice: 'guitar',
    counterVoice: 'organ',
    drumStyle: 'double',
    useArp: true,
    intensity: 1.14,
    melody: [
      72, 75, 79, 84, 0, 83, 80, 79,
      75, 77, 79, 80, 84, 0, 79, 0,
      80, 82, 84, 87, 0, 86, 84, 82,
      80, 79, 77, 79, 84, 0, 0, 0,
    ],
    harmony: [
      60, 63, 67, 72, 0, 71, 68, 67,
      63, 65, 67, 68, 72, 0, 67, 0,
      68, 70, 72, 75, 0, 74, 72, 70,
      68, 67, 65, 67, 72, 0, 0, 0,
    ],
    bass: [36, 36, 43, 36, 44, 44, 51, 44, 46, 46, 53, 46, 43, 43, 50, 43],
    chords: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]],
  },
];

export const TRACK_MAP: Record<TrackId, TrackSpec> = SOUNDTRACK_CATALOG.reduce(
  (acc, spec) => {
    acc[spec.id] = spec;
    return acc;
  },
  {} as Record<TrackId, TrackSpec>
);

export const EXPECTED_ANIME_AUDIO_FILES = SOUNDTRACK_CATALOG.filter((t) =>
  t.id.startsWith('anime_')
).map((t) => ({
  id: t.id,
  title: t.title,
  expectedPath: `public/${t.assetRef}`,
  assetRef: t.assetRef,
}));

/** Build a gentle guitar overdrive curve for GX rock lead tones */
export function makeOverdriveCurve(amount = 18): Float32Array<ArrayBuffer> {
  const samples = 256;
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

/** Generate a short reusable white-noise AudioBuffer for snare & hi-hat drums */
export function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Context-sensitive Anime Overworld & Location BGM resolver */
export function getOverworldTrackForLocation(
  mapId: MapId,
  isInterior: boolean,
  time: TimeOfDay,
  activity?: 'shop' | 'deck' | 'boutique' | 'minigame'
): TrackId {
  if (activity === 'shop' || activity === 'deck' || activity === 'boutique' || activity === 'minigame') {
    return 'anime_cheerful';
  }
  if (mapId === 'domino_station' || mapId === 'domino_city') {
    return 'dm_domino_streets';
  }
  if (mapId === 'domino_exam_hall') {
    return 'anime_combat_license';
  }
  if (mapId === 'misty_spirit_isle') {
    return 'secret_isle_mist';
  }
  if (
    mapId === 'obsidian_temple_b1' ||
    mapId === 'obsidian_temple_sanctum' ||
    mapId === 'millennium_ruins'
  ) {
    return 'dungeon_obsidian_temple';
  }
  if (mapId === 'abandoned_lab_f1' || mapId === 'abandoned_lab_vault') {
    return 'dungeon_abandoned_lab';
  }
  if (mapId === 'championship_stadium') {
    return 'arena_world_championship';
  }
  if (
    mapId === 'abandoned_grounds' ||
    mapId === 'abandoned_dorm_interior' ||
    mapId === 'camula_castle'
  ) {
    return 'anime_treachery';
  }
  if (mapId === 'spirit_cavern' || mapId === 'volcano_ridge') {
    return 'anime_precipice_defeat';
  }
  if (
    mapId === 'card_shop_interior' ||
    mapId === 'academy_cafeteria' ||
    mapId === 'clothing_boutique_interior'
  ) {
    return 'anime_cheerful';
  }
  const isDormMap =
    mapId.startsWith('slifer_') ||
    mapId.startsWith('ra_') ||
    mapId.startsWith('obelisk_') ||
    mapId === 'student_dorm_room';
  if (time === 'night' || time === 'evening') {
    if (isDormMap || mapId === 'beach_cove' || mapId === 'infirmary_cape') {
      return 'anime_peaceful_message';
    }
    return 'anime_deathcity';
  }
  if (isDormMap || mapId === 'beach_cove' || mapId === 'infirmary_cape') {
    return 'anime_peaceful_message';
  }
  if (isInterior) return 'anime_peaceful_message';
  return 'anime_smile_bomb';
}

/** Context-sensitive Intro chapter soundtrack transition resolver */
export function getIntroTrackForChapter(chapterId: string): TrackId {
  switch (chapterId) {
    case 'aerial_island':
      return 'anime_skys_the_limit';
    case 'three_dorms':
      return 'anime_smile_bomb';
    case 'jaden_ignition':
    case 'boot_grid':
      return 'anime_resonance';
    case 'hero_clash':
      return 'anime_reach_out_truth';
    case 'cyber_rivalry':
      return 'anime_number_one';
    case 'title_reveal':
    default:
      return 'anime_rockman_kaze';
  }
}

/** Context-sensitive Duel soundtrack resolver (class matches, rivals, tournaments, bosses, Shadow Duels, low-LP climax) */
export function getDuelTrackForContext(opts: {
  npcId?: string;
  isTournamentFinal?: boolean;
  isTournament?: boolean;
  isShadowDuel?: boolean;
  isBoss?: boolean;
  isLegendary?: boolean;
  isRival?: boolean;
  isClassMatch?: boolean;
  playerLpPct?: number;
  oppLpPct?: number;
  turn?: number;
}): TrackId {
  const {
    npcId,
    isTournamentFinal,
    isTournament,
    isShadowDuel,
    isBoss,
    isLegendary,
    isRival,
    isClassMatch,
    playerLpPct = 100,
    oppLpPct = 100,
    turn = 1,
  } = opts;

  if (isLegendary) {
    return 'duel_legendary_boss';
  }

  // Story-defining / comeback climax on late turns or low LP
  if ((isBoss || isShadowDuel || isTournamentFinal) && playerLpPct <= 25 && oppLpPct <= 35 && turn >= 3) {
    return 'anime_you_say_run';
  }
  if (playerLpPct <= 25 || isShadowDuel) {
    if (npcId === 'kagemaru' || npcId === 'yubel' || npcId === 'viper') {
      return 'anime_treachery';
    }
    return 'anime_precipice_defeat';
  }

  // Boss & Dark-Side Encounters
  if (
    isBoss ||
    npcId === 'kagemaru' ||
    npcId === 'camula' ||
    npcId === 'viper' ||
    npcId === 'yubel' ||
    npcId === 'kaito_shadow'
  ) {
    if (npcId === 'kagemaru' || npcId === 'viper') return 'anime_treachery';
    if (npcId === 'yubel' || npcId === 'camula') return 'anime_ill_face_myself';
    return 'duel_legendary_boss';
  }

  // Tournament Finals & Brackets
  if (isTournamentFinal) return 'arena_world_championship';
  if (isTournament) return 'anime_time_make_history';

  // Rival Showdowns
  if (isRival || npcId === 'chazz' || npcId === 'zane' || npcId === 'aster' || npcId === 'jesse' || npcId === 'kaito') {
    if (npcId === 'chazz' || npcId === 'aster') return 'anime_clavar_la_espada';
    if (npcId === 'zane') return 'anime_number_one';
    if (npcId === 'jesse') return 'anime_time_make_history';
    return 'anime_number_one';
  }

  // Standard Duels & Class Matches
  if (isClassMatch || npcId === 'crowler' || npcId === 'banner' || npcId === 'sartorius') {
    return 'anime_combat_license';
  }
  if (npcId === 'jaden') return 'anime_reach_out_truth';
  if (npcId === 'syrus' || npcId === 'chumley' || npcId === 'hassleberry') return 'anime_lets_beyblade';
  if (npcId === 'bastion') return 'anime_be_somewhere';
  if (npcId === 'alexis') return 'anime_black_star';
  return 'anime_reach_out_truth';
}

