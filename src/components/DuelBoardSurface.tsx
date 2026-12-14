import { type ReactNode, useEffect, useRef } from 'react';
import {
  BOARD_THEME_MAP,
  type BoardConfig,
  GLOW_PALETTES,
  type ZoneStyleId,
} from '../data/duelBoards';
import { getCard } from '../data/tcgCards';
import {
  BOARD_PIXEL_H,
  BOARD_PIXEL_W,
  drawBoardParticlesFrame,
  getBoardBaseCanvas,
} from '../engine/boardRenderer';
import {
  FIELD_ENVIRONMENT_SPECS,
} from '../engine/solidVisionEnvironments';
import {
  resolveFieldEnvironmentId,
  type FieldEnvironmentId,
} from '../engine/solidVisionRegistry';

export type GuidanceState =
  | 'none'
  | 'legal_place'
  | 'tribute_target'
  | 'activatable'
  | 'special_summon'
  | 'attack_ready'
  | 'attack_target'
  | 'effect_active'
  | 'selected';

export type ZoneCategory =
  | 'monster'
  | 'spell_trap'
  | 'field'
  | 'deck'
  | 'extra'
  | 'graveyard'
  | 'banished';

export function DuelPlaymatBackdrop({
  config,
  className = '',
}: {
  config: BoardConfig;
  className?: string;
}) {
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const fxRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = baseRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H);
    const src = getBoardBaseCanvas(config);
    ctx.drawImage(src, 0, 0);
  }, [config]);

  useEffect(() => {
    const c = fxRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!config.animationsEnabled || !config.particlesEnabled || prefersReduced) {
      drawBoardParticlesFrame(ctx, c.width, c.height, config, 0);
      return;
    }

    let raf = 0;
    let tick = 0;
    let last = performance.now();

    const step = (now: number) => {
      if (now - last >= 75) {
        tick += 1;
        last = now;
        drawBoardParticlesFrame(ctx, c.width, c.height, config, tick);
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [config]);

  return (
    <div className={`pointer-events-none select-none overflow-hidden ${className}`}>
      <canvas
        ref={baseRef}
        width={BOARD_PIXEL_W}
        height={BOARD_PIXEL_H}
        className="w-full h-full object-fill pixelated block"
      />
      <canvas
        ref={fxRef}
        width={160}
        height={100}
        className="absolute inset-0 w-full h-full object-fill pixelated block"
      />
      {/* Measured contrast scrim so zone outlines & cards stay crisp on bright mats */}
      <div className="absolute inset-0 bg-black/20" />
    </div>
  );
}

const PORTAL_COLORS: Record<ZoneCategory, string> = {
  monster: '#f97316',
  spell_trap: '#22d3ee',
  field: '#22c55e',
  extra: '#c084fc',
  deck: '#fb923c',
  graveyard: '#94a3b8',
  banished: '#f8fafc',
};

const GUIDANCE_BADGE: Record<
  GuidanceState,
  { label: string; border: string; bg: string; badgeBg: string; text: string } | null
> = {
  none: null,
  selected: {
    label: 'SEL',
    border: '#facc15',
    bg: 'rgba(250,204,21,0.18)',
    badgeBg: '#eab308',
    text: '#111827',
  },
  legal_place: {
    label: 'OPEN',
    border: '#34d399',
    bg: 'rgba(16,185,129,0.22)',
    badgeBg: '#10b981',
    text: '#052e16',
  },
  tribute_target: {
    label: 'TRIB',
    border: '#fb923c',
    bg: 'rgba(249,115,22,0.24)',
    badgeBg: '#f97316',
    text: '#111827',
  },
  activatable: {
    label: 'ACT',
    border: '#38bdf8',
    bg: 'rgba(56,189,248,0.22)',
    badgeBg: '#0284c7',
    text: '#ffffff',
  },
  special_summon: {
    label: 'SS',
    border: '#e879f9',
    bg: 'rgba(232,121,249,0.22)',
    badgeBg: '#c026d3',
    text: '#ffffff',
  },
  attack_ready: {
    label: 'ATK',
    border: '#4ade80',
    bg: 'rgba(34,197,94,0.22)',
    badgeBg: '#16a34a',
    text: '#ffffff',
  },
  attack_target: {
    label: 'TGT',
    border: '#f87171',
    bg: 'rgba(239,68,68,0.26)',
    badgeBg: '#dc2626',
    text: '#ffffff',
  },
  effect_active: {
    label: 'EFF',
    border: '#facc15',
    bg: 'rgba(234,179,8,0.20)',
    badgeBg: '#ca8a04',
    text: '#111827',
  },
};

export function DuelZoneSlot({
  zoneCategory,
  boardConfig,
  guidance = 'none',
  emptyLabel,
  occupied = false,
  compact = false,
  sizePreset = 'default',
  onClick,
  title,
  children,
}: {
  zoneCategory: ZoneCategory;
  boardConfig: BoardConfig;
  guidance?: GuidanceState;
  emptyLabel?: string;
  occupied?: boolean;
  compact?: boolean;
  sizePreset?: 'default' | 'arena_opp' | 'arena_player';
  onClick?: () => void;
  title?: string;
  children?: ReactNode;
}) {
  const theme = BOARD_THEME_MAP[boardConfig.themeId] ?? BOARD_THEME_MAP.gx_duel_academy;
  const glow = GLOW_PALETTES[boardConfig.glowPalette] ?? GLOW_PALETTES.sky;
  const summonGlow = GLOW_PALETTES[boardConfig.summonGlowPalette ?? boardConfig.glowPalette] ?? glow;
  const gInfo = GUIDANCE_BADGE[guidance];

  const zoneStyle: ZoneStyleId =
    zoneCategory === 'monster'
      ? (boardConfig.monsterZoneStyle ?? boardConfig.zoneStyle)
      : zoneCategory === 'spell_trap'
        ? (boardConfig.spellTrapZoneStyle ?? boardConfig.zoneStyle)
        : zoneCategory === 'field'
          ? (boardConfig.fieldZoneStyle ?? boardConfig.zoneStyle)
          : zoneCategory === 'graveyard' || zoneCategory === 'banished'
            ? (boardConfig.gyBanishZoneStyle ?? boardConfig.zoneStyle)
            : (boardConfig.deckZoneStyle ?? boardConfig.zoneStyle);

  const outlineStyle = boardConfig.cardOutlineStyle ?? 'crisp_bevel';

  const useSummonGlow =
    guidance === 'special_summon' || guidance === 'activatable' || guidance === 'effect_active';
  const activeBorderCol = gInfo
    ? guidance === 'special_summon'
      ? summonGlow.primary
      : gInfo.border
    : outlineStyle === 'double_gold'
      ? '#e8b931'
      : outlineStyle === 'energy_frame'
        ? glow.primary
        : theme.palette.zoneBorder;

  const borderColor = activeBorderCol;
  const bgColor = gInfo ? gInfo.bg : theme.palette.zoneBg;
  const glowAlpha = Math.min(0.9, 0.45 * boardConfig.glowIntensity);
  const boxShadow = gInfo
    ? `0 0 ${Math.round(12 * boardConfig.glowIntensity)}px ${
        useSummonGlow ? summonGlow.primary : gInfo.border
      }`
    : `0 0 ${Math.round(7 * boardConfig.glowIntensity)}px ${glow.softRgba.replace(
        '0.42',
        glowAlpha.toFixed(2)
      )}`;

  const portalCol = PORTAL_COLORS[zoneCategory];

  const sizeClass =
    sizePreset === 'arena_opp' || sizePreset === 'arena_player'
      ? 'w-[42px] h-[58px] sm:w-[58px] sm:h-[74px] md:w-[66px] md:h-[78px] xl:w-[74px] xl:h-[86px]'
      : 'w-[44px] h-[60px] sm:w-[58px] sm:h-[78px] md:w-[64px] md:h-[84px]';

  const hexClip =
    zoneStyle === 'hex_tech' || zoneStyle === 'cursed_prism'
      ? 'polygon(12% 0%, 88% 0%, 100% 10%, 100% 90%, 88% 100%, 12% 100%, 0% 90%, 0% 10%)'
      : undefined;

  const borderStyleClass =
    zoneStyle === 'stone_tablet' || outlineStyle === 'double_gold'
      ? 'border-double'
      : outlineStyle === 'dashed_holo'
        ? 'border-dashed'
        : 'border-solid';

  return (
    <div
      onClick={onClick}
      title={title}
      style={{
        borderColor,
        backgroundColor: bgColor,
        boxShadow,
        clipPath: hexClip,
      }}
      className={`relative ${sizeClass} border-2 flex items-center justify-center transition-transform duration-150 ${borderStyleClass} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      {/* Card Outline Inner Accent Frame */}
      {outlineStyle === 'rune_trim' && (
        <div
          style={{ borderColor: glow.secondary }}
          className="pointer-events-none absolute inset-[2px] border opacity-55"
        />
      )}
      {outlineStyle === 'energy_frame' && (
        <div
          style={{ boxShadow: `inset 0 0 6px ${glow.softRgba}` }}
          className="pointer-events-none absolute inset-0"
        />
      )}

      {/* Zone Style Inner Pixel Framing (never obscures occupied cards) */}
      {!occupied && zoneStyle === 'portal_rings' && (
        <div
          style={{
            borderColor: portalCol,
            boxShadow: `inset 0 0 8px ${portalCol}`,
          }}
          className="pointer-events-none absolute inset-1.5 rounded-full border-2 opacity-80"
        />
      )}

      {!occupied && zoneStyle === 'duel_disk_rail' && (
        <>
          <span style={{ backgroundColor: glow.primary }} className="pointer-events-none absolute top-0 left-0 w-2 h-0.5" />
          <span style={{ backgroundColor: glow.primary }} className="pointer-events-none absolute top-0 right-0 w-2 h-0.5" />
          <span style={{ backgroundColor: glow.primary }} className="pointer-events-none absolute bottom-0 left-0 w-2 h-0.5" />
          <span style={{ backgroundColor: glow.primary }} className="pointer-events-none absolute bottom-0 right-0 w-2 h-0.5" />
        </>
      )}

      {!occupied && zoneStyle === 'stone_tablet' && (
        <div className="pointer-events-none absolute inset-1.5 border border-[#d97706]/50" />
      )}

      {!occupied && zoneStyle === 'ki_aura_ring' && (
        <>
          <div
            style={{ borderColor: summonGlow.primary }}
            className="pointer-events-none absolute inset-1 border opacity-75"
          />
          <span style={{ backgroundColor: summonGlow.secondary }} className="pointer-events-none absolute top-1 left-1 w-1.5 h-1.5" />
          <span style={{ backgroundColor: summonGlow.secondary }} className="pointer-events-none absolute bottom-1 right-1 w-1.5 h-1.5" />
        </>
      )}

      {!occupied && zoneStyle === 'gothic_arch' && (
        <>
          <div className="pointer-events-none absolute inset-1 border-t-2 border-x border-[#fb7185]/70" />
          <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#fb7185]" />
        </>
      )}

      {!occupied && zoneStyle === 'scroll_seal' && (
        <>
          <span className="pointer-events-none absolute top-1 left-1 w-2 h-2 border-t-2 border-l-2 border-[#f97316]" />
          <span className="pointer-events-none absolute top-1 right-1 w-2 h-2 border-t-2 border-r-2 border-[#f97316]" />
          <span className="pointer-events-none absolute bottom-1 left-1 w-2 h-2 border-b-2 border-l-2 border-[#f97316]" />
          <span className="pointer-events-none absolute bottom-1 right-1 w-2 h-2 border-b-2 border-r-2 border-[#f97316]" />
        </>
      )}

      {!occupied && zoneStyle === 'nautical_frame' && (
        <>
          <span className="pointer-events-none absolute top-1 left-1 w-1 h-1 bg-[#facc15]" />
          <span className="pointer-events-none absolute top-1 right-1 w-1 h-1 bg-[#facc15]" />
          <span className="pointer-events-none absolute bottom-1 left-1 w-1 h-1 bg-[#facc15]" />
          <span className="pointer-events-none absolute bottom-1 right-1 w-1 h-1 bg-[#facc15]" />
        </>
      )}

      {!occupied && zoneStyle === 'cursed_prism' && (
        <div className="pointer-events-none absolute inset-1 border border-[#38bdf8]/60" />
      )}

      {/* Corner pixel projector brackets on unoccupied slots */}
      {!occupied && (
        <>
          <span style={{ backgroundColor: gInfo ? gInfo.border : glow.secondary }} className="pointer-events-none absolute top-[2px] left-[2px] w-[3px] h-[1px] opacity-65" />
          <span style={{ backgroundColor: gInfo ? gInfo.border : glow.secondary }} className="pointer-events-none absolute top-[2px] left-[2px] w-[1px] h-[3px] opacity-65" />
          <span style={{ backgroundColor: gInfo ? gInfo.border : glow.secondary }} className="pointer-events-none absolute bottom-[2px] right-[2px] w-[3px] h-[1px] opacity-65" />
          <span style={{ backgroundColor: gInfo ? gInfo.border : glow.secondary }} className="pointer-events-none absolute bottom-[2px] right-[2px] w-[1px] h-[3px] opacity-65" />
        </>
      )}

      {/* Intelligent Guidance Badge (never relies on hue alone) */}
      {gInfo && (
        <span
          style={{ backgroundColor: gInfo.badgeBg, color: gInfo.text }}
          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-1 py-[1px] font-pixel text-[6px] border border-[#0f172a] leading-none whitespace-nowrap"
        >
          {gInfo.label}
        </span>
      )}

      {children ?? (
        <span
          style={{ color: gInfo ? gInfo.border : theme.palette.textAccent }}
          className="relative z-10 font-pixel text-[7px] opacity-80 text-center px-0.5 leading-tight"
        >
          {emptyLabel ?? ''}
        </span>
      )}
    </div>
  );
}

export const HOLOGRAM_PALETTES: Record<
  import('../types/game').HologramStyleId,
  { name: string; primary: string; secondary: string; glowRgba: string; scanBg: string }
> = {
  solid_vision_cyan: {
    name: 'Solid Vision Cyan',
    primary: '#38bdf8',
    secondary: '#bae6fd',
    glowRgba: 'rgba(56, 189, 248, 0.45)',
    scanBg: 'rgba(12, 74, 110, 0.78)',
  },
  obelisk_gold: {
    name: 'Obelisk Gold',
    primary: '#facc15',
    secondary: '#fef08a',
    glowRgba: 'rgba(250, 204, 21, 0.48)',
    scanBg: 'rgba(113, 63, 18, 0.78)',
  },
  crimson_flare: {
    name: 'Crimson Flare',
    primary: '#fb7185',
    secondary: '#fecdd3',
    glowRgba: 'rgba(244, 63, 94, 0.48)',
    scanBg: 'rgba(136, 19, 55, 0.78)',
  },
  cyber_neon: {
    name: 'Cyber Neon',
    primary: '#22d3ee',
    secondary: '#a78bfa',
    glowRgba: 'rgba(34, 211, 238, 0.48)',
    scanBg: 'rgba(15, 23, 42, 0.84)',
  },
  millennium_prism: {
    name: 'Millennium Prism',
    primary: '#fbbf24',
    secondary: '#c084fc',
    glowRgba: 'rgba(251, 191, 36, 0.48)',
    scanBg: 'rgba(88, 28, 135, 0.78)',
  },
  shadow_obsidian: {
    name: 'Shadow Obsidian',
    primary: '#c084fc',
    secondary: '#f472b6',
    glowRgba: 'rgba(192, 132, 252, 0.48)',
    scanBg: 'rgba(30, 7, 56, 0.84)',
  },
};

export type HologramCardKind = 'monster' | 'spell' | 'trap' | 'field' | 'set_st';

export function SolidVisionHologram({
  cardName,
  passcode,
  atk,
  def,
  defense = false,
  isAttacking = false,
  kind = 'monster',
  styleId = 'solid_vision_cyan',
  opponentSide = false,
}: {
  cardName: string;
  passcode: string;
  atk?: number;
  def?: number;
  defense?: boolean;
  isAttacking?: boolean;
  kind?: HologramCardKind;
  styleId?: import('../types/game').HologramStyleId;
  opponentSide?: boolean;
}) {
  const pal = HOLOGRAM_PALETTES[styleId] ?? HOLOGRAM_PALETTES.solid_vision_cyan;
  const num = Number(passcode);
  const thumbUrl =
    kind === 'set_st'
      ? undefined
      : Number.isFinite(num) && num > 0
        ? `/api/card-art/${num}`
        : cardName
          ? `/api/card-art/by-name/${encodeURIComponent(cardName)}`
          : undefined;

  // Kind-tinted Solid Vision border & badge accents while respecting player's hologram palette
  const kindMeta =
    kind === 'spell'
      ? { border: '#34d399', bg: 'rgba(6, 78, 59, 0.82)', glow: 'rgba(52, 211, 153, 0.5)', tag: 'SPELL' }
      : kind === 'trap'
        ? { border: '#f472b6', bg: 'rgba(112, 26, 117, 0.82)', glow: 'rgba(244, 114, 182, 0.5)', tag: 'TRAP' }
        : kind === 'field'
          ? { border: '#facc15', bg: 'rgba(12, 74, 110, 0.86)', glow: 'rgba(250, 204, 21, 0.55)', tag: 'FIELD' }
          : kind === 'set_st'
            ? { border: pal.primary, bg: 'rgba(15, 23, 42, 0.72)', glow: pal.glowRgba, tag: 'SET' }
            : { border: pal.primary, bg: pal.scanBg, glow: pal.glowRgba, tag: '' };

  if (kind === 'set_st') {
    return (
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 flex flex-col items-center ${
          opponentSide ? '-bottom-6' : '-top-6'
        }`}
      >
        <div
          style={{
            borderColor: kindMeta.border,
            backgroundColor: kindMeta.bg,
            boxShadow: `0 0 6px ${kindMeta.glow}`,
          }}
          className="relative border px-1.5 py-[2px] flex items-center gap-1 whitespace-nowrap"
        >
          <span
            style={{ backgroundColor: pal.secondary }}
            className="w-1 h-1 shrink-0"
          />
          <span style={{ color: pal.secondary }} className="font-pixel text-[5px] tracking-wider">
            LOCKED
          </span>
        </div>
        <div style={{ backgroundColor: kindMeta.border }} className="w-1.5 h-[2px] opacity-80" />
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 flex flex-col items-center ${
        opponentSide
          ? kind === 'monster'
            ? '-bottom-7'
            : '-bottom-6'
          : kind === 'monster'
            ? '-top-8'
            : '-top-7'
      }`}
    >
      {/* Projected Solid Vision Hologram Card Crest */}
      <div
        style={{
          borderColor: kindMeta.border,
          backgroundColor: kindMeta.bg,
          boxShadow: `0 0 0 1px #060b16, 0 0 ${isAttacking ? 12 : 7}px ${kindMeta.glow}`,
        }}
        className={`relative border-2 px-1.5 py-0.5 flex items-center gap-1 min-w-[66px] max-w-[96px] transition-transform ${
          isAttacking ? 'scale-110' : 'scale-100'
        }`}
      >
        {/* Crisp Solid Vision Pixel Corner Ticks */}
        <span style={{ backgroundColor: kindMeta.border }} className="pointer-events-none absolute top-0 left-0 w-1 h-1" />
        <span style={{ backgroundColor: kindMeta.border }} className="pointer-events-none absolute top-0 right-0 w-1 h-1" />
        <span style={{ backgroundColor: kindMeta.border }} className="pointer-events-none absolute bottom-0 left-0 w-1 h-1" />
        <span style={{ backgroundColor: kindMeta.border }} className="pointer-events-none absolute bottom-0 right-0 w-1 h-1" />

        <div
          className="pointer-events-none absolute inset-0 opacity-28"
          style={{
            backgroundImage: `repeating-linear-gradient(0deg, ${pal.secondary} 0px, ${pal.secondary} 1px, transparent 1px, transparent 3px)`,
          }}
        />
        {thumbUrl && (
          <img
            src={thumbUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="relative z-10 w-5 h-5 object-cover border border-white/75 shrink-0 pixelated"
          />
        )}
        <div className="relative z-10 min-w-0 flex-1 leading-none">
          <div style={{ color: pal.secondary }} className="font-pixel text-[5.5px] truncate">
            {cardName}
          </div>
          {kind === 'monster' && atk !== undefined ? (
            <div className="font-mono-num text-[6.5px] font-bold text-white mt-0.5 whitespace-nowrap">
              {defense ? `D ${def ?? 0}` : `A ${atk}`}
            </div>
          ) : kindMeta.tag ? (
            <div
              style={{ color: kindMeta.border }}
              className="font-pixel text-[5px] mt-0.5 whitespace-nowrap"
            >
              {kindMeta.tag} HOLO
            </div>
          ) : null}
        </div>
      </div>

      {/* Stepped Pixel Emitter Beam */}
      <div className="flex flex-col items-center">
        <div style={{ backgroundColor: kindMeta.border }} className="w-3 h-[2px] opacity-85" />
        <div style={{ backgroundColor: pal.secondary }} className="w-1.5 h-[2px] opacity-90" />
        <div style={{ backgroundColor: kindMeta.border }} className="w-[2px] h-[2px] opacity-80" />
      </div>
    </div>
  );
}

/**
 * Arena-wide Solid Vision Environmental Dome rendered behind the Duel Zones
 * when a Field Spell (Skyscraper, Hero City, A Legendary Ocean, etc.) is active.
 */
export function FieldSpellArenaProjection({
  passcode,
  cardName,
  styleId = 'solid_vision_cyan',
}: {
  passcode: string;
  cardName: string;
  styleId?: import('../types/game').HologramStyleId;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pal = HOLOGRAM_PALETTES[styleId] ?? HOLOGRAM_PALETTES.solid_vision_cyan;

  const envId: FieldEnvironmentId = resolveFieldEnvironmentId(getCard(passcode));
  const spec = FIELD_ENVIRONMENT_SPECS[envId];
  const mode =
    envId === 'skyscraper_city' || envId === 'hero_city_twilight' || envId === 'dark_city_noir'
      ? ('skyscraper' as const)
      : envId === 'ocean_umi'
        ? ('ocean' as const)
        : envId === 'molten_volcano'
          ? ('volcano' as const)
          : ('arcane' as const);

  const theme = {
    mode,
    accent: spec ? `#${spec.accentColor.toString(16).padStart(6, '0')}` : pal.primary,
    sub: spec ? `#${spec.secondaryColor.toString(16).padStart(6, '0')}` : pal.secondary,
    tint:
      envId === 'ocean_umi'
        ? 'rgba(6, 56, 92, 0.28)'
        : envId === 'molten_volcano'
          ? 'rgba(69, 10, 10, 0.28)'
          : envId === 'neo_space_cosmos' || envId === 'shadow_sanctum'
            ? 'rgba(15, 10, 38, 0.28)'
            : 'rgba(15, 23, 42, 0.24)',
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const W = c.width;
    const H = c.height;
    let tick = 0;
    let raf = 0;
    let last = performance.now();

    const draw = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = theme.tint;
      ctx.fillRect(0, 0, W, H);

      if (theme.mode === 'skyscraper') {
        const heights = [48, 72, 60, 88, 54, 78, 64, 46];
        for (let i = 0; i < heights.length; i++) {
          const bx = i < 4 ? 6 + i * 18 : W - 76 + (i - 4) * 18;
          const bh = heights[i];
          const by = H - bh - 12;
          ctx.fillStyle = 'rgba(14, 34, 76, 0.56)';
          ctx.fillRect(bx, by, 14, bh);
          ctx.fillStyle = theme.accent;
          ctx.fillRect(bx, by, 14, 1);
          if ((tick + i) % 4 < 2) {
            ctx.fillRect(bx + 6, by - 3, 2, 3);
          }
          for (let wy = by + 5; wy < H - 18; wy += 6) {
            ctx.fillStyle = (wy + i) % 12 === 0 ? theme.accent : theme.sub;
            ctx.fillRect(bx + 3, wy, 3, 3);
            ctx.fillRect(bx + 8, wy, 3, 3);
          }
        }
        ctx.fillStyle = theme.sub;
        ctx.fillRect(0, H - 14, W, 1);
      } else if (theme.mode === 'ocean') {
        const waveShift = (tick * 2) % 24;
        for (let wx = -24; wx < W; wx += 24) {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
          ctx.fillRect(wx + waveShift, H - 22, 14, 2);
          ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
          ctx.fillRect(wx + waveShift + 6, H - 14, 12, 2);
        }
        for (let b = 0; b < 14; b++) {
          const bx = (b * 29 + 11) % W;
          const by = H - 10 - ((tick * 3 + b * 19) % (H - 30));
          ctx.fillStyle = b % 2 === 0 ? 'rgba(186, 230, 253, 0.5)' : 'rgba(34, 211, 238, 0.45)';
          ctx.fillRect(bx, by, 2, 2);
        }
      } else if (theme.mode === 'volcano') {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
        ctx.fillRect(0, H - 14, W, 14);
        for (let e = 0; e < 16; e++) {
          const ex = (e * 23 + tick) % W;
          const ey = H - 8 - ((tick * 4 + e * 17) % (H - 20));
          ctx.fillStyle = e % 2 === 0 ? '#facc15' : '#ef4444';
          ctx.fillRect(ex, ey, 2, 2);
        }
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (let gx = 0; gx < W; gx += 32) {
          ctx.fillRect(gx, 0, 1, H);
        }
        for (let gy = 0; gy < H; gy += 24) {
          ctx.fillRect(0, gy, W, 1);
        }
        for (let p = 0; p < 12; p++) {
          const px = (p * 37 + tick * 2) % W;
          const py = (p * 23 + tick) % H;
          ctx.fillStyle = theme.accent;
          ctx.fillRect(px, py, 2, 2);
        }
      }

      const scanY = (tick * 4) % H;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(0, scanY, W, 1);
    };

    draw();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const step = (now: number) => {
      if (now - last >= 160) {
        tick += 1;
        last = now;
        draw();
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [passcode, cardName, theme.mode, theme.accent, theme.sub, theme.tint]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <canvas
        ref={canvasRef}
        width={320}
        height={180}
        className="w-full h-full object-cover pixelated block"
      />
      <div
        style={{ borderColor: theme.accent, backgroundColor: 'rgba(6, 13, 28, 0.84)' }}
        className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 border font-pixel text-[7px] text-[#fef08a] tracking-wider flex items-center gap-1.5 whitespace-nowrap"
      >
        <span style={{ backgroundColor: theme.accent }} className="w-1.5 h-1.5 shrink-0" />
        <span>SOLID VISION FIELD: {cardName.toUpperCase()}</span>
      </div>
    </div>
  );
}

export function ChampionshipVenueBackdrop({
  venueId,
  venueName,
}: {
  venueId: import('../types/game').ArenaVenueId;
  venueName?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const palette: Record<
    import('../types/game').ArenaVenueId,
    { trim: string; beam: string; rim: string; bannerBg: string; crowdA: string; crowdB: string; label: string }
  > = {
    academy_stadium: {
      trim: '#38bdf8',
      beam: 'rgba(186, 230, 253, 0.16)',
      rim: '#1d4ed8',
      bannerBg: '#0c2348',
      crowdA: '#ef4444',
      crowdB: '#facc15',
      label: 'DUEL ACADEMY MAIN STADIUM',
    },
    kaiba_dome: {
      trim: '#60a5fa',
      beam: 'rgba(147, 197, 253, 0.20)',
      rim: '#0284c7',
      bannerBg: '#071c3a',
      crowdA: '#bae6fd',
      crowdB: '#38bdf8',
      label: 'KAIBACORP SOLID VISION DOME',
    },
    island_colosseum: {
      trim: '#facc15',
      beam: 'rgba(253, 224, 71, 0.16)',
      rim: '#b45309',
      bannerBg: '#3b1d07',
      crowdA: '#f97316',
      crowdB: '#fde047',
      label: 'DUELIST KINGDOM GRAND COLOSSEUM',
    },
    shadow_arena: {
      trim: '#c084fc',
      beam: 'rgba(192, 132, 252, 0.16)',
      rim: '#7e22ce',
      bannerBg: '#1c0633',
      crowdA: '#a855f7',
      crowdB: '#f472b6',
      label: 'TWILIGHT SHADOW ARENA',
    },
    world_summit_hall: {
      trim: '#fb7185',
      beam: 'rgba(253, 186, 116, 0.18)',
      rim: '#e11d48',
      bannerBg: '#2e0b1a',
      crowdA: '#facc15',
      crowdB: '#38bdf8',
      label: 'WORLD CHAMPIONSHIP SUMMIT HALL',
    },
  };
  const v = palette[venueId] ?? palette.academy_stadium;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const W = c.width;
    const H = c.height;
    let tick = 0;
    let raf = 0;
    let last = performance.now();

    const draw = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      // Upper stadium ceiling truss & stepped pixel light rigs
      ctx.fillStyle = 'rgba(6, 11, 24, 0.62)';
      ctx.fillRect(0, 0, W, 24);
      ctx.fillStyle = v.rim;
      ctx.fillRect(0, 23, W, 2);

      // Bleacher crowd tiers along left/right flanks & upper gallery
      for (let tier = 0; tier < 3; tier++) {
        const ty = 10 + tier * 4;
        ctx.fillStyle = tier % 2 === 0 ? 'rgba(12, 22, 46, 0.68)' : 'rgba(18, 32, 64, 0.68)';
        ctx.fillRect(0, ty, W, 3);
        for (let sx = 6 + tier * 3; sx < W - 6; sx += 9) {
          const idx = (sx + tier * 7) % 5;
          ctx.fillStyle =
            idx === 0 ? v.crowdA : idx === 2 ? v.crowdB : idx === 4 ? '#f8fafc' : '#64748b';
          const bob = ((tick + sx + tier) % 16 === 0) ? -1 : 0;
          ctx.fillRect(sx, ty + bob, 2, 2);
        }
      }

      // Camera flash sparkles in pixel bleachers
      for (let f = 0; f < 5; f++) {
        const fx = ((tick * 37 + f * 67) % (W - 24)) + 12;
        const fy = 11 + ((f * 5 + tick) % 11);
        if ((tick + f * 3) % 7 === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(fx, fy, 2, 2);
          ctx.fillRect(fx - 1, fy, 1, 1);
          ctx.fillRect(fx + 2, fy, 1, 1);
        }
      }

      // Crisp stepped Solid Vision spotlight beams (no blur)
      const swayL = ((tick >> 2) % 4) - 1;
      const swayR = -swayL;
      ctx.fillStyle = v.beam;
      for (let sy = 22; sy < H - 14; sy += 2) {
        const prog = (sy - 22) / (H - 36);
        const lx = Math.round(28 + prog * (44 + swayL * 4));
        const lw = Math.round(14 + prog * 28);
        ctx.fillRect(lx, sy, lw, 2);

        const rx = Math.round(W - 28 - lw - prog * (44 + swayR * 4));
        ctx.fillRect(rx, sy, lw, 2);
      }

      // Venue-specific architectural framing pillars on flanks
      if (venueId === 'academy_stadium' || venueId === 'world_summit_hall') {
        // Steel stadium pylons & Slifer/Ra/Obelisk or Champion pennants
        for (const pxX of [6, W - 16]) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(pxX, 24, 10, H - 30);
          ctx.fillStyle = v.trim;
          ctx.fillRect(pxX + 2, 28, 6, H - 40);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(pxX + 4, 34, 2, 16);
        }
      } else if (venueId === 'kaiba_dome') {
        // Cyan Solid Vision emitters
        for (const pxX of [8, W - 18]) {
          ctx.fillStyle = '#082f49';
          ctx.fillRect(pxX, 26, 10, H - 36);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(pxX + 1, 28, 2, H - 42);
          ctx.fillRect(pxX + 7, 28, 2, H - 42);
        }
      } else if (venueId === 'island_colosseum') {
        // Sandstone colosseum torches
        for (const pxX of [8, W - 18]) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(pxX, 34, 10, H - 44);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(pxX + 2, 34, 6, 4);
          const flameY = 28 - (tick % 2);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(pxX + 3, flameY, 4, 5);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(pxX + 4, flameY + 1, 2, 3);
        }
      } else if (venueId === 'shadow_arena') {
        // Floating amethyst shadow obelisks
        for (const pxX of [6, W - 16]) {
          const floatY = 30 + (tick % 3 === 0 ? -1 : 0);
          ctx.fillStyle = '#2e1065';
          ctx.fillRect(pxX, floatY, 10, H - 56);
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(pxX + 4, floatY + 6, 2, 18);
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(pxX + 3, floatY + 30, 4, 4);
        }
      }

      // Floodlight bulbs across upper truss
      for (let lx = 24; lx < W - 20; lx += 36) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(lx, 2, 8, 5);
        ctx.fillStyle = (tick + lx) % 8 === 0 ? '#ffffff' : v.trim;
        ctx.fillRect(lx + 1, 3, 6, 3);
      }
    };

    draw();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const step = (now: number) => {
      if (now - last >= 220) {
        tick += 1;
        last = now;
        draw();
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [venueId, v]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <canvas
        ref={canvasRef}
        width={320}
        height={180}
        className="w-full h-full object-cover pixelated block"
      />
      {venueName && (
        <div
          style={{ borderColor: v.trim, backgroundColor: v.bannerBg }}
          className="absolute top-10 left-1/2 -translate-x-1/2 px-3 py-0.5 border-2 font-pixel text-[8px] text-[#fff0a8] tracking-wider shadow-[0_2px_0_#060b16] flex items-center gap-1.5 whitespace-nowrap"
        >
          <span style={{ backgroundColor: v.trim }} className="w-1.5 h-1.5 shrink-0" />
          <span>{venueName || v.label}</span>
          <span style={{ backgroundColor: v.trim }} className="w-1.5 h-1.5 shrink-0" />
        </div>
      )}
    </div>
  );
}

