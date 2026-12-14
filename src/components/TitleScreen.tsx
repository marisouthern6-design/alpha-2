import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FolderOpen,
  Gamepad2,
  Globe,
  Layers,
  Music,
  Palette,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameSettings, SaveData } from '../types/game';
import { formatPlayTime, getMostRecentSave } from '../systems/saveSystem';
import { loadEndlessRecords } from '../systems/modeStorage';
import { ensureCanonicalFromExisting, loadOnlineProfile } from '../systems/canonicalCharacter';
import { loadActiveBoardConfig } from '../systems/boardStorage';
import { getMap } from '../data/maps';
import {
  CINEMATIC_DURATION_SEC,
  getCinematicCue,
  preloadIntroShowImages,
  renderStartupFrame,
  STARTUP_H,
  STARTUP_W,
  type CinematicCue,
  type StartupStage,
} from '../engine/startupRenderer';
import { OverworldSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import { SaveLoadModal } from './SaveLoadModal';
import { OptionsModal } from './OptionsModal';
import { SoundtrackModal } from './SoundtrackModal';
import { CreditsModal } from './CreditsModal';
import { audio } from '../audio/sfx';
import { getIntroTrackForChapter, type TrackId } from '../audio/soundtrack';
const TITLE_SCREEN_IMAGE_URL = '/assets/aistudio/14343_31f44dcc.png';

interface TitleScreenProps {
  initialStage?: StartupStage;
  bgmEnabled: boolean;
  onToggleBgm: () => void;
  onUpdateSettings?: (patch: Partial<GameSettings>) => void;
  onNewGame: () => void;
  onContinue: (save: SaveData) => void;
  onOpenCharacter: () => void;
  onOpenEndless: () => void;
  onOpenOnline: () => void;
  onOpenDeckBuilder: () => void;
  onOpenCollection: () => void;
  onOpenBoardEditor: () => void;
}

type MainMenuActionId =
  | 'new_game'
  | 'continue'
  | 'load_game'
  | 'character'
  | 'deck_builder'
  | 'card_collection'
  | 'game_modes'
  | 'settings'
  | 'credits';

type ModeCardId = 'story_new' | 'endless' | 'online' | 'board_studio';

export function TitleScreen({
  initialStage = 'BOOT_CREDIT',
  bgmEnabled,
  onToggleBgm,
  onUpdateSettings,
  onNewGame,
  onContinue,
  onOpenCharacter,
  onOpenEndless,
  onOpenOnline,
  onOpenDeckBuilder,
  onOpenCollection,
  onOpenBoardEditor,
}: TitleScreenProps) {
  const [stage, setStage] = useState<StartupStage>(initialStage);
  const [flashing, setFlashing] = useState(false);
  const [recentSave, setRecentSave] = useState<SaveData | null>(() => getMostRecentSave());
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [showSoundtrackModal, setShowSoundtrackModal] = useState(false);
  const [showCreditsModal, setShowCreditsModal] = useState(false);
  const [modesExpanded, setModesExpanded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [cursorIdx, setCursorIdx] = useState(() => (getMostRecentSave() ? 1 : 0));
  const [focusPane, setFocusPane] = useState<'menu' | 'modes'>('menu');
  const [modeIdx, setModeIdx] = useState(0);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [cinematicCue, setCinematicCue] = useState<CinematicCue>(() => getCinematicCue(0));
  const [cinematicSec, setCinematicSec] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cinematicStartMsRef = useRef<number>(0);
  const firedCinematicSfxRef = useRef<Set<string>>(new Set());
  const lastChapterTrackRef = useRef<TrackId | null>(null);
  const lastPadNavMsRef = useRef<number>(0);
  const prevPadButtonsRef = useRef<boolean[]>([]);

  useEffect(() => {
    preloadIntroShowImages();
  }, []);

  const anyModalOpen =
    showLoadModal || showOptionsModal || showSoundtrackModal || showCreditsModal;

  const canonicalChar = useMemo(() => ensureCanonicalFromExisting(), [stage, anyModalOpen]);
  const onlineProfile = useMemo(
    () => (canonicalChar ? loadOnlineProfile(canonicalChar) : null),
    [canonicalChar]
  );
  const endlessRec = useMemo(() => loadEndlessRecords(), [stage, anyModalOpen]);
  const activeBoard = useMemo(() => loadActiveBoardConfig(), [stage, anyModalOpen]);

  const flashTransition = useCallback(
    (nextStage: StartupStage, nextBgm?: TrackId) => {
      setFlashing(true);
      window.setTimeout(() => {
        if (nextBgm) {
          lastChapterTrackRef.current = nextBgm;
          audio.startBgm(nextBgm);
        }
        setRecentSave(getMostRecentSave());
        setStage(nextStage);
      }, 150);
      window.setTimeout(() => {
        setFlashing(false);
      }, 420);
    },
    []
  );

  // Boot stage automatic progression (1.8s creator splash -> 30s 6-act GX opening -> Press Start)
  useEffect(() => {
    if (stage === 'BOOT_CREDIT') {
      const id = window.setTimeout(() => {
        firedCinematicSfxRef.current.clear();
        setCinematicSec(0);
        setCinematicCue(getCinematicCue(0));
        flashTransition('BOOT_VISTA', getIntroTrackForChapter('aerial_island'));
      }, 1800);
      return () => window.clearTimeout(id);
    }
    if (stage === 'BOOT_VISTA') {
      cinematicStartMsRef.current = performance.now();
      firedCinematicSfxRef.current.clear();
      setCinematicSec(0);
      setCinematicCue(getCinematicCue(0));
    }
  }, [stage, flashTransition]);

  // Smooth 60fps canvas loop for 30s MAPPA opening, crisp GBA cadence for menus
  useEffect(() => {
    let rafId = 0;
    let lastTick = 0;
    let tickCount = 0;
    let finishedVista = false;
    const frameInterval = stage === 'BOOT_VISTA' ? 16 : 64;
    const draw = (ts: number) => {
      if (ts - lastTick >= frameInterval) {
        lastTick = ts;
        tickCount++;
        const elapsed =
          stage === 'BOOT_VISTA' && cinematicStartMsRef.current
            ? Math.max(0, (ts - cinematicStartMsRef.current) / 1000)
            : 0;

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderStartupFrame(ctx, stage, tickCount, elapsed);
          }
        }

        if (stage === 'BOOT_VISTA') {
          const cueNow = getCinematicCue(elapsed);
          if (tickCount % 3 === 0) {
            setCinematicSec(Math.min(CINEMATIC_DURATION_SEC, elapsed));
            setCinematicCue(cueNow);
          }
          // Context-sensitive musical transition per intro chapter
          const chapterTrack = getIntroTrackForChapter(cueNow.id);
          if (chapterTrack !== lastChapterTrackRef.current) {
            lastChapterTrackRef.current = chapterTrack;
            audio.startBgm(chapterTrack);
          }
          // Timed SFX accents synced to each card play, fusion summon, trap flip & attack
          const fired = firedCinematicSfxRef.current;
          if (elapsed >= 5.0 && !fired.has('s5_0')) {
            fired.add('s5_0');
            audio.cursor();
          }
          if (elapsed >= 7.5 && !fired.has('s7_5')) {
            fired.add('s7_5');
            audio.cardSnap();
          }
          if (elapsed >= 10.5 && !fired.has('s10_5')) {
            fired.add('s10_5');
            audio.duelStart();
          }
          if (elapsed >= 12.75 && !fired.has('s12_75')) {
            fired.add('s12_75');
            audio.summon();
          }
          if (elapsed >= 13.3 && !fired.has('s13_3')) {
            fired.add('s13_3');
            audio.cardFlip();
          }
          if (elapsed >= 14.65 && !fired.has('s14_65')) {
            fired.add('s14_65');
            audio.attackSlash();
          }
          if (elapsed >= 16.0 && !fired.has('s16_0')) {
            fired.add('s16_0');
            audio.duelStart();
          }
          if (elapsed >= 17.25 && !fired.has('s17_25')) {
            fired.add('s17_25');
            audio.cardFlip();
          }
          if (elapsed >= 18.75 && !fired.has('s18_75')) {
            fired.add('s18_75');
            audio.summon();
          }
          if (elapsed >= 20.5 && !fired.has('s20_5')) {
            fired.add('s20_5');
            audio.attackSlash();
          }
          if (elapsed >= 21.5 && !fired.has('s21_5')) {
            fired.add('s21_5');
            audio.duelStart();
          }
          if (elapsed >= 23.95 && !fired.has('s23_95')) {
            fired.add('s23_95');
            audio.summon();
          }
          if (elapsed >= 25.1 && !fired.has('s25_1')) {
            fired.add('s25_1');
            audio.attackSlash();
          }
          if (elapsed >= 26.5 && !fired.has('s26_5')) {
            fired.add('s26_5');
            audio.confirm();
          }
          if (elapsed >= CINEMATIC_DURATION_SEC && !finishedVista) {
            finishedVista = true;
            flashTransition('PRESS_START', 'anime_rockman_kaze');
          }
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };
    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [stage, flashTransition]);

  // Subtle walking animation for Continue card sprite
  useEffect(() => {
    if (stage !== 'MAIN_MENU' || !recentSave) return;
    const id = window.setInterval(() => setWalkFrame((f) => (f + 1) % 4), 220);
    return () => window.clearInterval(id);
  }, [stage, recentSave]);

  const skipToPressStart = useCallback(() => {
    if (flashing) return;
    audio.unlock();
    audio.confirm();
    flashTransition('PRESS_START', 'anime_rockman_kaze');
  }, [flashing, flashTransition]);

  const replayOpeningCinematic = useCallback(() => {
    if (flashing) return;
    audio.unlock();
    audio.cursor();
    cinematicStartMsRef.current = performance.now();
    firedCinematicSfxRef.current.clear();
    setCinematicSec(0);
    setCinematicCue(getCinematicCue(0));
    flashTransition('BOOT_CREDIT', getIntroTrackForChapter('aerial_island'));
  }, [flashing, flashTransition]);

  const enterMainMenu = useCallback(() => {
    if (stage === 'MAIN_MENU' || flashing) return;
    audio.unlock();
    audio.confirm();
    setCursorIdx(getMostRecentSave() ? 1 : 0);
    flashTransition('MAIN_MENU', 'anime_skys_the_limit');
  }, [stage, flashing, flashTransition]);

  const menuItems: Array<{
    id: MainMenuActionId;
    label: string;
    subtitle: string;
    disabled?: boolean;
    accent: string;
  }> = useMemo(
    () => [
      {
        id: 'new_game',
        label: 'NEW GAME',
        subtitle: 'Create Duelist · Story Campaign',
        accent: 'text-[#1b3b66]',
      },
      {
        id: 'continue',
        label: 'CONTINUE',
        subtitle: recentSave
          ? `${recentSave.player.name} · ${getMap(recentSave.position.mapId).name}`
          : 'No Active Save File Found',
        disabled: !recentSave,
        accent: recentSave ? 'text-[#15803d]' : 'text-[#94a3b8]',
      },
      {
        id: 'load_game',
        label: 'LOAD GAME',
        subtitle: '3 Manual Slots + Auto-Save',
        accent: 'text-[#142342]',
      },
      {
        id: 'character',
        label: 'CHARACTER',
        subtitle: canonicalChar
          ? `Edit ${canonicalChar.name} · Shared Across All Modes`
          : 'Create Your Duelist · Wardrobe & Hair',
        accent: 'text-[#0f766e]',
      },
      {
        id: 'deck_builder',
        label: 'DECK MANAGEMENT',
        subtitle: 'Build & Validate Authentic GX TCG Decks',
        accent: 'text-[#a67a12]',
      },
      {
        id: 'card_collection',
        label: 'CARD COLLECTION',
        subtitle: canonicalChar
          ? `${Object.values(canonicalChar.cardCollection).filter((n) => n > 0).length} Unique Collected · A–Z Binder`
          : 'Official GX Card Album · A–Z Binder',
        accent: 'text-[#b45309]',
      },
      {
        id: 'game_modes',
        label: 'GAME MODES',
        subtitle: 'Endless Survival · Online World · Board Studio',
        accent: 'text-[#1d4ed8]',
      },
      {
        id: 'settings',
        label: 'SETTINGS',
        subtitle: 'Audio, Controls & Franchise Soundtrack',
        accent: 'text-[#92400e]',
      },
      {
        id: 'credits',
        label: 'CREDITS',
        subtitle: 'Created by [XYZ] · Attributions',
        accent: 'text-[#6b21a8]',
      },
    ],
    [recentSave, canonicalChar]
  );

  const modeCards: Array<{
    id: ModeCardId;
    title: string;
    subtitle: string;
    badge: string;
    accent: string;
  }> = useMemo(
    () => [
      {
        id: 'story_new',
        title: recentSave ? 'STORY MODE' : 'START STORY MODE',
        subtitle: recentSave
          ? `Resume ${recentSave.player.name} (${getMap(recentSave.position.mapId).name})`
          : 'Enroll at Duel Academy & climb the Dorms',
        badge: recentSave ? 'RESUME' : 'CHAPTER 1',
        accent: 'text-[#15803d]',
      },
      {
        id: 'endless',
        title: 'ENDLESS MODE',
        subtitle: `Survival Best: Stage ${endlessRec.survivalBestStage} · Roguelike`,
        badge: 'ROGUELIKE',
        accent: 'text-[#6b21a8]',
      },
      {
        id: 'online',
        title: 'ONLINE MODE',
        subtitle: canonicalChar
          ? `${canonicalChar.name} (${onlineProfile?.rank ?? 'Bronze IV'}) · Island Multiplayer`
          : 'Enter Persistent Duel Academy Island',
        badge: 'ONLINE',
        accent: 'text-[#1d4ed8]',
      },
      {
        id: 'board_studio',
        title: 'BOARD STUDIO',
        subtitle: `Active Playmat: ${activeBoard.name}`,
        badge: 'CUSTOMIZE',
        accent: 'text-[#0f766e]',
      },
    ],
    [recentSave, endlessRec.survivalBestStage, canonicalChar, onlineProfile, activeBoard.name]
  );

  const handleSelectMenuItem = useCallback(
    (id: MainMenuActionId) => {
      audio.unlock();
      if (id === 'new_game') {
        audio.confirm();
        onNewGame();
      } else if (id === 'continue') {
        if (!recentSave) {
          audio.bump();
          return;
        }
        audio.confirm();
        onContinue(recentSave);
      } else if (id === 'load_game') {
        audio.cursor();
        setRecentSave(getMostRecentSave());
        setShowLoadModal(true);
      } else if (id === 'character') {
        audio.confirm();
        onOpenCharacter();
      } else if (id === 'deck_builder') {
        audio.confirm();
        onOpenDeckBuilder();
      } else if (id === 'card_collection') {
        audio.confirm();
        onOpenCollection();
      } else if (id === 'game_modes') {
        audio.cursor();
        setModesExpanded(true);
        setFocusPane('modes');
      } else if (id === 'settings') {
        audio.cursor();
        setShowOptionsModal(true);
      } else if (id === 'credits') {
        audio.cursor();
        setShowCreditsModal(true);
      }
    },
    [recentSave, onNewGame, onContinue, onOpenCharacter, onOpenDeckBuilder, onOpenCollection]
  );

  const handleSelectModeCard = useCallback(
    (id: ModeCardId) => {
      audio.unlock();
      audio.confirm();
      if (id === 'story_new') {
        if (recentSave) onContinue(recentSave);
        else onNewGame();
      } else if (id === 'endless') {
        onOpenEndless();
      } else if (id === 'online') {
        onOpenOnline();
      } else if (id === 'board_studio') {
        onOpenBoardEditor();
      }
    },
    [recentSave, onContinue, onNewGame, onOpenEndless, onOpenOnline, onOpenBoardEditor]
  );

  // Full 2D Keyboard Navigation (Desktop & Hardware Keyboards)
  useEffect(() => {
    if (anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      if (stage === 'BOOT_CREDIT' || stage === 'BOOT_VISTA') {
        if (k === 'enter' || k === ' ' || k === 'escape' || k === 'z' || k === 'e') {
          e.preventDefault();
          skipToPressStart();
        }
        return;
      }

      if (stage === 'PRESS_START') {
        if (k === 'enter' || k === ' ' || k === 'z' || k === 'e') {
          e.preventDefault();
          enterMainMenu();
        }
        return;
      }

      // MAIN_MENU keyboard controls across Left Menu & Right Mode Cards
      if (k === 'escape' || k === 'backspace' || k === 'x') {
        e.preventDefault();
        if (focusPane === 'modes') {
          audio.cancel();
          setFocusPane('menu');
          setModesExpanded(false);
        } else {
          audio.cancel();
          flashTransition('PRESS_START', 'anime_rockman_kaze');
        }
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        audio.cursor();
        if (focusPane === 'menu') {
          setFocusPane('modes');
        } else {
          setModeIdx((i) => (i + 1) % modeCards.length);
        }
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        audio.cursor();
        if (focusPane === 'modes') {
          if (modeIdx % 2 === 0) setFocusPane('menu');
          else setModeIdx((i) => (i - 1 + modeCards.length) % modeCards.length);
        }
      } else if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        audio.cursor();
        if (focusPane === 'menu') {
          setCursorIdx((i) => (i - 1 + menuItems.length) % menuItems.length);
        } else {
          setModeIdx((i) => (i - 2 + modeCards.length) % modeCards.length);
        }
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        audio.cursor();
        if (focusPane === 'menu') {
          setCursorIdx((i) => (i + 1) % menuItems.length);
        } else {
          setModeIdx((i) => (i + 2) % modeCards.length);
        }
      } else if (k === 'enter' || k === ' ' || k === 'z' || k === 'e') {
        e.preventDefault();
        if (focusPane === 'modes') {
          const card = modeCards[modeIdx] ?? modeCards[0];
          handleSelectModeCard(card.id);
        } else {
          const item = menuItems[cursorIdx] ?? menuItems[0];
          handleSelectMenuItem(item.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    anyModalOpen,
    stage,
    cursorIdx,
    focusPane,
    modeIdx,
    menuItems,
    modeCards,
    skipToPressStart,
    enterMainMenu,
    flashTransition,
    handleSelectMenuItem,
    handleSelectModeCard,
  ]);

  // Gamepad Controller Support (D-Pad / Left Stick + A/B/Start)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const onConnect = () => setGamepadConnected(true);
    const onDisconnect = () => {
      const pads = Array.from(navigator.getGamepads?.() ?? []).filter(Boolean);
      setGamepadConnected(pads.length > 0);
    };
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);

    let raf = 0;
    const poll = (now: number) => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p): p is Gamepad => Boolean(p && p.connected));
      if (pad && !anyModalOpen) {
        if (!gamepadConnected) setGamepadConnected(true);
        const pressedA = Boolean(pad.buttons[0]?.pressed || pad.buttons[9]?.pressed);
        const pressedB = Boolean(pad.buttons[1]?.pressed);
        const prevA = prevPadButtonsRef.current[0] ?? false;
        const prevB = prevPadButtonsRef.current[1] ?? false;
        prevPadButtonsRef.current[0] = pressedA;
        prevPadButtonsRef.current[1] = pressedB;

        const up = Boolean(pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.55);
        const down = Boolean(pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.55);
        const left = Boolean(pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.55);
        const right = Boolean(pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.55);

        if (pressedA && !prevA) {
          if (stage === 'BOOT_CREDIT' || stage === 'BOOT_VISTA') skipToPressStart();
          else if (stage === 'PRESS_START') enterMainMenu();
          else if (focusPane === 'modes') handleSelectModeCard((modeCards[modeIdx] ?? modeCards[0]).id);
          else handleSelectMenuItem((menuItems[cursorIdx] ?? menuItems[0]).id);
        } else if (pressedB && !prevB && stage === 'MAIN_MENU') {
          if (focusPane === 'modes') {
            audio.cancel();
            setFocusPane('menu');
            setModesExpanded(false);
          } else {
            audio.cancel();
            flashTransition('PRESS_START', 'anime_rockman_kaze');
          }
        } else if (stage === 'MAIN_MENU' && now - lastPadNavMsRef.current > 180) {
          if (up) {
            lastPadNavMsRef.current = now;
            audio.cursor();
            if (focusPane === 'menu') setCursorIdx((i) => (i - 1 + menuItems.length) % menuItems.length);
            else setModeIdx((i) => (i - 2 + modeCards.length) % modeCards.length);
          } else if (down) {
            lastPadNavMsRef.current = now;
            audio.cursor();
            if (focusPane === 'menu') setCursorIdx((i) => (i + 1) % menuItems.length);
            else setModeIdx((i) => (i + 2) % modeCards.length);
          } else if (right) {
            lastPadNavMsRef.current = now;
            audio.cursor();
            if (focusPane === 'menu') setFocusPane('modes');
            else setModeIdx((i) => (i + 1) % modeCards.length);
          } else if (left) {
            lastPadNavMsRef.current = now;
            audio.cursor();
            if (focusPane === 'modes') {
              if (modeIdx % 2 === 0) setFocusPane('menu');
              else setModeIdx((i) => (i - 1 + modeCards.length) % modeCards.length);
            }
          }
        }
      }
      raf = window.requestAnimationFrame(poll);
    };
    raf = window.requestAnimationFrame(poll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, [
    anyModalOpen,
    gamepadConnected,
    stage,
    focusPane,
    cursorIdx,
    modeIdx,
    menuItems,
    modeCards,
    skipToPressStart,
    enterMainMenu,
    flashTransition,
    handleSelectMenuItem,
    handleSelectModeCard,
  ]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#020814] select-none">
      {/* 1280x720 Anime Opening & 4x Integer GBA Backdrop Canvas */}
      <canvas
        ref={canvasRef}
        width={STARTUP_W}
        height={STARTUP_H}
        className={`fixed inset-0 w-full h-full object-cover pointer-events-none ${
          stage === 'BOOT_VISTA' ? '' : 'pixelated'
        }`}
      />

      {/* ===================== PHASE 1A: BOOT CREATOR SPLASH (XYZ) ===================== */}
      {stage === 'BOOT_CREDIT' && (
        <div
          onClick={skipToPressStart}
          className="fixed inset-0 z-20 flex flex-col items-center justify-between p-5 sm:p-8 cursor-pointer"
        >
          <div className="w-full flex justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                skipToPressStart();
              }}
              className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[10px]"
            >
              SKIP INTRO ▶
            </button>
          </div>

          <div className="text-center space-y-3 my-auto">
            <div className="inline-block bg-[#06142e]/90 border-3 border-[#38bdf8] px-6 py-4 shadow-[0_6px_0_#000]">
              <div className="font-pixel text-[10px] sm:text-xs text-[#7dd3fc] tracking-widest">
                YU-GI-OH! GX FAN RPG PROJECT
              </div>
              <div className="font-pixel text-2xl sm:text-4xl text-[#fff0a8] mt-1.5 drop-shadow-[0_3px_0_#000]">
                XYZ PRESENTS
              </div>
              <div className="font-pixel text-[10px] text-[#e2e8f0] mt-2">
                DUELIST UNBOUND · AUTHENTIC GBA EDITION
              </div>
            </div>
          </div>

          <div className="bg-[#061226]/85 border-2 border-[#38bdf8] px-4 py-1.5 font-pixel text-[10px] text-[#e0f2fe]">
            PRESS ENTER / SPACE OR CLICK TO SKIP
          </div>
        </div>
      )}

      {/* ===================== PHASE 1B: 30s GBA x GX OPENING SEQUENCE ===================== */}
      {stage === 'BOOT_VISTA' && (
        <div
          onClick={skipToPressStart}
          className="fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-3 sm:px-6 sm:py-4 cursor-pointer"
        >
          <div className="w-full flex justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                skipToPressStart();
              }}
              className="gba-btn gba-btn-cream px-3 py-1 font-pixel text-[10px]"
            >
              SKIP ▶
            </button>
          </div>

          <div className="my-auto w-full max-w-2xl text-center pointer-events-none">
            {cinematicCue.id === 'title_reveal' && cinematicSec >= 26.8 && (
              <div className="inline-block rpg-frame px-7 py-4">
                <div className="font-pixel text-xs sm:text-sm text-[#7dd3fc] tracking-[0.22em]">
                  YU-GI-OH! GX
                </div>
                <div className="font-pixel text-2xl sm:text-4xl text-[#fff0a8] mt-1.5 drop-shadow-[0_3px_0_#000]">
                  DUELIST UNBOUND
                </div>
              </div>
            )}
          </div>

          <div className="w-full max-w-3xl text-center pointer-events-none">
            <div className="inline-block bg-[#061226]/95 border-2 border-[#e8b931] px-4 py-1.5 shadow-[0_3px_0_#000]">
              <div className="font-pixel text-[10px] sm:text-xs text-[#fff0a8] tracking-wide">
                {cinematicCue.headline}
              </div>
              <div className="font-pixel text-[8px] sm:text-[9px] text-[#9bc5ef] mt-0.5">
                {cinematicCue.subtext}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== PHASE 2: PRESS START SCREEN (FULL-BLEED TITLE ARTWORK) ===================== */}
      {stage === 'PRESS_START' && (
        <div
          onClick={enterMainMenu}
          className="fixed inset-0 z-20 w-full h-full overflow-hidden bg-[#020814] cursor-pointer"
        >
          {/* Full-Bleed Edge-to-Edge Title Screen Image (Stationary; only start prompt bounces) */}
          {!imgError ? (
            <div className="absolute inset-0 w-full h-full">
              <img
                src={TITLE_SCREEN_IMAGE_URL}
                alt="Yu-Gi-Oh! GX: Duelist Unbound GBA Title Screen"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-fill pixelated select-none"
              />
              {/* Single Xenoverse 2-style prompt fully masking the baked-in static prompt */}
              <div className="absolute left-[29.5%] w-[41%] top-[66.8%] h-[7.2%] flex items-center justify-center pointer-events-none animate-prompt-bounce will-change-transform">
                <div className="w-full h-full flex items-center justify-center gap-2 sm:gap-3 px-4 bg-[#03123b] border-2 border-[#38bdf8]/85 shadow-[0_0_20px_rgba(3,18,59,0.98),0_3px_0_#000]">
                  <span className="font-pixel text-[clamp(11px,1.45vw,19px)] text-[#ef4444] drop-shadow-[0_2px_0_#000]">
                    ▶
                  </span>
                  <span className="font-pixel text-[clamp(10px,1.25vw,17px)] text-white tracking-wider drop-shadow-[0_2px_0_#000] animate-xenoverse-pulse whitespace-nowrap">
                    CLICK ANYWHERE TO START
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#06142e] p-6">
              <div className="text-center p-8 bg-[#06142e]/90 border-4 border-[#e8b931] space-y-5">
                <div>
                  <div className="font-pixel text-sm text-[#e8b931] mb-2">YU-GI-OH! GX</div>
                  <h1 className="font-pixel text-3xl sm:text-5xl text-white drop-shadow-[0_4px_0_#000]">
                    DUELIST UNBOUND
                  </h1>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    enterMainMenu();
                  }}
                  className="bg-[#061226] border-3 border-[#e8b931] px-6 py-2 font-pixel text-xs sm:text-sm text-[#fff0a8] animate-prompt-bounce shadow-[0_4px_0_#000]"
                >
                  ▶ CLICK ANYWHERE TO START
                </button>
              </div>
            </div>
          )}

          {/* Floating Corner Utility Controls */}
          <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <button
              onClick={(e) => {
                e.stopPropagation();
                replayOpeningCinematic();
              }}
              className="pointer-events-auto gba-btn gba-btn-cream flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px] opacity-90 hover:opacity-100"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">REPLAY INTRO</span>
            </button>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  audio.unlock();
                  audio.cursor();
                  setShowSoundtrackModal(true);
                }}
                className="gba-btn gba-btn-cream flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px] opacity-90 hover:opacity-100"
              >
                <Music className="w-3.5 h-3.5 text-[#26568f]" />
                <span className="hidden sm:inline">SOUNDTRACK</span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  audio.unlock();
                  onToggleBgm();
                }}
                className="gba-btn gba-btn-cream flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px] opacity-90 hover:opacity-100"
                aria-label={bgmEnabled ? 'Mute music' : 'Enable music'}
              >
                {bgmEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#26568f]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{bgmEnabled ? 'BGM ON' : 'BGM OFF'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle retro GBA white flash wipe */}
      {flashing && (
        <div className="fixed inset-0 z-50 bg-white pointer-events-none animate-gba-flash" />
      )}

      {/* ===================== PHASE 3: XENOVERSE / SHINOBI STRIKER INSPIRED GBA STARTUP MENU ===================== */}
      {stage === 'MAIN_MENU' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-6 overflow-y-auto">
          {/* Top Bar */}
          <div className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  audio.cancel();
                  flashTransition('PRESS_START', 'anime_rockman_kaze');
                }}
                className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[10px]"
              >
                ◀ TITLE SCREEN
              </button>
              <button
                onClick={replayOpeningCinematic}
                className="gba-btn gba-btn-cream flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px]"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">REPLAY INTRO</span>
              </button>
              <div className="hidden md:flex items-center gap-2 bg-[#0b1830]/90 border-2 border-[#26568f] px-3 py-1 text-[10px] font-pixel text-[#fff0a8]">
                <span>YU-GI-OH! GX: DUELIST UNBOUND</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  audio.unlock();
                  audio.cursor();
                  setShowSoundtrackModal(true);
                }}
                className="gba-btn gba-btn-cream flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px]"
              >
                <Music className="w-3.5 h-3.5 text-[#26568f]" />
                <span>SOUNDTRACK</span>
              </button>
              <button
                onClick={() => {
                  audio.unlock();
                  onToggleBgm();
                }}
                className="gba-btn gba-btn-cream flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px]"
              >
                {bgmEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#26568f]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{bgmEnabled ? 'MUSIC ON' : 'MUSIC OFF'}</span>
              </button>
            </div>
          </div>

          {/* Center Two-Column GBA × GX Command & Game Modes Hub */}
          <div className="w-full max-w-5xl mx-auto my-auto py-2 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* LEFT COLUMN: 9 Core Menu Commands */}
            <div className="lg:col-span-5 gba-frame flex flex-col overflow-hidden">
              <div className="gba-steel-header px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="gba-rivet" aria-hidden="true" />
                  <span className="font-pixel text-xs text-[#fff0a8]">DUELIST COMMANDS</span>
                </div>
                <span className="font-pixel text-[9px] text-sky-200">CREATOR: XYZ</span>
              </div>

              <div className="p-2.5 space-y-1.5 flex-1 flex flex-col justify-center bg-[#f6f2e2]">
                {menuItems.map((item, idx) => {
                  const selected = focusPane === 'menu' && cursorIdx === idx;
                  const Icon =
                    item.id === 'new_game'
                      ? Play
                      : item.id === 'continue'
                        ? Sparkles
                        : item.id === 'load_game'
                          ? FolderOpen
                          : item.id === 'character'
                            ? User
                            : item.id === 'deck_builder'
                              ? Layers
                              : item.id === 'card_collection'
                                ? BookOpen
                                : item.id === 'game_modes'
                                  ? Compass
                                  : item.id === 'settings'
                                    ? Settings
                                    : Award;

                  return (
                    <button
                      key={item.id}
                      onMouseEnter={() => {
                        setFocusPane('menu');
                        setCursorIdx(idx);
                      }}
                      onClick={() => handleSelectMenuItem(item.id)}
                      className={`w-full text-left px-3 py-1.5 border-2 transition-transform flex items-center justify-between gap-2 min-h-[38px] ${
                        item.disabled
                          ? 'bg-[#e2dcc4] border-[#b5ad92] opacity-65 cursor-not-allowed'
                          : selected
                            ? 'bg-[#26568f] text-white border-[#142342] shadow-[inset_0_0_0_2px_#e8b931,0_2px_0_#070c17] -translate-x-0.5'
                            : 'bg-[#ebe4cb] text-[#142342] border-[#96a4bd] hover:border-[#26568f]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-pixel text-[11px] w-3 shrink-0 ${
                            selected ? 'text-[#e8b931] animate-gba-blink' : 'text-transparent'
                          }`}
                        >
                          ▶
                        </span>
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selected ? 'text-[#fff0a8]' : item.accent
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`font-pixel text-[11px] truncate ${
                              selected ? 'text-[#fff0a8]' : 'text-[#142342]'
                            }`}
                          >
                            {item.label}
                          </div>
                          <div
                            className={`text-[9.5px] truncate font-medium leading-tight ${
                              selected ? 'text-sky-100' : 'text-[#4b5a75]'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: Duelist Save Showcase + Game Modes Grid + Quick Tools */}
            <div className="lg:col-span-7 flex flex-col gap-3 justify-between">
              {/* Save / Profile Card */}
              <div className="gba-frame overflow-hidden">
                <div className="gba-steel-header px-3.5 py-2 flex items-center justify-between">
                  <span className="font-pixel text-[10px] text-[#fff0a8]">
                    {recentSave ? 'ACTIVE DUELIST RECORD' : 'NEW ACADEMY ENROLLMENT'}
                  </span>
                  <span className="font-pixel text-[9px] text-sky-200">
                    {canonicalChar ? `DUELIST: ${canonicalChar.name}` : 'LOCAL ARCHIVE READY'}
                  </span>
                </div>

                {recentSave ? (
                  <div className="p-3 bg-[#f6f2e2] flex flex-wrap sm:flex-nowrap items-center gap-3">
                    <div
                      onClick={() => handleSelectMenuItem('continue')}
                      className="flex-1 min-w-0 flex items-center gap-3 cursor-pointer hover:opacity-95"
                    >
                      <div className="w-16 h-16 shrink-0 border-2 border-[#142342] bg-[#0e1e38] overflow-hidden">
                        <PortraitCanvas appearance={recentSave.player.appearance} size={64} />
                      </div>
                      <div className="flex-1 min-w-0 grid grid-cols-2 gap-y-1 gap-x-2 text-xs">
                        <div>
                          <span className="text-[10px] text-[#4b5a75] font-semibold">PLAYER</span>
                          <div className="font-pixel text-sm text-[#142342] truncate">
                            {recentSave.player.name}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#4b5a75] font-semibold">LOCATION</span>
                          <div className="font-bold text-[#142342] truncate">
                            {getMap(recentSave.position.mapId).name}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#4b5a75] font-semibold">REP / RECORD</span>
                          <div className="font-mono-num font-bold text-[#26568f]">
                            {recentSave.player.reputation} REP · {recentSave.player.wins}W-{recentSave.player.losses}L
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#4b5a75] font-semibold">DP / PLAYTIME</span>
                          <div className="font-mono-num font-bold text-[#a67a12]">
                            {recentSave.player.dp} DP · {formatPlayTime(recentSave.playTimeSeconds)}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="hidden sm:flex items-center justify-center w-14 h-16 gba-inset shrink-0">
                        <OverworldSpriteCanvas
                          appearance={recentSave.player.appearance}
                          direction="down"
                          frame={walkFrame}
                          scale={1}
                        />
                      </div>
                      <button
                        onClick={() => handleSelectMenuItem('character')}
                        className="gba-btn gba-btn-cream px-2.5 py-2 font-pixel text-[8px] flex flex-col items-center gap-1"
                        title="Open Character Wardrobe & Customizer"
                      >
                        <User className="w-3.5 h-3.5 text-[#0f766e]" />
                        <span>STYLE</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#f6f2e2] flex items-center gap-4">
                    {!imgError && (
                      <img
                        src={TITLE_SCREEN_IMAGE_URL}
                        alt="Duelist Unbound Emblem"
                        referrerPolicy="no-referrer"
                        onError={() => setImgError(true)}
                        className="w-28 h-21 object-cover border-2 border-[#142342] pixelated shrink-0"
                      />
                    )}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="font-pixel text-xs text-[#1b3b66]">
                        WELCOME TO DUELIST UNBOUND
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed">
                        Select <strong>NEW GAME</strong> to customize your duelist, clear the Entrance Exam, and explore Duel Academy Island.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Game Modes & Online Features Matrix */}
              <div
                className={`gba-frame overflow-hidden ${
                  modesExpanded || focusPane === 'modes'
                    ? 'ring-2 ring-[#e8b931]'
                    : ''
                }`}
              >
                <div className="gba-steel-header px-3.5 py-1.5 flex items-center justify-between">
                  <span className="font-pixel text-[10px] text-[#fff0a8] flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#e8b931]" /> GAME MODES &amp; ARENAS
                  </span>
                  <span className="font-pixel text-[8.5px] text-sky-200">
                    {focusPane === 'modes' ? 'SELECT MODE ▶' : 'QUICK LAUNCH'}
                  </span>
                </div>
                <div className="p-2.5 bg-[#f6f2e2] grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {modeCards.map((card, idx) => {
                    const isModeSel = focusPane === 'modes' && modeIdx === idx;
                    const ModeIcon =
                      card.id === 'story_new'
                        ? Play
                        : card.id === 'endless'
                          ? Compass
                          : card.id === 'online'
                            ? Globe
                            : Palette;
                    return (
                      <button
                        key={card.id}
                        onMouseEnter={() => {
                          setFocusPane('modes');
                          setModeIdx(idx);
                        }}
                        onClick={() => handleSelectModeCard(card.id)}
                        className={`p-2.5 border-2 text-left transition-transform flex flex-col justify-between gap-1 ${
                          isModeSel
                            ? 'bg-[#26568f] text-white border-[#142342] shadow-[inset_0_0_0_2px_#e8b931,0_2px_0_#070c17] -translate-y-0.5'
                            : 'gba-inset bg-[#efe9d4] hover:border-[#26568f] text-[#142342]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`flex items-center gap-1.5 font-pixel text-[9.5px] ${
                              isModeSel ? 'text-[#fff0a8]' : card.accent
                            }`}
                          >
                            <ModeIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{card.title}</span>
                          </span>
                          <span
                            className={`font-pixel text-[7px] px-1.5 py-0.5 border ${
                              isModeSel
                                ? 'bg-[#e8b931] text-[#142342] border-[#142342]'
                                : 'bg-[#142342] text-[#fff0a8] border-[#070c17]'
                            }`}
                          >
                            {card.badge}
                          </span>
                        </div>
                        <div
                          className={`text-[10.5px] truncate font-medium ${
                            isModeSel ? 'text-sky-100' : 'text-[#4b5a75]'
                          }`}
                        >
                          {card.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* GBA Bottom Prompt Footer */}
          <div className="gba-unbound-panel w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[10px] font-pixel text-[#f1f5f9] px-3 py-1.5 shrink-0">
            <span className="text-[#cbd5e1] flex items-center gap-2">
              <span>DUELIST UNBOUND BY [XYZ] · AUTHENTIC GBA PIXEL EDITION</span>
              {gamepadConnected && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#15803d] text-white border border-[#070c17] text-[8px]">
                  <Gamepad2 className="w-3 h-3" /> CONTROLLER READY
                </span>
              )}
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="gba-key-cap">✚</span> Navigate
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="gba-key-cap">A</span> Select
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="gba-key-cap">B</span> Back
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Existing Multi-Slot Save / Load Modal */}
      {showLoadModal && (
        <SaveLoadModal
          mode="load"
          onClose={() => {
            setShowLoadModal(false);
            setRecentSave(getMostRecentSave());
          }}
          onLoad={(data) => {
            setShowLoadModal(false);
            onContinue(data);
          }}
        />
      )}

      {/* Existing-Synced Options & Audio Modal */}
      {showOptionsModal && (
        <OptionsModal
          onClose={() => setShowOptionsModal(false)}
          onSettingsChanged={(patch) => {
            onUpdateSettings?.(patch);
          }}
        />
      )}

      {/* Franchise Soundtrack Studio Modal */}
      {showSoundtrackModal && (
        <SoundtrackModal
          onClose={() => setShowSoundtrackModal(false)}
          onSyncSettings={(patch) => {
            onUpdateSettings?.(patch);
          }}
        />
      )}

      {/* Credits Modal */}
      {showCreditsModal && (
        <CreditsModal
          endingId={recentSave?.story?.endingId}
          onClose={() => setShowCreditsModal(false)}
        />
      )}
    </div>
  );
}
