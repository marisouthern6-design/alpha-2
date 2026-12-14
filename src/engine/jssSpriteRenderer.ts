/**
 * Heroic GBA Pixel-Art Sprite Engine (Jump Super Stars / Yu-Gi-Oh! GX style).
 * Modeled directly on the user's reference sprite (/public/assets/aistudio/image_63fc27fa.png):
 *  - Radiating curved 3-tone flame-like anime hair spikes with pure #000000 ink
 *  - Bold contrasting front V-crest / M-bangs & hanging cheek-locks
 *  - Soft V-tapered anime face with warm 3-tone shading & fierce #W# angled eyes
 *  - Visible shaded neck, peaked shoulder pads / popped collar + metallic silver studs
 *  - V-tapered athletic torso with crisp metallic belt & bright white/silver center buckle
 *  - Muscular bowed-out < > power-stance arms with gleaming wrist cuffs & clenched fists
 *  - Wide planted A-frame legs with clear inner gap & chunky cuffed silver-toe boots
 *
 * Exports:
 *  - renderJssOverworldSprite (36 x 48 logical px — exact 3:4 ratio)
 *  - renderJssDuelSprite      (48 x 64 logical px — exact 3:4 ratio)
 *  - drawCurvedHairSpike      (shared helper for dialogue portraits)
 */

import type { BattlePose, CharacterAppearance, Direction, Expression } from '../types/game';
import {
  applyPixelOutline,
  type ColorRamp,
  createPixelCanvas,
  fillEllipse,
  makeRamp,
  mixHex,
  px,
} from './pixelArt';
import {
  drawArmAccessory,
  drawBackAccessory,
  drawBeltDetail,
  drawCustomEarAccessory,
  drawCustomEyewear,
  drawCustomHeadgear,
  drawCustomNeckwear,
  drawExtraBackHair,
  drawExtraFrontHair,
  drawExtraLegPattern,
  drawExtraShoeAccent,
  drawGloveDetail,
  drawLegAccessory,
  drawSkirtSilhouette,
  drawTopAndJacketDetail,
  drawWatchOrBracelet,
  getShortsHemRows,
  hasDuelDiskWrist,
  isLongOuterwear,
  isShortsStyle,
  isSkirtStyle,
  makeMaterialRamp,
  resolveSlotColors,
} from './clothingDetailRenderer';

const INK = '#000000';

function getDiskColors(wrist: CharacterAppearance['accessories']['wrist'], accent: string) {
  if (wrist === 'chaos_disk') return { body: '#272c3d', rim: '#11141f', core: accent };
  if (wrist === 'cyber_disk') return { body: '#eef5fc', rim: '#7ab8e8', core: '#38bdf8' };
  if (wrist === 'unlock_gold_disk') return { body: '#f2c94c', rim: '#a67a12', core: '#ef4444' };
  if (wrist === 'royal_disk_emerald') return { body: '#ecfdf5', rim: '#059669', core: '#10b981' };
  return { body: '#d8e0eb', rim: '#6b7a90', core: accent };
}

function hasDuelDisk(wrist: CharacterAppearance['accessories']['wrist']): boolean {
  return hasDuelDiskWrist(wrist);
}

function isSkirt(b: CharacterAppearance['bottomStyle']): boolean {
  return isSkirtStyle(b);
}

function isShorts(b: CharacterAppearance['bottomStyle']): boolean {
  return isShortsStyle(b);
}

function isLongCoat(t: CharacterAppearance['topStyle'], j: CharacterAppearance['jacketStyle'] = 'none'): boolean {
  return isLongOuterwear(t, j);
}

/**
 * Razor-sharp curved anime hair spike along a quadratic bezier spine
 * with pure #000000 ink, deep underside shadow, rich midtone, and bright outer rim.
 */
export function drawCurvedHairSpike(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  baseR: number,
  ink: string,
  shadow: string,
  base: string,
  hi: string
): void {
  const dist = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(cx - x0, cy - y0);
  const steps = Math.max(8, Math.ceil(dist * 2.2));
  const pts: Array<{ x: number; y: number; r: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const r = baseR * Math.pow(1 - t, 0.82);
    pts.push({ x, y, r });
  }
  const paintDot = (rx: number, ry: number, rad: number) => {
    const ir = Math.ceil(rad);
    const r2 = rad * rad;
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        if (dx * dx + dy * dy <= r2) {
          ctx.fillRect(rx + dx, ry + dy, 1, 1);
        }
      }
    }
  };

  // Pass 1: crisp black ink silhouette
  ctx.fillStyle = ink;
  for (const p of pts) {
    paintDot(Math.round(p.x), Math.round(p.y), p.r + 0.88);
  }
  // Pass 2: deep shadow underside
  ctx.fillStyle = shadow;
  for (const p of pts) {
    if (p.r < 0.22) continue;
    paintDot(Math.round(p.x), Math.round(p.y), p.r + 0.12);
  }
  // Pass 3: rich midtone spine shifted toward top light
  ctx.fillStyle = base;
  for (let i = 0; i <= steps; i++) {
    const p = pts[i];
    if (p.r < 0.18 && i < steps - 1) continue;
    const rx = Math.round(p.x);
    const ry = Math.round(p.y - (p.r > 0.9 ? 0.45 : 0));
    const mr = p.r * 0.66;
    if (mr < 0.55) {
      ctx.fillRect(rx, ry, 1, 1);
    } else {
      paintDot(rx, ry, mr);
    }
  }
  // Pass 4: bright rim highlight along outer edge
  ctx.fillStyle = hi;
  for (let i = Math.floor(steps * 0.2); i <= Math.floor(steps * 0.92); i++) {
    const p = pts[i];
    const rx = Math.round(p.x + (x1 < x0 ? -0.25 : 0.25));
    const ry = Math.round(p.y - Math.min(0.85, p.r * 0.45));
    ctx.fillRect(rx, ry, 1, 1);
  }
}

/** 4-step shaded integer limb stroke for muscular bowed-out power-stance arms */
export function drawThickLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  ink: string,
  shadow: string,
  base: string,
  hi: string
): void {
  const steps = Math.max(4, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.2));
  const paint = (rad: number, ox: number, oy: number, col: string) => {
    ctx.fillStyle = col;
    const ir = Math.ceil(rad);
    const r2 = rad * rad + 0.22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = Math.round(x0 + (x1 - x0) * t + ox);
      const cy = Math.round(y0 + (y1 - y0) * t + oy);
      for (let dy = -ir; dy <= ir; dy++) {
        for (let dx = -ir; dx <= ir; dx++) {
          if (dx * dx + dy * dy <= r2) {
            ctx.fillRect(cx + dx, cy + dy, 1, 1);
          }
        }
      }
    }
  };
  paint(r + 0.85, 0, 0, ink);
  paint(r, 0, 0, shadow);
  paint(Math.max(0.5, r - 0.48), 0, -0.25, base);
  if (r >= 1.2) {
    paint(Math.max(0.2, r - 0.98), x1 < x0 ? -0.35 : 0.35, -0.45, hi);
  }
}

function buildPalettes(a: CharacterAppearance) {
  const skin = makeRamp(a.skinTone, true);
  const hair = makeRamp(a.hairColor, false);
  const hiHair = makeRamp(a.hairHighlightColor, false);
  const bang =
    a.hairHighlightPattern === 'none'
      ? makeRamp(mixHex(a.hairColor, a.hairHighlightColor, 0.35), false)
      : hiHair;
  const hairUnder =
    a.hairHighlightPattern === 'underlayer'
      ? hiHair
      : makeRamp(mixHex(a.hairColor, '#140818', 0.54), false);

  const topCfg = resolveSlotColors(a, 'top', a.topColor, a.topTrimColor);
  const jacCfg = resolveSlotColors(a, 'jacket', a.jacketColor || a.topColor, a.topTrimColor);
  const uCfg = resolveSlotColors(a, 'undershirt', a.undershirtColor || a.shirtColor, a.topTrimColor);
  const botCfg = resolveSlotColors(a, 'bottom', a.bottomColor, a.topTrimColor);
  const shoeCfg = resolveSlotColors(a, 'shoes', a.shoeColor, a.topTrimColor);
  const beltCfg = resolveSlotColors(a, 'belt', a.beltColor, a.topTrimColor);
  const gloveCfg = resolveSlotColors(a, 'gloves', a.gloveColor, a.topTrimColor);

  const top = makeMaterialRamp(topCfg.primary, topCfg.material, false);
  const trim = makeRamp(topCfg.secondary, false);
  const shirt = makeMaterialRamp(uCfg.primary, uCfg.material, false);
  const bot = makeMaterialRamp(botCfg.primary, botCfg.material, false);
  const shoe = makeMaterialRamp(shoeCfg.primary, shoeCfg.material, false);
  const belt = makeMaterialRamp(beltCfg.primary, beltCfg.material, false);
  const glove = a.gloveStyle !== 'none' ? makeMaterialRamp(gloveCfg.primary, gloveCfg.material, false) : null;
  const jacket = makeMaterialRamp(jacCfg.primary, jacCfg.material, false);
  const sleevelessTop =
    a.topStyle === 'sleeveless_jacket' ||
    a.topStyle === 'tank_top' ||
    a.topStyle === 'corset_top' ||
    a.topStyle === 'crop_tee' ||
    a.topStyle === 'graphic_tee' ||
    a.topStyle === 'polo_shirt';
  const hasSleevedJacket =
    a.jacketStyle !== 'none' &&
    a.jacketStyle !== 'sleeveless_puffer' &&
    a.jacketStyle !== 'tactical_vest' &&
    a.jacketStyle !== 'moto_vest' &&
    a.jacketStyle !== 'shoulder_cape';
  const arm = hasSleevedJacket
    ? jacket
    : sleevelessTop
      ? skin
      : a.topStyle === 'academy_vest'
        ? shirt
        : top;
  const whiteGlove = a.gloveStyle === 'white_formal' || a.gloveStyle === 'tape_wraps';
  const handCol = glove ? (whiteGlove ? '#f8fafc' : glove.base) : skin.base;
  const handHi = glove ? (whiteGlove ? '#ffffff' : glove.light) : skin.highlight;
  const handSh = glove ? (whiteGlove ? '#94a3b8' : glove.shadow) : skin.shadow;
  const cuffCol = glove ? glove.base : '#475569';
  const cuffSh = glove ? glove.shadow : '#1e293b';
  const wristCfg = resolveSlotColors(a, 'wrist', a.diskAccentColor, a.topTrimColor);
  const disk = getDiskColors(a.accessories.wrist, wristCfg.primary);
  return {
    skin,
    hair,
    hiHair,
    bang,
    hairUnder,
    top,
    trim,
    shirt,
    bot,
    shoe,
    belt,
    glove,
    arm,
    handCol,
    handHi,
    handSh,
    cuffCol,
    cuffSh,
    disk,
  };
}

/* ============================================================================
 * 1. OVERWORLD HEROIC SPRITE (36 x 48 logical pixels — exact 3:4 aspect ratio)
 * ============================================================================ */
export function renderJssOverworldSprite(
  a: CharacterAppearance,
  direction: Direction,
  frame: number,
  running = false,
  idleBreath = false
): HTMLCanvasElement {
  const f = ((frame % 4) + 4) % 4;
  const { canvas: rawC, ctx } = createPixelCanvas(36, 48);
  const p = buildPalettes(a);

  const heightOff = a.height === 'short' ? 1 : a.height === 'tall' ? -1 : 0;

  const strideAmt = running ? 2 : 1;
  const isLeftStride = f === 1;
  const isRightStride = f === 3;
  const isNeutral = f === 0 || f === 2;
  const walkBob = isLeftStride || isRightStride ? -1 : 0;
  const breathOff = f === 0 && idleBreath ? 1 : 0;
  const by = walkBob + heightOff + (f === 0 ? breathOff : 0);

  const leftStep = isLeftStride ? -strideAmt : isRightStride ? strideAmt : 0;
  const rightStep = -leftStep;
  const skirt = isSkirt(a.bottomStyle);
  const shorts = isShorts(a.bottomStyle);
  const longCoat = isLongCoat(a.topStyle, a.jacketStyle);
  const showDisk = hasDuelDisk(a.accessories.wrist);

  if (direction === 'down' || direction === 'up') {
    const isUp = direction === 'up';
    const cx = 18;

    if (!isUp) {
      drawBackAccessory(ctx, a.accessories.back, cx, 21 + by, 1, a.jacketColor || a.topColor, a.topTrimColor, false, a);
    }
    drawBackHair36(ctx, a.backHair, p.hair, p.bang, cx, by, isUp, a.topTrimColor);
    if (!isUp) {
      drawRadiatingHairBack36(ctx, a.frontHair, p.hair, p.hairUnder, cx, by);
    }

    if (longCoat) {
      const innerLining =
        a.topStyle === 'unlock_sacred_mantle'
          ? '#991b1b'
          : mixHex(a.topTrimColor, '#1e1b4b', 0.42);
      for (let y = 31 + by; y <= 41; y++) {
        const sp = Math.floor((y - (31 + by)) * 0.4);
        px(ctx, cx - 7 - sp, y, INK, 1, 1);
        px(ctx, cx - 6 - sp, y, p.top.shadow, 2, 1);
        px(ctx, cx - 4 - sp, y, isUp ? p.top.base : innerLining, 8 + sp * 2, 1);
        px(ctx, cx + 4 + sp, y, p.top.shadow, 2, 1);
        px(ctx, cx + 6 + sp, y, INK, 1, 1);
      }
      px(ctx, cx - 9, 41, a.topTrimColor, 3, 1);
      px(ctx, cx + 6, 41, a.topTrimColor, 3, 1);
    }

    // Alternating GBA RPG stride: one foot plants forward, opposite foot lifts & tucks behind
    // When facing down: forward leg steps lower (+1), trailing leg lifts (-2) with tucked sole.
    // When facing up: stepping-ahead leg lifts (-2) revealing dark boot sole, planted push-off leg stays grounded (0).
    const lForward = !isNeutral && (isUp ? isRightStride : isLeftStride);
    const lTrailing = !isNeutral && (isUp ? isLeftStride : isRightStride);
    const rForward = !isNeutral && (isUp ? isLeftStride : isRightStride);
    const rTrailing = !isNeutral && (isUp ? isRightStride : isLeftStride);

    const lLift = lTrailing ? -2 : lForward ? (isUp ? 0 : 1) : 0;
    const rLift = rTrailing ? -2 : rForward ? (isUp ? 0 : 1) : 0;

    px(ctx, cx - 5, 32 + by, p.bot.shadow, 10, 2);
    px(ctx, cx - 4, 32 + by, p.bot.base, 8, 2);

    const drawLeg = (side: -1 | 1, lift: number, isForward: boolean, isTrailing: boolean) => {
      const hipX = cx + side * 3;
      const ankX = cx + side * (isTrailing ? 4 : 5);
      const startY = 33 + by;
      const endY = 38 + lift;
      const totalRows = Math.max(1, endY - startY + 1);
      const span = Math.max(1, endY - startY);
      const shortsRows = getShortsHemRows(a.bottomStyle, false);

      for (let y = startY; y <= endY; y++) {
        const rowIdx = y - startY;
        const t = rowIdx / span;
        const lx = Math.round(hipX + (ankX - hipX) * t) - 2;
        const isExposedSkin = skirt || (shorts && rowIdx >= shortsRows);
        const legCol = isTrailing
          ? (isExposedSkin ? p.skin.shadow : p.bot.shadow)
          : (isExposedSkin ? p.skin.base : p.bot.base);
        const legSh = isExposedSkin ? p.skin.deep : p.bot.deep;
        const legHi = isTrailing ? legCol : (isExposedSkin ? p.skin.light : p.bot.light);

        px(ctx, lx - 1, y, INK, 1, 1);
        px(ctx, lx, y, legCol, 4, 1);
        px(ctx, lx + (side < 0 ? 0 : 3), y, legSh, 1, 1);
        if (!isTrailing) {
          px(ctx, lx + (side < 0 ? 2 : 1), y, legHi, 1, 1);
        }
        px(ctx, lx + 4, y, INK, 1, 1);
        if (!skirt && (!shorts || rowIdx < shortsRows)) {
          drawExtraLegPattern(ctx, a.bottomStyle, lx, y, 4, a.topTrimColor, p.bot, side, false, rowIdx, shorts ? shortsRows : totalRows);
        }
        if (shorts && rowIdx === shortsRows) {
          px(ctx, lx, y, p.skin.shadow, 4, 1); // crisp shadow cast under shorts hem
        }
      }
      const midLx = Math.round((hipX + ankX) / 2) - 2;
      drawLegAccessory(ctx, a.accessories.leg, midLx, startY, endY, 4, side, a, false);

      // Metallic ankle cuff
      const bx = ankX - 2;
      const byB = 39 + lift;
      px(ctx, bx - 1, byB, INK, 6, 1);
      px(ctx, bx - 1, byB + 1, INK, 1, 1);
      px(ctx, bx, byB + 1, isTrailing ? '#334155' : '#475569', 4, 1);
      px(ctx, bx + (side < 0 ? 1 : 2), byB + 1, isTrailing ? '#94a3b8' : '#ffffff', 1, 1);
      px(ctx, bx + 4, byB + 1, INK, 1, 1);
      px(ctx, bx - 1, byB + 2, INK, 6, 1);

      if (isUp && isTrailing) {
        // Back view lifted heel: compact boot + unmistakable dark sole underside!
        px(ctx, bx - 1, byB + 3, INK, 6, 1);
        px(ctx, bx - 1, byB + 3, INK, 1, 2);
        px(ctx, bx, byB + 3, p.shoe.shadow, 4, 1);
        px(ctx, bx + 4, byB + 3, INK, 1, 2);
        px(ctx, bx, byB + 4, '#1e293b', 4, 2);
        px(ctx, bx + 1, byB + 4, '#334155', 2, 1);
        px(ctx, bx - 1, byB + 5, INK, 6, 1);
      } else if (!isUp && isTrailing) {
        // Front view trailing back foot: foreshortened, darker & tucked cleanly back
        px(ctx, bx - 1, byB + 3, INK, 6, 1);
        px(ctx, bx - 1, byB + 3, INK, 1, 3);
        px(ctx, bx, byB + 3, p.shoe.shadow, 4, 2);
        px(ctx, bx + 1, byB + 4, '#94a3b8', 2, 1);
        px(ctx, bx + 4, byB + 3, INK, 1, 3);
        px(ctx, bx - 1, byB + 5, INK, 6, 1);
      } else {
        // Planted or forward-stepping boot with outward toe-cap & grounded sole
        const fx = side < 0 ? bx - (isForward ? 1 : 2) : bx;
        px(ctx, fx, byB + 3, INK, 1, 1);
        px(ctx, fx + 1, byB + 3, p.shoe.base, 4, 1);
        px(ctx, fx + 2, byB + 3, p.shoe.light, 2, 1);
        px(ctx, fx + 5, byB + 3, INK, 1, 1);

        const tx = side < 0 ? fx - (isForward ? 0 : 1) : fx + (isForward ? 0 : 1);
        px(ctx, tx, byB + 4, INK, 1, 2);
        px(ctx, tx + 1, byB + 4, p.shoe.shadow, 4, 1);
        px(ctx, tx + (side < 0 ? 1 : 2), byB + 4, '#cbd5e1', 2, 1);
        px(ctx, tx + (side < 0 ? 1 : 3), byB + 4, '#ffffff', 1, 1);
        px(ctx, tx + 5, byB + 4, INK, 1, 2);

        px(ctx, tx + 1, byB + 5, '#64748b', 4, 1);
        px(ctx, tx + (side < 0 ? 1 : 2), byB + 5, '#e2e8f0', 2, 1);
        px(ctx, tx, byB + 6, INK, 6, 1);
      }
      drawExtraShoeAccent(ctx, a.shoeStyle, bx, byB, p.shoe, p.skin, false);
    };

    // Draw trailing leg first so forward planted leg overlaps naturally in perspective
    if (rForward || lTrailing) {
      drawLeg(-1, lLift, lForward, lTrailing);
      drawLeg(1, rLift, rForward, rTrailing);
    } else {
      drawLeg(1, rLift, rForward, rTrailing);
      drawLeg(-1, lLift, lForward, lTrailing);
    }
    px(ctx, cx - 1, 34 + by, INK, 2, 1);

    if (skirt) {
      drawSkirtSilhouette(ctx, a.bottomStyle, cx, 31 + by, p.bot, a.topTrimColor, false);
    }

    // Pokémon RPG (HGSS / BW / Unbound) natural trainer arms with contrapposto swing
    // On f=0/2 (neutral standing), arms rest cleanly alongside torso at y=29 with zero bow-out gap
    // Viewer left (side = -1) = character's RIGHT arm; Viewer right (side = +1) = character's LEFT arm
    const lArmY = isNeutral ? 0 : leftStep < 0 ? -1 : 1;
    const rArmY = isNeutral ? 0 : rightStep < 0 ? -1 : 1;
    const lElbowX = cx - (isNeutral ? 7 : leftStep < 0 ? 7 : 8);
    const rElbowX = cx + (isNeutral ? 7 : rightStep < 0 ? 7 : 8);
    drawThickLimb(ctx, cx - 5, 22 + by, lElbowX, 28 + by + lArmY, 1.35, INK, p.arm.shadow, p.arm.base, p.arm.light);
    drawThickLimb(ctx, cx + 5, 22 + by, rElbowX, 28 + by + rArmY, 1.35, INK, p.arm.shadow, p.arm.base, p.arm.light);
    drawArmAccessory(ctx, a.accessories.arm, cx - 5, 22 + by, lElbowX, 28 + by + lArmY, -1, a, false);
    drawArmAccessory(ctx, a.accessories.arm, cx + 5, 22 + by, rElbowX, 28 + by + rArmY, 1, a, false);

    const drawCuffFist = (side: -1 | 1, aOff: number, elbowX: number) => {
      const wx = elbowX - 2;
      const wy = 28 + by + aOff;
      px(ctx, wx, wy, INK, 4, 1);
      px(ctx, wx - 1, wy + 1, INK, 1, 2);
      px(ctx, wx, wy + 1, p.cuffSh, 4, 2);
      px(ctx, wx + 1, wy + 1, p.cuffCol, 2, 1);
      px(ctx, wx + (side < 0 ? 1 : 2), wy + 1, '#ffffff', 1, 1);
      px(ctx, wx + 4, wy + 1, INK, 1, 2);
      px(ctx, wx, wy + 3, INK, 4, 1);

      const fx = side < 0 ? wx + 1 : wx;
      const fy = wy + 3;
      px(ctx, fx - 1, fy, INK, 1, 3);
      px(ctx, fx, fy, p.handSh, 3, 3);
      px(ctx, fx + (side < 0 ? 1 : 0), fy, p.handCol, 2, 2);
      px(ctx, fx + 1, fy + 1, p.handHi, 1, 1);
      px(ctx, fx + 3, fy, INK, 1, 3);
      px(ctx, fx, fy + 3, INK, 3, 1);
      drawGloveDetail(ctx, a.gloveStyle, wx, wy, fx, fy, p.skin, p.glove, false);

      // Physical LEFT arm: viewer's right (side > 0) when facing down, viewer's left (side < 0) when facing up
      const isPhysicalLeftArm = isUp ? side < 0 : side > 0;
      if (isPhysicalLeftArm && showDisk) {
        if (side > 0) {
          // Horizontal forearm-mounted Duel Disk extending cleanly on viewer's right (character's LEFT forearm)
          px(ctx, wx + 1, wy - 1, INK, 5, 4);
          px(ctx, wx + 2, wy, p.disk.rim, 4, 2);
          px(ctx, wx + 3, wy, p.disk.body, 3, 2);
          px(ctx, wx + 4, wy, p.disk.core, 2, 1);
          px(ctx, wx + 2, wy + 1, '#ef4444', 1, 1);
          px(ctx, wx + 5, wy - 1, '#ffffff', 1, 1);
        } else {
          // Facing up: left arm is on viewer's left — horizontal blade & deck housing strapped on outer forearm
          px(ctx, wx - 2, wy - 1, INK, 5, 4);
          px(ctx, wx - 1, wy, p.disk.rim, 4, 2);
          px(ctx, wx - 1, wy, p.disk.body, 3, 2);
          px(ctx, wx - 1, wy, p.disk.core, 2, 1);
          px(ctx, wx + 1, wy + 1, '#ef4444', 1, 1);
        }
      } else if (isPhysicalLeftArm) {
        drawWatchOrBracelet(ctx, a.accessories.wrist, wx + 1, wy + 1);
      }
    };
    drawCuffFist(-1, lArmY, lElbowX);
    drawCuffFist(1, rArmY, rElbowX);

    // V-tapered athletic torso with peaked shoulder pads & collar studs
    px(ctx, cx - 7, 21 + by, INK, 14, 1);
    px(ctx, cx - 7, 22 + by, INK, 1, 2);
    px(ctx, cx - 6, 22 + by, p.top.shadow, 12, 2);
    px(ctx, cx - 5, 22 + by, p.top.base, 10, 2);
    px(ctx, cx - 4, 22 + by, p.top.light, 8, 1);
    px(ctx, cx + 6, 22 + by, INK, 1, 2);

    for (let y = 24; y <= 29; y++) {
      const w = y < 26 ? 10 : y < 28 ? 9 : 8;
      const tx = cx - Math.floor(w / 2);
      const yy = y + by;
      px(ctx, tx - 1, yy, INK, 1, 1);
      px(ctx, tx, yy, p.top.base, w, 1);
      px(ctx, tx, yy, p.top.shadow, 1, 1);
      px(ctx, tx + w - 1, yy, p.top.shadow, 1, 1);
      px(ctx, tx + w, yy, INK, 1, 1);
    }

    if (!isUp) {
      px(ctx, cx - 4, 23 + by, '#ffffff', 1, 1);
      px(ctx, cx + 3, 23 + by, '#ffffff', 1, 1);
      if (a.topStyle === 'hoodie') {
        px(ctx, cx - 2, 24 + by, p.top.light, 4, 4);
        px(ctx, cx - 1, 23 + by, '#ffffff', 1, 2);
        px(ctx, cx + 1, 23 + by, '#ffffff', 1, 2);
      } else {
        px(ctx, cx - 2, 23 + by, INK, 4, 6);
        px(ctx, cx - 1, 23 + by, p.shirt.base, 2, 6);
        px(ctx, cx - 1, 24 + by, '#ffffff', 1, 1);
        px(ctx, cx - 3, 24 + by, p.trim.base, 1, 4);
        px(ctx, cx + 2, 24 + by, p.trim.base, 1, 4);
        px(ctx, cx - 2, 25 + by, p.trim.light, 1, 1);
        px(ctx, cx + 1, 25 + by, p.trim.light, 1, 1);
        px(ctx, cx - 2, 27 + by, p.trim.base, 1, 1);
        px(ctx, cx + 1, 27 + by, p.trim.base, 1, 1);
      }
      if (a.accessories.neck === 'gold_pendant') {
        px(ctx, cx - 1, 24 + by, '#facc15', 3, 1);
        px(ctx, cx, 25 + by, '#fef08a', 1, 2);
      } else if (a.accessories.neck === 'red_scarf' || a.accessories.neck === 'unlock_kaiser_scarf') {
        px(ctx, cx - 4, 22 + by, a.accessories.neck === 'unlock_kaiser_scarf' ? '#1e3a8a' : '#dc2626', 8, 2);
        px(ctx, cx + 2, 24 + by, a.accessories.neck === 'unlock_kaiser_scarf' ? '#172554' : '#b91c1c', 2, 3);
      } else if (a.accessories.neck === 'choker') {
        px(ctx, cx - 2, 22 + by, '#0f172a', 4, 1);
      } else if (a.accessories.neck === 'academy_tie') {
        px(ctx, cx, 23 + by, a.topTrimColor, 1, 5);
      } else {
        drawCustomNeckwear(ctx, a.accessories.neck, a.topTrimColor, cx, 23 + by, 1, a);
      }
      drawTopAndJacketDetail(ctx, a, cx, 21 + by, 1, false);
    } else {
      px(ctx, cx - 4, 23 + by, p.trim.base, 8, 1);
      px(ctx, cx - 1, 25 + by, p.trim.light, 2, 2);
      drawTopAndJacketDetail(ctx, a, cx, 21 + by, 1, true);
      drawBackAccessory(ctx, a.accessories.back, cx, 21 + by, 1, a.jacketColor || a.topColor, a.topTrimColor, true, a);
    }

    // Metallic belt & bright silver center buckle
    px(ctx, cx - 5, 29 + by, INK, 10, 1);
    px(ctx, cx - 5, 30 + by, INK, 1, 2);
    px(ctx, cx - 4, 30 + by, p.belt.shadow, 8, 2);
    px(ctx, cx - 3, 30 + by, p.belt.base, 6, 1);
    if (!isUp) {
      px(ctx, cx - 2, 30 + by, '#cbd5e1', 4, 2);
      px(ctx, cx - 1, 30 + by, '#ffffff', 2, 1);
      px(ctx, cx, 31 + by, a.topTrimColor, 1, 1);
      drawBeltDetail(ctx, a.beltStyle, cx, 30 + by, p.belt, a.topTrimColor, false);
    }
    px(ctx, cx + 4, 30 + by, INK, 1, 2);
    px(ctx, cx - 5, 32 + by, INK, 10, 1);

    // Visible shaded neck
    px(ctx, cx - 2, 20 + by, INK, 4, 3);
    px(ctx, cx - 1, 20 + by, p.skin.shadow, 2, 2);
    px(ctx, cx - 1, 22 + by, p.skin.base, 2, 1);

    if (!isUp) {
      // Soft V-tapered anime face with warm 3-tone shading
      const faceRows: Array<[number, number]> = [
        [13, 10],
        [14, 10],
        [15, 11],
        [16, 12],
        [17, 11],
        [18, 9],
        [19, 7],
        [20, 4],
      ];
      for (const [ry, rw] of faceRows) {
        const fx = cx - Math.floor(rw / 2);
        const yy = ry + by;
        px(ctx, fx - 1, yy, INK, 1, 1);
        px(ctx, fx, yy, p.skin.base, rw, 1);
        px(ctx, fx, yy, p.skin.shadow, 1, 1);
        px(ctx, fx + rw - 1, yy, p.skin.shadow, 1, 1);
        px(ctx, fx + rw, yy, INK, 1, 1);
      }
      px(ctx, cx - 2, 21 + by, INK, 4, 1);
      px(ctx, cx - 4, 14 + by, p.skin.shadow, 8, 2);
      px(ctx, cx - 1, 15 + by, p.skin.base, 2, 1);
      px(ctx, cx - 2, 18 + by, p.skin.light, 4, 2);
      px(ctx, cx - 1, 19 + by, p.skin.highlight, 2, 1);
      px(ctx, cx - 6, 16 + by, p.skin.shadow, 1, 2);
      px(ctx, cx + 5, 16 + by, p.skin.shadow, 1, 2);

      // Fierce angled #W# anime eyes
      px(ctx, cx - 5, 15 + by, INK, 3, 1);
      px(ctx, cx - 5, 16 + by, INK, 1, 2);
      px(ctx, cx - 4, 16 + by, '#ffffff', 1, 1);
      px(ctx, cx - 3, 16 + by, INK, 1, 1);
      px(ctx, cx - 4, 17 + by, a.eyeColor, 2, 1);

      px(ctx, cx + 2, 15 + by, INK, 3, 1);
      px(ctx, cx + 2, 16 + by, INK, 1, 1);
      px(ctx, cx + 3, 16 + by, '#ffffff', 1, 1);
      px(ctx, cx + 4, 16 + by, INK, 1, 2);
      px(ctx, cx + 2, 17 + by, a.eyeColor, 2, 1);

      px(ctx, cx - 1, 19 + by, p.skin.shadow, 2, 1);

      if (a.accessories.eyewear === 'sport_visor') {
        px(ctx, cx - 5, 15 + by, '#0284c7', 10, 2);
        px(ctx, cx - 4, 15 + by, '#7dd3fc', 3, 1);
      } else if (a.accessories.eyewear === 'shades') {
        px(ctx, cx - 5, 15 + by, '#0f172a', 4, 2);
        px(ctx, cx + 1, 15 + by, '#0f172a', 4, 2);
        px(ctx, cx - 1, 16 + by, '#334155', 2, 1);
      } else if (a.accessories.eyewear === 'unlock_ancient_monocle') {
        px(ctx, cx + 2, 15 + by, '#facc15', 3, 3);
        px(ctx, cx + 3, 16 + by, '#bae6fd', 1, 1);
      } else {
        drawCustomEyewear(ctx, a.accessories.eyewear, cx, 16 + by, 1);
      }

      drawFrontHair36(ctx, a.frontHair, p.hair, p.bang, p.hairUnder, cx, by);
    } else {
      drawRadiatingHairBack36(ctx, a.frontHair, p.hair, p.hairUnder, cx, by);
      fillEllipse(ctx, cx, 13 + by, 7, 7, p.hair.base);
      fillEllipse(ctx, cx, 11 + by, 5, 4, p.hair.light);
      px(ctx, cx - 5, 18 + by, p.hair.shadow, 10, 2);
      px(ctx, cx - 4, 20 + by, INK, 8, 1);
      if (a.hairHighlightPattern === 'underlayer') {
        px(ctx, cx - 5, 17 + by, p.hiHair.base, 10, 2);
      }
    }

    drawHeadgear36(ctx, a.accessories.headgear, a.topColor, cx, by, isUp, a);
  } else {
    // ── SIDE / 3/4 PROFILE (drawn facing LEFT, mirrored cleanly for RIGHT) ──
    const flip = direction === 'right';
    const { canvas: sideC, ctx: sctx } = createPixelCanvas(36, 48);
    const cx = 18;
    const sideReach = running ? 5 : 4;
    // Frame 0 & 2: natural standing/passing stance (front leg centered, back leg subtly tucked behind)
    // Frame 1: front leg strides forward (-sideReach), back leg pushes behind (+sideReach)
    // Frame 3: back leg strides forward (-sideReach), front leg pushes behind (+sideReach)
    const stepFront = isLeftStride ? -sideReach : isRightStride ? sideReach : 0;
    const stepBack = isLeftStride ? sideReach : isRightStride ? -sideReach : 1;

    if (a.backHair === 'long_straight' || a.backHair === 'shoulder_waves' || a.backHair === 'wolf_mullet') {
      drawCurvedHairSpike(sctx, cx + 4, 13 + by, cx + 10, 21 + by, cx + 7, 34 + by, 3.6, INK, p.hair.deep, p.hair.base, p.hair.light);
      if (a.backHair === 'long_straight') {
        drawCurvedHairSpike(sctx, cx + 5, 14 + by, cx + 11, 22 + by, cx + 9, 32 + by, 2.3, INK, p.hair.shadow, p.hair.light, p.hair.highlight);
      }
    } else if (a.backHair === 'high_ponytail') {
      drawCurvedHairSpike(sctx, cx + 6, 10 + by, cx + 14, 14 + by, cx + 12, 26 + by, 2.3, INK, p.hair.deep, p.hair.base, p.hair.light);
      px(sctx, cx + 6, 10 + by, a.topTrimColor, 2, 2);
    } else if (a.backHair === 'twin_tails' || a.backHair === 'twin_curls') {
      drawCurvedHairSpike(sctx, cx + 5, 13 + by, cx + 12, 20 + by, cx + 10, 29 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    } else if (a.backHair === 'low_braid') {
      drawCurvedHairSpike(sctx, cx + 4, 18 + by, cx + 8, 24 + by, cx + 6, 31 + by, 1.5, INK, p.hair.deep, p.hair.base, p.hair.light);
      px(sctx, cx + 5, 29 + by, a.topTrimColor, 2, 1);
    } else if (a.backHair === 'spiky_mane') {
      drawCurvedHairSpike(sctx, cx + 5, 15 + by, cx + 12, 17 + by, cx + 13, 19 + by, 2.0, INK, p.hair.deep, p.hair.base, p.hair.light);
    } else if (a.backHair === 'double_buns') {
      fillEllipse(sctx, cx + 4, 8 + by, 3, 3, p.hair.base);
      px(sctx, cx + 3, 6 + by, p.hair.light, 2, 1);
    } else if (a.backHair === 'bob') {
      px(sctx, cx + 2, 15 + by, p.hair.shadow, 7, 7);
    } else if (a.backHair === 'braided_locs' || a.backHair === 'long_box_braids') {
      const len = a.backHair === 'long_box_braids' ? 16 : 11;
      for (let x = 2; x <= 6; x += 2) {
        px(sctx, cx + x, 14 + by, p.hair.shadow, 2, len);
        px(sctx, cx + x, 14 + len - 2 + by, '#eab308', 2, 1);
      }
    } else if (a.backHair === 'full_afro' || a.backHair === 'afro_puff') {
      fillEllipse(sctx, cx + 4, 12 + by, 6, 6, p.hair.base);
      px(sctx, cx + 2, 8 + by, p.hair.light, 4, 2);
    }

    drawBackAccessory(sctx, a.accessories.back, cx + 3, 21 + by, 1, a.jacketColor || a.topColor, a.topTrimColor, true, a);

    // Far (back) arm moves OPPOSITE to the back leg!
    // When facing RIGHT (flip=true), the FAR arm is the character's LEFT arm — show peeking Duel Disk rim when swinging forward!
    const backArmX = isNeutral ? cx + 1 : isLeftStride ? cx - 4 : cx + 3;
    const backArmY = isNeutral ? 29 + by : isLeftStride ? 28 + by : 29 + by;
    drawThickLimb(sctx, cx, 23 + by, backArmX, backArmY, 1.35, INK, p.arm.deep, p.arm.shadow, p.arm.base);
    if (!isNeutral && isLeftStride) {
      // Far hand briefly visible ahead of torso during full contrapposto stride
      px(sctx, backArmX - 1, backArmY, INK, 3, 3);
      px(sctx, backArmX, backArmY + 1, p.handSh, 2, 1);
    }
    if (flip && showDisk) {
      // Facing right: character's LEFT arm is the far side — crisp peeking Duel Disk blade tip ahead of torso
      const farDiskX = backArmX - 4;
      const farDiskY = backArmY + 1;
      px(sctx, farDiskX, farDiskY, INK, 5, 3);
      px(sctx, farDiskX + 1, farDiskY + 1, p.disk.body, 3, 1);
      px(sctx, farDiskX + 1, farDiskY + 1, p.disk.core, 1, 1);
    }

    const drawSideLeg = (dx: number, isBack: boolean, isTrailingPushOff: boolean) => {
      const lift = isTrailingPushOff ? -1 : 0;
      const startY = 32 + by;
      const endY = 38 + lift;
      const totalRows = Math.max(1, endY - startY + 1);
      const span = Math.max(1, endY - startY);
      const shortsRows = getShortsHemRows(a.bottomStyle, false);

      for (let y = startY; y <= endY; y++) {
        const rowIdx = y - startY;
        const t = rowIdx / span;
        const kneeBend = dx < -1 ? Math.sin(t * Math.PI) * -1 : dx > 2 ? Math.sin(t * Math.PI) * 0.6 : 0;
        const xx = Math.round(cx - 2 + dx * t + kneeBend);
        const isExposedSkin = skirt || (shorts && rowIdx >= shortsRows);
        const legCol = isExposedSkin ? (isBack ? p.skin.shadow : p.skin.base) : isBack ? p.bot.shadow : p.bot.base;
        const legHi = isExposedSkin ? p.skin.light : p.bot.light;
        const legSh = isExposedSkin ? p.skin.deep : p.bot.deep;

        px(sctx, xx - 1, y, INK, 1, 1);
        px(sctx, xx, y, legCol, 4, 1);
        px(sctx, xx + 1, y, isBack ? legCol : legHi, 1, 1);
        px(sctx, xx + 3, y, legSh, 1, 1);
        px(sctx, xx + 4, y, INK, 1, 1);
        if (!skirt && (!shorts || rowIdx < shortsRows)) {
          drawExtraLegPattern(sctx, a.bottomStyle, xx, y, 4, a.topTrimColor, p.bot, -1, false, rowIdx, shorts ? shortsRows : totalRows);
        }
      }
      drawLegAccessory(sctx, a.accessories.leg, cx - 2 + Math.round(dx * 0.5), startY, endY, 4, isBack ? -1 : 1, a, false);

      const bx = cx - 2 + dx;
      const byB = 39 + lift;
      // Ankle cuff
      px(sctx, bx - 1, byB, INK, 6, 1);
      px(sctx, bx - 1, byB + 1, INK, 1, 1);
      px(sctx, bx, byB + 1, isBack ? '#334155' : '#475569', 4, 1);
      px(sctx, bx + 1, byB + 1, isBack ? '#94a3b8' : '#ffffff', 1, 1);
      px(sctx, bx + 4, byB + 1, INK, 1, 1);
      px(sctx, bx - 1, byB + 2, INK, 6, 1);

      if (isTrailingPushOff) {
        // Push-off trailing boot: toe planted forward-down, heel tilted up behind with dark sole shadow!
        px(sctx, bx - 2, byB + 3, INK, 7, 1);
        px(sctx, bx - 2, byB + 3, INK, 1, 3);
        px(sctx, bx - 1, byB + 3, isBack ? p.shoe.shadow : p.shoe.base, 5, 1);
        px(sctx, bx - 2, byB + 4, isBack ? '#94a3b8' : '#cbd5e1', 2, 2);
        px(sctx, bx, byB + 4, p.shoe.deep, 4, 1);
        px(sctx, bx + 1, byB + 5, '#1e293b', 3, 1);
        px(sctx, bx + 4, byB + 3, INK, 1, 3);
        px(sctx, bx - 2, byB + 6, INK, 7, 1);
      } else {
        // Forward-planted or neutral side boot with crisp forward toe-cap (facing LEFT)
        const toeCol = isBack ? '#94a3b8' : '#cbd5e1';
        const toeSpec = isBack ? '#cbd5e1' : '#ffffff';
        const bodyCol = isBack ? p.shoe.shadow : p.shoe.base;
        const heelCol = isBack ? p.shoe.deep : p.shoe.shadow;
        px(sctx, bx - 3, byB + 3, INK, 1, 3);
        px(sctx, bx - 2, byB + 3, bodyCol, 6, 1);
        px(sctx, bx - 2, byB + 4, toeCol, 3, 2);
        px(sctx, bx - 2, byB + 4, toeSpec, 1, 1);
        px(sctx, bx + 1, byB + 4, heelCol, 3, 2);
        px(sctx, bx + 4, byB + 3, INK, 1, 3);
        px(sctx, bx - 3, byB + 6, INK, 8, 1);
      }
    };

    drawSideLeg(stepBack, true, isLeftStride);
    drawSideLeg(stepFront, false, isRightStride);

    if (skirt) {
      px(sctx, cx - 5, 31 + by, INK, 10, 6);
      px(sctx, cx - 4, 32 + by, p.bot.base, 8, 4);
      px(sctx, cx - 4, 35 + by, a.topTrimColor, 8, 1);
    }
    if (longCoat) {
      px(sctx, cx + 1, 30 + by, INK, 6, 12);
      px(sctx, cx + 2, 31 + by, p.top.shadow, 4, 10);
      px(sctx, cx + 2, 40 + by, a.topTrimColor, 4, 1);
    }

    px(sctx, cx - 5, 21 + by, INK, 10, 10);
    px(sctx, cx - 4, 22 + by, p.top.base, 8, 8);
    px(sctx, cx - 4, 22 + by, p.top.light, 3, 2);
    px(sctx, cx + 2, 23 + by, p.top.shadow, 2, 7);
    px(sctx, cx - 4, 23 + by, p.shirt.base, 1, 6);
    px(sctx, cx - 3, 23 + by, p.trim.base, 1, 6);
    px(sctx, cx - 1, 23 + by, '#ffffff', 1, 1);
    px(sctx, cx - 5, 30 + by, INK, 10, 2);
    px(sctx, cx - 4, 30 + by, p.belt.base, 8, 1);
    px(sctx, cx - 4, 30 + by, '#ffffff', 2, 2);
    drawTopAndJacketDetail(sctx, a, cx, 21 + by, 1, false);

    // Near (front) arm moves OPPOSITE to front leg!
    // When facing LEFT (!flip), the NEAR arm IS the character's LEFT arm — mount horizontal Duel Disk along forearm!
    const handX = isNeutral ? cx : isLeftStride ? cx + (running ? 4 : 3) : cx - (running ? 5 : 4);
    const handY = isNeutral ? 29 + by : isLeftStride ? 28 + by : 27 + by;
    drawThickLimb(sctx, cx, 23 + by, handX, handY, 1.4, INK, p.arm.shadow, p.arm.base, p.arm.light);
    px(sctx, handX - 2, handY, INK, 5, 3);
    px(sctx, handX - 1, handY + 1, p.cuffCol, 3, 1);
    px(sctx, handX - 1, handY + 1, '#ffffff', 1, 1);
    px(sctx, handX - 1, handY + 3, p.handCol, 3, 2);
    px(sctx, handX - 1, handY + 4, p.handSh, 3, 1);
    if (!flip && showDisk) {
      // Left-facing profile: Duel Disk mounted cleanly on near LEFT forearm extending forward
      px(sctx, handX - 6, handY, INK, 7, 4);
      px(sctx, handX - 5, handY + 1, p.disk.body, 5, 2);
      px(sctx, handX - 4, handY + 1, p.disk.core, 3, 1);
      px(sctx, handX - 1, handY + 2, '#ef4444', 1, 1);
      px(sctx, handX - 5, handY + 1, '#ffffff', 1, 1);
    }

    px(sctx, cx - 2, 20 + by, p.skin.shadow, 3, 2);
    for (let y = 13; y <= 20; y++) {
      const w = y < 18 ? 8 : y === 18 ? 7 : y === 19 ? 5 : 3;
      const fx = cx - 5 + (y > 18 ? 1 : 0);
      px(sctx, fx - 1, y + by, INK, 1, 1);
      px(sctx, fx, y + by, p.skin.base, w, 1);
      px(sctx, fx + w, y + by, INK, 1, 1);
    }
    px(sctx, cx - 4, 14 + by, p.skin.shadow, 7, 2);
    px(sctx, cx - 4, 18 + by, p.skin.light, 3, 2);
    px(sctx, cx - 4, 21 + by, INK, 4, 1);

    px(sctx, cx - 5, 15 + by, INK, 3, 1);
    px(sctx, cx - 5, 16 + by, '#ffffff', 1, 1);
    px(sctx, cx - 4, 16 + by, INK, 1, 2);
    px(sctx, cx - 5, 17 + by, a.eyeColor, 1, 1);
    if (a.accessories.eyewear === 'round_specs') {
      px(sctx, cx - 6, 15 + by, '#94a3b8', 4, 3);
      px(sctx, cx - 5, 16 + by, '#e0f2fe', 2, 2);
      px(sctx, cx - 2, 16 + by, '#64748b', 3, 1);
    } else if (a.accessories.eyewear !== 'none') {
      px(sctx, cx - 5, 16 + by, '#1e293b', 5, 1);
    }

    // Style-specific side hair profile
    const fhSide = a.frontHair;
    if (fhSide === 'pompadour') {
      drawCurvedHairSpike(sctx, cx - 1, 10 + by, cx - 8, 3 + by, cx - 11, 5 + by, 3.1, INK, p.hair.deep, p.hair.base, p.hair.highlight);
      fillEllipse(sctx, cx + 2, 12 + by, 5, 4, p.hair.base);
    } else if (fhSide === 'flat_top_fade') {
      px(sctx, cx - 5, 7 + by, p.hair.base, 11, 6);
      px(sctx, cx - 4, 7 + by, p.hair.light, 9, 2);
      px(sctx, cx + 2, 12 + by, p.hair.shadow, 4, 3);
    } else if (fhSide === 'undercut_crop') {
      fillEllipse(sctx, cx + 1, 11 + by, 6, 4, p.hair.base);
      px(sctx, cx + 2, 13 + by, p.skin.shadow, 4, 3);
    } else if (fhSide === 'high_top_taper') {
      px(sctx, cx - 5, 4 + by, INK, 11, 9);
      px(sctx, cx - 4, 5 + by, p.hair.base, 9, 7);
      px(sctx, cx - 4, 5 + by, p.hair.light, 9, 2);
    } else if (fhSide === 'afro_taper') {
      fillEllipse(sctx, cx + 1, 10 + by, 7, 6, p.hair.base);
      px(sctx, cx - 3, 6 + by, p.hair.light, 7, 2);
    } else if (fhSide === 'cornrows' || fhSide === 'waves_360') {
      fillEllipse(sctx, cx + 1, 11 + by, 6, 4, p.hair.base);
      px(sctx, cx - 4, 9 + by, p.hair.light, 8, 1);
      px(sctx, cx + 2, 13 + by, p.skin.shadow, 4, 2);
    } else if (fhSide === 'box_braids' || fhSide === 'two_strand_twists') {
      fillEllipse(sctx, cx + 1, 11 + by, 6, 4, p.hair.base);
      px(sctx, cx - 2, 12 + by, p.hair.shadow, 2, 11);
      px(sctx, cx + 2, 13 + by, p.hair.base, 2, 11);
      if (fhSide === 'box_braids') px(sctx, cx + 2, 23 + by, '#eab308', 2, 1);
    } else if (fhSide === 'freeform_locs') {
      fillEllipse(sctx, cx + 1, 11 + by, 6, 4, p.hair.base);
      drawCurvedHairSpike(sctx, cx + 2, 10 + by, cx + 8, 3 + by, cx + 9, 1 + by, 2.0, INK, p.hair.deep, p.hair.base, p.bang.light);
      drawCurvedHairSpike(sctx, cx - 1, 11 + by, cx - 7, 13 + by, cx - 7, 18 + by, 1.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    } else if (fhSide === 'low_taper_fade' || fhSide === 'sponge_twists') {
      fillEllipse(sctx, cx + 1, 10 + by, 6, 4.5, p.hair.base);
      px(sctx, cx - 3, 7 + by, p.hair.light, 6, 2);
    } else if (fhSide === 'kuriboh_spiky') {
      // Jaden Yuki: wide two-tone Kuriboh chestnut dome + chunky layered rear wings + dark chocolate underlayer nape/sideburn
      drawCurvedHairSpike(sctx, cx + 3, 10 + by, cx + 10, 7 + by, cx + 11, 5 + by, 2.3, INK, p.hair.deep, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx + 4, 13 + by, cx + 11, 12 + by, cx + 12, 11 + by, 2.2, INK, p.hair.deep, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx + 4, 16 + by, cx + 10, 17 + by, cx + 11, 19 + by, 1.9, INK, p.hairUnder.deep, p.hairUnder.base, p.hairUnder.light);
      fillEllipse(sctx, cx + 1, 10 + by, 7, 5, p.hair.base);
      fillEllipse(sctx, cx, 8 + by, 4, 2, p.hair.light);
      px(sctx, cx + 1, 14 + by, p.hairUnder.base, 3, 5);
      drawCurvedHairSpike(sctx, cx - 1, 11 + by, cx - 7, 11 + by, cx - 9, 13 + by, 1.8, INK, p.hair.shadow, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx, 13 + by, cx - 5, 14 + by, cx - 7, 16 + by, 1.3, INK, p.hairUnder.deep, p.hairUnder.base, p.hairUnder.light);
    } else if (fhSide === 'bowl_spikes') {
      // Syrus Truesdale: sleek rounded teal bowl-cut helmet hugging skull with blunt fringe (no rear anime horns!)
      fillEllipse(sctx, cx + 1, 11 + by, 7, 4.8, p.hair.base);
      px(sctx, cx - 4, 9 + by, p.hair.highlight, 8, 2);
      px(sctx, cx + 3, 12 + by, p.hair.base, 5, 6);
      px(sctx, cx + 4, 16 + by, p.hair.shadow, 4, 3);
      px(sctx, cx - 6, 10 + by, p.hair.base, 7, 3);
      px(sctx, cx - 6, 12 + by, p.hair.shadow, 6, 1);
      px(sctx, cx - 6, 13 + by, INK, 6, 1);
      px(sctx, cx + 1, 13 + by, p.hair.shadow, 2, 4);
    } else if (fhSide === 'academy_classic') {
      // Bastion Misawa: neat short cropped scholar crown, crisp sideburn, angled front brow fringe (no wild spikes!)
      fillEllipse(sctx, cx + 1, 11 + by, 6, 3.8, p.hair.base);
      px(sctx, cx - 3, 8 + by, p.hair.light, 7, 1);
      px(sctx, cx + 4, 12 + by, p.hair.shadow, 3, 6);
      px(sctx, cx + 3, 17 + by, p.hair.deep, 3, 2);
      px(sctx, cx + 1, 13 + by, p.hair.shadow, 2, 4);
      px(sctx, cx - 4, 12 + by, p.hair.shadow, 2, 1);
      drawCurvedHairSpike(sctx, cx - 2, 10 + by, cx - 6, 11 + by, cx - 7, 13 + by, 1.3, INK, p.hair.deep, p.hair.base, p.hair.light);
    } else if (fhSide === 'side_sweep') {
      // Alexis Rhodes: smooth rounded feminine crown + sweeping frontal bang + cheek-framing strand (zero rear spikes!)
      fillEllipse(sctx, cx + 1, 11 + by, 6.5, 4.2, p.hair.base);
      px(sctx, cx - 2, 8 + by, p.hair.light, 6, 2);
      drawCurvedHairSpike(sctx, cx - 1, 10 + by, cx - 6, 12 + by, cx - 8, 15 + by, 1.6, INK, p.hair.deep, p.hair.base, p.bang.highlight);
      drawCurvedHairSpike(sctx, cx + 1, 13 + by, cx - 1, 17 + by, cx - 2, 21 + by, 1.2, INK, p.hair.deep, p.hair.shadow, p.hair.base);
    } else if (fhSide === 'kaiser_part') {
      // Zane Truesdale: smooth rounded Kaiser crown, clean tapered nape, signature long cheek-curtain lock
      fillEllipse(sctx, cx + 1, 11 + by, 6.5, 4.3, p.hair.base);
      px(sctx, cx - 2, 8 + by, p.hair.light, 6, 1);
      px(sctx, cx + 3, 13 + by, p.hair.shadow, 4, 6);
      px(sctx, cx + 4, 18 + by, p.hair.deep, 2, 2);
      px(sctx, cx, 13 + by, p.hair.shadow, 2, 6);
      drawCurvedHairSpike(sctx, cx - 2, 10 + by, cx - 6, 14 + by, cx - 5, 20 + by, 1.6, INK, p.hair.deep, p.hair.base, p.hair.light);
    } else if (fhSide === 'wing_horns') {
      // Chazz Princeton: razor-sharp upward-swept obsidian wing horns + curved forward cowlick horn
      drawCurvedHairSpike(sctx, cx + 2, 10 + by, cx + 9, 4 + by, cx + 13, 2 + by, 2.0, INK, p.hair.deep, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx + 3, 13 + by, cx + 11, 9 + by, cx + 14, 7 + by, 1.7, INK, p.hair.deep, p.hair.base, p.hair.light);
      fillEllipse(sctx, cx + 1, 11 + by, 6, 4.2, p.hair.base);
      px(sctx, cx - 2, 8 + by, p.hair.light, 6, 1);
      drawCurvedHairSpike(sctx, cx - 1, 10 + by, cx - 6, 11 + by, cx - 9, 14 + by, 1.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    } else if (fhSide === 'wild_layered' || fhSide === 'unlock_pharaoh_spikes' || fhSide === 'unlock_crimson_flare') {
      drawCurvedHairSpike(sctx, cx + 1, 10 + by, cx + 7, 2 + by, cx + 2, 0 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx + 3, 11 + by, cx + 12, 5 + by, cx + 11, 2 + by, 2.2, INK, p.hair.deep, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx + 4, 14 + by, cx + 13, 11 + by, cx + 14, 9 + by, 1.9, INK, p.hair.deep, p.hair.base, p.hair.light);
      fillEllipse(sctx, cx + 1, 12 + by, 6, 5, p.hair.base);
      drawCurvedHairSpike(sctx, cx - 1, 12 + by, cx - 8, 13 + by, cx - 10, 15 + by, 1.5, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    } else {
      drawCurvedHairSpike(sctx, cx + 2, 11 + by, cx + 9, 7 + by, cx + 9, 5 + by, 1.9, INK, p.hair.deep, p.hair.base, p.hair.light);
      drawCurvedHairSpike(sctx, cx + 3, 14 + by, cx + 10, 14 + by, cx + 11, 15 + by, 1.6, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
      fillEllipse(sctx, cx + 1, 12 + by, 6, 5, p.hair.base);
      fillEllipse(sctx, cx, 10 + by, 4, 2, p.hair.light);
      drawCurvedHairSpike(sctx, cx - 1, 12 + by, cx - 7, 13 + by, cx - 8, fhSide === 'visor_bangs' ? 19 + by : 15 + by, 1.4, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    }

    drawHeadgear36(sctx, a.accessories.headgear, a.topColor, cx, by, false, a);

    if (flip) {
      ctx.save();
      ctx.translate(36, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sideC, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(sideC, 0, 0);
    }
  }

  return applyPixelOutline(rawC, INK, false);
}

function drawBackHair36(
  ctx: CanvasRenderingContext2D,
  bh: CharacterAppearance['backHair'],
  hair: ColorRamp,
  tip: ColorRamp,
  cx: number,
  by: number,
  isUp: boolean,
  tieColor = '#eab308'
): void {
  if (drawExtraBackHair(ctx, bh, hair, tip, cx, by, 1, isUp, tieColor)) return;
  if (bh === 'cropped') {
    // Clean short taper - subtle nape shadow only on back view
    if (isUp) px(ctx, cx - 5, 19 + by, hair.deep, 10, 2);
  } else if (bh === 'layered_short') {
    drawCurvedHairSpike(ctx, cx - 5, 17 + by, cx - 9, 19 + by, cx - 10, 21 + by, 1.5, INK, hair.deep, hair.shadow, hair.base);
    drawCurvedHairSpike(ctx, cx + 5, 17 + by, cx + 9, 19 + by, cx + 10, 21 + by, 1.5, INK, hair.deep, hair.shadow, hair.base);
  } else if (bh === 'long_straight') {
    px(ctx, cx - 8, 15 + by, INK, 16, 17);
    px(ctx, cx - 7, 16 + by, hair.shadow, 14, 15);
    px(ctx, cx - 5, 16 + by, hair.base, 10, 12);
    px(ctx, cx - 6, 28 + by, tip.base, 12, 3);
  } else if (bh === 'shoulder_waves') {
    drawCurvedHairSpike(ctx, cx - 5, 16 + by, cx - 10, 21 + by, cx - 9, 27 + by, 2.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 16 + by, cx + 10, 21 + by, cx + 9, 27 + by, 2.2, INK, hair.deep, hair.base, hair.light);
    if (isUp) px(ctx, cx - 6, 18 + by, hair.shadow, 12, 7);
  } else if (bh === 'twin_curls') {
    for (let i = 0; i < 3; i++) {
      fillEllipse(ctx, cx - 8, 17 + by + i * 4, 3, 2, i === 2 ? tip.base : hair.base);
      fillEllipse(ctx, cx + 8, 17 + by + i * 4, 3, 2, i === 2 ? tip.base : hair.base);
      px(ctx, cx - 9, 16 + by + i * 4, hair.light, 2, 1);
      px(ctx, cx + 7, 16 + by + i * 4, hair.light, 2, 1);
    }
  } else if (bh === 'high_ponytail') {
    if (isUp) {
      px(ctx, cx - 2, 11 + by, tieColor, 4, 2);
      drawCurvedHairSpike(ctx, cx, 12 + by, cx + 3, 20 + by, cx + 1, 29 + by, 2.8, INK, hair.deep, hair.base, hair.light);
    } else {
      px(ctx, cx + 4, 9 + by, tieColor, 2, 2);
      drawCurvedHairSpike(ctx, cx + 5, 10 + by, cx + 12, 15 + by, cx + 11, 24 + by, 2.1, INK, hair.deep, hair.base, hair.light);
    }
  } else if (bh === 'twin_tails') {
    px(ctx, cx - 7, 13 + by, tieColor, 2, 2);
    px(ctx, cx + 5, 13 + by, tieColor, 2, 2);
    drawCurvedHairSpike(ctx, cx - 6, 14 + by, cx - 13, 18 + by, cx - 12, 28 + by, 2.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 6, 14 + by, cx + 13, 18 + by, cx + 12, 28 + by, 2.2, INK, hair.deep, hair.base, hair.light);
  } else if (bh === 'low_braid') {
    for (let i = 0; i < 4; i++) {
      fillEllipse(ctx, cx + (isUp ? 0 : 7), 19 + by + i * 3, 2, 2, i % 2 === 0 ? hair.base : hair.shadow);
    }
    px(ctx, cx + (isUp ? -1 : 6), 29 + by, tieColor, 2, 2);
  } else if (bh === 'spiky_mane') {
    drawCurvedHairSpike(ctx, cx - 5, 16 + by, cx - 11, 17 + by, cx - 13, 19 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 16 + by, cx + 11, 17 + by, cx + 13, 19 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 4, 20 + by, cx - 10, 22 + by, cx - 12, 24 + by, 1.8, INK, hair.deep, hair.shadow, hair.base);
    drawCurvedHairSpike(ctx, cx + 4, 20 + by, cx + 10, 22 + by, cx + 12, 24 + by, 1.8, INK, hair.deep, hair.shadow, hair.base);
  } else if (bh === 'bob') {
    px(ctx, cx - 8, 14 + by, INK, 16, 9);
    px(ctx, cx - 7, 15 + by, hair.shadow, 14, 7);
    px(ctx, cx - 6, 15 + by, hair.base, 12, 4);
  } else if (bh === 'wolf_mullet') {
    px(ctx, cx - 5, 18 + by, INK, 10, 11);
    px(ctx, cx - 4, 19 + by, hair.shadow, 8, 9);
    drawCurvedHairSpike(ctx, cx - 4, 21 + by, cx - 9, 25 + by, cx - 10, 28 + by, 1.6, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 4, 21 + by, cx + 9, 25 + by, cx + 10, 28 + by, 1.6, INK, hair.deep, hair.base, hair.light);
    px(ctx, cx - 2, 27 + by, tip.base, 4, 3);
  } else if (bh === 'double_buns') {
    fillEllipse(ctx, cx - 8, 8 + by, 4, 4, hair.shadow);
    fillEllipse(ctx, cx - 8, 7 + by, 3, 3, hair.base);
    px(ctx, cx - 9, 6 + by, hair.light, 2, 1);
    px(ctx, cx - 7, 10 + by, tieColor, 2, 2);
    fillEllipse(ctx, cx + 8, 8 + by, 4, 4, hair.shadow);
    fillEllipse(ctx, cx + 8, 7 + by, 3, 3, hair.base);
    px(ctx, cx + 7, 6 + by, hair.light, 2, 1);
    px(ctx, cx + 5, 10 + by, tieColor, 2, 2);
  }
}

function drawRadiatingHairBack36(
  ctx: CanvasRenderingContext2D,
  fh: CharacterAppearance['frontHair'],
  hair: ColorRamp,
  hairUnder: ColorRamp,
  cx: number,
  by: number
): void {
  if (fh === 'unlock_pharaoh_spikes') {
    // Legendary 5-point Yugi Muto star silhouette
    drawCurvedHairSpike(ctx, cx, 10 + by, cx, 2 + by, cx, 0 + by, 2.3, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx - 4, 11 + by, cx - 9, 4 + by, cx - 13, 2 + by, 2.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 4, 11 + by, cx + 9, 4 + by, cx + 13, 2 + by, 2.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 6, 13 + by, cx - 12, 10 + by, cx - 15, 8 + by, 2.0, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 6, 13 + by, cx + 12, 10 + by, cx + 15, 8 + by, 2.0, INK, hair.deep, hair.base, hair.light);
    fillEllipse(ctx, cx, 13 + by, 8, 6, hairUnder.deep);
  } else if (fh === 'unlock_crimson_flare') {
    // Tall swept twin-dragon boss crest
    drawCurvedHairSpike(ctx, cx - 1, 11 + by, cx - 3, 3 + by, cx + 1, 0 + by, 2.8, INK, hairUnder.deep, hairUnder.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx + 2, 11 + by, cx + 7, 4 + by, cx + 10, 2 + by, 2.3, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 5, 13 + by, cx - 11, 10 + by, cx - 14, 10 + by, 1.8, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 13 + by, cx + 11, 10 + by, cx + 14, 10 + by, 1.8, INK, hair.deep, hair.base, hair.light);
    fillEllipse(ctx, cx, 13 + by, 8, 6, hair.base);
  } else if (fh === 'wild_layered') {
    // Tall spiky anime crown bursting upward
    drawCurvedHairSpike(ctx, cx - 3, 10 + by, cx - 5, 3 + by, cx - 3, 1 + by, 2.1, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx + 2, 10 + by, cx + 5, 3 + by, cx + 6, 1 + by, 2.1, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx - 5, 12 + by, cx - 10, 7 + by, cx - 13, 6 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 12 + by, cx + 10, 7 + by, cx + 13, 6 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    fillEllipse(ctx, cx, 13 + by, 8, 5, hair.base);
  } else if (fh === 'duelist_crest') {
    // High twin V-horns framing center brow window
    drawCurvedHairSpike(ctx, cx - 3, 11 + by, cx - 7, 5 + by, cx - 8, 2 + by, 2.1, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx + 3, 11 + by, cx + 7, 5 + by, cx + 8, 2 + by, 2.1, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx - 6, 15 + by, cx - 10, 14 + by, cx - 12, 16 + by, 1.7, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 15 + by, cx + 10, 14 + by, cx + 12, 16 + by, 1.7, INK, hairUnder.deep, hairUnder.base, hair.base);
    fillEllipse(ctx, cx, 12 + by, 7, 5, hair.base);
  } else if (fh === 'wing_horns') {
    // Chazz-style sharp upward-curving wing horns above ears + sleek mid temple blades
    drawCurvedHairSpike(ctx, cx - 5, 13 + by, cx - 10, 8 + by, cx - 14, 4 + by, 2.3, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 13 + by, cx + 10, 8 + by, cx + 14, 4 + by, 2.3, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 6, 15 + by, cx - 11, 13 + by, cx - 14, 11 + by, 1.7, INK, hair.deep, hair.shadow, hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 15 + by, cx + 11, 13 + by, cx + 14, 11 + by, 1.7, INK, hair.deep, hair.shadow, hair.base);
    fillEllipse(ctx, cx, 11 + by, 7, 4, hair.base);
  } else if (fh === 'kuriboh_spiky') {
    drawCurvedHairSpike(ctx, cx - 4, 11 + by, cx - 8, 6 + by, cx - 10, 6 + by, 2.1, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx + 3, 11 + by, cx + 8, 6 + by, cx + 10, 6 + by, 2.1, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx - 6, 15 + by, cx - 11, 13 + by, cx - 12, 13 + by, 1.8, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 15 + by, cx + 11, 13 + by, cx + 12, 13 + by, 1.8, INK, hairUnder.deep, hairUnder.base, hair.base);
    fillEllipse(ctx, cx, 11 + by, 8, 5, hair.base);
  } else if (fh === 'messy_shag') {
    // Cowlick top-left + chaotic windswept lower tufts
    drawCurvedHairSpike(ctx, cx - 1, 9 + by, cx - 5, 3 + by, cx - 8, 2 + by, 1.9, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(ctx, cx - 6, 12 + by, cx - 11, 9 + by, cx - 13, 10 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 6, 12 + by, cx + 11, 8 + by, cx + 13, 9 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 6, 16 + by, cx - 10, 17 + by, cx - 11, 19 + by, 1.6, INK, hairUnder.deep, hairUnder.shadow, hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 16 + by, cx + 10, 17 + by, cx + 11, 19 + by, 1.6, INK, hairUnder.deep, hairUnder.shadow, hair.base);
    fillEllipse(ctx, cx, 11 + by, 8, 5, hair.base);
  } else if (fh === 'pompadour') {
    drawCurvedHairSpike(ctx, cx, 10 + by, cx - 5, 2 + by, cx + 5, 1 + by, 3.6, INK, hair.deep, hair.base, hair.highlight);
    fillEllipse(ctx, cx, 11 + by, 7, 5, hair.base);
  } else if (fh === 'flat_top_fade') {
    // Crisp flat-top geometric box silhouette!
    px(ctx, cx - 8, 7 + by, INK, 16, 8);
    px(ctx, cx - 7, 8 + by, hair.base, 14, 6);
    px(ctx, cx - 6, 8 + by, hair.light, 12, 2);
  } else if (fh === 'undercut_crop') {
    // Tight close-cropped head with tapered temple skin
    fillEllipse(ctx, cx, 11 + by, 6, 4, hair.base);
  } else if (fh === 'hime_cut') {
    fillEllipse(ctx, cx, 11 + by, 8, 5, hair.base);
    px(ctx, cx - 8, 12 + by, INK, 16, 11);
    px(ctx, cx - 7, 13 + by, hair.shadow, 14, 9);
  } else if (fh === 'fluffy_curls') {
    // Baroque billowing side puffs
    fillEllipse(ctx, cx, 10 + by, 8, 5, hair.base);
    fillEllipse(ctx, cx - 8, 13 + by, 4, 4, hair.base);
    fillEllipse(ctx, cx + 8, 13 + by, 4, 4, hair.base);
    fillEllipse(ctx, cx - 8, 17 + by, 3, 3, hair.shadow);
    fillEllipse(ctx, cx + 8, 17 + by, 3, 3, hair.shadow);
  } else if (fh === 'high_top_taper') {
    px(ctx, cx - 7, 2 + by, INK, 14, 11);
    px(ctx, cx - 6, 3 + by, hair.base, 12, 9);
    px(ctx, cx - 5, 3 + by, hair.light, 10, 2);
  } else if (fh === 'afro_taper') {
    fillEllipse(ctx, cx, 9 + by, 9, 6, hair.shadow);
    fillEllipse(ctx, cx, 8 + by, 8, 5, hair.base);
  } else if (fh === 'freeform_locs') {
    drawCurvedHairSpike(ctx, cx - 4, 10 + by, cx - 8, 4 + by, cx - 10, 1 + by, 1.8, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx, 9 + by, cx, 3 + by, cx + 1, 0 + by, 1.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 4, 10 + by, cx + 8, 4 + by, cx + 10, 2 + by, 1.8, INK, hair.deep, hair.base, hair.light);
    fillEllipse(ctx, cx, 11 + by, 7, 5, hair.base);
  } else if (fh === 'box_braids' || fh === 'two_strand_twists') {
    fillEllipse(ctx, cx, 11 + by, 8, 5, hair.base);
    px(ctx, cx - 8, 13 + by, hair.shadow, 2, 8);
    px(ctx, cx + 6, 13 + by, hair.shadow, 2, 8);
  } else {
    fillEllipse(ctx, cx, 11 + by, 8, 5, hair.base);
    px(ctx, cx - 5, 8 + by, hair.light, 10, 2);
  }
}

function drawFrontHair36(
  ctx: CanvasRenderingContext2D,
  fh: CharacterAppearance['frontHair'],
  hair: ColorRamp,
  bang: ColorRamp,
  hairUnder: ColorRamp,
  cx: number,
  by: number
): void {
  if (drawExtraFrontHair(ctx, fh, hair, bang, hairUnder, cx, by, 1)) return;
  if (fh === 'unlock_pharaoh_spikes') {
    // Iconic gold/highlight lightning bangs + dramatic outer star framing
    drawCurvedHairSpike(ctx, cx - 2, 12 + by, cx - 4, 15 + by, cx - 6, 17 + by, 1.2, INK, bang.shadow, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, cx + 2, 12 + by, cx + 4, 15 + by, cx + 6, 17 + by, 1.2, INK, bang.shadow, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx, 14 + by, cx, 16 + by, 1.0, INK, hair.deep, hair.base, hair.light);
    px(ctx, cx - 7, 14 + by, hairUnder.shadow, 2, 6);
    px(ctx, cx + 5, 14 + by, hairUnder.shadow, 2, 6);
  } else if (fh === 'unlock_crimson_flare') {
    // Sweeping center flame lock + bold twin cheek blades
    drawCurvedHairSpike(ctx, cx, 10 + by, cx - 1, 14 + by, cx - 2, 18 + by, 1.35, INK, bang.shadow, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, cx + 2, 11 + by, cx + 6, 14 + by, cx + 8, 18 + by, 1.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 5, 12 + by, cx - 7, 16 + by, cx - 7, 21 + by, 1.0, INK, bang.shadow, bang.base, bang.highlight);
  } else if (fh === 'wild_layered') {
    // Tall swept crest & diagonal spiky V-bangs
    drawCurvedHairSpike(ctx, cx, 12 + by, cx, 8 + by, cx, 5 + by, 1.1, INK, bang.shadow, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, cx - 1, 13 + by, cx - 5, 14 + by, cx - 9, 17 + by, 1.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 1, 13 + by, cx + 5, 14 + by, cx + 9, 17 + by, 1.2, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 6, 14 + by, cx - 7, 18 + by, cx - 6, 21 + by, 0.95, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 14 + by, cx + 7, 18 + by, cx + 6, 21 + by, 0.95, INK, hairUnder.deep, hairUnder.base, hair.base);
  } else if (fh === 'duelist_crest') {
    // Twin curved M-crest bangs arching outward from high central brow widow's peak
    drawCurvedHairSpike(ctx, cx, 11 + by, cx - 3, 10 + by, cx - 7, 14 + by, 1.3, INK, bang.shadow, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx + 3, 10 + by, cx + 7, 14 + by, 1.3, INK, bang.shadow, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx, 14 + by, cx, 15 + by, 0.9, INK, hair.deep, hair.base, hair.light);
    px(ctx, cx - 7, 14 + by, hairUnder.base, 2, 6);
    px(ctx, cx + 5, 14 + by, hairUnder.base, 2, 6);
  } else if (fh === 'kuriboh_spiky') {
    // Classic Jaden layered rounded Kuriboh cap + jagged brow teeth
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 4, 8 + by, hair.light, 7, 2);
    px(ctx, cx - 2, 7 + by, hair.highlight, 4, 1);
    drawCurvedHairSpike(ctx, cx - 4, 12 + by, cx - 5, 14 + by, cx - 5, 16 + by, 1.0, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(ctx, cx, 12 + by, cx, 14 + by, cx, 16 + by, 1.0, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(ctx, cx + 4, 12 + by, cx + 5, 14 + by, cx + 5, 16 + by, 1.0, INK, hairUnder.deep, hairUnder.base, hair.base);
    px(ctx, cx - 7, 14 + by, hairUnder.shadow, 2, 5);
    px(ctx, cx + 5, 14 + by, hairUnder.shadow, 2, 5);
  } else if (fh === 'messy_shag') {
    // Tousled criss-cross choppy locks across forehead (irregular!)
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 5, 9 + by, hair.light, 5, 2);
    drawCurvedHairSpike(ctx, cx - 5, 11 + by, cx - 2, 14 + by, cx, 17 + by, 1.1, INK, hairUnder.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx + 4, 11 + by, cx + 1, 14 + by, cx - 2, 16 + by, 1.0, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(ctx, cx + 5, 12 + by, cx + 6, 15 + by, cx + 7, 17 + by, 1.0, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx - 6, 13 + by, cx - 8, 17 + by, cx - 7, 20 + by, 0.95, INK, hair.deep, hair.shadow, hair.base);
  } else if (fh === 'swept_rival') {
    // Seto Kaiba sharp central part & wide tapered wing curtains flanking cheeks
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 4, 8 + by, hair.light, 8, 2);
    px(ctx, cx, 9 + by, hair.deep, 1, 3);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx - 5, 13 + by, cx - 8, 18 + by, 1.4, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx + 5, 13 + by, cx + 8, 18 + by, 1.4, INK, hair.deep, hair.base, hair.light);
    px(ctx, cx - 7, 15 + by, hair.shadow, 2, 6);
    px(ctx, cx + 5, 15 + by, hair.shadow, 2, 6);
  } else if (fh === 'academy_classic') {
    // Neat side-parted honor student trim — crisp straight brow line stopping above eyes!
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 5, 8 + by, hair.light, 9, 2);
    px(ctx, cx - 6, 11 + by, hair.base, 12, 3);
    px(ctx, cx - 3, 9 + by, INK, 1, 3); // crisp left side-part notch
    px(ctx, cx - 6, 13 + by, hair.shadow, 12, 1);
    px(ctx, cx - 7, 13 + by, hair.shadow, 2, 4);
    px(ctx, cx + 5, 13 + by, hair.shadow, 2, 4);
  } else if (fh === 'hime_cut') {
    // Blunt straight ruler-cut bangs + long thick cheek locks
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 4, 8 + by, hair.highlight, 8, 1);
    px(ctx, cx - 6, 12 + by, hair.base, 12, 3);
    px(ctx, cx - 6, 14 + by, INK, 12, 1);
    px(ctx, cx - 7, 14 + by, hair.shadow, 2, 8);
    px(ctx, cx + 5, 14 + by, hair.shadow, 2, 8);
  } else if (fh === 'side_sweep') {
    // Smooth dramatic diagonal sweep from left temple across entire brow to right ear
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 4, 8 + by, hair.light, 7, 2);
    drawCurvedHairSpike(ctx, cx - 5, 10 + by, cx + 1, 12 + by, cx + 7, 16 + by, 1.5, INK, hair.deep, hair.base, bang.light);
    drawCurvedHairSpike(ctx, cx - 6, 12 + by, cx - 7, 16 + by, cx - 6, 20 + by, 0.9, INK, hair.deep, hair.shadow, hair.base);
  } else if (fh === 'undercut_crop') {
    // Short athletic micro-crop exposing forehead & high clean temples
    fillEllipse(ctx, cx, 10 + by, 6, 3, hair.base);
    px(ctx, cx - 4, 8 + by, hair.light, 8, 1);
    px(ctx, cx - 5, 11 + by, hair.shadow, 10, 2);
    px(ctx, cx - 2, 12 + by, hair.base, 4, 1);
  } else if (fh === 'braided_fringe') {
    // Textured horizontal braided headband across brow + soft parted wisps below
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 6, 11 + by, INK, 12, 3);
    px(ctx, cx - 5, 11 + by, hair.shadow, 10, 2);
    for (let bx = cx - 5; bx <= cx + 3; bx += 2) {
      px(ctx, bx, 11 + by, hair.highlight, 1, 1);
      px(ctx, bx + 1, 12 + by, bang.light, 1, 1);
    }
    px(ctx, cx - 7, 14 + by, hair.shadow, 2, 6);
    px(ctx, cx + 5, 14 + by, hair.shadow, 2, 6);
  } else if (fh === 'pompadour') {
    // Big rolled front wave crest curving up above hairline
    drawCurvedHairSpike(ctx, cx - 3, 12 + by, cx, 5 + by, cx + 4, 7 + by, 2.2, INK, hair.shadow, hair.base, hair.highlight);
    px(ctx, cx - 6, 11 + by, hair.shadow, 12, 2);
    px(ctx, cx - 7, 13 + by, hair.deep, 2, 4);
    px(ctx, cx + 5, 13 + by, hair.deep, 2, 4);
  } else if (fh === 'visor_bangs') {
    // Heavy straight curtain covering the ENTIRE left eye!
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 5, 8 + by, hair.light, 8, 2);
    px(ctx, cx - 6, 11 + by, hairUnder.base, 7, 7);
    px(ctx, cx - 5, 17 + by, hairUnder.shadow, 4, 2);
    px(ctx, cx + 1, 11 + by, hair.base, 5, 3);
    px(ctx, cx + 5, 13 + by, hair.shadow, 2, 5);
  } else if (fh === 'asymmetric') {
    // Short cropped left, dramatic long swept swoop over right cheek
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 5, 9 + by, hair.light, 6, 2);
    px(ctx, cx - 6, 11 + by, hair.shadow, 4, 2);
    drawCurvedHairSpike(ctx, cx + 1, 11 + by, cx + 6, 14 + by, cx + 8, 21 + by, 1.5, INK, hair.deep, bang.base, bang.highlight);
  } else if (fh === 'fluffy_curls') {
    // Scalloped puffy curls across forehead & curly temples
    fillEllipse(ctx, cx - 4, 11 + by, 3, 2, hair.base);
    fillEllipse(ctx, cx, 10 + by, 3, 2, hair.light);
    fillEllipse(ctx, cx + 4, 11 + by, 3, 2, hair.base);
    px(ctx, cx - 5, 12 + by, hair.highlight, 2, 1);
    px(ctx, cx + 3, 12 + by, hair.highlight, 2, 1);
  } else if (fh === 'kaiser_part') {
    // Zane Truesdale sleek middle-parted long curtain bangs tapering past cheekbones
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 4, 8 + by, hair.light, 8, 2);
    px(ctx, cx, 9 + by, INK, 1, 4);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx - 4, 13 + by, cx - 7, 19 + by, 1.35, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx + 4, 13 + by, cx + 7, 19 + by, 1.35, INK, hair.deep, hair.base, hair.light);
    px(ctx, cx - 7, 15 + by, hair.shadow, 2, 5);
    px(ctx, cx + 5, 15 + by, hair.shadow, 2, 5);
  } else if (fh === 'wing_horns') {
    // Chazz Princeton compact crown + iconic sharp V-crest temple bangs
    fillEllipse(ctx, cx, 10 + by, 6.5, 4, hair.base);
    px(ctx, cx - 3, 8 + by, hair.light, 6, 2);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx - 3, 13 + by, cx - 5, 16 + by, 1.15, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx, 11 + by, cx + 3, 13 + by, cx + 5, 16 + by, 1.15, INK, hair.deep, hair.base, hair.light);
  } else if (fh === 'bowl_spikes') {
    // Syrus / round bowl cap with clean notched brow & twin lower cheek tips
    fillEllipse(ctx, cx, 10 + by, 7, 4, hair.base);
    px(ctx, cx - 6, 11 + by, hair.base, 12, 3);
    px(ctx, cx - 4, 9 + by, hair.highlight, 8, 2);
    px(ctx, cx - 2, 13 + by, INK, 1, 1);
    px(ctx, cx + 2, 13 + by, INK, 1, 1);
    px(ctx, cx - 7, 13 + by, hair.shadow, 2, 5);
    px(ctx, cx + 5, 13 + by, hair.shadow, 2, 5);
  } else if (fh === 'flat_top_fade') {
    // Geometric flat-top box hairline with clean crisp brow line
    px(ctx, cx - 6, 9 + by, hair.base, 12, 4);
    px(ctx, cx - 5, 9 + by, hair.light, 10, 1);
    px(ctx, cx - 6, 12 + by, INK, 12, 1);
  }
}

function drawHeadgear36(
  ctx: CanvasRenderingContext2D,
  hg: CharacterAppearance['accessories']['headgear'],
  accentColor: string,
  cx: number,
  by: number,
  isBack: boolean,
  a?: CharacterAppearance
): void {
  if (hg === 'none') return;
  if (drawCustomHeadgear(ctx, hg, accentColor, cx, by, 1, isBack, a)) return;
  if (hg === 'headband') {
    px(ctx, cx - 7, 11 + by, INK, 14, 3);
    px(ctx, cx - 6, 12 + by, '#dc2626', 12, 1);
    if (!isBack) px(ctx, cx - 2, 11 + by, '#e2e8f0', 4, 2);
    else px(ctx, cx - 1, 13 + by, '#b91c1c', 2, 4);
  } else if (hg === 'brass_goggles') {
    px(ctx, cx - 7, 10 + by, '#78350f', 14, 2);
    if (!isBack) {
      px(ctx, cx - 6, 9 + by, '#f59e0b', 5, 3);
      px(ctx, cx - 5, 10 + by, '#38bdf8', 3, 1);
      px(ctx, cx + 1, 9 + by, '#f59e0b', 5, 3);
      px(ctx, cx + 2, 10 + by, '#38bdf8', 3, 1);
    }
  } else if (hg === 'academy_cap') {
    px(ctx, cx - 7, 5 + by, INK, 14, 7);
    px(ctx, cx - 6, 6 + by, accentColor, 12, 5);
    px(ctx, cx - 8, 10 + by, '#1e293b', 16, 2);
    if (!isBack) px(ctx, cx - 2, 8 + by, '#facc15', 4, 2);
  } else if (hg === 'beanie') {
    fillEllipse(ctx, cx, 8 + by, 7, 4, accentColor);
    px(ctx, cx - 7, 10 + by, '#f1f5f9', 14, 2);
  } else if (hg === 'hair_ribbon') {
    px(ctx, cx + 4, 7 + by, '#ef4444', 5, 3);
    px(ctx, cx + 5, 8 + by, '#fca5a5', 3, 1);
  } else if (hg === 'unlock_champion_crown') {
    px(ctx, cx - 6, 6 + by, '#facc15', 12, 2);
    px(ctx, cx - 5, 3 + by, '#facc15', 2, 3);
    px(ctx, cx - 1, 2 + by, '#fef08a', 2, 4);
    px(ctx, cx + 3, 3 + by, '#facc15', 2, 3);
  }
}

/* ============================================================================
 * 2. FULL-BODY BATTLE SPRITE (48 x 64 logical pixels — exact 3:4 aspect ratio)
 * Exact high-detail counterpart to the heroic Jump Super Stars model in all 4 poses.
 * ============================================================================ */
export function renderJssDuelSprite(
  a: CharacterAppearance,
  pose: BattlePose = 'stance',
  tachie?: { expression: Expression; blink?: boolean; mouthOpen?: boolean; waistUp?: boolean }
): HTMLCanvasElement {
  const { canvas: rawC, ctx } = createPixelCanvas(48, 64);
  const p = buildPalettes(a);
  const cx = 24;

  const hOff = a.height === 'short' ? 2 : a.height === 'tall' ? -1 : 0;
  const defeatDrop = pose === 'defeat' ? 4 : 0;
  const by = hOff + defeatDrop;
  const skirt = isSkirt(a.bottomStyle);
  const shorts = isShorts(a.bottomStyle);
  const longCoat = isLongCoat(a.topStyle, a.jacketStyle);
  const showDisk = hasDuelDisk(a.accessories.wrist);

  drawBackAccessory(ctx, a.accessories.back, cx, 28 + by, 1.33, a.jacketColor || a.topColor, a.topTrimColor, false, a);

  // 1. Back long hair (all 26 distinct BackHairId shapes)
  if (drawExtraBackHair(ctx, a.backHair, p.hair, p.bang, cx, 5 + by, 1.33, false, a.topTrimColor)) {
    // rendered via clothingDetailRenderer
  } else if (a.backHair === 'cropped') {
    // Clean tapered nape
  } else if (a.backHair === 'layered_short') {
    drawCurvedHairSpike(ctx, cx - 7, 23 + by, cx - 12, 26 + by, cx - 13, 28 + by, 2.0, INK, p.hair.deep, p.hair.shadow, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 7, 23 + by, cx + 12, 26 + by, cx + 13, 28 + by, 2.0, INK, p.hair.deep, p.hair.shadow, p.hair.base);
  } else if (a.backHair === 'long_straight') {
    px(ctx, cx - 11, 20 + by, INK, 22, 23);
    px(ctx, cx - 10, 21 + by, p.hair.shadow, 20, 21);
    px(ctx, cx - 7, 21 + by, p.hair.base, 14, 17);
    px(ctx, cx - 9, 37 + by, p.bang.base, 18, 4);
  } else if (a.backHair === 'shoulder_waves') {
    drawCurvedHairSpike(ctx, cx - 7, 22 + by, cx - 14, 29 + by, cx - 12, 37 + by, 3.0, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 7, 22 + by, cx + 14, 29 + by, cx + 12, 37 + by, 3.0, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (a.backHair === 'twin_curls') {
    for (let i = 0; i < 3; i++) {
      fillEllipse(ctx, cx - 11, 23 + by + i * 5, 4, 3, i === 2 ? p.bang.base : p.hair.base);
      fillEllipse(ctx, cx + 11, 23 + by + i * 5, 4, 3, i === 2 ? p.bang.base : p.hair.base);
      px(ctx, cx - 12, 22 + by + i * 5, p.hair.light, 2, 1);
      px(ctx, cx + 10, 22 + by + i * 5, p.hair.light, 2, 1);
    }
  } else if (a.backHair === 'high_ponytail') {
    px(ctx, cx + 5, 13 + by, a.topTrimColor, 3, 3);
    drawCurvedHairSpike(ctx, cx + 6, 15 + by, cx + 16, 21 + by, cx + 15, 32 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (a.backHair === 'twin_tails') {
    px(ctx, cx - 9, 18 + by, a.topTrimColor, 2, 2);
    px(ctx, cx + 7, 18 + by, a.topTrimColor, 2, 2);
    drawCurvedHairSpike(ctx, cx - 8, 19 + by, cx - 18, 25 + by, cx - 16, 38 + by, 3.0, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 8, 19 + by, cx + 18, 25 + by, cx + 16, 38 + by, 3.0, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (a.backHair === 'low_braid') {
    for (let i = 0; i < 4; i++) {
      fillEllipse(ctx, cx + 9, 25 + by + i * 4, 2, 3, i % 2 === 0 ? p.hair.base : p.hair.shadow);
    }
    px(ctx, cx + 8, 40 + by, a.topTrimColor, 3, 2);
  } else if (a.backHair === 'spiky_mane') {
    drawCurvedHairSpike(ctx, cx - 7, 22 + by, cx - 15, 24 + by, cx - 17, 26 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 7, 22 + by, cx + 15, 24 + by, cx + 17, 26 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx - 6, 27 + by, cx - 14, 30 + by, cx - 16, 32 + by, 2.2, INK, p.hair.deep, p.hair.shadow, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 27 + by, cx + 14, 30 + by, cx + 16, 32 + by, 2.2, INK, p.hair.deep, p.hair.shadow, p.hair.base);
  } else if (a.backHair === 'bob') {
    px(ctx, cx - 10, 20 + by, INK, 20, 11);
    px(ctx, cx - 9, 21 + by, p.hair.shadow, 18, 9);
  } else if (a.backHair === 'wolf_mullet') {
    px(ctx, cx - 7, 24 + by, INK, 14, 15);
    px(ctx, cx - 6, 25 + by, p.hair.shadow, 12, 13);
    drawCurvedHairSpike(ctx, cx - 6, 29 + by, cx - 13, 34 + by, cx - 14, 39 + by, 2.2, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 6, 29 + by, cx + 13, 34 + by, cx + 14, 39 + by, 2.2, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (a.backHair === 'double_buns') {
    fillEllipse(ctx, cx - 11, 10 + by, 5, 5, p.hair.shadow);
    fillEllipse(ctx, cx - 11, 9 + by, 4, 4, p.hair.base);
    px(ctx, cx - 12, 8 + by, p.hair.light, 2, 1);
    px(ctx, cx - 10, 14 + by, a.topTrimColor, 3, 2);
    fillEllipse(ctx, cx + 11, 10 + by, 5, 5, p.hair.shadow);
    fillEllipse(ctx, cx + 11, 9 + by, 4, 4, p.hair.base);
    px(ctx, cx + 10, 8 + by, p.hair.light, 2, 1);
    px(ctx, cx + 7, 14 + by, a.topTrimColor, 3, 2);
  }

  // 2. Dramatic radiating curved outer hair aura (all 20 FrontHairId)
  if (a.frontHair === 'unlock_pharaoh_spikes') {
    drawCurvedHairSpike(ctx, cx, 13 + by, cx, 3 + by, cx, 0 + by, 3.0, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx - 5, 14 + by, cx - 12, 6 + by, cx - 17, 3 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 14 + by, cx + 12, 6 + by, cx + 17, 3 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx - 8, 17 + by, cx - 16, 13 + by, cx - 20, 11 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 8, 17 + by, cx + 16, 13 + by, cx + 20, 11 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    fillEllipse(ctx, cx, 17 + by, 10, 7, p.hairUnder.deep);
  } else if (a.frontHair === 'unlock_crimson_flare') {
    drawCurvedHairSpike(ctx, cx - 1, 14 + by, cx - 4, 3 + by, cx + 2, 0 + by, 3.6, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx + 3, 14 + by, cx + 10, 5 + by, cx + 14, 3 + by, 3.0, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx - 7, 17 + by, cx - 14, 14 + by, cx - 18, 13 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 7, 17 + by, cx + 14, 14 + by, cx + 18, 13 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    fillEllipse(ctx, cx, 17 + by, 10, 7, p.hair.base);
  } else if (a.frontHair === 'wild_layered') {
    drawCurvedHairSpike(ctx, cx - 4, 13 + by, cx - 7, 4 + by, cx - 4, 1 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx + 3, 13 + by, cx + 7, 4 + by, cx + 8, 1 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx - 7, 16 + by, cx - 14, 10 + by, cx - 17, 8 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 7, 16 + by, cx + 14, 10 + by, cx + 17, 8 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    fillEllipse(ctx, cx, 17 + by, 10, 7, p.hair.base);
  } else if (a.frontHair === 'duelist_crest') {
    drawCurvedHairSpike(ctx, cx - 4, 14 + by, cx - 9, 6 + by, cx - 10, 2 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx + 4, 14 + by, cx + 9, 6 + by, cx + 10, 2 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    fillEllipse(ctx, cx, 16 + by, 9, 6, p.hair.base);
  } else if (a.frontHair === 'wing_horns') {
    drawCurvedHairSpike(ctx, cx - 7, 17 + by, cx - 13, 11 + by, cx - 19, 5 + by, 2.9, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 7, 17 + by, cx + 13, 11 + by, cx + 19, 5 + by, 2.9, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx - 8, 20 + by, cx - 14, 17 + by, cx - 18, 15 + by, 2.2, INK, p.hair.deep, p.hair.shadow, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 8, 20 + by, cx + 14, 17 + by, cx + 18, 15 + by, 2.2, INK, p.hair.deep, p.hair.shadow, p.hair.base);
    fillEllipse(ctx, cx, 15 + by, 9, 6, p.hair.base);
  } else if (a.frontHair === 'kuriboh_spiky') {
    drawCurvedHairSpike(ctx, cx - 5, 14 + by, cx - 11, 7 + by, cx - 14, 7 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx + 4, 14 + by, cx + 11, 7 + by, cx + 14, 7 + by, 2.8, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx - 8, 19 + by, cx - 14, 17 + by, cx - 16, 17 + by, 2.3, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 8, 19 + by, cx + 14, 17 + by, cx + 16, 17 + by, 2.3, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    fillEllipse(ctx, cx, 15 + by, 10, 7, p.hair.base);
  } else if (a.frontHair === 'messy_shag') {
    drawCurvedHairSpike(ctx, cx - 2, 12 + by, cx - 7, 4 + by, cx - 11, 2 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    drawCurvedHairSpike(ctx, cx - 8, 16 + by, cx - 15, 12 + by, cx - 17, 13 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 8, 16 + by, cx + 15, 11 + by, cx + 17, 12 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    fillEllipse(ctx, cx, 15 + by, 10, 7, p.hair.base);
  } else if (a.frontHair === 'pompadour') {
    drawCurvedHairSpike(ctx, cx, 14 + by, cx - 6, 2 + by, cx + 6, 1 + by, 4.6, INK, p.hair.deep, p.hair.base, p.hair.highlight);
    fillEllipse(ctx, cx, 15 + by, 9, 7, p.hair.base);
  } else if (a.frontHair === 'flat_top_fade') {
    px(ctx, cx - 10, 9 + by, INK, 20, 10);
    px(ctx, cx - 9, 10 + by, p.hair.base, 18, 8);
    px(ctx, cx - 8, 10 + by, p.hair.light, 16, 3);
  } else if (a.frontHair === 'undercut_crop') {
    fillEllipse(ctx, cx, 15 + by, 8, 5, p.hair.base);
  } else if (a.frontHair === 'fluffy_curls') {
    fillEllipse(ctx, cx, 14 + by, 10, 6, p.hair.base);
    fillEllipse(ctx, cx - 10, 18 + by, 5, 5, p.hair.base);
    fillEllipse(ctx, cx + 10, 18 + by, 5, 5, p.hair.base);
    fillEllipse(ctx, cx - 10, 24 + by, 4, 4, p.hair.shadow);
    fillEllipse(ctx, cx + 10, 24 + by, 4, 4, p.hair.shadow);
  } else if (a.frontHair === 'high_top_taper') {
    px(ctx, cx - 9, 4 + by, INK, 18, 14);
    px(ctx, cx - 8, 5 + by, p.hair.base, 16, 12);
    px(ctx, cx - 7, 5 + by, p.hair.light, 14, 3);
  } else if (a.frontHair === 'afro_taper') {
    fillEllipse(ctx, cx, 12 + by, 12, 8, p.hair.shadow);
    fillEllipse(ctx, cx, 11 + by, 10, 7, p.hair.base);
  } else if (a.frontHair === 'freeform_locs') {
    drawCurvedHairSpike(ctx, cx - 5, 13 + by, cx - 10, 5 + by, cx - 13, 1 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx, 12 + by, cx, 4 + by, cx + 1, 0 + by, 2.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 13 + by, cx + 10, 5 + by, cx + 13, 2 + by, 2.4, INK, p.hair.deep, p.hair.base, p.hair.light);
    fillEllipse(ctx, cx, 15 + by, 10, 7, p.hair.base);
  } else {
    fillEllipse(ctx, cx, 15 + by, 10, 7, p.hair.base);
    px(ctx, cx - 6, 11 + by, p.hair.light, 12, 2);
  }

  // 3. Sweeping long coat tails
  if (longCoat) {
    const innerLining =
      a.topStyle === 'unlock_sacred_mantle'
        ? '#991b1b'
        : mixHex(a.topTrimColor, '#1e1b4b', 0.4);
    for (let y = 41 + by; y <= 55; y++) {
      const sp = Math.floor((y - (41 + by)) * 0.52);
      px(ctx, cx - 9 - sp, y, INK, 1, 1);
      px(ctx, cx - 8 - sp, y, p.top.shadow, 3, 1);
      px(ctx, cx - 5 - sp, y, innerLining, 10 + sp * 2, 1);
      px(ctx, cx + 5 + sp, y, p.top.shadow, 3, 1);
      px(ctx, cx + 8 + sp, y, INK, 1, 1);
    }
    px(ctx, cx - 15, 55, a.topTrimColor, 4, 1);
    px(ctx, cx + 11, 55, a.topTrimColor, 4, 1);
  }

  // 4. Wide planted A-frame heroic legs & chunky cuffed silver-toe boots
  const spread = pose === 'stance' ? 8 : pose === 'victory' ? 6 : pose === 'idle' ? 5 : 4;
  px(ctx, cx - 7, 42 + by, p.bot.shadow, 14, 3);
  px(ctx, cx - 6, 42 + by, p.bot.base, 12, 3);

  const drawBattleLeg = (side: -1 | 1) => {
    const hipX = cx + side * 4;
    const ankX = cx + side * spread;
    const topY = 44 + by;
    const botY = 51;
    const totalRows = Math.max(1, botY - topY + 1);
    const shortsRows = getShortsHemRows(a.bottomStyle, true);
    for (let y = topY; y <= botY; y++) {
      const rowIdx = y - topY;
      const t = rowIdx / Math.max(1, botY - topY);
      const lx = Math.round(hipX + (ankX - hipX) * t) - 3;
      const isExposedSkin = skirt || (shorts && rowIdx >= shortsRows);
      const legCol = isExposedSkin ? p.skin.base : p.bot.base;
      const legSh = isExposedSkin ? p.skin.shadow : p.bot.shadow;
      const legHi = isExposedSkin ? p.skin.light : p.bot.light;
      px(ctx, lx - 1, y, INK, 1, 1);
      px(ctx, lx, y, legCol, 6, 1);
      px(ctx, lx + (side < 0 ? 0 : 5), y, legSh, 1, 1);
      px(ctx, lx + (side < 0 ? 3 : 2), y, legHi, 1, 1);
      px(ctx, lx + 6, y, INK, 1, 1);
      if (!skirt && (!shorts || rowIdx < shortsRows)) {
        drawExtraLegPattern(ctx, a.bottomStyle, lx, y, 6, a.topTrimColor, p.bot, side, true, rowIdx, shorts ? shortsRows : totalRows);
      }
      if (shorts && rowIdx === shortsRows) {
        px(ctx, lx, y, p.skin.shadow, 6, 1);
      }
    }
    const midLx = Math.round((hipX + ankX) / 2) - 3;
    drawLegAccessory(ctx, a.accessories.leg, midLx, topY, botY, 6, side, a, true);

    // Chunky horizontal metallic boot cuff (y=52..54)
    const bx = ankX - 3;
    px(ctx, bx - 1, 52, INK, 8, 1);
    px(ctx, bx - 1, 53, INK, 1, 2);
    px(ctx, bx, 53, '#475569', 6, 2);
    px(ctx, bx + 1, 53, '#94a3b8', 4, 1);
    px(ctx, bx + (side < 0 ? 2 : 3), 53, '#ffffff', 1, 1);
    px(ctx, bx + 6, 53, INK, 1, 2);
    px(ctx, bx - 1, 55, INK, 8, 1);

    // Flared rounded-toe boot with silver metallic specular toe-cap (y=56..60)
    const fx = side < 0 ? bx - 2 : bx;
    px(ctx, fx, 56, INK, 1, 1);
    px(ctx, fx + 1, 56, p.shoe.base, 6, 1);
    px(ctx, fx + 2, 56, p.shoe.light, 3, 1);
    px(ctx, fx + 7, 56, INK, 1, 1);

    const tx = side < 0 ? fx - 2 : fx + 1;
    px(ctx, tx, 57, INK, 1, 3);
    px(ctx, tx + 1, 57, p.shoe.shadow, 7, 1);
    px(ctx, tx + (side < 0 ? 1 : 3), 57, '#cbd5e1', 3, 1);
    px(ctx, tx + (side < 0 ? 1 : 4), 57, '#ffffff', 2, 1);
    px(ctx, tx + 8, 57, INK, 1, 3);

    px(ctx, tx + 1, 58, '#64748b', 7, 2);
    px(ctx, tx + (side < 0 ? 1 : 3), 58, '#e2e8f0', 4, 1);
    px(ctx, tx + (side < 0 ? 1 : 4), 58, '#ffffff', 2, 1);
    px(ctx, tx + (side < 0 ? 2 : 3), 59, '#94a3b8', 3, 1);
    // Solid black rubber sole
    px(ctx, tx, 60, INK, 9, 1);
    drawExtraShoeAccent(ctx, a.shoeStyle, bx, 53, p.shoe, p.skin, true);
  };
  drawBattleLeg(-1);
  drawBattleLeg(1);
  px(ctx, cx - 2, 45 + by, INK, 4, 1);

  if (skirt) {
    drawSkirtSilhouette(ctx, a.bottomStyle, cx, 41 + by, p.bot, a.topTrimColor, true);
  }

  // 5. Balanced Pokémon/Yu-Gi-Oh! trainer battle arms & LEFT-ARM horizontal Duel Disk
  // Facing viewer: viewer's left (side = -1) is RIGHT arm; viewer's right (side = +1) is LEFT arm!
  const drawBattleCuffAndFist = (wx: number, wy: number, side: -1 | 1, withDisk: boolean) => {
    px(ctx, wx - 3, wy, INK, 6, 1);
    px(ctx, wx - 4, wy + 1, INK, 1, 3);
    px(ctx, wx - 3, wy + 1, p.cuffSh, 6, 3);
    px(ctx, wx - 2, wy + 1, p.cuffCol, 4, 2);
    px(ctx, wx + (side < 0 ? -1 : 0), wy + 1, '#ffffff', 2, 1);
    px(ctx, wx + 3, wy + 1, INK, 1, 3);
    px(ctx, wx - 3, wy + 4, INK, 6, 1);

    const fx = wx + (side < 0 ? 1 : -1);
    const fy = wy + 4;
    px(ctx, fx - 3, fy, INK, 1, 4);
    px(ctx, fx - 2, fy, p.handSh, 4, 4);
    px(ctx, fx - 2 + (side < 0 ? 1 : 0), fy, p.handCol, 3, 3);
    px(ctx, fx - 1 + (side < 0 ? 1 : 0), fy + 1, p.handHi, 1, 1);
    px(ctx, fx + 2, fy, INK, 1, 4);
    px(ctx, fx - 2, fy + 4, INK, 4, 1);
    drawGloveDetail(ctx, a.gloveStyle, wx - 3, wy, fx - 2, fy, p.skin, p.glove, true);

    if (withDisk && side > 0) {
      // Iconic horizontal GX Academy Duel Disk mounted onto character's LEFT forearm (viewer's right)
      const dx = wx + 1;
      const dy = wy - 1;
      // Sleek curved white/silver monster-zone blade projecting horizontally outward
      px(ctx, dx - 1, dy, INK, 10, 5);
      px(ctx, dx, dy + 1, p.disk.rim, 8, 3);
      px(ctx, dx + 1, dy + 1, p.disk.body, 7, 2);
      // 3 distinct glowing cyan Monster Zone slots along upper blade
      px(ctx, dx + 2, dy + 1, p.disk.core, 2, 1);
      px(ctx, dx + 5, dy + 1, p.disk.core, 2, 1);
      px(ctx, dx + 7, dy + 2, '#ffffff', 1, 1);
      // Circular deck drum + red crystal LP core at wrist mount
      px(ctx, dx - 2, dy - 1, INK, 5, 6);
      px(ctx, dx - 1, dy, '#1e293b', 3, 4);
      px(ctx, dx, dy + 1, '#ef4444', 2, 2);
    }
  };

  if (pose === 'victory') {
    // Right arm (viewer's left) raised triumphantly holding a golden card; LEFT arm (viewer's right) braces Left-Arm Duel Disk!
    drawThickLimb(ctx, cx - 7, 29 + by, cx - 12, 22 + by, 1.9, INK, p.arm.shadow, p.arm.base, p.arm.light);
    px(ctx, cx - 15, 19 + by, INK, 6, 4);
    px(ctx, cx - 14, 20 + by, p.cuffCol, 4, 2);
    px(ctx, cx - 13, 20 + by, '#ffffff', 2, 1);
    px(ctx, cx - 14, 16 + by, p.handCol, 4, 3);
    px(ctx, cx - 13, 16 + by, p.handHi, 2, 1);
    // Gleaming drawn card in right hand
    px(ctx, cx - 16, 10 + by, INK, 6, 7);
    px(ctx, cx - 15, 11 + by, '#facc15', 4, 5);
    px(ctx, cx - 14, 12 + by, '#fef08a', 2, 2);

    drawThickLimb(ctx, cx + 7, 29 + by, cx + 11, 36 + by, 1.9, INK, p.arm.shadow, p.arm.base, p.arm.light);
    drawBattleCuffAndFist(cx + 11, 37 + by, 1, showDisk);
  } else {
    // Natural Pokemon/GX trainer stance: relaxed right arm, poised left arm with Duel Disk
    const rBow = pose === 'stance' ? 10 : pose === 'idle' ? 9 : 8;
    const lBow = pose === 'stance' ? 11 : pose === 'idle' ? 10 : 9;
    const elbowY = pose === 'defeat' ? 38 + by : 36 + by;
    drawThickLimb(ctx, cx - 7, 29 + by, cx - rBow, elbowY, 1.9, INK, p.arm.shadow, p.arm.base, p.arm.light);
    drawThickLimb(ctx, cx + 7, 29 + by, cx + lBow, elbowY - (pose === 'stance' ? 1 : 0), 1.9, INK, p.arm.shadow, p.arm.base, p.arm.light);
    drawArmAccessory(ctx, a.accessories.arm, cx - 7, 29 + by, cx - rBow, elbowY, -1, a, true);
    drawArmAccessory(ctx, a.accessories.arm, cx + 7, 29 + by, cx + lBow, elbowY - (pose === 'stance' ? 1 : 0), 1, a, true);
    drawBattleCuffAndFist(cx - rBow, elbowY + 1, -1, false);
    drawBattleCuffAndFist(cx + lBow, elbowY + (pose === 'stance' ? 0 : 1), 1, showDisk);
  }

  // 6. V-tapered athletic torso with peaked shoulder pads & silver studs
  px(ctx, cx - 10, 28 + by, INK, 20, 1);
  px(ctx, cx - 10, 29 + by, INK, 1, 3);
  px(ctx, cx - 9, 29 + by, p.top.shadow, 18, 3);
  px(ctx, cx - 8, 29 + by, p.top.base, 16, 3);
  px(ctx, cx - 6, 29 + by, p.top.light, 12, 1);
  px(ctx, cx + 9, 29 + by, INK, 1, 3);

  for (let y = 32; y <= 39; y++) {
    const w = y < 34 ? 14 : y < 37 ? 12 : 11;
    const tx = cx - Math.floor(w / 2);
    const yy = y + by;
    px(ctx, tx - 1, yy, INK, 1, 1);
    px(ctx, tx, yy, p.top.base, w, 1);
    px(ctx, tx, yy, p.top.shadow, 2, 1);
    px(ctx, tx + w - 2, yy, p.top.shadow, 2, 1);
    px(ctx, tx + w, yy, INK, 1, 1);
  }

  // Silver shoulder/collar studs & iconic high-contrast chest emblem / open Academy jacket
  px(ctx, cx - 6, 31 + by, '#ffffff', 2, 1);
  px(ctx, cx + 4, 31 + by, '#ffffff', 2, 1);
  if (a.topStyle === 'hoodie') {
    px(ctx, cx - 3, 33 + by, p.top.light, 6, 5);
    px(ctx, cx - 2, 31 + by, '#ffffff', 1, 3);
    px(ctx, cx + 1, 31 + by, '#ffffff', 1, 3);
  } else {
    px(ctx, cx - 3, 30 + by, INK, 6, 9);
    px(ctx, cx - 2, 30 + by, p.shirt.base, 4, 9);
    px(ctx, cx - 1, 31 + by, '#ffffff', 2, 2); // Silver chest clasp
    // Crossed/chevron dorm emblem motif
    px(ctx, cx - 4, 32 + by, p.trim.base, 1, 6);
    px(ctx, cx + 3, 32 + by, p.trim.base, 1, 6);
    px(ctx, cx - 3, 34 + by, p.trim.light, 2, 1);
    px(ctx, cx + 1, 34 + by, p.trim.light, 2, 1);
    px(ctx, cx - 1, 35 + by, p.trim.base, 2, 2);
    px(ctx, cx - 3, 37 + by, p.trim.base, 2, 1);
    px(ctx, cx + 1, 37 + by, p.trim.base, 2, 1);
  }

  if (a.accessories.neck === 'gold_pendant') {
    px(ctx, cx - 2, 32 + by, '#facc15', 4, 1);
    px(ctx, cx - 1, 33 + by, '#fef08a', 2, 2);
    px(ctx, cx, 35 + by, '#eab308', 1, 1);
  } else if (a.accessories.neck === 'red_scarf' || a.accessories.neck === 'unlock_kaiser_scarf') {
    px(ctx, cx - 6, 29 + by, a.accessories.neck === 'unlock_kaiser_scarf' ? '#1e3a8a' : '#dc2626', 12, 3);
    px(ctx, cx + 3, 32 + by, a.accessories.neck === 'unlock_kaiser_scarf' ? '#172554' : '#b91c1c', 3, 5);
  } else if (a.accessories.neck === 'choker') {
    px(ctx, cx - 3, 29 + by, '#0f172a', 6, 1);
  } else if (a.accessories.neck === 'academy_tie') {
    px(ctx, cx - 1, 30 + by, a.topTrimColor, 2, 7);
  } else {
    drawCustomNeckwear(ctx, a.accessories.neck, a.topTrimColor, cx, 31 + by, 1.33, a);
  }
  drawTopAndJacketDetail(ctx, a, cx, 28 + by, 1.33, false);

  // 7. Detailed metallic belt with bright white/silver buckle (y=39..42)
  px(ctx, cx - 7, 39 + by, INK, 14, 1);
  px(ctx, cx - 7, 40 + by, INK, 1, 2);
  px(ctx, cx - 6, 40 + by, p.belt.shadow, 12, 2);
  px(ctx, cx - 5, 40 + by, p.belt.base, 10, 1);
  px(ctx, cx - 4, 40 + by, '#94a3b8', 1, 2);
  px(ctx, cx + 3, 40 + by, '#94a3b8', 1, 2);
  px(ctx, cx - 2, 40 + by, '#e2e8f0', 4, 2);
  px(ctx, cx - 1, 40 + by, '#ffffff', 2, 1);
  px(ctx, cx, 41 + by, a.topTrimColor, 1, 1);
  drawBeltDetail(ctx, a.beltStyle, cx, 40 + by, p.belt, a.topTrimColor, true);
  px(ctx, cx + 6, 40 + by, INK, 1, 2);
  px(ctx, cx - 7, 42 + by, INK, 14, 1);

  // 8. Shaded neck
  px(ctx, cx - 3, 27 + by, INK, 6, 3);
  px(ctx, cx - 2, 27 + by, p.skin.shadow, 4, 2);
  px(ctx, cx - 2, 29 + by, p.skin.base, 4, 1);

  // 9. Expressive soft V-tapered anime face with warm 3-tone shading (y=17..26)
  const faceRows: Array<[number, number]> = [
    [17, 14],
    [18, 14],
    [19, 15],
    [20, 16],
    [21, 16],
    [22, 15],
    [23, 13],
    [24, 11],
    [25, 8],
    [26, 6],
  ];
  for (const [ry, rw] of faceRows) {
    const fx = cx - Math.floor(rw / 2);
    const yy = ry + by;
    px(ctx, fx - 1, yy, INK, 1, 1);
    px(ctx, fx, yy, p.skin.base, rw, 1);
    px(ctx, fx, yy, p.skin.shadow, 2, 1);
    px(ctx, fx + rw - 2, yy, p.skin.shadow, 2, 1);
    px(ctx, fx + rw, yy, INK, 1, 1);
  }
  px(ctx, cx - 3, 27 + by, INK, 6, 1);
  // Deep brow shadow + glowing nose/cheek center
  px(ctx, cx - 6, 18 + by, p.skin.shadow, 12, 2);
  px(ctx, cx - 1, 19 + by, p.skin.base, 2, 2);
  px(ctx, cx - 3, 23 + by, p.skin.light, 6, 2);
  px(ctx, cx - 2, 24 + by, p.skin.highlight, 4, 2);
  // Ears
  px(ctx, cx - 8, 21 + by, p.skin.shadow, 1, 3);
  px(ctx, cx + 7, 21 + by, p.skin.shadow, 1, 3);

  // Fierce angled #W# anime eyes (4x3) + expression/Live2D sync for Tachie
  if (tachie) {
    const expr = tachie.expression;
    const isBlink = Boolean(tachie.blink) && expr !== 'happy';
    if (expr === 'happy') {
      px(ctx, cx - 7, 21 + by, INK, 4, 1);
      px(ctx, cx - 6, 20 + by, INK, 2, 1);
      px(ctx, cx + 3, 21 + by, INK, 4, 1);
      px(ctx, cx + 4, 20 + by, INK, 2, 1);
      // Warm cheek blush pips
      px(ctx, cx - 7, 23 + by, '#e88a96', 2, 1);
      px(ctx, cx + 5, 23 + by, '#e88a96', 2, 1);
    } else if (isBlink) {
      px(ctx, cx - 7, 22 + by, INK, 4, 1);
      px(ctx, cx + 3, 22 + by, INK, 4, 1);
    } else {
      const eyeTop = expr === 'surprised' ? 19 + by : 20 + by;
      const eyeH = expr === 'surprised' ? 3 : 2;
      // Left eye
      px(ctx, cx - 7, eyeTop, INK, 4, 1);
      px(ctx, cx - 7, eyeTop + 1, INK, 1, eyeH);
      px(ctx, cx - 6, eyeTop + 1, '#ffffff', 2, 1);
      px(ctx, cx - 4, eyeTop + 1, INK, 1, eyeH);
      px(ctx, cx - 6, eyeTop + 2, a.eyeColor, 2, 1);
      px(ctx, cx - 5, eyeTop + 2, INK, 1, 1);
      if (eyeH === 3) px(ctx, cx - 6, eyeTop + 3, '#ffffff', 2, 1);
      // Right eye
      px(ctx, cx + 3, eyeTop, INK, 4, 1);
      px(ctx, cx + 3, eyeTop + 1, INK, 1, eyeH);
      px(ctx, cx + 4, eyeTop + 1, '#ffffff', 2, 1);
      px(ctx, cx + 6, eyeTop + 1, INK, 1, eyeH);
      px(ctx, cx + 4, eyeTop + 2, a.eyeColor, 2, 1);
      px(ctx, cx + 4, eyeTop + 2, INK, 1, 1);
      if (eyeH === 3) px(ctx, cx + 4, eyeTop + 3, '#ffffff', 2, 1);

      if (expr === 'annoyed' || expr === 'smug') {
        px(ctx, cx - 6, 20 + by, p.skin.shadow, 2, 1);
        px(ctx, cx + 4, 20 + by, p.skin.shadow, 2, 1);
      }
    }

    // Eyebrows & emotion tells
    if (expr === 'determined' || expr === 'annoyed') {
      px(ctx, cx - 7, 18 + by, INK, 2, 1);
      px(ctx, cx - 5, 19 + by, INK, 2, 1);
      px(ctx, cx + 5, 18 + by, INK, 2, 1);
      px(ctx, cx + 3, 19 + by, INK, 2, 1);
      if (expr === 'annoyed') {
        // Classic anime red cross-vein pop on temple
        px(ctx, cx + 7, 15 + by, '#ef4444', 3, 1);
        px(ctx, cx + 8, 14 + by, '#ef4444', 1, 3);
      }
    } else if (expr === 'smug') {
      px(ctx, cx - 7, 19 + by, INK, 4, 1);
      px(ctx, cx + 4, 18 + by, INK, 3, 1);
    } else if (expr === 'surprised') {
      px(ctx, cx - 7, 17 + by, INK, 3, 1);
      px(ctx, cx + 4, 17 + by, INK, 3, 1);
      // Shock spark ticks next to temple
      px(ctx, cx + 9, 15 + by, '#fef08a', 1, 3);
      px(ctx, cx + 9, 19 + by, '#fef08a', 1, 1);
    }

    // Mouth with Live2D lip-sync
    if (tachie.mouthOpen) {
      if (expr === 'happy') {
        px(ctx, cx - 2, 24 + by, INK, 4, 2);
        px(ctx, cx - 1, 24 + by, '#ffffff', 2, 1);
        px(ctx, cx - 1, 25 + by, '#dc2626', 2, 1);
      } else if (expr === 'surprised') {
        px(ctx, cx - 1, 24 + by, INK, 3, 2);
        px(ctx, cx, 25 + by, '#991b1b', 1, 1);
      } else {
        px(ctx, cx - 2, 25 + by, INK, 4, 1);
        px(ctx, cx - 1, 26 + by, '#991b1b', 2, 1);
      }
    } else if (expr === 'happy') {
      px(ctx, cx - 2, 25 + by, INK, 4, 1);
      px(ctx, cx - 1, 25 + by, '#ffffff', 2, 1);
    } else if (expr === 'smug') {
      px(ctx, cx - 2, 25 + by, INK, 3, 1);
      px(ctx, cx + 1, 24 + by, INK, 1, 1);
    } else if (expr === 'surprised') {
      px(ctx, cx - 1, 24 + by, INK, 2, 2);
    } else if (expr === 'annoyed') {
      px(ctx, cx - 2, 25 + by, INK, 4, 1);
    } else if (expr === 'determined') {
      px(ctx, cx - 2, 25 + by, INK, 4, 1);
    } else {
      px(ctx, cx - 1, 25 + by, p.skin.shadow, 3, 1);
    }
  } else {
    if (pose === 'defeat') {
      px(ctx, cx - 6, 22 + by, INK, 4, 1);
      px(ctx, cx + 2, 22 + by, INK, 4, 1);
    } else {
      // Left eye
      px(ctx, cx - 7, 20 + by, INK, 4, 1);
      px(ctx, cx - 7, 21 + by, INK, 1, 2);
      px(ctx, cx - 6, 21 + by, '#ffffff', 2, 1);
      px(ctx, cx - 4, 21 + by, INK, 1, 2);
      px(ctx, cx - 6, 22 + by, a.eyeColor, 2, 1);
      px(ctx, cx - 5, 22 + by, INK, 1, 1);
      // Right eye
      px(ctx, cx + 3, 20 + by, INK, 4, 1);
      px(ctx, cx + 3, 21 + by, INK, 1, 2);
      px(ctx, cx + 4, 21 + by, '#ffffff', 2, 1);
      px(ctx, cx + 6, 21 + by, INK, 1, 2);
      px(ctx, cx + 4, 22 + by, a.eyeColor, 2, 1);
      px(ctx, cx + 4, 22 + by, INK, 1, 1);
    }

    // Mouth expression
    if (pose === 'victory') {
      px(ctx, cx - 2, 25 + by, INK, 4, 1);
      px(ctx, cx - 1, 25 + by, '#ffffff', 2, 1);
    } else {
      px(ctx, cx - 1, 25 + by, p.skin.shadow, 3, 1);
    }
  }

  // Eyewear
  if (a.accessories.eyewear === 'sport_visor') {
    px(ctx, cx - 7, 20 + by, '#0284c7', 14, 3);
    px(ctx, cx - 5, 20 + by, '#7dd3fc', 4, 1);
  } else if (a.accessories.eyewear === 'shades') {
    px(ctx, cx - 7, 20 + by, '#0f172a', 6, 3);
    px(ctx, cx + 1, 20 + by, '#0f172a', 6, 3);
    px(ctx, cx - 1, 21 + by, '#334155', 2, 1);
  } else if (a.accessories.eyewear === 'unlock_ancient_monocle') {
    px(ctx, cx + 3, 20 + by, '#facc15', 4, 3);
    px(ctx, cx + 4, 21 + by, '#bae6fd', 2, 1);
  } else {
    drawCustomEyewear(ctx, a.accessories.eyewear, cx, 21 + by, 1.33);
  }

  // 10. Distinct Front Hair Bangs & Cheek Locks (all 26 styles)
  const fhDuel = a.frontHair;
  if (drawExtraFrontHair(ctx, fhDuel, p.hair, p.bang, p.hairUnder, cx, 3 + by, 1.33)) {
    // rendered via clothingDetailRenderer
  } else if (fhDuel === 'unlock_pharaoh_spikes') {
    drawCurvedHairSpike(ctx, cx - 3, 16 + by, cx - 6, 20 + by, cx - 8, 24 + by, 1.6, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    drawCurvedHairSpike(ctx, cx + 3, 16 + by, cx + 6, 20 + by, cx + 8, 24 + by, 1.6, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx, 19 + by, cx, 22 + by, 1.3, INK, p.hair.deep, p.hair.base, p.hair.light);
    px(ctx, cx - 9, 19 + by, p.hairUnder.shadow, 2, 8);
    px(ctx, cx + 7, 19 + by, p.hairUnder.shadow, 2, 8);
  } else if (fhDuel === 'unlock_crimson_flare') {
    drawCurvedHairSpike(ctx, cx, 14 + by, cx - 2, 19 + by, cx - 3, 25 + by, 1.7, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    drawCurvedHairSpike(ctx, cx + 3, 15 + by, cx + 8, 19 + by, cx + 11, 24 + by, 1.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx - 7, 17 + by, cx - 9, 23 + by, cx - 9, 28 + by, 1.3, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
  } else if (fhDuel === 'wild_layered') {
    drawCurvedHairSpike(ctx, cx, 16 + by, cx, 11 + by, cx, 7 + by, 1.4, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    drawCurvedHairSpike(ctx, cx - 2, 17 + by, cx - 7, 19 + by, cx - 12, 23 + by, 1.6, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 2, 17 + by, cx + 7, 19 + by, cx + 12, 23 + by, 1.6, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx - 8, 19 + by, cx - 9, 24 + by, cx - 8, 28 + by, 1.2, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 8, 19 + by, cx + 9, 24 + by, cx + 8, 28 + by, 1.2, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
  } else if (fhDuel === 'duelist_crest') {
    drawCurvedHairSpike(ctx, cx, 15 + by, cx - 5, 14 + by, cx - 10, 19 + by, 1.7, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx + 5, 14 + by, cx + 10, 19 + by, 1.7, INK, p.bang.shadow, p.bang.base, p.bang.highlight);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx, 19 + by, cx, 21 + by, 1.2, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (fhDuel === 'kuriboh_spiky') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 6, 11 + by, p.hair.light, 11, 2);
    drawCurvedHairSpike(ctx, cx - 5, 16 + by, cx - 7, 19 + by, cx - 7, 22 + by, 1.4, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    drawCurvedHairSpike(ctx, cx, 16 + by, cx, 19 + by, cx, 22 + by, 1.4, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 5, 16 + by, cx + 7, 19 + by, cx + 7, 22 + by, 1.4, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    px(ctx, cx - 9, 19 + by, p.hairUnder.shadow, 2, 7);
    px(ctx, cx + 7, 19 + by, p.hairUnder.shadow, 2, 7);
  } else if (fhDuel === 'messy_shag') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    drawCurvedHairSpike(ctx, cx - 6, 15 + by, cx - 3, 19 + by, cx, 23 + by, 1.5, INK, p.hairUnder.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx + 5, 15 + by, cx + 1, 19 + by, cx - 3, 22 + by, 1.3, INK, p.hairUnder.deep, p.hairUnder.base, p.hair.base);
    drawCurvedHairSpike(ctx, cx + 6, 16 + by, cx + 8, 20 + by, cx + 9, 24 + by, 1.3, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (fhDuel === 'swept_rival') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx, 13 + by, p.hair.deep, 1, 4);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx - 7, 18 + by, cx - 11, 24 + by, 1.8, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx + 7, 18 + by, cx + 11, 24 + by, 1.8, INK, p.hair.deep, p.hair.base, p.hair.light);
    px(ctx, cx - 9, 20 + by, p.hair.shadow, 2, 8);
    px(ctx, cx + 7, 20 + by, p.hair.shadow, 2, 8);
  } else if (fhDuel === 'academy_classic') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 8, 15 + by, p.hair.base, 16, 4);
    px(ctx, cx - 4, 13 + by, INK, 1, 4);
    px(ctx, cx - 8, 18 + by, p.hair.shadow, 16, 1);
    px(ctx, cx - 9, 18 + by, p.hair.shadow, 2, 5);
    px(ctx, cx + 7, 18 + by, p.hair.shadow, 2, 5);
  } else if (fhDuel === 'hime_cut') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 5, 11 + by, p.hair.highlight, 10, 2);
    px(ctx, cx - 8, 16 + by, p.hair.base, 16, 4);
    px(ctx, cx - 8, 19 + by, INK, 16, 1);
    px(ctx, cx - 9, 19 + by, p.hair.shadow, 2, 11);
    px(ctx, cx + 7, 19 + by, p.hair.shadow, 2, 11);
  } else if (fhDuel === 'side_sweep') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    drawCurvedHairSpike(ctx, cx - 7, 14 + by, cx + 1, 17 + by, cx + 9, 22 + by, 1.9, INK, p.hair.deep, p.hair.base, p.bang.light);
    px(ctx, cx - 9, 17 + by, p.hair.shadow, 2, 9);
  } else if (fhDuel === 'undercut_crop') {
    fillEllipse(ctx, cx, 14 + by, 8, 4, p.hair.base);
    px(ctx, cx - 7, 16 + by, p.hair.shadow, 14, 2);
  } else if (fhDuel === 'braided_fringe') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 8, 15 + by, INK, 16, 4);
    px(ctx, cx - 7, 16 + by, p.hair.shadow, 14, 2);
    for (let bx = cx - 7; bx <= cx + 5; bx += 3) {
      px(ctx, bx, 16 + by, p.hair.highlight, 2, 1);
      px(ctx, bx + 1, 17 + by, p.bang.light, 2, 1);
    }
    px(ctx, cx - 9, 19 + by, p.hair.shadow, 2, 8);
    px(ctx, cx + 7, 19 + by, p.hair.shadow, 2, 8);
  } else if (fhDuel === 'pompadour') {
    drawCurvedHairSpike(ctx, cx - 4, 16 + by, cx, 7 + by, cx + 5, 10 + by, 2.9, INK, p.hair.shadow, p.hair.base, p.hair.highlight);
    px(ctx, cx - 8, 15 + by, p.hair.shadow, 16, 3);
  } else if (fhDuel === 'visor_bangs') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 8, 15 + by, p.hairUnder.base, 9, 9);
    px(ctx, cx - 7, 23 + by, p.hairUnder.shadow, 5, 3);
    px(ctx, cx + 1, 15 + by, p.hair.base, 7, 4);
    px(ctx, cx + 7, 18 + by, p.hair.shadow, 2, 6);
  } else if (fhDuel === 'asymmetric') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 8, 15 + by, p.hair.shadow, 5, 3);
    drawCurvedHairSpike(ctx, cx + 1, 15 + by, cx + 8, 19 + by, cx + 10, 28 + by, 1.9, INK, p.hair.deep, p.bang.base, p.bang.highlight);
  } else if (fhDuel === 'fluffy_curls') {
    fillEllipse(ctx, cx - 5, 15 + by, 4, 3, p.hair.base);
    fillEllipse(ctx, cx, 14 + by, 4, 3, p.hair.light);
    fillEllipse(ctx, cx + 5, 15 + by, 4, 3, p.hair.base);
  } else if (fhDuel === 'kaiser_part') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx, 13 + by, INK, 1, 6);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx - 5, 18 + by, cx - 9, 26 + by, 1.7, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx + 5, 18 + by, cx + 9, 26 + by, 1.7, INK, p.hair.deep, p.hair.base, p.hair.light);
    px(ctx, cx - 9, 20 + by, p.hair.shadow, 2, 7);
    px(ctx, cx + 7, 20 + by, p.hair.shadow, 2, 7);
  } else if (fhDuel === 'wing_horns') {
    fillEllipse(ctx, cx, 14 + by, 8.5, 5, p.hair.base);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx - 4, 18 + by, cx - 7, 23 + by, 1.5, INK, p.hair.deep, p.hair.base, p.hair.light);
    drawCurvedHairSpike(ctx, cx, 15 + by, cx + 4, 18 + by, cx + 7, 23 + by, 1.5, INK, p.hair.deep, p.hair.base, p.hair.light);
  } else if (fhDuel === 'bowl_spikes') {
    fillEllipse(ctx, cx, 14 + by, 9, 5, p.hair.base);
    px(ctx, cx - 8, 15 + by, p.hair.base, 16, 4);
    px(ctx, cx - 3, 18 + by, INK, 1, 1);
    px(ctx, cx + 2, 18 + by, INK, 1, 1);
    px(ctx, cx - 9, 18 + by, p.hair.shadow, 2, 7);
    px(ctx, cx + 7, 18 + by, p.hair.shadow, 2, 7);
  } else if (fhDuel === 'flat_top_fade') {
    px(ctx, cx - 8, 12 + by, p.hair.base, 16, 5);
    px(ctx, cx - 7, 12 + by, p.hair.light, 14, 2);
    px(ctx, cx - 8, 17 + by, INK, 16, 1);
  }

  // 11. Headgear
  if (drawCustomHeadgear(ctx, a.accessories.headgear, a.topColor, cx, 4 + by, 1.33, false, a)) {
    // rendered via clothingDetailRenderer
  } else if (a.accessories.headgear === 'headband') {
    px(ctx, cx - 9, 15 + by, INK, 18, 3);
    px(ctx, cx - 8, 16 + by, '#dc2626', 16, 1);
    px(ctx, cx - 3, 15 + by, '#e2e8f0', 6, 2);
  } else if (a.accessories.headgear === 'brass_goggles') {
    px(ctx, cx - 9, 13 + by, '#78350f', 18, 3);
    px(ctx, cx - 8, 12 + by, '#f59e0b', 6, 4);
    px(ctx, cx - 7, 13 + by, '#38bdf8', 4, 2);
    px(ctx, cx + 2, 12 + by, '#f59e0b', 6, 4);
    px(ctx, cx + 3, 13 + by, '#38bdf8', 4, 2);
  } else if (a.accessories.headgear === 'academy_cap') {
    px(ctx, cx - 9, 8 + by, INK, 18, 8);
    px(ctx, cx - 8, 9 + by, a.topColor, 16, 6);
    px(ctx, cx - 11, 14 + by, '#1e293b', 22, 3);
    px(ctx, cx - 3, 11 + by, '#facc15', 6, 2);
  } else if (a.accessories.headgear === 'beanie') {
    fillEllipse(ctx, cx, 11 + by, 9, 5, a.topColor);
    px(ctx, cx - 9, 14 + by, '#f1f5f9', 18, 3);
  } else if (a.accessories.headgear === 'hair_ribbon') {
    px(ctx, cx + 6, 10 + by, '#ef4444', 6, 4);
    px(ctx, cx + 7, 11 + by, '#fca5a5', 4, 2);
  } else if (a.accessories.headgear === 'unlock_champion_crown') {
    px(ctx, cx - 8, 8 + by, '#facc15', 16, 3);
    px(ctx, cx - 7, 4 + by, '#facc15', 3, 4);
    px(ctx, cx - 2, 3 + by, '#fef08a', 4, 5);
    px(ctx, cx + 4, 4 + by, '#facc15', 3, 4);
  }

  const outlined = applyPixelOutline(rawC, INK, false);
  if (tachie?.waistUp) {
    const { canvas: waistC, ctx: wctx } = createPixelCanvas(48, 48);
    wctx.drawImage(outlined, 0, 0, 48, 48, 0, 0, 48, 48);
    return waistC;
  }
  return outlined;
}

/* ============================================================================
 * 2B. WAIST-UP STANDING TACHIE SPRITE (48 x 48 logical pixels, transparent bg)
 * Visual-novel standing character sprite anchored above/beside dialogue frames.
 * ============================================================================ */
export function renderJssTachie(
  a: CharacterAppearance,
  expression: Expression,
  blink = false,
  mouthOpen = false
): HTMLCanvasElement {
  const pose: BattlePose = expression === 'determined' ? 'stance' : 'idle';
  return renderJssDuelSprite(a, pose, {
    expression,
    blink,
    mouthOpen,
    waistUp: true,
  });
}

/* ============================================================================
 * 3. CHUNKY SHONEN DIALOGUE / MENU PORTRAIT (32 x 32 logical pixels)
 * Exact 1:1 pixel density of the walking sprite & image_63fc27fa.png bust!
 * Scales cleanly at exact integer multiples (2x=64, 3x=96, 4x=128) with zero blur.
 *  - Crisp ordered-dither radial dorm-tinted GBA/GBC backdrop
 *  - Bold chunky curved radiating 3-tone hair spikes + contrasting V-crest bangs
 *  - Sturdy shonen jawline & neck (subtly softer only when gender='feminine')
 *  - Compact fierce #W# Yu-Gi-Oh! eyes (single crisp white glint, NO glam lashes)
 *  - Clean shonen mouth (no glossy lip shading), peaked collar + silver studs
 * ============================================================================ */
export function renderJssPortrait(
  a: CharacterAppearance,
  expression: Expression,
  blink = false,
  mouthOpen = false
): HTMLCanvasElement {
  const { canvas, ctx } = createPixelCanvas(32, 32);
  const p = buildPalettes(a);
  const iris = makeRamp(a.eyeColor, false);
  const cx = 16;
  const isFem = a.gender === 'female';

  // ── 1. CRISP ORDERED-DITHER RADIAL GBA BACKDROP (32x32) ──
  const bgHi = mixHex(a.topColor, '#e2e8f0', 0.28);
  const bgMid = mixHex(a.topColor, '#162447', 0.58);
  const bgDeep = mixHex(a.topColor, '#090e1c', 0.86);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 16, y - 15);
      const chk = ((x + y) & 1) === 0;
      let col = bgDeep;
      if (d < 8.5 || (d < 11.2 && chk)) col = bgHi;
      else if (d < 14.5 || (d < 17.2 && chk)) col = bgMid;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Crisp corner bracket pips
  px(ctx, 1, 1, bgHi, 2, 1);
  px(ctx, 1, 1, bgHi, 1, 2);
  px(ctx, 29, 1, bgHi, 2, 1);
  px(ctx, 30, 1, bgHi, 1, 2);

  const { canvas: bust, ctx: bctx } = createPixelCanvas(32, 32);

  // ── 2. BACK ACCESSORY & BACK HAIR LAYER ──
  drawBackAccessory(bctx, a.accessories.back, cx, 23, 1, a.jacketColor || a.topColor, a.topTrimColor, false, a);
  drawBackHair36(bctx, a.backHair, p.hair, p.bang, cx, 0, false, a.topTrimColor);

  // ── 3. RADIATING CURVED OUTER HAIR SPIKES ──
  drawRadiatingHairBack36(bctx, a.frontHair, p.hair, p.hairUnder, cx, 0);

  // ── 4. HEROIC SHOULDERS, POPPED COLLAR & SILVER STUDS (y=24..31) ──
  const shHalf = a.build === 'athletic' ? 12 : a.build === 'slim' ? 10 : 11;
  px(bctx, cx - 9, 23, INK, 18, 1);
  for (let y = 24; y < 32; y++) {
    const hw = y === 24 ? 8 : y === 25 ? shHalf - 1 : shHalf;
    px(bctx, cx - hw - 1, y, INK, 1, 1);
    px(bctx, cx - hw, y, p.top.base, hw * 2, 1);
    px(bctx, cx - hw, y, p.top.shadow, 2, 1);
    px(bctx, cx + hw - 2, y, p.top.shadow, 2, 1);
    px(bctx, cx + hw, y, INK, 1, 1);
  }
  // Peaked sunlit shoulder highlight & popped collar fins
  px(bctx, cx - 8, 24, p.top.light, 4, 1);
  px(bctx, cx + 4, 24, p.top.light, 4, 1);
  px(bctx, cx - 9, 23, p.top.base, 2, 2);
  px(bctx, cx + 7, 23, p.top.base, 2, 2);
  // Crisp outer arm seam notches
  px(bctx, cx - 8, 27, INK, 1, 5);
  px(bctx, cx + 7, 27, INK, 1, 5);

  if (a.topStyle === 'sleeveless_jacket' || a.topStyle === 'tank_top') {
    px(bctx, cx - shHalf, 27, p.skin.base, 3, 5);
    px(bctx, cx - shHalf, 27, p.skin.shadow, 1, 5);
    px(bctx, cx + shHalf - 3, 27, p.skin.base, 3, 5);
    px(bctx, cx + shHalf - 1, 27, p.skin.shadow, 1, 5);
  }

  if (a.topStyle === 'hoodie') {
    px(bctx, cx - 4, 25, p.top.light, 8, 7);
    px(bctx, cx - 2, 25, '#ffffff', 1, 4);
    px(bctx, cx + 1, 25, '#ffffff', 1, 4);
  } else {
    px(bctx, cx - 3, 25, INK, 6, 7);
    px(bctx, cx - 2, 25, p.shirt.base, 4, 7);
    px(bctx, cx - 1, 27, '#ffffff', 2, 1); // Silver chest clasp pip
    // Trim lapels & dorm chevron accent
    px(bctx, cx - 4, 25, p.trim.base, 1, 7);
    px(bctx, cx + 3, 25, p.trim.base, 1, 7);
    px(bctx, cx - 2, 29, p.trim.light, 1, 1);
    px(bctx, cx + 1, 29, p.trim.light, 1, 1);
    px(bctx, cx - 1, 30, p.trim.base, 2, 2);
  }
  // Iconic JSS silver shoulder/collar studs
  px(bctx, cx - 6, 26, '#ffffff', 1, 1);
  px(bctx, cx + 5, 26, '#ffffff', 1, 1);
  drawTopAndJacketDetail(bctx, a, cx, 24, 1, false);

  // Neck accessories
  if (a.accessories.neck === 'gold_pendant') {
    px(bctx, cx - 2, 27, '#facc15', 4, 1);
    px(bctx, cx - 1, 28, '#fef08a', 2, 2);
  } else if (a.accessories.neck === 'red_scarf' || a.accessories.neck === 'unlock_kaiser_scarf') {
    const sc = a.accessories.neck === 'unlock_kaiser_scarf' ? '#1e3a8a' : '#dc2626';
    px(bctx, cx - 6, 24, INK, 12, 3);
    px(bctx, cx - 5, 25, sc, 10, 1);
    px(bctx, cx + 2, 26, sc, 2, 6);
  } else if (a.accessories.neck === 'choker') {
    px(bctx, cx - 3, 24, INK, 6, 1);
  } else if (a.accessories.neck === 'academy_tie') {
    px(bctx, cx - 1, 25, a.topTrimColor, 2, 7);
  } else {
    drawCustomNeckwear(bctx, a.accessories.neck, a.topTrimColor, cx, 25, 1);
  }

  // Compact angled Duel Disk tip in bottom-right corner
  if (hasDuelDisk(a.accessories.wrist)) {
    px(bctx, 26, 29, INK, 6, 3);
    px(bctx, 27, 29, p.disk.body, 4, 1);
    px(bctx, 27, 29, '#ffffff', 1, 1);
    px(bctx, 28, 30, p.disk.core, 2, 2);
  } else {
    drawWatchOrBracelet(bctx, a.accessories.wrist, 28, 29);
  }

  // ── 5. STURDY SHADED NECK (y=22..25) ──
  const neckW = isFem ? 4 : 6;
  px(bctx, cx - Math.floor(neckW / 2) - 1, 22, INK, neckW + 2, 4);
  px(bctx, cx - Math.floor(neckW / 2), 22, p.skin.deep, neckW, 1);
  px(bctx, cx - Math.floor(neckW / 2), 23, p.skin.shadow, neckW, 1);
  px(bctx, cx - Math.floor(neckW / 2), 24, p.skin.base, neckW, 2);

  // ── 6. STURDY SHONEN ANIME FACE (y=12..22, chunky bold pixels!) ──
  const chinW = isFem ? 4 : a.faceShape === 'strong_jaw' || a.faceShape === 'broad_hero' ? 8 : 6;
  const faceRows: Array<[number, number]> = [
    [12, 14],
    [13, 14],
    [14, 14],
    [15, 14],
    [16, 14],
    [17, 14],
    [18, 14],
    [19, 12],
    [20, 10],
    [21, chinW + 2],
    [22, chinW],
  ];
  // Ears
  px(bctx, 8, 16, INK, 2, 3);
  px(bctx, 8, 17, p.skin.shadow, 1, 2);
  px(bctx, 22, 16, INK, 2, 3);
  px(bctx, 23, 17, p.skin.shadow, 1, 2);
  drawCustomEarAccessory(bctx, a.accessories.ear, 8, 23, 18);

  for (const [ry, rw] of faceRows) {
    const fx = cx - Math.floor(rw / 2);
    px(bctx, fx - 1, ry, INK, 1, 1);
    px(bctx, fx, ry, p.skin.base, rw, 1);
    px(bctx, fx, ry, p.skin.shadow, 1, 1);
    px(bctx, fx + rw - 1, ry, p.skin.shadow, 1, 1);
    px(bctx, fx + rw, ry, INK, 1, 1);
  }
  px(bctx, cx - Math.floor(chinW / 2), 23, INK, chinW, 1);

  // Classic 3-tone JSS warm face shading (brow shadow + bright nose/chin center)
  px(bctx, cx - 6, 13, p.skin.shadow, 12, 2);
  px(bctx, cx - 1, 14, p.skin.base, 2, 1);
  px(bctx, cx - 2, 18, p.skin.light, 4, 2);
  px(bctx, cx - 1, 19, p.skin.highlight, 2, 1);
  px(bctx, cx - 1, 21, p.skin.light, 2, 1);
  // Crisp 1px nose shadow
  px(bctx, cx - 1, 18, p.skin.shadow, 1, 1);

  // Face details
  if (a.faceDetail === 'blush') {
    px(bctx, 10, 19, '#e88a96', 2, 1);
    px(bctx, 20, 19, '#e88a96', 2, 1);
  } else if (a.faceDetail === 'freckles') {
    px(bctx, 11, 18, p.skin.deep, 1, 1);
    px(bctx, 20, 18, p.skin.deep, 1, 1);
  } else if (a.faceDetail === 'nose_bandage') {
    px(bctx, cx - 2, 18, '#f8fafc', 4, 1);
  } else if (a.faceDetail === 'cheek_scar') {
    px(bctx, 19, 19, '#9f1239', 2, 1);
  } else if (a.faceDetail === 'eye_scar') {
    px(bctx, 11, 15, '#9f1239', 1, 4);
  } else if (a.faceDetail === 'beauty_mark') {
    px(bctx, 20, 19, INK, 1, 1);
  } else if (a.faceDetail === 'tribal_mark' || a.faceDetail === 'lightning_mark') {
    px(bctx, 19, 18, '#facc15', 2, 2);
  } else if (a.faceDetail === 'stubble') {
    px(bctx, cx - 2, 22, p.skin.deep, 1, 1);
    px(bctx, cx + 1, 22, p.skin.deep, 1, 1);
  } else if (a.faceDetail === 'forehead_gem') {
    px(bctx, cx - 1, 13, '#38bdf8', 2, 1);
  }

  // ── 7. COMPACT FIERCE SHONEN #W# EYES (NO winged mascara lashes!) ──
  const eyeY = expression === 'surprised' ? 15 : 16;
  const eyeH = expression === 'surprised' ? 3 : 2;
  const isBlinking = blink && expression !== 'happy';
  if (expression === 'happy') {
    // Cheerful shonen grin-squint eyes + warm cheek pips
    px(bctx, 10, 17, INK, 4, 1);
    px(bctx, 11, 16, INK, 2, 1);
    px(bctx, 18, 17, INK, 4, 1);
    px(bctx, 19, 16, INK, 2, 1);
    px(bctx, 10, 19, '#e88a96', 2, 1);
    px(bctx, 20, 19, '#e88a96', 2, 1);
  } else if (isBlinking) {
    // Live2D natural closed blink frame
    px(bctx, 10, 17, INK, 4, 1);
    px(bctx, 18, 17, INK, 4, 1);
  } else {
    // Left eye (x=10..13) — solid top brow-lash, ONE crisp white glint, deep iris
    px(bctx, 10, eyeY - 1, INK, 4, 1);
    px(bctx, 10, eyeY, INK, 1, eyeH);
    px(bctx, 11, eyeY, '#ffffff', 1, 1); // single crisp glint
    px(bctx, 12, eyeY, iris.deep, 1, 1);
    px(bctx, 13, eyeY, INK, 1, eyeH);
    px(bctx, 11, eyeY + 1, a.eyeColor, 2, 1);
    if (eyeH === 3) px(bctx, 11, eyeY + 2, '#ffffff', 2, 1);

    // Right eye (x=18..21)
    px(bctx, 18, eyeY - 1, INK, 4, 1);
    px(bctx, 18, eyeY, INK, 1, eyeH);
    px(bctx, 19, eyeY, iris.deep, 1, 1);
    px(bctx, 20, eyeY, '#ffffff', 1, 1); // single crisp glint
    px(bctx, 21, eyeY, INK, 1, eyeH);
    px(bctx, 19, eyeY + 1, a.eyeColor, 2, 1);
    if (eyeH === 3) px(bctx, 19, eyeY + 2, '#ffffff', 2, 1);

    if (expression === 'annoyed' || expression === 'smug') {
      // Half-lidded glare shadow
      px(bctx, 11, eyeY, p.skin.shadow, 2, 1);
      px(bctx, 19, eyeY, p.skin.shadow, 2, 1);
    }
  }

  // Fierce shonen eyebrows angled slightly inward + emotion tells
  if (expression === 'determined' || expression === 'annoyed') {
    px(bctx, 10, 14, INK, 2, 1);
    px(bctx, 12, 15, INK, 2, 1);
    px(bctx, 20, 14, INK, 2, 1);
    px(bctx, 18, 15, INK, 2, 1);
    if (expression === 'annoyed') {
      // Crisp red anime annoyance vein pip
      px(bctx, 21, 11, '#ef4444', 3, 1);
      px(bctx, 22, 10, '#ef4444', 1, 3);
    }
  } else if (expression === 'smug') {
    px(bctx, 10, 15, INK, 4, 1);
    px(bctx, 19, 14, INK, 3, 1);
  } else if (expression === 'surprised') {
    px(bctx, 10, 13, INK, 3, 1);
    px(bctx, 19, 13, INK, 3, 1);
    // Subtle anime exclamation spark next to face
    px(bctx, 26, 12, '#fef08a', 1, 3);
    px(bctx, 26, 16, '#fef08a', 1, 1);
  }

  // ── 8. CLEAN SHONEN MOUTH + LIVE2D LIP-SYNC FRAMES ──
  if (mouthOpen) {
    if (expression === 'happy') {
      px(bctx, cx - 2, 19, INK, 4, 2);
      px(bctx, cx - 1, 19, '#ffffff', 2, 1);
      px(bctx, cx - 1, 20, '#dc2626', 2, 1);
    } else if (expression === 'surprised') {
      px(bctx, cx - 1, 19, INK, 2, 3);
      px(bctx, cx, 20, '#991b1b', 1, 1);
    } else {
      px(bctx, cx - 2, 20, INK, 4, 1);
      px(bctx, cx - 1, 21, '#991b1b', 2, 1);
    }
  } else if (expression === 'happy') {
    px(bctx, cx - 2, 20, INK, 4, 1);
    px(bctx, cx - 1, 21, '#ffffff', 2, 1);
  } else if (expression === 'smug') {
    px(bctx, cx - 2, 20, INK, 3, 1);
    px(bctx, cx + 1, 19, INK, 1, 1);
  } else if (expression === 'surprised') {
    px(bctx, cx - 1, 20, INK, 2, 2);
  } else if (expression === 'annoyed') {
    px(bctx, cx - 2, 20, INK, 4, 1);
  } else if (expression === 'determined') {
    px(bctx, cx - 2, 20, INK, 4, 1);
  } else {
    // Classic subtle Yugi/Jaden pixel line
    px(bctx, cx - 1, 20, p.skin.deep, 3, 1);
  }

  // ── 9. EYEWEAR ──
  if (a.accessories.eyewear === 'sport_visor') {
    px(bctx, 9, 15, INK, 14, 3);
    px(bctx, 10, 16, '#0284c7', 12, 2);
    px(bctx, 11, 16, '#7dd3fc', 4, 1);
  } else if (a.accessories.eyewear === 'shades') {
    px(bctx, 9, 15, '#0f172a', 5, 3);
    px(bctx, 18, 15, '#0f172a', 5, 3);
    px(bctx, 14, 16, '#334155', 4, 1);
  } else if (a.accessories.eyewear === 'unlock_ancient_monocle') {
    px(bctx, 18, 15, '#facc15', 4, 3);
    px(bctx, 19, 16, '#bae6fd', 2, 1);
  } else {
    drawCustomEyewear(bctx, a.accessories.eyewear, cx, 16, 1);
  }

  // ── 10. FRONT HAIR CROWN & CONTRASTING BANGS (shared 20-style builder!) ──
  drawFrontHair36(bctx, a.frontHair, p.hair, p.bang, p.hairUnder, cx, 0);

  if (a.hairHighlightPattern === 'streak') {
    px(bctx, cx - 2, 8, p.hiHair.highlight, 2, 5);
  }

  // ── 11. HEADGEAR ──
  drawHeadgear36(bctx, a.accessories.headgear, a.topColor, cx, 0, false, a);

  const outlined = applyPixelOutline(bust, INK, false);
  ctx.drawImage(outlined, 0, 0);
  return canvas;
}

