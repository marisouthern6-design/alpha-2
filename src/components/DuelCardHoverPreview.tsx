import { useLayoutEffect, useRef, useState } from 'react';
import type { TcgCard } from '../data/tcgCards';
import { ATTR_COLOR } from '../engine/cardArtRenderer';
import { classifyCardFrame, getCardFrameBadgeLabel } from '../systems/cardFrameTheme';
import {
  ATTR_SHORT,
  AuthenticCardArtwork,
  formatCardStatValue,
  getCardRankOrLevelText,
  ST_SUBTYPE_ICON,
} from './PixelCard';
import { CardBackArtwork } from './CardBackArtwork';

export interface DuelHoverAnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface DuelCardHoverTarget {
  sourceId: string;
  card: TcgCard;
  zoneLabel: string;
  atkOverride?: number;
  defOverride?: number;
  hiddenOpponent?: boolean;
  faceDownOwn?: boolean;
  anchorRect: DuelHoverAnchorRect;
}

interface DuelCardHoverPreviewProps {
  target: DuelCardHoverTarget | null;
}

export function getElementAnchorRect(el: HTMLElement): DuelHoverAnchorRect {
  const r = el.getBoundingClientRect();
  return {
    left: r.left,
    top: r.top,
    right: r.right,
    bottom: r.bottom,
    width: r.width,
    height: r.height,
  };
}

export function DuelCardHoverPreview({ target }: DuelCardHoverPreviewProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number; ready: boolean }>({
    left: 16,
    top: 16,
    ready: false,
  });

  useLayoutEffect(() => {
    if (!target || !panelRef.current) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const margin = 12;
    const gap = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = panelRef.current.getBoundingClientRect();
    const width = rect.width || 300;
    const height = rect.height || 380;
    const { anchorRect } = target;
    const anchorCenterX = anchorRect.left + anchorRect.width / 2;
    const anchorCenterY = anchorRect.top + anchorRect.height / 2;

    let left: number;
    let top: number;

    const isBottomZone =
      target.sourceId.startsWith('hand_') ||
      target.sourceId.startsWith('pst_') ||
      target.sourceId === 'pfield' ||
      target.sourceId === 'pextra' ||
      target.sourceId === 'pgy' ||
      target.sourceId === 'pban';

    const isModalCard = target.sourceId.startsWith('zone_modal_');

    if (isModalCard) {
      const modalEl = document.querySelector('[data-zone-modal-body="true"]')?.parentElement;
      const modalRect = modalEl?.getBoundingClientRect();
      const canPlaceModalRight = modalRect && vw - margin - (modalRect.right + gap) >= width;
      const canPlaceModalLeft = modalRect && modalRect.left - gap - margin >= width;
      if (anchorCenterX < vw * 0.5 && canPlaceModalLeft) {
        left = modalRect.left - gap - width;
        top = vh / 2 - height / 2;
      } else if (canPlaceModalRight) {
        left = modalRect.right + gap;
        top = vh / 2 - height / 2;
      } else if (canPlaceModalLeft) {
        left = modalRect.left - gap - width;
        top = vh / 2 - height / 2;
      } else if (vw - margin - (anchorRect.right + gap) >= width) {
        left = anchorRect.right + gap;
        top = anchorCenterY - height / 2;
      } else {
        left = Math.max(margin, anchorRect.left - gap - width);
        top = anchorCenterY - height / 2;
      }
    } else if (isBottomZone) {
      left = anchorCenterX - width / 2;
      top = anchorRect.top - height - gap;
      if (top < margin) {
        if (anchorRect.right + gap + width <= vw - margin) {
          left = anchorRect.right + gap;
        } else if (anchorRect.left - gap - width >= margin) {
          left = anchorRect.left - gap - width;
        }
        top = Math.max(margin, vh - height - margin);
      }
    } else {
      const spaceRight = vw - margin - (anchorRect.right + gap);
      const spaceLeft = anchorRect.left - gap - margin;
      const preferLeft = anchorCenterX > vw * 0.58;
      if (preferLeft && spaceLeft >= width) {
        left = anchorRect.left - gap - width;
        top = anchorCenterY - height / 2;
      } else if (spaceRight >= width) {
        left = anchorRect.right + gap;
        top = anchorCenterY - height / 2;
      } else if (spaceLeft >= width) {
        left = anchorRect.left - gap - width;
        top = anchorCenterY - height / 2;
      } else {
        left = anchorCenterX - width / 2;
        top =
          anchorRect.bottom + gap + height <= vh - margin
            ? anchorRect.bottom + gap
            : anchorRect.top - gap - height;
      }
    }

    left = Math.max(margin, Math.min(vw - width - margin, left));
    top = Math.max(margin, Math.min(vh - height - margin, top));

    setCoords({ left, top, ready: true });
  }, [target]);

  if (!target) return null;

  const { card, zoneLabel, atkOverride, defOverride, hiddenOpponent, faceDownOwn } = target;

  if (hiddenOpponent) {
    return (
      <div
        ref={panelRef}
        data-testid="duel-card-hover-preview"
        role="region"
        aria-live="polite"
        aria-label="Face-down Opponent Card Preview"
        style={{
          left: `${coords.left}px`,
          top: `${coords.top}px`,
          opacity: coords.ready ? 1 : 0,
        }}
        className="fixed z-[80] pointer-events-none w-[264px] max-w-[calc(100vw-24px)] border-2 border-[#c27a3e] bg-[#140d07]/95 text-[#fef3c7] shadow-[0_10px_28px_rgba(0,0,0,0.85)] p-3 space-y-2"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#87491d] pb-1">
          <span className="font-pixel text-[8px] text-[#fde047] uppercase">{zoneLabel}</span>
          <span className="font-pixel text-[7.5px] px-1.5 py-0.5 bg-[#45210a] border border-[#c27a3e]">
            SET CARD
          </span>
        </div>
        <div className="flex justify-center py-1 bg-[#0b0603] border border-[#6e3b17]/60">
          <div className="w-[90px] aspect-[59/86] shadow-[0_4px_12px_rgba(0,0,0,0.85)]">
            <CardBackArtwork sheen />
          </div>
        </div>
        <div className="space-y-1">
          <div className="font-pixel text-[10px] text-[#fff0a8]">FACE-DOWN SET CARD</div>
          <p className="text-[11px] leading-snug text-[#fde68a]">
            Unrevealed opponent card. Its identity, artwork, stats, and effect remain hidden until flipped face-up or activated.
          </p>
        </div>
      </div>
    );
  }

  const theme = classifyCardFrame(card);
  const pal = theme.canvasPalette;
  const attrKey = card.divineAttribute ? 'DIVINE' : card.attribute;
  const attrBg = ATTR_COLOR[attrKey] ?? '#64748b';
  const attrLabel = ATTR_SHORT[attrKey] ?? attrKey;
  const stIcon = card.spellTrapKind ? ST_SUBTYPE_ICON[card.spellTrapKind] ?? '' : '';
  const atkStr = formatCardStatValue(card.atk, card.questionAtk, atkOverride);
  const defStr =
    theme.id === 'link' ? '—' : formatCardStatValue(card.def, card.questionDef, defOverride);
  const atkNum = atkOverride ?? card.atk ?? 0;
  const defNum = defOverride ?? card.def ?? 0;
  const atkBuffed = !card.questionAtk && card.atk !== undefined && atkNum > card.atk;
  const atkDebuffed = !card.questionAtk && card.atk !== undefined && atkNum < card.atk;
  const defBuffed = !card.questionDef && card.def !== undefined && defNum > card.def;
  const defDebuffed = !card.questionDef && card.def !== undefined && defNum < card.def;
  const starCount = theme.id === 'xyz' ? card.rank ?? card.level : card.level;

  const typeBanner =
    card.category === 'monster'
      ? `[${card.monsterType ?? 'Monster'} / ${getCardFrameBadgeLabel(card)}]`
      : `[${card.spellTrapKind ?? 'Normal'} ${pal.label} Card]`;

  return (
    <div
      ref={panelRef}
      data-testid="duel-card-hover-preview"
      data-card-passcode={card.passcode}
      data-card-frame={theme.id}
      role="region"
      aria-live="polite"
      aria-label={`Card Preview: ${card.name}`}
      style={{
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        opacity: coords.ready ? 1 : 0,
        background: theme.frameGradient,
        borderColor: theme.outerBorder,
      }}
      className="fixed z-[80] pointer-events-none w-[288px] sm:w-[312px] max-w-[calc(100vw-24px)] border-3 p-2 shadow-[0_12px_32px_rgba(0,0,0,0.88)] flex flex-col gap-1.5 overflow-hidden"
    >
      {theme.isPendulum && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%]"
          style={{
            background: 'linear-gradient(180deg, rgba(25,133,109,0.2) 0%, #1d8a71 18%, #12614e 100%)',
          }}
        />
      )}
      {theme.textureOverlay && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: theme.textureOverlay }}
        />
      )}

      {/* Top Zone Tag */}
      <div className="relative z-10 flex items-center justify-between gap-2 bg-[#0b152a]/90 border border-[#1e293b] px-2 py-0.5 text-[9px]">
        <span className="font-pixel text-[7.5px] text-[#fff0a8] uppercase truncate">
          {zoneLabel}
          {faceDownOwn ? ' · SET FACE-DOWN' : ''}
        </span>
        <span className="font-mono-num text-[9px] text-sky-300 shrink-0">#{card.passcode}</span>
      </div>

      {/* Card Name + Attribute Header */}
      <div
        style={{ backgroundColor: theme.titleBg, borderColor: theme.titleBorder }}
        className="relative z-10 border-2 px-2 py-1 flex items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
      >
        <span style={{ color: theme.titleText }} className="font-bold text-xs sm:text-[13px] leading-tight">
          {card.name}
        </span>
        <span
          style={{ backgroundColor: attrBg }}
          className="shrink-0 px-1.5 py-0.5 border border-black font-pixel text-[7.5px] text-white uppercase leading-none"
        >
          {attrLabel}
        </span>
      </div>

      {/* Level / Rank / Link Rating OR Spell/Trap Subtype */}
      <div
        style={{ color: theme.stripText }}
        className={`relative z-10 flex items-center justify-between gap-2 px-1 ${
          theme.starAlign === 'left' ? 'flex-row-reverse' : ''
        }`}
      >
        {card.category === 'monster' ? (
          <>
            <span className="font-mono-num text-[10px] font-bold">
              {getCardRankOrLevelText(card)}
            </span>
            {theme.id !== 'link' && starCount ? (
              <div className="flex items-center gap-[1.5px]">
                {Array.from({ length: Math.min(starCount, 12) }).map((_, i) => (
                  <span
                    key={i}
                    style={{
                      backgroundColor: theme.starBg,
                      borderColor: theme.starBorder,
                      color: theme.starColor,
                    }}
                    className="inline-flex items-center justify-center w-3 h-3 text-[8px] leading-none font-bold border"
                  >
                    ★
                  </span>
                ))}
              </div>
            ) : theme.id === 'link' && card.linkMarkers?.length ? (
              <span className="font-mono-num text-[9px] font-bold">
                {card.linkMarkers.join(' · ')}
              </span>
            ) : null}
          </>
        ) : (
          <div className="w-full flex items-center justify-end">
            <span className="text-[10px] font-bold uppercase text-[#111827] bg-white/55 px-1.5 py-[1px] border border-black/30">
              {stIcon ? `${stIcon} ` : ''}
              {card.spellTrapKind ?? 'Normal'} {card.category === 'spell' ? 'Spell' : 'Trap'}
            </span>
          </div>
        )}
      </div>

      {/* Authentic Artwork Window */}
      <div
        style={{
          borderColor: theme.artFrameBorder,
          outline: `1px solid ${theme.artFrameOuter}`,
        }}
        className="relative z-10 w-full h-[176px] border-2 bg-[#090f1d] overflow-hidden shadow-[inset_0_0_6px_rgba(0,0,0,0.75)]"
      >
        <AuthenticCardArtwork card={card} />
      </div>

      {theme.isPendulum && (
        <div
          style={{ backgroundColor: theme.pendulumBg, borderColor: theme.pendulumBorder }}
          className="relative z-10 border px-2 py-1 flex items-start gap-2 text-[10px] text-[#08241d]"
        >
          <span className="px-1 py-0.5 bg-[#1d4ed8] text-white font-mono-num font-bold leading-none border border-black/40 shrink-0">
            ◀ {card.pendulumScale ?? 1}
          </span>
          <span className="flex-1 leading-snug">{card.pendulumText ?? 'Pendulum Effect'}</span>
          <span className="px-1 py-0.5 bg-[#b91c1c] text-white font-mono-num font-bold leading-none border border-black/40 shrink-0">
            {card.pendulumScale ?? 1} ▶
          </span>
        </div>
      )}

      {/* Card Type, Full Effect Text, and ATK / DEF */}
      <div
        style={{
          backgroundColor: theme.textBoxBg,
          borderColor: theme.textBoxBorder,
          color: theme.textColor,
        }}
        className="relative z-10 border-2 p-2 space-y-1.5"
      >
        <div
          style={{ color: theme.subTextColor }}
          className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold"
        >
          <span>{typeBanner}</span>
          {card.archetype && card.archetype !== 'Generic' && (
            <span className="text-[9px] uppercase opacity-90">{card.archetype}</span>
          )}
        </div>

        <p className="text-[11px] leading-[1.35] whitespace-pre-line max-h-[145px] overflow-y-auto">
          {card.text}
        </p>

        {card.category === 'monster' && (
          <div className="border-t border-[#111827]/35 pt-1 flex items-center justify-end gap-3 font-mono-num text-xs font-bold">
            <span className={atkBuffed ? 'text-[#15803d]' : atkDebuffed ? 'text-[#dc2626]' : ''}>
              ATK / {atkStr}
              {!card.questionAtk && card.atk !== undefined && atkNum !== card.atk && (
                <span className="ml-1 text-[10px] opacity-80">(Base {card.atk})</span>
              )}
            </span>
            {theme.id === 'link' ? (
              <span>LINK / {card.linkRating ?? 1}</span>
            ) : (
              <span className={defBuffed ? 'text-[#15803d]' : defDebuffed ? 'text-[#dc2626]' : ''}>
                DEF / {defStr}
                {!card.questionDef && card.def !== undefined && defNum !== card.def && (
                  <span className="ml-1 text-[10px] opacity-80">(Base {card.def})</span>
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
