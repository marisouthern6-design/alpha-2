/**
 * Massively expanded Create-A-Character & Clothing Boutique catalog for Duelist Unbound.
 * Every clothing & accessory category contains AT LEAST 25 distinct visual styles/silhouettes
 * (plus progression unlocks and Academy Boutique items purchasable with DP).
 */

import type {
  ArmAccessoryId,
  BackAccessoryId,
  BackHairId,
  BeltStyleId,
  BottomStyleId,
  BuildId,
  CharacterAppearance,
  CosmeticUnlockDef,
  EarAccessoryId,
  EquipmentRarity,
  Expression,
  EyebrowStyleId,
  EyeStyleId,
  EyewearId,
  FaceDetailId,
  FaceShapeId,
  FrontHairId,
  GloveStyleId,
  HairHighlightPattern,
  HeadgearId,
  HeightId,
  JacketStyleId,
  LegAccessoryId,
  MaterialFinishId,
  NeckAccessoryId,
  OutfitId,
  SaveData,
  ShoeStyleId,
  TopStyleId,
  UndershirtStyleId,
  WristAccessoryId,
} from '../types/game';

export interface SwatchOption {
  id: string;
  label: string;
  hex: string;
}

export interface StyleOption<T extends string> {
  id: T;
  label: string;
  note: string;
  unlockId?: string;
  shopCost?: number;
  styleTag?: 'Academy' | 'Street' | 'Formal' | 'Athletic' | 'Island' | 'Gothic' | 'Special';
  bottomKind?: 'pants' | 'shorts' | 'skirt';
  rarity?: EquipmentRarity;
  defaultMaterial?: MaterialFinishId;
  supportsColor?: boolean;
}

export interface MaterialFinishDef {
  id: MaterialFinishId;
  label: string;
  note: string;
  sampleBg: string;
}

export const MATERIAL_FINISHES: MaterialFinishDef[] = [
  { id: 'matte', label: 'Cotton Matte', note: 'Crisp everyday academy weave', sampleBg: '#475569' },
  { id: 'denim', label: 'Twill Denim', note: 'Diagonal weave with seam stitching', sampleBg: '#2b4c7e' },
  { id: 'leather', label: 'Gloss Leather', note: 'Sharp rim sheen and dark creases', sampleBg: '#2d2429' },
  { id: 'metallic', label: 'Brushed Alloy', note: 'High-contrast specular plate glint', sampleBg: '#94a3b8' },
  { id: 'silk', label: 'Satin Silk', note: 'Smooth luminous highlight drape', sampleBg: '#6d28d9' },
  { id: 'knit', label: 'Ribbed Knit', note: 'Textured cozy woven ribbing', sampleBg: '#785a3c' },
  { id: 'cyber', label: 'Nano-Fiber', note: 'Luminous neon edge circuit trim', sampleBg: '#0284c7' },
];

export function getOptionRarity(opt: {
  id: string;
  unlockId?: string;
  shopCost?: number;
  rarity?: EquipmentRarity;
  styleTag?: string;
}): EquipmentRarity {
  if (opt.rarity) return opt.rarity;
  if (opt.unlockId) return 'Ultra Rare';
  if ((opt.shopCost ?? 0) >= 340) return 'Super Rare';
  if ((opt.shopCost ?? 0) >= 200) return 'Rare';
  if ((opt.shopCost ?? 0) > 0 || opt.styleTag === 'Special') return 'Uncommon';
  return 'Common';
}

export function getOptionDefaultMaterial(opt: {
  id: string;
  defaultMaterial?: MaterialFinishId;
  styleTag?: string;
}): MaterialFinishId {
  if (opt.defaultMaterial) return opt.defaultMaterial;
  const id = opt.id;
  if (id.includes('denim') || id.includes('jeans') || id.includes('cutoff')) return 'denim';
  if (id.includes('leather') || id.includes('moto') || id.includes('biker') || id.includes('buckle')) return 'leather';
  if (id.includes('cyber') || id.includes('holo') || id.includes('neon') || id.includes('scouter')) return 'cyber';
  if (id.includes('metal') || id.includes('gold') || id.includes('silver') || id.includes('armor') || id.includes('brass') || id.includes('disk') || id.includes('vambrace')) return 'metallic';
  if (id.includes('knit') || id.includes('sweater') || id.includes('cardigan') || id.includes('wool') || id.includes('beanie')) return 'knit';
  if (id.includes('silk') || id.includes('haori') || id.includes('kimono') || id.includes('cape') || id.includes('ribbon') || id.includes('opera')) return 'silk';
  return 'matte';
}

/* ==================== 12 SKIN TONES (STARTING) ==================== */
export const SKIN_TONES: SwatchOption[] = [
  { id: 'alabaster', label: 'Alabaster', hex: '#fff0e0' },
  { id: 'porcelain', label: 'Porcelain', hex: '#ffe2c6' },
  { id: 'rose_fair', label: 'Rose Fair', hex: '#fdd4bc' },
  { id: 'warm_ivory', label: 'Warm Ivory', hex: '#f7c99b' },
  { id: 'cream_olive', label: 'Soft Olive', hex: '#ecc090' },
  { id: 'peach', label: 'Golden Peach', hex: '#eab07d' },
  { id: 'honey', label: 'Warm Honey', hex: '#df9e69' },
  { id: 'tan', label: 'Sunlit Tan', hex: '#cf8d59' },
  { id: 'caramel', label: 'Caramel', hex: '#ba7847' },
  { id: 'bronze', label: 'Rich Bronze', hex: '#a4653b' },
  { id: 'mahogany', label: 'Mahogany', hex: '#864f2f' },
  { id: 'espresso', label: 'Deep Umber', hex: '#633821' },
];

/* ==================== BODY PROPORTIONS ==================== */
export const HEIGHT_OPTIONS: StyleOption<HeightId>[] = [
  { id: 'short', label: 'Compact', note: 'Agile freshman frame' },
  { id: 'average', label: 'Standard', note: 'Classic GBA RPG height' },
  { id: 'tall', label: 'Tall', note: 'Towering upperclassman look' },
];

export const BUILD_OPTIONS: StyleOption<BuildId>[] = [
  { id: 'slim', label: 'Slim', note: 'Light, narrow shoulders' },
  { id: 'standard', label: 'Balanced', note: 'Classic anime build' },
  { id: 'athletic', label: 'Broad', note: 'Strong duelist shoulders' },
];

/* ==================== 10 FACE SHAPES ==================== */
export const FACE_SHAPES: StyleOption<FaceShapeId>[] = [
  { id: 'standard', label: 'Classic Anime', note: 'Balanced oval jaw' },
  { id: 'soft_round', label: 'Soft Round', note: 'Friendly youthful cheeks' },
  { id: 'sharp_rival', label: 'Sharp Rival', note: 'Angled pointed chin' },
  { id: 'narrow', label: 'Slender', note: 'Tall poised contour' },
  { id: 'strong_jaw', label: 'Strong Jaw', note: 'Defined square jawline' },
  { id: 'youthful', label: 'Compact', note: 'Shorter expressive face' },
  { id: 'heart_shaped', label: 'Heart Contour', note: 'Wider brow, tapered chin' },
  { id: 'diamond', label: 'High Cheek', note: 'Sculpted cheekbone angles' },
  { id: 'broad_hero', label: 'Broad Hero', note: 'Sturdy athletic jaw' },
  { id: 'delicate_v', label: 'Delicate V', note: 'Sleek refined V-line' },
];

/* ==================== 12 EYE STYLES ==================== */
export const EYE_STYLES: StyleOption<EyeStyleId>[] = [
  { id: 'hero', label: 'Shonen Hero', note: 'Bold expressive shine' },
  { id: 'rival', label: 'Sharp Rival', note: 'Cool angled gaze' },
  { id: 'almond', label: 'Gentle Almond', note: 'Warm graceful curve' },
  { id: 'narrow', label: 'Tactician', note: 'Focused narrow stare' },
  { id: 'wide', label: 'Bright Wide', note: 'Curious big catchlights' },
  { id: 'half_lid', label: 'Cool Half-Lid', note: 'Calm unbothered look' },
  { id: 'cat_eye', label: 'Feline Flick', note: 'Upturned sharp lashes' },
  { id: 'stoic', label: 'Stoic Kaiser', note: 'Intense vertical iris' },
  { id: 'curved', label: 'Cheerful Arc', note: 'Warm smiling lower lid' },
  { id: 'round', label: 'Scholar Round', note: 'Classic retro RPG eyes' },
  { id: 'slant', label: 'Rebel Slant', note: 'Edgy downward inner brow' },
  { id: 'fierce', label: 'Duelist Glare', note: 'Heavy upper lash frame' },
];

/* ==================== 12 EYE COLORS ==================== */
export const EYE_COLORS: SwatchOption[] = [
  { id: 'amber', label: 'Amber Brown', hex: '#6e3a18' },
  { id: 'chestnut', label: 'Warm Hazel', hex: '#8c5a2b' },
  { id: 'sapphire', label: 'Sapphire Blue', hex: '#1d6bd4' },
  { id: 'ice', label: 'Ice Cyan', hex: '#38bdf8' },
  { id: 'emerald', label: 'Emerald Green', hex: '#1e8a5b' },
  { id: 'jade', label: 'Jade Teal', hex: '#14b8a6' },
  { id: 'crimson', label: 'Ruby Red', hex: '#c8233a' },
  { id: 'violet', label: 'Amethyst', hex: '#6d3fc4' },
  { id: 'magenta', label: 'Rose Pink', hex: '#d9468f' },
  { id: 'gold', label: 'Millennium Gold', hex: '#d49a16' },
  { id: 'silver', label: 'Steel Grey', hex: '#64748b' },
  { id: 'obsidian', label: 'Deep Indigo', hex: '#1e2749' },
];

/* ==================== 10 EYEBROW STYLES ==================== */
export const EYEBROW_STYLES: StyleOption<EyebrowStyleId>[] = [
  { id: 'classic', label: 'Classic', note: 'Clean natural line' },
  { id: 'bold', label: 'Thick Bold', note: 'Strong protagonist brow' },
  { id: 'sharp', label: 'Sharp Angled', note: 'Fierce rival slant' },
  { id: 'arched', label: 'High Arched', note: 'Poised graceful curve' },
  { id: 'rounded', label: 'Soft Rounded', note: 'Approachable gentle arc' },
  { id: 'furrowed', label: 'Furrowed', note: 'Serious focused dip' },
  { id: 'notched', label: 'Notched', note: 'Street duelist slit' },
  { id: 'gentle', label: 'Gentle Droop', note: 'Kind sympathetic slant' },
  { id: 'confident', label: 'Cocked Smirk', note: 'Asymmetric raised brow' },
  { id: 'trim', label: 'Fine Trim', note: 'Thin sleek line' },
];

/* ==================== 14 FACE DETAILS ==================== */
export const FACE_DETAILS: StyleOption<FaceDetailId>[] = [
  { id: 'none', label: 'Clean Face', note: 'No extra markings' },
  { id: 'blush', label: 'Rosy Blush', note: 'Warm cheek pixel tint' },
  { id: 'freckles', label: 'Freckles', note: 'Sun-kissed island dots' },
  { id: 'nose_bandage', label: 'Nose Bandage', note: 'Scrappy challenger tape' },
  { id: 'cheek_scar', label: 'Cheek Scar', note: 'Small cross-scar mark' },
  { id: 'eye_scar', label: 'Eye Scar', note: 'Vertical rival scar' },
  { id: 'beauty_mark', label: 'Beauty Mark', note: 'Subtle dot under eye' },
  { id: 'tribal_mark', label: 'Crimson Paint', note: 'Dual cheek war-stripes' },
  { id: 'lightning_mark', label: 'Bolt Tattoo', note: 'Electric gold cheek bolt' },
  { id: 'under_eye', label: 'Night Owl', note: 'Cool dark under-eye shade' },
  { id: 'stubble', label: 'Light Stubble', note: 'Older transfer student vibe' },
  { id: 'forehead_gem', label: 'Crystal Gem', note: 'Small emerald brow jewel' },
  {
    id: 'unlock_cyber_visor_mark',
    label: 'Cyber Circuit',
    note: 'Glowing cyan tech trace',
    unlockId: 'unlock_cyber_visor_mark',
  },
  {
    id: 'unlock_shadow_crest',
    label: 'Shadow Crest',
    note: 'Violet mystic cheek rune',
    unlockId: 'unlock_shadow_crest',
  },
];

export const EXPRESSIONS: StyleOption<Expression>[] = [
  { id: 'neutral', label: 'Neutral', note: 'Composed look' },
  { id: 'happy', label: 'Happy', note: 'Bright grin' },
  { id: 'determined', label: 'Determined', note: 'Battle focus' },
  { id: 'smug', label: 'Smug', note: 'Rival smirk' },
  { id: 'surprised', label: 'Surprised', note: 'Wide shock' },
  { id: 'annoyed', label: 'Annoyed', note: 'Cross glare' },
];

/* ==================== 26 FRONT HAIRSTYLES (>= 25) ==================== */
export const FRONT_HAIRSTYLES: StyleOption<FrontHairId>[] = [
  { id: 'kuriboh_spiky', label: 'Kuriboh Tufts', note: 'Layered GX hero fluff', styleTag: 'Academy' },
  { id: 'swept_rival', label: 'Rival Sweep', note: 'Sharp angled forehead locks', styleTag: 'Academy' },
  { id: 'academy_classic', label: 'Academy Part', note: 'Neat honor-student trim', styleTag: 'Academy' },
  { id: 'wild_layered', label: 'Wild Up-Spikes', note: 'Tall defiant anime spikes', styleTag: 'Street' },
  { id: 'hime_cut', label: 'Hime Bangs', note: 'Straight blunt fringe & cheeks', styleTag: 'Formal' },
  { id: 'side_sweep', label: 'Side Curtain', note: 'Diagonal flowing bangs', styleTag: 'Academy' },
  { id: 'messy_shag', label: 'Messy Shag', note: 'Tousled windswept strands', styleTag: 'Street' },
  { id: 'undercut_crop', label: 'Short Crop', note: 'High fade & tight micro-fringe', styleTag: 'Athletic' },
  { id: 'braided_fringe', label: 'Braided Crown', note: 'Woven band across brow', styleTag: 'Island' },
  { id: 'duelist_crest', label: 'Twin Crest', note: 'V-shaped split GX horns', styleTag: 'Special' },
  { id: 'pompadour', label: 'Rebel Pomp', note: 'High retro rolled wave', styleTag: 'Street' },
  { id: 'visor_bangs', label: 'Shadow Bangs', note: 'Long fringe covering left eye', styleTag: 'Gothic' },
  { id: 'asymmetric', label: 'Asym Flare', note: 'Short left, long swoop right', styleTag: 'Street' },
  { id: 'fluffy_curls', label: 'Fluffy Curls', note: 'Baroque voluminous side curls', styleTag: 'Formal' },
  { id: 'kaiser_part', label: 'Kaiser Center', note: 'Sleek parted pro curtains', styleTag: 'Formal' },
  { id: 'wing_horns', label: 'Wing Horns', note: 'Fierce upturned temple spikes', styleTag: 'Special' },
  { id: 'bowl_spikes', label: 'Notched Cap', note: 'Rounded GX bowl with cheek tips', styleTag: 'Academy' },
  { id: 'flat_top_fade', label: 'Flat-Top Fade', note: 'Crisp geometric tactical box cut', styleTag: 'Athletic' },
  { id: 'curtain_bangs', label: 'Feather Curtains', note: 'Soft parted cheek-framing drapes', styleTag: 'Street', shopCost: 140 },
  { id: 'spiky_mohawk', label: 'Ridge Mohawk', note: 'Tall central fin with shaved sides', styleTag: 'Street', shopCost: 180 },
  { id: 'slick_back', label: 'Slick Executive', note: 'Swept-back polished forehead line', styleTag: 'Formal', shopCost: 160 },
  { id: 'dread_locks', label: 'Braided Dreadlocks', note: 'Heavy textured corded front locks', styleTag: 'Island', shopCost: 220 },
  { id: 'twin_antennas', label: 'Ahoge Twins', note: 'Playful twin springy crown tufts', styleTag: 'Academy', shopCost: 120 },
  { id: 'swept_bob', label: 'Crescent Swoop', note: 'Curved asymmetrical brow swoop', styleTag: 'Formal', shopCost: 160 },
  { id: 'cornrows', label: 'Straight-Back Cornrows', note: 'Crisp parted scalp braids', styleTag: 'Street' },
  { id: 'box_braids', label: 'Box Braids', note: 'Parted shoulder-draping braids', styleTag: 'Island' },
  { id: 'waves_360', label: '360 Waves', note: 'Silky brushed ripple crown & crisp line-up', styleTag: 'Athletic' },
  { id: 'low_taper_fade', label: 'Low Taper Fade', note: 'Clean textured curls & sharp temple fade', styleTag: 'Academy' },
  { id: 'high_top_taper', label: 'High-Top Fade', note: 'Tall sculpted flat crown & faded sides', styleTag: 'Street' },
  { id: 'sponge_twists', label: 'Sponge Twists', note: 'Defined coiled twist-outs & tapered hairline', styleTag: 'Street' },
  { id: 'freeform_locs', label: 'Freeform Locs', note: 'Organic thick sculpted Crown Locs', styleTag: 'Island' },
  { id: 'afro_taper', label: 'Tapered Afro', note: 'Rounded natural cloud curls & crisp temples', styleTag: 'Academy' },
  { id: 'two_strand_twists', label: 'Two-Strand Twists', note: 'Rope-twisted hanging fringe curls', styleTag: 'Street' },
  {
    id: 'unlock_crimson_flare',
    label: 'Dragon Flare',
    note: 'Swept winged GX boss crest',
    unlockId: 'unlock_crimson_flare',
    styleTag: 'Special',
  },
  {
    id: 'unlock_pharaoh_spikes',
    label: 'Star Spikes',
    note: 'Legendary 5-point Pharaoh crown',
    unlockId: 'unlock_pharaoh_spikes',
    styleTag: 'Special',
  },
];

/* ==================== 26 BACK HAIRSTYLES (>= 25) ==================== */
export const BACK_HAIRSTYLES: StyleOption<BackHairId>[] = [
  { id: 'cropped', label: 'Short Taper', note: 'Clean short nape', styleTag: 'Academy' },
  { id: 'layered_short', label: 'Layered Tuft', note: 'Fluffy GX side spikes', styleTag: 'Academy' },
  { id: 'bob', label: 'Chin Bob', note: 'Rounded cheek-length frame', styleTag: 'Formal' },
  { id: 'shoulder_waves', label: 'Shoulder Waves', note: 'Medium flowing waves', styleTag: 'Academy' },
  { id: 'long_straight', label: 'Long Straight', note: 'Sleek full-length veil', styleTag: 'Formal' },
  { id: 'high_ponytail', label: 'High Ponytail', note: 'Energetic tied cascade', styleTag: 'Athletic' },
  { id: 'twin_tails', label: 'Twin Tails', note: 'Dual anime side tails', styleTag: 'Academy' },
  { id: 'low_braid', label: 'Low Braid', note: 'Woven scholar plait', styleTag: 'Formal' },
  { id: 'spiky_mane', label: 'Spiky Mane', note: 'Wild jagged back spikes', styleTag: 'Street' },
  { id: 'twin_curls', label: 'Twin Curls', note: 'Regal spiral ringlets', styleTag: 'Formal' },
  { id: 'wolf_mullet', label: 'Wolf Mullet', note: 'Feathered center nape tail', styleTag: 'Street' },
  { id: 'double_buns', label: 'Twin Buns', note: 'High crown hair buns', styleTag: 'Island' },
  { id: 'mid_back_layers', label: 'Layered Cascades', note: 'Feathered mid-back V-cut', styleTag: 'Academy', shopCost: 120 },
  { id: 'side_ponytail', label: 'Side Ponytail', note: 'Asymmetric diagonal tied tail', styleTag: 'Athletic', shopCost: 140 },
  { id: 'drill_curls', label: 'Royal Drill Curls', note: 'Thick twin spiraling drill tails', styleTag: 'Formal', shopCost: 220 },
  { id: 'messy_bun', label: 'Top Knot Bun', note: 'Casual pinned top bun with wisps', styleTag: 'Island', shopCost: 140 },
  { id: 'braided_twin_tails', label: 'Twin Plaits', note: 'Pair of neat braided side tails', styleTag: 'Academy', shopCost: 160 },
  { id: 'shaggy_neck', label: 'Rebel Shag Neck', note: 'Tapered scruffy collar spikes', styleTag: 'Street', shopCost: 120 },
  { id: 'wavy_long', label: 'Ocean Waves Long', note: 'Full billowing wavy mane', styleTag: 'Island', shopCost: 200 },
  { id: 'buzz_fade', label: 'Tapered Buzz', note: 'Ultra-clean shaved nape line', styleTag: 'Athletic', shopCost: 100 },
  { id: 'half_up_tail', label: 'Half-Up Tail', note: 'Top crown tied over loose locks', styleTag: 'Formal', shopCost: 160 },
  { id: 'crown_braid', label: 'Halo Braid', note: 'Wrapped braided back crown', styleTag: 'Formal', shopCost: 190 },
  { id: 'afro_puff', label: 'Cloud Puff', note: 'Voluminous rounded halo texture', styleTag: 'Street', shopCost: 180 },
  { id: 'braided_locs', label: 'Shoulder Locs', note: 'Bundled back locs with banded tips', styleTag: 'Island' },
  { id: 'long_box_braids', label: 'Long Box Braids', note: 'Full-length parted trailing braids', styleTag: 'Island' },
  { id: 'tapered_fade', label: 'Crisp Taper Nape', note: 'Clean line-up with subtle nape fade', styleTag: 'Athletic' },
  { id: 'sponge_crown', label: 'Twist Sponge Back', note: 'Coiled back texture & tapered neck', styleTag: 'Street' },
  { id: 'full_afro', label: 'Full Natural Afro', note: 'Big lush rounded coily silhouette', styleTag: 'Academy' },
  { id: 'feathered_wings', label: 'Winged Back Spikes', note: 'Swept lateral dragon-wing tufts', styleTag: 'Special', shopCost: 260 },
  { id: 'crimson_cape_mane', label: 'Wild Lion Mane', note: 'Broad jagged shoulder-drape mane', styleTag: 'Special', shopCost: 280 },
  { id: 'silver_spiked_back', label: 'Razor Fan Back', note: 'Crisp fanning cyber back spikes', styleTag: 'Gothic', shopCost: 250 },
];

/* ==================== 16 HAIR COLORS ==================== */
export const HAIR_COLORS: SwatchOption[] = [
  { id: 'chestnut', label: 'Chestnut', hex: '#7f4d28' },
  { id: 'espresso_hair', label: 'Dark Espresso', hex: '#3b281c' },
  { id: 'obsidian', label: 'Obsidian', hex: '#202436' },
  { id: 'cobalt', label: 'Cobalt Blue', hex: '#2856a8' },
  { id: 'navy_blue', label: 'Kaiser Navy', hex: '#1e3a63' },
  { id: 'aqua', label: 'Syrus Aqua', hex: '#4ca6b8' },
  { id: 'sky_blue', label: 'Cerulean Sky', hex: '#4f9be8' },
  { id: 'honey', label: 'Honey Blonde', hex: '#d9a441' },
  { id: 'platinum', label: 'Platinum Gold', hex: '#f2d98a' },
  { id: 'crimson', label: 'Crimson Red', hex: '#b32837' },
  { id: 'flame', label: 'Flame Orange', hex: '#d96926' },
  { id: 'rose', label: 'Sakura Rose', hex: '#d67194' },
  { id: 'violet', label: 'Amethyst', hex: '#6c4ba6' },
  { id: 'magenta', label: 'Star Magenta', hex: '#a82a7a' },
  { id: 'emerald', label: 'Forest Jade', hex: '#2d7a5e' },
  { id: 'silver', label: 'Silver Ash', hex: '#b8c4d4' },
];

export const HIGHLIGHT_PATTERNS: StyleOption<HairHighlightPattern>[] = [
  { id: 'none', label: 'Solid Color', note: 'Single unified ramp' },
  { id: 'underlayer', label: 'Two-Tone Base', note: 'Classic Jaden dark under-hair' },
  { id: 'tips', label: 'Colored Tips', note: 'Vibrant dyed ends & spikes' },
  { id: 'streak', label: 'Crown Streak', note: 'Bold GX front lightning lock' },
];

/* ==================== 14 UNDERSHIRTS (LAYERED BASE) ==================== */
export const UNDERSHIRT_STYLES: StyleOption<UndershirtStyleId>[] = [
  { id: 'crew_tee', label: 'Academy Crew Tee', note: 'Classic round-neck base jersey', styleTag: 'Academy', defaultMaterial: 'matte' },
  { id: 'v_neck', label: 'V-Neck Undershirt', note: 'Deep V-collar athletic base', styleTag: 'Street', defaultMaterial: 'matte' },
  { id: 'turtleneck', label: 'High Turtleneck', note: 'Tall folded neck pro undershirt', styleTag: 'Formal', defaultMaterial: 'knit' },
  { id: 'ribbed_tank', label: 'Ribbed Singlet', note: 'Sleeveless scooped chest tank', styleTag: 'Athletic', defaultMaterial: 'knit' },
  { id: 'dress_shirt', label: 'Collared Dress Shirt', note: 'Crisp pointed collar & button placket', styleTag: 'Academy', defaultMaterial: 'silk' },
  { id: 'mock_zip', label: 'Zipper Mock-Neck', note: 'Quarter-zip tactical base collar', styleTag: 'Athletic', defaultMaterial: 'cyber', shopCost: 110 },
  { id: 'compression_mesh', label: 'Compression Mesh', note: 'Fitted cyber-seam athletic top', styleTag: 'Athletic', defaultMaterial: 'cyber', shopCost: 140 },
  { id: 'lace_camisole', label: 'Trimmed Camisole', note: 'Delicate laced neckline base', styleTag: 'Gothic', defaultMaterial: 'silk', shopCost: 130 },
  { id: 'raglan_long', label: 'Two-Tone Raglan', note: 'Contrast shoulder-seam sleeve tee', styleTag: 'Street', defaultMaterial: 'matte', shopCost: 100 },
  { id: 'harness_under', label: 'Cross-Strap Base', note: 'Sleeveless top with chest cross straps', styleTag: 'Special', defaultMaterial: 'leather', shopCost: 175 },
  { id: 'high_collar', label: 'Stand-Collar Tunic', note: 'Mandarin upright formal shirt collar', styleTag: 'Formal', defaultMaterial: 'silk', shopCost: 135 },
  { id: 'hooded_under', label: 'Layered Hood Liner', note: 'Soft inner hood collar tucked out', styleTag: 'Street', defaultMaterial: 'knit', shopCost: 150 },
  { id: 'cropped_bandeau', label: 'Cropped Midriff Top', note: 'Short fitted midriff-showing base', styleTag: 'Island', defaultMaterial: 'matte', shopCost: 120 },
  { id: 'striped_sailor_tee', label: 'Nautical Stripe Tee', note: 'Horizontal Breton harbor stripes', styleTag: 'Island', defaultMaterial: 'matte', shopCost: 115 },
];

/* ==================== 27 TOPS & SHIRTS (>= 25) ==================== */
export const TOP_STYLES: StyleOption<TopStyleId>[] = [
  { id: 'slifer_jacket', label: 'Slifer Open Jacket', note: 'Relaxed red-style academy cut', styleTag: 'Academy' },
  { id: 'ra_blazer', label: 'Ra Formal Blazer', note: 'Tailored double-trim blazer', styleTag: 'Academy' },
  { id: 'obelisk_coat', label: 'Obelisk High-Collar', note: 'Crisp high-collar elite jacket', styleTag: 'Academy' },
  { id: 'open_collar', label: 'Open Collar Shirt', note: 'Breezy casual island shirt', styleTag: 'Island' },
  { id: 'academy_vest', label: 'Knit Academy Vest', note: 'Sleeved shirt with dorm vest', styleTag: 'Academy' },
  { id: 'sleeveless_jacket', label: 'Sleeveless Vest', note: 'Bold athletic GX sleeveless cut', styleTag: 'Athletic' },
  { id: 'long_trench', label: 'Duelist Long Coat', note: 'Dramatic flowing trench tails', styleTag: 'Special' },
  { id: 'hoodie', label: 'Street Hoodie', note: 'Layered casual zip hoodie', styleTag: 'Street' },
  { id: 'street_jacket', label: 'Bomber Jacket', note: 'Sporty ribbed-cuff jacket', styleTag: 'Street' },
  { id: 'capelet_blazer', label: 'Honor Capelet', note: 'Regal shoulder-drape blazer', styleTag: 'Formal' },
  { id: 'cropped_jacket', label: 'Cropped Bolero', note: 'Short fitted academy jacket', styleTag: 'Academy' },
  { id: 'turtleneck', label: 'Sleek Turtleneck', note: 'Minimalist pro tactician top', styleTag: 'Formal' },
  { id: 'dress_shirt', label: 'Crisp Button-Down', note: 'Tailored tucked collar shirt', styleTag: 'Formal', shopCost: 120 },
  { id: 'graphic_tee', label: 'Kuriboh Graphic Tee', note: 'Short-sleeve tee with center emblem', styleTag: 'Street', shopCost: 90 },
  { id: 'polo_shirt', label: 'Campus Polo', note: 'Sport-collar striped polo shirt', styleTag: 'Academy', shopCost: 110 },
  { id: 'tank_top', label: 'Harbor Tank Top', note: 'Sleeveless ribbed beach singlet', styleTag: 'Island', shopCost: 85 },
  { id: 'henley_shirt', label: 'Laced Henley', note: 'Buttoned placket long-sleeve', styleTag: 'Street', shopCost: 130 },
  { id: 'kimono_top', label: 'Festival Happi', note: 'Cross-lapel traditional yukata top', styleTag: 'Island', shopCost: 240 },
  { id: 'sailor_blouse', label: 'Sailor Collar Top', note: 'Nautical broad-flap school blouse', styleTag: 'Academy', shopCost: 170 },
  { id: 'jersey_top', label: 'Duelist Track Jersey', note: 'Numbered athletic raglan sleeves', styleTag: 'Athletic', shopCost: 150 },
  { id: 'flannel_shirt', label: 'Lumber Check Shirt', note: 'Open plaid overshirt & tee', styleTag: 'Street', shopCost: 160 },
  { id: 'corset_top', label: 'Gothic Lace Bodice', note: 'Fitted laced high-contrast top', styleTag: 'Gothic', shopCost: 260 },
  { id: 'crop_tee', label: 'Cropped Street Tee', note: 'Short waist-baring athletic top', styleTag: 'Street', shopCost: 140 },
  { id: 'striped_sweater', label: 'Mariners Knit', note: 'Horizontal-stripe harbor sweater', styleTag: 'Island', shopCost: 175 },
  { id: 'duel_tunic', label: 'Tournament Tunic', note: 'Chevron-armored duelist tabard', styleTag: 'Special', shopCost: 300 },
  {
    id: 'unlock_sacred_mantle',
    label: 'Sacred Mantle',
    note: 'Gold-trimmed grand cape coat',
    unlockId: 'unlock_sacred_mantle',
    styleTag: 'Special',
  },
  {
    id: 'unlock_pro_coat',
    label: 'Pro League Coat',
    note: 'KaibaCorp champion flare coat',
    unlockId: 'unlock_pro_coat',
    styleTag: 'Special',
  },
];

/* ==================== 26 JACKETS / OUTERWEAR (>= 25) ==================== */
export const JACKET_STYLES: StyleOption<JacketStyleId>[] = [
  { id: 'none', label: 'No Outerwear', note: 'Wear inner top solo', styleTag: 'Academy' },
  { id: 'academy_blazer', label: 'Dorm Tailored Blazer', note: 'Single-button peaked lapel jacket', styleTag: 'Academy' },
  { id: 'varsity_jacket', label: 'Varsity Letterman', note: 'Contrast sleeves & striped rib trim', styleTag: 'Street' },
  { id: 'leather_biker', label: 'Rival Moto Jacket', note: 'Asymmetric zip & silver studs', styleTag: 'Street' },
  { id: 'denim_jacket', label: 'Harbor Denim Jacket', note: 'Twin chest pockets & copper buttons', styleTag: 'Street' },
  { id: 'long_duster', label: 'Overcoat Duster', note: 'Full-length swirling battle coat', styleTag: 'Special', shopCost: 320 },
  { id: 'bomber_coat', label: 'Flight Bomber', note: 'Padded collar & cuffed zip jacket', styleTag: 'Athletic', shopCost: 210 },
  { id: 'cropped_bolero', label: 'Short Bolero Wrap', note: 'Open waist-high cropped jacket', styleTag: 'Formal', shopCost: 180 },
  { id: 'sleeveless_puffer', label: 'Puffer Bodywarmer', note: 'Quilted island outdoor vest', styleTag: 'Island', shopCost: 190 },
  { id: 'haori_coat', label: 'Spirit Haori', note: 'Wide-sleeve open ceremonial robe', styleTag: 'Island', shopCost: 290 },
  { id: 'tactical_vest', label: 'Deck Rig Vest', note: 'Multi-pocket utility harness jacket', styleTag: 'Athletic', shopCost: 240 },
  { id: 'rain_parka', label: 'Storm Hooded Parka', note: 'Weatherproof long-hem rain shell', styleTag: 'Island', shopCost: 220 },
  { id: 'windbreaker', label: 'Two-Tone Windbreaker', note: 'Chevron chest stripe sport shell', styleTag: 'Athletic', shopCost: 170 },
  { id: 'double_breasted', label: 'Admiral Pea Coat', note: 'Twin-row brass button dress coat', styleTag: 'Formal', shopCost: 280 },
  { id: 'fur_collar_coat', label: 'Frost Fur Parka', note: 'Plush white fur-trimmed winter collar', styleTag: 'Special', shopCost: 340 },
  { id: 'cardigan_knit', label: 'Scholar Cardigan', note: 'Soft buttoned V-neck knit sweater', styleTag: 'Academy', shopCost: 150 },
  { id: 'track_zip', label: 'Sprint Track Jacket', note: 'High funnel collar & sleeve stripes', styleTag: 'Athletic', shopCost: 165 },
  { id: 'shoulder_cape', label: 'Drape Mantle Cape', note: 'Cloak draped over one/both shoulders', styleTag: 'Special', shopCost: 310 },
  { id: 'trench_open', label: 'Detective Trench', note: 'Belted storm-flap long trench', styleTag: 'Formal', shopCost: 295 },
  { id: 'military_tunic', label: 'Commandant Tunic', note: 'Epaulet shoulder tabs & stand collar', styleTag: 'Formal', shopCost: 330 },
  { id: 'hooded_poncho', label: 'Woven Poncho', note: 'Patterned fringed cape pullover', styleTag: 'Island', shopCost: 250 },
  { id: 'moto_vest', label: 'Sleeveless Cut', note: 'Open lapel denim/leather biker vest', styleTag: 'Street', shopCost: 185 },
  { id: 'cropped_hoodie', label: 'Zip Crop Hoodie', note: 'Short street zip-up with drawstrings', styleTag: 'Street', shopCost: 195 },
  { id: 'lab_coat', label: 'Alchemy Lab Coat', note: 'Crisp white science faculty coat', styleTag: 'Academy', shopCost: 260 },
  { id: 'gothic_tailcoat', label: 'Nocturne Tailcoat', note: 'Swallowtail velvet castle coat', styleTag: 'Gothic', shopCost: 380 },
  { id: 'champion_mantle', label: 'Grand Champion Cape', note: 'Royal gold-trimmed battle cloak', styleTag: 'Special', shopCost: 520 },
];

/* ==================== 56 BOTTOMS (26 PANTS + 25 SHORTS + 5 SKIRTS) ==================== */
export const BOTTOM_STYLES: StyleOption<BottomStyleId>[] = [
  // ── 26 PANTS ──
  { id: 'straight_pants', label: 'Academy Trousers', note: 'Classic straight-leg pants', bottomKind: 'pants', styleTag: 'Academy' },
  { id: 'tapered_slacks', label: 'Tailored Slacks', note: 'Crisp fitted formal pants', bottomKind: 'pants', styleTag: 'Formal' },
  { id: 'cargo_pants', label: 'Cargo Pants', note: 'Pocketed explorer trousers', bottomKind: 'pants', styleTag: 'Street' },
  { id: 'duel_tights', label: 'Duelist Tights', note: 'Sleek fitted battle leggings', bottomKind: 'pants', styleTag: 'Athletic' },
  { id: 'cuffed_jeans', label: 'Cuffed Jeans', note: 'Casual rolled-hem denim', bottomKind: 'pants', styleTag: 'Street' },
  { id: 'striped_trousers', label: 'Striped Pants', note: 'Side-seam honor stripe', bottomKind: 'pants', styleTag: 'Academy' },
  { id: 'wide_trousers', label: 'Pleated Wide Pants', note: 'Breezy wide-cut draped trousers', bottomKind: 'pants', styleTag: 'Formal', shopCost: 140 },
  { id: 'pleated_slacks', label: 'Pressed Dress Slacks', note: 'Double-creased faculty pants', bottomKind: 'pants', styleTag: 'Formal', shopCost: 150 },
  { id: 'ripped_jeans', label: 'Distressed Denim', note: 'Knee-slashed street jeans', bottomKind: 'pants', styleTag: 'Street', shopCost: 160 },
  { id: 'track_pants', label: 'Side-Stripe Track', note: 'Twin-stripe athletic warmups', bottomKind: 'pants', styleTag: 'Athletic', shopCost: 130 },
  { id: 'leather_pants', label: 'Gloss Moto Pants', note: 'Fitted dark rider pants with seams', bottomKind: 'pants', styleTag: 'Gothic', shopCost: 240 },
  { id: 'chinos', label: 'Pressed Chinos', note: 'Smart khaki campus trousers', bottomKind: 'pants', styleTag: 'Academy', shopCost: 120 },
  { id: 'parachute_pants', label: 'Baggy Parachute', note: 'Strapped wide techwear pants', bottomKind: 'pants', styleTag: 'Street', shopCost: 210 },
  { id: 'overalls_bottom', label: 'Workshop Overalls', note: 'Strapped bib mechanic trousers', bottomKind: 'pants', styleTag: 'Street', shopCost: 200 },
  { id: 'hakama_pants', label: 'Duelist Hakama', note: 'Wide pleated traditional trousers', bottomKind: 'pants', styleTag: 'Special', shopCost: 280 },
  { id: 'joggers', label: 'Tapered Joggers', note: 'Rib-cuffed cozy fleece pants', bottomKind: 'pants', styleTag: 'Athletic', shopCost: 125 },
  { id: 'pinstripe_slacks', label: 'Pinstripe Suit Pants', note: 'Fine vertical pinstripe slacks', bottomKind: 'pants', styleTag: 'Formal', shopCost: 195 },
  { id: 'bell_bottoms', label: 'Retro Flare Jeans', note: 'Wide-flare 70s duelist cut', bottomKind: 'pants', styleTag: 'Street', shopCost: 170 },
  { id: 'utility_bdu', label: 'Tactical BDU', note: 'Reinforced knee-pad field pants', bottomKind: 'pants', styleTag: 'Athletic', shopCost: 220 },
  { id: 'combat_fatigues', label: 'Strapped Fatigues', note: 'Buckled thigh-strap cargo pants', bottomKind: 'pants', styleTag: 'Special', shopCost: 230 },
  { id: 'skinny_denim', label: 'Slim Fit Jeans', note: 'Tapered dark indigo denim', bottomKind: 'pants', styleTag: 'Street', shopCost: 135 },
  { id: 'high_waist_pants', label: 'High-Waist Slacks', note: 'Tall waist-line formal cut', bottomKind: 'pants', styleTag: 'Formal', shopCost: 185 },
  { id: 'ribbed_leggings', label: 'Athletic Leggings', note: 'Contrast-panel compression tights', bottomKind: 'pants', styleTag: 'Athletic', shopCost: 145 },
  { id: 'formal_tux_pants', label: 'Satin-Stripe Tux', note: 'Silk-braid evening trousers', bottomKind: 'pants', styleTag: 'Formal', shopCost: 260 },
  { id: 'patchwork_jeans', label: 'Patchwork Denim', note: 'Two-tone stitched street jeans', bottomKind: 'pants', styleTag: 'Street', shopCost: 215 },
  { id: 'linen_trousers', label: 'Island Linen Pants', note: 'Light relaxed resort trousers', bottomKind: 'pants', styleTag: 'Island', shopCost: 155 },

  // ── 25 SHORTS ──
  { id: 'academy_shorts', label: 'Island Shorts', note: 'Light warm-weather shorts', bottomKind: 'shorts', styleTag: 'Island' },
  { id: 'knee_shorts', label: 'Long Board Shorts', note: 'Relaxed knee-length shorts', bottomKind: 'shorts', styleTag: 'Island' },
  { id: 'athletic_shorts', label: 'Sprint Gym Shorts', note: 'Trimmed breathable runner shorts', bottomKind: 'shorts', styleTag: 'Athletic' },
  { id: 'denim_shorts', label: 'Cuffed Denim Shorts', note: 'Everyday rolled jean shorts', bottomKind: 'shorts', styleTag: 'Street' },
  { id: 'cargo_shorts', label: 'Explorer Cargo Shorts', note: 'Box-pocket island trail shorts', bottomKind: 'shorts', styleTag: 'Island', shopCost: 110 },
  { id: 'board_shorts', label: 'Wave Surf Shorts', note: 'Striped beach swim shorts', bottomKind: 'shorts', styleTag: 'Island', shopCost: 120 },
  { id: 'bike_shorts', label: 'Aero Cycling Shorts', note: 'Fitted knee-above tech shorts', bottomKind: 'shorts', styleTag: 'Athletic', shopCost: 130 },
  { id: 'track_shorts', label: 'Side-Piping Track', note: 'Contrast piped retro shorts', bottomKind: 'shorts', styleTag: 'Athletic', shopCost: 115 },
  { id: 'chino_shorts', label: 'Preppy Chino Shorts', note: 'Pressed tailored campus shorts', bottomKind: 'shorts', styleTag: 'Academy', shopCost: 125 },
  { id: 'bermuda_shorts', label: 'Resort Bermudas', note: 'Straight-hem mid-knee shorts', bottomKind: 'shorts', styleTag: 'Island', shopCost: 130 },
  { id: 'boxing_shorts', label: 'Arena Ring Trunks', note: 'Wide-waistband tournament shorts', bottomKind: 'shorts', styleTag: 'Special', shopCost: 190 },
  { id: 'skater_shorts', label: 'Wide Skater Shorts', note: 'Oversized below-knee street cut', bottomKind: 'shorts', styleTag: 'Street', shopCost: 145 },
  { id: 'plaid_shorts', label: 'Tartan Shorts', note: 'Checkered academy summer shorts', bottomKind: 'shorts', styleTag: 'Academy', shopCost: 150 },
  { id: 'camo_shorts', label: 'Jungle Camo Shorts', note: 'Woodland pattern adventure shorts', bottomKind: 'shorts', styleTag: 'Street', shopCost: 165 },
  { id: 'linen_shorts', label: 'Drawstring Linen', note: 'Breezy tied harbor shorts', bottomKind: 'shorts', styleTag: 'Island', shopCost: 120 },
  { id: 'gym_mesh_shorts', label: 'Mesh Basketball', note: 'Perforated striped court shorts', bottomKind: 'shorts', styleTag: 'Athletic', shopCost: 140 },
  { id: 'cuffed_shorts', label: 'Turn-Up Tailored', note: 'Sharp folded-hem formal shorts', bottomKind: 'shorts', styleTag: 'Formal', shopCost: 160 },
  { id: 'ribbed_shorts', label: 'Lounge Knit Shorts', note: 'Soft ribbed dorm shorts', bottomKind: 'shorts', styleTag: 'Island', shopCost: 105 },
  { id: 'tennis_shorts', label: 'Court Club Shorts', note: 'Crisp pocketed varsity shorts', bottomKind: 'shorts', styleTag: 'Athletic', shopCost: 145 },
  { id: 'combat_shorts', label: 'Buckle Cargo Shorts', note: 'Strapped heavy canvas shorts', bottomKind: 'shorts', styleTag: 'Gothic', shopCost: 185 },
  { id: 'vintage_cutoffs', label: 'Frayed Cutoffs', note: 'Rough-hem festival denim shorts', bottomKind: 'shorts', styleTag: 'Street', shopCost: 135 },
  { id: 'zip_pocket_shorts', label: 'Tech Zip Shorts', note: 'Sealed zipper pocket runner cut', bottomKind: 'shorts', styleTag: 'Athletic', shopCost: 160 },
  { id: 'stripe_track_shorts', label: 'Triple-Stripe Shorts', note: 'Sporty triple side-bar shorts', bottomKind: 'shorts', styleTag: 'Athletic', shopCost: 140 },
  { id: 'sailor_shorts', label: 'Harbor Button Shorts', note: 'Double-button nautical shorts', bottomKind: 'shorts', styleTag: 'Island', shopCost: 170 },
  { id: 'duel_runner_shorts', label: 'Turbo Speed Shorts', note: 'Two-tone aero duelist shorts', bottomKind: 'shorts', styleTag: 'Special', shopCost: 220 },

  // ── 8 SKIRTS ──
  { id: 'pleated_skirt', label: 'Pleated Skirt', note: 'Official academy pleated skirt', bottomKind: 'skirt', styleTag: 'Academy' },
  { id: 'long_skirt', label: 'Long Skirt', note: 'Graceful mid-calf flowing skirt', bottomKind: 'skirt', styleTag: 'Formal' },
  { id: 'mini_skirt', label: 'Trimmed Mini Skirt', note: 'Short crisp hem-stripe skirt', bottomKind: 'skirt', styleTag: 'Street', shopCost: 140 },
  { id: 'a_line_skirt', label: 'Tailored A-Line', note: 'Structured buttoned campus skirt', bottomKind: 'skirt', styleTag: 'Formal', shopCost: 165 },
  { id: 'layered_skirt', label: 'Gothic Tiered Skirt', note: 'Double-ruffle dark castle skirt', bottomKind: 'skirt', styleTag: 'Gothic', shopCost: 240 },
  { id: 'box_pleat_skirt', label: 'Box-Pleat Prep Skirt', note: 'Deep inverted-pleat honor skirt', bottomKind: 'skirt', styleTag: 'Academy', shopCost: 155 },
  { id: 'pencil_slit_skirt', label: 'Pro-League Slit Skirt', note: 'Fitted knee-length skirt with side slit', bottomKind: 'skirt', styleTag: 'Formal', shopCost: 210 },
  { id: 'asym_wrap_skirt', label: 'Diagonal Wrap Skirt', note: 'Buckled asymmetrical duelist skort', bottomKind: 'skirt', styleTag: 'Special', shopCost: 230 },
];

export const PANTS_STYLES = BOTTOM_STYLES.filter((b) => b.bottomKind === 'pants');
export const SHORTS_STYLES = BOTTOM_STYLES.filter((b) => b.bottomKind === 'shorts');
export const SKIRT_STYLES = BOTTOM_STYLES.filter((b) => b.bottomKind === 'skirt');

/* ==================== 25 SHOES & BOOTS (>= 25) ==================== */
export const SHOE_STYLES: StyleOption<ShoeStyleId>[] = [
  { id: 'academy_sneakers', label: 'Academy Sneakers', note: 'Two-tone everyday kicks', styleTag: 'Academy' },
  { id: 'high_tops', label: 'High-Tops', note: 'Padded ankle street shoes', styleTag: 'Street' },
  { id: 'loafers', label: 'Dress Loafers', note: 'Polished honor-student shoes', styleTag: 'Formal' },
  { id: 'tall_boots', label: 'Tall Boots', note: 'Knee-high duelist boots', styleTag: 'Academy' },
  { id: 'combat_boots', label: 'Combat Boots', note: 'Heavy-sole lace-ups', styleTag: 'Street' },
  { id: 'slip_ons', label: 'Campus Slip-Ons', note: 'Easy harbor deck shoes', styleTag: 'Island' },
  { id: 'metal_toe', label: 'Steel-Toe Boots', note: 'Reinforced rival boots', styleTag: 'Special' },
  { id: 'stripe_runners', label: 'Track Runners', note: 'Speed-stripe trainers', styleTag: 'Athletic' },
  { id: 'buckle_boots', label: 'Buckle Boots', note: 'Gold-clasp trench boots', styleTag: 'Formal' },
  { id: 'ankle_boots', label: 'Ankle Boots', note: 'Sleek low-cut boots', styleTag: 'Academy' },
  { id: 'platform_boots', label: 'Platform Creepers', note: 'Thick stacked gothic soles', styleTag: 'Gothic', shopCost: 210 },
  { id: 'dress_oxfords', label: 'Brogue Oxfords', note: 'Laced wingtip formal shoes', styleTag: 'Formal', shopCost: 175 },
  { id: 'sandals', label: 'Harbor Strapped Sandals', note: 'Breezy summer beach sandals', styleTag: 'Island', shopCost: 90 },
  { id: 'canvas_chucks', label: 'Canvas Lace-Ups', note: 'White toe-cap retro sneakers', styleTag: 'Street', shopCost: 120 },
  { id: 'cyber_greaves', label: 'Cyber Duel Greaves', note: 'Armored cyan-trim shin boots', styleTag: 'Special', shopCost: 290 },
  { id: 'tabi_boots', label: 'Split-Toe Tabi', note: 'Traditional laced shrine boots', styleTag: 'Island', shopCost: 195 },
  { id: 'western_boots', label: 'Frontier Cowboy Boots', note: 'Pointed stitched leather boots', styleTag: 'Street', shopCost: 220 },
  { id: 'mary_janes', label: 'Strapped Mary Janes', note: 'Buckled formal campus shoes', styleTag: 'Formal', shopCost: 145 },
  { id: 'wingtips', label: 'Two-Tone Wingtips', note: 'Contrast dress spectator shoes', styleTag: 'Formal', shopCost: 190 },
  { id: 'hiking_boots', label: 'Volcano Trail Boots', note: 'Rugged lug-sole mountain boots', styleTag: 'Island', shopCost: 185 },
  { id: 'skate_shoes', label: 'Padded Skate Shoes', note: 'Wide-tongue street sneakers', styleTag: 'Street', shopCost: 150 },
  { id: 'velcro_kicks', label: 'Dual-Strap Trainers', note: 'Chunky double-strap retro kicks', styleTag: 'Athletic', shopCost: 155 },
  { id: 'fur_boots', label: 'Winter Mukluk Boots', note: 'Warm fleece-cuffed snow boots', styleTag: 'Island', shopCost: 210 },
  { id: 'shinobi_sandals', label: 'Wrapped Sandals', note: 'Open-toe taped dojo footwear', styleTag: 'Special', shopCost: 230 },
  { id: 'racing_shoes', label: 'Turbo Pilot Boots', note: 'Sleek aerodynamic speed boots', styleTag: 'Athletic', shopCost: 250 },
];

/* ==================== 26 GLOVES (>= 25) ==================== */
export const GLOVE_STYLES: StyleOption<GloveStyleId>[] = [
  { id: 'none', label: 'Bare Hands', note: 'No gloves equipped', styleTag: 'Academy' },
  { id: 'fingerless', label: 'Fingerless', note: 'Classic anime draw gloves', styleTag: 'Street' },
  { id: 'duelist_cuffs', label: 'Arm Cuffs', note: 'Long fitted forearm bands', styleTag: 'Academy' },
  { id: 'full_leather', label: 'Full Leather', note: 'Sleek pro-duelist gloves', styleTag: 'Formal' },
  { id: 'tech_bands', label: 'Tech Wraps', note: 'Striped cyber wrist-gloves', styleTag: 'Athletic' },
  { id: 'white_formal', label: 'Formal White', note: 'Refined Obelisk gloves', styleTag: 'Formal' },
  { id: 'tape_wraps', label: 'Fighter Tape', note: 'Taped athletic wrist wraps', styleTag: 'Athletic' },
  { id: 'studded_mitts', label: 'Studded Mitts', note: 'Silver-studded rival gloves', styleTag: 'Street' },
  { id: 'ribbed_armwarmers', label: 'Arm Warmers', note: 'Cozy layered knit sleeves', styleTag: 'Island' },
  { id: 'pro_gauntlets', label: 'Pro Gauntlets', note: 'Gold-rimmed arena gauntlets', styleTag: 'Special' },
  { id: 'lace_gloves', label: 'Gothic Lace Mitts', note: 'Sheer patterned castle gloves', styleTag: 'Gothic', shopCost: 165 },
  { id: 'biker_knuckles', label: 'Knuckle Guard Mitts', note: 'Padded perforated rider gloves', styleTag: 'Street', shopCost: 150 },
  { id: 'cyber_bracers', label: 'Holo Forearm Bracers', note: 'Glowing trim duelist bracers', styleTag: 'Special', shopCost: 240 },
  { id: 'velvet_opera', label: 'Long Opera Gloves', note: 'Elbow-length formal dress gloves', styleTag: 'Formal', shopCost: 200 },
  { id: 'wool_mittens', label: 'Cozy Knit Mittens', note: 'Striped winter warm mittens', styleTag: 'Island', shopCost: 110 },
  { id: 'archery_tab', label: 'Single Draw Guard', note: 'Asymmetric archer hand guard', styleTag: 'Special', shopCost: 170 },
  { id: 'crimson_wraps', label: 'Cloth Hand Wraps', note: 'Tucked spiral dojo bandages', styleTag: 'Athletic', shopCost: 130 },
  { id: 'gold_vambraces', label: 'Golden Vambraces', note: 'Ceremonial plated wrist guards', styleTag: 'Special', shopCost: 280 },
  { id: 'mesh_driving', label: 'Checkered Driving', note: 'Cutout racing leather gloves', styleTag: 'Street', shopCost: 145 },
  { id: 'stripe_sweatbands', label: 'Sport Terry Cuffs', note: 'Thick striped athletic wristlets', styleTag: 'Athletic', shopCost: 95 },
  { id: 'chain_cuffs', label: 'Chained Punk Cuffs', note: 'Double-strap silver link cuffs', styleTag: 'Gothic', shopCost: 185 },
  { id: 'knuckle_guards', label: 'Titanium Knuckles', note: 'Heavy armored tactical gloves', styleTag: 'Athletic', shopCost: 220 },
  { id: 'fur_cuff_gloves', label: 'Fur-Trim Gloves', note: 'Plush cuff lined leather gloves', styleTag: 'Island', shopCost: 175 },
  { id: 'shadow_claws', label: 'Nightshade Gauntlets', note: 'Pointed dark-trimmed duelist claws', styleTag: 'Gothic', shopCost: 260 },
  { id: 'holo_gauntlets', label: 'Prism Energy Gloves', note: 'Luminous edge cyber handguards', styleTag: 'Special', shopCost: 290 },
  { id: 'champion_wraps', label: 'Grand Seal Wraps', note: 'Gold-embroidered master wraps', styleTag: 'Special', shopCost: 340 },
];

/* ==================== 25 BELTS (>= 25) ==================== */
export const BELT_STYLES: StyleOption<BeltStyleId>[] = [
  { id: 'standard', label: 'Academy Belt', note: 'Classic single buckle', styleTag: 'Academy' },
  { id: 'double_buckle', label: 'Double Buckle', note: 'Bold twin-clasp belt', styleTag: 'Formal' },
  { id: 'deck_holster', label: 'Deck Box Belt', note: 'Side leather deck case', styleTag: 'Academy' },
  { id: 'cloth_sash', label: 'Cloth Sash', note: 'Knotted accent waist wrap', styleTag: 'Island' },
  { id: 'chain_belt', label: 'Silver Chain', note: 'Street rival side chain', styleTag: 'Street' },
  { id: 'gold_crest', label: 'Gold Crest', note: 'Ornate honor emblem clasp', styleTag: 'Formal' },
  { id: 'utility_pouch', label: 'Utility Pouch', note: 'Twin dual-side deck pouches', styleTag: 'Athletic' },
  { id: 'cyber_strap', label: 'Cyber Strap', note: 'Glowing cyan tech buckle', styleTag: 'Special' },
  { id: 'angled_rival', label: 'Angled Sash', note: 'Diagonal pro-duelist belt', styleTag: 'Street' },
  { id: 'studded_leather', label: 'Studded Belt', note: 'Metallic rivet row leather', styleTag: 'Gothic' },
  { id: 'obi_sash', label: 'Wide Obi Wrap', note: 'Layered silk waist sash', styleTag: 'Island', shopCost: 160 },
  { id: 'buckle_heavy', label: 'Championship Plate', note: 'Oversized trophy belt buckle', styleTag: 'Special', shopCost: 240 },
  { id: 'suspender_clips', label: 'Campus Suspenders', note: 'Crisp clipped shoulder straps', styleTag: 'Formal', shopCost: 145 },
  { id: 'rope_cord', label: 'Harbor Rope Belt', note: 'Twisted nautical hemp cord', styleTag: 'Island', shopCost: 90 },
  { id: 'twin_satchel', label: 'Courier Twin Bags', note: 'Dual hip satchel holsters', styleTag: 'Street', shopCost: 185 },
  { id: 'bullet_loop', label: 'Card Capsule Belt', note: 'Row of brass deck capsules', styleTag: 'Special', shopCost: 210 },
  { id: 'ribbon_tie', label: 'Silk Waist Ribbon', note: 'Tied bow waist accent belt', styleTag: 'Formal', shopCost: 130 },
  { id: 'ring_harness', label: 'O-Ring Harness', note: 'Connected metal ring belt straps', styleTag: 'Gothic', shopCost: 175 },
  { id: 'tactical_rig', label: 'Field Webbing Belt', note: 'Quick-release expedition buckle', styleTag: 'Athletic', shopCost: 165 },
  { id: 'gold_chain', label: 'Royal Link Chain', note: 'Draped heavy gold chain belt', styleTag: 'Formal', shopCost: 250 },
  { id: 'braided_hide', label: 'Woven Leather Belt', note: 'Braided island leather weave', styleTag: 'Island', shopCost: 120 },
  { id: 'neon_buckle', label: 'Holo Neon Clasp', note: 'Luminous geometric core buckle', styleTag: 'Special', shopCost: 220 },
  { id: 'card_clip_belt', label: 'Dual Deck Clips', note: 'Twin angled hard-case holders', styleTag: 'Academy', shopCost: 155 },
  { id: 'pirate_sash', label: 'Corsair Waist Scarf', note: 'Broad draped Grand-Line sash', styleTag: 'Island', shopCost: 190 },
  { id: 'royal_girdle', label: 'Sovereign Crest Belt', note: 'Winged gold-plated waist guard', styleTag: 'Special', shopCost: 310 },
];

/* ==================== 26 EYEWEAR / GLASSES (>= 25) ==================== */
export const EYEWEAR_OPTIONS: StyleOption<EyewearId>[] = [
  { id: 'none', label: 'None', note: 'No eyewear', styleTag: 'Academy' },
  { id: 'scholar_glasses', label: 'Scholar Frames', note: 'Rectangular dark specs', styleTag: 'Academy' },
  { id: 'half_rim', label: 'Half-Rim', note: 'Sleek strategist glasses', styleTag: 'Formal' },
  { id: 'round_specs', label: 'Round Specs', note: 'Classic Syrus-style circles', styleTag: 'Academy' },
  { id: 'shades', label: 'Dark Shades', note: 'Cool tinted sunglasses', styleTag: 'Street' },
  { id: 'sport_visor', label: 'Tinted Visor', note: 'Translucent cyan tech visor', styleTag: 'Athletic' },
  { id: 'aviator_shades', label: 'Pilot Aviators', note: 'Gold-wire teardrop sunglasses', styleTag: 'Street', shopCost: 140 },
  { id: 'cat_eye_frames', label: 'Cat-Eye Frames', note: 'Sharp upturned boutique specs', styleTag: 'Formal', shopCost: 150 },
  { id: 'cyber_scouter', label: 'Battle Scouter', note: 'Single-eye red-lens power scanner', styleTag: 'Special', shopCost: 280 },
  { id: 'tactical_goggles', label: 'Goggle Visor', note: 'Fitted dark-strapped eye goggles', styleTag: 'Athletic', shopCost: 190 },
  { id: 'tinted_oval', label: 'Amber Ovals', note: 'Retro rose-amber round lenses', styleTag: 'Street', shopCost: 135 },
  { id: 'square_nerd', label: 'Heavy Horn-Rim', note: 'Thick vintage intellectual frames', styleTag: 'Academy', shopCost: 110 },
  { id: 'star_shades', label: 'Starburst Shades', note: 'Showtime star-shaped sunglasses', styleTag: 'Special', shopCost: 240 },
  { id: 'cyber_visor_red', label: 'Crimson Holo Visor', note: 'Full-width laser target visor', styleTag: 'Special', shopCost: 260 },
  { id: 'wire_rims', label: 'Gold Wire Specs', note: 'Featherlight rimmed silver-gold frames', styleTag: 'Formal', shopCost: 160 },
  { id: 'bandage_eye', label: 'Eye Gauze Patch', note: 'Medical wrapped left-eye bandage', styleTag: 'Gothic', shopCost: 120 },
  { id: 'eyepatch_left', label: 'Corsair Eyepatch', note: 'Strapped leather left eyepatch', styleTag: 'Gothic', shopCost: 170 },
  { id: 'eyepatch_right', label: 'Phantom Patch', note: 'Gold-trimmed right eyepatch', styleTag: 'Gothic', shopCost: 185 },
  { id: 'reading_perched', label: 'Low Reading Specs', note: 'Nose-perched professor glasses', styleTag: 'Formal', shopCost: 140 },
  { id: 'neon_shutter', label: 'Shutter Shades', note: 'Slatted rave tournament glasses', styleTag: 'Street', shopCost: 200 },
  { id: 'opera_mask', label: 'Masquerade Half-Mask', note: 'Ornate gold ballroom eye mask', styleTag: 'Formal', shopCost: 290 },
  { id: 'welding_specs', label: 'Alchemy Goggles', note: 'Brass dual-lens workshop goggles', styleTag: 'Street', shopCost: 175 },
  { id: 'heart_frames', label: 'Ruby Heart Glasses', note: 'Playful pink heart-shaped frames', styleTag: 'Island', shopCost: 190 },
  { id: 'night_vision', label: 'Night-Ops Optics', note: 'Twin glowing emerald tactical scopes', styleTag: 'Special', shopCost: 310 },
  { id: 'clear_safety', label: 'Clear Lab Glasses', note: 'Wide protective science specs', styleTag: 'Academy', shopCost: 95 },
  {
    id: 'unlock_ancient_monocle',
    label: 'Ancient Monocle',
    note: 'Gold-chained faculty lens',
    unlockId: 'unlock_ancient_monocle',
    styleTag: 'Special',
  },
];

/* ==================== 26 HEADWEAR / HATS (>= 25) ==================== */
export const HEADGEAR_OPTIONS: StyleOption<HeadgearId>[] = [
  { id: 'none', label: 'None', note: 'No headgear', styleTag: 'Academy' },
  { id: 'headband', label: 'Duel Headband', note: 'Crimson cloth band & plate', styleTag: 'Street' },
  { id: 'brass_goggles', label: 'Aviator Goggles', note: 'Brass & cyan lenses on brow', styleTag: 'Street' },
  { id: 'academy_cap', label: 'Academy Cap', note: 'Peaked visor cap', styleTag: 'Academy' },
  { id: 'beanie', label: 'Knit Beanie', note: 'Cozy island knit hat', styleTag: 'Island' },
  { id: 'hair_ribbon', label: 'Side Ribbon', note: 'Crisp bow accent', styleTag: 'Academy' },
  { id: 'beret_classic', label: 'Artist Beret', note: 'Slanted wool campus beret', styleTag: 'Formal', shopCost: 145 },
  { id: 'fedora_felt', label: 'Noir Fedora', note: 'Brimmed felt detective hat', styleTag: 'Formal', shopCost: 210 },
  { id: 'straw_hat', label: 'Grand Straw Hat', note: 'Sunlit ribboned island straw hat', styleTag: 'Island', shopCost: 240 },
  { id: 'bucket_hat', label: 'Harbor Bucket Hat', note: 'Relaxed stitched canvas sunhat', styleTag: 'Island', shopCost: 130 },
  { id: 'snapback_backwards', label: 'Backwards Snapback', note: 'Street cap worn visor-back', styleTag: 'Street', shopCost: 150 },
  { id: 'bandana_pirate', label: 'Tied Bandana', note: 'Full-crown knotted street bandana', styleTag: 'Street', shopCost: 120 },
  { id: 'cat_ears_band', label: 'Purr Headband', note: 'Playful twin pointed cat ears', styleTag: 'Special', shopCost: 220 },
  { id: 'witch_hat', label: 'Arcane Witch Hat', note: 'Tall pointed spellcaster brim hat', styleTag: 'Gothic', shopCost: 300 },
  { id: 'top_hat', label: 'Illusionist Top Hat', note: 'Tall silk band magic duel hat', styleTag: 'Formal', shopCost: 290 },
  { id: 'cowboy_hat', label: 'Outlaw Stetson', note: 'Curved wide-brim canyon hat', styleTag: 'Street', shopCost: 230 },
  { id: 'visor_cap', label: 'Sun Tennis Visor', note: 'Open-crown sporty court visor', styleTag: 'Athletic', shopCost: 110 },
  { id: 'headset_mic', label: 'Comms Headset', note: 'Padded cyan-lit announcer headset', styleTag: 'Athletic', shopCost: 200 },
  { id: 'flower_crown', label: 'Island Blossom Crown', note: 'Woven petals spring garland', styleTag: 'Island', shopCost: 175 },
  { id: 'halo_band', label: 'Light Spirit Halo', note: 'Floating golden angel-wing circlet', styleTag: 'Special', shopCost: 340 },
  { id: 'oni_mask_side', label: 'Festival Oni Mask', note: 'Side-tilted horned carnival mask', styleTag: 'Special', shopCost: 280 },
  { id: 'kitsune_mask_side', label: 'Kitsune Fox Mask', note: 'Painted crimson-ear shrine mask', styleTag: 'Special', shopCost: 280 },
  { id: 'knit_earflap', label: 'Winter Earflap Hat', note: 'Pom-pom mountain wool cap', styleTag: 'Island', shopCost: 165 },
  { id: 'newsboy_cap', label: 'Tweed Newsboy Cap', note: 'Eight-panel flat vintage cap', styleTag: 'Formal', shopCost: 155 },
  { id: 'duel_helm', label: 'Turbo Speed Helmet', note: 'Visored pro-circuit racing helmet', styleTag: 'Special', shopCost: 390 },
  {
    id: 'unlock_champion_crown',
    label: 'Ace Circlet',
    note: 'Golden tournament crest band',
    unlockId: 'unlock_champion_crown',
    styleTag: 'Special',
  },
];

/* ==================== 26 NECKWEAR (>= 25) ==================== */
export const NECK_OPTIONS: StyleOption<NeckAccessoryId>[] = [
  { id: 'none', label: 'None', note: 'Open collar', styleTag: 'Academy' },
  { id: 'gold_pendant', label: 'Gold Pendant', note: 'Antique triangle charm', styleTag: 'Special' },
  { id: 'red_scarf', label: 'Hero Scarf', note: 'Woven fluttering scarf', styleTag: 'Street' },
  { id: 'academy_tie', label: 'Academy Tie', note: 'Neat formal necktie', styleTag: 'Academy' },
  { id: 'choker', label: 'Rival Choker', note: 'Dark banded collar', styleTag: 'Gothic' },
  { id: 'bow_tie', label: 'Formal Bow Tie', note: 'Crisp knotted dress bow tie', styleTag: 'Formal', shopCost: 115 },
  { id: 'striped_tie', label: 'Dorm Striped Tie', note: 'Diagonal stripe prep-school tie', styleTag: 'Academy', shopCost: 120 },
  { id: 'long_scarf_cozy', label: 'Knitted Long Scarf', note: 'Tassel-ended winter wrap scarf', styleTag: 'Island', shopCost: 160 },
  { id: 'bandana_neck', label: 'Scout Neckerchief', note: 'Pointed triangular tied bandana', styleTag: 'Island', shopCost: 100 },
  { id: 'dog_tags', label: 'Duelist Dog Tags', note: 'Ball-chain twin silver tags', styleTag: 'Street', shopCost: 110 },
  { id: 'pearl_necklace', label: 'Pearl Strand', note: 'Lustrous ivory pearl collar', styleTag: 'Formal', shopCost: 220 },
  { id: 'chain_silver', label: 'Heavy Curb Chain', note: 'Thick street-style silver links', styleTag: 'Street', shopCost: 175 },
  { id: 'collar_spiked', label: 'Spiked Rocker Collar', note: 'Silver-riveted punk choker', styleTag: 'Gothic', shopCost: 165 },
  { id: 'ribbon_cravat', label: 'Academy Ribbon Tie', note: 'Wide bow uniform collar ribbon', styleTag: 'Academy', shopCost: 125 },
  { id: 'ascot_silk', label: 'Noble Silk Ascot', note: 'Layered aristocratic neck cloth', styleTag: 'Formal', shopCost: 210 },
  { id: 'whistle_lanyard', label: 'Referee Lanyard', note: 'Silver whistle on dorm ribbon', styleTag: 'Athletic', shopCost: 110 },
  { id: 'headphones_neck', label: 'Neck Headphones', note: 'Studio cans resting on collar', styleTag: 'Street', shopCost: 195 },
  { id: 'stethoscope', label: 'Infirmary Scope', note: 'Fontaine clinic medical scope', styleTag: 'Academy', shopCost: 230 },
  { id: 'feather_boa', label: 'Showman Boa', note: 'Fluffy plumed stage scarf', styleTag: 'Special', shopCost: 260 },
  { id: 'goggles_neck', label: 'Neck Aviator Goggles', note: 'Brass flight goggles hung low', styleTag: 'Street', shopCost: 180 },
  { id: 'fur_stole', label: 'Regal Fur Stole', note: 'Warm trimmed winter shoulder wrap', styleTag: 'Formal', shopCost: 290 },
  { id: 'key_chain_neck', label: 'Dorm Key Lanyard', note: 'Card-holder pass on neck strap', styleTag: 'Academy', shopCost: 95 },
  { id: 'crystal_amulet', label: 'Spirit Quartz Charm', note: 'Glowing cyan crystal pendant', styleTag: 'Special', shopCost: 250 },
  { id: 'sacred_collar', label: 'Pharaoh Collar', note: 'Broad gold-and-lapis pectoral', styleTag: 'Special', shopCost: 380 },
  { id: 'bell_choker', label: 'Golden Bell Collar', note: 'Crimson ribbon with brass bell', styleTag: 'Island', shopCost: 150 },
  {
    id: 'unlock_kaiser_scarf',
    label: 'Kaiser Stole',
    note: 'High white-and-blue mantle',
    unlockId: 'unlock_kaiser_scarf',
    styleTag: 'Special',
  },
];

/* ==================== 26 WATCHES, DUEL DISKS & WRIST GEAR (>= 25) ==================== */
export const WRIST_OPTIONS: StyleOption<WristAccessoryId>[] = [
  { id: 'academy_disk', label: 'Academy Disk', note: 'Standard silver GX Duel Disk', styleTag: 'Academy' },
  { id: 'chaos_disk', label: 'Dark Disk', note: 'Obsidian blade Duel Disk', styleTag: 'Gothic' },
  { id: 'cyber_disk', label: 'Cyber Disk', note: 'Sleek white-cyan Duel Disk', styleTag: 'Special' },
  { id: 'wristband', label: 'Sport Band', note: 'Light athletic sweatband', styleTag: 'Athletic' },
  { id: 'none', label: 'None', note: 'No wrist gear', styleTag: 'Academy' },
  { id: 'chronograph_watch', label: 'Steel Chrono Watch', note: 'Brushed steel analog wristwatch', styleTag: 'Formal', shopCost: 140 },
  { id: 'gold_luxury_watch', label: 'Gold Sovereign Watch', note: 'Gilded dress timepiece', styleTag: 'Formal', shopCost: 290 },
  { id: 'digital_retro_watch', label: 'Retro Digital Watch', note: '80s calculator-style quartz watch', styleTag: 'Street', shopCost: 110 },
  { id: 'leather_strap_watch', label: 'Classic Leather Watch', note: 'Warm brown-strap field watch', styleTag: 'Academy', shopCost: 125 },
  { id: 'smart_pda_watch', label: 'Academy PDA Watch', note: 'Holo-screen wrist communicator', styleTag: 'Athletic', shopCost: 210 },
  { id: 'pocket_watch_wrist', label: 'Chained Pocket Watch', note: 'Antique brass dial & wrist chain', styleTag: 'Formal', shopCost: 240 },
  { id: 'sport_tracker', label: 'Runner Pulse Watch', note: 'Neon-band digital lap timer', styleTag: 'Athletic', shopCost: 130 },
  { id: 'bead_bracelet', label: 'Island Shell Beads', note: 'Woven wood & turquoise wrist beads', styleTag: 'Island', shopCost: 90 },
  { id: 'charm_bracelet', label: 'Kuriboh Charm Chain', note: 'Silver chain with tiny charms', styleTag: 'Academy', shopCost: 145 },
  { id: 'spiked_cuff', label: 'Studded Leather Cuff', note: 'Wide punk wrist cuff with studs', styleTag: 'Gothic', shopCost: 150 },
  { id: 'silver_bangle', label: 'Twin Silver Bangles', note: 'Minimalist polished wrist rings', styleTag: 'Formal', shopCost: 135 },
  { id: 'friendship_bands', label: 'Braided Cord Bands', note: 'Colorful woven friendship bands', styleTag: 'Island', shopCost: 80 },
  { id: 'crimson_sweatband', label: 'Flame Terry Band', note: 'Double-wide crimson wrist guard', styleTag: 'Athletic', shopCost: 95 },
  { id: 'power_gauntlet_l', label: 'Armored Wrist Guard', note: 'Plated slate mechanical bracer', styleTag: 'Special', shopCost: 230 },
  { id: 'cyber_holo_watch', label: 'Neon Holo Timepiece', note: 'Projected cyan-bar future watch', styleTag: 'Special', shopCost: 260 },
  { id: 'brass_compass_watch', label: 'Navigator Compass', note: 'Explorer brass wrist dial', styleTag: 'Island', shopCost: 185 },
  { id: 'twin_bracelets', label: 'Leather & Gold Duo', note: 'Stacked wrap leather & gold clasp', styleTag: 'Street', shopCost: 155 },
  { id: 'rope_bracelet', label: 'Sailor Knot Cuff', note: 'Braided navy anchor cord', styleTag: 'Island', shopCost: 100 },
  { id: 'gold_cuff', label: 'Millennium Cuff', note: 'Wide engraved Egyptian gold band', styleTag: 'Special', shopCost: 310 },
  { id: 'royal_disk_emerald', label: 'Emerald Blade Disk', note: 'Jade & white tournament Duel Disk', styleTag: 'Special', shopCost: 420 },
  {
    id: 'unlock_gold_disk',
    label: 'Champion Disk',
    note: 'Solid gold pro-league blade',
    unlockId: 'unlock_gold_disk',
    styleTag: 'Special',
  },
];

/* ==================== 26 EAR & HAIR ACCESSORIES (>= 25) ==================== */
export const EAR_OPTIONS: StyleOption<EarAccessoryId>[] = [
  { id: 'none', label: 'None', note: 'No ear/hair pin', styleTag: 'Academy' },
  { id: 'gold_studs', label: 'Gold Studs', note: 'Twin pixel gold dots', styleTag: 'Formal' },
  { id: 'silver_hoops', label: 'Silver Hoops', note: 'Bright metallic rings', styleTag: 'Street' },
  { id: 'wing_clip', label: 'Wing Hairclip', note: 'Tiny Kuriboh-wing pin', styleTag: 'Academy' },
  { id: 'star_pin', label: 'Star Pin', note: 'Bright golden level-star clip', styleTag: 'Academy' },
  { id: 'pearl_drops', label: 'Pearl Drops', note: 'Dainty ivory drop earrings', styleTag: 'Formal', shopCost: 120 },
  { id: 'cross_earring', label: 'Silver Cross Drop', note: 'Gothic asymmetric drop earring', styleTag: 'Gothic', shopCost: 145 },
  { id: 'feather_drop', label: 'Spirit Feather', note: 'Teal plumed ear accessory', styleTag: 'Island', shopCost: 135 },
  { id: 'ruby_studs', label: 'Slifer Ruby Studs', note: 'Crimson faceted ear gems', styleTag: 'Academy', shopCost: 130 },
  { id: 'sapphire_drops', label: 'Obelisk Sapphires', note: 'Royal blue teardrop studs', styleTag: 'Formal', shopCost: 160 },
  { id: 'emerald_clips', label: 'Ra Emerald Clips', note: 'Jade crystal ear clasps', styleTag: 'Academy', shopCost: 150 },
  { id: 'ear_cuff_twin', label: 'Twin Ear Cuffs', note: 'Sleek silver helix bands', styleTag: 'Street', shopCost: 140 },
  { id: 'heart_pin', label: 'Ruby Heart Hairpin', note: 'Bright glossy heart hair clip', styleTag: 'Island', shopCost: 110 },
  { id: 'crescent_clip', label: 'Lunar Crescent', note: 'Gold half-moon hair ornament', styleTag: 'Gothic', shopCost: 170 },
  { id: 'flower_clip', label: 'Hibiscus Blossom', note: 'Tropical pink island ear flower', styleTag: 'Island', shopCost: 115 },
  { id: 'butterfly_pin', label: 'Morpho Hairpin', note: 'Azure butterfly wing clip', styleTag: 'Formal', shopCost: 180 },
  { id: 'lightning_stud', label: 'Bolt Earring', note: 'Sharp golden lightning bolt stud', styleTag: 'Street', shopCost: 145 },
  { id: 'card_suit_clip', label: 'Ace Spade Clip', note: 'Enamel playing-card suit pin', styleTag: 'Special', shopCost: 175 },
  { id: 'chain_ear', label: 'Linked Ear Chain', note: 'Cuff-to-lobe silver chain', styleTag: 'Gothic', shopCost: 190 },
  { id: 'gauge_ring', label: 'Obsidian Plugs', note: 'Bold dark circular ear rings', styleTag: 'Street', shopCost: 125 },
  { id: 'bell_clip', label: 'Shrine Jingle Clip', note: 'Tassel & small golden bell', styleTag: 'Island', shopCost: 165 },
  { id: 'cyber_earpiece', label: 'Comms Earpiece', note: 'Cyan-lit Duelist tech ear-pod', styleTag: 'Athletic', shopCost: 220 },
  { id: 'ribbon_clip_pair', label: 'Twin Velvet Clips', note: 'Matching mini bow hairpins', styleTag: 'Formal', shopCost: 130 },
  { id: 'skull_stud', label: 'Silver Skull Stud', note: 'Rebellious metal skull stud', styleTag: 'Gothic', shopCost: 160 },
  { id: 'flame_clip', label: 'Blaze Hair Crest', note: 'Crimson-orange ember hairpin', styleTag: 'Special', shopCost: 210 },
  { id: 'kuriboh_pin', label: 'Gold Kuriboh Pin', note: 'Collectible golden mascot clip', styleTag: 'Special', shopCost: 260 },
];

/* ==================== 26 BACK ACCESSORIES (>= 25) ==================== */
export const BACK_OPTIONS: StyleOption<BackAccessoryId>[] = [
  { id: 'none', label: 'None', note: 'Nothing worn on back', styleTag: 'Academy' },
  { id: 'backpack_academy', label: 'Academy Backpack', note: 'Canvas dorm knapsack with straps', styleTag: 'Academy' },
  { id: 'duel_case_pack', label: 'Deck Vault Case', note: 'Hard-shell silver tournament case', styleTag: 'Academy' },
  { id: 'duffel_sling', label: 'Diagonal Gym Sling', note: 'Cross-body athletic duffel bag', styleTag: 'Athletic' },
  { id: 'messenger_bag', label: 'Courier Satchel', note: 'Low-slung campus book bag', styleTag: 'Street' },
  { id: 'katana_scabbard', label: 'Samurai Scabbard', note: 'Diagonal lacquered blade sheath', styleTag: 'Special', shopCost: 340 },
  { id: 'twin_swords', label: 'Crossed Twin Blades', note: 'Dual X-slung ceremonial hilts', styleTag: 'Special', shopCost: 420 },
  { id: 'angel_wings', label: 'Seraphim Wings', note: 'White feathered duel spirit wings', styleTag: 'Special', shopCost: 480 },
  { id: 'demon_wings', label: 'Nightshade Wings', note: 'Bat-winged dark obsidian pinions', styleTag: 'Gothic', shopCost: 480 },
  { id: 'cyber_thruster', label: 'Jet Booster Pack', note: 'Twin cyan-glow D-Wheel thrusters', styleTag: 'Special', shopCost: 440 },
  { id: 'guitar_case', label: 'Hard Guitar Case', note: 'Stickered acoustic hardshell case', styleTag: 'Street', shopCost: 260 },
  { id: 'cape_flowing', label: 'Honor Flowing Cape', note: 'Full back heraldic duel cape', styleTag: 'Formal', shopCost: 320 },
  { id: 'scroll_cylinder', label: 'Bamboo Scroll Tube', note: 'Wrapped map & deck cylinder', styleTag: 'Island', shopCost: 230 },
  { id: 'skateboard_deck', label: 'Harbor Skateboard', note: 'Strapped street board on back', styleTag: 'Street', shopCost: 240 },
  { id: 'bear_plush_pack', label: 'Plush Kuriboh Pack', note: 'Fuzzy mascot backpack buddy', styleTag: 'Island', shopCost: 280 },
  { id: 'quiver_arrows', label: 'Ranger Quiver', note: 'Leather arrow quiver slung diagonally', styleTag: 'Island', shopCost: 250 },
  { id: 'ribbon_bow_big', label: 'Grand Back Ribbon', note: 'Oversized trailing formal waist bow', styleTag: 'Formal', shopCost: 210 },
  { id: 'halo_ring', label: 'Sacred Sun Wheel', note: 'Golden rotating ring behind shoulders', styleTag: 'Special', shopCost: 500 },
  { id: 'spirit_orbs', label: 'Floating Spirit Orbs', note: 'Three hovering emerald spirit spheres', styleTag: 'Special', shopCost: 460 },
  { id: 'banner_flag', label: 'Academy Pennant', note: 'Tall fluttering dorm crest standard', styleTag: 'Special', shopCost: 360 },
  { id: 'wrench_pack', label: 'Mechanic Tool Pack', note: 'Compact gear pouch with wrench', styleTag: 'Street', shopCost: 195 },
  { id: 'umbrella_slung', label: 'Slung Parasol', note: 'Tucked long-handled campus umbrella', styleTag: 'Island', shopCost: 170 },
  { id: 'tail_fox', label: 'Fluffy Spirit Tail', note: 'Plush golden-tipped fox tail', styleTag: 'Special', shopCost: 350 },
  { id: 'shield_buckler', label: 'Crested Duel Buckler', note: 'Round embossed emblem shield', styleTag: 'Special', shopCost: 330 },
  { id: 'card_wing_pack', label: 'Prism Hologram Wings', note: 'Crystalline energy wing projectors', styleTag: 'Special', shopCost: 520 },
  { id: 'jacket_draped', label: 'Shoulder-Draped Coat', note: 'Heroic cape-draped spare jacket', styleTag: 'Street', shopCost: 290 },
];

/* ==================== 16 ARM ACCESSORIES (XENOVERSE 2 DEPTH) ==================== */
export const ARM_ACCESSORIES: StyleOption<ArmAccessoryId>[] = [
  { id: 'none', label: 'None', note: 'No extra upper/forearm armor', styleTag: 'Academy' },
  { id: 'duelist_armband', label: 'Dorm Captain Armband', note: 'Crested cloth band on upper bicep', styleTag: 'Academy', defaultMaterial: 'matte' },
  { id: 'leather_bracer', label: 'Studded Leather Bracer', note: 'Buckled protective forearm guard', styleTag: 'Street', defaultMaterial: 'leather', shopCost: 120 },
  { id: 'elbow_pads', label: 'Pro Elbow Guards', note: 'Reinforced padded duel elbow caps', styleTag: 'Athletic', defaultMaterial: 'leather', shopCost: 110 },
  { id: 'spike_pauldron', label: 'Rival Shoulder Pauldron', note: 'Asymmetric spiked shoulder armor', styleTag: 'Gothic', defaultMaterial: 'metallic', shopCost: 240 },
  { id: 'forearm_sleeve', label: 'Compression Arm Sleeve', note: 'Single-arm sport shooter sleeve', styleTag: 'Athletic', defaultMaterial: 'cyber', shopCost: 105 },
  { id: 'sport_sweatband', label: 'Terry Elbow Bands', note: 'Twin striped athletic arm bands', styleTag: 'Athletic', defaultMaterial: 'knit', shopCost: 85 },
  { id: 'tape_wrap', label: 'Spiral Dojo Tape', note: 'Taped athletic forearm bandages', styleTag: 'Street', defaultMaterial: 'matte', shopCost: 95 },
  { id: 'cyber_gauntlet', label: 'Nano-Circuit Armguard', note: 'Glowing cyan forearm armor plate', styleTag: 'Special', defaultMaterial: 'cyber', shopCost: 260 },
  { id: 'captain_band', label: 'Gold Honor Chevron', note: 'Dual-bar gold rank armband', styleTag: 'Formal', defaultMaterial: 'silk', shopCost: 140 },
  { id: 'twin_bangles', label: 'Island Armlet Rings', note: 'Metallic twin upper-arm bangles', styleTag: 'Island', defaultMaterial: 'metallic', shopCost: 115 },
  { id: 'dragon_guard', label: 'Cyber-Dragon Vambrace', note: 'Finned chrome armored sleeve guard', styleTag: 'Special', defaultMaterial: 'metallic', shopCost: 310 },
  { id: 'ribbon_armband', label: 'Tied Arm Ribbon', note: 'Flowing trailing wrist/bicep ribbon', styleTag: 'Formal', defaultMaterial: 'silk', shopCost: 120 },
  { id: 'studded_arm_strap', label: 'Buckled Punk Straps', note: 'Twin riveted upper-arm straps', styleTag: 'Gothic', defaultMaterial: 'leather', shopCost: 155 },
  { id: 'arm_pouch', label: 'Spare Card Arm-Pack', note: 'Compact strapped sleeve deck pouch', styleTag: 'Street', defaultMaterial: 'denim', shopCost: 165 },
  { id: 'golden_armlet', label: 'Millennium Serpentine', note: 'Curved Egyptian golden armlet', styleTag: 'Special', defaultMaterial: 'metallic', shopCost: 340 },
];

/* ==================== 16 LEG ACCESSORIES (XENOVERSE 2 DEPTH) ==================== */
export const LEG_ACCESSORIES: StyleOption<LegAccessoryId>[] = [
  { id: 'none', label: 'None', note: 'No extra thigh, knee, or shin gear', styleTag: 'Academy' },
  { id: 'thigh_holster', label: 'Thigh Deck Holster', note: 'Strapped right-thigh duel card case', styleTag: 'Academy', defaultMaterial: 'leather', shopCost: 130 },
  { id: 'knee_pads', label: 'Tactical Knee Pads', note: 'Hardshell knee guards over bottoms', styleTag: 'Athletic', defaultMaterial: 'leather', shopCost: 115 },
  { id: 'garter_strap', label: 'Dual Thigh Straps', note: 'Buckled asymmetrical thigh ring', styleTag: 'Gothic', defaultMaterial: 'leather', shopCost: 140 },
  { id: 'shin_guards', label: 'Striker Shin Guards', note: 'Curved athletic lower-leg plates', styleTag: 'Athletic', defaultMaterial: 'metallic', shopCost: 135 },
  { id: 'leg_warmers', label: 'Cozy Ribbed Warmers', note: 'Slouched knit ankle-to-calf warmers', styleTag: 'Island', defaultMaterial: 'knit', shopCost: 110 },
  { id: 'drop_pouch', label: 'Explorer Drop-Leg Bag', note: 'Low-slung strapped field cargo pouch', styleTag: 'Street', defaultMaterial: 'denim', shopCost: 165 },
  { id: 'ankle_tape', label: 'Taped Martial Calves', note: 'Wrapped lower-leg fighter tape', styleTag: 'Athletic', defaultMaterial: 'matte', shopCost: 90 },
  { id: 'cyber_shin', label: 'Cyber Exo-Greaves', note: 'Glowing neon strip tech shin armor', styleTag: 'Special', defaultMaterial: 'cyber', shopCost: 270 },
  { id: 'chain_strap', label: 'Rival Pocket Chain', note: 'Hanging silver wallet chain on hip', styleTag: 'Street', defaultMaterial: 'metallic', shopCost: 145 },
  { id: 'high_socks', label: 'Over-Knee Socks', note: 'Striped high socks under shorts/skirts', styleTag: 'Academy', defaultMaterial: 'knit', shopCost: 95 },
  { id: 'armored_greave', label: 'Knightly Shin Plates', note: 'Riveted steel duel greave guards', styleTag: 'Special', defaultMaterial: 'metallic', shopCost: 290 },
  { id: 'bandaged_calves', label: 'Shadow Shin Wraps', note: 'Cross-laced dark shin wraps', styleTag: 'Gothic', defaultMaterial: 'matte', shopCost: 130 },
  { id: 'lace_garters', label: 'Lace Trim Garters', note: 'Trimmed gothic thigh ribbon accents', styleTag: 'Gothic', defaultMaterial: 'silk', shopCost: 155 },
  { id: 'neon_anklet', label: 'Turbo Speed Anklets', note: 'Luminous cyan-trim twin ankle bands', styleTag: 'Special', defaultMaterial: 'cyber', shopCost: 210 },
  { id: 'ribbon_socks', label: 'Ribbon-Trim Crew Socks', note: 'Banded calf socks with side bows', styleTag: 'Formal', defaultMaterial: 'silk', shopCost: 105 },
];

/* ==================== CLOTHING COLOR SWATCHES ==================== */
export const CLOTHING_SWATCHES: SwatchOption[] = [
  { id: 'slifer_red', label: 'Slifer Red', hex: '#c9232c' },
  { id: 'ra_gold', label: 'Ra Yellow', hex: '#e0a622' },
  { id: 'obelisk_blue', label: 'Obelisk Blue', hex: '#2452a8' },
  { id: 'royal_navy', label: 'Academy Navy', hex: '#1b2b4a' },
  { id: 'midnight', label: 'Charcoal Black', hex: '#222633' },
  { id: 'pearl', label: 'Pearl White', hex: '#eef2f7' },
  { id: 'cream', label: 'Warm Cream', hex: '#e8e0c8' },
  { id: 'crimson_wine', label: 'Burgundy', hex: '#7f1d32' },
  { id: 'emerald', label: 'Forest Green', hex: '#216e52' },
  { id: 'teal', label: 'Harbor Teal', hex: '#1d7a8a' },
  { id: 'sky', label: 'Sky Blue', hex: '#3b82c4' },
  { id: 'violet', label: 'Royal Violet', hex: '#5b3ca1' },
  { id: 'sunset', label: 'Sunset Amber', hex: '#d96b27' },
  { id: 'rose', label: 'Berry Rose', hex: '#c24a78' },
  { id: 'bronze', label: 'Leather Brown', hex: '#6e4526' },
  { id: 'slate', label: 'Steel Grey', hex: '#5a677d' },
];

/* ==================== 30 FULL & THEMED OUTFIT PRESETS ==================== */
export type OutfitCategoryTag = 'Academy' | 'Casual' | 'Duelist' | 'Full';

export interface UniformPreset {
  id: string;
  label: string;
  dorm: 'Slifer Red' | 'Ra Yellow' | 'Obelisk Blue' | 'Special';
  outfitCategory?: OutfitCategoryTag;
  rarity?: EquipmentRarity;
  note: string;
  unlockId?: string;
  shopCost?: number;
  patch: Partial<CharacterAppearance>;
}

export function getPresetCategory(preset: UniformPreset): OutfitCategoryTag {
  if (preset.outfitCategory) return preset.outfitCategory;
  if (preset.dorm !== 'Special') return 'Academy';
  if (
    preset.id.includes('tourist') ||
    preset.id.includes('skater') ||
    preset.id.includes('autumn') ||
    preset.id.includes('frost')
  ) {
    return 'Casual';
  }
  if (
    preset.id.includes('biker') ||
    preset.id.includes('racer') ||
    preset.id.includes('unlock_')
  ) {
    return 'Duelist';
  }
  return 'Full';
}

export const UNIFORM_PRESETS: UniformPreset[] = [
  // Slifer Red (5)
  {
    id: 'slifer_classic',
    label: 'Slifer Classic',
    dorm: 'Slifer Red',
    note: 'Iconic red jacket & white trousers',
    patch: {
      topStyle: 'slifer_jacket', jacketStyle: 'none', topColor: '#c9232c', topTrimColor: '#1d2230', shirtColor: '#222633',
      bottomStyle: 'straight_pants', bottomColor: '#e2e8f0', shoeStyle: 'academy_sneakers', shoeColor: '#b81d26',
      beltStyle: 'deck_holster', beltColor: '#222633', diskAccentColor: '#e11d48',
    },
  },
  {
    id: 'slifer_summer',
    label: 'Slifer Summer',
    dorm: 'Slifer Red',
    note: 'Sleeveless red vest & island shorts',
    patch: {
      topStyle: 'sleeveless_jacket', jacketStyle: 'none', topColor: '#c9232c', topTrimColor: '#f8fafc', shirtColor: '#222633',
      bottomStyle: 'academy_shorts', bottomColor: '#cbd5e1', shoeStyle: 'stripe_runners', shoeColor: '#c9232c',
      beltStyle: 'standard', beltColor: '#1e293b', diskAccentColor: '#ef4444',
    },
  },
  {
    id: 'slifer_skirt',
    label: 'Slifer Girls Cut',
    dorm: 'Slifer Red',
    note: 'Cropped red bolero & pleated skirt',
    patch: {
      topStyle: 'cropped_jacket', jacketStyle: 'none', topColor: '#c9232c', topTrimColor: '#f8fafc', shirtColor: '#f8fafc',
      bottomStyle: 'pleated_skirt', bottomColor: '#222633', shoeStyle: 'tall_boots', shoeColor: '#a81c24',
      beltStyle: 'gold_crest', beltColor: '#222633', diskAccentColor: '#f43f5e',
    },
  },
  {
    id: 'slifer_trench',
    label: 'Slifer Ace Coat',
    dorm: 'Slifer Red',
    note: 'Flowing crimson long coat',
    patch: {
      topStyle: 'long_trench', jacketStyle: 'none', topColor: '#b31f28', topTrimColor: '#222633', shirtColor: '#1a1e29',
      bottomStyle: 'tapered_slacks', bottomColor: '#e2e8f0', shoeStyle: 'combat_boots', shoeColor: '#1e222e',
      beltStyle: 'double_buckle', beltColor: '#1e222e', diskAccentColor: '#ef4444',
    },
  },
  {
    id: 'slifer_varsity',
    label: 'Slifer Varsity Street',
    dorm: 'Slifer Red',
    note: 'Crimson letterman jacket & denim jeans',
    shopCost: 220,
    patch: {
      topStyle: 'graphic_tee', jacketStyle: 'varsity_jacket', jacketColor: '#c9232c', topColor: '#f8fafc', topTrimColor: '#facc15', shirtColor: '#f8fafc',
      bottomStyle: 'cuffed_jeans', bottomColor: '#1e3a5f', shoeStyle: 'high_tops', shoeColor: '#c9232c',
      beltStyle: 'chain_belt', beltColor: '#1e293b', diskAccentColor: '#ef4444',
    },
  },
  // Ra Yellow (5)
  {
    id: 'ra_classic',
    label: 'Ra Classic',
    dorm: 'Ra Yellow',
    note: 'Gold blazer & dark charcoal pants',
    patch: {
      topStyle: 'ra_blazer', jacketStyle: 'none', topColor: '#e0a622', topTrimColor: '#1d2230', shirtColor: '#222633',
      bottomStyle: 'straight_pants', bottomColor: '#262d3d', shoeStyle: 'loafers', shoeColor: '#5c3d16',
      beltStyle: 'standard', beltColor: '#1d2230', diskAccentColor: '#eab308',
    },
  },
  {
    id: 'ra_scholar',
    label: 'Ra Knit Vest',
    dorm: 'Ra Yellow',
    note: 'Smart amber vest & crisp white shirt',
    patch: {
      topStyle: 'academy_vest', jacketStyle: 'none', topColor: '#d99b1c', topTrimColor: '#222633', shirtColor: '#f8fafc',
      bottomStyle: 'tapered_slacks', bottomColor: '#1e2536', shoeStyle: 'loafers', shoeColor: '#2b241d',
      beltStyle: 'gold_crest', beltColor: '#3b2c1a', diskAccentColor: '#facc15',
    },
  },
  {
    id: 'ra_capelet',
    label: 'Ra Honors Cape',
    dorm: 'Ra Yellow',
    note: 'Gold-trimmed scholar capelet blazer',
    patch: {
      topStyle: 'capelet_blazer', jacketStyle: 'none', topColor: '#d99e20', topTrimColor: '#f8fafc', shirtColor: '#222633',
      bottomStyle: 'pleated_skirt', bottomColor: '#262d3d', shoeStyle: 'ankle_boots', shoeColor: '#6e4911',
      beltStyle: 'cloth_sash', beltColor: '#a36e0d', diskAccentColor: '#eab308',
    },
  },
  {
    id: 'ra_street',
    label: 'Ra Casual Bomber',
    dorm: 'Ra Yellow',
    note: 'Relaxed gold jacket & cargo pants',
    patch: {
      topStyle: 'street_jacket', jacketStyle: 'none', topColor: '#e3ad29', topTrimColor: '#1e293b', shirtColor: '#f1f5f9',
      bottomStyle: 'cargo_pants', bottomColor: '#334155', shoeStyle: 'high_tops', shoeColor: '#c28b15',
      beltStyle: 'deck_holster', beltColor: '#1e293b', diskAccentColor: '#f59e0b',
    },
  },
  {
    id: 'ra_alchemist',
    label: 'Ra Alchemy Lab',
    dorm: 'Ra Yellow',
    note: 'Faculty white coat over amber vest',
    shopCost: 260,
    patch: {
      topStyle: 'academy_vest', jacketStyle: 'lab_coat', jacketColor: '#eef2f7', topColor: '#e0a622', topTrimColor: '#1e293b', shirtColor: '#ffffff',
      bottomStyle: 'pleated_slacks', bottomColor: '#27344d', shoeStyle: 'dress_oxfords', shoeColor: '#4a3219',
      beltStyle: 'utility_pouch', beltColor: '#3b2c1a', diskAccentColor: '#eab308',
    },
  },
  // Obelisk Blue (5)
  {
    id: 'obelisk_classic',
    label: 'Obelisk Classic',
    dorm: 'Obelisk Blue',
    note: 'Royal blue coat & silver-white trim',
    patch: {
      topStyle: 'obelisk_coat', jacketStyle: 'none', topColor: '#2452a8', topTrimColor: '#f1f5f9', shirtColor: '#f8fafc',
      bottomStyle: 'tapered_slacks', bottomColor: '#1b2742', shoeStyle: 'buckle_boots', shoeColor: '#1b3873',
      beltStyle: 'gold_crest', beltColor: '#1b2742', diskAccentColor: '#38bdf8',
    },
  },
  {
    id: 'obelisk_girls',
    label: 'Obelisk White',
    dorm: 'Obelisk Blue',
    note: 'Alexis-style blue & pearl white cut',
    patch: {
      topStyle: 'cropped_jacket', jacketStyle: 'none', topColor: '#2452a8', topTrimColor: '#ffffff', shirtColor: '#ffffff',
      bottomStyle: 'pleated_skirt', bottomColor: '#f1f5f9', shoeStyle: 'tall_boots', shoeColor: '#2452a8',
      beltStyle: 'standard', beltColor: '#1e3a8a', diskAccentColor: '#60a5fa',
    },
  },
  {
    id: 'obelisk_kaiser',
    label: 'Obelisk Kaiser',
    dorm: 'Obelisk Blue',
    note: 'Zane-inspired long high-collar coat',
    patch: {
      topStyle: 'long_trench', jacketStyle: 'none', topColor: '#1b3f8a', topTrimColor: '#e2e8f0', shirtColor: '#141c2e',
      bottomStyle: 'striped_trousers', bottomColor: '#141c2e', shoeStyle: 'metal_toe', shoeColor: '#181e2c',
      beltStyle: 'double_buckle', beltColor: '#e2e8f0', diskAccentColor: '#38bdf8',
    },
  },
  {
    id: 'north_academy',
    label: 'North Academy',
    dorm: 'Obelisk Blue',
    note: 'Chazz-style sleek black rival coat',
    patch: {
      topStyle: 'long_trench', jacketStyle: 'none', topColor: '#202430', topTrimColor: '#9e1c34', shirtColor: '#7f1d32',
      bottomStyle: 'tapered_slacks', bottomColor: '#171a24', shoeStyle: 'metal_toe', shoeColor: '#171a24',
      beltStyle: 'chain_belt', beltColor: '#202430', diskAccentColor: '#ef4444',
    },
  },
  {
    id: 'obelisk_commander',
    label: 'Obelisk Honor Admiral',
    dorm: 'Obelisk Blue',
    note: 'Double-breasted gold-epaulet coat',
    shopCost: 340,
    patch: {
      topStyle: 'dress_shirt', jacketStyle: 'double_breasted', jacketColor: '#1b3f8a', topColor: '#1b3f8a', topTrimColor: '#facc15', shirtColor: '#f8fafc',
      bottomStyle: 'formal_tux_pants', bottomColor: '#0f172a', shoeStyle: 'buckle_boots', shoeColor: '#1e293b',
      beltStyle: 'royal_girdle', beltColor: '#facc15', diskAccentColor: '#38bdf8',
    },
  },
  // Special & Boutique Full-Body Sets (11)
  {
    id: 'harbor_tourist',
    label: 'Harbor Sun & Surf',
    dorm: 'Special',
    note: 'Breezy open island shirt, board shorts & sandals',
    shopCost: 180,
    patch: {
      topStyle: 'open_collar', jacketStyle: 'none', topColor: '#1d7a8a', topTrimColor: '#fde047', shirtColor: '#eef2f7',
      bottomStyle: 'board_shorts', bottomColor: '#d96b27', shoeStyle: 'sandals', shoeColor: '#6e4526',
      beltStyle: 'rope_cord', beltColor: '#e8e0c8', diskAccentColor: '#38bdf8',
    },
  },
  {
    id: 'shadow_biker',
    label: 'Midnight Moto Duelist',
    dorm: 'Special',
    note: 'Leather biker jacket, ripped denim & steel boots',
    shopCost: 310,
    patch: {
      topStyle: 'turtleneck', jacketStyle: 'leather_biker', jacketColor: '#1e2230', topColor: '#7f1d32', topTrimColor: '#cbd5e1', shirtColor: '#111827',
      bottomStyle: 'ripped_jeans', bottomColor: '#1e293b', shoeStyle: 'metal_toe', shoeColor: '#0f172a',
      beltStyle: 'studded_leather', beltColor: '#111827', diskAccentColor: '#a855f7',
    },
  },
  {
    id: 'shrine_traditional',
    label: 'Spirit Shrine Hakama',
    dorm: 'Special',
    note: 'Traditional happi top, haori robe & hakama trousers',
    shopCost: 360,
    patch: {
      topStyle: 'kimono_top', jacketStyle: 'haori_coat', jacketColor: '#216e52', topColor: '#e8e0c8', topTrimColor: '#eab308', shirtColor: '#f8fafc',
      bottomStyle: 'hakama_pants', bottomColor: '#1b2b4a', shoeStyle: 'tabi_boots', shoeColor: '#222633',
      beltStyle: 'obi_sash', beltColor: '#d96b27', diskAccentColor: '#22c55e',
    },
  },
  {
    id: 'camula_nocturne',
    label: 'Nocturne Velvet Aristocrat',
    dorm: 'Special',
    note: 'Gothic swallowtail coat & dark castle attire',
    shopCost: 450,
    patch: {
      topStyle: 'corset_top', jacketStyle: 'gothic_tailcoat', jacketColor: '#2b133d', topColor: '#7f1d32', topTrimColor: '#e2e8f0', shirtColor: '#1e1b2e',
      bottomStyle: 'layered_skirt', bottomColor: '#171224', shoeStyle: 'platform_boots', shoeColor: '#111827',
      beltStyle: 'ring_harness', beltColor: '#3b1c54', diskAccentColor: '#c084fc',
    },
  },
  {
    id: 'turbo_racer',
    label: 'Neo-Domino Turbo Rider',
    dorm: 'Special',
    note: 'Sleek windbreaker jumpsuit & aero speed boots',
    shopCost: 390,
    patch: {
      topStyle: 'jersey_top', jacketStyle: 'track_zip', jacketColor: '#d96b27', topColor: '#1d4ed8', topTrimColor: '#38bdf8', shirtColor: '#0f172a',
      bottomStyle: 'duel_tights', bottomColor: '#1e293b', shoeStyle: 'racing_shoes', shoeColor: '#ef4444',
      beltStyle: 'cyber_strap', beltColor: '#38bdf8', diskAccentColor: '#facc15',
    },
  },
  {
    id: 'volcano_ranger',
    label: 'Volcano Expedition Gear',
    dorm: 'Special',
    note: 'Tactical rig vest, field BDU & trail boots',
    shopCost: 320,
    patch: {
      topStyle: 'henley_shirt', jacketStyle: 'tactical_vest', jacketColor: '#5a677d', topColor: '#6e4526', topTrimColor: '#f59e0b', shirtColor: '#222633',
      bottomStyle: 'utility_bdu', bottomColor: '#334155', shoeStyle: 'hiking_boots', shoeColor: '#6e4526',
      beltStyle: 'tactical_rig', beltColor: '#222633', diskAccentColor: '#f97316',
    },
  },
  {
    id: 'autumn_campus',
    label: 'Autumn Scholar Knit',
    dorm: 'Special',
    note: 'Cozy cardigan, tartan tie & pressed chinos',
    shopCost: 230,
    patch: {
      topStyle: 'dress_shirt', jacketStyle: 'cardigan_knit', jacketColor: '#7f1d32', topColor: '#e8e0c8', topTrimColor: '#d96b27', shirtColor: '#ffffff',
      bottomStyle: 'chinos', bottomColor: '#b58d53', shoeStyle: 'wingtips', shoeColor: '#5c3d16',
      beltStyle: 'suspender_clips', beltColor: '#4a3219', diskAccentColor: '#eab308',
    },
  },
  {
    id: 'street_skater',
    label: 'Harbor Street Skater',
    dorm: 'Special',
    note: 'Flannel overshirt, cargo pants & padded kicks',
    shopCost: 240,
    patch: {
      topStyle: 'flannel_shirt', jacketStyle: 'cropped_hoodie', jacketColor: '#5b3ca1', topColor: '#c9232c', topTrimColor: '#eef2f7', shirtColor: '#222633',
      bottomStyle: 'parachute_pants', bottomColor: '#27344d', shoeStyle: 'skate_shoes', shoeColor: '#38bdf8',
      beltStyle: 'twin_satchel', beltColor: '#1e293b', diskAccentColor: '#a855f7',
    },
  },
  {
    id: 'frost_winter_parka',
    label: 'Northern Frost Parka',
    dorm: 'Special',
    note: 'Fur-trimmed parka coat & winter snow boots',
    shopCost: 350,
    patch: {
      topStyle: 'striped_sweater', jacketStyle: 'fur_collar_coat', jacketColor: '#1d7a8a', topColor: '#eef2f7', topTrimColor: '#f8fafc', shirtColor: '#e2e8f0',
      bottomStyle: 'joggers', bottomColor: '#1e293b', shoeStyle: 'fur_boots', shoeColor: '#6e4526',
      beltStyle: 'braided_hide', beltColor: '#5c3d16', diskAccentColor: '#7dd3fc',
    },
  },
  {
    id: 'unlock_sacred_regalia',
    label: 'Sacred Regalia',
    dorm: 'Special',
    note: 'Ceremonial gold-trimmed grand mantle',
    unlockId: 'unlock_sacred_mantle',
    patch: {
      topStyle: 'unlock_sacred_mantle', jacketStyle: 'none', topColor: '#1e2b58', topTrimColor: '#facc15', shirtColor: '#f8fafc',
      bottomStyle: 'striped_trousers', bottomColor: '#161f3d', shoeStyle: 'buckle_boots', shoeColor: '#a67a12',
      beltStyle: 'gold_crest', beltColor: '#e8b931', diskAccentColor: '#facc15',
    },
  },
  {
    id: 'unlock_kc_pro',
    label: 'KC Pro Champion',
    dorm: 'Special',
    outfitCategory: 'Duelist',
    rarity: 'Ultra Rare',
    note: 'KaibaCorp white & burgundy pro coat',
    unlockId: 'unlock_pro_coat',
    patch: {
      topStyle: 'unlock_pro_coat', jacketStyle: 'none', topColor: '#e8edf5', topTrimColor: '#8c172d', shirtColor: '#1a1d26',
      bottomStyle: 'tapered_slacks', bottomColor: '#1f2430', shoeStyle: 'metal_toe', shoeColor: '#2b3140',
      beltStyle: 'double_buckle', beltColor: '#8c172d', diskAccentColor: '#38bdf8',
    },
  },
  // Extra Casual, Duelist & Full Sets (4)
  {
    id: 'casual_pier_hoodie',
    label: 'Harbor Pier Casual',
    dorm: 'Special',
    outfitCategory: 'Casual',
    rarity: 'Uncommon',
    note: 'Relaxed street hoodie, denim shorts & canvas kicks',
    shopCost: 175,
    patch: {
      undershirtStyle: 'striped_sailor_tee', undershirtColor: '#f8fafc',
      topStyle: 'hoodie', jacketStyle: 'none', topColor: '#1d7a8a', topTrimColor: '#f8fafc', shirtColor: '#f8fafc',
      bottomStyle: 'denim_shorts', bottomColor: '#274c77', shoeStyle: 'canvas_chucks', shoeColor: '#1e293b',
      beltStyle: 'rope_cord', beltColor: '#cbd5e1', diskAccentColor: '#38bdf8',
    },
  },
  {
    id: 'casual_weekend_polo',
    label: 'Campus Weekend Lounge',
    dorm: 'Special',
    outfitCategory: 'Casual',
    rarity: 'Common',
    note: 'Striped polo tee, chino shorts & cozy leg warmers',
    shopCost: 160,
    patch: {
      undershirtStyle: 'crew_tee', undershirtColor: '#ffffff',
      topStyle: 'polo_shirt', jacketStyle: 'cardigan_knit', jacketColor: '#216e52', topColor: '#f8fafc', topTrimColor: '#216e52', shirtColor: '#ffffff',
      bottomStyle: 'chino_shorts', bottomColor: '#c2a06b', shoeStyle: 'slip_ons', shoeColor: '#5c3d16',
      beltStyle: 'braided_hide', beltColor: '#6e4526', diskAccentColor: '#22c55e',
    },
  },
  {
    id: 'duelist_underground_ace',
    label: 'Underground Duel Ace',
    dorm: 'Special',
    outfitCategory: 'Duelist',
    rarity: 'Super Rare',
    note: 'Armored tournament tunic, thigh card holster & cyber greaves',
    shopCost: 390,
    patch: {
      undershirtStyle: 'compression_mesh', undershirtColor: '#0f172a',
      topStyle: 'duel_tunic', jacketStyle: 'moto_vest', jacketColor: '#18181b', topColor: '#7f1d32', topTrimColor: '#facc15', shirtColor: '#0f172a',
      bottomStyle: 'combat_fatigues', bottomColor: '#1e293b', shoeStyle: 'cyber_greaves', shoeColor: '#0f172a',
      beltStyle: 'card_clip_belt', beltColor: '#facc15', diskAccentColor: '#ef4444',
    },
  },
  {
    id: 'full_grand_ceremonial',
    label: 'Grand Sovereign Full Regalia',
    dorm: 'Special',
    outfitCategory: 'Full',
    rarity: 'Super Rare',
    note: 'Complete royal cape, formal tunic & gilded duel boots',
    shopCost: 480,
    patch: {
      undershirtStyle: 'high_collar', undershirtColor: '#f8fafc',
      topStyle: 'capelet_blazer', jacketStyle: 'champion_mantle', jacketColor: '#1b2b4a', topColor: '#2452a8', topTrimColor: '#facc15', shirtColor: '#f8fafc',
      bottomStyle: 'formal_tux_pants', bottomColor: '#0f172a', shoeStyle: 'buckle_boots', shoeColor: '#1e293b',
      beltStyle: 'royal_girdle', beltColor: '#facc15', diskAccentColor: '#facc15',
    },
  },
];

/* ==================== PROGRESSION COSMETIC UNLOCKS ==================== */
export const COSMETIC_UNLOCKS: CosmeticUnlockDef[] = [
  {
    id: 'unlock_crimson_flare',
    label: 'Dragon Flare Hair',
    category: 'Front Hair',
    requirementText: 'Meet Jaden Yuki at Southern Harbor',
    isUnlocked: (save) => Boolean(save?.flags.met_jaden),
  },
  {
    id: 'unlock_kaiser_scarf',
    label: 'Kaiser Stole',
    category: 'Neck Accessory',
    requirementText: 'Speak with Zane Truesdale on the Harbor cliff',
    isUnlocked: (save) => Boolean(save?.flags.met_zane),
  },
  {
    id: 'unlock_ancient_monocle',
    label: 'Ancient Monocle',
    category: 'Eyewear',
    requirementText: 'Check in with Dr. Crowler inside the Main Hall',
    isUnlocked: (save) => Boolean(save?.flags.checked_in_crowler),
  },
  {
    id: 'unlock_cyber_visor_mark',
    label: 'Cyber Circuit Mark',
    category: 'Face Detail',
    requirementText: 'Reach 4+ Reputation',
    isUnlocked: (save) => (save?.player.reputation ?? 0) >= 4,
  },
  {
    id: 'unlock_shadow_crest',
    label: 'Shadow Crest Mark',
    category: 'Face Detail',
    requirementText: 'Meet rival Kaito Vance and Chazz Princeton',
    isUnlocked: (save) => Boolean(save?.flags.met_kaito && save?.flags.met_chazz),
  },
  {
    id: 'unlock_gold_disk',
    label: 'Champion Gold Disk',
    category: 'Duel Disk',
    requirementText: 'Reach 8+ Reputation',
    isUnlocked: (save) => (save?.player.reputation ?? 0) >= 8,
  },
  {
    id: 'unlock_sacred_mantle',
    label: 'Sacred Mantle Coat',
    category: 'Top / Uniform',
    requirementText: 'Discover at least 5 Duel Academy zones',
    isUnlocked: (save) => (save?.visitedMaps.length ?? 0) >= 5,
  },
  {
    id: 'unlock_pro_coat',
    label: 'KC Pro Champion Coat',
    category: 'Top / Uniform',
    requirementText: 'Talk to at least 6 characters on campus',
    isUnlocked: (save) => (save?.talkedToNpcs.length ?? 0) >= 6,
  },
  {
    id: 'unlock_pharaoh_spikes',
    label: 'Star Spikes Hair',
    category: 'Front Hair',
    requirementText: 'Reach 10+ Reputation',
    isUnlocked: (save) => (save?.player.reputation ?? 0) >= 10,
  },
  {
    id: 'unlock_champion_crown',
    label: 'Ace Circlet',
    category: 'Headgear',
    requirementText: 'Talk to at least 8 characters on campus',
    isUnlocked: (save) => (save?.talkedToNpcs.length ?? 0) >= 8,
  },
];

export function clothingItemKey(category: string, id: string): string {
  return `${category}:${id}`;
}

export function isCosmeticUnlocked(
  unlockId: string | undefined,
  save: SaveData | null,
  extraCosmetics?: string[]
): boolean {
  if (!unlockId) return true;
  const hasMatch = (list?: string[]) =>
    Boolean(list?.some((k) => k === unlockId || k.endsWith(`:${unlockId}`)));
  if (hasMatch(save?.ownedClothing) || hasMatch(extraCosmetics)) {
    return true;
  }
  const def = COSMETIC_UNLOCKS.find((u) => u.id === unlockId);
  if (!def) return true;
  return def.isUnlocked(save);
}

export function isClothingAvailable(
  category: string,
  opt: { id: string; unlockId?: string; shopCost?: number },
  save: SaveData | null,
  extraCosmetics?: string[]
): boolean {
  if (opt.unlockId && !isCosmeticUnlocked(opt.unlockId, save, extraCosmetics)) return false;
  if (opt.shopCost && opt.shopCost > 0) {
    const key = clothingItemKey(category, opt.id);
    return Boolean(
      save?.ownedClothing?.includes(key) || extraCosmetics?.includes(key)
    );
  }
  return true;
}

/* ==================== DEFAULT & NORMALIZER (V1/V2 SAVE MIGRATION) ==================== */
export const DEFAULT_APPEARANCE: CharacterAppearance = {
  gender: 'male',
  height: 'average',
  build: 'standard',
  skinTone: '#f7c99b',
  faceShape: 'standard',
  eyeStyle: 'hero',
  eyeColor: '#6e3a18',
  eyebrowStyle: 'classic',
  faceDetail: 'none',
  defaultExpression: 'neutral',

  frontHair: 'kuriboh_spiky',
  backHair: 'layered_short',
  hairColor: '#7f4d28',
  hairHighlightColor: '#3b281c',
  hairHighlightPattern: 'underlayer',

  undershirtStyle: 'crew_tee',
  undershirtColor: '#222633',

  topStyle: 'slifer_jacket',
  topColor: '#c9232c',
  topTrimColor: '#1d2230',
  shirtColor: '#222633',

  jacketStyle: 'none',
  jacketColor: '#222633',

  bottomStyle: 'straight_pants',
  bottomColor: '#e2e8f0',

  shoeStyle: 'academy_sneakers',
  shoeColor: '#a81c24',

  gloveStyle: 'none',
  gloveColor: '#222633',

  beltStyle: 'deck_holster',
  beltColor: '#1e2430',

  diskAccentColor: '#e11d48',
  accessories: {
    eyewear: 'none',
    headgear: 'none',
    neck: 'none',
    wrist: 'academy_disk',
    ear: 'none',
    back: 'none',
    arm: 'none',
    leg: 'none',
  },
  pieceColors: {},
  pieceMaterials: {},
};

function legacyOutfitColors(outfit: OutfitId | undefined, gender: 'male' | 'female'): Partial<CharacterAppearance> {
  switch (outfit) {
    case 'ra_yellow':
      return {
        topStyle: 'ra_blazer', topColor: '#e0a622', topTrimColor: '#1d2230', shirtColor: '#232836',
        bottomStyle: gender === 'female' ? 'pleated_skirt' : 'straight_pants', bottomColor: '#283042',
        shoeStyle: 'loafers', shoeColor: '#6e4911', diskAccentColor: '#eab308',
      };
    case 'obelisk_blue':
      return {
        topStyle: 'obelisk_coat', topColor: '#2452a8', topTrimColor: '#f1f5f9', shirtColor: '#f8fafc',
        bottomStyle: gender === 'female' ? 'pleated_skirt' : 'tapered_slacks',
        bottomColor: gender === 'female' ? '#f1f5f9' : '#1b2742',
        shoeStyle: 'buckle_boots', shoeColor: '#1d3b78', diskAccentColor: '#38bdf8',
      };
    case 'dark_trench':
      return {
        topStyle: 'long_trench', topColor: '#252936', topTrimColor: '#9e1c34', shirtColor: '#8c172d',
        bottomStyle: 'tapered_slacks', bottomColor: '#1a1d26',
        shoeStyle: 'metal_toe', shoeColor: '#1c1f29', diskAccentColor: '#ef4444',
      };
    case 'applicant_casual':
      return {
        topStyle: 'street_jacket', topColor: '#33658a', topTrimColor: '#f4d35e', shirtColor: '#f1f5f9',
        bottomStyle: gender === 'female' ? 'pleated_skirt' : 'straight_pants', bottomColor: '#2b3345',
        shoeStyle: 'academy_sneakers', shoeColor: '#475569', diskAccentColor: '#60a5fa',
      };
    case 'slifer_red':
    default:
      return {
        topStyle: 'slifer_jacket', topColor: '#c9232c', topTrimColor: '#1d2230', shirtColor: '#222633',
        bottomStyle: gender === 'female' ? 'pleated_skirt' : 'straight_pants', bottomColor: '#dfe5ed',
        shoeStyle: 'academy_sneakers', shoeColor: '#a81c24', diskAccentColor: '#e11d48',
      };
  }
}

/**
 * Seamlessly upgrades legacy Stage 1/2 appearances & compact NPC overrides
 * into a complete v3 CharacterAppearance without losing any choice.
 */
export function normalizeAppearance(
  raw: Partial<CharacterAppearance> | undefined
): CharacterAppearance {
  if (!raw) return { ...DEFAULT_APPEARANCE, accessories: { ...DEFAULT_APPEARANCE.accessories } };
  const gender = raw.gender ?? 'male';

  // Legacy hairstyle mapping
  let frontHair: FrontHairId = raw.frontHair ?? 'kuriboh_spiky';
  let backHair: BackHairId = raw.backHair ?? 'cropped';
  if (!raw.frontHair && raw.hairStyle) {
    if (raw.hairStyle === 'kuriboh_spiky') { frontHair = 'kuriboh_spiky'; backHair = 'layered_short'; }
    else if (raw.hairStyle === 'swept_rival') { frontHair = 'swept_rival'; backHair = 'layered_short'; }
    else if (raw.hairStyle === 'academy_classic') { frontHair = 'academy_classic'; backHair = 'cropped'; }
    else if (raw.hairStyle === 'long_flowing') { frontHair = 'side_sweep'; backHair = 'long_straight'; }
    else if (raw.hairStyle === 'twin_bob') { frontHair = 'hime_cut'; backHair = 'bob'; }
    else if (raw.hairStyle === 'wild_layered') { frontHair = 'wild_layered'; backHair = 'spiky_mane'; }
  }

  // Legacy outfit mapping (only if new topColor/topStyle omitted)
  const outfitPatch = !raw.topStyle ? legacyOutfitColors(raw.outfit, gender) : {};

  // Legacy single accessory mapping
  const acc = raw.accessories
    ? {
        eyewear: raw.accessories.eyewear ?? 'none',
        headgear: raw.accessories.headgear ?? 'none',
        neck: raw.accessories.neck ?? 'none',
        wrist: raw.accessories.wrist ?? 'none',
        ear: raw.accessories.ear ?? 'none',
        back: raw.accessories.back ?? 'none',
        arm: raw.accessories.arm ?? 'none',
        leg: raw.accessories.leg ?? 'none',
      }
    : {
        eyewear: raw.accessory === 'glasses' ? ('scholar_glasses' as const) : ('none' as const),
        headgear:
          raw.accessory === 'headband'
            ? ('headband' as const)
            : raw.accessory === 'goggles'
              ? ('brass_goggles' as const)
              : ('none' as const),
        neck: raw.accessory === 'pendant' ? ('gold_pendant' as const) : ('none' as const),
        wrist: raw.accessory === 'duel_disk' ? ('academy_disk' as const) : ('none' as const),
        ear: 'none' as const,
        back: 'none' as const,
        arm: 'none' as const,
        leg: 'none' as const,
      };

  // Canonical GX NPC color accents
  const v = raw.npcVariant;
  let npcPatch: Partial<CharacterAppearance> = {};
  if (v === 'jaden') {
    npcPatch = {
      hairHighlightColor: '#3b281c',
      hairHighlightPattern: 'underlayer',
      eyeStyle: 'hero',
      eyebrowStyle: 'bold',
    };
  } else if (v === 'crowler') {
    npcPatch = {
      topStyle: 'capelet_blazer',
      topColor: '#274c9c',
      topTrimColor: '#f2c14e',
      shirtColor: '#f8fafc',
      bottomColor: '#1c2541',
      shoeColor: '#6e283b',
      backHair: 'twin_curls',
      frontHair: 'fluffy_curls',
      eyeStyle: 'narrow',
      eyebrowStyle: 'arched',
    };
  } else if (v === 'dorothy') {
    npcPatch = {
      topStyle: 'open_collar',
      topColor: '#d97736',
      topTrimColor: '#fef3c7',
      shirtColor: '#fff7ed',
      bottomStyle: 'long_skirt',
      bottomColor: '#3f5a47',
      shoeColor: '#5c3a21',
      eyeStyle: 'curved',
      faceDetail: 'blush',
    };
  } else if (v === 'officer') {
    npcPatch = {
      topStyle: 'obelisk_coat',
      topColor: '#243b55',
      topTrimColor: '#eab308',
      shirtColor: '#e2e8f0',
      bottomColor: '#1e293b',
      shoeColor: '#18181b',
    };
    acc.headgear = 'academy_cap';
  } else if (v === 'zane') {
    npcPatch = {
      topStyle: 'long_trench',
      height: 'tall',
      eyeStyle: 'stoic',
      eyebrowStyle: 'sharp',
      faceShape: 'sharp_rival',
    };
  } else if (v === 'chazz') {
    npcPatch = {
      topStyle: 'long_trench',
      topColor: '#1e2230',
      topTrimColor: '#2452a8',
      eyeStyle: 'rival',
      eyebrowStyle: 'sharp',
      faceShape: 'sharp_rival',
    };
  } else if (v === 'alexis') {
    npcPatch = {
      topStyle: 'cropped_jacket',
      bottomStyle: 'pleated_skirt',
      bottomColor: '#f1f5f9',
      backHair: 'shoulder_waves',
      eyeStyle: 'almond',
      eyebrowStyle: 'arched',
    };
  } else if (v === 'syrus') {
    npcPatch = {
      height: 'short',
      eyeStyle: 'round',
      eyebrowStyle: 'gentle',
    };
    acc.eyewear = 'round_specs';
  } else if (v === 'kaito') {
    npcPatch = {
      eyeStyle: 'fierce',
      eyebrowStyle: 'notched',
      faceShape: 'sharp_rival',
      hairHighlightColor: '#3b82c4',
      hairHighlightPattern: 'streak',
    };
  } else if (v === 'banner') {
    npcPatch = {
      topStyle: 'open_collar',
      topColor: '#9c3a2b',
      topTrimColor: '#f3e7c9',
      shirtColor: '#f8fafc',
      bottomColor: '#3e2d28',
      eyeStyle: 'curved',
      eyebrowStyle: 'gentle',
    };
    acc.eyewear = 'round_specs';
  } else if (v === 'sheppard') {
    npcPatch = {
      topStyle: 'long_trench',
      topColor: '#1f365c',
      topTrimColor: '#e8b931',
      shirtColor: '#f8fafc',
      bottomColor: '#141e33',
      height: 'tall',
      eyeStyle: 'stoic',
      eyebrowStyle: 'bold',
    };
  } else if (v === 'fontaine') {
    npcPatch = {
      topStyle: 'academy_vest',
      topColor: '#0f766e',
      topTrimColor: '#fef08a',
      shirtColor: '#f8fafc',
      bottomColor: '#1e293b',
      eyeStyle: 'almond',
      eyebrowStyle: 'arched',
    };
  } else if (v === 'sartyr') {
    npcPatch = {
      topStyle: 'ra_blazer',
      topColor: '#d99e18',
      topTrimColor: '#142342',
      shirtColor: '#f8fafc',
      bottomColor: '#27344d',
      eyeStyle: 'narrow',
      eyebrowStyle: 'classic',
    };
    acc.eyewear = 'half_rim';
  } else if (v === 'bastion') {
    npcPatch = {
      topStyle: 'ra_blazer',
      topColor: '#d99e18',
      topTrimColor: '#142342',
      shirtColor: '#f8fafc',
      bottomColor: '#1e293b',
      eyeStyle: 'rival',
      eyebrowStyle: 'sharp',
    };
    acc.wrist = 'academy_disk';
  } else if (v === 'camula') {
    npcPatch = {
      topStyle: 'corset_top',
      jacketStyle: 'gothic_tailcoat',
      jacketColor: '#2b133d',
      topColor: '#7f1d32',
      topTrimColor: '#e2e8f0',
      bottomStyle: 'layered_skirt',
      bottomColor: '#171224',
      eyeStyle: 'cat_eye',
      eyebrowStyle: 'arched',
    };
  } else if (v === 'nightshroud') {
    npcPatch = {
      topStyle: 'long_trench',
      jacketStyle: 'shoulder_cape',
      jacketColor: '#161326',
      topColor: '#1c182e',
      topTrimColor: '#9f1239',
      bottomColor: '#111827',
      eyeStyle: 'fierce',
    };
  } else if (v === 'kagemaru') {
    npcPatch = {
      topStyle: 'unlock_sacred_mantle',
      jacketStyle: 'champion_mantle',
      jacketColor: '#3b1518',
      topColor: '#1e293b',
      topTrimColor: '#facc15',
      height: 'tall',
      eyeStyle: 'stoic',
    };
  }

  const resolvedShirtColor =
    raw.shirtColor ??
    raw.undershirtColor ??
    npcPatch.shirtColor ??
    outfitPatch.shirtColor ??
    DEFAULT_APPEARANCE.shirtColor;

  return {
    ...DEFAULT_APPEARANCE,
    ...outfitPatch,
    ...raw,
    ...npcPatch,
    gender,
    frontHair: raw.frontHair ?? npcPatch.frontHair ?? frontHair,
    backHair: raw.backHair ?? npcPatch.backHair ?? backHair,
    undershirtStyle: raw.undershirtStyle ?? npcPatch.undershirtStyle ?? 'crew_tee',
    shirtColor: resolvedShirtColor,
    undershirtColor: raw.undershirtColor ?? resolvedShirtColor,
    jacketStyle: raw.jacketStyle ?? npcPatch.jacketStyle ?? 'none',
    jacketColor: raw.jacketColor ?? npcPatch.jacketColor ?? raw.topColor ?? DEFAULT_APPEARANCE.jacketColor,
    hairHighlightPattern:
      raw.hairHighlightPattern ?? npcPatch.hairHighlightPattern ?? 'none',
    hairHighlightColor:
      raw.hairHighlightColor ?? npcPatch.hairHighlightColor ?? '#3b281c',
    accessories: acc,
    pieceColors: { ...(raw.pieceColors ?? {}) },
    pieceMaterials: { ...(raw.pieceMaterials ?? {}) },
  };
}

/* ==================== STARTER CHARACTER PRESETS ==================== */
export interface CharacterPreset {
  name: string;
  label: string;
  appearance: CharacterAppearance;
}

export const STARTER_PRESETS: CharacterPreset[] = [
  {
    name: 'Ren',
    label: 'Slifer Challenger',
    appearance: normalizeAppearance({
      ...DEFAULT_APPEARANCE,
    }),
  },
  {
    name: 'Hana',
    label: 'Obelisk Prodigy',
    appearance: normalizeAppearance({
      gender: 'female',
      skinTone: '#ffe2c6',
      faceShape: 'soft_round',
      eyeStyle: 'almond',
      eyeColor: '#1d6bd4',
      eyebrowStyle: 'arched',
      faceDetail: 'blush',
      frontHair: 'side_sweep',
      backHair: 'high_ponytail',
      hairColor: '#d9a441',
      hairHighlightColor: '#fff0a8',
      hairHighlightPattern: 'tips',
      ...UNIFORM_PRESETS.find((u) => u.id === 'obelisk_girls')!.patch,
      accessories: {
        eyewear: 'none',
        headgear: 'hair_ribbon',
        neck: 'none',
        wrist: 'academy_disk',
        ear: 'star_pin',
        back: 'none',
      },
    }),
  },
  {
    name: 'Sora',
    label: 'Ra Strategist',
    appearance: normalizeAppearance({
      gender: 'male',
      skinTone: '#eab07d',
      faceShape: 'narrow',
      eyeStyle: 'narrow',
      eyeColor: '#1e8a5b',
      eyebrowStyle: 'classic',
      frontHair: 'swept_rival',
      backHair: 'layered_short',
      hairColor: '#2856a8',
      hairHighlightColor: '#4f9be8',
      hairHighlightPattern: 'streak',
      ...UNIFORM_PRESETS.find((u) => u.id === 'ra_scholar')!.patch,
      accessories: {
        eyewear: 'half_rim',
        headgear: 'none',
        neck: 'academy_tie',
        wrist: 'cyber_disk',
        ear: 'none',
        back: 'backpack_academy',
      },
    }),
  },
  {
    name: 'Kira',
    label: 'North Rival',
    appearance: normalizeAppearance({
      gender: 'female',
      skinTone: '#cf8d59',
      faceShape: 'sharp_rival',
      eyeStyle: 'cat_eye',
      eyeColor: '#d49a16',
      eyebrowStyle: 'sharp',
      faceDetail: 'beauty_mark',
      frontHair: 'asymmetric',
      backHair: 'bob',
      hairColor: '#b32837',
      hairHighlightColor: '#202436',
      hairHighlightPattern: 'underlayer',
      ...UNIFORM_PRESETS.find((u) => u.id === 'north_academy')!.patch,
      gloveStyle: 'fingerless',
      gloveColor: '#202430',
      accessories: {
        eyewear: 'none',
        headgear: 'none',
        neck: 'gold_pendant',
        wrist: 'chaos_disk',
        ear: 'silver_hoops',
        back: 'none',
      },
    }),
  },
];
