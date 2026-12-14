/**
 * Authentic 16-Bit GBA & Card-Duel 30-Second Opening Sequence Renderer (1280x720 16:9).
 *
 * - BOOT_CREDIT (~1.8s): 4x integer-scaled 320x180 GBA cyber-grid & Duel Disk crest.
 * - BOOT_VISTA (30.0s): 6-act Yu-Gi-Oh! GX opening featuring real playable duel boards,
 *   cards drawn from decks, spells/traps flipping, Fusion summons, and monster battles:
 *     Act 1 (0.0s - 5.0s):   Duel Academy Island golden sunrise aerial pan
 *     Act 2 (5.0s - 10.5s):  Academy Harbor walk-on & Opening Hand Draw (Jaden vs Chazz)
 *     Act 3 (10.5s - 16.0s): Jaden vs Crowler — Poly -> Flame Wingman + Skyscraper vs Ancient Gear Golem
 *     Act 4 (16.0s - 21.5s): Rival Duels — Chazz (Armed Dragon LV10) & Zane (Power Bond -> Cyber End Dragon)
 *     Act 5 (21.5s - 26.5s): Shadow Duel — Sacred Beasts (Uria/Hamon/Raviel) & Yubel vs Neos
 *     Act 6 (26.5s - 30.0s): Dawn Horizon, Winged Kuriboh & Neos Card Fan -> Title Reveal
 */

import { NPCS } from '../data/npcs';
import { getCard, type CardFrame } from '../data/tcgCards';
import type { CharacterAppearance } from '../types/game';
import { FRAME_PALETTE, getCardArtCanvas } from './cardArtRenderer';
import { getDuelSprite, getOverworldSprite, getTachieSprite } from './characterRenderer';

export const STARTUP_W = 1280;
export const STARTUP_H = 720;
const PIXEL_W = 320;
const PIXEL_H = 180;
export const CINEMATIC_DURATION_SEC = 30;

export type StartupStage = 'BOOT_CREDIT' | 'BOOT_VISTA' | 'PRESS_START' | 'MAIN_MENU';

export type IntroChapterId =
  | 'aerial_island'
  | 'three_dorms'
  | 'jaden_ignition'
  | 'hero_clash'
  | 'cyber_rivalry'
  | 'title_reveal';

export interface CinematicCue {
  id: IntroChapterId;
  startSec: number;
  endSec: number;
  chapterLabel: string;
  headline: string;
  subtext: string;
  accentHex: string;
}

export const CINEMATIC_CUES: CinematicCue[] = [
  {
    id: 'aerial_island',
    startSec: 0,
    endSec: 5.0,
    chapterLabel: 'DUEL ACADEMY ISLAND',
    headline: 'DUEL ACADEMY ISLAND',
    subtext: 'SOUTHERN SEAS — ENTRANCE DAY',
    accentHex: '#38bdf8',
  },
  {
    id: 'three_dorms',
    startSec: 5.0,
    endSec: 10.5,
    chapterLabel: 'DRAW PHASE',
    headline: 'SLIFER RED · RA YELLOW · OBELISK BLUE',
    subtext: 'SET YOUR DUEL DISK — DRAW 5 CARDS!',
    accentHex: '#f59e0b',
  },
  {
    id: 'jaden_ignition',
    startSec: 10.5,
    endSec: 16.0,
    chapterLabel: 'ENTRANCE EXAM DUEL',
    headline: 'POLYMERIZATION -> FLAME WINGMAN!',
    subtext: 'SKYSCRAPER BOOSTS ATK TO 3100 AGAINST ANCIENT GEAR GOLEM!',
    accentHex: '#f97316',
  },
  {
    id: 'hero_clash',
    startSec: 16.0,
    endSec: 21.5,
    chapterLabel: 'ACADEMY RIVALS',
    headline: 'ARMED DRAGON LV10 & CYBER END DRAGON',
    subtext: 'HERO SIGNAL & SHINING FLARE WINGMAN ANSWER THE CHALLENGE!',
    accentHex: '#38bdf8',
  },
  {
    id: 'cyber_rivalry',
    startSec: 21.5,
    endSec: 26.5,
    chapterLabel: 'SHADOW DUEL',
    headline: 'THE SACRED BEASTS & YUBEL',
    subtext: 'ELEMENTAL HERO NEOS STANDS FIRM ON THE FIELD!',
    accentHex: '#c084fc',
  },
  {
    id: 'title_reveal',
    startSec: 26.5,
    endSec: 30.0,
    chapterLabel: 'YU-GI-OH! GX',
    headline: 'YU-GI-OH! GX: DUELIST UNBOUND',
    subtext: 'GET YOUR GAME ON!',
    accentHex: '#fde047',
  },
];

export function getCinematicCue(elapsedSec: number): CinematicCue {
  for (const cue of CINEMATIC_CUES) {
    if (elapsedSec >= cue.startSec && elapsedSec < cue.endSec) {
      return cue;
    }
  }
  return CINEMATIC_CUES[CINEMATIC_CUES.length - 1];
}

/* ============================================================================
 * OFFICIAL ART & CARD METADATA CACHE
 * ============================================================================ */
type IntroArtKey =
  | 'avian'
  | 'burstinatrix'
  | 'polymerization'
  | 'skyscraper'
  | 'hero_signal'
  | 'flame_wingman'
  | 'shining_flare'
  | 'neos'
  | 'winged_kuriboh'
  | 'ancient_gear'
  | 'armed_lv10'
  | 'cyber_dragon'
  | 'power_bond'
  | 'cyber_end'
  | 'yubel'
  | 'uria'
  | 'hamon'
  | 'raviel';

const INTRO_CARD_PASSCODES: Record<IntroArtKey, string> = {
  avian: '21844576',
  burstinatrix: '58932615',
  polymerization: '24094653',
  skyscraper: '63035430',
  hero_signal: '22020907',
  flame_wingman: '35809262',
  shining_flare: '25366484',
  neos: '89943723',
  winged_kuriboh: '57116033',
  ancient_gear: '83104731',
  armed_lv10: '59464593',
  cyber_dragon: '70095154',
  power_bond: '37630732',
  cyber_end: '01546123',
  yubel: '78371393',
  uria: '06007213',
  hamon: '32491822',
  raviel: '69890967',
};

const INTRO_ART_URLS: Record<IntroArtKey, string> = {
  avian: `/api/card-art/${INTRO_CARD_PASSCODES.avian}`,
  burstinatrix: `/api/card-art/${INTRO_CARD_PASSCODES.burstinatrix}`,
  polymerization: `/api/card-art/${INTRO_CARD_PASSCODES.polymerization}`,
  skyscraper: `/api/card-art/${INTRO_CARD_PASSCODES.skyscraper}`,
  hero_signal: `/api/card-art/${INTRO_CARD_PASSCODES.hero_signal}`,
  flame_wingman: `/api/card-art/${INTRO_CARD_PASSCODES.flame_wingman}`,
  shining_flare: `/api/card-art/${INTRO_CARD_PASSCODES.shining_flare}`,
  neos: `/api/card-art/${INTRO_CARD_PASSCODES.neos}`,
  winged_kuriboh: `/api/card-art/${INTRO_CARD_PASSCODES.winged_kuriboh}`,
  ancient_gear: `/api/card-art/${INTRO_CARD_PASSCODES.ancient_gear}`,
  armed_lv10: `/api/card-art/${INTRO_CARD_PASSCODES.armed_lv10}`,
  cyber_dragon: `/api/card-art/${INTRO_CARD_PASSCODES.cyber_dragon}`,
  power_bond: `/api/card-art/${INTRO_CARD_PASSCODES.power_bond}`,
  cyber_end: `/api/card-art/${INTRO_CARD_PASSCODES.cyber_end}`,
  yubel: `/api/card-art/${INTRO_CARD_PASSCODES.yubel}`,
  uria: `/api/card-art/${INTRO_CARD_PASSCODES.uria}`,
  hamon: `/api/card-art/${INTRO_CARD_PASSCODES.hamon}`,
  raviel: `/api/card-art/${INTRO_CARD_PASSCODES.raviel}`,
};

const imageCache: Partial<Record<IntroArtKey, HTMLImageElement>> = {};
let preloadTriggered = false;

export function preloadIntroShowImages(): void {
  if (typeof window === 'undefined' || preloadTriggered) return;
  preloadTriggered = true;
  (Object.keys(INTRO_ART_URLS) as IntroArtKey[]).forEach((key) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const src = INTRO_ART_URLS[key];
    img.onerror = () => {
      const match = src.match(/\/api\/card-art\/(\d+)/);
      if (match && !img.dataset.retried) {
        img.dataset.retried = '1';
        img.src = `https://images.ygoprodeck.com/images/cards_cropped/${Number(match[1])}.jpg`;
      }
    };
    img.src = src;
    imageCache[key] = img;
  });
}

function getReadyArt(key: IntroArtKey): HTMLImageElement | null {
  if (!preloadTriggered) preloadIntroShowImages();
  const img = imageCache[key];
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

const CAST_BY_ID: Record<string, Partial<CharacterAppearance>> = {};
for (const npc of NPCS) {
  if (
    npc.id === 'jaden' ||
    npc.id === 'syrus' ||
    npc.id === 'bastion' ||
    npc.id === 'alexis' ||
    npc.id === 'chazz' ||
    npc.id === 'zane' ||
    npc.id === 'crowler'
  ) {
    CAST_BY_ID[npc.id] = npc.appearance;
  }
}

function getCastAppearance(id: string): Partial<CharacterAppearance> {
  return CAST_BY_ID[id] ?? NPCS[0].appearance;
}

/* ============================================================================
 * MATH HELPERS
 * ============================================================================ */
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ============================================================================
 * CRISP 320x180 GBA PIXEL-ART BACKDROP (BOOT_CREDIT, PRESS_START, MAIN_MENU, STAGE)
 * ============================================================================ */
let pixelBufferCanvas: HTMLCanvasElement | null = null;
function getPixelBuffer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!pixelBufferCanvas) {
    pixelBufferCanvas = document.createElement('canvas');
    pixelBufferCanvas.width = PIXEL_W;
    pixelBufferCanvas.height = PIXEL_H;
  }
  const ctx = pixelBufferCanvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  return { canvas: pixelBufferCanvas, ctx };
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  w = 1,
  h = 1
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  ctx.fillStyle = color;
  for (let steps = 0; steps < 600; steps++) {
    ctx.fillRect(ix0, iy0, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

function drawSteppedSky(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  palette: [string, string, string, string]
): void {
  const bands = 4;
  const bandH = Math.ceil(horizonY / bands);
  for (let b = 0; b < bands; b++) {
    const yStart = b * bandH;
    const h = Math.min(bandH, horizonY - yStart);
    if (h <= 0) break;
    px(ctx, 0, yStart, palette[b], PIXEL_W, h);
    if (b < bands - 1) {
      const nextCol = palette[b + 1];
      for (let x = 0; x < PIXEL_W; x += 2) {
        px(ctx, x, yStart + h - 2, nextCol, 1, 1);
        px(ctx, x + 1, yStart + h - 1, nextCol, 1, 1);
      }
    }
  }
}

function drawCyberGridLayer(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  frame: number,
  dimmed: boolean,
  accentHex = '#38bdf8',
  gridHex = '#1859b8'
): void {
  const floorH = PIXEL_H - horizonY;
  px(ctx, 0, horizonY, dimmed ? '#030b19' : '#04122a', PIXEL_W, floorH);

  const gridCol = dimmed ? '#0f366e' : gridHex;
  const gridHi = dimmed ? '#1854a8' : accentHex;
  const cx = 160;
  for (let i = -8; i <= 8; i++) {
    const bottomX = cx + i * 38;
    drawPixelLine(ctx, cx + i * 4, horizonY, bottomX, PIXEL_H, i === 0 ? gridHi : gridCol, 1);
  }

  const scrollPhase = (frame % 16) / 16;
  for (let row = 0; row < 10; row++) {
    const t = (row + scrollPhase) / 10;
    const y = Math.floor(horizonY + Math.pow(t, 1.85) * floorH);
    if (y >= horizonY && y < PIXEL_H) {
      px(ctx, 0, y, t > 0.5 ? gridHi : gridCol, PIXEL_W, 1);
    }
  }

  px(ctx, 0, horizonY - 1, dimmed ? '#1d4ed8' : gridHi, PIXEL_W, 2);
}

function drawDuelAcademySilhouette(
  ctx: CanvasRenderingContext2D,
  yOffset = 0,
  xShift = 0,
  palette: { volA: string; volB: string; ridge: string; dome: string; trim: string } = {
    volA: '#0c234a',
    volB: '#071733',
    ridge: '#103566',
    dome: '#1d4ed8',
    trim: '#38bdf8',
  }
): void {
  for (let row = 0; row < 44; row++) {
    const ry = 36 + row + yOffset;
    const leftX = 112 - Math.floor(row * 1.45) + xShift;
    const rightX = 208 + Math.floor(row * 1.35) + xShift;
    if (row < 6) {
      px(ctx, 152 - row + xShift, ry, palette.volA, 16 + row * 2, 1);
      px(ctx, 162 - row + xShift, ry, palette.volB, 10 + row, 1);
    } else {
      px(ctx, leftX, ry, palette.volA, rightX - leftX, 1);
      px(ctx, 160 + xShift, ry, palette.volB, rightX - (160 + xShift), 1);
    }
  }

  px(ctx, 44 + xShift, 84 + yOffset, palette.ridge, 232, 26);
  px(ctx, 56 + xShift, 78 + yOffset, palette.dome, 188, 12);
  px(ctx, 72 + xShift, 70 + yOffset, palette.ridge, 120, 10);

  px(ctx, 48 + xShift, 68 + yOffset, palette.dome, 24, 14);
  px(ctx, 54 + xShift, 64 + yOffset, palette.trim, 12, 4);

  const domeX = 148 + xShift;
  const domeY = 58 + yOffset;
  px(ctx, domeX - 2, domeY + 10, palette.ridge, 28, 16);
  px(ctx, domeX + 2, domeY + 2, palette.dome, 20, 14);
  px(ctx, domeX + 5, domeY - 2, palette.trim, 14, 5);
  px(ctx, domeX - 5, domeY + 6, palette.dome, 3, 20);
  px(ctx, domeX + 26, domeY + 6, palette.dome, 3, 20);
}

function drawLightningAndCards(ctx: CanvasRenderingContext2D, frame: number): void {
  const boltCycle = Math.floor(frame / 6);
  if (frame % 18 < 6) {
    for (let b = 0; b < 2; b++) {
      const startX = ((b * 91 + boltCycle * 47) % (PIXEL_W - 40)) + 20;
      let curX = startX;
      let curY = b % 2 === 0 ? 4 : PIXEL_H - 4;
      const dirY = b % 2 === 0 ? 1 : -1;
      for (let seg = 0; seg < 6; seg++) {
        const nextX = curX + (((boltCycle + seg * 7 + b * 3) % 3) - 1) * 14;
        const nextY = curY + dirY * 18;
        drawPixelLine(ctx, curX, curY, nextX, nextY, '#0ea5e9', 2);
        drawPixelLine(ctx, curX, curY, nextX, nextY, '#e0f2fe', 1);
        curX = nextX;
        curY = nextY;
      }
    }
  }
}

function drawPixelDuelDiskEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, frame: number): void {
  const pulse = (frame >> 2) % 2 === 0;
  px(ctx, cx - 18, cy - 4, '#94a3b8', 36, 8);
  px(ctx, cx - 22, cy - 1, '#e2e8f0', 44, 4);
  px(ctx, cx - 15, cy - 3, '#1e293b', 30, 6);
  for (let s = 0; s < 5; s++) {
    px(ctx, cx - 14 + s * 6, cy - 2, '#38bdf8', 4, 4);
  }
  px(ctx, cx - 6, cy - 10, '#1e3a8a', 12, 12);
  px(ctx, cx - 4, cy - 8, pulse ? '#38bdf8' : '#60a5fa', 8, 8);
  px(ctx, cx - 2, cy - 6, '#ffffff', 4, 4);
}

function flushPixelBufferToScreen(ctx: CanvasRenderingContext2D, buf: HTMLCanvasElement): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, STARTUP_W, STARTUP_H);
  ctx.drawImage(buf, 0, 0, STARTUP_W, STARTUP_H);
}

function drawCrispSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  cx: number,
  cy: number,
  scale: number,
  flipX = false
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(cx), Math.round(cy));
  if (flipX) ctx.scale(-1, 1);
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  ctx.drawImage(sprite, Math.round(-w * 0.5), Math.round(-h * 0.5), w, h);
  ctx.restore();
}

function drawGbaHarborScene(pCtx: CanvasRenderingContext2D, frame: number, scrollX: number): void {
  drawSteppedSky(pCtx, 88, ['#1d4ed8', '#2563eb', '#38bdf8', '#7dd3fc']);
  for (let c = 0; c < 4; c++) {
    const cx = (((c * 88 - Math.floor(scrollX * 0.4)) % (PIXEL_W + 60)) + PIXEL_W + 60) % (PIXEL_W + 60) - 30;
    const cy = 18 + (c % 2) * 14;
    px(pCtx, cx, cy, '#ffffff', 36, 7);
    px(pCtx, cx + 6, cy - 4, '#f0f9ff', 24, 5);
    px(pCtx, cx + 4, cy + 5, '#bae6fd', 28, 3);
  }

  drawDuelAcademySilhouette(pCtx, -10, -Math.floor(scrollX * 0.15), {
    volA: '#335c81',
    volB: '#22415e',
    ridge: '#2d6a4f',
    dome: '#1d4ed8',
    trim: '#93c5fd',
  });

  px(pCtx, 0, 88, '#0284c7', PIXEL_W, 38);
  px(pCtx, 0, 88, '#0369a1', PIXEL_W, 6);
  for (let w = 0; w < 18; w++) {
    const wx = (((w * 29 + frame) % (PIXEL_W + 20)) + PIXEL_W + 20) % (PIXEL_W + 20) - 10;
    const wy = 96 + (w % 4) * 7;
    px(pCtx, wx, wy, '#bae6fd', 9, 1);
  }

  px(pCtx, 0, 124, '#e2e8f0', PIXEL_W, 4);
  px(pCtx, 0, 128, '#94a3b8', PIXEL_W, 2);
  px(pCtx, 0, 130, '#cbd5e1', PIXEL_W, 50);
  for (let tx = -(Math.floor(scrollX) % 16); tx < PIXEL_W; tx += 16) {
    px(pCtx, tx, 130, '#94a3b8', 1, 50);
  }
  px(pCtx, 0, 152, '#94a3b8', PIXEL_W, 1);
  px(pCtx, 0, 168, '#64748b', PIXEL_W, 12);
}

/**
 * Hand-crafted 320x180 GBA pixel-art Duel Academy Island sunrise vista (Act 1).
 * Matches the pixel aesthetic of Acts 2-6: stepped dawn sky, rising sun & ocean
 * shimmer, Mt. Duel volcano, Obelisk/Ra/Slifer campus roofs, harbor lighthouse & ferry.
 */
function drawGbaAcademyIslandSunrise(
  pCtx: CanvasRenderingContext2D,
  frame: number,
  progress: number
): void {
  const camX = Math.round(lerp(14, -14, easeInOutCubic(progress)));
  const horizonY = 108;

  // 1. Stepped & dithered sunrise sky (indigo -> plum -> coral -> amber -> gold)
  const bands: Array<[number, number, string]> = [
    [0, 22, '#0b183d'],
    [22, 22, '#22265c'],
    [44, 22, '#5e355c'],
    [66, 22, '#b85046'],
    [88, 20, '#eb8c38'],
  ];
  bands.forEach(([by, bh, col], i) => {
    px(pCtx, 0, by, col, PIXEL_W, bh);
    if (i < bands.length - 1) {
      const next = bands[i + 1][2];
      for (let x = 0; x < PIXEL_W; x += 2) {
        px(pCtx, x, by + bh - 2, next, 1, 1);
        px(pCtx, x + 1, by + bh - 1, next, 1, 1);
      }
    }
  });

  // Twinkling upper-sky stars fading out as the sun rises
  if (progress < 0.75) {
    const stars = [
      [28, 12], [74, 8], [116, 17], [214, 11], [268, 18], [296, 9],
    ];
    stars.forEach(([sx, sy], idx) => {
      if ((frame + idx * 5) % 16 < 10) {
        px(pCtx, sx, sy, '#fef3c7', 1, 1);
      }
    });
  }

  // 2. Rising Golden Sun behind the volcano shoulder
  const sunX = 112 + Math.round(camX * 0.35);
  const sunY = Math.round(lerp(100, 74, easeOutCubic(progress)));
  const drawPixelDisk = (cx: number, cy: number, r: number, color: string) => {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          px(pCtx, cx + dx, cy + dy, color, 1, 1);
        }
      }
    }
  };
  drawPixelDisk(sunX, sunY, 22, '#f97316');
  drawPixelDisk(sunX, sunY, 17, '#fbbf24');
  drawPixelDisk(sunX, sunY, 12, '#fef08a');
  drawPixelDisk(sunX, sunY, 7, '#fffbeb');

  // 3. Drifting dawn pixel clouds catching warm gold highlights
  const cloudScroll = Math.round(progress * 26);
  const clouds = [
    { x: 24 - cloudScroll, y: 34, w: 46 },
    { x: 184 + Math.round(cloudScroll * 0.5), y: 26, w: 54 },
    { x: 248 - Math.round(cloudScroll * 0.7), y: 48, w: 42 },
  ];
  for (const cl of clouds) {
    px(pCtx, cl.x + 6, cl.y - 4, '#fef3c7', cl.w - 12, 4);
    px(pCtx, cl.x, cl.y, '#fed7aa', cl.w, 6);
    px(pCtx, cl.x + 4, cl.y + 5, '#c084fc', cl.w - 8, 3);
  }

  // 4. Duel Academy Island: Mt. Duel Volcano + lush green ridges + rocky coast
  const ix = camX;
  for (let row = 0; row < 54; row++) {
    const ry = 42 + row;
    const lx = 122 + ix - Math.floor(row * 1.48);
    const rx = 198 + ix + Math.floor(row * 1.42);
    if (row < 6) {
      px(pCtx, 152 + ix - row, ry, '#4c2c59', 16 + row * 2, 1);
      px(pCtx, 162 + ix - row, ry, '#281d42', 8 + row, 1);
    } else {
      px(pCtx, lx, ry, '#3b2d5e', rx - lx, 1);
      px(pCtx, 158 + ix, ry, '#231c3d', rx - (158 + ix), 1);
      // Warm dawn rim highlight along the sun-facing left volcano slope
      if (row % 2 === 0) {
        px(pCtx, lx, ry, '#fb923c', 2, 1);
      }
    }
  }
  // Volcano caldera glow & gentle steam pixel wisps
  px(pCtx, 153 + ix, 41, '#fbbf24', 14, 2);
  px(pCtx, 156 + ix, 39, '#fde68a', 8, 2);
  const steamOff = Math.floor(frame / 8) % 4;
  px(pCtx, 156 + ix - steamOff, 33 - (steamOff % 2), '#fed7aa', 4, 2);
  px(pCtx, 162 + ix + steamOff, 29, '#f5d0fe', 3, 2);

  // Island emerald hillside & rocky base cliffs
  px(pCtx, 38 + ix, 86, '#14532d', 244, 22);
  px(pCtx, 52 + ix, 80, '#166534', 210, 12);
  px(pCtx, 74 + ix, 74, '#15803d', 150, 8);
  // Crisp dithered forest highlights
  for (let fx = 46 + ix; fx < 270 + ix; fx += 8) {
    px(pCtx, fx, 83 + ((fx >> 3) % 3) * 3, '#22c55e', 4, 3);
  }
  // Dark coastal rock wall
  px(pCtx, 34 + ix, 102, '#334155', 252, 6);
  px(pCtx, 34 + ix, 105, '#1e293b', 252, 3);

  // 5. Iconic Duel Academy Architecture
  // Obelisk Blue Wing (Left)
  px(pCtx, 58 + ix, 74, '#1e40af', 28, 16);
  px(pCtx, 62 + ix, 66, '#2563eb', 20, 9);
  px(pCtx, 67 + ix, 61, '#93c5fd', 10, 5);
  px(pCtx, 64 + ix, 78, '#bae6fd', 3, 3);
  px(pCtx, 73 + ix, 78, '#bae6fd', 3, 3);

  // Central Duel Academy Dome & Twin Towers
  px(pCtx, 134 + ix, 68, '#1e293b', 52, 24);
  px(pCtx, 140 + ix, 60, '#1d4ed8', 40, 12);
  px(pCtx, 145 + ix, 54, '#38bdf8', 30, 8);
  px(pCtx, 151 + ix, 51, '#e0f2fe', 18, 4);
  px(pCtx, 132 + ix, 58, '#2563eb', 4, 26);
  px(pCtx, 184 + ix, 58, '#2563eb', 4, 26);
  // Lit entrance arch & dome windows
  px(pCtx, 155 + ix, 81, '#fde047', 10, 11);
  for (let wx = 142 + ix; wx <= 174 + ix; wx += 6) {
    px(pCtx, wx, 72, '#fef08a', 3, 3);
  }

  // Ra Yellow Hall (Mid-Right)
  px(pCtx, 200 + ix, 76, '#92400e', 26, 14);
  px(pCtx, 202 + ix, 71, '#eab308', 22, 6);
  px(pCtx, 206 + ix, 80, '#fef08a', 3, 3);
  px(pCtx, 215 + ix, 80, '#fef08a', 3, 3);

  // Slifer Red Dorm Cabin (Cliffside Right)
  px(pCtx, 242 + ix, 82, '#7f1d1d', 22, 12);
  px(pCtx, 240 + ix, 79, '#ef4444', 26, 4);
  px(pCtx, 246 + ix, 86, '#fde68a', 3, 3);
  px(pCtx, 255 + ix, 86, '#fde68a', 3, 3);

  // Harbor Pier & Blinking Lighthouse
  px(pCtx, 128 + ix, 106, '#e2e8f0', 64, 5);
  px(pCtx, 132 + ix, 111, '#475569', 6, 4);
  px(pCtx, 182 + ix, 111, '#475569', 6, 4);
  px(pCtx, 122 + ix, 88, '#f8fafc', 7, 19);
  px(pCtx, 122 + ix, 94, '#dc2626', 7, 4);
  px(pCtx, 123 + ix, 85, frame % 24 < 12 ? '#fde047' : '#f97316', 5, 4);

  // 6. Sunrise Ocean & Shimmering Sun Path
  px(pCtx, 0, horizonY, '#0c356a', PIXEL_W, 24);
  px(pCtx, 0, horizonY + 24, '#07488a', PIXEL_W, 24);
  px(pCtx, 0, horizonY + 48, '#026aa7', PIXEL_W, 24);
  // Shoreline white foam strip
  px(pCtx, 36 + ix, horizonY, '#e0f2fe', 248, 2);

  // Animated sun reflection sparkles down the water
  for (let row = 0; row < 20; row++) {
    const wy = horizonY + 3 + row * 3;
    const width = Math.max(4, Math.round(28 - row * 0.9 + Math.sin(frame * 0.14 + row) * 4));
    const offset = Math.round(Math.sin(frame * 0.1 + row * 0.8) * 3);
    px(pCtx, sunX - Math.round(width * 0.5) + offset, wy, row < 7 ? '#fef08a' : '#fb923c', width, 1);
  }
  // Crisp sea wave crests
  for (let w = 0; w < 22; w++) {
    const wx = (((w * 31 + Math.floor(frame * 0.7)) % (PIXEL_W + 18)) + PIXEL_W + 18) % (PIXEL_W + 18) - 9;
    const wy = horizonY + 6 + (w % 6) * 11;
    px(pCtx, wx, wy, '#7dd3fc', 7, 1);
  }

  // Incoming Academy Ferry gliding across the harbor bay
  const ferryX = Math.round(lerp(18, 96, progress));
  px(pCtx, ferryX, 134, '#f8fafc', 26, 6);
  px(pCtx, ferryX + 5, 130, '#e2e8f0', 14, 4);
  px(pCtx, ferryX + 8, 127, '#1d4ed8', 6, 3);
  px(pCtx, ferryX + 2, 139, '#1e293b', 22, 2);
  px(pCtx, ferryX - 6, 140, '#bae6fd', 10, 1);

  // Two crisp pixel gulls soaring across the dawn sky
  const flap = Math.floor(frame / 8) % 2 === 0 ? -1 : 1;
  [
    [224 - Math.round(progress * 28), 38],
    [242 - Math.round(progress * 22), 45],
  ].forEach(([gx, gy]) => {
    px(pCtx, gx, gy, '#0f172a', 2, 1);
    px(pCtx, gx - 2, gy + flap, '#0f172a', 2, 1);
    px(pCtx, gx + 2, gy + flap, '#0f172a', 2, 1);
  });
}

/* ============================================================================
 * AUTHENTIC TRADING CARD & DUEL BOARD PRIMITIVES
 * ============================================================================ */

interface CardDrawOpts {
  faceDown?: boolean;
  defense?: boolean;
  rotationRad?: number;
  scale?: number;
  atkOverride?: number;
  highlightHex?: string;
  alpha?: number;
  showAtkBadge?: boolean;
}

function getFrameStyle(frame: CardFrame): { outer: string; inner: string; textBg: string; border: string } {
  const pal = FRAME_PALETTE[frame] ?? FRAME_PALETTE.normal;
  return pal;
}

/**
 * Draws an authentic Yu-Gi-Oh! trading card (face-up with real artwork + frame + ATK badge,
 * or face-down with iconic brown-vortex card back) centered at (cx, cy).
 */
function drawTradingCard(
  ctx: CanvasRenderingContext2D,
  cardKey: IntroArtKey,
  cx: number,
  cy: number,
  w: number,
  h: number,
  opts: CardDrawOpts = {}
): void {
  const {
    faceDown = false,
    defense = false,
    rotationRad = 0,
    scale = 1,
    atkOverride,
    highlightHex,
    alpha = 1,
    showAtkBadge = true,
  } = opts;

  const passcode = INTRO_CARD_PASSCODES[cardKey];
  const card = getCard(passcode);
  const pal = getFrameStyle(card.frame);
  const rot = rotationRad + (defense ? Math.PI / 2 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(cx), Math.round(cy));
  if (rot !== 0) ctx.rotate(rot);
  if (scale !== 1) ctx.scale(scale, scale);

  const x = -w * 0.5;
  const y = -h * 0.5;

  // Hard pixel drop shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(x + 4, y + 5, w, h);

  // Optional active/attack highlight trim
  if (highlightHex) {
    ctx.fillStyle = highlightHex;
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  }

  // Outer card ink border
  ctx.fillStyle = '#090d16';
  ctx.fillRect(x, y, w, h);

  if (faceDown) {
    // Classic Yu-Gi-Oh! brown vortex card back
    ctx.fillStyle = '#5c2d16';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.strokeStyle = '#c49650';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    // Dark center oval vortex
    ctx.fillStyle = '#1b1633';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.24, h * 0.29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8b931';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Colored frame body (Effect, Normal, Fusion, Spell, Trap)
  ctx.fillStyle = pal.outer;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  // Inner bevel trim
  ctx.strokeStyle = pal.inner;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);

  // Header nameplate strip
  const headerH = Math.max(9, Math.round(h * 0.14));
  ctx.fillStyle = pal.textBg;
  ctx.fillRect(x + 5, y + 4, w - 10, headerH);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 4, w - 10, headerH);

  // Short readable card title on larger cards
  if (w >= 54) {
    ctx.fillStyle = '#111827';
    ctx.font = `bold ${w >= 90 ? 9 : 7}px "Silkscreen", monospace`;
    ctx.textAlign = 'left';
    const shortName =
      card.name.replace('Elemental HERO ', 'E·HERO ').slice(0, w >= 90 ? 15 : 10);
    ctx.fillText(shortName, x + 7, y + 4 + headerH - 2.5);
  }

  // Artwork window
  const artX = x + 6;
  const artY = y + 6 + headerH;
  const artW = w - 12;
  const artH = Math.round(h * 0.52);

  ctx.fillStyle = '#070c17';
  ctx.fillRect(artX - 1, artY - 1, artW + 2, artH + 2);

  const officialArt = getReadyArt(cardKey);
  if (officialArt) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const imgAspect = officialArt.naturalWidth / officialArt.naturalHeight;
    const boxAspect = artW / artH;
    let sx = 0;
    let sy = 0;
    let sw = officialArt.naturalWidth;
    let sh = officialArt.naturalHeight;
    if (imgAspect > boxAspect) {
      sw = officialArt.naturalHeight * boxAspect;
      sx = (officialArt.naturalWidth - sw) * 0.5;
    } else {
      sh = officialArt.naturalWidth / boxAspect;
      sy = (officialArt.naturalHeight - sh) * 0.5;
    }
    ctx.drawImage(officialArt, sx, sy, sw, sh, artX, artY, artW, artH);
  } else {
    ctx.imageSmoothingEnabled = false;
    const pxArt = getCardArtCanvas(card.artMotif, card.attribute, card.frame, card.monsterType);
    ctx.drawImage(pxArt, artX, artY, artW, artH);
  }

  // Crisp gold/dark picture frame border
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(artX, artY, artW, artH);

  // Card text box at bottom
  const boxY = artY + artH + 4;
  const boxH = y + h - 5 - boxY;
  if (boxH >= 10) {
    ctx.fillStyle = pal.textBg;
    ctx.fillRect(x + 5, boxY, w - 10, boxH);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 5, boxY, w - 10, boxH);

    if (w >= 54) {
      ctx.fillStyle = '#111827';
      ctx.font = `bold ${w >= 90 ? 9 : 7}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      if (card.category === 'monster') {
        const displayAtk = atkOverride ?? card.atk ?? 0;
        ctx.fillText(`ATK/${displayAtk}`, 0, boxY + boxH - (boxH > 16 ? 4 : 2));
      } else {
        ctx.fillText(card.category.toUpperCase(), 0, boxY + boxH - (boxH > 16 ? 4 : 2));
      }
    }
  }

  // Optional crisp floating ATK badge above/below on-field monster cards for readability
  if (showAtkBadge && card.category === 'monster' && !defense) {
    const displayAtk = atkOverride ?? card.atk ?? 0;
    const boosted = atkOverride !== undefined && atkOverride > (card.atk ?? 0);
    const badgeW = w + 10;
    const badgeH = 17;
    const by = y + h + 3;
    ctx.fillStyle = '#050a18';
    ctx.fillRect(-badgeW * 0.5, by, badgeW, badgeH);
    ctx.strokeStyle = boosted ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-badgeW * 0.5, by, badgeW, badgeH);
    ctx.fillStyle = boosted ? '#fde047' : '#e0f2fe';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`ATK ${displayAtk}`, 0, by + 12);
  }

  ctx.restore();
}

/**
 * Zone coordinate grid for the centered GBA Duel Board (fits cleanly inside 1280x720).
 * Monster indices 0..4 (left to right), Spell/Trap indices 0..4 (left to right).
 */
const FIELD_X_SLOTS = [420, 530, 640, 750, 860];
const OPP_ST_Y = 148;
const OPP_MON_Y = 250;
const BATTLE_LINE_Y = 326;
const PLY_MON_Y = 402;
const PLY_ST_Y = 508;
const FIELD_SPELL_X = 304;
const GY_X = 976;

interface DuelBoardPalette {
  matDark: string;
  matLight: string;
  border: string;
  lineGlow: string;
  zoneBorder: string;
}

const DUEL_MATS: Record<'academy' | 'obelisk' | 'cyber' | 'shadow', DuelBoardPalette> = {
  academy: {
    matDark: '#0b2244',
    matLight: '#123364',
    border: '#e8b931',
    lineGlow: '#38bdf8',
    zoneBorder: '#4380c2',
  },
  obelisk: {
    matDark: '#0a1d42',
    matLight: '#163b7a',
    border: '#60a5fa',
    lineGlow: '#93c5fd',
    zoneBorder: '#3b82f6',
  },
  cyber: {
    matDark: '#071a30',
    matLight: '#0c3354',
    border: '#22d3ee',
    lineGlow: '#38bdf8',
    zoneBorder: '#06b6d4',
  },
  shadow: {
    matDark: '#190b30',
    matLight: '#2c1354',
    border: '#c084fc',
    lineGlow: '#a855f7',
    zoneBorder: '#9333ea',
  },
};

function drawDuelBoardField(
  ctx: CanvasRenderingContext2D,
  theme: keyof typeof DUEL_MATS,
  phaseBanner?: string
): void {
  const pal = DUEL_MATS[theme];
  const boardX = 242;
  const boardY = 92;
  const boardW = 796;
  const boardH = 472;

  // Solid mat container
  ctx.fillStyle = '#030814';
  ctx.fillRect(boardX + 5, boardY + 6, boardW, boardH);

  ctx.fillStyle = pal.matDark;
  ctx.fillRect(boardX, boardY, boardW, boardH);

  // Subtle checkerboard grid tiles
  ctx.fillStyle = pal.matLight;
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 20; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillRect(boardX + 8 + col * 39, boardY + 8 + row * 38, 37, 36);
      }
    }
  }

  // Board outer ink & trim borders
  ctx.strokeStyle = '#050814';
  ctx.lineWidth = 5;
  ctx.strokeRect(boardX, boardY, boardW, boardH);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(boardX + 3, boardY + 3, boardW - 6, boardH - 6);

  // Center Battle Line + Emblem
  ctx.fillStyle = pal.lineGlow;
  ctx.fillRect(boardX + 12, BATTLE_LINE_Y - 1, boardW - 24, 3);

  const drawSlot = (cx: number, cy: number, label: string, accent = pal.zoneBorder) => {
    const sw = 72;
    const sh = 92;
    const sx = cx - sw * 0.5;
    const sy = cy - sh * 0.5;
    ctx.fillStyle = 'rgba(3, 9, 23, 0.58)';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx, sy, sw, sh);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.font = 'bold 9px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 3);
  };

  for (let i = 0; i < 5; i++) {
    drawSlot(FIELD_X_SLOTS[i], OPP_ST_Y, 'S/T');
    drawSlot(FIELD_X_SLOTS[i], OPP_MON_Y, 'MON', '#ef4444');
    drawSlot(FIELD_X_SLOTS[i], PLY_MON_Y, 'MON', '#38bdf8');
    drawSlot(FIELD_X_SLOTS[i], PLY_ST_Y, 'S/T');
  }

  // Field Spell & GY slots
  drawSlot(FIELD_SPELL_X, OPP_MON_Y, 'FIELD', '#22c55e');
  drawSlot(FIELD_SPELL_X, PLY_MON_Y, 'FIELD', '#22c55e');
  drawSlot(GY_X, OPP_MON_Y, 'GY', '#94a3b8');
  drawSlot(GY_X, PLY_MON_Y, 'GY', '#94a3b8');

  // Deck stacks (face-down)
  drawTradingCard(ctx, 'avian', GY_X, OPP_ST_Y, 64, 86, { faceDown: true, showAtkBadge: false });
  drawTradingCard(ctx, 'avian', GY_X, PLY_ST_Y, 64, 86, { faceDown: true, showAtkBadge: false });

  // Clean center GBA Phase Banner
  if (phaseBanner) {
    const bw = 240;
    const bh = 22;
    ctx.fillStyle = '#061226';
    ctx.fillRect(640 - bw * 0.5, BATTLE_LINE_Y - bh * 0.5, bw, bh);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(640 - bw * 0.5, BATTLE_LINE_Y - bh * 0.5, bw, bh);
    ctx.fillStyle = '#fff0a8';
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(phaseBanner, 640, BATTLE_LINE_Y + 4);
  }
}

function drawDuelistHud(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    npcId: string;
    name: string;
    lp: number;
    maxLp?: number;
    accentHex: string;
    alignRight?: boolean;
  }
): void {
  const { x, y, npcId, name, lp, maxLp = 4000, accentHex } = opts;
  const w = 296;
  const h = 58;

  ctx.save();
  ctx.fillStyle = '#040a18';
  ctx.fillRect(x + 3, y + 3, w, h);
  ctx.fillStyle = '#08142c';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  const tachie = getTachieSprite(getCastAppearance(npcId), lp <= 0 ? 'surprised' : 'determined');
  drawCrispSprite(ctx, tachie, x + 28, y + 29, 0.72, false);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(name, x + 58, y + 20);

  ctx.fillStyle = lp <= 1000 ? '#f87171' : '#fde047';
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`LP ${Math.max(0, Math.round(lp))}`, x + w - 12, y + 22);

  // Crisp segmented HP/LP meter
  const barX = x + 58;
  const barY = y + 32;
  const barW = w - 70;
  const barH = 12;
  ctx.fillStyle = '#020617';
  ctx.fillRect(barX, barY, barW, barH);
  const ratio = clamp01(lp / maxLp);
  ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(barX + 2, barY + 2, Math.max(0, (barW - 4) * ratio), barH - 4);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}

function drawHandFan(
  ctx: CanvasRenderingContext2D,
  cards: IntroArtKey[],
  cx: number,
  cy: number,
  opts: { faceDown?: boolean; cardW?: number; cardH?: number; spread?: number } = {}
): void {
  const { faceDown = false, cardW = 46, cardH = 66, spread = 32 } = opts;
  const n = cards.length;
  for (let i = 0; i < n; i++) {
    const offset = i - (n - 1) * 0.5;
    const x = cx + offset * spread;
    const y = cy + Math.abs(offset) * 3;
    const rot = offset * 0.08;
    drawTradingCard(ctx, cards[i], x, y, cardW, cardH, {
      faceDown,
      rotationRad: rot,
      showAtkBadge: false,
    });
  }
}

function drawFusionBeams(
  ctx: CanvasRenderingContext2D,
  sources: Array<{ x: number; y: number }>,
  dest: { x: number; y: number },
  progress: number,
  color = '#c084fc'
): void {
  ctx.save();
  for (const s of sources) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(lerp(s.x, dest.x, progress), lerp(s.y, dest.y, progress));
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(lerp(s.x, dest.x, progress), lerp(s.y, dest.y, progress));
    ctx.stroke();
  }
  if (progress > 0.45) {
    const r = (progress - 0.45) * 95;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dest.x, dest.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAttackClashFx(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  dmgText?: string,
  color = '#f97316'
): void {
  if (t <= 0 || t >= 1) return;
  ctx.save();
  // Crisp anime slash cross
  const len = lerp(12, 86, easeOutCubic(Math.min(1, t * 2)));
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - len, y - len * 0.65);
  ctx.lineTo(x + len, y + len * 0.65);
  ctx.moveTo(x + len * 0.85, y - len * 0.75);
  ctx.lineTo(x - len * 0.85, y + len * 0.75);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - len, y - len * 0.65);
  ctx.lineTo(x + len, y + len * 0.65);
  ctx.stroke();

  // Floating LP damage readout
  if (dmgText) {
    const dy = y - 34 - t * 28;
    ctx.fillStyle = '#050814';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(dmgText, x + 2, dy + 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(dmgText, x, dy);
  }
  ctx.restore();
}

/* ============================================================================
 * 30-SECOND CHOREOGRAPHED 6-ACT CARD DUEL OPENING
 * ============================================================================ */

function renderOpeningSequence30s(
  ctx: CanvasRenderingContext2D,
  frame: number,
  elapsedSec: number
): void {
  const cue = getCinematicCue(elapsedSec);
  const segLen = Math.max(0.1, cue.endSec - cue.startSec);
  const localSec = Math.max(0, Math.min(segLen, elapsedSec - cue.startSec));
  const p = clamp01(localSec / segLen);

  /* ────────────────────────────────────────────────────────────────────────
   * ACT 01 (0.0s – 5.0s): PIXEL DUEL ACADEMY ISLAND GOLDEN SUNRISE
   * ──────────────────────────────────────────────────────────────────────── */
  if (cue.id === 'aerial_island') {
    const buf = getPixelBuffer();
    if (buf) {
      drawGbaAcademyIslandSunrise(buf.ctx, frame, p);
      flushPixelBufferToScreen(ctx, buf.canvas);
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
   * ACT 02 (5.0s – 10.5s): ACADEMY HARBOR & OPENING 5-CARD DRAW PHASE
   * ──────────────────────────────────────────────────────────────────────── */
  else if (cue.id === 'three_dorms') {
    if (localSec < 2.5) {
      // Cast walking through Duel Academy Harbor + Dorm Roll-call
      const buf = getPixelBuffer();
      if (buf) {
        drawGbaHarborScene(buf.ctx, frame, localSec * 24);
        const walkStep = Math.floor(localSec * 5) % 4;
        const castIds = ['jaden', 'syrus', 'bastion', 'alexis', 'chazz', 'zane'];
        castIds.forEach((id, idx) => {
          const sprite = getOverworldSprite(getCastAppearance(id), 'right', walkStep, false, false);
          const sx = Math.round(12 + localSec * 30 + idx * 44);
          const sy = 122 + (idx % 2) * 10;
          buf.ctx.drawImage(sprite, sx, sy);
        });
        flushPixelBufferToScreen(ctx, buf.canvas);
      }

      const dorms = [
        { id: 'jaden', name: 'JADEN YUKI', dorm: 'SLIFER RED', bg: '#7f1d1d', trim: '#f87171', y: 78, d: 0.1 },
        { id: 'bastion', name: 'BASTION MISAWA', dorm: 'RA YELLOW', bg: '#713f12', trim: '#facc15', y: 168, d: 0.55 },
        { id: 'chazz', name: 'CHAZZ PRINCETON', dorm: 'OBELISK BLUE', bg: '#1e3a8a', trim: '#60a5fa', y: 258, d: 1.0 },
      ];
      dorms.forEach((g, idx) => {
        const enter = easeOutCubic(clamp01((localSec - g.d) / 0.45));
        if (enter <= 0) return;
        const bx = lerp(idx % 2 === 0 ? -520 : 1320, idx % 2 === 0 ? 80 : 680, enter);
        ctx.fillStyle = g.bg;
        ctx.fillRect(bx, g.y, 500, 74);
        ctx.strokeStyle = '#050814';
        ctx.lineWidth = 4;
        ctx.strokeRect(bx, g.y, 500, 74);
        ctx.strokeStyle = g.trim;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 3, g.y + 3, 494, 68);
        drawCrispSprite(ctx, getTachieSprite(getCastAppearance(g.id), 'determined'), bx + 42, g.y + 37, 0.95);
        ctx.fillStyle = g.trim;
        ctx.font = 'bold 11px "Silkscreen", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(g.dorm, bx + 92, g.y + 26);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 21px "Silkscreen", monospace';
        ctx.fillText(g.name, bx + 92, g.y + 54);
      });
    } else {
      // Transition straight onto the Duel Field: Jaden & Chazz draw their opening 5 cards!
      const sub = localSec - 2.5;
      const buf = getPixelBuffer();
      if (buf) {
        drawSteppedSky(buf.ctx, 92, ['#040d21', '#091d42', '#102e63', '#16428a']);
        drawCyberGridLayer(buf.ctx, 92, frame * 2, false);
        flushPixelBufferToScreen(ctx, buf.canvas);
      }

      drawDuelBoardField(ctx, 'academy', 'DRAW PHASE — 5 CARDS');
      drawDuelistHud(ctx, { x: 34, y: 38, npcId: 'chazz', name: 'CHAZZ', lp: 4000, accentHex: '#60a5fa' });
      drawDuelistHud(ctx, { x: 950, y: 552, npcId: 'jaden', name: 'JADEN', lp: 4000, accentHex: '#f87171' });

      drawCrispSprite(ctx, getDuelSprite(getCastAppearance('chazz'), 'stance'), 1152, 132, 3.2, true);
      drawCrispSprite(ctx, getDuelSprite(getCastAppearance('jaden'), 'stance'), 132, 470, 3.6, false);

      // Animated drawing of opening 5 cards from decks into hands
      const drawCount = Math.min(5, Math.floor(sub / 0.42) + 1);
      const jadenCards: IntroArtKey[] = [
        'avian',
        'burstinatrix',
        'polymerization',
        'skyscraper',
        'winged_kuriboh',
      ];
      drawHandFan(ctx, jadenCards.slice(0, drawCount), 146, 578, { cardW: 44, cardH: 62, spread: 30 });
      drawHandFan(ctx, jadenCards.slice(0, drawCount), 1146, 224, { faceDown: true, cardW: 36, cardH: 50, spread: 22 });

      // Active card flying from Deck to Jaden's hand
      const cardLerp = (sub % 0.42) / 0.42;
      if (drawCount <= 5 && sub < 2.2) {
        drawTradingCard(
          ctx,
          jadenCards[Math.min(4, drawCount - 1)],
          lerp(GY_X, 146, easeOutCubic(cardLerp)),
          lerp(PLY_ST_Y, 578, easeOutCubic(cardLerp)),
          48,
          68,
          { faceDown: cardLerp < 0.45, showAtkBadge: false }
        );
      }
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
   * ACT 03 (10.5s – 16.0s): JADEN VS CROWLER — REAL FUSION & BATTLE ON THE BOARD
   * ──────────────────────────────────────────────────────────────────────── */
  else if (cue.id === 'jaden_ignition') {
    const buf = getPixelBuffer();
    if (buf) {
      drawSteppedSky(buf.ctx, 92, ['#050e24', '#0b1f47', '#13326b', '#1c4691']);
      drawCyberGridLayer(buf.ctx, 92, frame * 2, false, '#f97316', '#1e40af');
      flushPixelBufferToScreen(ctx, buf.canvas);
    }

    // Impact shake during Battle Phase strike (4.15s..4.55s)
    const shakeActive = localSec >= 4.15 && localSec < 4.55;
    const shakeX = shakeActive ? Math.sin(frame * 2.1) * 6 : 0;
    const shakeY = shakeActive ? Math.cos(frame * 2.7) * 4 : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Crowler LP drops 4000 -> 3900 (battle) -> 0 (Flame Wingman burn 3000!)
    let crowlerLp = 4000;
    if (localSec >= 4.2 && localSec < 4.7) {
      crowlerLp = lerp(4000, 3900, (localSec - 4.2) / 0.5);
    } else if (localSec >= 4.7) {
      crowlerLp = lerp(3900, 0, clamp01((localSec - 4.7) / 0.6));
    }

    const phase =
      localSec < 1.4
        ? 'MAIN PHASE 1'
        : localSec < 2.7
          ? 'FUSION SUMMON!'
          : localSec < 4.0
            ? 'FIELD SPELL: SKYSCRAPER'
            : 'BATTLE PHASE!';

    drawDuelBoardField(ctx, 'academy', phase);
    drawDuelistHud(ctx, { x: 34, y: 38, npcId: 'crowler', name: 'DR. CROWLER', lp: crowlerLp, accentHex: '#eab308' });
    drawDuelistHud(ctx, { x: 950, y: 552, npcId: 'jaden', name: 'JADEN YUKI', lp: 4000, accentHex: '#f87171' });

    const crowlerPose = crowlerLp <= 0 ? 'defeat' : 'stance';
    const jadenPose = localSec >= 4.2 ? 'victory' : 'stance';
    drawCrispSprite(ctx, getDuelSprite(getCastAppearance('crowler'), crowlerPose), 1152, 132, 3.2, true);
    drawCrispSprite(ctx, getDuelSprite(getCastAppearance('jaden'), jadenPose), 132, 470, 3.6, false);

    // Opponent Hand & Field: Ancient Gear Golem on M3 + Set Spell/Trap on S3
    drawHandFan(ctx, ['ancient_gear', 'ancient_gear', 'polymerization'], 1146, 224, {
      faceDown: true,
      cardW: 36,
      cardH: 50,
      spread: 22,
    });
    drawTradingCard(ctx, 'hero_signal', FIELD_X_SLOTS[2], OPP_ST_Y, 64, 88, {
      faceDown: true,
      showAtkBadge: false,
    });

    const golemAlive = localSec < 4.55;
    if (golemAlive) {
      const hitShake = localSec >= 4.15 && localSec < 4.55 ? Math.sin(frame * 3) * 5 : 0;
      drawTradingCard(ctx, 'ancient_gear', FIELD_X_SLOTS[2] + hitShake, OPP_MON_Y, 68, 92, {
        highlightHex: localSec >= 4.0 ? '#ef4444' : undefined,
        alpha: localSec >= 4.3 ? 1 - (localSec - 4.3) / 0.25 : 1,
      });
    } else {
      // Sent to Crowler's Graveyard
      drawTradingCard(ctx, 'ancient_gear', GY_X, OPP_MON_Y, 64, 86, { showAtkBadge: false, alpha: 0.85 });
    }

    // Jaden Hand shrinks as he plays Avian, Burstinatrix, Polymerization, Skyscraper
    const remainingHand: IntroArtKey[] = ['winged_kuriboh'];
    if (localSec < 0.7) remainingHand.unshift('polymerization');
    if (localSec < 2.75) remainingHand.push('skyscraper');
    drawHandFan(ctx, remainingHand, 146, 578, { cardW: 44, cardH: 62, spread: 30 });

    // 1) Avian (M2) + Burstinatrix (M4) + Polymerization (S3) -> Fusion into Flame Wingman (M3)
    if (localSec < 2.2) {
      const matAlpha = localSec < 1.55 ? 1 : 1 - (localSec - 1.55) / 0.65;
      const avianT = easeOutCubic(clamp01(localSec / 0.5));
      const burstT = easeOutCubic(clamp01((localSec - 0.2) / 0.5));
      drawTradingCard(
        ctx,
        'avian',
        lerp(146, FIELD_X_SLOTS[1], avianT),
        lerp(578, PLY_MON_Y, avianT),
        66,
        90,
        { alpha: matAlpha }
      );
      drawTradingCard(
        ctx,
        'burstinatrix',
        lerp(146, FIELD_X_SLOTS[3], burstT),
        lerp(578, PLY_MON_Y, burstT),
        66,
        90,
        { alpha: matAlpha }
      );
    }

    if (localSec >= 0.7 && localSec < 2.4) {
      const polyT = easeOutCubic(clamp01((localSec - 0.7) / 0.45));
      drawTradingCard(
        ctx,
        'polymerization',
        lerp(146, FIELD_X_SLOTS[2], polyT),
        lerp(578, PLY_ST_Y, polyT),
        64,
        88,
        {
          highlightHex: localSec >= 1.3 ? '#c084fc' : undefined,
          alpha: localSec < 1.9 ? 1 : 1 - (localSec - 1.9) / 0.5,
        }
      );
    }

    if (localSec >= 1.35 && localSec < 2.45) {
      drawFusionBeams(
        ctx,
        [
          { x: FIELD_X_SLOTS[1], y: PLY_MON_Y },
          { x: FIELD_X_SLOTS[3], y: PLY_MON_Y },
          { x: FIELD_X_SLOTS[2], y: PLY_ST_Y },
        ],
        { x: FIELD_X_SLOTS[2], y: PLY_MON_Y },
        clamp01((localSec - 1.35) / 0.95),
        '#c084fc'
      );
    }

    // 2) Skyscraper Field Spell played onto Field Zone (2.75s+)
    if (localSec >= 2.75) {
      const skyT = easeOutCubic(clamp01((localSec - 2.75) / 0.45));
      drawTradingCard(
        ctx,
        'skyscraper',
        lerp(146, FIELD_SPELL_X, skyT),
        lerp(578, PLY_MON_Y, skyT),
        64,
        88,
        { highlightHex: '#22c55e', showAtkBadge: false }
      );
    }

    // 3) Flame Wingman on M3 -> lunges across BATTLE_LINE_Y to destroy Ancient Gear Golem!
    if (localSec >= 2.25) {
      const atkLift =
        localSec < 3.9
          ? 0
          : localSec < 4.25
            ? easeOutCubic((localSec - 3.9) / 0.35)
            : 1 - easeInOutCubic(clamp01((localSec - 4.25) / 0.45));
      const fwY = lerp(PLY_MON_Y, OPP_MON_Y + 56, atkLift);
      const fwScale = lerp(localSec < 2.6 ? 1.2 : 1.0, 1.12, atkLift);
      const currentAtk = localSec >= 3.15 ? 3100 : 2100;

      // Put Polymerization into Jaden's GY once Flame Wingman arrives
      drawTradingCard(ctx, 'polymerization', GY_X, PLY_MON_Y, 64, 86, { showAtkBadge: false, alpha: 0.85 });

      drawTradingCard(ctx, 'flame_wingman', FIELD_X_SLOTS[2], fwY, 68, 92, {
        scale: fwScale,
        atkOverride: currentAtk,
        highlightHex: localSec >= 3.85 ? '#f97316' : '#38bdf8',
      });
    }

    if (localSec >= 4.15 && localSec < 5.25) {
      drawAttackClashFx(
        ctx,
        FIELD_X_SLOTS[2],
        OPP_MON_Y,
        (localSec - 4.15) / 1.1,
        localSec < 4.65 ? '-100' : '-3000 BURN!',
        '#f97316'
      );
    }

    ctx.restore();
  }

  /* ────────────────────────────────────────────────────────────────────────
   * ACT 04 (16.0s – 21.5s): RIVAL DUELS — CHAZZ (ARMED DRAGON) & ZANE (CYBER END)
   * ──────────────────────────────────────────────────────────────────────── */
  else if (cue.id === 'hero_clash') {
    const phaseB = localSec >= 2.75;
    const buf = getPixelBuffer();
    if (buf) {
      drawSteppedSky(buf.ctx, 94, ['#030b1c', '#061533', '#0a2252', '#0e337a']);
      drawCyberGridLayer(buf.ctx, 94, frame * 2, false, phaseB ? '#22d3ee' : '#38bdf8', '#1d4ed8');
      flushPixelBufferToScreen(ctx, buf.canvas);
    }

    if (!phaseB) {
      // Beat A: Chazz plays Armed Dragon LV10 & wipes frontrow; Jaden flips Hero Signal!
      drawDuelBoardField(ctx, 'obelisk', localSec < 1.4 ? 'ARMED DRAGON LV10!' : 'TRAP: HERO SIGNAL!');
      drawDuelistHud(ctx, { x: 34, y: 38, npcId: 'chazz', name: 'CHAZZ PRINCETON', lp: 3200, accentHex: '#60a5fa' });
      drawDuelistHud(ctx, { x: 950, y: 552, npcId: 'jaden', name: 'JADEN YUKI', lp: 2800, accentHex: '#f87171' });

      drawCrispSprite(ctx, getDuelSprite(getCastAppearance('chazz'), 'stance'), 1152, 132, 3.2, true);
      drawCrispSprite(ctx, getDuelSprite(getCastAppearance('jaden'), 'stance'), 132, 470, 3.6, false);

      drawHandFan(ctx, ['armed_lv10', 'polymerization'], 1146, 224, {
        faceDown: true,
        cardW: 36,
        cardH: 50,
        spread: 24,
      });
      drawHandFan(ctx, ['avian', 'winged_kuriboh', 'skyscraper'], 146, 578, { cardW: 44, cardH: 62, spread: 30 });

      // Chazz drops Armed Dragon LV10 onto M3
      const dropT = easeOutCubic(clamp01(localSec / 0.55));
      drawTradingCard(
        ctx,
        'armed_lv10',
        lerp(1146, FIELD_X_SLOTS[2], dropT),
        lerp(224, OPP_MON_Y, dropT),
        68,
        92,
        { highlightHex: '#60a5fa' }
      );

      // Jaden's Burstinatrix destroyed -> Jaden flips Set Hero Signal in S3 -> Special Summons Avian (DEF)!
      if (localSec < 1.15) {
        drawTradingCard(ctx, 'burstinatrix', FIELD_X_SLOTS[2], PLY_MON_Y, 68, 92, {
          alpha: localSec < 0.85 ? 1 : 1 - (localSec - 0.85) / 0.3,
        });
      }
      const trapFlipped = localSec >= 1.25;
      drawTradingCard(ctx, 'hero_signal', FIELD_X_SLOTS[2], PLY_ST_Y, 64, 88, {
        faceDown: !trapFlipped,
        highlightHex: trapFlipped ? '#ec4899' : undefined,
        showAtkBadge: false,
      });

      if (localSec >= 1.5) {
        const sigT = easeOutCubic(clamp01((localSec - 1.5) / 0.45));
        drawTradingCard(
          ctx,
          'avian',
          lerp(GY_X, FIELD_X_SLOTS[2], sigT),
          lerp(PLY_ST_Y, PLY_MON_Y, sigT),
          66,
          90,
          { defense: true, highlightHex: '#22c55e' }
        );
      }

      if (localSec >= 0.8 && localSec < 1.4) {
        drawAttackClashFx(ctx, FIELD_X_SLOTS[2], PLY_MON_Y, (localSec - 0.8) / 0.6, undefined, '#60a5fa');
      }
    } else {
      // Beat B: Zane activates Power Bond -> Cyber End Dragon (8000 ATK) vs Shining Flare Wingman!
      const sub = localSec - 2.75;
      const shakeActive = sub >= 1.7 && sub < 2.2;
      ctx.save();
      if (shakeActive) {
        ctx.translate(Math.sin(frame * 2.5) * 6, Math.cos(frame * 2.9) * 4);
      }

      const jadenLp = sub >= 1.9 ? lerp(4000, 700, clamp01((sub - 1.9) / 0.65)) : 4000;
      drawDuelBoardField(
        ctx,
        'cyber',
        sub < 0.9 ? 'SPELL: POWER BOND!' : sub < 1.65 ? 'CYBER END DRAGON — 8000!' : 'ETERNAL EVOLUTION BURST!'
      );
      drawDuelistHud(ctx, { x: 34, y: 38, npcId: 'zane', name: 'ZANE TRUESDALE', lp: 4000, accentHex: '#22d3ee' });
      drawDuelistHud(ctx, { x: 950, y: 552, npcId: 'jaden', name: 'JADEN YUKI', lp: jadenLp, accentHex: '#f87171' });

      drawCrispSprite(ctx, getDuelSprite(getCastAppearance('zane'), 'stance'), 1152, 132, 3.2, true);
      drawCrispSprite(ctx, getDuelSprite(getCastAppearance('jaden'), 'stance'), 132, 470, 3.6, false);

      drawHandFan(ctx, ['cyber_dragon', 'cyber_dragon'], 1146, 224, { faceDown: true, cardW: 36, cardH: 50, spread: 24 });
      drawHandFan(ctx, ['winged_kuriboh', 'neos'], 146, 578, { cardW: 44, cardH: 62, spread: 30 });

      // Zane's Power Bond on S2
      drawTradingCard(ctx, 'power_bond', FIELD_X_SLOTS[1], OPP_ST_Y, 64, 88, {
        highlightHex: '#22d3ee',
        showAtkBadge: false,
      });

      // Jaden's Skyscraper & Shining Flare Wingman (4700 ATK)
      drawTradingCard(ctx, 'skyscraper', FIELD_SPELL_X, PLY_MON_Y, 64, 88, { showAtkBadge: false });
      drawTradingCard(ctx, 'shining_flare', FIELD_X_SLOTS[2], PLY_MON_Y, 68, 92, {
        atkOverride: 4700,
        highlightHex: '#fde047',
      });

      if (sub < 0.85) {
        drawFusionBeams(
          ctx,
          [
            { x: FIELD_X_SLOTS[1], y: OPP_MON_Y },
            { x: FIELD_X_SLOTS[3], y: OPP_MON_Y },
            { x: FIELD_X_SLOTS[1], y: OPP_ST_Y },
          ],
          { x: FIELD_X_SLOTS[2], y: OPP_MON_Y },
          clamp01(sub / 0.85),
          '#22d3ee'
        );
      }

      if (sub >= 0.65) {
        const atkT =
          sub < 1.55
            ? 0
            : sub < 1.9
              ? easeOutCubic((sub - 1.55) / 0.35)
              : 1 - easeInOutCubic(clamp01((sub - 1.9) / 0.45));
        const cedY = lerp(OPP_MON_Y, PLY_MON_Y - 52, atkT);
        drawTradingCard(ctx, 'cyber_end', FIELD_X_SLOTS[2], cedY, 68, 92, {
          scale: lerp(1.0, 1.15, atkT),
          atkOverride: 8000,
          highlightHex: '#22d3ee',
        });
      }

      if (sub >= 1.75) {
        drawAttackClashFx(ctx, FIELD_X_SLOTS[2], PLY_MON_Y, (sub - 1.75) / 0.9, '-3300', '#22d3ee');
      }

      ctx.restore();
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
   * ACT 05 (21.5s – 26.5s): SHADOW DUEL — SACRED BEASTS & YUBEL VS NEOS
   * ──────────────────────────────────────────────────────────────────────── */
  else if (cue.id === 'cyber_rivalry') {
    const buf = getPixelBuffer();
    if (buf) {
      drawSteppedSky(buf.ctx, 100, ['#090418', '#190b36', '#2a1252', '#172554']);
      drawCyberGridLayer(buf.ctx, 100, frame, false, '#c084fc', '#4c1d95');
      drawLightningAndCards(buf.ctx, frame);
      flushPixelBufferToScreen(ctx, buf.canvas);
    }

    const beastsPhase = localSec < 2.45;
    const jadenLp = localSec < 2.0 ? 4000 : lerp(4000, 1500, clamp01((localSec - 2.0) / 0.6));

    drawDuelBoardField(
      ctx,
      'shadow',
      beastsPhase ? 'SACRED BEASTS AWAKEN!' : 'YUBEL VS ELEMENTAL HERO NEOS'
    );
    drawDuelistHud(ctx, { x: 34, y: 38, npcId: 'crowler', name: 'SHADOW DUELIST', lp: 4000, accentHex: '#c084fc' });
    drawDuelistHud(ctx, { x: 950, y: 552, npcId: 'jaden', name: 'JADEN YUKI', lp: jadenLp, accentHex: '#f87171' });

    drawCrispSprite(ctx, getDuelSprite(getCastAppearance('jaden'), 'stance'), 132, 470, 3.6, false);
    drawHandFan(ctx, ['polymerization', 'winged_kuriboh'], 146, 578, { cardW: 44, cardH: 62, spread: 30 });

    if (beastsPhase) {
      // Sacred Beasts summoned sequentially onto Monster Zones M2, M3, M4!
      const summons: Array<{ key: 'uria' | 'hamon' | 'raviel'; slot: number; delay: number; hex: string }> = [
        { key: 'uria', slot: 1, delay: 0.05, hex: '#ef4444' },
        { key: 'hamon', slot: 2, delay: 0.55, hex: '#facc15' },
        { key: 'raviel', slot: 3, delay: 1.05, hex: '#60a5fa' },
      ];
      summons.forEach((s) => {
        const t = easeOutCubic(clamp01((localSec - s.delay) / 0.45));
        if (t <= 0) return;
        drawTradingCard(
          ctx,
          s.key,
          FIELD_X_SLOTS[s.slot],
          lerp(40, OPP_MON_Y, t),
          68,
          92,
          { highlightHex: s.hex }
        );
      });
      drawTradingCard(ctx, 'winged_kuriboh', FIELD_X_SLOTS[2], PLY_MON_Y, 68, 92, {
        defense: true,
        highlightHex: '#fde047',
      });
    } else {
      // Yubel vs Elemental HERO Neos face-to-face clash across center Battle Line!
      const sub = localSec - 2.45;
      const slide = easeOutCubic(clamp01(sub / 0.4));
      drawTradingCard(ctx, 'yubel', FIELD_X_SLOTS[2], lerp(120, OPP_MON_Y, slide), 68, 92, {
        highlightHex: '#c084fc',
      });
      drawTradingCard(
        ctx,
        'neos',
        lerp(146, FIELD_X_SLOTS[2], slide),
        lerp(578, PLY_MON_Y, slide),
        68,
        92,
        { highlightHex: '#38bdf8' }
      );
      drawTradingCard(ctx, 'winged_kuriboh', FIELD_X_SLOTS[1], PLY_MON_Y, 66, 90, {
        highlightHex: '#fde047',
      });
      if (sub >= 1.15 && sub < 2.2) {
        drawAttackClashFx(ctx, FIELD_X_SLOTS[2], BATTLE_LINE_Y, (sub - 1.15) / 1.05, 'CLASH!', '#c084fc');
      }
    }
  }

  /* ────────────────────────────────────────────────────────────────────────
   * ACT 06 (26.5s – 30.0s): DAWN HORIZON, HERO CARDS & TITLE REVEAL -> PRESS_START
   * ──────────────────────────────────────────────────────────────────────── */
  else {
    const buf = getPixelBuffer();
    if (buf) {
      drawSteppedSky(buf.ctx, 102, ['#030d21', '#071b3d', '#0c2b5c', '#124182']);
      drawDuelAcademySilhouette(buf.ctx, -4);
      drawCyberGridLayer(buf.ctx, 102, frame, false);
      drawLightningAndCards(buf.ctx, frame);
      flushPixelBufferToScreen(ctx, buf.canvas);
    }

    const revealT = easeOutCubic(clamp01(localSec / 0.65));
    drawCrispSprite(ctx, getDuelSprite(getCastAppearance('jaden'), 'victory'), 640, 504, 4.2, false);
    drawTradingCard(ctx, 'winged_kuriboh', lerp(-140, 198, revealT), 310, 114, 162, {
      rotationRad: -0.07,
      highlightHex: '#fde047',
    });
    drawTradingCard(ctx, 'neos', lerp(1420, 1082, revealT), 310, 114, 162, {
      rotationRad: 0.07,
      highlightHex: '#38bdf8',
    });
  }

  // Clean classic anime letterbox bars (28px top & bottom)
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, STARTUP_W, 28);
  ctx.fillRect(0, STARTUP_H - 28, STARTUP_W, 28);

  // Brief clean transition flash at act boundaries
  const boundarySecs = [5.0, 10.5, 16.0, 21.5, 26.5];
  for (const b of boundarySecs) {
    const dt = elapsedSec - b;
    if (dt >= 0 && dt < 0.14) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - dt / 0.14) * 0.7})`;
      ctx.fillRect(0, 0, STARTUP_W, STARTUP_H);
    }
  }

  // Smooth flash-to-white right before PRESS_START at 30.0s
  if (elapsedSec > CINEMATIC_DURATION_SEC - 0.5) {
    const fade = (elapsedSec - (CINEMATIC_DURATION_SEC - 0.5)) / 0.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, fade * 0.92)})`;
    ctx.fillRect(0, 0, STARTUP_W, STARTUP_H);
  }
}

function drawMainMenuAtmosphere(
  pCtx: CanvasRenderingContext2D,
  frame: number,
  horizonY: number,
  isMenu: boolean
): void {
  // Subtle twinkling GBA pixel stars
  for (let i = 0; i < 24; i++) {
    const sx = (i * 53 + 17) % PIXEL_W;
    const sy = 5 + ((i * 29 + 7) % Math.max(12, horizonY - 38));
    const twinkle = ((frame >> 2) + i) % 6;
    if (twinkle < 4) {
      px(pCtx, sx, sy, twinkle === 0 ? '#fff0a8' : '#7dd3fc', 1, 1);
    }
  }

  // Slow-drifting stepped GBA clouds behind Duel Academy silhouette
  const drift = Math.floor(frame * 0.25);
  for (let c = 0; c < 3; c++) {
    const cx = (((c * 116 + drift) % (PIXEL_W + 70)) - 35);
    const cy = 14 + (c % 2) * 14;
    px(pCtx, cx, cy, isMenu ? '#102a52' : '#184480', 34, 5);
    px(pCtx, cx + 6, cy - 3, isMenu ? '#173a6e' : '#2563eb', 20, 3);
  }

  // Warm gold beacon & lit Academy windows
  const beaconOn = (frame >> 3) % 2 === 0;
  px(pCtx, 159, 55 + (isMenu ? 2 : -4), beaconOn ? '#fff0a8' : '#e8b931', 2, 2);
  if (beaconOn) {
    px(pCtx, 156, 53 + (isMenu ? 2 : -4), '#38bdf8', 1, 1);
    px(pCtx, 163, 53 + (isMenu ? 2 : -4), '#38bdf8', 1, 1);
  }
  const winY = 88 + (isMenu ? 2 : -4);
  for (let w = 0; w < 10; w++) {
    const wx = 66 + w * 18;
    const lit = (w + Math.floor(frame / 20)) % 3 !== 0;
    px(pCtx, wx, winY, lit ? '#fef08a' : '#1e3a8a', 3, 4);
  }

  // Rising digital Duel Disk energy particles along cyber floor
  for (let p = 0; p < 12; p++) {
    const pxX = (p * 37 + 19) % PIXEL_W;
    const pyY = horizonY + 8 + (((p * 19) - frame * 2) % Math.max(20, PIXEL_H - horizonY - 10) + (PIXEL_H - horizonY - 10)) % Math.max(20, PIXEL_H - horizonY - 10);
    px(pCtx, pxX, pyY, p % 3 === 0 ? '#fde047' : '#38bdf8', 2, 2);
  }
}

export function renderStartupFrame(
  ctx: CanvasRenderingContext2D,
  stage: StartupStage,
  frame: number,
  elapsedSec = 0
): void {
  if (stage === 'BOOT_VISTA') {
    renderOpeningSequence30s(ctx, frame, elapsedSec);
    return;
  }

  const buf = getPixelBuffer();
  const pCtx = buf ? buf.ctx : ctx;

  if (stage === 'BOOT_CREDIT') {
    drawSteppedSky(pCtx, 98, ['#020814', '#04122b', '#081f47', '#0d316e']);
    drawCyberGridLayer(pCtx, 98, frame, false);
    drawPixelDuelDiskEmblem(pCtx, 160, 62, frame);
  } else if (stage === 'PRESS_START') {
    drawSteppedSky(pCtx, 102, ['#030d21', '#071b3d', '#0c2b5c', '#124182']);
    drawDuelAcademySilhouette(pCtx, -4);
    drawMainMenuAtmosphere(pCtx, frame, 102, false);
    drawCyberGridLayer(pCtx, 102, frame, false);
    drawLightningAndCards(pCtx, frame);
  } else {
    drawSteppedSky(pCtx, 104, ['#020817', '#051229', '#081e42', '#0d2e63']);
    drawDuelAcademySilhouette(pCtx, 2);
    drawMainMenuAtmosphere(pCtx, frame, 104, true);
    drawCyberGridLayer(pCtx, 104, frame, true);
  }

  if (buf) {
    flushPixelBufferToScreen(ctx, buf.canvas);
  }
}
