import * as THREE from 'three';
import type { TcgCard } from '../data/tcgCards';

export interface SolidVisionShaderUniforms {
  uTime: { value: number };
  uSpawn: { value: number };
  uDissolve: { value: number };
  uRimColor: { value: THREE.Color };
  uReducedEffects: { value: number };
}

export type RuntimeArtworkState = 'pending' | 'verified' | 'missing';

export interface Card25DTextureBundle {
  artTexture: THREE.Texture;
  cutoutTexture: THREE.Texture;
  midAuraTexture: THREE.Texture;
  isLoadedRealArt: boolean;
  artworkState: RuntimeArtworkState;
  resolvedUrl?: string;
}

const MAX_ART_CACHE = 96;
const artBundleCache = new Map<string, Card25DTextureBundle>();
const runtimeArtworkStatusMap = new Map<string, { state: RuntimeArtworkState; cardName: string; url?: string }>();
const artworkUpdateListeners = new Set<() => void>();
const circleTexCache = new Map<string, THREE.Texture>();
let cachedCardBackTexture: THREE.Texture | null = null;
let cachedGridTexture: THREE.Texture | null = null;

export function subscribeSolidVisionArtworkUpdates(cb: () => void): () => void {
  artworkUpdateListeners.add(cb);
  return () => {
    artworkUpdateListeners.delete(cb);
  };
}

function notifyArtworkUpdated(): void {
  for (const cb of artworkUpdateListeners) {
    try {
      cb();
    } catch {
      // keep diagnostic listeners isolated
    }
  }
}

export function getSolidVisionArtworkDiagnostics(): {
  verifiedCount: number;
  pendingCount: number;
  missingCount: number;
  missingCards: Array<{ passcode: string; name: string }>;
} {
  let verifiedCount = 0;
  let pendingCount = 0;
  const missingCards: Array<{ passcode: string; name: string }> = [];
  for (const [passcode, entry] of runtimeArtworkStatusMap.entries()) {
    if (entry.state === 'verified') verifiedCount += 1;
    else if (entry.state === 'pending') pendingCount += 1;
    else missingCards.push({ passcode, name: entry.cardName });
  }
  return {
    verifiedCount,
    pendingCount,
    missingCount: missingCards.length,
    missingCards,
  };
}

function isDomAvailable(): boolean {
  return typeof document !== 'undefined' && typeof window !== 'undefined';
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (!isDomAvailable()) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function frameColorsForCard(card: TcgCard): { border: string; inner: string; accent: string; badge: string } {
  if (card.category === 'spell') {
    return { border: '#10b981', inner: '#064e3b', accent: '#6ee7b7', badge: 'SPELL' };
  }
  if (card.category === 'trap') {
    return { border: '#ec4899', inner: '#701a75', accent: '#f9a8d4', badge: 'TRAP' };
  }
  if (card.frame === 'fusion') {
    return { border: '#a855f7', inner: '#3b0764', accent: '#e9d5ff', badge: 'FUSION' };
  }
  if (card.frame === 'ritual') {
    return { border: '#3b82f6', inner: '#172554', accent: '#93c5fd', badge: 'RITUAL' };
  }
  if (card.frame === 'normal') {
    return { border: '#eab308', inner: '#422006', accent: '#fef08a', badge: 'NORMAL' };
  }
  return { border: '#f97316', inner: '#431407', accent: '#fed7aa', badge: 'EFFECT' };
}

function buildProceduralCardCanvas(card: TcgCard): HTMLCanvasElement | null {
  const c = makeCanvas(192, 276);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const pal = frameColorsForCard(card);
  const grad = ctx.createLinearGradient(0, 0, 0, 276);
  grad.addColorStop(0, pal.inner);
  grad.addColorStop(0.5, '#0b1324');
  grad.addColorStop(1, pal.inner);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 192, 276);

  // Outer card frame + metallic bevel
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 184, 268);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, 170, 254);

  // Name header bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(18, 18, 156, 24);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 18, 156, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(card.name.slice(0, 20), 24, 34);

  // Central Art Box with Holographic Glyph Crest
  ctx.fillStyle = '#070f1e';
  ctx.fillRect(22, 56, 148, 134);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 56, 148, 134);

  // Radial crest inside art box
  const rad = ctx.createRadialGradient(96, 123, 8, 96, 123, 66);
  rad.addColorStop(0, pal.accent);
  rad.addColorStop(0.5, pal.border);
  rad.addColorStop(1, 'rgba(7, 15, 30, 0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(96, 123, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = 96 + Math.cos(a) * 44;
    const y = 123 + Math.sin(a) * 44;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // Horizontal holographic scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 14; y < 262; y += 6) {
    ctx.fillRect(14, y, 164, 1);
  }

  // Bottom lore/stats strip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(18, 200, 156, 56);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 200, 156, 56);
  ctx.fillStyle = pal.accent;
  ctx.font = 'bold 10px monospace';
  const subLabel =
    card.category === 'monster'
      ? `${card.monsterType ?? 'Monster'} / LV ${card.level ?? 1}`
      : `${card.spellTrapKind ?? 'Normal'} ${pal.badge}`;
  ctx.fillText(subLabel.slice(0, 22), 24, 218);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px monospace';
  const statLine =
    card.category === 'monster' ? `ATK ${card.atk ?? 0}  DEF ${card.def ?? 0}` : 'SOLID VISION';
  ctx.fillText(statLine, 24, 240);

  return c;
}

function buildMidAuraCanvas(card: TcgCard): HTMLCanvasElement | null {
  const c = makeCanvas(160, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const pal = frameColorsForCard(card);
  ctx.clearRect(0, 0, 160, 160);

  const g = ctx.createRadialGradient(80, 80, 16, 80, 80, 76);
  g.addColorStop(0, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.45, pal.accent + 'aa');
  g.addColorStop(0.8, pal.border + '44');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(80, 80, 74, 0, Math.PI * 2);
  ctx.fill();

  // Attribute / archetype geometric energy sigil
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(80, 80, 62, 0, Math.PI * 2);
  ctx.stroke();

  const sides = card.frame === 'fusion' ? 6 : card.frame === 'ritual' ? 5 : 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const x = 80 + Math.cos(a) * 52;
    const y = 80 + Math.sin(a) * 52;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  return c;
}

function buildProceduralCutoutCanvas(card: TcgCard): HTMLCanvasElement | null {
  const c = makeCanvas(160, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const pal = frameColorsForCard(card);
  ctx.clearRect(0, 0, 160, 160);

  // Soft diamond/octagonal silhouette crest so 2.5D cutout layer is never invisible
  const g = ctx.createRadialGradient(80, 80, 10, 80, 80, 70);
  g.addColorStop(0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.55, pal.accent);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(80, 80, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(80, 18);
  ctx.lineTo(132, 62);
  ctx.lineTo(116, 134);
  ctx.lineTo(44, 134);
  ctx.lineTo(28, 62);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = pal.inner;
  ctx.font = 'bold 28px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph =
    card.category === 'spell'
      ? '✦'
      : card.category === 'trap'
        ? '◈'
        : card.monsterType === 'Dragon'
          ? '❖'
          : card.monsterType === 'Spellcaster'
            ? '✧'
            : '⚔';
  ctx.fillText(glyph, 80, 82);
  return c;
}

/**
 * Generates an alpha-feathered 2.5D foreground art cutout directly on a canvas from a loaded card image,
 * sampling outer border background tones to separate the foreground subject from its card backdrop
 * while gently feathering edges and preserving crisp subject contrast.
 */
function paintCutoutFromLoadedImage(
  target: HTMLCanvasElement,
  img: HTMLImageElement,
  midAuraCanvas?: HTMLCanvasElement | null
): void {
  const ctx = target.getContext('2d');
  if (!ctx) return;
  const w = target.width;
  const h = target.height;
  ctx.clearRect(0, 0, w, h);

  const iw = img.naturalWidth || img.width || 128;
  const ih = img.naturalHeight || img.height || 128;
  const isFullCardAspect = ih > iw * 1.25;
  const sx = isFullCardAspect ? iw * 0.12 : 0;
  const sy = isFullCardAspect ? ih * 0.18 : 0;
  const sw = isFullCardAspect ? iw * 0.76 : iw;
  const sh = isFullCardAspect ? ih * 0.45 : ih;

  try {
    ctx.drawImage(img, sx, sy, sw, sh, 6, 6, w - 12, h - 12);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Estimate background color from outer ring sample pixels (top/left/right corners)
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let samples = 0;
    for (let x = 8; x < w - 8; x += 6) {
      for (const y of [8, 14, h - 10]) {
        const idx = (y * w + x) * 4;
        if (data[idx + 3] > 200) {
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
          samples += 1;
        }
      }
    }
    if (samples > 0) {
      bgR /= samples;
      bgG /= samples;
      bgB /= samples;
    }

    // Paint blurred/faded mid-depth card artwork backdrop into midAuraCanvas if supplied
    if (midAuraCanvas) {
      const mCtx = midAuraCanvas.getContext('2d');
      if (mCtx) {
        mCtx.save();
        mCtx.globalAlpha = 0.58;
        mCtx.drawImage(img, sx, sy, sw, sh, 12, 12, midAuraCanvas.width - 24, midAuraCanvas.height - 24);
        mCtx.restore();
      }
    }

    const cx = w * 0.5;
    const cy = h * 0.48;
    const rx = w * 0.46;
    const ry = h * 0.46;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const radial = Math.sqrt(dx * dx + dy * dy);
        const radialAlpha = Math.max(0, Math.min(1, (1.03 - radial) * 2.5));

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // Color distance from sampled backdrop + local saturation + luminance separation
        const bgDist =
          (Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB)) / (255 * 3);
        const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
        const satBoost = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

        // Core center subject stays solid; outer regions stay opaque if distinct from background
        const bgSeparation = Math.min(1, bgDist * 3.1 + satBoost * 0.55);
        const coreBias = radial < 0.48 ? 1.0 : radial < 0.72 ? 0.52 + bgSeparation * 0.48 : bgSeparation * (0.4 + luma * 0.6);
        const finalAlpha = Math.max(0, Math.min(1, radialAlpha * coreBias));
        data[idx + 3] = Math.round(data[idx + 3] * finalAlpha);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // CORS/tainted canvas guard: keep procedural cutout intact
  }
}

export function buildCardArtCandidateUrls(card: TcgCard): string[] {
  const urls: string[] = [];
  if (card.customArtUrl) urls.push(card.customArtUrl);
  const num = Number(card.passcode);
  if (Number.isFinite(num) && num > 0) {
    urls.push(`/api/card-art/${num}`);
    if (Array.isArray(card.altArtPasscodes)) {
      for (const alt of card.altArtPasscodes) {
        const altNum = Number(alt);
        if (Number.isFinite(altNum) && altNum > 0) urls.push(`/api/card-art/${altNum}`);
      }
    }
    urls.push(`/api/card-art/${num}?full=1`);
  }
  if (card.name) {
    urls.push(`/api/card-art/by-name/${encodeURIComponent(card.name)}`);
  }
  return Array.from(new Set(urls));
}

export function getOrBuild25DCardTextures(passcode: string, card: TcgCard): Card25DTextureBundle | null {
  if (!isDomAvailable()) return null;

  const existing = artBundleCache.get(passcode);
  if (existing) {
    artBundleCache.delete(passcode);
    artBundleCache.set(passcode, existing);
    return existing;
  }

  while (artBundleCache.size >= MAX_ART_CACHE) {
    const oldest = artBundleCache.keys().next().value;
    if (!oldest) break;
    const oldBundle = artBundleCache.get(oldest);
    oldBundle?.artTexture.dispose();
    oldBundle?.cutoutTexture.dispose();
    oldBundle?.midAuraTexture.dispose();
    artBundleCache.delete(oldest);
  }

  const artCanvas = buildProceduralCardCanvas(card);
  const cutoutCanvas = buildProceduralCutoutCanvas(card);
  const midAuraCanvas = buildMidAuraCanvas(card);
  if (!artCanvas || !cutoutCanvas || !midAuraCanvas) return null;

  const artTexture = new THREE.CanvasTexture(artCanvas);
  artTexture.colorSpace = THREE.SRGBColorSpace;
  artTexture.anisotropy = 4;
  artTexture.needsUpdate = true;

  const cutoutTexture = new THREE.CanvasTexture(cutoutCanvas);
  cutoutTexture.colorSpace = THREE.SRGBColorSpace;
  cutoutTexture.anisotropy = 4;
  cutoutTexture.needsUpdate = true;

  const midAuraTexture = new THREE.CanvasTexture(midAuraCanvas);
  midAuraTexture.colorSpace = THREE.SRGBColorSpace;
  midAuraTexture.anisotropy = 4;
  midAuraTexture.needsUpdate = true;

  const bundle: Card25DTextureBundle = {
    artTexture,
    cutoutTexture,
    midAuraTexture,
    isLoadedRealArt: false,
    artworkState: 'pending',
  };
  artBundleCache.set(passcode, bundle);

  const candidateUrls = buildCardArtCandidateUrls(card);
  if (candidateUrls.length === 0 || typeof Image === 'undefined') {
    bundle.artworkState = 'missing';
    runtimeArtworkStatusMap.set(passcode, { state: 'missing', cardName: card.name });
    notifyArtworkUpdated();
    return bundle;
  }

  runtimeArtworkStatusMap.set(passcode, { state: 'pending', cardName: card.name });

  let attemptIdx = 0;
  const tryLoadNext = () => {
    if (attemptIdx >= candidateUrls.length) {
      bundle.artworkState = 'missing';
      bundle.isLoadedRealArt = false;
      runtimeArtworkStatusMap.set(passcode, { state: 'missing', cardName: card.name });
      notifyArtworkUpdated();
      return;
    }
    const url = candidateUrls[attemptIdx];
    attemptIdx += 1;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const aCtx = artCanvas.getContext('2d');
        if (aCtx) {
          aCtx.drawImage(img, 14, 14, artCanvas.width - 28, artCanvas.height - 28);
          aCtx.fillStyle = 'rgba(56, 189, 248, 0.08)';
          for (let y = 16; y < artCanvas.height - 16; y += 5) {
            aCtx.fillRect(14, y, artCanvas.width - 28, 1);
          }
          artTexture.needsUpdate = true;
        }
        paintCutoutFromLoadedImage(cutoutCanvas, img, midAuraCanvas);
        cutoutTexture.needsUpdate = true;
        midAuraTexture.needsUpdate = true;
        bundle.isLoadedRealArt = true;
        bundle.artworkState = 'verified';
        bundle.resolvedUrl = url;
        runtimeArtworkStatusMap.set(passcode, { state: 'verified', cardName: card.name, url });
        notifyArtworkUpdated();
      } catch {
        tryLoadNext();
      }
    };
    img.onerror = () => {
      tryLoadNext();
    };
    img.src = url;
  };
  tryLoadNext();

  return bundle;
}

export function getHolographicCardBackTexture(): THREE.Texture | null {
  if (cachedCardBackTexture) return cachedCardBackTexture;
  const c = makeCanvas(192, 276);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // Deep mahogany outer border + crimson-umber spiral back inspired by classic Duel Monsters cards
  ctx.fillStyle = '#3b1d0f';
  ctx.fillRect(0, 0, 192, 276);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 182, 266);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 168, 252);

  // Dark vortex interior
  const bg = ctx.createRadialGradient(96, 138, 12, 96, 138, 118);
  bg.addColorStop(0, '#090d16');
  bg.addColorStop(0.55, '#1e1026');
  bg.addColorStop(1, '#2b120c');
  ctx.fillStyle = bg;
  ctx.fillRect(14, 14, 164, 248);

  // Spiral holographic oval + Solid Vision cyan filigree edge
  ctx.save();
  ctx.translate(96, 138);
  for (let ring = 0; ring < 5; ring++) {
    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(245, 158, 11, 0.55)' : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26 + ring * 10, 42 + ring * 16, ring * 0.08, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Central sigil diamond
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 18);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Horizontal holo scanlines
  ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
  for (let y = 16; y < 260; y += 6) {
    ctx.fillRect(16, y, 160, 1);
  }

  cachedCardBackTexture = new THREE.CanvasTexture(c);
  cachedCardBackTexture.colorSpace = THREE.SRGBColorSpace;
  cachedCardBackTexture.anisotropy = 4;
  return cachedCardBackTexture;
}

export function getSummoningCircleTexture(colorHex = '#38bdf8'): THREE.Texture | null {
  const cached = circleTexCache.get(colorHex);
  if (cached) return cached;
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);

  // Outer aura ring
  const rad = ctx.createRadialGradient(0, 0, 20, 0, 0, 124);
  rad.addColorStop(0, 'rgba(255,255,255,0.08)');
  rad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(0, 0, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();

  // Dual overlapping triangles / hexagram runes
  for (const offset of [0, Math.PI / 3]) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = offset + (i / 3) * Math.PI * 2;
      const x = Math.cos(a) * 94;
      const y = Math.sin(a) * 94;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Geometric tick marks around the perimeter
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 98, Math.sin(a) * 98);
    ctx.lineTo(Math.cos(a) * 112, Math.sin(a) * 112);
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  circleTexCache.set(colorHex, tex);
  return tex;
}

export function getHoloGridTexture(): THREE.Texture | null {
  if (cachedGridTexture) return cachedGridTexture;
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = 'rgba(8, 15, 32, 0.35)';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  cachedGridTexture = tex;
  return tex;
}

/**
 * Creates a Solid Vision Fresnel + Scanline + Materialize/Dissolve MeshStandardMaterial.
 * Uses Three.js `onBeforeCompile` cleanly so PBR reflections & lights continue working.
 */
export function createSolidVisionHoloMaterial(opts: {
  color: number;
  emissive: number;
  rimColor?: number;
  opacity?: number;
  roughness?: number;
  metalness?: number;
  wireframe?: boolean;
  map?: THREE.Texture | null;
  doubleSide?: boolean;
  shaderEnabled?: boolean;
}): { material: THREE.MeshStandardMaterial; uniforms: SolidVisionShaderUniforms } {
  const uniforms: SolidVisionShaderUniforms = {
    uTime: { value: 0 },
    uSpawn: { value: 1 },
    uDissolve: { value: 0 },
    uRimColor: { value: new THREE.Color(opts.rimColor ?? opts.emissive) },
    uReducedEffects: { value: 0 },
  };

  const matOpts: THREE.MeshStandardMaterialParameters = {
    color: opts.color,
    emissive: opts.emissive,
    emissiveIntensity: 0.44,
    roughness: opts.roughness ?? 0.34,
    metalness: opts.metalness ?? 0.46,
    transparent: (opts.opacity ?? 0.94) < 1,
    opacity: opts.opacity ?? 0.94,
    wireframe: opts.wireframe ?? false,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  };
  if (opts.map) {
    matOpts.map = opts.map;
  }

  const mat = new THREE.MeshStandardMaterial(matOpts);

  if (opts.shaderEnabled !== false) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uSpawn = uniforms.uSpawn;
      shader.uniforms.uDissolve = uniforms.uDissolve;
      shader.uniforms.uRimColor = uniforms.uRimColor;
      shader.uniforms.uReducedEffects = uniforms.uReducedEffects;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vSvWorldPos;
varying vec3 vSvNormal;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
vec4 svWp = modelMatrix * vec4(transformed, 1.0);
vSvWorldPos = svWp.xyz;
vSvNormal = normalize(mat3(modelMatrix) * normal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTime;
uniform float uSpawn;
uniform float uDissolve;
uniform vec3 uRimColor;
uniform float uReducedEffects;
varying vec3 vSvWorldPos;
varying vec3 vSvNormal;`
        )
        .replace(
          '#include <dithering_fragment>',
          `
// Upward bottom-to-top Solid Vision materialization clip & glowing sweep line
float svHeightNorm = clamp(vSvWorldPos.y / 1.05, 0.0, 1.0);
if (uSpawn < 0.999 && svHeightNorm > uSpawn + 0.04) discard;
float svBeamBand = smoothstep(0.08, 0.0, abs(svHeightNorm - uSpawn)) * (1.0 - smoothstep(0.92, 1.0, uSpawn));

// Polygonal/digital dissolve breakup
if (uDissolve > 0.001) {
  float hash = fract(sin(dot(floor(vSvWorldPos.xy * 18.0), vec2(12.9898, 78.233))) * 43758.5453);
  if (hash < uDissolve) discard;
  gl_FragColor.rgb += uRimColor * smoothstep(0.2, 0.0, hash - uDissolve) * 1.4;
}

// Fresnel + horizontal Solid Vision projection scanlines
vec3 svView = normalize(cameraPosition - vSvWorldPos);
float svFresnel = pow(1.0 - max(dot(normalize(vSvNormal), svView), 0.0), 2.35);
float scanWave = 0.5 + 0.5 * sin(vSvWorldPos.y * 42.0 - uTime * 7.5);
float scanStrength = mix(0.14, 0.03, uReducedEffects);
gl_FragColor.rgb += uRimColor * (svFresnel * 0.42 + scanWave * scanStrength + svBeamBand * 1.5);
#include <dithering_fragment>`
        );
    };
    mat.customProgramCacheKey = () => 'solid-vision-holo-v1';
  }

  mat.userData.svUniforms = uniforms;
  return { material: mat, uniforms };
}

/**
 * Updates shader uniforms on all Solid Vision materials inside an Object3D without allocating.
 */
export function updateObjectSolidVisionUniforms(
  obj: THREE.Object3D,
  params: { elapsedSec: number; spawnProgress: number; dissolveProgress?: number; reducedEffects?: boolean }
): void {
  const dissolve = params.dissolveProgress ?? 0;
  const reduced = params.reducedEffects ? 1 : 0;
  obj.traverse((child) => {
    const anyChild = child as unknown as { material?: THREE.Material | THREE.Material[] };
    if (!anyChild.material) return;
    const mats = Array.isArray(anyChild.material) ? anyChild.material : [anyChild.material];
    for (const m of mats) {
      const u = m.userData?.svUniforms as SolidVisionShaderUniforms | undefined;
      if (!u) continue;
      u.uTime.value = params.elapsedSec;
      u.uSpawn.value = params.spawnProgress;
      u.uDissolve.value = dissolve;
      u.uReducedEffects.value = reduced;
    }
  });
}

export function disposeSharedSolidVisionResources(): void {
  for (const b of artBundleCache.values()) {
    b.artTexture.dispose();
    b.cutoutTexture.dispose();
  }
  artBundleCache.clear();
  for (const t of circleTexCache.values()) {
    t.dispose();
  }
  circleTexCache.clear();
  cachedCardBackTexture?.dispose();
  cachedCardBackTexture = null;
  cachedGridTexture?.dispose();
  cachedGridTexture = null;
}
