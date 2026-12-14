import { useEffect, useState } from 'react';
import { RotateCw, Sparkles, Swords, X } from 'lucide-react';
import type { BattlePose, CharacterAppearance } from '../types/game';
import { NPCS } from '../data/npcs';
import { getCard } from '../data/tcgCards';
import { DuelSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import { PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

interface DuelShowcaseModalProps {
  playerName: string;
  playerAppearance: CharacterAppearance;
  initialTab?: 'vs' | 'cards';
  initialOpponentId?: string;
  onClose: () => void;
}

const SHOWCASE_PASSCODES = [
  '38033121', // Dark Magician Girl
  '35809262', // Elemental HERO Flame Wingman
  '70095154', // Cyber Dragon
  '83104731', // Ancient Gear Golem
  '73879377', // Armed Dragon LV7
  '39618799', // Cyber Angel Dakini
];

const OPPONENTS = NPCS.filter((n) =>
  ['jaden', 'zane', 'chazz', 'alexis', 'crowler', 'kaito'].includes(n.id)
);

export function DuelShowcaseModal({
  playerName,
  playerAppearance,
  initialTab = 'vs',
  initialOpponentId = 'jaden',
  onClose,
}: DuelShowcaseModalProps) {
  const [tab, setTab] = useState<'vs' | 'cards'>(initialTab);
  const [oppId, setOppId] = useState(initialOpponentId);
  const [playerPose, setPlayerPose] = useState<BattlePose>('stance');
  const [oppPose, setOppPose] = useState<BattlePose>('stance');
  const [introKey, setIntroKey] = useState(1);
  const [lpMode, setLpMode] = useState<4000 | 8000>(8000);
  const [playerLp, setPlayerLp] = useState(8000);
  const [oppLp, setOppLp] = useState(8000);
  const [flashFx, setFlashFx] = useState(false);
  const [shakeFx, setShakeFx] = useState(false);
  const [slashFx, setSlashFx] = useState(false);

  // Card showcase state
  const [cardIdx, setCardIdx] = useState(0);
  const [faceDown, setFaceDown] = useState(false);

  const opp = OPPONENTS.find((o) => o.id === oppId) ?? OPPONENTS[0];
  const showcaseCards = SHOWCASE_PASSCODES.map((code) => getCard(code));
  const card = showcaseCards[cardIdx] ?? showcaseCards[0];

  // Match opponent to their dedicated GX duel theme & restore previous track on close
  useEffect(() => {
    const prevTrack = audio.getCurrentTrack();
    return () => {
      if (prevTrack) audio.startBgm(prevTrack);
    };
  }, []);

  useEffect(() => {
    const trackByOpp: Record<
      string,
      'anime_reach_out_truth' | 'anime_black_star' | 'anime_clavar_la_espada' | 'anime_number_one' | 'anime_combat_license' | 'anime_jet_set_run'
    > = {
      jaden: 'anime_reach_out_truth',
      alexis: 'anime_black_star',
      chazz: 'anime_clavar_la_espada',
      kaito: 'anime_number_one',
      zane: 'anime_jet_set_run',
      crowler: 'anime_combat_license',
    };
    audio.startBgm(trackByOpp[oppId] ?? 'anime_reach_out_truth');
  }, [oppId]);

  useEffect(() => {
    setPlayerLp(lpMode);
    setOppLp(lpMode);
  }, [lpMode, oppId]);

  const replayIntro = () => {
    audio.duelStart();
    setPlayerPose('stance');
    setOppPose('stance');
    setPlayerLp(lpMode);
    setOppLp(lpMode);
    setFlashFx(true);
    setIntroKey((k) => k + 1);
    window.setTimeout(() => setFlashFx(false), 380);
  };

  const triggerAttackFx = () => {
    audio.attackSlash();
    setSlashFx(true);
    setShakeFx(true);
    setOppLp((prev) => {
      const next = Math.max(0, prev - 1500);
      if (next === 0) {
        setPlayerPose('victory');
        setOppPose('defeat');
        audio.victoryFanfare();
        audio.startBgm('story_victory');
      }
      return next;
    });
    window.setTimeout(() => setSlashFx(false), 340);
    window.setTimeout(() => setShakeFx(false), 300);
  };

  const triggerSummonFx = () => {
    audio.summon();
    setFaceDown(false);
    setFlashFx(true);
    window.setTimeout(() => setFlashFx(false), 360);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="GBA Duel Intro and Card Preview"
    >
      <div className="gba-frame w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
        {/* Blue-Steel Header */}
        <div className="gba-steel-header px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="gba-rivet" aria-hidden="true" />
            <h2 className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
              GBA DUEL &amp; CARD PRESENTATION PREVIEW
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                audio.cursor();
                setTab('vs');
              }}
              className={`gba-btn px-3 py-1 font-pixel text-[10px] ${
                tab === 'vs' ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              DUEL INTRO
            </button>
            <button
              onClick={() => {
                audio.cursor();
                setTab('cards');
              }}
              className={`gba-btn px-3 py-1 font-pixel text-[10px] ${
                tab === 'cards' ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              CARD VIEWER
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="p-1 text-white hover:text-[#fff0a8]"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {tab === 'vs' ? (
            <>
              {/* Authentic GBA Duel VS Stage */}
              <div
                key={introKey}
                className={`relative overflow-hidden border-3 border-[#142342] bg-[#0a1b36] min-h-[280px] sm:min-h-[320px] flex flex-col justify-between ${
                  shakeFx ? 'animate-gba-shake' : ''
                }`}
              >
                {/* Animated diagonal speedlines */}
                <div className="absolute inset-0 gba-speedlines opacity-40 pointer-events-none" />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(115deg, rgba(201,35,44,0.32) 0%, rgba(10,27,54,0.1) 48%, rgba(36,82,168,0.38) 100%)',
                  }}
                />

                {/* Top LP & Turn HUD Bar */}
                <div className="relative z-10 grid grid-cols-3 items-center gap-2 p-3 bg-[#091428]/90 border-b-2 border-[#e8b931]">
                  {/* Player LP */}
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-pixel text-white">
                      <span className="truncate">{playerName}</span>
                      <span className="text-[#fff0a8] font-mono-num">LP {playerLp}</span>
                    </div>
                    <div className="h-2.5 bg-[#1e293b] border border-black mt-1">
                      <div
                        className="h-full bg-[#22c55e] transition-all duration-200"
                        style={{ width: `${(playerLp / lpMode) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Center Turn Badge */}
                  <div className="text-center">
                    <div className="font-pixel text-[10px] text-[#e8b931]">TURN 01 · MP1</div>
                    <div className="font-pixel text-[9px] text-sky-300 mt-0.5">
                      {oppLp === 0 ? 'VICTORY!' : 'DUEL READY'}
                    </div>
                  </div>

                  {/* Opponent LP */}
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-pixel text-white">
                      <span className="text-[#fca5a5] font-mono-num">LP {oppLp}</span>
                      <span className="truncate">{opp.name.split(' ')[0]}</span>
                    </div>
                    <div className="h-2.5 bg-[#1e293b] border border-black mt-1">
                      <div
                        className="h-full bg-[#ef4444] transition-all duration-200 ml-auto"
                        style={{ width: `${(oppLp / lpMode) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Sliding Duelist Sprites */}
                <div className="relative z-10 flex-1 flex items-center justify-around px-4 py-4">
                  <div className="animate-duel-left flex flex-col items-center">
                    <DuelSpriteCanvas appearance={playerAppearance} pose={playerPose} scale={3} />
                    <div className="mt-1 px-2.5 py-0.5 bg-[#c9232c] border border-black font-pixel text-[10px] text-white">
                      {playerName}
                    </div>
                  </div>

                  {/* Classic Bold Pixel VS Emblem */}
                  <div className="font-pixel text-3xl sm:text-5xl font-bold text-[#e8b931] drop-shadow-[0_4px_0_#000] select-none">
                    VS
                  </div>

                  <div className="animate-duel-right relative flex flex-col items-center">
                    <div className="scale-x-[-1]">
                      <DuelSpriteCanvas appearance={opp.appearance} pose={oppPose} scale={3} />
                    </div>
                    {slashFx && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-36 h-3 bg-[#fff0a8] border-2 border-[#ef4444] animate-gba-slash shadow-[0_0_12px_#facc15]" />
                      </div>
                    )}
                    <div className="mt-1 px-2.5 py-0.5 bg-[#1f56b8] border border-black font-pixel text-[10px] text-white">
                      {opp.name}
                    </div>
                  </div>
                </div>

                {/* Victory / Defeat Retro Overlay Strip */}
                {oppLp === 0 && (
                  <div className="relative z-20 bg-[#e8b931] border-t-2 border-black py-1.5 text-center font-pixel text-xs text-[#0b1326]">
                    ★ DUELIST VICTORY — +5 REPUTATION (PREVIEW) ★
                  </div>
                )}

                {flashFx && (
                  <div className="absolute inset-0 z-30 bg-white pointer-events-none animate-gba-flash" />
                )}
              </div>

              {/* Interactive Controls Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="gba-inset p-3">
                  <div className="font-pixel text-[10px] text-[#1b3b66] mb-2">
                    SELECT GX OPPONENT
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {OPPONENTS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => {
                          audio.cursor();
                          setOppId(o.id);
                          setPlayerPose('stance');
                          setOppPose('stance');
                          setIntroKey((k) => k + 1);
                        }}
                        className={`flex items-center gap-1.5 p-1.5 border text-left text-[11px] font-bold ${
                          oppId === o.id
                            ? 'bg-[#26568f] text-white border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        <PortraitCanvas appearance={o.appearance} size={24} className="shrink-0 border border-black" />
                        <span className="truncate">{o.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gba-inset p-3 space-y-2.5">
                  <div className="font-pixel text-[10px] text-[#1b3b66]">
                    TEST ANIMATIONS &amp; BATTLE FX
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={replayIntro}
                      className="gba-btn gba-btn-gold flex items-center gap-1 px-3 py-1.5 font-pixel text-[10px]"
                    >
                      <RotateCw className="w-3 h-3" />
                      REPLAY INTRO
                    </button>
                    <button
                      onClick={triggerAttackFx}
                      className="gba-btn gba-btn-red flex items-center gap-1 px-3 py-1.5 font-pixel text-[10px]"
                    >
                      <Swords className="w-3 h-3" />
                      ATTACK FX (-1500)
                    </button>
                    <button
                      onClick={() => setLpMode((m) => (m === 4000 ? 8000 : 4000))}
                      className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[10px]"
                    >
                      {lpMode} LP
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#4b5a75]">Pose:</span>
                    {(['stance', 'idle', 'victory', 'defeat'] as BattlePose[]).map((ps) => (
                      <button
                        key={ps}
                        onClick={() => {
                          audio.cursor();
                          setPlayerPose(ps);
                        }}
                        className={`px-2 py-1 text-[10px] font-bold capitalize border ${
                          playerPose === ps
                            ? 'bg-[#26568f] text-white border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {ps}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* AUTHENTIC CARD VIEWER */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5 flex flex-col items-center gap-3">
                <div className="relative gba-tech-stage p-5 w-full flex items-center justify-center min-h-[320px]">
                  <PixelCard
                    card={card}
                    size="lg"
                    faceDown={faceDown}
                    onClick={faceDown ? triggerSummonFx : undefined}
                  />

                  {flashFx && (
                    <div className="absolute inset-0 bg-white pointer-events-none animate-gba-flash" />
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setFaceDown((f) => !f);
                    }}
                    className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[10px]"
                  >
                    {faceDown ? 'FLIP FACE-UP' : 'SET FACE-DOWN'}
                  </button>
                  <button
                    onClick={triggerSummonFx}
                    className="gba-btn gba-btn-gold flex items-center gap-1 px-3 py-1.5 font-pixel text-[10px]"
                  >
                    <Sparkles className="w-3 h-3" />
                    SUMMON FX
                  </button>
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div className="gba-inset p-4">
                  <div className="text-xs font-bold text-[#26568f]">
                    {card.frame === 'link'
                      ? `LINK-${card.linkRating ?? 1}`
                      : card.frame === 'xyz'
                        ? `RANK ${card.rank ?? card.level ?? 0}`
                        : `LEVEL ${card.level ?? 0}`}{' '}
                    · {card.divineAttribute ? 'DIVINE' : card.attribute} · [{card.monsterType} /{' '}
                    {card.frame.toUpperCase()}]
                  </div>
                  <h3 className="font-pixel text-lg text-[#142342] mt-1">{card.name}</h3>
                  <p className="text-sm text-[#182238] mt-2 leading-relaxed">{card.text}</p>
                  <div className="mt-3 pt-2 border-t border-[#c4ba99] flex items-center gap-5 font-mono-num text-sm font-bold text-[#142342]">
                    <span>ATK / {card.atk ?? 0}</span>
                    <span>{card.frame === 'link' ? `LINK / ${card.linkRating ?? 1}` : `DEF / ${card.def ?? 0}`}</span>
                    <span className="ml-auto text-xs text-[#4b5a75]">#{card.passcode}</span>
                  </div>
                </div>

                <div>
                  <div className="font-pixel text-[10px] text-[#4b5a75] mb-2">
                    FEATURED GX ARCHIVE CARDS
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {showcaseCards.map((c, idx) => (
                      <button
                        key={c.passcode}
                        onClick={() => {
                          audio.cursor();
                          setCardIdx(idx);
                          setFaceDown(false);
                        }}
                        className={`p-2.5 text-left border-2 transition-colors ${
                          cardIdx === idx
                            ? 'bg-[#26568f] text-white border-[#142342]'
                            : 'bg-[#ebe4cb] text-[#142342] border-[#96a4bd] hover:border-[#26568f]'
                        }`}
                      >
                        <div className="font-bold text-xs truncate">{c.name}</div>
                        <div
                          className={`font-mono-num text-[10px] mt-0.5 ${
                            cardIdx === idx ? 'text-[#fff0a8]' : 'text-[#4b5a75]'
                          }`}
                        >
                          LV{c.level ?? '?'} · ATK {c.atk ?? 0}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
