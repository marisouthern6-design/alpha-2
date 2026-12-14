/**
 * Persistent storage for Customizable Duel Boards, Saved Presets & Cosmetic Shop Purchases.
 * Uses separate localStorage keys so Story Mode saves and Endless data stay 100% intact.
 */
import {
  BOARD_THEMES,
  type BoardConfig,
  type BoardPreset,
  type BoardThemeId,
  type BoardUnlockContext,
  buildConfigFromTheme,
  DEFAULT_BOARD_CONFIG,
  validateBoardOwnership,
} from '../data/duelBoards';
import type { SaveData } from '../types/game';
import {
  type EndlessRecords,
  loadEndlessRecords,
} from './modeStorage';
import {
  ensureCanonicalFromExisting,
  loadOnlineProfile,
} from './canonicalCharacter';

const ACTIVE_BOARD_KEY = 'duelist_unbound_active_board_v1';
const BOARD_PRESETS_KEY = 'duelist_unbound_board_presets_v1';
const BOARD_SHOP_KEY = 'duelist_unbound_board_shop_v1';

export function loadPurchasedBoardItems(): string[] {
  try {
    const raw = localStorage.getItem(BOARD_SHOP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function savePurchasedBoardItems(ids: string[]): void {
  try {
    localStorage.setItem(BOARD_SHOP_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore quota errors
  }
}

export function loadBoardPresets(): BoardPreset[] {
  try {
    const raw = localStorage.getItem(BOARD_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BoardPreset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBoardPreset(name: string, config: BoardConfig, existingId?: string): BoardPreset {
  const list = loadBoardPresets();
  const id = existingId ?? `preset_${Date.now()}`;
  const cleanName = name.trim() || config.name || 'Custom Board';
  const entry: BoardPreset = {
    id,
    name: cleanName,
    updatedAt: new Date().toISOString(),
    config: { ...config, id, name: cleanName },
  };
  const next = existingId
    ? list.map((p) => (p.id === existingId ? entry : p))
    : [entry, ...list.slice(0, 11)];
  try {
    localStorage.setItem(BOARD_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return entry;
}

export function deleteBoardPreset(id: string): void {
  try {
    const next = loadBoardPresets().filter((p) => p.id !== id);
    localStorage.setItem(BOARD_PRESETS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}

export function loadActiveBoardConfig(): BoardConfig {
  try {
    const raw = localStorage.getItem(ACTIVE_BOARD_KEY);
    if (!raw) return DEFAULT_BOARD_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BoardConfig>;
    if (!parsed || !parsed.themeId) return DEFAULT_BOARD_CONFIG;
    const fallback = buildConfigFromTheme(parsed.themeId as BoardThemeId);
    return {
      ...fallback,
      ...parsed,
      glowIntensity: Math.max(0.4, Math.min(1.4, Number(parsed.glowIntensity ?? 1))),
    };
  } catch {
    return DEFAULT_BOARD_CONFIG;
  }
}

export function saveActiveBoardConfig(config: BoardConfig): void {
  try {
    localStorage.setItem(ACTIVE_BOARD_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function buildUnlockContext(
  save: SaveData | null,
  endless?: EndlessRecords
): BoardUnlockContext {
  const canon = ensureCanonicalFromExisting();
  const profile = canon ? loadOnlineProfile(canon) : null;
  return {
    save,
    endless: endless ?? loadEndlessRecords(),
    hasOnlineAvatar: Boolean(canon),
    onlineWins: profile?.wins ?? 0,
    purchasedIds: loadPurchasedBoardItems(),
  };
}

export function getValidatedActiveBoard(save: SaveData | null): BoardConfig {
  const raw = loadActiveBoardConfig();
  const ctx = buildUnlockContext(save);
  return validateBoardOwnership(raw, ctx).sanitized;
}

export function getNpcBoardConfig(npcId: string): BoardConfig {
  switch (npcId) {
    case 'jaden':
      return buildConfigFromTheme('elemental_hero', 'Jaden HERO Field');
    case 'zane':
      return buildConfigFromTheme('cyber_dragon', 'Kaiser Cyber Field');
    case 'chazz':
    case 'kaito':
      return buildConfigFromTheme('tournament_arena', 'Chazz Arena Field');
    case 'alexis':
      return buildConfigFromTheme('obelisk_blue', 'Alexis Obelisk Field');
    case 'syrus':
      return buildConfigFromTheme('slifer_red', 'Syrus Slifer Field');
    case 'crowler':
      return buildConfigFromTheme('ra_yellow', 'Crowler Ancient Field');
    case 'bastion':
      return buildConfigFromTheme('yyh_spirit_world', 'Bastion Elemental Field');
    case 'chumley':
      return buildConfigFromTheme('ft_guild_hall', 'Chumley Beast Field');
    case 'camula':
      return buildConfigFromTheme('se_crescent_moon', 'Camula Moonlit Gate');
    case 'nightshroud':
    case 'shadow_rider':
      return buildConfigFromTheme('shadow_realm', 'Shadow Rider Abyss');
    case 'kagemaru':
      return buildConfigFromTheme('jjk_domain_shrine', 'Sacred Beast Domain');
    case 'legend_mist_siren':
    case 'tidecrest_elder':
      return buildConfigFromTheme('ancient_egyptian', 'Tide Altar Field');
    case 'legend_priest_seto':
    case 'sanctuary_steward':
      return buildConfigFromTheme('blue_eyes', 'Obsidian Dragon Sanctum');
    case 'legend_dr_kronos':
    case 'cael_voss':
    case 'cael_voss_final':
    case 'cael_voss_unbound':
      return buildConfigFromTheme('cybernetic', 'Solid Vision Reactor');
    case 'legend_pharaoh_echo':
    case 'yugi_passenger':
      return buildConfigFromTheme('ancient_egyptian', 'Millennium Altar');
    case 'legend_apex_champion':
    case 'pro_arena_ace':
      return buildConfigFromTheme('tournament_arena', 'World Championship Ring');
    case 'renji':
      return buildConfigFromTheme('ra_yellow', 'Radiant Lightsworn Field');
    case 'soraia':
      return buildConfigFromTheme('obelisk_blue', 'Crystal Menagerie Field');
    case 'darius':
      return buildConfigFromTheme('slifer_red', 'Volcanic Forge Field');
    default:
      return buildConfigFromTheme('gx_duel_academy', 'Academy Standard');
  }
}

export function countUnlockedThemes(ctx: BoardUnlockContext): number {
  return BOARD_THEMES.filter((t) => t.isUnlocked(ctx)).length;
}
