/**
 * Dedicated localStorage persistence for custom Character Locker presets
 * (with separate Story vs Online wardrobe outfit slots) and Saved Color Palettes.
 */

import type {
  CharacterAppearance,
  SavedCharacterPreset,
  SavedColorPalette,
} from '../types/game';
import { normalizeAppearance } from '../data/appearance';

const LOCKER_KEY = 'ygo_duelist_unbound_char_locker_v1';
const PALETTES_KEY = 'ygo_duelist_unbound_color_palettes_v1';

export function listCharacterPresets(
  scopeFilter?: 'story' | 'online' | 'all'
): SavedCharacterPreset[] {
  try {
    const raw = localStorage.getItem(LOCKER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedCharacterPreset[];
    if (!Array.isArray(parsed)) return [];
    const normalized = parsed.map((p) => ({
      ...p,
      scope: p.scope ?? ('shared' as const),
      appearance: normalizeAppearance(p.appearance),
    }));
    if (!scopeFilter || scopeFilter === 'all') return normalized;
    return normalized.filter(
      (p) => p.scope === scopeFilter || p.scope === 'shared'
    );
  } catch {
    return [];
  }
}

export function saveCharacterPreset(
  name: string,
  appearance: CharacterAppearance,
  scope: 'story' | 'online' | 'shared' = 'shared'
): SavedCharacterPreset[] {
  const list = listCharacterPresets('all');
  const entry: SavedCharacterPreset = {
    id: `char_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Duelist',
    createdAt: new Date().toISOString(),
    scope,
    appearance: normalizeAppearance(appearance),
  };
  const next = [entry, ...list].slice(0, 24);
  try {
    localStorage.setItem(LOCKER_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  return next;
}

export function renameCharacterPreset(id: string, newName: string): SavedCharacterPreset[] {
  const clean = newName.trim();
  if (!clean) return listCharacterPresets('all');
  const next = listCharacterPresets('all').map((p) =>
    p.id === id ? { ...p, name: clean.slice(0, 18) } : p
  );
  try {
    localStorage.setItem(LOCKER_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteCharacterPreset(id: string): SavedCharacterPreset[] {
  const next = listCharacterPresets('all').filter((p) => p.id !== id);
  try {
    localStorage.setItem(LOCKER_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

/* ==================== SAVED COLOR PALETTES ==================== */
export const BUILTIN_COLOR_PALETTES: SavedColorPalette[] = [
  {
    id: 'builtin_slifer',
    name: 'Slifer Crimson',
    hairColor: '#7f4d28',
    hairHighlightColor: '#3b281c',
    eyeColor: '#6e3a18',
    topColor: '#c9232c',
    topTrimColor: '#1d2230',
    shirtColor: '#222633',
    undershirtColor: '#222633',
    jacketColor: '#c9232c',
    bottomColor: '#e2e8f0',
    shoeColor: '#a81c24',
    diskAccentColor: '#e11d48',
    pieceColors: {
      top: { primary: '#c9232c', secondary: '#1d2230', accent: '#facc15' },
      shoes: { primary: '#a81c24', secondary: '#f8fafc', accent: '#1d2230' },
    },
    pieceMaterials: { top: 'matte', shoes: 'leather', wrist: 'metallic' },
  },
  {
    id: 'builtin_ra',
    name: 'Ra Sovereign',
    hairColor: '#2856a8',
    hairHighlightColor: '#4f9be8',
    eyeColor: '#1e8a5b',
    topColor: '#e0a622',
    topTrimColor: '#1d2230',
    shirtColor: '#f8fafc',
    undershirtColor: '#f8fafc',
    jacketColor: '#e0a622',
    bottomColor: '#262d3d',
    shoeColor: '#5c3d16',
    diskAccentColor: '#eab308',
    pieceColors: {
      top: { primary: '#e0a622', secondary: '#1d2230', accent: '#fff0a8' },
      belt: { primary: '#4a3219', secondary: '#facc15', accent: '#eab308' },
    },
    pieceMaterials: { top: 'silk', bottom: 'matte', belt: 'leather' },
  },
  {
    id: 'builtin_obelisk',
    name: 'Obelisk Royal',
    hairColor: '#d9a441',
    hairHighlightColor: '#fff0a8',
    eyeColor: '#1d6bd4',
    topColor: '#2452a8',
    topTrimColor: '#f1f5f9',
    shirtColor: '#f8fafc',
    undershirtColor: '#f8fafc',
    jacketColor: '#2452a8',
    bottomColor: '#1b2742',
    shoeColor: '#1b3873',
    diskAccentColor: '#38bdf8',
    pieceColors: {
      top: { primary: '#2452a8', secondary: '#f1f5f9', accent: '#38bdf8' },
      jacket: { primary: '#1d3f85', secondary: '#f1f5f9', accent: '#93c5fd' },
    },
    pieceMaterials: { top: 'silk', jacket: 'silk', wrist: 'metallic' },
  },
  {
    id: 'builtin_shadow',
    name: 'Shadow Rider',
    hairColor: '#b8c4d4',
    hairHighlightColor: '#6c4ba6',
    eyeColor: '#c8233a',
    topColor: '#202436',
    topTrimColor: '#6c4ba6',
    shirtColor: '#12151f',
    undershirtColor: '#12151f',
    jacketColor: '#1b1429',
    bottomColor: '#1a1e2e',
    shoeColor: '#2b2242',
    diskAccentColor: '#a855f7',
    pieceColors: {
      top: { primary: '#202436', secondary: '#6c4ba6', accent: '#c084fc' },
      jacket: { primary: '#1b1429', secondary: '#a855f7', accent: '#facc15' },
    },
    pieceMaterials: { jacket: 'leather', bottom: 'leather', wrist: 'cyber' },
  },
  {
    id: 'builtin_cyber',
    name: 'Cyber End Chrome',
    hairColor: '#cbd5e1',
    hairHighlightColor: '#38bdf8',
    eyeColor: '#38bdf8',
    topColor: '#1e293b',
    topTrimColor: '#38bdf8',
    shirtColor: '#0f172a',
    undershirtColor: '#0f172a',
    jacketColor: '#0f172a',
    bottomColor: '#1e293b',
    shoeColor: '#334155',
    diskAccentColor: '#38bdf8',
    pieceColors: {
      top: { primary: '#1e293b', secondary: '#38bdf8', accent: '#e2e8f0' },
      jacket: { primary: '#0f172a', secondary: '#38bdf8', accent: '#f43f5e' },
    },
    pieceMaterials: { top: 'cyber', jacket: 'cyber', shoes: 'metallic', wrist: 'cyber' },
  },
];

export function listSavedPalettes(): SavedColorPalette[] {
  try {
    const raw = localStorage.getItem(PALETTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedColorPalette[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveColorPalette(
  name: string,
  appearance: CharacterAppearance
): SavedColorPalette[] {
  const list = listSavedPalettes();
  const entry: SavedColorPalette = {
    id: `pal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim() || `Palette ${list.length + 1}`,
    hairColor: appearance.hairColor,
    hairHighlightColor: appearance.hairHighlightColor,
    eyeColor: appearance.eyeColor,
    topColor: appearance.topColor,
    topTrimColor: appearance.topTrimColor,
    shirtColor: appearance.shirtColor,
    undershirtColor: appearance.undershirtColor ?? appearance.shirtColor,
    jacketColor: appearance.jacketColor,
    bottomColor: appearance.bottomColor,
    shoeColor: appearance.shoeColor,
    diskAccentColor: appearance.diskAccentColor,
    pieceColors: appearance.pieceColors
      ? JSON.parse(JSON.stringify(appearance.pieceColors))
      : undefined,
    pieceMaterials: appearance.pieceMaterials
      ? { ...appearance.pieceMaterials }
      : undefined,
  };
  const next = [entry, ...list].slice(0, 14);
  try {
    localStorage.setItem(PALETTES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function applyColorPalette(
  base: CharacterAppearance,
  pal: SavedColorPalette
): CharacterAppearance {
  const nextShirt = pal.undershirtColor ?? pal.shirtColor;
  return normalizeAppearance({
    ...base,
    hairColor: pal.hairColor,
    hairHighlightColor: pal.hairHighlightColor,
    eyeColor: pal.eyeColor,
    topColor: pal.topColor,
    topTrimColor: pal.topTrimColor,
    shirtColor: pal.shirtColor,
    undershirtColor: nextShirt,
    jacketColor: pal.jacketColor ?? pal.topColor,
    bottomColor: pal.bottomColor,
    shoeColor: pal.shoeColor,
    diskAccentColor: pal.diskAccentColor,
    pieceColors: pal.pieceColors
      ? JSON.parse(JSON.stringify(pal.pieceColors))
      : {},
    pieceMaterials: pal.pieceMaterials
      ? { ...pal.pieceMaterials }
      : {},
  });
}

export function deleteColorPalette(id: string): SavedColorPalette[] {
  const next = listSavedPalettes().filter((p) => p.id !== id);
  try {
    localStorage.setItem(PALETTES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
