import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Image as ImageIcon, Layers, Lock, ShieldAlert, Sparkles, X } from 'lucide-react';
import type { SaveData } from '../types/game';
import type { TcgCard } from '../data/tcgCards';
import { getStarterHeirloom } from '../systems/saveSystem';
import { type DeckFormat, getCardBanlistTier } from '../systems/deckValidation';
import { getStartingCardPolicy } from '../systems/startingDeckPolicy';
import {
  classifyCardFrame,
  getCardFrameBadgeLabel,
  getFramePaletteMap,
} from '../systems/cardFrameTheme';
import {
  ATTR_COLOR,
  FRAME_PALETTE,
  getCardArtCanvas,
  getCardArtSgbMonoCanvas,
} from '../engine/cardArtRenderer';
import { CardBackArtwork } from './CardBackArtwork';

interface PixelCardProps {
  card: TcgCard;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  faceDown?: boolean;
  defense?: boolean;
  atkOverride?: number;
  defOverride?: number;
  selected?: boolean;
  highlight?: 'gold' | 'green' | 'red' | 'cyan' | 'none';
  sgbMono?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onMouseEnter?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PixelCardProps['size']>, string> = {
  xs: 'w-[54px] h-[78px]',
  sm: 'w-[74px] h-[108px]',
  md: 'w-[106px] h-[154px]',
  lg: 'w-[206px] h-[298px]',
};

export const ATTR_SHORT: Record<string, string> = {
  DARK: 'DARK',
  LIGHT: 'LIGHT',
  FIRE: 'FIRE',
  WATER: 'WATER',
  EARTH: 'EARTH',
  WIND: 'WIND',
  DIVINE: 'DIVINE',
  SPELL: 'SPELL',
  TRAP: 'TRAP',
};

export const ST_SUBTYPE_ICON: Record<string, string> = {
  Equip: '✦',
  'Quick-Play': '⚡',
  Continuous: '∞',
  Field: '◈',
  Counter: '↺',
  Ritual: '⌘',
  Normal: '',
};

const _framePalettes = getFramePaletteMap();
export const FRAME_GRADIENTS: Record<string, { frame: string; inner: string; textBg: string; headerText: string }> = {
  normal: {
    frame: classifyCardFrame({ category: 'monster', frame: 'normal' }).frameGradient,
    inner: _framePalettes.normal.inner,
    textBg: _framePalettes.normal.textBg,
    headerText: '#1a1204',
  },
  effect: {
    frame: classifyCardFrame({ category: 'monster', frame: 'effect' }).frameGradient,
    inner: _framePalettes.effect.inner,
    textBg: _framePalettes.effect.textBg,
    headerText: '#1b0902',
  },
  fusion: {
    frame: classifyCardFrame({ category: 'monster', frame: 'fusion' }).frameGradient,
    inner: _framePalettes.fusion.inner,
    textBg: _framePalettes.fusion.textBg,
    headerText: '#180624',
  },
  ritual: {
    frame: classifyCardFrame({ category: 'monster', frame: 'ritual' }).frameGradient,
    inner: _framePalettes.ritual.inner,
    textBg: _framePalettes.ritual.textBg,
    headerText: '#08142b',
  },
  synchro: {
    frame: classifyCardFrame({ category: 'monster', frame: 'synchro' }).frameGradient,
    inner: _framePalettes.synchro.inner,
    textBg: _framePalettes.synchro.textBg,
    headerText: '#0f172a',
  },
  xyz: {
    frame: classifyCardFrame({ category: 'monster', frame: 'xyz' }).frameGradient,
    inner: _framePalettes.xyz.inner,
    textBg: _framePalettes.xyz.textBg,
    headerText: '#fef9c3',
  },
  link: {
    frame: classifyCardFrame({ category: 'monster', frame: 'link' }).frameGradient,
    inner: _framePalettes.link.inner,
    textBg: _framePalettes.link.textBg,
    headerText: '#ffffff',
  },
  spell: {
    frame: classifyCardFrame({ category: 'spell', frame: 'spell' }).frameGradient,
    inner: _framePalettes.spell.inner,
    textBg: _framePalettes.spell.textBg,
    headerText: '#04241c',
  },
  trap: {
    frame: classifyCardFrame({ category: 'trap', frame: 'trap' }).frameGradient,
    inner: _framePalettes.trap.inner,
    textBg: _framePalettes.trap.textBg,
    headerText: '#260616',
  },
};

export function formatCardStatValue(
  baseValue: number | undefined,
  isQuestion: boolean | undefined,
  override?: number
): string {
  if (override !== undefined) {
    if (isQuestion && override === 0) return '?';
    return String(override);
  }
  if (isQuestion) return '?';
  return String(baseValue ?? 0);
}

export function getCardRankOrLevelText(card: TcgCard): string {
  if (card.category !== 'monster') {
    return `${card.spellTrapKind ?? 'Normal'} ${card.category === 'spell' ? 'Spell' : 'Trap'}`;
  }
  if (card.frame === 'link' && card.linkRating !== undefined) {
    return `LINK-${card.linkRating}`;
  }
  if (card.frame === 'xyz' && (card.rank ?? card.level) !== undefined) {
    return `Rank ${card.rank ?? card.level}`;
  }
  return `Level ${card.level ?? '?'}`;
}

function getArtworkCandidates(card: TcgCard, fullPreferred = false): string[] {
  const out: string[] = [];
  if (card.customArtUrl) out.push(card.customArtUrl);
  const numericId = Number(card.passcode);
  if (Number.isFinite(numericId) && numericId > 0) {
    if (fullPreferred) {
      out.push(
        `/api/card-art/${numericId}?full=1`,
        `https://images.ygoprodeck.com/images/cards/${numericId}.jpg`,
        `/api/card-art/${numericId}`,
        `https://images.ygoprodeck.com/images/cards_cropped/${numericId}.jpg`
      );
    } else {
      out.push(
        `/api/card-art/${numericId}`,
        `https://images.ygoprodeck.com/images/cards_cropped/${numericId}.jpg`,
        `/api/card-art/${numericId}?full=1`,
        `https://images.ygoprodeck.com/images/cards/${numericId}.jpg`
      );
    }
    if (Array.isArray(card.altArtPasscodes)) {
      for (const alt of card.altArtPasscodes) {
        const altNum = Number(alt);
        if (Number.isFinite(altNum) && altNum > 0) out.push(`/api/card-art/${altNum}`);
      }
    }
  }
  if (card.name) {
    out.push(`/api/card-art/by-name/${encodeURIComponent(card.name)}`);
  }
  return Array.from(new Set(out));
}

function CardCrestFallback({
  card,
  sgbMono = false,
}: {
  card: TcgCard;
  sgbMono?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!sgbMono) return;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const src = getCardArtSgbMonoCanvas(card.artMotif, card.attribute, card.frame, card.monsterType);
    ctx.drawImage(src, 0, 0, c.width, c.height);
  }, [card.artMotif, card.attribute, card.frame, card.monsterType, sgbMono]);

  if (sgbMono) {
    return (
      <canvas
        ref={ref}
        width={48}
        height={48}
        className="pixelated block w-full h-full object-cover"
      />
    );
  }

  const attrKey = card.divineAttribute ? 'DIVINE' : card.attribute;
  const attrBg = ATTR_COLOR[attrKey] ?? '#475569';
  return (
    <div
      data-missing-artwork="true"
      className="w-full h-full bg-[#091122] flex flex-col items-center justify-center p-1.5 text-center select-none border border-dashed border-[#475569]"
    >
      <div
        style={{ backgroundColor: attrBg }}
        className="px-1.5 py-0.5 border border-white/40 font-pixel text-[6px] text-white uppercase tracking-wide"
      >
        {attrKey}
      </div>
      <div className="mt-1 font-pixel text-[6.5px] text-[#fbbf24] leading-tight uppercase tracking-tight">
        NO OFFICIAL ARTWORK
      </div>
      <div className="mt-0.5 text-[7px] font-bold text-slate-400 leading-tight line-clamp-2 px-0.5">
        {card.category === 'monster' ? card.monsterType ?? 'Monster' : `${card.spellTrapKind ?? 'Normal'} ${card.category}`}
      </div>
    </div>
  );
}

export function AuthenticCardArtwork({
  card,
  sgbMono = false,
  fullCard = false,
  className = '',
}: {
  card: TcgCard;
  sgbMono?: boolean;
  fullCard?: boolean;
  className?: string;
}) {
  const candidates = useMemo(() => (sgbMono ? [] : getArtworkCandidates(card, fullCard)), [card, sgbMono, fullCard]);
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIdx(0);
    setLoaded(false);
  }, [card.passcode, card.name, fullCard, sgbMono]);

  if (sgbMono || idx >= candidates.length) {
    return <CardCrestFallback card={card} sgbMono={sgbMono} />;
  }

  const currentUrl = candidates[idx];

  return (
    <div className={`relative w-full h-full bg-[#090f1d] overflow-hidden ${className}`}>
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-[#13203d] via-[#1c2f57] to-[#0f182e] animate-pulse" />
      )}
      <img
        src={currentUrl}
        alt={card.name}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(false);
          setIdx((prev) => prev + 1);
        }}
        className={`w-full h-full ${fullCard ? 'object-contain bg-[#090f1d]' : 'object-cover object-center'} transition-opacity duration-150 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

export function PixelCard({
  card,
  size = 'sm',
  faceDown = false,
  defense = false,
  atkOverride,
  defOverride,
  selected = false,
  highlight = 'none',
  sgbMono = false,
  onClick,
  onDoubleClick,
  onMouseEnter,
  className = '',
}: PixelCardProps) {
  const ring =
    selected || highlight === 'gold'
      ? 'ring-2 ring-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.8)]'
      : highlight === 'green'
        ? 'ring-2 ring-[#4ade80] shadow-[0_0_10px_rgba(74,222,128,0.7)]'
        : highlight === 'red'
          ? 'ring-2 ring-[#f87171] shadow-[0_0_12px_rgba(248,113,113,0.8)]'
          : highlight === 'cyan'
            ? 'ring-2 ring-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.75)]'
            : '';

  const rotateCls = defense ? '-rotate-90 scale-[0.86]' : '';

  if (faceDown) {
    return (
      <div
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onMouseEnter={onMouseEnter}
        className={`relative select-none aspect-[59/86] overflow-hidden border border-[#251004] shadow-[0_2px_4px_rgba(0,0,0,0.75)] transition-transform duration-300 ease-out ${
          SIZE_CLASSES[size]
        } ${rotateCls} ${ring} ${onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''} ${className}`}
      >
        <CardBackArtwork sgbMono={sgbMono} sheen />
      </div>
    );
  }

  const theme = classifyCardFrame(card);
  const pal = FRAME_PALETTE[theme.id] ?? theme.canvasPalette;
  const atkStr = formatCardStatValue(card.atk, card.questionAtk, atkOverride);
  const defStr = theme.id === 'link' ? '—' : formatCardStatValue(card.def, card.questionDef, defOverride);
  const atkNum = atkOverride ?? card.atk ?? 0;
  const atkBuffed = !card.questionAtk && card.atk !== undefined && atkNum > card.atk;
  const atkDebuffed = !card.questionAtk && card.atk !== undefined && atkNum < card.atk;
  const attrKey = card.divineAttribute ? 'DIVINE' : card.attribute;
  const attrBg = ATTR_COLOR[attrKey] ?? '#64748b';
  const attrLabel = ATTR_SHORT[attrKey] ?? attrKey;
  const stIcon = card.spellTrapKind ? ST_SUBTYPE_ICON[card.spellTrapKind] ?? '' : '';
  const isFoil =
    card.rarity === 'Ultra Rare' || card.rarity === 'Secret Rare' || card.rarity === 'Super Rare';
  const starCount = theme.id === 'xyz' ? card.rank ?? card.level : card.level;

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onMouseEnter={onMouseEnter}
      data-card-frame={theme.id}
      data-card-pendulum={theme.isPendulum ? 'true' : undefined}
      style={{
        background: theme.frameGradient,
        borderColor: theme.outerBorder,
        boxShadow: theme.isDivine
          ? '0 2px 0 rgba(0,0,0,0.65), inset 0 0 0 1px rgba(250,204,21,0.75)'
          : `0 2px 0 rgba(0,0,0,0.65), inset 0 0 0 1px ${theme.innerBevel}`,
      }}
      className={`relative select-none border-2 p-[3px] flex flex-col justify-between overflow-hidden transition-transform duration-300 ease-out ${
        SIZE_CLASSES[size]
      } ${rotateCls} ${ring} ${onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''} ${className}`}
    >
      {/* Authentic Pendulum Lower Emerald Spell Split */}
      {theme.isPendulum && !sgbMono && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%]"
          style={{
            background: 'linear-gradient(180deg, rgba(25,133,109,0.22) 0%, #1d8a71 18%, #12614e 100%)',
          }}
        />
      )}

      {/* Frame surface grain / Synchro luster / Xyz cosmic / Link hex overlay */}
      {theme.textureOverlay && !sgbMono && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: theme.textureOverlay }}
        />
      )}

      {/* Subtle foil luster for Super/Ultra/Secret Rare cards */}
      {isFoil && !sgbMono && (
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            background:
              card.rarity === 'Secret Rare'
                ? 'repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 2px, transparent 2px, transparent 6px)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, transparent 45%, rgba(250,204,21,0.38) 100%)',
          }}
        />
      )}

      {/* Header Bar: Card Name + Attribute Emblem */}
      <div
        style={{
          backgroundColor: theme.titleBg,
          borderColor: theme.titleBorder,
        }}
        className="relative z-10 border px-1 py-[1px] flex items-center justify-between gap-0.5 min-h-[14px] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
      >
        <span
          style={{
            color:
              card.rarity === 'Secret Rare' && theme.id !== 'xyz' && theme.id !== 'link'
                ? '#7c2d12'
                : theme.titleText,
          }}
          className={`truncate font-bold leading-none ${
            size === 'lg'
              ? 'text-[10px]'
              : size === 'md'
                ? 'text-[7px]'
                : 'text-[6px]'
          }`}
        >
          {card.name}
        </span>
        <span
          style={{ backgroundColor: attrBg }}
          className={`shrink-0 border border-black/80 inline-flex items-center justify-center font-bold text-white leading-none shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] ${
            size === 'lg'
              ? 'px-1 h-3.5 text-[6.5px]'
              : size === 'md'
                ? 'w-3 h-3 text-[6px]'
                : size === 'sm'
                  ? 'w-2.5 h-2.5 text-[5.5px]'
                  : 'w-2 h-2 text-[0px]'
          }`}
          title={attrKey}
        >
          {size === 'xs' ? '' : attrLabel[0]}
        </span>
      </div>

      {/* Monster Level/Rank Stars or Link Rating OR Spell/Trap Subtype Strip */}
      {card.category === 'monster' && theme.id === 'link' && size !== 'xs' && (
        <div
          style={{ backgroundColor: theme.stripBg, color: theme.stripText }}
          className="relative z-10 flex justify-between items-center px-1 my-[1px]"
        >
          <span className="text-[6px] font-bold tracking-wider uppercase opacity-90">
            {size === 'lg' && card.linkMarkers?.length ? card.linkMarkers.join('·') : 'LINK'}
          </span>
          <span className="text-[7px] font-bold leading-none">
            LINK-{card.linkRating ?? 1}
          </span>
        </div>
      )}

      {card.category === 'monster' && theme.id !== 'link' && starCount && size !== 'xs' && (
        <div
          className={`relative z-10 flex items-center gap-[1px] px-0.5 my-[1px] ${
            theme.starAlign === 'left' ? 'justify-start' : 'justify-end'
          }`}
        >
          {Array.from({ length: Math.min(starCount, size === 'sm' ? 6 : 12) }).map((_, i) => (
            <span
              key={i}
              style={{
                backgroundColor: theme.starBg,
                borderColor: theme.starBorder,
                color: theme.starColor,
              }}
              className={`inline-flex items-center justify-center leading-none font-bold border ${
                size === 'lg'
                  ? 'w-[11px] h-[11px] text-[7px]'
                  : size === 'md'
                    ? 'w-[6.5px] h-[6.5px] text-[4.5px]'
                    : 'w-[5px] h-[5px] text-[0px]'
              }`}
            >
              {size === 'lg' || size === 'md' ? '★' : ''}
            </span>
          ))}
          {size === 'sm' && starCount > 6 && (
            <span
              style={{ color: theme.stripText }}
              className="text-[6px] font-bold leading-none ml-0.5"
            >
              +{starCount - 6}
            </span>
          )}
        </div>
      )}

      {card.category !== 'monster' && size === 'lg' && (
        <div className="relative z-10 flex justify-end items-center gap-1 px-1 my-[1px]">
          <span
            style={{ color: theme.stripText }}
            className="text-[8px] font-bold uppercase opacity-95"
          >
            [{card.category === 'spell' ? 'Spell Card' : 'Trap Card'}{' '}
            {stIcon ? `${stIcon} ${card.spellTrapKind}` : ''}]
          </span>
        </div>
      )}

      {/* Authentic Recessed Yu-Gi-Oh! High-Resolution Artwork Window */}
      <div
        style={{
          borderColor: theme.artFrameBorder,
          outline: `1px solid ${theme.artFrameOuter}`,
        }}
        className={`relative z-10 border-2 bg-[#090f1d] overflow-hidden mx-auto w-full shadow-[inset_0_0_5px_rgba(0,0,0,0.75)] ${
          size === 'lg'
            ? theme.isPendulum
              ? 'h-[126px]'
              : 'h-[154px]'
            : size === 'md'
              ? 'h-[78px]'
              : 'flex-1 min-h-0 my-[1px]'
        }`}
      >
        <AuthenticCardArtwork card={card} sgbMono={sgbMono} />
      </div>

      {/* Pendulum Scale + Effect Strip when card.isPendulum */}
      {theme.isPendulum && size === 'lg' && (
        <div
          style={{ backgroundColor: theme.pendulumBg, borderColor: theme.pendulumBorder }}
          className="relative z-10 border mt-0.5 px-1 py-0.5 flex items-center gap-1 text-[7.5px] text-[#08241d]"
        >
          <span className="px-1 py-0.5 bg-[#1d4ed8] text-white font-mono-num font-bold leading-none border border-black/40">
            ◀{card.pendulumScale ?? 1}
          </span>
          <span className="flex-1 truncate font-medium leading-tight">
            {card.pendulumText ?? 'Pendulum Scale Effect'}
          </span>
          <span className="px-1 py-0.5 bg-[#b91c1c] text-white font-mono-num font-bold leading-none border border-black/40">
            {card.pendulumScale ?? 1}▶
          </span>
        </div>
      )}

      {/* Effect Text & ATK / DEF Boxes */}
      {size === 'lg' && (
        <div
          style={{
            backgroundColor: theme.textBoxBg,
            borderColor: theme.textBoxBorder,
            color: theme.textColor,
          }}
          className="relative z-10 border p-1.5 text-[8.5px] leading-tight flex-1 mt-1 overflow-y-auto flex flex-col justify-between"
        >
          <div>
            <div
              style={{ color: theme.subTextColor }}
              className="font-bold text-[8px] uppercase mb-0.5"
            >
              {card.category === 'monster'
                ? `[${card.monsterType ?? 'Monster'} / ${getCardFrameBadgeLabel(card)}]`
                : `[${card.spellTrapKind ?? 'Normal'} ${pal.label}]`}
            </div>
            <p className="whitespace-pre-line">{card.text}</p>
          </div>
          {card.category === 'monster' && (
            <div className="border-t border-[#111827]/35 pt-0.5 mt-1 flex justify-end gap-2 font-mono-num font-bold text-[9px]">
              <span className={atkBuffed ? 'text-[#15803d]' : atkDebuffed ? 'text-[#dc2626]' : ''}>
                ATK/{atkStr}
              </span>
              <span>{theme.id === 'link' ? `LINK-${card.linkRating ?? 1}` : `DEF/${defStr}`}</span>
            </div>
          )}
        </div>
      )}

      {size === 'md' && (
        <div
          style={{
            backgroundColor: theme.textBoxBg,
            borderColor: theme.textBoxBorder,
            color: theme.textColor,
          }}
          className="relative z-10 border px-1 py-0.5 text-[6.5px] mt-0.5"
        >
          {card.category === 'monster' ? (
            <div className="flex justify-between font-mono-num font-bold text-[7.5px]">
              <span className={atkBuffed ? 'text-[#15803d]' : atkDebuffed ? 'text-[#dc2626]' : ''}>
                A:{atkStr}
              </span>
              <span>{theme.id === 'link' ? `L:${card.linkRating ?? 1}` : `D:${defStr}`}</span>
            </div>
          ) : (
            <div className="text-center font-bold uppercase tracking-tight truncate">
              {stIcon ? `${stIcon} ` : ''}{card.spellTrapKind} {pal.label}
            </div>
          )}
        </div>
      )}

      {(size === 'sm' || size === 'xs') && (
        <div
          style={{
            backgroundColor: card.category === 'monster' ? '#0b1324' : theme.textBoxBg,
            borderColor: theme.outerBorder,
          }}
          className="relative z-10 border px-[2px] py-[1px] font-mono-num font-bold leading-none text-center"
        >
          {card.category === 'monster' ? (
            <span
              className={`${size === 'xs' ? 'text-[6.5px]' : 'text-[7.5px]'} ${
                atkBuffed
                  ? 'text-[#4ade80]'
                  : atkDebuffed
                    ? 'text-[#f87171]'
                    : defense
                      ? 'text-[#38bdf8]'
                      : 'text-[#fef08a]'
              }`}
            >
              {defense && theme.id !== 'link' ? `DEF ${defStr}` : `ATK ${atkStr}`}
            </span>
          ) : (
            <span style={{ color: theme.textColor }} className="text-[6.5px] uppercase">
              {stIcon ? `${stIcon} ` : ''}{theme.shortLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function CardInspectModal({
  card,
  atkOverride,
  defOverride,
  save,
  format = 'casual',
  onClose,
}: {
  card: TcgCard;
  atkOverride?: number;
  defOverride?: number;
  save?: SaveData;
  format?: DeckFormat;
  onClose: () => void;
}) {
  const [viewMode, setViewMode] = useState<'frame' | 'full_card' | 'artwork'>('frame');
  const frameTheme = classifyCardFrame(card);
  const pal = frameTheme.canvasPalette;
  const atkStr = formatCardStatValue(card.atk, card.questionAtk, atkOverride);
  const defStr = frameTheme.id === 'link' ? '—' : formatCardStatValue(card.def, card.questionDef, defOverride);
  const atk = atkOverride ?? card.atk ?? 0;
  const def = defOverride ?? card.def ?? 0;
  const policy = getStartingCardPolicy(card, format);
  const banTier = getCardBanlistTier(card.passcode);
  const banLabel =
    banTier === 'forbidden'
      ? 'Forbidden (0x)'
      : banTier === 'limited'
        ? 'Limited (1x)'
        : banTier === 'semi_limited'
          ? 'Semi-Limited (2x)'
          : 'Unlimited (3x)';

  // Keep unused import check clean when cardArtRenderer helpers are referenced
  void getCardArtCanvas;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${card.name}`}
    >
      <div
        className="gba-frame max-w-3xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet shrink-0" aria-hidden="true" />
            <span className="font-pixel text-xs text-[#fff0a8] truncate">
              CARD DETAIL · {card.name}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('frame')}
              className={`gba-btn px-2 py-1 font-pixel text-[8px] flex items-center gap-1 ${
                viewMode === 'frame' ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              <Layers className="w-3 h-3" /> FRAME
            </button>
            <button
              type="button"
              onClick={() => setViewMode('artwork')}
              className={`gba-btn px-2 py-1 font-pixel text-[8px] flex items-center gap-1 ${
                viewMode === 'artwork' ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              <ImageIcon className="w-3 h-3" /> ART ZOOM
            </button>
            <button
              type="button"
              onClick={() => setViewMode('full_card')}
              className={`gba-btn px-2 py-1 font-pixel text-[8px] flex items-center gap-1 ${
                viewMode === 'full_card' ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
            >
              <Eye className="w-3 h-3" /> TCG PRINT
            </button>
            <button
              onClick={onClose}
              className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[9px] flex items-center gap-1 ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-[#ebe4cb] flex flex-col sm:flex-row gap-4 items-center sm:items-stretch flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <div className="shrink-0 flex flex-col items-center gap-2">
            {viewMode === 'frame' ? (
              <PixelCard
                card={card}
                size="lg"
                atkOverride={atkOverride}
                defOverride={defOverride}
              />
            ) : viewMode === 'artwork' ? (
              <div className="w-[240px] h-[240px] border-3 border-[#142342] bg-[#090f1d] shadow-md overflow-hidden">
                <AuthenticCardArtwork card={card} />
              </div>
            ) : (
              <div className="w-[210px] h-[304px] border-2 border-[#142342] bg-[#090f1d] shadow-md overflow-hidden">
                <AuthenticCardArtwork card={card} fullCard />
              </div>
            )}
            <span className="font-mono-num text-[10px] font-bold text-[#334155]">
              PASSCODE #{card.passcode} · {card.rarity.toUpperCase()}
            </span>
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
            <div className="bg-[#f7f3e3] border-2 border-[#142342] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cbbd94] pb-1.5">
                <h3 className="font-pixel text-sm text-[#142342]">{card.name}</h3>
                <span
                  style={{
                    backgroundColor:
                      ATTR_COLOR[card.divineAttribute ? 'DIVINE' : card.attribute] ?? '#475569',
                  }}
                  className="px-2 py-0.5 text-[10px] font-pixel text-white border border-black"
                >
                  {card.divineAttribute ? 'DIVINE' : card.attribute}
                </span>
              </div>

              <div className="text-xs font-bold text-[#26568f]">
                {card.category === 'monster'
                  ? `${getCardRankOrLevelText(card)} · ${card.monsterType ?? 'Monster'} / ${frameTheme.isPendulum ? `${pal.label} PENDULUM` : pal.label}`
                  : `${card.spellTrapKind ?? 'Normal'} ${pal.label} Card`}
                {card.archetype ? ` · Archetype: ${card.archetype}` : ''}
              </div>

              {frameTheme.isPendulum && (
                <div
                  style={{ backgroundColor: frameTheme.pendulumBg, borderColor: frameTheme.pendulumBorder }}
                  className="border p-2 text-xs text-[#08241d] space-y-1"
                >
                  <div className="font-pixel text-[9px] text-[#0f5f4d]">
                    PENDULUM SCALE {card.pendulumScale ?? 1}
                  </div>
                  <p className="leading-snug">{card.pendulumText ?? 'Pendulum Effect'}</p>
                </div>
              )}

              <p className="text-xs sm:text-sm text-[#182238] leading-relaxed whitespace-pre-line">
                {card.text}
              </p>

              {card.category === 'monster' && (
                <div className="pt-2 border-t border-[#cbbd94] flex flex-wrap items-center gap-4 font-mono-num text-sm font-bold text-[#142342]">
                  <span>
                    ATK / {atkStr}
                    {!card.questionAtk && card.atk !== undefined && atk !== card.atk && (
                      <span className={`ml-1 text-xs ${atk > card.atk ? 'text-[#15803d]' : 'text-[#dc2626]'}`}>
                        (Base {card.atk})
                      </span>
                    )}
                  </span>
                  {frameTheme.id === 'link' ? (
                    <span>LINK / {card.linkRating ?? 1}</span>
                  ) : (
                    <span>
                      DEF / {defStr}
                      {!card.questionDef && card.def !== undefined && def !== card.def && (
                        <span className={`ml-1 text-xs ${def > card.def ? 'text-[#15803d]' : 'text-[#dc2626]'}`}>
                          (Base {card.def})
                        </span>
                      )}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] bg-[#dfd6b7] border border-[#96a4bd] p-2">
              <div>
                <span className="text-[#4b5a75] block">ERA / SOURCE</span>
                <span className="font-bold">
                  {card.era ?? 'GX'} · {card.source ?? 'TCG'}
                </span>
              </div>
              <div>
                <span className="text-[#4b5a75] block">RETRO BANLIST</span>
                <span className="font-bold">{banLabel}</span>
              </div>
              <div>
                <span className="text-[#4b5a75] block">DUEL ENGINE</span>
                <span className="font-bold">
                  {card.effectImplemented ? 'Playable Effect' : 'Collection Entry'}
                </span>
              </div>
              {card.character && (
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-[#4b5a75] block">SIGNATURE DUELIST</span>
                  <span className="font-bold">{card.character}</span>
                </div>
              )}
            </div>

            <div
              className={`border-2 p-2.5 text-[11px] space-y-1 ${
                policy.classification === 'special_unlock'
                  ? 'bg-[#fef3c7] border-[#b45309] text-[#78350f]'
                  : policy.classification === 'banlist_restricted'
                    ? 'bg-[#fee2e2] border-[#b91c1c] text-[#7f1d1d]'
                    : 'bg-[#dcfce7] border-[#15803d] text-[#14532d]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-pixel text-[8.5px]">
                {policy.classification === 'special_unlock' ? (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                ) : policy.classification === 'banlist_restricted' ? (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{policy.label}</span>
              </div>
              {policy.unlockRequirement && (
                <p className="font-bold leading-snug">
                  Unlock Requirement: {policy.unlockRequirement}
                </p>
              )}
              <p className="leading-snug opacity-90">{policy.reason}</p>
            </div>

            {(() => {
              const heirloom = save
                ? save.starterHeirloom ?? getStarterHeirloom(save.starterDeckId)
                : undefined;
              const isHeirloom = Boolean(heirloom && heirloom.cardPasscode === card.passcode);
              const isFoilStamped = Boolean(save?.foilStampedCards?.includes(card.passcode));
              const historyEntries = save?.cardHistory?.[card.passcode] ?? [];
              if (!isHeirloom && !isFoilStamped && historyEntries.length === 0) return null;
              return (
                <div className="bg-[#f7f3e3] border-2 border-[#142342] p-2.5 space-y-1.5 text-[11px]">
                  <div className="font-pixel text-[8.5px] text-[#1b3b66]">
                    CAMPUS PROVENANCE &amp; SLEEVE TELL
                  </div>
                  {isFoilStamped && (
                    <div className="px-2 py-1 bg-[#fef08a] border border-[#b45309] font-pixel text-[8px] text-[#78350f]">
                      ★ PRISMATIC FOIL STAMPED · DOROTHY&apos;S COLLECTOR FINISH
                    </div>
                  )}
                  {isHeirloom && heirloom && (
                    <div className="bg-[#fef2f2] border border-[#991b1b] p-1.5 text-[#7f1d1d] font-medium leading-snug">
                      <strong>Hand-Me-Down Sleeve:</strong> {heirloom.sleeveNote}
                    </div>
                  )}
                  {historyEntries.slice(0, 3).map((entry, idx) => (
                    <div key={idx} className="text-[10.5px] text-[#334155] leading-snug">
                      • <strong>Day {entry.day}</strong> ({entry.weather}): {entry.note}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
