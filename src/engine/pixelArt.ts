/**
 * Low-level crisp 16-bit pixel-art drawing utilities & hue-shifted color ramps.
 * Every helper operates on integer pixel coordinates with zero anti-aliasing.
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface ColorRamp {
  outline: string;
  deep: string;
  shadow: string;
  base: string;
  light: string;
  highlight: string;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/** Mix color A toward B by t (0..1) */
export function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(
    ca.r + (cb.r - ca.r) * t,
    ca.g + (cb.g - ca.g) * t,
    ca.b + (cb.b - ca.b) * t
  );
}

/** Quantizes a hex color to authentic 15-bit (5 bits/channel) GBC/GBA hardware RGB steps */
export function snap5Bit(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const q = (v: number) => Math.min(248, Math.round(v / 8) * 8);
  return rgbToHex(q(r), q(g), q(b));
}

/**
 * Creates a high-contrast GBC-inked × GBA-hue-shifted color ramp.
 * Warm highlights shift toward crisp cream-gold; cool shadows shift toward deep indigo/plum
 * with bold near-black outlines inspired by Konami GBC/DS handheld sprites.
 */
export function makeRamp(baseHex: string, warmShadow = false): ColorRamp {
  const shadowTarget = warmShadow ? '#6e2808' : '#140f2e';
  const deepTarget = warmShadow ? '#2d0e04' : '#080614';
  const lightTarget = '#fff8d0';
  return {
    outline: snap5Bit(mixHex(baseHex, '#040408', 0.88)),
    deep: snap5Bit(mixHex(baseHex, deepTarget, 0.62)),
    shadow: snap5Bit(mixHex(baseHex, shadowTarget, 0.36)),
    base: snap5Bit(baseHex),
    light: snap5Bit(mixHex(baseHex, lightTarget, 0.28)),
    highlight: snap5Bit(mixHex(baseHex, '#ffffff', 0.56)),
  };
}

export function createPixelCanvas(w: number, h: number): {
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

/** Crisp integer pixel plot */
export function px(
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

/** Draw an ASCII pixel grid with a palette map */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rows: string[],
  palette: Record<string, string>,
  flipX = false
): void {
  const h = rows.length;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    const w = row.length;
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const dx = flipX ? ox + (w - 1 - x) : ox + x;
      ctx.fillRect(Math.floor(dx), Math.floor(oy + y), 1, 1);
    }
  }
}

/** Add a crisp 1px dark outline around non-transparent pixels on a canvas */
export function applyPixelOutline(
  canvas: HTMLCanvasElement,
  outlineColor = '#11121b',
  corners = false
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const srcCtx = canvas.getContext('2d')!;
  const img = srcCtx.getImageData(0, 0, w, h);
  const data = img.data;

  const out = createPixelCanvas(w, h);
  const octx = out.ctx;
  octx.fillStyle = outlineColor;

  const isOpaque = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return data[(y * w + x) * 4 + 3] > 128;
  };

  const dirs = corners
    ? [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]
    : [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(x, y)) continue;
      for (let d = 0; d < dirs.length; d++) {
        if (isOpaque(x + dirs[d][0], y + dirs[d][1])) {
          octx.fillRect(x, y, 1, 1);
          break;
        }
      }
    }
  }

  octx.drawImage(canvas, 0, 0);
  return out.canvas;
}

/** Draw a filled pixel ellipse */
export function fillEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
): void {
  ctx.fillStyle = color;
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/** Deterministic integer hash for organic pixel texture variance */
export function hash2d(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** Checkerboard 50% dither fill inside a rect */
export function ditherRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  phase = 0
): void {
  ctx.fillStyle = color;
  for (let py = y; py < y + h; py++) {
    for (let pxX = x; pxX < x + w; pxX++) {
      if (((pxX + py + phase) & 1) === 0) {
        ctx.fillRect(pxX, py, 1, 1);
      }
    }
  }
}
