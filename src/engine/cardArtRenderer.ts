/**
 * Handcrafted 48x48 Konami GBC/GBA-Era Pixel-Art Card Illustration Renderer
 * Inspired by Yu-Gi-Oh! Duel Monsters 2: Dark Duel Stories & GX: Duel Academy.
 *
 * Standards enforced:
 * - True 48x48 logical pixel grid (zero blur, zero photo resizing, zero filters)
 * - Ordered checkerboard & diagonal Bayer dithering on saturated arcade backgrounds
 * - Foreground monsters/relics drawn on an isolated layer then inked with crisp 1px #06080f outlines
 * - Bold internal line-art separating wings, ribs, armor plates, eyes, fangs, and spell geometry
 * - Classic Konami handheld double-border (1px dark ink + 1px crisp highlight frame)
 * - Cached per ArtMotif for instant 60fps nearest-neighbor rendering
 */

import type { ArtMotif, CardFrame } from '../data/tcgCards';
import { getFramePaletteMap } from '../systems/cardFrameTheme';
import { applyPixelOutline, createPixelCanvas, fillEllipse, px } from './pixelArt';

const artCache = new Map<string, HTMLCanvasElement>();
const sgbCache = new Map<string, HTMLCanvasElement>();
export const CARD_ART_SIZE = 48;
/** Pure Konami GBC card-art black ink (inspired by Yu-Gi-Oh! Dark Duel Stories) */
const INK = '#000000';

/** Authentic 4x4 ordered Bayer matrix (0..15) for crisp Konami GBC dithering */
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export const FRAME_PALETTE: Record<
  CardFrame,
  { outer: string; inner: string; border: string; textBg: string; label: string }
> = getFramePaletteMap();

export const ATTR_COLOR: Record<string, string> = {
  LIGHT: '#eab308',
  DARK: '#6b21a8',
  FIRE: '#dc2626',
  WATER: '#0284c7',
  EARTH: '#92400e',
  WIND: '#16a34a',
  DIVINE: '#b45309',
  SPELL: '#0d9488',
  TRAP: '#be185d',
};

/** 4x4 Bayer ordered dither radial burst — authentic Konami GBC Dark Duel Stories backdrop */
function drawDitherBurst(
  ctx: CanvasRenderingContext2D,
  core: string,
  mid: string,
  outer: string,
  rays = false
): void {
  const cx = 24;
  const cy = 23;
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = x - cx;
      const dy = y - cy;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (rays) {
        const ang = Math.atan2(dy, dx);
        dist += Math.sin(ang * 10) * 3.0;
      }
      const b = BAYER4[y & 3][x & 3] / 16; // 0..0.9375
      let col = INK;
      if (dist < 7.5 + b * 6.5) {
        col = core;
      } else if (dist < 15.5 + b * 8.0) {
        col = mid;
      } else if (dist < 22.5 + b * 7.5) {
        col = outer;
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/** Dithered horizontal GBC energy/sky gradient with ordered Bayer bands */
function drawDitherSky(
  ctx: CanvasRenderingContext2D,
  top: string,
  mid: string,
  bot: string
): void {
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const b = BAYER4[y & 3][x & 3] / 16;
      const t = y / 47;
      let col = INK;
      if (t < 0.24 + b * 0.14) col = top;
      else if (t < 0.54 + b * 0.16) col = mid;
      else if (t < 0.84 + b * 0.14) col = bot;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/**
 * Konami GBC Dark Duel Stories foreground pixel pass:
 * 1. Boosts saturation & snaps every pixel to 15-bit (5 bits/channel) GBC hardware RGB
 * 2. Hardens dark tones into crisp pure #000000 ink clusters with 2x2 Bayer hatching
 * 3. Adds subtle lower-right directional ink shadow thickening along form undersides
 */
function applyGbcInkAndDitherPass(src: HTMLCanvasElement): void {
  const ctx = src.getContext('2d');
  if (!ctx) return;
  const w = src.width;
  const h = src.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const alphaCopy = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    alphaCopy[i] = d[i * 4 + 3];
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (alphaCopy[idx] < 128) {
        d[idx * 4 + 3] = 0;
        continue;
      }
      const p = idx * 4;
      let r = d[p];
      let g = d[p + 1];
      let b = d[p + 2];

      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const check = ((x + y) & 1) === 0;

      // Underside directional ink thickening (only on bottom/right contour pixels that aren't bright eyes/highlights)
      const emptyBelow = y + 1 >= h || alphaCopy[(y + 1) * w + x] < 128;
      const emptyRight = x + 1 >= w || alphaCopy[y * w + (x + 1)] < 128;
      if ((emptyBelow || emptyRight) && lum < 0.56) {
        if (lum < 0.34 || (emptyBelow && emptyRight)) {
          d[p] = 0;
          d[p + 1] = 0;
          d[p + 2] = 0;
          d[p + 3] = 255;
          continue;
        }
        // Dithered shadow hatch along underside rim
        if (check) {
          r = Math.round(r * 0.42);
          g = Math.round(g * 0.42);
          b = Math.round(b * 0.42);
        }
      }

      // Snap very dark interior shadows to crisp pure GBC #000000 ink (with checkerboard break)
      if (lum < 0.14 || (lum < 0.21 && !check)) {
        d[p] = 0;
        d[p + 1] = 0;
        d[p + 2] = 0;
        d[p + 3] = 255;
        continue;
      }

      // Punchy Konami GBC jewel-tone saturation boost
      const avg = (r + g + b) / 3;
      const satBoost = 1.24;
      r = Math.max(0, Math.min(255, avg + (r - avg) * satBoost));
      g = Math.max(0, Math.min(255, avg + (g - avg) * satBoost));
      b = Math.max(0, Math.min(255, avg + (b - avg) * satBoost));

      // Crisp near-white specular pop
      if (lum > 0.88) {
        r = Math.min(248, r + 16);
        g = Math.min(248, g + 16);
        b = Math.min(248, b + 12);
      }

      // 5-bit GBC hardware RGB quantization (steps of 8)
      d[p] = Math.min(248, Math.round(r / 8) * 8);
      d[p + 1] = Math.min(248, Math.round(g / 8) * 8);
      d[p + 2] = Math.min(248, Math.round(b / 8) * 8);
      d[p + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
}

/** Scatter crisp 1px arcade sparkle dots */
function drawSparkles(ctx: CanvasRenderingContext2D, color: string, coords: [number, number][]): void {
  ctx.fillStyle = color;
  for (const [x, y] of coords) {
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x - 1, y, 1, 1);
    ctx.fillRect(x + 1, y, 1, 1);
    ctx.fillRect(x, y - 1, 1, 1);
    ctx.fillRect(x, y + 1, 1, 1);
  }
}

/** Draw classic GBC/GBA detailed winged dragon silhouette with internal ribs, fangs & horns */
function drawDetailedDragon(
  ctx: CanvasRenderingContext2D,
  pal: { hi: string; base: string; shade: string; wing: string; wingHi: string; eye: string; beam: string },
  variant: 'classic' | 'cyber' | 'armed' | 'water'
): void {
  // Sweeping jagged wings with dark rib bones
  for (let i = 0; i < 16; i++) {
    const wy = 9 + Math.floor(i * 0.7);
    const span = i < 6 ? 13 - i : 11 - Math.floor((i - 6) * 0.7);
    // Left wing
    px(ctx, 3 + Math.floor(i * 0.3), wy, pal.wing, span, 2);
    if (i === 0 || i === 5 || i === 10) px(ctx, 3 + Math.floor(i * 0.3), wy, INK, span, 1);
    if (i === 1) px(ctx, 4, wy, pal.wingHi, span - 2, 1);
    // Right wing
    px(ctx, 45 - Math.floor(i * 0.3) - span, wy, pal.wing, span, 2);
    if (i === 0 || i === 5 || i === 10) px(ctx, 45 - Math.floor(i * 0.3) - span, wy, INK, span, 1);
    if (i === 1) px(ctx, 44 - span, wy, pal.wingHi, span - 2, 1);
  }

  // Coiled armored body & tail loop
  fillEllipse(ctx, 24, 34, 11, 9, pal.shade);
  fillEllipse(ctx, 24, 32, 9, 7, pal.base);
  // Segmented belly plates (classic Konami cross-lines!)
  for (let y = 26; y <= 39; y += 3) {
    px(ctx, 19, y, pal.hi, 10, 2);
    px(ctx, 19, y + 2, INK, 10, 1);
  }
  // Curving neck up to head
  for (let i = 0; i < 11; i++) {
    const nx = 20 + Math.round(Math.sin(i * 0.4) * 2);
    const ny = 17 + i;
    px(ctx, nx, ny, pal.base, 8, 2);
    px(ctx, nx, ny, pal.shade, 2, 2);
    px(ctx, nx + 5, ny, pal.hi, 2, 1);
    if (variant === 'cyber' && i % 3 === 0) px(ctx, nx, ny, INK, 8, 1);
  }

  // Sculpted angular dragon head
  px(ctx, 16, 9, pal.base, 16, 9);
  px(ctx, 18, 8, pal.hi, 12, 3);
  px(ctx, 14, 12, pal.shade, 20, 4);
  // Swept horns / crests
  px(ctx, 12, 5, pal.hi, 4, 5);
  px(ctx, 10, 4, pal.base, 3, 3);
  px(ctx, 32, 5, pal.hi, 4, 5);
  px(ctx, 35, 4, pal.base, 3, 3);
  if (variant === 'armed') {
    px(ctx, 22, 3, '#f8fafc', 4, 6);
    px(ctx, 23, 2, '#fef08a', 2, 4);
  }
  // Brow ink line + glowing eyes
  px(ctx, 17, 11, INK, 5, 1);
  px(ctx, 26, 11, INK, 5, 1);
  px(ctx, 18, 12, pal.eye, 3, 2);
  px(ctx, 27, 12, pal.eye, 3, 2);
  px(ctx, 19, 12, '#ffffff', 1, 1);
  px(ctx, 28, 12, '#ffffff', 1, 1);
  // Roaring jaw + white fangs + energy glow
  px(ctx, 18, 16, INK, 12, 5);
  px(ctx, 20, 17, pal.beam, 8, 3);
  px(ctx, 22, 18, '#ffffff', 4, 1);
  px(ctx, 19, 16, '#ffffff', 1, 2);
  px(ctx, 28, 16, '#ffffff', 1, 2);
  px(ctx, 21, 20, '#ffffff', 1, 1);
  px(ctx, 26, 20, '#ffffff', 1, 1);
  // Claws gripping lower frame
  px(ctx, 10, 35, pal.base, 5, 6);
  px(ctx, 9, 40, '#ffffff', 2, 2);
  px(ctx, 12, 40, '#ffffff', 2, 2);
  px(ctx, 33, 35, pal.base, 5, 6);
  px(ctx, 34, 40, '#ffffff', 2, 2);
  px(ctx, 37, 40, '#ffffff', 2, 2);
}

/** Draw heroic anime armored warrior / Elemental HERO silhouette with cape, crest & power aura */
function drawDetailedHero(
  ctx: CanvasRenderingContext2D,
  pal: {
    suit: string;
    suitHi: string;
    suitSh: string;
    accent: string;
    skin: string;
    skinSh: string;
    eye: string;
  },
  opts: { wings?: string; wingHi?: string; dragonArm?: string; cape?: string; wizardHat?: boolean; blade?: boolean } = {}
): void {
  if (opts.cape) {
    for (let y = 18; y < 44; y++) {
      const s = Math.floor((y - 18) * 0.45);
      px(ctx, 14 - s, y, opts.cape, 20 + s * 2, 1);
      px(ctx, 18 - Math.floor(s * 0.4), y, INK, 1, 1);
      px(ctx, 30 + Math.floor(s * 0.4), y, INK, 1, 1);
    }
  }
  if (opts.wings) {
    for (let i = 0; i < 15; i++) {
      const wy = 9 + i;
      const w = i < 5 ? 14 - i : 10 - Math.floor((i - 5) * 0.6);
      px(ctx, 3, wy, opts.wings, w, 2);
      px(ctx, 45 - w, wy, opts.wings, w, 2);
      if (i % 4 === 0) {
        px(ctx, 3, wy, opts.wingHi ?? '#ffffff', w - 2, 1);
        px(ctx, 47 - w, wy, opts.wingHi ?? '#ffffff', w - 2, 1);
      }
      if (i % 4 === 2) {
        px(ctx, 4, wy, INK, w - 3, 1);
        px(ctx, 46 - w, wy, INK, w - 3, 1);
      }
    }
  }
  // Athletic stance legs
  px(ctx, 15, 32, pal.suitSh, 6, 12);
  px(ctx, 17, 32, pal.suit, 3, 10);
  px(ctx, 27, 32, pal.suit, 6, 12);
  px(ctx, 28, 32, pal.suitHi, 2, 9);
  px(ctx, 15, 38, INK, 6, 1);
  px(ctx, 27, 38, INK, 6, 1);
  // Sculpted torso armor
  px(ctx, 16, 19, pal.suit, 16, 14);
  px(ctx, 17, 20, pal.suitHi, 6, 5);
  px(ctx, 16, 28, pal.suitSh, 16, 5);
  // Pectoral / V-crest line-art
  px(ctx, 18, 21, pal.accent, 12, 4);
  px(ctx, 21, 25, pal.accent, 6, 3);
  px(ctx, 23, 21, INK, 2, 7);
  // Hero belt with glowing buckle
  px(ctx, 16, 30, INK, 16, 3);
  px(ctx, 21, 30, '#facc15', 6, 3);
  px(ctx, 23, 31, '#ffffff', 2, 1);
  // Pauldrons / shoulders
  px(ctx, 11, 18, pal.suitHi, 6, 5);
  px(ctx, 11, 22, INK, 6, 1);
  px(ctx, 31, 18, pal.suitHi, 6, 5);
  px(ctx, 31, 22, INK, 6, 1);
  // Left bent arm
  px(ctx, 9, 22, pal.suit, 5, 10);
  px(ctx, 10, 31, pal.accent, 5, 4);
  // Right dynamic action arm (or Flame Wingman dragon gauntlet!)
  if (opts.dragonArm) {
    px(ctx, 32, 17, opts.dragonArm, 10, 8);
    px(ctx, 35, 15, '#fef08a', 6, 3);
    px(ctx, 38, 19, '#ffffff', 4, 2);
    px(ctx, 34, 21, INK, 7, 1);
    px(ctx, 41, 12, '#fef08a', 3, 5); // fire tongue
  } else {
    px(ctx, 34, 15, pal.suit, 5, 9);
    px(ctx, 34, 11, pal.accent, 5, 5);
    px(ctx, 35, 12, '#ffffff', 2, 2);
  }
  if (opts.blade) {
    px(ctx, 38, 4, '#f8fafc', 3, 18);
    px(ctx, 39, 4, '#38bdf8', 1, 16);
    px(ctx, 36, 19, '#eab308', 7, 2);
  }
  // Head & sculpted helmet / face
  px(ctx, 19, 8, pal.suit, 10, 10);
  px(ctx, 20, 9, pal.suitHi, 6, 3);
  px(ctx, 20, 12, pal.skin, 8, 6);
  px(ctx, 21, 17, pal.skinSh, 6, 1);
  // Expressive pixel eyes
  px(ctx, 20, 13, INK, 3, 1);
  px(ctx, 25, 13, INK, 3, 1);
  px(ctx, 21, 14, pal.eye, 2, 2);
  px(ctx, 25, 14, pal.eye, 2, 2);
  px(ctx, 21, 14, '#ffffff', 1, 1);
  px(ctx, 25, 14, '#ffffff', 1, 1);

  if (opts.wizardHat) {
    px(ctx, 13, 10, pal.suitSh, 22, 3);
    px(ctx, 15, 9, pal.accent, 18, 1);
    px(ctx, 17, 5, pal.suit, 14, 5);
    px(ctx, 21, 2, pal.suitHi, 10, 4);
    px(ctx, 28, 1, pal.suit, 6, 3);
  } else {
    // V-fin / visor crest
    px(ctx, 23, 4, pal.accent, 2, 7);
    px(ctx, 18, 7, pal.accent, 3, 3);
    px(ctx, 27, 7, pal.accent, 3, 3);
  }
}

function drawForeground(fg: CanvasRenderingContext2D, motif: ArtMotif): void {
  switch (motif) {
    case 'winged_hero_green':
      drawDetailedHero(
        fg,
        { suit: '#16a34a', suitHi: '#4ade80', suitSh: '#14532d', accent: '#dcfce7', skin: '#f5c49b', skinSh: '#c9885b', eye: '#ef4444' },
        { wings: '#15803d', wingHi: '#bbf7d0' }
      );
      break;
    case 'flame_hero_red':
      drawDetailedHero(
        fg,
        { suit: '#dc2626', suitHi: '#f87171', suitSh: '#7f1d1d', accent: '#facc15', skin: '#f8d0b4', skinSh: '#d4956a', eye: '#38bdf8' },
        { cape: '#991b1b' }
      );
      px(fg, 33, 6, '#fef08a', 7, 6);
      px(fg, 35, 8, '#f97316', 4, 4);
      break;
    case 'earth_golem_brown':
      // Massive boxy armored Clayman!
      px(fg, 10, 12, '#78350f', 28, 30);
      px(fg, 12, 13, '#b45309', 24, 24);
      px(fg, 14, 14, '#d97706', 10, 8);
      px(fg, 16, 20, '#facc15', 16, 5);
      px(fg, 12, 26, INK, 24, 2);
      px(fg, 20, 29, '#f59e0b', 8, 4);
      px(fg, 5, 16, '#92400e', 6, 18);
      px(fg, 37, 16, '#92400e', 6, 18);
      px(fg, 17, 6, '#b45309', 14, 8);
      px(fg, 19, 9, INK, 10, 3);
      px(fg, 20, 10, '#38bdf8', 3, 2);
      px(fg, 25, 10, '#38bdf8', 3, 2);
      break;
    case 'electric_hero_gold':
      drawDetailedHero(
        fg,
        { suit: '#1d4ed8', suitHi: '#60a5fa', suitSh: '#1e3a8a', accent: '#facc15', skin: '#f5c49b', skinSh: '#c9885b', eye: '#facc15' },
        { blade: false }
      );
      px(fg, 6, 7, '#fef08a', 3, 9);
      px(fg, 8, 15, '#fef08a', 3, 9);
      px(fg, 39, 9, '#fef08a', 3, 9);
      break;
    case 'water_hero_blue':
      drawDetailedHero(
        fg,
        { suit: '#0284c7', suitHi: '#38bdf8', suitSh: '#0c4a6e', accent: '#facc15', skin: '#f5c49b', skinSh: '#c9885b', eye: '#0284c7' },
        { cape: '#075985' }
      );
      break;
    case 'wild_hero_orange':
      drawDetailedHero(
        fg,
        { suit: '#b45309', suitHi: '#f59e0b', suitSh: '#451a03', accent: '#fed7aa', skin: '#d99968', skinSh: '#9e6238', eye: '#dc2626' },
        { blade: true }
      );
      break;
    case 'gold_blade_hero':
      drawDetailedHero(
        fg,
        { suit: '#ca8a04', suitHi: '#fef08a', suitSh: '#713f12', accent: '#f8fafc', skin: '#f5c49b', skinSh: '#c9885b', eye: '#38bdf8' },
        { wings: '#eab308', wingHi: '#ffffff', blade: true }
      );
      break;
    case 'wind_hero_cyan':
      drawDetailedHero(
        fg,
        { suit: '#2563eb', suitHi: '#60a5fa', suitSh: '#1e3a8a', accent: '#38bdf8', skin: '#f5c49b', skinSh: '#c9885b', eye: '#22c55e' },
        { wings: '#e2e8f0', wingHi: '#ffffff' }
      );
      break;
    case 'winged_wingman':
      drawDetailedHero(
        fg,
        { suit: '#16a34a', suitHi: '#4ade80', suitSh: '#7f1d1d', accent: '#facc15', skin: '#f5c49b', skinSh: '#c9885b', eye: '#f97316' },
        { wings: '#15803d', wingHi: '#bbf7d0', dragonArm: '#dc2626' }
      );
      break;
    case 'thunder_giant':
      px(fg, 10, 12, '#334155', 28, 30);
      px(fg, 12, 13, '#eab308', 24, 22);
      px(fg, 15, 16, '#fef08a', 18, 6);
      px(fg, 19, 23, '#2563eb', 10, 8);
      px(fg, 4, 15, '#475569', 7, 16);
      px(fg, 37, 15, '#475569', 7, 16);
      px(fg, 17, 5, '#64748b', 14, 9);
      px(fg, 20, 9, '#38bdf8', 3, 2);
      px(fg, 25, 9, '#38bdf8', 3, 2);
      px(fg, 22, 2, '#facc15', 4, 5);
      break;
    case 'shining_wingman':
      drawDetailedHero(
        fg,
        { suit: '#e2e8f0', suitHi: '#ffffff', suitSh: '#64748b', accent: '#facc15', skin: '#f5c49b', skinSh: '#c9885b', eye: '#38bdf8' },
        { wings: '#facc15', wingHi: '#ffffff', dragonArm: '#eab308' }
      );
      break;
    case 'neos_hero':
      drawDetailedHero(
        fg,
        { suit: '#e2e8f0', suitHi: '#ffffff', suitSh: '#64748b', accent: '#dc2626', skin: '#cbd5e1', skinSh: '#64748b', eye: '#38bdf8' },
        {}
      );
      px(fg, 22, 22, '#38bdf8', 4, 4);
      px(fg, 23, 23, '#ffffff', 2, 2);
      break;
    case 'kuriboh':
      // Classic DM brown fuzzball Kuriboh (no wings)
      fillEllipse(fg, 24, 25, 13, 12, '#451a03');
      fillEllipse(fg, 24, 24, 11, 10, '#78350f');
      fillEllipse(fg, 22, 20, 6, 4, '#a16207');
      px(fg, 13, 16, '#78350f', 4, 5);
      px(fg, 31, 16, '#78350f', 4, 5);
      px(fg, 17, 21, '#fef08a', 5, 6);
      px(fg, 26, 21, '#fef08a', 5, 6);
      px(fg, 19, 23, INK, 2, 3);
      px(fg, 27, 23, INK, 2, 3);
      px(fg, 18, 22, '#ffffff', 1, 1);
      px(fg, 27, 22, '#ffffff', 1, 1);
      px(fg, 16, 35, '#86efac', 5, 4);
      px(fg, 27, 35, '#86efac', 5, 4);
      break;
    case 'winged_kuriboh':
      // Unmistakable Winged Kuriboh with twin white feathered angel wings!
      px(fg, 2, 13, '#ffffff', 13, 13);
      px(fg, 4, 16, '#cbd5e1', 9, 2);
      px(fg, 4, 20, '#cbd5e1', 9, 2);
      px(fg, 33, 13, '#ffffff', 13, 13);
      px(fg, 35, 16, '#cbd5e1', 9, 2);
      px(fg, 35, 20, '#cbd5e1', 9, 2);
      fillEllipse(fg, 24, 26, 11, 10, '#5c2d0c');
      fillEllipse(fg, 24, 25, 9, 8, '#92400e');
      fillEllipse(fg, 22, 22, 5, 3, '#b45309');
      px(fg, 17, 22, '#fef08a', 5, 6);
      px(fg, 26, 22, '#fef08a', 5, 6);
      px(fg, 19, 24, INK, 2, 3);
      px(fg, 27, 24, INK, 2, 3);
      px(fg, 18, 23, '#ffffff', 1, 1);
      px(fg, 27, 23, '#ffffff', 1, 1);
      px(fg, 17, 35, '#86efac', 5, 4);
      px(fg, 26, 35, '#86efac', 5, 4);
      break;
    case 'red_eyes':
      // Joey Wheeler's Red-Eyes Black Dragon: obsidian scales, crimson wing membranes & fierce ruby eyes
      drawDetailedDragon(
        fg,
        { hi: '#64748b', base: '#1e293b', shade: '#090d16', wing: '#991b1b', wingHi: '#f87171', eye: '#ef4444', beam: '#f97316' },
        'classic'
      );
      break;
    case 'rainbow_dragon':
      // Jesse Anderson's Rainbow Dragon: pearl-white crystal dragon with 7-gem chest & prismatic wings
      drawDetailedDragon(
        fg,
        { hi: '#ffffff', base: '#e2e8f0', shade: '#64748b', wing: '#facc15', wingHi: '#e0f2fe', eye: '#ef4444', beam: '#38bdf8' },
        'classic'
      );
      // 7-color Crystal Chest Prism + Rainbow Wing Tips
      px(fg, 20, 27, '#ef4444', 3, 3);
      px(fg, 23, 27, '#facc15', 3, 3);
      px(fg, 26, 27, '#22c55e', 3, 3);
      px(fg, 20, 30, '#38bdf8', 3, 3);
      px(fg, 23, 30, '#a855f7', 3, 3);
      px(fg, 26, 30, '#ec4899', 3, 3);
      px(fg, 4, 10, '#f43f5e', 4, 2);
      px(fg, 4, 13, '#38bdf8', 4, 2);
      px(fg, 40, 10, '#22c55e', 4, 2);
      px(fg, 40, 13, '#a855f7', 4, 2);
      break;
    case 'slifer_sky_dragon':
      // Slifer: twin-jawed crimson Egyptian God sky serpent
      for (let i = 0; i < 16; i++) {
        px(fg, 6 + i * 2, 28 + Math.round(Math.sin(i * 0.7) * 6), '#b91c1c', 5, 7);
        px(fg, 7 + i * 2, 29 + Math.round(Math.sin(i * 0.7) * 6), '#f87171', 2, 2);
      }
      px(fg, 3, 12, '#991b1b', 14, 10);
      px(fg, 31, 12, '#991b1b', 14, 10);
      px(fg, 16, 7, '#dc2626', 16, 15);
      px(fg, 19, 12, '#facc15', 3, 2);
      px(fg, 26, 12, '#facc15', 3, 2);
      px(fg, 18, 17, '#ffffff', 12, 2);
      px(fg, 18, 21, '#ffffff', 12, 2);
      break;
    case 'obelisk_tormentor':
      // Obelisk: colossal cobalt armored Egyptian God colossus
      px(fg, 8, 12, '#1e3a8a', 32, 30);
      px(fg, 11, 14, '#2563eb', 26, 22);
      px(fg, 18, 16, '#60a5fa', 12, 8);
      px(fg, 4, 16, '#1d4ed8', 7, 18);
      px(fg, 37, 16, '#1d4ed8', 7, 18);
      px(fg, 16, 5, '#1e40af', 16, 10);
      px(fg, 19, 9, '#ef4444', 3, 2);
      px(fg, 26, 9, '#ef4444', 3, 2);
      px(fg, 22, 2, '#facc15', 4, 5);
      break;
    case 'ra_winged_dragon':
      // Winged Dragon of Ra: radiant golden solar phoenix
      drawDetailedDragon(
        fg,
        { hi: '#fef08a', base: '#eab308', shade: '#854d0e', wing: '#facc15', wingHi: '#ffffff', eye: '#ef4444', beam: '#ffffff' },
        'classic'
      );
      break;
    case 'exodia':
      fillEllipse(fg, 24, 28, 13, 13, '#854d0e');
      px(fg, 13, 18, '#facc15', 22, 16);
      px(fg, 17, 19, '#1d4ed8', 14, 10);
      px(fg, 19, 8, '#eab308', 10, 10);
      px(fg, 21, 11, '#ef4444', 2, 2);
      px(fg, 25, 11, '#ef4444', 2, 2);
      px(fg, 6, 19, '#ca8a04', 7, 13);
      px(fg, 35, 19, '#ca8a04', 7, 13);
      break;
    case 'jinzo':
      drawDetailedHero(
        fg,
        { suit: '#1e293b', suitHi: '#64748b', suitSh: '#0f172a', accent: '#38bdf8', skin: '#94a3b8', skinSh: '#475569', eye: '#ef4444' },
        { cape: '#334155' }
      );
      px(fg, 19, 12, '#0f172a', 10, 4);
      px(fg, 20, 13, '#ef4444', 8, 2);
      break;
    case 'harpie_lady':
      drawDetailedHero(
        fg,
        { suit: '#7e22ce', suitHi: '#c084fc', suitSh: '#3b0764', accent: '#facc15', skin: '#fde0c8', skinSh: '#d9a07b', eye: '#22c55e' },
        { wings: '#a855f7', wingHi: '#e9d5ff' }
      );
      break;
    case 'relinquished':
      fillEllipse(fg, 24, 24, 14, 15, '#1e1b4b');
      fillEllipse(fg, 24, 22, 10, 10, '#4c1d95');
      fillEllipse(fg, 24, 21, 4, 4, '#ef4444');
      px(fg, 23, 20, '#fef08a', 2, 2);
      px(fg, 10, 16, '#eab308', 5, 16);
      px(fg, 33, 16, '#eab308', 5, 16);
      break;
    case 'buster_blader':
      drawDetailedHero(
        fg,
        { suit: '#15803d', suitHi: '#4ade80', suitSh: '#14532d', accent: '#cbd5e1', skin: '#f5c49b', skinSh: '#c9885b', eye: '#38bdf8' },
        { blade: true, cape: '#1e3a8a' }
      );
      break;
    case 'toon_world':
      px(fg, 7, 13, '#fef3c7', 34, 28);
      px(fg, 23, 14, '#78350f', 2, 26);
      px(fg, 11, 10, '#2563eb', 10, 16);
      px(fg, 27, 8, '#dc2626', 10, 18);
      px(fg, 14, 6, '#facc15', 4, 4);
      px(fg, 30, 4, '#facc15', 4, 4);
      break;
    case 'crystal_beast':
      fillEllipse(fg, 24, 27, 11, 9, '#ec4899');
      fillEllipse(fg, 24, 25, 8, 6, '#f9a8d4');
      px(fg, 21, 16, '#ef4444', 6, 6);
      px(fg, 23, 17, '#ffffff', 2, 2);
      px(fg, 16, 22, '#22c55e', 3, 3);
      px(fg, 29, 22, '#38bdf8', 3, 3);
      break;
    case 'yubel':
      drawDetailedHero(
        fg,
        { suit: '#1e1b4b', suitHi: '#4c1d95', suitSh: '#09090b', accent: '#c084fc', skin: '#cbd5e1', skinSh: '#334155', eye: '#22c55e' },
        { wings: '#6b21a8', wingHi: '#a855f7' }
      );
      px(fg, 25, 14, '#eab308', 2, 2); // Yubel's heterochromatic amber/emerald eye!
      break;
    case 'volcanic_doomfire':
      drawDetailedHero(
        fg,
        { suit: '#991b1b', suitHi: '#f97316', suitSh: '#450a0a', accent: '#fef08a', skin: '#dc2626', skinSh: '#7f1d1d', eye: '#fef08a' },
        { cape: '#ea580c' }
      );
      break;
    case 'fossil_warrior':
      drawDetailedHero(
        fg,
        { suit: '#78716c', suitHi: '#e7e5e4', suitSh: '#292524', accent: '#f5f5f4', skin: '#e7e5e4', skinSh: '#78716c', eye: '#facc15' },
        { blade: true }
      );
      break;
    case 'destiny_hero':
      drawDetailedHero(
        fg,
        { suit: '#1e3a8a', suitHi: '#3b82f6', suitSh: '#0f172a', accent: '#dc2626', skin: '#f5c49b', skinSh: '#c9885b', eye: '#facc15' },
        { cape: '#172554', blade: true }
      );
      break;
    case 'evil_hero':
      drawDetailedHero(
        fg,
        { suit: '#18181b', suitHi: '#52525b', suitSh: '#09090b', accent: '#dc2626', skin: '#cbd5e1', skinSh: '#475569', eye: '#ef4444' },
        { wings: '#7f1d1d', wingHi: '#f87171', dragonArm: '#dc2626' }
      );
      break;
    case 'seal_orichalcos':
      fillEllipse(fg, 24, 24, 17, 17, '#065f46');
      fillEllipse(fg, 24, 24, 13, 13, '#10b981');
      fillEllipse(fg, 24, 24, 8, 8, '#022c22');
      px(fg, 14, 23, '#6ee7b7', 20, 2);
      px(fg, 23, 14, '#6ee7b7', 2, 20);
      px(fg, 22, 22, '#fef08a', 4, 4);
      break;
    case 'emblem_placeholder':
      fillEllipse(fg, 24, 24, 13, 13, '#334155');
      fillEllipse(fg, 24, 24, 9, 9, '#64748b');
      px(fg, 20, 20, '#facc15', 8, 8);
      break;
    case 'cyber_dragon':
      drawDetailedDragon(
        fg,
        { hi: '#ffffff', base: '#cbd5e1', shade: '#475569', wing: '#38bdf8', wingHi: '#e0f2fe', eye: '#ef4444', beam: '#38bdf8' },
        'cyber'
      );
      break;
    case 'cyber_twin':
      // Dual coiled metallic dragon heads!
      for (let i = 0; i < 14; i++) {
        px(fg, 14 + Math.floor(i * 0.4), 19 + i, i % 3 === 0 ? INK : '#cbd5e1', 6, 2);
        px(fg, 28 - Math.floor(i * 0.4), 19 + i, i % 3 === 0 ? INK : '#cbd5e1', 6, 2);
      }
      px(fg, 6, 10, '#e2e8f0', 13, 10);
      px(fg, 7, 11, '#ffffff', 8, 3);
      px(fg, 10, 14, '#ef4444', 3, 2);
      px(fg, 29, 10, '#e2e8f0', 13, 10);
      px(fg, 32, 11, '#ffffff', 8, 3);
      px(fg, 35, 14, '#ef4444', 3, 2);
      fillEllipse(fg, 24, 34, 12, 8, '#64748b');
      px(fg, 19, 31, '#38bdf8', 10, 5);
      px(fg, 21, 32, '#ffffff', 6, 2);
      break;
    case 'cyber_end':
      // Iconic 3-headed Cyber End Dragon!
      px(fg, 2, 15, '#38bdf8', 12, 11);
      px(fg, 34, 15, '#38bdf8', 12, 11);
      px(fg, 4, 12, '#e2e8f0', 11, 9);
      px(fg, 7, 15, '#ef4444', 3, 2);
      px(fg, 18, 5, '#ffffff', 12, 11);
      px(fg, 21, 9, '#ef4444', 2, 2);
      px(fg, 25, 9, '#ef4444', 2, 2);
      px(fg, 33, 12, '#e2e8f0', 11, 9);
      px(fg, 38, 15, '#ef4444', 3, 2);
      px(fg, 11, 21, '#94a3b8', 26, 19);
      px(fg, 14, 22, '#e2e8f0', 20, 14);
      px(fg, 18, 26, '#38bdf8', 12, 6);
      px(fg, 21, 28, '#ffffff', 6, 2);
      break;
    case 'proto_cyber':
    case 'cyber_kirin':
      drawDetailedDragon(
        fg,
        { hi: '#f8fafc', base: '#94a3b8', shade: '#334155', wing: '#64748b', wingHi: '#cbd5e1', eye: '#facc15', beam: '#38bdf8' },
        'cyber'
      );
      break;
    case 'armed_dragon_3':
    case 'armed_dragon_5':
    case 'armed_dragon_7':
      drawDetailedDragon(
        fg,
        {
          hi: '#fde68a',
          base: motif === 'armed_dragon_7' ? '#ea580c' : '#d97706',
          shade: '#78350f',
          wing: '#64748b',
          wingHi: '#e2e8f0',
          eye: '#38bdf8',
          beam: '#fef08a',
        },
        'armed'
      );
      break;
    case 'ojama_green':
    case 'ojama_yellow':
    case 'ojama_black':
    case 'ojama_king': {
      const base =
        motif === 'ojama_green'
          ? '#4ade80'
          : motif === 'ojama_yellow'
            ? '#facc15'
            : motif === 'ojama_black'
              ? '#334155'
              : '#fde047';
      const sh =
        motif === 'ojama_green'
          ? '#15803d'
          : motif === 'ojama_yellow'
            ? '#a16207'
            : motif === 'ojama_black'
              ? '#0f172a'
              : '#ca8a04';
      fillEllipse(fg, 24, 28, motif === 'ojama_king' ? 15 : 10, 12, sh);
      fillEllipse(fg, 24, 26, motif === 'ojama_king' ? 13 : 8, 10, base);
      // Giant goofy googly eyes + thick lips
      px(fg, 15, 16, '#ffffff', 7, 7);
      px(fg, 26, 16, '#ffffff', 7, 7);
      px(fg, 18, 18, INK, 3, 3);
      px(fg, 28, 18, INK, 3, 3);
      px(fg, 17, 26, '#e11d48', 14, 5);
      px(fg, 19, 28, '#ffffff', 10, 2);
      if (motif === 'ojama_king') {
        px(fg, 15, 7, '#eab308', 18, 7);
        px(fg, 17, 4, '#fef08a', 4, 4);
        px(fg, 22, 3, '#fef08a', 4, 5);
        px(fg, 27, 4, '#fef08a', 4, 4);
      }
      break;
    }
    case 'ancient_gear_golem':
    case 'ancient_gear_soldier':
    case 'ancient_gear_beast':
      // Heavy rusted bronze steam-golem with glowing red visor & cog shoulder!
      px(fg, 11, 12, '#44403c', 26, 30);
      px(fg, 13, 14, '#78716c', 22, 24);
      px(fg, 15, 15, '#a8a29e', 10, 8);
      // Brass chest cogwheel
      fillEllipse(fg, 24, 26, 7, 7, '#92400e');
      fillEllipse(fg, 24, 26, 4, 4, '#f59e0b');
      px(fg, 23, 25, INK, 2, 2);
      // Spiked bronze arms
      px(fg, 4, 15, '#57534e', 7, 20);
      px(fg, 5, 16, '#b45309', 5, 6);
      px(fg, 37, 15, '#57534e', 7, 20);
      px(fg, 38, 16, '#b45309', 5, 6);
      // Armored head + crimson eye slit
      px(fg, 16, 6, '#57534e', 16, 9);
      px(fg, 18, 9, INK, 12, 4);
      px(fg, 20, 10, '#ef4444', 8, 2);
      px(fg, 23, 10, '#fef08a', 2, 2);
      break;
    case 'cyber_angel_benten':
    case 'cyber_angel_dakini':
    case 'cyber_blader':
      drawDetailedHero(
        fg,
        { suit: '#f8fafc', suitHi: '#ffffff', suitSh: '#94a3b8', accent: '#f472b6', skin: '#fde0c8', skinSh: '#d4a383', eye: '#38bdf8' },
        { wings: '#38bdf8', wingHi: '#ffffff', blade: motif === 'cyber_blader' }
      );
      break;
    case 'water_dragon':
    case 'hydrogeddon':
    case 'sea_serpent':
      drawDetailedDragon(
        fg,
        { hi: '#e0f2fe', base: '#38bdf8', shade: '#0369a1', wing: '#0284c7', wingHi: '#bae6fd', eye: '#facc15', beam: '#e0f2fe' },
        'water'
      );
      break;
    case 'dark_magician':
    case 'breaker_mage':
    case 'skilled_dark':
      drawDetailedHero(
        fg,
        {
          suit: motif === 'breaker_mage' ? '#b91c1c' : '#581c87',
          suitHi: motif === 'breaker_mage' ? '#ef4444' : '#9333ea',
          suitSh: '#1e1b4b',
          accent: '#38bdf8',
          skin: '#f5c49b',
          skinSh: '#c9885b',
          eye: '#ef4444',
        },
        { cape: '#3b0764', wizardHat: true, blade: motif === 'breaker_mage' }
      );
      // Glowing emerald magic rod
      if (motif !== 'breaker_mage') {
        px(fg, 37, 8, '#10b981', 3, 28);
        fillEllipse(fg, 38, 8, 4, 4, '#34d399');
        px(fg, 37, 7, '#ffffff', 2, 2);
      }
      break;
    case 'dark_magician_girl':
      drawDetailedHero(
        fg,
        { suit: '#1d4ed8', suitHi: '#60a5fa', suitSh: '#1e3a8a', accent: '#f472b6', skin: '#fde0c8', skinSh: '#d9a07b', eye: '#10b981' },
        { wizardHat: true }
      );
      // Golden hair locks
      px(fg, 15, 13, '#f59e0b', 5, 12);
      px(fg, 28, 13, '#f59e0b', 5, 12);
      px(fg, 16, 14, '#fef08a', 2, 7);
      break;
    case 'blue_eyes':
      drawDetailedDragon(
        fg,
        { hi: '#ffffff', base: '#e2e8f0', shade: '#64748b', wing: '#94a3b8', wingHi: '#ffffff', eye: '#38bdf8', beam: '#bae6fd' },
        'classic'
      );
      break;
    case 'vorse_raider':
      drawDetailedHero(
        fg,
        { suit: '#334155', suitHi: '#64748b', suitSh: '#0f172a', accent: '#dc2626', skin: '#64748b', skinSh: '#334155', eye: '#facc15' },
        { blade: true }
      );
      break;
    case 'sangan':
      fillEllipse(fg, 24, 25, 13, 12, '#713f12');
      fillEllipse(fg, 24, 23, 11, 10, '#a16207');
      // 3 iconic wide eyes!
      px(fg, 21, 15, '#ffffff', 6, 5);
      px(fg, 23, 16, '#ef4444', 2, 3);
      px(fg, 14, 23, '#ffffff', 6, 5);
      px(fg, 16, 24, INK, 2, 3);
      px(fg, 28, 23, '#ffffff', 6, 5);
      px(fg, 30, 24, INK, 2, 3);
      px(fg, 19, 31, '#ffffff', 10, 3);
      break;
    case 'man_eater_bug':
      fillEllipse(fg, 24, 28, 14, 10, '#991b1b');
      fillEllipse(fg, 24, 26, 11, 8, '#dc2626');
      px(fg, 14, 17, '#facc15', 20, 6);
      px(fg, 16, 13, '#fef08a', 4, 6);
      px(fg, 28, 13, '#fef08a', 4, 6);
      px(fg, 18, 23, '#ffffff', 12, 4);
      px(fg, 20, 24, INK, 2, 3);
      px(fg, 26, 24, INK, 2, 3);
      break;
    case 'roid_car':
    case 'drillroid':
      px(fg, 7, 20, '#b91c1c', 34, 15);
      px(fg, 9, 21, '#ef4444', 30, 8);
      px(fg, 13, 12, '#0284c7', 22, 10);
      px(fg, 15, 14, '#e0f2fe', 7, 5);
      px(fg, 26, 14, '#e0f2fe', 7, 5);
      px(fg, 18, 15, INK, 3, 3);
      px(fg, 28, 15, INK, 3, 3);
      fillEllipse(fg, 14, 36, 5, 5, '#1e293b');
      fillEllipse(fg, 34, 36, 5, 5, '#1e293b');
      px(fg, 13, 35, '#cbd5e1', 2, 2);
      px(fg, 33, 35, '#cbd5e1', 2, 2);
      if (motif === 'drillroid') {
        px(fg, 18, 26, '#eab308', 12, 6);
        px(fg, 21, 28, '#fef08a', 6, 3);
      }
      break;

    // ── SPELL RELICS ──
    case 'spell_vortex':
      fillEllipse(fg, 24, 24, 16, 16, '#7e22ce');
      fillEllipse(fg, 24, 24, 12, 12, '#0284c7');
      fillEllipse(fg, 24, 24, 8, 8, '#f97316');
      fillEllipse(fg, 24, 24, 4, 4, '#fef08a');
      px(fg, 10, 12, '#38bdf8', 9, 3);
      px(fg, 29, 33, '#facc15', 9, 3);
      break;
    case 'spell_lightning':
      px(fg, 21, 4, '#38bdf8', 8, 14);
      px(fg, 23, 4, '#ffffff', 3, 12);
      px(fg, 14, 17, '#facc15', 20, 7);
      px(fg, 18, 19, '#ffffff', 12, 3);
      px(fg, 19, 24, '#38bdf8', 8, 18);
      px(fg, 22, 24, '#ffffff', 3, 16);
      break;
    case 'spell_city':
      px(fg, 4, 14, '#334155', 11, 30);
      px(fg, 17, 6, '#475569', 14, 38);
      px(fg, 33, 16, '#334155', 11, 28);
      for (let y = 10; y < 38; y += 5) {
        px(fg, 20, y, '#fef08a', 3, 2);
        px(fg, 25, y, '#fef08a', 3, 2);
        if (y > 16) {
          px(fg, 7, y, '#38bdf8', 2, 2);
          px(fg, 37, y, '#38bdf8', 2, 2);
        }
      }
      break;
    case 'spell_ocean':
      fillEllipse(fg, 24, 14, 7, 7, '#fef08a');
      px(fg, 3, 24, '#0284c7', 42, 20);
      for (let x = 4; x < 42; x += 6) {
        px(fg, x, 24, '#e0f2fe', 4, 2);
        px(fg, x + 2, 31, '#7dd3fc', 3, 1);
      }
      break;
    case 'spell_pot':
      fillEllipse(fg, 24, 28, 14, 13, '#15803d');
      fillEllipse(fg, 24, 26, 12, 11, '#22c55e');
      px(fg, 15, 10, '#16a34a', 18, 6);
      px(fg, 17, 11, '#86efac', 12, 2);
      // Iconic manic Pot of Greed grin!
      px(fg, 15, 21, '#fef08a', 6, 4);
      px(fg, 27, 21, '#fef08a', 6, 4);
      px(fg, 17, 22, '#dc2626', 2, 2);
      px(fg, 29, 22, '#dc2626', 2, 2);
      px(fg, 14, 28, '#ffffff', 20, 6);
      for (let x = 16; x < 33; x += 3) px(fg, x, 28, INK, 1, 6);
      px(fg, 14, 31, INK, 20, 1);
      break;
    case 'spell_angel':
      px(fg, 4, 12, '#ffffff', 14, 18);
      px(fg, 6, 18, '#cbd5e1', 10, 2);
      px(fg, 30, 12, '#ffffff', 14, 18);
      px(fg, 32, 18, '#cbd5e1', 10, 2);
      px(fg, 20, 12, '#facc15', 8, 28);
      fillEllipse(fg, 24, 9, 6, 3, '#fef08a');
      break;
    case 'spell_ankh':
      fillEllipse(fg, 24, 14, 8, 8, '#eab308');
      fillEllipse(fg, 24, 14, 4, 4, '#38bdf8');
      px(fg, 21, 21, '#eab308', 6, 21);
      px(fg, 23, 21, '#fef08a', 2, 19);
      px(fg, 12, 24, '#eab308', 24, 6);
      px(fg, 14, 25, '#fef08a', 20, 2);
      break;
    case 'spell_typhoon':
      px(fg, 6, 9, '#e0f2fe', 36, 5);
      px(fg, 11, 16, '#bae6fd', 26, 5);
      px(fg, 15, 23, '#e0f2fe', 18, 5);
      px(fg, 19, 30, '#bae6fd', 10, 5);
      px(fg, 21, 36, '#ffffff', 6, 6);
      break;
    case 'spell_hole':
      fillEllipse(fg, 24, 24, 16, 16, '#38bdf8');
      fillEllipse(fg, 24, 24, 13, 13, '#6366f1');
      fillEllipse(fg, 24, 24, 10, 10, '#000000');
      break;
    case 'spell_crack':
      px(fg, 20, 4, '#000000', 8, 40);
      px(fg, 14, 14, '#000000', 20, 7);
      px(fg, 22, 12, '#f97316', 4, 26);
      px(fg, 23, 16, '#fef08a', 2, 16);
      break;
    case 'spell_banner':
    case 'spell_signal':
      px(fg, 13, 8, '#facc15', 22, 28);
      px(fg, 16, 11, '#dc2626', 16, 20);
      px(fg, 21, 15, '#fef08a', 6, 12);
      px(fg, 18, 19, '#fef08a', 12, 4);
      break;
    case 'spell_swords':
      px(fg, 10, 6, '#fef08a', 4, 34);
      px(fg, 7, 13, '#eab308', 10, 3);
      px(fg, 22, 4, '#ffffff', 4, 38);
      px(fg, 18, 11, '#facc15', 12, 3);
      px(fg, 34, 6, '#fef08a', 4, 34);
      px(fg, 31, 13, '#eab308', 10, 3);
      break;
    case 'spell_axe':
      px(fg, 22, 6, '#78350f', 4, 36);
      px(fg, 8, 9, '#94a3b8', 32, 13);
      px(fg, 10, 10, '#e2e8f0', 28, 4);
      px(fg, 11, 13, '#dc2626', 6, 6);
      px(fg, 31, 13, '#dc2626', 6, 6);
      break;

    // ── TRAP RELICS ──
    case 'trap_mirror':
      px(fg, 7, 11, '#e0f2fe', 34, 24);
      px(fg, 10, 14, '#38bdf8', 28, 18);
      px(fg, 15, 17, '#ffffff', 18, 12);
      px(fg, 19, 20, '#f472b6', 10, 6);
      break;
    case 'trap_armor':
      px(fg, 12, 10, '#94a3b8', 24, 26);
      px(fg, 15, 13, '#cbd5e1', 18, 10);
      px(fg, 18, 18, '#f97316', 12, 12);
      px(fg, 21, 21, '#fef08a', 6, 6);
      break;
    case 'trap_pit':
      fillEllipse(fg, 24, 28, 16, 11, '#78350f');
      fillEllipse(fg, 24, 29, 13, 8, '#000000');
      px(fg, 17, 10, '#facc15', 14, 12);
      break;
    case 'trap_grave':
      px(fg, 14, 11, '#64748b', 20, 29);
      px(fg, 16, 13, '#94a3b8', 16, 8);
      px(fg, 19, 18, '#e0f2fe', 10, 14);
      px(fg, 22, 21, '#a855f7', 4, 8);
      break;
    case 'trap_cylinder':
      px(fg, 7, 12, '#d97706', 13, 24);
      px(fg, 9, 13, '#fef08a', 4, 20);
      px(fg, 9, 12, '#020617', 9, 5);
      px(fg, 28, 12, '#d97706', 13, 24);
      px(fg, 30, 13, '#fef08a', 4, 20);
      px(fg, 30, 12, '#38bdf8', 9, 5);
      px(fg, 31, 6, '#e0f2fe', 7, 7);
      break;
    case 'sacred_beast_uria':
      // Scarlet fiery serpent dragon with gold chest plates & ember spikes
      px(fg, 10, 6, '#facc15', 5, 11);
      px(fg, 33, 6, '#facc15', 5, 11);
      px(fg, 13, 12, '#dc2626', 22, 14);
      px(fg, 17, 15, '#991b1b', 14, 18);
      px(fg, 18, 22, '#facc15', 12, 8);
      px(fg, 16, 15, '#fef08a', 4, 3);
      px(fg, 28, 15, '#fef08a', 4, 3);
      px(fg, 8, 20, '#f97316', 9, 14);
      px(fg, 31, 20, '#f97316', 9, 14);
      px(fg, 20, 32, '#ef4444', 8, 12);
      break;
    case 'sacred_beast_hamon':
      // Golden thunder dragon-fiend with crystalline lightning wings
      px(fg, 6, 10, '#facc15', 11, 18);
      px(fg, 31, 10, '#facc15', 11, 18);
      px(fg, 8, 13, '#fef08a', 5, 11);
      px(fg, 35, 13, '#fef08a', 5, 11);
      px(fg, 16, 8, '#eab308', 16, 14);
      px(fg, 19, 12, '#38bdf8', 3, 3);
      px(fg, 26, 12, '#38bdf8', 3, 3);
      px(fg, 17, 22, '#ca8a04', 14, 16);
      px(fg, 21, 24, '#fef9c3', 6, 8);
      break;
    case 'sacred_beast_raviel':
      // Deep cobalt demon titan with horned crown & spectral wings
      px(fg, 9, 6, '#38bdf8', 5, 10);
      px(fg, 34, 6, '#38bdf8', 5, 10);
      px(fg, 6, 15, '#1e3a8a', 11, 16);
      px(fg, 31, 15, '#1e3a8a', 11, 16);
      px(fg, 15, 11, '#1d4ed8', 18, 24);
      px(fg, 19, 14, '#fef08a', 3, 3);
      px(fg, 26, 14, '#fef08a', 3, 3);
      px(fg, 20, 21, '#60a5fa', 8, 9);
      px(fg, 16, 35, '#0f172a', 16, 8);
      break;
    case 'cyberdark_dragon':
      // Armored obsidian cybernetic dragon with crimson core & metallic blades
      px(fg, 6, 11, '#334155', 10, 17);
      px(fg, 32, 11, '#334155', 10, 17);
      px(fg, 8, 13, '#94a3b8', 4, 12);
      px(fg, 36, 13, '#94a3b8', 4, 12);
      px(fg, 16, 10, '#1e293b', 16, 22);
      px(fg, 19, 13, '#ef4444', 3, 3);
      px(fg, 26, 13, '#ef4444', 3, 3);
      px(fg, 21, 21, '#dc2626', 6, 6);
      px(fg, 15, 32, '#475569', 18, 9);
      break;
    case 'neo_spacian_dolphin':
      // Cyan aquatic cosmic dolphin warrior with neon fins & visor
      fillEllipse(fg, 24, 21, 10, 13, '#0284c7');
      fillEllipse(fg, 24, 20, 7, 9, '#38bdf8');
      px(fg, 22, 6, '#7dd3fc', 4, 7);
      px(fg, 8, 21, '#0ea5e9', 7, 7);
      px(fg, 33, 21, '#0ea5e9', 7, 7);
      px(fg, 20, 14, '#facc15', 8, 3);
      px(fg, 21, 23, '#e0f2fe', 6, 6);
      break;
    case 'monarch_mobius':
      // Glacial frost armor monarch with horned helm & ice mantle
      px(fg, 9, 10, '#1e3a8a', 30, 28);
      px(fg, 15, 7, '#bae6fd', 18, 11);
      px(fg, 11, 5, '#e0f2fe', 4, 7);
      px(fg, 33, 5, '#e0f2fe', 4, 7);
      px(fg, 20, 12, '#ef4444', 3, 2);
      px(fg, 25, 12, '#ef4444', 3, 2);
      px(fg, 17, 19, '#38bdf8', 14, 13);
      px(fg, 21, 22, '#f8fafc', 6, 7);
      break;
    case 'arcana_force_world':
      // Tarot ring aureole around white-gold celestial arbiter
      fillEllipse(fg, 24, 23, 17, 17, '#eab308');
      fillEllipse(fg, 24, 23, 14, 14, '#1e1b4b');
      px(fg, 21, 10, '#f8fafc', 6, 25);
      px(fg, 12, 17, '#e2e8f0', 24, 5);
      px(fg, 22, 13, '#38bdf8', 4, 3);
      px(fg, 21, 20, '#facc15', 6, 6);
      break;
    case 'summoned_skull':
      // Horned purple-bone archfiend with crackling violet lightning
      px(fg, 10, 6, '#e2e8f0', 4, 10);
      px(fg, 34, 6, '#e2e8f0', 4, 10);
      px(fg, 15, 9, '#f1f5f9', 18, 13);
      px(fg, 18, 14, '#dc2626', 4, 3);
      px(fg, 26, 14, '#dc2626', 4, 3);
      px(fg, 19, 19, '#1e293b', 10, 3);
      px(fg, 11, 22, '#6b21a8', 26, 18);
      px(fg, 16, 25, '#a855f7', 16, 11);
      px(fg, 7, 17, '#fef08a', 4, 9);
      px(fg, 37, 17, '#fef08a', 4, 9);
      break;
    case 'celtic_guardian':
      drawDetailedHero(
        fg,
        { suit: '#15803d', suitHi: '#22c55e', suitSh: '#14532d', accent: '#facc15', skin: '#f5c49b', skinSh: '#c9885b', eye: '#38bdf8' },
        { cape: '#166534', blade: true }
      );
      px(fg, 16, 8, '#eab308', 16, 4);
      break;
    case 'mystical_elf':
      drawDetailedHero(
        fg,
        { suit: '#0284c7', suitHi: '#7dd3fc', suitSh: '#0c4a6e', accent: '#fef08a', skin: '#fde0c8', skinSh: '#d9a07b', eye: '#10b981' },
        { cape: '#0369a1' }
      );
      px(fg, 14, 11, '#bae6fd', 4, 10);
      px(fg, 30, 11, '#bae6fd', 4, 10);
      break;
    case 'la_jinn':
      // Mystical genie emerging from golden oil lamp
      px(fg, 12, 34, '#ca8a04', 24, 7);
      px(fg, 16, 31, '#facc15', 16, 4);
      px(fg, 15, 13, '#0e7490', 18, 18);
      px(fg, 18, 15, '#22d3ee', 12, 11);
      px(fg, 19, 18, '#fef08a', 3, 2);
      px(fg, 26, 18, '#fef08a', 3, 2);
      px(fg, 19, 9, '#facc15', 10, 5);
      px(fg, 22, 7, '#ef4444', 4, 3);
      break;
    case 'lord_of_d':
      drawDetailedHero(
        fg,
        { suit: '#1e1b4b', suitHi: '#4338ca', suitSh: '#0f172a', accent: '#facc15', skin: '#f5c49b', skinSh: '#c9885b', eye: '#38bdf8' },
        { cape: '#312e81', wizardHat: true }
      );
      px(fg, 15, 8, '#e2e8f0', 18, 4);
      break;
    case 'dragon_flute':
      px(fg, 8, 22, '#ca8a04', 32, 6);
      px(fg, 10, 23, '#fef08a', 28, 2);
      for (let x = 14; x < 34; x += 4) px(fg, x, 24, '#0f172a', 2, 2);
      fillEllipse(fg, 16, 14, 5, 5, '#38bdf8');
      fillEllipse(fg, 32, 14, 5, 5, '#a855f7');
      px(fg, 20, 11, '#ffffff', 8, 5);
      break;
    case 'change_of_heart':
      // Classic angelic light wing + shadowed bat wing split heart
      px(fg, 8, 11, '#f8fafc', 14, 20);
      px(fg, 26, 11, '#4c1d95', 14, 20);
      fillEllipse(fg, 24, 23, 9, 9, '#ec4899');
      fillEllipse(fg, 24, 21, 5, 5, '#fbcfe8');
      px(fg, 23, 25, '#be185d', 2, 10);
      break;
    case 'card_destruction':
      // Whirling shredded duel cards spiraling into crimson vortex
      fillEllipse(fg, 24, 24, 15, 15, '#7f1d1d');
      fillEllipse(fg, 24, 24, 9, 9, '#ef4444');
      px(fg, 10, 10, '#f8fafc', 9, 13);
      px(fg, 29, 12, '#fde047', 9, 13);
      px(fg, 14, 27, '#e2e8f0', 10, 12);
      px(fg, 27, 26, '#bae6fd', 9, 12);
      break;
    case 'ritual_illusion':
      fillEllipse(fg, 24, 24, 15, 15, '#1e3a8a');
      fillEllipse(fg, 24, 24, 11, 11, '#38bdf8');
      fillEllipse(fg, 24, 24, 6, 6, '#0f172a');
      px(fg, 22, 10, '#fef08a', 4, 28);
      px(fg, 10, 22, '#fef08a', 28, 4);
      break;
    case 'hane_hane':
      // Winged furry round creature with pink ears
      px(fg, 6, 14, '#f8fafc', 10, 14);
      px(fg, 32, 14, '#f8fafc', 10, 14);
      fillEllipse(fg, 24, 26, 11, 10, '#92400e');
      fillEllipse(fg, 24, 24, 9, 8, '#d97706');
      px(fg, 19, 21, '#ffffff', 3, 3);
      px(fg, 26, 21, '#ffffff', 3, 3);
      px(fg, 20, 22, INK, 1, 2);
      px(fg, 27, 22, INK, 1, 2);
      break;
    case 'aqua_madoor':
      // Ocean sorcerer wrapped in surging blue water shield
      drawDetailedHero(
        fg,
        { suit: '#0369a1', suitHi: '#38bdf8', suitSh: '#0c4a6e', accent: '#bae6fd', skin: '#93c5fd', skinSh: '#3b82f6', eye: '#fef08a' },
        { cape: '#075985' }
      );
      px(fg, 7, 30, '#38bdf8', 34, 8);
      px(fg, 10, 32, '#e0f2fe', 28, 3);
      break;
    case 'trap_shield':
    default:
      fillEllipse(fg, 24, 24, 14, 16, '#eab308');
      fillEllipse(fg, 24, 24, 10, 12, '#be185d');
      px(fg, 22, 16, '#fef08a', 4, 16);
      px(fg, 17, 22, '#fef08a', 14, 4);
      break;
  }
}

function drawBorderFrame(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = INK;
  ctx.fillRect(2, 2, 44, 1);
  ctx.fillRect(2, 45, 44, 1);
  ctx.fillRect(2, 2, 1, 44);
  ctx.fillRect(45, 2, 1, 44);

  ctx.fillStyle = '#f8f8f0';
  ctx.fillRect(1, 1, 46, 1);
  ctx.fillRect(1, 46, 46, 1);
  ctx.fillRect(1, 1, 1, 46);
  ctx.fillRect(46, 1, 1, 46);

  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, 48, 1);
  ctx.fillRect(0, 47, 48, 1);
  ctx.fillRect(0, 0, 1, 48);
  ctx.fillRect(47, 0, 1, 48);
}

function drawEmblemPlaceholderFg(
  fg: CanvasRenderingContext2D,
  attribute: string,
  frame: CardFrame,
  monsterType?: string
): void {
  const accent = ATTR_COLOR[attribute] ?? '#94a3b8';
  // Clean octagonal GBA crest medallion
  fillEllipse(fg, 24, 22, 13, 13, '#1e293b');
  fillEllipse(fg, 24, 22, 11, 11, '#334155');
  fillEllipse(fg, 24, 22, 8, 8, accent);

  // Distinct tiny pixel silhouette inside medallion by Card Frame / Monster Type
  if (frame === 'spell') {
    px(fg, 20, 15, '#fef08a', 8, 13);
    px(fg, 22, 17, '#ffffff', 4, 9);
  } else if (frame === 'trap') {
    fillEllipse(fg, 24, 22, 6, 4, '#ffffff');
    px(fg, 23, 20, '#0f172a', 2, 4);
  } else if (frame === 'fusion') {
    px(fg, 19, 17, '#e879f9', 4, 10);
    px(fg, 25, 17, '#38bdf8', 4, 10);
    px(fg, 22, 20, '#ffffff', 4, 4);
  } else if (frame === 'ritual') {
    px(fg, 23, 15, '#fef08a', 2, 14);
    px(fg, 17, 21, '#fef08a', 14, 2);
    px(fg, 21, 19, '#ffffff', 6, 6);
  } else if (monsterType === 'Dragon' || monsterType === 'Sea Serpent' || monsterType === 'Wyrm') {
    px(fg, 20, 16, '#ffffff', 8, 6);
    px(fg, 22, 22, '#fef08a', 5, 5);
    px(fg, 17, 17, '#cbd5e1', 3, 6);
    px(fg, 28, 17, '#cbd5e1', 3, 6);
  } else if (monsterType === 'Spellcaster' || monsterType === 'Fairy') {
    px(fg, 23, 15, '#fef08a', 2, 13);
    fillEllipse(fg, 24, 17, 4, 3, '#ffffff');
  } else if (monsterType === 'Machine') {
    fillEllipse(fg, 24, 22, 6, 6, '#e2e8f0');
    px(fg, 22, 20, '#0f172a', 4, 4);
  } else {
    // Classic Millennium diamond emblem
    px(fg, 23, 15, '#fef08a', 2, 14);
    px(fg, 21, 17, '#fef08a', 6, 10);
    px(fg, 19, 19, '#fef08a', 10, 6);
    px(fg, 22, 20, '#ffffff', 4, 4);
  }

  // Crisp Millennium crest plinth under medallion
  px(fg, 14, 37, '#0f172a', 20, 6);
  px(fg, 15, 38, '#ca8a04', 18, 4);
  px(fg, 18, 39, '#fef08a', 12, 2);
  px(fg, 22, 37, '#ffffff', 4, 2);
}

export function getCardArtCanvas(
  motif: ArtMotif,
  attribute = 'DARK',
  frame: CardFrame = 'normal',
  monsterType?: string
): HTMLCanvasElement {
  const cacheKey =
    motif === 'emblem_placeholder'
      ? `emblem_${attribute}_${frame}_${monsterType ?? 'gen'}`
      : motif;
  const hit = artCache.get(cacheKey);
  if (hit) return hit;

  const { canvas, ctx } = createPixelCanvas(CARD_ART_SIZE, CARD_ART_SIZE);

  // 1. Electric Konami GBC jewel-tone dithered backgrounds (dithering cleanly into pure #000000 corners)
  if (motif === 'emblem_placeholder') {
    if (attribute === 'FIRE') drawDitherBurst(ctx, '#ffd898', '#c2410c', '#450a0a', false);
    else if (attribute === 'WATER') drawDitherBurst(ctx, '#bae6fd', '#0369a1', '#082f49', false);
    else if (attribute === 'WIND') drawDitherBurst(ctx, '#bbf7d0', '#15803d', '#052e16', false);
    else if (attribute === 'EARTH') drawDitherBurst(ctx, '#fde68a', '#92400e', '#451a03', false);
    else if (attribute === 'LIGHT') drawDitherBurst(ctx, '#fef9c3', '#ca8a04', '#422006', false);
    else if (frame === 'spell' || attribute === 'SPELL') drawDitherBurst(ctx, '#ccfbf1', '#0f766e', '#042f2e', false);
    else if (frame === 'trap' || attribute === 'TRAP') drawDitherBurst(ctx, '#fce7f3', '#9d174d', '#500724', false);
    else drawDitherBurst(ctx, '#e9d5ff', '#6b21a8', '#2e1065', false);
  } else if (
    motif.includes('flame') ||
    motif === 'winged_wingman' ||
    motif === 'vorse_raider' ||
    motif === 'spell_axe' ||
    motif === 'red_eyes' ||
    motif === 'slifer_sky_dragon' ||
    motif === 'sacred_beast_uria' ||
    motif === 'volcanic_doomfire' ||
    motif === 'evil_hero'
  ) {
    drawDitherBurst(ctx, '#fff8a0', '#ff3018', '#980808', true);
  } else if (
    motif.includes('winged_hero') ||
    motif.includes('armed_dragon') ||
    motif === 'spell_pot' ||
    motif === 'seal_orichalcos' ||
    motif === 'buster_blader'
  ) {
    drawDitherBurst(ctx, '#c8ffb8', '#00d840', '#006820', true);
  } else if (
    motif.includes('cyber') ||
    motif.includes('water') ||
    motif === 'hydrogeddon' ||
    motif === 'sea_serpent' ||
    motif === 'blue_eyes' ||
    motif === 'spell_typhoon' ||
    motif === 'obelisk_tormentor' ||
    motif === 'sacred_beast_raviel' ||
    motif === 'neo_spacian_dolphin' ||
    motif === 'monarch_mobius' ||
    motif === 'destiny_hero'
  ) {
    drawDitherBurst(ctx, '#d0f8ff', '#0098f8', '#003890', true);
  } else if (
    motif.includes('dark') ||
    motif === 'breaker_mage' ||
    motif === 'skilled_dark' ||
    motif === 'sangan' ||
    motif === 'spell_vortex' ||
    motif === 'spell_hole' ||
    motif === 'yubel' ||
    motif === 'relinquished' ||
    motif === 'harpie_lady' ||
    motif === 'cyberdark_dragon' ||
    motif === 'summoned_skull' ||
    motif === 'la_jinn' ||
    motif === 'lord_of_d' ||
    motif === 'ritual_illusion'
  ) {
    drawDitherBurst(ctx, '#ffd0ff', '#d020e8', '#580888', true);
  } else if (
    motif.startsWith('trap_') ||
    motif === 'change_of_heart' ||
    motif === 'card_destruction'
  ) {
    drawDitherBurst(ctx, '#ffd0e8', '#f01878', '#700038', true);
  } else if (motif === 'aqua_madoor' || motif === 'mystical_elf' || motif === 'dragon_flute') {
    drawDitherBurst(ctx, '#d0f8ff', '#0098f8', '#003890', true);
  } else if (motif === 'celtic_guardian' || motif === 'hane_hane') {
    drawDitherBurst(ctx, '#c8ffb8', '#00d840', '#006820', true);
  } else if (motif === 'spell_city') {
    drawDitherSky(ctx, '#002878', '#2058d8', '#7020b8');
  } else if (motif === 'spell_ocean') {
    drawDitherSky(ctx, '#b8f8ff', '#00a8f8', '#003898');
  } else if (motif.includes('ojama') || motif === 'crystal_beast' || motif === 'rainbow_dragon' || motif === 'toon_world') {
    drawDitherBurst(ctx, '#fff8a8', '#ff2898', '#800848', true);
  } else if (
    motif.includes('ancient') ||
    motif.includes('earth') ||
    motif === 'wild_hero_orange' ||
    motif === 'spell_crack' ||
    motif === 'fossil_warrior' ||
    motif === 'ra_winged_dragon' ||
    motif === 'sacred_beast_hamon' ||
    motif === 'arcana_force_world' ||
    motif === 'exodia'
  ) {
    drawDitherBurst(ctx, '#fff098', '#e88000', '#682800', true);
  } else {
    drawDitherBurst(ctx, '#fff8b8', '#2068f8', '#082070', true);
  }

  // Crisp opaque 1px arcade sparkle crosses (zero alpha blur)
  drawSparkles(ctx, '#f8f8f0', [
    [8, 9],
    [39, 10],
    [9, 38],
  ]);

  // 2. Render monster/relic onto isolated layer -> GBC ink & dither pass -> crisp 1px #000000 outline!
  const { canvas: fgRaw, ctx: fgCtx } = createPixelCanvas(CARD_ART_SIZE, CARD_ART_SIZE);
  if (motif === 'emblem_placeholder') {
    drawEmblemPlaceholderFg(fgCtx, attribute, frame, monsterType);
  } else {
    drawForeground(fgCtx, motif);
  }
  applyGbcInkAndDitherPass(fgRaw);
  const fgOutlined = applyPixelOutline(fgRaw, INK, false);
  ctx.drawImage(fgOutlined, 0, 0);

  // 3. Exact Konami GBC 3px jewel-case inner card border (#000000 / #f8f8f0 / #000000)
  drawBorderFrame(ctx);

  artCache.set(cacheKey, canvas);
  return canvas;
}

/**
 * Renders the exact same 48x48 card illustration in authentic 4-shade Super Game Boy (SGB)
 * Monochrome with 4x4 Bayer dithering (matching Konami's Dark Duel Stories SGB palette)
 * for side-by-side ink & silhouette value inspection in the Pixel Lab.
 */
export function getCardArtSgbMonoCanvas(
  motif: ArtMotif,
  attribute = 'DARK',
  frame: CardFrame = 'normal',
  monsterType?: string
): HTMLCanvasElement {
  const cacheKey =
    motif === 'emblem_placeholder'
      ? `emblem_${attribute}_${frame}_${monsterType ?? 'gen'}`
      : motif;
  const hit = sgbCache.get(cacheKey);
  if (hit) return hit;

  const src = getCardArtCanvas(motif, attribute, frame, monsterType);
  const { canvas, ctx } = createPixelCanvas(CARD_ART_SIZE, CARD_ART_SIZE);
  ctx.drawImage(src, 0, 0);

  const img = ctx.getImageData(0, 0, CARD_ART_SIZE, CARD_ART_SIZE);
  const d = img.data;
  // Classic Konami SGB 4-shade green-slate ramp
  const SGB: [number, number, number][] = [
    [8, 16, 16],
    [56, 84, 76],
    [136, 168, 152],
    [232, 240, 224],
  ];

  for (let y = 0; y < CARD_ART_SIZE; y++) {
    for (let x = 0; x < CARD_ART_SIZE; x++) {
      const p = (y * CARD_ART_SIZE + x) * 4;
      const lum = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
      // Keep borders razor-pure without dithering
      const isBorder = x <= 2 || x >= 45 || y <= 2 || y >= 45;
      const b = isBorder ? 0 : (BAYER4[y & 3][x & 3] / 16 - 0.5) * 0.22;
      const v = Math.max(0, Math.min(0.999, lum + b));
      const shade = lum === 0 ? 0 : lum > 0.94 ? 3 : Math.floor(v * 4);
      const [sr, sg, sb] = SGB[shade];
      d[p] = sr;
      d[p + 1] = sg;
      d[p + 2] = sb;
      d[p + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  sgbCache.set(cacheKey, canvas);
  return canvas;
}
