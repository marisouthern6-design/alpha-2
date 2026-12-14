/**
 * Authentic GBA Pixel-Art Duel Board & Playmat Renderer
 * Renders crisp 320x200 offscreen pixel canvases (imageSmoothingEnabled = false)
 * using deliberate pixel clusters, Bayer 4x4 dithering, carved borders,
 * centerpiece emblems, and Duel Disk / stadium decorations.
 */
import {
  BOARD_THEME_MAP,
  type BoardBorderId,
  type BoardConfig,
  type BoardDecorationId,
  type CenterpieceEmblemId,
  GLOW_PALETTES,
  type PlaymatPatternId,
  resolveEffectiveAnimationStyle,
} from '../data/duelBoards';

export const BOARD_PIXEL_W = 320;
export const BOARD_PIXEL_H = 200;

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const boardCache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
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

function pxCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  outlineOnly = false
): void {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (outlineOnly ? d >= r - 1.15 && d <= r + 0.35 : d <= r + 0.25) {
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

function drawDitherBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cTop: string,
  cMid: string,
  cBot: string
): void {
  for (let py = 0; py < h; py++) {
    const t = py / Math.max(1, h - 1);
    for (let pxX = 0; pxX < w; pxX++) {
      const b = BAYER4[py & 3][pxX & 3] / 16;
      let col = cMid;
      if (t < 0.45) {
        col = t / 0.45 > b ? cMid : cTop;
      } else {
        col = (t - 0.45) / 0.55 > b ? cBot : cMid;
      }
      ctx.fillStyle = col;
      ctx.fillRect(x + pxX, y + py, 1, 1);
    }
  }
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  patternId: PlaymatPatternId,
  themeId: BoardConfig['themeId']
): void {
  const pal = (BOARD_THEME_MAP[themeId] ?? BOARD_THEME_MAP.gx_duel_academy).palette;

  switch (patternId) {
    case 'sandstone_checker': {
      // Master Field warm sandstone checker tiles inspired by Egyptian field ref
      for (let ty = 0; ty < BOARD_PIXEL_H; ty += 16) {
        for (let tx = 0; tx < BOARD_PIXEL_W; tx += 20) {
          const isEven = ((tx / 20 + ty / 16) | 0) % 2 === 0;
          px(ctx, tx, ty, isEven ? '#7a451c' : '#583012', 20, 16);
          px(ctx, tx, ty, isEven ? '#8c5224' : '#653715', 19, 1);
          px(ctx, tx, ty, '#3a1c08', 20, 1);
          px(ctx, tx, ty, '#3a1c08', 1, 16);
        }
      }
      // Center sandstone lane band
      px(ctx, 20, 82, '#8f5525', 280, 36);
      px(ctx, 20, 82, '#d49a45', 280, 2);
      px(ctx, 20, 116, '#d49a45', 280, 2);
      break;
    }

    case 'hex_honeycomb': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, pal.bgDark, pal.bgMid, pal.bgDark);
      // Crisp pixel hex cells across playmat
      ctx.fillStyle = pal.accent;
      for (let row = 0; row < 15; row++) {
        const y0 = row * 14;
        const xOffset = row % 2 === 0 ? 0 : 12;
        for (let col = -1; col < 15; col++) {
          const x0 = col * 24 + xOffset;
          // Top horizontal bar & diagonal hex edges
          px(ctx, x0 + 4, y0, '#0e6685', 8, 1);
          px(ctx, x0 + 2, y0 + 2, '#0e6685', 2, 2);
          px(ctx, x0 + 12, y0 + 2, '#0e6685', 2, 2);
          px(ctx, x0, y0 + 4, '#1588ad', 2, 5);
          px(ctx, x0 + 14, y0 + 4, '#1588ad', 2, 5);
          px(ctx, x0 + 2, y0 + 9, '#0e6685', 2, 2);
          px(ctx, x0 + 12, y0 + 9, '#0e6685', 2, 2);
          if ((row + col) % 5 === 0) {
            px(ctx, x0 + 5, y0 + 4, '#154e6b', 6, 5);
          }
        }
      }
      // Horizontal center energy channel
      px(ctx, 0, 97, '#08364d', BOARD_PIXEL_W, 6);
      px(ctx, 0, 99, '#38bdf8', BOARD_PIXEL_W, 2);
      break;
    }

    case 'cyber_mandala': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#031224', '#092f52', '#031224');
      // Concentric crisp wireframe circles & radial circuit spokes
      pxCircle(ctx, 160, 100, 84, '#0c4e7a', true);
      pxCircle(ctx, 160, 100, 62, '#1372ab', true);
      pxCircle(ctx, 160, 100, 40, '#22a7d6', true);
      px(ctx, 0, 100, '#0e5b8a', BOARD_PIXEL_W, 1);
      px(ctx, 160, 0, '#0e5b8a', 1, BOARD_PIXEL_H);
      for (let x = 20; x < BOARD_PIXEL_W; x += 28) {
        px(ctx, x, 10, '#0a3e63', 1, 180);
      }
      for (let y = 16; y < BOARD_PIXEL_H; y += 24) {
        px(ctx, 12, y, '#0a3e63', 296, 1);
      }
      break;
    }

    case 'stadium_spotlights': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#07143b', '#123082', '#091a4d');
      // Pixel crowd bleacher rows top & bottom
      for (let y = 8; y < 34; y += 4) {
        px(ctx, 8, y, '#0e245c', 304, 2);
        for (let x = 14; x < 304; x += 11) {
          px(ctx, x, y - 1, (x + y) % 3 === 0 ? '#93c5fd' : '#facc15', 2, 1);
        }
      }
      // Diagonal pixel stadium light beams
      for (let i = 0; i < 65; i++) {
        px(ctx, 18 + i * 2, 12 + i * 2, 'rgba(186,230,253,0.10)', 26, 2);
        px(ctx, 276 - i * 2, 12 + i * 2, 'rgba(186,230,253,0.10)', 26, 2);
      }
      // Center illuminated arena strip
      px(ctx, 24, 96, '#1d4ed8', 272, 8);
      px(ctx, 24, 99, '#93c5fd', 272, 2);
      break;
    }

    case 'skyscraper_pixel': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#091333', '#1d2d6b', '#131d47');
      // Hero city skyline pixel buildings left & right
      const towers = [
        [10, 48, 22, 140],
        [34, 62, 18, 126],
        [54, 84, 16, 104],
        [250, 74, 18, 114],
        [270, 50, 20, 138],
        [292, 66, 18, 122],
      ];
      for (const [bx, by, bw, bh] of towers) {
        px(ctx, bx, by, '#0b1024', bw, bh);
        px(ctx, bx, by, '#38bdf8', bw, 1);
        for (let wy = by + 6; wy < by + bh - 8; wy += 7) {
          for (let wx = bx + 3; wx < bx + bw - 4; wx += 5) {
            if ((wx + wy) % 3 !== 0) {
              px(ctx, wx, wy, (wx + wy) % 4 === 0 ? '#facc15' : '#60a5fa', 2, 3);
            }
          }
        }
      }
      // Subtle floor grid over center
      for (let x = 32; x < BOARD_PIXEL_W - 32; x += 24) {
        px(ctx, x, 24, '#243c7a', 1, 152);
      }
      px(ctx, 24, 99, '#ef4444', 272, 2);
      break;
    }

    case 'clocktower_cog': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#0d0f24', '#1f234a', '#160d29');
      // Giant notched clock gear ring centered on playmat
      pxCircle(ctx, 160, 100, 68, '#2b2f59', true);
      pxCircle(ctx, 160, 100, 52, '#3b2447', true);
      for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI) / 6;
        const gx = Math.round(160 + Math.cos(ang) * 68);
        const gy = Math.round(100 + Math.sin(ang) * 68);
        px(ctx, gx - 3, gy - 3, '#fb7185', 6, 6);
        px(ctx, gx - 1, gy - 1, '#fecdd3', 2, 2);
      }
      // Clock hands
      px(ctx, 159, 46, '#94a3b8', 2, 54);
      px(ctx, 160, 99, '#94a3b8', 38, 2);
      break;
    }

    case 'arcane_bolts': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#120724', '#2e105c', '#140626');
      // Jagged violet/cyan pixel lightning bolts from center outward
      const bolts: [number, number][][] = [
        [[150, 94], [120, 74], [98, 82], [68, 56], [42, 62], [18, 38]],
        [[170, 94], [202, 70], [224, 78], [254, 52], [282, 58], [302, 34]],
        [[148, 108], [116, 128], [94, 120], [64, 146], [36, 138], [16, 164]],
        [[172, 108], [204, 130], [228, 122], [258, 148], [284, 142], [304, 166]],
      ];
      for (const poly of bolts) {
        for (let i = 0; i < poly.length - 1; i++) {
          const [x1, y1] = poly[i];
          const [x2, y2] = poly[i + 1];
          const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
          for (let s = 0; s <= steps; s++) {
            const x = Math.round(x1 + ((x2 - x1) * s) / steps);
            const y = Math.round(y1 + ((y2 - y1) * s) / steps);
            px(ctx, x - 1, y - 1, '#a855f7', 3, 3);
            px(ctx, x, y, i % 2 === 0 ? '#f0abfc' : '#38bdf8', 1, 1);
          }
        }
      }
      break;
    }

    case 'crystal_prism_grid': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#07241e', '#115444', '#082b23');
      // Diamond prism tessellation
      for (let y = 12; y < BOARD_PIXEL_H - 12; y += 24) {
        for (let x = 16; x < BOARD_PIXEL_W - 16; x += 28) {
          px(ctx, x, y - 4, '#1b7a62', 2, 9);
          px(ctx, x - 4, y, '#1b7a62', 9, 2);
          px(ctx, x - 1, y - 1, '#6ee7b7', 3, 3);
        }
      }
      px(ctx, 16, 99, '#f472b6', 288, 2);
      break;
    }

    case 'shadow_vortex': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#090314', '#260b47', '#090314');
      pxCircle(ctx, 160, 100, 74, '#3b126b', true);
      pxCircle(ctx, 160, 100, 54, '#581c87', true);
      pxCircle(ctx, 160, 100, 34, '#7e22ce', true);
      // Floating dark spirit embers
      for (let i = 0; i < 18; i++) {
        const sx = (i * 47 + 23) % 290 + 15;
        const sy = (i * 31 + 17) % 170 + 15;
        px(ctx, sx, sy, '#c084fc', 2, 2);
        px(ctx, sx, sy - 2, '#6b21a8', 1, 2);
      }
      break;
    }

    case 'volcanic_forge': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#140506', '#2e0b0e', '#170608');
      // Cracked magma veins
      for (let i = 0; i < 8; i++) {
        const startX = 24 + i * 38;
        let cx = startX;
        let cy = i % 2 === 0 ? 16 : 182;
        for (let s = 0; s < 22; s++) {
          px(ctx, cx, cy, '#dc2626', 2, 2);
          if (s % 4 === 0) px(ctx, cx, cy, '#facc15', 1, 1);
          cx += (s % 3) - 1;
          cy += i % 2 === 0 ? 3 : -3;
        }
      }
      px(ctx, 14, 99, '#f97316', 292, 2);
      break;
    }

    case 'kaiba_marble': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, pal.bgDark, pal.bgMid, pal.bgDark);
      for (let ty = 0; ty < BOARD_PIXEL_H; ty += 20) {
        for (let tx = 0; tx < BOARD_PIXEL_W; tx += 32) {
          const even = ((tx / 32 + ty / 20) | 0) % 2 === 0;
          px(ctx, tx + 1, ty + 1, even ? pal.bgLight : pal.bgMid, 30, 18);
          px(ctx, tx + 4, ty + 6, 'rgba(255,255,255,0.12)', 10, 1);
        }
      }
      px(ctx, 14, 98, '#e2e8f0', 292, 4);
      px(ctx, 14, 99, '#38bdf8', 292, 2);
      break;
    }

    case 'classic_felt': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#141936', '#242d5e', '#121630');
      for (let x = 20; x < BOARD_PIXEL_W - 20; x += 16) {
        px(ctx, x, 14, '#1b2247', 1, BOARD_PIXEL_H - 28);
      }
      for (let y = 16; y < BOARD_PIXEL_H - 16; y += 16) {
        px(ctx, 16, y, '#1b2247', BOARD_PIXEL_W - 32, 1);
      }
      px(ctx, 18, 99, '#eab308', 284, 2);
      break;
    }

    case 'budokai_stone': {
      for (let ty = 0; ty < BOARD_PIXEL_H; ty += 16) {
        for (let tx = 0; tx < BOARD_PIXEL_W; tx += 20) {
          const even = ((tx / 20 + ty / 16) | 0) % 2 === 0;
          px(ctx, tx, ty, even ? '#8c693e' : '#73532d', 20, 16);
          px(ctx, tx, ty, even ? '#a88151' : '#856238', 19, 1);
          px(ctx, tx, ty, '#422c14', 20, 1);
          px(ctx, tx, ty, '#422c14', 1, 16);
        }
      }
      // Out-of-bounds tournament grass apron along outer left/right edges
      px(ctx, 8, 8, '#2d5c28', 14, BOARD_PIXEL_H - 16);
      px(ctx, BOARD_PIXEL_W - 22, 8, '#2d5c28', 14, BOARD_PIXEL_H - 16);
      px(ctx, 22, 98, '#facc15', 276, 4);
      break;
    }

    case 'capsule_circuit': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#0b1e3b', '#1a3f73', '#0d2347');
      for (let ty = 12; ty < BOARD_PIXEL_H - 12; ty += 22) {
        for (let tx = 14; tx < BOARD_PIXEL_W - 14; tx += 36) {
          px(ctx, tx, ty, '#0f2952', 32, 18);
          px(ctx, tx + 1, ty + 1, '#38bdf8', 30, 1);
          px(ctx, tx + 4, ty + 6, '#e0f2fe', 4, 2);
          px(ctx, tx + 24, ty + 6, '#38bdf8', 4, 2);
        }
      }
      px(ctx, 16, 98, '#f8fafc', 288, 4);
      px(ctx, 16, 99, '#0284c7', 288, 2);
      break;
    }

    case 'namek_ripples': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#042626', '#0e524f', '#052b2a');
      for (let y = 16; y < BOARD_PIXEL_H - 12; y += 14) {
        for (let x = 12 + ((y % 28) ? 8 : 0); x < BOARD_PIXEL_W - 20; x += 26) {
          px(ctx, x, y, '#34d399', 10, 1);
          px(ctx, x + 2, y + 1, '#a7f3d0', 5, 1);
        }
      }
      // Distant alien islands on horizon
      px(ctx, 26, 22, '#15803d', 28, 6);
      px(ctx, 262, 168, '#15803d', 32, 6);
      px(ctx, 16, 99, '#4ade80', 288, 2);
      break;
    }

    case 'gothic_cobble': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#121324', '#242642', '#121324');
      for (let ty = 10; ty < BOARD_PIXEL_H - 10; ty += 12) {
        const off = ((ty / 12) | 0) % 2 === 0 ? 0 : 10;
        for (let tx = 8; tx < BOARD_PIXEL_W - 8; tx += 20) {
          px(ctx, tx + off, ty, '#2c2f52', 18, 10);
          px(ctx, tx + off, ty, '#464a78', 18, 1);
          px(ctx, tx + off, ty + 9, '#0c0d1a', 18, 1);
        }
      }
      px(ctx, 14, 99, '#fb7185', 292, 2);
      break;
    }

    case 'moon_stripes': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#1a0612', '#3d0e28', '#170510');
      for (let y = 14; y < BOARD_PIXEL_H - 14; y += 12) {
        px(ctx, 10, y, y % 24 === 0 ? '#5c1438' : '#2b091b', BOARD_PIXEL_W - 20, 4);
      }
      px(ctx, 16, 98, '#fb7185', 288, 4);
      px(ctx, 16, 99, '#fde047', 288, 2);
      break;
    }

    case 'spirit_tatami': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#07241e', '#11473c', '#07241e');
      for (let ty = 10; ty < BOARD_PIXEL_H - 10; ty += 20) {
        for (let tx = 10; tx < BOARD_PIXEL_W - 10; tx += 40) {
          px(ctx, tx + 1, ty + 1, '#14594a', 38, 18);
          px(ctx, tx + 1, ty + 1, '#0c3b30', 38, 2);
          px(ctx, tx + 1, ty + 17, '#0c3b30', 38, 2);
          for (let wx = tx + 4; wx < tx + 36; wx += 4) {
            px(ctx, wx, ty + 4, '#1b6e5b', 1, 12);
          }
        }
      }
      px(ctx, 16, 99, '#4ade80', 288, 2);
      break;
    }

    case 'tournament_ring': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#1a1715', '#362e29', '#1a1715');
      pxCircle(ctx, 160, 100, 88, '#54463d', true);
      pxCircle(ctx, 160, 100, 82, '#22c55e', true);
      pxCircle(ctx, 160, 100, 56, '#4a3d35', true);
      px(ctx, 16, 99, '#4ade80', 288, 2);
      break;
    }

    case 'plank_deck': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#301a0b', '#5e3619', '#2b1608');
      for (let y = 8; y < BOARD_PIXEL_H - 8; y += 10) {
        px(ctx, 8, y, y % 20 === 0 ? '#6e401f' : '#573116', BOARD_PIXEL_W - 16, 8);
        px(ctx, 8, y + 8, '#261306', BOARD_PIXEL_W - 16, 2);
        const nailShift = ((y / 10) % 3) * 18;
        for (let x = 24 + nailShift; x < BOARD_PIXEL_W - 24; x += 56) {
          px(ctx, x, y + 2, '#1f0f04', 2, 6);
          px(ctx, x + 3, y + 3, '#fbbf24', 1, 1);
        }
      }
      px(ctx, 16, 99, '#38bdf8', 288, 2);
      break;
    }

    case 'nautical_chart': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#4f3d1e', '#755b30', '#4a381b');
      for (let x = 20; x < BOARD_PIXEL_W - 20; x += 28) {
        px(ctx, x, 10, '#594422', 1, BOARD_PIXEL_H - 20);
      }
      for (let y = 16; y < BOARD_PIXEL_H - 16; y += 22) {
        px(ctx, 10, y, '#594422', BOARD_PIXEL_W - 20, 1);
      }
      pxCircle(ctx, 72, 54, 18, '#8f723e', true);
      pxCircle(ctx, 248, 146, 18, '#8f723e', true);
      px(ctx, 16, 99, '#facc15', 288, 2);
      break;
    }

    case 'scroll_parchment': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#423523', '#6b573b', '#3d301f');
      px(ctx, 18, 14, '#856d4c', BOARD_PIXEL_W - 36, BOARD_PIXEL_H - 28);
      px(ctx, 20, 16, '#755f41', BOARD_PIXEL_W - 40, BOARD_PIXEL_H - 32);
      // Ink scroll brackets left & right
      px(ctx, 12, 10, '#1f160c', 6, BOARD_PIXEL_H - 20);
      px(ctx, BOARD_PIXEL_W - 18, 10, '#1f160c', 6, BOARD_PIXEL_H - 20);
      px(ctx, 22, 99, '#dc2626', 276, 2);
      break;
    }

    case 'leaf_canopy': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#0e2413', '#1f4a27', '#0e2413');
      for (let i = 0; i < 28; i++) {
        const lx = (i * 43 + 19) % 290 + 15;
        const ly = (i * 29 + 11) % 172 + 14;
        px(ctx, lx, ly, i % 2 === 0 ? '#2f6e3a' : '#4ade80', 4, 2);
      }
      // Three training timber posts across background corners
      px(ctx, 32, 34, '#6b4226', 8, 26);
      px(ctx, 280, 140, '#6b4226', 8, 26);
      px(ctx, 16, 99, '#fb923c', 288, 2);
      break;
    }

    case 'wisteria_weave': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#140e29', '#2b1f54', '#140e29');
      for (let y = 10; y < BOARD_PIXEL_H - 10; y += 8) {
        px(ctx, 10, y, '#38296b', BOARD_PIXEL_W - 20, 2);
      }
      // Hanging pixel wisteria blossom clusters along top/sides
      for (let x = 24; x < BOARD_PIXEL_W - 24; x += 34) {
        px(ctx, x, 8, '#c084fc', 6, 10);
        px(ctx, x + 2, 16, '#e9d5ff', 3, 6);
      }
      px(ctx, 16, 99, '#c084fc', 288, 2);
      break;
    }

    case 'cursed_ripples': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#050712', '#111636', '#050712');
      pxCircle(ctx, 160, 100, 86, '#1e295e', true);
      pxCircle(ctx, 160, 100, 68, '#283675', true);
      pxCircle(ctx, 160, 100, 48, '#38bdf8', true);
      px(ctx, 16, 99, '#ef4444', 288, 2);
      break;
    }

    case 'guild_timber': {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, '#2e130c', '#5e2718', '#29100a');
      for (let ty = 12; ty < BOARD_PIXEL_H - 12; ty += 14) {
        px(ctx, 12, ty, '#702f1d', BOARD_PIXEL_W - 24, 11);
        px(ctx, 12, ty + 11, '#1c0a05', BOARD_PIXEL_W - 24, 2);
      }
      px(ctx, 16, 99, '#facc15', 288, 2);
      break;
    }

    case 'hero_turf': {
      for (let ty = 10; ty < BOARD_PIXEL_H - 10; ty += 16) {
        const light = ((ty / 16) | 0) % 2 === 0;
        px(ctx, 0, ty, light ? '#1f5e3f' : '#16452e', BOARD_PIXEL_W, 16);
      }
      px(ctx, 20, 16, '#ffffff', BOARD_PIXEL_W - 40, 2);
      px(ctx, 20, BOARD_PIXEL_H - 18, '#ffffff', BOARD_PIXEL_W - 40, 2);
      px(ctx, 16, 98, '#facc15', 288, 4);
      break;
    }

    case 'academy_tile':
    default: {
      drawDitherBand(ctx, 0, 0, BOARD_PIXEL_W, BOARD_PIXEL_H, pal.bgDark, pal.bgMid, pal.bgDark);
      for (let x = 16; x < BOARD_PIXEL_W; x += 24) {
        px(ctx, x, 8, 'rgba(148, 197, 255, 0.14)', 1, BOARD_PIXEL_H - 16);
      }
      for (let y = 12; y < BOARD_PIXEL_H; y += 20) {
        px(ctx, 8, y, 'rgba(148, 197, 255, 0.14)', BOARD_PIXEL_W - 16, 1);
      }
      px(ctx, 16, 98, pal.borderOuter, 288, 4);
      px(ctx, 16, 99, pal.accent, 288, 2);
      break;
    }
  }
}

function drawEmblem(
  ctx: CanvasRenderingContext2D,
  emblemId: CenterpieceEmblemId,
  themeId: BoardConfig['themeId']
): void {
  if (emblemId === 'none') return;
  const cx = 160;
  const cy = 100;
  const pal = (BOARD_THEME_MAP[themeId] ?? BOARD_THEME_MAP.gx_duel_academy).palette;

  switch (emblemId) {
    case 'millennium_eye': {
      // Master Field Millennium Eye seal
      pxCircle(ctx, cx, cy, 20, '#3a1c08');
      pxCircle(ctx, cx, cy, 18, '#c27c24');
      pxCircle(ctx, cx, cy, 15, '#7a451c');
      // Almond eye outline
      for (let dx = -12; dx <= 12; dx++) {
        const ySpan = Math.round(7 * (1 - (dx * dx) / 150));
        px(ctx, cx + dx, cy - ySpan, '#0f0702', 1, 2);
        px(ctx, cx + dx, cy + ySpan - 1, '#0f0702', 1, 2);
      }
      pxCircle(ctx, cx, cy, 4, '#0f0702');
      pxCircle(ctx, cx, cy, 2, '#facc15');
      // Lower teardrop stem
      px(ctx, cx - 2, cy + 7, '#0f0702', 4, 8);
      px(ctx, cx - 1, cy + 8, '#facc15', 2, 5);
      break;
    }

    case 'duel_academy': {
      pxCircle(ctx, cx, cy, 20, '#142342');
      pxCircle(ctx, cx, cy, 18, '#26568f');
      pxCircle(ctx, cx, cy, 14, '#0e1e38');
      // Three Slifer-Ra-Obelisk pillars in center
      px(ctx, cx - 9, cy - 8, '#ef4444', 5, 16);
      px(ctx, cx - 2, cy - 10, '#facc15', 5, 20);
      px(ctx, cx + 5, cy - 8, '#38bdf8', 5, 16);
      px(ctx, cx - 11, cy + 6, '#e8b931', 22, 3);
      break;
    }

    case 'hero_crest': {
      pxCircle(ctx, cx, cy, 18, '#0b1224');
      // Winged Crimson/Cobalt Shield H
      px(ctx, cx - 16, cy - 6, '#38bdf8', 6, 12);
      px(ctx, cx + 10, cy - 6, '#38bdf8', 6, 12);
      px(ctx, cx - 9, cy - 11, '#dc2626', 18, 22);
      px(ctx, cx - 6, cy - 8, '#facc15', 3, 16);
      px(ctx, cx + 3, cy - 8, '#facc15', 3, 16);
      px(ctx, cx - 6, cy - 1, '#facc15', 12, 3);
      break;
    }

    case 'cyber_mandala':
    case 'cyber_dragon_core': {
      pxCircle(ctx, cx, cy, 22, '#041f2e');
      pxCircle(ctx, cx, cy, 20, '#22d3ee', true);
      pxCircle(ctx, cx, cy, 13, '#38bdf8', true);
      pxCircle(ctx, cx, cy, 6, '#0ea5e9');
      pxCircle(ctx, cx, cy, 3, '#e0f2fe');
      px(ctx, cx - 22, cy, '#22d3ee', 10, 1);
      px(ctx, cx + 12, cy, '#22d3ee', 10, 1);
      px(ctx, cx, cy - 22, '#22d3ee', 1, 10);
      px(ctx, cx, cy + 12, '#22d3ee', 1, 10);
      break;
    }

    case 'rainbow_gems': {
      pxCircle(ctx, cx, cy, 20, '#072e26');
      pxCircle(ctx, cx, cy, 18, '#34d399', true);
      const gemColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#818cf8', '#e879f9'];
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 - Math.PI / 2;
        const gx = Math.round(cx + Math.cos(ang) * 11);
        const gy = Math.round(cy + Math.sin(ang) * 11);
        px(ctx, gx - 2, gy - 2, gemColors[i], 4, 4);
      }
      pxCircle(ctx, cx, cy, 4, '#ffffff');
      break;
    }

    case 'arcane_circle':
    case 'shadow_seal': {
      const col = emblemId === 'shadow_seal' ? '#a855f7' : '#e879f9';
      pxCircle(ctx, cx, cy, 21, '#18082b');
      pxCircle(ctx, cx, cy, 19, col, true);
      pxCircle(ctx, cx, cy, 13, col, true);
      px(ctx, cx - 12, cy - 5, col, 24, 1);
      px(ctx, cx - 12, cy + 5, col, 24, 1);
      px(ctx, cx - 1, cy - 14, col, 2, 28);
      pxCircle(ctx, cx, cy, 4, '#f0abfc');
      break;
    }

    case 'clocktower_gear': {
      pxCircle(ctx, cx, cy, 19, '#1b1d3d');
      pxCircle(ctx, cx, cy, 17, '#fb7185', true);
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        px(ctx, Math.round(cx + Math.cos(ang) * 17) - 2, Math.round(cy + Math.sin(ang) * 17) - 2, '#fb7185', 4, 4);
      }
      px(ctx, cx - 1, cy - 10, '#fef08a', 2, 10);
      px(ctx, cx, cy - 1, '#fef08a', 8, 2);
      break;
    }

    case 'blue_eyes_sigil':
    case 'red_eyes_crest': {
      const isBlue = emblemId === 'blue_eyes_sigil';
      const primary = isBlue ? '#bae6fd' : '#ef4444';
      const dark = isBlue ? '#1e3a8a' : '#450a0a';
      pxCircle(ctx, cx, cy, 19, dark);
      pxCircle(ctx, cx, cy, 17, primary, true);
      // Stylized dragon silhouette head & wings
      px(ctx, cx - 12, cy - 5, primary, 6, 10);
      px(ctx, cx + 6, cy - 5, primary, 6, 10);
      px(ctx, cx - 5, cy - 9, primary, 10, 18);
      px(ctx, cx - 3, cy - 3, isBlue ? '#38bdf8' : '#facc15', 2, 2);
      px(ctx, cx + 1, cy - 3, isBlue ? '#38bdf8' : '#facc15', 2, 2);
      break;
    }

    case 'slifer_crest':
    case 'ra_crest':
    case 'obelisk_crest': {
      const col =
        emblemId === 'slifer_crest'
          ? '#ef4444'
          : emblemId === 'ra_crest'
            ? '#facc15'
            : '#60a5fa';
      pxCircle(ctx, cx, cy, 18, '#0f172a');
      pxCircle(ctx, cx, cy, 15, col, true);
      px(ctx, cx - 7, cy - 9, col, 14, 18);
      px(ctx, cx - 4, cy - 5, '#ffffff', 8, 10);
      break;
    }

    case 'ki_dragon_orb': {
      pxCircle(ctx, cx, cy, 20, '#362107');
      pxCircle(ctx, cx, cy, 17, '#f97316');
      pxCircle(ctx, cx, cy, 14, '#facc15');
      px(ctx, cx - 5, cy - 5, '#fef08a', 4, 4);
      // 4 glowing crimson star pips
      px(ctx, cx - 5, cy + 2, '#dc2626', 3, 3);
      px(ctx, cx + 2, cy - 4, '#dc2626', 3, 3);
      px(ctx, cx + 3, cy + 3, '#dc2626', 3, 3);
      px(ctx, cx - 1, cy - 1, '#dc2626', 3, 3);
      break;
    }

    case 'capsule_star': {
      pxCircle(ctx, cx, cy, 19, '#091529');
      pxCircle(ctx, cx, cy, 17, '#e2e8f0');
      pxCircle(ctx, cx, cy, 13, '#1d4ed8');
      px(ctx, cx - 7, cy - 5, '#ffffff', 14, 4);
      px(ctx, cx - 7, cy - 5, '#ffffff', 4, 10);
      px(ctx, cx - 7, cy + 1, '#ffffff', 14, 4);
      break;
    }

    case 'grinning_crescent': {
      pxCircle(ctx, cx, cy, 20, '#140510');
      pxCircle(ctx, cx, cy, 17, '#fde047');
      pxCircle(ctx, cx + 6, cy - 3, 13, '#140510');
      // Grinning tooth pixels
      px(ctx, cx - 11, cy + 3, '#ffffff', 10, 3);
      px(ctx, cx - 9, cy + 3, '#140510', 1, 3);
      px(ctx, cx - 5, cy + 3, '#140510', 1, 3);
      px(ctx, cx - 9, cy - 7, '#dc2626', 3, 3);
      break;
    }

    case 'spirit_ray_seal': {
      pxCircle(ctx, cx, cy, 20, '#041f19');
      pxCircle(ctx, cx, cy, 17, '#4ade80', true);
      pxCircle(ctx, cx, cy, 10, '#2dd4bf');
      px(ctx, cx - 12, cy - 1, '#bbf7d0', 24, 2);
      px(ctx, cx - 1, cy - 12, '#bbf7d0', 2, 24);
      break;
    }

    case 'pirate_compass': {
      pxCircle(ctx, cx, cy, 20, '#1f1207');
      pxCircle(ctx, cx, cy, 18, '#eab308', true);
      px(ctx, cx - 2, cy - 15, '#fef08a', 4, 30);
      px(ctx, cx - 15, cy - 2, '#fef08a', 30, 4);
      pxCircle(ctx, cx, cy, 5, '#38bdf8');
      break;
    }

    case 'konoha_swirl': {
      pxCircle(ctx, cx, cy, 19, '#142617');
      pxCircle(ctx, cx, cy, 16, '#fb923c', true);
      pxCircle(ctx, cx, cy, 10, '#facc15', true);
      pxCircle(ctx, cx, cy, 4, '#fed7aa');
      px(ctx, cx + 8, cy - 6, '#4ade80', 8, 4);
      break;
    }

    case 'shinobi_kanji': {
      pxCircle(ctx, cx, cy, 19, '#1f160c');
      pxCircle(ctx, cx, cy, 17, '#dc2626', true);
      px(ctx, cx - 9, cy - 8, '#f8fafc', 18, 3);
      px(ctx, cx - 2, cy - 10, '#f8fafc', 4, 20);
      px(ctx, cx - 10, cy + 4, '#f8fafc', 20, 3);
      break;
    }

    case 'soul_torii': {
      pxCircle(ctx, cx, cy, 19, '#0c0d17');
      px(ctx, cx - 15, cy - 10, '#ef4444', 30, 4);
      px(ctx, cx - 12, cy - 4, '#ef4444', 24, 3);
      px(ctx, cx - 9, cy - 8, '#dc2626', 4, 22);
      px(ctx, cx + 5, cy - 8, '#dc2626', 4, 22);
      break;
    }

    case 'guild_emblem': {
      pxCircle(ctx, cx, cy, 19, '#1f0b07');
      pxCircle(ctx, cx, cy, 17, '#facc15', true);
      px(ctx, cx - 10, cy - 8, '#fb923c', 6, 16);
      px(ctx, cx + 4, cy - 8, '#fb923c', 6, 16);
      px(ctx, cx - 5, cy - 12, '#fef08a', 10, 22);
      break;
    }

    case 'hunters_hex': {
      pxCircle(ctx, cx, cy, 19, '#091021');
      pxCircle(ctx, cx, cy, 17, '#34d399', true);
      px(ctx, cx - 10, cy - 10, '#ef4444', 20, 20);
      px(ctx, cx - 6, cy - 6, '#f8fafc', 12, 12);
      px(ctx, cx - 2, cy - 2, '#1e3a8a', 4, 4);
      break;
    }

    case 'domain_ring': {
      pxCircle(ctx, cx, cy, 20, '#040614');
      pxCircle(ctx, cx, cy, 18, '#38bdf8', true);
      pxCircle(ctx, cx, cy, 12, '#ef4444', true);
      pxCircle(ctx, cx, cy, 6, '#020617');
      break;
    }

    case 'wisteria_crest': {
      pxCircle(ctx, cx, cy, 19, '#120a26');
      pxCircle(ctx, cx, cy, 17, '#c084fc', true);
      px(ctx, cx - 6, cy - 10, '#e9d5ff', 12, 6);
      px(ctx, cx - 4, cy - 3, '#c084fc', 8, 8);
      px(ctx, cx - 2, cy + 6, '#a855f7', 4, 6);
      break;
    }

    case 'hero_star_v': {
      pxCircle(ctx, cx, cy, 19, '#0c2419');
      pxCircle(ctx, cx, cy, 17, '#facc15', true);
      px(ctx, cx - 10, cy - 9, '#ef4444', 5, 16);
      px(ctx, cx + 5, cy - 9, '#ef4444', 5, 16);
      px(ctx, cx - 5, cy + 4, '#ffffff', 10, 5);
      break;
    }

    case 'classic_star':
    case 'tournament_trophy':
    default: {
      pxCircle(ctx, cx, cy, 19, pal.borderOuter);
      pxCircle(ctx, cx, cy, 16, pal.accent, true);
      px(ctx, cx - 2, cy - 11, '#facc15', 4, 22);
      px(ctx, cx - 11, cy - 2, '#facc15', 22, 4);
      px(ctx, cx - 6, cy - 6, '#fef08a', 12, 12);
      break;
    }
  }
}

function drawBorder(ctx: CanvasRenderingContext2D, borderId: BoardBorderId, accent: string): void {
  switch (borderId) {
    case 'egyptian_frieze': {
      // Master Field stone wall & emerald-gold carved border
      px(ctx, 0, 0, '#1c0e04', BOARD_PIXEL_W, 8);
      px(ctx, 0, BOARD_PIXEL_H - 8, '#1c0e04', BOARD_PIXEL_W, 8);
      px(ctx, 0, 0, '#1c0e04', 8, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 8, 0, '#1c0e04', 8, BOARD_PIXEL_H);

      px(ctx, 2, 2, '#c28b38', BOARD_PIXEL_W - 4, 4);
      px(ctx, 2, BOARD_PIXEL_H - 6, '#c28b38', BOARD_PIXEL_W - 4, 4);
      px(ctx, 2, 2, '#c28b38', 4, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 6, 2, '#c28b38', 4, BOARD_PIXEL_H - 4);
      // Green & gold frieze dashes
      for (let x = 16; x < BOARD_PIXEL_W - 24; x += 24) {
        px(ctx, x, 2, '#228b4c', 10, 4);
        px(ctx, x, BOARD_PIXEL_H - 6, '#228b4c', 10, 4);
      }
      // Corner golden pyramids
      px(ctx, 1, 1, '#facc15', 10, 10);
      px(ctx, BOARD_PIXEL_W - 11, 1, '#facc15', 10, 10);
      px(ctx, 1, BOARD_PIXEL_H - 11, '#facc15', 10, 10);
      px(ctx, BOARD_PIXEL_W - 11, BOARD_PIXEL_H - 11, '#facc15', 10, 10);
      break;
    }

    case 'neon_cyber_rail': {
      px(ctx, 0, 0, '#020b14', BOARD_PIXEL_W, 5);
      px(ctx, 0, BOARD_PIXEL_H - 5, '#020b14', BOARD_PIXEL_W, 5);
      px(ctx, 0, 0, '#020b14', 5, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 5, 0, '#020b14', 5, BOARD_PIXEL_H);

      px(ctx, 2, 2, '#22d3ee', BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, BOARD_PIXEL_H - 4, '#22d3ee', BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, 2, '#22d3ee', 2, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 4, 2, '#22d3ee', 2, BOARD_PIXEL_H - 4);
      // Corner neon nodes
      for (const [cx, cy] of [[4, 4], [BOARD_PIXEL_W - 10, 4], [4, BOARD_PIXEL_H - 10], [BOARD_PIXEL_W - 10, BOARD_PIXEL_H - 10]]) {
        px(ctx, cx, cy, '#a5f3fc', 6, 6);
      }
      break;
    }

    case 'hero_alloy':
    case 'crimson_armor': {
      const c1 = borderId === 'hero_alloy' ? '#dc2626' : '#991b1b';
      const c2 = borderId === 'hero_alloy' ? '#2563eb' : '#f59e0b';
      px(ctx, 0, 0, '#0a0f1e', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#0a0f1e', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#0a0f1e', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#0a0f1e', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, c1, BOARD_PIXEL_W / 2 - 2, 2);
      px(ctx, BOARD_PIXEL_W / 2, 2, c2, BOARD_PIXEL_W / 2 - 2, 2);
      px(ctx, 2, BOARD_PIXEL_H - 4, c2, BOARD_PIXEL_W / 2 - 2, 2);
      px(ctx, BOARD_PIXEL_W / 2, BOARD_PIXEL_H - 4, c1, BOARD_PIXEL_W / 2 - 2, 2);
      break;
    }

    case 'duel_ring_gold':
    case 'crystal_bevel': {
      const edgeCol = borderId === 'crystal_bevel' ? '#6ee7b7' : '#e8b931';
      px(ctx, 0, 0, '#111827', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#111827', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#111827', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#111827', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, edgeCol, BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, BOARD_PIXEL_H - 4, edgeCol, BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, 2, edgeCol, 2, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 4, 2, edgeCol, 2, BOARD_PIXEL_H - 4);
      break;
    }

    case 'shadow_thorns': {
      px(ctx, 0, 0, '#090212', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#090212', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#090212', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#090212', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#9333ea', BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, BOARD_PIXEL_H - 4, '#9333ea', BOARD_PIXEL_W - 4, 2);
      for (let x = 20; x < BOARD_PIXEL_W - 20; x += 24) {
        px(ctx, x, 4, '#d8b4fe', 2, 3);
        px(ctx, x, BOARD_PIXEL_H - 7, '#d8b4fe', 2, 3);
      }
      break;
    }

    case 'capsule_chrome': {
      px(ctx, 0, 0, '#0b1529', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#0b1529', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#0b1529', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#0b1529', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#e2e8f0', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, BOARD_PIXEL_H - 5, '#e2e8f0', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, 2, '#e2e8f0', 3, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 5, 2, '#e2e8f0', 3, BOARD_PIXEL_H - 4);
      for (const [cx, cy] of [[4, 4], [BOARD_PIXEL_W - 10, 4], [4, BOARD_PIXEL_H - 10], [BOARD_PIXEL_W - 10, BOARD_PIXEL_H - 10]]) {
        px(ctx, cx, cy, '#38bdf8', 6, 6);
      }
      break;
    }

    case 'gothic_iron': {
      px(ctx, 0, 0, '#0a0912', BOARD_PIXEL_W, 7);
      px(ctx, 0, BOARD_PIXEL_H - 7, '#0a0912', BOARD_PIXEL_W, 7);
      px(ctx, 0, 0, '#0a0912', 7, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 7, 0, '#0a0912', 7, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#475569', BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, BOARD_PIXEL_H - 4, '#475569', BOARD_PIXEL_W - 4, 2);
      for (let x = 12; x < BOARD_PIXEL_W - 12; x += 20) {
        px(ctx, x, 4, '#fb7185', 2, 3);
        px(ctx, x, BOARD_PIXEL_H - 7, '#fb7185', 2, 3);
      }
      break;
    }

    case 'spirit_jade': {
      px(ctx, 0, 0, '#041712', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#041712', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#041712', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#041712', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#10b981', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, BOARD_PIXEL_H - 5, '#10b981', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, 2, '#10b981', 3, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 5, 2, '#10b981', 3, BOARD_PIXEL_H - 4);
      break;
    }

    case 'pirate_brass': {
      px(ctx, 0, 0, '#1f1005', BOARD_PIXEL_W, 7);
      px(ctx, 0, BOARD_PIXEL_H - 7, '#1f1005', BOARD_PIXEL_W, 7);
      px(ctx, 0, 0, '#1f1005', 7, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 7, 0, '#1f1005', 7, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#d97706', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, BOARD_PIXEL_H - 5, '#d97706', BOARD_PIXEL_W - 4, 3);
      for (let x = 14; x < BOARD_PIXEL_W - 14; x += 14) {
        px(ctx, x, 2, '#fde047', 6, 3);
        px(ctx, x, BOARD_PIXEL_H - 5, '#fde047', 6, 3);
      }
      break;
    }

    case 'shinobi_bamboo': {
      px(ctx, 0, 0, '#0c1c0f', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#0c1c0f', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#0c1c0f', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#0c1c0f', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#4ade80', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, BOARD_PIXEL_H - 5, '#4ade80', BOARD_PIXEL_W - 4, 3);
      for (let x = 22; x < BOARD_PIXEL_W - 22; x += 28) {
        px(ctx, x, 1, '#14532d', 3, 5);
        px(ctx, x, BOARD_PIXEL_H - 6, '#14532d', 3, 5);
      }
      break;
    }

    case 'wisteria_wood': {
      px(ctx, 0, 0, '#140924', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#140924', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#140924', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#140924', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#7e22ce', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, BOARD_PIXEL_H - 5, '#7e22ce', BOARD_PIXEL_W - 4, 3);
      px(ctx, 2, 2, '#7e22ce', 3, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 5, 2, '#7e22ce', 3, BOARD_PIXEL_H - 4);
      break;
    }

    case 'hero_banner': {
      px(ctx, 0, 0, '#081710', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#081710', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#081710', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#081710', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#ef4444', BOARD_PIXEL_W / 3, 3);
      px(ctx, BOARD_PIXEL_W / 3 + 2, 2, '#facc15', BOARD_PIXEL_W / 3, 3);
      px(ctx, (BOARD_PIXEL_W * 2) / 3, 2, '#ffffff', BOARD_PIXEL_W / 3 - 2, 3);
      px(ctx, 2, BOARD_PIXEL_H - 5, '#ffffff', BOARD_PIXEL_W / 3, 3);
      px(ctx, BOARD_PIXEL_W / 3 + 2, BOARD_PIXEL_H - 5, '#facc15', BOARD_PIXEL_W / 3, 3);
      px(ctx, (BOARD_PIXEL_W * 2) / 3, BOARD_PIXEL_H - 5, '#ef4444', BOARD_PIXEL_W / 3 - 2, 3);
      break;
    }

    case 'steel_rivet':
    default: {
      px(ctx, 0, 0, '#142342', BOARD_PIXEL_W, 6);
      px(ctx, 0, BOARD_PIXEL_H - 6, '#142342', BOARD_PIXEL_W, 6);
      px(ctx, 0, 0, '#142342', 6, BOARD_PIXEL_H);
      px(ctx, BOARD_PIXEL_W - 6, 0, '#142342', 6, BOARD_PIXEL_H);
      px(ctx, 2, 2, '#475569', BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, BOARD_PIXEL_H - 4, '#475569', BOARD_PIXEL_W - 4, 2);
      px(ctx, 2, 2, '#475569', 2, BOARD_PIXEL_H - 4);
      px(ctx, BOARD_PIXEL_W - 4, 2, '#475569', 2, BOARD_PIXEL_H - 4);
      for (let x = 14; x < BOARD_PIXEL_W - 14; x += 36) {
        px(ctx, x, 2, accent, 2, 2);
        px(ctx, x, BOARD_PIXEL_H - 4, accent, 2, 2);
      }
      break;
    }
  }
}

function drawDecorations(
  ctx: CanvasRenderingContext2D,
  decId: BoardDecorationId,
  accent: string
): void {
  if (decId === 'none') return;

  if (decId === 'duel_disk_pylons') {
    // 4 illuminated Duel Disk hologram emitters flanking arena corners (like ref image 4)
    const corners = [
      [12, 12],
      [BOARD_PIXEL_W - 28, 12],
      [12, BOARD_PIXEL_H - 28],
      [BOARD_PIXEL_W - 28, BOARD_PIXEL_H - 28],
    ];
    for (const [cx, cy] of corners) {
      px(ctx, cx, cy, '#0f172a', 16, 16);
      px(ctx, cx + 1, cy + 1, '#334155', 14, 14);
      px(ctx, cx + 3, cy + 3, accent, 10, 10);
      px(ctx, cx + 5, cy + 5, '#0f172a', 6, 6);
      px(ctx, cx + 7, cy + 7, '#ffffff', 2, 2);
    }
  } else if (decId === 'academy_crests') {
    // Slifer/Ra/Obelisk corner badges
    px(ctx, 11, 11, '#dc2626', 8, 8);
    px(ctx, 13, 13, '#fef08a', 4, 4);
    px(ctx, BOARD_PIXEL_W - 19, 11, '#2563eb', 8, 8);
    px(ctx, BOARD_PIXEL_W - 17, 13, '#e0f2fe', 4, 4);
    px(ctx, 11, BOARD_PIXEL_H - 19, '#eab308', 8, 8);
    px(ctx, 13, BOARD_PIXEL_H - 17, '#ffffff', 4, 4);
    px(ctx, BOARD_PIXEL_W - 19, BOARD_PIXEL_H - 19, '#16a34a', 8, 8);
    px(ctx, BOARD_PIXEL_W - 17, BOARD_PIXEL_H - 17, '#dcfce7', 4, 4);
  } else if (decId === 'monster_silhouettes') {
    // Moody pixelated winged dragon & mage silhouettes along outer left/right edges
    const sil = 'rgba(255,255,255,0.14)';
    px(ctx, 16, 60, sil, 10, 36);
    px(ctx, 10, 52, sil, 8, 18);
    px(ctx, 26, 66, sil, 8, 14);
    px(ctx, BOARD_PIXEL_W - 26, 104, sil, 10, 36);
    px(ctx, BOARD_PIXEL_W - 34, 112, sil, 8, 14);
    px(ctx, BOARD_PIXEL_W - 18, 96, sil, 8, 18);
  } else if (decId === 'archetype_glyphs') {
    for (const [gx, gy] of [[14, 14], [BOARD_PIXEL_W - 22, 14], [14, BOARD_PIXEL_H - 22], [BOARD_PIXEL_W - 22, BOARD_PIXEL_H - 22]]) {
      px(ctx, gx + 3, gy, accent, 2, 8);
      px(ctx, gx, gy + 3, accent, 8, 2);
      px(ctx, gx + 2, gy + 2, '#ffffff', 4, 4);
    }
  } else if (decId === 'stadium_spotlights') {
    for (let i = 0; i < 42; i++) {
      px(ctx, 10 + i, 10 + i, 'rgba(254, 240, 138, 0.10)', 10, 2);
      px(ctx, BOARD_PIXEL_W - 20 - i, 10 + i, 'rgba(186, 230, 253, 0.10)', 10, 2);
    }
  } else if (decId === 'ki_auras') {
    for (const [cx, cy] of [[12, 14], [BOARD_PIXEL_W - 22, 14], [12, BOARD_PIXEL_H - 28], [BOARD_PIXEL_W - 22, BOARD_PIXEL_H - 28]]) {
      px(ctx, cx + 3, cy, '#facc15', 4, 14);
      px(ctx, cx + 1, cy + 4, '#fde047', 8, 8);
      px(ctx, cx + 4, cy + 5, '#ffffff', 2, 5);
    }
  } else if (decId === 'moon_bat_silhouettes') {
    for (const [bx, by] of [[14, 14], [BOARD_PIXEL_W - 26, 14], [14, BOARD_PIXEL_H - 22], [BOARD_PIXEL_W - 26, BOARD_PIXEL_H - 22]]) {
      px(ctx, bx, by + 2, '#09020a', 12, 3);
      px(ctx, bx + 4, by, '#fb7185', 4, 6);
    }
  } else if (decId === 'spirit_torches') {
    for (const [tx, ty] of [[12, 12], [BOARD_PIXEL_W - 20, 12], [12, BOARD_PIXEL_H - 24], [BOARD_PIXEL_W - 20, BOARD_PIXEL_H - 24]]) {
      px(ctx, tx + 2, ty + 6, '#475569', 4, 6);
      px(ctx, tx + 1, ty, '#4ade80', 6, 6);
      px(ctx, tx + 3, ty + 2, '#bbf7d0', 2, 3);
    }
  } else if (decId === 'waves_anchors') {
    for (const [ax, ay] of [[12, 12], [BOARD_PIXEL_W - 22, 12], [12, BOARD_PIXEL_H - 22], [BOARD_PIXEL_W - 22, BOARD_PIXEL_H - 22]]) {
      px(ctx, ax + 4, ay, '#facc15', 2, 10);
      px(ctx, ax + 1, ay + 2, '#facc15', 8, 2);
      px(ctx, ax + 2, ay + 8, '#38bdf8', 6, 2);
    }
  } else if (decId === 'kunai_scrolls') {
    for (const [kx, ky] of [[12, 12], [BOARD_PIXEL_W - 24, 12], [12, BOARD_PIXEL_H - 20], [BOARD_PIXEL_W - 24, BOARD_PIXEL_H - 20]]) {
      px(ctx, kx, ky + 2, '#d6b384', 12, 5);
      px(ctx, kx + 5, ky + 1, '#dc2626', 2, 7);
    }
  } else if (decId === 'wisteria_petals') {
    for (const [wx, wy] of [[14, 12], [BOARD_PIXEL_W - 24, 12], [14, BOARD_PIXEL_H - 22], [BOARD_PIXEL_W - 24, BOARD_PIXEL_H - 22]]) {
      px(ctx, wx, wy, '#c084fc', 4, 8);
      px(ctx, wx + 5, wy + 2, '#e9d5ff', 4, 7);
    }
  }
}

export function getBoardBaseCanvas(config: BoardConfig): HTMLCanvasElement {
  const key = `${config.themeId}|${config.patternId}|${config.borderId}|${config.emblemId}|${config.decorationId}|${config.glowPalette}`;
  const hit = boardCache.get(key);
  if (hit) return hit;

  const { canvas, ctx } = makeCanvas(BOARD_PIXEL_W, BOARD_PIXEL_H);
  const glow = GLOW_PALETTES[config.glowPalette] ?? GLOW_PALETTES.sky;

  drawPattern(ctx, config.patternId, config.themeId);
  drawDecorations(ctx, config.decorationId, glow.primary);
  drawEmblem(ctx, config.emblemId, config.themeId);
  drawBorder(ctx, config.borderId, glow.primary);

  boardCache.set(key, canvas);
  return canvas;
}

/**
 * Draws crisp animated pixel effects onto a 160x100 overlay canvas.
 * Kept low-alpha & outer-framed so animations never obscure cards, text, or guidance.
 */
export function drawBoardParticlesFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: BoardConfig,
  tick: number
): void {
  ctx.clearRect(0, 0, w, h);
  if (!config.animationsEnabled || !config.particlesEnabled) return;

  const style = resolveEffectiveAnimationStyle(config);
  if (style === 'none') return;

  const glow = GLOW_PALETTES[config.glowPalette] ?? GLOW_PALETTES.sky;
  ctx.imageSmoothingEnabled = false;
  const baseAlpha = Math.min(0.65, 0.32 * config.glowIntensity);

  if (style === 'ocean_waves') {
    ctx.fillStyle = glow.secondary;
    ctx.globalAlpha = baseAlpha * 0.85;
    for (let i = 0; i < 10; i++) {
      const x = Math.floor(((i * 19 + tick * 0.6) % (w - 8)) + 4);
      const yTop = 5 + ((i % 2) * 2);
      const yBot = h - 7 - ((i % 2) * 2);
      ctx.fillRect(x, yTop, 5, 1);
      ctx.fillRect(w - x - 5, yBot, 5, 1);
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (style === 'moon_mist') {
    ctx.fillStyle = '#fda4af';
    ctx.globalAlpha = baseAlpha * 0.55;
    for (let i = 0; i < 8; i++) {
      const mx = Math.floor(((i * 25 + tick * 0.35) % (w - 14)) + 4);
      const my = i < 4 ? 7 + i * 2 : h - 12 + (i - 4) * 2;
      ctx.fillRect(mx, my, 10, 2);
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (style === 'ki_surge') {
    for (let i = 0; i < 14; i++) {
      const kx = Math.floor(((i * 17 + (i % 2) * 5) % (w - 8)) + 4);
      const ky = Math.floor((((h - 6) - ((tick * 1.1 + i * 11) % h)) % h + h) % h);
      ctx.fillStyle = i % 2 === 0 ? glow.primary : '#ffffff';
      ctx.globalAlpha = baseAlpha;
      ctx.fillRect(kx, ky, 1, 5);
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (style === 'wisteria_petals' || style === 'chakra_wind') {
    for (let i = 0; i < 14; i++) {
      const pxX = Math.floor(((i * 29 + tick * 0.55) % w + w) % w);
      const pxY = Math.floor(((i * 19 + tick * (0.25 + (i % 2) * 0.15)) % h + h) % h);
      ctx.fillStyle = style === 'wisteria_petals'
        ? i % 2 === 0 ? '#e9d5ff' : '#c084fc'
        : i % 2 === 0 ? '#4ade80' : glow.primary;
      ctx.globalAlpha = baseAlpha * 0.9;
      ctx.fillRect(pxX, pxY, 2, 1);
    }
    ctx.globalAlpha = 1;
    return;
  }

  // spirit_aura & sparks default
  for (let i = 0; i < 16; i++) {
    const pxX = Math.floor(((i * 37 + tick * (i % 2 === 0 ? 0.35 : -0.25)) % w + w) % w);
    const pxY = Math.floor(((i * 23 - tick * (0.4 + (i % 3) * 0.15)) % h + h) % h);
    ctx.fillStyle = i % 3 === 0 ? glow.secondary : glow.primary;
    ctx.globalAlpha = baseAlpha;
    ctx.fillRect(pxX, pxY, 2, 2);
    if (i % 4 === 0) {
      ctx.fillRect(pxX - 1, pxY, 1, 1);
      ctx.fillRect(pxX + 2, pxY, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}
