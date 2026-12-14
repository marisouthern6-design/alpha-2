/**
 * Core modular types for Yu-Gi-Oh! GX: Duelist Unbound (Schema v3 — Complete World, Boutique, Story & Clock Overhaul).
 * Fully backward-compatible with v1/v2 saves via saveSystem.ts & normalizeAppearance().
 */

export type ScreenMode = 'TITLE' | 'CHARACTER_CREATOR' | 'OVERWORLD' | 'ENDLESS' | 'ONLINE_HUB';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type Gender = 'male' | 'female';
export type HeightId = 'short' | 'average' | 'tall';
export type BuildId = 'slim' | 'standard' | 'athletic';

export type FaceShapeId =
  | 'standard'
  | 'soft_round'
  | 'sharp_rival'
  | 'narrow'
  | 'strong_jaw'
  | 'youthful'
  | 'heart_shaped'
  | 'diamond'
  | 'broad_hero'
  | 'delicate_v';

export type EyeStyleId =
  | 'hero'
  | 'rival'
  | 'almond'
  | 'narrow'
  | 'wide'
  | 'half_lid'
  | 'cat_eye'
  | 'stoic'
  | 'curved'
  | 'round'
  | 'slant'
  | 'fierce';

export type EyebrowStyleId =
  | 'classic'
  | 'bold'
  | 'sharp'
  | 'arched'
  | 'rounded'
  | 'furrowed'
  | 'notched'
  | 'gentle'
  | 'confident'
  | 'trim';

export type FaceDetailId =
  | 'none'
  | 'blush'
  | 'freckles'
  | 'nose_bandage'
  | 'cheek_scar'
  | 'eye_scar'
  | 'beauty_mark'
  | 'tribal_mark'
  | 'lightning_mark'
  | 'under_eye'
  | 'stubble'
  | 'forehead_gem'
  | 'unlock_cyber_visor_mark'
  | 'unlock_shadow_crest';

export type FrontHairId =
  | 'kuriboh_spiky'
  | 'swept_rival'
  | 'academy_classic'
  | 'wild_layered'
  | 'hime_cut'
  | 'side_sweep'
  | 'messy_shag'
  | 'undercut_crop'
  | 'braided_fringe'
  | 'duelist_crest'
  | 'pompadour'
  | 'visor_bangs'
  | 'asymmetric'
  | 'fluffy_curls'
  | 'kaiser_part'
  | 'wing_horns'
  | 'bowl_spikes'
  | 'flat_top_fade'
  | 'curtain_bangs'
  | 'spiky_mohawk'
  | 'slick_back'
  | 'dread_locks'
  | 'twin_antennas'
  | 'swept_bob'
  | 'cornrows'
  | 'box_braids'
  | 'waves_360'
  | 'low_taper_fade'
  | 'high_top_taper'
  | 'sponge_twists'
  | 'freeform_locs'
  | 'afro_taper'
  | 'two_strand_twists'
  | 'unlock_crimson_flare'
  | 'unlock_pharaoh_spikes';

export type BackHairId =
  | 'cropped'
  | 'layered_short'
  | 'bob'
  | 'shoulder_waves'
  | 'long_straight'
  | 'high_ponytail'
  | 'twin_tails'
  | 'low_braid'
  | 'spiky_mane'
  | 'twin_curls'
  | 'wolf_mullet'
  | 'double_buns'
  | 'mid_back_layers'
  | 'side_ponytail'
  | 'drill_curls'
  | 'messy_bun'
  | 'braided_twin_tails'
  | 'shaggy_neck'
  | 'wavy_long'
  | 'buzz_fade'
  | 'half_up_tail'
  | 'crown_braid'
  | 'afro_puff'
  | 'braided_locs'
  | 'long_box_braids'
  | 'tapered_fade'
  | 'sponge_crown'
  | 'full_afro'
  | 'feathered_wings'
  | 'crimson_cape_mane'
  | 'silver_spiked_back';

export type HairHighlightPattern = 'none' | 'underlayer' | 'tips' | 'streak';

export type TopStyleId =
  | 'slifer_jacket'
  | 'ra_blazer'
  | 'obelisk_coat'
  | 'open_collar'
  | 'academy_vest'
  | 'sleeveless_jacket'
  | 'long_trench'
  | 'hoodie'
  | 'street_jacket'
  | 'capelet_blazer'
  | 'cropped_jacket'
  | 'turtleneck'
  | 'dress_shirt'
  | 'graphic_tee'
  | 'polo_shirt'
  | 'tank_top'
  | 'henley_shirt'
  | 'kimono_top'
  | 'sailor_blouse'
  | 'jersey_top'
  | 'flannel_shirt'
  | 'corset_top'
  | 'crop_tee'
  | 'striped_sweater'
  | 'duel_tunic'
  | 'unlock_sacred_mantle'
  | 'unlock_pro_coat';

export type JacketStyleId =
  | 'none'
  | 'academy_blazer'
  | 'varsity_jacket'
  | 'leather_biker'
  | 'denim_jacket'
  | 'long_duster'
  | 'bomber_coat'
  | 'cropped_bolero'
  | 'sleeveless_puffer'
  | 'haori_coat'
  | 'tactical_vest'
  | 'rain_parka'
  | 'windbreaker'
  | 'double_breasted'
  | 'fur_collar_coat'
  | 'cardigan_knit'
  | 'track_zip'
  | 'shoulder_cape'
  | 'trench_open'
  | 'military_tunic'
  | 'hooded_poncho'
  | 'moto_vest'
  | 'cropped_hoodie'
  | 'lab_coat'
  | 'gothic_tailcoat'
  | 'champion_mantle';

export type BottomStyleId =
  // Pants (25 distinct silhouettes)
  | 'straight_pants'
  | 'tapered_slacks'
  | 'cargo_pants'
  | 'duel_tights'
  | 'cuffed_jeans'
  | 'striped_trousers'
  | 'wide_trousers'
  | 'pleated_slacks'
  | 'ripped_jeans'
  | 'track_pants'
  | 'leather_pants'
  | 'chinos'
  | 'parachute_pants'
  | 'overalls_bottom'
  | 'hakama_pants'
  | 'joggers'
  | 'pinstripe_slacks'
  | 'bell_bottoms'
  | 'utility_bdu'
  | 'combat_fatigues'
  | 'skinny_denim'
  | 'high_waist_pants'
  | 'ribbed_leggings'
  | 'formal_tux_pants'
  | 'patchwork_jeans'
  | 'linen_trousers'
  // Shorts (25 distinct silhouettes)
  | 'academy_shorts'
  | 'knee_shorts'
  | 'athletic_shorts'
  | 'denim_shorts'
  | 'cargo_shorts'
  | 'board_shorts'
  | 'bike_shorts'
  | 'track_shorts'
  | 'chino_shorts'
  | 'bermuda_shorts'
  | 'boxing_shorts'
  | 'skater_shorts'
  | 'plaid_shorts'
  | 'camo_shorts'
  | 'linen_shorts'
  | 'gym_mesh_shorts'
  | 'cuffed_shorts'
  | 'ribbed_shorts'
  | 'tennis_shorts'
  | 'combat_shorts'
  | 'vintage_cutoffs'
  | 'zip_pocket_shorts'
  | 'stripe_track_shorts'
  | 'sailor_shorts'
  | 'duel_runner_shorts'
  // Skirts (8 distinct silhouettes)
  | 'pleated_skirt'
  | 'long_skirt'
  | 'mini_skirt'
  | 'a_line_skirt'
  | 'layered_skirt'
  | 'box_pleat_skirt'
  | 'pencil_slit_skirt'
  | 'asym_wrap_skirt';

export type EquipmentRarity = 'Common' | 'Uncommon' | 'Rare' | 'Super Rare' | 'Ultra Rare';

export type MaterialFinishId =
  | 'matte'
  | 'denim'
  | 'leather'
  | 'metallic'
  | 'silk'
  | 'knit'
  | 'cyber';

export type UndershirtStyleId =
  | 'crew_tee'
  | 'v_neck'
  | 'turtleneck'
  | 'ribbed_tank'
  | 'dress_shirt'
  | 'mock_zip'
  | 'compression_mesh'
  | 'lace_camisole'
  | 'raglan_long'
  | 'harness_under'
  | 'high_collar'
  | 'hooded_under'
  | 'cropped_bandeau'
  | 'striped_sailor_tee';

export type ArmAccessoryId =
  | 'none'
  | 'duelist_armband'
  | 'leather_bracer'
  | 'elbow_pads'
  | 'spike_pauldron'
  | 'forearm_sleeve'
  | 'sport_sweatband'
  | 'tape_wrap'
  | 'cyber_gauntlet'
  | 'captain_band'
  | 'twin_bangles'
  | 'dragon_guard'
  | 'ribbon_armband'
  | 'studded_arm_strap'
  | 'arm_pouch'
  | 'golden_armlet';

export type LegAccessoryId =
  | 'none'
  | 'thigh_holster'
  | 'knee_pads'
  | 'garter_strap'
  | 'shin_guards'
  | 'leg_warmers'
  | 'drop_pouch'
  | 'ankle_tape'
  | 'cyber_shin'
  | 'chain_strap'
  | 'high_socks'
  | 'armored_greave'
  | 'bandaged_calves'
  | 'lace_garters'
  | 'neon_anklet'
  | 'ribbon_socks';

export interface PieceColorPalette {
  primary?: string;
  secondary?: string;
  accent?: string;
}

export type ShoeStyleId =
  | 'academy_sneakers'
  | 'high_tops'
  | 'loafers'
  | 'tall_boots'
  | 'combat_boots'
  | 'slip_ons'
  | 'metal_toe'
  | 'stripe_runners'
  | 'buckle_boots'
  | 'ankle_boots'
  | 'platform_boots'
  | 'dress_oxfords'
  | 'sandals'
  | 'canvas_chucks'
  | 'cyber_greaves'
  | 'tabi_boots'
  | 'western_boots'
  | 'mary_janes'
  | 'wingtips'
  | 'hiking_boots'
  | 'skate_shoes'
  | 'velcro_kicks'
  | 'fur_boots'
  | 'shinobi_sandals'
  | 'racing_shoes';

export type GloveStyleId =
  | 'none'
  | 'fingerless'
  | 'duelist_cuffs'
  | 'full_leather'
  | 'tech_bands'
  | 'white_formal'
  | 'tape_wraps'
  | 'studded_mitts'
  | 'ribbed_armwarmers'
  | 'pro_gauntlets'
  | 'lace_gloves'
  | 'biker_knuckles'
  | 'cyber_bracers'
  | 'velvet_opera'
  | 'wool_mittens'
  | 'archery_tab'
  | 'crimson_wraps'
  | 'gold_vambraces'
  | 'mesh_driving'
  | 'stripe_sweatbands'
  | 'chain_cuffs'
  | 'knuckle_guards'
  | 'fur_cuff_gloves'
  | 'shadow_claws'
  | 'holo_gauntlets'
  | 'champion_wraps';

export type BeltStyleId =
  | 'standard'
  | 'double_buckle'
  | 'deck_holster'
  | 'cloth_sash'
  | 'chain_belt'
  | 'gold_crest'
  | 'utility_pouch'
  | 'cyber_strap'
  | 'angled_rival'
  | 'studded_leather'
  | 'obi_sash'
  | 'buckle_heavy'
  | 'suspender_clips'
  | 'rope_cord'
  | 'twin_satchel'
  | 'bullet_loop'
  | 'ribbon_tie'
  | 'ring_harness'
  | 'tactical_rig'
  | 'gold_chain'
  | 'braided_hide'
  | 'neon_buckle'
  | 'card_clip_belt'
  | 'pirate_sash'
  | 'royal_girdle';

/* 6 simultaneous compatible accessory slots */
export type EyewearId =
  | 'none'
  | 'scholar_glasses'
  | 'half_rim'
  | 'round_specs'
  | 'shades'
  | 'sport_visor'
  | 'aviator_shades'
  | 'cat_eye_frames'
  | 'cyber_scouter'
  | 'tactical_goggles'
  | 'tinted_oval'
  | 'square_nerd'
  | 'star_shades'
  | 'cyber_visor_red'
  | 'wire_rims'
  | 'bandage_eye'
  | 'eyepatch_left'
  | 'eyepatch_right'
  | 'reading_perched'
  | 'neon_shutter'
  | 'opera_mask'
  | 'welding_specs'
  | 'heart_frames'
  | 'night_vision'
  | 'clear_safety'
  | 'unlock_ancient_monocle';

export type HeadgearId =
  | 'none'
  | 'headband'
  | 'brass_goggles'
  | 'academy_cap'
  | 'beanie'
  | 'hair_ribbon'
  | 'beret_classic'
  | 'fedora_felt'
  | 'straw_hat'
  | 'bucket_hat'
  | 'snapback_backwards'
  | 'bandana_pirate'
  | 'cat_ears_band'
  | 'witch_hat'
  | 'top_hat'
  | 'cowboy_hat'
  | 'visor_cap'
  | 'headset_mic'
  | 'flower_crown'
  | 'halo_band'
  | 'oni_mask_side'
  | 'kitsune_mask_side'
  | 'knit_earflap'
  | 'newsboy_cap'
  | 'duel_helm'
  | 'unlock_champion_crown';

export type NeckAccessoryId =
  | 'none'
  | 'gold_pendant'
  | 'red_scarf'
  | 'academy_tie'
  | 'choker'
  | 'bow_tie'
  | 'striped_tie'
  | 'long_scarf_cozy'
  | 'bandana_neck'
  | 'dog_tags'
  | 'pearl_necklace'
  | 'chain_silver'
  | 'collar_spiked'
  | 'ribbon_cravat'
  | 'ascot_silk'
  | 'whistle_lanyard'
  | 'headphones_neck'
  | 'stethoscope'
  | 'feather_boa'
  | 'goggles_neck'
  | 'fur_stole'
  | 'key_chain_neck'
  | 'crystal_amulet'
  | 'sacred_collar'
  | 'bell_choker'
  | 'unlock_kaiser_scarf';

export type WristAccessoryId =
  | 'academy_disk'
  | 'chaos_disk'
  | 'cyber_disk'
  | 'wristband'
  | 'none'
  | 'chronograph_watch'
  | 'gold_luxury_watch'
  | 'digital_retro_watch'
  | 'leather_strap_watch'
  | 'smart_pda_watch'
  | 'pocket_watch_wrist'
  | 'sport_tracker'
  | 'bead_bracelet'
  | 'charm_bracelet'
  | 'spiked_cuff'
  | 'silver_bangle'
  | 'friendship_bands'
  | 'crimson_sweatband'
  | 'power_gauntlet_l'
  | 'cyber_holo_watch'
  | 'brass_compass_watch'
  | 'twin_bracelets'
  | 'rope_bracelet'
  | 'gold_cuff'
  | 'royal_disk_emerald'
  | 'unlock_gold_disk';

export type EarAccessoryId =
  | 'none'
  | 'gold_studs'
  | 'silver_hoops'
  | 'wing_clip'
  | 'star_pin'
  | 'pearl_drops'
  | 'cross_earring'
  | 'feather_drop'
  | 'ruby_studs'
  | 'sapphire_drops'
  | 'emerald_clips'
  | 'ear_cuff_twin'
  | 'heart_pin'
  | 'crescent_clip'
  | 'flower_clip'
  | 'butterfly_pin'
  | 'lightning_stud'
  | 'card_suit_clip'
  | 'chain_ear'
  | 'gauge_ring'
  | 'bell_clip'
  | 'cyber_earpiece'
  | 'ribbon_clip_pair'
  | 'skull_stud'
  | 'flame_clip'
  | 'kuriboh_pin';

export type BackAccessoryId =
  | 'none'
  | 'backpack_academy'
  | 'duel_case_pack'
  | 'duffel_sling'
  | 'katana_scabbard'
  | 'twin_swords'
  | 'angel_wings'
  | 'demon_wings'
  | 'cyber_thruster'
  | 'guitar_case'
  | 'cape_flowing'
  | 'scroll_cylinder'
  | 'skateboard_deck'
  | 'messenger_bag'
  | 'bear_plush_pack'
  | 'quiver_arrows'
  | 'ribbon_bow_big'
  | 'halo_ring'
  | 'spirit_orbs'
  | 'banner_flag'
  | 'wrench_pack'
  | 'umbrella_slung'
  | 'tail_fox'
  | 'shield_buckler'
  | 'card_wing_pack'
  | 'jacket_draped';

/** Legacy Stage 1 aliases retained for clean save migration */
export type HairStyleId =
  | 'kuriboh_spiky'
  | 'swept_rival'
  | 'academy_classic'
  | 'long_flowing'
  | 'twin_bob'
  | 'wild_layered';

export type OutfitId =
  | 'applicant_casual'
  | 'slifer_red'
  | 'ra_yellow'
  | 'obelisk_blue'
  | 'dark_trench';

export type AccessoryId =
  | 'none'
  | 'duel_disk'
  | 'headband'
  | 'goggles'
  | 'glasses'
  | 'pendant';

export type Expression =
  | 'neutral'
  | 'happy'
  | 'surprised'
  | 'determined'
  | 'annoyed'
  | 'smug';

export type BattlePose = 'stance' | 'idle' | 'victory' | 'defeat';

export type DormId = 'unassigned' | 'slifer' | 'ra' | 'obelisk';

export type TimeOfDay =
  | 'early_morning'
  | 'morning'
  | 'midday'
  | 'afternoon'
  | 'sunset'
  | 'evening'
  | 'night';

export type WeatherId =
  | 'clear'
  | 'cloudy'
  | 'breeze'
  | 'overcast'
  | 'rain'
  | 'heavy_rain'
  | 'fog'
  | 'wind'
  | 'storm';

export type SeasonId = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type TextSpeed = 'slow' | 'normal' | 'fast';

export interface MultiAccessories {
  eyewear: EyewearId;
  headgear: HeadgearId;
  neck: NeckAccessoryId;
  wrist: WristAccessoryId;
  ear: EarAccessoryId;
  back: BackAccessoryId;
  arm?: ArmAccessoryId;
  leg?: LegAccessoryId;
}

export interface CharacterAppearance {
  gender: Gender;
  height: HeightId;
  build: BuildId;
  skinTone: string;
  faceShape: FaceShapeId;
  eyeStyle: EyeStyleId;
  eyeColor: string;
  eyebrowStyle: EyebrowStyleId;
  faceDetail: FaceDetailId;
  defaultExpression: Expression;

  frontHair: FrontHairId;
  backHair: BackHairId;
  hairColor: string;
  hairHighlightColor: string;
  hairHighlightPattern: HairHighlightPattern;

  undershirtStyle?: UndershirtStyleId;
  undershirtColor?: string;

  topStyle: TopStyleId;
  topColor: string;
  topTrimColor: string;
  shirtColor: string;

  jacketStyle: JacketStyleId;
  jacketColor: string;

  bottomStyle: BottomStyleId;
  bottomColor: string;

  shoeStyle: ShoeStyleId;
  shoeColor: string;

  gloveStyle: GloveStyleId;
  gloveColor: string;

  beltStyle: BeltStyleId;
  beltColor: string;

  diskAccentColor: string;
  accessories: MultiAccessories;

  /** Per-slot multi-channel dye overrides & fabric material shaders */
  pieceColors?: Record<string, PieceColorPalette>;
  pieceMaterials?: Record<string, MaterialFinishId>;
  customSwatches?: string[];

  /** Legacy optional fields kept so existing NPC defs & v1 saves remain valid */
  hairStyle?: HairStyleId;
  outfit?: OutfitId;
  accessory?: AccessoryId;

  /** Optional canonical GX NPC override accent */
  npcVariant?:
    | 'jaden'
    | 'syrus'
    | 'chazz'
    | 'alexis'
    | 'zane'
    | 'crowler'
    | 'chumley'
    | 'dorothy'
    | 'officer'
    | 'kaito'
    | 'banner'
    | 'sheppard'
    | 'fontaine'
    | 'sartyr'
    | 'bastion'
    | 'bastion_alt'
    | 'camula'
    | 'nightshroud'
    | 'kagemaru'
    | 'student_red'
    | 'student_yellow'
    | 'student_blue'
    | 'student_boutique'
    | 'visitor';
}

export interface SavedCharacterPreset {
  id: string;
  name: string;
  createdAt: string;
  scope?: 'story' | 'online' | 'shared';
  appearance: CharacterAppearance;
}

export interface SavedColorPalette {
  id: string;
  name: string;
  hairColor: string;
  hairHighlightColor: string;
  eyeColor: string;
  topColor: string;
  topTrimColor: string;
  shirtColor: string;
  jacketColor?: string;
  bottomColor: string;
  shoeColor: string;
  diskAccentColor: string;
  undershirtColor?: string;
  pieceColors?: Record<string, PieceColorPalette>;
  pieceMaterials?: Record<string, MaterialFinishId>;
}

export interface CosmeticUnlockDef {
  id: string;
  label: string;
  category: string;
  requirementText: string;
  isUnlocked: (save: SaveData | null) => boolean;
}

export interface PlayerProfile {
  name: string;
  appearance: CharacterAppearance;
  dorm: DormId;
  reputation: number;
  dp: number;
  wins: number;
  losses: number;
}

export interface PlayerPosition {
  mapId: MapId;
  x: number;
  y: number;
  facing: Direction;
}

export type HologramQualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type HoloSummonSpeed = 'normal' | 'fast' | 'instant';
export type HoloCombatSpeed = 'normal' | 'fast' | 'skip';

export interface GameSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
  textSpeed: TextSpeed;
  showTouchControls: 'auto' | 'always' | 'never';
  timeOfDay: TimeOfDay;
  weather?: WeatherId;
  lcdScanlines?: boolean;
  speedrunMode?: boolean;
  autoSkipCutscenes?: boolean;
  holoQuality?: HologramQualityPreset;
  holoReducedEffects?: boolean;
  holoSummonSpeed?: HoloSummonSpeed;
  holoCombatSpeed?: HoloCombatSpeed;
}

export type SchoolWeekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type SchoolPeriod = 'Morning' | 'Class 1' | 'Lunch' | 'Class 2' | 'Free' | 'Evening';

export type SubjectId =
  | 'duel_theory'
  | 'monster_studies'
  | 'spell_trap'
  | 'fusion_summoning'
  | 'deck_construction'
  | 'practical_training'
  | 'duel_history';

export interface AcademicRecordEntry {
  score: number;
  classesAttended: number;
  assignmentsDone: number;
  missedLessons: number;
  madeUpLessons: number;
}

export interface MissedLessonEntry {
  id: string;
  day: number;
  weekday: SchoolWeekday;
  period: SchoolPeriod;
  subjectId: SubjectId;
  madeUp: boolean;
}

export interface CampusMessage {
  id: string;
  day: number;
  from: string;
  title: string;
  body: string;
  read: boolean;
  kind: 'announcement' | 'exam' | 'faculty' | 'dorm';
}

export interface AcademicState {
  day: number;
  weekday: SchoolWeekday;
  period: SchoolPeriod;
  minuteOfDay?: number; // 0..1439 continuous clock
  month?: number; // 1..12
  dayOfMonth?: number; // 1..30
  season?: SeasonId;
  weather?: WeatherId;
  enrolled: boolean;
  studentIdCode: string;
  termWeek: number;
  yearLevel: number;
  attendance: number;
  onTimeClasses?: number;
  lateClasses?: number;
  missedCount: number;
  credits: number;
  examScore: number | null;
  practicalPassed: boolean;
  gpa: number;
  academicRank: string;
  completedSessionKeys: string[];
  completedExamIds: string[];
  examScores: Record<string, number>;
  subjectRecords: Record<SubjectId, AcademicRecordEntry>;
  missedLessons: MissedLessonEntry[];
  assignmentsCompleted: string[];
  academicAchievements: string[];
  messages: CampusMessage[];
  promotionUnlocked: boolean;
  attendedEventIds?: string[];
}

export type CampaignEndingId =
  | 'liberation_unbound'
  | 'synthesis_reconciled'
  | 'bastion_covenant';

export interface StoryState {
  chapter: number; // 1..6 legacy compat + full Saga 0..10 mapping
  stage: number;
  objectiveText: string;
  completedChapters: number[];
  epilogueCleared: boolean;
  newGamePlusCount: number;
  completedSideQuests: string[];
  discoveredSecrets: string[];
  wonTournaments: string[];
  /** Phase 6 Full Campaign Progression ("The Meridian Conspiracy") */
  activeSagaId?: string;
  currentMissionId?: string;
  completedMissionIds?: string[];
  missionChoices?: Record<string, string>;
  decisionFlags?: Record<string, string | boolean | number>;
  activeCharacterEpisodeId?: string | null;
  completedCharacterEpisodes?: string[];
  discoveredLoreIds?: string[];
  endingId?: CampaignEndingId | null;
  postGameUnlocked?: boolean;
  completedPostGameIds?: string[];
  replayingMissionId?: string | null;
}

export interface SpeedrunSplit {
  id: string;
  label: string;
  timeSeconds: number;
}

export interface SpeedrunState {
  enabled: boolean;
  runElapsedSeconds: number;
  splits: SpeedrunSplit[];
  startedAtIso?: string;
}

export interface UndergroundBountyProgress {
  stage: number;
  defeatedStages: number[];
  discoveredMaps: string[];
  claimed: boolean;
}

export interface UndergroundState {
  reputation: number;
  wins: number;
  shadowWins: number;
  defeatedOpponents: string[];
  wonTournaments: string[];
  activeBountyId?: string;
  bountiesProgress: Record<string, UndergroundBountyProgress>;
  purchasedItems: string[];
  discoveredArenaIds: string[];
  shadowUnlocked?: boolean;
}

/* ==================== EXPLORATION, DUNGEONS & COMPETITIVE CIRCUIT ==================== */

export type HologramStyleId =
  | 'solid_vision_cyan'
  | 'obelisk_gold'
  | 'crimson_flare'
  | 'cyber_neon'
  | 'millennium_prism'
  | 'shadow_obsidian';

export type CompetitiveDivisionId =
  | 'bronze_beginner'
  | 'silver_intermediate'
  | 'gold_advanced'
  | 'platinum_elite'
  | 'diamond_master'
  | 'king_of_games';

export type TournamentFormatId =
  | 'single_elimination'
  | 'double_elimination'
  | 'round_robin'
  | 'best_of_three'
  | 'tag_team'
  | 'battle_royale';

export type TournamentCategoryId =
  | 'weekly'
  | 'monthly'
  | 'school'
  | 'island'
  | 'invitational'
  | 'world_championship'
  | 'seasonal_special';

export type ArenaVenueId =
  | 'academy_stadium'
  | 'kaiba_dome'
  | 'island_colosseum'
  | 'shadow_arena'
  | 'world_summit_hall';

export interface ExplorationState {
  discoveredLocations: string[];
  keys: Record<string, number>;
  artifacts: string[];
  solvedPuzzles: string[];
  openedSecrets: string[];
  defeatedLegendaries: string[];
  legendaryWins: Record<string, number>;
  discoveredHints: string[];
}

export interface CompetitiveMatchRecord {
  id: string;
  dateIso: string;
  eventTitle: string;
  opponentName: string;
  format: TournamentFormatId | 'ranked_online';
  result: 'win' | 'loss';
  rpDelta: number;
  divisionAfter: CompetitiveDivisionId;
  venueId: ArenaVenueId;
}

export interface TournamentBracketMatch {
  id: string;
  round: number;
  bracketSide: 'winners' | 'losers' | 'finals' | 'robin' | 'gauntlet';
  playerA: string;
  playerB: string;
  scoreA: number;
  scoreB: number;
  winner?: string;
  status: 'pending' | 'active' | 'done';
}

export interface ActiveTournamentState {
  eventId: string;
  title: string;
  category: TournamentCategoryId;
  format: TournamentFormatId;
  venueId: ArenaVenueId;
  currentRound: number;
  totalRounds: number;
  playerLives: number; // used in Double Elimination (2 lives)
  playerSeriesWins: number; // used in Bo3
  playerSeriesLosses: number;
  roundRobinWins: number;
  roundRobinPlayed: number;
  gauntletStreak: number;
  participants: string[];
  matches: TournamentBracketMatch[];
  eliminated: boolean;
  completed: boolean;
}

export interface MerchantStats {
  shopTxCount: number;
  shopDpSpent: number;
  foilStampsApplied: number;
  draftPacksOpened: number;
  blackMarketTxCount: number;
}

export interface CompetitiveProfile {
  rp: number;
  division: CompetitiveDivisionId;
  bestDivision: CompetitiveDivisionId;
  wins: number;
  losses: number;
  tournamentsWon: number;
  wonEventIds: string[];
  titles: string[];
  equippedTitle: string;
  acquiredTitles?: Record<string, { acquiredAt: string; rewardsGranted: boolean }>;
  unlockedTitleTracks?: string[];
  equippedProfileFrame?: string;
  equippedTitleFx?: string;
  equippedCardSleeve?: string;
  equippedDeckBox?: string;
  equippedShowcasePose?: string;
  unlockedHolograms: HologramStyleId[];
  equippedHologram: HologramStyleId;
  hologramsEnabled: boolean;
  matchHistory: CompetitiveMatchRecord[];
  activeRun: ActiveTournamentState | null;
}

export interface CardHistoryEntry {
  obtainedAt: string;
  mapId: string;
  weather: WeatherId;
  day: number;
  note: string;
}

export interface NpcDuelRecord {
  wins: number;
  losses: number;
  lastStyle?: 'burn' | 'stall' | 'otk_swing' | 'standard';
  lastFinisher?: string;
  grudges?: number;
}

export type AffinityTier =
  | 'Rival'
  | 'Stranger'
  | 'Acquaintance'
  | 'Classmate'
  | 'Friend'
  | 'Close Ally'
  | 'Tag Partner';

export interface NpcBondState {
  friendship: number; // 0..100+
  rivalry: number; // 0..100
  totalGifts: number;
  lastGiftDay?: number;
  lastHangoutDay?: number;
  tagPartnerUnlocked: boolean;
  claimedMilestones: string[];
  lastGiftName?: string;
}

export type QuestCategory =
  | 'student_request'
  | 'teacher_assignment'
  | 'rival_challenge'
  | 'card_collection'
  | 'exploration_mission'
  | 'tournament_prep'
  | 'hidden_discovery'
  | 'character_story';

export interface QuestProgressState {
  activeQuestIds: string[];
  completedQuestIds: string[];
  claimedQuestIds: string[];
  dailyDay: number;
  claimedDailyIds: string[];
  dailyExtraProgress: Record<string, number>;
  questCustomCounters: Record<string, number>;
}

export type DormRoomThemeId =
  | 'slifer_cozy'
  | 'ra_scholar'
  | 'obelisk_suite'
  | 'cyber_lab'
  | 'pharaoh_gold';

export type DormPosterId =
  | 'none'
  | 'winged_kuriboh'
  | 'cyber_dragon'
  | 'elemental_hero'
  | 'dark_magician_girl'
  | 'sacred_beasts';

export type DormDeskSetupId = 'standard_desk' | 'deck_workbench' | 'kaiba_terminal';
export type DormLampId = 'warm_lamp' | 'cyan_holo_lamp' | 'gold_lantern';

export type FacultyApprovalId =
  | 'crowler'
  | 'sheppard'
  | 'banner'
  | 'fontaine'
  | 'sartyr'
  | 'domino_proctor'
  | 'rulebook_scholar'
  | 'librarian_aria'
  | 'sanctuary_steward';

export type SchoolRankTierId =
  | 'applicant'
  | 'dorm_novice'
  | 'academy_regular'
  | 'campus_contender'
  | 'honor_duelist'
  | 'dorm_champion'
  | 'academy_kaiser';

export interface SchoolReputationLogEntry {
  id: string;
  day: number;
  delta: number;
  reason: string;
  totalAfter: number;
}

export interface FacultyApprovalLogEntry {
  id: string;
  facultyId: FacultyApprovalId;
  day: number;
  delta: number;
  reason: string;
}

export interface CurfewState {
  warnings: number;
  detentions: number;
  successfulEvasions: number;
  lastWarningDay?: number;
  lastCurfewAlertMinute?: number;
  hasNightPassUntilDay?: number;
  activePassReason?: string;
}

export interface NpcRankChallengeOffer {
  id: string;
  challengerNpcId: string;
  challengerName: string;
  challengerRankTitle: string;
  stakesLabel: string;
  offeredDay: number;
  status: 'pending' | 'accepted' | 'declined' | 'resolved';
}

export interface SchoolRankingState {
  rankPoints: number;
  tierId: SchoolRankTierId;
  winsAgainstHigherRank: number;
  challengesIssued: number;
  challengesAccepted: number;
  challengesDeclined: number;
  defeatedRankRivalIds: string[];
  lastChallengeDayByNpc: Record<string, number>;
  pendingNpcChallenge: NpcRankChallengeOffer | null;
  dormStandingExamHistory: Array<{
    day: number;
    fromDorm: DormId;
    toDorm: DormId;
    score: number;
    outcome: 'passed' | 'held' | 'demoted';
  }>;
}

export interface LivingAcademyState {
  schoolReputation: number;
  reputationHistory: SchoolReputationLogEntry[];
  facultyApproval: Record<FacultyApprovalId, number>;
  facultyHistory: FacultyApprovalLogEntry[];
  curfew: CurfewState;
  ranking: SchoolRankingState;
  spectatorRewardsClaimedDay?: number;
  spectatorMatchesWatched: number;
}

export interface DormLifeState {
  roomTheme: DormRoomThemeId;
  poster: DormPosterId;
  deskSetup: DormDeskSetupId;
  lamp: DormLampId;
  unlockedThemes: DormRoomThemeId[];
  unlockedPosters: DormPosterId[];
  dormPoints: Record<Exclude<DormId, 'unassigned'>, number>;
  lastDormActivityDay?: number;
  dormActivitiesCompleted: number;
  unlockedTrophies: string[];
  assignedBedroomMapId?: MapId;
  assignedBedroomNumber?: string;
}

export interface SaveData {
  schemaVersion: number;
  slotId: string;
  savedAt: string;
  playTimeSeconds: number;
  player: PlayerProfile;
  position: PlayerPosition;
  storyChapter: number;
  story?: StoryState;
  underground?: UndergroundState;
  exploration?: ExplorationState;
  competitive?: CompetitiveProfile;
  flags: Record<string, boolean | string | number>;
  relationships: Record<string, number>;
  npcBonds?: Record<string, NpcBondState>;
  professorImpressions: Record<string, number>;
  visitedMaps: MapId[];
  talkedToNpcs: string[];
  academic: AcademicState;
  quests?: QuestProgressState;
  dormState?: DormLifeState;
  livingAcademy?: LivingAcademyState;
  giftInventory?: Record<string, number>;
  activeTagPartnerId?: string;
  cardCollection: Record<string, number>;
  activeDeck: string[];
  starterDeckId?: string;
  ownedClothing?: string[];
  openedChests?: string[];
  speedrun?: SpeedrunState;
  settings: GameSettings;
  cardHistory?: Record<string, CardHistoryEntry[]>;
  npcDuels?: Record<string, NpcDuelRecord>;
  finisherCounts?: Record<string, number>;
  dailyPromoClaimedDay?: number;
  recommendedStudentCard?: { cardName: string; passcode: string; isBadPick: boolean };
  lentCardToNpc?: { npcId: string; passcode: string; cardName: string; note?: string };
  starterHeirloom?: { cardPasscode: string; sleeveNote: string };
  foilStampedCards?: string[];
  merchantStats?: MerchantStats;
  bikeOwned?: 'academy_bike' | 'turbo_bike' | null;
  bikeEquipped?: boolean;
}

export interface SaveSlotSummary {
  slotId: string;
  isAuto: boolean;
  empty: boolean;
  data?: SaveData;
}

/* ==================== MAPS & TILES ==================== */

export type MapId =
  | 'academy_harbor'
  | 'harbor_bridge'
  | 'academy_plaza'
  | 'slifer_district'
  | 'ra_district'
  | 'obelisk_district'
  | 'beach_cove'
  | 'infirmary_cape'
  | 'abandoned_grounds'
  | 'forest_lake'
  | 'spirit_cavern'
  | 'volcano_ridge'
  | 'camula_castle'
  | 'academy_basement_b1'
  | 'academy_basement_b2'
  | 'academy_lobby'
  | 'academy_floor_2'
  | 'academy_floor_3'
  | 'academy_floor_4'
  | 'academy_floor_5'
  | 'academy_rooftop'
  | 'academy_sheppard_office'
  | 'academy_faculty_lounge'
  | 'academy_crowler_office'
  | 'academy_deck_lab'
  | 'academy_classroom'
  | 'academy_library'
  | 'academy_cafeteria'
  | 'academy_infirmary'
  | 'card_shop_interior'
  | 'clothing_boutique_interior'
  | 'duel_arena_interior'
  | 'duel_arena_mezzanine'
  | 'slifer_basement'
  | 'slifer_dorm_interior'
  | 'slifer_bathhouse'
  | 'slifer_room_jaden'
  | 'slifer_room_chumley'
  | 'student_dorm_room'
  | 'ra_dorm_interior'
  | 'ra_dorm_f2'
  | 'ra_dorm_f3'
  | 'ra_room_honors'
  | 'ra_room_bastion'
  | 'ra_room_sartyr'
  | 'ra_player_suite'
  | 'ra_suite_203'
  | 'ra_suite_204'
  | 'ra_suite_205'
  | 'ra_suite_206'
  | 'ra_suite_207'
  | 'ra_suite_208'
  | 'ra_suite_209'
  | 'ra_suite_210'
  | 'ra_suite_303'
  | 'ra_suite_304'
  | 'ra_suite_305'
  | 'ra_suite_306'
  | 'ra_suite_307'
  | 'ra_suite_308'
  | 'ra_suite_309'
  | 'ra_suite_310'
  | 'obelisk_dorm_boys_interior'
  | 'obelisk_boys_lounge'
  | 'obelisk_boys_f2'
  | 'obelisk_boys_f3'
  | 'obelisk_boys_f4'
  | 'obelisk_boys_f5'
  | 'obelisk_room_chazz'
  | 'obelisk_room_atticus'
  | 'obelisk_room_zane'
  | 'obelisk_boys_player_suite'
  | 'obelisk_boys_suite_303'
  | 'obelisk_boys_suite_304'
  | 'obelisk_boys_suite_305'
  | 'obelisk_boys_suite_306'
  | 'obelisk_boys_suite_307'
  | 'obelisk_boys_suite_308'
  | 'obelisk_boys_suite_309'
  | 'obelisk_boys_suite_310'
  | 'obelisk_boys_suite_311'
  | 'obelisk_boys_suite_312'
  | 'obelisk_boys_suite_402'
  | 'obelisk_boys_suite_403'
  | 'obelisk_boys_suite_404'
  | 'obelisk_boys_suite_405'
  | 'obelisk_boys_suite_406'
  | 'obelisk_boys_suite_407'
  | 'obelisk_boys_suite_408'
  | 'obelisk_boys_suite_409'
  | 'obelisk_boys_suite_410'
  | 'obelisk_boys_suite_411'
  | 'obelisk_boys_suite_412'
  | 'obelisk_boys_suite_502'
  | 'obelisk_boys_suite_503'
  | 'obelisk_boys_suite_504'
  | 'obelisk_boys_suite_505'
  | 'obelisk_boys_suite_506'
  | 'obelisk_boys_suite_507'
  | 'obelisk_boys_suite_508'
  | 'obelisk_boys_suite_509'
  | 'obelisk_boys_suite_510'
  | 'obelisk_boys_suite_511'
  | 'obelisk_boys_suite_512'
  | 'obelisk_dorm_girls_interior'
  | 'obelisk_girls_salon'
  | 'obelisk_girls_f2'
  | 'obelisk_girls_f3'
  | 'obelisk_girls_f4'
  | 'obelisk_room_jasmine'
  | 'obelisk_room_mindy'
  | 'obelisk_room_alexis'
  | 'obelisk_girls_player_suite'
  | 'obelisk_girls_suite_202'
  | 'obelisk_girls_suite_203'
  | 'obelisk_girls_suite_204'
  | 'obelisk_girls_suite_205'
  | 'obelisk_girls_suite_206'
  | 'obelisk_girls_suite_207'
  | 'obelisk_girls_suite_208'
  | 'obelisk_girls_suite_209'
  | 'obelisk_girls_suite_210'
  | 'obelisk_girls_suite_303'
  | 'obelisk_girls_suite_304'
  | 'obelisk_girls_suite_305'
  | 'obelisk_girls_suite_306'
  | 'obelisk_girls_suite_307'
  | 'obelisk_girls_suite_308'
  | 'obelisk_girls_suite_309'
  | 'obelisk_girls_suite_310'
  | 'obelisk_girls_suite_402'
  | 'obelisk_girls_suite_403'
  | 'obelisk_girls_suite_404'
  | 'obelisk_girls_suite_405'
  | 'obelisk_girls_suite_406'
  | 'obelisk_girls_suite_407'
  | 'obelisk_girls_suite_408'
  | 'obelisk_girls_suite_409'
  | 'obelisk_girls_suite_410'
  | 'abandoned_dorm_interior'
  | 'abandoned_dorm_f2'
  | 'abandoned_dorm_b1'
  | 'harbor_warehouse_interior'
  | 'camula_throne_interior'
  | 'underground_vault'
  | 'underground_colosseum'
  | 'shadow_sanctum'
  | 'misty_spirit_isle'
  | 'obsidian_temple_b1'
  | 'obsidian_temple_sanctum'
  | 'abandoned_lab_f1'
  | 'abandoned_lab_vault'
  | 'millennium_ruins'
  | 'championship_stadium'
  | 'domino_station'
  | 'domino_city'
  | 'domino_exam_hall'
  | 'moving_train_car'
  | 'moving_train_lounge'
  | 'regional_harbor_town'
  | 'regional_circuit_arena'
  | 'mountain_research_station'
  | 'coastal_settlement'
  | 'meridian_hq_f1'
  | 'meridian_hq_f2'
  | 'meridian_hq_core'
  | 'postgame_sanctuary'
  | 'kaiba_limo_interior'
  | 'sun_crest_oasis'
  | 'pyramid_chamber_f1'
  | 'pyramid_throne_sanctum'
  | 'sky_observatory_terrace';

export type ParallaxThemeId =
  | 'island_sky'
  | 'harbor_sea'
  | 'forest_canopy'
  | 'volcanic_peak'
  | 'ancient_ruins'
  | 'cavern_depths'
  | 'cyber_lab'
  | 'stadium_lights'
  | 'shadow_void'
  | 'interior_warm'
  | 'train_countryside'
  | 'meridian_fortress';

export type TileType =
  | 'grass'
  | 'grass_flower'
  | 'grass_clover'
  | 'grass_tall'
  | 'grass_moss'
  | 'grass_autumn'
  | 'sand'
  | 'sand_shell'
  | 'water_deep'
  | 'water_shallow'
  | 'water_foam_n'
  | 'water_foam_s'
  | 'water_foam_e'
  | 'water_foam_w'
  | 'river_water'
  | 'waterfall_cliff'
  | 'hot_spring'
  | 'path_cobble'
  | 'path_dirt'
  | 'path_sandstone'
  | 'path_obsidian'
  | 'cliff_path_step'
  | 'plaza_marble'
  | 'plaza_paver'
  | 'plaza_trim'
  | 'pier_wood'
  | 'pier_edge'
  | 'beach_boardwalk'
  | 'bridge_wood'
  | 'bridge_stone'
  | 'bridge_cable'
  | 'helipad_tile'
  | 'cliff_wall'
  | 'cliff_top'
  | 'cliff_ledge'
  | 'stairs_stone'
  | 'stone_ruin'
  | 'stone_floor'
  | 'cavern_floor'
  | 'lava_glow'
  | 'lava_rock'
  | 'ash_ground'
  | 'hedge'
  | 'fence_wood'
  | 'carpet_red'
  | 'carpet_yellow'
  | 'carpet_blue'
  | 'carpet_gold'
  | 'carpet_purple'
  | 'carpet_green'
  | 'floor_marble'
  | 'floor_marble_dark'
  | 'wood_floor'
  | 'wood_floor_dark'
  | 'boutique_tile'
  | 'infirmary_tile'
  | 'cafeteria_tile'
  | 'floor_kitchen'
  | 'floor_bath_tile'
  | 'floor_tatami'
  | 'floor_locker'
  | 'wall_interior'
  | 'wall_interior_top'
  | 'wall_partition'
  | 'wall_wood_panel'
  | 'wall_castle'
  | 'wall_cavern'
  | 'wall_volcano'
  | 'window_interior'
  | 'desk_wood'
  | 'arena_floor'
  | 'arena_line'
  | 'door_mat'
  | 'floor_steel_grate'
  | 'floor_underground'
  | 'floor_shadow_rune'
  | 'wall_underground'
  | 'neon_line'
  | 'temple_obsidian'
  | 'temple_rune'
  | 'lab_panel'
  | 'lab_hazard'
  | 'sandstone_ruin'
  | 'stadium_turf'
  | 'road_asphalt'
  | 'road_lane_h'
  | 'road_crosswalk'
  | 'sidewalk_city'
  | 'train_track'
  | 'train_platform'
  | 'train_floor'
  | 'train_carpet'
  | 'train_window'
  | 'train_wall'
  | 'train_seat'
  | 'meridian_floor'
  | 'meridian_grid'
  | 'meridian_wall'
  | 'meridian_barrier'
  | 'balustrade_marble'
  | 'stadium_step'
  | 'desert_sand_dune'
  | 'pyramid_stone'
  | 'pyramid_carpet'
  | 'pyramid_wall';

export type BuildingKind =
  | 'main_academy'
  | 'slifer_dorm'
  | 'ra_dorm'
  | 'obelisk_dorm'
  | 'obelisk_dorm_boys'
  | 'obelisk_dorm_girls'
  | 'abandoned_dorm'
  | 'card_shop'
  | 'boutique_shop'
  | 'cafeteria'
  | 'library_bldg'
  | 'infirmary_bldg'
  | 'infirmary_saucer'
  | 'helipad_pad'
  | 'suspension_bridge_tower'
  | 'gymnasium_bldg'
  | 'duel_arena_hall'
  | 'camula_castle'
  | 'shrine_gate'
  | 'harbor_warehouse'
  | 'ferry_boat'
  | 'fountain'
  | 'exam_gate'
  | 'ancient_obelisk'
  | 'cyber_reactor'
  | 'championship_arch'
  | 'train_station'
  | 'city_tower'
  | 'burger_shop'
  | 'convenience_store'
  | 'great_pyramid'
  | 'observatory_dome';

export interface MapStructure {
  id: string;
  kind: BuildingKind;
  x: number;
  y: number;
  w: number;
  h: number;
  solidRects: Array<{ x: number; y: number; w: number; h: number }>;
  label?: string;
}

export type PropKind =
  | 'tree_oak'
  | 'tree_palm'
  | 'tree_sakura'
  | 'tree_pine'
  | 'lamp_post'
  | 'streetlamp_glow'
  | 'bench_h'
  | 'sign_post'
  | 'notice_board'
  | 'banner_red'
  | 'banner_yellow'
  | 'banner_blue'
  | 'plant_pot'
  | 'card_case'
  | 'crate'
  | 'barrel'
  | 'dock_crate'
  | 'anchor_prop'
  | 'lifebuoy'
  | 'pillar'
  | 'ruin_pillar'
  | 'bush'
  | 'flower_bed'
  | 'mushroom_patch'
  | 'crystal_cluster'
  | 'rock'
  | 'statue'
  | 'lighthouse'
  | 'umbrella_beach'
  | 'beach_hut'
  | 'mooring_bollard'
  | 'vending_machine'
  | 'trophy_case'
  | 'bookshelf_tall'
  | 'bookshelf_lore'
  | 'info_kiosk'
  | 'welcome_monument'
  | 'blackboard'
  | 'student_desk'
  | 'dorm_bed'
  | 'bed_personal'
  | 'study_desk'
  | 'exam_podium'
  | 'waterfall'
  | 'hot_spring_rock'
  | 'campfire'
  | 'torch_stand'
  | 'treasure_chest'
  | 'puzzle_switch'
  | 'boutique_mannequin'
  | 'clothing_rack'
  | 'cash_register'
  | 'card_display'
  | 'cafeteria_table'
  | 'steam_counter'
  | 'eggwich_rack'
  | 'dining_booth'
  | 'bunk_bed'
  | 'infirmary_bed'
  | 'medical_cabinet'
  | 'duel_terminal'
  | 'portal_stone'
  | 'gym_mat'
  | 'cactus_volcanic'
  | 'volcano_smoke_vent'
  | 'trapdoor_stairs'
  | 'stair_up'
  | 'stair_down'
  | 'spiral_stair'
  | 'elevator_door'
  | 'escalator_up'
  | 'escalator_down'
  | 'ladder_prop'
  | 'scaffolding_prop'
  | 'balcony_railing'
  | 'trophy_pedestal'
  | 'duel_poster'
  | 'tea_table'
  | 'curry_pot'
  | 'deck_case_personal'
  | 'bounty_board'
  | 'black_market_stall'
  | 'shadow_altar'
  | 'underground_ring'
  | 'locked_gate'
  | 'rune_pedestal'
  | 'lab_console'
  | 'holo_projector'
  | 'stadium_spotlight'
  | 'secret_arch_vine'
  | 'commuter_train'
  | 'traffic_light'
  | 'fire_hydrant'
  | 'trash_bin'
  | 'billboard_kaiba'
  | 'ramen_stand'
  | 'train_luggage_rack'
  | 'archive_terminal'
  | 'meridian_node'
  | 'rose_trellis'
  | 'academy_crest_pillar'
  | 'duel_ring_beacon'
  | 'sofa_red'
  | 'sofa_blue'
  | 'sofa_cream'
  | 'armchair'
  | 'coffee_table'
  | 'dining_table'
  | 'kitchen_counter'
  | 'stove_counter'
  | 'fridge'
  | 'wardrobe'
  | 'dresser'
  | 'vanity_mirror'
  | 'washroom_sink'
  | 'shower_stall'
  | 'locker_bank'
  | 'duel_table'
  | 'holo_table'
  | 'potted_palm'
  | 'bonsai'
  | 'wall_clock'
  | 'wall_banner_gx'
  | 'piano_grand'
  | 'chess_table'
  | 'lifeguard_tower'
  | 'surfboard_rack'
  | 'gazebo_pergola'
  | 'water_cooler'
  | 'study_carrel'
  | 'parked_taxi'
  | 'parked_limo'
  | 'sphinx_statue'
  | 'pharaoh_sarcophagus'
  | 'maat_scales'
  | 'telescope_solid'
  | 'star_chart_console'
  | 'train_conductor_desk'
  | 'tea_cart'
  | 'bike_rack';

export interface MapProp {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  solid: boolean;
  interactId?: string;
  foreground?: boolean;
}

export interface WarpCondition {
  requiredFlag?: string;
  requiredKey?: string;
  consumeKey?: boolean;
  allowedWeather?: WeatherId[];
  allowedTimes?: TimeOfDay[];
  minChapter?: number;
  lockedMessage?: string;
}

export interface MapWarp {
  id: string;
  x: number;
  y: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  targetFacing: Direction;
  label?: string;
  triggerOnStep: boolean;
  condition?: WarpCondition;
  /** Opens interactive multi-floor elevator selector for this buildingId */
  elevatorBuildingId?: string;
}

export interface GameMap {
  id: MapId;
  name: string;
  subtitle: string;
  isInterior: boolean;
  isSecret?: boolean;
  dungeonFloor?: string;
  buildingId?: string;
  floorNumber?: number;
  parallaxTheme?: ParallaxThemeId;
  width: number;
  height: number;
  ambientSky: string;
  tiles: TileType[][];
  structures: MapStructure[];
  props: MapProp[];
  warps: MapWarp[];
  defaultSpawn: { x: number; y: number; facing: Direction };
}

/* ==================== NPCs & DIALOGUE ==================== */

export type RoleTag = 'slifer' | 'ra' | 'obelisk' | 'faculty' | 'staff' | 'applicant' | 'system';

export type UndergroundTab = 'hub' | 'arenas' | 'market' | 'bounties' | 'shadow';

export interface DialogueEffect {
  setFlag?: Record<string, boolean | string | number>;
  addReputation?: number;
  addDp?: number;
  adjustRelationship?: { npcId: string; delta: number };
  adjustProfessor?: { professorId: string; delta: number };
  openEntranceExam?: boolean;
  startCrowlerEscort?: boolean;
  openClassroom?: {
    subjectId?: SubjectId;
    mode?: 'scheduled' | 'makeup' | 'tutor' | 'exam';
    examId?: string;
  };
  openDormDesk?: boolean;
  openDormBed?: boolean;
  openBoutique?: boolean;
  openCardShop?: boolean;
  openFastTravel?: boolean;
  openUnderground?: UndergroundTab;
  openTournamentCircuit?: boolean;
  openSpectatorMode?: boolean;
  advanceStoryChapter?: number;
  completeSideQuest?: string;
  discoverSecret?: string;
  winTournament?: string;
  grantCards?: Record<string, number>;
  grantClothing?: string[];
  grantKeys?: Record<string, number>;
  grantArtifacts?: string[];
  grantHologram?: HologramStyleId;
  grantTitle?: string;
  discoverLocation?: string;
  solvePuzzle?: string;
  grantRandomHelpfulCard?: boolean;
  setClockMinute?: number;
  setRecommendedCard?: { cardName: string; passcode: string; isBadPick: boolean };
  setLentCard?: { npcId: string; passcode: string; cardName: string; note?: string };
  openGiftDrawer?: string; // npcId to gift/hang out with
  setTagPartner?: string;
  addDormPoints?: { dorm: Exclude<DormId, 'unassigned'>; points: number };
  warpTo?: { mapId: MapId; x: number; y: number; facing: Direction };
  /** Phase 6 Campaign & Branching Narrative Effects */
  startMission?: string;
  completeMission?: string;
  completeMissionChoice?: { missionId: string; choiceId?: string };
  recordDecision?: Record<string, string | boolean | number>;
  unlockLore?: string;
  startCharacterEpisode?: string;
  completeCharacterEpisode?: string;
  completePostGameActivity?: string;
  triggerCampaignEnding?: CampaignEndingId;
  launchStoryDuel?: string;
}

export interface DialogueCondition {
  flagEquals?: { key: string; value: boolean | string | number };
  flagNotSet?: string;
  minReputation?: number;
  minChapter?: number;
  dormIs?: DormId;
  enrolled?: boolean;
  hasKey?: string;
  hasArtifact?: string;
  /** Phase 6 Campaign Conditions */
  missionIs?: string;
  missionCompleted?: string;
  missionNotCompleted?: string;
  sagaAtLeast?: string;
  episodeActive?: string;
  episodeCompleted?: string;
  decisionEquals?: { key: string; value: string | boolean | number };
  bondAtLeast?: { npcId: string; value: number };
  postGameUnlocked?: boolean;
}

export interface DialogueChoice {
  label: string;
  nextId: string | null;
  condition?: DialogueCondition;
  effect?: DialogueEffect;
  tag?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  speakerRole: RoleTag;
  portraitId?: string;
  expression?: Expression;
  cutIn?: string;
  text: string;
  nextId?: string | null;
  choices?: DialogueChoice[];
  effect?: DialogueEffect;
  showCardPreview?: boolean;
  openShowcaseOpponent?: string;
}

export interface NpcPatrolStep {
  dir: Direction;
  steps: number;
  pauseMs: number;
}

export interface NpcScheduleSlot {
  periods?: SchoolPeriod[];
  times?: TimeOfDay[];
  mapId: MapId;
  x: number;
  y: number;
  facing?: Direction;
  rainFallback?: { mapId: MapId; x: number; y: number; facing?: Direction };
}

export interface NpcDefinition {
  id: string;
  name: string;
  title: string;
  role: RoleTag;
  mapId: MapId;
  x: number;
  y: number;
  facing: Direction;
  /** Partial allowed so canonical GX NPCs pass minimal overrides through normalizeAppearance */
  appearance: Partial<CharacterAppearance> & {
    gender: Gender;
    hairColor: string;
    skinTone: string;
    eyeColor: string;
  };
  patrol?: NpcPatrolStep[];
  schedule?: NpcScheduleSlot[];
  getEntryNode: (state: {
    flags: Record<string, boolean | string | number>;
    talkedToNpcs: string[];
    player: PlayerProfile;
    academic?: AcademicState;
    story?: StoryState;
    npcDuels?: Record<string, NpcDuelRecord>;
    npcBonds?: Record<string, NpcBondState>;
  }) => string;
  dialogue: Record<string, DialogueNode>;
  hasQuestMark?: (
    flags: Record<string, boolean | string | number>,
    chapter?: number,
    story?: StoryState
  ) => boolean;
}

export interface WorldInteractable {
  id: string;
  mapId: MapId;
  x: number;
  y: number;
  dialogue: Record<string, DialogueNode>;
  entryNodeId: string;
}
