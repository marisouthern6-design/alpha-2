import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Sparkles, FastForward } from 'lucide-react';
import type { CharacterAppearance } from '../types/game';
import { flipCoinSide, type CoinSide, type DuelSide } from '../engine/duelEngine';
import { DuelSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import { audio } from '../audio/sfx';

export interface ServerCoinResultPayload {
  callerChoice: CoinSide;
  coinResult: CoinSide;
  winnerSide: DuelSide;
}

interface DuelCoinTossOverlayProps {
  playerName: string;
  playerAppearance: Partial<CharacterAppearance>;
  opponentName: string;
  opponentAppearance: Partial<CharacterAppearance>;
  mySide: DuelSide;
  fastForward: boolean;
  canCallCoin?: boolean;
  opponentCallingName?: string;
  serverCoinResult?: ServerCoinResultPayload | null;
  onRequestServerToss?: (choice: CoinSide) => void;
  onComplete: (callerSide: DuelSide, choice: CoinSide, coinResult: CoinSide) => void;
}

type TossStage = 'choosing' | 'waiting_server' | 'flipping' | 'result';

function CoinFaceSvg({ side, size = 136 }: { side: CoinSide; size?: number }) {
  const uid = side === 'HEADS' ? 'coin_gold_h' : 'coin_gold_t';
  const milledTeeth = useMemo(() => Array.from({ length: 48 }, (_, i) => i * 7.5), []);
  const beadedDots = useMemo(() => Array.from({ length: 32 }, (_, i) => i * 11.25), []);

  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      className="block select-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.72)]"
      aria-hidden="true"
    >
      <defs>
        {/* 24k polished gold body gradient */}
        <radialGradient id={`${uid}_gold`} cx="35%" cy="28%" r="74%">
          <stop offset="0%" stopColor="#fffef2" />
          <stop offset="18%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#facc15" />
          <stop offset="78%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>

        {/* Satin brushed recessed gold field */}
        <radialGradient id={`${uid}_recess`} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="38%" stopColor="#eab308" />
          <stop offset="76%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#662d08" />
        </radialGradient>

        {/* Deep bronze-gold medallion field */}
        <radialGradient id={`${uid}_cameo`} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="55%" stopColor="#854d0e" />
          <stop offset="100%" stopColor="#451a03" />
        </radialGradient>

        {/* Precision beveled rim gradient */}
        <linearGradient id={`${uid}_rim`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#fffef2" />
          <stop offset="20%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#ca8a04" />
          <stop offset="78%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>

        {/* Specular highlight gradient */}
        <linearGradient id={`${uid}_sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
          <stop offset="26%" stopColor="#fef9c3" stopOpacity="0.14" />
          <stop offset="52%" stopColor="#fde047" stopOpacity="0" />
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        {/* Concentric circular text paths strictly centered at (80, 80) */}
        <path id={`${uid}_top_arc`} d="M 27 80 A 53 53 0 0 1 133 80" fill="none" />
        <path id={`${uid}_bot_arc`} d="M 25 80 A 55 55 0 0 0 135 80" fill="none" />
      </defs>

      {/* Outer gold bezel + crisp dark coin rim */}
      <circle cx="80" cy="80" r="77.5" fill={`url(#${uid}_rim)`} stroke="#3b1904" strokeWidth="2.5" />
      <circle cx="80" cy="80" r="73.5" fill={`url(#${uid}_gold)`} stroke="#fffbeb" strokeWidth="1.2" strokeOpacity="0.88" />

      {/* Precision 48-tooth milled edge collar */}
      {milledTeeth.map((deg) => (
        <line
          key={deg}
          x1="80"
          y1="6.8"
          x2="80"
          y2="12.2"
          transform={`rotate(${deg} 80 80)`}
          stroke="#5c2d06"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ))}

      {/* Stepped inner bezel & symmetrical beaded filigree ring */}
      <circle cx="80" cy="80" r="66.5" fill={`url(#${uid}_rim)`} stroke="#5c2d06" strokeWidth="1.5" />
      {beadedDots.map((deg) => (
        <circle
          key={deg}
          cx="80"
          cy="16.2"
          r="1.05"
          transform={`rotate(${deg} 80 80)`}
          fill="#fffef2"
          opacity="0.86"
        />
      ))}

      {/* Inner recessed field */}
      <circle cx="80" cy="80" r="60.5" fill={`url(#${uid}_recess)`} stroke="#5c2d06" strokeWidth="1.8" />
      <circle cx="80" cy="80" r="59" fill="none" stroke="#fef08a" strokeWidth="0.9" strokeOpacity="0.7" />

      {side === 'HEADS' ? (
        <g>
          {/* Curved gold-stamped concentric inscriptions */}
          <text
            fill="#3b1904"
            fontSize="8.2"
            fontWeight="900"
            letterSpacing="2.2"
            fontFamily="monospace"
          >
            <textPath href={`#${uid}_top_arc`} startOffset="50%" textAnchor="middle">
              DUEL MONSTERS
            </textPath>
          </text>
          <text
            fill="#fffbeb"
            fontSize="8.2"
            fontWeight="900"
            letterSpacing="2.2"
            fontFamily="monospace"
            dy="-0.7"
          >
            <textPath href={`#${uid}_top_arc`} startOffset="50%" textAnchor="middle">
              DUEL MONSTERS
            </textPath>
          </text>

          <text
            fill="#3b1904"
            fontSize="7.8"
            fontWeight="900"
            letterSpacing="1.8"
            fontFamily="monospace"
          >
            <textPath href={`#${uid}_bot_arc`} startOffset="50%" textAnchor="middle">
              GOLD DUEL COIN
            </textPath>
          </text>
          <text
            fill="#fffbeb"
            fontSize="7.8"
            fontWeight="900"
            letterSpacing="1.8"
            fontFamily="monospace"
            dy="-0.7"
          >
            <textPath href={`#${uid}_bot_arc`} startOffset="50%" textAnchor="middle">
              GOLD DUEL COIN
            </textPath>
          </text>

          {/* Central recessed cameo ring */}
          <circle cx="80" cy="79" r="44" fill={`url(#${uid}_rim)`} stroke="#5c2d06" strokeWidth="1.8" />
          <circle cx="80" cy="79" r="40.5" fill={`url(#${uid}_cameo)`} stroke="#fef08a" strokeWidth="1.2" strokeOpacity="0.82" />

          {/* Subtle engraved cross-axis halo lines behind crest */}
          <circle cx="80" cy="79" r="35" fill="none" stroke="#facc15" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.55" />

          {/* 100% Bilaterally Symmetrical Duelist Winged Crown & Millennium Crest (mirrored on x = 80) */}
          {/* Vertical relief drop shadow */}
          <g transform="translate(0, 1.6)" fill="#2a1002" opacity="0.78">
            <path d="M 80 44 L 87 54 L 99 47 L 95 60 L 111 58 L 101 69 L 113 76 L 100 84 L 106 94 L 93 93 L 89 103 L 80 99 L 71 103 L 67 93 L 54 94 L 60 84 L 47 76 L 59 69 L 49 58 L 65 60 L 61 47 L 73 54 Z" />
          </g>

          {/* Outer gold embossed crown silhouette */}
          <path
            d="M 80 44 L 87 54 L 99 47 L 95 60 L 111 58 L 101 69 L 113 76 L 100 84 L 106 94 L 93 93 L 89 103 L 80 99 L 71 103 L 67 93 L 54 94 L 60 84 L 47 76 L 59 69 L 49 58 L 65 60 L 61 47 L 73 54 Z"
            fill={`url(#${uid}_gold)`}
            stroke="#5c2d06"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Inner raised bevel crest */}
          <path
            d="M 80 49 L 85.5 57.5 L 95 52 L 92 62.5 L 104.5 61 L 97 70 L 106.5 76 L 96 82.5 L 100.5 90 L 90.5 89.5 L 87 97.5 L 80 94 L 73 97.5 L 69.5 89.5 L 59.5 90 L 64 82.5 L 53.5 76 L 63 70 L 55.5 61 L 68 62.5 L 65 52 L 74.5 57.5 Z"
            fill="#fef08a"
            fillOpacity="0.72"
            stroke="#fffef2"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Symmetrical inner pyramid & Millennium Eye medallion */}
          <polygon
            points="80,58 95,86 65,86"
            fill={`url(#${uid}_recess)`}
            stroke="#5c2d06"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <polygon
            points="80,61.5 91.5,83.5 68.5,83.5"
            fill="none"
            stroke="#fffbeb"
            strokeWidth="0.85"
            opacity="0.75"
          />
          {/* Centered symmetrical Eye of Wdjat motif */}
          <path
            d="M 71.5 76 Q 80 70.5 88.5 76 Q 80 81.5 71.5 76 Z"
            fill="#451a03"
            stroke="#fffbeb"
            strokeWidth="0.85"
          />
          <circle cx="80" cy="76" r="2.7" fill="#fef08a" />
          <circle cx="80" cy="76" r="1.2" fill="#451a03" />

          {/* Crisp centered HEADS plaque */}
          <rect x="53" y="108.5" width="54" height="13.5" rx="2.5" fill="#3b1904" stroke="#fef08a" strokeWidth="1" />
          <text
            x="80"
            y="118.4"
            textAnchor="middle"
            fill="#fffef2"
            fontSize="8.8"
            fontWeight="900"
            letterSpacing="2"
            fontFamily="monospace"
          >
            HEADS
          </text>
        </g>
      ) : (
        <g>
          {/* Symmetrical 180-degree twin golden vortex arcs */}
          <g fill="none" strokeLinecap="round">
            <path d="M 32 72 A 49 49 0 0 1 121 49" stroke="#3b1904" strokeWidth="5.2" opacity="0.72" />
            <path d="M 32 71 A 49 49 0 0 1 121 48" stroke="#fffef2" strokeWidth="3.2" opacity="0.94" />

            <path d="M 128 88 A 49 49 0 0 1 39 111" stroke="#3b1904" strokeWidth="5.2" opacity="0.72" />
            <path d="M 128 87 A 49 49 0 0 1 39 110" stroke="#fffef2" strokeWidth="3.2" opacity="0.94" />

            <circle cx="80" cy="80" r="54" stroke="#fef08a" strokeWidth="1.2" strokeDasharray="10 6" opacity="0.75" />
          </g>

          {/* Cardinal diamond stars (N/W/E) */}
          <polygon points="80,22 83,27 80,32 77,27" fill="#fffef2" stroke="#5c2d06" strokeWidth="0.9" />
          <polygon points="24,80 29,77 34,80 29,83" fill="#fffef2" stroke="#5c2d06" strokeWidth="0.9" />
          <polygon points="136,80 131,77 126,80 131,83" fill="#fffef2" stroke="#5c2d06" strokeWidth="0.9" />

          {/* Centered recessed crest plaque for crisp upright lettering */}
          <circle cx="80" cy="79" r="41" fill={`url(#${uid}_cameo)`} stroke="#fef08a" strokeWidth="1.4" strokeOpacity="0.85" />
          <circle cx="80" cy="79" r="37.5" fill="none" stroke="#facc15" strokeWidth="0.8" strokeOpacity="0.65" />

          {/* Upright, perfectly centered 24k engraved typography */}
          <text
            x="80"
            y="66.5"
            textAnchor="middle"
            fill="#2a1002"
            fontSize="9.5"
            fontWeight="900"
            letterSpacing="2.2"
            fontFamily="serif"
          >
            IT&apos;S TIME
          </text>
          <text
            x="80"
            y="65.2"
            textAnchor="middle"
            fill="#fef08a"
            fontSize="9.5"
            fontWeight="900"
            letterSpacing="2.2"
            fontFamily="serif"
          >
            IT&apos;S TIME
          </text>

          {/* Symmetrical ornamental gold divider bar */}
          <line x1="48" y1="73.5" x2="74" y2="73.5" stroke="#fef08a" strokeWidth="1.2" strokeLinecap="round" />
          <polygon points="80,70.5 83,73.5 80,76.5 77,73.5" fill="#fffef2" />
          <line x1="86" y1="73.5" x2="112" y2="73.5" stroke="#fef08a" strokeWidth="1.2" strokeLinecap="round" />

          <text
            x="80"
            y="94.5"
            textAnchor="middle"
            fill="#2a1002"
            fontSize="16.5"
            fontWeight="900"
            letterSpacing="1.4"
            fontFamily="serif"
          >
            TO DUEL
          </text>
          <text
            x="80"
            y="93"
            textAnchor="middle"
            fill="#fffef2"
            fontSize="16.5"
            fontWeight="900"
            letterSpacing="1.4"
            fontFamily="serif"
          >
            TO DUEL
          </text>

          {/* Crisp centered TAILS plaque matching HEADS identically */}
          <rect x="53" y="108.5" width="54" height="13.5" rx="2.5" fill="#3b1904" stroke="#fef08a" strokeWidth="1" />
          <text
            x="80"
            y="118.4"
            textAnchor="middle"
            fill="#fffef2"
            fontSize="8.8"
            fontWeight="900"
            letterSpacing="2"
            fontFamily="monospace"
          >
            TAILS
          </text>
        </g>
      )}

      {/* Subtle polish sheen & top-left specular arc */}
      <circle cx="80" cy="80" r="73.5" fill={`url(#${uid}_sheen)`} />
      <path
        d="M 27 56 A 58 58 0 0 1 104 24"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.52"
      />
    </svg>
  );
}

export function DuelCoinTossOverlay({
  playerName,
  playerAppearance,
  opponentName,
  opponentAppearance,
  mySide,
  fastForward,
  canCallCoin = true,
  opponentCallingName,
  serverCoinResult,
  onRequestServerToss,
  onComplete,
}: DuelCoinTossOverlayProps) {
  const [stage, setStage] = useState<TossStage>('choosing');
  const [selectedSide, setSelectedSide] = useState<CoinSide>('HEADS');
  const [lockedChoice, setLockedChoice] = useState<CoinSide>('HEADS');
  const [lockedResult, setLockedResult] = useState<CoinSide | null>(null);
  const [coinAngleDeg, setCoinAngleDeg] = useState<number>(0);
  const [coinLiftPx, setCoinLiftPx] = useState<number>(0);
  const [coinScale, setCoinScale] = useState<number>(1);

  const completedRef = useRef(false);
  const flipRafRef = useRef<number | null>(null);
  const soundRevealFiredRef = useRef(false);
  const stageRef = useRef<TossStage>(stage);
  stageRef.current = stage;

  const oppositeSide: CoinSide = selectedSide === 'HEADS' ? 'TAILS' : 'HEADS';
  const callerSide: DuelSide = canCallCoin
    ? mySide
    : mySide === 'player'
      ? 'opponent'
      : 'player';

  const startFlipAnimation = useCallback(
    (choice: CoinSide, result: CoinSide) => {
      setLockedChoice(choice);
      setLockedResult(result);
      soundRevealFiredRef.current = false;
      setStage('flipping');
      audio.coinSpin();

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const finalMod = result === 'HEADS' ? 0 : 180;
      if (prefersReduced) {
        setCoinAngleDeg(finalMod);
        setCoinLiftPx(0);
        setCoinScale(1);
        const timer = window.setTimeout(() => {
          audio.coinLand();
          setStage('result');
        }, 180);
        return () => window.clearTimeout(timer);
      }

      const startAngle = choice === 'HEADS' ? 0 : 180;
      const fullSpins = fastForward ? 3 : 6;
      const totalTargetDeg = fullSpins * 360 + finalMod;
      const durationMs = fastForward ? 640 : 1450;
      const startedAt = performance.now();

      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
      }

      const step = (now: number) => {
        const rawT = Math.min(1, (now - startedAt) / durationMs);
        // Cubic ease-out spin so the final reveal decelerates dramatically before landing
        const eased = 1 - Math.pow(1 - rawT, 3);
        const angle = startAngle + (totalTargetDeg - startAngle) * eased;

        // Parabolic upward arc with gentle settle bounce near impact
        const arc =
          rawT < 0.85
            ? Math.sin((rawT / 0.85) * Math.PI) * 78
            : Math.sin(((rawT - 0.85) / 0.15) * Math.PI) * 10;
        const sc = 1 + Math.sin(rawT * Math.PI) * 0.14;

        setCoinAngleDeg(angle);
        setCoinLiftPx(arc);
        setCoinScale(sc);

        if (rawT < 1) {
          flipRafRef.current = requestAnimationFrame(step);
        } else {
          flipRafRef.current = null;
          setCoinAngleDeg(totalTargetDeg);
          setCoinLiftPx(0);
          setCoinScale(1);
          audio.coinLand();
          setStage('result');
        }
      };

      flipRafRef.current = requestAnimationFrame(step);
      return undefined;
    },
    [fastForward]
  );

  // Cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
      }
    };
  }, []);

  // Receive authoritative server coin result (for PvP Host after requesting, or PvP Guest)
  useEffect(() => {
    if (!serverCoinResult) return;
    if (stageRef.current === 'flipping' || stageRef.current === 'result') return;
    if (!canCallCoin) {
      // Guest sees what host chose and what guest got
      setSelectedSide(serverCoinResult.callerChoice === 'HEADS' ? 'TAILS' : 'HEADS');
    } else {
      setSelectedSide(serverCoinResult.callerChoice);
    }
    startFlipAnimation(serverCoinResult.callerChoice, serverCoinResult.coinResult);
  }, [serverCoinResult, canCallCoin, startFlipAnimation]);

  // Play reveal chime upon entering result stage
  const winnerSide: DuelSide | null = useMemo(() => {
    if (!lockedResult) return null;
    if (serverCoinResult) return serverCoinResult.winnerSide;
    const callerWon = lockedChoice === lockedResult;
    return callerWon
      ? callerSide
      : callerSide === 'player'
        ? 'opponent'
        : 'player';
  }, [lockedResult, lockedChoice, callerSide, serverCoinResult]);

  const playerWonToss = winnerSide === mySide;

  useEffect(() => {
    if (stage !== 'result' || !lockedResult || soundRevealFiredRef.current) return;
    soundRevealFiredRef.current = true;
    audio.coinReveal(playerWonToss);
  }, [stage, lockedResult, playerWonToss]);

  const finishOverlay = useCallback(() => {
    if (completedRef.current || !lockedResult) return;
    completedRef.current = true;
    audio.turnAnnounce();
    onComplete(callerSide, lockedChoice, lockedResult);
  }, [callerSide, lockedChoice, lockedResult, onComplete]);

  // Auto-advance briefly after result so duels flow naturally
  useEffect(() => {
    if (stage !== 'result' || !lockedResult) return;
    const delayMs = fastForward ? 650 : 1750;
    const id = window.setTimeout(finishOverlay, delayMs);
    return () => window.clearTimeout(id);
  }, [stage, lockedResult, fastForward, finishOverlay]);

  const handleConfirmChoice = useCallback(() => {
    if (!canCallCoin || stageRef.current !== 'choosing') return;
    audio.coinConfirm();
    if (onRequestServerToss) {
      setLockedChoice(selectedSide);
      setStage('waiting_server');
      onRequestServerToss(selectedSide);
      return;
    }
    const result = flipCoinSide();
    startFlipAnimation(selectedSide, result);
  }, [canCallCoin, selectedSide, onRequestServerToss, startFlipAnimation]);

  const handleSkipAnimation = useCallback(() => {
    if (stageRef.current !== 'flipping' || !lockedResult) return;
    if (flipRafRef.current !== null) {
      cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }
    setCoinAngleDeg(lockedResult === 'HEADS' ? 0 : 180);
    setCoinLiftPx(0);
    setCoinScale(1);
    audio.coinLand();
    setStage('result');
  }, [lockedResult]);

  // Keyboard support during Coin Toss
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stageRef.current === 'choosing' && canCallCoin) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'h' || e.key === 'H') {
          e.preventDefault();
          e.stopPropagation();
          if (selectedSide !== 'HEADS') {
            audio.coinSelect();
            setSelectedSide('HEADS');
          }
        } else if (
          e.key === 'ArrowRight' ||
          e.key === 'd' ||
          e.key === 'D' ||
          e.key === 't' ||
          e.key === 'T'
        ) {
          e.preventDefault();
          e.stopPropagation();
          if (selectedSide !== 'TAILS') {
            audio.coinSelect();
            setSelectedSide('TAILS');
          }
        } else if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          e.stopPropagation();
          handleConfirmChoice();
        }
      } else if (stageRef.current === 'flipping' && lockedResult) {
        if (e.key === 'Enter' || e.code === 'Space' || e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          handleSkipAnimation();
        }
      } else if (stageRef.current === 'result') {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          e.stopPropagation();
          finishOverlay();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [canCallCoin, selectedSide, lockedResult, handleConfirmChoice, handleSkipAnimation, finishOverlay]);

  // Gamepad polling during Coin Toss
  const prevPadRef = useRef<[boolean, boolean, boolean]>([false, false, false]);
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let raf = 0;
    const poll = () => {
      raf = window.requestAnimationFrame(poll);
      const pads = navigator.getGamepads?.();
      const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (!pad) return;
      const axX = pad.axes[0] ?? 0;
      const dLeft = Boolean(pad.buttons[14]?.pressed || axX < -0.55);
      const dRight = Boolean(pad.buttons[15]?.pressed || axX > 0.55);
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const [prevL, prevR, prevA] = prevPadRef.current;

      if (stageRef.current === 'choosing' && canCallCoin) {
        if (dLeft && !prevL) {
          audio.coinSelect();
          setSelectedSide('HEADS');
        } else if (dRight && !prevR) {
          audio.coinSelect();
          setSelectedSide('TAILS');
        }
        if (aPressed && !prevA) {
          handleConfirmChoice();
        }
      } else if (stageRef.current === 'flipping' && aPressed && !prevA) {
        handleSkipAnimation();
      } else if (stageRef.current === 'result' && aPressed && !prevA) {
        finishOverlay();
      }

      prevPadRef.current = [dLeft, dRight, aPressed];
    };
    raf = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(raf);
  }, [canCallCoin, handleConfirmChoice, handleSkipAnimation, finishOverlay]);

  // When resting on HEADS/TAILS before flipping, show whichever side player hovered/selected
  const displayRestingAngle =
    stage === 'choosing'
      ? selectedSide === 'HEADS'
        ? 0
        : 180
      : stage === 'waiting_server'
        ? lockedChoice === 'HEADS'
          ? 0
          : 180
        : coinAngleDeg;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#040915]/88 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Duel-Start Coin Toss"
    >
      {/* Overhead Duel Stage Spotlight Cone */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(250, 204, 21, 0.14) 0%, rgba(56, 189, 248, 0.08) 32%, rgba(3, 7, 18, 0.72) 74%)',
        }}
      />

      <div className="gba-frame relative z-10 w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden shadow-[0_14px_0_#000]">
        {/* Steel & Gold Header */}
        <div className="gba-steel-header shrink-0 px-4 py-2.5 border-b-3 border-[#142342] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#facc15]" />
            <span className="font-pixel text-[10px] sm:text-xs text-[#fff0a8]">
              DUEL-START COIN TOSS
            </span>
          </div>
          <span className="font-pixel text-[8px] sm:text-[9px] text-sky-200">
            {stage === 'choosing'
              ? canCallCoin
                ? 'CALL HEADS OR TAILS'
                : 'AWAITING HOST CALL'
              : stage === 'waiting_server'
                ? 'LOCKING TOSS...'
                : stage === 'flipping'
                  ? 'COIN IN THE AIR!'
                  : playerWonToss
                    ? 'FIRST TURN DECIDED'
                    : 'TURN ORDER LOCKED'}
          </span>
        </div>

        {/* Main GX Steel-Blue Stage */}
        <div className="relative flex-1 min-h-0 overflow-y-auto bg-gradient-to-b from-[#0b1834] via-[#0e1f42] to-[#081227] px-4 py-4 sm:px-6 sm:py-5 text-white space-y-4">
          {/* Top Duelist Banner Row */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
            <div
              className={`border-2 px-2.5 py-2 flex items-center gap-2 bg-[#0c1d3d]/90 transition-colors ${
                stage === 'result' && playerWonToss
                  ? 'border-[#facc15] shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                  : 'border-[#38bdf8]/75'
              }`}
            >
              <div className="w-10 h-10 shrink-0 bg-[#172a4f] border border-[#38bdf8] overflow-hidden flex items-center justify-center">
                <PortraitCanvas
                  appearance={playerAppearance}
                  expression={
                    stage === 'result' ? (playerWonToss ? 'happy' : 'determined') : 'determined'
                  }
                  size={40}
                  rigged
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[8.5px] text-[#fff0a8] truncate">{playerName}</div>
                <div className="text-[10px] font-bold text-sky-200 truncate">
                  {canCallCoin
                    ? `CALL: ${stage === 'choosing' ? selectedSide : lockedChoice}`
                    : stage === 'choosing'
                      ? 'WAITING...'
                      : `ASSIGNED: ${lockedChoice === 'HEADS' ? 'TAILS' : 'HEADS'}`}
                </div>
              </div>
            </div>

            <div className="px-2 py-1 bg-[#142342] border border-[#e8b931] font-pixel text-[9px] text-[#fff0a8]">
              VS
            </div>

            <div
              className={`border-2 px-2.5 py-2 flex items-center justify-end gap-2 text-right bg-[#240d1b]/90 transition-colors ${
                stage === 'result' && !playerWonToss
                  ? 'border-[#facc15] shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                  : 'border-[#f87171]/75'
              }`}
            >
              <div className="min-w-0">
                <div className="font-pixel text-[8.5px] text-[#fecaca] truncate">{opponentName}</div>
                <div className="text-[10px] font-bold text-rose-200 truncate">
                  {canCallCoin
                    ? `SIDE: ${stage === 'choosing' ? oppositeSide : lockedChoice === 'HEADS' ? 'TAILS' : 'HEADS'}`
                    : `CALL: ${stage === 'choosing' ? '...' : lockedChoice}`}
                </div>
              </div>
              <div className="w-10 h-10 shrink-0 bg-[#3b0f1b] border border-[#f87171] overflow-hidden flex items-center justify-center">
                <PortraitCanvas
                  appearance={opponentAppearance}
                  expression={
                    stage === 'result' ? (!playerWonToss ? 'smug' : 'surprised') : 'determined'
                  }
                  size={40}
                  rigged
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          {/* Center 3D Coin Pedestal & Animation */}
          <div className="relative flex flex-col items-center justify-center pt-2 pb-1">
            {/* Subtle radial pedestal ring */}
            <div
              className="relative flex items-center justify-center w-44 h-44 sm:w-48 sm:h-48"
              style={{ perspective: '900px' }}
            >
              <div
                className="pointer-events-none absolute bottom-2 w-28 h-5 rounded-full bg-black/75 blur-[3px] transition-transform"
                style={{
                  transform: `scale(${Math.max(0.45, 1 - coinLiftPx / 120)})`,
                  opacity: Math.max(0.25, 0.85 - coinLiftPx / 110),
                }}
              />

              {/* Gold landing burst + shockwave ring when coin lands */}
              {stage === 'result' && (
                <>
                  <div
                    className="pointer-events-none absolute inset-0 rounded-full animate-coin-gold-flash"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,251,235,0.92) 0%, rgba(250,204,21,0.7) 36%, rgba(234,179,8,0.22) 60%, transparent 74%)',
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-4 rounded-full border-3 border-[#fef08a] shadow-[0_0_24px_rgba(250,204,21,0.9)] animate-coin-gold-ring"
                  />
                  <div
                    className="pointer-events-none absolute inset-2 rounded-full animate-pulse"
                    style={{
                      background: playerWonToss
                        ? 'radial-gradient(circle, rgba(254,240,138,0.46) 0%, rgba(234,179,8,0.18) 48%, transparent 72%)'
                        : 'radial-gradient(circle, rgba(250,204,21,0.34) 0%, rgba(248,113,113,0.18) 52%, transparent 72%)',
                    }}
                  />
                </>
              )}

              {/* 3D Two-Sided Gold Coin Wrapper with thick gold edge slices */}
              <div
                style={{
                  width: 136,
                  height: 136,
                  transformStyle: 'preserve-3d',
                  transform: `translateY(${-coinLiftPx}px) scale(${coinScale}) rotateY(${displayRestingAngle}deg) rotateX(${
                    stage === 'flipping' ? 16 : 7
                  }deg)`,
                  transition: stage === 'choosing' ? 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
                }}
                className="relative"
              >
                {/* Solid gold rim thickness layers visible while coin spins */}
                {[-3, -1.5, 0, 1.5, 3].map((zPx) => (
                  <div
                    key={zPx}
                    aria-hidden="true"
                    style={{
                      transform: `translateZ(${zPx}px)`,
                      background:
                        'linear-gradient(135deg, #fffbeb 0%, #fde047 28%, #ca8a04 54%, #facc15 78%, #78350f 100%)',
                      border: '2px solid #713f12',
                      boxShadow: 'inset 0 0 0 2px rgba(254,240,138,0.65)',
                    }}
                    className="pointer-events-none absolute inset-[3px] rounded-full"
                  />
                ))}

                {/* HEADS Front Face */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'translateZ(4.2px)',
                  }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <CoinFaceSvg side="HEADS" size={136} />
                </div>

                {/* TAILS Back Face */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg) translateZ(4.2px)',
                  }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <CoinFaceSvg side="TAILS" size={136} />
                </div>
              </div>
            </div>
          </div>

          {/* Stage-Specific Controls & Result Readout */}
          {stage === 'choosing' && canCallCoin && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                {(['HEADS', 'TAILS'] as const).map((side) => {
                  const active = selectedSide === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => {
                        if (selectedSide !== side) {
                          audio.coinSelect();
                          setSelectedSide(side);
                        }
                      }}
                      className={`p-2.5 sm:p-3 border-2 flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#173566] border-[#facc15] shadow-[0_0_0_2px_#142342,0_4px_0_#000] -translate-y-0.5'
                          : 'bg-[#0b1730] border-[#334b78] hover:border-[#7dd3fc]'
                      }`}
                    >
                      <div className="shrink-0">
                        <CoinFaceSvg side={side} size={42} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-pixel text-xs text-[#fff0a8]">{side}</div>
                        <div className="text-[10px] text-sky-200 mt-0.5 truncate">
                          {side === 'HEADS' ? 'Millennium Crest' : "It's Time To Duel"}
                        </div>
                        {active && (
                          <div className="mt-1 inline-block px-1.5 py-0.5 bg-[#facc15] text-[#142342] font-pixel text-[7px]">
                            YOUR CALL
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="text-center text-[11px] font-bold text-slate-200">
                You call <span className="text-[#fde047]">{selectedSide}</span> · {opponentName}{' '}
                automatically takes <span className="text-rose-300">{oppositeSide}</span>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleConfirmChoice}
                  className="gba-btn gba-btn-gold px-7 py-2.5 font-pixel text-xs text-[#142342] flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> TOSS COIN ▶
                </button>
              </div>
            </div>
          )}

          {stage === 'choosing' && !canCallCoin && (
            <div className="text-center space-y-2 py-2">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#0c1d3d] border-2 border-[#38bdf8] font-pixel text-[10px] text-[#bae6fd]">
                <Coins className="w-4 h-4 text-[#facc15]" />
                WAITING FOR {(opponentCallingName ?? opponentName).toUpperCase()} TO CALL HEADS OR TAILS...
              </div>
              <div className="text-[11px] text-slate-300">
                You will automatically receive the opposite coin face once the host locks their call.
              </div>
            </div>
          )}

          {stage === 'waiting_server' && (
            <div className="text-center space-y-2 py-2">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#173566] border-2 border-[#facc15] font-pixel text-[10px] text-[#fff0a8]">
                LOCKING AUTHORITATIVE COIN RESULT...
              </div>
            </div>
          )}

          {stage === 'flipping' && (
            <div className="flex flex-col items-center gap-2.5 py-1">
              <div className="font-pixel text-[10px] text-[#fde047] tracking-wide">
                COIN SPINNING... ({canCallCoin ? `CALLED ${lockedChoice}` : `${opponentName.toUpperCase()} CALLED ${lockedChoice}`})
              </div>
              {lockedResult && (
                <button
                  type="button"
                  onClick={handleSkipAnimation}
                  className="gba-btn gba-btn-cream px-3 py-1 font-pixel text-[8.5px] text-[#142342] flex items-center gap-1"
                >
                  <FastForward className="w-3 h-3" /> SKIP ▶
                </button>
              )}
            </div>
          )}

          {stage === 'result' && lockedResult && (
            <div className="space-y-3 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="px-2.5 py-1 bg-[#142342] border border-[#facc15] font-pixel text-[9px] text-[#fef08a]">
                  COIN LANDED: {lockedResult}
                </span>
                <span
                  className={`px-3 py-1 border-2 font-pixel text-[10px] ${
                    playerWonToss
                      ? 'bg-[#064e3b] border-[#34d399] text-[#bbf7d0]'
                      : 'bg-[#450a0a] border-[#f87171] text-[#fecaca]'
                  }`}
                >
                  {playerWonToss ? 'YOU WIN THE TOSS!' : `${opponentName.toUpperCase()} WINS THE TOSS!`}
                </span>
              </div>

              <div className="flex items-center justify-center gap-3">
                <DuelSpriteCanvas
                  appearance={playerWonToss ? playerAppearance : opponentAppearance}
                  pose="victory"
                  scale={1.5}
                />
                <div className="text-left">
                  <div className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
                    {playerWonToss
                      ? 'YOU GO FIRST!'
                      : `${opponentName.toUpperCase()} GOES FIRST!`}
                  </div>
                  <div className="text-[11px] text-sky-200 mt-0.5">
                    Turn 1 skips Draw Phase &amp; Battle Phase
                  </div>
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={finishOverlay}
                  className="gba-btn gba-btn-gold px-6 py-2 font-pixel text-[10px] text-[#142342]"
                >
                  BEGIN TURN 1 ▶
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
