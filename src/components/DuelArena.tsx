import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Palette, Shield, Sparkles, Swords, Trophy, X, ZoomIn } from 'lucide-react';
import type { ArenaVenueId, CharacterAppearance, HologramStyleId } from '../types/game';
import { type DeckDefinition, getCard, type TcgCard } from '../data/tcgCards';
import {
  activateFieldSpellEffect,
  activateMonsterIgnition,
  activateSetCard,
  activateSpellFromHand,
  advancePhase,
  canActivateFieldSpellEffect,
  canActivateHandSpell,
  canActivateMonsterIgnition,
  canMonsterAttack,
  canSpecialSummonFromHand,
  cancelAttackReplay,
  cancelPendingChoice,
  changeMonsterPosition,
  concedeDuel,
  confirmAttackReplay,
  createDuel,
  declareAttack,
  type CoinSide,
  type DuelModifiers,
  type DuelSide,
  type DuelState,
  type FieldMonster,
  getAvailableFusions,
  getEffectiveStats,
  getRequiredTributes,
  getSkyscraperPreview,
  passResponseWindow,
  type PriorityMode,
  resolveChain,
  resolveCoinToss,
  resolvePendingChoice,
  respondToWindow,
  runOpponentTurn,
  setPriorityMode,
  setSpellTrap,
  summonMonster,
  timeoutTurn,
} from '../engine/duelEngine';
import type { DuelActionCommand } from '../engine/duelActions';
import type { BoardConfig } from '../data/duelBoards';
import {
  loadActiveBoardConfig,
  loadBoardPresets,
  saveActiveBoardConfig,
} from '../systems/boardStorage';
import {
  ChampionshipVenueBackdrop,
  DuelPlaymatBackdrop,
  DuelZoneSlot,
  type GuidanceState,
} from './DuelBoardSurface';
import { DuelSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import {
  CardInspectModal,
  formatCardStatValue,
  getCardRankOrLevelText,
  PixelCard,
} from './PixelCard';
import {
  DuelCardHoverPreview,
  type DuelCardHoverTarget,
  getElementAnchorRect,
} from './DuelCardHoverPreview';
import { CardSelectionModal } from './CardSelectionModal';
import { DuelCombatFxLayer } from './DuelCombatFxLayer';
import {
  DuelCoinTossOverlay,
  type ServerCoinResultPayload,
} from './DuelCoinTossOverlay';
import { loadAudioPreferences } from '../systems/audioPreferences';
import { audio, type TrackId } from '../audio/sfx';

export interface DuelResult {
  won: boolean;
  turns: number;
  remainingLp: number;
  surrendered?: boolean;
  burnDamageDealt?: number;
  finisherName?: string;
  finisherPasscode?: string;
  swingTurns?: string[];
}

export const DUEL_BOOKMARK_KEY = 'ygo_duel_bookmark_v1';

interface SavedDuelBookmark {
  playerName: string;
  opponentName: string;
  opponentDeckId: string;
  duel: DuelState;
  savedAt: string;
}

export interface ShadowDuelPresentation {
  arenaTitle: string;
  introQuote: string;
  hazardText?: string;
  auraHex?: string;
}

export interface PvpArenaBinding {
  localSide: DuelSide;
  tagSeat?: 0 | 1;
  partnerAppearance?: Partial<CharacterAppearance>;
  externalState: DuelState;
  onLocalAction: (nextState: DuelState) => void;
  onActionCommand?: (command: DuelActionCommand) => void;
  onSurrender?: () => void;
  coinToss?: {
    canCallCoin: boolean;
    opponentCallingName?: string;
    serverResult: ServerCoinResultPayload | null;
    onRequestServerToss: (choice: CoinSide) => void;
  };
}

interface DuelArenaProps {
  playerName: string;
  playerAppearance: Partial<CharacterAppearance>;
  playerDeck: DeckDefinition;
  opponentName: string;
  opponentTitle?: string;
  opponentAppearance: Partial<CharacterAppearance>;
  opponentDeck: DeckDefinition;
  boardConfig?: BoardConfig;
  opponentBoardConfig?: BoardConfig;
  onOpenBoardEditor?: () => void;
  bgmTrack?: TrackId;
  modifiers?: DuelModifiers;
  modeBadge?: string;
  shadowDuel?: ShadowDuelPresentation;
  isExamMatch?: boolean;
  finisherCounts?: Record<string, number>;
  pvpMode?: PvpArenaBinding;
  hologramStyle?: HologramStyleId;
  initialHologramsEnabled?: boolean;
  venueId?: ArenaVenueId;
  venueName?: string;
  onStateChange?: (state: DuelState) => void;
  onComplete: (result: DuelResult) => void;
}

function hasFieldEffectActive(m: FieldMonster, side: DuelSide, state: DuelState): boolean {
  if (m.faceDown) return false;
  if (m.atkBonus > 0 || m.defBonus > 0 || Boolean(m.powerBondRecoil)) return true;
  const c = getCard(m.passcode);
  const owner = state[side];
  const opp = state[side === 'player' ? 'opponent' : 'player'];
  if ((owner.fieldSpell === '00295517' || opp.fieldSpell === '00295517') && c.attribute === 'WATER') {
    return true;
  }
  if (
    (owner.fieldSpell === '63035430' || opp.fieldSpell === '63035430') &&
    c.archetype === 'Elemental HERO'
  ) {
    return true;
  }
  if (
    c.effectId === 'dmg_gy_boost' &&
    (owner.graveyard.includes('46986414') || opp.graveyard.includes('46986414'))
  ) {
    return true;
  }
  if (c.passcode === '25366484' && owner.graveyard.some((p) => getCard(p).archetype === 'Elemental HERO')) {
    return true;
  }
  return false;
}

export function DuelArena({
  playerName,
  playerAppearance,
  playerDeck,
  opponentName,
  opponentTitle = 'Duel Academy',
  opponentAppearance,
  opponentDeck,
  boardConfig,
  opponentBoardConfig,
  onOpenBoardEditor,
  bgmTrack = 'duel_standard',
  modifiers,
  modeBadge = 'GX DUEL',
  shadowDuel,
  isExamMatch = false,
  finisherCounts,
  pvpMode,
  hologramStyle: _hologramStyle,
  initialHologramsEnabled: _initialHologramsEnabled,
  venueId,
  venueName,
  onStateChange,
  onComplete,
}: DuelArenaProps) {
  const mySide: DuelSide = pvpMode ? pvpMode.localSide : 'player';
  const oppSide: DuelSide = mySide === 'player' ? 'opponent' : 'player';

  const [savedBookmark, setSavedBookmark] = useState<SavedDuelBookmark | null>(() => {
    if (pvpMode) return null;
    try {
      const raw = localStorage.getItem(DUEL_BOOKMARK_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedDuelBookmark;
      if (parsed?.duel && !parsed.duel.winner && parsed.opponentDeckId === opponentDeck.id) {
        return parsed;
      }
    } catch {
      // ignore corrupted bookmark
    }
    return null;
  });

  const [localDuel, setLocalDuel] = useState<DuelState>(() =>
    pvpMode
      ? pvpMode.externalState
      : createDuel(playerName, playerDeck, opponentName, opponentDeck, modifiers)
  );
  const duel = pvpMode ? pvpMode.externalState : localDuel;
  const updateDuel = (updater: DuelState | ((prev: DuelState) => DuelState)) => {
    const prev = pvpMode ? pvpMode.externalState : localDuel;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (next === prev) return;
    if (pvpMode) {
      pvpMode.onLocalAction(next);
    } else {
      setLocalDuel(next);
    }
    onStateChange?.(next);
  };
  const dispatchDuelAction = (
    command: DuelActionCommand,
    fallbackUpdater: (prev: DuelState) => DuelState
  ) => {
    if (pvpMode?.onActionCommand) {
      pvpMode.onActionCommand(command);
      return;
    }
    updateDuel(fallbackUpdater);
  };

  const [selectedHandIdx, setSelectedHandIdx] = useState<number | null>(null);
  const [selectedTributeSlots, setSelectedTributeSlots] = useState<number[]>([]);
  const [selectedAttacker, setSelectedAttacker] = useState<number | null>(null);
  const [selectedPlayerSlot, setSelectedPlayerSlot] = useState<number | null>(null);
  const [selectedSTSlot, setSelectedSTSlot] = useState<number | null>(null);
  const [inspected, setInspected] = useState<TcgCard>(() => getCard(playerDeck.acePasscode));
  const [zoomInfo, setZoomInfo] = useState<{ card: TcgCard; atk?: number; def?: number } | null>(null);
  const [holoPrefs] = useState(() => loadAudioPreferences());
  const [pvpGuestCoinDone, setPvpGuestCoinDone] = useState(false);
  const [zoneFxMap, setZoneFxMap] = useState<
    Record<string, 'settle' | 'flip' | 'lunge-up' | 'lunge-down' | 'hit'>
  >({});
  const lastZoneFxSeqRef = useRef<number>((duel.events ?? [])[(duel.events ?? []).length - 1]?.seq ?? 0);
  const arenaMainRef = useRef<HTMLElement | null>(null);
  const boardStageRef = useRef<HTMLDivElement | null>(null);
  const [zoneModal, setZoneModal] = useState<{ title: string; cards: TcgCard[] } | null>(null);
  const [shadowIntroOpen, setShadowIntroOpen] = useState<boolean>(Boolean(shadowDuel));
  const [vsIntroOpen, setVsIntroOpen] = useState<boolean>(() => !pvpMode && !shadowDuel);
  const [fastForward, setFastForward] = useState(false);
  const [concedeReaction, setConcedeReaction] = useState<string | null>(null);
  const [fusionPicker, setFusionPicker] = useState<{ handIdx: number; options: string[] } | null>(
    null
  );
  const [flashBanner, setFlashBanner] = useState<{
    text: string;
    kind: NonNullable<DuelState['lastFlash']>['kind'];
    isOpponent?: boolean;
  } | null>(null);
  const [shakeFx, setShakeFx] = useState(false);
  const [attackSlashFx, setAttackSlashFx] = useState(false);
  const [oppResponseBanner, setOppResponseBanner] = useState<string | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [turnTimeRemaining, setTurnTimeRemaining] = useState<number | null>(null);
  const [hoverPreview, setHoverPreview] = useState<DuelCardHoverTarget | null>(null);
  const lastPadMoveMsRef = useRef<number>(0);
  const prevPadButtonsRef = useRef<boolean[]>([false, false, false, false]);
  const coinTossPending = Boolean(duel.turnOrder && !duel.turnOrder.resolved);
  const coinTossOpen = Boolean(
    coinTossPending &&
      !duel.winner &&
      !savedBookmark &&
      !vsIntroOpen &&
      !(shadowDuel && shadowIntroOpen) &&
      !pvpGuestCoinDone
  );

  const showCardPreview = useCallback(
    (
      el: HTMLElement | null,
      payload: Omit<DuelCardHoverTarget, 'anchorRect'>
    ) => {
      if (!el) return;
      const anchorRect = getElementAnchorRect(el);
      if (!payload.hiddenOpponent) {
        setInspected(payload.card);
      }
      setHoverPreview({ ...payload, anchorRect });
    },
    []
  );

  const clearCardPreview = useCallback((sourceId?: string) => {
    setHoverPreview((prev) => {
      if (!prev) return null;
      if (!sourceId || prev.sourceId === sourceId) return null;
      return prev;
    });
  }, []);

  const cardPreviewBind = useCallback(
    (
      sourceId: string,
      card: TcgCard,
      zoneLabel: string,
      opts?: {
        atkOverride?: number;
        defOverride?: number;
        hiddenOpponent?: boolean;
        faceDownOwn?: boolean;
        onActivate?: () => void;
      }
    ) => ({
      'data-duel-card-slot': sourceId,
      tabIndex: 0,
      onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
        showCardPreview(e.currentTarget, {
          sourceId,
          card,
          zoneLabel,
          atkOverride: opts?.atkOverride,
          defOverride: opts?.defOverride,
          hiddenOpponent: opts?.hiddenOpponent,
          faceDownOwn: opts?.faceDownOwn,
        });
      },
      onMouseLeave: () => clearCardPreview(sourceId),
      onFocus: (e: React.FocusEvent<HTMLElement>) => {
        showCardPreview(e.currentTarget, {
          sourceId,
          card,
          zoneLabel,
          atkOverride: opts?.atkOverride,
          defOverride: opts?.defOverride,
          hiddenOpponent: opts?.hiddenOpponent,
          faceDownOwn: opts?.faceDownOwn,
        });
      },
      onBlur: () => clearCardPreview(sourceId),
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (opts?.onActivate) {
            opts.onActivate();
          } else {
            const firstChild = e.currentTarget.firstElementChild as HTMLElement | null;
            if (firstChild) {
              firstChild.click();
            } else {
              e.currentTarget.click();
            }
          }
        } else if ((e.key === 'i' || e.key === 'I') && !opts?.hiddenOpponent) {
          e.preventDefault();
          e.stopPropagation();
          audio.cursor();
          setZoomInfo({
            card,
            atk: opts?.atkOverride,
            def: opts?.defOverride,
          });
        }
      },
    }),
    [showCardPreview, clearCardPreview]
  );

  // Hold Spacebar for 2x animation & AI speed-up
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        setFastForward(true);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setFastForward(false);
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Auto-dismiss floating hover preview when match ends or modal/intro overlays take over
  useEffect(() => {
    if (
      duel.winner ||
      coinTossPending ||
      vsIntroOpen ||
      shadowIntroOpen ||
      zoomInfo ||
      fusionPicker ||
      concedeReaction ||
      duel.pendingChoice
    ) {
      setHoverPreview(null);
    }
  }, [
    duel.winner,
    coinTossPending,
    vsIntroOpen,
    shadowIntroOpen,
    zoomInfo,
    fusionPicker,
    concedeReaction,
    duel.pendingChoice,
  ]);

  useEffect(() => {
    if (!zoneModal) {
      setHoverPreview((prev) =>
        prev && prev.sourceId.startsWith('zone_modal_') ? null : prev
      );
    }
  }, [zoneModal]);

  const moveCardFocus = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      const scopeRoot: ParentNode = zoneModal
        ? document.querySelector('[data-zone-modal-body="true"]') ?? document
        : document;
      const allSlots = Array.from(
        scopeRoot.querySelectorAll<HTMLElement>('[data-duel-card-slot]')
      ).filter((el) => {
        if (!zoneModal && el.closest('[data-zone-modal-body="true"]')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (allSlots.length === 0) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const curIdx = activeEl ? allSlots.indexOf(activeEl) : -1;
      if (curIdx === -1) {
        const defaultTarget =
          allSlots.find((el) => el.dataset.duelCardSlot?.startsWith('hand_')) ??
          allSlots[0];
        defaultTarget.focus();
        return;
      }

      const curRect = allSlots[curIdx].getBoundingClientRect();
      const curX = curRect.left + curRect.width / 2;
      const curY = curRect.top + curRect.height / 2;

      let bestEl: HTMLElement | null = null;
      let bestScore = Number.POSITIVE_INFINITY;

      for (const cand of allSlots) {
        if (cand === allSlots[curIdx]) continue;
        const r = cand.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = cx - curX;
        const dy = cy - curY;

        const isCandidate =
          (dir === 'right' && dx > 8 && Math.abs(dy) < Math.max(85, r.height * 1.1)) ||
          (dir === 'left' && dx < -8 && Math.abs(dy) < Math.max(85, r.height * 1.1)) ||
          (dir === 'down' && dy > 10) ||
          (dir === 'up' && dy < -10);

        if (!isCandidate) continue;

        const score =
          dir === 'left' || dir === 'right'
            ? Math.abs(dx) + Math.abs(dy) * 2.2
            : Math.abs(dy) + Math.abs(dx) * 0.75;

        if (score < bestScore) {
          bestScore = score;
          bestEl = cand;
        }
      }

      if (!bestEl && (dir === 'left' || dir === 'right')) {
        const delta = dir === 'right' ? 1 : -1;
        bestEl = allSlots[(curIdx + delta + allSlots.length) % allSlots.length];
      }

      if (bestEl) {
        audio.cursor();
        bestEl.focus();
      }
    },
    [zoneModal]
  );

  // Keyboard arrow navigation & Escape dismiss for Duel card previews
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (
        duel.winner ||
        coinTossPending ||
        vsIntroOpen ||
        shadowIntroOpen ||
        zoomInfo ||
        fusionPicker ||
        concedeReaction ||
        duel.pendingChoice
      ) {
        if (e.key === 'Escape' && zoomInfo) {
          e.preventDefault();
          audio.cancel();
          setZoomInfo(null);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (zoneModal) {
          audio.cancel();
          setZoneModal(null);
          return;
        }
        if (hoverPreview) {
          setHoverPreview(null);
          const activeEl = document.activeElement as HTMLElement | null;
          if (activeEl?.hasAttribute('data-duel-card-slot')) {
            activeEl.blur();
          }
          return;
        }
        if (
          selectedHandIdx !== null ||
          selectedAttacker !== null ||
          selectedPlayerSlot !== null ||
          selectedSTSlot !== null
        ) {
          audio.cancel();
          setSelectedHandIdx(null);
          setSelectedAttacker(null);
          setSelectedPlayerSlot(null);
          setSelectedSTSlot(null);
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveCardFocus('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveCardFocus('right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveCardFocus('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveCardFocus('down');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    duel.winner,
    coinTossPending,
    vsIntroOpen,
    shadowIntroOpen,
    zoomInfo,
    fusionPicker,
    concedeReaction,
    duel.pendingChoice,
    zoneModal,
    hoverPreview,
    selectedHandIdx,
    selectedAttacker,
    selectedPlayerSlot,
    selectedSTSlot,
    moveCardFocus,
  ]);

  // Gamepad / Controller navigation for in-duel card previews & actions
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let rafId = 0;

    const pollGamepad = () => {
      rafId = window.requestAnimationFrame(pollGamepad);
      if (
        duel.winner ||
        coinTossPending ||
        vsIntroOpen ||
        shadowIntroOpen ||
        zoomInfo ||
        fusionPicker ||
        concedeReaction ||
        duel.pendingChoice
      ) {
        return;
      }

      const pads = navigator.getGamepads?.();
      const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (!pad) return;

      const now = performance.now();
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      const dLeft = pad.buttons[14]?.pressed || axX < -0.55;
      const dRight = pad.buttons[15]?.pressed || axX > 0.55;
      const dUp = pad.buttons[12]?.pressed || axY < -0.55;
      const dDown = pad.buttons[13]?.pressed || axY > 0.55;

      if ((dLeft || dRight || dUp || dDown) && now - lastPadMoveMsRef.current > 190) {
        lastPadMoveMsRef.current = now;
        if (dLeft) moveCardFocus('left');
        else if (dRight) moveCardFocus('right');
        else if (dUp) moveCardFocus('up');
        else if (dDown) moveCardFocus('down');
      }

      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const bPressed = Boolean(pad.buttons[1]?.pressed);
      const xPressed = Boolean(pad.buttons[2]?.pressed);
      const prevA = prevPadButtonsRef.current[0];
      const prevB = prevPadButtonsRef.current[1];
      const prevX = prevPadButtonsRef.current[2];

      if (aPressed && !prevA) {
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl?.hasAttribute('data-duel-card-slot')) {
          activeEl.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
          );
        }
      }
      if (bPressed && !prevB) {
        if (zoneModal) {
          audio.cancel();
          setZoneModal(null);
        } else {
          setHoverPreview(null);
          setSelectedHandIdx(null);
          setSelectedAttacker(null);
          setSelectedPlayerSlot(null);
          setSelectedSTSlot(null);
        }
      }
      if (xPressed && !prevX && hoverPreview && !hoverPreview.hiddenOpponent) {
        audio.cursor();
        setZoomInfo({
          card: hoverPreview.card,
          atk: hoverPreview.atkOverride,
          def: hoverPreview.defOverride,
        });
      }

      prevPadButtonsRef.current = [aPressed, bPressed, xPressed, false];
    };

    rafId = window.requestAnimationFrame(pollGamepad);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    duel.winner,
    coinTossPending,
    vsIntroOpen,
    shadowIntroOpen,
    zoomInfo,
    fusionPicker,
    concedeReaction,
    duel.pendingChoice,
    zoneModal,
    hoverPreview,
    moveCardFocus,
  ]);

  // Customizable Duel Board state (cosmetic-only; synced if prop changes)
  const [activeBoard, setActiveBoard] = useState<BoardConfig>(
    () => boardConfig ?? loadActiveBoardConfig()
  );
  const [boardView, setBoardView] = useState<'player' | 'opponent'>('player');
  const presets = useMemo(() => loadBoardPresets(), []);

  useEffect(() => {
    if (boardConfig) setActiveBoard(boardConfig);
  }, [boardConfig]);

  useEffect(() => {
    if (!shadowIntroOpen) return;
    const id = window.setTimeout(() => setShadowIntroOpen(false), 2400);
    return () => window.clearTimeout(id);
  }, [shadowIntroOpen]);

  useEffect(() => {
    if (!vsIntroOpen || savedBookmark) return;
    const closeIntro = () => setVsIntroOpen(false);
    const id = window.setTimeout(closeIntro, fastForward ? 450 : 1350);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape' || e.code === 'Space') {
        closeIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [vsIntroOpen, savedBookmark, fastForward]);

  // Turn countdown timer (active whenever turnTimerSec > 0 and no blocking overlay is open)
  useEffect(() => {
    const limit = duel.turnTimerSec;
    const timerPaused = Boolean(
      coinTossPending || vsIntroOpen || shadowIntroOpen || savedBookmark || concedeReaction
    );
    if (!limit || limit <= 0 || duel.winner) {
      setTurnTimeRemaining(null);
      return;
    }
    if (timerPaused) {
      return;
    }
    const tickTimer = () => {
      const elapsedSec = Math.floor((Date.now() - (duel.lastActionTimestampMs ?? Date.now())) / 1000);
      const rem = Math.max(0, limit - elapsedSec);
      setTurnTimeRemaining(rem);
      if (rem === 0 && duel.activeSide === mySide && !duel.winner) {
        dispatchDuelAction({ kind: 'timeout_turn' }, (prev) => timeoutTurn(prev));
      }
    };
    tickTimer();
    const iv = window.setInterval(tickTimer, 1000);
    return () => window.clearInterval(iv);
  }, [
    duel.turnTimerSec,
    duel.lastActionTimestampMs,
    duel.activeSide,
    duel.winner,
    mySide,
    coinTossPending,
    vsIntroOpen,
    shadowIntroOpen,
    savedBookmark,
    concedeReaction,
  ]);

  useEffect(() => {
    setSelectedTributeSlots([]);
  }, [selectedHandIdx, duel.turn, duel.phase, duel.activeSide]);

  useEffect(() => {
    setSelectedHandIdx(null);
    setSelectedAttacker(null);
    setSelectedPlayerSlot(null);
    setSelectedSTSlot(null);
  }, [duel.turn, duel.phase, duel.activeSide, duel.winner]);

  const displayBoard =
    boardView === 'opponent' && opponentBoardConfig ? opponentBoardConfig : activeBoard;

  const myDuelist = duel[mySide];
  const oppDuelist = duel[oppSide];

  // Start opponent-matched live anime duel theme, escalating on low LP & late climax
  useEffect(() => {
    if (duel.winner) return;
    const lpPct = (myDuelist.lp / Math.max(1, myDuelist.maxLp)) * 100;
    const oppPct = (oppDuelist.lp / Math.max(1, oppDuelist.maxLp)) * 100;
    const isHighStakes =
      Boolean(shadowDuel) ||
      bgmTrack === 'anime_treachery' ||
      bgmTrack === 'anime_ill_face_myself' ||
      bgmTrack === 'anime_jet_set_run' ||
      bgmTrack === 'anime_number_one' ||
      bgmTrack === 'duel_boss' ||
      bgmTrack === 'duel_shadow' ||
      bgmTrack === 'duel_final';

    if (isHighStakes && lpPct <= 25 && oppPct <= 40 && duel.turn >= 3) {
      audio.startBgm('anime_you_say_run');
    } else if (lpPct <= 25) {
      audio.startBgm('anime_precipice_defeat');
    } else {
      audio.startBgm(bgmTrack);
    }
  }, [bgmTrack, shadowDuel, myDuelist.lp, myDuelist.maxLp, oppDuelist.lp, oppDuelist.maxLp, duel.turn, duel.winner]);

  // Trigger Victory/Defeat fanfare when duel resolves & clear completed solo bookmark
  useEffect(() => {
    if (!duel.winner) return;
    if (!pvpMode) {
      try {
        localStorage.removeItem(DUEL_BOOKMARK_KEY);
      } catch {
        // ignore storage cleanup errors
      }
    }
    if (duel.winner === mySide) {
      audio.reward();
      audio.startBgm('story_victory');
    } else {
      audio.cancel();
      audio.startBgm('story_defeat');
    }
  }, [duel.winner, mySide, pvpMode]);

  // Dramatic brief callout banner + combat slash/shake FX + dedicated Opponent Response alert
  useEffect(() => {
    if (!duel.lastFlash) return;
    const isOppAction =
      duel.lastFlash.kind === 'trap' ||
      duel.lastFlash.kind === 'damage_player' ||
      (duel.activeSide === oppSide &&
        (duel.lastFlash.kind === 'summon' ||
          duel.lastFlash.kind === 'fusion' ||
          duel.lastFlash.kind === 'spell' ||
          duel.lastFlash.kind === 'attack'));
    setFlashBanner({ text: duel.lastFlash.text, kind: duel.lastFlash.kind, isOpponent: isOppAction });
    const isCombatHit =
      duel.lastFlash.kind === 'attack' ||
      duel.lastFlash.kind === 'damage_opp' ||
      duel.lastFlash.kind === 'damage_player';
    if (isCombatHit) {
      setShakeFx(true);
      if (duel.lastFlash.kind === 'attack') {
        setAttackSlashFx(true);
      }
    }
    if (isOppAction && duel.lastFlash.kind !== 'damage_player') {
      setOppResponseBanner(`${opponentName.toUpperCase()} RESPONSE: ${duel.lastFlash.text}`);
    }
    const id = window.setTimeout(() => setFlashBanner(null), fastForward ? 420 : 1150);
    const id2 = window.setTimeout(() => setOppResponseBanner(null), fastForward ? 750 : 2000);
    const id3 = isCombatHit ? window.setTimeout(() => setShakeFx(false), fastForward ? 150 : 300) : null;
    const id4 =
      duel.lastFlash.kind === 'attack'
        ? window.setTimeout(() => setAttackSlashFx(false), fastForward ? 160 : 340)
        : null;
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(id2);
      if (id3 !== null) window.clearTimeout(id3);
      if (id4 !== null) window.clearTimeout(id4);
    };
  }, [duel.lastFlash?.id, duel.lastFlash, duel.activeSide, oppSide, opponentName, fastForward]);

  // Traditional card DOM animations (summon settle, flip reveal, attack lunge, combat hit)
  useEffect(() => {
    const events = duel.events ?? [];
    if (events.length === 0) return;
    if (holoPrefs.holoReducedEffects || holoPrefs.holoCombatSpeed === 'skip') {
      lastZoneFxSeqRef.current = events[events.length - 1].seq;
      return;
    }
    const updates: Record<string, 'settle' | 'flip' | 'lunge-up' | 'lunge-down' | 'hit'> = {};
    for (const ev of events) {
      if (ev.seq <= lastZoneFxSeqRef.current) continue;
      lastZoneFxSeqRef.current = ev.seq;
      const p = ev.payload ?? {};
      if (ev.kind === 'summon') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = Number(p.slot ?? 0);
        updates[`mon_${side}_${slot}`] = p.summonType === 'FLIP' ? 'flip' : 'settle';
      } else if (ev.kind === 'position_change') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = Number(p.slot ?? 0);
        updates[`mon_${side}_${slot}`] = 'settle';
      } else if (ev.kind === 'spell_trap_set') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = Number(p.slot ?? 0);
        updates[`st_${side}_${slot}`] = 'settle';
      } else if (ev.kind === 'spell_activate' || ev.kind === 'trap_activate') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = typeof p.slot === 'number' ? p.slot : typeof p.stSlot === 'number' ? p.stSlot : null;
        if (slot !== null) {
          updates[`st_${side}_${slot}`] = 'flip';
        }
      } else if (ev.kind === 'field_spell') {
        const side = (p.side as DuelSide) ?? 'player';
        updates[`field_${side}`] = 'settle';
      } else if (ev.kind === 'attack_declare') {
        const atkSide = (p.attackerSide as DuelSide) ?? 'player';
        const atkSlot = Number(p.attackerSlot ?? 0);
        const tgtSide = (p.targetSide as DuelSide) ?? (atkSide === 'player' ? 'opponent' : 'player');
        const tgtSlot = p.targetSlot;
        updates[`mon_${atkSide}_${atkSlot}`] = atkSide === mySide ? 'lunge-up' : 'lunge-down';
        if (tgtSlot !== 'direct' && tgtSlot !== undefined) {
          updates[`mon_${tgtSide}_${Number(tgtSlot)}`] = 'hit';
        }
      } else if (ev.kind === 'destroy') {
        const side = (p.side as DuelSide) ?? 'opponent';
        const slot = Number(p.slot ?? 0);
        updates[`mon_${side}_${slot}`] = 'hit';
      }
    }
    const keys = Object.keys(updates);
    if (keys.length === 0) return;
    setZoneFxMap((prev) => ({ ...prev, ...updates }));
    const duration = fastForward ? 190 : holoPrefs.holoCombatSpeed === 'fast' ? 250 : 380;
    const t = window.setTimeout(() => {
      setZoneFxMap((prev) => {
        const next = { ...prev };
        for (const k of keys) delete next[k];
        return next;
      });
    }, duration);
    return () => window.clearTimeout(t);
  }, [duel.events, mySide, fastForward, holoPrefs.holoReducedEffects, holoPrefs.holoCombatSpeed]);

  const zoneFxClass = (zoneKey: string): string => {
    const fx = zoneFxMap[zoneKey];
    if (fx === 'settle') return 'animate-card-settle';
    if (fx === 'flip') return 'animate-card-flip-reveal';
    if (fx === 'lunge-up') return 'animate-card-lunge-up';
    if (fx === 'lunge-down') return 'animate-card-lunge-down';
    if (fx === 'hit') return 'animate-card-hit';
    return '';
  };

  // Automatically run smart opponent AI turn (single-player; server runs AI for authoritative Tag Co-op)
  const isTagDuel = Boolean(duel.tagState?.enabled);
  const tagHostRunsAi = isTagDuel && pvpMode?.tagSeat === 0 && !pvpMode?.onActionCommand;
  useEffect(() => {
    if (pvpMode && !tagHostRunsAi) return;
    if (savedBookmark || concedeReaction || vsIntroOpen || (shadowDuel && shadowIntroOpen)) return;
    if (duel.turnOrder && !duel.turnOrder.resolved) return;
    if (
      duel.winner ||
      duel.activeSide !== 'opponent' ||
      duel.pendingChoice ||
      duel.responseWindow ||
      duel.pendingBattle ||
      duel.pendingReplay
    ) {
      return;
    }
    setAiThinking(true);
    setSelectedHandIdx(null);
    setSelectedAttacker(null);
    setSelectedPlayerSlot(null);
    setSelectedSTSlot(null);
    const t = window.setTimeout(() => {
      updateDuel((prev) => runOpponentTurn(prev));
      setAiThinking(false);
    }, fastForward ? 220 : 850);
    return () => window.clearTimeout(t);
  }, [
    pvpMode,
    tagHostRunsAi,
    savedBookmark,
    concedeReaction,
    vsIntroOpen,
    shadowDuel,
    shadowIntroOpen,
    fastForward,
    duel.activeSide,
    duel.turn,
    duel.winner,
    duel.pendingChoice,
    duel.responseWindow,
    duel.pendingBattle,
    duel.pendingReplay,
    duel.turnOrder,
  ]);

  const oppHasMonsters = oppDuelist.monsters.some((m) => m !== null);
  const isLocalTagTurn =
    !isTagDuel ||
    pvpMode?.tagSeat === undefined ||
    duel.tagState?.activePartnerIdx === pvpMode.tagSeat;
  const playerCanAct =
    !duel.winner &&
    !coinTossPending &&
    duel.activeSide === mySide &&
    isLocalTagTurn &&
    !aiThinking &&
    !duel.pendingChoice &&
    !duel.responseWindow &&
    !duel.pendingReplay &&
    !duel.pendingBattle;
  const isMain = duel.phase === 'MP1' || duel.phase === 'MP2';
  const isBattle = duel.phase === 'BP';

  const activeFieldPasscode = myDuelist.fieldSpell ?? oppDuelist.fieldSpell ?? null;
  void activeFieldPasscode;
  const visiblePlayerHand = useMemo(() => {
    if (isTagDuel && pvpMode?.tagSeat !== undefined && duel.tagState) {
      return duel.tagState.activePartnerIdx === pvpMode.tagSeat
        ? myDuelist.hand
        : (duel.tagState.partnerHands[pvpMode.tagSeat] ?? myDuelist.hand);
    }
    return myDuelist.hand;
  }, [isTagDuel, pvpMode?.tagSeat, duel.tagState, myDuelist.hand]);

  const selectedHandCard = useMemo(() => {
    if (selectedHandIdx === null) return null;
    const item = visiblePlayerHand[selectedHandIdx];
    return item ? getCard(item.passcode) : null;
  }, [visiblePlayerHand, selectedHandIdx]);

  const selectedMonsterReq = useMemo(() => {
    if (!selectedHandCard || selectedHandCard.category !== 'monster') return 0;
    return getRequiredTributes(selectedHandCard, myDuelist, oppDuelist);
  }, [selectedHandCard, myDuelist, oppDuelist]);

  const playerMonsterCount = myDuelist.monsters.filter((m) => m !== null).length;
  const playerHasEmptyMonster = myDuelist.monsters.some((m) => m === null);
  const playerHasEmptyST = myDuelist.spellTraps.some((s) => s === null);

  const selectedIsNormalSummonableFrame =
    Boolean(selectedHandCard?.category === 'monster') &&
    selectedHandCard?.frame !== 'ritual' &&
    selectedHandCard?.frame !== 'fusion' &&
    selectedHandCard?.frame !== 'synchro' &&
    selectedHandCard?.frame !== 'xyz' &&
    selectedHandCard?.frame !== 'link';

  const selectedCanNormal =
    selectedIsNormalSummonableFrame &&
    !myDuelist.normalSummonedThisTurn &&
    playerMonsterCount >= selectedMonsterReq &&
    (selectedMonsterReq > 0 || playerHasEmptyMonster);

  const effectiveTributeSlots = useMemo(() => {
    if (!selectedCanNormal || selectedMonsterReq === 0) return [];
    if (selectedTributeSlots.length === selectedMonsterReq) return selectedTributeSlots;
    if (playerMonsterCount === selectedMonsterReq) {
      return myDuelist.monsters.map((mon, i) => (mon ? i : -1)).filter((i) => i >= 0);
    }
    return null;
  }, [selectedCanNormal, selectedMonsterReq, selectedTributeSlots, playerMonsterCount, myDuelist.monsters]);

  const selectedTributeReady = selectedMonsterReq === 0 || effectiveTributeSlots !== null;

  const selectedCanSpecial =
    selectedHandIdx !== null &&
    Boolean(selectedHandCard?.category === 'monster') &&
    canSpecialSummonFromHand(duel, mySide, selectedHandIdx);

  const playerLpPct = Math.max(0, Math.min(100, (myDuelist.lp / myDuelist.maxLp) * 100));
  const oppLpPct = Math.max(0, Math.min(100, (oppDuelist.lp / oppDuelist.maxLp) * 100));
  const formatLp = (lp: number) => String(Math.max(0, lp)).padStart(5, '0');

  const handlePlaySpell = (idx: number) => {
    const item = myDuelist.hand[idx];
    if (!item) return;
    const c = getCard(item.passcode);
    if (
      c.effectId === 'polymerization' ||
      c.effectId === 'power_bond' ||
      c.effectId === 'miracle_fusion'
    ) {
      const opts = getAvailableFusions(
        myDuelist,
        c.effectId === 'power_bond',
        c.effectId === 'miracle_fusion'
      );
      if (opts.length === 0) return;
      if (opts.length > 1) {
        setFusionPicker({ handIdx: idx, options: opts });
        return;
      }
      audio.confirm();
      dispatchDuelAction(
        { kind: 'activate_spell_hand', handIndex: idx, fusionPasscode: opts[0] },
        (prev) => activateSpellFromHand(prev, mySide, idx, opts[0])
      );
      setSelectedHandIdx(null);
      return;
    }
    const next = activateSpellFromHand(duel, mySide, idx);
    if (next !== duel) {
      audio.confirm();
      dispatchDuelAction({ kind: 'activate_spell_hand', handIndex: idx }, () => next);
      setSelectedHandIdx(null);
    } else {
      audio.cancel();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050b18] text-white flex flex-col overflow-hidden select-none">
      {/* Venue & Shadow Ambient Backdrop */}
      {venueId && <ChampionshipVenueBackdrop venueId={venueId} venueName={venueName} />}
      {shadowDuel && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 45%, transparent 25%, rgba(18,4,28,0.68) 78%, rgba(8,2,14,0.92) 100%)`,
            boxShadow: `inset 0 0 65px ${shadowDuel.auraHex ?? '#7f1d1d'}`,
          }}
        />
      )}

      {/* TOP BAR: Mode, Turn, Phase, Board Switcher & Surrender */}
      <div className="relative z-10 gba-steel-header border-b-3 border-[#142342] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="gba-rivet shrink-0" aria-hidden="true" />
          <span className="font-pixel text-[10px] sm:text-xs text-[#fff0a8] whitespace-nowrap">{modeBadge}</span>
          {shadowDuel?.hazardText && (
            <span className="hidden md:inline px-1.5 py-0.5 bg-[#450a0a] border border-[#f87171] font-pixel text-[8px] text-[#fecaca] whitespace-nowrap">
              SHADOW: {shadowDuel.hazardText}
            </span>
          )}
          <span className="text-sky-200 text-xs font-mono-num font-bold truncate">
            TURN {duel.turn} ·{' '}
            {isTagDuel && duel.tagState
              ? duel.activeSide === 'player'
                ? isLocalTagTurn
                  ? `YOUR TAG TURN (${duel.tagState.partnerNames[duel.tagState.activePartnerIdx]})`
                  : `PARTNER TURN (${duel.tagState.partnerNames[duel.tagState.activePartnerIdx]})`
                : `${opponentName.toUpperCase()}`
              : duel.activeSide === mySide
                ? 'YOUR TURN'
                : `${opponentName.toUpperCase()}`}
          </span>
        </div>

        {/* Phase Indicator, Battle Step & Active Modifiers */}
        <div className="hidden lg:flex items-center gap-1 font-pixel text-[9px]">
          {(['MP1', 'BP', 'MP2', 'EP'] as const).map((ph) => (
            <span
              key={ph}
              className={`px-2 py-0.5 border ${
                duel.phase === ph
                  ? 'bg-[#e8b931] text-[#142342] border-[#142342]'
                  : 'bg-[#0f1d38] text-slate-400 border-[#334155]'
              }`}
            >
              {ph}
            </span>
          ))}
          {duel.phase === 'BP' && duel.battleStep && (
            <span className="px-1.5 py-0.5 bg-[#7f1d1d] border border-[#f87171] text-[#fecaca] text-[8px]">
              {duel.battleStep}
            </span>
          )}
          {turnTimeRemaining !== null && (
            <span
              className={`px-1.5 py-0.5 border font-mono-num text-[9px] ${
                turnTimeRemaining <= 15
                  ? 'bg-[#7f1d1d] border-[#ef4444] text-[#fef08a]'
                  : 'bg-[#0f1d38] border-[#38bdf8] text-[#bae6fd]'
              }`}
              title="Turn Action Timer"
            >
              {turnTimeRemaining}s
            </span>
          )}
          {duel.continuousModifiers && duel.continuousModifiers.length > 0 && (
            <span
              className="px-1.5 py-0.5 bg-[#312e81] border border-[#a5b4fc] text-[#e0e7ff] text-[7.5px]"
              title={duel.continuousModifiers.map((m) => m.label).join(' · ')}
            >
              MODS:{duel.continuousModifiers.length}
            </span>
          )}
        </div>

        {/* Cosmetic Board View & Preset Switcher */}
        <div className="flex items-center gap-1.5 shrink-0">
          {presets.length > 0 && (
            <select
              value={activeBoard.id}
              onChange={(e) => {
                const p = presets.find((x) => x.id === e.target.value);
                if (p) {
                  audio.cursor();
                  setActiveBoard(p.config);
                  saveActiveBoardConfig(p.config);
                  setBoardView('player');
                }
              }}
              className="hidden sm:block bg-[#0f1d38] text-[#fff0a8] border border-[#38bdf8]/60 px-1.5 py-0.5 text-[10px] font-bold max-w-[130px]"
              title="Switch Saved Duel Board Preset"
            >
              <option value={activeBoard.id}>{activeBoard.name}</option>
              {presets
                .filter((p) => p.id !== activeBoard.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          )}
          {opponentBoardConfig && (
            <button
              onClick={() => {
                audio.cursor();
                setBoardView((v) => (v === 'player' ? 'opponent' : 'player'));
              }}
              className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] whitespace-nowrap"
              title="Toggle between your Duel Board and Opponent's Playmat"
            >
              {boardView === 'player' ? 'MY MAT' : 'OPP MAT'}
            </button>
          )}
          <button
            onClick={() => {
              audio.cursor();
              const cur: PriorityMode = myDuelist.priorityMode ?? 'auto';
              const nextMode: PriorityMode = cur === 'auto' ? 'on' : cur === 'on' ? 'off' : 'auto';
              dispatchDuelAction(
                { kind: 'set_priority_mode', mode: nextMode },
                (prev) => setPriorityMode(prev, mySide, nextMode)
              );
            }}
            className={`gba-btn px-2 py-1 font-pixel text-[8px] whitespace-nowrap ${
              (myDuelist.priorityMode ?? 'auto') === 'on'
                ? 'gba-btn-gold'
                : (myDuelist.priorityMode ?? 'auto') === 'off'
                  ? 'gba-btn-red'
                  : 'gba-btn-cream'
            }`}
            title="Chain Priority Mode: AUTO / ON (All Windows) / OFF (Skip Optional)"
          >
            CHAIN:{(myDuelist.priorityMode ?? 'auto').toUpperCase()}
          </button>
          {onOpenBoardEditor && (
            <button
              onClick={() => {
                audio.cursor();
                onOpenBoardEditor();
              }}
              className="gba-btn gba-btn-cream p-1.5 hidden sm:inline-flex items-center"
              title="Open Duel Board Studio"
              aria-label="Open Duel Board Studio"
            >
              <Palette className="w-3.5 h-3.5 text-[#0f766e]" />
            </button>
          )}
          <button
            onClick={() => {
              audio.cursor();
              setFastForward((f) => !f);
            }}
            className={`gba-btn px-2 py-1 font-pixel text-[8px] whitespace-nowrap ${
              fastForward ? 'gba-btn-gold' : 'gba-btn-cream'
            }`}
            title="Toggle 2x Fast-Forward (or hold Spacebar)"
          >
            {fastForward ? '2X FAST ON' : '1X · HOLD SPACE'}
          </button>
          {!pvpMode && !duel.winner && (
            <button
              onClick={() => {
                audio.saveChime();
                try {
                  const bookmark: SavedDuelBookmark = {
                    playerName,
                    opponentName,
                    opponentDeckId: opponentDeck.id,
                    duel,
                    savedAt: new Date().toISOString(),
                  };
                  localStorage.setItem(DUEL_BOOKMARK_KEY, JSON.stringify(bookmark));
                } catch {
                  // ignore storage errors
                }
                onComplete({
                  won: false,
                  turns: duel.turn,
                  remainingLp: myDuelist.lp,
                  surrendered: true,
                });
              }}
              className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] whitespace-nowrap"
              title="Bookmark & suspend duel state to return later"
            >
              SAVE &amp; EXIT
            </button>
          )}
          <button
            onClick={() => {
              audio.cancel();
              if (pvpMode?.onActionCommand) {
                pvpMode.onActionCommand({ kind: 'concede' });
                return;
              }
              if (pvpMode?.onSurrender) {
                updateDuel((prev) => concedeDuel(prev, mySide));
                pvpMode.onSurrender();
                return;
              }
              const etiquetteLine =
                duel.turn <= 3
                  ? `${opponentName}: "Rough opening draw? Don't sweat it — shuffle up and run it back anytime."`
                  : `${opponentName}: "Respectable concession. Good awareness reading the board."`;
              setConcedeReaction(etiquetteLine);
            }}
            className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            title="Concede Duel Cleanly"
          >
            <X className="w-3 h-3" /> CONCEDE
          </button>
        </div>
      </div>

      {isExamMatch && !duel.winner && (
        <div className="relative z-10 bg-[#0b152a]/90 border-b border-[#e8b931]/60 px-3 py-1 flex items-center justify-center gap-2 text-[9px] font-pixel text-[#fef08a] shrink-0">
          <span>QUIET EXAMINATION FLOOR · PROCTORS &amp; APPLICANTS WATCHING · {opponentTitle.toUpperCase()}</span>
        </div>
      )}

      {/* MAIN 3-COLUMN ARENA BODY */}
      <div
        className={`relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden ${
          shakeFx ? 'animate-gba-shake' : ''
        }`}
      >
        {/* LEFT COLUMN: GBA Card Inspector + Duel Log */}
        <aside className="hidden lg:flex w-[228px] shrink-0 bg-[#0b162d]/95 border-r-3 border-[#142342] p-2.5 flex-col gap-2 overflow-hidden">
          <div className="flex flex-col items-center gap-1">
            <PixelCard
              card={inspected}
              size="lg"
              onClick={() => {
                audio.cursor();
                setZoomInfo({ card: inspected });
              }}
            />
            <button
              onClick={() => {
                audio.cursor();
                setZoomInfo({ card: inspected });
              }}
              className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px] flex items-center gap-1"
            >
              <ZoomIn className="w-3 h-3" /> ZOOM DETAILS
            </button>
          </div>
          <div className="bg-[#112142] border border-[#2d4a7a] px-2 py-1 text-[10px] flex justify-between text-sky-200">
            <span className="font-bold truncate">{inspected.archetype}</span>
            <span className="font-mono-num text-[#fde047]">#{inspected.passcode}</span>
          </div>
          <div className="text-[10px] font-pixel text-[#fff0a8] pt-1 border-t border-[#243b63]">
            DUEL LOG
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto bg-[#070f20] border border-[#1f3458] p-1.5 space-y-1 text-[10px] text-slate-200 leading-snug">
            {duel.log.map((entry, i) => (
              <div key={i} className={i === 0 ? 'text-[#fef08a] font-semibold' : 'opacity-80'}>
                {entry}
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER FIELD */}
        <main
          ref={arenaMainRef}
          className="flex-1 min-w-0 flex flex-col justify-between px-2 py-1 sm:px-3 sm:py-1 gap-1 overflow-y-auto overflow-x-hidden relative bg-[#050b18]/65"
        >
          <DuelCombatFxLayer
            duel={duel}
            containerRef={arenaMainRef}
            enabled={holoPrefs.holoCombatSpeed !== 'skip'}
            holoReducedEffects={holoPrefs.holoReducedEffects}
            holoCombatSpeed={holoPrefs.holoCombatSpeed}
            fastForward={fastForward}
          />
          {/* COMPACT OPPONENT HUD */}
          <div
            className={`w-full max-w-4xl mx-auto flex items-center justify-between gap-2.5 bg-[#0e1b36]/92 border-2 px-2.5 py-1 shadow-[0_2px_0_#060b16] shrink-0 relative z-10 ${
              duel.activeSide === oppSide && !duel.winner
                ? 'border-[#f87171]'
                : 'border-[#26568f]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative w-10 h-10 shrink-0 bg-[#172a4f] border-2 border-[#e8b931] flex items-center justify-center overflow-hidden shadow-[inset_0_0_0_1px_#070d1c]">
                <PortraitCanvas
                  appearance={opponentAppearance}
                  expression={
                    duel.winner === oppSide
                      ? 'happy'
                      : duel.winner === mySide || oppLpPct <= 25
                        ? 'surprised'
                        : duel.activeSide === oppSide
                          ? 'determined'
                          : 'neutral'
                  }
                  size={40}
                  rigged
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[10px] text-[#fff0a8] truncate flex items-center gap-1.5">
                  <span className="truncate">{opponentName}</span>
                  {duel.activeSide === oppSide && !duel.winner && (
                    <span className="px-1 py-[1px] bg-[#7f1d1d] border border-[#f87171] text-[6.5px] text-[#fecaca] shrink-0">
                      {aiThinking ? 'THINKING' : 'TURN'}
                    </span>
                  )}
                </div>
                <div className="text-[9.5px] text-slate-300 truncate">
                  {opponentTitle} · Hand:{oppDuelist.hand.length} · DK:{oppDuelist.deck.length} · GY:{oppDuelist.graveyard.length}
                </div>
              </div>
            </div>
            <div
              data-duel-lp={oppSide}
              className="w-36 sm:w-44 shrink-0 bg-[#081226] border border-[#2d4a7a] px-2 py-0.5"
            >
              <div className="flex items-baseline justify-between font-mono-num font-bold">
                <span className="font-pixel text-[8px] text-rose-300">LP</span>
                <span className="text-xs sm:text-sm tracking-[0.1em] text-[#fef08a] drop-shadow-[0_1px_0_#000]">
                  {formatLp(oppDuelist.lp)}
                </span>
              </div>
              <div className="relative h-2 bg-[#040914] border border-[#142342] overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${oppLpPct}%`,
                    backgroundColor:
                      oppLpPct > 50 ? '#22c55e' : oppLpPct > 25 ? '#eab308' : '#ef4444',
                  }}
                />
                <div className="absolute inset-0 gba-lp-segments" />
              </div>
            </div>
          </div>

          {/* CENTERED & SYMMETRIC 7x4 PLAYMAT STAGE (OPPONENT FIELD + CENTER LINE + PLAYER FIELD) */}
          <div
            ref={boardStageRef}
            className="relative flex-1 min-h-0 w-full max-w-4xl mx-auto border-2 border-[#26568f] shadow-[0_4px_0_#040914] px-2 py-2 sm:px-5 sm:py-2 flex flex-col justify-center gap-1 overflow-hidden"
          >
            <DuelPlaymatBackdrop config={displayBoard} className="absolute inset-0 z-0" />

            {/* OPPONENT BACKROW (7x1: EX + S/T 1..5 + DECK) */}
            <div className="relative z-10 w-full max-w-[700px] xl:max-w-[760px] mx-auto grid grid-cols-7 gap-1 sm:gap-3 xl:gap-4 justify-items-center items-center shrink-0">
              <div
                className="relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
                {...(oppDuelist.extraDeck.length > 0
                  ? cardPreviewBind(
                      'oextra',
                      getCard(oppDuelist.extraDeck[0]),
                      `${opponentName.toUpperCase()} EXTRA DECK (${oppDuelist.extraDeck.length})`,
                      { hiddenOpponent: true }
                    )
                  : {})}
              >
                <span className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1 py-[1px] bg-[#0f172a] border border-[#38bdf8] font-mono-num text-[7px] font-bold text-[#bae6fd]">
                  EX:{oppDuelist.extraDeck.length}
                </span>
                <DuelZoneSlot
                  zoneCategory="extra"
                  boardConfig={displayBoard}
                  sizePreset="arena_opp"
                  occupied={oppDuelist.extraDeck.length > 0}
                  emptyLabel={`EX ${oppDuelist.extraDeck.length}`}
                >
                  {oppDuelist.extraDeck.length > 0 ? (
                    <PixelCard
                      card={getCard(oppDuelist.extraDeck[0])}
                      size="xs"
                      faceDown
                      className="!w-full !h-full"
                    />
                  ) : undefined}
                </DuelZoneSlot>
              </div>

              {oppDuelist.spellTraps.map((st, idx) => {
                if (!st) {
                  return (
                    <div
                      key={`ost_${idx}`}
                      data-duel-zone={`st_${oppSide}_${idx}`}
                      className="relative shrink-0"
                    >
                      <DuelZoneSlot
                        zoneCategory="spell_trap"
                        boardConfig={displayBoard}
                        sizePreset="arena_opp"
                        occupied={false}
                        emptyLabel="S/T"
                      />
                    </div>
                  );
                }
                const stCard = getCard(st.passcode);
                return (
                  <div
                    key={`ost_${idx}`}
                    data-duel-zone={`st_${oppSide}_${idx}`}
                    className={`relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${zoneFxClass(`st_${oppSide}_${idx}`)}`}
                    {...cardPreviewBind(
                      `ost_${idx}`,
                      stCard,
                      `${opponentName.toUpperCase()} SPELL / TRAP`,
                      {
                        hiddenOpponent: st.faceDown,
                        onActivate: () => {
                          if (!st.faceDown) setZoomInfo({ card: stCard });
                        },
                      }
                    )}
                  >
                    <DuelZoneSlot
                      zoneCategory="spell_trap"
                      boardConfig={displayBoard}
                      sizePreset="arena_opp"
                      occupied
                      emptyLabel="S/T"
                    >
                      <PixelCard
                        card={stCard}
                        size="xs"
                        faceDown={st.faceDown}
                        className="!w-full !h-full"
                        onClick={() => {
                          if (!st.faceDown) setZoomInfo({ card: stCard });
                        }}
                      />
                    </DuelZoneSlot>
                  </div>
                );
              })}

              <div className="relative shrink-0">
                <span className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1 py-[1px] bg-[#0f172a] border border-[#fb923c] font-mono-num text-[7px] font-bold text-[#fed7aa]">
                  DK:{oppDuelist.deck.length}
                </span>
                <DuelZoneSlot
                  zoneCategory="deck"
                  boardConfig={displayBoard}
                  sizePreset="arena_opp"
                  occupied={oppDuelist.deck.length > 0}
                  emptyLabel={`DK ${oppDuelist.deck.length}`}
                >
                  {oppDuelist.deck.length > 0 ? (
                    <PixelCard
                      card={getCard(oppDuelist.deck[0])}
                      size="xs"
                      faceDown
                      className="!w-full !h-full"
                    />
                  ) : undefined}
                </DuelZoneSlot>
              </div>
            </div>

          {/* OPPONENT FRONTROW (7x1: FIELD + M1..5 + GY/BAN) */}
          <div className="relative z-10 w-full max-w-[700px] xl:max-w-[760px] mx-auto grid grid-cols-7 gap-1 sm:gap-3 xl:gap-4 justify-items-center items-center shrink-0">
            {oppDuelist.fieldSpell ? (() => {
              const fieldCard = getCard(oppDuelist.fieldSpell);
              return (
                <div
                  data-duel-zone={`field_${oppSide}`}
                  className={`relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${zoneFxClass(`field_${oppSide}`)}`}
                  {...cardPreviewBind('ofield', fieldCard, `${opponentName.toUpperCase()} FIELD SPELL`, {
                    onActivate: () => setZoomInfo({ card: fieldCard }),
                  })}
                >
                  <DuelZoneSlot
                    zoneCategory="field"
                    boardConfig={displayBoard}
                    sizePreset="arena_opp"
                    occupied
                    emptyLabel="FIELD"
                    guidance="effect_active"
                  >
                    <PixelCard
                      card={fieldCard}
                      size="xs"
                      highlight="gold"
                      className="!w-full !h-full"
                      onClick={() => setZoomInfo({ card: fieldCard })}
                    />
                  </DuelZoneSlot>
                </div>
              );
            })() : (
              <div data-duel-zone={`field_${oppSide}`} className="relative shrink-0">
                <DuelZoneSlot
                  zoneCategory="field"
                  boardConfig={displayBoard}
                  sizePreset="arena_opp"
                  occupied={false}
                  emptyLabel="FIELD"
                  guidance="none"
                />
              </div>
            )}
            {oppDuelist.monsters.map((m, idx) => {
              const canTarget = isBattle && selectedAttacker !== null && m !== null;
              const stats = m ? getEffectiveStats(m, oppSide, duel) : null;
              const sky =
                canTarget && selectedAttacker !== null
                  ? getSkyscraperPreview(duel, mySide, selectedAttacker, idx)
                  : null;
              const oppEff = m !== null && hasFieldEffectActive(m, oppSide, duel);
              const guidance: GuidanceState = canTarget
                ? 'attack_target'
                : oppEff
                  ? 'effect_active'
                  : 'none';
              const monCard = m ? getCard(m.passcode) : null;
              const onOppSlotClick = canTarget
                ? () => {
                    if (selectedAttacker !== null) {
                      audio.confirm();
                      dispatchDuelAction(
                        { kind: 'declare_attack', attackerSlot: selectedAttacker, targetSlot: idx },
                        (prev) => declareAttack(prev, mySide, selectedAttacker, idx)
                      );
                      setSelectedAttacker(null);
                    }
                  }
                : m && !m.faceDown
                  ? () =>
                      setZoomInfo({
                        card: monCard!,
                        atk: stats?.atk,
                        def: stats?.def,
                      })
                  : undefined;

              return (
                <div
                  key={`om_${idx}`}
                  data-duel-zone={`mon_${oppSide}_${idx}`}
                  className={`relative focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${zoneFxClass(`mon_${oppSide}_${idx}`)}`}
                  {...(m && monCard
                    ? cardPreviewBind(
                        `om_${idx}`,
                        monCard,
                        `${opponentName.toUpperCase()} MONSTER M${idx + 1}`,
                        {
                          atkOverride: m.faceDown ? undefined : stats?.atk,
                          defOverride: m.faceDown ? undefined : stats?.def,
                          hiddenOpponent: m.faceDown,
                          onActivate: onOppSlotClick,
                        }
                      )
                    : {})}
                >
                  {sky?.active && (
                    <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1 py-[1px] bg-[#e8b931] text-[#142342] border border-[#142342] font-pixel text-[6px] whitespace-nowrap">
                      SKY +1000
                    </span>
                  )}
                  {m && !m.faceDown && m.effectsNegated && (
                    <span className="pointer-events-none absolute -top-2 right-0 z-20 px-1 py-[1px] bg-[#450a0a] text-[#fecaca] border border-[#f87171] font-pixel text-[6px] whitespace-nowrap">
                      NEG
                    </span>
                  )}
                  {m && !m.faceDown && (m.equippedStats || (m.equipLinks && m.equipLinks.length > 0)) && (
                    <span
                      className="pointer-events-none absolute -bottom-1.5 right-0 z-20 px-1 py-[1px] bg-[#312e81] text-[#e0e7ff] border border-[#a5b4fc] font-pixel text-[6px] whitespace-nowrap"
                      title={m.equippedStats ? `Absorbed: ${m.equippedStats.name}` : `Equipped (${m.equipLinks?.length ?? 0})`}
                    >
                      EQP{m.equipLinks && m.equipLinks.length > 0 ? `:${m.equipLinks.length}` : ''}
                    </span>
                  )}
                  <DuelZoneSlot
                    zoneCategory="monster"
                    boardConfig={displayBoard}
                    sizePreset="arena_opp"
                    occupied={Boolean(m)}
                    emptyLabel={`M${idx + 1}`}
                    guidance={guidance}
                    onClick={onOppSlotClick}
                  >
                    {m && monCard ? (
                      <>
                        <PixelCard
                          card={monCard}
                          size="sm"
                          faceDown={m.faceDown}
                          defense={m.position === 'DEF'}
                          atkOverride={stats?.atk}
                          defOverride={stats?.def}
                          className="!w-full !h-full"
                          highlight={canTarget ? 'red' : oppEff ? 'gold' : 'none'}
                        />
                      </>
                    ) : undefined}
                  </DuelZoneSlot>
                </div>
              );
            })}

            <div
              className="relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
              {...(oppDuelist.graveyard.length > 0
                ? cardPreviewBind(
                    'ogy',
                    getCard(oppDuelist.graveyard[oppDuelist.graveyard.length - 1]),
                    `${opponentName.toUpperCase()} GRAVEYARD (${oppDuelist.graveyard.length})`,
                    {
                      onActivate: () => {
                        audio.cursor();
                        setZoneModal({
                          title: `${opponentName}'s Graveyard (${oppDuelist.graveyard.length})`,
                          cards: [...oppDuelist.graveyard].reverse().map(getCard),
                        });
                      },
                    }
                  )
                : {})}
            >
              <span className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1 py-[1px] bg-[#0f172a] border border-[#94a3b8] font-mono-num text-[7px] font-bold text-[#fef08a]">
                GY:{oppDuelist.graveyard.length}
              </span>
              {oppDuelist.banished.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    audio.cursor();
                    setZoneModal({
                      title: `${opponentName}'s Banished (${oppDuelist.banished.length})`,
                      cards: [...oppDuelist.banished].reverse().map(getCard),
                    });
                  }}
                  className="absolute -bottom-1.5 -right-1 z-20 px-1 py-[1px] bg-[#3b0764] hover:bg-[#581c87] border border-[#c084fc] font-mono-num text-[7px] font-bold text-[#f3e8ff] cursor-pointer"
                  title={`View ${opponentName}'s Banished (${oppDuelist.banished.length})`}
                >
                  BAN:{oppDuelist.banished.length}
                </button>
              )}
              <DuelZoneSlot
                zoneCategory="graveyard"
                boardConfig={displayBoard}
                sizePreset="arena_opp"
                occupied={oppDuelist.graveyard.length > 0}
                emptyLabel={`GY ${oppDuelist.graveyard.length}`}
                onClick={
                  oppDuelist.graveyard.length > 0
                    ? () => {
                        audio.cursor();
                        setZoneModal({
                          title: `${opponentName}'s Graveyard (${oppDuelist.graveyard.length})`,
                          cards: [...oppDuelist.graveyard].reverse().map(getCard),
                        });
                      }
                    : undefined
                }
              >
                {oppDuelist.graveyard.length > 0 ? (
                  <PixelCard
                    card={getCard(oppDuelist.graveyard[oppDuelist.graveyard.length - 1])}
                    size="xs"
                    className="!w-full !h-full"
                  />
                ) : undefined}
              </DuelZoneSlot>
            </div>
          </div>

          {/* OPPONENT RESPONSE / CHAIN STACK / RESPONSE WINDOW / REPLAY BARS */}
          {(oppResponseBanner || aiThinking || (pvpMode && duel.pendingChoice && duel.pendingChoice.side !== mySide)) && !duel.winner && (
            <div className="relative z-20 flex justify-center">
              <div className="bg-[#450a0a]/95 border-2 border-[#f87171] px-4 py-1 flex items-center gap-2 font-pixel text-[9px] sm:text-[10px] text-[#fecaca]">
                <Sparkles className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                <span>
                  {oppResponseBanner ??
                    (pvpMode && duel.pendingChoice && duel.pendingChoice.side !== mySide
                      ? `WAITING FOR ${opponentName.toUpperCase()} TO SELECT A CARD...`
                      : `${opponentName.toUpperCase()} IS RESPONDING...`)}
                </span>
              </div>
            </div>
          )}

          {duel.chain && duel.chain.length > 0 && !duel.winner && (
            <div className="relative z-20 flex flex-wrap items-center justify-center gap-1.5 bg-[#0f172a]/95 border-2 border-[#38bdf8] px-3 py-1">
              <span className="font-pixel text-[8px] text-[#7dd3fc]">CHAIN STACK:</span>
              {duel.chain.map((link) => (
                <span
                  key={link.id}
                  className={`px-1.5 py-0.5 border font-pixel text-[7.5px] ${
                    link.negated
                      ? 'bg-[#450a0a] border-[#f87171] text-[#fca5a5] line-through'
                      : 'bg-[#1e3a8a] border-[#60a5fa] text-[#fff0a8]'
                  }`}
                >
                  CL{link.linkNumber} · {link.cardName} (SS{link.spellSpeed})
                </span>
              ))}
              {!duel.responseWindow && (
                <button
                  onClick={() => {
                    audio.confirm();
                    dispatchDuelAction({ kind: 'resolve_chain' }, (prev) => resolveChain(prev));
                  }}
                  className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px]"
                >
                  RESOLVE LIFO ▶
                </button>
              )}
            </div>
          )}

          {duel.responseWindow && duel.responseWindow.responderSide === mySide && !duel.winner && (
            <div className="relative z-20 flex flex-wrap items-center justify-center gap-1.5 bg-[#1e1b4b]/95 border-2 border-[#facc15] px-3 py-1.5">
              <span className="font-pixel text-[8.5px] text-[#fef08a]">
                {duel.responseWindow.prompt}
              </span>
              {duel.responseWindow.candidates.map((cand) => (
                <button
                  key={cand.id}
                  onClick={() => {
                    audio.confirm();
                    dispatchDuelAction(
                      { kind: 'respond_window', candidateId: cand.id },
                      (prev) => respondToWindow(prev, cand.id)
                    );
                  }}
                  className="gba-btn gba-btn-blue px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap"
                >
                  {cand.name} (SS{cand.spellSpeed}{cand.costDesc ? ` · ${cand.costDesc}` : ''})
                </button>
              ))}
              <button
                onClick={() => {
                  audio.cursor();
                  dispatchDuelAction({ kind: 'pass_window' }, (prev) => passResponseWindow(prev));
                }}
                className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap"
              >
                PASS
              </button>
            </div>
          )}

          {duel.pendingReplay && duel.activeSide === mySide && !duel.winner && (
            <div className="relative z-20 flex flex-wrap items-center justify-center gap-1.5 bg-[#2b0910]/95 border-2 border-[#ef4444] px-3 py-1.5">
              <span className="font-pixel text-[8.5px] text-[#fecaca]">
                BATTLE REPLAY: Legal targets changed! Choose a new target or cancel attack:
              </span>
              {oppDuelist.monsters.map((om, oIdx) =>
                om ? (
                  <button
                    key={`rep_${oIdx}`}
                    onClick={() => {
                      audio.confirm();
                      dispatchDuelAction(
                        { kind: 'confirm_attack_replay', targetSlot: oIdx },
                        (prev) => confirmAttackReplay(prev, oIdx)
                      );
                    }}
                    className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px]"
                  >
                    ATK {om.faceDown ? `SET M${oIdx + 1}` : getCard(om.passcode).name}
                  </button>
                ) : null
              )}
              {!oppHasMonsters && (
                <button
                  onClick={() => {
                    audio.confirm();
                    dispatchDuelAction(
                      { kind: 'confirm_attack_replay', targetSlot: 'direct' },
                      (prev) => confirmAttackReplay(prev, 'direct')
                    );
                  }}
                  className="gba-btn gba-btn-red px-2 py-0.5 font-pixel text-[8px]"
                >
                  DIRECT ATTACK
                </button>
              )}
              <button
                onClick={() => {
                  audio.cancel();
                  dispatchDuelAction({ kind: 'cancel_attack_replay' }, (prev) => cancelAttackReplay(prev));
                }}
                className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px]"
              >
                CANCEL ATTACK
              </button>
            </div>
          )}

          {/* HORIZONTAL CENTER BATTLE LINE + PHASE STEPPER & TURN CONTROLS (PRESERVES CENTER EMBLEM) */}
          <div className="relative z-10 w-full max-w-[700px] xl:max-w-[760px] mx-auto flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div
              className="flex items-center gap-1 bg-[#060f24]/88 border border-[#38bdf8]/45 px-2 py-0.5"
              aria-label="Duel Phase Rail"
            >
              {(
                [
                  { id: 'DP', label: 'DP', title: 'Draw Phase' },
                  { id: 'SP', label: 'SP', title: 'Standby Phase' },
                  { id: 'MP1', label: 'M1', title: 'Main Phase 1' },
                  { id: 'BP', label: 'BP', title: 'Battle Phase' },
                  { id: 'MP2', label: 'M2', title: 'Main Phase 2' },
                  { id: 'EP', label: 'EP', title: 'End Phase' },
                ] as const
              ).map((ph) => {
                const isActive = duel.phase === ph.id;
                const canJumpBp =
                  ph.id === 'BP' &&
                  playerCanAct &&
                  isMain &&
                  duel.turn > 1 &&
                  oppDuelist.swordsTurnsLeft === 0;
                const canJumpM2 = ph.id === 'MP2' && playerCanAct && isBattle;
                const canJumpEp = ph.id === 'EP' && playerCanAct;
                const clickable = canJumpBp || canJumpM2 || canJumpEp;
                return (
                  <button
                    key={ph.id}
                    type="button"
                    disabled={!clickable}
                    title={clickable ? `Advance to ${ph.title}` : ph.title}
                    onClick={() => {
                      if (!clickable) return;
                      audio.cursor();
                      setSelectedHandIdx(null);
                      setSelectedAttacker(null);
                      setSelectedPlayerSlot(null);
                      setSelectedSTSlot(null);
                      dispatchDuelAction(
                        { kind: 'advance_phase', target: ph.id as 'BP' | 'MP2' | 'EP' },
                        (prev) => advancePhase(prev, ph.id as 'BP' | 'MP2' | 'EP')
                      );
                    }}
                    className={`px-1.5 py-0.5 font-pixel text-[8px] border transition-colors ${
                      isActive
                        ? 'bg-[#e8b931] text-[#142342] border-[#fff0a8] shadow-[inset_0_1px_0_#ffffff]'
                        : clickable
                          ? 'bg-[#17325e] text-[#bae6fd] border-[#38bdf8] hover:bg-[#26568f] cursor-pointer'
                          : 'bg-[#0d1930] text-slate-500 border-[#1e293b] cursor-default'
                    }`}
                  >
                    {isActive ? `▶${ph.label}` : ph.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 bg-[#060f24]/88 border border-[#38bdf8]/45 px-2 py-0.5">
              {oppDuelist.swordsTurnsLeft > 0 && (
                <span className="px-1.5 py-0.5 bg-amber-900/80 border border-amber-400 text-[8px] font-pixel text-amber-200 whitespace-nowrap">
                  SWORDS ({oppDuelist.swordsTurnsLeft}T)
                </span>
              )}
              {myDuelist.swordsTurnsLeft > 0 && (
                <span className="px-1.5 py-0.5 bg-sky-900/80 border border-sky-300 text-[8px] font-pixel text-sky-100 whitespace-nowrap">
                  YOUR SWORDS ({myDuelist.swordsTurnsLeft}T)
                </span>
              )}
              {myDuelist.noEffectDamageThisTurn && (
                <span className="px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[8px] font-pixel text-[#a7f3d0] whitespace-nowrap">
                  SHIELD
                </span>
              )}
              {oppDuelist.noEffectDamageThisTurn && (
                <span className="px-1.5 py-0.5 bg-[#3b0764] border border-[#c084fc] text-[8px] font-pixel text-[#f3e8ff] whitespace-nowrap">
                  OPP SHIELD
                </span>
              )}

              {isBattle && selectedAttacker !== null && !oppHasMonsters && (
                <button
                  onClick={() => {
                    audio.confirm();
                    dispatchDuelAction(
                      { kind: 'declare_attack', attackerSlot: selectedAttacker, targetSlot: 'direct' },
                      (prev) => declareAttack(prev, mySide, selectedAttacker, 'direct')
                    );
                    setSelectedAttacker(null);
                  }}
                  className="gba-btn gba-btn-red px-3 py-0.5 font-pixel text-[9px] flex items-center gap-1"
                >
                  <Flame className="w-3 h-3" /> DIRECT ATTACK!
                </button>
              )}

              {playerCanAct && isMain && duel.turn > 1 && oppDuelist.swordsTurnsLeft === 0 && (
                <button
                  onClick={() => {
                    audio.cursor();
                    setSelectedHandIdx(null);
                    setSelectedPlayerSlot(null);
                    setSelectedSTSlot(null);
                    dispatchDuelAction({ kind: 'advance_phase', target: 'BP' }, (prev) => advancePhase(prev, 'BP'));
                  }}
                  className="gba-btn gba-btn-gold px-2.5 py-0.5 font-pixel text-[9px] flex items-center gap-1"
                >
                  <Swords className="w-3 h-3" /> BATTLE PHASE
                </button>
              )}

              {playerCanAct && isBattle && (
                <button
                  onClick={() => {
                    audio.cursor();
                    setSelectedAttacker(null);
                    setSelectedSTSlot(null);
                    dispatchDuelAction({ kind: 'advance_phase', target: 'MP2' }, (prev) => advancePhase(prev, 'MP2'));
                  }}
                  className="gba-btn gba-btn-cream px-2.5 py-0.5 font-pixel text-[9px]"
                >
                  MAIN PHASE 2
                </button>
              )}

              {playerCanAct && (
                <button
                  onClick={() => {
                    audio.cursor();
                    setSelectedHandIdx(null);
                    setSelectedAttacker(null);
                    setSelectedPlayerSlot(null);
                    setSelectedSTSlot(null);
                    dispatchDuelAction({ kind: 'advance_phase', target: 'EP' }, (prev) => advancePhase(prev, 'EP'));
                  }}
                  className="gba-btn gba-btn-blue px-2.5 py-0.5 font-pixel text-[9px]"
                >
                  END TURN ▶
                </button>
              )}
            </div>
          </div>

          {/* PLAYER FRONTROW (7x1: FIELD + M1..5 + GY/BAN) */}
          <div className="relative z-10 w-full max-w-[700px] xl:max-w-[760px] mx-auto grid grid-cols-7 gap-1 sm:gap-3 xl:gap-4 justify-items-center items-center shrink-0">
            {(() => {
              const canPlaceField =
                playerCanAct &&
                isMain &&
                selectedHandIdx !== null &&
                selectedHandCard?.category === 'spell' &&
                selectedHandCard?.spellTrapKind === 'Field';
              const canActivateHeroCity =
                playerCanAct && isMain && canActivateFieldSpellEffect(duel, mySide);
              const fieldCard = myDuelist.fieldSpell ? getCard(myDuelist.fieldSpell) : null;
              const onFieldClick = canPlaceField
                ? () => handlePlaySpell(selectedHandIdx!)
                : canActivateHeroCity
                  ? () => {
                      audio.reward();
                      dispatchDuelAction(
                        { kind: 'activate_field_effect' },
                        (prev) => activateFieldSpellEffect(prev, mySide)
                      );
                    }
                  : fieldCard
                    ? () => setZoomInfo({ card: fieldCard })
                    : undefined;
              return (
                <div
                  data-duel-zone={`field_${mySide}`}
                  className={`relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${zoneFxClass(`field_${mySide}`)}`}
                  {...(fieldCard
                    ? cardPreviewBind('pfield', fieldCard, 'YOUR FIELD SPELL', {
                        onActivate: onFieldClick,
                      })
                    : {})}
                >
                  {canActivateHeroCity && (
                    <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-1 py-[1px] bg-[#0284c7] text-white border border-[#0f172a] font-pixel text-[6px] whitespace-nowrap">
                      REVIVE
                    </span>
                  )}
                  <DuelZoneSlot
                    zoneCategory="field"
                    boardConfig={displayBoard}
                    sizePreset="arena_player"
                    occupied={Boolean(fieldCard)}
                    emptyLabel="FIELD"
                    guidance={
                      canPlaceField
                        ? 'legal_place'
                        : canActivateHeroCity
                          ? 'activatable'
                          : fieldCard
                            ? 'effect_active'
                            : 'none'
                    }
                    onClick={onFieldClick}
                  >
                    {fieldCard && myDuelist.fieldSpell ? (
                      <PixelCard
                        card={fieldCard}
                        size="xs"
                        className="!w-full !h-full"
                        highlight={canActivateHeroCity ? 'cyan' : 'gold'}
                      />
                    ) : undefined}
                  </DuelZoneSlot>
                </div>
              );
            })()}
            {myDuelist.monsters.map((m, idx) => {
              const attackReady = m !== null && canMonsterAttack(duel, mySide, idx);
              const isAtkSel = selectedAttacker === idx;
              const isMainSel = selectedPlayerSlot === idx;
              const isTribSel = selectedTributeSlots.includes(idx);
              const tribOrder = isTribSel ? selectedTributeSlots.indexOf(idx) + 1 : 0;
              const stats = m ? getEffectiveStats(m, mySide, duel) : null;

              const canPlaceEmptyNormal =
                m === null &&
                playerCanAct &&
                isMain &&
                selectedHandCard?.category === 'monster' &&
                selectedCanNormal &&
                (selectedMonsterReq === 0 || selectedTributeReady);

              const canPlaceEmptySpecial =
                m === null &&
                playerCanAct &&
                isMain &&
                selectedHandCard?.category === 'monster' &&
                !canPlaceEmptyNormal &&
                selectedCanSpecial;

              const canBeTribute =
                m !== null &&
                playerCanAct &&
                isMain &&
                selectedHandCard?.category === 'monster' &&
                selectedMonsterReq > 0 &&
                selectedCanNormal;

              const canFlipMonster =
                m !== null &&
                playerCanAct &&
                isMain &&
                m.faceDown &&
                !m.summonedThisTurn &&
                !m.positionChangedThisTurn &&
                !canBeTribute;

              const hasEff = m !== null && hasFieldEffectActive(m, mySide, duel);

              const guidance: GuidanceState =
                isAtkSel || isMainSel || isTribSel
                  ? 'selected'
                  : canBeTribute
                    ? 'tribute_target'
                    : canPlaceEmptySpecial
                      ? 'special_summon'
                      : canPlaceEmptyNormal
                        ? 'legal_place'
                        : attackReady
                          ? 'attack_ready'
                          : canFlipMonster
                            ? 'activatable'
                            : hasEff
                              ? 'effect_active'
                              : 'none';

              const monCard = m ? getCard(m.passcode) : null;
              const onPlayerSlotClick = () => {
                if (m && !playerCanAct) {
                  setZoomInfo({
                    card: monCard!,
                    atk: stats?.atk,
                    def: stats?.def,
                  });
                  return;
                }
                if (!playerCanAct) return;
                if (m === null && isMain && selectedHandIdx !== null) {
                  if (canPlaceEmptyNormal) {
                    audio.confirm();
                    const tribs = selectedMonsterReq > 0 ? (effectiveTributeSlots ?? undefined) : undefined;
                    dispatchDuelAction(
                      { kind: 'summon_monster', handIndex: selectedHandIdx, mode: 'ATK', tributeSlots: tribs },
                      (prev) => summonMonster(prev, mySide, selectedHandIdx, 'ATK', tribs)
                    );
                    setSelectedHandIdx(null);
                    setSelectedTributeSlots([]);
                  } else if (canPlaceEmptySpecial) {
                    audio.reward();
                    dispatchDuelAction(
                      { kind: 'summon_monster', handIndex: selectedHandIdx, mode: 'SPECIAL' },
                      (prev) => summonMonster(prev, mySide, selectedHandIdx, 'SPECIAL')
                    );
                    setSelectedHandIdx(null);
                    setSelectedTributeSlots([]);
                  }
                  return;
                }
                if (!m || !monCard) return;
                setInspected(monCard);
                if (isMain && canBeTribute) {
                  audio.cursor();
                  setSelectedTributeSlots((prev) => {
                    if (prev.includes(idx)) return prev.filter((s) => s !== idx);
                    if (selectedMonsterReq === 1) return [idx];
                    if (prev.length >= selectedMonsterReq) {
                      return [...prev.slice(1), idx];
                    }
                    return [...prev, idx];
                  });
                  return;
                }
                if (isBattle) {
                  if (attackReady) {
                    audio.cursor();
                    setSelectedSTSlot(null);
                    setSelectedAttacker(isAtkSel ? null : idx);
                  }
                } else if (isMain) {
                  setSelectedHandIdx(null);
                  setSelectedTributeSlots([]);
                  setSelectedSTSlot(null);
                  setSelectedPlayerSlot(isMainSel ? null : idx);
                }
              };

              return (
                <div
                  key={`pm_${idx}`}
                  data-duel-zone={`mon_${mySide}_${idx}`}
                  className={`relative focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${zoneFxClass(`mon_${mySide}_${idx}`)}`}
                  {...(m && monCard
                    ? cardPreviewBind(
                        `pm_${idx}`,
                        monCard,
                        `YOUR MONSTER M${idx + 1}`,
                        {
                          atkOverride: stats?.atk,
                          defOverride: stats?.def,
                          faceDownOwn: m.faceDown,
                          onActivate: onPlayerSlotClick,
                        }
                      )
                    : {})}
                >
                  {isTribSel && (
                    <span className="pointer-events-none absolute -top-2 left-0 z-20 px-1 py-[1px] bg-[#b45309] text-[#fef08a] border border-[#facc15] font-pixel text-[6.5px] whitespace-nowrap">
                      TRIB {tribOrder}/{selectedMonsterReq}
                    </span>
                  )}
                  {m && !m.faceDown && m.effectsNegated && (
                    <span className="pointer-events-none absolute -top-2 right-0 z-20 px-1 py-[1px] bg-[#450a0a] text-[#fecaca] border border-[#f87171] font-pixel text-[6px] whitespace-nowrap">
                      NEG
                    </span>
                  )}
                  {m && !m.faceDown && (m.equippedStats || (m.equipLinks && m.equipLinks.length > 0)) && (
                    <span
                      className="pointer-events-none absolute -bottom-1.5 right-0 z-20 px-1 py-[1px] bg-[#312e81] text-[#e0e7ff] border border-[#a5b4fc] font-pixel text-[6px] whitespace-nowrap"
                      title={m.equippedStats ? `Absorbed: ${m.equippedStats.name}` : `Equipped (${m.equipLinks?.length ?? 0})`}
                    >
                      EQP{m.equipLinks && m.equipLinks.length > 0 ? `:${m.equipLinks.length}` : ''}
                    </span>
                  )}
                  <DuelZoneSlot
                    zoneCategory="monster"
                    boardConfig={displayBoard}
                    sizePreset="arena_player"
                    occupied={Boolean(m)}
                    emptyLabel={`M${idx + 1}`}
                    guidance={guidance}
                    onClick={onPlayerSlotClick}
                  >
                    {m && monCard ? (
                      <>
                        <PixelCard
                          card={monCard}
                          size="sm"
                          faceDown={m.faceDown}
                          defense={m.position === 'DEF'}
                          atkOverride={stats?.atk}
                          defOverride={stats?.def}
                          selected={isAtkSel || isMainSel}
                          className="!w-full !h-full"
                          highlight={
                            attackReady && !isAtkSel
                              ? 'green'
                              : canFlipMonster
                                ? 'cyan'
                                : hasEff
                                  ? 'gold'
                                  : 'none'
                          }
                        />
                      </>
                    ) : undefined}
                  </DuelZoneSlot>
                </div>
              );
            })}

            <div
              className="relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
              {...(myDuelist.graveyard.length > 0
                ? cardPreviewBind(
                    'pgy',
                    getCard(myDuelist.graveyard[myDuelist.graveyard.length - 1]),
                    `YOUR GRAVEYARD (${myDuelist.graveyard.length})`,
                    {
                      onActivate: () => {
                        audio.cursor();
                        setZoneModal({
                          title: `Your Graveyard (${myDuelist.graveyard.length})`,
                          cards: [...myDuelist.graveyard].reverse().map(getCard),
                        });
                      },
                    }
                  )
                : {})}
            >
              <span className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1 py-[1px] bg-[#0f172a] border border-[#94a3b8] font-mono-num text-[7px] font-bold text-[#fef08a]">
                GY:{myDuelist.graveyard.length}
              </span>
              {myDuelist.banished.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    audio.cursor();
                    setZoneModal({
                      title: `Your Banished Zone (${myDuelist.banished.length})`,
                      cards: [...myDuelist.banished].reverse().map(getCard),
                    });
                  }}
                  className="absolute -bottom-1.5 -right-1 z-20 px-1 py-[1px] bg-[#3b0764] hover:bg-[#581c87] border border-[#c084fc] font-mono-num text-[7px] font-bold text-[#f3e8ff] cursor-pointer"
                  title={`View Your Banished Zone (${myDuelist.banished.length})`}
                >
                  BAN:{myDuelist.banished.length}
                </button>
              )}
              <DuelZoneSlot
                zoneCategory="graveyard"
                boardConfig={displayBoard}
                sizePreset="arena_player"
                occupied={myDuelist.graveyard.length > 0}
                emptyLabel={`GY ${myDuelist.graveyard.length}`}
                onClick={
                  myDuelist.graveyard.length > 0
                    ? () => {
                        audio.cursor();
                        setZoneModal({
                          title: `Your Graveyard (${myDuelist.graveyard.length})`,
                          cards: [...myDuelist.graveyard].reverse().map(getCard),
                        });
                      }
                    : undefined
                }
              >
                {myDuelist.graveyard.length > 0 ? (
                  <PixelCard
                    card={getCard(myDuelist.graveyard[myDuelist.graveyard.length - 1])}
                    size="xs"
                    className="!w-full !h-full"
                  />
                ) : undefined}
              </DuelZoneSlot>
            </div>
          </div>

          {/* SELECTED PLAYER FIELD MONSTER QUICK ACTION (DS/GBA CONTEXT PROMPT) */}
          {playerCanAct && isMain && selectedPlayerSlot !== null && myDuelist.monsters[selectedPlayerSlot] && (
            <div className="relative z-20 flex justify-center">
              <div className="gba-hud-frame px-3 py-1.5 flex flex-wrap items-center justify-center gap-2">
                {(() => {
                  const fm = myDuelist.monsters[selectedPlayerSlot]!;
                  const fmCard = getCard(fm.passcode);
                  const fmStats = getEffectiveStats(fm, mySide, duel);
                  const canChange = !fm.summonedThisTurn && !fm.positionChangedThisTurn;
                  const canIgnite = canActivateMonsterIgnition(duel, mySide, selectedPlayerSlot);
                  return (
                    <>
                      <span className="font-pixel text-[8px] text-[#142342] pr-1 border-r border-[#96a4bd] max-w-[140px] truncate">
                        {fmCard.name}
                      </span>
                      <button
                        disabled={!canChange}
                        onClick={() => {
                          audio.confirm();
                          dispatchDuelAction(
                            { kind: 'change_position', slot: selectedPlayerSlot },
                            (prev) => changeMonsterPosition(prev, mySide, selectedPlayerSlot)
                          );
                          setSelectedPlayerSlot(null);
                        }}
                        className={`gba-btn px-3 py-1 font-pixel text-[9px] flex items-center gap-1 ${
                          canChange ? 'gba-btn-gold' : 'gba-btn-cream opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {fm.faceDown
                          ? 'FLIP SUMMON'
                          : fm.position === 'ATK'
                            ? 'SWITCH TO DEF'
                            : 'SWITCH TO ATK'}
                      </button>
                      {canIgnite && (
                        <button
                          onClick={() => {
                            audio.reward();
                            dispatchDuelAction(
                              { kind: 'activate_monster_ignition', slot: selectedPlayerSlot },
                              (prev) => activateMonsterIgnition(prev, mySide, selectedPlayerSlot)
                            );
                            setSelectedPlayerSlot(null);
                          }}
                          className="gba-btn gba-btn-blue px-3 py-1 font-pixel text-[9px] flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" /> ACTIVATE EFFECT
                        </button>
                      )}
                      <button
                        onClick={() => {
                          audio.cursor();
                          setZoomInfo({
                            card: fmCard,
                            atk: fmStats.atk,
                            def: fmStats.def,
                          });
                        }}
                        className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <ZoomIn className="w-3 h-3" /> SHOW DETAILS
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* SELECTED PLAYER SPELL/TRAP CONTEXTUAL PROMPT ("ACTIVATE / SHOW DETAILS") */}
          {selectedSTSlot !== null && myDuelist.spellTraps[selectedSTSlot] && (() => {
            const st = myDuelist.spellTraps[selectedSTSlot]!;
            const stCard = getCard(st.passcode);
            const canFlip =
              playerCanAct &&
              st.faceDown &&
              ((stCard.category === 'trap' && !st.setThisTurn) ||
                (stCard.category === 'spell' &&
                  stCard.spellTrapKind === 'Quick-Play' &&
                  !st.setThisTurn));
            return (
              <div className="relative z-20 flex justify-center">
                <div className="gba-hud-frame px-3 py-1.5 flex flex-wrap items-center justify-center gap-2">
                  <span className="font-pixel text-[8px] text-[#142342] pr-1 border-r border-[#96a4bd] max-w-[140px] truncate">
                    {stCard.name}
                  </span>
                  {canFlip && (
                    <button
                      onClick={() => {
                        audio.confirm();
                        dispatchDuelAction(
                          { kind: 'activate_set_card', slot: selectedSTSlot },
                          (prev) => activateSetCard(prev, mySide, selectedSTSlot)
                        );
                        setSelectedSTSlot(null);
                      }}
                      className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] flex items-center gap-1"
                    >
                      <Flame className="w-3 h-3" /> ACTIVATE
                    </button>
                  )}
                  <button
                    onClick={() => {
                      audio.cursor();
                      setZoomInfo({ card: stCard });
                    }}
                    className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                  >
                    <ZoomIn className="w-3 h-3" /> SHOW DETAILS
                  </button>
                  <button
                    onClick={() => setSelectedSTSlot(null)}
                    className="gba-btn gba-btn-steel px-2 py-1 font-pixel text-[8px]"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            );
          })()}

          {/* PLAYER BACKROW (7x1: EX + S/T 1..5 + DECK) */}
          <div className="relative z-10 w-full max-w-[700px] xl:max-w-[760px] mx-auto grid grid-cols-7 gap-1 sm:gap-3 xl:gap-4 justify-items-center items-center shrink-0">
            <div
              className="relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
              {...(myDuelist.extraDeck.length > 0
                ? cardPreviewBind(
                    'pextra',
                    getCard(myDuelist.extraDeck[0]),
                    `YOUR EXTRA DECK (${myDuelist.extraDeck.length})`,
                    {
                      onActivate: () => {
                        audio.cursor();
                        setZoneModal({
                          title: `Your Extra Deck (${myDuelist.extraDeck.length})`,
                          cards: myDuelist.extraDeck.map(getCard),
                        });
                      },
                    }
                  )
                : {})}
            >
              <span className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1 py-[1px] bg-[#0f172a] border border-[#38bdf8] font-mono-num text-[7px] font-bold text-[#bae6fd]">
                EX:{myDuelist.extraDeck.length}
              </span>
              <DuelZoneSlot
                zoneCategory="extra"
                boardConfig={displayBoard}
                sizePreset="arena_player"
                occupied={myDuelist.extraDeck.length > 0}
                emptyLabel={`EX ${myDuelist.extraDeck.length}`}
                onClick={
                  myDuelist.extraDeck.length > 0
                    ? () => {
                        audio.cursor();
                        setZoneModal({
                          title: `Your Extra Deck (${myDuelist.extraDeck.length})`,
                          cards: myDuelist.extraDeck.map(getCard),
                        });
                      }
                    : undefined
                }
              >
                {myDuelist.extraDeck.length > 0 ? (
                  <PixelCard
                    card={getCard(myDuelist.extraDeck[0])}
                    size="xs"
                    faceDown
                    className="!w-full !h-full"
                  />
                ) : undefined}
              </DuelZoneSlot>
            </div>

            {myDuelist.spellTraps.map((st, idx) => {
              const stCard = st ? getCard(st.passcode) : null;
              const canFlip =
                playerCanAct &&
                st !== null &&
                st.faceDown &&
                stCard !== null &&
                ((stCard.category === 'trap' && !st.setThisTurn) ||
                  (stCard.category === 'spell' &&
                    stCard.spellTrapKind === 'Quick-Play' &&
                    !st.setThisTurn));
              const canSetHere =
                st === null &&
                playerCanAct &&
                isMain &&
                selectedHandIdx !== null &&
                selectedHandCard !== null &&
                selectedHandCard.category !== 'monster' &&
                selectedHandCard.spellTrapKind !== 'Field';
              const isStSel = selectedSTSlot === idx;
              const guidance: GuidanceState = isStSel
                ? 'selected'
                : canFlip
                  ? 'activatable'
                  : canSetHere
                    ? 'legal_place'
                    : 'none';
              const onStClick = canSetHere
                ? () => {
                    audio.cursor();
                    dispatchDuelAction(
                      { kind: 'set_spell_trap', handIndex: selectedHandIdx! },
                      (prev) => setSpellTrap(prev, mySide, selectedHandIdx!)
                    );
                    setSelectedHandIdx(null);
                    setSelectedSTSlot(null);
                  }
                : st && stCard
                  ? () => {
                      audio.cursor();
                      setInspected(stCard);
                      setSelectedHandIdx(null);
                      setSelectedPlayerSlot(null);
                      setSelectedSTSlot(isStSel ? null : idx);
                    }
                  : undefined;

              return (
                <div
                  key={`pst_${idx}`}
                  data-duel-zone={`st_${mySide}_${idx}`}
                  className={`relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] ${zoneFxClass(`st_${mySide}_${idx}`)}`}
                  {...(st && stCard
                    ? cardPreviewBind(`pst_${idx}`, stCard, `YOUR SPELL / TRAP ST${idx + 1}`, {
                        faceDownOwn: st.faceDown,
                        onActivate: onStClick,
                      })
                    : {})}
                >
                  <DuelZoneSlot
                    zoneCategory="spell_trap"
                    boardConfig={displayBoard}
                    sizePreset="arena_player"
                    occupied={Boolean(st)}
                    emptyLabel="S/T"
                    guidance={guidance}
                    onClick={onStClick}
                  >
                    {st && stCard ? (
                      <PixelCard
                        card={stCard}
                        size="xs"
                        faceDown={st.faceDown}
                        className="!w-full !h-full"
                        highlight={canFlip ? 'cyan' : 'none'}
                      />
                    ) : undefined}
                  </DuelZoneSlot>
                </div>
              );
            })}

            <div className="relative shrink-0">
              <span className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1 py-[1px] bg-[#0f172a] border border-[#fb923c] font-mono-num text-[7px] font-bold text-[#fed7aa]">
                DK:{myDuelist.deck.length}
              </span>
              <DuelZoneSlot
                zoneCategory="deck"
                boardConfig={displayBoard}
                sizePreset="arena_player"
                occupied={myDuelist.deck.length > 0}
                emptyLabel={`DK ${myDuelist.deck.length}`}
              >
                {myDuelist.deck.length > 0 ? (
                  <PixelCard
                    card={getCard(myDuelist.deck[0])}
                    size="xs"
                    faceDown
                    className="!w-full !h-full"
                  />
                ) : undefined}
              </DuelZoneSlot>
            </div>
          </div>
          </div>

          {/* BOTTOM DOCK: CONTEXTUAL ACTION BAR + PLAYER HAND/HUD + TICKER */}
          <div className="relative z-10 flex flex-col gap-1 shrink-0">
          {/* CONTEXTUAL HAND / BATTLE ACTION BAR */}
          {( (playerCanAct && isMain && selectedHandIdx !== null && selectedHandCard) || (playerCanAct && isBattle) ) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 shrink-0">
              {playerCanAct && isMain && selectedHandIdx !== null && selectedHandCard && (
                <>
                  {selectedHandCard.category === 'monster' && (() => {
                    const isRitualMonster = selectedHandCard.frame === 'ritual';
                    const req = selectedMonsterReq;
                    const canCommitNormal = selectedCanNormal && selectedTributeReady;
                    const canSpecial = selectedCanSpecial;
                    return (
                      <>
                        {isRitualMonster ? (
                          <span className="px-2.5 py-0.5 bg-[#1e1b4b] border border-[#818cf8] text-[#e0e7ff] font-pixel text-[8px]">
                            RITUAL MONSTER — SUMMON VIA RITUAL SPELL
                          </span>
                        ) : (
                          <>
                            <button
                              disabled={!canCommitNormal}
                              onClick={() => {
                                audio.cardSnap();
                                const tribs = req > 0 ? (effectiveTributeSlots ?? undefined) : undefined;
                                dispatchDuelAction(
                                  { kind: 'summon_monster', handIndex: selectedHandIdx, mode: 'ATK', tributeSlots: tribs },
                                  (prev) => summonMonster(prev, mySide, selectedHandIdx, 'ATK', tribs)
                                );
                                setSelectedHandIdx(null);
                                setSelectedTributeSlots([]);
                              }}
                              className={`gba-btn px-2.5 py-0.5 font-pixel text-[8.5px] ${
                                canCommitNormal
                                  ? 'gba-btn-gold'
                                  : 'gba-btn-cream opacity-45 cursor-not-allowed'
                              }`}
                            >
                              {req > 0
                                ? playerMonsterCount < req
                                  ? `NEED ${req} TRIBUTE${req > 1 ? 'S' : ''} (${playerMonsterCount}/${req})`
                                  : selectedTributeReady
                                    ? `TRIBUTE (${req}) SUMMON`
                                    : `PICK ${req} TRIBUTE${req > 1 ? 'S' : ''} (${selectedTributeSlots.length}/${req})`
                                : 'SUMMON ATK'}
                            </button>
                            <button
                              disabled={!canCommitNormal}
                              onClick={() => {
                                audio.cardSnap();
                                const tribs = req > 0 ? (effectiveTributeSlots ?? undefined) : undefined;
                                dispatchDuelAction(
                                  { kind: 'summon_monster', handIndex: selectedHandIdx, mode: 'SET', tributeSlots: tribs },
                                  (prev) => summonMonster(prev, mySide, selectedHandIdx, 'SET', tribs)
                                );
                                setSelectedHandIdx(null);
                                setSelectedTributeSlots([]);
                              }}
                              className={`gba-btn px-2.5 py-0.5 font-pixel text-[8.5px] ${
                                canCommitNormal
                                  ? 'gba-btn-cream'
                                  : 'gba-btn-cream opacity-45 cursor-not-allowed'
                              }`}
                            >
                              {req > 0 ? `SET (${req}) DEF` : 'SET DEF'}
                            </button>
                            {selectedCanNormal && req > 0 && (
                              <span className="px-2 py-0.5 bg-[#0f1d38] border border-[#facc15]/70 text-[#fef08a] font-pixel text-[7.5px] whitespace-nowrap">
                                {selectedTributeReady
                                  ? playerHasEmptyMonster
                                    ? 'TRIBUTES READY — CLICK AN EMPTY ZONE OR PRESS TRIBUTE SUMMON'
                                    : 'TRIBUTES READY — PRESS TRIBUTE SUMMON TO REPLACE'
                                  : `CLICK ${req} FIELD MONSTER${req > 1 ? 'S' : ''} ABOVE TO TRIBUTE`}
                              </span>
                            )}
                          </>
                        )}
                        {canSpecial && (
                          <button
                            onClick={() => {
                              audio.cardSnap();
                              audio.reward();
                              dispatchDuelAction(
                                { kind: 'summon_monster', handIndex: selectedHandIdx, mode: 'SPECIAL' },
                                (prev) => summonMonster(prev, mySide, selectedHandIdx, 'SPECIAL')
                              );
                              setSelectedHandIdx(null);
                              setSelectedTributeSlots([]);
                            }}
                            className="gba-btn gba-btn-blue px-2.5 py-0.5 font-pixel text-[8.5px] flex items-center gap-1"
                          >
                            <Sparkles className="w-3 h-3" /> SPECIAL SUMMON
                          </button>
                        )}
                      </>
                    );
                  })()}

                  {selectedHandCard.category === 'spell' && (() => {
                    const canAct = canActivateHandSpell(duel, selectedHandIdx, mySide);
                    return (
                      <button
                        disabled={!canAct}
                        onClick={() => handlePlaySpell(selectedHandIdx)}
                        className={`gba-btn px-2.5 py-0.5 font-pixel text-[8.5px] ${
                          canAct ? 'gba-btn-gold' : 'gba-btn-cream opacity-45 cursor-not-allowed'
                        }`}
                      >
                        ACTIVATE SPELL
                      </button>
                    );
                  })()}

                  {selectedHandCard.category !== 'monster' && playerHasEmptyST && (
                    <button
                      onClick={() => {
                        audio.cardSnap();
                        dispatchDuelAction(
                          { kind: 'set_spell_trap', handIndex: selectedHandIdx },
                          (prev) => setSpellTrap(prev, mySide, selectedHandIdx)
                        );
                        setSelectedHandIdx(null);
                      }}
                      className="gba-btn gba-btn-cream px-2.5 py-0.5 font-pixel text-[8.5px]"
                    >
                      SET FACE-DOWN
                    </button>
                  )}
                </>
              )}
              {playerCanAct && isBattle && selectedAttacker === null && (
                <span className="text-[9px] font-pixel text-emerald-300">
                  CLICK A GREEN-GLOWING MONSTER TO DECLARE AN ATTACK
                </span>
              )}
              {playerCanAct && isBattle && selectedAttacker !== null && oppHasMonsters && (
                <span className="text-[9px] font-pixel text-rose-300">
                  SELECT AN OPPONENT MONSTER TO ATTACK!
                </span>
              )}
            </div>
          )}

          {/* PLAYER HAND + COMPACT PLAYER HUD (SIDE-BY-SIDE SINGLE-SCREEN DOCK) */}
          <div
            className={`w-full max-w-4xl mx-auto bg-[#0e1b36]/92 border-2 px-2 py-1 flex flex-col sm:flex-row items-center gap-2 shadow-[0_2px_0_#060b16] shrink-0 ${
              duel.activeSide === mySide && !duel.winner
                ? 'border-[#e8b931]'
                : 'border-[#26568f]'
            }`}
          >
            {(() => {
              const handCount = visiblePlayerHand.length;
              const overlapPx =
                handCount >= 14 ? -28 : handCount >= 10 ? -20 : handCount >= 7 ? -10 : 4;
              return (
                <div
                  className={`flex-1 min-w-0 w-full flex items-center overflow-x-auto pt-2.5 pb-0.5 px-1 ${
                    handCount <= 6 ? 'justify-center sm:justify-center' : 'justify-start'
                  }`}
                >
                  {visiblePlayerHand.map((h, idx) => {
                    const c = getCard(h.passcode);
                    const isSel = selectedHandIdx === idx;
                    const canSS =
                      playerCanAct &&
                      isMain &&
                      c.category === 'monster' &&
                      canSpecialSummonFromHand(duel, mySide, idx);
                    const canActSpell =
                      playerCanAct &&
                      isMain &&
                      c.category === 'spell' &&
                      canActivateHandSpell(duel, idx, mySide);
                    const isFusionSpell =
                      canActSpell &&
                      (c.effectId === 'polymerization' ||
                        c.effectId === 'power_bond' ||
                        c.effectId === 'miracle_fusion');
                    const tag = canSS ? 'SS' : isFusionSpell ? 'FUS' : canActSpell ? 'ACT' : null;
                    const onHandCardClick = () => {
                      setInspected(c);
                      if (!playerCanAct || !isMain) {
                        setZoomInfo({ card: c });
                        return;
                      }
                      audio.cursor();
                      setSelectedPlayerSlot(null);
                      setSelectedSTSlot(null);
                      setSelectedHandIdx(isSel ? null : idx);
                    };

                    return (
                      <div
                        key={h.uid}
                        style={idx > 0 ? { marginLeft: `${overlapPx}px` } : undefined}
                        className={`relative shrink-0 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] hover:z-20 hover:-translate-y-1.5 focus-within:z-20 ${
                          isSel ? '-translate-y-2 z-30' : 'z-10'
                        }`}
                        {...cardPreviewBind(`hand_${h.uid}`, c, 'YOUR HAND', {
                          onActivate: onHandCardClick,
                        })}
                      >
                        {tag && (
                          <span
                            className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-1 py-[1px] font-pixel text-[6px] border border-[#0f172a] leading-none whitespace-nowrap ${
                              tag === 'SS' || tag === 'FUS'
                                ? 'bg-[#c026d3] text-white'
                                : 'bg-[#0284c7] text-white'
                            }`}
                          >
                            {tag}
                          </span>
                        )}
                        <PixelCard
                          card={c}
                          size="sm"
                          selected={isSel}
                          highlight={isSel ? 'gold' : canSS || canActSpell ? 'cyan' : 'none'}
                          className="!w-[56px] !h-[80px] sm:!w-[62px] sm:!h-[88px] xl:!w-[70px] xl:!h-[100px]"
                          onClick={onHandCardClick}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            <div className="flex items-center gap-2 shrink-0 sm:border-l sm:border-[#243b63] sm:pl-2.5">
              <div className="relative w-11 h-11 shrink-0 bg-[#172a4f] border-2 border-[#38bdf8] flex items-center justify-center overflow-hidden shadow-[inset_0_0_0_1px_#070d1c]">
                <PortraitCanvas
                  appearance={playerAppearance}
                  expression={
                    duel.winner === mySide
                      ? 'happy'
                      : duel.winner === oppSide || playerLpPct <= 25
                        ? 'surprised'
                        : duel.activeSide === mySide
                          ? 'determined'
                          : 'neutral'
                  }
                  size={44}
                  rigged
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="w-32 sm:w-36">
                <div className="font-pixel text-[9.5px] text-[#fff0a8] truncate flex items-center gap-1">
                  <span className="truncate">
                    {isTagDuel && duel.tagState
                      ? `${duel.tagState.partnerNames[0]} & ${duel.tagState.partnerNames[1]}`
                      : playerName}
                  </span>
                  {duel.activeSide === mySide && !duel.winner && (
                    <span
                      className={`px-1 py-[1px] border text-[6px] shrink-0 ${
                        isLocalTagTurn
                          ? 'bg-[#14532d] border-[#4ade80] text-[#bbf7d0]'
                          : 'bg-[#1e3a8a] border-[#60a5fa] text-[#bfdbfe]'
                      }`}
                    >
                      {isLocalTagTurn ? 'ACT' : 'PARTNER'}
                    </span>
                  )}
                </div>
                {isTagDuel && duel.tagState && (
                  <div className="text-[7px] font-pixel text-[#7dd3fc] truncate">
                    SHARED 16K LP · {duel.tagState.partnerNames[duel.tagState.activePartnerIdx]}
                  </div>
                )}
                <div
                  data-duel-lp={mySide}
                  className="flex items-baseline justify-between font-mono-num font-bold"
                >
                  <span className="font-pixel text-[8px] text-sky-300">LP</span>
                  <span className="text-xs sm:text-sm tracking-[0.1em] text-[#fef08a] drop-shadow-[0_1px_0_#000]">
                    {formatLp(myDuelist.lp)}
                  </span>
                </div>
                <div className="relative h-2 bg-[#040914] border border-[#142342] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${playerLpPct}%`,
                      backgroundColor:
                        playerLpPct > 50 ? '#22c55e' : playerLpPct > 25 ? '#eab308' : '#ef4444',
                    }}
                  />
                  <div className="absolute inset-0 gba-lp-segments" />
                </div>
                <div className="text-[8.5px] text-slate-300 font-mono-num mt-0.5 flex items-center justify-between">
                  <span>DK:{myDuelist.deck.length} GY:{myDuelist.graveyard.length}</span>
                  {turnTimeRemaining !== null && (
                    <span className="text-[#bae6fd] font-bold">{turnTimeRemaining}s</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM GBA CARD SPEC TICKER */}
          <div className="gba-card-ticker px-2.5 py-0.5 flex items-center justify-between gap-2 text-[10px] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-pixel text-[8.5px] text-[#fff0a8] truncate max-w-[165px] sm:max-w-[230px]">
                {inspected.name}
              </span>
              <span
                className={`px-1 py-[1px] border font-pixel text-[6.5px] shrink-0 ${
                  inspected.category === 'monster'
                    ? 'bg-[#7c2d12] border-[#fb923c] text-[#fed7aa]'
                    : inspected.category === 'spell'
                      ? 'bg-[#065f46] border-[#34d399] text-[#a7f3d0]'
                      : 'bg-[#701a75] border-[#e879f9] text-[#f5d0fe]'
                }`}
              >
                {inspected.category === 'monster'
                  ? `${inspected.divineAttribute ? 'DIVINE' : inspected.attribute} · ${getCardRankOrLevelText(inspected)}`
                  : (inspected.spellTrapKind ?? inspected.category.toUpperCase())}
              </span>
              {inspected.category === 'monster' && (
                <span className="font-mono-num font-bold text-[#7dd3fc] text-[9.5px] shrink-0">
                  ATK/{formatCardStatValue(inspected.atk, inspected.questionAtk)}{' '}
                  {inspected.frame === 'link'
                    ? `LINK-${inspected.linkRating ?? 1}`
                    : `DEF/${formatCardStatValue(inspected.def, inspected.questionDef)}`}
                </span>
              )}
              <span className="hidden md:inline text-slate-300 truncate">
                {inspected.text}
              </span>
            </div>
            <button
              onClick={() => {
                audio.cursor();
                setZoomInfo({ card: inspected });
              }}
              className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[7.5px] shrink-0 flex items-center gap-1"
            >
              <ZoomIn className="w-2.5 h-2.5" /> DETAILS
            </button>
          </div>
          </div>
        </main>
      </div>

      {/* SKIPPABLE GBA SPEEDLINE VS DUEL INTRO OVERLAY */}
      {vsIntroOpen && !savedBookmark && !shadowDuel && !pvpMode && (
        <div
          onClick={() => setVsIntroOpen(false)}
          className="fixed inset-0 z-50 bg-[#050a16]/90 flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="gba-frame max-w-2xl w-full overflow-hidden shadow-[0_10px_0_#000]">
            <div className="gba-steel-header px-4 py-2 flex items-center justify-between">
              <span className="font-pixel text-[10px] text-[#fff0a8]">{modeBadge}</span>
              <span className="font-pixel text-[9px] text-sky-200">DUEL DISK ENGAGED</span>
            </div>
            <div className="relative bg-[#0b152a] px-4 py-6 overflow-hidden">
              <div className="gba-speedlines absolute inset-0 opacity-35" aria-hidden="true" />
              <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <div className="animate-duel-left bg-[#12264a]/95 border-2 border-[#38bdf8] p-3 flex flex-col items-center text-center gap-1.5 shadow-[0_4px_0_#050a14]">
                  <DuelSpriteCanvas appearance={playerAppearance} pose="stance" scale={2} />
                  <div className="font-pixel text-xs text-[#fff0a8] truncate max-w-full">
                    {playerName}
                  </div>
                  <div className="text-[10px] font-bold text-sky-200 truncate max-w-full">
                    {playerDeck.name}
                  </div>
                </div>
                <div className="px-2 py-1.5 bg-[#e8b931] border-3 border-[#142342] font-pixel text-lg text-[#142342] shadow-[0_4px_0_#000]">
                  VS
                </div>
                <div className="animate-duel-right bg-[#3b0f1b]/95 border-2 border-[#f87171] p-3 flex flex-col items-center text-center gap-1.5 shadow-[0_4px_0_#050a14]">
                  <DuelSpriteCanvas appearance={opponentAppearance} pose="stance" scale={2} />
                  <div className="font-pixel text-xs text-[#fecaca] truncate max-w-full">
                    {opponentName}
                  </div>
                  <div className="text-[10px] font-bold text-rose-200 truncate max-w-full">
                    {opponentDeck.name}
                  </div>
                </div>
              </div>
              <div className="relative z-10 text-center mt-4 font-pixel text-[8.5px] text-[#fff0a8] animate-gba-blink">
                CLICK OR PRESS ENTER TO DUEL ▶
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHADOW DUEL INTRO OVERLAY */}
      {shadowDuel && shadowIntroOpen && (
        <div
          onClick={() => setShadowIntroOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="gba-frame max-w-lg w-full border-3 border-[#dc2626] overflow-hidden shadow-[0_8px_0_#000]">
            <div className="bg-[#450a0a] px-4 py-2.5 border-b-2 border-[#dc2626] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fca5a5]">SHADOW DUEL ENGAGED</span>
              <span className="font-pixel text-[9px] text-[#fff0a8]">{shadowDuel.arenaTitle}</span>
            </div>
            <div className="bg-[#120718] p-5 text-center space-y-3 text-white">
              <p className="text-sm font-bold text-[#fef08a] leading-relaxed">&ldquo;{shadowDuel.introQuote}&rdquo;</p>
              {shadowDuel.hazardText && (
                <div className="border border-[#ef4444]/60 bg-[#450a0a]/60 px-3 py-1.5 font-pixel text-[9px] text-[#fecaca]">
                  FIELD HAZARD: {shadowDuel.hazardText}
                </div>
              )}
              <div className="text-[10px] font-pixel text-slate-300 pt-1">CLICK TO CONTINUE</div>
            </div>
          </div>
        </div>
      )}

      {/* PIXEL SUMMON / SPELL / TRAP AURA PULSE & ATTACK SLASH BURST */}
      {flashBanner && !duel.winner && (
        <div
          className="fixed inset-0 z-30 pointer-events-none animate-gba-flash"
          style={{
            boxShadow:
              flashBanner.kind === 'attack' ||
              flashBanner.kind === 'damage_opp' ||
              flashBanner.kind === 'damage_player'
                ? 'inset 0 0 90px rgba(239, 68, 68, 0.48)'
                : flashBanner.kind === 'trap'
                  ? 'inset 0 0 90px rgba(192, 132, 252, 0.45)'
                  : flashBanner.kind === 'spell'
                    ? 'inset 0 0 90px rgba(34, 197, 94, 0.42)'
                    : 'inset 0 0 90px rgba(232, 185, 49, 0.45)',
          }}
        />
      )}
      {attackSlashFx && !duel.winner && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center">
          <div className="animate-gba-slash w-52 h-3 bg-[#fef08a] border-2 border-[#ef4444] shadow-[0_0_0_2px_#0b1326]" />
        </div>
      )}

      {/* DRAMATIC ANIME DUELIST CUT-IN SLICE BANNER */}
      {flashBanner && !duel.winner && (() => {
        const theme =
          flashBanner.kind === 'attack' ||
          flashBanner.kind === 'damage_opp' ||
          flashBanner.kind === 'damage_player'
            ? { border: '#ef4444', bg: '#2b0910', accent: '#fca5a5', tag: 'COMBAT CUT-IN' }
            : flashBanner.kind === 'trap'
              ? { border: '#c084fc', bg: '#1e0836', accent: '#f0abfc', tag: 'TRAP CUT-IN' }
              : flashBanner.kind === 'spell'
                ? { border: '#22c55e', bg: '#05291a', accent: '#86efac', tag: 'SPELL CUT-IN' }
                : flashBanner.kind === 'fusion'
                  ? { border: '#38bdf8', bg: '#0c1f40', accent: '#bae6fd', tag: 'FUSION CUT-IN' }
                  : { border: '#e8b931', bg: '#081226', accent: '#fff0a8', tag: 'SUMMON CUT-IN' };
        const actorAppearance = flashBanner.isOpponent ? opponentAppearance : playerAppearance;
        const actorName = flashBanner.isOpponent ? opponentName : playerName;
        const cutInExpr =
          flashBanner.kind === 'damage_player' && !flashBanner.isOpponent
            ? 'surprised'
            : flashBanner.kind === 'trap'
              ? 'smug'
              : 'determined';
        return (
          <div className="fixed inset-x-0 top-1/2 -translate-y-1/2 z-40 pointer-events-none flex justify-center px-3">
            <div
              style={{ borderColor: theme.border, backgroundColor: theme.bg }}
              className="animate-cutin-slice relative w-full max-w-2xl overflow-hidden border-y-4 border-x-3 shadow-[0_8px_0_#000] flex items-center gap-3 px-4 py-2"
            >
              <div className="gba-speedlines absolute inset-0 opacity-45" aria-hidden="true" />
              <div
                style={{ borderColor: theme.border }}
                className="relative z-10 w-14 h-14 overflow-hidden border-2 bg-[#0b1326] shrink-0 flex items-center justify-center"
              >
                <PortraitCanvas
                  appearance={actorAppearance}
                  expression={cutInExpr}
                  size={56}
                  rigged
                  speaking
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="relative z-10 min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span
                    style={{ backgroundColor: theme.border }}
                    className="px-1.5 py-0.5 font-pixel text-[8px] text-[#070d1c] leading-none shrink-0"
                  >
                    {theme.tag}
                  </span>
                  <span className="font-pixel text-[9px] text-white/85 truncate">
                    {actorName}
                  </span>
                </div>
                <div
                  style={{ color: theme.accent }}
                  className="font-pixel text-xs sm:text-base tracking-wide drop-shadow-[0_2px_0_#000] truncate"
                >
                  ★ {flashBanner.text}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* SEARCHABLE CARD SELECTION MODAL (OFFICIAL PLAYER CHOICE) */}
      {duel.pendingChoice &&
        duel.pendingChoice.side === mySide &&
        isLocalTagTurn && (
        <CardSelectionModal
          choice={duel.pendingChoice}
          onConfirm={(ids) =>
            dispatchDuelAction(
              { kind: 'resolve_pending_choice', selectedIds: ids },
              (prev) => resolvePendingChoice(prev, ids)
            )
          }
          onCancel={
            duel.pendingChoice.optional
              ? () =>
                  dispatchDuelAction(
                    { kind: 'cancel_pending_choice' },
                    (prev) => cancelPendingChoice(prev)
                  )
              : undefined
          }
        />
      )}

      {/* FUSION SUMMON PICKER MODAL */}
      {fusionPicker && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="gba-frame max-w-md w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
            <div className="gba-steel-header shrink-0 px-4 py-2 border-b-2 border-[#142342] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fff0a8]">CHOOSE FUSION MONSTER</span>
              <button
                onClick={() => setFusionPicker(null)}
                className="text-white hover:text-[#fff0a8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex-1 min-h-0 overflow-y-auto flex flex-wrap justify-center gap-3">
              {fusionPicker.options.map((code) => {
                const c = getCard(code);
                return (
                  <button
                    key={code}
                    onClick={() => {
                      audio.reward();
                      dispatchDuelAction(
                        { kind: 'activate_spell_hand', handIndex: fusionPicker.handIdx, fusionPasscode: code },
                        (prev) => activateSpellFromHand(prev, mySide, fusionPicker.handIdx, code)
                      );
                      setFusionPicker(null);
                      setSelectedHandIdx(null);
                    }}
                    className="flex flex-col items-center gap-1 hover:scale-105 transition-transform"
                  >
                    <PixelCard card={c} size="md" />
                    <span className="font-pixel text-[9px] text-[#142342]">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ZONE PILE VIEWER MODAL (GY / EXTRA DECK / BANISHED) */}
      {zoneModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoneModal(null)}
        >
          <div
            data-zone-modal-body="true"
            className="gba-frame max-w-2xl w-full max-h-[82vh] flex flex-col overflow-hidden text-[#142342]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gba-steel-header px-4 py-2 border-b-2 border-[#142342] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fff0a8]">{zoneModal.title}</span>
              <button
                onClick={() => setZoneModal(null)}
                className="text-white hover:text-[#fff0a8]"
                aria-label="Close Zone Viewer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-3 sm:grid-cols-5 gap-3 justify-items-center bg-[#f6f2e2]">
              {zoneModal.cards.map((c, idx) => (
                <div
                  key={`${c.passcode}_${idx}`}
                  className="flex flex-col items-center gap-1 p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26568f]"
                  {...cardPreviewBind(
                    `zone_modal_${idx}_${c.passcode}`,
                    c,
                    zoneModal.title.toUpperCase(),
                    {
                      onActivate: () => {
                        audio.cursor();
                        setZoomInfo({ card: c });
                      },
                    }
                  )}
                >
                  <PixelCard
                    card={c}
                    size="sm"
                    onClick={() => {
                      audio.cursor();
                      setZoomInfo({ card: c });
                    }}
                  />
                  <span className="text-[10px] font-bold text-center text-[#142342] leading-tight line-clamp-2 max-w-[78px]">
                    {c.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DUEL-START HEADS OR TAILS COIN TOSS SEQUENCE */}
      {coinTossOpen && (
        <DuelCoinTossOverlay
          playerName={playerName}
          playerAppearance={playerAppearance}
          opponentName={opponentName}
          opponentAppearance={opponentAppearance}
          mySide={mySide}
          fastForward={fastForward}
          canCallCoin={pvpMode?.coinToss ? pvpMode.coinToss.canCallCoin : true}
          opponentCallingName={pvpMode?.coinToss?.opponentCallingName ?? opponentName}
          serverCoinResult={pvpMode?.coinToss?.serverResult ?? null}
          onRequestServerToss={pvpMode?.coinToss?.onRequestServerToss}
          onComplete={(callerSide, choice, coinResult) => {
            if (pvpMode?.onActionCommand) {
              setPvpGuestCoinDone(true);
              return;
            }
            if (pvpMode?.coinToss && !pvpMode.coinToss.canCallCoin) {
              setPvpGuestCoinDone(true);
              return;
            }
            updateDuel((prev) => resolveCoinToss(prev, callerSide, choice, coinResult));
          }}
        />
      )}

      {/* SUSPENDED DUEL BOOKMARK RESUME PROMPT */}
      {savedBookmark && !pvpMode && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="gba-frame max-w-md w-full overflow-hidden text-[#142342]">
            <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] text-center">
              <span className="font-pixel text-xs text-[#fff0a8]">SUSPENDED DUEL BOOKMARK</span>
            </div>
            <div className="p-5 text-center space-y-4 bg-[#f6f2e2]">
              <p className="text-xs font-bold text-[#1b3b66]">
                Found a saved mid-duel bookmark against {savedBookmark.opponentName} (Turn {savedBookmark.duel.turn}). Resume from where you paused?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    audio.confirm();
                    setLocalDuel(savedBookmark.duel);
                    setSavedBookmark(null);
                  }}
                  className="gba-btn gba-btn-gold py-2.5 font-pixel text-[10px]"
                >
                  RESUME DUEL
                </button>
                <button
                  onClick={() => {
                    audio.cancel();
                    try {
                      localStorage.removeItem(DUEL_BOOKMARK_KEY);
                    } catch {
                      // ignore
                    }
                    setSavedBookmark(null);
                  }}
                  className="gba-btn gba-btn-cream py-2.5 font-pixel text-[10px]"
                >
                  START FRESH
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BAD-DRAW CONCEDE ETIQUETTE OVERLAY */}
      {concedeReaction && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="gba-frame max-w-md w-full overflow-hidden text-[#142342]">
            <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] text-center">
              <span className="font-pixel text-xs text-[#fff0a8]">DUEL CONCEDED</span>
            </div>
            <div className="p-5 text-center space-y-4 bg-[#f6f2e2]">
              <p className="text-xs sm:text-sm font-bold text-[#1b3b66] leading-relaxed">
                {concedeReaction}
              </p>
              <button
                onClick={() => {
                  audio.confirm();
                  setConcedeReaction(null);
                  try {
                    localStorage.removeItem(DUEL_BOOKMARK_KEY);
                  } catch {
                    // ignore
                  }
                  onComplete({
                    won: false,
                    turns: duel.turn,
                    remainingLp: myDuelist.lp,
                    surrendered: true,
                    burnDamageDealt: duel.burnDamageDealt,
                  });
                }}
                className="gba-btn gba-btn-gold w-full py-2.5 font-pixel text-xs"
              >
                RETURN TO CAMPUS ▶
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY */}
      {duel.winner && (() => {
        const wonMatch = duel.winner === mySide;
        const finisherName = duel.lastFinisherName;
        const finisherWinsAfter = finisherName ? (finisherCounts?.[finisherName] ?? 0) + (wonMatch ? 1 : 0) : 0;
        const fallbackSwings: string[] = [];
        if (!wonMatch) {
          if (myDuelist.hand.length === 0) {
            fallbackSwings.push(`Turn ${duel.turn}: Ran out of cards in hand with no follow-up.`);
          } else {
            const stuckNames = myDuelist.hand
              .slice(0, 2)
              .map((h) => getCard(h.passcode).name)
              .join(', ');
            fallbackSwings.push(`Final Hand Left Over: ${stuckNames} — couldn't clear board pressure.`);
          }
          fallbackSwings.push(
            `Board Count at Finish: You (${myDuelist.monsters.filter(Boolean).length} monsters) vs ${opponentName} (${oppDuelist.monsters.filter(Boolean).length} monsters).`
          );
        }
        const receiptLines =
          duel.swingTurns && duel.swingTurns.length > 0 ? duel.swingTurns : fallbackSwings;

        return (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
            <div className="gba-frame max-w-md w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
              <div
                className={`shrink-0 px-4 py-3 border-b-3 border-[#142342] flex items-center justify-center gap-2 ${
                  wonMatch ? 'bg-[#26568f]' : 'bg-[#991b1b]'
                }`}
              >
                <Trophy className="w-5 h-5 text-[#fff0a8]" />
                <span className="font-pixel text-base text-[#fff0a8]">
                  {wonMatch ? 'DUEL VICTORY!' : 'DUEL DEFEAT'}
                </span>
              </div>
              <div className="p-5 flex-1 min-h-0 overflow-y-auto text-center space-y-3.5">
                <div className="flex justify-center gap-6 items-end">
                  <DuelSpriteCanvas
                    appearance={playerAppearance}
                    pose={wonMatch ? 'victory' : 'defeat'}
                    scale={2}
                  />
                  <DuelSpriteCanvas
                    appearance={opponentAppearance}
                    pose={duel.winner === oppSide ? 'victory' : 'defeat'}
                    scale={2}
                  />
                </div>
                <p className="text-xs font-bold text-[#1b3b66]">{duel.winReason}</p>
                {wonMatch && finisherName && finisherWinsAfter >= 2 && (
                  <div className="bg-[#142342] text-[#fff0a8] border-2 border-[#e8b931] px-3 py-1.5 font-pixel text-[9px]">
                    CAMPUS ACE CLOSER: {finisherName.toUpperCase()} (×{finisherWinsAfter} FINISHES)
                  </div>
                )}
                {!wonMatch && receiptLines.length > 0 && (
                  <div className="bg-[#f6f2e2] border-2 border-[#991b1b] p-2.5 text-left space-y-1">
                    <div className="font-pixel text-[8.5px] text-[#991b1b]">
                      WHY DID I LOSE? (SWING TURNS)
                    </div>
                    {receiptLines.slice(0, 3).map((line, idx) => (
                      <div key={idx} className="text-[11px] text-[#142342] font-medium leading-snug">
                        • {line}
                      </div>
                    ))}
                  </div>
                )}
                <div className="gba-inset p-2.5 grid grid-cols-2 gap-2 text-xs font-mono-num">
                  <div>
                    <div className="text-[10px] text-[#5b667d]">TURNS</div>
                    <div className="font-bold">{duel.turn}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5b667d]">YOUR LP</div>
                    <div className="font-bold text-[#15803d]">{myDuelist.lp}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    audio.confirm();
                    onComplete({
                      won: wonMatch,
                      turns: duel.turn,
                      remainingLp: myDuelist.lp,
                      burnDamageDealt: duel.burnDamageDealt,
                      finisherName: duel.lastFinisherName,
                      finisherPasscode: duel.lastFinisherPasscode,
                      swingTurns: duel.swingTurns,
                    });
                  }}
                  className="gba-btn gba-btn-gold w-full py-2.5 font-pixel text-xs"
                >
                  CONTINUE ▶
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      {zoomInfo && (
        <CardInspectModal
          card={zoomInfo.card}
          atkOverride={zoomInfo.atk}
          defOverride={zoomInfo.def}
          onClose={() => {
            audio.cancel();
            setZoomInfo(null);
          }}
        />
      )}
      <DuelCardHoverPreview target={hoverPreview} />
    </div>
  );
}
