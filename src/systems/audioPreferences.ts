/**
 * Persistent Yu-Gi-Oh! Franchise Soundtrack Preferences, Presets, Custom Playlists,
 * Global Audio/UI Options, and IndexedDB User-Provided Audio File Manager.
 */

import {
  type FranchiseSeriesId,
  SERIES_INFO,
  SOUNDTRACK_CATALOG,
  TRACK_MAP,
  type TrackId,
} from '../audio/soundtrack';
import { DEFAULT_SETTINGS } from './saveSystem';
import type { GameSettings } from '../types/game';

export type SoundtrackPresetId =
  | 'duelist_unbound_anime'
  | 'gx_experience'
  | 'classic_yugioh'
  | '5ds_experience'
  | 'franchise_shuffle'
  | 'custom_playlist';

export interface CustomPlaylist {
  id: string;
  name: string;
  trackIds: TrackId[];
}

export interface AudioPreferences {
  presetId: SoundtrackPresetId;
  enabledSeries: FranchiseSeriesId[];
  preferredOverworldIds: TrackId[];
  preferredDuelIds: TrackId[];
  shuffleOverworld: boolean;
  shuffleDuel: boolean;
  customPlaylists: CustomPlaylist[];
  activeCustomPlaylistId: string;
  /** TrackIds that currently have a user-attached authorized audio blob in IndexedDB */
  customAudioTrackIds: TrackId[];
  /** Metadata names for user-attached audio files */
  customAudioLabels: Record<string, string>;
  /** Shared audio & UI options mirrored to Title Options + Save settings */
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
  textSpeed: GameSettings['textSpeed'];
  showTouchControls: GameSettings['showTouchControls'];
  lcdScanlines: boolean;
  speedrunMode: boolean;
  autoSkipCutscenes: boolean;
  holoQuality: NonNullable<GameSettings['holoQuality']>;
  holoReducedEffects: boolean;
  holoSummonSpeed: NonNullable<GameSettings['holoSummonSpeed']>;
  holoCombatSpeed: NonNullable<GameSettings['holoCombatSpeed']>;
}

const STORAGE_KEY = 'ygo_duelist_unbound_audio_prefs_v2';
const LEGACY_STORAGE_KEY = 'ygo_duelist_unbound_audio_prefs_v1';
const DB_NAME = 'ygo_duelist_unbound_audio_db';
const STORE_NAME = 'custom_tracks';

export const SOUNDTRACK_PRESETS: Array<{
  id: SoundtrackPresetId;
  name: string;
  desc: string;
}> = [
  {
    id: 'duelist_unbound_anime',
    name: 'Duelist Unbound Anime Mix (Default)',
    desc: 'Context-sensitive anime battle, campus, dorm, rival & boss soundtrack across 20 curated themes.',
  },
  {
    id: 'gx_experience',
    name: 'Classic GX Academy Mix',
    desc: 'Preserves the original Yu-Gi-Oh! GX Duel Academy synth arrangements.',
  },
  {
    id: 'classic_yugioh',
    name: 'Classic Yu-Gi-Oh!',
    desc: 'Favors Original Duel Monsters / Battle City compositions for exploration and duels.',
  },
  {
    id: '5ds_experience',
    name: "5D's Experience",
    desc: "High-tempo Synchro & Neo Domino synth-rock themes across menus, world, and duels.",
  },
  {
    id: 'franchise_shuffle',
    name: 'Entire Franchise Shuffle',
    desc: 'Enables all 9 Yu-Gi-Oh! series with randomized overworld & duel playlists.',
  },
  {
    id: 'custom_playlist',
    name: 'Custom Playlist',
    desc: 'Plays tracks from your active custom playlist and hand-picked enabled series.',
  },
];

export const ALL_SERIES_IDS: FranchiseSeriesId[] = SERIES_INFO.map((s) => s.id);

export function createDefaultAudioPreferences(): AudioPreferences {
  return {
    presetId: 'duelist_unbound_anime',
    enabledSeries: [...ALL_SERIES_IDS],
    preferredOverworldIds: ['anime_smile_bomb', 'anime_peaceful_message', 'anime_cheerful', 'anime_deathcity'],
    preferredDuelIds: [
      'anime_reach_out_truth',
      'anime_be_somewhere',
      'anime_number_one',
      'anime_jet_set_run',
      'anime_precipice_defeat',
      'anime_you_say_run',
    ],
    shuffleOverworld: false,
    shuffleDuel: false,
    customPlaylists: [
      {
        id: 'fav_mix',
        name: 'Duelist Unbound Favorites',
        trackIds: [
          'anime_rockman_kaze',
          'anime_skys_the_limit',
          'anime_smile_bomb',
          'anime_reach_out_truth',
          'anime_number_one',
          'anime_you_say_run',
        ],
      },
    ],
    activeCustomPlaylistId: 'fav_mix',
    customAudioTrackIds: [],
    customAudioLabels: {},
    bgmEnabled: DEFAULT_SETTINGS.bgmEnabled,
    sfxEnabled: DEFAULT_SETTINGS.sfxEnabled,
    bgmVolume: DEFAULT_SETTINGS.bgmVolume,
    sfxVolume: DEFAULT_SETTINGS.sfxVolume,
    textSpeed: DEFAULT_SETTINGS.textSpeed,
    showTouchControls: DEFAULT_SETTINGS.showTouchControls,
    lcdScanlines: Boolean(DEFAULT_SETTINGS.lcdScanlines),
    speedrunMode: Boolean(DEFAULT_SETTINGS.speedrunMode),
    autoSkipCutscenes: Boolean(DEFAULT_SETTINGS.autoSkipCutscenes),
    holoQuality: DEFAULT_SETTINGS.holoQuality ?? 'high',
    holoReducedEffects: Boolean(DEFAULT_SETTINGS.holoReducedEffects),
    holoSummonSpeed: DEFAULT_SETTINGS.holoSummonSpeed ?? 'normal',
    holoCombatSpeed: DEFAULT_SETTINGS.holoCombatSpeed ?? 'normal',
  };
}

export function loadAudioPreferences(): AudioPreferences {
  const def = createDefaultAudioPreferences();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Partial<AudioPreferences>;
        return {
          ...def,
          bgmEnabled: legacy.bgmEnabled ?? def.bgmEnabled,
          sfxEnabled: legacy.sfxEnabled ?? def.sfxEnabled,
          bgmVolume:
            typeof legacy.bgmVolume === 'number'
              ? Math.max(0, Math.min(1, legacy.bgmVolume))
              : def.bgmVolume,
          sfxVolume:
            typeof legacy.sfxVolume === 'number'
              ? Math.max(0, Math.min(1, legacy.sfxVolume))
              : def.sfxVolume,
          customAudioTrackIds: Array.isArray(legacy.customAudioTrackIds)
            ? legacy.customAudioTrackIds.filter((id) => Boolean(TRACK_MAP[id]))
            : [],
          customAudioLabels: legacy.customAudioLabels ?? {},
        };
      }
      return def;
    }
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    return {
      ...def,
      ...parsed,
      enabledSeries:
        Array.isArray(parsed.enabledSeries) && parsed.enabledSeries.length > 0
          ? parsed.enabledSeries.filter((s) => ALL_SERIES_IDS.includes(s))
          : def.enabledSeries,
      preferredOverworldIds: Array.isArray(parsed.preferredOverworldIds)
        ? parsed.preferredOverworldIds.filter((id) => Boolean(TRACK_MAP[id]))
        : def.preferredOverworldIds,
      preferredDuelIds: Array.isArray(parsed.preferredDuelIds)
        ? parsed.preferredDuelIds.filter((id) => Boolean(TRACK_MAP[id]))
        : def.preferredDuelIds,
      customPlaylists:
        Array.isArray(parsed.customPlaylists) && parsed.customPlaylists.length > 0
          ? parsed.customPlaylists
          : def.customPlaylists,
      customAudioTrackIds: Array.isArray(parsed.customAudioTrackIds)
        ? parsed.customAudioTrackIds.filter((id) => Boolean(TRACK_MAP[id]))
        : [],
      customAudioLabels: parsed.customAudioLabels ?? {},
      bgmVolume:
        typeof parsed.bgmVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.bgmVolume))
          : def.bgmVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : def.sfxVolume,
    };
  } catch {
    return def;
  }
}

export function saveAudioPreferences(next: AudioPreferences): AudioPreferences {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function applyPresetDefaults(
  current: AudioPreferences,
  presetId: SoundtrackPresetId
): AudioPreferences {
  if (presetId === 'duelist_unbound_anime') {
    return saveAudioPreferences({
      ...current,
      presetId,
      enabledSeries: [...ALL_SERIES_IDS],
      preferredOverworldIds: ['anime_smile_bomb', 'anime_peaceful_message', 'anime_cheerful', 'anime_deathcity'],
      preferredDuelIds: [
        'anime_reach_out_truth',
        'anime_be_somewhere',
        'anime_number_one',
        'anime_jet_set_run',
        'anime_precipice_defeat',
        'anime_you_say_run',
      ],
      shuffleOverworld: false,
      shuffleDuel: false,
    });
  }
  if (presetId === 'gx_experience') {
    return saveAudioPreferences({
      ...current,
      presetId,
      enabledSeries: [...ALL_SERIES_IDS],
      preferredOverworldIds: ['campus', 'harbor', 'campus_plaza', 'academy_interior', 'dormitories'],
      preferredDuelIds: ['duel_standard', 'duel_rival', 'duel_tournament', 'duel_boss'],
      shuffleOverworld: false,
      shuffleDuel: false,
    });
  }
  if (presetId === 'classic_yugioh') {
    return saveAudioPreferences({
      ...current,
      presetId,
      enabledSeries: ['dm', 'gx', 'movies'],
      preferredOverworldIds: ['dm_domino_streets'],
      preferredDuelIds: ['dm_battle_city_duel', 'dm_kaiba_rival', 'dm_pharaoh_destiny'],
      shuffleOverworld: false,
      shuffleDuel: true,
    });
  }
  if (presetId === '5ds_experience') {
    return saveAudioPreferences({
      ...current,
      presetId,
      enabledSeries: ['5ds', 'gx'],
      preferredOverworldIds: ['5ds_neo_domino_highway'],
      preferredDuelIds: ['5ds_clear_mind_duel', '5ds_fortune_cup', '5ds_crimson_signer_boss'],
      shuffleOverworld: false,
      shuffleDuel: true,
    });
  }
  if (presetId === 'franchise_shuffle') {
    const overworldAll = SOUNDTRACK_CATALOG.filter(
      (t) =>
        t.audioSource === 'synth_original' &&
        (t.franchiseCategory === 'overworld' || t.franchiseCategory === 'academy_location')
    ).map((t) => t.id);
    const duelAll = SOUNDTRACK_CATALOG.filter(
      (t) => t.audioSource === 'synth_original' && t.category === 'duels'
    ).map((t) => t.id);
    return saveAudioPreferences({
      ...current,
      presetId,
      enabledSeries: [...ALL_SERIES_IDS],
      preferredOverworldIds: overworldAll,
      preferredDuelIds: duelAll,
      shuffleOverworld: true,
      shuffleDuel: true,
    });
  }
  return saveAudioPreferences({
    ...current,
    presetId: 'custom_playlist',
  });
}

function pickRandom<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Resolves a scene-requested TrackId against active franchise presets, enabled series,
 * preferred overworld/duel playlists, and custom playlists.
 * Preserves GX Experience exact tracks by default.
 */
export function resolveSceneTrackWithPrefs(
  requested: TrackId,
  prefs: AudioPreferences
): TrackId {
  const spec = TRACK_MAP[requested];
  if (!spec) return requested;

  if (
    (prefs.presetId === 'duelist_unbound_anime' || prefs.presetId === 'gx_experience') &&
    !prefs.shuffleOverworld &&
    !prefs.shuffleDuel
  ) {
    // Still honor preferred series if user explicitly disabled GX
    if (prefs.enabledSeries.includes(spec.series)) {
      return requested;
    }
  }

  const enabled = new Set(prefs.enabledSeries);
  const isTrackPlayable = (id: TrackId): boolean => {
    const t = TRACK_MAP[id];
    if (!t) return false;
    if (!enabled.has(t.series)) return false;
    if (t.audioSource === 'external_placeholder') {
      return prefs.customAudioTrackIds.includes(id);
    }
    return true;
  };

  if (prefs.presetId === 'custom_playlist') {
    const activePl =
      prefs.customPlaylists.find((p) => p.id === prefs.activeCustomPlaylistId) ??
      prefs.customPlaylists[0];
    if (activePl) {
      const sameCategory = activePl.trackIds.filter((id) => {
        const t = TRACK_MAP[id];
        return t && t.category === spec.category && isTrackPlayable(id);
      });
      const anyPlayable = activePl.trackIds.filter(isTrackPlayable);
      if (sameCategory.length > 0) {
        return pickRandom(sameCategory) ?? requested;
      }
      if (anyPlayable.length > 0 && (spec.category === 'exploration' || spec.category === 'duels')) {
        return pickRandom(anyPlayable) ?? requested;
      }
    }
  }

  if (spec.category === 'exploration') {
    const validOverworld = prefs.preferredOverworldIds.filter(isTrackPlayable);
    if (prefs.shuffleOverworld && validOverworld.length > 0) {
      return pickRandom(validOverworld) ?? requested;
    }
    if (
      prefs.presetId !== 'gx_experience' &&
      validOverworld.length > 0
    ) {
      return validOverworld[0];
    }
  }

  if (spec.category === 'duels') {
    const validDuels = prefs.preferredDuelIds.filter(isTrackPlayable);
    if (prefs.shuffleDuel && validDuels.length > 0) {
      return pickRandom(validDuels) ?? requested;
    }
    if (prefs.presetId === 'classic_yugioh') {
      if (requested === 'duel_boss' || requested === 'duel_final' || requested === 'duel_shadow') {
        return 'dm_pharaoh_destiny';
      }
      if (requested === 'duel_rival' || requested === 'duel_elite') {
        return 'dm_kaiba_rival';
      }
      return 'dm_battle_city_duel';
    }
    if (prefs.presetId === '5ds_experience') {
      if (requested === 'duel_boss' || requested === 'duel_final') {
        return '5ds_crimson_signer_boss';
      }
      if (requested === 'duel_tournament') {
        return '5ds_fortune_cup';
      }
      return '5ds_clear_mind_duel';
    }
    if (
      prefs.presetId !== 'gx_experience' &&
      prefs.presetId !== 'duelist_unbound_anime' &&
      validDuels.length > 0
    ) {
      return validDuels[0];
    }
  }

  if (spec.category === 'title' && (requested === 'main_title' || requested === 'anime_rockman_kaze')) {
    if (prefs.presetId === 'classic_yugioh' && enabled.has('dm')) return 'dm_millennium_dawn';
    if (prefs.presetId === '5ds_experience' && enabled.has('5ds')) return '5ds_turbo_horizon';
  }

  if (!isTrackPlayable(requested)) {
    const fallback = SOUNDTRACK_CATALOG.find(
      (t) => t.category === spec.category && isTrackPlayable(t.id)
    );
    if (fallback) return fallback.id;
  }

  return requested;
}

/* ===================== INDEXEDDB AUTHORIZED AUDIO FILE STORAGE ===================== */

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomTrackFile(trackId: TrackId, file: File): Promise<boolean> {
  const db = await openAudioDb();
  if (!db) return false;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(file, trackId);
    tx.oncomplete = () => {
      const prefs = loadAudioPreferences();
      const ids = prefs.customAudioTrackIds.includes(trackId)
        ? prefs.customAudioTrackIds
        : [...prefs.customAudioTrackIds, trackId];
      saveAudioPreferences({
        ...prefs,
        customAudioTrackIds: ids,
        customAudioLabels: {
          ...prefs.customAudioLabels,
          [trackId]: file.name,
        },
      });
      resolve(true);
    };
    tx.onerror = () => resolve(false);
  });
}

export async function loadCustomTrackBlob(trackId: TrackId): Promise<Blob | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(trackId);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function clearCustomTrackFile(trackId: TrackId): Promise<void> {
  const db = await openAudioDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  const prefs = loadAudioPreferences();
  const nextLabels = { ...prefs.customAudioLabels };
  delete nextLabels[trackId];
  saveAudioPreferences({
    ...prefs,
    customAudioTrackIds: prefs.customAudioTrackIds.filter((id) => id !== trackId),
    customAudioLabels: nextLabels,
  });
}
