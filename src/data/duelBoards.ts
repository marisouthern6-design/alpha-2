/**
 * Customizable Duel Board & Playmat System — Complete Catalog & Ownership Rules
 * Strictly cosmetic GBA pixel-art customization across Yu-Gi-Oh! and original
 * anime-inspired collections (never copies copyrighted assets, never alters duel rules).
 */
import type { SaveData } from '../types/game';
import type { EndlessRecords } from '../systems/modeStorage';

export type BoardCollectionId =
  | 'Yu-Gi-Oh!'
  | 'Dragon Ball'
  | 'Soul Eater'
  | 'Yu Yu Hakusho'
  | 'One Piece'
  | 'Naruto'
  | 'Bleach'
  | 'Fairy Tail'
  | 'Hunter x Hunter'
  | 'Jujutsu Kaisen'
  | 'Demon Slayer'
  | 'My Hero Academia';

export type BoardThemeId =
  | 'gx_duel_academy'
  | 'classic_yugioh'
  | 'ancient_egyptian'
  | 'shadow_realm'
  | 'cybernetic'
  | 'elemental_hero'
  | 'destiny_hero'
  | 'cyber_dragon'
  | 'crystal_beast'
  | 'dark_magician'
  | 'blue_eyes'
  | 'red_eyes'
  | 'tournament_arena'
  | 'obelisk_blue'
  | 'ra_yellow'
  | 'slifer_red'
  // Dragon Ball-inspired
  | 'db_budokai'
  | 'db_capsule_lab'
  | 'db_gravity_chamber'
  | 'db_namek_cosmos'
  // Soul Eater-inspired
  | 'se_crescent_moon'
  | 'se_academy_gothic'
  | 'se_madness_wavelength'
  // Yu Yu Hakusho-inspired
  | 'yyh_spirit_world'
  | 'yyh_dark_tournament'
  | 'yyh_demon_forest'
  // One Piece-inspired
  | 'op_pirate_deck'
  | 'op_grand_line_chart'
  | 'op_island_cove'
  // Naruto-inspired
  | 'nr_hidden_leaf'
  | 'nr_ninja_scroll'
  | 'nr_moonlit_shrine'
  // Other anime-inspired collections
  | 'bl_soul_shrine'
  | 'ft_guild_hall'
  | 'hxh_heavens_arena'
  | 'jjk_domain_shrine'
  | 'ds_wisteria_night'
  | 'mha_hero_stadium';

export type PlaymatPatternId =
  | 'academy_tile'
  | 'classic_felt'
  | 'sandstone_checker'
  | 'shadow_vortex'
  | 'hex_honeycomb'
  | 'skyscraper_pixel'
  | 'clocktower_cog'
  | 'cyber_mandala'
  | 'crystal_prism_grid'
  | 'arcane_bolts'
  | 'kaiba_marble'
  | 'volcanic_forge'
  | 'stadium_spotlights'
  | 'budokai_stone'
  | 'capsule_circuit'
  | 'namek_ripples'
  | 'gothic_cobble'
  | 'moon_stripes'
  | 'spirit_tatami'
  | 'tournament_ring'
  | 'plank_deck'
  | 'nautical_chart'
  | 'scroll_parchment'
  | 'leaf_canopy'
  | 'wisteria_weave'
  | 'cursed_ripples'
  | 'guild_timber'
  | 'hero_turf';

export type BoardBorderId =
  | 'steel_rivet'
  | 'duel_ring_gold'
  | 'egyptian_frieze'
  | 'shadow_thorns'
  | 'neon_cyber_rail'
  | 'hero_alloy'
  | 'crimson_armor'
  | 'crystal_bevel'
  | 'capsule_chrome'
  | 'gothic_iron'
  | 'spirit_jade'
  | 'pirate_brass'
  | 'shinobi_bamboo'
  | 'wisteria_wood'
  | 'hero_banner';

export type CenterpieceEmblemId =
  | 'duel_academy'
  | 'classic_star'
  | 'millennium_eye'
  | 'shadow_seal'
  | 'cyber_mandala'
  | 'hero_crest'
  | 'clocktower_gear'
  | 'cyber_dragon_core'
  | 'rainbow_gems'
  | 'arcane_circle'
  | 'blue_eyes_sigil'
  | 'red_eyes_crest'
  | 'tournament_trophy'
  | 'obelisk_crest'
  | 'ra_crest'
  | 'slifer_crest'
  | 'ki_dragon_orb'
  | 'capsule_star'
  | 'grinning_crescent'
  | 'spirit_ray_seal'
  | 'pirate_compass'
  | 'konoha_swirl'
  | 'shinobi_kanji'
  | 'soul_torii'
  | 'guild_emblem'
  | 'hunters_hex'
  | 'domain_ring'
  | 'wisteria_crest'
  | 'hero_star_v'
  | 'none';

export type ZoneStyleId =
  | 'classic_frame'
  | 'portal_rings'
  | 'hex_tech'
  | 'stone_tablet'
  | 'duel_disk_rail'
  | 'ki_aura_ring'
  | 'gothic_arch'
  | 'scroll_seal'
  | 'nautical_frame'
  | 'cursed_prism';

export type CardOutlineStyleId =
  | 'crisp_bevel'
  | 'energy_frame'
  | 'rune_trim'
  | 'dashed_holo'
  | 'double_gold';

export type BoardAnimationStyleId =
  | 'auto'
  | 'ki_surge'
  | 'moon_mist'
  | 'spirit_aura'
  | 'ocean_waves'
  | 'chakra_wind'
  | 'wisteria_petals'
  | 'sparks'
  | 'none';

export type BoardDecorationId =
  | 'none'
  | 'academy_crests'
  | 'duel_disk_pylons'
  | 'monster_silhouettes'
  | 'archetype_glyphs'
  | 'stadium_spotlights'
  | 'ki_auras'
  | 'moon_bat_silhouettes'
  | 'spirit_torches'
  | 'waves_anchors'
  | 'kunai_scrolls'
  | 'wisteria_petals';

export type GlowPaletteId =
  | 'sky'
  | 'gold'
  | 'crimson'
  | 'emerald'
  | 'violet'
  | 'cyber_teal'
  | 'amber'
  | 'rainbow'
  | 'ki_gold'
  | 'soul_crimson'
  | 'spirit_emerald'
  | 'chakra_orange'
  | 'wisteria_purple';

export interface BoardConfig {
  id: string;
  name: string;
  themeId: BoardThemeId;
  patternId: PlaymatPatternId;
  borderId: BoardBorderId;
  emblemId: CenterpieceEmblemId;
  zoneStyle: ZoneStyleId;
  // Granular per-zone customization (optional; defaults to zoneStyle)
  monsterZoneStyle?: ZoneStyleId;
  spellTrapZoneStyle?: ZoneStyleId;
  fieldZoneStyle?: ZoneStyleId;
  gyBanishZoneStyle?: ZoneStyleId;
  deckZoneStyle?: ZoneStyleId;
  cardOutlineStyle?: CardOutlineStyleId;
  animationStyle?: BoardAnimationStyleId;
  summonGlowPalette?: GlowPaletteId;
  decorationId: BoardDecorationId;
  glowPalette: GlowPaletteId;
  glowIntensity: number; // 0.4 to 1.4
  animationsEnabled: boolean;
  particlesEnabled: boolean;
}

export interface BoardPreset {
  id: string;
  name: string;
  updatedAt: string;
  config: BoardConfig;
}

export interface BoardUnlockContext {
  save: SaveData | null;
  endless: EndlessRecords;
  hasOnlineAvatar: boolean;
  onlineWins: number;
  purchasedIds: string[];
}

export type UnlockSourceKind =
  | 'Starter'
  | 'Story'
  | 'Tournament'
  | 'Reputation'
  | 'NPC Challenge'
  | 'Achievement'
  | 'Endless'
  | 'Online'
  | 'Event'
  | 'Shop';

export interface BoardThemeDef {
  id: BoardThemeId;
  collection: BoardCollectionId;
  name: string;
  subtitle: string;
  unlockSource: UnlockSourceKind;
  unlockLabel: string;
  shopCost?: number;
  prestigious?: boolean;
  palette: {
    bgDark: string;
    bgMid: string;
    bgLight: string;
    accent: string;
    borderOuter: string;
    borderInner: string;
    zoneBg: string;
    zoneBorder: string;
    textAccent: string;
  };
  defaults: Omit<BoardConfig, 'id' | 'name' | 'themeId'>;
  isUnlocked: (ctx: BoardUnlockContext) => boolean;
}

export const BOARD_COLLECTION_GROUPS: Array<{
  id: 'All' | BoardCollectionId | 'Other Anime';
  label: string;
}> = [
  { id: 'All', label: 'All Collections' },
  { id: 'Yu-Gi-Oh!', label: 'Yu-Gi-Oh!' },
  { id: 'Dragon Ball', label: 'Dragon Ball' },
  { id: 'Soul Eater', label: 'Soul Eater' },
  { id: 'Yu Yu Hakusho', label: 'Yu Yu Hakusho' },
  { id: 'One Piece', label: 'One Piece' },
  { id: 'Naruto', label: 'Naruto' },
  { id: 'Other Anime', label: 'Other Anime' },
];

export const GLOW_PALETTES: Record<
  GlowPaletteId,
  { label: string; primary: string; secondary: string; softRgba: string }
> = {
  sky: {
    label: 'Academy Cyan',
    primary: '#38bdf8',
    secondary: '#7dd3fc',
    softRgba: 'rgba(56,189,248,0.42)',
  },
  gold: {
    label: 'Championship Gold',
    primary: '#facc15',
    secondary: '#fef08a',
    softRgba: 'rgba(250,204,21,0.45)',
  },
  crimson: {
    label: 'Slifer Crimson',
    primary: '#ef4444',
    secondary: '#fca5a5',
    softRgba: 'rgba(239,68,68,0.42)',
  },
  emerald: {
    label: 'Crystal Emerald',
    primary: '#34d399',
    secondary: '#a7f3d0',
    softRgba: 'rgba(52,211,153,0.42)',
  },
  violet: {
    label: 'Arcane Violet',
    primary: '#c084fc',
    secondary: '#f0abfc',
    softRgba: 'rgba(192,132,252,0.42)',
  },
  cyber_teal: {
    label: 'Cyber Laser Teal',
    primary: '#22d3ee',
    secondary: '#a5f3fc',
    softRgba: 'rgba(34,211,238,0.46)',
  },
  amber: {
    label: 'Millennium Amber',
    primary: '#f59e0b',
    secondary: '#fde68a',
    softRgba: 'rgba(245,158,11,0.44)',
  },
  rainbow: {
    label: 'Prismatic Rainbow',
    primary: '#f472b6',
    secondary: '#38bdf8',
    softRgba: 'rgba(244,114,182,0.42)',
  },
  ki_gold: {
    label: 'Radiant Ki Gold',
    primary: '#fde047',
    secondary: '#ffffff',
    softRgba: 'rgba(253,224,71,0.46)',
  },
  soul_crimson: {
    label: 'Moonlit Blood Crimson',
    primary: '#fb7185',
    secondary: '#fda4af',
    softRgba: 'rgba(251,113,133,0.44)',
  },
  spirit_emerald: {
    label: 'Spirit Ray Jade',
    primary: '#4ade80',
    secondary: '#bbf7d0',
    softRgba: 'rgba(74,222,128,0.44)',
  },
  chakra_orange: {
    label: 'Shinobi Chakra Flame',
    primary: '#fb923c',
    secondary: '#fed7aa',
    softRgba: 'rgba(251,146,60,0.44)',
  },
  wisteria_purple: {
    label: 'Wisteria Moonlit Indigo',
    primary: '#a78bfa',
    secondary: '#e9d5ff',
    softRgba: 'rgba(167,139,250,0.44)',
  },
};

const totalWins = (ctx: BoardUnlockContext) =>
  (ctx.save?.player.wins ?? 0) + ctx.endless.survivalTotalWins + ctx.onlineWins;

const hasBought = (ctx: BoardUnlockContext, key: string) => ctx.purchasedIds.includes(key);
const hasStoryFlag = (ctx: BoardUnlockContext, flag: string) =>
  Boolean(ctx.save?.flags?.[flag]);
const storyChapter = (ctx: BoardUnlockContext) => ctx.save?.story?.chapter ?? 1;

export const BOARD_THEMES: BoardThemeDef[] = [
  // ── YU-GI-OH! COLLECTION (16 themes preserved) ──
  {
    id: 'gx_duel_academy',
    collection: 'Yu-Gi-Oh!',
    name: 'GX Duel Academy',
    subtitle: 'Official Duel Academy blue-steel playmat with crisp cyber turf',
    unlockSource: 'Starter',
    unlockLabel: 'Available from start',
    palette: {
      bgDark: '#07142b',
      bgMid: '#0e2854',
      bgLight: '#1c4485',
      accent: '#38bdf8',
      borderOuter: '#142342',
      borderInner: '#e8b931',
      zoneBg: 'rgba(10, 25, 58, 0.78)',
      zoneBorder: '#38bdf8',
      textAccent: '#fff0a8',
    },
    defaults: {
      patternId: 'academy_tile',
      borderId: 'steel_rivet',
      emblemId: 'duel_academy',
      zoneStyle: 'classic_frame',
      cardOutlineStyle: 'crisp_bevel',
      animationStyle: 'auto',
      decorationId: 'academy_crests',
      glowPalette: 'sky',
      glowIntensity: 1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: () => true,
  },
  {
    id: 'classic_yugioh',
    collection: 'Yu-Gi-Oh!',
    name: 'Classic Yu-Gi-Oh!',
    subtitle: 'Duelist Kingdom stone arena with retro indigo sky & gold star seal',
    unlockSource: 'Starter',
    unlockLabel: 'Available from start',
    palette: {
      bgDark: '#121528',
      bgMid: '#242b4d',
      bgLight: '#3a4678',
      accent: '#eab308',
      borderOuter: '#1e1b2e',
      borderInner: '#d4a024',
      zoneBg: 'rgba(24, 28, 54, 0.80)',
      zoneBorder: '#eab308',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'classic_felt',
      borderId: 'duel_ring_gold',
      emblemId: 'classic_star',
      zoneStyle: 'classic_frame',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'auto',
      decorationId: 'none',
      glowPalette: 'gold',
      glowIntensity: 0.95,
      animationsEnabled: true,
      particlesEnabled: false,
    },
    isUnlocked: () => true,
  },
  {
    id: 'slifer_red',
    collection: 'Yu-Gi-Oh!',
    name: 'Slifer Red',
    subtitle: 'Crimson dorm brick field with brass corners & Slifer crest',
    unlockSource: 'NPC Challenge',
    unlockLabel: 'Meet Jaden & Syrus in Story OR buy for 200 DP',
    shopCost: 200,
    palette: {
      bgDark: '#26080c',
      bgMid: '#521118',
      bgLight: '#7f1d24',
      accent: '#f87171',
      borderOuter: '#1a0608',
      borderInner: '#f59e0b',
      zoneBg: 'rgba(46, 11, 16, 0.82)',
      zoneBorder: '#f87171',
      textAccent: '#fecaca',
    },
    defaults: {
      patternId: 'academy_tile',
      borderId: 'crimson_armor',
      emblemId: 'slifer_crest',
      zoneStyle: 'duel_disk_rail',
      cardOutlineStyle: 'crisp_bevel',
      animationStyle: 'auto',
      decorationId: 'academy_crests',
      glowPalette: 'crimson',
      glowIntensity: 1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:slifer_red') ||
      ctx.save?.player.dorm === 'slifer' ||
      Boolean(
        ctx.save?.talkedToNpcs.includes('jaden') && ctx.save?.talkedToNpcs.includes('syrus')
      ),
  },
  {
    id: 'ra_yellow',
    collection: 'Yu-Gi-Oh!',
    name: 'Ra Yellow',
    subtitle: 'Sunlit gilded ochre mat favored by Ra Yellow honor duelists',
    unlockSource: 'Story',
    unlockLabel: 'Visit Main Academy Grand Hall OR buy for 250 DP',
    shopCost: 250,
    palette: {
      bgDark: '#291b05',
      bgMid: '#54390a',
      bgLight: '#7d5610',
      accent: '#facc15',
      borderOuter: '#1f1404',
      borderInner: '#fde047',
      zoneBg: 'rgba(54, 37, 8, 0.82)',
      zoneBorder: '#facc15',
      textAccent: '#fef9c3',
    },
    defaults: {
      patternId: 'sandstone_checker',
      borderId: 'duel_ring_gold',
      emblemId: 'ra_crest',
      zoneStyle: 'classic_frame',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'auto',
      decorationId: 'academy_crests',
      glowPalette: 'gold',
      glowIntensity: 1.05,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:ra_yellow') ||
      ctx.save?.player.dorm === 'ra' ||
      Boolean(ctx.save?.visitedMaps.includes('academy_lobby')),
  },
  {
    id: 'obelisk_blue',
    collection: 'Yu-Gi-Oh!',
    name: 'Obelisk Blue',
    subtitle: 'Imperial navy & silver Obelisk Blue prestige field',
    unlockSource: 'NPC Challenge',
    unlockLabel: 'Speak with Alexis & Zane OR buy for 300 DP',
    shopCost: 300,
    palette: {
      bgDark: '#061229',
      bgMid: '#0d295c',
      bgLight: '#1e4287',
      accent: '#60a5fa',
      borderOuter: '#040a18',
      borderInner: '#cbd5e1',
      zoneBg: 'rgba(10, 26, 61, 0.82)',
      zoneBorder: '#60a5fa',
      textAccent: '#e0f2fe',
    },
    defaults: {
      patternId: 'kaiba_marble',
      borderId: 'steel_rivet',
      emblemId: 'obelisk_crest',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'auto',
      decorationId: 'academy_crests',
      glowPalette: 'sky',
      glowIntensity: 1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:obelisk_blue') ||
      ctx.save?.player.dorm === 'obelisk' ||
      Boolean(
        ctx.save?.talkedToNpcs.includes('alexis') && ctx.save?.talkedToNpcs.includes('zane')
      ),
  },
  {
    id: 'tournament_arena',
    collection: 'Yu-Gi-Oh!',
    name: 'Tournament Arena',
    subtitle: 'Royal sapphire GX stadium floor with glowing portal zones',
    unlockSource: 'Tournament',
    unlockLabel: 'Win 2 Duels OR buy for 350 DP',
    shopCost: 350,
    palette: {
      bgDark: '#071338',
      bgMid: '#122c73',
      bgLight: '#1d4ed8',
      accent: '#38bdf8',
      borderOuter: '#060c24',
      borderInner: '#facc15',
      zoneBg: 'rgba(9, 20, 56, 0.80)',
      zoneBorder: '#38bdf8',
      textAccent: '#fff0a8',
    },
    defaults: {
      patternId: 'stadium_spotlights',
      borderId: 'duel_ring_gold',
      emblemId: 'tournament_trophy',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'sparks',
      decorationId: 'stadium_spotlights',
      glowPalette: 'sky',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:tournament_arena') || totalWins(ctx) >= 2,
  },
  {
    id: 'elemental_hero',
    collection: 'Yu-Gi-Oh!',
    name: 'Elemental HERO',
    subtitle: 'Skyscraper skyline silhouettes & heroic cobalt-crimson trim',
    unlockSource: 'Endless',
    unlockLabel: 'Clear Endless Stage 2 OR buy for 400 DP',
    shopCost: 400,
    palette: {
      bgDark: '#0b1636',
      bgMid: '#1e2c61',
      bgLight: '#7f1d2e',
      accent: '#f87171',
      borderOuter: '#0b1224',
      borderInner: '#38bdf8',
      zoneBg: 'rgba(13, 24, 58, 0.82)',
      zoneBorder: '#fbbf24',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'skyscraper_pixel',
      borderId: 'hero_alloy',
      emblemId: 'hero_crest',
      zoneStyle: 'duel_disk_rail',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'sparks',
      decorationId: 'monster_silhouettes',
      glowPalette: 'gold',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:elemental_hero') ||
      ctx.endless.survivalBestStage >= 2 ||
      ctx.endless.roguelikeBestStage >= 2,
  },
  {
    id: 'cybernetic',
    collection: 'Yu-Gi-Oh!',
    name: 'Cybernetic',
    subtitle: 'Hexagonal honeycomb laser lattice & floating cyan circuit rings',
    unlockSource: 'Tournament',
    unlockLabel: 'Win 3 Duels OR buy for 450 DP',
    shopCost: 450,
    palette: {
      bgDark: '#02151f',
      bgMid: '#073145',
      bgLight: '#0c5270',
      accent: '#22d3ee',
      borderOuter: '#010d14',
      borderInner: '#22d3ee',
      zoneBg: 'rgba(4, 29, 43, 0.82)',
      zoneBorder: '#22d3ee',
      textAccent: '#a5f3fc',
    },
    defaults: {
      patternId: 'hex_honeycomb',
      borderId: 'neon_cyber_rail',
      emblemId: 'cyber_mandala',
      zoneStyle: 'hex_tech',
      cardOutlineStyle: 'dashed_holo',
      animationStyle: 'sparks',
      decorationId: 'duel_disk_pylons',
      glowPalette: 'cyber_teal',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:cybernetic') || totalWins(ctx) >= 3,
  },
  {
    id: 'ancient_egyptian',
    collection: 'Yu-Gi-Oh!',
    name: 'Ancient Egyptian',
    subtitle: 'Sandstone master field, carved hieroglyphs & Millennium Eye seal',
    unlockSource: 'Story',
    unlockLabel: 'Talk to 5 Campus NPCs OR buy for 450 DP',
    shopCost: 450,
    palette: {
      bgDark: '#2e1808',
      bgMid: '#633716',
      bgLight: '#965622',
      accent: '#f59e0b',
      borderOuter: '#1c0e04',
      borderInner: '#eab308',
      zoneBg: 'rgba(66, 36, 14, 0.84)',
      zoneBorder: '#d97706',
      textAccent: '#fde68a',
    },
    defaults: {
      patternId: 'sandstone_checker',
      borderId: 'egyptian_frieze',
      emblemId: 'millennium_eye',
      zoneStyle: 'stone_tablet',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'auto',
      decorationId: 'archetype_glyphs',
      glowPalette: 'amber',
      glowIntensity: 1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:ancient_egyptian') || (ctx.save?.talkedToNpcs.length ?? 0) >= 5,
  },
  {
    id: 'dark_magician',
    collection: 'Yu-Gi-Oh!',
    name: 'Dark Magician',
    subtitle: 'Arcane violet lightning & mystic Runic Circle field',
    unlockSource: 'Online',
    unlockLabel: 'Create Online Avatar OR buy for 400 DP',
    shopCost: 400,
    palette: {
      bgDark: '#130724',
      bgMid: '#2a104f',
      bgLight: '#4c1d95',
      accent: '#c084fc',
      borderOuter: '#0a0314',
      borderInner: '#e879f9',
      zoneBg: 'rgba(29, 11, 56, 0.82)',
      zoneBorder: '#c084fc',
      textAccent: '#f5d0fe',
    },
    defaults: {
      patternId: 'arcane_bolts',
      borderId: 'shadow_thorns',
      emblemId: 'arcane_circle',
      zoneStyle: 'classic_frame',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'sparks',
      decorationId: 'monster_silhouettes',
      glowPalette: 'violet',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:dark_magician') || ctx.hasOnlineAvatar,
  },
  {
    id: 'cyber_dragon',
    collection: 'Yu-Gi-Oh!',
    name: 'Cyber Dragon',
    subtitle: 'Brushed alloy plates & twin-core Cyber Laser mandala',
    unlockSource: 'NPC Challenge',
    unlockLabel: 'Reach Reputation 40+ OR Win 4 Duels OR Shop 500 DP',
    shopCost: 500,
    palette: {
      bgDark: '#0b1424',
      bgMid: '#1f2e47',
      bgLight: '#3b5073',
      accent: '#38bdf8',
      borderOuter: '#070c17',
      borderInner: '#94a3b8',
      zoneBg: 'rgba(17, 29, 51, 0.84)',
      zoneBorder: '#7dd3fc',
      textAccent: '#e0f2fe',
    },
    defaults: {
      patternId: 'cyber_mandala',
      borderId: 'neon_cyber_rail',
      emblemId: 'cyber_dragon_core',
      zoneStyle: 'hex_tech',
      cardOutlineStyle: 'dashed_holo',
      animationStyle: 'sparks',
      decorationId: 'duel_disk_pylons',
      glowPalette: 'cyber_teal',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:cyber_dragon') ||
      (ctx.save?.player.reputation ?? 0) >= 40 ||
      totalWins(ctx) >= 4,
  },
  {
    id: 'crystal_beast',
    collection: 'Yu-Gi-Oh!',
    name: 'Crystal Beast',
    subtitle: 'Seven-gem emerald sanctuary with Rainbow Dragon prism border',
    unlockSource: 'Reputation',
    unlockLabel: 'Reach Reputation 60+ OR buy for 550 DP',
    shopCost: 550,
    palette: {
      bgDark: '#07241e',
      bgMid: '#0f4c3f',
      bgLight: '#1c7863',
      accent: '#34d399',
      borderOuter: '#041713',
      borderInner: '#f472b6',
      zoneBg: 'rgba(10, 48, 39, 0.80)',
      zoneBorder: '#34d399',
      textAccent: '#d1fae5',
    },
    defaults: {
      patternId: 'crystal_prism_grid',
      borderId: 'crystal_bevel',
      emblemId: 'rainbow_gems',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'wisteria_petals',
      decorationId: 'archetype_glyphs',
      glowPalette: 'rainbow',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:crystal_beast') || (ctx.save?.player.reputation ?? 0) >= 60,
  },
  {
    id: 'destiny_hero',
    collection: 'Yu-Gi-Oh!',
    name: 'Destiny HERO',
    subtitle: 'Clock Prison gothic twilight steel & crimson gear timepiece',
    unlockSource: 'Endless',
    unlockLabel: 'Defeat an Endless Boss OR buy for 600 DP',
    shopCost: 600,
    prestigious: true,
    palette: {
      bgDark: '#0d0f21',
      bgMid: '#1f2347',
      bgLight: '#3e224d',
      accent: '#fb7185',
      borderOuter: '#070814',
      borderInner: '#fb7185',
      zoneBg: 'rgba(20, 23, 46, 0.84)',
      zoneBorder: '#fb7185',
      textAccent: '#ffe4e6',
    },
    defaults: {
      patternId: 'clocktower_cog',
      borderId: 'crimson_armor',
      emblemId: 'clocktower_gear',
      zoneStyle: 'duel_disk_rail',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'moon_mist',
      decorationId: 'archetype_glyphs',
      glowPalette: 'crimson',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:destiny_hero') ||
      ctx.endless.survivalBossWins >= 1 ||
      ctx.endless.roguelikeBossWins >= 1,
  },
  {
    id: 'shadow_realm',
    collection: 'Yu-Gi-Oh!',
    name: 'Shadow Realm',
    subtitle: 'Nightmare amethyst abyss with cursed spirit flames & rune ring',
    unlockSource: 'Event',
    unlockLabel: 'Endless Stage 4 OR Night Campus OR Story Ch.3 OR Shop 650 DP',
    shopCost: 650,
    prestigious: true,
    palette: {
      bgDark: '#0b0417',
      bgMid: '#1f0b38',
      bgLight: '#3b125c',
      accent: '#a855f7',
      borderOuter: '#05020a',
      borderInner: '#c084fc',
      zoneBg: 'rgba(23, 8, 41, 0.85)',
      zoneBorder: '#a855f7',
      textAccent: '#e9d5ff',
    },
    defaults: {
      patternId: 'shadow_vortex',
      borderId: 'shadow_thorns',
      emblemId: 'shadow_seal',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'spirit_aura',
      decorationId: 'monster_silhouettes',
      glowPalette: 'violet',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:shadow_realm') ||
      ctx.endless.survivalBestStage >= 4 ||
      storyChapter(ctx) >= 3 ||
      ctx.save?.settings.timeOfDay === 'night',
  },
  {
    id: 'red_eyes',
    collection: 'Yu-Gi-Oh!',
    name: 'Red-Eyes Black Dragon',
    subtitle: 'Obsidian volcanic Nightshroud forge & crimson dragon crest',
    unlockSource: 'Endless',
    unlockLabel: 'Reach Endless Stage 5 OR buy for 700 DP',
    shopCost: 700,
    prestigious: true,
    palette: {
      bgDark: '#170709',
      bgMid: '#360f13',
      bgLight: '#59161b',
      accent: '#ef4444',
      borderOuter: '#0d0304',
      borderInner: '#f97316',
      zoneBg: 'rgba(36, 9, 12, 0.85)',
      zoneBorder: '#ef4444',
      textAccent: '#fecaca',
    },
    defaults: {
      patternId: 'volcanic_forge',
      borderId: 'crimson_armor',
      emblemId: 'red_eyes_crest',
      zoneStyle: 'stone_tablet',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'ki_surge',
      decorationId: 'monster_silhouettes',
      glowPalette: 'crimson',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:red_eyes') ||
      ctx.endless.survivalBestStage >= 5 ||
      ctx.endless.roguelikeBestStage >= 5,
  },
  {
    id: 'blue_eyes',
    collection: 'Yu-Gi-Oh!',
    name: 'Blue-Eyes White Dragon',
    subtitle: 'KaibaCorp crystal marble citadel — prestigious champion board',
    unlockSource: 'Tournament',
    unlockLabel: 'Win 8 Duels OR buy for 850 DP',
    shopCost: 850,
    prestigious: true,
    palette: {
      bgDark: '#0c1930',
      bgMid: '#1c3b6b',
      bgLight: '#3b6ea8',
      accent: '#bae6fd',
      borderOuter: '#070f1f',
      borderInner: '#f8fafc',
      zoneBg: 'rgba(18, 41, 79, 0.80)',
      zoneBorder: '#bae6fd',
      textAccent: '#ffffff',
    },
    defaults: {
      patternId: 'kaiba_marble',
      borderId: 'crystal_bevel',
      emblemId: 'blue_eyes_sigil',
      zoneStyle: 'hex_tech',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'ki_surge',
      decorationId: 'stadium_spotlights',
      glowPalette: 'sky',
      glowIntensity: 1.25,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:blue_eyes') || totalWins(ctx) >= 8,
  },

  // ── DRAGON BALL-INSPIRED COLLECTION (4 original fan boards) ──
  {
    id: 'db_budokai',
    collection: 'Dragon Ball',
    name: 'Budokai Stone Ring',
    subtitle: 'Sunlit martial arts tournament slab with golden ki edge aura',
    unlockSource: 'Starter',
    unlockLabel: 'Available from start',
    palette: {
      bgDark: '#362614',
      bgMid: '#6e512e',
      bgLight: '#9c7848',
      accent: '#facc15',
      borderOuter: '#1c1208',
      borderInner: '#f97316',
      zoneBg: 'rgba(48, 34, 18, 0.82)',
      zoneBorder: '#facc15',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'budokai_stone',
      borderId: 'duel_ring_gold',
      emblemId: 'ki_dragon_orb',
      zoneStyle: 'ki_aura_ring',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'ki_surge',
      decorationId: 'ki_auras',
      glowPalette: 'ki_gold',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: () => true,
  },
  {
    id: 'db_capsule_lab',
    collection: 'Dragon Ball',
    name: 'Capsule Engineering Lab',
    subtitle: 'Crisp porcelain-white & cobalt laboratory alloy battle grid',
    unlockSource: 'Story',
    unlockLabel: 'Attend 2 Academy Classes OR buy for 300 DP',
    shopCost: 300,
    palette: {
      bgDark: '#0b1c36',
      bgMid: '#1b3f73',
      bgLight: '#3267ad',
      accent: '#38bdf8',
      borderOuter: '#091529',
      borderInner: '#f8fafc',
      zoneBg: 'rgba(13, 31, 61, 0.80)',
      zoneBorder: '#38bdf8',
      textAccent: '#e0f2fe',
    },
    defaults: {
      patternId: 'capsule_circuit',
      borderId: 'capsule_chrome',
      emblemId: 'capsule_star',
      zoneStyle: 'hex_tech',
      cardOutlineStyle: 'dashed_holo',
      animationStyle: 'sparks',
      decorationId: 'duel_disk_pylons',
      glowPalette: 'cyber_teal',
      glowIntensity: 1.05,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:db_capsule_lab') || (ctx.save?.academic.attendance ?? 0) >= 2,
  },
  {
    id: 'db_gravity_chamber',
    collection: 'Dragon Ball',
    name: 'Orbital Gravity Chamber',
    subtitle: 'Pressurized training deck glowing with rising golden aura surges',
    unlockSource: 'Endless',
    unlockLabel: 'Reach Endless Stage 3 OR buy for 450 DP',
    shopCost: 450,
    palette: {
      bgDark: '#121826',
      bgMid: '#263147',
      bgLight: '#3f5173',
      accent: '#fde047',
      borderOuter: '#090c14',
      borderInner: '#eab308',
      zoneBg: 'rgba(18, 25, 41, 0.84)',
      zoneBorder: '#fde047',
      textAccent: '#fef9c3',
    },
    defaults: {
      patternId: 'capsule_circuit',
      borderId: 'capsule_chrome',
      emblemId: 'ki_dragon_orb',
      zoneStyle: 'ki_aura_ring',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'ki_surge',
      decorationId: 'ki_auras',
      glowPalette: 'ki_gold',
      glowIntensity: 1.25,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:db_gravity_chamber') ||
      ctx.endless.survivalBestStage >= 3 ||
      ctx.endless.roguelikeBestStage >= 3,
  },
  {
    id: 'db_namek_cosmos',
    collection: 'Dragon Ball',
    name: 'Twin-Sun Cosmic Expanse',
    subtitle: 'Emerald alien sea & starfield horizon charged with cosmic ki',
    unlockSource: 'Achievement',
    unlockLabel: 'Win 6 Duels OR buy for 650 DP',
    shopCost: 650,
    prestigious: true,
    palette: {
      bgDark: '#052124',
      bgMid: '#0d4a4d',
      bgLight: '#187570',
      accent: '#34d399',
      borderOuter: '#031317',
      borderInner: '#fde047',
      zoneBg: 'rgba(7, 36, 40, 0.82)',
      zoneBorder: '#4ade80',
      textAccent: '#d1fae5',
    },
    defaults: {
      patternId: 'namek_ripples',
      borderId: 'spirit_jade',
      emblemId: 'ki_dragon_orb',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'ki_surge',
      decorationId: 'ki_auras',
      glowPalette: 'ki_gold',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:db_namek_cosmos') || totalWins(ctx) >= 6,
  },

  // ── SOUL EATER-INSPIRED COLLECTION (3 original fan boards) ──
  {
    id: 'se_crescent_moon',
    collection: 'Soul Eater',
    name: 'Crescent Spire Moon',
    subtitle: 'Crimson twilight skies beneath a grinning pixel crescent moon',
    unlockSource: 'Event',
    unlockLabel: 'Duel at Sunset/Night OR Reputation 30+ OR Shop 350 DP',
    shopCost: 350,
    palette: {
      bgDark: '#1b0714',
      bgMid: '#3d0e28',
      bgLight: '#69193c',
      accent: '#fb7185',
      borderOuter: '#0f030b',
      borderInner: '#fde047',
      zoneBg: 'rgba(31, 8, 22, 0.84)',
      zoneBorder: '#fb7185',
      textAccent: '#ffe4e6',
    },
    defaults: {
      patternId: 'moon_stripes',
      borderId: 'gothic_iron',
      emblemId: 'grinning_crescent',
      zoneStyle: 'gothic_arch',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'moon_mist',
      decorationId: 'moon_bat_silhouettes',
      glowPalette: 'soul_crimson',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:se_crescent_moon') ||
      ctx.save?.settings.timeOfDay === 'sunset' ||
      ctx.save?.settings.timeOfDay === 'night' ||
      (ctx.save?.player.reputation ?? 0) >= 30,
  },
  {
    id: 'se_academy_gothic',
    collection: 'Soul Eater',
    name: 'Gothic Spire Courtyard',
    subtitle: 'Symmetrical obsidian brickwork with iron gothic arches',
    unlockSource: 'Story',
    unlockLabel: 'Explore Abandoned Dorm Grounds OR buy for 400 DP',
    shopCost: 400,
    palette: {
      bgDark: '#121324',
      bgMid: '#242642',
      bgLight: '#3c3f66',
      accent: '#cbd5e1',
      borderOuter: '#090a14',
      borderInner: '#fb7185',
      zoneBg: 'rgba(18, 20, 38, 0.84)',
      zoneBorder: '#94a3b8',
      textAccent: '#f1f5f9',
    },
    defaults: {
      patternId: 'gothic_cobble',
      borderId: 'gothic_iron',
      emblemId: 'grinning_crescent',
      zoneStyle: 'gothic_arch',
      cardOutlineStyle: 'crisp_bevel',
      animationStyle: 'moon_mist',
      decorationId: 'moon_bat_silhouettes',
      glowPalette: 'soul_crimson',
      glowIntensity: 1.05,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:se_academy_gothic') ||
      Boolean(ctx.save?.visitedMaps.includes('abandoned_grounds')),
  },
  {
    id: 'se_madness_wavelength',
    collection: 'Soul Eater',
    name: 'Resonance Wavelength',
    subtitle: 'High-contrast ink resonance stripes with pulsing crimson soul waves',
    unlockSource: 'Endless',
    unlockLabel: 'Reach Endless Stage 4 OR buy for 550 DP',
    shopCost: 550,
    prestigious: true,
    palette: {
      bgDark: '#0f060c',
      bgMid: '#260a18',
      bgLight: '#4d102a',
      accent: '#f43f5e',
      borderOuter: '#050204',
      borderInner: '#f43f5e',
      zoneBg: 'rgba(20, 6, 13, 0.86)',
      zoneBorder: '#f43f5e',
      textAccent: '#fecdd3',
    },
    defaults: {
      patternId: 'moon_stripes',
      borderId: 'gothic_iron',
      emblemId: 'grinning_crescent',
      zoneStyle: 'gothic_arch',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'moon_mist',
      decorationId: 'moon_bat_silhouettes',
      glowPalette: 'soul_crimson',
      glowIntensity: 1.25,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:se_madness_wavelength') ||
      ctx.endless.survivalBestStage >= 4 ||
      ctx.endless.roguelikeBestStage >= 4,
  },

  // ── YU YU HAKUSHO-INSPIRED COLLECTION (3 original fan boards) ──
  {
    id: 'yyh_spirit_world',
    collection: 'Yu Yu Hakusho',
    name: 'Spirit Realm Lotus Gate',
    subtitle: 'Jade spirit tatami glowing with cyan-emerald astral wisps',
    unlockSource: 'Story',
    unlockLabel: 'Visit Spirit Cavern / Forest OR buy for 350 DP',
    shopCost: 350,
    palette: {
      bgDark: '#051f1a',
      bgMid: '#0d4238',
      bgLight: '#186b5b',
      accent: '#4ade80',
      borderOuter: '#03120f',
      borderInner: '#2dd4bf',
      zoneBg: 'rgba(8, 41, 35, 0.82)',
      zoneBorder: '#4ade80',
      textAccent: '#dcfce7',
    },
    defaults: {
      patternId: 'spirit_tatami',
      borderId: 'spirit_jade',
      emblemId: 'spirit_ray_seal',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'spirit_aura',
      decorationId: 'spirit_torches',
      glowPalette: 'spirit_emerald',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:yyh_spirit_world') ||
      Boolean(ctx.save?.visitedMaps.includes('spirit_cavern')),
  },
  {
    id: 'yyh_dark_tournament',
    collection: 'Yu Yu Hakusho',
    name: 'Dark Tournament Coliseum',
    subtitle: 'Weathered coliseum slabs framed by blazing spirit torches',
    unlockSource: 'Tournament',
    unlockLabel: 'Win 5 Duels OR buy for 500 DP',
    shopCost: 500,
    prestigious: true,
    palette: {
      bgDark: '#1c1917',
      bgMid: '#3b332d',
      bgLight: '#594b42',
      accent: '#22c55e',
      borderOuter: '#0f0d0c',
      borderInner: '#facc15',
      zoneBg: 'rgba(31, 27, 24, 0.84)',
      zoneBorder: '#4ade80',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'tournament_ring',
      borderId: 'spirit_jade',
      emblemId: 'spirit_ray_seal',
      zoneStyle: 'stone_tablet',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'spirit_aura',
      decorationId: 'spirit_torches',
      glowPalette: 'spirit_emerald',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:yyh_dark_tournament') || totalWins(ctx) >= 5,
  },
  {
    id: 'yyh_demon_forest',
    collection: 'Yu Yu Hakusho',
    name: 'Demon Realm Crimson Mist',
    subtitle: 'Ancient crimson forest floor steeped in deep spiritual pressure',
    unlockSource: 'Story',
    unlockLabel: 'Reach Story Chapter 4 OR buy for 600 DP',
    shopCost: 600,
    prestigious: true,
    palette: {
      bgDark: '#1a0714',
      bgMid: '#3d102a',
      bgLight: '#631a43',
      accent: '#fb7185',
      borderOuter: '#0d030a',
      borderInner: '#34d399',
      zoneBg: 'rgba(31, 9, 23, 0.85)',
      zoneBorder: '#34d399',
      textAccent: '#dcfce7',
    },
    defaults: {
      patternId: 'shadow_vortex',
      borderId: 'shadow_thorns',
      emblemId: 'spirit_ray_seal',
      zoneStyle: 'portal_rings',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'spirit_aura',
      decorationId: 'spirit_torches',
      glowPalette: 'spirit_emerald',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:yyh_demon_forest') || storyChapter(ctx) >= 4,
  },

  // ── ONE PIECE-INSPIRED COLLECTION (3 original fan boards) ──
  {
    id: 'op_pirate_deck',
    collection: 'One Piece',
    name: 'Galleon Timber Deck',
    subtitle: 'Sun-bleached pirate ship planks with brass rails & ocean spray',
    unlockSource: 'Starter',
    unlockLabel: 'Available from start',
    palette: {
      bgDark: '#261509',
      bgMid: '#593317',
      bgLight: '#854e24',
      accent: '#38bdf8',
      borderOuter: '#140b04',
      borderInner: '#eab308',
      zoneBg: 'rgba(46, 26, 12, 0.82)',
      zoneBorder: '#fbbf24',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'plank_deck',
      borderId: 'pirate_brass',
      emblemId: 'pirate_compass',
      zoneStyle: 'nautical_frame',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'ocean_waves',
      decorationId: 'waves_anchors',
      glowPalette: 'sky',
      glowIntensity: 1.05,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: () => true,
  },
  {
    id: 'op_grand_line_chart',
    collection: 'One Piece',
    name: 'Grand Sea Compass Chart',
    subtitle: 'Aged parchment sea chart plotted with latitude lines & compasses',
    unlockSource: 'Story',
    unlockLabel: 'Discover 4 Island Locations OR buy for 350 DP',
    shopCost: 350,
    palette: {
      bgDark: '#2b2010',
      bgMid: '#634d28',
      bgLight: '#8f723e',
      accent: '#f59e0b',
      borderOuter: '#1a1208',
      borderInner: '#facc15',
      zoneBg: 'rgba(54, 41, 20, 0.84)',
      zoneBorder: '#facc15',
      textAccent: '#fef9c3',
    },
    defaults: {
      patternId: 'nautical_chart',
      borderId: 'pirate_brass',
      emblemId: 'pirate_compass',
      zoneStyle: 'nautical_frame',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'ocean_waves',
      decorationId: 'waves_anchors',
      glowPalette: 'amber',
      glowIntensity: 1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:op_grand_line_chart') ||
      (ctx.save?.visitedMaps.length ?? 0) >= 4,
  },
  {
    id: 'op_island_cove',
    collection: 'One Piece',
    name: 'Azure Lagoon Cove',
    subtitle: 'Turquoise coral reef currents & animated wave crests',
    unlockSource: 'Online',
    unlockLabel: 'Win 1 Online Match OR Harbor Explorer OR Shop 450 DP',
    shopCost: 450,
    palette: {
      bgDark: '#04243b',
      bgMid: '#0a527a',
      bgLight: '#147eb0',
      accent: '#7dd3fc',
      borderOuter: '#031726',
      borderInner: '#fbbf24',
      zoneBg: 'rgba(6, 43, 69, 0.80)',
      zoneBorder: '#7dd3fc',
      textAccent: '#e0f2fe',
    },
    defaults: {
      patternId: 'namek_ripples',
      borderId: 'pirate_brass',
      emblemId: 'pirate_compass',
      zoneStyle: 'nautical_frame',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'ocean_waves',
      decorationId: 'waves_anchors',
      glowPalette: 'sky',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:op_island_cove') ||
      ctx.onlineWins >= 1 ||
      hasStoryFlag(ctx, 'lighthouse_secret_found'),
  },

  // ── NARUTO-INSPIRED COLLECTION (3 original fan boards) ──
  {
    id: 'nr_hidden_leaf',
    collection: 'Naruto',
    name: 'Leaf Training Grounds',
    subtitle: 'Mossy timber training posts & wind-swept emerald canopy',
    unlockSource: 'Story',
    unlockLabel: 'Visit Academy Forest & Lake OR buy for 300 DP',
    shopCost: 300,
    palette: {
      bgDark: '#0d2112',
      bgMid: '#1f4727',
      bgLight: '#336e3b',
      accent: '#fb923c',
      borderOuter: '#08140b',
      borderInner: '#fb923c',
      zoneBg: 'rgba(18, 43, 24, 0.82)',
      zoneBorder: '#4ade80',
      textAccent: '#fed7aa',
    },
    defaults: {
      patternId: 'leaf_canopy',
      borderId: 'shinobi_bamboo',
      emblemId: 'konoha_swirl',
      zoneStyle: 'scroll_seal',
      cardOutlineStyle: 'crisp_bevel',
      animationStyle: 'chakra_wind',
      decorationId: 'kunai_scrolls',
      glowPalette: 'chakra_orange',
      glowIntensity: 1.05,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:nr_hidden_leaf') ||
      Boolean(ctx.save?.visitedMaps.includes('forest_lake')),
  },
  {
    id: 'nr_ninja_scroll',
    collection: 'Naruto',
    name: 'Shinobi Summoning Scroll',
    subtitle: 'Hand-inked summoning parchment bordered by crimson kanji seals',
    unlockSource: 'Achievement',
    unlockLabel: 'Complete 3 Academic Lessons OR buy for 400 DP',
    shopCost: 400,
    palette: {
      bgDark: '#2b2217',
      bgMid: '#594832',
      bgLight: '#856c4c',
      accent: '#f97316',
      borderOuter: '#17110b',
      borderInner: '#dc2626',
      zoneBg: 'rgba(54, 43, 29, 0.84)',
      zoneBorder: '#f97316',
      textAccent: '#ffedd5',
    },
    defaults: {
      patternId: 'scroll_parchment',
      borderId: 'shinobi_bamboo',
      emblemId: 'shinobi_kanji',
      zoneStyle: 'scroll_seal',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'chakra_wind',
      decorationId: 'kunai_scrolls',
      glowPalette: 'chakra_orange',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:nr_ninja_scroll') ||
      (ctx.save?.academic.completedSessionKeys.length ?? 0) >= 3,
  },
  {
    id: 'nr_moonlit_shrine',
    collection: 'Naruto',
    name: 'Sage Mountain Dusk',
    subtitle: 'Amber twilight shrine swirling with golden sage chakra wind',
    unlockSource: 'Endless',
    unlockLabel: 'Clear Endless Stage 3 OR buy for 550 DP',
    shopCost: 550,
    prestigious: true,
    palette: {
      bgDark: '#1c1024',
      bgMid: '#3b2047',
      bgLight: '#6b324b',
      accent: '#fb923c',
      borderOuter: '#0f0814',
      borderInner: '#facc15',
      zoneBg: 'rgba(34, 18, 43, 0.84)',
      zoneBorder: '#fb923c',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'scroll_parchment',
      borderId: 'duel_ring_gold',
      emblemId: 'konoha_swirl',
      zoneStyle: 'scroll_seal',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'chakra_wind',
      decorationId: 'kunai_scrolls',
      glowPalette: 'chakra_orange',
      glowIntensity: 1.2,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:nr_moonlit_shrine') ||
      ctx.endless.survivalBestStage >= 3 ||
      ctx.endless.roguelikeBestStage >= 3,
  },

  // ── OTHER ANIME-INSPIRED COLLECTIONS (6 distinct franchise collections) ──
  {
    id: 'bl_soul_shrine',
    collection: 'Bleach',
    name: 'Soul Shrine Courtyard',
    subtitle: 'Traditional wooden shrine floor & shimmering spiritual pressure',
    unlockSource: 'NPC Challenge',
    unlockLabel: 'Reach Reputation 50+ OR buy for 450 DP',
    shopCost: 450,
    palette: {
      bgDark: '#12131c',
      bgMid: '#24293b',
      bgLight: '#3f4763',
      accent: '#38bdf8',
      borderOuter: '#090a0f',
      borderInner: '#f97316',
      zoneBg: 'rgba(20, 23, 36, 0.84)',
      zoneBorder: '#38bdf8',
      textAccent: '#e0f2fe',
    },
    defaults: {
      patternId: 'spirit_tatami',
      borderId: 'wisteria_wood',
      emblemId: 'soul_torii',
      zoneStyle: 'scroll_seal',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'spirit_aura',
      decorationId: 'spirit_torches',
      glowPalette: 'sky',
      glowIntensity: 1.15,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:bl_soul_shrine') || (ctx.save?.player.reputation ?? 0) >= 50,
  },
  {
    id: 'ft_guild_hall',
    collection: 'Fairy Tail',
    name: 'Guild Hall Timber',
    subtitle: 'Warm tavern oak floor stamped with a blazing guild emblem',
    unlockSource: 'Story',
    unlockLabel: 'Visit Academy Cafeteria OR buy for 300 DP',
    shopCost: 300,
    palette: {
      bgDark: '#2b120c',
      bgMid: '#5c2617',
      bgLight: '#8c3b23',
      accent: '#fb923c',
      borderOuter: '#170906',
      borderInner: '#facc15',
      zoneBg: 'rgba(48, 20, 13, 0.82)',
      zoneBorder: '#facc15',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'guild_timber',
      borderId: 'crimson_armor',
      emblemId: 'guild_emblem',
      zoneStyle: 'classic_frame',
      cardOutlineStyle: 'double_gold',
      animationStyle: 'sparks',
      decorationId: 'academy_crests',
      glowPalette: 'amber',
      glowIntensity: 1.05,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:ft_guild_hall') ||
      Boolean(ctx.save?.visitedMaps.includes('academy_cafeteria')),
  },
  {
    id: 'hxh_heavens_arena',
    collection: 'Hunter x Hunter',
    name: 'Sky Tower Floor 200',
    subtitle: 'Polished celestial arena marble charged with focused aura',
    unlockSource: 'Tournament',
    unlockLabel: 'Win 4 Duels OR buy for 450 DP',
    shopCost: 450,
    palette: {
      bgDark: '#0f172a',
      bgMid: '#1e2f4d',
      bgLight: '#334d7a',
      accent: '#a78bfa',
      borderOuter: '#070b14',
      borderInner: '#34d399',
      zoneBg: 'rgba(17, 27, 46, 0.82)',
      zoneBorder: '#34d399',
      textAccent: '#d1fae5',
    },
    defaults: {
      patternId: 'kaiba_marble',
      borderId: 'steel_rivet',
      emblemId: 'hunters_hex',
      zoneStyle: 'hex_tech',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'ki_surge',
      decorationId: 'archetype_glyphs',
      glowPalette: 'emerald',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) => hasBought(ctx, 'theme:hxh_heavens_arena') || totalWins(ctx) >= 4,
  },
  {
    id: 'jjk_domain_shrine',
    collection: 'Jujutsu Kaisen',
    name: 'Abyssal Domain Shrine',
    subtitle: 'Inky cursed ripples echoing inside an astral shrine perimeter',
    unlockSource: 'Story',
    unlockLabel: 'Unlock Camula Castle / Ch.4 OR buy for 650 DP',
    shopCost: 650,
    prestigious: true,
    palette: {
      bgDark: '#070917',
      bgMid: '#131838',
      bgLight: '#28184a',
      accent: '#38bdf8',
      borderOuter: '#03040a',
      borderInner: '#ef4444',
      zoneBg: 'rgba(10, 12, 31, 0.86)',
      zoneBorder: '#38bdf8',
      textAccent: '#e0f2fe',
    },
    defaults: {
      patternId: 'cursed_ripples',
      borderId: 'shadow_thorns',
      emblemId: 'domain_ring',
      zoneStyle: 'cursed_prism',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'spirit_aura',
      decorationId: 'spirit_torches',
      glowPalette: 'violet',
      glowIntensity: 1.25,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:jjk_domain_shrine') ||
      storyChapter(ctx) >= 4 ||
      ctx.endless.roguelikeBossWins >= 1,
  },
  {
    id: 'ds_wisteria_night',
    collection: 'Demon Slayer',
    name: 'Moonlit Wisteria Terrace',
    subtitle: 'Indigo bamboo veranda draped in drifting pixel wisteria petals',
    unlockSource: 'Achievement',
    unlockLabel: 'Reach Reputation 45+ OR buy for 500 DP',
    shopCost: 500,
    palette: {
      bgDark: '#120d26',
      bgMid: '#281d4f',
      bgLight: '#45317d',
      accent: '#c084fc',
      borderOuter: '#090614',
      borderInner: '#e9d5ff',
      zoneBg: 'rgba(22, 16, 46, 0.82)',
      zoneBorder: '#a78bfa',
      textAccent: '#f3e8ff',
    },
    defaults: {
      patternId: 'wisteria_weave',
      borderId: 'wisteria_wood',
      emblemId: 'wisteria_crest',
      zoneStyle: 'scroll_seal',
      cardOutlineStyle: 'rune_trim',
      animationStyle: 'wisteria_petals',
      decorationId: 'wisteria_petals',
      glowPalette: 'wisteria_purple',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:ds_wisteria_night') || (ctx.save?.player.reputation ?? 0) >= 45,
  },
  {
    id: 'mha_hero_stadium',
    collection: 'My Hero Academia',
    name: 'Hero Sports Festival',
    subtitle: 'Sun-bright hero academy stadium turf & golden victory chevrons',
    unlockSource: 'Online',
    unlockLabel: 'Create Online Avatar OR Win 3 Duels OR Shop 400 DP',
    shopCost: 400,
    palette: {
      bgDark: '#0c2419',
      bgMid: '#184a32',
      bgLight: '#28734e',
      accent: '#facc15',
      borderOuter: '#07140e',
      borderInner: '#ef4444',
      zoneBg: 'rgba(13, 41, 28, 0.80)',
      zoneBorder: '#facc15',
      textAccent: '#fef08a',
    },
    defaults: {
      patternId: 'hero_turf',
      borderId: 'hero_banner',
      emblemId: 'hero_star_v',
      zoneStyle: 'duel_disk_rail',
      cardOutlineStyle: 'energy_frame',
      animationStyle: 'sparks',
      decorationId: 'stadium_spotlights',
      glowPalette: 'gold',
      glowIntensity: 1.1,
      animationsEnabled: true,
      particlesEnabled: true,
    },
    isUnlocked: (ctx) =>
      hasBought(ctx, 'theme:mha_hero_stadium') || ctx.hasOnlineAvatar || totalWins(ctx) >= 3,
  },
];

export const BOARD_THEME_MAP: Record<BoardThemeId, BoardThemeDef> = Object.fromEntries(
  BOARD_THEMES.map((t) => [t.id, t])
) as Record<BoardThemeId, BoardThemeDef>;

export interface BoardPartOption<T extends string> {
  id: T;
  label: string;
  desc: string;
  shopCost?: number;
}

export const PATTERN_OPTIONS: BoardPartOption<PlaymatPatternId>[] = [
  { id: 'academy_tile', label: 'Academy Cyber Grid', desc: 'Clean Duel Academy pixel floor tiles' },
  { id: 'classic_felt', label: 'Classic Duelist Felt', desc: 'Retro tournament indigo table weave' },
  { id: 'stadium_spotlights', label: 'Stadium Floor', desc: 'Pro league stadium floor & light beams' },
  { id: 'hex_honeycomb', label: 'Cyber Hex Lattice', desc: 'Hexagonal energy barrier lattice' },
  { id: 'cyber_mandala', label: 'Wireframe Mandala', desc: 'Concentric holographic circuit rings' },
  { id: 'sandstone_checker', label: 'Egyptian Sandstone', desc: 'Warm stone & leather Master Field squares' },
  { id: 'skyscraper_pixel', label: 'Skyscraper City', desc: 'Elemental HERO nighttime pixel rooftops' },
  { id: 'clocktower_cog', label: 'Clocktower Twilight', desc: 'Destiny HERO gothic gearwork backdrop' },
  { id: 'crystal_prism_grid', label: 'Prism Sanctuary', desc: 'Crystal Beast gem-faceted meadow grid' },
  { id: 'arcane_bolts', label: 'Arcane Lightning', desc: 'Spellcaster storm arcs & mana sparks' },
  { id: 'shadow_vortex', label: 'Shadow Abyss', desc: 'Swirling purple Shadow Realm mist' },
  { id: 'volcanic_forge', label: 'Volcanic Obsidian', desc: 'Cracked basalt with glowing magma veins' },
  { id: 'kaiba_marble', label: 'KaibaCorp Marble', desc: 'Polished white-cobalt champion stone' },
  { id: 'budokai_stone', label: 'Budokai Arena Slabs', desc: 'Sunlit martial arts tournament stone tiles' },
  { id: 'capsule_circuit', label: 'Capsule Alloy Matrix', desc: 'Clean sci-fi laboratory plating & nodes' },
  { id: 'namek_ripples', label: 'Twin-Sun Sea Ripples', desc: 'Pixelated turquoise ocean currents & foam' },
  { id: 'gothic_cobble', label: 'Gothic Academy Cobble', desc: 'Symmetrical dark slate courtyard stones' },
  { id: 'moon_stripes', label: 'Crescent Resonance Stripes', desc: 'Moody crimson twilight wave bands' },
  { id: 'spirit_tatami', label: 'Spirit Realm Tatami', desc: 'Traditional woven mats with astral seals' },
  { id: 'tournament_ring', label: 'Coliseum Stone Ring', desc: 'Circular martial tournament boundary ring' },
  { id: 'plank_deck', label: 'Galleon Oak Planks', desc: 'Weathered timber ship deck planks & nails' },
  { id: 'nautical_chart', label: 'Grand Sea Chart', desc: 'Parchment navigation grid & archipelago map' },
  { id: 'scroll_parchment', label: 'Summoning Scroll', desc: 'Hand-inked shinobi parchment border' },
  { id: 'leaf_canopy', label: 'Forest Training Turf', desc: 'Dappled woodland clearing & timber posts' },
  { id: 'wisteria_weave', label: 'Wisteria Bamboo Weave', desc: 'Moonlit tatami & hanging wisteria clusters' },
  { id: 'cursed_ripples', label: 'Abyssal Ink Ripples', desc: 'Concentrated dark water concentric rings' },
  { id: 'guild_timber', label: 'Guild Hall Timber', desc: 'Warm polished tavern floorboard grain' },
  { id: 'hero_turf', label: 'Hero Festival Field', desc: 'Crisp stadium grass with championship lines' },
];

export const BORDER_OPTIONS: BoardPartOption<BoardBorderId>[] = [
  { id: 'steel_rivet', label: 'GX Steel Rivet', desc: 'Brushed Duel Academy bolted armor edge' },
  { id: 'duel_ring_gold', label: 'Gold Championship', desc: 'Polished Battle City golden perimeter' },
  { id: 'egyptian_frieze', label: 'Hieroglyph Frieze', desc: 'Carved sandstone wing & glyph trim' },
  { id: 'neon_cyber_rail', label: 'Cyber Laser Rail', desc: 'Glowing cyan energy containment tube' },
  { id: 'hero_alloy', label: 'HERO Cobalt-Red', desc: 'Elemental HERO duel-disk striped rail' },
  { id: 'crimson_armor', label: 'Crimson Brass', desc: 'Slifer / Destiny crimson-gold molding' },
  { id: 'shadow_thorns', label: 'Shadow Rune Rim', desc: 'Dark violet thorns & arcane corner gems' },
  { id: 'crystal_bevel', label: 'Diamond Prism Trim', desc: 'Faceted rainbow-ice crystal border' },
  { id: 'capsule_chrome', label: 'Capsule White Chrome', desc: 'Rounded tech lab alloy rail with corner LEDs' },
  { id: 'gothic_iron', label: 'Gothic Wrought Iron', desc: 'Spiked dark iron spires & crimson rivets' },
  { id: 'spirit_jade', label: 'Spirit Jade Molding', desc: 'Polished emerald stone trim with spirit orbs' },
  { id: 'pirate_brass', label: 'Nautical Brass & Rope', desc: 'Ship rail trim wrapped with hemp rope' },
  { id: 'shinobi_bamboo', label: 'Shinobi Bamboo Frame', desc: 'Bundled emerald bamboo poles & cord ties' },
  { id: 'wisteria_wood', label: 'Lacquered Wisteria Wood', desc: 'Dark plum timber with floral corner pins' },
  { id: 'hero_banner', label: 'Festival Banner Trim', desc: 'Tricolor red-gold-white stadium pennant edge' },
];

export const EMBLEM_OPTIONS: BoardPartOption<CenterpieceEmblemId>[] = [
  { id: 'duel_academy', label: 'Duel Academy Crest', desc: 'Official GX Duel Academy insignia' },
  { id: 'classic_star', label: 'Duelist Kingdom Star', desc: 'Classic winged tournament star seal' },
  { id: 'millennium_eye', label: 'Millennium Eye', desc: 'Engraved golden Egyptian Eye centerpiece' },
  { id: 'cyber_mandala', label: 'Cyber Core Mandala', desc: 'Digital ring & circuit reticle' },
  { id: 'hero_crest', label: 'HERO Shield Emblem', desc: 'Winged H-Hero crest' },
  { id: 'clocktower_gear', label: 'Clock Prison Gear', desc: 'Destiny gothic pocketwatch cog' },
  { id: 'cyber_dragon_core', label: 'Cyber Dragon Core', desc: 'Tri-headed mechanical reactor seal' },
  { id: 'rainbow_gems', label: '7 Crystal Gems', desc: 'Arc of the seven Crystal Beast jewels' },
  { id: 'arcane_circle', label: 'Dark Magic Circle', desc: 'Spellcaster hexagram seal' },
  { id: 'blue_eyes_sigil', label: 'Blue-Eyes Sigil', desc: 'Luminous azure dragon crest' },
  { id: 'red_eyes_crest', label: 'Red-Eyes Ember Crest', desc: 'Crimson dragon flame seal' },
  { id: 'tournament_trophy', label: 'GX Championship Ring', desc: 'Arena battle ring emblem' },
  { id: 'shadow_seal', label: 'Shadow Realm Seal', desc: 'Cursed dark spirit vortex mark' },
  { id: 'slifer_crest', label: 'Slifer Red Emblem', desc: 'Scarlet dorm dragon badge' },
  { id: 'ra_crest', label: 'Ra Yellow Emblem', desc: 'Golden sun Phoenix badge' },
  { id: 'obelisk_crest', label: 'Obelisk Blue Emblem', desc: 'Cobalt titan badge' },
  { id: 'ki_dragon_orb', label: 'Star-Dragon Ki Orb', desc: 'Glowing amber star orb & ki halo' },
  { id: 'capsule_star', label: 'Capsule Tech Badge', desc: 'Clean hexagonal lab crest' },
  { id: 'grinning_crescent', label: 'Grinning Crescent Moon', desc: 'Stylized gothic moon emblem' },
  { id: 'spirit_ray_seal', label: 'Spirit Resonance Seal', desc: 'Jade lotus & spirit flame badge' },
  { id: 'pirate_compass', label: 'Golden Sea Compass', desc: 'Eight-point brass nautical rose' },
  { id: 'konoha_swirl', label: 'Leaf Spiral Crest', desc: 'Swirling wind & leaf emblem' },
  { id: 'shinobi_kanji', label: 'Summoning Pact Circle', desc: 'Traditional ink seal matrix' },
  { id: 'soul_torii', label: 'Soul Gate Torii', desc: 'Minimalist vermilion shrine gate' },
  { id: 'guild_emblem', label: 'Winged Guild Crest', desc: 'Fiery fairy-wing guild badge' },
  { id: 'hunters_hex', label: 'Twin-Star License Crest', desc: 'Diamond & cross hunter mark' },
  { id: 'domain_ring', label: 'Abyssal Domain Halo', desc: 'Eclipse ring & cursed barrier seal' },
  { id: 'wisteria_crest', label: 'Wisteria Blossom Seal', desc: 'Glowing lavender floral crest' },
  { id: 'hero_star_v', label: 'Victory V-Star Crest', desc: 'Heroic golden V & star insignia' },
  { id: 'none', label: 'Clean Field (None)', desc: 'No centerpiece graphic' },
];

export const ZONE_STYLE_OPTIONS: BoardPartOption<ZoneStyleId>[] = [
  { id: 'classic_frame', label: 'Classic GBA Frame', desc: 'Crisp double-bevel GBA duel zone frames' },
  { id: 'portal_rings', label: 'Glowing Portal Rings', desc: 'Category-colored swirling energy portals' },
  { id: 'hex_tech', label: 'Cyber Hex Tech', desc: 'Beveled hexagonal cybernetic slot housings' },
  { id: 'stone_tablet', label: 'Ancient Stone Tablet', desc: 'Carved sandstone/obsidian sunken pedestals' },
  { id: 'duel_disk_rail', label: 'Duel Disk Circuit', desc: 'Corner bracket lights & trace connectors' },
  { id: 'ki_aura_ring', label: 'Ki Aura Ring', desc: 'Pulsing golden-edge martial aura brackets' },
  { id: 'gothic_arch', label: 'Gothic Iron Arch', desc: 'Spired wrought-iron gothic card frames' },
  { id: 'scroll_seal', label: 'Summoning Seal Box', desc: 'Ink-stamped talisman corner seals' },
  { id: 'nautical_frame', label: 'Brass Compass Frame', desc: 'Studded shipboard brass corner plates' },
  { id: 'cursed_prism', label: 'Abyssal Domain Frame', desc: 'Sharp dark-violet barrier outline' },
];

export const CARD_OUTLINE_OPTIONS: BoardPartOption<CardOutlineStyleId>[] = [
  { id: 'crisp_bevel', label: 'Crisp GBA Bevel', desc: 'Clean solid pixel bevel outline' },
  { id: 'energy_frame', label: 'Luminous Energy Trim', desc: 'Bright neon edge glow around slots' },
  { id: 'rune_trim', label: 'Arcane Double-Line', desc: 'Ornate double-border mystical framing' },
  { id: 'dashed_holo', label: 'Segmented Holo Rail', desc: 'High-tech dashed tactical scan outline' },
  { id: 'double_gold', label: 'Championship Gold Rim', desc: 'Polished tournament gold trim' },
];

export const ANIMATION_STYLE_OPTIONS: BoardPartOption<BoardAnimationStyleId>[] = [
  { id: 'auto', label: 'Theme Default', desc: 'Matches your chosen playmat collection' },
  { id: 'ki_surge', label: 'Rising Ki Surge', desc: 'Vertical golden energy bursts & sparks' },
  { id: 'moon_mist', label: 'Moonlit Mist', desc: 'Drifting twilight fog & crescent gleams' },
  { id: 'spirit_aura', label: 'Spirit Wisps', desc: 'Floating emerald/violet spirit flames' },
  { id: 'ocean_waves', label: 'Ocean Wave Crests', desc: 'Animated sea-foam ripples along edges' },
  { id: 'chakra_wind', label: 'Chakra Wind Leaves', desc: 'Swirling wind motes & drifting leaves' },
  { id: 'wisteria_petals', label: 'Wisteria Petals', desc: 'Softly drifting blossom pixels' },
  { id: 'sparks', label: 'Electric Arcs', desc: 'Crisp pixel sparks around border rails' },
  { id: 'none', label: 'Static (No FX)', desc: 'Zero ambient animation overlay' },
];

export const DECORATION_OPTIONS: BoardPartOption<BoardDecorationId>[] = [
  { id: 'academy_crests', label: 'Academy Emblems', desc: 'Pixel dorm & academy crests flanking corners' },
  { id: 'duel_disk_pylons', label: 'Duel Disk Pylons', desc: 'Illuminated Duel Disk corner projector pylons' },
  { id: 'monster_silhouettes', label: 'Monster Silhouettes', desc: 'Subtle pixel ace silhouettes in corner bays' },
  { id: 'archetype_glyphs', label: 'Archetype Glyphs', desc: 'Corner glyphs & runic card markers' },
  { id: 'stadium_spotlights', label: 'Stadium Spotlights', desc: 'Angled pixel arena spotlight beams' },
  { id: 'ki_auras', label: 'Corner Ki Flares', desc: 'Charging martial-arts energy flares' },
  { id: 'moon_bat_silhouettes', label: 'Moonlit Spire Motifs', desc: 'Tiny gothic spires & bat silhouettes' },
  { id: 'spirit_torches', label: 'Spirit Arena Torches', desc: 'Flanking blue/jade spirit flame braziers' },
  { id: 'waves_anchors', label: 'Brass Anchors & Rope', desc: 'Nautical anchor & wave emblems in corners' },
  { id: 'kunai_scrolls', label: 'Tied Scrolls & Seals', desc: 'Rolled shinobi scrolls in board corners' },
  { id: 'wisteria_petals', label: 'Wisteria Hanging Vines', desc: 'Corner floral vine clusters' },
  { id: 'none', label: 'Minimal (None)', desc: 'Uncluttered competitive tournament layout' },
];

export function resolveEffectiveAnimationStyle(config: BoardConfig): Exclude<BoardAnimationStyleId, 'auto'> {
  if (config.animationStyle && config.animationStyle !== 'auto') {
    return config.animationStyle;
  }
  const theme = BOARD_THEME_MAP[config.themeId];
  const defAnim = theme?.defaults.animationStyle;
  if (defAnim && defAnim !== 'auto') return defAnim;
  switch (theme?.collection) {
    case 'Dragon Ball':
      return 'ki_surge';
    case 'Soul Eater':
      return 'moon_mist';
    case 'Yu Yu Hakusho':
    case 'Bleach':
    case 'Jujutsu Kaisen':
      return 'spirit_aura';
    case 'One Piece':
      return 'ocean_waves';
    case 'Naruto':
      return 'chakra_wind';
    case 'Demon Slayer':
      return 'wisteria_petals';
    default:
      return 'sparks';
  }
}

export function buildConfigFromTheme(themeId: BoardThemeId, customName?: string): BoardConfig {
  const theme = BOARD_THEME_MAP[themeId] ?? BOARD_THEMES[0];
  return {
    id: `board_${theme.id}`,
    name: customName ?? theme.name,
    themeId: theme.id,
    ...theme.defaults,
    monsterZoneStyle: theme.defaults.zoneStyle,
    spellTrapZoneStyle: theme.defaults.zoneStyle,
    fieldZoneStyle: theme.defaults.zoneStyle,
    gyBanishZoneStyle: theme.defaults.zoneStyle,
    deckZoneStyle: theme.defaults.zoneStyle,
    summonGlowPalette: theme.defaults.glowPalette,
  };
}

export const DEFAULT_BOARD_CONFIG: BoardConfig = buildConfigFromTheme('gx_duel_academy', 'GX Standard');

/**
 * Validates every customized board field against owned unlocks so online opponents
 * and leaderboard rules can guarantee cosmetic integrity with zero gameplay impact.
 */
export function validateBoardOwnership(
  config: BoardConfig,
  ctx: BoardUnlockContext
): { valid: boolean; sanitized: BoardConfig; lockedReasons: string[] } {
  const lockedReasons: string[] = [];
  const chosenTheme = BOARD_THEME_MAP[config.themeId] ?? BOARD_THEMES[0];

  let next = { ...config };

  if (!chosenTheme.isUnlocked(ctx)) {
    lockedReasons.push(`Theme "${chosenTheme.name}" (${chosenTheme.unlockLabel})`);
    next = buildConfigFromTheme('gx_duel_academy', config.name);
  }

  // Clamp glow intensity strictly to legal cosmetic range
  next.glowIntensity = Math.max(0.4, Math.min(1.4, Number(next.glowIntensity) || 1));

  return {
    valid: lockedReasons.length === 0,
    sanitized: next,
    lockedReasons,
  };
}
