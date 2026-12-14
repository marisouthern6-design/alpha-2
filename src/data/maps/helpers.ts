/**
 * Organic Procedural Terrain & Architecture Map Builders
 * Replaces rigid flat-box corridors with winding roads, curved coastlines,
 * multi-variant foliage scatter, and clean interior shells.
 */

import type { TileType } from '../../types/game';

export function fillGrid(w: number, h: number, base: TileType): TileType[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => base));
}

export function paintRect(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileType
): void {
  for (let py = y; py < y + h; py++) {
    if (py < 0 || py >= grid.length) continue;
    for (let px = x; px < x + w; px++) {
      if (px < 0 || px >= grid[0].length) continue;
      grid[py][px] = tile;
    }
  }
}

export function paintEllipse(
  grid: TileType[][],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tile: TileType
): void {
  const minX = Math.max(0, Math.floor(cx - rx));
  const maxX = Math.min(grid[0].length - 1, Math.ceil(cx + rx));
  const minY = Math.max(0, Math.floor(cy - ry));
  const maxY = Math.min(grid.length - 1, Math.ceil(cy + ry));
  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const dx = (px - cx) / Math.max(0.5, rx);
      const dy = (py - cy) / Math.max(0.5, ry);
      if (dx * dx + dy * dy <= 1.0) {
        grid[py][px] = tile;
      }
    }
  }
}

/** Paint a natural winding road or trail connecting waypoints with generous width */
export function paintWindingPath(
  grid: TileType[][],
  points: Array<[number, number]>,
  tile: TileType,
  radius = 1
): void {
  const h = grid.length;
  const w = grid[0].length;
  const stamp = (cx: number, cy: number) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        // Chamfer far corners for organic non-blocky curves when radius >= 2
        if (radius >= 2 && Math.abs(dx) === radius && Math.abs(dy) === radius) continue;
        const px = cx + dx;
        const py = cy + dy;
        if (px >= 0 && px < w && py >= 0 && py < h) {
          grid[py][px] = tile;
        }
      }
    }
  };

  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      stamp(cx, cy);
    }
  }
}

/** Deterministic seeded ground variety so outdoor plains never look flat */
export function seedTerrainVariation(
  grid: TileType[][],
  salt: number,
  opts: {
    flowerChance?: number;
    cloverChance?: number;
    mossChance?: number;
    shellChance?: number;
  } = {}
): void {
  const {
    flowerChance = 0.08,
    cloverChance = 0.14,
    mossChance = 0.04,
    shellChance = 0.1,
  } = opts;
  const h = grid.length;
  const w = grid[0].length;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const hash = (((x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)) >>> 0) % 1000;
      const roll = hash / 1000;
      const cur = grid[y][x];
      if (cur === 'grass') {
        if (roll < flowerChance) {
          grid[y][x] = 'grass_flower';
        } else if (roll < flowerChance + cloverChance) {
          grid[y][x] = 'grass_clover';
        } else if (roll < flowerChance + cloverChance + mossChance) {
          grid[y][x] = 'grass_moss';
        }
      } else if (cur === 'sand' && roll < shellChance) {
        grid[y][x] = 'sand_shell';
      }
    }
  }
}

/** Build crisp interior room shell with windowed upper wall trim */
export function addInteriorShell(
  g: TileType[][],
  W: number,
  H: number,
  windows: number[] = []
): void {
  paintRect(g, 0, 0, W, 2, 'wall_interior_top');
  paintRect(g, 0, 2, W, 1, 'wall_interior');
  paintRect(g, 0, 0, 1, H, 'wall_interior_top');
  paintRect(g, W - 1, 0, 1, H, 'wall_interior_top');
  paintRect(g, 0, H - 1, W, 1, 'wall_interior_top');
  for (const wx of windows) {
    if (wx > 0 && wx < W - 1) g[2][wx] = 'window_interior';
  }
}
