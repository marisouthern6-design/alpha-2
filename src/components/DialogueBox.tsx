import { useEffect, useMemo, useState } from 'react';
import { FastForward, Heart, Sparkles } from 'lucide-react';
import type {
  DialogueChoice,
  DialogueNode,
  RoleTag,
  SaveData,
  TextSpeed,
} from '../types/game';
import { getNpcAppearance } from '../data/npcs';
import { evaluateCondition, interpolateText } from '../systems/dialogueSystem';
import { getNpcAffinityTier, getNpcBond, NPC_SOCIAL_BY_ID } from '../systems/socialSystem';
import { PortraitCanvas, TachieCanvas } from './PixelCanvas';
import { audio } from '../audio/sfx';

interface DialogueBoxProps {
  node: DialogueNode;
  save: SaveData;
  npcId?: string;
  textSpeed: TextSpeed;
  autoSkipCutscenes?: boolean;
  onAdvance: (nextId: string | null | undefined, choice?: DialogueChoice) => void;
  onSkipCutscene?: () => void;
  onOpenCardShowcase?: () => void;
  onQuickSocial?: (npcId: string) => void;
}

const ROLE_COLORS: Record<RoleTag, string> = {
  slifer: 'bg-[#c9232c] text-white border-[#142342]',
  ra: 'bg-[#e0a622] text-[#0b1326] border-[#142342]',
  obelisk: 'bg-[#1f56b8] text-white border-[#142342]',
  faculty: 'bg-[#26568f] text-[#fff0a8] border-[#142342]',
  staff: 'bg-[#334155] text-white border-[#142342]',
  applicant: 'bg-[#475569] text-white border-[#142342]',
  system: 'bg-[#1b3b66] text-[#fff0a8] border-[#142342]',
};

const SPEAKER_PITCH: Record<string, number> = {
  jaden: 470,
  syrus: 560,
  alexis: 610,
  dorothy: 590,
  chazz: 380,
  zane: 310,
  crowler: 530,
  chumley: 320,
  kaito: 360,
  officer: 340,
  banner: 440,
  sheppard: 290,
  fontaine: 580,
  sartyr: 410,
  bastion: 420,
};

export function DialogueBox({
  node,
  save,
  npcId,
  textSpeed,
  autoSkipCutscenes,
  onAdvance,
  onSkipCutscene,
  onOpenCardShowcase,
  onQuickSocial,
}: DialogueBoxProps) {
  const socialNpcId = npcId ?? node.portraitId;
  const fullText = useMemo(() => interpolateText(node.text, save), [node.text, save]);
  const visibleChoices = useMemo(
    () => (node.choices ?? []).filter((c) => evaluateCondition(c.condition, save)),
    [node.choices, save]
  );

  const [charCount, setCharCount] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const done = charCount >= fullText.length;

  useEffect(() => {
    setCharCount(autoSkipCutscenes ? fullText.length : 0);
    setSelectedIdx(0);
  }, [node.id, fullText, autoSkipCutscenes]);

  useEffect(() => {
    if (
      !autoSkipCutscenes ||
      visibleChoices.length > 0 ||
      node.openShowcaseOpponent ||
      !node.nextId
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      onAdvance(node.nextId);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [autoSkipCutscenes, visibleChoices.length, node.openShowcaseOpponent, node.nextId, onAdvance]);

  useEffect(() => {
    if (done) return;
    const ms = textSpeed === 'fast' ? 11 : textSpeed === 'slow' ? 38 : 20;
    const timer = window.setTimeout(() => {
      const next = charCount + 1;
      setCharCount(next);
      const ch = fullText[next - 1];
      if (ch && ch !== ' ' && next % 2 === 0) {
        audio.blip(SPEAKER_PITCH[node.portraitId ?? ''] ?? 430);
      }
    }, ms);
    return () => window.clearTimeout(timer);
  }, [charCount, done, fullText, node.portraitId, textSpeed]);

  const triggerNext = () => {
    if (!done) {
      setCharCount(fullText.length);
      return;
    }
    if (visibleChoices.length > 0) {
      const chosen = visibleChoices[selectedIdx] ?? visibleChoices[0];
      audio.confirm();
      onAdvance(chosen.nextId, chosen);
    } else {
      audio.cursor();
      onAdvance(node.nextId);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === ' ' ||
        e.key === 'Enter' ||
        e.key === 'e' ||
        e.key === 'E' ||
        e.key === 'z' ||
        e.key === 'Z'
      ) {
        e.preventDefault();
        triggerNext();
      } else if (done && visibleChoices.length > 0) {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          audio.cursor();
          setSelectedIdx((i) => (i - 1 + visibleChoices.length) % visibleChoices.length);
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          audio.cursor();
          setSelectedIdx((i) => (i + 1) % visibleChoices.length);
        } else if (e.key >= '1' && e.key <= String(visibleChoices.length)) {
          e.preventDefault();
          const idx = Number(e.key) - 1;
          audio.confirm();
          onAdvance(visibleChoices[idx].nextId, visibleChoices[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const portraitAppearance =
    node.portraitId && node.portraitId !== 'none'
      ? node.portraitId === 'player'
        ? save.player.appearance
        : getNpcAppearance(node.portraitId)
      : undefined;

  const activeExpression = node.expression ?? 'neutral';
  const cutInLabel =
    node.cutIn ??
    (node.openShowcaseOpponent && portraitAppearance ? `${node.speaker.toUpperCase()} · DUEL CUT-IN!` : undefined);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-5 flex flex-col items-center pointer-events-none">
      {/* Dramatic Anime Cut-In Banner for climax challenges & special moments */}
      {cutInLabel && portraitAppearance && (
        <div className="fixed inset-x-0 top-1/3 -translate-y-1/2 z-50 pointer-events-none flex justify-center px-3">
          <div className="animate-cutin-slice relative w-full max-w-3xl overflow-hidden border-y-4 border-x-3 border-[#facc15] bg-[#0a1838]/95 shadow-[0_10px_0_rgba(0,0,0,0.65)]">
            <div className="gba-speedlines absolute inset-0 opacity-50" aria-hidden="true" />
            <div className="relative z-10 flex items-center gap-4 px-4 sm:px-6 py-2">
              <div className="w-20 h-14 sm:w-28 sm:h-16 overflow-hidden border-2 border-[#fff0a8] bg-[#142342] shrink-0 flex items-center justify-center">
                <PortraitCanvas
                  appearance={portraitAppearance}
                  expression={activeExpression === 'neutral' ? 'determined' : activeExpression}
                  size={112}
                  rigged
                  speaking={!done}
                  className="w-full h-auto -mt-2"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="inline-block bg-[#facc15] text-[#081226] font-pixel text-[8px] px-2 py-0.5 mb-1">
                  CUT-IN
                </div>
                <div className="font-pixel text-xs sm:text-base text-[#fff0a8] drop-shadow-[0_2px_0_#000] truncate">
                  {cutInLabel}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Pixel-art Rare Card showcase with direct launcher into full Card Viewer */}
      {node.showCardPreview && (
        <div className="mb-3 pointer-events-auto gba-frame p-3 flex flex-col items-center">
          <img
            src="/assets/aistudio/image_9132d915.png"
            alt="Dark Magician Girl pixel-art Yu-Gi-Oh card"
            referrerPolicy="no-referrer"
            className="w-36 sm:w-44 h-auto pixelated border-2 border-[#142342] shadow-[0_4px_0_rgba(0,0,0,0.35)]"
          />
          <span className="font-pixel text-[10px] text-[#1b3b66] mt-2">
            DARK MAGICIAN GIRL · EXHIBIT
          </span>
          {onOpenCardShowcase && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                audio.confirm();
                onOpenCardShowcase();
              }}
              className="mt-2 gba-btn gba-btn-gold flex items-center gap-1 px-3 py-1 font-pixel text-[9px]"
            >
              <Sparkles className="w-3 h-3" />
              INSPECT IN CARD VIEWER
            </button>
          )}
        </div>
      )}

      {/* Branching Choices floating above FireRed/GX Dialogue Frame */}
      {done && visibleChoices.length > 0 && (
        <div className="w-full max-w-3xl flex justify-end mb-2.5 pointer-events-auto">
          <div className="gba-frame p-2 w-full sm:w-auto sm:min-w-[320px] space-y-1">
            {visibleChoices.map((choice, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={choice.label}
                  onMouseEnter={() => {
                    if (selectedIdx !== idx) {
                      audio.cursor();
                      setSelectedIdx(idx);
                    }
                  }}
                  onClick={() => {
                    audio.confirm();
                    onAdvance(choice.nextId, choice);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 border transition-colors ${
                    active
                      ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                      : 'bg-[#f6f2e2] text-[#142342] border-transparent hover:bg-[#ebe4cb]'
                  }`}
                >
                  <span className="font-pixel text-[10px] w-3.5 shrink-0 text-[#e8b931]">
                    {active ? '▶' : ''}
                  </span>
                  <span>{choice.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Hybrid FireRed/Emerald × GX Dialogue Box + Standing Waist-Up Tachie */}
      <div
        onClick={triggerNext}
        className="w-full max-w-3xl pointer-events-auto cursor-pointer relative"
      >
        {/* Visual-Novel Waist-Up Character Sprite (Tachie) standing directly on screen */}
        {portraitAppearance && !node.showCardPreview && (
          <div
            key={`${node.id}-${activeExpression}`}
            className="hidden sm:flex items-end pointer-events-none absolute -top-[108px] left-3 z-0 select-none animate-expr-pop"
            aria-hidden="true"
          >
            <div className="relative drop-shadow-[0_4px_0_rgba(7,12,23,0.72)]">
              <TachieCanvas
                appearance={portraitAppearance}
                expression={activeExpression}
                scale={2.45}
                rigged
                speaking={!done}
              />
              {activeExpression !== 'neutral' && (
                <span
                  className={`absolute -top-1 -right-1 px-1.5 py-0.5 font-pixel text-[8px] border border-[#0b1326] shadow-[0_2px_0_#0b1326] ${
                    activeExpression === 'annoyed'
                      ? 'bg-[#ef4444] text-white'
                      : activeExpression === 'surprised'
                        ? 'bg-[#facc15] text-[#0b1326]'
                        : activeExpression === 'happy'
                          ? 'bg-[#22c55e] text-white'
                          : activeExpression === 'smug'
                            ? 'bg-[#a855f7] text-white'
                            : 'bg-[#38bdf8] text-[#081226]'
                  }`}
                >
                  {activeExpression === 'surprised'
                    ? '!'
                    : activeExpression === 'annoyed'
                      ? '💢'
                      : activeExpression === 'happy'
                        ? '♪'
                        : activeExpression === 'smug'
                          ? '★'
                          : '✦'}
                </span>
              )}
            </div>
          </div>
        )}

        {/* GX Dorm-Colored Speaker Nameplate with Rivet + Social Bond + Skip Cutscene */}
        <div className="relative z-10 flex items-end justify-between pr-1">
          <div
            className={`inline-flex items-center gap-2 font-pixel text-[11px] sm:text-xs font-bold px-3.5 py-1 border-3 border-b-0 translate-y-[3px] ml-2 sm:ml-32 shadow-[inset_0_2px_0_rgba(255,255,255,0.3)] ${ROLE_COLORS[node.speakerRole]}`}
          >
            <span className="gba-rivet" aria-hidden="true" />
            <span>{node.speaker}</span>
            {socialNpcId && NPC_SOCIAL_BY_ID[socialNpcId] && (() => {
              const bond = getNpcBond(save, socialNpcId);
              const tier = getNpcAffinityTier(bond);
              return (
                <span className="text-[8px] opacity-90 font-normal hidden sm:inline">
                  · {tier} ({bond.friendship})
                </span>
              );
            })()}
            {activeExpression !== 'neutral' && (
              <span className="text-[8px] opacity-85 uppercase tracking-wider hidden md:inline">
                [{activeExpression}]
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {onQuickSocial && socialNpcId && NPC_SOCIAL_BY_ID[socialNpcId] && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  audio.confirm();
                  onQuickSocial(socialNpcId);
                }}
                className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 translate-y-[1px] whitespace-nowrap"
                title="Open Gift & Social Bond Menu"
              >
                <Heart className="w-3 h-3 text-[#b91c1c]" />
                GIFT / BOND
              </button>
            )}
            {onSkipCutscene && node.nextId && visibleChoices.length === 0 && !node.openShowcaseOpponent && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  audio.confirm();
                  onSkipCutscene();
                }}
                className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 translate-y-[1px] whitespace-nowrap"
                title="Skip linear cutscene until next choice or duel"
              >
                <FastForward className="w-3 h-3 text-[#26568f]" />
                SKIP
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 gba-frame p-3.5 sm:p-4 flex items-start gap-3.5 sm:gap-4 min-h-[112px] sm:min-h-[126px]">
          {portraitAppearance && (
            <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 border-3 border-[#142342] bg-[#0e1e38] overflow-hidden shadow-[0_2px_0_#96a4bd]">
              <PortraitCanvas
                appearance={portraitAppearance}
                expression={activeExpression}
                size={96}
                rigged
                speaking={!done}
                className="w-full h-full"
              />
            </div>
          )}

          <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[80px] sm:min-h-[92px]">
            <p className="text-sm sm:text-base text-[#142342] leading-relaxed font-semibold">
              {fullText.slice(0, charCount)}
            </p>

            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-medium text-[#5b667d]">
                {!done
                  ? 'Click or press Space to skip'
                  : visibleChoices.length > 0
                    ? 'Choose a reply (↑/↓ + Enter)'
                    : 'Click or press Space to continue'}
              </span>
              {done && visibleChoices.length === 0 && (
                <span className="font-pixel text-sm text-[#c9232c] animate-rpg-bounce">
                  ▼
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
