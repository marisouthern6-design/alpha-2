import { useEffect, useState } from 'react';
import { Download, Music, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { audio } from '../audio/sfx';
import {
  type AudioPreferences,
  createDefaultAudioPreferences,
  loadAudioPreferences,
  saveAudioPreferences,
} from '../systems/audioPreferences';
import { getMostRecentSave } from '../systems/saveSystem';
import { getActiveDeck } from '../systems/modeStorage';
import type { GameSettings, TextSpeed } from '../types/game';
import { SoundtrackModal } from './SoundtrackModal';

interface OptionsModalProps {
  onClose: () => void;
  onSettingsChanged: (patch: Partial<GameSettings>) => void;
}

export function OptionsModal({ onClose, onSettingsChanged }: OptionsModalProps) {
  const [prefs, setPrefs] = useState<AudioPreferences>(() => loadAudioPreferences());
  const [soundtrackOpen, setSoundtrackOpen] = useState(false);
  const [dumpStatus, setDumpStatus] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (soundtrackOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        audio.cancel();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, soundtrackOpen]);

  const applyPatch = (patch: Partial<AudioPreferences>) => {
    const next = saveAudioPreferences({ ...prefs, ...patch });
    setPrefs(next);
    audio.configure({
      bgmEnabled: next.bgmEnabled,
      sfxEnabled: next.sfxEnabled,
      bgmVolume: next.bgmVolume,
      sfxVolume: next.sfxVolume,
    });
    onSettingsChanged({
      bgmEnabled: next.bgmEnabled,
      sfxEnabled: next.sfxEnabled,
      bgmVolume: next.bgmVolume,
      sfxVolume: next.sfxVolume,
      textSpeed: next.textSpeed,
      showTouchControls: next.showTouchControls,
      lcdScanlines: next.lcdScanlines,
      speedrunMode: next.speedrunMode,
      autoSkipCutscenes: next.autoSkipCutscenes,
      holoQuality: next.holoQuality,
      holoReducedEffects: next.holoReducedEffects,
      holoSummonSpeed: next.holoSummonSpeed,
      holoCombatSpeed: next.holoCombatSpeed,
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Game Options"
      >
        <div className="gba-frame w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden text-[#142342]">
          <div className="gba-steel-header px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <span className="gba-rivet" aria-hidden="true" />
              <Settings className="w-4 h-4 text-[#fff0a8]" />
              <span className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
                SYSTEM OPTIONS
              </span>
            </div>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> BACK
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f6f2e2]">
            {/* Franchise Soundtrack Launcher */}
            <div className="border-2 border-[#142342] bg-[#1b3b66] text-white p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-pixel text-[10px] text-[#fff0a8]">
                  YU-GI-OH! FRANCHISE SOUNDTRACK
                </div>
                <div className="text-[11px] text-sky-100 mt-0.5">
                  Browse all 9 series, build custom playlists, shuffle battle themes, or attach audio files.
                </div>
              </div>
              <button
                onClick={() => {
                  audio.confirm();
                  setSoundtrackOpen(true);
                }}
                className="gba-btn gba-btn-gold px-3.5 py-2 font-pixel text-[10px] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Music className="w-3.5 h-3.5" /> OPEN SOUNDTRACK
              </button>
            </div>

            {/* Independent Music & SFX Volume */}
            <div className="gba-inset p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-[#142342]">Background Music</div>
                  <div className="text-[11px] text-[#4b5a75]">
                    Dynamic GX &amp; franchise soundtrack engine
                  </div>
                </div>
                <button
                  onClick={() => {
                    audio.unlock();
                    applyPatch({ bgmEnabled: !prefs.bgmEnabled });
                  }}
                  className={`gba-btn px-4 py-1.5 font-pixel text-[10px] flex items-center gap-1.5 ${
                    prefs.bgmEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
                  }`}
                >
                  {prefs.bgmEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  {prefs.bgmEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#d8cfa8]">
                <div>
                  <div className="text-xs font-bold text-[#142342]">Sound Effects</div>
                  <div className="text-[11px] text-[#4b5a75]">
                    Menu navigation, confirmations, footsteps, and duel FX
                  </div>
                </div>
                <button
                  onClick={() => {
                    const next = !prefs.sfxEnabled;
                    applyPatch({ sfxEnabled: next });
                    if (next) audio.confirm();
                  }}
                  className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                    prefs.sfxEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
                  }`}
                >
                  {prefs.sfxEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#d8cfa8]">
                <label className="text-[11px] font-bold text-[#1b3b66] flex flex-col gap-1">
                  <span>Music Volume: {Math.round(prefs.bgmVolume * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(prefs.bgmVolume * 100)}
                    onChange={(e) => applyPatch({ bgmVolume: Number(e.target.value) / 100 })}
                    className="accent-[#26568f]"
                  />
                </label>
                <label className="text-[11px] font-bold text-[#1b3b66] flex flex-col gap-1">
                  <span>SFX Volume: {Math.round(prefs.sfxVolume * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(prefs.sfxVolume * 100)}
                    onChange={(e) => applyPatch({ sfxVolume: Number(e.target.value) / 100 })}
                    className="accent-[#e8b931]"
                  />
                </label>
              </div>
            </div>

            {/* Display & Controls */}
            <div className="gba-inset p-3.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#142342]">GBA LCD Scanlines</div>
                <div className="text-[11px] text-[#4b5a75]">
                  Subtle authentic handheld pixel grid overlay
                </div>
              </div>
              <button
                onClick={() => {
                  audio.cursor();
                  applyPatch({ lcdScanlines: !prefs.lcdScanlines });
                }}
                className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                  prefs.lcdScanlines ? 'gba-btn-gold' : 'gba-btn-cream'
                }`}
              >
                {prefs.lcdScanlines ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="gba-inset p-3.5">
              <div className="text-xs font-bold text-[#142342] mb-2">Dialogue Text Speed</div>
              <div className="grid grid-cols-3 gap-2">
                {(['slow', 'normal', 'fast'] as TextSpeed[]).map((sp) => (
                  <button
                    key={sp}
                    onClick={() => {
                      audio.cursor();
                      applyPatch({ textSpeed: sp });
                    }}
                    className={`py-2 font-pixel text-[10px] uppercase border-2 ${
                      prefs.textSpeed === sp
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div className="gba-inset p-3.5">
              <div className="text-xs font-bold text-[#142342] mb-2">On-Screen Touch D-Pad</div>
              <div className="grid grid-cols-3 gap-2">
                {(['auto', 'always', 'never'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      audio.cursor();
                      applyPatch({ showTouchControls: mode });
                    }}
                    className={`py-2 font-pixel text-[10px] uppercase border-2 ${
                      prefs.showTouchControls === mode
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="gba-inset p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#142342]">Speedrun Mode (Live Timer &amp; Splits)</div>
                  <div className="text-[11px] text-[#4b5a75]">
                    Displays 0.1s chapter split timer and saves separate Speedrun PB records
                  </div>
                </div>
                <button
                  onClick={() => {
                    audio.cursor();
                    applyPatch({ speedrunMode: !prefs.speedrunMode });
                  }}
                  className={`gba-btn px-4 py-1.5 font-pixel text-[10px] shrink-0 ${
                    prefs.speedrunMode ? 'gba-btn-gold' : 'gba-btn-cream'
                  }`}
                >
                  {prefs.speedrunMode ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#d8cfa8]">
                <div>
                  <div className="text-xs font-bold text-[#142342]">Auto-Skip Linear Cutscenes</div>
                  <div className="text-[11px] text-[#4b5a75]">
                    Rapidly fast-forwards linear dialogue while stopping at choices and duels
                  </div>
                </div>
                <button
                  onClick={() => {
                    audio.cursor();
                    applyPatch({ autoSkipCutscenes: !prefs.autoSkipCutscenes });
                  }}
                  className={`gba-btn px-4 py-1.5 font-pixel text-[10px] shrink-0 ${
                    prefs.autoSkipCutscenes ? 'gba-btn-gold' : 'gba-btn-cream'
                  }`}
                >
                  {prefs.autoSkipCutscenes ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Duel Card Animations & Combat FX Controls */}
            <div className="gba-inset p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#142342]">Reduced Duel Card FX</div>
                  <div className="text-[11px] text-[#4b5a75]">
                    Tones down attack projectiles, shockwaves, and card impact animations
                  </div>
                </div>
                <button
                  onClick={() => {
                    audio.cursor();
                    applyPatch({ holoReducedEffects: !prefs.holoReducedEffects });
                  }}
                  className={`gba-btn px-4 py-1.5 font-pixel text-[10px] shrink-0 ${
                    prefs.holoReducedEffects ? 'gba-btn-gold' : 'gba-btn-cream'
                  }`}
                >
                  {prefs.holoReducedEffects ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#d8cfa8]">
                <div>
                  <div className="text-[11px] font-bold text-[#142342] mb-1.5">Card Motion Speed</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['normal', 'fast', 'instant'] as const).map((sp) => (
                      <button
                        key={sp}
                        onClick={() => {
                          audio.cursor();
                          applyPatch({ holoSummonSpeed: sp });
                        }}
                        className={`py-1.5 font-pixel text-[8.5px] uppercase border-2 ${
                          prefs.holoSummonSpeed === sp
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#142342] mb-1.5">Combat FX Speed</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['normal', 'fast', 'skip'] as const).map((sp) => (
                      <button
                        key={sp}
                        onClick={() => {
                          audio.cursor();
                          applyPatch({ holoCombatSpeed: sp });
                        }}
                        className={`py-1.5 font-pixel text-[8.5px] uppercase border-2 ${
                          prefs.holoCombatSpeed === sp
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="gba-inset p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#142342]">Crash-Proof Debug State Dump</div>
                <div className="text-[11px] text-[#4b5a75]">
                  Exports active deck, flags, duel memory, map coords &amp; bookmark JSON for bug reports
                </div>
                {dumpStatus && (
                  <div className="text-[10px] font-bold text-[#15803d] mt-0.5">{dumpStatus}</div>
                )}
              </div>
              <button
                onClick={() => {
                  audio.confirm();
                  const curSave = getMostRecentSave();
                  let bookmarkRaw: string | null = null;
                  try {
                    bookmarkRaw = localStorage.getItem('ygo_duel_bookmark_v1');
                  } catch {
                    bookmarkRaw = null;
                  }
                  const snapshot = {
                    exportedAt: new Date().toISOString(),
                    player: curSave?.player ?? null,
                    position: curSave?.position ?? null,
                    academic: curSave?.academic ?? null,
                    flags: curSave?.flags ?? {},
                    npcDuels: curSave?.npcDuels ?? {},
                    activeDeck: getActiveDeck(),
                    duelBookmark: bookmarkRaw ? JSON.parse(bookmarkRaw) : null,
                  };
                  const json = JSON.stringify(snapshot, null, 2);
                  try {
                    void navigator.clipboard?.writeText(json);
                  } catch {
                    // ignore clipboard restrictions
                  }
                  try {
                    const blob = new Blob([json], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `gx_debug_state_${Date.now()}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {
                    // ignore download restrictions
                  }
                  setDumpStatus('Debug snapshot downloaded & copied to clipboard!');
                }}
                className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> EXPORT DEBUG STATE
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => {
                  audio.confirm();
                  const def = createDefaultAudioPreferences();
                  saveAudioPreferences(def);
                  setPrefs(def);
                  audio.configure({
                    bgmEnabled: def.bgmEnabled,
                    sfxEnabled: def.sfxEnabled,
                    bgmVolume: def.bgmVolume,
                    sfxVolume: def.sfxVolume,
                  });
                  onSettingsChanged({
                    bgmEnabled: def.bgmEnabled,
                    sfxEnabled: def.sfxEnabled,
                    bgmVolume: def.bgmVolume,
                    sfxVolume: def.sfxVolume,
                    textSpeed: def.textSpeed,
                    showTouchControls: def.showTouchControls,
                    lcdScanlines: def.lcdScanlines,
                    speedrunMode: def.speedrunMode,
                    autoSkipCutscenes: def.autoSkipCutscenes,
                    holoQuality: def.holoQuality,
                    holoReducedEffects: def.holoReducedEffects,
                    holoSummonSpeed: def.holoSummonSpeed,
                    holoCombatSpeed: def.holoCombatSpeed,
                  });
                }}
                className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3 h-3" /> RESET OPTIONS
              </button>

              <button
                onClick={() => {
                  audio.confirm();
                  onClose();
                }}
                className="gba-btn gba-btn-gold px-4 py-1.5 font-pixel text-[10px]"
              >
                DONE
              </button>
            </div>
          </div>
        </div>
      </div>

      {soundtrackOpen && (
        <SoundtrackModal
          onClose={() => {
            setSoundtrackOpen(false);
            setPrefs(loadAudioPreferences());
          }}
          onSyncSettings={onSettingsChanged}
        />
      )}
    </>
  );
}
