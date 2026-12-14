/**
 * High-detail 16-bit/GBA ROM-hack procedural pixel-art tileset, buildings, and props.
 * Logical tile size: 24x24 pixels (drawn with crisp nearest-neighbor scaling).
 * Crafted to the visual benchmark of Pokémon Unbound combined with Yu-Gi-Oh! GX Duel Academy:
 *   - Diagonal herringbone cobblestone pavers with mortar & specular edge bevels
 *   - Rich 5-tone emerald meadow grass, swaying wildflowers, and layered tall grass
 *   - Faceted beveled sandstone cliff faces with mossy overhang lips
 *   - Multi-layered animated ocean surf with specular crest glints
 *   - Detailed buildings with shingled roofs, roof-cast shadows, architectural pilasters,
 *     reflective multi-pane windows, and warm nighttime interior illumination
 *   - Lush multi-cluster Unbound-style trees & foliage with dark-ink pixel outlines
 */

import type { BuildingKind, PropKind, TileType } from '../types/game';
import { createPixelCanvas, ditherRect, fillEllipse, hash2d, px } from './pixelArt';

export const TILE_SIZE = 24;

const tileCache = new Map<string, HTMLCanvasElement>();
const buildingCache = new Map<string, HTMLCanvasElement>();
const propCache = new Map<string, HTMLCanvasElement>();

export function isTileSolid(tile: TileType): boolean {
  return (
    tile === 'water_deep' ||
    tile === 'water_shallow' ||
    tile === 'water_foam_n' ||
    tile === 'water_foam_s' ||
    tile === 'water_foam_e' ||
    tile === 'water_foam_w' ||
    tile === 'river_water' ||
    tile === 'waterfall_cliff' ||
    tile === 'hot_spring' ||
    tile === 'lava_glow' ||
    tile === 'cliff_wall' ||
    tile === 'cliff_ledge' ||
    tile === 'hedge' ||
    tile === 'fence_wood' ||
    tile === 'wall_interior' ||
    tile === 'wall_interior_top' ||
    tile === 'wall_partition' ||
    tile === 'wall_wood_panel' ||
    tile === 'wall_castle' ||
    tile === 'wall_cavern' ||
    tile === 'wall_volcano' ||
    tile === 'wall_underground' ||
    tile === 'window_interior' ||
    tile === 'desk_wood' ||
    tile === 'train_track' ||
    tile === 'train_window' ||
    tile === 'train_wall' ||
    tile === 'train_seat' ||
    tile === 'meridian_wall' ||
    tile === 'meridian_barrier' ||
    tile === 'balustrade_marble' ||
    tile === 'pyramid_wall'
  );
}

export function getTileSurface(tile: TileType): 'grass' | 'sand' | 'stone' | 'wood' {
  if (tile === 'sand' || tile === 'sand_shell' || tile === 'ash_ground' || tile === 'desert_sand_dune') return 'sand';
  if (
    tile === 'pier_wood' ||
    tile === 'pier_edge' ||
    tile === 'beach_boardwalk' ||
    tile === 'bridge_wood' ||
    tile === 'wood_floor' ||
    tile === 'wood_floor_dark' ||
    tile === 'floor_tatami'
  ) {
    return 'wood';
  }
  if (
    tile === 'grass' ||
    tile === 'grass_flower' ||
    tile === 'grass_clover' ||
    tile === 'grass_tall' ||
    tile === 'grass_moss' ||
    tile === 'grass_autumn'
  ) {
    return 'grass';
  }
  return 'stone';
}

/* ============================================================================
 * 1. GROUND TILES (24 x 24 logical px)
 * ============================================================================ */
export function getTileCanvas(
  type: TileType,
  variant: number,
  animFrame: number,
  isNight = false
): HTMLCanvasElement {
  const isAnimated =
    type.startsWith('water_') ||
    type === 'river_water' ||
    type === 'waterfall_cliff' ||
    type === 'hot_spring' ||
    type === 'lava_glow' ||
    type === 'grass_flower' ||
    type === 'grass_tall' ||
    type === 'arena_line' ||
    type === 'temple_rune' ||
    type === 'lab_hazard' ||
    type === 'floor_shadow_rune' ||
    type === 'neon_line' ||
    type === 'train_window' ||
    type === 'meridian_grid' ||
    type === 'meridian_barrier';
  const usesNight = type === 'window_interior' || type === 'train_window';
  const af = isAnimated ? animFrame % 4 : 0;
  const v = variant % 4;
  const key = `${type}_${v}_${af}_${usesNight && isNight ? 'n' : 'd'}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const { canvas, ctx } = createPixelCanvas(TILE_SIZE, TILE_SIZE);
  const T = TILE_SIZE;

  switch (type) {
    case 'grass':
    case 'grass_clover':
    case 'grass_flower':
    case 'grass_tall': {
      // Rich 5-tone Unbound-inspired emerald meadow turf with gentle dappled light
      px(ctx, 0, 0, '#72d493', T, T);
      // Soft sunlight/shade variation bands per variant
      if (v === 0 || v === 2) {
        px(ctx, 2 + v * 2, 2, '#7ee09e', 10, 8);
        px(ctx, 4 + v * 2, 4, '#88e8a8', 6, 4);
      } else {
        px(ctx, 10, 11, '#66c787', 10, 8);
        px(ctx, 12, 13, '#5ebb7d', 6, 4);
      }
      // Crisp 3-blade grass pixel tufts with bottom shadow + tip highlight
      const drawTuft = (bx: number, by: number) => {
        px(ctx, bx, by + 2, '#347d4e', 5, 1);
        px(ctx, bx, by + 1, '#4ca66b', 1, 1);
        px(ctx, bx + 1, by, '#a8f5c1', 1, 2);
        px(ctx, bx + 2, by + 1, '#58b878', 1, 1);
        px(ctx, bx + 3, by, '#8eeaa9', 1, 2);
        px(ctx, bx + 4, by + 1, '#4ca66b', 1, 1);
      };
      if (v % 2 === 0 || type === 'grass_clover') {
        drawTuft(3 + ((v * 5) % 12), 5 + ((v * 7) % 10));
      }
      if (v % 3 === 1 || v === 2) {
        drawTuft(13 - (v % 3) * 2, 15 - (v % 3) * 2);
      }
      if (type === 'grass_clover') {
        const cx = 5 + (v % 2) * 6;
        const cy = 6 + Math.floor(v / 2) * 6;
        px(ctx, cx, cy + 3, '#2d7045', 7, 2);
        px(ctx, cx, cy + 1, '#46a168', 3, 2);
        px(ctx, cx + 1, cy, '#a8f5c1', 2, 2);
        px(ctx, cx + 4, cy + 1, '#64ca89', 3, 2);
        px(ctx, cx + 5, cy, '#a8f5c1', 2, 1);
        px(ctx, cx + 2, cy + 2, '#54b876', 3, 2);
        px(ctx, cx + 2, cy, '#e4feec', 1, 1);
        // Second small clover bud
        const sx = (cx + 10) % 18 + 2;
        const sy = (cy + 9) % 16 + 3;
        px(ctx, sx, sy + 2, '#2d7045', 4, 1);
        px(ctx, sx, sy, '#46a168', 2, 2);
        px(ctx, sx + 2, sy + 1, '#a8f5c1', 2, 1);
      }
      if (type === 'grass_flower') {
        const sway = af === 1 ? 1 : af === 3 ? -1 : 0;
        const palettes: Array<[string, string, string]> = [
          ['#fef08a', '#facc15', '#ea580c'], // Golden daisy
          ['#fbcfe8', '#f472b6', '#fef08a'], // Sakura blossom
          ['#ffffff', '#cbd5e1', '#f59e0b'], // White starflower
          ['#bae6fd', '#38bdf8', '#fef08a'], // Skybell
        ];
        const drawFlower = (fx: number, fy: number, pal: [string, string, string]) => {
          const [hi, mid, core] = pal;
          px(ctx, fx - 1, fy + 3, '#295e3a', 4, 1);
          px(ctx, fx, fy + 1, '#2f6e31', 1, 3);
          px(ctx, fx - 1, fy + 2, '#4ea34b', 1, 1);
          px(ctx, fx + 1, fy + 2, '#4ea34b', 1, 1);
          px(ctx, fx - 1 + sway, fy, mid, 3, 1);
          px(ctx, fx + sway, fy - 1, hi, 1, 1);
          px(ctx, fx + sway, fy + 1, mid, 1, 1);
          px(ctx, fx - 1 + sway, fy, hi, 1, 1);
          px(ctx, fx + sway, fy, core, 1, 1);
        };
        drawFlower(6, 7, palettes[v % palettes.length]);
        drawFlower(17, 16, palettes[(v + 1) % palettes.length]);
        drawFlower(15, 6, palettes[(v + 2) % palettes.length]);
        drawFlower(7, 17, palettes[(v + 3) % palettes.length]);
      }
      if (type === 'grass_tall') {
        const sway = af === 1 ? 1 : af === 3 ? -1 : 0;
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 3; col++) {
            const tx = 1 + col * 8;
            const ty = 4 + row * 10;
            px(ctx, tx, ty + 5, '#1b4222', 7, 3);
            px(ctx, tx + 1, ty + 4, '#24572d', 5, 2);
            px(ctx, tx + sway, ty + 1, '#2c6b35', 2, 5);
            px(ctx, tx + 2 + sway, ty - 1, '#3b8a42', 2, 7);
            px(ctx, tx + 2 + sway, ty - 1, '#92e879', 1, 3);
            px(ctx, tx + 4 + sway, ty, '#4da34d', 2, 6);
            px(ctx, tx + 5 + sway, ty, '#b5f59c', 1, 2);
            px(ctx, tx + 6 + sway, ty + 2, '#2c6b35', 1, 4);
          }
        }
      }
      break;
    }

    case 'sand':
    case 'sand_shell': {
      px(ctx, 0, 0, '#ebd498', T, T);
      // Warm sculpted dune ridges with highlight crest & tan trough
      for (let ry = 3; ry < T; ry += 7) {
        const ox = (ry * 2 + v * 5) % 11;
        px(ctx, ox, ry, '#f9ebbf', 10, 1);
        px(ctx, (ox + 1) % T, ry + 1, '#d6b772', 10, 1);
        px(ctx, (ox + 3) % T, ry + 2, '#caa860', 6, 1);
      }
      for (let i = 0; i < 16; i++) {
        const sx = Math.floor(hash2d(i, v, 51) * (T - 1));
        const sy = Math.floor(hash2d(i, v, 67) * (T - 1));
        px(ctx, sx, sy, i % 3 === 0 ? '#fdf4d6' : i % 3 === 1 ? '#d4b572' : '#bd9953', 1 + (i % 2), 1);
      }
      if (type === 'sand_shell') {
        if (v % 4 === 0) {
          // Detailed spiral conch shell with cast shadow
          px(ctx, 8, 12, '#b39052', 7, 3);
          px(ctx, 8, 9, '#7a3b47', 7, 5);
          px(ctx, 9, 9, '#f7cad0', 5, 4);
          px(ctx, 10, 9, '#fff1f2', 3, 2);
          px(ctx, 10, 11, '#d67887', 3, 1);
          px(ctx, 12, 10, '#bd5c6c', 1, 2);
        } else if (v % 4 === 1) {
          // Coral starfish
          px(ctx, 11, 9, '#b39052', 3, 7);
          px(ctx, 8, 12, '#b39052', 9, 2);
          px(ctx, 11, 7, '#a83c2b', 2, 8);
          px(ctx, 7, 10, '#a83c2b', 10, 3);
          px(ctx, 11, 8, '#e86850', 2, 6);
          px(ctx, 8, 11, '#e86850', 8, 1);
          px(ctx, 11, 10, '#ffaa96', 2, 2);
        } else if (v % 4 === 2) {
          // Scallop shell
          px(ctx, 8, 13, '#b39052', 7, 2);
          px(ctx, 8, 9, '#64748b', 7, 5);
          px(ctx, 9, 9, '#f8fafc', 5, 4);
          px(ctx, 10, 10, '#cbd5e1', 1, 3);
          px(ctx, 12, 10, '#cbd5e1', 1, 3);
          px(ctx, 11, 13, '#e2e8f0', 1, 1);
        } else {
          // Smooth coastal pebbles
          px(ctx, 7, 12, '#b39052', 5, 3);
          px(ctx, 7, 10, '#64748b', 5, 4);
          px(ctx, 8, 10, '#94a3b8', 3, 2);
          px(ctx, 14, 15, '#475569', 4, 3);
          px(ctx, 15, 15, '#cbd5e1', 2, 1);
        }
      }
      break;
    }

    case 'water_deep':
    case 'water_shallow':
    case 'water_foam_n':
    case 'water_foam_s':
    case 'water_foam_e':
    case 'water_foam_w': {
      const deep = type === 'water_deep';
      const base = deep ? '#145385' : '#2386b8';
      const mid = deep ? '#1d6aa1' : '#32a1d4';
      const shine = deep ? '#52aedb' : '#8ae0f7';
      const sparkle = deep ? '#b0e6fc' : '#e6fbff';
      const dark = deep ? '#0f3f66' : '#186891';
      px(ctx, 0, 0, base, T, T);

      const shift = af * 4;
      const drawWrap = (x: number, y: number, w: number, h: number, col: string) => {
        const sx = ((x % T) + T) % T;
        px(ctx, sx, y, col, Math.min(w, T - sx), h);
        if (sx + w > T) px(ctx, 0, y, col, sx + w - T, h);
      };
      // Subsurface caustic ripple cells
      for (let cy = 1; cy < T; cy += 12) {
        const cx = (cy * 3 + v * 7 - Math.floor(shift / 2)) % T;
        drawWrap(cx, cy, 8, 2, dark);
        drawWrap(cx + 12, cy + 5, 6, 1, mid);
      }
      // Layered animated pixel wave crests
      for (let wy = 2; wy < T; wy += 6) {
        const ox = (wy * 5 + shift + v * 6) % T;
        drawWrap(ox + 10, wy + 2, 7, 2, dark);
        drawWrap(ox, wy, 9, 2, mid);
        drawWrap(ox + 2, wy, 5, 1, shine);
        if ((wy + af + v) % 4 === 0) {
          drawWrap(ox + 3, wy, 2, 1, sparkle);
        }
      }

      const foamOff = af === 1 ? 1 : af === 2 ? 2 : af === 3 ? 1 : 0;
      if (type === 'water_foam_n') {
        px(ctx, 0, 0, '#ebd498', T, 3);
        px(ctx, 0, 3, '#c4a462', T, 2);
        px(ctx, 0, 4 + foamOff, '#ffffff', T, 2);
        px(ctx, 0, 6 + foamOff, '#a5f3fc', T, 2);
        ditherRect(ctx, 0, 8 + foamOff, T, 2, '#67e8f9', af);
        for (let sx = 0; sx < T; sx += 6) {
          px(ctx, (sx + af) % T, 3 + foamOff, '#ecfeff', 4, 1);
        }
      } else if (type === 'water_foam_s') {
        px(ctx, 0, T - 6 - foamOff, '#a5f3fc', T, 2);
        px(ctx, 0, T - 4 - foamOff, '#ffffff', T, 2);
        px(ctx, 0, T - 2, '#c4a462', T, 2);
      } else if (type === 'water_foam_w') {
        px(ctx, 0, 0, '#ebd498', 3, T);
        px(ctx, 3, 0, '#c4a462', 1, T);
        px(ctx, 4 + foamOff, 0, '#ffffff', 2, T);
        px(ctx, 6 + foamOff, 0, '#a5f3fc', 1, T);
      } else if (type === 'water_foam_e') {
        px(ctx, T - 3, 0, '#ebd498', 3, T);
        px(ctx, T - 4, 0, '#c4a462', 1, T);
        px(ctx, T - 6 - foamOff, 0, '#ffffff', 2, T);
        px(ctx, T - 7 - foamOff, 0, '#a5f3fc', 1, T);
      }
      break;
    }

    case 'path_cobble': {
      px(ctx, 0, 0, '#785620', T, T);
      const brickH = 6;
      const brickW = 8;
      for (let row = 0; row < T / brickH; row++) {
        const by = row * brickH;
        const offset = row % 2 === 1 ? 4 : 0;
        for (let col = -1; col <= T / brickW; col++) {
          const bx = col * brickW + offset;
          const tint = (row + col + v) % 3;
          const bodyCol = tint === 0 ? '#dcb96a' : tint === 1 ? '#d4b060' : '#e0c072';
          px(ctx, bx + 1, by + 1, bodyCol, brickW - 2, brickH - 2);
          px(ctx, bx + 1, by + 1, '#f7e8a8', brickW - 2, 1);
          px(ctx, bx + 1, by + 1, '#efd78c', 1, brickH - 2);
          px(ctx, bx + 1, by + brickH - 2, '#a88038', brickW - 2, 1);
          px(ctx, bx + brickW - 2, by + 2, '#a88038', 1, brickH - 3);
          px(ctx, bx + 1, by + 1, '#c8a458', 1, 1);
          px(ctx, bx + brickW - 2, by + brickH - 2, '#785620', 1, 1);
          if (tint === 2) px(ctx, bx + 3, by + 3, '#c9a456', 2, 1);
        }
      }
      break;
    }

    case 'path_dirt': {
      px(ctx, 0, 0, '#cca36e', T, T);
      // Soft packed dirt wear tracks & natural pebbles
      px(ctx, 0, 5, '#c29863', T, 5);
      px(ctx, 0, 14, '#d9b584', T, 4);
      for (let i = 0; i < 18; i++) {
        const dx = Math.floor(hash2d(i, v, 83) * (T - 2));
        const dy = Math.floor(hash2d(i, v, 97) * (T - 2));
        const col = i % 3 === 0 ? '#e6c89a' : i % 3 === 1 ? '#b38b59' : '#967042';
        px(ctx, dx, dy, col, 2 + (i % 2), 1 + (i % 2));
      }
      px(ctx, 5 + v * 3, 8, '#f0d8b0', 2, 1);
      px(ctx, 15 - v * 2, 18, '#8a6438', 2, 1);
      break;
    }

    case 'plaza_marble':
    case 'plaza_trim': {
      const base = type === 'plaza_trim' ? '#cbd5e3' : '#eaeff7';
      px(ctx, 0, 0, base, T, T);
      px(ctx, 0, 0, '#ffffff', T, 1);
      px(ctx, 0, 0, '#ffffff', 1, T);
      px(ctx, 0, T - 1, '#9fb0c7', T, 1);
      px(ctx, T - 1, 0, '#9fb0c7', 1, T);
      if (type === 'plaza_trim') {
        px(ctx, 2, 2, '#475569', T - 4, T - 4);
        px(ctx, 3, 3, '#dbe4f0', T - 6, T - 6);
        px(ctx, 3, 3, '#ffffff', T - 6, 1);
        px(ctx, 7, 7, '#1e3a8a', 10, 10);
        px(ctx, 8, 8, '#d9a426', 8, 8);
        px(ctx, 9, 9, '#fef08a', 5, 2);
        px(ctx, 10, 11, '#b45309', 4, 3);
      } else {
        px(ctx, 11, 0, '#c6d2e3', 1, T);
        px(ctx, 12, 0, '#f8fafc', 1, T);
        px(ctx, 0, 11, '#c6d2e3', T, 1);
        px(ctx, 0, 12, '#f8fafc', T, 1);
        if (v % 2 === 0) {
          px(ctx, 3, 5, '#dce3ee', 4, 1);
          px(ctx, 6, 6, '#dce3ee', 3, 1);
          px(ctx, 15, 17, '#dce3ee', 5, 1);
        } else {
          px(ctx, 15, 4, '#ffffff', 4, 1);
          px(ctx, 4, 17, '#d3dceb', 5, 1);
        }
      }
      break;
    }

    case 'pier_wood':
    case 'pier_edge': {
      px(ctx, 0, 0, '#6e4526', T, T);
      for (let py = 0; py < T; py += 6) {
        const idx = py / 6 + v;
        const c = idx % 3 === 0 ? '#b37a4c' : idx % 3 === 1 ? '#a36c40' : '#966136';
        px(ctx, 0, py + 1, c, T, 4);
        px(ctx, 0, py + 1, '#ce9564', T, 1);
        px(ctx, 0, py + 4, '#7d4d28', T, 1);
        px(ctx, 0, py + 5, '#422510', T, 1);
        px(ctx, (idx * 7) % 14 + 2, py + 2, '#8a5830', 6, 1);
        px(ctx, (idx * 5) % 10 + 9, py + 3, '#ba8254', 3, 1);
        px(ctx, 2, py + 2, '#2d1b0e', 2, 2);
        px(ctx, 2, py + 2, '#cbd5e1', 1, 1);
        px(ctx, T - 4, py + 2, '#2d1b0e', 2, 2);
        px(ctx, T - 4, py + 2, '#cbd5e1', 1, 1);
      }
      if (type === 'pier_edge') {
        px(ctx, 0, T - 7, '#4f2f18', T, 7);
        px(ctx, 0, T - 7, '#754826', T, 2);
        px(ctx, 2, T - 6, '#382010', 5, 6);
        px(ctx, 3, T - 6, '#694022', 2, 5);
        px(ctx, T - 7, T - 6, '#382010', 5, 6);
        px(ctx, T - 6, T - 6, '#694022', 2, 5);
        px(ctx, 0, T - 1, '#a5f3fc', T, 1);
      }
      break;
    }

    case 'cliff_wall': {
      // Faceted Unbound-style terraced sandstone cliff face with lush overhanging lip
      px(ctx, 0, 0, '#5e3922', T, T);
      // Overhanging turf lip with jagged grass teeth
      px(ctx, 0, 0, '#72d493', T, 2);
      px(ctx, 0, 2, '#a8f5c1', T, 1);
      px(ctx, 0, 3, '#347d4e', T, 2);
      px(ctx, 0, 5, '#3b2113', T, 1);
      for (let gx = 1; gx < T; gx += 5) {
        px(ctx, gx, 4, '#5ebb7d', 2, 2);
        px(ctx, gx + 1, 5, '#295e3a', 1, 1);
      }
      // Three dimensional faceted rock tiers with vertical fissure cracks
      for (let y = 6; y < T - 2; y++) {
        for (let x = 0; x < T; x++) {
          const diag = (x + (y - 6)) % 12;
          const tier = Math.floor((y - 6) / 6);
          let col = '#b8865d';
          if (diag === 0 || (y - 6) % 6 === 0) col = '#54301d';
          else if (diag <= 3 && (y - 6) % 6 <= 2) col = '#e8c59d';
          else if (diag <= 6) col = tier === 0 ? '#d8aa80' : '#c7956c';
          else if (diag >= 10 || (y - 6) % 6 === 5) col = '#825236';
          px(ctx, x, y, col, 1, 1);
        }
      }
      // Vertical rock fracture accents & base ground shadow
      px(ctx, (v * 7 + 4) % 18 + 2, 9, '#4a2918', 1, 7);
      px(ctx, (v * 7 + 5) % 18 + 2, 10, '#e8c59d', 1, 4);
      px(ctx, 0, T - 2, '#3d2113', T, 1);
      px(ctx, 0, T - 1, '#24120a', T, 1);
      break;
    }

    case 'cliff_top': {
      px(ctx, 0, 0, '#72d493', T, T);
      if (v % 2 === 0) {
        px(ctx, 6 + v * 2, 7, '#347d4e', 3, 1);
        px(ctx, 7 + v * 2, 6, '#a8f5c1', 2, 1);
      }
      px(ctx, 0, T - 5, '#a8f5c1', T, 2);
      px(ctx, 0, T - 3, '#46a168', T, 2);
      px(ctx, 0, T - 1, '#265c3b', T, 1);
      break;
    }

    case 'stairs_stone': {
      for (let sy = 0; sy < T; sy += 6) {
        px(ctx, 0, sy, '#f8fafc', T, 1);
        px(ctx, 0, sy + 1, '#d3dce8', T, 3);
        px(ctx, 0, sy + 4, '#94a3b8', T, 1);
        px(ctx, 0, sy + 5, '#475569', T, 1);
        px(ctx, sy === 0 || sy === 12 ? 9 : 15, sy + 1, '#94a3b8', 1, 3);
      }
      px(ctx, 0, 0, '#1e293b', 3, T);
      px(ctx, 1, 0, '#cbd5e1', 1, T);
      px(ctx, T - 3, 0, '#1e293b', 3, T);
      px(ctx, T - 2, 0, '#cbd5e1', 1, T);
      break;
    }

    case 'hedge': {
      px(ctx, 0, 0, '#143318', T, T);
      fillEllipse(ctx, 6, 10, 7, 8, '#205226');
      fillEllipse(ctx, 18, 10, 7, 8, '#205226');
      fillEllipse(ctx, 12, 13, 10, 8, '#1c4721');
      fillEllipse(ctx, 7, 7, 5, 5, '#3b873e');
      fillEllipse(ctx, 17, 7, 5, 5, '#3b873e');
      fillEllipse(ctx, 12, 5, 6, 4, '#4fa34d');
      px(ctx, 5, 5, '#86de73', 3, 2);
      px(ctx, 16, 5, '#86de73', 3, 2);
      px(ctx, 11, 3, '#b5f5a2', 3, 1);
      if (v % 2 === 0) {
        px(ctx, 8, 12, '#f472b6', 2, 2);
        px(ctx, 17, 10, '#fef08a', 2, 2);
      } else {
        px(ctx, 12, 13, '#fb7185', 2, 2);
      }
      px(ctx, 0, T - 3, '#0b1f0e', T, 3);
      break;
    }

    case 'fence_wood': {
      px(ctx, 0, 0, '#6bc788', T, T);
      px(ctx, 0, 20, 'rgba(10,20,15,0.28)', T, 3);
      px(ctx, 0, 9, '#422713', T, 5);
      px(ctx, 0, 10, '#a36b3e', T, 3);
      px(ctx, 0, 10, '#cc9160', T, 1);
      px(ctx, 0, 15, '#422713', T, 5);
      px(ctx, 0, 16, '#8f5c33', T, 3);
      px(ctx, 0, 16, '#b87d4c', T, 1);
      for (const fx of [2, 17]) {
        px(ctx, fx - 1, 4, '#2e1a0b', 7, 18);
        px(ctx, fx, 5, '#a87043', 5, 16);
        px(ctx, fx + 1, 5, '#cc9462', 2, 14);
        px(ctx, fx, 5, '#e6b283', 5, 1);
      }
      break;
    }

    case 'carpet_red':
    case 'carpet_yellow':
    case 'carpet_blue':
    case 'carpet_gold': {
      const colors: Record<string, [string, string, string, string]> = {
        carpet_red: ['#b8232e', '#8f1720', '#f5c758', '#d93843'],
        carpet_yellow: ['#d4971c', '#a36f0b', '#fef08a', '#ebb334'],
        carpet_blue: ['#214da3', '#153473', '#e2e8f0', '#3868c4'],
        carpet_gold: ['#9e1f32', '#6e1120', '#f5c542', '#c42d42'],
      };
      const [cBase, cDark, cTrim, cHi] = colors[type];
      px(ctx, 0, 0, cBase, T, T);
      ditherRect(ctx, 0, 0, T, T, cDark);
      px(ctx, 2, 2, cBase, T - 4, T - 4);
      px(ctx, 10, 9, cHi, 4, 6);
      px(ctx, 9, 10, cHi, 6, 4);
      px(ctx, 11, 11, cTrim, 2, 2);
      px(ctx, 0, 0, cTrim, T, 2);
      px(ctx, 0, 2, cDark, T, 1);
      px(ctx, 0, T - 2, cTrim, T, 2);
      px(ctx, 0, T - 3, cDark, T, 1);
      break;
    }

    case 'floor_marble':
    case 'floor_marble_dark': {
      const dark = type === 'floor_marble_dark';
      px(ctx, 0, 0, dark ? '#c3cee0' : '#eef3f9', T, T);
      px(ctx, 0, 0, dark ? '#dce5f2' : '#ffffff', T, 1);
      px(ctx, 0, 0, dark ? '#dce5f2' : '#ffffff', 1, T);
      px(ctx, 0, T - 1, dark ? '#98a7bf' : '#c0cce0', T, 1);
      px(ctx, T - 1, 0, dark ? '#98a7bf' : '#c0cce0', 1, T);
      // Subtle specular corner reflection + diagonal marble veining
      px(ctx, 2, 2, dark ? '#e4ecf7' : '#ffffff', 3, 1);
      const vein = dark ? '#aebbd1' : '#dce4ef';
      const shine = dark ? '#e1e8f2' : '#ffffff';
      px(ctx, 4, 6, vein, 6, 1);
      px(ctx, 9, 7, vein, 5, 1);
      px(ctx, 13, 8, vein, 3, 1);
      px(ctx, 5, 5, shine, 4, 1);
      px(ctx, 3, 18, vein, 4, 1);
      px(ctx, 16, 15, vein, 5, 1);
      break;
    }

    case 'wall_interior':
    case 'wall_interior_top':
    case 'window_interior': {
      px(ctx, 0, 0, '#142038', T, T);
      if (type === 'wall_interior_top') {
        px(ctx, 0, 0, '#0d1629', T, T);
        px(ctx, 0, T - 7, '#1b2e52', T, 4);
        px(ctx, 0, T - 3, '#d9a426', T, 2);
        px(ctx, 0, T - 1, '#fef08a', T, 1);
      } else {
        px(ctx, 0, 0, '#e6ecf5', T, T - 8);
        px(ctx, 0, 0, '#f8fafc', T, 2);
        px(ctx, 2, 3, '#cfd8e6', T - 4, 10);
        px(ctx, 3, 4, '#f1f5fb', T - 6, 8);
        px(ctx, 0, T - 8, '#c99722', T, 2);
        px(ctx, 0, T - 6, '#233961', T, 6);
        px(ctx, 2, T - 5, '#192a4a', T - 4, 4);
        px(ctx, 0, T - 1, '#0d1629', T, 1);
        if (type === 'window_interior') {
          px(ctx, 3, 1, '#142342', T - 6, 16);
          px(ctx, 4, 2, isNight ? '#1b3563' : '#56bef5', T - 8, 14);
          px(ctx, 5, 3, isNight ? '#2c4f8c' : '#bae6fd', T - 10, 8);
          if (isNight) {
            px(ctx, 7, 5, '#fef08a', 2, 2);
            px(ctx, 15, 4, '#e0f2fe', 1, 1);
            px(ctx, 14, 9, '#e0f2fe', 1, 1);
          } else {
            px(ctx, 6, 3, '#ffffff', 3, 10);
            px(ctx, 10, 4, '#e0f2fe', 2, 8);
          }
          // Curtains & gold-trimmed sash
          px(ctx, 4, 2, '#1e3a8a', 2, 13);
          px(ctx, T - 6, 2, '#1e3a8a', 2, 13);
          px(ctx, 11, 2, '#142342', 2, 14);
          px(ctx, 4, 9, '#142342', T - 8, 2);
          px(ctx, 2, 16, '#e8b931', T - 4, 2);
        }
      }
      break;
    }

    case 'desk_wood': {
      px(ctx, 0, 0, '#eef3f9', T, T);
      px(ctx, 0, 19, 'rgba(10,18,35,0.28)', T, 4);
      px(ctx, 0, 3, '#3b2110', T, 18);
      px(ctx, 0, 4, '#b57441', T, 5);
      px(ctx, 0, 4, '#de9e66', T, 2);
      px(ctx, 0, 9, '#5e3418', T, 11);
      px(ctx, 2, 11, '#d9a426', T - 4, 7);
      px(ctx, 3, 12, '#734220', T - 6, 5);
      px(ctx, 4, 13, '#8c532b', T - 8, 3);
      break;
    }

    case 'arena_floor':
    case 'arena_line': {
      px(ctx, 0, 0, '#18243b', T, T);
      px(ctx, 1, 1, '#263959', T - 2, T - 2);
      px(ctx, 1, 1, '#3b5580', T - 2, 1);
      px(ctx, 1, 1, '#3b5580', 1, T - 2);
      // Inner cyber inlay & rivets
      px(ctx, 4, 4, '#1d2d47', T - 8, T - 8);
      px(ctx, 5, 5, '#2b4063', T - 10, T - 10);
      px(ctx, 3, 3, '#0ea5e9', 1, 1);
      px(ctx, T - 4, 3, '#0ea5e9', 1, 1);
      px(ctx, 3, T - 4, '#0ea5e9', 1, 1);
      px(ctx, T - 4, T - 4, '#0ea5e9', 1, 1);
      if (type === 'arena_line') {
        const pulse = af === 1 || af === 2;
        px(ctx, 0, 8, '#082f49', T, 8);
        px(ctx, 0, 9, pulse ? '#0284c7' : '#0369a1', T, 6);
        px(ctx, 0, 10, pulse ? '#38bdf8' : '#0ea5e9', T, 4);
        px(ctx, 0, 11, pulse ? '#e0f2fe' : '#7dd3fc', T, 2);
      }
      break;
    }

    case 'door_mat': {
      px(ctx, 0, 0, '#eef3f9', T, T);
      px(ctx, 1, 6, '#142342', T - 2, 14);
      px(ctx, 2, 7, '#b8252f', T - 4, 12);
      px(ctx, 4, 9, '#e8b931', T - 8, 8);
      px(ctx, 5, 10, '#8f1720', T - 10, 6);
      px(ctx, 10, 12, '#fef08a', 4, 2);
      break;
    }

    case 'grass_moss': {
      px(ctx, 0, 0, '#44855a', T, T);
      px(ctx, 2, 3, '#529c6b', 9, 7);
      px(ctx, 12, 13, '#39734c', 10, 8);
      for (let i = 0; i < 6; i++) {
        const mx = 2 + ((v * 5 + i * 7) % 18);
        const my = 3 + ((v * 3 + i * 5) % 17);
        px(ctx, mx, my + 1, '#264f34', 3, 1);
        px(ctx, mx, my, i % 2 === 0 ? '#68b882' : '#7ad195', 3, 1);
        px(ctx, mx + 1, my - 1, '#a7f3d0', 1, 1);
      }
      break;
    }

    case 'grass_autumn': {
      px(ctx, 0, 0, '#c7954c', T, T);
      px(ctx, 2, 2, '#d6a55a', 9, 8);
      px(ctx, 13, 13, '#b5823b', 9, 8);
      for (let i = 0; i < 7; i++) {
        const lx = 2 + ((v * 5 + i * 7) % 18);
        const ly = 2 + ((v * 4 + i * 6) % 18);
        px(ctx, lx, ly + 1, '#78350f', 2, 1);
        px(ctx, lx, ly, i % 3 === 0 ? '#ea580c' : i % 3 === 1 ? '#b91c1c' : '#f59e0b', 2, 1);
        px(ctx, lx + 1, ly, '#fde68a', 1, 1);
      }
      break;
    }

    case 'river_water': {
      px(ctx, 0, 0, '#196e9e', T, T);
      const shift = af * 4;
      for (let wy = 2; wy < T; wy += 6) {
        const ox = (wy * 3 + shift + v * 5) % T;
        px(ctx, ox % T, wy, '#298ec4', Math.min(10, T - (ox % T)), 2);
        px(ctx, ox % T, wy, '#38bdf8', Math.min(7, T - (ox % T)), 1);
        px(ctx, (ox + 4) % T, wy + 2, '#bae6fd', Math.min(4, T - ((ox + 4) % T)), 1);
      }
      break;
    }

    case 'hot_spring': {
      px(ctx, 0, 0, '#0284c7', T, T);
      px(ctx, 0, 0, '#38bdf8', T, 2);
      px(ctx, 3, 4, '#0ea5e9', T - 6, T - 8);
      const puff = af * 2;
      px(ctx, 4 + puff, 6, '#e0f2fe', 5, 2);
      px(ctx, 13 - puff, 14, '#bae6fd', 6, 2);
      px(ctx, 8, 19 - af, '#ffffff', 3, 2);
      px(ctx, 16, 10 - (af % 2), '#e0f2fe', 2, 1);
      break;
    }

    case 'bridge_wood': {
      px(ctx, 0, 0, '#175a8c', T, T);
      px(ctx, 0, 2, '#3b2110', T, T - 4);
      for (let bx = 0; bx < T; bx += 6) {
        px(ctx, bx, 3, '#b57441', 5, T - 6);
        px(ctx, bx, 3, '#de9e66', 5, 2);
        px(ctx, bx, T - 5, '#8a522a', 5, 2);
        px(ctx, bx + 5, 3, '#4f2c14', 1, T - 6);
        px(ctx, bx + 2, 5, '#cbd5e1', 1, 1);
        px(ctx, bx + 2, T - 6, '#cbd5e1', 1, 1);
      }
      px(ctx, 0, 2, '#734220', T, 2);
      px(ctx, 0, T - 4, '#734220', T, 2);
      break;
    }

    case 'bridge_stone': {
      px(ctx, 0, 0, '#475569', T, T);
      px(ctx, 0, 2, '#cbd5e1', T, T - 4);
      for (let bx = 0; bx < T; bx += 8) {
        px(ctx, bx, 3, '#94a3b8', 1, T - 6);
        px(ctx, bx + 1, 4, '#f8fafc', 6, 2);
        px(ctx, bx + 1, T - 6, '#94a3b8', 6, 2);
      }
      px(ctx, 0, 0, '#334155', T, 3);
      px(ctx, 0, 1, '#94a3b8', T, 1);
      px(ctx, 0, T - 3, '#334155', T, 3);
      px(ctx, 0, T - 2, '#94a3b8', T, 1);
      break;
    }

    case 'stone_ruin':
    case 'stone_floor': {
      const ruin = type === 'stone_ruin';
      px(ctx, 0, 0, ruin ? '#3f4754' : '#526075', T, T);
      px(ctx, 1, 1, ruin ? '#667080' : '#94a3b8', 10, 10);
      px(ctx, 13, 1, ruin ? '#57606e' : '#8596ab', 10, 10);
      px(ctx, 1, 13, ruin ? '#57606e' : '#8596ab', 10, 10);
      px(ctx, 13, 13, ruin ? '#667080' : '#94a3b8', 10, 10);
      px(ctx, 1, 1, '#cbd5e1', 10, 1);
      px(ctx, 13, 13, '#cbd5e1', 10, 1);
      px(ctx, 13, 1, '#b8c4d4', 10, 1);
      px(ctx, 1, 13, '#b8c4d4', 10, 1);
      if (ruin) {
        px(ctx, 6 + (v % 4), 7, '#34734a', 4, 2);
        px(ctx, 7 + (v % 4), 7, '#64b87d', 2, 1);
        px(ctx, 15, 16, '#1f2937', 4, 1);
        px(ctx, 16, 17, '#1f2937', 2, 1);
      }
      break;
    }

    case 'cavern_floor': {
      px(ctx, 0, 0, '#2a2438', T, T);
      ditherRect(ctx, 0, 0, T, T, '#201b2b');
      px(ctx, 4 + v * 3, 5, '#413957', 6, 3);
      px(ctx, 5 + v * 3, 5, '#584e75', 4, 1);
      px(ctx, 13 - v * 2, 15, '#3b334f', 6, 4);
      if (v % 2 === 0) {
        px(ctx, 9, 10, '#38bdf8', 2, 1);
        px(ctx, 10, 9, '#bae6fd', 1, 1);
      }
      break;
    }

    case 'lava_glow': {
      px(ctx, 0, 0, '#7f1d1d', T, T);
      const shift = af * 3;
      px(ctx, (2 + shift) % T, 3, '#ea580c', 10, 4);
      px(ctx, (4 + shift) % T, 4, '#facc15', 6, 2);
      px(ctx, (5 + shift) % T, 4, '#fef9c3', 3, 1);
      px(ctx, (14 - shift + T) % T, 13, '#f97316', 8, 4);
      px(ctx, (16 - shift + T) % T, 14, '#fef08a', 4, 2);
      break;
    }

    case 'lava_rock': {
      px(ctx, 0, 0, '#241617', T, T);
      px(ctx, 1, 1, '#3d2528', 10, 10);
      px(ctx, 1, 1, '#543438', 10, 1);
      px(ctx, 13, 13, '#3d2528', 10, 10);
      px(ctx, 13, 13, '#543438', 10, 1);
      px(ctx, 6, 15, '#4f3134', 5, 3);
      if (v % 3 === 0) {
        px(ctx, 17, 6, '#ea580c', 3, 1);
        px(ctx, 18, 6, '#facc15', 1, 1);
      }
      break;
    }

    case 'ash_ground': {
      px(ctx, 0, 0, '#403b37', T, T);
      px(ctx, 2, 4, '#4f4944', 7, 4);
      for (let i = 0; i < 10; i++) {
        const ax = Math.floor(hash2d(i, v, 11) * (T - 2));
        const ay = Math.floor(hash2d(i, v, 29) * (T - 2));
        px(ctx, ax, ay, i % 3 === 0 ? '#635d57' : i % 3 === 1 ? '#524d48' : '#292524', 2, 1);
      }
      break;
    }

    case 'carpet_purple':
    case 'carpet_green': {
      const [cBase, cDark, cTrim, cHi] =
        type === 'carpet_purple'
          ? ['#6d28d9', '#4c1d95', '#e8b931', '#8b5cf6']
          : ['#15803d', '#14532d', '#e8b931', '#22c55e'];
      px(ctx, 0, 0, cBase, T, T);
      ditherRect(ctx, 0, 0, T, T, cDark);
      px(ctx, 2, 2, cBase, T - 4, T - 4);
      px(ctx, 10, 9, cHi, 4, 6);
      px(ctx, 9, 10, cHi, 6, 4);
      px(ctx, 11, 11, cTrim, 2, 2);
      px(ctx, 0, 0, cTrim, T, 2);
      px(ctx, 0, 2, cDark, T, 1);
      px(ctx, 0, T - 2, cTrim, T, 2);
      px(ctx, 0, T - 3, cDark, T, 1);
      break;
    }

    case 'wood_floor':
    case 'wood_floor_dark': {
      const dark = type === 'wood_floor_dark';
      px(ctx, 0, 0, dark ? '#362013' : '#7a4b29', T, T);
      for (let py = 0; py < T; py += 6) {
        px(ctx, 0, py + 1, dark ? '#4d301e' : '#a66d42', T, 4);
        px(ctx, 0, py + 1, dark ? '#633f28' : '#c78a5b', T, 1);
        px(ctx, 0, py + 4, dark ? '#3d2415' : '#8a5630', T, 1);
        const jx = (py * 3 + v * 5) % 18;
        px(ctx, jx, py + 1, dark ? '#24140a' : '#5e3519', 1, 4);
        px(ctx, (jx + 4) % 18, py + 2, dark ? '#5c3923' : '#b57b4e', 4, 1);
      }
      break;
    }

    case 'boutique_tile': {
      px(ctx, 0, 0, '#fdf2f8', T, T);
      px(ctx, 0, 0, '#fbcfe8', 12, 12);
      px(ctx, 12, 12, '#fbcfe8', 12, 12);
      px(ctx, 0, 0, '#ffffff', 12, 1);
      px(ctx, 12, 12, '#ffffff', 12, 1);
      px(ctx, 5, 5, '#f472b6', 2, 2);
      px(ctx, 17, 17, '#f472b6', 2, 2);
      break;
    }

    case 'infirmary_tile': {
      px(ctx, 0, 0, '#f0fdfa', T, T);
      px(ctx, 0, 0, '#ccfbf1', 12, 12);
      px(ctx, 12, 12, '#ccfbf1', 12, 12);
      px(ctx, 0, 0, '#ffffff', T, 1);
      px(ctx, 0, T - 1, '#5eead4', T, 1);
      px(ctx, T - 1, 0, '#5eead4', 1, T);
      break;
    }

    case 'cafeteria_tile': {
      px(ctx, 0, 0, '#fffbeb', T, T);
      px(ctx, 0, 0, '#fde68a', 12, 12);
      px(ctx, 12, 12, '#fde68a', 12, 12);
      px(ctx, 0, 0, '#ffffff', T, 1);
      px(ctx, 0, T - 1, '#d97706', T, 1);
      break;
    }

    case 'wall_castle': {
      px(ctx, 0, 0, '#171426', T, T);
      px(ctx, 1, 2, '#3b3355', 10, 9);
      px(ctx, 13, 2, '#332c4a', 10, 9);
      px(ctx, 1, 13, '#2f2845', 5, 9);
      px(ctx, 7, 13, '#3b3355', 12, 9);
      px(ctx, 20, 13, '#2f2845', 3, 9);
      px(ctx, 1, 2, '#64598c', 10, 1);
      px(ctx, 13, 2, '#544a78', 10, 1);
      px(ctx, 7, 13, '#64598c', 12, 1);
      px(ctx, 0, T - 2, '#0b0914', T, 2);
      break;
    }

    case 'wall_cavern': {
      px(ctx, 0, 0, '#181421', T, T);
      px(ctx, 2, 2, '#39324d', 9, 10);
      px(ctx, 12, 4, '#2e2840', 10, 12);
      px(ctx, 4, 14, '#4b4366', 9, 7);
      px(ctx, 3, 3, '#695f8f', 6, 2);
      px(ctx, 14, 5, '#524970', 6, 2);
      px(ctx, 0, T - 2, '#0e0b14', T, 2);
      break;
    }

    case 'wall_volcano': {
      px(ctx, 0, 0, '#1a0f0e', T, T);
      px(ctx, 2, 2, '#4a2520', 9, 11);
      px(ctx, 13, 3, '#381b18', 9, 13);
      px(ctx, 5, 15, '#5c2d26', 8, 7);
      px(ctx, 3, 3, '#733830', 6, 2);
      px(ctx, 4, 12, '#ea580c', 3, 1);
      px(ctx, 16, 15, '#dc2626', 2, 1);
      px(ctx, 0, T - 2, '#0f0807', T, 2);
      break;
    }

    case 'wall_underground': {
      px(ctx, 0, 0, '#090d16', T, T);
      px(ctx, 1, 2, '#1e293b', 10, 9);
      px(ctx, 12, 2, '#162032', 11, 9);
      px(ctx, 1, 13, '#162032', 12, 9);
      px(ctx, 14, 13, '#1e293b', 9, 9);
      px(ctx, 2, 2, '#334155', 8, 1);
      px(ctx, 2, 11, '#475569', 20, 1);
      px(ctx, 4, 5, '#0ea5e9', 4, 1);
      px(ctx, 16, 16, '#0ea5e9', 4, 1);
      px(ctx, 0, T - 2, '#04070d', T, 2);
      break;
    }

    case 'floor_steel_grate': {
      px(ctx, 0, 0, '#161f30', T, T);
      for (let gx = 2; gx < T; gx += 4) {
        px(ctx, gx, 2, '#0b111c', 2, T - 4);
      }
      for (let gy = 2; gy < T; gy += 6) {
        px(ctx, 0, gy, '#2b3b57', T, 1);
      }
      px(ctx, 1, 1, '#475569', 2, 2);
      px(ctx, T - 3, 1, '#475569', 2, 2);
      px(ctx, 1, T - 3, '#475569', 2, 2);
      px(ctx, T - 3, T - 3, '#475569', 2, 2);
      break;
    }

    case 'floor_underground': {
      px(ctx, 0, 0, '#121624', T, T);
      ditherRect(ctx, 0, 0, T, T, '#191f33', 0);
      px(ctx, 0, T - 1, '#090c14', T, 1);
      px(ctx, T - 1, 0, '#090c14', 1, T);
      px(ctx, 3, 3, '#28334f', 4, 2);
      px(ctx, 15, 14, '#28334f', 5, 2);
      break;
    }

    case 'floor_shadow_rune': {
      const pulse = af === 1 || af === 2;
      px(ctx, 0, 0, '#0f071c', T, T);
      px(ctx, 2, 2, '#1e0e38', T - 4, T - 4);
      px(ctx, 5, 5, pulse ? '#7e22ce' : '#4c1d95', T - 10, 1);
      px(ctx, 5, T - 6, pulse ? '#7e22ce' : '#4c1d95', T - 10, 1);
      px(ctx, 11, 8, pulse ? '#d8b4fe' : '#a855f7', 2, 8);
      px(ctx, 8, 11, pulse ? '#d8b4fe' : '#a855f7', 8, 2);
      break;
    }

    case 'neon_line': {
      const pulse = af === 1 || af === 2;
      px(ctx, 0, 0, '#0f172a', T, T);
      px(ctx, 0, 9, '#082f49', T, 6);
      px(ctx, 0, 10, pulse ? '#0ea5e9' : '#0284c7', T, 4);
      px(ctx, 0, 11, pulse ? '#e0f2fe' : '#38bdf8', T, 2);
      break;
    }

    case 'temple_obsidian': {
      px(ctx, 0, 0, '#120f1c', T, T);
      px(ctx, 1, 1, '#231e36', 10, 10);
      px(ctx, 13, 1, '#1d192d', 10, 10);
      px(ctx, 1, 13, '#1d192d', 10, 10);
      px(ctx, 13, 13, '#231e36', 10, 10);
      px(ctx, 2, 2, '#443a69', 8, 1);
      px(ctx, 14, 14, '#443a69', 8, 1);
      if (v % 2 === 0) {
        px(ctx, 7, 17, '#a855f7', 2, 1);
        px(ctx, 16, 6, '#7e22ce', 2, 1);
      }
      break;
    }

    case 'temple_rune': {
      const pulse = af === 1 || af === 2;
      px(ctx, 0, 0, '#161124', T, T);
      px(ctx, 2, 2, '#261d40', T - 4, T - 4);
      px(ctx, 5, 5, pulse ? '#facc15' : '#a16207', T - 10, 1);
      px(ctx, 5, T - 6, pulse ? '#facc15' : '#a16207', T - 10, 1);
      px(ctx, 5, 5, pulse ? '#facc15' : '#a16207', 1, T - 10);
      px(ctx, T - 6, 5, pulse ? '#facc15' : '#a16207', 1, T - 10);
      px(ctx, 9, 9, pulse ? '#fef08a' : '#f59e0b', 6, 6);
      px(ctx, 11, 11, '#161124', 2, 2);
      break;
    }

    case 'lab_panel': {
      px(ctx, 0, 0, '#131e30', T, T);
      px(ctx, 1, 1, '#22334d', T - 2, T - 2);
      px(ctx, 2, 2, '#364e73', T - 4, 2);
      px(ctx, 4, 6, '#1a273d', T - 8, T - 10);
      px(ctx, 0, T - 1, '#090e17', T, 1);
      px(ctx, T - 1, 0, '#090e17', 1, T);
      px(ctx, 3, 4, '#38bdf8', 1, 1);
      px(ctx, T - 5, T - 5, '#38bdf8', 1, 1);
      break;
    }

    case 'lab_hazard': {
      const bright = af === 1 || af === 2;
      px(ctx, 0, 0, '#0f172a', T, T);
      for (let x = 0; x < T; x += 6) {
        px(ctx, x, 2, bright ? '#facc15' : '#ca8a04', 3, T - 4);
        px(ctx, x + 3, 2, '#1e293b', 3, T - 4);
      }
      px(ctx, 0, 0, '#38bdf8', T, 2);
      px(ctx, 0, T - 2, '#38bdf8', T, 2);
      break;
    }

    case 'sandstone_ruin': {
      px(ctx, 0, 0, '#967849', T, T);
      px(ctx, 1, 1, '#c9a871', 10, 10);
      px(ctx, 13, 1, '#ba9964', 10, 10);
      px(ctx, 1, 13, '#ba9964', 10, 10);
      px(ctx, 13, 13, '#c9a871', 10, 10);
      px(ctx, 2, 2, '#edd09d', 8, 1);
      px(ctx, 14, 14, '#edd09d', 8, 1);
      // Carved sandstone glyph relief
      px(ctx, 4, 5, '#8a6b3e', 3, 1);
      px(ctx, 5, 6, '#8a6b3e', 1, 3);
      if (v % 2 === 1) px(ctx, 6, 8, '#735730', 4, 2);
      break;
    }

    case 'stadium_turf': {
      px(ctx, 0, 0, '#10355c', T, T);
      px(ctx, 1, 1, '#1a4c80', T - 2, T - 2);
      px(ctx, 2, 2, '#276cb3', T - 4, 2);
      px(ctx, 4, 10, '#38bdf8', 3, 1);
      px(ctx, 15, 16, '#38bdf8', 3, 1);
      break;
    }

    case 'road_asphalt': {
      px(ctx, 0, 0, '#272c38', T, T);
      ditherRect(ctx, 0, 0, T, T, '#1f2430', 0);
      if (v === 1) {
        px(ctx, 5, 8, '#363d4d', 3, 1);
        px(ctx, 16, 17, '#181c26', 2, 1);
      } else if (v === 2) {
        px(ctx, 12, 5, '#363d4d', 2, 1);
        px(ctx, 7, 19, '#181c26', 3, 1);
      }
      break;
    }

    case 'road_lane_h': {
      px(ctx, 0, 0, '#272c38', T, T);
      ditherRect(ctx, 0, 0, T, T, '#1f2430', 0);
      px(ctx, 2, 10, '#facc15', 14, 3);
      px(ctx, 2, 10, '#fef08a', 14, 1);
      break;
    }

    case 'road_crosswalk': {
      px(ctx, 0, 0, '#272c38', T, T);
      ditherRect(ctx, 0, 0, T, T, '#1f2430', 0);
      // Tactile yellow pedestrian border strips & bright retro-reflective zebra stripes
      px(ctx, 0, 0, '#eab308', T, 1);
      px(ctx, 0, T - 1, '#eab308', T, 1);
      px(ctx, 2, 2, '#e2e8f0', 4, T - 4);
      px(ctx, 2, 2, '#ffffff', 2, T - 4);
      px(ctx, 10, 2, '#f8fafc', 4, T - 4);
      px(ctx, 10, 2, '#ffffff', 2, T - 4);
      px(ctx, 18, 2, '#e2e8f0', 4, T - 4);
      px(ctx, 18, 2, '#ffffff', 2, T - 4);
      // Subtle stud markers along crosswalk edge
      px(ctx, 6, 3, '#fde047', 1, 1);
      px(ctx, 15, T - 4, '#fde047', 1, 1);
      break;
    }

    case 'sidewalk_city': {
      px(ctx, 0, 0, '#94a3b8', T, T);
      px(ctx, 1, 1, '#cbd5e1', 10, 10);
      px(ctx, 13, 1, '#bcc7d6', 10, 10);
      px(ctx, 1, 13, '#bcc7d6', 10, 10);
      px(ctx, 13, 13, '#cbd5e1', 10, 10);
      px(ctx, 0, T - 2, '#64748b', T, 2);
      px(ctx, 0, 0, '#e2e8f0', T, 1);
      break;
    }

    case 'train_track': {
      px(ctx, 0, 0, '#382f28', T, T);
      ditherRect(ctx, 0, 0, T, T, '#29221d', 0);
      for (let tx = 2; tx < T; tx += 6) {
        px(ctx, tx, 2, '#5c3c24', 3, T - 4);
        px(ctx, tx, 2, '#784e30', 1, T - 4);
      }
      px(ctx, 0, 5, '#475569', T, 3);
      px(ctx, 0, 5, '#cbd5e1', T, 1);
      px(ctx, 0, T - 8, '#475569', T, 3);
      px(ctx, 0, T - 8, '#cbd5e1', T, 1);
      break;
    }

    case 'train_platform': {
      px(ctx, 0, 0, '#64748b', T, T);
      px(ctx, 1, 1, '#94a3b8', T - 2, T - 5);
      px(ctx, 0, T - 4, '#facc15', T, 3);
      for (let x = 2; x < T; x += 4) {
        px(ctx, x, T - 3, '#fef08a', 2, 1);
      }
      break;
    }

    case 'train_floor': {
      // Rich varnished mahogany plank decking with brass inlay nails & wood grain
      px(ctx, 0, 0, '#4a2e1a', T, T);
      for (let py = 0; py < T; py += 6) {
        const alt = ((py / 6 + v) % 2) === 0;
        px(ctx, 0, py, alt ? '#6f482b' : '#633f24', T, 5);
        px(ctx, 0, py, '#8b5e3c', T, 1);
        px(ctx, 0, py + 4, '#3b2413', T, 1);
        const seamX = (py * 3 + v * 7 + 4) % (T - 3);
        px(ctx, seamX, py + 1, '#3b2413', 1, 4);
        px(ctx, seamX + 1, py + 2, '#d4af37', 1, 1);
        px(ctx, (seamX + 11) % (T - 2), py + 2, '#7c5334', 4, 1);
      }
      break;
    }

    case 'train_carpet': {
      // Plush Duelist Express crimson aisle runner with gold filigree & stitched border
      px(ctx, 0, 0, '#5c1414', T, T);
      px(ctx, 1, 0, '#991b1b', T - 2, T);
      px(ctx, 2, 0, '#eab308', 1, T);
      px(ctx, 3, 0, '#fef08a', 1, T);
      px(ctx, T - 4, 0, '#fef08a', 1, T);
      px(ctx, T - 3, 0, '#eab308', 1, T);
      px(ctx, 5, 0, '#b91c1c', T - 10, T);
      // Woven diamond motif down center
      px(ctx, 10, 4, '#7f1d1d', 4, 4);
      px(ctx, 11, 5, '#facc15', 2, 2);
      px(ctx, 10, 15, '#7f1d1d', 4, 4);
      px(ctx, 11, 16, '#facc15', 2, 2);
      if (v % 2 === 0) {
        px(ctx, 6, 10, '#dc2626', 2, 2);
        px(ctx, T - 8, 10, '#dc2626', 2, 2);
      }
      break;
    }

    case 'train_wall': {
      // Riveted KaibaCorp Express steel upper bulkhead + walnut wainscot + brass luggage rail
      px(ctx, 0, 0, '#0f172a', T, T);
      px(ctx, 0, 1, '#1e293b', T, 11);
      px(ctx, 0, 2, '#334155', T, 2);
      px(ctx, 3, 6, '#94a3b8', 2, 1);
      px(ctx, 15, 6, '#94a3b8', 2, 1);
      px(ctx, 0, 11, '#b45309', T, 2);
      px(ctx, 0, 11, '#fde047', T, 1);
      // Wood wainscoting & lower baseboard
      px(ctx, 0, 13, '#5c3419', T, 9);
      px(ctx, 2, 14, '#7c4723', 8, 6);
      px(ctx, 14, 14, '#7c4723', 8, 6);
      px(ctx, 0, T - 2, '#0b1020', T, 2);
      break;
    }

    case 'train_window': {
      // Mahogany frame, burgundy velvet curtains & high-speed parallax coastal scenery
      px(ctx, 0, 0, '#1e293b', T, T);
      px(ctx, 0, 1, '#475569', T, T - 4);
      px(ctx, 2, 2, '#5c3419', T - 4, T - 6);
      px(ctx, 3, 4, isNight ? '#0a1428' : '#38bdf8', T - 6, 12);
      px(ctx, 3, 11, isNight ? '#0f172a' : '#0284c7', T - 6, 3);
      px(ctx, 3, 14, isNight ? '#1e293b' : '#22c55e', T - 6, 2);
      const streakX = 4 + ((T - 12 - ((af * 5) % (T - 10))) % (T - 10));
      px(ctx, streakX, 6, isNight ? '#fde047' : '#e0f2fe', 4, 2);
      px(ctx, 4 + ((streakX + 6) % (T - 11)), 12, isNight ? '#bae6fd' : '#f8fafc', 3, 1);
      // Velvet side curtain pleats & diagonal glass shine
      px(ctx, 2, 3, '#7f1d1d', 2, 13);
      px(ctx, T - 4, 3, '#7f1d1d', 2, 13);
      px(ctx, 5, 5, 'rgba(255,255,255,0.28)', 1, 4);
      px(ctx, 1, 16, '#b45309', T - 2, 4);
      px(ctx, 1, 16, '#facc15', T - 2, 1);
      break;
    }

    case 'train_seat': {
      // Contoured First-Class Royal Blue recliner with white headrest & walnut armrest
      px(ctx, 0, 0, '#4a2e1a', T, T);
      px(ctx, 2, 2, '#0f172a', T - 4, T - 4);
      px(ctx, 3, 3, '#1e3a8a', T - 6, T - 6);
      px(ctx, 4, 4, '#2563eb', T - 8, 9);
      // White linen antimacassar headrest
      px(ctx, 6, 4, '#f8fafc', T - 12, 4);
      px(ctx, 7, 5, '#cbd5e1', T - 14, 1);
      // Cushion bolster & walnut armrests
      px(ctx, 4, 14, '#3b82f6', T - 8, 5);
      px(ctx, 2, 9, '#78350f', 2, 10);
      px(ctx, T - 4, 9, '#78350f', 2, 10);
      px(ctx, 4, 20, '#0f172a', T - 8, 2);
      break;
    }

    case 'meridian_floor': {
      px(ctx, 0, 0, '#0b1220', T, T);
      px(ctx, 1, 1, '#142038', T - 2, T - 2);
      px(ctx, 2, 2, '#1e2f4f', T - 4, 2);
      px(ctx, 3, T - 4, '#0ea5e9', 2, 1);
      px(ctx, T - 5, 4, '#38bdf8', 2, 1);
      break;
    }

    case 'meridian_grid': {
      const pulse = af === 1 || af === 2;
      px(ctx, 0, 0, '#0a1426', T, T);
      px(ctx, 0, 11, pulse ? '#0ea5e9' : '#0369a1', T, 2);
      px(ctx, 11, 0, pulse ? '#0ea5e9' : '#0369a1', 2, T);
      px(ctx, 10, 10, pulse ? '#e0f2fe' : '#38bdf8', 4, 4);
      break;
    }

    case 'meridian_wall': {
      px(ctx, 0, 0, '#050a14', T, T);
      px(ctx, 1, 2, '#16233b', T - 2, T - 4);
      px(ctx, 2, 3, '#273c63', T - 4, 3);
      px(ctx, 3, 11, '#0284c7', T - 6, 2);
      px(ctx, 5, 11, '#7dd3fc', 6, 2);
      px(ctx, 0, T - 2, '#020611', T, 2);
      break;
    }

    case 'meridian_barrier': {
      const bright = af === 1 || af === 2;
      px(ctx, 0, 0, '#0b1220', T, T);
      px(ctx, 1, 4, '#450a0a', T - 2, T - 8);
      px(ctx, 2, 6, bright ? '#ef4444' : '#dc2626', T - 4, 4);
      px(ctx, 2, 14, bright ? '#f87171' : '#b91c1c', T - 4, 3);
      px(ctx, 4, 7, '#fecaca', T - 8, 1);
      break;
    }

    case 'balustrade_marble': {
      // Elevated Obelisk Blue cliffside & Main Academy white marble balustrade rail
      px(ctx, 0, 0, '#72d493', T, T);
      px(ctx, 0, 15, 'rgba(12, 20, 32, 0.28)', T, 6);
      // Lower carved plinth
      px(ctx, 0, 14, '#334155', T, 6);
      px(ctx, 0, 15, '#cbd5e1', T, 4);
      px(ctx, 0, 15, '#f8fafc', T, 1);
      // Turned marble balusters
      for (let bx = 2; bx < T; bx += 6) {
        px(ctx, bx, 6, '#334155', 4, 9);
        px(ctx, bx + 1, 7, '#e2e8f0', 2, 7);
        px(ctx, bx + 1, 7, '#ffffff', 1, 5);
      }
      // Top sculpted cap rail with gold-sapphire corner post finial
      px(ctx, 0, 3, '#1e293b', T, 5);
      px(ctx, 0, 4, '#f8fafc', T, 3);
      px(ctx, 0, 4, '#ffffff', T, 1);
      if (v % 2 === 0) {
        px(ctx, 8, 1, '#1e3a8a', 8, 4);
        px(ctx, 9, 2, '#e8b931', 6, 2);
      }
      break;
    }

    case 'stadium_step': {
      // Tiered Duel Academy Amphitheater / Arena spectator step flooring
      px(ctx, 0, 0, '#1e293b', T, T);
      for (let sy = 0; sy < T; sy += 8) {
        px(ctx, 0, sy, '#94a3b8', T, 1);
        px(ctx, 0, sy + 1, '#334155', T, 5);
        px(ctx, 0, sy + 6, '#0f172a', T, 2);
        px(ctx, 2, sy + 2, '#e8b931', 4, 1);
        px(ctx, 14, sy + 2, '#38bdf8', 5, 1);
      }
      break;
    }

    case 'desert_sand_dune': {
      px(ctx, 0, 0, '#e6bd70', T, T);
      ditherRect(ctx, 0, 0, T, T, '#d9aa57', 0);
      px(ctx, 0, 4 + (v % 3) * 2, '#f5d796', T, 3);
      px(ctx, 2, 15, '#c4913f', T - 6, 2);
      px(ctx, 4 + v * 3, 19, '#fde68a', 4, 1);
      break;
    }

    case 'pyramid_stone': {
      px(ctx, 0, 0, '#9c7840', T, T);
      px(ctx, 1, 1, '#c89e5a', 10, 10);
      px(ctx, 13, 1, '#b88d4b', 10, 10);
      px(ctx, 1, 13, '#b88d4b', 10, 10);
      px(ctx, 13, 13, '#c89e5a', 10, 10);
      px(ctx, 1, 1, '#ebd094', 10, 1);
      px(ctx, 13, 13, '#ebd094', 10, 1);
      if (v === 0) px(ctx, 5, 5, '#e8b931', 2, 2);
      break;
    }

    case 'pyramid_carpet': {
      px(ctx, 0, 0, '#451a03', T, T);
      px(ctx, 2, 0, '#b45309', T - 4, T);
      px(ctx, 3, 0, '#facc15', 1, T);
      px(ctx, T - 4, 0, '#facc15', 1, T);
      px(ctx, 5, 0, '#7c2d12', T - 10, T);
      px(ctx, 10, 6, '#eab308', 4, 4);
      px(ctx, 10, 15, '#eab308', 4, 4);
      break;
    }

    case 'pyramid_wall': {
      px(ctx, 0, 0, '#422c14', T, T);
      px(ctx, 1, 2, '#8c6533', T - 2, T - 4);
      px(ctx, 2, 3, '#b88c4b', T - 4, 4);
      px(ctx, 0, 11, '#d97706', T, 3);
      px(ctx, 4, 11, '#fef08a', 2, 2);
      px(ctx, 11, 11, '#fef08a', 3, 2);
      px(ctx, 18, 11, '#fef08a', 2, 2);
      px(ctx, 0, T - 2, '#291a0a', T, 2);
      break;
    }

    case 'waterfall_cliff': {
      // Cascading twin-lagoon sea-cliff waterfall with animated foam streaks
      px(ctx, 0, 0, '#784421', T, T);
      px(ctx, 0, 0, '#5a3217', 3, T);
      px(ctx, T - 3, 0, '#5a3217', 3, T);
      px(ctx, 3, 0, '#1d82c4', T - 6, T);
      px(ctx, 5, 0, '#38bdf8', T - 10, T);
      const off = af * 4;
      for (let y = 0; y < T; y += 6) {
        const fy = (y + off) % T;
        px(ctx, 6, fy, '#bae6fd', 4, 3);
        px(ctx, 12, (fy + 3) % T, '#e0f2fe', 5, 2);
        px(ctx, 9, (fy + 5) % T, '#ffffff', 3, 2);
      }
      px(ctx, 4, T - 3, '#e0f2fe', T - 8, 3);
      break;
    }

    case 'cliff_ledge': {
      // Overhanging beveled coastal rock lip with emerald grass fringe
      px(ctx, 0, 0, '#8a522a', T, T);
      px(ctx, 0, 0, '#46a168', T, 6);
      px(ctx, 0, 6, '#2d7045', T, 2);
      px(ctx, 0, 8, '#c28b52', T, 3);
      px(ctx, 0, 11, '#71401e', T, 10);
      px(ctx, 0, 21, '#482610', T, 3);
      for (let rx = 2 + (v % 3) * 2; rx < T - 4; rx += 8) {
        px(ctx, rx, 13, '#583015', 3, 5);
        px(ctx, rx + 2, 12, '#a36a3c', 2, 4);
      }
      break;
    }

    case 'beach_boardwalk': {
      // Sunlit seaside cedar boardwalk planks over sand
      px(ctx, 0, 0, '#d9b87c', T, T);
      for (let pxY = 0; pxY < T; pxY += 6) {
        px(ctx, 1, pxY, '#784b26', T - 2, 5);
        px(ctx, 2, pxY + 1, '#c48f56', T - 4, 3);
        px(ctx, 2, pxY + 1, '#deb078', T - 6, 1);
        px(ctx, 4, pxY + 2, '#451a03', 1, 1);
        px(ctx, T - 5, pxY + 2, '#451a03', 1, 1);
      }
      px(ctx, 0, 0, '#5c3619', 2, T);
      px(ctx, T - 2, 0, '#5c3619', 2, T);
      break;
    }

    case 'bridge_cable': {
      // Suspension bridge steel roadway with tension cable rail trim
      px(ctx, 0, 0, '#334155', T, T);
      px(ctx, 2, 2, '#475569', T - 4, T - 4);
      px(ctx, 0, 0, '#94a3b8', T, 2);
      px(ctx, 0, T - 2, '#94a3b8', T, 2);
      px(ctx, 0, 2, '#0ea5e9', T, 1);
      px(ctx, 0, T - 3, '#0ea5e9', T, 1);
      px(ctx, 4 + (v % 2) * 8, 11, '#facc15', 6, 2);
      break;
    }

    case 'helipad_tile': {
      // KaibaCorp offshore concrete landing apron with safety edge markings
      px(ctx, 0, 0, '#e2e8f0', T, T);
      px(ctx, 1, 1, '#f1f5f9', T - 2, T - 2);
      px(ctx, 0, 0, '#cbd5e1', T, 1);
      px(ctx, 0, 0, '#cbd5e1', 1, T);
      if (v % 2 === 0) {
        px(ctx, 4, 4, '#38bdf8', 3, 1);
        px(ctx, 16, 18, '#94a3b8', 2, 2);
      }
      break;
    }

    case 'path_sandstone': {
      px(ctx, 0, 0, '#d6c198', T, T);
      px(ctx, 1, 1, '#e8d7b5', 10, 10);
      px(ctx, 13, 1, '#dfcca6', 10, 10);
      px(ctx, 1, 13, '#dfcca6', 10, 10);
      px(ctx, 13, 13, '#e8d7b5', 10, 10);
      px(ctx, 2, 2, '#f7ebd2', 8, 1);
      px(ctx, 14, 14, '#f7ebd2', 8, 1);
      px(ctx, 1, 11, '#b0976a', 10, 1);
      px(ctx, 13, 23, '#b0976a', 10, 1);
      if (v === 1) px(ctx, 5, 6, '#c2aa7c', 3, 2);
      break;
    }

    case 'path_obsidian': {
      px(ctx, 0, 0, '#1f1924', T, T);
      px(ctx, 1, 1, '#312938', 10, 10);
      px(ctx, 13, 1, '#292230', 10, 10);
      px(ctx, 1, 13, '#292230', 10, 10);
      px(ctx, 13, 13, '#312938', 10, 10);
      px(ctx, 2, 2, '#4a3e54', 8, 1);
      px(ctx, 14, 14, '#4a3e54', 8, 1);
      if (v % 2 === 0) {
        px(ctx, 6, 16, '#ea580c', 2, 1);
        px(ctx, 16, 6, '#9a3412', 2, 1);
      }
      break;
    }

    case 'cliff_path_step': {
      px(ctx, 0, 0, '#785a3a', T, T);
      for (let sy = 0; sy < T; sy += 6) {
        px(ctx, 1, sy, '#c2a67d', T - 2, 4);
        px(ctx, 1, sy, '#ebd5b3', T - 2, 1);
        px(ctx, 1, sy + 4, '#5c4228', T - 2, 2);
      }
      px(ctx, 0, 0, '#47331e', 1, T);
      px(ctx, T - 1, 0, '#47331e', 1, T);
      break;
    }

    case 'plaza_paver': {
      px(ctx, 0, 0, '#94a3b8', T, T);
      px(ctx, 1, 1, '#dbeafe', 10, 10);
      px(ctx, 13, 1, '#e2e8f0', 10, 10);
      px(ctx, 1, 13, '#e2e8f0', 10, 10);
      px(ctx, 13, 13, '#dbeafe', 10, 10);
      px(ctx, 9, 9, '#1e40af', 6, 6);
      px(ctx, 10, 10, '#e8b931', 4, 4);
      px(ctx, 11, 11, '#fef08a', 2, 2);
      break;
    }

    case 'floor_kitchen': {
      px(ctx, 0, 0, '#f8fafc', T, T);
      px(ctx, 0, 0, '#334155', 12, 12);
      px(ctx, 12, 12, '#334155', 12, 12);
      px(ctx, 1, 1, '#475569', 9, 2);
      px(ctx, 13, 1, '#ffffff', 9, 2);
      px(ctx, 1, 13, '#ffffff', 9, 2);
      px(ctx, 13, 13, '#475569', 9, 2);
      break;
    }

    case 'floor_bath_tile': {
      px(ctx, 0, 0, '#e0f2fe', T, T);
      px(ctx, 1, 1, '#bae6fd', 10, 10);
      px(ctx, 13, 1, '#f0f9ff', 10, 10);
      px(ctx, 1, 13, '#f0f9ff', 10, 10);
      px(ctx, 13, 13, '#bae6fd', 10, 10);
      px(ctx, 2, 2, '#ffffff', 4, 1);
      px(ctx, 14, 14, '#ffffff', 4, 1);
      px(ctx, 0, T - 1, '#7dd3fc', T, 1);
      break;
    }

    case 'floor_tatami': {
      px(ctx, 0, 0, '#2e4a2b', T, T);
      px(ctx, 1, 1, '#c8b878', T - 2, T - 2);
      px(ctx, 2, 2, '#dfd093', T - 4, T - 4);
      for (let ty = 3; ty < T - 3; ty += 3) {
        px(ctx, 2, ty, '#b5a365', T - 4, 1);
      }
      px(ctx, 0, 0, '#1e3a20', T, 2);
      px(ctx, 0, T - 2, '#1e3a20', T, 2);
      break;
    }

    case 'floor_locker': {
      px(ctx, 0, 0, '#1e293b', T, T);
      px(ctx, 1, 1, '#334155', T - 2, T - 2);
      px(ctx, 2, 2, '#475569', T - 4, 2);
      if (v % 2 === 0) {
        px(ctx, 4, 6, '#38bdf8', 3, 1);
        px(ctx, 16, 17, '#38bdf8', 3, 1);
      }
      break;
    }

    case 'wall_partition': {
      px(ctx, 0, 0, '#0f172a', T, T);
      px(ctx, 0, 2, '#cbd5e1', T, 6);
      px(ctx, 0, 2, '#ffffff', T, 2);
      px(ctx, 0, 8, '#e8b931', T, 2);
      px(ctx, 0, 10, '#e2e8f0', T, 10);
      px(ctx, 2, 12, '#cbd5e1', T - 4, 5);
      px(ctx, 0, 20, '#334155', T, 4);
      break;
    }

    case 'wall_wood_panel': {
      px(ctx, 0, 0, '#2a160c', T, T);
      px(ctx, 0, 2, '#78350f', T, 6);
      px(ctx, 0, 2, '#b45309', T, 2);
      px(ctx, 0, 8, '#d97706', T, 2);
      px(ctx, 0, 10, '#5c2d16', T, 10);
      px(ctx, 2, 12, '#7c3f20', 8, 6);
      px(ctx, 14, 12, '#7c3f20', 8, 6);
      px(ctx, 0, 20, '#2a160c', T, 4);
      break;
    }
  }

  tileCache.set(key, canvas);
  return canvas;
}

/* ============================================================================
 * 2. MULTI-TILE BUILDINGS & LANDMARKS (with optional nighttime lit windows!)
 * ============================================================================ */
export function getBuildingCanvas(
  kind: BuildingKind,
  tilesW: number,
  tilesH: number,
  animFrame: number,
  isNight = false
): HTMLCanvasElement {
  const isAnim =
    kind === 'fountain' ||
    kind === 'ferry_boat' ||
    kind === 'ancient_obelisk' ||
    kind === 'cyber_reactor' ||
    kind === 'championship_arch' ||
    kind === 'helipad_pad' ||
    kind === 'suspension_bridge_tower' ||
    kind === 'infirmary_saucer' ||
    kind === 'great_pyramid' ||
    kind === 'observatory_dome';
  const af = isAnim ? animFrame % 4 : 0;
  const usesNight =
    kind === 'main_academy' ||
    kind === 'slifer_dorm' ||
    kind === 'ra_dorm' ||
    kind === 'obelisk_dorm' ||
    kind === 'obelisk_dorm_boys' ||
    kind === 'obelisk_dorm_girls' ||
    kind === 'abandoned_dorm' ||
    kind === 'card_shop' ||
    kind === 'boutique_shop' ||
    kind === 'cafeteria' ||
    kind === 'library_bldg' ||
    kind === 'infirmary_bldg' ||
    kind === 'infirmary_saucer' ||
    kind === 'gymnasium_bldg' ||
    kind === 'duel_arena_hall' ||
    kind === 'camula_castle' ||
    kind === 'harbor_warehouse' ||
    kind === 'ferry_boat' ||
    kind === 'train_station' ||
    kind === 'city_tower' ||
    kind === 'burger_shop' ||
    kind === 'convenience_store';
  const key = `${kind}_${tilesW}x${tilesH}_${af}_${usesNight && isNight ? 'n' : 'd'}`;
  const hit = buildingCache.get(key);
  if (hit) return hit;

  const W = tilesW * TILE_SIZE;
  const H = tilesH * TILE_SIZE;
  const { canvas, ctx } = createPixelCanvas(W, H);

  const drawGlassWindow = (wx: number, wy: number, ww: number, wh: number, frameCol: string) => {
    px(ctx, wx - 1, wy - 1, '#111827', ww + 2, wh + 2);
    px(ctx, wx, wy, frameCol, ww, wh);
    const gx = wx + 2;
    const gy = wy + 2;
    const gw = ww - 4;
    const gh = wh - 4;
    if (isNight) {
      px(ctx, gx, gy, '#f59e0b', gw, gh);
      px(ctx, gx, gy, '#fde68a', gw, Math.max(2, Math.floor(gh * 0.65)));
      px(ctx, gx + 1, gy + 1, '#fffbeb', Math.max(2, Math.floor(gw * 0.45)), Math.max(2, Math.floor(gh * 0.45)));
    } else {
      px(ctx, gx, gy, '#2563eb', gw, gh);
      px(ctx, gx, gy, '#38bdf8', gw, Math.max(2, Math.floor(gh * 0.72)));
      // Diagonal sky specular reflection
      px(ctx, gx + 1, gy + 1, '#e0f2fe', Math.max(2, Math.floor(gw * 0.35)), Math.max(2, gh - 3));
      px(ctx, gx + Math.floor(gw * 0.5), gy + 1, '#bae6fd', 1, Math.max(2, Math.floor(gh * 0.6)));
    }
    // Cross mullions
    if (gw >= 10) px(ctx, gx + Math.floor(gw / 2), gy, frameCol, 1, gh);
    if (gh >= 10) px(ctx, gx, gy + Math.floor(gh / 2), frameCol, gw, 1);
    // Stone sill
    px(ctx, wx - 2, wy + wh, '#142342', ww + 4, 3);
    px(ctx, wx - 1, wy + wh, '#f1f5f9', ww + 2, 2);
  };

  if (kind === 'main_academy') {
    const cx = Math.floor(W / 2);
    // Grand stepped campus shadow & marble terrace foundation
    px(ctx, 2, H - 10, 'rgba(10,16,32,0.38)', W - 2, 12);
    px(ctx, W - 10, 42, 'rgba(10,16,32,0.24)', 8, H - 48);

    // Dual-winged KaibaCorp Duel-Disk / pyramidal limestone facade with stepped side towers
    px(ctx, 5, 42, '#dce5f2', W - 10, H - 48);
    px(ctx, 5, 42, '#ffffff', W - 10, 4);
    for (let sy = 50; sy < H - 18; sy += 7) {
      px(ctx, 7, sy, '#c6d1e3', W - 14, 1);
    }
    // Swept angled futuristic GX side-wing gables (slanted KaibaCorp wings flanking the central dome)
    for (let step = 0; step < 18; step++) {
      const wingW = Math.max(14, Math.floor(W * 0.24 - step * 2.2));
      px(ctx, 5, 24 + step, '#0f172a', wingW + 2, 2);
      px(ctx, 7, 25 + step, step < 4 ? '#1e3a8a' : '#2563eb', wingW - 1, 2);
      px(ctx, W - 7 - wingW, 24 + step, '#0f172a', wingW + 2, 2);
      px(ctx, W - 6 - wingW, 25 + step, step < 4 ? '#1e3a8a' : '#2563eb', wingW - 1, 2);
    }
    // Iconic Anime Twin Tapering Golden-Sandstone Obelisk Pylon Spires flanking the Citadel
    for (const spireX of [10, W - 26]) {
      for (let sy = 2; sy < 50; sy++) {
        const half = Math.max(2, Math.floor(3 + (sy / 48) * 6));
        px(ctx, spireX + 8 - half - 1, sy, '#0f172a', half * 2 + 2, 1);
        px(ctx, spireX + 8 - half, sy, sy < 10 ? '#fef08a' : '#d9a426', half * 2, 1);
        px(ctx, spireX + 8 - half + 1, sy, '#fde68a', Math.max(1, Math.floor(half * 0.6)), 1);
      }
      px(ctx, spireX + 2, 48, '#0f172a', 12, H - 56);
      px(ctx, spireX + 3, 49, '#e5c16c', 10, H - 58);
      px(ctx, spireX + 4, 49, '#fef3c7', 4, H - 58);
    }
    // Continuous cyan-tinted panoramic sky-curtain ribbon windows along upper wings
    px(ctx, 11, 56, '#0f172a', Math.max(24, Math.floor(W * 0.26)), 12);
    px(ctx, 13, 58, isNight ? '#fde68a' : '#38bdf8', Math.max(20, Math.floor(W * 0.26) - 4), 8);
    px(ctx, W - 11 - Math.max(24, Math.floor(W * 0.26)), 56, '#0f172a', Math.max(24, Math.floor(W * 0.26)), 12);
    px(ctx, W - 9 - Math.max(24, Math.floor(W * 0.26)), 58, isNight ? '#fde68a' : '#38bdf8', Math.max(20, Math.floor(W * 0.26) - 4), 8);
    // Deep corner buttress pilasters & wing framing
    for (const bx of [5, 19, 86, W - 91, W - 24, W - 10]) {
      px(ctx, bx, 42, '#cbd5e1', 5, H - 54);
      px(ctx, bx, 42, '#ffffff', 2, H - 54);
      px(ctx, bx - 1, 42, '#e8b931', 7, 2);
    }
    // Grand stepped stone foundation plinth
    px(ctx, 3, H - 17, '#64748b', W - 6, 11);
    px(ctx, 3, H - 17, '#e2e8f0', W - 6, 3);
    px(ctx, 3, H - 9, '#334155', W - 6, 3);

    // Iconic Duel Academy central sapphire glass dome with ribbed steel arcs
    const domeRx = Math.min(82, Math.floor(W * 0.22));
    const domeRy = Math.min(44, Math.floor(H * 0.27));
    fillEllipse(ctx, cx, 46, domeRx + 3, domeRy + 2, '#0f172a');
    fillEllipse(ctx, cx, 46, domeRx, domeRy, '#143884');
    fillEllipse(ctx, cx, 44, Math.round(domeRx * 0.91), Math.round(domeRy * 0.87), '#2563eb');
    fillEllipse(ctx, cx - 10, 36, Math.round(domeRx * 0.56), Math.round(domeRy * 0.52), '#38bdf8');
    fillEllipse(ctx, cx - 18, 30, Math.round(domeRx * 0.28), Math.round(domeRy * 0.24), '#bae6fd');
    for (const rx of [-54, -36, -18, 0, 18, 36, 54]) {
      if (Math.abs(rx) > domeRx - 10) continue;
      px(ctx, cx + rx - 1, 10 + Math.abs(rx) * 0.34, '#1e3a8a', 2, domeRy - 6 - Math.abs(rx) * 0.26);
    }
    // Golden spire finial & cupola lantern
    px(ctx, cx - 9, 6, '#142342', 18, 12);
    px(ctx, cx - 7, 7, '#d9a426', 14, 10);
    px(ctx, cx - 4, 9, '#fef08a', 8, 5);
    px(ctx, cx - 2, 0, '#fef08a', 4, 8);
    px(ctx, cx - 1, 0, '#ffffff', 2, 4);

    // Layered academy roof parapet, sapphire frieze & gold trim + dorm pennants
    px(ctx, 2, 39, '#0f172a', W - 4, 13);
    px(ctx, 4, 41, '#1e3a8a', W - 8, 7);
    px(ctx, 4, 41, '#3b82f6', W - 8, 2);
    px(ctx, 4, 48, '#e8b931', W - 8, 3);
    px(ctx, 6, 52, 'rgba(15,23,42,0.2)', W - 12, 4);
    // Decorative roof wing dormers / banners (Slifer, Ra, Obelisk colors)
    px(ctx, 32, 31, '#0f172a', 12, 10);
    px(ctx, 33, 32, '#c9232c', 10, 8);
    px(ctx, 64, 31, '#0f172a', 12, 10);
    px(ctx, 65, 32, '#eab308', 10, 8);
    px(ctx, W - 76, 31, '#0f172a', 12, 10);
    px(ctx, W - 75, 32, '#eab308', 10, 8);
    px(ctx, W - 44, 31, '#0f172a', 12, 10);
    px(ctx, W - 43, 32, '#2563eb', 10, 8);

    // Dual-tier arched wing windows (upper lecture galleries + lower hall windows)
    for (let wx = 26; wx < W - 36; wx += 22) {
      if (wx > cx - 60 && wx < cx + 44) continue;
      drawGlassWindow(wx, 56, 15, 19, '#334155');
      px(ctx, wx - 1, 54, '#94a3b8', 17, 2);
      px(ctx, wx + 2, 52, '#e8b931', 11, 2);
      if (H >= 132) {
        drawGlassWindow(wx, 82, 15, 22, '#334155');
        px(ctx, wx - 1, 80, '#94a3b8', 17, 2);
      }
      if (H >= 156) {
        drawGlassWindow(wx, 112, 15, 22, '#334155');
        px(ctx, wx - 1, 110, '#94a3b8', 17, 2);
      }
    }

    // Grand central portico & 4 fluted marble columns
    px(ctx, cx - 50, 41, '#0f172a', 100, H - 47);
    px(ctx, cx - 48, 43, '#f8fafc', 96, H - 49);
    px(ctx, cx - 52, 38, '#0f172a', 104, 11);
    px(ctx, cx - 50, 39, '#e2e8f0', 100, 8);
    px(ctx, cx - 50, 39, '#ffffff', 100, 2);
    px(ctx, cx - 50, 47, '#e8b931', 100, 2);
    for (const ox of [-46, -28, 22, 40]) {
      px(ctx, cx + ox - 1, 49, '#1e293b', 8, H - 59);
      px(ctx, cx + ox, 49, '#ffffff', 6, H - 59);
      px(ctx, cx + ox + 2, 49, '#e2e8f0', 2, H - 59);
      px(ctx, cx + ox + 4, 49, '#94a3b8', 2, H - 59);
      px(ctx, cx + ox - 2, 49, '#d9a426', 10, 3);
      px(ctx, cx + ox - 2, H - 13, '#64748b', 10, 4);
    }

    // Academy Clock Face & Tri-Dorm Crest Plaque
    px(ctx, cx - 9, 29, '#0f172a', 18, 15);
    px(ctx, cx - 8, 30, '#e8b931', 16, 13);
    px(ctx, cx - 6, 31, '#f8fafc', 12, 11);
    px(ctx, cx - 1, 33, '#0f172a', 2, 5);
    px(ctx, cx, 36, '#0f172a', 5, 2);

    px(ctx, cx - 19, 53, '#0f172a', 38, 16);
    px(ctx, cx - 17, 55, '#c9232c', 10, 12);
    px(ctx, cx - 6, 55, '#e8b931', 12, 12);
    px(ctx, cx + 7, 55, '#2563eb', 10, 12);
    px(ctx, cx - 17, 55, '#fca5a5', 10, 2);
    px(ctx, cx - 6, 55, '#fef08a', 12, 2);
    px(ctx, cx + 7, 55, '#93c5fd', 10, 2);

    // Flanking portico brass sconces
    for (const lx of [cx - 21, cx + 16]) {
      px(ctx, lx, H - 40, '#0f172a', 5, 9);
      px(ctx, lx + 1, H - 39, isNight ? '#fde047' : '#bae6fd', 3, 6);
    }

    // Stepped marble grand staircase threshold + automatic double glass doors
    px(ctx, cx - 22, H - 14, '#94a3b8', 44, 3);
    px(ctx, cx - 24, H - 11, '#cbd5e1', 48, 3);
    px(ctx, cx - 26, H - 8, '#e2e8f0', 52, 3);
    px(ctx, cx - 16, H - 46, '#0f172a', 32, 34);
    px(ctx, cx - 14, H - 44, '#334155', 28, 32);
    px(ctx, cx - 12, H - 42, isNight ? '#fbbf24' : '#38bdf8', 11, 29);
    px(ctx, cx + 1, H - 42, isNight ? '#fbbf24' : '#38bdf8', 11, 29);
    px(ctx, cx - 11, H - 41, isNight ? '#fffbeb' : '#e0f2fe', 3, 24);
    px(ctx, cx + 2, H - 41, isNight ? '#fffbeb' : '#e0f2fe', 3, 24);
    px(ctx, cx - 14, H - 45, '#e8b931', 28, 2);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 42, W - 10, H - 48);
  } else if (kind === 'slifer_dorm') {
    // Show-accurate Slifer Red Dorm: 2-story pale-yellow/tan lodge, burnt-orange metal roof,
    // external left staircase, full-width 2F walkway/railing on posts, 4+4 olive doors w/ plaques, right annex wing
    px(ctx, 2, H - 7, 'rgba(10,16,32,0.34)', W - 4, 9);

    // Ground concrete sidewalk apron along full front
    px(ctx, 4, H - 11, '#64748b', W - 8, 7);
    px(ctx, 5, H - 10, '#cbd5e1', W - 10, 5);
    px(ctx, 5, H - 10, '#f1f5f9', W - 10, 2);

    // Right lower annex wing (slightly recessed behind right edge of main roof)
    const annexX = W - 58;
    const annexW = 50;
    px(ctx, annexX, 46, '#1e293b', annexW, H - 55);
    px(ctx, annexX + 1, 47, '#d8ca6c', annexW - 2, H - 57);
    px(ctx, annexX + 1, 47, '#ebd97c', annexW - 2, 10);
    // Annex lower pitched burnt-orange corrugated roof
    for (let ry = 0; ry < 14; ry++) {
      const inset = Math.max(0, Math.floor((12 - ry) * 0.6));
      const rc = ry < 2 ? '#703417' : ry % 3 === 0 ? '#8c421e' : '#a85124';
      px(ctx, annexX - 2, 34 + ry, '#1e1b18', annexW + 4 - inset, 1);
      px(ctx, annexX - 1, 35 + ry, rc, annexW + 2 - inset, 1);
    }
    px(ctx, annexX - 2, 47, '#f8fafc', annexW + 4, 3);
    // Annex double-pane aluminum sliding window
    const winX = annexX + 10;
    const winY = H - 36;
    px(ctx, winX - 1, winY - 1, '#1e293b', 32, 20);
    px(ctx, winX, winY, '#64748b', 30, 18);
    px(ctx, winX + 2, winY + 2, isNight ? '#fde68a' : '#7dd3fc', 12, 14);
    px(ctx, winX + 16, winY + 2, isNight ? '#fbbf24' : '#38bdf8', 12, 14);
    px(ctx, winX + 3, winY + 3, isNight ? '#fffbeb' : '#e0f2fe', 4, 10);

    // Main 2-story warm tan/yellow stucco lodge block
    const mainX = 36;
    const mainW = annexX - mainX + 2;
    px(ctx, mainX, 34, '#1e293b', mainW, H - 43);
    // Upper floor warm yellow stucco
    px(ctx, mainX + 2, 35, '#e2d478', mainW - 4, 44);
    // Lower floor slightly shadowed tan under 2F balcony overhang
    px(ctx, mainX + 2, 79, '#cbb85c', mainW - 4, H - 89);
    px(ctx, mainX + 2, 79, '#9e8d3e', mainW - 4, 6);

    // Corrugated burnt-orange/rust metal main roof + white eaves fascia
    for (let ry = 0; ry < 28; ry++) {
      const inset = Math.max(0, Math.floor((26 - ry) * 0.48));
      const rx = mainX - 6 + inset;
      const rw = mainW + 12 - inset * 2;
      const rowCol = ry < 2 ? '#6e3214' : ry < 7 ? '#8c411c' : '#a85226';
      px(ctx, rx - 1, 7 + ry, '#1e1b18', rw + 2, 1);
      px(ctx, rx, 7 + ry, rowCol, rw, 1);
    }
    // Vertical corrugated standing ribs across orange roof
    for (let sx = mainX + 6; sx < mainX + mainW - 4; sx += 10) {
      px(ctx, sx, 11, '#783615', 2, 23);
      px(ctx, sx + 2, 12, '#bd6432', 1, 22);
    }
    px(ctx, mainX - 6, 34, '#1e1b18', mainW + 12, 4);
    px(ctx, mainX - 5, 35, '#f8fafc', mainW + 10, 2);

    // 4 Upper Doors + 4 Lower Olive-Brown Doors with room number plaques
    const doorStep = Math.floor((mainW - 24) / 4);
    const doorXs = [0, 1, 2, 3].map((i) => mainX + 12 + i * doorStep);
    for (let i = 0; i < 4; i++) {
      const dx = doorXs[i];
      // Upper floor door
      px(ctx, dx - 1, 43, '#2e2912', 16, 31);
      px(ctx, dx, 44, '#7d7236', 14, 30);
      px(ctx, dx + 2, 46, '#998b48', 10, 26);
      px(ctx, dx + 4, 50, '#f8fafc', 5, 4);
      px(ctx, dx + 11, 59, '#e2e8f0', 2, 2);
      // Small room number plaque next to upper door
      px(ctx, dx + 17, 45, '#475569', 7, 5);
      px(ctx, dx + 18, 47, '#e2e8f0', 4, 1);

      // Lower floor door (door #2 aligns cleanly with overworld warp entrance!)
      const ldy = H - 40;
      px(ctx, dx - 1, ldy, '#2e2912', 16, 30);
      px(ctx, dx, ldy + 1, '#70652e', 14, 29);
      px(ctx, dx + 2, ldy + 3, '#8c7e40', 10, 25);
      px(ctx, dx + 4, ldy + 7, '#f8fafc', 5, 4);
      px(ctx, dx + 11, ldy + 16, '#e2e8f0', 2, 2);
      // Lower room number plaque
      px(ctx, dx + 17, ldy + 2, '#475569', 7, 5);
      px(ctx, dx + 18, ldy + 4, '#e2e8f0', 4, 1);
      if (i === 2) {
        // Subtle crimson Slifer welcome mat on the main entrance door
        px(ctx, dx - 1, H - 11, '#b91c1c', 16, 3);
      }
    }

    // 2F Walkway Deck + Vertical Railing + 6 Slender Support Columns down to ground apron
    const balcX = mainX - 2;
    const balcW = mainW + 6;
    const balcY = 74;
    px(ctx, balcX, balcY, '#334155', balcW, 6);
    px(ctx, balcX + 1, balcY + 1, '#94a3b8', balcW - 2, 2);
    // Railing top & vertical balusters
    px(ctx, balcX, balcY - 12, '#3d351a', balcW, 3);
    px(ctx, balcX, balcY - 11, '#786936', balcW, 1);
    for (let rx = balcX + 2; rx < balcX + balcW - 2; rx += 6) {
      px(ctx, rx, balcY - 10, '#4a4020', 2, 10);
    }
    // Slender support posts descending to concrete apron
    for (let p = 0; p < 6; p++) {
      const pxPos = balcX + 4 + Math.round((p * (balcW - 10)) / 5);
      px(ctx, pxPos, balcY + 5, '#27272a', 4, H - 14 - balcY);
      px(ctx, pxPos + 1, balcY + 5, '#71717a', 1, H - 14 - balcY);
    }

    // External Left Staircase rising from concrete apron (x=6, H-9) up to 2F balcony (balcX, balcY)
    const stairSteps = 10;
    for (let s = 0; s < stairSteps; s++) {
      const t = s / (stairSteps - 1);
      const sx = Math.round(8 + t * (balcX - 14));
      const sy = Math.round(H - 12 - t * (H - 12 - balcY));
      // Step tread
      px(ctx, sx, sy, '#18181b', 12, 4);
      px(ctx, sx + 1, sy + 1, '#71717a', 10, 2);
      // Handrail post & angled top rail
      px(ctx, sx + 1, sy - 11, '#27272a', 2, 11);
      px(ctx, sx, sy - 12, '#52525b', 5, 2);
    }
    // Side stair stringer beam
    for (let k = 0; k < 28; k++) {
      const t = k / 27;
      const sx = Math.round(8 + t * (balcX - 8));
      const sy = Math.round(H - 9 - t * (H - 9 - balcY));
      px(ctx, sx, sy, '#27272a', 3, 3);
    }
  } else if (kind === 'ra_dorm') {
    // Show-accurate Ra Yellow Dorm: 2-wing green & cream villa on raised white-stone terrace,
    // left study wing with 4 square windows + terraced hedge garden + path lamps,
    // right taller gabled hall with monumental stepped cathedral grid window above flat white portico porch
    px(ctx, 2, H - 7, 'rgba(10,16,32,0.32)', W - 4, 9);

    // Split geometry: Left Wing (~58% width) & Right Perpendicular Gabled Hall (~42% width)
    const splitX = Math.floor(W * 0.56);
    const rightX = splitX - 4;
    const rightW = W - rightX - 10;
    const rightCx = rightX + Math.floor(rightW / 2);

    // === LEFT WING (Academic Study Wing + Raised White Stone Terrace) ===
    // Left gable roof silhouette & pale cream wall
    for (let ry = 0; ry < 22; ry++) {
      const inset = Math.max(0, Math.floor((20 - ry) * 0.45));
      const col = ry < 2 ? '#123320' : ry % 4 === 0 ? '#1b472d' : '#26613e';
      px(ctx, 14 + inset, 28 + ry, '#0f2417', splitX - 10 - inset, 1);
      px(ctx, 15 + inset, 29 + ry, col, splitX - 12 - inset, 1);
    }
    px(ctx, 14, 49, '#0f2417', splitX - 10, 3);
    // Left gable end side wall + arched window
    px(ctx, 14, 51, '#1e293b', 18, H - 80);
    px(ctx, 15, 52, '#c8d68f', 16, H - 82);
    px(ctx, 18, 56, '#334155', 10, 18);
    px(ctx, 19, 57, isNight ? '#fde68a' : '#7dd3fc', 8, 16);

    // Left main cream/sage upper facade + 4 square framed windows
    px(ctx, 31, 51, '#1e293b', splitX - 27, 42);
    px(ctx, 32, 52, '#dde6ab', splitX - 29, 36);
    px(ctx, 32, 84, '#b8c77e', splitX - 29, 6);
    const numLeftWins = 4;
    const winSpan = splitX - 42;
    for (let i = 0; i < numLeftWins; i++) {
      const wx = 38 + Math.round((i * winSpan) / numLeftWins);
      drawGlassWindow(wx, 60, 16, 15, '#334155');
    }

    // Raised White Stone Terrace Wall + Left Angled Staircase + Hedge Planters + Terrace Lamps
    const terY = 91;
    px(ctx, 28, terY, '#1e293b', splitX - 24, H - terY - 6);
    px(ctx, 29, terY + 1, '#f8fafc', splitX - 26, 4);
    px(ctx, 29, terY + 5, '#cbd5e1', splitX - 26, H - terY - 12);
    // Manicured lush green hedge bed built inside the white stone terrace wall
    px(ctx, 32, terY + 6, '#14381d', splitX - 36, 18);
    px(ctx, 34, terY + 7, '#225e31', splitX - 40, 15);
    px(ctx, 36, terY + 8, '#3b8c49', splitX - 44, 9);
    for (let hx = 38; hx < splitX - 18; hx += 11) {
      fillEllipse(ctx, hx + 4, terY + 13, 6, 5, '#4fad5c');
      px(ctx, hx + 2, terY + 10, '#80d47e', 3, 2);
    }
    // White terrace retaining plinth strip below hedge
    px(ctx, 30, H - 15, '#e2e8f0', splitX - 30, 8);
    px(ctx, 30, H - 9, '#94a3b8', splitX - 30, 2);
    // Left angled white concrete staircase descending down-left from terrace
    for (let s = 0; s < 14; s++) {
      const sx = 6 + s * 2;
      const sy = H - 8 - Math.round((s / 13) * (H - 8 - terY));
      px(ctx, sx, sy, '#1e293b', 10, H - 6 - sy);
      px(ctx, sx + 1, sy + 1, '#f8fafc', 8, 3);
      px(ctx, sx + 1, sy + 4, '#cbd5e1', 8, H - 10 - sy);
    }
    // Path bollard lamps along upper terrace rail
    for (let i = 0; i < 3; i++) {
      const lx = 44 + i * 34;
      px(ctx, lx, terY - 9, '#1e293b', 2, 10);
      px(ctx, lx - 1, terY - 11, isNight ? '#fef08a' : '#e0f2fe', 4, 3);
    }

    // === RIGHT PERPENDICULAR GABLED HALL (Cathedral Window + White Stone Portico Porch) ===
    // Small right-side wing eaves sticking past gable
    px(ctx, W - 26, 48, '#163b26', 20, 16);
    px(ctx, W - 26, 62, '#dde6ab', 18, H - 70);
    drawGlassWindow(W - 22, 68, 11, 12, '#334155');

    // Gable wall body
    px(ctx, rightX, 42, '#1e293b', rightW, H - 48);
    px(ctx, rightX + 2, 43, '#dde6ab', rightW - 4, H - 51);
    // Steep dark forest-green triangular gable roof
    const gableH = 38;
    for (let r = 0; r < gableH; r++) {
      const halfW = Math.max(4, Math.floor((r / (gableH - 1)) * (rightW / 2 + 6)));
      px(ctx, rightCx - halfW - 1, 6 + r, '#0f2417', halfW * 2 + 2, 2);
      px(ctx, rightCx - halfW, 7 + r, r < 4 ? '#153823' : '#1f5234', halfW * 2, 2);
      if (r >= 6) {
        const innerW = Math.max(2, halfW - 6);
        px(ctx, rightCx - innerW, 11 + r, '#dde6ab', innerW * 2, 2);
      }
    }

    // Monumental Stepped Arched Cathedral Grid Window (signature anime Ra Dorm feature!)
    const cwY = 27;
    // Tall central bay
    px(ctx, rightCx - 12, cwY, '#1e293b', 24, 52);
    px(ctx, rightCx - 10, cwY + 2, isNight ? '#fbbf24' : '#334155', 20, 48);
    // Lower side stepped bays
    px(ctx, rightCx - 24, cwY + 14, '#1e293b', 12, 38);
    px(ctx, rightCx - 22, cwY + 16, isNight ? '#f59e0b' : '#475569', 10, 34);
    px(ctx, rightCx + 12, cwY + 14, '#1e293b', 12, 38);
    px(ctx, rightCx + 12, cwY + 16, isNight ? '#f59e0b' : '#475569', 10, 34);
    // Reflective blue/amber cathedral grid panes
    for (let gx = rightCx - 20; gx <= rightCx + 16; gx += 6) {
      const topY = Math.abs(gx - rightCx) < 12 ? cwY + 4 : cwY + 17;
      for (let gy = topY; gy < 73; gy += 8) {
        px(ctx, gx, gy, isNight ? '#fde68a' : '#7dd3fc', 4, 6);
      }
    }

    // Protruding Flat White Stone Portico Porch + Dark Glass Entrance
    const porchX = rightX + 10;
    const porchW = rightW - 18;
    const porchY = 78;
    px(ctx, porchX - 2, porchY, '#1e293b', porchW + 4, H - porchY - 6);
    // Flat white concrete roof parapet slab
    px(ctx, porchX - 2, porchY, '#f8fafc', porchW + 4, 10);
    px(ctx, porchX - 2, porchY + 10, '#cbd5e1', porchW + 4, 3);
    // Left portico bollard lamp & Ra Sun crest accent
    px(ctx, porchX + 2, porchY - 7, '#1e293b', 2, 7);
    px(ctx, porchX + 1, porchY - 9, isNight ? '#fef08a' : '#e0f2fe', 4, 3);
    px(ctx, rightCx - 6, porchY + 3, '#eab308', 12, 4);
    // Portico pillars & wide recessed dark-glass entrance
    px(ctx, porchX, porchY + 13, '#e2e8f0', porchW, H - porchY - 19);
    px(ctx, porchX + 6, porchY + 14, '#1e293b', porchW - 12, H - porchY - 21);
    px(ctx, porchX + 8, porchY + 16, isNight ? '#fbbf24' : '#334155', porchW - 16, H - porchY - 23);
    px(ctx, porchX + 11, porchY + 18, isNight ? '#fde68a' : '#38bdf8', 14, H - porchY - 27);
    px(ctx, rightCx + 4, porchY + 18, isNight ? '#fde68a' : '#38bdf8', 14, H - porchY - 27);
    // Steps descending from center-left of portico to ground
    for (let st = 0; st < 4; st++) {
      px(ctx, rightX - 4 + st * 2, H - 14 + st * 2, '#cbd5e1', 12, 2);
    }
  } else if (kind === 'obelisk_dorm') {
    // Obelisk Marble Chateau matching the anime French Renaissance castle
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 9, 'rgba(10,16,32,0.36)', W - 4, 11);
    px(ctx, 18, 36, '#0f172a', W - 36, H - 42);
    px(ctx, 20, 38, '#f8fafc', W - 40, H - 45);
    px(ctx, 18, H - 12, '#475569', W - 36, 6);
    px(ctx, 20, H - 12, '#cbd5e1', W - 40, 2);
    for (const tx of [6, W - 32]) {
      px(ctx, tx, 28, '#0f172a', 26, H - 34);
      px(ctx, tx + 2, 30, '#f8fafc', 22, H - 37);
      px(ctx, tx + 2, 30, '#ffffff', 7, H - 37);
      px(ctx, tx + 16, 30, '#cbd5e1', 8, H - 37);
      for (let ry = 0; ry < 22; ry++) {
        const rw = Math.max(4, Math.floor((ry / 21) * 28));
        px(ctx, tx + 13 - Math.floor(rw / 2) - 1, 8 + ry, '#0f172a', rw + 2, 1);
        px(ctx, tx + 13 - Math.floor(rw / 2), 9 + ry, ry < 3 ? '#1e3a8a' : '#2563eb', rw, 1);
        if (rw > 8) px(ctx, tx + 13 - Math.floor(rw / 2) + 2, 9 + ry, '#60a5fa', 3, 1);
      }
      px(ctx, tx + 11, 1, '#0f172a', 4, 8);
      px(ctx, tx + 12, 1, '#e8b931', 2, 7);
    }
    px(ctx, 32, 23, '#0f172a', W - 64, 17);
    px(ctx, 33, 24, '#1d4ed8', W - 66, 14);
    px(ctx, 33, 24, '#60a5fa', W - 66, 2);
    px(ctx, 32, 38, '#e8b931', W - 64, 2);
    drawGlassWindow(36, 46, 14, 16, '#334155');
    drawGlassWindow(W - 50, 46, 14, 16, '#334155');
    px(ctx, cx - 13, H - 31, '#0f172a', 26, 25);
    px(ctx, cx - 11, H - 29, '#1e3a8a', 22, 23);
    px(ctx, cx - 8, H - 26, isNight ? '#fde68a' : '#93c5fd', 16, 12);
    px(ctx, cx - 12, H - 32, '#e8b931', 24, 2);
  } else if (kind === 'card_shop') {
    px(ctx, 4, H - 9, 'rgba(10,16,32,0.34)', W - 5, 11);
    px(ctx, 6, 28, '#f5ead6', W - 12, H - 34);
    px(ctx, 6, H - 12, '#64748b', W - 12, 6);
    px(ctx, 3, 8, '#111827', W - 6, 23);
    px(ctx, 5, 10, '#7c2d12', W - 10, 19);
    px(ctx, 7, 12, '#c2410c', W - 14, 14);
    px(ctx, 7, 12, '#fb923c', W - 14, 2);
    const cx = Math.floor(W / 2);
    px(ctx, cx - 25, 12, '#111827', 50, 14);
    px(ctx, cx - 24, 13, '#fef3c7', 48, 12);
    px(ctx, cx - 18, 15, '#b45309', 7, 8);
    px(ctx, cx - 9, 15, '#2563eb', 7, 8);
    px(ctx, cx + 1, 15, '#dc2626', 7, 8);
    px(ctx, cx + 10, 15, '#059669', 7, 8);
    px(ctx, cx - 17, 16, '#fde68a', 5, 4);
    px(ctx, cx - 8, 16, '#bae6fd', 5, 4);
    px(ctx, cx + 2, 16, '#fecaca', 5, 4);
    px(ctx, cx + 11, 16, '#a7f3d0', 5, 4);
    px(ctx, 6, 42, 'rgba(15,23,42,0.22)', W - 12, 4);
    for (let ax = 6; ax < W - 6; ax += 8) {
      const stripe = ((ax - 6) / 8) % 2 === 0;
      px(ctx, ax, 30, stripe ? '#dc2626' : '#f8fafc', 8, 10);
      px(ctx, ax, 40, stripe ? '#991b1b' : '#cbd5e1', 8, 3);
    }
    drawGlassWindow(14, 48, 28, 20, '#1e293b');
    if (!isNight) {
      px(ctx, 18, 53, '#facc15', 5, 8);
      px(ctx, 25, 53, '#f43f5e', 5, 8);
      px(ctx, 32, 53, '#38bdf8', 5, 8);
    }
    px(ctx, W - 35, H - 30, '#111827', 22, 24);
    px(ctx, W - 33, H - 28, isNight ? '#fbbf24' : '#38bdf8', 18, 20);
    px(ctx, W - 31, H - 26, isNight ? '#fffbeb' : '#e0f2fe', 5, 16);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 28, W - 12, H - 34);
  } else if (kind === 'cafeteria') {
    // Dedicated Duel Academy Dining Hall — glazed skylight roof, warm cream/brick facade, Golden Eggwich marquee & glowing dining windows
    px(ctx, 4, H - 9, 'rgba(10,16,32,0.34)', W - 5, 11);
    px(ctx, 6, 26, '#fdf6e7', W - 12, H - 32);
    // Warm terracotta brick lower wainscoting
    px(ctx, 6, H - 24, '#b45309', W - 12, 12);
    for (let bx = 8; bx < W - 12; bx += 12) {
      px(ctx, bx, H - 20, '#92400e', 10, 1);
      px(ctx, bx + 4, H - 16, '#92400e', 10, 1);
    }
    px(ctx, 6, H - 12, '#64748b', W - 12, 6);

    // Conservatory glass skylight roof over dining hall
    px(ctx, 14, 2, '#0f172a', W - 28, 12);
    px(ctx, 16, 4, '#38bdf8', W - 32, 8);
    px(ctx, 18, 5, '#e0f2fe', W - 36, 3);
    for (let sx = 24; sx < W - 26; sx += 14) {
      px(ctx, sx, 4, '#1e3a8a', 2, 8);
    }

    // Dining Hall marquee roof & Golden Eggwich sign
    px(ctx, 3, 12, '#111827', W - 6, 17);
    px(ctx, 5, 14, '#78350f', W - 10, 13);
    px(ctx, 7, 15, '#d97706', W - 14, 10);
    px(ctx, 7, 15, '#fbbf24', W - 14, 2);
    const cx = Math.floor(W / 2);
    px(ctx, cx - 28, 13, '#111827', 56, 14);
    px(ctx, cx - 26, 14, '#fef3c7', 52, 12);
    // Golden Eggwich sandwich pixel icon on marquee
    px(ctx, cx - 14, 16, '#eab308', 28, 8);
    px(ctx, cx - 11, 18, '#22c55e', 22, 2);
    px(ctx, cx - 11, 20, '#ef4444', 22, 1);
    px(ctx, cx - 9, 21, '#fef08a', 18, 2);

    // Striped dining patio awning
    px(ctx, 6, 39, 'rgba(15,23,42,0.22)', W - 12, 4);
    for (let ax = 6; ax < W - 6; ax += 8) {
      const stripe = ((ax - 6) / 8) % 2 === 0;
      px(ctx, ax, 28, stripe ? '#ea580c' : '#fefce8', 8, 9);
      px(ctx, ax, 37, stripe ? '#c2410c' : '#cbd5e1', 8, 3);
    }

    // Wide mullioned dining windows showing warm golden interior glow
    drawGlassWindow(14, 46, 34, 20, '#451a03');
    px(ctx, 18, 52, '#fbbf24', 26, 11);
    px(ctx, 21, 55, '#fef3c7', 6, 5);
    px(ctx, 32, 55, '#fef3c7', 6, 5);
    drawGlassWindow(W - 48, 46, 34, 20, '#451a03');
    px(ctx, W - 44, 52, '#fbbf24', 26, 11);
    px(ctx, W - 41, 55, '#fef3c7', 6, 5);
    px(ctx, W - 30, 55, '#fef3c7', 6, 5);

    // Centered double café glass entrance
    px(ctx, cx - 14, H - 31, '#111827', 28, 25);
    px(ctx, cx - 12, H - 29, isNight ? '#fbbf24' : '#7dd3fc', 11, 22);
    px(ctx, cx + 1, H - 29, isNight ? '#fbbf24' : '#7dd3fc', 11, 22);
    px(ctx, cx - 10, H - 27, '#fffbeb', 3, 16);
    px(ctx, cx + 3, H - 27, '#fffbeb', 3, 16);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 26, W - 12, H - 32);
  } else if (kind === 'ferry_boat') {
    const bob = af === 1 || af === 2 ? 1 : 0;
    // Animated foam wake ripples around hull
    px(ctx, 4, H - 14 + bob, '#ffffff', W - 8, 3);
    px(ctx, 10, H - 11 + bob, '#b2ebf2', W - 20, 3);
    // Tapered sleek hull with outline
    for (let y = 0; y < 23; y++) {
      const ins = Math.floor(y * 0.55);
      const col = y < 2 ? '#cbd5e1' : y < 7 ? '#f8fafc' : y < 11 ? '#1d4ed8' : y < 13 ? '#e8b931' : '#1e293b';
      px(ctx, 3 + ins, 23 + y + bob, '#0f172a', W - 6 - ins * 2, 1);
      px(ctx, 5 + ins, 23 + y + bob, col, W - 10 - ins * 2, 1);
    }
    // Upper passenger deck cabin
    px(ctx, 22, 9 + bob, '#0f172a', W - 44, 16);
    px(ctx, 24, 11 + bob, '#f1f5f9', W - 48, 13);
    px(ctx, 26, 5 + bob, '#0f172a', W - 52, 7);
    px(ctx, 28, 7 + bob, '#2563eb', W - 56, 4);
    px(ctx, 28, 7 + bob, '#60a5fa', W - 56, 1);
    // Cabin portholes (glow warm amber at night!)
    for (let wx = 32; wx < W - 38; wx += 14) {
      px(ctx, wx, 14 + bob, '#0f172a', 10, 7);
      px(ctx, wx + 1, 15 + bob, isNight ? '#fde68a' : '#38bdf8', 8, 5);
      px(ctx, wx + 2, 15 + bob, isNight ? '#fffbeb' : '#e0f2fe', 3, 2);
    }
    // Smokestack with KaibaCorp-inspired stripes
    px(ctx, W / 2 - 7, 0 + bob, '#0f172a', 14, 8);
    px(ctx, W / 2 - 5, 1 + bob, '#e2e8f0', 10, 6);
    px(ctx, W / 2 - 5, 3 + bob, '#dc2626', 10, 2);
  } else if (kind === 'fountain') {
    const cx = Math.floor(W / 2);
    const cy = Math.floor(H / 2) + 4;
    fillEllipse(ctx, cx, cy + 5, 32, 20, 'rgba(10,18,32,0.28)');
    fillEllipse(ctx, cx, cy, 31, 19, '#1e293b');
    fillEllipse(ctx, cx, cy, 29, 17, '#94a3b8');
    fillEllipse(ctx, cx, cy - 2, 27, 15, '#e2e8f0');
    fillEllipse(ctx, cx, cy - 1, 22, 12, '#0369a1');
    fillEllipse(ctx, cx, cy - 1, 20, 10, '#38bdf8');
    // Concentric animated ripples
    const r = 6 + af * 3;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1, r, r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Tiered marble pedestal
    px(ctx, cx - 6, cy - 20, '#1e293b', 12, 20);
    px(ctx, cx - 5, cy - 19, '#cbd5e1', 10, 18);
    px(ctx, cx - 3, cy - 19, '#ffffff', 4, 16);
    fillEllipse(ctx, cx, cy - 14, 11, 5, '#1e293b');
    fillEllipse(ctx, cx, cy - 14, 10, 4, '#e2e8f0');
    fillEllipse(ctx, cx, cy - 15, 8, 3, '#7dd3fc');
    // Animated arcing water jets & sparkle droplets
    const jetH = 9 + (af % 2) * 3;
    px(ctx, cx - 1, cy - 19 - jetH, '#ffffff', 3, jetH);
    px(ctx, cx - 7 - (af % 2), cy - 17, '#e0f2fe', 2, 13);
    px(ctx, cx + 6 + (af % 2), cy - 17, '#e0f2fe', 2, 13);
    px(ctx, cx - 9, cy - 4 + (af % 2), '#ffffff', 3, 2);
    px(ctx, cx + 7, cy - 4 + ((af + 1) % 2), '#ffffff', 3, 2);
  } else if (kind === 'exam_gate') {
    px(ctx, 3, 9, '#111827', 20, H - 10);
    px(ctx, 5, 11, '#cbd5e1', 16, H - 13);
    px(ctx, 5, 11, '#ffffff', 5, H - 13);
    px(ctx, W - 23, 9, '#111827', 20, H - 10);
    px(ctx, W - 21, 11, '#cbd5e1', 16, H - 13);
    px(ctx, W - 21, 11, '#ffffff', 5, H - 13);
    px(ctx, 2, 5, '#111827', 22, 7);
    px(ctx, 3, 6, '#e8b931', 20, 5);
    px(ctx, W - 24, 5, '#111827', 22, 7);
    px(ctx, W - 23, 6, '#e8b931', 20, 5);
    // Overhead blue-steel cross-arch with dorm crest gems
    px(ctx, 15, 3, '#111827', W - 30, 16);
    px(ctx, 17, 5, '#1e3a8a', W - 34, 12);
    px(ctx, 19, 6, '#2563eb', W - 38, 9);
    px(ctx, 19, 15, '#e8b931', W - 38, 2);
    px(ctx, W / 2 - 15, 8, '#ef4444', 7, 6);
    px(ctx, W / 2 - 4, 8, '#facc15', 7, 6);
    px(ctx, W / 2 + 7, 8, '#60a5fa', 7, 6);
  } else if (kind === 'obelisk_dorm_boys') {
    // Show-accurate Obelisk Blue Boys' French Renaissance Chateau:
    // White-limestone palace with side colonnade wings, twin large cylindrical corner towers
    // with steep cobalt-blue conical roofs + multi-tiered lantern spires, central clock tower & double portal
    const roof = '#1d4ed8';
    const roofDark = '#1e3a8a';
    const roofHi = '#60a5fa';
    const wall = '#f8fafc';
    const wallShade = '#cbd5e1';
    const accent = '#e8b931';
    const cx = Math.floor(W / 2);

    px(ctx, 2, H - 8, 'rgba(10,16,32,0.36)', W - 4, 10);

    // Subtle flanking low colonnade wings + domed corner pavilions (far left & far right)
    for (const sideX of [4, W - 30]) {
      px(ctx, sideX, 74, '#0f172a', 26, H - 82);
      px(ctx, sideX + 1, 76, wall, 24, H - 85);
      px(ctx, sideX, 66, roofDark, 26, 9);
      px(ctx, sideX + 2, 67, roof, 22, 6);
      fillEllipse(ctx, sideX + 13, 64, 9, 6, roofDark);
      fillEllipse(ctx, sideX + 13, 63, 7, 5, roof);
      for (let ax = sideX + 4; ax < sideX + 20; ax += 6) {
        px(ctx, ax, 84, '#334155', 4, 14);
        px(ctx, ax + 1, 86, isNight ? '#fde68a' : '#7dd3fc', 2, 10);
        px(ctx, ax, 108, '#1e293b', 4, H - 118);
      }
    }

    // Main central recessed 3-story French chateau facade
    const centerLeft = 64;
    const centerRight = W - 64;
    const centerW = centerRight - centerLeft;
    px(ctx, centerLeft, 54, '#0f172a', centerW, H - 62);
    px(ctx, centerLeft + 2, 56, wall, centerW - 4, H - 65);
    for (const cy of [82, 110, H - 14]) {
      px(ctx, centerLeft + 2, cy, wallShade, centerW - 4, 2);
    }

    // Steep cobalt mansard roof behind center + flanking white chimneys
    px(ctx, centerLeft + 10, 32, '#0f172a', 8, 22);
    px(ctx, centerLeft + 11, 33, '#e2e8f0', 6, 20);
    px(ctx, centerRight - 18, 32, '#0f172a', 8, 22);
    px(ctx, centerRight - 17, 33, '#e2e8f0', 6, 20);
    px(ctx, centerLeft, 44, '#0f172a', centerW, 20);
    px(ctx, centerLeft + 2, 46, roofDark, centerW - 4, 16);
    px(ctx, centerLeft + 2, 48, roof, centerW - 4, 11);
    px(ctx, centerLeft + 2, 48, roofHi, centerW - 4, 2);

    // Tall center dormer / clock pavilion rising to tall needle spire
    px(ctx, cx - 14, 28, '#0f172a', 28, 36);
    px(ctx, cx - 12, 30, wall, 24, 34);
    for (let ry = 0; ry < 22; ry++) {
      const rw = Math.max(4, Math.floor((ry / 21) * 26));
      px(ctx, cx - Math.floor(rw / 2) - 1, 8 + ry, '#0f172a', rw + 2, 1);
      px(ctx, cx - Math.floor(rw / 2), 9 + ry, ry < 5 ? roofDark : roof, rw, 1);
    }
    px(ctx, cx - 1, 0, accent, 2, 9);
    px(ctx, cx - 6, 36, '#0f172a', 12, 14);
    px(ctx, cx - 4, 38, isNight ? '#fde68a' : '#1e293b', 8, 10);
    px(ctx, cx - 2, 40, accent, 4, 4);

    // Multi-story arched grid windows across center wing
    const wingXs = [centerLeft + 10, centerLeft + 27, centerRight - 37, centerRight - 20];
    for (const wx of wingXs) {
      for (const wy of [66, 90, 116]) {
        if (wy + 16 > H - 14) continue;
        px(ctx, wx - 1, wy - 1, '#0f172a', 12, 16);
        px(ctx, wx, wy, '#334155', 10, 14);
        px(ctx, wx + 1, wy + 1, isNight ? '#fde68a' : '#60a5fa', 8, 12);
        px(ctx, wx + 4, wy + 1, '#334155', 1, 12);
        px(ctx, wx + 1, wy + 7, '#334155', 8, 1);
      }
    }

    // Grand double portal entrance with pale-gold terrace landing
    px(ctx, cx - 16, H - 12, '#e2e8f0', 32, 6);
    px(ctx, cx - 14, H - 10, '#fef08a', 28, 3);
    px(ctx, cx - 15, H - 38, '#0f172a', 30, 30);
    px(ctx, cx - 13, H - 36, wallShade, 26, 28);
    px(ctx, cx - 10, H - 33, '#1e3a8a', 20, 25);
    px(ctx, cx - 8, H - 31, isNight ? '#fde68a' : '#93c5fd', 7, 19);
    px(ctx, cx + 1, H - 31, isNight ? '#fde68a' : '#93c5fd', 7, 19);
    px(ctx, cx - 12, H - 39, accent, 24, 3);

    // Twin cylindrical corner turrets
    const turretW = 48;
    const turretXs = [24, W - 24 - turretW];
    for (const tx of turretXs) {
      const tcx = tx + Math.floor(turretW / 2);
      px(ctx, tx, 56, '#0f172a', turretW, H - 62);
      px(ctx, tx + 2, 58, wall, turretW - 4, H - 66);
      px(ctx, tx + 2, 58, '#ffffff', 12, H - 66);
      px(ctx, tx + turretW - 14, 58, wallShade, 12, H - 66);
      for (const bandY of [82, 110, H - 14]) {
        px(ctx, tx + 1, bandY, '#64748b', turretW - 2, 3);
        px(ctx, tx + 2, bandY, '#ffffff', turretW - 4, 1);
      }
      for (const colOff of [7, 19, 31]) {
        for (const rowY of [65, 89, 117]) {
          if (rowY + 14 > H - 14) continue;
          px(ctx, tx + colOff, rowY, '#1e293b', 9, 13);
          px(ctx, tx + colOff + 1, rowY + 1, isNight ? '#fbbf24' : '#38bdf8', 7, 11);
          px(ctx, tx + colOff + 4, rowY + 1, '#334155', 1, 11);
        }
      }
      for (let ry = 0; ry < 38; ry++) {
        const rw = Math.max(8, Math.floor((ry / 37) * (turretW + 8)));
        const lx = tcx - Math.floor(rw / 2);
        px(ctx, lx - 1, 20 + ry, '#0f172a', rw + 2, 1);
        px(ctx, lx, 21 + ry, roof, rw, 1);
        if (rw > 12) {
          px(ctx, lx + 3, 21 + ry, roofHi, Math.max(3, Math.floor(rw * 0.25)), 1);
          px(ctx, lx + rw - Math.max(4, Math.floor(rw * 0.28)), 21 + ry, roofDark, Math.max(3, Math.floor(rw * 0.26)), 1);
        }
      }
      px(ctx, tcx - 7, 40, '#0f172a', 14, 16);
      px(ctx, tcx - 5, 42, wall, 10, 14);
      px(ctx, tcx - 3, 44, isNight ? '#fde68a' : '#334155', 6, 9);
      px(ctx, tcx - 6, 10, '#0f172a', 12, 12);
      px(ctx, tcx - 5, 11, wall, 10, 10);
      px(ctx, tcx - 3, 12, '#334155', 2, 7);
      px(ctx, tcx + 1, 12, '#334155', 2, 7);
      px(ctx, tcx - 4, 4, roofDark, 8, 7);
      px(ctx, tcx - 1, 0, accent, 2, 6);
    }

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(centerLeft, 56, centerW, H - 64);
  } else if (kind === 'obelisk_dorm_girls') {
    // Distinct GX Obelisk Blue Girls' Rose Villa & Conservatory Manor:
    // Ivory-white seaside mansion with sweeping cerulean hipped-and-gabled roof,
    // colonnaded full-width 2F veranda balustrade, left glass Tea Conservatory rotunda,
    // and twin crimson rose-entwined arches framing the grand sapphire portico doors!
    const cx = Math.floor(W / 2);
    const roof = '#0284c7';
    const roofDark = '#1e3a8a';
    const roofHi = '#7dd3fc';
    const wall = '#fffdf7';
    const wallShade = '#e2e8f0';

    px(ctx, 2, H - 8, 'rgba(10,16,32,0.34)', W - 4, 10);

    // Left glass Tea Conservatory Solarium Wing (distinct asymmetrical anime manor silhouette!)
    px(ctx, 6, 54, '#0f172a', 52, H - 62);
    px(ctx, 8, 56, '#f8fafc', 48, H - 65);
    fillEllipse(ctx, 32, 52, 24, 15, '#0f172a');
    fillEllipse(ctx, 32, 51, 22, 13, '#38bdf8');
    fillEllipse(ctx, 27, 47, 11, 7, '#e0f2fe');
    px(ctx, 8, 53, '#e8b931', 48, 3);
    px(ctx, 13, 62, '#1e3a8a', 38, H - 78);
    px(ctx, 15, 64, isNight ? '#fde68a' : '#7dd3fc', 34, H - 82);
    for (let mx = 22; mx <= 44; mx += 11) {
      px(ctx, mx, 64, '#f8fafc', 2, H - 82);
    }

    // Right Rose-Garden Terrace Veranda Wing
    px(ctx, W - 56, 62, '#0f172a', 50, H - 70);
    px(ctx, W - 54, 64, wall, 46, H - 73);
    for (let ry = 0; ry < 14; ry++) {
      const ins = Math.floor((13 - ry) * 0.7);
      px(ctx, W - 58 + ins, 48 + ry, '#0f172a', 54 - ins, 1);
      px(ctx, W - 57 + ins, 49 + ry, ry < 3 ? roofDark : roof, 52 - ins, 1);
    }
    drawGlassWindow(W - 44, 72, 28, 18, '#1e3a8a');
    // Rose trellis climbing up right terrace pillars
    px(ctx, W - 52, 96, '#14532d', 6, H - 106);
    px(ctx, W - 16, 96, '#14532d', 6, H - 106);
    for (let ry = 98; ry < H - 16; ry += 7) {
      px(ctx, W - 51, ry, '#f43f5e', 4, 3);
      px(ctx, W - 15, ry + 2, '#fb7185', 4, 3);
    }

    // Main Central 2.5-Story Classical Villa Block
    const mainL = 52;
    const mainR = W - 52;
    const mainW = mainR - mainL;
    px(ctx, mainL, 42, '#0f172a', mainW, H - 48);
    px(ctx, mainL + 2, 44, wall, mainW - 4, H - 51);
    px(ctx, mainL + 2, H - 13, '#64748b', mainW - 4, 6);
    px(ctx, mainL + 2, H - 13, '#f1f5f9', mainW - 4, 2);

    // Sweeping Cerulean Hipped Roof + Centered Classical Triangular Pediment Gable
    for (let ry = 0; ry < 22; ry++) {
      const ins = Math.max(0, Math.floor((20 - ry) * 0.9));
      px(ctx, mainL - 4 + ins, 22 + ry, '#0f172a', mainW + 8 - ins * 2, 1);
      px(ctx, mainL - 3 + ins, 23 + ry, ry < 4 ? roofDark : ry < 9 ? roofHi : roof, mainW + 6 - ins * 2, 1);
    }
    px(ctx, mainL - 4, 42, '#f8fafc', mainW + 8, 3);
    // Central neoclassical pediment + sapphire crest medallion
    for (let r = 0; r < 22; r++) {
      const hw = Math.max(4, Math.floor((r / 21) * 42));
      px(ctx, cx - hw - 1, 10 + r, '#0f172a', hw * 2 + 2, 1);
      px(ctx, cx - hw, 11 + r, r < 3 ? roofDark : '#ffffff', hw * 2, 1);
      if (r >= 5) px(ctx, cx - hw + 4, 11 + r, '#eff6ff', Math.max(2, (hw - 4) * 2), 1);
    }
    fillEllipse(ctx, cx, 26, 6, 5, '#1d4ed8');
    fillEllipse(ctx, cx, 26, 3, 3, '#e8b931');
    px(ctx, cx - 1, 2, '#e8b931', 2, 9);

    // Upper floor French windows + signature full-width 2F white colonnade balcony balustrade!
    for (const wx of [mainL + 12, mainL + 36, mainR - 50, mainR - 26]) {
      drawGlassWindow(wx, 50, 14, 24, '#1e3a8a');
    }
    const balY = 78;
    px(ctx, mainL - 2, balY, '#0f172a', mainW + 4, 10);
    px(ctx, mainL, balY + 1, '#f8fafc', mainW, 3);
    px(ctx, mainL, balY + 4, wallShade, mainW, 4);
    for (let bx = mainL + 4; bx < mainR - 4; bx += 6) {
      px(ctx, bx, balY + 3, '#334155', 2, 5);
    }

    // Lower colonnade portico pillars & Rose-framed Sapphire Double Entrance Doors
    for (const pxOff of [mainL + 8, mainL + 28, mainR - 32, mainR - 12]) {
      px(ctx, pxOff, balY + 9, '#334155', 6, H - balY - 21);
      px(ctx, pxOff + 1, balY + 9, '#ffffff', 4, H - balY - 21);
      px(ctx, pxOff - 1, balY + 9, '#e8b931', 8, 2);
    }
    px(ctx, cx - 16, H - 12, '#f8fafc', 32, 6);
    px(ctx, cx - 14, H - 10, '#fda4af', 28, 3);
    px(ctx, cx - 15, H - 38, '#0f172a', 30, 30);
    px(ctx, cx - 13, H - 36, '#1e3a8a', 26, 28);
    px(ctx, cx - 10, H - 33, isNight ? '#fde68a' : '#7dd3fc', 9, 20);
    px(ctx, cx + 1, H - 33, isNight ? '#fde68a' : '#7dd3fc', 9, 20);
    px(ctx, cx - 12, H - 39, '#e8b931', 24, 3);
    // Flanking blooming rose urns by villa doors
    for (const rx of [cx - 23, cx + 17]) {
      px(ctx, rx, H - 19, '#1e293b', 6, 8);
      px(ctx, rx + 1, H - 18, '#f1f5f9', 4, 6);
      fillEllipse(ctx, rx + 3, H - 22, 5, 4, '#14532d');
      px(ctx, rx + 1, H - 24, '#f43f5e', 2, 2);
      px(ctx, rx + 4, H - 22, '#fb7185', 2, 2);
    }
  } else if (kind === 'abandoned_dorm' || kind === 'camula_castle') {
    const isCastle = kind === 'camula_castle';
    const cx = Math.floor(W / 2);
    const stone = isCastle ? '#33294d' : '#57534e';
    const stoneDark = isCastle ? '#1f1830' : '#3d3733';
    const stoneHi = isCastle ? '#63568a' : '#78716c';
    const roof = isCastle ? '#581c87' : '#3f2e26';
    const roofHi = isCastle ? '#a855f7' : '#63483b';
    px(ctx, 2, H - 9, 'rgba(10,16,32,0.46)', W - 4, 11);
    // Flanking Gothic corner turrets
    for (const tx of [3, W - 23]) {
      px(ctx, tx, 20, '#0f0d1a', 20, H - 26);
      px(ctx, tx + 2, 22, stone, 16, H - 29);
      px(ctx, tx + 2, 22, stoneHi, 5, H - 29);
      for (let ry = 0; ry < 18; ry++) {
        const rw = Math.max(4, Math.floor((ry / 17) * 22));
        px(ctx, tx + 10 - Math.floor(rw / 2) - 1, 2 + ry, '#0f0d1a', rw + 2, 1);
        px(ctx, tx + 10 - Math.floor(rw / 2), 3 + ry, ry < 5 ? roofHi : roof, rw, 1);
      }
      if (!isCastle && tx > W / 2) {
        // Broken shattered roof corner on Old Obelisk Blue Dorm
        px(ctx, tx + 8, 6, '#0f0d1a', 8, 9);
        px(ctx, tx + 9, 7, '#1c1917', 6, 7);
      }
    }
    // Central main keep
    px(ctx, 18, 25, '#0f0d1a', W - 36, H - 31);
    px(ctx, 20, 27, stone, W - 40, H - 34);
    px(ctx, 20, H - 15, stoneDark, W - 40, 8);
    px(ctx, 20, 29, stoneHi, W - 40, 3);
    for (let sy = 38; sy < H - 17; sy += 8) {
      px(ctx, 21, sy, stoneDark, W - 42, 1);
    }
    // Pitched roof + central gable spire
    px(ctx, 15, 13, '#0f0d1a', W - 30, 16);
    px(ctx, 17, 15, roof, W - 34, 12);
    px(ctx, 17, 15, roofHi, W - 34, 2);
    px(ctx, cx - 12, 1, '#0f0d1a', 24, 18);
    px(ctx, cx - 10, 3, roof, 20, 15);
    if (isCastle) {
      px(ctx, cx - 7, 15, '#e8b931', 14, 7);
      px(ctx, cx - 3, 16, '#f43f5e', 6, 5);
    } else {
      // Climbing withered & emerald ivy across abandoned facade
      px(ctx, 22, 30, '#14532d', 11, 26);
      px(ctx, 24, 32, '#22c55e', 5, 18);
      px(ctx, W - 35, 38, '#14532d', 10, 22);
      px(ctx, W - 33, 40, '#22c55e', 4, 15);
      // Boarded-up weathered planks across lower side window
      px(ctx, W - 42, 50, '#78350f', 16, 4);
      px(ctx, W - 41, 57, '#92400e', 14, 4);
    }
    drawGlassWindow(26, 42, 16, 20, '#1e1b2e');
    drawGlassWindow(W - 42, 42, 16, 20, '#1e1b2e');
    px(ctx, cx - 15, H - 34, '#0f0d1a', 30, 28);
    px(ctx, cx - 13, H - 32, isCastle ? '#581c87' : '#292524', 26, 25);
    px(ctx, cx - 9, H - 29, isCastle ? '#7e22ce' : '#44403c', 18, 21);
    px(ctx, cx - 4, H - 24, isCastle ? '#f43f5e' : '#a855f7', 8, 6);
  } else if (kind === 'boutique_shop') {
    // Stylish 2-story Campus Wardrobe Boutique with wrought-iron 2F balcony, mannequin display bay & rose signage
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 8, 'rgba(10,16,32,0.34)', W - 4, 10);
    px(ctx, 5, 22, '#0f172a', W - 10, H - 28);
    px(ctx, 7, 24, '#fdf2f8', W - 14, H - 31);
    px(ctx, 7, H - 13, '#831843', W - 14, 6);
    // Mansard magenta-rose boutique roof
    for (let ry = 0; ry < 16; ry++) {
      const ins = Math.floor((15 - ry) * 0.45);
      px(ctx, 4 + ins, 6 + ry, '#111827', W - 8 - ins * 2, 1);
      px(ctx, 6 + ins, 7 + ry, ry < 4 ? '#f472b6' : '#db2777', W - 12 - ins * 2, 1);
    }
    // Rooftop sign crest
    px(ctx, cx - 22, 10, '#111827', 44, 12);
    px(ctx, cx - 20, 11, '#fef08a', 40, 10);
    px(ctx, cx - 12, 14, '#be185d', 24, 4);
    // 2F wrought-iron Juliette balcony + French windows
    drawGlassWindow(14, 28, 20, 15, '#831843');
    drawGlassWindow(W - 34, 28, 20, 15, '#831843');
    px(ctx, 11, 41, '#111827', W - 22, 5);
    px(ctx, 12, 42, '#f8fafc', W - 24, 2);
    // Scalloped magenta & ivory boutique awning + lit showcase bay
    for (let ax = 7; ax < W - 7; ax += 8) {
      const s = ((ax - 7) / 8) % 2 === 0;
      px(ctx, ax, 47, s ? '#be185d' : '#fff1f2', 8, 8);
      px(ctx, ax, 55, s ? '#831843' : '#fbcfe8', 8, 2);
    }
    drawGlassWindow(12, 60, 32, 24, '#831843');
    // Visible boutique mannequin & rose coat inside showcase window
    px(ctx, 25, 66, '#0f172a', 6, 14);
    px(ctx, 24, 69, '#ec4899', 8, 9);
    px(ctx, W - 36, H - 30, '#111827', 24, 24);
    px(ctx, W - 34, H - 28, isNight ? '#fde68a' : '#7dd3fc', 20, 20);
    px(ctx, W - 32, H - 26, '#ffffff', 4, 15);
  } else if (kind === 'library_bldg') {
    // Classical Sandstone & Emerald-Copper Domed Academy Library with Ionic portico columns
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 8, 'rgba(10,16,32,0.34)', W - 4, 10);
    // Copper-verdigris vaulted dome
    fillEllipse(ctx, cx, 18, Math.floor(W * 0.3), 13, '#0f172a');
    fillEllipse(ctx, cx, 17, Math.floor(W * 0.28), 11, '#15803d');
    fillEllipse(ctx, cx - 5, 14, Math.floor(W * 0.16), 6, '#4ade80');
    px(ctx, cx - 2, 1, '#e8b931', 4, 6);
    // Warm cream sandstone facade + pilasters
    px(ctx, 6, 22, '#0f172a', W - 12, H - 28);
    px(ctx, 8, 24, '#fefce8', W - 16, H - 31);
    px(ctx, 6, 21, '#14532d', W - 12, 6);
    px(ctx, 8, 22, '#e8b931', W - 16, 2);
    for (const colX of [11, 28, W - 33, W - 16]) {
      px(ctx, colX, 27, '#cbd5e1', 5, H - 38);
      px(ctx, colX + 1, 27, '#ffffff', 2, H - 38);
    }
    drawGlassWindow(38, 34, 16, 22, '#14532d');
    drawGlassWindow(W - 54, 34, 16, 22, '#14532d');
    // Book plaque & arched oak entrance
    px(ctx, cx - 14, 28, '#14532d', 28, 10);
    px(ctx, cx - 10, 30, '#fef08a', 9, 6);
    px(ctx, cx + 1, 30, '#fef08a', 9, 6);
    px(ctx, cx - 13, H - 30, '#111827', 26, 24);
    px(ctx, cx - 11, H - 28, isNight ? '#fde68a' : '#38bdf8', 22, 21);
  } else if (kind === 'infirmary_bldg') {
    // Sleek Teal & White Medical Wing Pavilion with rooftop beacon & crimson emblem
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 8, 'rgba(10,16,32,0.34)', W - 4, 10);
    px(ctx, 6, 18, '#0f172a', W - 12, H - 24);
    px(ctx, 8, 20, '#f0fdfa', W - 16, H - 27);
    px(ctx, 5, 11, '#0d9488', W - 10, 11);
    px(ctx, 7, 12, '#5eead4', W - 14, 3);
    // Medical emblem crest
    px(ctx, cx - 10, 6, '#ffffff', 20, 14);
    px(ctx, cx - 6, 11, '#dc2626', 12, 4);
    px(ctx, cx - 2, 8, '#dc2626', 4, 10);
    drawGlassWindow(14, 32, 22, 18, '#0f766e');
    drawGlassWindow(W - 36, 32, 22, 18, '#0f766e');
    px(ctx, cx - 13, H - 29, '#0f172a', 26, 23);
    px(ctx, cx - 11, H - 27, isNight ? '#fde68a' : '#99f6e4', 22, 20);
  } else if (kind === 'duel_arena_hall' || kind === 'gymnasium_bldg') {
    const isArena = kind === 'duel_arena_hall';
    const cx = Math.floor(W / 2);
    px(ctx, 2, H - 10, 'rgba(10,16,32,0.4)', W - 4, 12);
    // Octagonal stepped limestone base + sapphire steel buttresses
    px(ctx, 6, 30, '#0f172a', W - 12, H - 36);
    px(ctx, 8, 32, '#e2e8f0', W - 16, H - 39);
    px(ctx, 8, H - 15, '#334155', W - 16, 8);
    // Dual Solid Vision projection towers flanking stadium dome
    for (const pxX of [6, W - 18]) {
      px(ctx, pxX, 10, '#0f172a', 12, H - 20);
      px(ctx, pxX + 2, 12, '#1e3a8a', 8, H - 23);
      px(ctx, pxX + 3, 6, af % 2 === 0 ? '#38bdf8' : '#fef08a', 6, 8);
    }
    fillEllipse(ctx, cx, 26, Math.floor(W * 0.41), 22, '#0f172a');
    fillEllipse(ctx, cx, 25, Math.floor(W * 0.39), 19, isArena ? '#1d4ed8' : '#0284c7');
    fillEllipse(ctx, cx - 6, 20, Math.floor(W * 0.25), 11, '#38bdf8');
    fillEllipse(ctx, cx - 10, 17, Math.floor(W * 0.13), 5, '#e0f2fe');
    px(ctx, 14, 33, '#e8b931', W - 28, 3);
    // Vertical Stadium Banner Pennants (Red / Gold / Blue)
    px(ctx, 22, 42, '#dc2626', 6, 16);
    px(ctx, 31, 42, '#eab308', 6, 16);
    px(ctx, W - 37, 42, '#eab308', 6, 16);
    px(ctx, W - 28, 42, '#2563eb', 6, 16);
    drawGlassWindow(42, 42, 18, 16, '#1e293b');
    drawGlassWindow(W - 60, 42, 18, 16, '#1e293b');
    px(ctx, cx - 18, H - 35, '#0f172a', 36, 29);
    px(ctx, cx - 16, H - 33, isNight ? '#fbbf24' : '#38bdf8', 32, 26);
    px(ctx, cx - 13, H - 30, '#e0f2fe', 6, 20);
    px(ctx, cx - 16, H - 35, '#e8b931', 32, 2);
  } else if (kind === 'shrine_gate') {
    px(ctx, 9, 8, '#111827', 12, H - 10);
    px(ctx, 11, 10, '#b91c1c', 8, H - 13);
    px(ctx, 12, 10, '#ef4444', 3, H - 13);
    px(ctx, W - 21, 8, '#111827', 12, H - 10);
    px(ctx, W - 19, 10, '#b91c1c', 8, H - 13);
    px(ctx, W - 18, 10, '#ef4444', 3, H - 13);
    px(ctx, 8, H - 10, '#1e293b', 14, 6);
    px(ctx, W - 22, H - 10, '#1e293b', 14, 6);
    px(ctx, 1, 3, '#111827', W - 2, 11);
    px(ctx, 3, 5, '#b91c1c', W - 6, 7);
    px(ctx, 3, 5, '#ef4444', W - 6, 2);
    px(ctx, 5, 17, '#111827', W - 10, 6);
    px(ctx, 6, 18, '#991b1b', W - 12, 4);
    px(ctx, Math.floor(W / 2) - 6, 10, '#111827', 12, 9);
    px(ctx, Math.floor(W / 2) - 5, 11, '#facc15', 10, 7);
    px(ctx, Math.floor(W / 2) - 3, 12, '#fef08a', 4, 4);
  } else if (kind === 'harbor_warehouse') {
    // KaibaCorp Harbor Steel Cargo Depot with corrugated metal roof, clerestory vents & crane beam
    px(ctx, 3, H - 8, 'rgba(10,16,32,0.34)', W - 4, 10);
    px(ctx, 5, 21, '#0f172a', W - 10, H - 27);
    px(ctx, 6, 22, '#cbd5e1', W - 12, H - 29);
    px(ctx, 6, H - 14, '#475569', W - 12, 7);
    px(ctx, 4, 5, '#0f172a', W - 8, 19);
    px(ctx, 5, 6, '#1e3a8a', W - 10, 17);
    px(ctx, 7, 8, '#334155', W - 14, 13);
    px(ctx, 7, 8, '#60a5fa', W - 14, 2);
    // Rooftop gantry beam & KaibaCorp cargo stripes
    px(ctx, 12, 2, '#eab308', W - 24, 4);
    px(ctx, 8, 25, '#1d4ed8', W - 16, 4);
    for (let sx = 10; sx < W - 12; sx += 10) {
      px(ctx, sx, 30, '#64748b', 2, H - 44);
      px(ctx, sx + 2, 30, '#f1f5f9', 1, H - 44);
    }
    px(ctx, Math.floor(W / 2) - 16, H - 33, '#0f172a', 32, 27);
    px(ctx, Math.floor(W / 2) - 14, H - 31, '#475569', 28, 24);
    for (let gy = H - 27; gy < H - 9; gy += 4) {
      px(ctx, Math.floor(W / 2) - 12, gy, '#1e293b', 24, 1);
    }
    px(ctx, Math.floor(W / 2) - 14, H - 33, '#facc15', 28, 2);
  } else if (kind === 'ancient_obelisk') {
    const cx = Math.floor(W / 2);
    px(ctx, 4, H - 10, 'rgba(10,12,24,0.44)', W - 6, 10);
    px(ctx, 7, H - 23, '#0f0c1d', W - 14, 18);
    px(ctx, 8, H - 22, '#33294d', W - 16, 16);
    px(ctx, 10, H - 20, '#7c6aad', W - 20, 4);
    for (let y = 10; y < H - 22; y++) {
      const t = (y - 10) / Math.max(1, H - 32);
      const rowW = Math.round(16 + t * (W - 36));
      px(ctx, cx - Math.floor(rowW / 2) - 1, y, '#0f0c1d', rowW + 2, 1);
      px(ctx, cx - Math.floor(rowW / 2), y, '#292242', rowW, 1);
      px(ctx, cx - Math.floor(rowW / 2) + 2, y, '#5b4b8a', Math.max(3, Math.floor(rowW * 0.28)), 1);
    }
    px(ctx, cx - 6, 3, '#0f0c1d', 12, 11);
    px(ctx, cx - 5, 4, '#b45309', 10, 9);
    px(ctx, cx - 3, 5, af % 2 === 0 ? '#fef08a' : '#facc15', 6, 7);
    px(ctx, cx - 2, 22, af % 2 === 0 ? '#a855f7' : '#e879f9', 4, H - 52);
    px(ctx, cx - 1, 24, '#f5d0fe', 2, H - 56);
  } else if (kind === 'cyber_reactor') {
    const cx = Math.floor(W / 2);
    px(ctx, 4, H - 8, 'rgba(8,14,28,0.42)', W - 6, 10);
    px(ctx, 6, 14, '#090d16', W - 12, H - 20);
    px(ctx, 8, 16, '#1e293b', W - 16, H - 24);
    px(ctx, 10, 18, '#475569', W - 20, 4);
    // Side conduit pipes & rivets
    px(ctx, 11, 26, '#334155', 6, H - 40);
    px(ctx, W - 17, 26, '#334155', 6, H - 40);
    px(ctx, cx - 16, 22, '#090d16', 32, H - 36);
    px(ctx, cx - 14, 24, af % 2 === 0 ? '#0284c7' : '#0ea5e9', 28, H - 40);
    px(ctx, cx - 9, 28, af % 2 === 0 ? '#7dd3fc' : '#e0f2fe', 18, H - 48);
    px(ctx, cx - 4, 32, '#ffffff', 8, H - 56);
    px(ctx, 8, H - 14, '#facc15', W - 16, 3);
  } else if (kind === 'championship_arch') {
    const cx = Math.floor(W / 2);
    px(ctx, 4, H - 8, 'rgba(10,16,32,0.36)', W - 6, 10);
    px(ctx, 8, 16, '#0f172a', 14, H - 20);
    px(ctx, 10, 18, '#1d4ed8', 10, H - 24);
    px(ctx, 11, 18, '#60a5fa', 3, H - 24);
    px(ctx, W - 22, 16, '#0f172a', 14, H - 20);
    px(ctx, W - 20, 18, '#1d4ed8', 10, H - 24);
    px(ctx, W - 19, 18, '#60a5fa', 3, H - 24);
    px(ctx, 4, 6, '#0f172a', W - 8, 16);
    px(ctx, 6, 8, '#e8b931', W - 12, 12);
    px(ctx, 6, 8, '#fef08a', W - 12, 2);
    px(ctx, cx - 16, 10, '#1e3a8a', 32, 8);
    px(ctx, cx - 12, 12, af % 2 === 0 ? '#38bdf8' : '#fef08a', 24, 4);
  } else if (kind === 'train_station') {
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 8, 'rgba(10,16,32,0.34)', W - 4, 10);
    px(ctx, 5, 22, '#cbd5e1', W - 10, H - 28);
    px(ctx, 5, 22, '#f8fafc', W - 10, 4);
    px(ctx, 2, 10, '#1e293b', W - 4, 14);
    px(ctx, 4, 12, '#0284c7', W - 8, 10);
    px(ctx, 4, 12, '#38bdf8', W - 8, 3);
    // Domino Station arched clock pediment
    px(ctx, cx - 18, 3, '#0f172a', 36, 18);
    px(ctx, cx - 16, 5, '#e2e8f0', 32, 14);
    fillEllipse(ctx, cx, 12, 6, 6, '#1e3a8a');
    fillEllipse(ctx, cx, 12, 4, 4, '#fef08a');
    px(ctx, cx, 9, '#0f172a', 1, 4);
    px(ctx, cx, 12, '#0f172a', 3, 1);
    for (let wx = 12; wx <= W - 24; wx += 22) {
      if (Math.abs(wx - cx + 6) < 18) continue;
      drawGlassWindow(wx, 29, 14, 14, '#1e3a8a');
    }
    px(ctx, cx - 16, H - 28, '#0f172a', 32, 24);
    px(ctx, cx - 14, H - 26, isNight ? '#fde68a' : '#38bdf8', 13, 20);
    px(ctx, cx + 1, H - 26, isNight ? '#fde68a' : '#38bdf8', 13, 20);
  } else if (kind === 'city_tower') {
    const cx = Math.floor(W / 2);
    px(ctx, 6, H - 10, 'rgba(8,14,28,0.42)', W - 10, 12);
    px(ctx, 10, 10, '#0f172a', W - 20, H - 14);
    px(ctx, 12, 12, '#1e3a8a', W - 24, H - 18);
    px(ctx, 14, 12, '#2563eb', Math.floor((W - 28) / 2), H - 18);
    // KaibaCorp neon spire emblem & glass grid
    px(ctx, cx - 12, 2, '#38bdf8', 24, 12);
    px(ctx, cx - 9, 4, '#e0f2fe', 18, 6);
    for (let gy = 22; gy < H - 30; gy += 16) {
      for (let gx = 18; gx < W - 28; gx += 18) {
        px(ctx, gx, gy, isNight ? '#fde68a' : '#7dd3fc', 12, 10);
        px(ctx, gx + 1, gy + 1, '#ffffff', 4, 3);
      }
    }
    px(ctx, cx - 16, H - 26, '#090d16', 32, 22);
    px(ctx, cx - 13, H - 23, '#38bdf8', 26, 18);
  } else if (kind === 'burger_shop') {
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 7, 'rgba(10,16,32,0.34)', W - 4, 9);
    px(ctx, 5, 22, '#fef3c7', W - 10, H - 27);
    px(ctx, 4, 10, '#b91c1c', W - 8, 14);
    for (let sx = 6; sx < W - 10; sx += 10) {
      px(ctx, sx, 20, sx % 20 === 6 ? '#facc15' : '#ef4444', 8, 6);
    }
    // Giant rooftop pixel burger sign
    px(ctx, cx - 13, 2, '#f59e0b', 26, 5);
    px(ctx, cx - 14, 7, '#22c55e', 28, 2);
    px(ctx, cx - 14, 9, '#78350f', 28, 3);
    px(ctx, cx - 13, 12, '#fbbf24', 26, 3);
    drawGlassWindow(10, 32, 22, 16, '#7f1d1d');
    px(ctx, W - 32, H - 26, '#7f1d1d', 20, 22);
    px(ctx, W - 30, H - 24, isNight ? '#fde68a' : '#bae6fd', 16, 18);
  } else if (kind === 'convenience_store') {
    const cx = Math.floor(W / 2);
    px(ctx, 3, H - 7, 'rgba(10,16,32,0.34)', W - 4, 9);
    px(ctx, 5, 20, '#f8fafc', W - 10, H - 25);
    // Iconic orange-green-blue convenience stripe fascia
    px(ctx, 4, 8, '#0f172a', W - 8, 14);
    px(ctx, 5, 9, '#0284c7', W - 10, 4);
    px(ctx, 5, 13, '#22c55e', W - 10, 4);
    px(ctx, 5, 17, '#f97316', W - 10, 4);
    drawGlassWindow(10, 30, 26, 18, '#0284c7');
    px(ctx, cx + 6, H - 28, '#0f172a', 24, 24);
    px(ctx, cx + 8, H - 26, isNight ? '#fef08a' : '#bae6fd', 20, 20);
  } else if (kind === 'helipad_pad') {
    const cx = Math.floor(W / 2);
    const cy = Math.floor(H / 2);
    // Raised concrete KaibaCorp helipad circle with bold sapphire H
    fillEllipse(ctx, cx, cy + 2, Math.floor(W * 0.44), Math.floor(H * 0.42), '#94a3b8');
    fillEllipse(ctx, cx, cy, Math.floor(W * 0.42), Math.floor(H * 0.4), '#f8fafc');
    fillEllipse(ctx, cx, cy, Math.floor(W * 0.36), Math.floor(H * 0.34), '#1e40af');
    fillEllipse(ctx, cx, cy, Math.floor(W * 0.32), Math.floor(H * 0.3), '#e2e8f0');
    // Crisp blue H insignia
    px(ctx, cx - 14, cy - 14, '#1d4ed8', 7, 28);
    px(ctx, cx + 7, cy - 14, '#1d4ed8', 7, 28);
    px(ctx, cx - 8, cy - 3, '#1d4ed8', 16, 6);
    // Blinking approach beacons on corners
    const beaconCol = af % 2 === 0 ? '#facc15' : '#38bdf8';
    px(ctx, 6, 6, beaconCol, 4, 4);
    px(ctx, W - 10, 6, beaconCol, 4, 4);
    px(ctx, 6, H - 10, beaconCol, 4, 4);
    px(ctx, W - 10, H - 10, beaconCol, 4, 4);
  } else if (kind === 'suspension_bridge_tower') {
    const cx = Math.floor(W / 2);
    // Steel twin-pylon GX Harbor Suspension Tower with diagonal tension cables
    px(ctx, 4, H - 10, 'rgba(10,16,32,0.34)', W - 8, 10);
    px(ctx, 8, 14, '#0f172a', 12, H - 18);
    px(ctx, 10, 15, '#1d4ed8', 8, H - 20);
    px(ctx, 11, 15, '#60a5fa', 3, H - 20);
    px(ctx, W - 20, 14, '#0f172a', 12, H - 18);
    px(ctx, W - 18, 15, '#1d4ed8', 8, H - 20);
    px(ctx, W - 17, 15, '#60a5fa', 3, H - 20);
    // Crossbeams
    px(ctx, 18, 18, '#0f172a', W - 36, 7);
    px(ctx, 18, 19, '#e2e8f0', W - 36, 5);
    px(ctx, 18, Math.floor(H * 0.48), '#3b82f6', W - 36, 6);
    // Suspension cables sweeping left & right
    for (let i = 0; i < 10; i++) {
      px(ctx, i * 2, 16 + i * 3, '#cbd5e1', 2, 2);
      px(ctx, W - 2 - i * 2, 16 + i * 3, '#cbd5e1', 2, 2);
    }
    // Aviation warning beacons
    px(ctx, cx - 26, 8, af % 2 === 0 ? '#ef4444' : '#fde047', 4, 5);
    px(ctx, cx + 22, 8, af % 2 === 0 ? '#ef4444' : '#fde047', 4, 5);
  } else if (kind === 'infirmary_saucer') {
    const cx = Math.floor(W / 2);
    // Iconic GX Elevated White Flying-Saucer Medical Pavilion on eastern coastal headland
    fillEllipse(ctx, cx, H - 8, Math.floor(W * 0.36), 10, 'rgba(10,16,32,0.36)');
    // Central cylindrical elevator & stairwell column
    px(ctx, cx - 18, Math.floor(H * 0.48), '#0f172a', 36, Math.floor(H * 0.44));
    px(ctx, cx - 16, Math.floor(H * 0.48), '#cbd5e1', 32, Math.floor(H * 0.42));
    px(ctx, cx - 12, Math.floor(H * 0.48), '#f8fafc', 10, Math.floor(H * 0.42));
    // Glass entrance doors at base
    px(ctx, cx - 10, H - 26, '#0f172a', 20, 22);
    px(ctx, cx - 8, H - 24, isNight ? '#fde68a' : '#7dd3fc', 16, 18);
    // Floating wide white saucer disc upper ward
    fillEllipse(ctx, cx, Math.floor(H * 0.38) + 4, Math.floor(W * 0.46), Math.floor(H * 0.2), '#334155');
    fillEllipse(ctx, cx, Math.floor(H * 0.35), Math.floor(W * 0.46), Math.floor(H * 0.2), '#f8fafc');
    fillEllipse(ctx, cx, Math.floor(H * 0.33), Math.floor(W * 0.41), Math.floor(H * 0.16), '#e0f2fe');
    // Glowing cyan medical observation strip
    fillEllipse(ctx, cx, Math.floor(H * 0.36), Math.floor(W * 0.39), 5, af % 2 === 0 ? '#38bdf8' : '#7dd3fc');
    // Upper sky dome + crimson cross medical insignia
    fillEllipse(ctx, cx, Math.floor(H * 0.24), Math.floor(W * 0.22), Math.floor(H * 0.13), '#bae6fd');
    fillEllipse(ctx, cx, Math.floor(H * 0.22), Math.floor(W * 0.18), Math.floor(H * 0.1), '#ffffff');
    px(ctx, cx - 7, Math.floor(H * 0.17), '#dc2626', 14, 5);
    px(ctx, cx - 2, Math.floor(H * 0.12), '#dc2626', 5, 14);
  } else if (kind === 'great_pyramid') {
    const cx = Math.floor(W / 2);
    px(ctx, 4, H - 10, 'rgba(20,14,6,0.42)', W - 6, 12);
    // Stepped Golden Sandstone Great Pyramid with radiant capstone & colonnade portal
    for (let y = 8; y < H - 8; y++) {
      const t = (y - 8) / Math.max(1, H - 16);
      const halfW = Math.max(4, Math.floor(t * (W * 0.47)));
      px(ctx, cx - halfW - 1, y, '#451a03', halfW * 2 + 2, 1);
      // Left sunlit face & right shaded sandstone face
      px(ctx, cx - halfW, y, '#eab308', halfW, 1);
      px(ctx, cx, y, '#b45309', halfW, 1);
      if (y % 9 === 0) {
        px(ctx, cx - halfW + 2, y, '#fef08a', halfW - 3, 1);
        px(ctx, cx + 1, y, '#78350f', halfW - 3, 1);
      }
    }
    // Radiant Millennium Electrum Capstone
    for (let cy = 2; cy < 18; cy++) {
      const cw = Math.max(2, Math.floor(((cy - 2) / 16) * 20));
      px(ctx, cx - cw, cy, af % 2 === 0 ? '#fef08a' : '#facc15', cw * 2, 1);
    }
    // Grand recessed sandstone doorway
    px(ctx, cx - 22, H - 40, '#451a03', 44, 34);
    px(ctx, cx - 19, H - 37, '#d97706', 38, 31);
    px(ctx, cx - 14, H - 31, '#1c1008', 28, 25);
    px(ctx, cx - 16, H - 39, '#fde047', 32, 3);
    px(ctx, cx - 25, H - 36, '#fef08a', 4, 28);
    px(ctx, cx + 21, H - 36, '#fef08a', 4, 28);
  } else if (kind === 'observatory_dome') {
    const cx = Math.floor(W / 2);
    px(ctx, 4, H - 8, 'rgba(10,16,32,0.34)', W - 6, 10);
    // White stone observatory drum base
    px(ctx, 10, Math.floor(H * 0.46), '#0f172a', W - 20, Math.floor(H * 0.46));
    px(ctx, 12, Math.floor(H * 0.48), '#e2e8f0', W - 24, Math.floor(H * 0.42));
    px(ctx, 12, Math.floor(H * 0.48), '#f8fafc', W - 24, 4);
    // Hemispherical brass & midnight-blue telescope dome
    fillEllipse(ctx, cx, Math.floor(H * 0.46), Math.floor(W * 0.41), Math.floor(H * 0.34), '#0f172a');
    fillEllipse(ctx, cx, Math.floor(H * 0.44), Math.floor(W * 0.39), Math.floor(H * 0.32), '#1e3a8a');
    fillEllipse(ctx, cx - 8, Math.floor(H * 0.38), Math.floor(W * 0.24), Math.floor(H * 0.2), '#3b82f6');
    // Slit shutter & protruding brass telescope barrel
    px(ctx, cx - 5, Math.floor(H * 0.14), '#090d16', 10, Math.floor(H * 0.32));
    px(ctx, cx + 1, Math.floor(H * 0.08), '#facc15', 14, 7);
    px(ctx, cx + 13, Math.floor(H * 0.06), '#38bdf8', 5, 9);
    // Portal doorway
    px(ctx, cx - 12, H - 30, '#0f172a', 24, 24);
    px(ctx, cx - 10, H - 28, af % 2 === 0 ? '#7dd3fc' : '#fde68a', 20, 20);
  }

  buildingCache.set(key, canvas);
  return canvas;
}

/* ============================================================================
 * 3. OVERWORLD PROPS (Pokémon Unbound–grade foliage, lamps, benches, signs)
 * ============================================================================ */
export function getPropCanvas(kind: PropKind, animFrame: number): {
  canvas: HTMLCanvasElement;
  anchorX: number;
  anchorY: number;
} {
  const isAnim =
    kind === 'tree_oak' ||
    kind === 'tree_pine' ||
    kind === 'tree_palm' ||
    kind === 'tree_sakura' ||
    kind === 'banner_red' ||
    kind === 'banner_yellow' ||
    kind === 'banner_blue' ||
    kind === 'lighthouse' ||
    kind === 'info_kiosk' ||
    kind === 'streetlamp_glow' ||
    kind === 'waterfall' ||
    kind === 'campfire' ||
    kind === 'torch_stand' ||
    kind === 'crystal_cluster' ||
    kind === 'duel_terminal' ||
    kind === 'portal_stone' ||
    kind === 'steam_counter' ||
    kind === 'volcano_smoke_vent' ||
    kind === 'escalator_up' ||
    kind === 'escalator_down' ||
    kind === 'elevator_door' ||
    kind === 'curry_pot' ||
    kind === 'bounty_board' ||
    kind === 'black_market_stall' ||
    kind === 'shadow_altar' ||
    kind === 'underground_ring' ||
    kind === 'rune_pedestal' ||
    kind === 'lab_console' ||
    kind === 'holo_projector' ||
    kind === 'stadium_spotlight' ||
    kind === 'traffic_light' ||
    kind === 'billboard_kaiba' ||
    kind === 'ramen_stand' ||
    kind === 'archive_terminal' ||
    kind === 'meridian_node' ||
    kind === 'duel_ring_beacon' ||
    kind === 'maat_scales' ||
    kind === 'star_chart_console' ||
    kind === 'telescope_solid';
  const af = isAnim ? Math.floor(animFrame / 2) % 2 : 0;
  const key = `${kind}_${af}`;
  const hit = propCache.get(key);

  const dims: Record<PropKind, [number, number, number, number]> = {
    tree_oak: [50, 58, 25, 54],
    tree_sakura: [50, 58, 25, 54],
    tree_palm: [50, 62, 25, 58],
    tree_pine: [44, 58, 22, 54],
    lamp_post: [16, 46, 8, 44],
    streetlamp_glow: [18, 46, 9, 44],
    bench_h: [44, 24, 22, 22],
    sign_post: [20, 26, 10, 24],
    notice_board: [42, 34, 21, 32],
    banner_red: [20, 40, 10, 38],
    banner_yellow: [20, 40, 10, 38],
    banner_blue: [20, 40, 10, 38],
    plant_pot: [22, 32, 11, 30],
    card_case: [26, 36, 13, 34],
    crate: [24, 26, 12, 24],
    barrel: [22, 26, 11, 24],
    dock_crate: [28, 28, 14, 26],
    anchor_prop: [24, 28, 12, 26],
    lifebuoy: [20, 20, 10, 18],
    pillar: [22, 54, 11, 52],
    ruin_pillar: [24, 48, 12, 46],
    bush: [24, 22, 12, 20],
    flower_bed: [44, 20, 22, 18],
    mushroom_patch: [24, 20, 12, 18],
    crystal_cluster: [28, 32, 14, 30],
    rock: [24, 20, 12, 18],
    statue: [32, 54, 16, 50],
    lighthouse: [40, 82, 20, 76],
    umbrella_beach: [38, 34, 19, 30],
    beach_hut: [56, 48, 28, 44],
    mooring_bollard: [16, 18, 8, 16],
    vending_machine: [26, 40, 13, 38],
    trophy_case: [30, 40, 15, 38],
    bookshelf_tall: [36, 46, 18, 44],
    bookshelf_lore: [38, 48, 19, 46],
    info_kiosk: [24, 38, 12, 36],
    welcome_monument: [46, 36, 23, 34],
    blackboard: [64, 38, 32, 36],
    student_desk: [28, 28, 14, 26],
    dorm_bed: [34, 48, 17, 44],
    bed_personal: [34, 48, 17, 44],
    study_desk: [36, 36, 18, 34],
    exam_podium: [28, 36, 14, 34],
    waterfall: [48, 56, 24, 52],
    hot_spring_rock: [32, 26, 16, 24],
    campfire: [28, 28, 14, 26],
    torch_stand: [18, 42, 9, 40],
    treasure_chest: [26, 24, 13, 22],
    puzzle_switch: [24, 24, 12, 22],
    boutique_mannequin: [24, 42, 12, 40],
    clothing_rack: [38, 38, 19, 36],
    cash_register: [24, 26, 12, 24],
    card_display: [34, 38, 17, 36],
    cafeteria_table: [44, 30, 22, 28],
    steam_counter: [40, 32, 20, 30],
    eggwich_rack: [30, 38, 15, 36],
    dining_booth: [44, 34, 22, 32],
    bunk_bed: [34, 52, 17, 48],
    infirmary_bed: [34, 48, 17, 44],
    medical_cabinet: [32, 44, 16, 42],
    duel_terminal: [32, 44, 16, 42],
    portal_stone: [30, 44, 15, 42],
    gym_mat: [44, 28, 22, 26],
    cactus_volcanic: [24, 32, 12, 30],
    volcano_smoke_vent: [32, 36, 16, 32],
    trapdoor_stairs: [28, 28, 14, 24],
    stair_up: [30, 32, 15, 28],
    stair_down: [30, 32, 15, 28],
    spiral_stair: [32, 40, 16, 36],
    elevator_door: [32, 42, 16, 40],
    escalator_up: [28, 42, 14, 38],
    escalator_down: [28, 42, 14, 38],
    ladder_prop: [22, 44, 11, 42],
    scaffolding_prop: [44, 46, 22, 44],
    balcony_railing: [36, 22, 18, 20],
    trophy_pedestal: [24, 36, 12, 34],
    duel_poster: [24, 28, 12, 26],
    tea_table: [34, 28, 17, 26],
    curry_pot: [26, 30, 13, 28],
    deck_case_personal: [22, 24, 11, 22],
    bounty_board: [46, 38, 23, 35],
    black_market_stall: [48, 44, 24, 40],
    shadow_altar: [36, 46, 18, 42],
    underground_ring: [48, 36, 24, 30],
    locked_gate: [28, 36, 14, 34],
    rune_pedestal: [24, 34, 12, 32],
    lab_console: [30, 36, 15, 34],
    holo_projector: [30, 38, 15, 35],
    stadium_spotlight: [22, 42, 11, 40],
    secret_arch_vine: [48, 40, 24, 38],
    commuter_train: [144, 52, 72, 48],
    traffic_light: [20, 44, 10, 42],
    fire_hydrant: [18, 26, 9, 24],
    trash_bin: [20, 26, 10, 24],
    billboard_kaiba: [64, 48, 32, 44],
    ramen_stand: [54, 42, 27, 38],
    train_luggage_rack: [36, 28, 18, 26],
    archive_terminal: [32, 42, 16, 38],
    meridian_node: [30, 42, 15, 38],
    rose_trellis: [36, 44, 18, 40],
    academy_crest_pillar: [26, 48, 13, 45],
    duel_ring_beacon: [22, 34, 11, 31],
    sofa_red: [44, 28, 22, 26],
    sofa_blue: [44, 28, 22, 26],
    sofa_cream: [44, 28, 22, 26],
    armchair: [26, 28, 13, 26],
    coffee_table: [34, 24, 17, 22],
    dining_table: [46, 32, 23, 30],
    kitchen_counter: [44, 34, 22, 32],
    stove_counter: [40, 34, 20, 32],
    fridge: [26, 44, 13, 42],
    wardrobe: [32, 46, 16, 44],
    dresser: [32, 34, 16, 32],
    vanity_mirror: [28, 42, 14, 40],
    washroom_sink: [28, 36, 14, 34],
    shower_stall: [34, 44, 17, 42],
    locker_bank: [42, 44, 21, 42],
    duel_table: [42, 30, 21, 28],
    holo_table: [44, 32, 22, 30],
    potted_palm: [28, 42, 14, 40],
    bonsai: [24, 28, 12, 26],
    wall_clock: [20, 24, 10, 22],
    wall_banner_gx: [34, 38, 17, 36],
    piano_grand: [46, 42, 23, 40],
    chess_table: [32, 28, 16, 26],
    lifeguard_tower: [42, 62, 21, 58],
    surfboard_rack: [36, 38, 18, 36],
    gazebo_pergola: [68, 60, 34, 56],
    water_cooler: [20, 38, 10, 36],
    study_carrel: [38, 38, 19, 36],
    parked_taxi: [52, 30, 26, 26],
    parked_limo: [66, 30, 33, 26],
    sphinx_statue: [42, 44, 21, 40],
    pharaoh_sarcophagus: [34, 48, 17, 44],
    maat_scales: [36, 40, 18, 36],
    telescope_solid: [34, 40, 17, 36],
    star_chart_console: [38, 38, 19, 36],
    train_conductor_desk: [40, 34, 20, 30],
    tea_cart: [34, 30, 17, 26],
    bike_rack: [42, 30, 21, 26],
  };

  const [w, h, ax, ay] = dims[kind];
  if (hit) return { canvas: hit, anchorX: ax, anchorY: ay };

  const { canvas, ctx } = createPixelCanvas(w, h);

  if (kind === 'tree_oak' || kind === 'tree_sakura') {
    const isSakura = kind === 'tree_sakura';
    const cOut = isSakura ? '#5c1f38' : '#112e16';
    const cDeep = isSakura ? '#99385d' : '#1b4721';
    const cDark = isSakura ? '#c95f86' : '#296b2e';
    const cMid = isSakura ? '#f29cb8' : '#3d9140';
    const cLight = isSakura ? '#ffd4e3' : '#6ac25c';
    const cHi = isSakura ? '#fff2f6' : '#9be880';

    // Wide soft ground shadow
    fillEllipse(ctx, 25, 52, 20, 6, 'rgba(10,18,28,0.32)');
    // Outlined gnarled trunk with bark ridges & flared roots
    px(ctx, 18, 34, '#2e1b0e', 14, 18);
    px(ctx, 16, 48, '#2e1b0e', 18, 4);
    px(ctx, 19, 34, '#59371e', 12, 17);
    px(ctx, 21, 34, '#7d4f2d', 6, 16);
    px(ctx, 22, 36, '#a66f44', 2, 12);
    px(ctx, 17, 49, '#59371e', 16, 2);

    const sway = af;
    // Crisp dark pixel outline silhouette behind canopy
    fillEllipse(ctx, 25, 30, 22, 14, cOut);
    fillEllipse(ctx, 14, 26, 12, 11, cOut);
    fillEllipse(ctx, 36, 26, 12, 11, cOut);
    fillEllipse(ctx, 25, 20, 17, 14, cOut);

    // 5-tone multi-cluster Unbound foliage
    fillEllipse(ctx, 25, 30, 20, 12, cDeep);
    fillEllipse(ctx, 14, 26, 11, 10, cDark);
    fillEllipse(ctx, 36, 26, 11, 10, cDark);
    fillEllipse(ctx, 25, 21, 16, 13, cDark);
    fillEllipse(ctx, 15 + sway, 22, 9, 8, cMid);
    fillEllipse(ctx, 35 + sway, 22, 9, 8, cMid);
    fillEllipse(ctx, 25 + sway, 16, 13, 10, cMid);
    fillEllipse(ctx, 16 + sway, 18, 6, 5, cLight);
    fillEllipse(ctx, 32 + sway, 18, 6, 5, cLight);
    fillEllipse(ctx, 24 + sway, 12, 9, 6, cLight);
    px(ctx, 21 + sway, 9, cHi, 6, 3);
    px(ctx, 14 + sway, 16, cHi, 3, 2);
    px(ctx, 31 + sway, 15, cHi, 3, 2);
    // Dappled leaf cluster pixels
    px(ctx, 19, 29, cDark, 3, 2);
    px(ctx, 28, 28, cMid, 3, 2);
  } else if (kind === 'tree_palm') {
    const sway = af;
    fillEllipse(ctx, 25, 56, 16, 5, 'rgba(10,18,28,0.28)');
    for (let y = 0; y < 34; y++) {
      const curve = Math.round(Math.sin(y * 0.08) * 3);
      const col = y % 4 === 0 ? '#6e4726' : y % 4 === 1 ? '#bd8754' : '#966439';
      px(ctx, 21 + curve, 22 + y, '#362010', 8, 1);
      px(ctx, 22 + curve, 22 + y, col, 6, 1);
    }
    fillEllipse(ctx, 22, 23, 3, 3, '#4a2811');
    fillEllipse(ctx, 28, 24, 3, 3, '#5c3317');
    const fronds = [
      [-19, -4],
      [-16, 8],
      [-11, -14],
      [19, -4],
      [16, 8],
      [11, -14],
    ];
    for (const [fx, fy] of fronds) {
      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        const pxX = 25 + Math.round(fx * t) + (i > 4 ? sway : 0);
        const pxY = 19 + Math.round(fy * t + t * t * 7);
        px(ctx, pxX - 3, pxY, '#143b1d', 7, 4);
        px(ctx, pxX - 2, pxY, '#266931', 5, 3);
        px(ctx, pxX - 1, pxY - 1, i < 6 ? '#70c963' : '#409641', 3, 2);
      }
    }
  } else if (kind === 'tree_pine') {
    const sway = af;
    // Tiered Pokémon Unbound pine tree with dark outline & bright needle highlights
    fillEllipse(ctx, 22, 52, 16, 5, 'rgba(10,18,28,0.34)');
    px(ctx, 17, 41, '#2b1a0e', 10, 12);
    px(ctx, 18, 41, '#5e3a20', 8, 11);
    px(ctx, 20, 41, '#855532', 3, 10);
    for (let tier = 2; tier >= 0; tier--) {
      const ty = 6 + tier * 12;
      const tw = 9 + tier * 5;
      const tSway = tier === 0 ? sway : 0;
      for (let r = 0; r < 16; r++) {
        const rw = Math.max(2, Math.floor((r / 15) * tw * 2));
        const lx = 22 + tSway - Math.floor(rw / 2);
        px(ctx, lx - 1, ty + r, '#0f291c', rw + 2, 1);
        const col = r > 12 ? '#18402b' : r < 5 ? '#4da167' : '#2a6942';
        px(ctx, lx, ty + r, col, rw, 1);
        if (r >= 2 && r < 10 && rw > 6) {
          px(ctx, lx + 2, ty + r, '#75c489', Math.max(2, Math.floor(rw * 0.3)), 1);
        }
      }
    }
  } else if (kind === 'lamp_post') {
    fillEllipse(ctx, 8, 43, 6, 3, 'rgba(10,16,30,0.34)');
    px(ctx, 4, 36, '#0f172a', 8, 8);
    px(ctx, 5, 37, '#2c4257', 6, 6);
    px(ctx, 6, 13, '#0f172a', 4, 24);
    px(ctx, 7, 13, '#587894', 1, 23);
    // Unbound-style classic lantern globe
    px(ctx, 2, 5, '#0f172a', 12, 10);
    px(ctx, 3, 6, '#fde68a', 10, 7);
    px(ctx, 4, 7, '#ffffff', 5, 4);
    px(ctx, 1, 3, '#0f172a', 14, 3);
    px(ctx, 3, 4, '#334155', 10, 1);
    px(ctx, 6, 1, '#e8b931', 4, 2);
  } else if (kind === 'bench_h') {
    px(ctx, 3, 18, 'rgba(10,16,30,0.28)', 38, 4);
    px(ctx, 3, 3, '#2e1b0e', 38, 8);
    px(ctx, 4, 4, '#966035', 36, 6);
    px(ctx, 4, 4, '#c78c5a', 36, 2);
    px(ctx, 1, 10, '#2e1b0e', 42, 7);
    px(ctx, 2, 11, '#a86f40', 40, 5);
    px(ctx, 2, 11, '#d49a66', 40, 1);
    px(ctx, 5, 16, '#142342', 4, 6);
    px(ctx, 35, 16, '#142342', 4, 6);
  } else if (kind === 'sign_post') {
    fillEllipse(ctx, 10, 23, 6, 2, 'rgba(10,16,30,0.3)');
    px(ctx, 7, 13, '#2e1b0e', 6, 11);
    px(ctx, 8, 13, '#7d4f2d', 4, 10);
    px(ctx, 1, 2, '#1e140c', 18, 13);
    px(ctx, 2, 3, '#c7935e', 16, 11);
    px(ctx, 2, 3, '#e3b481', 16, 2);
    px(ctx, 4, 6, '#4a2e16', 12, 2);
    px(ctx, 4, 10, '#4a2e16', 8, 2);
  } else if (kind === 'notice_board') {
    px(ctx, 4, 28, 'rgba(10,16,30,0.28)', 34, 4);
    px(ctx, 5, 20, '#2e1b0e', 6, 11);
    px(ctx, 6, 20, '#6e4324', 4, 10);
    px(ctx, 31, 20, '#2e1b0e', 6, 11);
    px(ctx, 32, 20, '#6e4324', 4, 10);
    px(ctx, 1, 1, '#1e140c', 40, 23);
    px(ctx, 3, 3, '#b88656', 36, 19);
    px(ctx, 5, 5, '#f8fafc', 10, 13);
    px(ctx, 7, 7, '#dc2626', 6, 2);
    px(ctx, 7, 11, '#64748b', 6, 1);
    px(ctx, 17, 5, '#fef08a', 9, 11);
    px(ctx, 28, 6, '#dbeafe', 8, 12);
  } else if (kind === 'banner_red' || kind === 'banner_yellow' || kind === 'banner_blue') {
    const col =
      kind === 'banner_red' ? '#c9232c' : kind === 'banner_yellow' ? '#d99e18' : '#2563eb';
    const dark =
      kind === 'banner_red' ? '#8c171f' : kind === 'banner_yellow' ? '#96680a' : '#1e3a8a';
    const sway = af;
    px(ctx, 7, 1, '#142342', 6, 36);
    px(ctx, 8, 2, '#cbd5e1', 4, 34);
    px(ctx, 1, 4, '#142342', 18, 4);
    px(ctx, 2, 5, '#e8b931', 16, 2);
    px(ctx, 3, 8, '#142342', 14, 21 + sway);
    px(ctx, 4, 8, col, 12, 19 + sway);
    px(ctx, 4, 23 + sway, dark, 12, 4);
    px(ctx, 7, 13, '#f8fafc', 6, 8);
    px(ctx, 8, 15, col, 4, 4);
  } else if (kind === 'plant_pot') {
    fillEllipse(ctx, 11, 29, 8, 3, 'rgba(10,16,30,0.28)');
    px(ctx, 4, 18, '#3b200d', 14, 12);
    px(ctx, 5, 19, '#b45309', 12, 10);
    px(ctx, 3, 16, '#3b200d', 16, 4);
    px(ctx, 4, 17, '#d97706', 14, 2);
    fillEllipse(ctx, 11, 12, 9, 8, '#143818');
    fillEllipse(ctx, 11, 12, 8, 7, '#2a6b2f');
    fillEllipse(ctx, 10, 9, 6, 5, '#52b350');
    px(ctx, 8, 7, '#a3f092', 3, 2);
  } else if (kind === 'card_case') {
    px(ctx, 2, 30, 'rgba(10,16,30,0.28)', 22, 4);
    px(ctx, 2, 16, '#0f172a', 22, 17);
    px(ctx, 3, 17, '#26568f', 20, 15);
    px(ctx, 4, 18, '#3b6ea8', 18, 12);
    px(ctx, 4, 18, '#e8b931', 18, 2);
    px(ctx, 3, 2, '#0f172a', 20, 15);
    px(ctx, 4, 3, '#bae6fd', 18, 13);
    // Miniature glowing rare card inside glass
    px(ctx, 9, 4, '#c27a3e', 8, 11);
    px(ctx, 10, 5, '#3b82f6', 6, 5);
    px(ctx, 10, 11, '#fef3c7', 6, 3);
    px(ctx, 5, 4, '#ffffff', 2, 9);
  } else if (kind === 'crate') {
    px(ctx, 2, 22, 'rgba(10,16,30,0.28)', 20, 4);
    px(ctx, 1, 3, '#2e1b0e', 22, 22);
    px(ctx, 3, 5, '#a87043', 18, 18);
    px(ctx, 3, 5, '#cc9462', 18, 2);
    px(ctx, 3, 13, '#5e381c', 18, 2);
    px(ctx, 11, 5, '#5e381c', 2, 18);
  } else if (kind === 'lifebuoy') {
    fillEllipse(ctx, 10, 10, 9, 9, '#142342');
    fillEllipse(ctx, 10, 10, 8, 8, '#f8fafc');
    px(ctx, 8, 2, '#dc2626', 4, 16);
    px(ctx, 2, 8, '#dc2626', 16, 4);
    fillEllipse(ctx, 10, 10, 3, 3, '#8d5b34');
  } else if (kind === 'pillar') {
    px(ctx, 3, 46, 'rgba(10,16,30,0.26)', 16, 6);
    px(ctx, 3, 5, '#1e293b', 16, 44);
    px(ctx, 4, 6, '#e2e8f0', 14, 42);
    px(ctx, 5, 6, '#ffffff', 4, 42);
    px(ctx, 14, 6, '#94a3b8', 4, 42);
    px(ctx, 1, 1, '#1e293b', 20, 6);
    px(ctx, 2, 2, '#cbd5e1', 18, 4);
    px(ctx, 1, 46, '#1e293b', 20, 5);
    px(ctx, 2, 47, '#cbd5e1', 18, 3);
    px(ctx, 3, 6, '#e8b931', 16, 2);
  } else if (kind === 'bush') {
    fillEllipse(ctx, 12, 17, 11, 4, 'rgba(10,16,30,0.28)');
    fillEllipse(ctx, 12, 12, 11, 9, '#133317');
    fillEllipse(ctx, 12, 12, 10, 8, '#26612b');
    fillEllipse(ctx, 10, 9, 7, 5, '#4aa349');
    px(ctx, 8, 7, '#8be077', 3, 2);
  } else if (kind === 'flower_bed') {
    px(ctx, 1, 7, '#2e1b0e', 42, 12);
    px(ctx, 2, 8, '#85542d', 40, 10);
    px(ctx, 4, 6, '#397532', 36, 8);
    const cols = ['#f43f5e', '#facc15', '#f8fafc', '#60a5fa', '#f472b6'];
    for (let i = 0; i < 8; i++) {
      px(ctx, 6 + i * 4, 7 + (i % 2) * 3, cols[i % cols.length], 3, 3);
      px(ctx, 7 + i * 4, 8 + (i % 2) * 3, '#fef08a', 1, 1);
    }
  } else if (kind === 'rock') {
    fillEllipse(ctx, 12, 15, 11, 4, 'rgba(10,16,30,0.28)');
    fillEllipse(ctx, 12, 11, 10, 8, '#1e293b');
    fillEllipse(ctx, 12, 11, 9, 7, '#64748b');
    fillEllipse(ctx, 10, 8, 6, 4, '#94a3b8');
    px(ctx, 8, 6, '#e2e8f0', 3, 2);
  } else if (kind === 'statue') {
    fillEllipse(ctx, 16, 48, 14, 5, 'rgba(10,16,30,0.32)');
    px(ctx, 5, 30, '#1e293b', 22, 18);
    px(ctx, 6, 31, '#64748b', 20, 16);
    px(ctx, 8, 33, '#cbd5e1', 16, 12);
    px(ctx, 9, 11, '#1e293b', 14, 21);
    px(ctx, 10, 12, '#94a3b8', 12, 19);
    px(ctx, 12, 13, '#f1f5f9', 6, 16);
    // Winged dragon crest motif
    px(ctx, 3, 9, '#1e293b', 9, 10);
    px(ctx, 4, 10, '#e2e8f0', 7, 8);
    px(ctx, 20, 9, '#1e293b', 9, 10);
    px(ctx, 21, 10, '#e2e8f0', 7, 8);
    px(ctx, 12, 5, '#1e293b', 8, 8);
    px(ctx, 13, 6, '#e8b931', 6, 6);
    px(ctx, 14, 7, '#fef08a', 2, 2);
  } else if (kind === 'lighthouse') {
    // Iconic coastal Duel Academy lighthouse beacon tower
    fillEllipse(ctx, 20, 75, 17, 6, 'rgba(10,16,32,0.34)');
    // Stone base pedestal
    px(ctx, 6, 63, '#111827', 28, 13);
    px(ctx, 7, 64, '#64748b', 26, 11);
    px(ctx, 8, 65, '#cbd5e1', 8, 9);
    // Tapered red & white striped shaft
    for (let y = 0; y < 42; y++) {
      const wRow = Math.round(22 - y * 0.19);
      const lx = Math.round(20 - wRow / 2);
      const band = Math.floor(y / 9) % 2 === 0;
      px(ctx, lx - 1, 22 + y, '#111827', wRow + 2, 1);
      px(ctx, lx, 22 + y, band ? '#f8fafc' : '#c9232c', wRow, 1);
      px(ctx, lx, 22 + y, band ? '#ffffff' : '#ef4444', Math.max(3, Math.floor(wRow * 0.3)), 1);
      px(ctx, lx + wRow - 4, 22 + y, band ? '#cbd5e1' : '#8c171f', 4, 1);
    }
    // Small arched doorway & porthole windows
    px(ctx, 16, 54, '#111827', 8, 10);
    px(ctx, 17, 55, '#1e3a8a', 6, 9);
    px(ctx, 18, 40, '#111827', 4, 5);
    px(ctx, 19, 41, '#38bdf8', 2, 3);
    px(ctx, 18, 29, '#111827', 4, 5);
    px(ctx, 19, 30, '#38bdf8', 2, 3);
    // Gallery deck & brass railing
    px(ctx, 9, 20, '#111827', 22, 4);
    px(ctx, 10, 21, '#334155', 20, 2);
    px(ctx, 10, 18, '#e8b931', 20, 2);
    // Lantern glass room with pulsing beacon core
    px(ctx, 12, 9, '#111827', 16, 10);
    px(ctx, 13, 10, af === 0 ? '#fef08a' : '#fde047', 14, 8);
    px(ctx, 15 + af * 2, 11, '#ffffff', 6, 6);
    // Conical crimson dome roof & finial
    for (let r = 0; r < 7; r++) {
      const rw = 18 - r * 2;
      px(ctx, 20 - Math.floor(rw / 2), 3 + r, r === 0 ? '#111827' : '#b8252f', rw, 1);
    }
    px(ctx, 19, 0, '#e8b931', 2, 4);
  } else if (kind === 'umbrella_beach') {
    fillEllipse(ctx, 20, 29, 14, 5, 'rgba(15,23,42,0.24)');
    // Wooden center pole
    px(ctx, 18, 13, '#4a2d17', 3, 16);
    px(ctx, 19, 13, '#a87043', 1, 15);
    // Striped coastal parasol canopy
    fillEllipse(ctx, 19, 12, 17, 9, '#142342');
    fillEllipse(ctx, 19, 11, 16, 8, '#f8fafc');
    px(ctx, 6, 7, '#2563eb', 6, 9);
    px(ctx, 16, 5, '#e8b931', 6, 12);
    px(ctx, 26, 7, '#2563eb', 6, 9);
    px(ctx, 18, 2, '#e8b931', 3, 3);
  } else if (kind === 'mooring_bollard') {
    fillEllipse(ctx, 8, 15, 6, 2, 'rgba(10,16,30,0.3)');
    px(ctx, 4, 7, '#0f172a', 8, 9);
    px(ctx, 5, 8, '#475569', 6, 7);
    px(ctx, 6, 8, '#94a3b8', 2, 6);
    px(ctx, 3, 5, '#0f172a', 10, 4);
    px(ctx, 4, 6, '#64748b', 8, 2);
    // Coiled nautical hemp rope around base
    px(ctx, 3, 12, '#d4a359', 10, 2);
    px(ctx, 4, 13, '#a67b37', 8, 1);
  } else if (kind === 'vending_machine') {
    px(ctx, 2, 34, 'rgba(10,16,32,0.32)', 22, 4);
    px(ctx, 2, 4, '#0f172a', 22, 33);
    px(ctx, 3, 5, '#26568f', 20, 31);
    px(ctx, 3, 5, '#3b82f6', 20, 3);
    // Glowing drink display window
    px(ctx, 5, 10, '#0f172a', 16, 13);
    px(ctx, 6, 11, '#e0f2fe', 14, 11);
    const cans = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f472b6'];
    for (let i = 0; i < 5; i++) {
      px(ctx, 7 + i * 2 + (i > 2 ? 1 : 0), 12, cans[i], 2, 4);
      px(ctx, 7 + i * 2 + (i > 2 ? 1 : 0), 17, cans[(i + 2) % 5], 2, 4);
    }
    // Dispenser slot & gold trim
    px(ctx, 5, 25, '#e8b931', 11, 2);
    px(ctx, 18, 25, '#4ade80', 2, 2);
    px(ctx, 5, 29, '#0f172a', 16, 5);
  } else if (kind === 'trophy_case') {
    px(ctx, 2, 34, 'rgba(10,16,32,0.28)', 26, 4);
    px(ctx, 2, 20, '#1e140c', 26, 17);
    px(ctx, 3, 21, '#7c4a26', 24, 15);
    px(ctx, 4, 22, '#a66a3c', 22, 3);
    px(ctx, 5, 27, '#e8b931', 20, 6);
    px(ctx, 6, 28, '#5e3418', 18, 4);
    // Glass display top
    px(ctx, 3, 3, '#142342', 24, 18);
    px(ctx, 4, 4, '#dbeafe', 22, 16);
    // Golden Championship Cup inside!
    px(ctx, 12, 16, '#854d0e', 6, 3);
    px(ctx, 14, 12, '#d9a426', 2, 4);
    px(ctx, 11, 7, '#facc15', 8, 6);
    px(ctx, 12, 8, '#fef08a', 3, 4);
    px(ctx, 9, 8, '#eab308', 2, 3);
    px(ctx, 19, 8, '#eab308', 2, 3);
    // Glass reflection diagonal
    px(ctx, 5, 5, '#ffffff', 2, 12);
  } else if (kind === 'bookshelf_tall') {
    px(ctx, 2, 40, 'rgba(10,16,32,0.28)', 32, 4);
    px(ctx, 2, 2, '#24140a', 32, 41);
    px(ctx, 3, 3, '#7c4a26', 30, 39);
    px(ctx, 3, 3, '#a66a3c', 30, 2);
    const spineCols = ['#c9232c', '#2563eb', '#d99e18', '#15803d', '#6d28d9', '#f8fafc', '#0284c7'];
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = 7 + shelf * 11;
      px(ctx, 5, sy, '#3b2110', 26, 9);
      for (let bx = 0; bx < 8; bx++) {
        const sc = spineCols[(shelf * 3 + bx) % spineCols.length];
        const bh = 6 + ((bx + shelf) % 2) * 2;
        px(ctx, 6 + bx * 3, sy + (9 - bh), sc, 2, bh);
      }
      px(ctx, 4, sy + 9, '#9c6236', 28, 2);
    }
  } else if (kind === 'info_kiosk') {
    px(ctx, 3, 32, 'rgba(10,16,32,0.28)', 18, 4);
    px(ctx, 4, 6, '#0f172a', 16, 29);
    px(ctx, 5, 7, '#26568f', 14, 27);
    px(ctx, 6, 8, '#3b82f6', 12, 2);
    // Animated holographic cyan screen
    px(ctx, 6, 11, '#0f172a', 12, 12);
    px(ctx, 7, 12, af === 0 ? '#38bdf8' : '#0ea5e9', 10, 10);
    px(ctx, 8, 14, '#e0f2fe', 7, 2);
    px(ctx, 8, 17, '#bae6fd', 5, 1);
    px(ctx, 8, 19, '#fef08a', 6, 1);
    px(ctx, 7, 25, '#e8b931', 10, 2);
  } else if (kind === 'welcome_monument') {
    px(ctx, 2, 30, 'rgba(10,16,32,0.32)', 42, 4);
    px(ctx, 2, 26, '#1e293b', 42, 6);
    px(ctx, 3, 27, '#cbd5e1', 40, 4);
    px(ctx, 5, 6, '#142342', 36, 21);
    px(ctx, 6, 7, '#e2e8f0', 34, 19);
    px(ctx, 8, 9, '#1e3a8a', 30, 15);
    px(ctx, 9, 10, '#26568f', 28, 13);
    px(ctx, 8, 9, '#e8b931', 30, 2);
    px(ctx, 8, 22, '#e8b931', 30, 2);
    // Tri-dorm emblem inside monument plaque
    px(ctx, 13, 13, '#ef4444', 5, 7);
    px(ctx, 20, 13, '#facc15', 6, 7);
    px(ctx, 28, 13, '#60a5fa', 5, 7);
  } else if (kind === 'blackboard') {
    px(ctx, 2, 2, '#1e140c', 60, 32);
    px(ctx, 4, 4, '#8c552d', 56, 28);
    px(ctx, 6, 6, '#144d34', 52, 22);
    px(ctx, 7, 7, '#1b6344', 50, 20);
    // Chalk diagrams & Duel Field rules on board
    px(ctx, 10, 10, '#f8fafc', 18, 2);
    px(ctx, 10, 14, '#fde68a', 24, 1);
    px(ctx, 10, 17, '#bae6fd', 14, 1);
    px(ctx, 39, 10, '#f8fafc', 14, 11);
    px(ctx, 41, 12, '#144d34', 10, 7);
    px(ctx, 43, 14, '#ef4444', 6, 3);
    // Chalk ledge
    px(ctx, 4, 29, '#693c1c', 56, 3);
    px(ctx, 12, 28, '#ffffff', 5, 1);
    px(ctx, 20, 28, '#fef08a', 4, 1);
  } else if (kind === 'student_desk') {
    px(ctx, 2, 22, 'rgba(10,16,32,0.24)', 24, 4);
    px(ctx, 3, 4, '#24140a', 22, 12);
    px(ctx, 4, 5, '#b87d4b', 20, 10);
    px(ctx, 4, 5, '#dba06c', 20, 2);
    // Notebook & card on desk
    px(ctx, 7, 7, '#f8fafc', 8, 6);
    px(ctx, 8, 9, '#3b82f6', 6, 1);
    px(ctx, 17, 8, '#c27a3e', 5, 5);
    // Legs & chair
    px(ctx, 5, 16, '#334155', 3, 9);
    px(ctx, 20, 16, '#334155', 3, 9);
    px(ctx, 9, 18, '#1e3a8a', 10, 7);
  } else if (kind === 'dorm_bed') {
    px(ctx, 2, 42, 'rgba(10,16,32,0.28)', 30, 5);
    // Wooden frame & headboard
    px(ctx, 2, 3, '#24140a', 30, 41);
    px(ctx, 4, 5, '#8c552d', 26, 8);
    px(ctx, 4, 12, '#f8fafc', 26, 30);
    // White pillow
    px(ctx, 7, 13, '#e2e8f0', 20, 7);
    px(ctx, 8, 14, '#ffffff', 18, 5);
    // Duel Academy crimson/gold quilt
    px(ctx, 4, 22, '#b8252f', 26, 19);
    px(ctx, 4, 22, '#e8b931', 26, 3);
    px(ctx, 6, 26, '#dc2626', 22, 12);
    px(ctx, 4, 41, '#5e381c', 26, 3);
  } else if (kind === 'study_desk') {
    px(ctx, 2, 30, 'rgba(10,16,32,0.26)', 32, 4);
    px(ctx, 2, 10, '#24140a', 32, 22);
    px(ctx, 3, 11, '#9c6236', 30, 12);
    px(ctx, 3, 11, '#c98c5b', 30, 3);
    // Open textbook, lamp & Duel Disk charger
    px(ctx, 6, 13, '#f8fafc', 12, 7);
    px(ctx, 11, 13, '#94a3b8', 2, 7);
    px(ctx, 22, 5, '#0f172a', 8, 8);
    px(ctx, 23, 6, '#fde68a', 6, 5);
    px(ctx, 25, 13, '#334155', 2, 4);
    px(ctx, 4, 23, '#5e381c', 8, 9);
    px(ctx, 24, 23, '#5e381c', 8, 9);
  } else if (kind === 'exam_podium') {
    px(ctx, 3, 30, 'rgba(10,16,32,0.28)', 22, 4);
    px(ctx, 4, 8, '#0f172a', 20, 24);
    px(ctx, 5, 9, '#1e3a8a', 18, 22);
    px(ctx, 4, 6, '#e8b931', 20, 4);
    px(ctx, 7, 13, '#38bdf8', 14, 8);
    px(ctx, 9, 15, '#fef08a', 10, 4);
    px(ctx, 9, 4, '#f8fafc', 10, 3);
  } else if (kind === 'streetlamp_glow') {
    fillEllipse(ctx, 9, 43, 6, 3, 'rgba(10,16,30,0.34)');
    px(ctx, 5, 36, '#0f172a', 8, 8);
    px(ctx, 7, 13, '#334155', 4, 24);
    px(ctx, 2, 4, '#0f172a', 14, 10);
    px(ctx, 3, 5, af === 0 ? '#fde68a' : '#fef08a', 12, 8);
    px(ctx, 5, 6, '#ffffff', 6, 4);
  } else if (kind === 'barrel') {
    fillEllipse(ctx, 11, 22, 8, 3, 'rgba(10,16,30,0.28)');
    px(ctx, 4, 4, '#2e1b0e', 14, 19);
    px(ctx, 5, 5, '#9c6236', 12, 17);
    px(ctx, 6, 5, '#c78c5a', 4, 17);
    px(ctx, 4, 8, '#334155', 14, 2);
    px(ctx, 4, 16, '#334155', 14, 2);
  } else if (kind === 'dock_crate') {
    px(ctx, 2, 24, 'rgba(10,16,30,0.28)', 24, 4);
    px(ctx, 2, 4, '#2e1b0e', 24, 21);
    px(ctx, 4, 6, '#a87043', 20, 17);
    px(ctx, 4, 6, '#d49a66', 20, 3);
    px(ctx, 10, 10, '#1e3a8a', 8, 7);
    px(ctx, 11, 11, '#38bdf8', 6, 5);
  } else if (kind === 'anchor_prop') {
    fillEllipse(ctx, 12, 25, 8, 3, 'rgba(10,16,30,0.28)');
    px(ctx, 10, 3, '#1e293b', 4, 19);
    px(ctx, 6, 7, '#334155', 12, 3);
    px(ctx, 5, 17, '#334155', 14, 4);
    px(ctx, 4, 14, '#64748b', 3, 5);
    px(ctx, 17, 14, '#64748b', 3, 5);
    px(ctx, 10, 1, '#94a3b8', 4, 3);
  } else if (kind === 'ruin_pillar') {
    px(ctx, 4, 42, 'rgba(10,16,30,0.3)', 16, 4);
    px(ctx, 5, 14, '#1f2937', 14, 30);
    px(ctx, 6, 15, '#9ca3af', 12, 28);
    px(ctx, 7, 15, '#e5e7eb', 4, 26);
    px(ctx, 8, 12, '#6b7280', 8, 4);
    px(ctx, 6, 26, '#366b48', 5, 6);
  } else if (kind === 'mushroom_patch') {
    fillEllipse(ctx, 12, 17, 9, 3, 'rgba(10,16,30,0.24)');
    px(ctx, 5, 11, '#fef3c7', 4, 6);
    fillEllipse(ctx, 7, 9, 5, 4, '#dc2626');
    px(ctx, 6, 8, '#ffffff', 2, 2);
    px(ctx, 14, 12, '#fef3c7', 3, 5);
    fillEllipse(ctx, 16, 10, 4, 3, '#a855f7');
    px(ctx, 15, 9, '#f3e8ff', 2, 1);
  } else if (kind === 'crystal_cluster') {
    fillEllipse(ctx, 14, 28, 10, 4, 'rgba(10,16,30,0.32)');
    px(ctx, 10, 4, '#0284c7', 7, 24);
    px(ctx, 12, 5, af === 0 ? '#7dd3fc' : '#e0f2fe', 3, 20);
    px(ctx, 4, 12, '#0369a1', 6, 16);
    px(ctx, 5, 13, '#38bdf8', 3, 12);
    px(ctx, 17, 10, '#0369a1', 6, 18);
    px(ctx, 18, 11, '#bae6fd', 2, 14);
  } else if (kind === 'waterfall') {
    px(ctx, 2, 2, '#475569', 44, 50);
    px(ctx, 8, 4, '#0284c7', 32, 46);
    px(ctx, 10, 4 + af * 2, '#38bdf8', 12, 44);
    px(ctx, 24, 6 - af * 2, '#7dd3fc', 10, 42);
    px(ctx, 6, 46, '#ffffff', 36, 5);
    px(ctx, 10 + af * 3, 44, '#e0f2fe', 16, 3);
  } else if (kind === 'hot_spring_rock') {
    fillEllipse(ctx, 16, 20, 13, 6, '#334155');
    fillEllipse(ctx, 15, 16, 11, 7, '#64748b');
    fillEllipse(ctx, 13, 13, 7, 4, '#94a3b8');
  } else if (kind === 'campfire') {
    fillEllipse(ctx, 14, 22, 10, 4, 'rgba(10,16,30,0.3)');
    px(ctx, 6, 18, '#4a2d17', 16, 4);
    px(ctx, 8, 15, '#7c4a26', 12, 4);
    px(ctx, 9, 8 - af, '#ea580c', 10, 11 + af);
    px(ctx, 11, 6 - af, '#facc15', 6, 10);
    px(ctx, 12, 9, '#fef08a', 4, 5);
  } else if (kind === 'torch_stand') {
    fillEllipse(ctx, 9, 38, 6, 2, 'rgba(10,16,30,0.3)');
    px(ctx, 7, 15, '#1e293b', 4, 24);
    px(ctx, 5, 12, '#475569', 8, 4);
    px(ctx, 6, 4 - af, '#ea580c', 6, 9 + af);
    px(ctx, 7, 5 - af, '#fde047', 4, 6);
  } else if (kind === 'treasure_chest') {
    px(ctx, 2, 19, 'rgba(10,16,30,0.32)', 22, 4);
    px(ctx, 3, 5, '#1e1008', 20, 16);
    px(ctx, 4, 6, '#b45309', 18, 14);
    px(ctx, 4, 6, '#f59e0b', 18, 4);
    px(ctx, 5, 7, '#fde68a', 14, 1);
    px(ctx, 3, 13, '#e8b931', 20, 2);
    px(ctx, 10, 11, '#0f172a', 6, 6);
    px(ctx, 11, 12, '#fef08a', 4, 4);
  } else if (kind === 'puzzle_switch') {
    px(ctx, 3, 19, 'rgba(10,16,30,0.28)', 18, 3);
    px(ctx, 4, 14, '#0f172a', 16, 8);
    px(ctx, 5, 15, '#475569', 14, 6);
    px(ctx, 6, 15, '#94a3b8', 12, 1);
    px(ctx, 8, 5, '#0f172a', 8, 11);
    px(ctx, 9, 6, '#0284c7', 6, 8);
    px(ctx, 10, 7, '#7dd3fc', 4, 4);
  } else if (kind === 'boutique_mannequin') {
    fillEllipse(ctx, 12, 39, 7, 2, 'rgba(10,16,30,0.3)');
    px(ctx, 9, 27, '#1e293b', 6, 12);
    px(ctx, 10, 27, '#475569', 4, 11);
    px(ctx, 7, 5, '#1e293b', 10, 10);
    px(ctx, 8, 6, '#f8fafc', 8, 8);
    px(ctx, 5, 13, '#1e293b', 14, 16);
    px(ctx, 6, 14, '#db2777', 12, 14);
    px(ctx, 8, 15, '#f472b6', 8, 6);
  } else if (kind === 'clothing_rack') {
    px(ctx, 3, 33, 'rgba(10,16,30,0.28)', 32, 4);
    px(ctx, 4, 6, '#0f172a', 2, 29);
    px(ctx, 32, 6, '#0f172a', 2, 29);
    px(ctx, 4, 5, '#0f172a', 30, 4);
    px(ctx, 5, 6, '#cbd5e1', 28, 2);
    const shirtCols = ['#dc2626', '#facc15', '#2563eb', '#ec4899', '#10b981'];
    for (let i = 0; i < 5; i++) {
      px(ctx, 6 + i * 5, 9, '#0f172a', 5, 17);
      px(ctx, 7 + i * 5, 10, shirtCols[i], 3, 15);
    }
  } else if (kind === 'cash_register') {
    px(ctx, 3, 21, 'rgba(10,16,30,0.28)', 18, 4);
    px(ctx, 4, 8, '#0f172a', 16, 14);
    px(ctx, 5, 9, '#64748b', 14, 12);
    px(ctx, 6, 4, '#0f172a', 12, 6);
    px(ctx, 7, 5, '#4ade80', 10, 4);
    px(ctx, 6, 17, '#e8b931', 12, 2);
  } else if (kind === 'card_display') {
    px(ctx, 2, 32, 'rgba(10,16,30,0.28)', 30, 4);
    px(ctx, 3, 4, '#0f172a', 28, 30);
    px(ctx, 4, 5, '#334155', 26, 28);
    px(ctx, 5, 6, '#dbeafe', 24, 20);
    px(ctx, 7, 8, '#f59e0b', 5, 7);
    px(ctx, 14, 8, '#3b82f6', 5, 7);
    px(ctx, 21, 8, '#ef4444', 5, 7);
    px(ctx, 7, 17, '#10b981', 5, 7);
    px(ctx, 14, 17, '#a855f7', 5, 7);
    px(ctx, 6, 7, '#ffffff', 2, 16);
  } else if (kind === 'cafeteria_table') {
    px(ctx, 3, 24, 'rgba(10,16,30,0.24)', 38, 4);
    px(ctx, 5, 5, '#1e293b', 34, 16);
    px(ctx, 6, 6, '#f8fafc', 32, 14);
    px(ctx, 7, 7, '#e2e8f0', 30, 2);
    px(ctx, 9, 9, '#dc2626', 10, 8);
    px(ctx, 11, 10, '#facc15', 6, 5);
    px(ctx, 12, 11, '#22c55e', 4, 1);
    px(ctx, 25, 9, '#2563eb', 10, 8);
    px(ctx, 27, 10, '#fef08a', 5, 4);
    px(ctx, 32, 11, '#38bdf8', 2, 4);
    px(ctx, 10, 21, '#94a3b8', 4, 6);
    px(ctx, 30, 21, '#94a3b8', 4, 6);
  } else if (kind === 'steam_counter') {
    px(ctx, 2, 26, 'rgba(10,16,30,0.28)', 36, 4);
    px(ctx, 2, 8, '#0f172a', 36, 20);
    px(ctx, 3, 9, '#cbd5e1', 34, 18);
    px(ctx, 4, 10, '#94a3b8', 32, 12);
    px(ctx, 6, 12, '#eab308', 8, 7);
    px(ctx, 16, 12, '#ea580c', 8, 7);
    px(ctx, 26, 12, '#22c55e', 8, 7);
    px(ctx, 3, 5, '#38bdf8', 34, 4);
    px(ctx, 5, 6, '#e0f2fe', 30, 1);
    px(ctx, 9, 2 - af, 'rgba(255,255,255,0.75)', 3, 3);
    px(ctx, 20, 1 + af, 'rgba(255,255,255,0.75)', 3, 3);
    px(ctx, 30, 2 - af, 'rgba(255,255,255,0.75)', 3, 3);
  } else if (kind === 'eggwich_rack') {
    px(ctx, 2, 33, 'rgba(10,16,30,0.26)', 26, 4);
    px(ctx, 3, 4, '#451a03', 24, 31);
    px(ctx, 4, 5, '#b45309', 22, 29);
    px(ctx, 5, 6, '#fef3c7', 20, 20);
    for (let row = 0; row < 3; row++) {
      const sy = 8 + row * 6;
      px(ctx, 6, sy, '#eab308', 5, 4);
      px(ctx, 13, sy, '#facc15', 5, 4);
      px(ctx, 20, sy, '#eab308', 4, 4);
      px(ctx, 5, sy + 4, '#78350f', 20, 1);
    }
    px(ctx, 6, 27, '#f59e0b', 18, 4);
  } else if (kind === 'dining_booth') {
    px(ctx, 2, 28, 'rgba(10,16,30,0.26)', 40, 4);
    px(ctx, 2, 6, '#1e293b', 11, 24);
    px(ctx, 3, 7, '#b91c1c', 9, 22);
    px(ctx, 3, 8, '#ef4444', 7, 6);
    px(ctx, 31, 6, '#1e293b', 11, 24);
    px(ctx, 32, 7, '#b91c1c', 9, 22);
    px(ctx, 34, 8, '#ef4444', 7, 6);
    px(ctx, 12, 9, '#2e1b0e', 20, 18);
    px(ctx, 13, 10, '#f8fafc', 18, 15);
    px(ctx, 16, 13, '#facc15', 5, 4);
    px(ctx, 23, 14, '#38bdf8', 4, 4);
  } else if (kind === 'bunk_bed') {
    px(ctx, 2, 46, 'rgba(10,16,30,0.28)', 30, 5);
    px(ctx, 2, 2, '#24140a', 30, 46);
    px(ctx, 4, 4, '#7c4a26', 26, 42);
    px(ctx, 5, 6, '#f8fafc', 24, 14);
    px(ctx, 7, 7, '#e2e8f0', 20, 4);
    px(ctx, 5, 12, '#b91c1c', 24, 8);
    px(ctx, 5, 12, '#e8b931', 24, 2);
    px(ctx, 5, 25, '#f8fafc', 24, 18);
    px(ctx, 7, 26, '#e2e8f0', 20, 5);
    px(ctx, 5, 32, '#dc2626', 24, 11);
    px(ctx, 5, 32, '#e8b931', 24, 2);
    px(ctx, 26, 8, '#d9a426', 3, 34);
    for (let ly = 12; ly <= 36; ly += 6) {
      px(ctx, 24, ly, '#fde047', 6, 2);
    }
  } else if (kind === 'infirmary_bed') {
    px(ctx, 2, 42, 'rgba(10,16,30,0.28)', 30, 4);
    px(ctx, 3, 4, '#0f172a', 28, 39);
    px(ctx, 4, 5, '#475569', 26, 37);
    px(ctx, 5, 6, '#f8fafc', 24, 35);
    px(ctx, 8, 8, '#e2e8f0', 18, 6);
    px(ctx, 9, 9, '#ffffff', 16, 4);
    px(ctx, 5, 22, '#0d9488', 24, 18);
    px(ctx, 5, 22, '#2dd4bf', 24, 3);
  } else if (kind === 'medical_cabinet') {
    px(ctx, 2, 39, 'rgba(10,16,30,0.28)', 28, 4);
    px(ctx, 3, 3, '#0f172a', 26, 37);
    px(ctx, 4, 4, '#334155', 24, 35);
    px(ctx, 5, 5, '#f8fafc', 22, 33);
    px(ctx, 7, 7, '#ccfbf1', 18, 16);
    px(ctx, 14, 10, '#dc2626', 4, 10);
    px(ctx, 11, 13, '#dc2626', 10, 4);
  } else if (kind === 'duel_terminal') {
    px(ctx, 3, 38, 'rgba(10,16,30,0.32)', 26, 4);
    px(ctx, 4, 6, '#0f172a', 24, 33);
    px(ctx, 6, 8, '#1e3a8a', 20, 29);
    px(ctx, 8, 10, af === 0 ? '#0284c7' : '#38bdf8', 16, 13);
    px(ctx, 10, 12, '#e0f2fe', 12, 3);
    px(ctx, 8, 26, '#e8b931', 16, 3);
  } else if (kind === 'portal_stone') {
    fillEllipse(ctx, 15, 38, 12, 4, 'rgba(10,16,30,0.36)');
    px(ctx, 4, 5, '#0f172a', 22, 34);
    px(ctx, 5, 6, '#1e293b', 20, 32);
    px(ctx, 7, 8, '#475569', 16, 28);
    fillEllipse(ctx, 15, 19, 6, 9, af === 0 ? '#7c3aed' : '#a855f7');
    fillEllipse(ctx, 15, 19, 3, 5, '#f3e8ff');
  } else if (kind === 'gym_mat') {
    px(ctx, 2, 2, '#0f172a', 40, 24);
    px(ctx, 3, 3, '#1e3a8a', 38, 22);
    px(ctx, 5, 5, '#2563eb', 34, 18);
    px(ctx, 7, 7, '#60a5fa', 30, 2);
  } else if (kind === 'cactus_volcanic') {
    fillEllipse(ctx, 12, 28, 7, 3, 'rgba(10,16,30,0.3)');
    px(ctx, 8, 5, '#0f291e', 8, 24);
    px(ctx, 9, 6, '#14532d', 6, 22);
    px(ctx, 10, 7, '#22c55e', 4, 20);
    px(ctx, 4, 12, '#15803d', 5, 8);
    px(ctx, 15, 14, '#15803d', 5, 7);
    px(ctx, 11, 3, '#ef4444', 3, 3);
  } else if (kind === 'trapdoor_stairs') {
    px(ctx, 2, 4, '#090d16', 24, 20);
    px(ctx, 3, 5, '#1e293b', 22, 18);
    px(ctx, 5, 7, '#090d16', 18, 14);
    for (let step = 0; step < 4; step++) {
      px(ctx, 6, 8 + step * 3, step % 2 === 0 ? '#64748b' : '#475569', 16, 2);
    }
    px(ctx, 2, 3, '#38bdf8', 24, 2);
  } else if (kind === 'bounty_board') {
    px(ctx, 3, 33, 'rgba(10,16,30,0.34)', 40, 4);
    px(ctx, 6, 8, '#3f2a1d', 4, 27);
    px(ctx, 36, 8, '#3f2a1d', 4, 27);
    px(ctx, 4, 4, '#0f172a', 38, 24);
    px(ctx, 6, 6, '#472d1b', 34, 20);
    px(ctx, 8, 8, '#fef3c7', 8, 10);
    px(ctx, 19, 9, '#fee2e2', 8, 10);
    px(ctx, 30, 8, '#e0f2fe', 8, 10);
    px(ctx, 10, 10, af === 0 ? '#ef4444' : '#f97316', 4, 4);
    px(ctx, 21, 11, '#991b1b', 4, 4);
    px(ctx, 32, 10, '#1e3a8a', 4, 4);
  } else if (kind === 'black_market_stall') {
    px(ctx, 2, 38, 'rgba(10,16,30,0.38)', 44, 5);
    px(ctx, 3, 19, '#090d16', 42, 21);
    px(ctx, 4, 20, '#1e1b2e', 40, 19);
    px(ctx, 6, 22, '#3b1c54', 36, 6);
    px(ctx, 8, 23, '#e8b931', 8, 4);
    px(ctx, 20, 23, '#38bdf8', 8, 4);
    px(ctx, 32, 23, '#ef4444', 8, 4);
    px(ctx, 2, 6, '#090d16', 44, 14);
    px(ctx, 4, 8, '#581c87', 10, 10);
    px(ctx, 19, 8, '#312e81', 10, 10);
    px(ctx, 34, 8, '#581c87', 10, 10);
    px(ctx, 22, 3, af === 0 ? '#a855f7' : '#f43f5e', 4, 4);
  } else if (kind === 'shadow_altar') {
    fillEllipse(ctx, 18, 40, 15, 5, 'rgba(12,4,24,0.45)');
    px(ctx, 7, 11, '#090512', 22, 30);
    px(ctx, 8, 12, '#1f1035', 20, 28);
    px(ctx, 10, 14, '#3b1c5e', 16, 24);
    fillEllipse(ctx, 18, 16, 8, 8, af === 0 ? '#7e22ce' : '#be123c');
    fillEllipse(ctx, 18, 16, 4, 4, '#f5d0fe');
  } else if (kind === 'underground_ring') {
    fillEllipse(ctx, 24, 20, 22, 14, '#090d16');
    fillEllipse(ctx, 24, 20, 21, 13, '#0f172a');
    fillEllipse(ctx, 24, 20, 18, 11, '#1e293b');
    fillEllipse(ctx, 24, 20, 13, 8, af === 0 ? '#0284c7' : '#7c3aed');
    fillEllipse(ctx, 24, 20, 10, 6, '#090d16');
  } else if (kind === 'locked_gate') {
    px(ctx, 2, 32, 'rgba(10,16,30,0.34)', 24, 4);
    px(ctx, 3, 4, '#0f172a', 22, 30);
    px(ctx, 5, 6, '#334155', 18, 26);
    for (let bx = 7; bx <= 19; bx += 4) {
      px(ctx, bx, 6, '#94a3b8', 2, 26);
    }
    px(ctx, 4, 14, '#e8b931', 20, 4);
    px(ctx, 11, 13, '#fef08a', 6, 7);
    px(ctx, 13, 15, '#1e293b', 2, 3);
  } else if (kind === 'rune_pedestal') {
    fillEllipse(ctx, 12, 31, 9, 3, 'rgba(10,16,30,0.34)');
    px(ctx, 4, 13, '#0f0c1d', 16, 19);
    px(ctx, 5, 14, '#1e1b2e', 14, 18);
    px(ctx, 6, 15, '#4c436e', 12, 16);
    px(ctx, 7, 15, '#8678b5', 4, 14);
    px(ctx, 4, 12, '#64598c', 16, 4);
    px(ctx, 9, 4 - af, '#a855f7', 6, 7);
    px(ctx, 10, 5 - af, '#fef08a', 4, 4);
  } else if (kind === 'lab_console') {
    px(ctx, 3, 32, 'rgba(10,16,30,0.34)', 24, 4);
    px(ctx, 4, 8, '#0f172a', 22, 26);
    px(ctx, 5, 9, '#334155', 20, 24);
    px(ctx, 7, 10, '#0284c7', 16, 10);
    px(ctx, 9, 12, af === 0 ? '#7dd3fc' : '#fef08a', 12, 4);
    px(ctx, 7, 23, '#22c55e', 4, 2);
    px(ctx, 13, 23, '#38bdf8', 4, 2);
    px(ctx, 19, 23, '#ef4444', 4, 2);
  } else if (kind === 'holo_projector') {
    fillEllipse(ctx, 15, 34, 11, 3, 'rgba(10,16,30,0.36)');
    px(ctx, 6, 22, '#0f172a', 18, 12);
    px(ctx, 8, 24, '#334155', 14, 8);
    fillEllipse(ctx, 15, 22, 6, 3, '#38bdf8');
    px(ctx, 11, 8 - af, 'rgba(56,189,248,0.68)', 8, 14);
    px(ctx, 12, 10 - af, '#e0f2fe', 6, 8);
  } else if (kind === 'stadium_spotlight') {
    fillEllipse(ctx, 11, 39, 8, 3, 'rgba(10,16,30,0.34)');
    px(ctx, 9, 16, '#1e293b', 4, 23);
    px(ctx, 4, 5, '#0f172a', 14, 12);
    px(ctx, 6, 7, af === 0 ? '#fef08a' : '#7dd3fc', 10, 8);
    px(ctx, 8, 8, '#ffffff', 5, 4);
  } else if (kind === 'secret_arch_vine') {
    px(ctx, 2, 12, '#0f172a', 8, 26);
    px(ctx, 3, 13, '#64748b', 6, 24);
    px(ctx, 38, 12, '#0f172a', 8, 26);
    px(ctx, 39, 13, '#64748b', 6, 24);
    px(ctx, 2, 4, '#14331a', 44, 12);
    px(ctx, 4, 6, '#26612b', 40, 8);
    px(ctx, 8, 7, '#4aa349', 26, 4);
    px(ctx, 12, 13, '#26612b', 5, 8);
    px(ctx, 31, 13, '#26612b', 5, 10);
  } else if (kind === 'commuter_train') {
    px(ctx, 4, 42, 'rgba(10,16,28,0.42)', 136, 6);
    px(ctx, 4, 8, '#0f172a', 136, 36);
    px(ctx, 6, 10, '#e2e8f0', 132, 32);
    px(ctx, 6, 10, '#94a3b8', 132, 4);
    px(ctx, 6, 25, '#16a34a', 132, 6);
    px(ctx, 6, 31, '#15803d', 132, 3);
    for (let wx = 12; wx < 130; wx += 18) {
      px(ctx, wx, 15, '#0f172a', 12, 9);
      px(ctx, wx + 1, 16, '#7dd3fc', 10, 7);
      px(ctx, wx + 2, 16, '#e0f2fe', 4, 3);
    }
    px(ctx, 128, 24, '#fef08a', 6, 6);
    px(ctx, 10, 24, '#ef4444', 4, 5);
  } else if (kind === 'traffic_light') {
    fillEllipse(ctx, 10, 41, 6, 2, 'rgba(10,16,28,0.34)');
    px(ctx, 8, 18, '#334155', 4, 24);
    px(ctx, 5, 4, '#0f172a', 10, 20);
    px(ctx, 7, 6, af === 0 ? '#ef4444' : '#7f1d1d', 6, 4);
    px(ctx, 7, 11, '#78350f', 6, 4);
    px(ctx, 7, 16, af === 1 ? '#22c55e' : '#14532d', 6, 4);
  } else if (kind === 'fire_hydrant') {
    fillEllipse(ctx, 9, 24, 6, 2, 'rgba(10,16,28,0.3)');
    px(ctx, 5, 7, '#7f1d1d', 8, 17);
    px(ctx, 6, 8, '#ef4444', 6, 15);
    px(ctx, 3, 11, '#dc2626', 12, 4);
    px(ctx, 6, 5, '#fca5a5', 6, 2);
  } else if (kind === 'trash_bin') {
    fillEllipse(ctx, 10, 24, 6, 2, 'rgba(10,16,28,0.3)');
    px(ctx, 4, 7, '#1e293b', 12, 17);
    px(ctx, 5, 8, '#475569', 10, 15);
    px(ctx, 3, 5, '#64748b', 14, 3);
    px(ctx, 7, 12, '#38bdf8', 6, 5);
  } else if (kind === 'billboard_kaiba') {
    px(ctx, 10, 32, '#1e293b', 6, 14);
    px(ctx, 48, 32, '#1e293b', 6, 14);
    px(ctx, 4, 4, '#090d16', 56, 30);
    px(ctx, 6, 6, '#0f172a', 52, 26);
    px(ctx, 8, 8, af === 0 ? '#0284c7' : '#1d4ed8', 48, 22);
    px(ctx, 12, 11, '#38bdf8', 18, 6);
    px(ctx, 14, 19, '#fde047', 34, 4);
    px(ctx, 36, 10, '#f8fafc', 16, 8);
  } else if (kind === 'ramen_stand') {
    px(ctx, 3, 36, 'rgba(10,16,28,0.38)', 48, 5);
    px(ctx, 5, 16, '#451a03', 44, 22);
    px(ctx, 7, 22, '#92400e', 40, 15);
    px(ctx, 5, 5, '#7f1d1d', 44, 13);
    for (let nx = 7; nx < 45; nx += 10) {
      px(ctx, nx, 13, '#dc2626', 8, 7);
      px(ctx, nx + 2, 15, '#fef3c7', 4, 3);
    }
    px(ctx, 12, 21, '#f8fafc', 10, 5);
    px(ctx, 26, 19, af === 0 ? '#fde68a' : '#fffbeb', 10, 6);
    px(ctx, 42, 9, af === 0 ? '#f97316' : '#facc15', 4, 6);
  } else if (kind === 'train_luggage_rack') {
    px(ctx, 2, 22, 'rgba(10,16,28,0.34)', 32, 4);
    px(ctx, 3, 7, '#2e1d12', 30, 17);
    px(ctx, 4, 8, '#78350f', 28, 15);
    px(ctx, 4, 8, '#d97706', 28, 2);
    // Crimson hard-shell suitcase + silver card briefcases + gold latches
    px(ctx, 6, 3, '#7f1d1d', 11, 11);
    px(ctx, 7, 4, '#dc2626', 9, 8);
    px(ctx, 10, 2, '#facc15', 3, 2);
    px(ctx, 19, 4, '#1e3a8a', 11, 10);
    px(ctx, 20, 5, '#3b82f6', 9, 7);
    px(ctx, 23, 3, '#e2e8f0', 3, 2);
    px(ctx, 9, 14, '#cbd5e1', 16, 6);
    px(ctx, 11, 15, '#94a3b8', 12, 4);
    px(ctx, 15, 13, '#facc15', 4, 2);
  } else if (kind === 'archive_terminal') {
    px(ctx, 4, 34, 'rgba(10,16,32,0.36)', 24, 5);
    px(ctx, 5, 5, '#090d16', 22, 32);
    px(ctx, 6, 6, '#1e293b', 20, 30);
    px(ctx, 8, 8, af === 0 ? '#0ea5e9' : '#0284c7', 16, 13);
    px(ctx, 10, 10, '#e0f2fe', 11, 3);
    px(ctx, 10, 15, '#7dd3fc', 8, 2);
    px(ctx, 8, 24, '#38bdf8', 5, 2);
    px(ctx, 15, 24, '#22c55e', 4, 2);
    px(ctx, 21, 24, '#f59e0b', 3, 2);
  } else if (kind === 'meridian_node') {
    fillEllipse(ctx, 15, 36, 11, 4, 'rgba(8,14,28,0.42)');
    px(ctx, 6, 14, '#090d16', 18, 24);
    px(ctx, 7, 15, '#1e293b', 16, 22);
    px(ctx, 9, 17, '#0f172a', 12, 16);
    fillEllipse(ctx, 15, 13 - af, 6, 6, af === 0 ? '#38bdf8' : '#a855f7');
    fillEllipse(ctx, 15, 13 - af, 3, 3, '#f8fafc');
  } else if (kind === 'rose_trellis') {
    fillEllipse(ctx, 18, 39, 14, 4, 'rgba(10,16,32,0.28)');
    px(ctx, 6, 8, '#1e293b', 4, 32);
    px(ctx, 7, 9, '#f8fafc', 2, 30);
    px(ctx, 26, 8, '#1e293b', 4, 32);
    px(ctx, 27, 9, '#f8fafc', 2, 30);
    px(ctx, 4, 4, '#1e293b', 28, 6);
    px(ctx, 5, 5, '#ffffff', 26, 4);
    for (let y = 7; y < 35; y += 6) {
      px(ctx, 6, y, '#14532d', 5, 4);
      px(ctx, 25, y + 2, '#166534', 5, 4);
    }
    px(ctx, 10, 4, '#166534', 16, 6);
    for (const [rx, ry] of [[8, 11], [27, 15], [14, 5], [21, 7], [7, 25], [26, 28]]) {
      px(ctx, rx, ry, '#e11d48', 3, 3);
      px(ctx, rx + 1, ry + 1, '#fda4af', 1, 1);
    }
  } else if (kind === 'academy_crest_pillar') {
    fillEllipse(ctx, 13, 44, 11, 4, 'rgba(10,16,32,0.34)');
    px(ctx, 4, 34, '#0f172a', 18, 11);
    px(ctx, 5, 35, '#94a3b8', 16, 9);
    px(ctx, 7, 12, '#0f172a', 12, 23);
    px(ctx, 8, 13, '#f1f5f9', 10, 21);
    px(ctx, 8, 13, '#ffffff', 4, 21);
    // Tri-dorm emblem crest
    px(ctx, 9, 18, '#c9232c', 2, 6);
    px(ctx, 12, 18, '#eab308', 2, 6);
    px(ctx, 15, 18, '#2563eb', 2, 6);
    px(ctx, 6, 4, '#0f172a', 14, 9);
    px(ctx, 7, 5, '#e8b931', 12, 7);
    px(ctx, 10, 2, '#fef08a', 6, 4);
  } else if (kind === 'duel_ring_beacon') {
    fillEllipse(ctx, 11, 30, 8, 3, 'rgba(10,16,32,0.3)');
    px(ctx, 6, 14, '#0f172a', 10, 17);
    px(ctx, 7, 15, '#334155', 8, 15);
    px(ctx, 8, 15, '#94a3b8', 3, 14);
    px(ctx, 5, 6, '#0f172a', 12, 9);
    px(ctx, 6, 7, af === 0 ? '#38bdf8' : '#0284c7', 10, 7);
    px(ctx, 8, 8, '#e0f2fe', 6, 3);
  } else if (kind === 'beach_hut') {
    fillEllipse(ctx, 28, 43, 24, 5, 'rgba(10,16,32,0.34)');
    px(ctx, 8, 18, '#78350f', 40, 24);
    px(ctx, 10, 20, '#b45309', 36, 20);
    // Shaded service window & wooden counter
    px(ctx, 14, 24, '#0f172a', 20, 10);
    px(ctx, 15, 25, '#fef3c7', 18, 8);
    px(ctx, 12, 33, '#d97706', 24, 4);
    // Surfboard leaning on side
    px(ctx, 42, 18, '#38bdf8', 5, 22);
    px(ctx, 44, 20, '#fef08a', 1, 18);
    // Palm-thatch pitched roof
    px(ctx, 4, 12, '#713f12', 48, 8);
    px(ctx, 8, 7, '#a16207', 40, 6);
    px(ctx, 12, 4, '#ca8a04', 32, 4);
  } else if (kind === 'bookshelf_lore') {
    fillEllipse(ctx, 19, 44, 16, 4, 'rgba(10,16,32,0.32)');
    px(ctx, 3, 4, '#1e1b4b', 32, 40);
    px(ctx, 5, 6, '#78350f', 28, 36);
    for (let sy = 8; sy < 38; sy += 10) {
      px(ctx, 7, sy, '#451a03', 24, 7);
      px(ctx, 8, sy + 1, '#dc2626', 3, 5);
      px(ctx, 12, sy + 1, '#eab308', 4, 5);
      px(ctx, 17, sy + 1, '#2563eb', 3, 5);
      px(ctx, 22, sy + 1, '#38bdf8', 5, 5);
    }
    px(ctx, 14, 2, '#e8b931', 10, 3);
  } else if (kind === 'bed_personal') {
    fillEllipse(ctx, 17, 43, 14, 4, 'rgba(10,16,32,0.28)');
    px(ctx, 4, 6, '#1e293b', 26, 36);
    px(ctx, 6, 8, '#78350f', 22, 6);
    px(ctx, 6, 14, '#f8fafc', 22, 10);
    px(ctx, 9, 15, '#e2e8f0', 16, 6);
    px(ctx, 6, 22, '#2563eb', 22, 18);
    px(ctx, 6, 22, '#60a5fa', 22, 4);
  } else if (kind === 'volcano_smoke_vent') {
    fillEllipse(ctx, 16, 30, 13, 5, '#451a03');
    fillEllipse(ctx, 16, 28, 10, 4, '#7f1d1d');
    fillEllipse(ctx, 16, 27, 6, 3, af === 0 ? '#f97316' : '#facc15');
    // Rising volcanic smoke puffs
    fillEllipse(ctx, 14 + af * 2, 18 - af * 3, 6, 4, 'rgba(148,163,184,0.65)');
    fillEllipse(ctx, 18 - af * 2, 10 - af * 2, 5, 3, 'rgba(203,213,225,0.5)');
  } else if (kind === 'stair_up' || kind === 'stair_down') {
    const isUp = kind === 'stair_up';
    px(ctx, 2, 2, '#0f172a', 26, 28);
    px(ctx, 4, 4, '#cbd5e1', 22, 24);
    for (let i = 0; i < 6; i++) {
      const sy = 5 + i * 4;
      px(ctx, 5, sy, i % 2 === 0 ? '#f8fafc' : '#94a3b8', 20, 3);
      px(ctx, 5, sy + 2, '#475569', 20, 1);
    }
    // Brass handrails & subtle directional arrow
    px(ctx, 3, 3, '#d97706', 2, 26);
    px(ctx, 25, 3, '#d97706', 2, 26);
    px(ctx, 13, isUp ? 6 : 20, '#0284c7', 4, 5);
    px(ctx, 11, isUp ? 8 : 19, '#0284c7', 8, 2);
  } else if (kind === 'spiral_stair') {
    fillEllipse(ctx, 16, 35, 13, 4, 'rgba(10,16,32,0.34)');
    px(ctx, 14, 4, '#0f172a', 4, 32);
    px(ctx, 15, 5, '#e8b931', 2, 30);
    for (let i = 0; i < 5; i++) {
      const sy = 8 + i * 5;
      const sx = i % 2 === 0 ? 4 : 15;
      px(ctx, sx, sy, '#1e293b', 12, 4);
      px(ctx, sx + 1, sy + 1, '#e2e8f0', 10, 2);
    }
  } else if (kind === 'elevator_door') {
    px(ctx, 2, 2, '#0f172a', 28, 38);
    px(ctx, 4, 4, '#94a3b8', 24, 34);
    px(ctx, 6, 10, '#0f172a', 20, 28);
    // Double brushed-steel sliding lift doors
    px(ctx, 7, 11, '#cbd5e1', 8, 26);
    px(ctx, 17, 11, '#cbd5e1', 8, 26);
    px(ctx, 15, 11, '#1e293b', 2, 26);
    // Glowing floor indicator panel above door
    px(ctx, 10, 4, '#090d16', 12, 5);
    px(ctx, 12 + af * 4, 5, '#38bdf8', 3, 3);
  } else if (kind === 'escalator_up' || kind === 'escalator_down') {
    px(ctx, 2, 2, '#0f172a', 24, 38);
    px(ctx, 4, 4, '#334155', 20, 34);
    px(ctx, 3, 3, '#1e293b', 3, 36);
    px(ctx, 22, 3, '#1e293b', 3, 36);
    px(ctx, 4, 3, '#38bdf8', 1, 36);
    px(ctx, 23, 3, '#38bdf8', 1, 36);
    const stepShift = (kind === 'escalator_up' ? -af : af) * 2;
    for (let y = 6; y < 36; y += 5) {
      px(ctx, 7, y + stepShift, '#cbd5e1', 14, 2);
      px(ctx, 7, y + stepShift + 2, '#64748b', 14, 1);
    }
  } else if (kind === 'ladder_prop') {
    px(ctx, 4, 2, '#451a03', 3, 40);
    px(ctx, 15, 2, '#451a03', 3, 40);
    px(ctx, 5, 3, '#b45309', 1, 38);
    px(ctx, 16, 3, '#b45309', 1, 38);
    for (let y = 6; y < 40; y += 6) {
      px(ctx, 6, y, '#78350f', 10, 3);
      px(ctx, 6, y, '#fbbf24', 10, 1);
    }
  } else if (kind === 'scaffolding_prop') {
    px(ctx, 2, 4, '#334155', 3, 40);
    px(ctx, 39, 4, '#334155', 3, 40);
    px(ctx, 2, 8, '#eab308', 40, 4);
    px(ctx, 2, 24, '#eab308', 40, 4);
    for (let i = 0; i < 6; i++) {
      px(ctx, 6 + i * 5, 12 + i * 2, '#94a3b8', 2, 2);
      px(ctx, 36 - i * 5, 12 + i * 2, '#94a3b8', 2, 2);
    }
  } else if (kind === 'balcony_railing') {
    px(ctx, 0, 6, '#0f172a', 36, 4);
    px(ctx, 1, 7, '#f8fafc', 34, 2);
    for (let x = 3; x < 34; x += 6) {
      px(ctx, x, 10, '#64748b', 2, 9);
    }
    px(ctx, 0, 18, '#334155', 36, 3);
  } else if (kind === 'trophy_pedestal') {
    fillEllipse(ctx, 12, 33, 9, 3, 'rgba(10,16,32,0.3)');
    px(ctx, 6, 16, '#1e293b', 12, 17);
    px(ctx, 7, 17, '#e2e8f0', 10, 15);
    px(ctx, 8, 6, '#b45309', 8, 8);
    px(ctx, 9, 5, '#fde047', 6, 7);
    px(ctx, 10, 14, '#f59e0b', 4, 3);
  } else if (kind === 'duel_poster') {
    px(ctx, 3, 2, '#0f172a', 18, 22);
    px(ctx, 5, 4, '#1d4ed8', 14, 18);
    px(ctx, 7, 6, '#facc15', 10, 7);
    px(ctx, 8, 14, '#ef4444', 8, 6);
  } else if (kind === 'tea_table') {
    fillEllipse(ctx, 17, 25, 14, 4, 'rgba(10,16,32,0.28)');
    fillEllipse(ctx, 17, 15, 13, 8, '#f8fafc');
    fillEllipse(ctx, 17, 14, 11, 6, '#fecdd3');
    px(ctx, 15, 11, '#ffffff', 4, 4);
    px(ctx, 10, 14, '#38bdf8', 3, 2);
    px(ctx, 21, 14, '#38bdf8', 3, 2);
  } else if (kind === 'curry_pot') {
    fillEllipse(ctx, 13, 27, 10, 3, 'rgba(10,16,32,0.32)');
    px(ctx, 5, 12, '#334155', 16, 14);
    px(ctx, 6, 11, '#eab308', 14, 4);
    px(ctx, 9 + af * 2, 4, 'rgba(255,255,255,0.75)', 4, 4);
  } else if (kind === 'deck_case_personal') {
    fillEllipse(ctx, 11, 21, 8, 3, 'rgba(10,16,32,0.28)');
    px(ctx, 4, 8, '#0f172a', 14, 13);
    px(ctx, 5, 9, '#b91c1c', 12, 11);
    px(ctx, 8, 13, '#fde047', 6, 3);
  } else if (kind === 'sofa_red' || kind === 'sofa_blue' || kind === 'sofa_cream') {
    const [out, main, hi, shadow] =
      kind === 'sofa_red'
        ? ['#450a0a', '#dc2626', '#f87171', '#991b1b']
        : kind === 'sofa_blue'
          ? ['#172554', '#2563eb', '#60a5fa', '#1e40af']
          : ['#451a03', '#fef3c7', '#ffffff', '#d6d3d1'];
    fillEllipse(ctx, 22, 25, 20, 4, 'rgba(10,16,32,0.3)');
    px(ctx, 2, 4, out, 40, 21);
    px(ctx, 4, 6, shadow, 36, 10);
    px(ctx, 5, 6, main, 34, 8);
    px(ctx, 6, 7, hi, 32, 2);
    // Seat cushions & armrests
    px(ctx, 3, 12, out, 6, 12);
    px(ctx, 35, 12, out, 6, 12);
    px(ctx, 4, 13, main, 4, 9);
    px(ctx, 36, 13, main, 4, 9);
    px(ctx, 9, 14, main, 12, 8);
    px(ctx, 23, 14, main, 12, 8);
    px(ctx, 10, 15, hi, 10, 2);
    px(ctx, 24, 15, hi, 10, 2);
    px(ctx, 6, 23, '#451a03', 4, 3);
    px(ctx, 34, 23, '#451a03', 4, 3);
  } else if (kind === 'armchair') {
    fillEllipse(ctx, 13, 25, 10, 3, 'rgba(10,16,32,0.28)');
    px(ctx, 2, 5, '#1e293b', 22, 20);
    px(ctx, 4, 7, '#0f766e', 18, 16);
    px(ctx, 6, 8, '#2dd4bf', 14, 3);
    px(ctx, 3, 13, '#115e59', 4, 9);
    px(ctx, 19, 13, '#115e59', 4, 9);
    px(ctx, 7, 15, '#14b8a6', 12, 6);
    px(ctx, 5, 23, '#451a03', 3, 3);
    px(ctx, 18, 23, '#451a03', 3, 3);
  } else if (kind === 'coffee_table') {
    fillEllipse(ctx, 17, 21, 14, 3, 'rgba(10,16,32,0.26)');
    px(ctx, 3, 7, '#451a03', 28, 11);
    px(ctx, 4, 8, '#b45309', 26, 8);
    px(ctx, 5, 8, '#f59e0b', 24, 2);
    // Card mat & teacup on coffee table
    px(ctx, 8, 10, '#38bdf8', 7, 4);
    px(ctx, 21, 10, '#ffffff', 4, 3);
    px(ctx, 6, 17, '#451a03', 3, 5);
    px(ctx, 25, 17, '#451a03', 3, 5);
  } else if (kind === 'dining_table') {
    fillEllipse(ctx, 23, 29, 20, 4, 'rgba(10,16,32,0.3)');
    px(ctx, 4, 6, '#362010', 38, 18);
    px(ctx, 5, 7, '#a16207', 36, 14);
    px(ctx, 6, 8, '#facc15', 34, 2);
    // Tablecloth runner & plates
    px(ctx, 18, 7, '#f8fafc', 10, 14);
    px(ctx, 10, 11, '#ffffff', 5, 4);
    px(ctx, 31, 11, '#ffffff', 5, 4);
    px(ctx, 8, 24, '#451a03', 4, 6);
    px(ctx, 34, 24, '#451a03', 4, 6);
  } else if (kind === 'kitchen_counter' || kind === 'stove_counter') {
    fillEllipse(ctx, 22, 31, 19, 3, 'rgba(10,16,32,0.28)');
    px(ctx, 2, 6, '#1e293b', 40, 25);
    px(ctx, 3, 7, '#f1f5f9', 38, 7);
    px(ctx, 3, 14, '#92400e', 38, 16);
    px(ctx, 5, 16, '#b45309', 16, 12);
    px(ctx, 23, 16, '#b45309', 16, 12);
    if (kind === 'stove_counter') {
      px(ctx, 7, 8, '#1e293b', 10, 5);
      px(ctx, 22, 8, '#1e293b', 10, 5);
      px(ctx, 9, 9, '#ef4444', 6, 3);
      px(ctx, 24, 9, '#f97316', 6, 3);
    } else {
      px(ctx, 10, 8, '#94a3b8', 12, 4);
      px(ctx, 15, 4, '#cbd5e1', 3, 5);
      px(ctx, 28, 7, '#fbbf24', 8, 5);
    }
  } else if (kind === 'fridge') {
    fillEllipse(ctx, 13, 41, 10, 3, 'rgba(10,16,32,0.3)');
    px(ctx, 3, 4, '#1e293b', 20, 37);
    px(ctx, 4, 5, '#f8fafc', 18, 35);
    px(ctx, 5, 6, '#ffffff', 6, 32);
    px(ctx, 4, 18, '#64748b', 18, 2);
    px(ctx, 18, 9, '#475569', 2, 7);
    px(ctx, 18, 22, '#475569', 2, 11);
  } else if (kind === 'wardrobe' || kind === 'dresser') {
    const isTall = kind === 'wardrobe';
    const topY = isTall ? 4 : 6;
    const hPx = isTall ? 39 : 25;
    fillEllipse(ctx, 16, isTall ? 43 : 31, 13, 3, 'rgba(10,16,32,0.3)');
    px(ctx, 3, topY, '#2e1b0e', 26, hPx);
    px(ctx, 4, topY + 1, '#92400e', 24, hPx - 3);
    px(ctx, 5, topY + 2, '#b45309', 10, hPx - 6);
    px(ctx, 17, topY + 2, '#b45309', 10, hPx - 6);
    px(ctx, 14, topY + 10, '#facc15', 2, 3);
    px(ctx, 16, topY + 10, '#facc15', 2, 3);
  } else if (kind === 'vanity_mirror') {
    fillEllipse(ctx, 14, 39, 11, 3, 'rgba(10,16,32,0.26)');
    px(ctx, 5, 4, '#451a03', 18, 20);
    px(ctx, 7, 6, '#bae6fd', 14, 16);
    px(ctx, 8, 7, '#ffffff', 4, 11);
    px(ctx, 3, 24, '#78350f', 22, 14);
    px(ctx, 4, 25, '#f59e0b', 20, 3);
    px(ctx, 11, 29, '#f472b6', 6, 4);
  } else if (kind === 'washroom_sink') {
    fillEllipse(ctx, 14, 33, 11, 3, 'rgba(10,16,32,0.26)');
    px(ctx, 5, 4, '#334155', 18, 13);
    px(ctx, 6, 5, '#e0f2fe', 16, 11);
    px(ctx, 7, 6, '#ffffff', 4, 8);
    px(ctx, 3, 18, '#64748b', 22, 15);
    px(ctx, 4, 19, '#f8fafc', 20, 6);
    px(ctx, 8, 20, '#38bdf8', 12, 3);
    px(ctx, 13, 15, '#94a3b8', 2, 5);
  } else if (kind === 'shower_stall') {
    fillEllipse(ctx, 17, 41, 14, 3, 'rgba(10,16,32,0.26)');
    px(ctx, 3, 4, '#334155', 28, 37);
    px(ctx, 4, 5, '#bae6fd', 26, 33);
    px(ctx, 6, 7, '#e0f2fe', 9, 28);
    px(ctx, 18, 5, '#64748b', 2, 33);
    px(ctx, 12, 9, '#94a3b8', 6, 3);
    px(ctx, 3, 37, '#e2e8f0', 28, 4);
  } else if (kind === 'locker_bank') {
    fillEllipse(ctx, 21, 41, 18, 3, 'rgba(10,16,32,0.3)');
    px(ctx, 2, 4, '#0f172a', 38, 37);
    for (let lx = 4; lx < 36; lx += 12) {
      px(ctx, lx, 6, '#1d4ed8', 10, 33);
      px(ctx, lx + 1, 7, '#60a5fa', 3, 30);
      px(ctx, lx + 2, 10, '#0f172a', 6, 3);
      px(ctx, lx + 7, 21, '#facc15', 2, 4);
    }
  } else if (kind === 'duel_table' || kind === 'holo_table') {
    const isHolo = kind === 'holo_table';
    fillEllipse(ctx, 21, 27, 18, 4, 'rgba(10,16,32,0.3)');
    px(ctx, 3, 6, '#0f172a', 36, 18);
    px(ctx, 4, 7, isHolo ? '#1e3a8a' : '#78350f', 34, 15);
    px(ctx, 6, 9, isHolo ? '#0284c7' : '#15803d', 30, 11);
    px(ctx, 6, 14, isHolo ? '#7dd3fc' : '#facc15', 30, 1);
    px(ctx, 10, 10, '#ffffff', 4, 3);
    px(ctx, 28, 16, '#ffffff', 4, 3);
    px(ctx, 7, 24, '#1e293b', 4, 5);
    px(ctx, 31, 24, '#1e293b', 4, 5);
  } else if (kind === 'potted_palm') {
    fillEllipse(ctx, 14, 39, 10, 3, 'rgba(10,16,32,0.28)');
    px(ctx, 8, 27, '#7c2d12', 12, 12);
    px(ctx, 9, 28, '#c2410c', 10, 9);
    px(ctx, 12, 18, '#78350f', 4, 10);
    fillEllipse(ctx, 14, 14, 11, 7, '#15803d');
    fillEllipse(ctx, 10, 11, 6, 4, '#22c55e');
    fillEllipse(ctx, 18, 12, 6, 4, '#4ade80');
  } else if (kind === 'bonsai') {
    fillEllipse(ctx, 12, 25, 9, 3, 'rgba(10,16,32,0.25)');
    px(ctx, 6, 18, '#1e3a8a', 12, 6);
    px(ctx, 7, 19, '#3b82f6', 10, 2);
    px(ctx, 10, 12, '#78350f', 4, 7);
    fillEllipse(ctx, 11, 10, 7, 4, '#15803d');
    fillEllipse(ctx, 15, 13, 5, 3, '#22c55e');
  } else if (kind === 'wall_clock') {
    px(ctx, 3, 3, '#0f172a', 14, 16);
    fillEllipse(ctx, 10, 11, 6, 6, '#e8b931');
    fillEllipse(ctx, 10, 11, 4, 4, '#ffffff');
    px(ctx, 10, 8, '#0f172a', 1, 4);
    px(ctx, 10, 11, '#dc2626', 3, 1);
  } else if (kind === 'wall_banner_gx') {
    px(ctx, 3, 2, '#0f172a', 28, 32);
    px(ctx, 4, 3, '#e8b931', 26, 3);
    px(ctx, 5, 6, '#dc2626', 8, 25);
    px(ctx, 13, 6, '#eab308', 8, 25);
    px(ctx, 21, 6, '#2563eb', 8, 25);
    px(ctx, 11, 13, '#ffffff', 12, 8);
    px(ctx, 13, 15, '#1e3a8a', 8, 4);
  } else if (kind === 'piano_grand') {
    fillEllipse(ctx, 23, 39, 19, 4, 'rgba(10,16,32,0.34)');
    px(ctx, 4, 6, '#090d16', 36, 20);
    px(ctx, 6, 8, '#1e293b', 30, 14);
    px(ctx, 8, 9, '#475569', 16, 4);
    px(ctx, 6, 22, '#f8fafc', 32, 7);
    for (let kx = 8; kx < 36; kx += 4) {
      px(ctx, kx, 22, '#090d16', 2, 4);
    }
    px(ctx, 7, 29, '#090d16', 4, 10);
    px(ctx, 33, 29, '#090d16', 4, 10);
  } else if (kind === 'chess_table') {
    fillEllipse(ctx, 16, 25, 12, 3, 'rgba(10,16,32,0.28)');
    px(ctx, 5, 7, '#451a03', 22, 13);
    px(ctx, 7, 9, '#f8fafc', 18, 9);
    for (let cx = 7; cx < 25; cx += 6) {
      px(ctx, cx, 9, '#1e293b', 3, 4);
      px(ctx, cx + 3, 13, '#1e293b', 3, 5);
    }
    px(ctx, 14, 20, '#451a03', 4, 6);
  } else if (kind === 'lifeguard_tower') {
    fillEllipse(ctx, 21, 58, 17, 4, 'rgba(10,16,32,0.3)');
    // Wooden stilts & bracing
    px(ctx, 9, 34, '#78350f', 4, 24);
    px(ctx, 29, 34, '#78350f', 4, 24);
    px(ctx, 12, 42, '#92400e', 18, 3);
    // White lifeguard cabin with crimson cross
    px(ctx, 6, 12, '#0f172a', 30, 22);
    px(ctx, 7, 13, '#f8fafc', 28, 20);
    px(ctx, 4, 6, '#dc2626', 34, 8);
    px(ctx, 6, 7, '#f87171', 30, 2);
    px(ctx, 13, 18, '#38bdf8', 16, 9);
    px(ctx, 19, 28, '#dc2626', 4, 4);
  } else if (kind === 'surfboard_rack') {
    fillEllipse(ctx, 18, 35, 15, 3, 'rgba(10,16,32,0.26)');
    px(ctx, 4, 26, '#78350f', 28, 8);
    for (const [bx, col, stripe] of [
      [7, '#38bdf8', '#ffffff'],
      [15, '#facc15', '#dc2626'],
      [23, '#f43f5e', '#fef08a'],
    ] as const) {
      px(ctx, bx, 6, '#0f172a', 7, 26);
      px(ctx, bx + 1, 7, col, 5, 24);
      px(ctx, bx + 2, 13, stripe, 3, 10);
    }
  } else if (kind === 'gazebo_pergola') {
    fillEllipse(ctx, 34, 56, 30, 6, 'rgba(10,16,32,0.3)');
    // White columns
    for (const cx of [8, 56]) {
      px(ctx, cx, 22, '#0f172a', 6, 32);
      px(ctx, cx + 1, 22, '#f8fafc', 4, 32);
    }
    // Garden bench inside
    px(ctx, 20, 40, '#78350f', 28, 9);
    px(ctx, 21, 41, '#d97706', 26, 4);
    // Peaked white & sapphire pergola dome roof
    for (let r = 0; r < 20; r++) {
      const hw = Math.max(6, Math.floor((r / 19) * 32));
      px(ctx, 34 - hw - 1, 2 + r, '#0f172a', hw * 2 + 2, 1);
      px(ctx, 34 - hw, 3 + r, r < 5 ? '#1d4ed8' : '#e2e8f0', hw * 2, 1);
    }
    px(ctx, 6, 20, '#e8b931', 56, 3);
  } else if (kind === 'water_cooler') {
    fillEllipse(ctx, 10, 35, 7, 3, 'rgba(10,16,32,0.25)');
    px(ctx, 5, 16, '#0f172a', 10, 19);
    px(ctx, 6, 17, '#f8fafc', 8, 17);
    px(ctx, 6, 4, '#38bdf8', 8, 12);
    px(ctx, 7, 6, '#bae6fd', 4, 8);
    px(ctx, 8, 22, '#2563eb', 2, 2);
    px(ctx, 11, 22, '#dc2626', 2, 2);
  } else if (kind === 'study_carrel') {
    fillEllipse(ctx, 19, 35, 16, 3, 'rgba(10,16,32,0.28)');
    px(ctx, 3, 6, '#451a03', 32, 28);
    px(ctx, 5, 8, '#92400e', 28, 12);
    px(ctx, 5, 20, '#b45309', 28, 6);
    px(ctx, 8, 11, '#fef08a', 6, 6);
    px(ctx, 17, 11, '#38bdf8', 8, 6);
    px(ctx, 14, 27, '#1e3a8a', 10, 6);
  } else if (kind === 'parked_taxi') {
    fillEllipse(ctx, 26, 26, 23, 4, 'rgba(10,16,28,0.42)');
    px(ctx, 4, 11, '#0f172a', 44, 14);
    px(ctx, 5, 12, '#facc15', 42, 12);
    px(ctx, 12, 5, '#0f172a', 26, 9);
    px(ctx, 13, 6, '#facc15', 24, 7);
    px(ctx, 15, 7, '#bae6fd', 20, 5);
    px(ctx, 22, 2, '#fef9c3', 8, 3);
    px(ctx, 6, 17, '#1e293b', 40, 2);
    px(ctx, 9, 22, '#0f172a', 9, 6);
    px(ctx, 34, 22, '#0f172a', 9, 6);
    px(ctx, 12, 24, '#cbd5e1', 3, 2);
    px(ctx, 37, 24, '#cbd5e1', 3, 2);
    px(ctx, 45, 14, '#fef08a', 2, 4);
    px(ctx, 5, 14, '#ef4444', 2, 4);
  } else if (kind === 'parked_limo') {
    fillEllipse(ctx, 33, 26, 30, 4, 'rgba(8,12,24,0.46)');
    px(ctx, 3, 11, '#020617', 60, 14);
    px(ctx, 4, 12, '#1e293b', 58, 12);
    px(ctx, 10, 5, '#020617', 44, 9);
    px(ctx, 11, 6, '#0f172a', 42, 7);
    px(ctx, 14, 7, '#38bdf8', 36, 5);
    px(ctx, 6, 17, '#e8b931', 54, 2);
    px(ctx, 10, 22, '#020617', 9, 6);
    px(ctx, 47, 22, '#020617', 9, 6);
    px(ctx, 13, 24, '#e2e8f0', 3, 2);
    px(ctx, 50, 24, '#e2e8f0', 3, 2);
    px(ctx, 60, 14, '#7dd3fc', 2, 4);
    px(ctx, 4, 14, '#ef4444', 2, 4);
  } else if (kind === 'sphinx_statue') {
    fillEllipse(ctx, 21, 40, 17, 4, 'rgba(20,12,4,0.38)');
    px(ctx, 5, 30, '#451a03', 32, 10);
    px(ctx, 6, 31, '#d97706', 30, 8);
    px(ctx, 9, 14, '#b45309', 24, 18);
    px(ctx, 13, 6, '#facc15', 16, 14);
    px(ctx, 15, 4, '#1e3a8a', 12, 4);
    px(ctx, 17, 10, '#0f172a', 3, 3);
    px(ctx, 22, 10, '#0f172a', 3, 3);
    px(ctx, 19, 16, '#fef08a', 4, 6);
  } else if (kind === 'pharaoh_sarcophagus') {
    fillEllipse(ctx, 17, 44, 14, 4, 'rgba(20,12,4,0.44)');
    px(ctx, 6, 6, '#451a03', 22, 38);
    px(ctx, 8, 8, '#eab308', 18, 34);
    px(ctx, 10, 10, '#1e3a8a', 14, 8);
    px(ctx, 12, 11, '#fef08a', 10, 6);
    px(ctx, 9, 20, '#b45309', 16, 18);
    px(ctx, 12, 22, '#38bdf8', 10, 4);
    px(ctx, 15, 28, '#fef08a', 4, 8);
  } else if (kind === 'maat_scales') {
    fillEllipse(ctx, 18, 36, 14, 4, 'rgba(20,12,4,0.36)');
    px(ctx, 10, 29, '#78350f', 16, 7);
    px(ctx, 16, 9, '#eab308', 4, 21);
    px(ctx, 5, 11, '#fef08a', 26, 2);
    const tilt = af === 0 ? 0 : 2;
    px(ctx, 4, 18 + tilt, '#facc15', 8, 5);
    px(ctx, 24, 20 - tilt, '#38bdf8', 8, 5);
    px(ctx, 7, 13, '#fde047', 1, 6 + tilt);
    px(ctx, 27, 13, '#fde047', 1, 7 - tilt);
  } else if (kind === 'telescope_solid') {
    fillEllipse(ctx, 17, 36, 13, 3, 'rgba(10,16,32,0.32)');
    px(ctx, 15, 18, '#334155', 4, 16);
    px(ctx, 9, 25, '#475569', 6, 10);
    px(ctx, 19, 25, '#475569', 6, 10);
    px(ctx, 6, 13, '#0f172a', 22, 7);
    px(ctx, 7, 14, '#e2e8f0', 18, 5);
    px(ctx, 24, 11, '#eab308', 6, 7);
    px(ctx, 28, 12, af === 0 ? '#38bdf8' : '#7dd3fc', 3, 5);
  } else if (kind === 'star_chart_console') {
    fillEllipse(ctx, 19, 36, 15, 3, 'rgba(10,16,32,0.34)');
    px(ctx, 5, 14, '#0f172a', 28, 22);
    px(ctx, 6, 15, '#1e293b', 26, 19);
    px(ctx, 8, 7, '#090d16', 22, 13);
    px(ctx, 9, 8, '#0284c7', 20, 11);
    px(ctx, 12, 10, af === 0 ? '#fef08a' : '#ffffff', 2, 2);
    px(ctx, 18, 13, '#fde047', 2, 2);
    px(ctx, 24, 10, af === 0 ? '#ffffff' : '#7dd3fc', 2, 2);
  } else if (kind === 'train_conductor_desk') {
    fillEllipse(ctx, 20, 30, 16, 3, 'rgba(10,16,28,0.32)');
    px(ctx, 4, 8, '#3f2210', 32, 22);
    px(ctx, 5, 9, '#78350f', 30, 19);
    px(ctx, 5, 8, '#eab308', 30, 2);
    px(ctx, 9, 5, '#0f172a', 9, 5);
    px(ctx, 10, 6, '#38bdf8', 7, 3);
    px(ctx, 24, 5, '#f8fafc', 7, 4);
  } else if (kind === 'tea_cart') {
    fillEllipse(ctx, 17, 26, 13, 3, 'rgba(10,16,28,0.28)');
    px(ctx, 6, 9, '#78350f', 22, 14);
    px(ctx, 7, 10, '#f8fafc', 20, 4);
    px(ctx, 10, 6, '#e8b931', 5, 5);
    px(ctx, 19, 7, '#dc2626', 5, 4);
    px(ctx, 8, 23, '#0f172a', 4, 4);
    px(ctx, 22, 23, '#0f172a', 4, 4);
  } else if (kind === 'bike_rack') {
    fillEllipse(ctx, 21, 26, 18, 3, 'rgba(10,16,28,0.3)');
    px(ctx, 4, 21, '#475569', 34, 4);
    px(ctx, 7, 8, '#0f172a', 11, 14);
    px(ctx, 9, 10, '#dc2626', 7, 5);
    px(ctx, 8, 17, '#1e293b', 5, 5);
    px(ctx, 15, 17, '#1e293b', 5, 5);
    px(ctx, 24, 8, '#0f172a', 11, 14);
    px(ctx, 26, 10, '#0284c7', 7, 5);
    px(ctx, 25, 17, '#1e293b', 5, 5);
    px(ctx, 32, 17, '#1e293b', 5, 5);
  }

  propCache.set(key, canvas);
  return { canvas, anchorX: ax, anchorY: ay };
}
