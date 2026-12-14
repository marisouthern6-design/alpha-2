import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FolderPlus,
  Music,
  Play,
  RotateCcw,
  Shuffle,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audio } from '../audio/sfx';
import {
  FRANCHISE_CATEGORIES,
  FRANCHISE_CATEGORY_LABELS,
  type FranchiseCategory,
  type FranchiseSeriesId,
  SERIES_INFO,
  SERIES_MAP,
  SOUNDTRACK_CATALOG,
  TRACK_MAP,
  type TrackId,
} from '../audio/soundtrack';
import {
  applyPresetDefaults,
  type AudioPreferences,
  clearCustomTrackFile,
  createDefaultAudioPreferences,
  loadAudioPreferences,
  saveAudioPreferences,
  saveCustomTrackFile,
  SOUNDTRACK_PRESETS,
} from '../systems/audioPreferences';
import type { GameSettings } from '../types/game';

interface SoundtrackModalProps {
  onClose: () => void;
  onSyncSettings?: (patch: Partial<GameSettings>) => void;
}

type StudioTab = 'browse' | 'playlists' | 'presets';

export function SoundtrackModal({ onClose, onSyncSettings }: SoundtrackModalProps) {
  const [prefs, setPrefs] = useState<AudioPreferences>(() => loadAudioPreferences());
  const [tab, setTab] = useState<StudioTab>('browse');
  const [seriesFilter, setSeriesFilter] = useState<FranchiseSeriesId | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<FranchiseCategory | 'all'>('all');
  const [playingTrack, setPlayingTrack] = useState<TrackId | null>(() => audio.getCurrentTrack());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [uploadTargetId, setUploadTargetId] = useState<TrackId | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return audio.subscribe((t) => setPlayingTrack(t));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        audio.cancel();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const updatePrefs = (next: AudioPreferences, syncAudio = false) => {
    const saved = saveAudioPreferences(next);
    setPrefs(saved);
    if (syncAudio) {
      audio.configure({
        bgmEnabled: saved.bgmEnabled,
        sfxEnabled: saved.sfxEnabled,
        bgmVolume: saved.bgmVolume,
        sfxVolume: saved.sfxVolume,
      });
      onSyncSettings?.({
        bgmEnabled: saved.bgmEnabled,
        sfxEnabled: saved.sfxEnabled,
        bgmVolume: saved.bgmVolume,
        sfxVolume: saved.sfxVolume,
      });
    }
  };

  const filteredTracks = useMemo(() => {
    return SOUNDTRACK_CATALOG.filter((t) => {
      if (seriesFilter !== 'all' && t.series !== seriesFilter) return false;
      if (categoryFilter !== 'all' && t.franchiseCategory !== categoryFilter) return false;
      return true;
    });
  }, [seriesFilter, categoryFilter]);

  const activeCustomPlaylist =
    prefs.customPlaylists.find((p) => p.id === prefs.activeCustomPlaylistId) ??
    prefs.customPlaylists[0];

  const handlePreview = async (id: TrackId) => {
    const res = await audio.previewTrack(id);
    const meta = TRACK_MAP[id];
    if (res === 'placeholder_unavailable') {
      audio.cancel();
      setStatusMsg(
        `"${meta.title}" has no audio file at public/${meta.assetRef} yet. Attach an authorized .ogg / .mp3 / .wav file.`
      );
      return;
    }
    if (!prefs.bgmEnabled) {
      updatePrefs({ ...prefs, bgmEnabled: true }, true);
    }
    if (res === 'custom_file') {
      setStatusMsg(`Playing attached user audio file for "${meta.title}".`);
    } else if (res === 'audio_file') {
      setStatusMsg(`Streaming real audio file (/public/${meta.assetRef}) for "${meta.title}".`);
    } else if (meta.assetRef.startsWith('audio/anime/')) {
      setStatusMsg(
        `Playing fallback synth arrangement — external anime recording not found at public/${meta.assetRef}.`
      );
    } else {
      setStatusMsg(`Playing synth arrangement: "${meta.title}".`);
    }
  };

  const toggleSeriesEnabled = (s: FranchiseSeriesId) => {
    audio.cursor();
    const has = prefs.enabledSeries.includes(s);
    if (has && prefs.enabledSeries.length === 1) {
      setStatusMsg('Keep at least one Yu-Gi-Oh! series enabled.');
      return;
    }
    const nextSeries = has
      ? prefs.enabledSeries.filter((x) => x !== s)
      : [...prefs.enabledSeries, s];
    updatePrefs({ ...prefs, enabledSeries: nextSeries });
  };

  const togglePlaylistMembership = (kind: 'overworld' | 'duel' | 'custom', id: TrackId) => {
    audio.cursor();
    if (kind === 'overworld') {
      const has = prefs.preferredOverworldIds.includes(id);
      const next = has
        ? prefs.preferredOverworldIds.filter((x) => x !== id)
        : [...prefs.preferredOverworldIds, id];
      updatePrefs({ ...prefs, preferredOverworldIds: next });
    } else if (kind === 'duel') {
      const has = prefs.preferredDuelIds.includes(id);
      const next = has
        ? prefs.preferredDuelIds.filter((x) => x !== id)
        : [...prefs.preferredDuelIds, id];
      updatePrefs({ ...prefs, preferredDuelIds: next });
    } else if (activeCustomPlaylist) {
      const has = activeCustomPlaylist.trackIds.includes(id);
      const nextTracks = has
        ? activeCustomPlaylist.trackIds.filter((x) => x !== id)
        : [...activeCustomPlaylist.trackIds, id];
      updatePrefs({
        ...prefs,
        customPlaylists: prefs.customPlaylists.map((pl) =>
          pl.id === activeCustomPlaylist.id ? { ...pl, trackIds: nextTracks } : pl
        ),
      });
    }
  };

  const handleFilePick = async (file: File | null) => {
    if (!file || !uploadTargetId) return;
    const ok = await saveCustomTrackFile(uploadTargetId, file);
    if (ok) {
      const refreshed = loadAudioPreferences();
      setPrefs(refreshed);
      audio.saveChime();
      setStatusMsg(`Attached "${file.name}" to ${TRACK_MAP[uploadTargetId]?.title ?? uploadTargetId}.`);
    } else {
      setStatusMsg('Unable to save audio file in this browser.');
    }
    setUploadTargetId(null);
  };

  const handleRestoreDefaults = () => {
    audio.confirm();
    const fresh = createDefaultAudioPreferences();
    updatePrefs(fresh, true);
    setStatusMsg('Restored default Duelist Unbound Anime soundtrack & audio settings.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Yu-Gi-Oh! Franchise Soundtrack Studio"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          e.target.value = '';
          void handleFilePick(f);
        }}
      />

      <div className="gba-frame w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="gba-rivet" aria-hidden="true" />
            <Music className="w-4 h-4 text-[#fff0a8] shrink-0" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
              YU-GI-OH! FRANCHISE SOUNDTRACK STUDIO
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRestoreDefaults}
              className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" /> RESTORE DEFAULTS
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-red px-2.5 py-1.5 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
              aria-label="Close Soundtrack Studio"
            >
              <X className="w-3.5 h-3.5" /> CLOSE
            </button>
          </div>
        </div>

        {/* Top Audio Bar: Now Playing + Independent Volume Sliders */}
        <div className="bg-[#ebe4cb] border-b-2 border-[#142342] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                audio.unlock();
                if (playingTrack) {
                  audio.stopBgm();
                } else {
                  audio.startBgm('anime_rockman_kaze', true, true);
                }
              }}
              className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1.5 shrink-0"
            >
              {playingTrack ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {playingTrack ? 'STOP' : 'PLAY'}
            </button>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#1b3b66] truncate">
                {playingTrack
                  ? `${TRACK_MAP[playingTrack]?.title ?? playingTrack}`
                  : 'Playback Stopped'}
              </div>
              <div className="text-[10px] text-[#4b5a75] truncate">
                Preset: {SOUNDTRACK_PRESETS.find((p) => p.id === prefs.presetId)?.name}
                {playingTrack && TRACK_MAP[playingTrack]
                  ? ` · ${SERIES_MAP[TRACK_MAP[playingTrack].series].name} · ${
                      audio.getPlaybackSource().mode === 'audio_file'
                        ? `Audio File (${audio.getPlaybackSource().assetPath})`
                        : audio.getPlaybackSource().mode === 'custom_upload'
                          ? 'Attached User Audio'
                          : 'Web Audio Synth Arrangement'
                    }`
                  : ''}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() =>
                updatePrefs({ ...prefs, bgmEnabled: !prefs.bgmEnabled }, true)
              }
              className={`gba-btn px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 ${
                prefs.bgmEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              {prefs.bgmEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              BGM {prefs.bgmEnabled ? 'ON' : 'OFF'}
            </button>
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#142342]">
              <span>Music</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(prefs.bgmVolume * 100)}
                onChange={(e) =>
                  updatePrefs({ ...prefs, bgmVolume: Number(e.target.value) / 100 }, true)
                }
                className="w-20 accent-[#26568f]"
              />
              <span className="font-mono-num w-8 text-right">
                {Math.round(prefs.bgmVolume * 100)}%
              </span>
            </label>

            <button
              onClick={() => {
                const next = !prefs.sfxEnabled;
                updatePrefs({ ...prefs, sfxEnabled: next }, true);
                if (next) audio.cursor();
              }}
              className={`gba-btn px-2.5 py-1 font-pixel text-[9px] ${
                prefs.sfxEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              SFX {prefs.sfxEnabled ? 'ON' : 'OFF'}
            </button>
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#142342]">
              <span>SFX</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(prefs.sfxVolume * 100)}
                onChange={(e) =>
                  updatePrefs({ ...prefs, sfxVolume: Number(e.target.value) / 100 }, true)
                }
                className="w-20 accent-[#e8b931]"
              />
              <span className="font-mono-num w-8 text-right">
                {Math.round(prefs.sfxVolume * 100)}%
              </span>
            </label>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#f6f2e2] border-b-2 border-[#d8cfa8] px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {(
              [
                ['browse', `Series & Tracks (${SOUNDTRACK_CATALOG.length})`],
                ['playlists', 'Playlists & Shuffle'],
                ['presets', 'Franchise Presets & Series Toggles'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  audio.cursor();
                  setTab(id);
                }}
                className={`px-3 py-1.5 font-pixel text-[10px] border-2 whitespace-nowrap ${
                  tab === id
                    ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                    : 'bg-[#ebe4cb] text-[#142342] border-[#96a4bd]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {statusMsg && (
            <div className="text-[11px] font-semibold text-[#1b3b66] max-w-md truncate">
              {statusMsg}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#f6f2e2] space-y-4">
          {tab === 'browse' && (
            <>
              {/* Filter Bar */}
              <div className="gba-inset p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-[#1b3b66]">
                    Browse by Yu-Gi-Oh! Series
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-[#4b5a75]">Category:</label>
                    <select
                      value={categoryFilter}
                      onChange={(e) => {
                        audio.cursor();
                        setCategoryFilter(e.target.value as FranchiseCategory | 'all');
                      }}
                      className="bg-[#f6f2e2] border-2 border-[#142342] px-2 py-1 text-xs font-semibold text-[#142342]"
                    >
                      <option value="all">All 13 Categories</option>
                      {FRANCHISE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {FRANCHISE_CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setSeriesFilter('all');
                    }}
                    className={`px-2.5 py-1 font-pixel text-[9px] border-2 ${
                      seriesFilter === 'all'
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    ALL SERIES
                  </button>
                  {SERIES_INFO.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        audio.cursor();
                        setSeriesFilter(s.id);
                      }}
                      className={`px-2.5 py-1 font-pixel text-[9px] border-2 ${
                        seriesFilter === s.id
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {s.shortName}
                    </button>
                  ))}
                </div>
              </div>

              {/* Track List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredTracks.map((tr) => {
                  const isPlaying = playingTrack === tr.id;
                  const hasCustomFile = prefs.customAudioTrackIds.includes(tr.id);
                  const isPlaceholder = tr.audioSource === 'external_placeholder' && !hasCustomFile;
                  const inOverworld = prefs.preferredOverworldIds.includes(tr.id);
                  const inDuel = prefs.preferredDuelIds.includes(tr.id);
                  const inCustom = activeCustomPlaylist?.trackIds.includes(tr.id) ?? false;

                  return (
                    <div
                      key={tr.id}
                      className={`p-3 border-2 flex flex-col justify-between gap-2 ${
                        isPlaying
                          ? 'bg-[#1b3b66] text-white border-[#142342] shadow-[inset_0_0_0_2px_#e8b931]'
                          : 'bg-[#ebe4cb] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{tr.title}</div>
                          <div
                            className={`text-[10px] mt-0.5 ${
                              isPlaying ? 'text-[#fff0a8]' : 'text-[#4b5a75]'
                            }`}
                          >
                            {SERIES_MAP[tr.series].name} · {FRANCHISE_CATEGORY_LABELS[tr.franchiseCategory]} · {tr.bpm} BPM
                          </div>
                          <div
                            className={`text-[10px] mt-0.5 ${
                              isPlaying ? 'text-sky-200' : 'text-[#5b667d]'
                            }`}
                          >
                            {hasCustomFile
                              ? `User Audio Attached: ${prefs.customAudioLabels[tr.id] ?? tr.assetRef}`
                              : tr.assetRef.startsWith('audio/originals/')
                                ? `Bundled WAV Audio: public/${tr.assetRef}`
                                : tr.assetRef.startsWith('audio/anime/')
                                  ? `Synth Arrangement · External file slot: public/${tr.assetRef}`
                                  : isPlaceholder
                                    ? `Placeholder Slot (No recording attached · Ref: ${tr.assetRef})`
                                    : `Original Multi-Channel Synth · ${tr.mood}`}
                          </div>
                        </div>

                        <button
                          onClick={() => void handlePreview(tr.id)}
                          className={`gba-btn px-2.5 py-1.5 font-pixel text-[9px] shrink-0 flex items-center gap-1 ${
                            isPlaying ? 'gba-btn-gold' : 'gba-btn-steel'
                          }`}
                        >
                          <Play className="w-3 h-3" />
                          {isPlaying ? 'ACTIVE' : isPlaceholder ? 'CHECK' : 'PLAY'}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-black/15">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            onClick={() => togglePlaylistMembership('overworld', tr.id)}
                            className={`px-2 py-1 text-[10px] font-bold border ${
                              inOverworld
                                ? 'bg-[#15803d] text-white border-[#14532d]'
                                : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                            }`}
                          >
                            {inOverworld ? '✓ Overworld' : '+ Overworld'}
                          </button>
                          <button
                            onClick={() => togglePlaylistMembership('duel', tr.id)}
                            className={`px-2 py-1 text-[10px] font-bold border ${
                              inDuel
                                ? 'bg-[#b91c1c] text-white border-[#7f1d1d]'
                                : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                            }`}
                          >
                            {inDuel ? '✓ Duel' : '+ Duel'}
                          </button>
                          {activeCustomPlaylist && (
                            <button
                              onClick={() => togglePlaylistMembership('custom', tr.id)}
                              className={`px-2 py-1 text-[10px] font-bold border ${
                                inCustom
                                  ? 'bg-[#e8b931] text-[#142342] border-[#a67a12]'
                                  : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                              }`}
                            >
                              {inCustom ? '✓ Playlist' : '+ Playlist'}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setUploadTargetId(tr.id);
                              fileInputRef.current?.click();
                            }}
                            className="px-2 py-1 text-[10px] font-bold bg-[#f6f2e2] text-[#142342] border border-[#142342] flex items-center gap-1"
                            title="Attach a licensed or personal audio file (.mp3, .wav, .ogg)"
                          >
                            <Upload className="w-3 h-3" />
                            {hasCustomFile ? 'Replace File' : 'Attach Audio'}
                          </button>
                          {hasCustomFile && (
                            <button
                              onClick={async () => {
                                await clearCustomTrackFile(tr.id);
                                setPrefs(loadAudioPreferences());
                                setStatusMsg(`Removed custom file for "${tr.title}".`);
                              }}
                              className="px-2 py-1 text-[10px] font-bold bg-[#fee2e2] text-[#991b1b] border border-[#991b1b]"
                              title="Remove attached audio file"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'playlists' && (
            <div className="space-y-4">
              {/* Preferred Overworld & Duel Playlists + Shuffle */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-pixel text-[10px] text-[#1b3b66]">
                      OVERWORLD PLAYLIST ({prefs.preferredOverworldIds.length} TRACKS)
                    </div>
                    <button
                      onClick={() => {
                        audio.cursor();
                        updatePrefs({ ...prefs, shuffleOverworld: !prefs.shuffleOverworld });
                      }}
                      className={`gba-btn px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 ${
                        prefs.shuffleOverworld ? 'gba-btn-gold' : 'gba-btn-cream'
                      }`}
                    >
                      <Shuffle className="w-3 h-3" />
                      SHUFFLE {prefs.shuffleOverworld ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {prefs.preferredOverworldIds.length === 0 ? (
                      <div className="text-xs text-[#5b667d]">
                        No tracks selected. Add tracks from the Browse tab.
                      </div>
                    ) : (
                      prefs.preferredOverworldIds.map((id) => (
                        <div
                          key={id}
                          className="bg-[#f6f2e2] border border-[#96a4bd] px-2.5 py-1.5 flex items-center justify-between text-xs"
                        >
                          <span className="truncate font-semibold">{TRACK_MAP[id]?.title ?? id}</span>
                          <button
                            onClick={() => togglePlaylistMembership('overworld', id)}
                            className="text-[10px] font-bold text-[#c9232c] ml-2"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-pixel text-[10px] text-[#1b3b66]">
                      DUEL PLAYLIST ({prefs.preferredDuelIds.length} TRACKS)
                    </div>
                    <button
                      onClick={() => {
                        audio.cursor();
                        updatePrefs({ ...prefs, shuffleDuel: !prefs.shuffleDuel });
                      }}
                      className={`gba-btn px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 ${
                        prefs.shuffleDuel ? 'gba-btn-gold' : 'gba-btn-cream'
                      }`}
                    >
                      <Shuffle className="w-3 h-3" />
                      SHUFFLE {prefs.shuffleDuel ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {prefs.preferredDuelIds.length === 0 ? (
                      <div className="text-xs text-[#5b667d]">
                        No tracks selected. Add tracks from the Browse tab.
                      </div>
                    ) : (
                      prefs.preferredDuelIds.map((id) => (
                        <div
                          key={id}
                          className="bg-[#f6f2e2] border border-[#96a4bd] px-2.5 py-1.5 flex items-center justify-between text-xs"
                        >
                          <span className="truncate font-semibold">{TRACK_MAP[id]?.title ?? id}</span>
                          <button
                            onClick={() => togglePlaylistMembership('duel', id)}
                            className="text-[10px] font-bold text-[#c9232c] ml-2"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Custom Playlists Builder */}
              <div className="gba-inset p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[10px] text-[#1b3b66]">
                      CUSTOM PLAYLISTS
                    </div>
                    <div className="text-[11px] text-[#4b5a75]">
                      Select the "Custom Playlist" preset to play from your active custom playlist automatically.
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      placeholder="New playlist name..."
                      maxLength={28}
                      className="bg-[#f6f2e2] border-2 border-[#142342] px-2.5 py-1 text-xs font-semibold text-[#142342]"
                    />
                    <button
                      onClick={() => {
                        const clean = newPlaylistName.trim();
                        if (!clean) return;
                        audio.confirm();
                        const newPl = {
                          id: `pl_${Date.now()}`,
                          name: clean,
                          trackIds: ['main_title', 'duel_standard'] as TrackId[],
                        };
                        updatePrefs({
                          ...prefs,
                          presetId: 'custom_playlist',
                          customPlaylists: [...prefs.customPlaylists, newPl],
                          activeCustomPlaylistId: newPl.id,
                        });
                        setNewPlaylistName('');
                      }}
                      className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1"
                    >
                      <FolderPlus className="w-3.5 h-3.5" /> CREATE
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {prefs.customPlaylists.map((pl) => {
                    const active = pl.id === activeCustomPlaylist?.id;
                    return (
                      <div
                        key={pl.id}
                        className={`flex items-center border-2 ${
                          active
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        <button
                          onClick={() => {
                            audio.cursor();
                            updatePrefs({ ...prefs, activeCustomPlaylistId: pl.id });
                          }}
                          className="px-3 py-1.5 font-pixel text-[9px]"
                        >
                          {pl.name} ({pl.trackIds.length})
                        </button>
                        {prefs.customPlaylists.length > 1 && (
                          <button
                            onClick={() => {
                              audio.cancel();
                              const remaining = prefs.customPlaylists.filter((x) => x.id !== pl.id);
                              updatePrefs({
                                ...prefs,
                                customPlaylists: remaining,
                                activeCustomPlaylistId: remaining[0].id,
                              });
                            }}
                            className="px-2 py-1.5 text-red-400 hover:text-red-200"
                            aria-label={`Delete playlist ${pl.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {activeCustomPlaylist && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[#d8cfa8]">
                    {activeCustomPlaylist.trackIds.map((id) => (
                      <div
                        key={id}
                        className="bg-[#f6f2e2] border border-[#96a4bd] px-2.5 py-1.5 flex items-center justify-between text-xs"
                      >
                        <span className="truncate font-semibold">
                          {TRACK_MAP[id]?.title ?? id}
                        </span>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <button
                            onClick={() => void handlePreview(id)}
                            className="text-[10px] font-bold text-[#26568f]"
                          >
                            Play
                          </button>
                          <button
                            onClick={() => togglePlaylistMembership('custom', id)}
                            className="text-[10px] font-bold text-[#c9232c]"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'presets' && (
            <div className="space-y-4">
              {/* Music Presets */}
              <div className="gba-inset p-3.5 space-y-2.5">
                <div className="font-pixel text-[10px] text-[#1b3b66]">
                  FRANCHISE SOUNDTRACK PRESETS
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {SOUNDTRACK_PRESETS.map((p) => {
                    const active = prefs.presetId === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          audio.confirm();
                          const next = applyPresetDefaults(prefs, p.id);
                          setPrefs(next);
                          setStatusMsg(`Applied preset: ${p.name}`);
                        }}
                        className={`p-3 border-2 text-left flex flex-col justify-between gap-1.5 ${
                          active
                            ? 'bg-[#26568f] text-white border-[#142342] shadow-[inset_0_0_0_2px_#e8b931]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd] hover:border-[#26568f]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-[10px]">{p.name}</span>
                          {active && <Check className="w-4 h-4 text-[#e8b931] shrink-0" />}
                        </div>
                        <p
                          className={`text-[11px] leading-snug ${
                            active ? 'text-sky-100' : 'text-[#4b5a75]'
                          }`}
                        >
                          {p.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Enable / Disable Individual Series */}
              <div className="gba-inset p-3.5 space-y-2.5">
                <div className="font-pixel text-[10px] text-[#1b3b66]">
                  ENABLED YU-GI-OH! SERIES ({prefs.enabledSeries.length} / {SERIES_INFO.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SERIES_INFO.map((s) => {
                    const on = prefs.enabledSeries.includes(s.id);
                    const count = SOUNDTRACK_CATALOG.filter((t) => t.series === s.id).length;
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleSeriesEnabled(s.id)}
                        className={`p-2.5 border-2 text-left flex items-center justify-between gap-2 ${
                          on
                            ? 'bg-[#dcfce7] border-[#15803d] text-[#142342]'
                            : 'bg-[#ebe4cb] border-[#96a4bd] text-[#5b667d]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{s.name}</div>
                          <div className="text-[10px] truncate">
                            {s.eraLabel} · {count} tracks
                          </div>
                        </div>
                        <span className="font-pixel text-[9px] shrink-0">
                          {on ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
