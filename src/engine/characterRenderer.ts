/**
 * True Layered 16-Bit GBA Pixel-Art Character Renderer (Duelist Unbound v2).
 * Renders the EXACT same CharacterAppearance consistently across:
 *   1. Overworld sprites (24x32 logical px, 4 dirs x 4 walk frames + idle breathing + proportions)
 *   2. Dialogue portraits (64x64 logical px, 6 expressions, face shapes, 12 eye styles, 10 brows, 14 face details)
 *   3. Full-body battle sprites (48x64 logical px, 4 poses: stance / idle / victory / defeat)
 *
 * Uses bounded LRU-style canvas caching for instant 60fps rendering even with arbitrary hex colors.
 */

import type {
  BattlePose,
  CharacterAppearance,
  Direction,
  Expression,
} from '../types/game';
import { normalizeAppearance } from '../data/appearance';
import {
  applyPixelOutline,
  type ColorRamp,
  createPixelCanvas,
  ditherRect,
  fillEllipse,
  makeRamp,
  mixHex,
  px,
} from './pixelArt';
import {
  drawCurvedHairSpike,
  renderJssDuelSprite,
  renderJssOverworldSprite,
  renderJssPortrait,
  renderJssTachie,
} from './jssSpriteRenderer';

const MAX_CACHE = 650;
const spriteCache = new Map<string, HTMLCanvasElement>();

function cacheGet(key: string): HTMLCanvasElement | undefined {
  return spriteCache.get(key);
}

function cacheSet(key: string, val: HTMLCanvasElement): void {
  if (spriteCache.size >= MAX_CACHE) {
    const firstKey = spriteCache.keys().next().value;
    if (firstKey) spriteCache.delete(firstKey);
  }
  spriteCache.set(key, val);
}

function getKey(prefix: string, a: CharacterAppearance, extra: string): string {
  const ac = a.accessories;
  return [
    prefix,
    a.gender, a.height, a.build, a.skinTone, a.faceShape,
    a.eyeStyle, a.eyeColor, a.eyebrowStyle, a.faceDetail,
    a.frontHair, a.backHair, a.hairColor, a.hairHighlightColor, a.hairHighlightPattern,
    a.topStyle, a.topColor, a.topTrimColor, a.shirtColor,
    a.jacketStyle, a.jacketColor,
    a.bottomStyle, a.bottomColor,
    a.shoeStyle, a.shoeColor,
    a.gloveStyle, a.gloveColor,
    a.beltStyle, a.beltColor,
    a.diskAccentColor,
    ac.eyewear, ac.headgear, ac.neck, ac.wrist, ac.ear, ac.back,
    a.npcVariant ?? '',
    extra,
  ].join('|');
}

function getDiskColors(wrist: CharacterAppearance['accessories']['wrist'], accent: string) {
  if (wrist === 'chaos_disk') return { body: '#272c3d', rim: '#11141f', core: accent };
  if (wrist === 'cyber_disk') return { body: '#eef5fc', rim: '#7ab8e8', core: '#38bdf8' };
  if (wrist === 'unlock_gold_disk') return { body: '#f2c94c', rim: '#a67a12', core: '#ef4444' };
  if (wrist === 'royal_disk_emerald') return { body: '#ecfdf5', rim: '#059669', core: '#10b981' };
  return { body: '#d8e0eb', rim: '#6b7a90', core: accent };
}

function isSkirtBottom(b: CharacterAppearance['bottomStyle']): boolean {
  return (
    b === 'pleated_skirt' ||
    b === 'long_skirt' ||
    b === 'mini_skirt' ||
    b === 'a_line_skirt' ||
    b === 'layered_skirt'
  );
}

function isShortsBottom(b: CharacterAppearance['bottomStyle']): boolean {
  return b.includes('shorts') || b === 'vintage_cutoffs';
}

function isLongTop(t: CharacterAppearance['topStyle']): boolean {
  return (
    t === 'long_trench' ||
    t === 'unlock_sacred_mantle' ||
    t === 'unlock_pro_coat'
  );
}

function isTallBoot(s: CharacterAppearance['shoeStyle']): boolean {
  return s === 'tall_boots' || s === 'combat_boots' || s === 'buckle_boots';
}

/* ============================================================================
 * 1. OVERWORLD SPRITE (24 x 32 logical pixels)
 * Modeled directly on the authentic Yu-Gi-Oh! protagonist chibi sprite sheet:
 * - Big expressive spiky 2-tone anime head (~18x13px) with crisp vertical bangs
 * - Compact wide face with iconic 2x2 eyes (outer white sclera + inner colored iris)
 * - Popped open Academy jacket collar + vertical dark inner shirt strip
 * - Signature 45-degree outward-flared diagonal chibi arms with dark armpit notches
 * - Short sturdy A-stance splayed legs with crisp colored sneakers
 * - Pure #000000 1px handheld ink outline + internal divider lines
 * ============================================================================ */
export function getOverworldSprite(
  raw: Partial<CharacterAppearance>,
  direction: Direction,
  frame: number,
  running = false,
  idleBreath = false
): HTMLCanvasElement {
  const a = normalizeAppearance(raw);
  const f = ((frame % 4) + 4) % 4;
  const key = getKey('ow_v8', a, `${direction}_${f}_${running ? 1 : 0}_${idleBreath ? 1 : 0}`);
  const hit = cacheGet(key);
  if (hit) return hit;

  const sprite = renderJssOverworldSprite(a, direction, f, running, idleBreath);
  cacheSet(key, sprite);
  return sprite;

  const { canvas: rawC, ctx } = createPixelCanvas(24, 32);
  const INK = '#000000';
  const skin = makeRamp(a.skinTone, true);
  const hair = makeRamp(a.hairColor, false);
  const hiHair = makeRamp(a.hairHighlightColor, false);
  // Default rich dark underlayer shadow for classic Jaden/Yu-Gi-Oh! two-tone hair depth
  const hairUnder =
    a.hairHighlightPattern === 'underlayer'
      ? hiHair
      : makeRamp(mixHex(a.hairColor, '#1c1018', 0.52), false);
  const hairTip = a.hairHighlightPattern === 'tips' ? hiHair : hair;
  const top = makeRamp(a.topColor, false);
  const shirt = makeRamp(a.shirtColor, false);
  const bot = makeRamp(a.bottomColor, false);
  const shoe = makeRamp(a.shoeColor, false);
  const glove = a.gloveStyle !== 'none' ? makeRamp(a.gloveColor, false) : null;

  const heightOff = a.height === 'short' ? 1 : a.height === 'tall' ? -1 : 0;
  const walkBob = f === 1 || f === 3 ? -1 : 0;
  const breathOff = f === 0 && idleBreath ? 1 : 0;
  const by = walkBob + heightOff + (f === 0 ? breathOff : 0);

  const leftStep = f === 1 ? -1 : f === 3 ? 1 : 0;
  const rightStep = -leftStep;
  const skirt = isSkirtBottom(a.bottomStyle);
  const shorts = isShortsBottom(a.bottomStyle);
  const longCoat = isLongTop(a.topStyle);
  const tallBoot = isTallBoot(a.shoeStyle);
  const sleeveless = a.topStyle === 'sleeveless_jacket';
  const hasDisk =
    a.accessories.wrist === 'academy_disk' ||
    a.accessories.wrist === 'chaos_disk' ||
    a.accessories.wrist === 'cyber_disk' ||
    a.accessories.wrist === 'unlock_gold_disk';
  const disk = getDiskColors(a.accessories.wrist, a.diskAccentColor);

  const armCol = sleeveless ? skin.base : a.topStyle === 'academy_vest' ? shirt.base : top.base;
  const armHi = sleeveless ? skin.light : a.topStyle === 'academy_vest' ? shirt.light : top.light;
  const armSh = sleeveless ? skin.shadow : a.topStyle === 'academy_vest' ? shirt.shadow : top.shadow;
  const handCol = glove
    ? a.gloveStyle === 'white_formal' || a.gloveStyle === 'tape_wraps'
      ? '#f8fafc'
      : (glove?.base ?? skin.base)
    : skin.base;
  const handSh = glove
    ? a.gloveStyle === 'white_formal' || a.gloveStyle === 'tape_wraps'
      ? '#b8c4d4'
      : (glove?.shadow ?? skin.shadow)
    : skin.shadow;

  if (direction === 'down') {
    // 1. Back long hair layer (behind torso)
    drawOwBackHairFront(ctx, a.backHair, hair, hairTip, by);

    // 2. Splayed A-stance chibi legs & sneakers (y = 25..29)
    const lLift = leftStep < 0 ? -1 : 0;
    const rLift = rightStep < 0 ? -1 : 0;
    const lIn = leftStep > 0 ? 1 : 0;
    const rIn = rightStep > 0 ? -1 : 0;

    // Upper hips/pelvis base
    px(ctx, 8, 25 + by, bot.shadow, 8, 1);
    px(ctx, 11, 26, INK, 2, 1);

    // Left angled leg
    const lxTop = 8 + lIn;
    const lxBot = 7 + lIn;
    const legColL = skirt || shorts ? skin.base : bot.base;
    const legShL = skirt || shorts ? skin.shadow : bot.shadow;
    px(ctx, lxTop, 26 + lLift, legColL, 3, 1);
    px(ctx, lxTop, 26 + lLift, legShL, 1, 1);
    px(ctx, lxBot, 27 + lLift, tallBoot ? shoe.base : legColL, 3, 1);
    px(ctx, lxBot, 27 + lLift, tallBoot ? shoe.shadow : legShL, 1, 1);
    if (a.bottomStyle === 'striped_trousers' && !skirt && !shorts) {
      px(ctx, lxBot, 27 + lLift, a.topTrimColor, 1, 1);
    }
    // Left sneaker (bold colored upper + light toe pip)
    px(ctx, lxBot, 28 + lLift, shoe.base, 3, 2);
    px(ctx, lxBot + 1, 28 + lLift, shoe.light, 1, 1);
    px(ctx, lxBot, 29 + lLift, shoe.shadow, 3, 1);

    // Right angled leg
    const rxTop = 13 + rIn;
    const rxBot = 14 + rIn;
    const legColR = skirt || shorts ? skin.base : bot.base;
    const legShR = skirt || shorts ? skin.shadow : bot.shadow;
    px(ctx, rxTop, 26 + rLift, legColR, 3, 1);
    px(ctx, rxTop + 2, 26 + rLift, legShR, 1, 1);
    px(ctx, rxBot, 27 + rLift, tallBoot ? shoe.base : legColR, 3, 1);
    px(ctx, rxBot + 2, 27 + rLift, tallBoot ? shoe.shadow : legShR, 1, 1);
    if (a.bottomStyle === 'striped_trousers' && !skirt && !shorts) {
      px(ctx, rxBot + 2, 27 + rLift, a.topTrimColor, 1, 1);
    }
    // Right sneaker
    px(ctx, rxBot, 28 + rLift, shoe.base, 3, 2);
    px(ctx, rxBot + 1, 28 + rLift, shoe.light, 1, 1);
    px(ctx, rxBot, 29 + rLift, shoe.shadow, 3, 1);

    if (skirt) {
      const skH = a.bottomStyle === 'long_skirt' ? 4 : 3;
      px(ctx, 7, 24 + by, bot.base, 10, skH);
      ditherRect(ctx, 7, 25 + by, 10, Math.max(1, skH - 1), bot.shadow, 0);
      px(ctx, 10, 24 + by, bot.deep, 1, skH);
      px(ctx, 13, 24 + by, bot.deep, 1, skH);
      px(ctx, 7, 24 + by + skH - 1, bot.deep, 10, 1);
    }

    if (longCoat) {
      // Sweeping Yugi/Kaiba/Obelisk flared coat tails framing the legs
      px(ctx, 6, 23 + by, top.shadow, 2, 6);
      px(ctx, 7, 24 + by, top.base, 1, 4);
      px(ctx, 16, 23 + by, top.shadow, 2, 6);
      px(ctx, 16, 24 + by, top.base, 1, 4);
      px(ctx, 6, 28 + by, a.topTrimColor, 2, 1);
      px(ctx, 16, 28 + by, a.topTrimColor, 2, 1);
    }

    // 3. Signature 45-degree outward-angled chibi arms (matching Jaden/Yusei/Yuma sheet!)
    const laOff = rightStep < 0 ? -1 : rightStep > 0 ? 1 : 0;
    const raOff = leftStep < 0 ? -1 : leftStep > 0 ? 1 : 0;

    // Left arm flaring outward-down
    px(ctx, 5, 20 + by + laOff, armHi, 2, 1);
    px(ctx, 4, 21 + by + laOff, armCol, 3, 1);
    px(ctx, 3, 22 + by + laOff, armSh, 3, 1);
    px(ctx, 3, 22 + by + laOff, a.topTrimColor, 1, 1); // Crisp cuff pip
    px(ctx, 2, 23 + by + laOff, handCol, 2, 2);
    px(ctx, 2, 24 + by + laOff, handSh, 2, 1);
    // Crisp armpit separation notch
    px(ctx, 6, 22 + by, INK, 1, 2);

    // Right arm flaring outward-down
    px(ctx, 17, 20 + by + raOff, armHi, 2, 1);
    px(ctx, 17, 21 + by + raOff, armCol, 3, 1);
    px(ctx, 18, 22 + by + raOff, armSh, 3, 1);
    px(ctx, 20, 22 + by + raOff, a.topTrimColor, 1, 1); // Crisp cuff pip
    px(ctx, 20, 23 + by + raOff, handCol, 2, 2);
    px(ctx, 20, 24 + by + raOff, handSh, 2, 1);
    // Crisp armpit separation notch
    px(ctx, 17, 22 + by, INK, 1, 2);

    if (glove && (a.gloveStyle === 'pro_gauntlets' || a.gloveStyle === 'tech_bands')) {
      const band = a.gloveStyle === 'pro_gauntlets' ? '#f8d030' : '#38bdf8';
      px(ctx, 3, 22 + by + laOff, band, 2, 1);
      px(ctx, 19, 22 + by + raOff, band, 2, 1);
    }

    if (hasDisk) {
      // Compact Duel Disk accent mounted on right forearm
      px(ctx, 19, 21 + by + raOff, disk.body, 3, 3);
      px(ctx, 20, 22 + by + raOff, disk.core, 1, 1);
      px(ctx, 21, 21 + by + raOff, disk.rim, 1, 3);
    }

    // 4. Compact open Academy jacket & popped collar (y = 18..25)
    px(ctx, 7, 19 + by, top.base, 10, 6);
    // Popped wide collar tips flaring under the chin (exact Jaden jacket look!)
    px(ctx, 5, 19 + by, top.base, 3, 1);
    px(ctx, 6, 18 + by, top.light, 2, 1);
    px(ctx, 16, 19 + by, top.base, 3, 1);
    px(ctx, 16, 18 + by, top.light, 2, 1);
    // Shoulder highlights & lower hem shading
    px(ctx, 7, 20 + by, top.light, 2, 1);
    px(ctx, 15, 20 + by, top.light, 2, 1);
    px(ctx, 7, 24 + by, top.shadow, 10, 1);

    if (a.topStyle !== 'turtleneck' && a.topStyle !== 'hoodie') {
      // Crisp dark inner shirt column bordered by 1px ink jacket seams
      px(ctx, 10, 19 + by, INK, 1, 6);
      px(ctx, 13, 19 + by, INK, 1, 6);
      px(ctx, 11, 19 + by, shirt.base, 2, 6);
      px(ctx, 11, 19 + by, shirt.deep, 2, 1);
      // Iconic bright jacket trim / pocket buttons (like Jaden's white Slifer tabs!)
      px(ctx, 9, 21 + by, a.topTrimColor, 1, 1);
      px(ctx, 14, 21 + by, a.topTrimColor, 1, 1);
      px(ctx, 8, 23 + by, top.deep, 2, 1);
      px(ctx, 14, 23 + by, top.deep, 2, 1);
    } else if (a.topStyle === 'hoodie') {
      px(ctx, 11, 20 + by, a.topTrimColor, 2, 4);
      px(ctx, 9, 23 + by, top.shadow, 6, 2);
    }

    if (a.topStyle === 'capelet_blazer' || a.topStyle === 'unlock_sacred_mantle') {
      px(ctx, 6, 19 + by, top.light, 12, 2);
      px(ctx, 6, 21 + by, a.topTrimColor, 12, 1);
    }

    // Belt accent strip
    px(ctx, 8, 25 + by, a.beltColor, 8, 1);
    px(ctx, 11, 25 + by, a.beltStyle === 'cyber_strap' ? '#38bdf8' : '#f0c830', 2, 1);

    // Neck accessory
    if (a.accessories.neck === 'red_scarf') {
      px(ctx, 8, 19 + by, '#dc2626', 8, 2);
      px(ctx, 14, 21 + by, '#991b1b', 2, 2);
    } else if (a.accessories.neck === 'unlock_kaiser_scarf') {
      px(ctx, 7, 19 + by, '#f8fafc', 10, 2);
      px(ctx, 8, 20 + by, '#2563eb', 8, 1);
    } else if (a.accessories.neck === 'gold_pendant') {
      px(ctx, 11, 20 + by, '#facc15', 2, 2);
    } else if (a.accessories.neck === 'academy_tie') {
      px(ctx, 11, 20 + by, a.topTrimColor, 2, 4);
    }

    // 5. Compact wide oval anime face (y = 12..18, framed by pure black chin outline!)
    px(ctx, 7, 12 + by, skin.base, 10, 6);
    // Warm shaded side cheek contours & rounded chin highlight
    px(ctx, 6, 15 + by, skin.shadow, 1, 2);
    px(ctx, 17, 15 + by, skin.shadow, 1, 2);
    px(ctx, 7, 17 + by, skin.shadow, 2, 1);
    px(ctx, 15, 17 + by, skin.shadow, 2, 1);
    px(ctx, 10, 17 + by, skin.shadow, 4, 1);
    px(ctx, 10, 15 + by, skin.light, 4, 1);
    // Crisp #000000 jawline outline separating head cleanly from collar
    px(ctx, 7, 18 + by, INK, 10, 1);

    // Exact 2x2 Yu-Gi-Oh! protagonist eyes (outer white sclera + inner crisp colored iris!)
    const irisDark = mixHex(a.eyeColor, '#000000', 0.45);
    px(ctx, 8, 15 + by, '#ffffff', 1, 2);
    px(ctx, 9, 15 + by, a.eyeColor, 1, 1);
    px(ctx, 9, 16 + by, irisDark, 1, 1);

    px(ctx, 15, 15 + by, '#ffffff', 1, 2);
    px(ctx, 14, 15 + by, a.eyeColor, 1, 1);
    px(ctx, 14, 16 + by, irisDark, 1, 1);

    // Subtle brow shadow above eyes
    px(ctx, 8, 14 + by, skin.shadow, 2, 1);
    px(ctx, 14, 14 + by, skin.shadow, 2, 1);

    if (a.faceDetail === 'blush' || a.gender === 'female') {
      const bl = mixHex(skin.base, '#f06878', 0.4);
      px(ctx, 7, 16 + by, bl, 1, 1);
      px(ctx, 16, 16 + by, bl, 1, 1);
    } else if (a.faceDetail === 'cheek_scar' || a.faceDetail === 'eye_scar') {
      // Iconic Yusei-style gold/crimson cheek mark option!
      px(ctx, 14, 17 + by, '#eab308', 1, 1);
    } else if (a.faceDetail === 'nose_bandage') {
      px(ctx, 10, 15 + by, '#f8fafc', 4, 1);
    } else if (a.faceDetail === 'forehead_gem') {
      px(ctx, 11, 13 + by, '#10b981', 2, 1);
    }

    // Eyewear (including Yuma-style duel gazer look on sport_visor / unlock_ancient_monocle!)
    if (a.accessories.eyewear !== 'none') {
      const ew = a.accessories.eyewear;
      if (ew === 'shades') {
        px(ctx, 7, 15 + by, '#111827', 10, 2);
        px(ctx, 8, 15 + by, '#475569', 2, 1);
      } else if (ew === 'sport_visor') {
        px(ctx, 13, 14 + by, '#22d3ee', 4, 3);
        px(ctx, 14, 15 + by, '#ecfeff', 2, 1);
      } else if (ew === 'unlock_ancient_monocle') {
        px(ctx, 13, 15 + by, '#facc15', 3, 2);
      } else {
        px(ctx, 7, 15 + by, '#334155', 4, 1);
        px(ctx, 13, 15 + by, '#334155', 4, 1);
        px(ctx, 11, 15 + by, '#64748b', 2, 1);
      }
    }

    // 6. Signature wide spiky two-tone anime hair & jagged bangs!
    drawOwFrontHair(ctx, a, hair, hairUnder, hiHair, by);

    // 7. Headgear
    drawOwHeadgear(ctx, a.accessories.headgear, a.topColor, by);
  } else if (direction === 'up') {
    const lLift = leftStep < 0 ? -1 : 0;
    const rLift = rightStep < 0 ? -1 : 0;

    // Splayed legs from behind
    px(ctx, 8, 25 + by, bot.shadow, 8, 1);
    px(ctx, 11, 26, INK, 2, 1);
    px(ctx, 7, 26 + lLift, skirt || shorts ? skin.shadow : bot.base, 3, 2);
    px(ctx, 7, 28 + lLift, shoe.base, 3, 2);
    px(ctx, 14, 26 + rLift, skirt || shorts ? skin.shadow : bot.base, 3, 2);
    px(ctx, 14, 28 + rLift, shoe.base, 3, 2);

    if (skirt) {
      px(ctx, 7, 24 + by, bot.base, 10, a.bottomStyle === 'long_skirt' ? 4 : 3);
      px(ctx, 7, 26 + by, bot.shadow, 10, 1);
    }

    // Diagonal outward arms from behind
    const laOff = leftStep < 0 ? -1 : leftStep > 0 ? 1 : 0;
    const raOff = rightStep < 0 ? -1 : rightStep > 0 ? 1 : 0;
    px(ctx, 4, 21 + by + laOff, armSh, 3, 2);
    px(ctx, 2, 23 + by + laOff, handSh, 2, 2);
    px(ctx, 6, 22 + by, INK, 1, 2);

    px(ctx, 17, 21 + by + raOff, armSh, 3, 2);
    px(ctx, 20, 23 + by + raOff, handSh, 2, 2);
    px(ctx, 17, 22 + by, INK, 1, 2);

    if (hasDisk) {
      px(ctx, 2, 21 + by + laOff, disk.body, 3, 3);
      px(ctx, 3, 22 + by + laOff, disk.core, 1, 1);
    }

    // Back of jacket + popped collar
    px(ctx, 7, 19 + by, top.base, 10, 6);
    px(ctx, 6, 18 + by, a.topTrimColor, 12, 2);
    px(ctx, 8, 20 + by, top.light, 8, 1);
    px(ctx, 7, 24 + by, top.shadow, 10, 1);
    if (longCoat) {
      px(ctx, 6, 24 + by, top.shadow, 12, 4);
      px(ctx, 11, 25 + by, INK, 2, 3);
    }

    // Full wide two-tone back hair dome with side spikes!
    px(ctx, 4, 9 + by, hair.base, 16, 6);
    px(ctx, 5, 7 + by, hair.base, 14, 4);
    px(ctx, 7, 5 + by, hair.base, 10, 3);
    px(ctx, 10, 4 + by, hair.light, 5, 2);
    px(ctx, 7, 7 + by, hair.light, 9, 2);
    px(ctx, 8, 6 + by, hair.highlight, 6, 1);
    // Dark lower two-tone hair nape + side wing tips
    px(ctx, 3, 12 + by, hairUnder.base, 18, 4);
    px(ctx, 5, 15 + by, hairUnder.shadow, 14, 3);
    px(ctx, 6, 18 + by, INK, 12, 1);
    drawOwBackHairRear(ctx, a.backHair, hair, hairTip, by);
    drawOwHeadgear(ctx, a.accessories.headgear, a.topColor, by, true);
  } else {
    // Crisp side profile in matching compact Yu-Gi-Oh! chibi proportions
    const { canvas: side, ctx: sctx } = createPixelCanvas(24, 32);
    const stride = f === 1 ? 2 : f === 3 ? -2 : 0;

    // Back leg
    px(sctx, 9 - stride, 25, skirt || shorts ? skin.shadow : bot.shadow, 4, 3);
    px(sctx, 9 - stride, 28, shoe.shadow, 4, 2);
    // Front leg
    px(sctx, 10 + stride, 25, skirt || shorts ? skin.base : bot.base, 4, 3);
    px(sctx, 10 + stride, 28, shoe.base, 5, 2);
    px(sctx, 12 + stride, 28, shoe.light, 2, 1);

    if (skirt) {
      px(sctx, 7, 23 + by, bot.base, 10, a.bottomStyle === 'long_skirt' ? 4 : 3);
      px(sctx, 7, 25 + by, bot.shadow, 10, 1);
    }

    // Back arm swinging
    px(sctx, 12 - stride, 20 + by, armSh, 3, 3);
    px(sctx, 13 - stride, 23 + by, handSh, 2, 2);

    // Compact side jacket torso + popped collar
    px(sctx, 8, 19 + by, top.base, 8, 6);
    px(sctx, 8, 19 + by, top.shadow, 3, 6);
    px(sctx, 14, 19 + by, shirt.base, 2, 6);
    px(sctx, 13, 19 + by, a.topTrimColor, 1, 6);
    px(sctx, 7, 18 + by, top.light, 4, 1);
    if (longCoat) {
      px(sctx, 5 - (running ? 1 : 0), 23 + by, top.shadow, 5, 5);
    }

    // Front arm
    px(sctx, 9 + stride, 20 + by, armCol, 3, 3);
    px(sctx, 10 + stride, 20 + by, armHi, 2, 1);
    px(sctx, 9 + stride, 23 + by, handCol, 3, 2);
    if (hasDisk) {
      px(sctx, 10 + stride, 21 + by, disk.body, 5, 3);
      px(sctx, 12 + stride, 22 + by, disk.core, 2, 1);
    }

    // Wide compact chibi head in profile
    px(sctx, 8, 12 + by, skin.base, 9, 6);
    px(sctx, 16, 15 + by, skin.base, 1, 2);
    px(sctx, 9, 17 + by, skin.shadow, 7, 1);
    px(sctx, 8, 18 + by, INK, 9, 1);
    // Crisp 2x2 profile eye
    px(sctx, 14, 15 + by, '#ffffff', 1, 2);
    px(sctx, 15, 15 + by, a.eyeColor, 1, 1);
    px(sctx, 15, 16 + by, mixHex(a.eyeColor, '#000000', 0.45), 1, 1);

    if (a.accessories.eyewear !== 'none') {
      px(sctx, 13, 15 + by, a.accessories.eyewear === 'sport_visor' ? '#22d3ee' : '#334155', 4, 1);
    }

    // Two-tone spiky side hair matching Jaden/Yusei dome!
    px(sctx, 5, 8 + by, hair.base, 12, 5);
    px(sctx, 6, 6 + by, hair.base, 10, 3);
    px(sctx, 9, 5 + by, hair.light, 6, 2);
    px(sctx, 8, 7 + by, hair.highlight, 5, 2);
    // Swept back & front spikes
    px(sctx, 3, 10 + by, hair.base, 3, 3);
    px(sctx, 15, 11 + by, hair.base, 4, 3);
    // Dark lower two-tone hair layer framing cheek
    px(sctx, 4, 12 + by, hairUnder.base, 8, 5);
    px(sctx, 5, 15 + by, hairUnder.shadow, 6, 2);
    px(sctx, 11, 13 + by, hairUnder.base, 2, 4);
    px(sctx, 14, 12 + by, hairUnder.shadow, 3, 2);

    if (a.hairHighlightPattern === 'streak') {
      px(sctx, 13, 7 + by, hiHair.light, 2, 4);
    }
    if (a.backHair === 'long_straight' || a.backHair === 'shoulder_waves' || a.backHair === 'twin_curls') {
      px(sctx, 4, 15 + by, hair.base, 5, 8);
      px(sctx, 4, 21 + by, hairTip.shadow, 4, 2);
    } else if (a.backHair === 'high_ponytail') {
      px(sctx, 2, 10 + by, hair.base, 4, 8);
      px(sctx, 2, 16 + by, hairTip.shadow, 3, 2);
    } else if (a.backHair === 'low_braid') {
      px(sctx, 4, 16 + by, hair.shadow, 3, 7);
    }
    drawOwHeadgear(sctx, a.accessories.headgear, a.topColor, by);

    if (direction === 'left') {
      ctx.save();
      ctx.translate(24, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(side, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(side, 0, 0);
    }
  }

  // Crisp pure #000000 outer ink outline (exact match to uploaded Yu-Gi-Oh! protagonist sheet!)
  const outlined = applyPixelOutline(rawC, '#000000', false);
  cacheSet(key, outlined);
  return outlined;
}

function drawOwBackHairFront(
  ctx: CanvasRenderingContext2D,
  back: CharacterAppearance['backHair'],
  hair: ColorRamp,
  tip: ColorRamp,
  by: number
): void {
  if (back === 'long_straight' || back === 'shoulder_waves') {
    const h = back === 'long_straight' ? 10 : 7;
    px(ctx, 5, 14 + by, hair.shadow, 14, h);
    px(ctx, 6, 14 + by + h - 2, tip.deep, 12, 2);
  } else if (back === 'bob') {
    px(ctx, 5, 14 + by, hair.shadow, 14, 5);
  } else if (back === 'twin_tails' || back === 'twin_curls') {
    px(ctx, 2, 13 + by, hair.base, 4, 9);
    px(ctx, 18, 13 + by, hair.base, 4, 9);
    px(ctx, 2, 20 + by, tip.shadow, 4, 2);
    px(ctx, 18, 20 + by, tip.shadow, 4, 2);
  } else if (back === 'high_ponytail') {
    px(ctx, 9, 3 + by, hair.shadow, 6, 4);
    px(ctx, 17, 11 + by, hair.shadow, 3, 9);
  } else if (back === 'spiky_mane') {
    px(ctx, 3, 10 + by, hair.shadow, 18, 7);
    px(ctx, 2, 14 + by, tip.deep, 20, 2);
  } else if (back === 'low_braid') {
    px(ctx, 16, 15 + by, hair.shadow, 3, 8);
  }
}

function drawOwBackHairRear(
  ctx: CanvasRenderingContext2D,
  back: CharacterAppearance['backHair'],
  hair: ColorRamp,
  tip: ColorRamp,
  by: number
): void {
  if (back === 'long_straight' || back === 'shoulder_waves') {
    const h = back === 'long_straight' ? 8 : 5;
    px(ctx, 6, 16 + by, hair.base, 12, h);
    px(ctx, 7, 16 + by + h - 2, tip.shadow, 10, 2);
  } else if (back === 'high_ponytail') {
    px(ctx, 9, 3 + by, hair.base, 6, 4);
    px(ctx, 9, 12 + by, hair.light, 6, 8);
    px(ctx, 10, 18 + by, tip.shadow, 4, 3);
  } else if (back === 'twin_tails' || back === 'twin_curls') {
    px(ctx, 2, 12 + by, hair.base, 4, 10);
    px(ctx, 18, 12 + by, hair.base, 4, 10);
  } else if (back === 'low_braid') {
    px(ctx, 10, 16 + by, hair.base, 4, 8);
    px(ctx, 11, 18 + by, hair.shadow, 2, 2);
    px(ctx, 11, 21 + by, tip.shadow, 2, 3);
  } else if (back === 'layered_short' || back === 'spiky_mane') {
    px(ctx, 2, 11 + by, hair.base, 3, 3);
    px(ctx, 19, 11 + by, hair.base, 3, 3);
  }
}

function drawOwFrontHair(
  ctx: CanvasRenderingContext2D,
  a: CharacterAppearance,
  hair: ColorRamp,
  hairUnder: ColorRamp,
  hiHair: ColorRamp,
  by: number
): void {
  const fh = a.frontHair;
  const INK = '#000000';

  if (fh === 'wild_layered' || fh === 'unlock_pharaoh_spikes') {
    // Dramatic Yugi / Yusei multi-spike star hair (matching uploaded sheet!)
    const rim = fh === 'unlock_pharaoh_spikes' ? '#b81868' : hair.base;
    const gold = fh === 'unlock_pharaoh_spikes' ? '#f8d840' : hiHair.light;
    // Tall central & lateral star spikes
    px(ctx, 10, 2 + by, rim, 4, 4);
    px(ctx, 11, 1 + by, rim, 2, 2);
    px(ctx, 3, 6 + by, rim, 5, 5);
    px(ctx, 2, 8 + by, rim, 3, 4);
    px(ctx, 16, 6 + by, rim, 5, 5);
    px(ctx, 19, 8 + by, rim, 3, 4);
    // Inner dark hair body
    px(ctx, 5, 6 + by, hair.base, 14, 7);
    px(ctx, 7, 4 + by, hair.base, 10, 4);
    px(ctx, 8, 5 + by, hair.light, 8, 2);
    // Iconic gold/highlight lightning bangs (like Yusei & Yugi!)
    px(ctx, 4, 9 + by, gold, 3, 2);
    px(ctx, 17, 9 + by, gold, 3, 2);
    px(ctx, 8, 10 + by, gold, 2, 2);
    px(ctx, 14, 10 + by, gold, 2, 2);
    // Crisp dark jagged fringe over eyes
    px(ctx, 4, 12 + by, hairUnder.base, 16, 2);
    px(ctx, 5, 13 + by, hairUnder.shadow, 2, 4);
    px(ctx, 17, 13 + by, hairUnder.shadow, 2, 4);
    px(ctx, 8, 13 + by, hairUnder.base, 1, 2);
    px(ctx, 11, 13 + by, hairUnder.base, 2, 3);
    px(ctx, 15, 13 + by, hairUnder.base, 1, 2);
  } else if (fh === 'unlock_crimson_flare') {
    // Dramatic Yuma-style tall swept twin-tone crest!
    px(ctx, 9, 2 + by, hiHair.base, 6, 9);
    px(ctx, 11, 1 + by, hiHair.light, 3, 4);
    px(ctx, 5, 6 + by, hair.base, 14, 7);
    px(ctx, 2, 9 + by, hair.base, 4, 3);
    px(ctx, 18, 9 + by, hair.base, 4, 3);
    px(ctx, 8, 5 + by, hiHair.light, 2, 6);
    px(ctx, 12, 4 + by, hiHair.base, 2, 8);
    px(ctx, 5, 12 + by, hairUnder.shadow, 14, 2);
    px(ctx, 5, 14 + by, hairUnder.shadow, 2, 3);
    px(ctx, 17, 14 + by, hairUnder.shadow, 2, 3);
    px(ctx, 11, 13 + by, hiHair.base, 2, 2);
  } else if (fh === 'kuriboh_spiky' || fh === 'messy_shag') {
    // EXACT Jaden Yuki two-tone Kuriboh hair pixel silhouette (from image_97c43d47.png!)
    // Bright sculpted upper chestnut crown with swept cowlick
    px(ctx, 11, 4 + by, hair.base, 4, 2);
    px(ctx, 8, 5 + by, hair.base, 9, 2);
    px(ctx, 6, 6 + by, hair.base, 12, 4);
    px(ctx, 4, 8 + by, hair.base, 16, 4);
    // Outward wing-flares on left & right temples
    px(ctx, 3, 10 + by, hair.base, 2, 2);
    px(ctx, 19, 9 + by, hair.base, 2, 2);
    px(ctx, 18, 11 + by, hair.base, 3, 2);
    // Warm sunlit upper-left crescent highlight
    px(ctx, 7, 6 + by, hair.light, 6, 2);
    px(ctx, 6, 8 + by, hair.light, 4, 2);
    px(ctx, 8, 6 + by, hair.highlight, 3, 1);
    px(ctx, 11, 10 + by, hair.light, 3, 1);
    // Rich dark chocolate underlayer fringe with iconic jagged teeth!
    px(ctx, 3, 12 + by, hairUnder.base, 18, 2);
    px(ctx, 4, 11 + by, hairUnder.base, 3, 2);
    px(ctx, 17, 11 + by, hairUnder.base, 3, 2);
    // Zigzag interlock between upper cap and dark underlayer (just like Jaden!)
    px(ctx, 6, 11 + by, hair.base, 1, 2);
    px(ctx, 10, 11 + by, hair.base, 2, 2);
    px(ctx, 15, 11 + by, hair.base, 1, 2);
    // Dark lower hanging sideburns & 5 sharp forehead bangs
    px(ctx, 4, 13 + by, hairUnder.shadow, 3, 3);
    px(ctx, 5, 15 + by, hairUnder.deep, 2, 2);
    px(ctx, 17, 13 + by, hairUnder.shadow, 3, 3);
    px(ctx, 17, 15 + by, hairUnder.deep, 2, 2);
    // Crisp 1px vertical strand grooves & V-bangs
    px(ctx, 7, 13 + by, INK, 1, 2);
    px(ctx, 8, 13 + by, hairUnder.base, 2, 1);
    px(ctx, 10, 13 + by, hairUnder.shadow, 1, 2);
    px(ctx, 11, 13 + by, hairUnder.base, 2, 2);
    px(ctx, 13, 13 + by, hairUnder.shadow, 1, 2);
    px(ctx, 14, 13 + by, hairUnder.base, 2, 1);
    px(ctx, 16, 13 + by, INK, 1, 2);
  } else if (fh === 'pompadour') {
    px(ctx, 6, 4 + by, hair.base, 12, 8);
    px(ctx, 8, 2 + by, hair.base, 9, 4);
    px(ctx, 9, 3 + by, hair.highlight, 6, 2);
    px(ctx, 6, 11 + by, hairUnder.shadow, 12, 2);
    px(ctx, 5, 12 + by, hairUnder.shadow, 2, 4);
    px(ctx, 17, 12 + by, hairUnder.shadow, 2, 4);
  } else if (fh === 'hime_cut') {
    px(ctx, 5, 7 + by, hair.base, 14, 6);
    px(ctx, 7, 5 + by, hair.base, 10, 3);
    px(ctx, 8, 6 + by, hair.light, 7, 2);
    px(ctx, 10, 6 + by, hair.highlight, 3, 1);
    px(ctx, 6, 12 + by, hairUnder.base, 12, 2);
    px(ctx, 5, 12 + by, hairUnder.base, 2, 6);
    px(ctx, 17, 12 + by, hairUnder.base, 2, 6);
  } else if (fh === 'visor_bangs' || fh === 'asymmetric') {
    px(ctx, 5, 7 + by, hair.base, 14, 6);
    px(ctx, 7, 5 + by, hair.base, 10, 3);
    px(ctx, 8, 6 + by, hair.light, 7, 2);
    px(ctx, 5, 11 + by, hairUnder.base, 14, 3);
    px(ctx, 6, 13 + by, hairUnder.base, 6, 3);
    px(ctx, 16, 13 + by, hairUnder.shadow, 3, 4);
  } else {
    // Classic sharp anime chibi hair dome with two-tone lower fringe & notched bangs
    px(ctx, 5, 7 + by, hair.base, 14, 6);
    px(ctx, 7, 5 + by, hair.base, 10, 3);
    px(ctx, 4, 10 + by, hair.base, 16, 3);
    px(ctx, 7, 6 + by, hair.light, 7, 2);
    px(ctx, 9, 6 + by, hair.highlight, 4, 1);
    ditherRect(ctx, 6, 8 + by, 10, 2, hair.light, 0);
    // Two-tone notched lower fringe + sideburns
    px(ctx, 4, 12 + by, hairUnder.base, 16, 2);
    px(ctx, 5, 13 + by, hairUnder.shadow, 2, 4);
    px(ctx, 17, 13 + by, hairUnder.shadow, 2, 4);
    px(ctx, 9, 13 + by, hairUnder.shadow, 1, 2);
    px(ctx, 11, 13 + by, hairUnder.base, 2, 2);
    px(ctx, 14, 13 + by, hairUnder.shadow, 1, 2);
  }

  if (a.hairHighlightPattern === 'streak') {
    px(ctx, 10, 6 + by, hiHair.light, 3, 5);
  }
}

function drawOwHeadgear(
  ctx: CanvasRenderingContext2D,
  hg: CharacterAppearance['accessories']['headgear'],
  accentColor: string,
  by: number,
  isBack = false
): void {
  if (hg === 'none') return;
  if (hg === 'headband') {
    px(ctx, 6, 6 + by, '#dc2626', 12, 2);
    if (!isBack) px(ctx, 10, 6 + by, '#e2e8f0', 4, 1);
    else px(ctx, 11, 8 + by, '#b91c1c', 2, 3);
  } else if (hg === 'brass_goggles') {
    px(ctx, 6, 6 + by, '#78350f', 12, 2);
    if (!isBack) {
      px(ctx, 7, 5 + by, '#f59e0b', 4, 3);
      px(ctx, 8, 6 + by, '#38bdf8', 2, 1);
      px(ctx, 13, 5 + by, '#f59e0b', 4, 3);
      px(ctx, 14, 6 + by, '#38bdf8', 2, 1);
    }
  } else if (hg === 'academy_cap') {
    px(ctx, 6, 2 + by, accentColor, 12, 5);
    px(ctx, 5, 6 + by, '#1e293b', 14, 2);
    if (!isBack) px(ctx, 10, 4 + by, '#facc15', 4, 1);
  } else if (hg === 'beanie') {
    px(ctx, 6, 2 + by, accentColor, 12, 5);
    px(ctx, 5, 5 + by, '#f1f5f9', 14, 2);
  } else if (hg === 'hair_ribbon') {
    px(ctx, 15, 4 + by, '#ef4444', 4, 3);
    px(ctx, 16, 5 + by, '#fca5a5', 2, 1);
  } else if (hg === 'unlock_champion_crown') {
    px(ctx, 6, 3 + by, '#facc15', 12, 2);
    px(ctx, 7, 1 + by, '#facc15', 2, 2);
    px(ctx, 11, 0 + by, '#fef08a', 2, 3);
    px(ctx, 15, 1 + by, '#facc15', 2, 2);
  }
}

/* ============================================================================
 * 2. DIALOGUE PORTRAIT (64 x 64 logical pixels)
 * ============================================================================ */
export function getDialoguePortrait(
  raw: Partial<CharacterAppearance>,
  expression?: Expression,
  anim?: { blink?: boolean; mouthOpen?: boolean }
): HTMLCanvasElement {
  const a = normalizeAppearance(raw);
  const expr = expression ?? a.defaultExpression ?? 'neutral';
  const blink = Boolean(anim?.blink);
  const mouthOpen = Boolean(anim?.mouthOpen);
  const key = getKey('pt_v7', a, `${expr}:${blink ? 1 : 0}:${mouthOpen ? 1 : 0}`);
  const hit = cacheGet(key);
  if (hit) return hit;

  const portrait = renderJssPortrait(a, expr, blink, mouthOpen);
  cacheSet(key, portrait);
  return portrait;
}

export function getTachieSprite(
  raw: Partial<CharacterAppearance>,
  expression?: Expression,
  anim?: { blink?: boolean; mouthOpen?: boolean }
): HTMLCanvasElement {
  const a = normalizeAppearance(raw);
  const expr = expression ?? a.defaultExpression ?? 'neutral';
  const blink = Boolean(anim?.blink);
  const mouthOpen = Boolean(anim?.mouthOpen);
  const key = getKey('tachie_v1', a, `${expr}:${blink ? 1 : 0}:${mouthOpen ? 1 : 0}`);
  const hit = cacheGet(key);
  if (hit) return hit;

  const tachie = renderJssTachie(a, expr, blink, mouthOpen);
  cacheSet(key, tachie);
  return tachie;

  const { canvas, ctx } = createPixelCanvas(64, 64);
  const INK = '#000000';
  const skin = makeRamp(a.skinTone, true);
  const hair = makeRamp(a.hairColor, false);
  const hiHair = makeRamp(a.hairHighlightColor, false);
  // Rich two-tone underlayer shadow matching the Yu-Gi-Oh! JSS sprite reference
  const hairUnder =
    a.hairHighlightPattern === 'underlayer'
      ? hiHair
      : makeRamp(mixHex(a.hairColor, '#140818', 0.54), false);
  const hairTip = a.hairHighlightPattern === 'tips' ? hiHair : hair;
  const top = makeRamp(a.topColor, false);
  const shirt = makeRamp(a.shirtColor, false);

  // Clean GBA/GBC ordered-dither radial portrait backdrop
  const bgHi = mixHex(a.topColor, '#e8eef8', 0.25);
  const bgMid = mixHex(a.topColor, '#182848', 0.58);
  const bgDeep = mixHex(a.topColor, '#0b1224', 0.84);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const dist = Math.hypot(x - 32, y - 28);
      const check = ((x + y) & 1) === 0;
      let col = bgDeep;
      if (dist < 19 || (dist < 24 && check)) col = bgHi;
      else if (dist < 32 || (dist < 37 && check)) col = bgMid;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Subtle crisp 1px horizontal GBA scan-rule tint every 8px
  for (let y = 7; y < 64; y += 8) {
    px(ctx, 0, y, 'rgba(0,0,0,0.09)', 64, 1);
  }

  const { canvas: bust, ctx: bctx } = createPixelCanvas(64, 64);

  // Back hair layer + JSS curved radiating flame spikes behind bust
  drawPortraitBackHair(bctx, a.backHair, hair, hairTip);
  if (
    a.frontHair === 'wild_layered' ||
    a.frontHair === 'unlock_pharaoh_spikes' ||
    a.frontHair === 'unlock_crimson_flare' ||
    a.frontHair === 'duelist_crest'
  ) {
    drawCurvedHairSpike(bctx, 27, 18, 22, 6, 28, 1, 3.6, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(bctx, 37, 18, 41, 6, 46, 1, 3.6, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(bctx, 22, 20, 13, 10, 8, 5, 3.3, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(bctx, 42, 20, 51, 10, 56, 5, 3.3, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(bctx, 18, 25, 8, 19, 3, 15, 2.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(bctx, 46, 25, 56, 19, 61, 15, 2.9, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(bctx, 18, 31, 8, 29, 3, 27, 2.5, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(bctx, 46, 31, 56, 29, 61, 27, 2.5, INK, hairUnder.deep, hairUnder.base, hair.base);
  } else if (a.frontHair === 'kuriboh_spiky' || a.frontHair === 'messy_shag') {
    drawCurvedHairSpike(bctx, 24, 17, 15, 7, 10, 5, 3.8, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(bctx, 38, 16, 46, 6, 53, 4, 3.9, INK, hair.deep, hair.base, hair.highlight);
    drawCurvedHairSpike(bctx, 18, 25, 8, 21, 5, 19, 3.2, INK, hairUnder.deep, hairUnder.base, hair.base);
    drawCurvedHairSpike(bctx, 46, 25, 56, 21, 59, 19, 3.2, INK, hairUnder.deep, hairUnder.base, hair.base);
  }

  // Compact crisp shoulders & open Academy jacket with metallic collar studs
  const shW = a.build === 'athletic' ? 23 : a.build === 'slim' ? 19 : 21;
  fillEllipse(bctx, 32, 60, shW, 13, top.base);
  px(bctx, 32 - shW + 2, 54, top.shadow, shW * 2 - 4, 10);
  px(bctx, 32 - shW + 4, 50, top.base, shW * 2 - 8, 14);
  // Crisp sunlit shoulder top rim + metallic silver JSS studs
  px(bctx, 14, 50, top.light, 7, 2);
  px(bctx, 43, 50, top.light, 7, 2);
  px(bctx, 21, 53, '#ffffff', 2, 2);
  px(bctx, 41, 53, '#ffffff', 2, 2);
  // Dark outer sleeve crease lines separating arms from chest
  px(bctx, 16, 55, INK, 1, 9);
  px(bctx, 47, 55, INK, 1, 9);

  if (a.topStyle === 'capelet_blazer' || a.topStyle === 'unlock_sacred_mantle') {
    px(bctx, 10, 51, top.base, 44, 9);
    px(bctx, 10, 59, a.topTrimColor, 44, 2);
    px(bctx, 10, 61, INK, 44, 1);
  }
  if (a.topStyle === 'hoodie') {
    fillEllipse(bctx, 32, 49, 13, 5, top.light);
    px(bctx, 29, 51, a.topTrimColor, 2, 13);
    px(bctx, 33, 51, a.topTrimColor, 2, 13);
  } else if (a.topStyle === 'turtleneck') {
    px(bctx, 24, 44, top.base, 16, 10);
    px(bctx, 24, 44, top.light, 16, 2);
  } else {
    // Open jacket inner shirt strip with crisp 1px #000000 seam lines (exact Jaden/Yusei style!)
    px(bctx, 26, 48, shirt.base, 12, 16);
    px(bctx, 26, 48, shirt.shadow, 2, 16);
    px(bctx, 26, 48, shirt.deep, 12, 2);
    // Crisp black ink inner lapel dividers + bright trim stripe
    px(bctx, 25, 48, INK, 1, 16);
    px(bctx, 38, 48, INK, 1, 16);
    px(bctx, 22, 48, a.topTrimColor, 3, 16);
    px(bctx, 39, 48, a.topTrimColor, 3, 16);
    px(bctx, 21, 51, INK, 1, 13);
    px(bctx, 42, 51, INK, 1, 13);
    // Flared popped anime collar wings under the jaw!
    drawPixelSpike(bctx, 18, 49, 24, 43, 25, 50, top.base);
    drawPixelSpike(bctx, 19, 48, 24, 43, 24, 46, top.light);
    drawPixelSpike(bctx, 46, 49, 40, 43, 39, 50, top.base);
    drawPixelSpike(bctx, 45, 48, 40, 43, 40, 46, top.light);
    // Crisp pocket/button trim pips
    px(bctx, 18, 57, a.topTrimColor, 2, 2);
    px(bctx, 44, 57, a.topTrimColor, 2, 2);
  }

  // Clean tapered neck with soft chin cast shadow
  px(bctx, 27, 42, skin.base, 10, 7);
  px(bctx, 27, 42, skin.shadow, 10, 3);
  px(bctx, 26, 43, INK, 1, 6);
  px(bctx, 37, 43, INK, 1, 6);

  // Neck accessories
  const nk = a.accessories.neck;
  if (nk === 'gold_pendant') {
    px(bctx, 28, 48, '#eab308', 1, 6);
    px(bctx, 35, 48, '#eab308', 1, 6);
    px(bctx, 29, 54, '#facc15', 6, 2);
    px(bctx, 30, 56, '#eab308', 4, 2);
    px(bctx, 31, 58, '#ca8a04', 2, 2);
    px(bctx, 31, 55, '#fef08a', 2, 1);
  } else if (nk === 'red_scarf') {
    px(bctx, 20, 44, '#dc2626', 24, 6);
    px(bctx, 21, 45, '#ef4444', 22, 2);
    px(bctx, 35, 49, '#b91c1c', 7, 13);
    px(bctx, 37, 50, '#ef4444', 3, 10);
  } else if (nk === 'academy_tie') {
    px(bctx, 30, 48, a.topTrimColor, 4, 3);
    px(bctx, 31, 51, a.topTrimColor, 2, 11);
  } else if (nk === 'choker') {
    px(bctx, 26, 44, '#111827', 12, 3);
    px(bctx, 31, 45, '#e8b931', 2, 1);
  } else if (nk === 'unlock_kaiser_scarf') {
    px(bctx, 16, 43, '#f8fafc', 32, 7);
    px(bctx, 18, 46, '#2563eb', 28, 2);
    px(bctx, 18, 48, '#e8b931', 28, 1);
  }

  // Ears + Ear accessories
  px(bctx, 16, 29, skin.base, 3, 6);
  px(bctx, 17, 30, skin.shadow, 2, 4);
  px(bctx, 45, 29, skin.base, 3, 6);
  px(bctx, 45, 30, skin.shadow, 2, 4);
  if (a.accessories.ear === 'gold_studs') {
    px(bctx, 16, 34, '#facc15', 2, 2);
    px(bctx, 46, 34, '#facc15', 2, 2);
  } else if (a.accessories.ear === 'silver_hoops') {
    px(bctx, 15, 34, '#e2e8f0', 2, 4);
    px(bctx, 47, 34, '#e2e8f0', 2, 4);
  }

  // Face shape (10 distinct pixel-art contours!)
  const rx =
    a.faceShape === 'narrow' || a.faceShape === 'delicate_v'
      ? 12
      : a.faceShape === 'soft_round' || a.faceShape === 'broad_hero'
        ? 15
        : a.faceShape === 'diamond'
          ? 14
          : 14;
  const ry =
    a.faceShape === 'youthful'
      ? 13
      : a.faceShape === 'sharp_rival' || a.faceShape === 'narrow'
        ? 16
        : a.faceShape === 'delicate_v'
          ? 15
          : 15;
  fillEllipse(bctx, 32, 28, rx, ry, skin.base);
  if (a.faceShape === 'strong_jaw') {
    px(bctx, 20, 32, skin.base, 24, 9);
    px(bctx, 22, 40, skin.shadow, 20, 2);
  } else if (a.faceShape === 'broad_hero') {
    px(bctx, 19, 30, skin.base, 26, 11);
    px(bctx, 21, 40, skin.shadow, 22, 2);
    px(bctx, 28, 42, skin.base, 8, 1);
  } else if (a.faceShape === 'sharp_rival') {
    px(bctx, 29, 41, skin.base, 6, 3);
    px(bctx, 30, 43, skin.shadow, 4, 1);
  } else if (a.faceShape === 'heart_shaped') {
    fillEllipse(bctx, 32, 24, 15, 10, skin.base);
    px(bctx, 28, 41, skin.base, 8, 2);
    px(bctx, 30, 43, skin.shadow, 4, 1);
  } else if (a.faceShape === 'diamond') {
    px(bctx, 17, 27, skin.base, 30, 6);
    px(bctx, 17, 32, skin.shadow, 2, 2);
    px(bctx, 45, 32, skin.shadow, 2, 2);
    px(bctx, 29, 41, skin.base, 6, 2);
  } else if (a.faceShape === 'delicate_v') {
    px(bctx, 28, 40, skin.base, 8, 2);
    px(bctx, 30, 42, skin.base, 4, 2);
    px(bctx, 31, 43, skin.shadow, 2, 1);
  }
  // Smooth curved anime chin & cheek cel-shading (zero square cheek blotches!)
  px(bctx, 25, 25, skin.light, 4, 2);
  px(bctx, 35, 25, skin.light, 4, 2);
  px(bctx, 32 - rx, 28, skin.shadow, 2, 7);
  px(bctx, 32 + rx - 2, 28, skin.shadow, 2, 7);
  px(bctx, 20, 36, skin.shadow, 2, 2);
  px(bctx, 42, 36, skin.shadow, 2, 2);
  px(bctx, 22, 39, skin.shadow, 3, 2);
  px(bctx, 39, 39, skin.shadow, 3, 2);
  px(bctx, 25, 41, skin.shadow, 14, 1);
  px(bctx, 28, 42, skin.shadow, 8, 1);
  // Crisp #000000 jawline outline separating face cleanly from neck & collar
  px(bctx, 26, 43, INK, 12, 1);
  px(bctx, 22, 42, INK, 4, 1);
  px(bctx, 38, 42, INK, 4, 1);
  px(bctx, 19, 23, skin.shadow, 26, 2);

  // Nose
  px(bctx, 32, 32, skin.shadow, 1, 2);
  px(bctx, 31, 33, skin.deep, 1, 1);

  // Face Details & Markings (12 starting + 2 unlock)
  drawPortraitFaceDetail(bctx, a.faceDetail, skin, expr === 'happy');

  // 12 Distinct Eye Styles
  drawPortraitEyes(bctx, a.eyeStyle, a.eyeColor, expr, a.gender === 'female');

  // 10 Distinct Eyebrow Styles
  drawPortraitBrows(bctx, a.eyebrowStyle, hair.deep, expr);

  // 6 Expressions Mouth
  if (expr === 'happy') {
    px(bctx, 27, 36, '#3a1a1d', 10, 1);
    px(bctx, 28, 37, '#e87a82', 8, 2);
    px(bctx, 28, 37, '#ffffff', 8, 1);
    px(bctx, 30, 39, '#3a1a1d', 4, 1);
  } else if (expr === 'surprised') {
    px(bctx, 30, 36, '#3a1a1d', 4, 4);
    px(bctx, 31, 37, '#d4636e', 2, 2);
  } else if (expr === 'determined') {
    px(bctx, 28, 37, '#3a1a1d', 7, 1);
    px(bctx, 34, 36, '#3a1a1d', 2, 1);
  } else if (expr === 'smug') {
    px(bctx, 29, 37, '#3a1a1d', 6, 1);
    px(bctx, 34, 36, '#3a1a1d', 3, 1);
    px(bctx, 36, 35, '#3a1a1d', 1, 1);
  } else if (expr === 'annoyed') {
    px(bctx, 29, 38, '#3a1a1d', 6, 1);
    px(bctx, 28, 39, '#3a1a1d', 1, 1);
  } else {
    px(bctx, 29, 37, '#4a2520', 6, 1);
    px(bctx, 35, 36, '#4a2520', 1, 1);
  }

  // Eyewear
  drawPortraitEyewear(bctx, a.accessories.eyewear);

  // Front Hair (14 starting + 2 unlock + highlight patterns)
  drawPortraitFrontHair(bctx, a, hair, hairUnder, hiHair);

  // Hair pin / ear wing accessories
  if (a.accessories.ear === 'wing_clip') {
    px(bctx, 41, 19, '#f8fafc', 5, 3);
    px(bctx, 43, 18, '#e2e8f0', 4, 2);
  } else if (a.accessories.ear === 'star_pin') {
    px(bctx, 42, 18, '#facc15', 4, 4);
    px(bctx, 43, 19, '#fef08a', 2, 2);
  }

  // Headgear
  drawPortraitHeadgear(bctx, a.accessories.headgear, a.topColor);

  // Sleek diagonal Duel Disk blade peeking at bottom-right (no chunky square block!)
  if (
    a.accessories.wrist === 'academy_disk' ||
    a.accessories.wrist === 'chaos_disk' ||
    a.accessories.wrist === 'cyber_disk' ||
    a.accessories.wrist === 'unlock_gold_disk'
  ) {
    const d = getDiskColors(a.accessories.wrist, a.diskAccentColor);
    for (let i = 0; i < 11; i++) {
      px(bctx, 51 + Math.floor(i * 0.4), 53 + i, INK, 1, 1);
      px(bctx, 52 + Math.floor(i * 0.4), 53 + i, d.body, 11, 1);
      if (i === 3 || i === 7) px(bctx, 54 + Math.floor(i * 0.4), 53 + i, d.core, 4, 1);
    }
    px(bctx, 51, 52, INK, 12, 1);
    px(bctx, 52, 53, d.rim, 10, 1);
  }

  // Crisp pure #000000 handheld ink outline matching the protagonist sprite sheet!
  const outlined = applyPixelOutline(bust, '#000000', false);
  ctx.drawImage(outlined, 0, 0);

  cacheSet(key, canvas);
  return canvas;
}

function drawPortraitBackHair(
  ctx: CanvasRenderingContext2D,
  back: CharacterAppearance['backHair'],
  hair: ColorRamp,
  tip: ColorRamp
): void {
  if (back === 'long_straight' || back === 'shoulder_waves') {
    const yEnd = back === 'long_straight' ? 64 : 56;
    fillEllipse(ctx, 32, 34, 20, 20, hair.shadow);
    px(ctx, 12, 30, hair.shadow, 40, yEnd - 30);
    px(ctx, 15, 28, hair.base, 34, yEnd - 32);
    px(ctx, 13, yEnd - 8, tip.deep, 38, 8);
  } else if (back === 'bob') {
    fillEllipse(ctx, 15, 36, 7, 11, hair.shadow);
    fillEllipse(ctx, 49, 36, 7, 11, hair.shadow);
    fillEllipse(ctx, 16, 35, 5, 9, hair.base);
    fillEllipse(ctx, 48, 35, 5, 9, hair.base);
  } else if (back === 'high_ponytail') {
    fillEllipse(ctx, 32, 6, 12, 6, hair.shadow);
    fillEllipse(ctx, 46, 22, 8, 16, hair.shadow);
    fillEllipse(ctx, 45, 20, 6, 12, hair.base);
    px(ctx, 44, 32, tip.deep, 7, 10);
  } else if (back === 'twin_tails') {
    fillEllipse(ctx, 9, 30, 6, 16, hair.shadow);
    fillEllipse(ctx, 55, 30, 6, 16, hair.shadow);
    px(ctx, 6, 20, hair.base, 6, 20);
    px(ctx, 52, 20, hair.base, 6, 20);
    px(ctx, 5, 38, tip.deep, 7, 10);
    px(ctx, 52, 38, tip.deep, 7, 10);
  } else if (back === 'twin_curls') {
    for (let y = 18; y < 52; y += 8) {
      fillEllipse(ctx, 11, y, 6, 5, hair.base);
      fillEllipse(ctx, 53, y, 6, 5, hair.base);
      px(ctx, 9, y - 2, hair.light, 3, 2);
      px(ctx, 51, y - 2, hair.light, 3, 2);
    }
  } else if (back === 'low_braid') {
    for (let y = 38; y < 60; y += 5) {
      fillEllipse(ctx, 44, y, 4, 3, y > 50 ? tip.shadow : hair.base);
      px(ctx, 43, y - 1, hair.light, 2, 1);
    }
  } else if (back === 'spiky_mane') {
    for (let i = 0; i < 4; i++) {
      px(ctx, 6, 18 + i * 7, i === 3 ? tip.base : hair.shadow, 10, 5);
      px(ctx, 48, 18 + i * 7, i === 3 ? tip.base : hair.shadow, 10, 5);
    }
  } else if (back === 'layered_short') {
    px(ctx, 10, 22, hair.shadow, 7, 13);
    px(ctx, 47, 22, hair.shadow, 7, 13);
  }
}

function drawPortraitFaceDetail(
  ctx: CanvasRenderingContext2D,
  detail: CharacterAppearance['faceDetail'],
  skin: ColorRamp,
  happyBlush: boolean
): void {
  if (detail === 'blush' || happyBlush) {
    const blush = mixHex(skin.base, '#e8617c', 0.4);
    px(ctx, 20, 33, blush, 4, 2);
    px(ctx, 40, 33, blush, 4, 2);
  }
  if (detail === 'freckles') {
    const fc = mixHex(skin.shadow, '#7c3f1c', 0.45);
    px(ctx, 21, 33, fc, 1, 1);
    px(ctx, 23, 34, fc, 1, 1);
    px(ctx, 25, 33, fc, 1, 1);
    px(ctx, 39, 33, fc, 1, 1);
    px(ctx, 41, 34, fc, 1, 1);
    px(ctx, 43, 33, fc, 1, 1);
  } else if (detail === 'nose_bandage') {
    px(ctx, 28, 30, '#f8fafc', 8, 3);
    px(ctx, 30, 31, '#e2e8f0', 4, 1);
  } else if (detail === 'cheek_scar') {
    px(ctx, 21, 33, '#a84a4a', 4, 1);
    px(ctx, 22, 32, '#a84a4a', 1, 3);
  } else if (detail === 'eye_scar') {
    px(ctx, 40, 22, '#9e3e3e', 1, 13);
    px(ctx, 41, 24, '#c96f6f', 1, 9);
  } else if (detail === 'beauty_mark') {
    px(ctx, 41, 33, '#2d1c19', 1, 1);
  } else if (detail === 'tribal_mark') {
    px(ctx, 19, 32, '#dc2626', 5, 1);
    px(ctx, 20, 34, '#dc2626', 4, 1);
    px(ctx, 40, 32, '#dc2626', 5, 1);
    px(ctx, 40, 34, '#dc2626', 4, 1);
  } else if (detail === 'lightning_mark') {
    px(ctx, 40, 32, '#facc15', 3, 1);
    px(ctx, 41, 33, '#eab308', 2, 1);
    px(ctx, 40, 34, '#facc15', 3, 1);
  } else if (detail === 'under_eye') {
    px(ctx, 21, 32, skin.shadow, 5, 1);
    px(ctx, 38, 32, skin.shadow, 5, 1);
  } else if (detail === 'stubble') {
    ditherRect(ctx, 24, 38, 16, 4, mixHex(skin.shadow, '#1f2937', 0.4));
  } else if (detail === 'forehead_gem') {
    px(bctxSafe(ctx), 31, 21, '#10b981', 2, 3);
    px(ctx, 31, 21, '#a7f3d0', 1, 1);
  } else if (detail === 'unlock_cyber_visor_mark') {
    px(ctx, 19, 33, '#38bdf8', 5, 1);
    px(ctx, 23, 33, '#bae6fd', 1, 3);
    px(ctx, 40, 33, '#38bdf8', 5, 1);
    px(ctx, 40, 33, '#bae6fd', 1, 3);
  } else if (detail === 'unlock_shadow_crest') {
    px(ctx, 20, 32, '#7c3aed', 3, 3);
    px(ctx, 21, 33, '#e9d5ff', 1, 1);
    px(ctx, 41, 32, '#7c3aed', 3, 3);
    px(ctx, 42, 33, '#e9d5ff', 1, 1);
  }
}

function bctxSafe(ctx: CanvasRenderingContext2D) {
  return ctx;
}

function drawPortraitEyes(
  ctx: CanvasRenderingContext2D,
  style: CharacterAppearance['eyeStyle'],
  color: string,
  expr: Expression,
  femaleLash: boolean
): void {
  const drawOne = (ex: number, ey: number, isRight: boolean) => {
    if (expr === 'happy') {
      px(ctx, ex, ey + 2, '#141622', 6, 1);
      px(ctx, ex + 1, ey + 1, '#141622', 4, 1);
      return;
    }

    const baseH =
      style === 'narrow' || style === 'half_lid'
        ? 4
        : style === 'wide' || style === 'round'
          ? 6
          : 5;
    const h = expr === 'surprised' ? 6 : expr === 'annoyed' ? 4 : baseH;
    const topY = style === 'half_lid' || expr === 'annoyed' ? ey + 1 : ey;

    // Upper lash contour
    const lashThick = style === 'fierce' ? 2 : 1;
    px(ctx, ex - 1, topY, '#10121c', 8, lashThick);
    if (femaleLash || style === 'cat_eye' || style === 'almond') {
      px(ctx, isRight ? ex + 6 : ex - 1, topY - 1, '#10121c', 1, 2);
    }
    if (style === 'rival' || style === 'slant') {
      px(ctx, isRight ? ex : ex + 5, topY + 1, '#10121c', 2, 1);
    }

    // Sclera
    px(ctx, ex, topY + lashThick, '#f8fafc', 6, Math.max(2, h - lashThick));
    px(ctx, ex, topY + lashThick, '#cbd5e1', 6, 1);

    // Iris width varies by style
    const iw = style === 'stoic' ? 2 : style === 'wide' || style === 'round' ? 4 : 3;
    const ix = isRight ? ex + 1 : ex + (6 - iw - 1);
    px(ctx, ix, topY + lashThick, color, iw, Math.max(2, h - lashThick));
    px(ctx, ix, topY + h - 1, mixHex(color, '#ffffff', 0.38), iw, 1);

    // Pupil
    px(ctx, ix + (iw >= 3 ? 1 : 0), topY + lashThick + 1, '#0c0d14', Math.min(2, iw), Math.max(1, h - 3));
    // Specular shine
    px(ctx, ix, topY + lashThick, '#ffffff', 1, 1);
    if (style === 'wide' || style === 'hero') {
      px(ctx, ix + iw - 1, topY + h - 1, '#ffffff', 1, 1);
    }
    if (style === 'curved') {
      px(ctx, ex + 1, topY + h, '#334155', 4, 1);
    }
  };

  drawOne(21, 26, false);
  drawOne(37, 26, true);
}

function drawPortraitBrows(
  ctx: CanvasRenderingContext2D,
  style: CharacterAppearance['eyebrowStyle'],
  col: string,
  expr: Expression
): void {
  const thick = style === 'bold' ? 2 : 1;
  const y = expr === 'surprised' ? 21 : 23;

  if (expr === 'determined' || expr === 'annoyed' || style === 'sharp' || style === 'furrowed') {
    px(ctx, 20, y, col, 4, thick);
    px(ctx, 24, y + 1, col, 3, thick);
    px(ctx, 40, y, col, 4, thick);
    px(ctx, 37, y + 1, col, 3, thick);
  } else if (style === 'confident' || expr === 'smug') {
    px(ctx, 21, y + 1, col, 5, thick);
    px(ctx, 38, y - 1, col, 5, thick);
  } else if (style === 'gentle') {
    px(ctx, 20, y + 1, col, 3, 1);
    px(ctx, 23, y, col, 3, 1);
    px(ctx, 38, y, col, 3, 1);
    px(ctx, 41, y + 1, col, 3, 1);
  } else if (style === 'arched' || style === 'rounded') {
    px(ctx, 20, y + 1, col, 2, 1);
    px(ctx, 22, y, col, 3, 1);
    px(ctx, 39, y, col, 3, 1);
    px(ctx, 42, y + 1, col, 2, 1);
  } else if (style === 'notched') {
    px(ctx, 20, y, col, 3, 2);
    px(ctx, 24, y, col, 2, 2);
    px(ctx, 38, y, col, 6, 2);
  } else {
    const w = style === 'trim' ? 4 : 5;
    px(ctx, 21, y, col, w, thick);
    px(ctx, 38, y, col, w, thick);
  }
}

function drawPortraitEyewear(
  ctx: CanvasRenderingContext2D,
  ew: CharacterAppearance['accessories']['eyewear']
): void {
  if (ew === 'none') return;
  if (ew === 'shades') {
    px(ctx, 18, 25, '#0f172a', 12, 7);
    px(ctx, 34, 25, '#0f172a', 12, 7);
    px(ctx, 30, 26, '#334155', 4, 2);
    px(ctx, 20, 26, 'rgba(255,255,255,0.4)', 4, 1);
    px(ctx, 36, 26, 'rgba(255,255,255,0.4)', 4, 1);
    return;
  }
  if (ew === 'sport_visor') {
    px(ctx, 17, 25, 'rgba(56,189,248,0.58)', 30, 6);
    px(ctx, 17, 24, '#0284c7', 30, 1);
    px(ctx, 19, 26, 'rgba(255,255,255,0.55)', 10, 1);
    return;
  }
  if (ew === 'unlock_ancient_monocle') {
    px(ctx, 35, 24, '#eab308', 10, 1);
    px(ctx, 35, 32, '#eab308', 10, 1);
    px(ctx, 35, 24, '#eab308', 1, 9);
    px(ctx, 44, 24, '#eab308', 1, 9);
    px(ctx, 45, 30, '#facc15', 1, 14);
    px(ctx, 36, 25, 'rgba(254,240,138,0.28)', 8, 7);
    return;
  }
  const frame = '#293548';
  px(ctx, 19, 25, frame, 10, 1);
  px(ctx, 35, 25, frame, 10, 1);
  px(ctx, 29, 27, '#475569', 6, 1);
  if (ew !== 'half_rim') {
    px(ctx, 19, 31, frame, 10, 1);
    px(ctx, 35, 31, frame, 10, 1);
    px(ctx, 19, 25, frame, 1, 7);
    px(ctx, 28, 25, frame, 1, 7);
    px(ctx, 35, 25, frame, 1, 7);
    px(ctx, 44, 25, frame, 1, 7);
  }
  px(ctx, 20, 26, 'rgba(255,255,255,0.45)', 2, 1);
  px(ctx, 36, 26, 'rgba(255,255,255,0.45)', 2, 1);
}

/** Integer scanline filled pixel triangle for razor-sharp tapered anime hair spikes & bangs */
function drawPixelSpike(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string
): void {
  const pts: [number, number][] = [
    [Math.round(x0), Math.round(y0)],
    [Math.round(x1), Math.round(y1)],
    [Math.round(x2), Math.round(y2)],
  ];
  pts.sort((a, b) => a[1] - b[1]);
  const [ax, ay] = pts[0];
  const [bx, by] = pts[1];
  const [cx, cy] = pts[2];
  if (ay === cy) return;
  ctx.fillStyle = color;
  const interp = (y: number, p1x: number, p1y: number, p2x: number, p2y: number) =>
    p1y === p2y ? p1x : p1x + ((p2x - p1x) * (y - p1y)) / (p2y - p1y);
  for (let y = ay; y <= cy; y++) {
    const sx1 = interp(y, ax, ay, cx, cy);
    const sx2 = y < by ? interp(y, ax, ay, bx, by) : interp(y, bx, by, cx, cy);
    const lx = Math.floor(Math.min(sx1, sx2));
    const rx = Math.ceil(Math.max(sx1, sx2));
    ctx.fillRect(lx, y, Math.max(1, rx - lx + 1), 1);
  }
}

/** Tapered anime hair spike with a crisp 1px #000000 ink edge on its left/bottom silhouette */
function drawInkedBang(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  topY: number,
  tipX: number,
  tipY: number,
  fill: string,
  shade: string
): void {
  drawPixelSpike(ctx, leftX - 1, topY, rightX + 1, topY, tipX, tipY + 1, '#000000');
  drawPixelSpike(ctx, leftX, topY, rightX, topY, tipX, tipY, fill);
  // Subtle right-side strand shadow for crisp anime depth
  const midX = Math.round((leftX + rightX) / 2);
  drawPixelSpike(ctx, midX, topY, rightX, topY, tipX, tipY, shade);
}

function drawPortraitFrontHair(
  ctx: CanvasRenderingContext2D,
  a: CharacterAppearance,
  hair: ColorRamp,
  hairUnder: ColorRamp,
  hiHair: ColorRamp
): void {
  const fh = a.frontHair;
  const tipCol = a.hairHighlightPattern === 'tips' ? hiHair.base : hairUnder.base;

  // Sculpted dome crown base (no floating rectangle highlight bar!)
  fillEllipse(ctx, 32, 16, 17, 9, hair.base);

  // Curved diagonal glossy anime hair crown sheen with 1px staggered steps
  for (let i = 0; i < 16; i++) {
    const hx = 20 + i;
    const hy = 11 + Math.round(Math.sin((i / 15) * Math.PI) * -2);
    px(ctx, hx, hy, hair.light, 1, 2);
    if (i >= 3 && i <= 9) px(ctx, hx, hy, hair.highlight, 1, 1);
  }
  ditherRect(ctx, 19, 13, 18, 2, hair.light, 0);

  if (fh === 'kuriboh_spiky' || fh === 'messy_shag') {
    // EXACT Jaden Yuki two-tone Kuriboh hair bust (matching image_97c43d47.png!)
    // Swept top-right cowlick & wide winged temple flares
    drawPixelSpike(ctx, 26, 9, 38, 9, 41, 3, hair.base);
    drawPixelSpike(ctx, 28, 9, 35, 9, 38, 4, hair.light);
    drawPixelSpike(ctx, 18, 12, 15, 22, 6, 19, hair.base);
    drawPixelSpike(ctx, 17, 13, 16, 17, 8, 18, hair.light);
    drawPixelSpike(ctx, 46, 12, 49, 22, 58, 18, hair.base);
    drawPixelSpike(ctx, 47, 13, 48, 17, 56, 17, hair.light);

    // Rich dark chocolate lower two-tone hair layer framing the temples
    drawPixelSpike(ctx, 14, 18, 19, 25, 8, 28, hairUnder.base);
    drawPixelSpike(ctx, 50, 18, 45, 25, 56, 28, hairUnder.base);
    // Tapered diagonal sideburns hugging cheeks (never boxy headphones!)
    drawInkedBang(ctx, 12, 19, 19, 16, 38, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 52, 19, 48, 38, hairUnder.base, hairUnder.shadow);

    // Zigzag interlock band between warm upper cap and dark underlayer
    px(ctx, 16, 19, hairUnder.base, 32, 3);
    drawPixelSpike(ctx, 20, 17, 25, 17, 22, 22, hair.base);
    drawPixelSpike(ctx, 29, 17, 36, 17, 32, 23, hair.base);
    drawPixelSpike(ctx, 40, 17, 45, 17, 43, 22, hair.base);

    // 5 razor-sharp inked V-bangs across forehead
    drawInkedBang(ctx, 17, 22, 20, 19, 28, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 22, 28, 20, 26, 26, tipCol, hairUnder.shadow);
    drawInkedBang(ctx, 28, 36, 19, 32, 29, hairUnder.base, hairUnder.deep);
    drawInkedBang(ctx, 36, 42, 20, 38, 26, tipCol, hairUnder.shadow);
    drawInkedBang(ctx, 42, 47, 20, 45, 28, hairUnder.base, hairUnder.shadow);
  } else if (fh === 'wild_layered' || fh === 'unlock_crimson_flare' || fh === 'unlock_pharaoh_spikes') {
    // EXACT Yugi / Yusei / Yuma dramatic tapered star-spikes (NO boxy top stubs!)
    const isPharaoh = fh === 'unlock_pharaoh_spikes';
    const isCrimson = fh === 'unlock_crimson_flare';
    const spikeCol = isPharaoh ? '#b81868' : isCrimson ? hiHair.base : hair.base;
    const ridgeCol = isPharaoh ? '#f8d840' : isCrimson ? hiHair.light : hiHair.light;

    // Tall tapered central & sweeping diagonal outer star spikes
    drawPixelSpike(ctx, 25, 12, 39, 12, 32, 1, spikeCol);
    drawPixelSpike(ctx, 27, 12, 37, 12, 32, 3, isCrimson ? hiHair.light : hair.base);
    // Upper left/right winged spikes (like Yusei's iconic swept flares!)
    drawPixelSpike(ctx, 17, 17, 24, 10, 6, 4, spikeCol);
    drawPixelSpike(ctx, 18, 16, 23, 12, 10, 7, hair.base);
    drawPixelSpike(ctx, 47, 17, 40, 10, 58, 4, spikeCol);
    drawPixelSpike(ctx, 46, 16, 41, 12, 54, 7, hair.base);
    // Mid outward cheek flares
    drawPixelSpike(ctx, 15, 23, 19, 15, 4, 17, hair.base);
    drawPixelSpike(ctx, 49, 23, 45, 15, 60, 17, hair.base);

    // Bold lightning highlight ridges (like Yusei's gold streaks / Yuma's magenta crest!)
    if (isPharaoh || isCrimson || a.hairHighlightPattern !== 'none') {
      drawPixelSpike(ctx, 14, 14, 18, 16, 9, 8, ridgeCol);
      drawPixelSpike(ctx, 50, 14, 46, 16, 55, 8, ridgeCol);
      drawPixelSpike(ctx, 22, 19, 26, 19, 21, 13, ridgeCol);
      drawPixelSpike(ctx, 42, 19, 38, 19, 43, 13, ridgeCol);
    }
    if (isCrimson) {
      drawPixelSpike(ctx, 28, 15, 36, 15, 32, 2, hiHair.base);
      drawPixelSpike(ctx, 30, 14, 34, 14, 32, 4, hiHair.light);
    }

    // Tapered diagonal cheek-framing sideburns
    drawInkedBang(ctx, 12, 19, 19, 16, 37, hairUnder.base, hairUnder.deep);
    drawInkedBang(ctx, 45, 52, 19, 48, 37, hairUnder.base, hairUnder.deep);

    // 5 sharp inked V-bangs tapering cleanly over the brow
    drawInkedBang(ctx, 17, 23, 19, 19, 27, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 22, 28, 18, 25, 25, tipCol, hairUnder.shadow);
    drawInkedBang(ctx, 28, 36, 18, 32, 29, hairUnder.base, hairUnder.deep);
    drawInkedBang(ctx, 36, 42, 18, 39, 25, tipCol, hairUnder.shadow);
    drawInkedBang(ctx, 41, 47, 19, 45, 27, hairUnder.base, hairUnder.shadow);
  } else if (fh === 'pompadour') {
    fillEllipse(ctx, 32, 10, 15, 8, hair.base);
    drawPixelSpike(ctx, 18, 11, 32, 5, 48, 8, hair.base);
    px(ctx, 21, 7, hair.light, 20, 2);
    px(ctx, 24, 6, hair.highlight, 11, 1);
    drawInkedBang(ctx, 14, 19, 17, 16, 31, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 50, 17, 48, 31, hairUnder.base, hairUnder.shadow);
  } else if (fh === 'hime_cut') {
    drawInkedBang(ctx, 12, 19, 18, 15, 42, hair.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 52, 18, 49, 42, hair.base, hairUnder.shadow);
    px(ctx, 17, 17, hair.base, 30, 5);
    px(ctx, 17, 21, tipCol, 30, 2);
    px(ctx, 17, 23, '#000000', 30, 1);
    // Subtle vertical strand ticks on straight bangs
    for (let sx = 22; sx <= 42; sx += 5) {
      px(ctx, sx, 20, hair.shadow, 1, 3);
    }
  } else if (fh === 'visor_bangs') {
    drawInkedBang(ctx, 13, 21, 17, 16, 37, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 17, 32, 17, 21, 32, hair.base, tipCol);
    drawInkedBang(ctx, 29, 38, 17, 31, 26, hair.base, hair.shadow);
    drawInkedBang(ctx, 37, 47, 17, 43, 25, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 51, 18, 48, 36, hairUnder.base, hairUnder.shadow);
  } else if (fh === 'asymmetric') {
    drawInkedBang(ctx, 13, 19, 18, 16, 31, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 42, 51, 17, 46, 41, hair.base, tipCol);
    drawInkedBang(ctx, 18, 28, 17, 24, 25, hair.base, hair.shadow);
    drawInkedBang(ctx, 27, 37, 17, 33, 27, hair.base, hairUnder.base);
    drawInkedBang(ctx, 36, 44, 17, 41, 26, tipCol, hairUnder.shadow);
  } else if (fh === 'braided_fringe') {
    px(ctx, 16, 17, hair.shadow, 32, 5);
    for (let bx = 17; bx < 45; bx += 5) {
      px(ctx, bx, 18, hair.light, 3, 2);
      px(ctx, bx + 3, 18, '#000000', 1, 3);
    }
    drawInkedBang(ctx, 13, 19, 19, 16, 35, hair.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 51, 19, 48, 35, hair.base, hairUnder.shadow);
  } else if (fh === 'duelist_crest') {
    drawPixelSpike(ctx, 16, 17, 29, 17, 12, 10, hair.base);
    drawPixelSpike(ctx, 48, 17, 35, 17, 52, 10, hair.base);
    drawInkedBang(ctx, 13, 20, 18, 16, 35, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 44, 51, 18, 48, 35, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 20, 29, 17, 26, 27, hair.base, tipCol);
    drawInkedBang(ctx, 35, 44, 17, 38, 27, hair.base, tipCol);
  } else if (fh === 'fluffy_curls') {
    for (let cx = 18; cx <= 46; cx += 7) {
      fillEllipse(ctx, cx, 19, 5, 4, hair.base);
      px(ctx, cx - 2, 17, hair.light, 3, 2);
      px(ctx, cx - 1, 23, '#000000', 3, 1);
    }
    drawInkedBang(ctx, 12, 19, 20, 15, 36, hair.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 52, 20, 49, 36, hair.base, hairUnder.shadow);
  } else if (fh === 'undercut_crop') {
    px(ctx, 17, 16, hair.base, 30, 4);
    drawInkedBang(ctx, 20, 28, 18, 24, 23, hair.base, hair.shadow);
    drawInkedBang(ctx, 28, 36, 18, 32, 24, hair.base, hair.shadow);
    drawInkedBang(ctx, 36, 44, 18, 40, 23, hair.base, hair.shadow);
    px(ctx, 16, 19, hairUnder.deep, 2, 8);
    px(ctx, 46, 19, hairUnder.deep, 2, 8);
  } else {
    // swept_rival / side_sweep / academy_classic — crisp tapered anime bangs & sideburns
    drawInkedBang(ctx, 13, 19, 18, 16, 36, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 45, 51, 18, 48, 36, hairUnder.base, hairUnder.shadow);
    drawInkedBang(ctx, 18, 26, 17, 21, 26, hair.base, hair.shadow);
    drawInkedBang(ctx, 24, 33, 17, 29, 28, hair.base, tipCol);
    drawInkedBang(ctx, 32, 40, 17, 36, 26, hair.base, hair.shadow);
    drawInkedBang(ctx, 39, 46, 17, 43, 26, hairUnder.base, hairUnder.shadow);
  }

  if (a.hairHighlightPattern === 'streak') {
    drawPixelSpike(ctx, 24, 10, 30, 10, 26, 25, hiHair.light);
    drawPixelSpike(ctx, 26, 12, 29, 12, 26, 24, hiHair.base);
  }
}

function drawPortraitHeadgear(
  ctx: CanvasRenderingContext2D,
  hg: CharacterAppearance['accessories']['headgear'],
  accentColor: string
): void {
  if (hg === 'none') return;
  if (hg === 'headband') {
    px(ctx, 15, 16, '#b91c1c', 34, 4);
    px(ctx, 16, 17, '#ef4444', 32, 2);
    px(ctx, 26, 16, '#e2e8f0', 12, 4);
    px(ctx, 27, 17, '#94a3b8', 10, 2);
  } else if (hg === 'brass_goggles') {
    px(ctx, 14, 15, '#5c2d10', 36, 4);
    px(ctx, 17, 11, '#d97706', 11, 8);
    px(ctx, 19, 13, '#38bdf8', 7, 4);
    px(ctx, 20, 13, '#e0f2fe', 3, 2);
    px(ctx, 36, 11, '#d97706', 11, 8);
    px(ctx, 38, 13, '#38bdf8', 7, 4);
    px(ctx, 39, 13, '#e0f2fe', 3, 2);
  } else if (hg === 'academy_cap') {
    const cap = makeRamp(accentColor, false);
    fillEllipse(ctx, 32, 11, 19, 8, cap.base);
    px(ctx, 22, 6, cap.light, 20, 3);
    px(ctx, 11, 15, '#1e293b', 42, 4);
    px(ctx, 28, 9, '#facc15', 8, 4);
  } else if (hg === 'beanie') {
    const bn = makeRamp(accentColor, false);
    fillEllipse(ctx, 32, 10, 19, 9, bn.base);
    px(ctx, 13, 13, '#f1f5f9', 38, 5);
    px(ctx, 13, 17, '#cbd5e1', 38, 1);
  } else if (hg === 'hair_ribbon') {
    px(ctx, 41, 10, '#dc2626', 11, 6);
    px(ctx, 45, 11, '#fca5a5', 3, 4);
    px(ctx, 43, 16, '#b91c1c', 3, 5);
    px(ctx, 47, 16, '#b91c1c', 3, 5);
  } else if (hg === 'unlock_champion_crown') {
    px(ctx, 16, 11, '#eab308', 32, 5);
    px(ctx, 18, 6, '#facc15', 5, 5);
    px(ctx, 29, 3, '#fef08a', 6, 8);
    px(ctx, 41, 6, '#facc15', 5, 5);
    px(ctx, 31, 12, '#38bdf8', 2, 3);
  }
}

/* ============================================================================
 * 3. ROM-HACK QUALITY DUEL BATTLE SPRITE (48 x 64 logical px, 4 Battle Poses!)
 * Modeled after authentic GBA Yu-Gi-Oh! GX & Pokémon Unbound trainer sprites:
 * - Dynamic 3/4 anime proportions & tapered jawline
 * - Crisp internal dark ink line-art separating hair clumps, lapels, sleeves, boots
 * - Cel-shaded 4-tone hair with glossy crown band for all 16 front & 10 back styles
 * - Flowing Kaiba/Obelisk coat tails with contrasting inner lining
 * - Detailed angled Duel Disk blade with deck core & glowing monster-zone slots
 * ============================================================================ */
export function getDuelSprite(
  raw: Partial<CharacterAppearance>,
  pose: BattlePose = 'stance'
): HTMLCanvasElement {
  const a = normalizeAppearance(raw);
  const key = getKey('duel_v7', a, pose);
  const hit = cacheGet(key);
  if (hit) return hit;

  const sprite = renderJssDuelSprite(a, pose);
  cacheSet(key, sprite);
  return sprite;

  const { canvas: rawC, ctx } = createPixelCanvas(48, 64);
  /** Pure Konami GBC/GBA battle-sprite black ink (matching uploaded Jaden & Kaiba sprites!) */
  const INK = '#000000';
  const skin = makeRamp(a.skinTone, true);
  const hair = makeRamp(a.hairColor, false);
  const hiHair = makeRamp(a.hairHighlightColor, false);
  const hairUnder = a.hairHighlightPattern === 'underlayer' ? hiHair : hair;
  const hairTip = a.hairHighlightPattern === 'tips' ? hiHair : hair;
  const top = makeRamp(a.topColor, false);
  const trim = makeRamp(a.topTrimColor, false);
  const shirt = makeRamp(a.shirtColor, false);
  const bot = makeRamp(a.bottomColor, false);
  const shoe = makeRamp(a.shoeColor, false);
  const glove = a.gloveStyle !== 'none' ? makeRamp(a.gloveColor, false) : null;
  const handBase = glove
    ? a.gloveStyle === 'white_formal' || a.gloveStyle === 'tape_wraps'
      ? '#f1f5f9'
      : (glove?.base ?? skin.base)
    : skin.base;
  const handShade = glove
    ? a.gloveStyle === 'white_formal' || a.gloveStyle === 'tape_wraps'
      ? '#94a3b8'
      : (glove?.shadow ?? skin.shadow)
    : skin.shadow;

  const skirt = isSkirtBottom(a.bottomStyle);
  const shorts = isShortsBottom(a.bottomStyle);
  const longCoat = isLongTop(a.topStyle);
  const tallBoot = isTallBoot(a.shoeStyle);
  const sleeveless = a.topStyle === 'sleeveless_jacket';
  const disk = getDiskColors(a.accessories.wrist, a.diskAccentColor);
  const hasDisk =
    a.accessories.wrist === 'academy_disk' ||
    a.accessories.wrist === 'chaos_disk' ||
    a.accessories.wrist === 'cyber_disk' ||
    a.accessories.wrist === 'unlock_gold_disk';

  const headDrop = pose === 'defeat' ? 4 : a.height === 'short' ? 2 : a.height === 'tall' ? -1 : 0;
  const torsoDrop = pose === 'defeat' ? 3 : a.height === 'short' ? 1 : 0;

  // ── 1. BACK LONG COAT TAILS (Kaiba / Obelisk sweeping curve with inner lining) ──
  if (longCoat) {
    const innerLining =
      a.topStyle === 'unlock_sacred_mantle'
        ? '#991b1b'
        : mixHex(a.topTrimColor, '#4c0519', 0.35);
    const flare = pose === 'stance' ? 1.0 : pose === 'victory' ? 0.8 : 0.55;
    for (let y = 33 + torsoDrop; y <= 57; y++) {
      const dy = y - (33 + torsoDrop);
      const leftOut = Math.round(14 - dy * 0.48 * flare - Math.sin(dy * 0.14) * 1.6);
      const rightOut = Math.round(31 + dy * 0.38 * flare);
      // Outer coat edge + shadow
      px(ctx, leftOut, y, INK, 1, 1);
      px(ctx, leftOut + 1, y, top.shadow, 3, 1);
      px(ctx, leftOut + 4, y, innerLining, Math.max(2, rightOut - leftOut - 7), 1);
      // Diagonal inner fold shadow
      if (dy > 4) {
        px(ctx, leftOut + 5 + Math.floor(dy * 0.18), y, mixHex(innerLining, '#090d16', 0.45), 2, 1);
      }
      px(ctx, rightOut - 3, y, top.shadow, 2, 1);
      px(ctx, rightOut - 1, y, INK, 1, 1);
      if (y === 57) {
        px(ctx, leftOut + 1, y, a.topTrimColor, 3, 1);
        px(ctx, rightOut - 4, y, a.topTrimColor, 3, 1);
      }
    }
  }

  // ── 2. BACK LONG HAIR LAYER (behind torso & shoulders) ──
  if (a.backHair === 'long_straight') {
    for (let y = 13 + headDrop; y < 38 + headDrop; y++) {
      const w = y < 22 ? 18 : 20;
      px(ctx, 21 - Math.floor(w / 2), y, hair.shadow, w, 1);
      px(ctx, 23 - Math.floor(w / 2), y, hair.base, w - 5, 1);
      if (y > 32 + headDrop) px(ctx, 21 - Math.floor(w / 2) + 2, y, hairTip.base, w - 4, 1);
    }
  } else if (a.backHair === 'shoulder_waves' || a.backHair === 'twin_curls') {
    for (let y = 13 + headDrop; y < 33 + headDrop; y++) {
      const wave = Math.round(Math.sin((y - headDrop) * 0.5) * 1.5);
      px(ctx, 11 + wave, y, hair.shadow, 20, 1);
      px(ctx, 13 + wave, y, hair.base, 14, 1);
    }
  } else if (a.backHair === 'high_ponytail') {
    for (let i = 0; i < 20; i++) {
      const pxX = 12 - Math.floor(i * 0.35);
      const pxY = 9 + headDrop + i;
      const w = i < 5 ? 6 : i < 14 ? 7 : 4;
      px(ctx, pxX, pxY, hair.shadow, w, 1);
      px(ctx, pxX + 1, pxY, i > 14 ? hairTip.light : hair.base, Math.max(1, w - 3), 1);
    }
    px(ctx, 13, 10 + headDrop, a.topTrimColor, 3, 2);
  } else if (a.backHair === 'twin_tails') {
    for (let i = 0; i < 19; i++) {
      px(ctx, 10 - Math.floor(i * 0.2), 14 + headDrop + i, hair.shadow, 5, 1);
      px(ctx, 11 - Math.floor(i * 0.2), 14 + headDrop + i, hair.base, 2, 1);
      px(ctx, 30 + Math.floor(i * 0.15), 14 + headDrop + i, hair.shadow, 4, 1);
    }
  } else if (a.backHair === 'low_braid') {
    for (let i = 0; i < 16; i++) {
      const bx = 12 + (i % 4 < 2 ? 0 : 1);
      px(ctx, bx, 20 + headDrop + i, i % 3 === 0 ? hair.deep : hair.base, 4, 1);
    }
  } else if (a.backHair === 'spiky_mane') {
    px(ctx, 10, 13 + headDrop, hair.shadow, 6, 4);
    px(ctx, 8, 17 + headDrop, hair.base, 7, 4);
    px(ctx, 10, 21 + headDrop, hair.shadow, 6, 4);
  } else if (a.backHair === 'bob') {
    px(ctx, 12, 14 + headDrop, hair.shadow, 17, 11);
    px(ctx, 14, 15 + headDrop, hair.base, 12, 8);
  }

  // ── 3. ATHLETIC WIDE A-FRAME 3/4 LEGS (Jaden Yuki / Seto Kaiba dynamic stride!) ──
  const stanceSpread = pose === 'stance' ? 10 : pose === 'victory' ? 6 : pose === 'idle' ? 4 : 2;
  const legTop = 36 + torsoDrop;
  const legBot = 58;
  for (let y = legTop; y < legBot; y++) {
    const t = (y - legTop) / (legBot - legTop);
    const kneeBend = Math.sin(t * Math.PI) * (pose === 'stance' ? 1.5 : 0.6);
    const lx = Math.round(17 - t * stanceSpread - kneeBend);
    const rx = Math.round(24 + t * (stanceSpread - 1) + kneeBend * 0.4);
    const legW = y < legTop + 7 ? 6 : 5;

    const showSkin = (skirt && y > 44) || (shorts && y > 45);
    const isBootPx = tallBoot && y >= 47;
    const isKnee = y === legTop + 10 || y === legTop + 11;

    const lc = isBootPx ? shoe.base : showSkin ? skin.base : bot.base;
    const ls = isBootPx ? shoe.shadow : showSkin ? skin.shadow : bot.shadow;
    const lh = isBootPx ? shoe.light : showSkin ? skin.light : bot.light;
    const ld = isBootPx ? shoe.deep : showSkin ? skin.deep : bot.deep;

    // Back (left) leg
    px(ctx, lx, y, INK, 1, 1);
    px(ctx, lx + 1, y, ls, 1, 1);
    px(ctx, lx + 2, y, isKnee ? ls : lc, legW - 2, 1);
    if (!isKnee && y > legTop + 2) px(ctx, lx + legW - 2, y, lh, 1, 1);
    px(ctx, lx + legW, y, ld, 1, 1);
    if (a.bottomStyle === 'striped_trousers' && !showSkin && !isBootPx) {
      px(ctx, lx + 1, y, a.topTrimColor, 1, 1);
    }

    // Front (right) leg
    px(ctx, rx, y, ls, 1, 1);
    px(ctx, rx + 1, y, lc, legW - 2, 1);
    if (!isKnee) px(ctx, rx + 2, y, lh, 1, 1);
    px(ctx, rx + legW - 1, y, isKnee ? ld : ls, 1, 1);
    px(ctx, rx + legW, y, INK, 1, 1);
    if (a.bottomStyle === 'striped_trousers' && !showSkin && !isBootPx) {
      px(ctx, rx + legW - 1, y, a.topTrimColor, 1, 1);
    }

    // Tall boot cuff trim
    if (tallBoot && y === 47) {
      px(ctx, lx + 1, y, shoe.light, legW - 1, 1);
      px(ctx, rx, y, shoe.light, legW, 1);
    }
  }
  // Hip / trouser shadow seam
  if (!skirt) {
    px(ctx, 17, legTop, bot.shadow, 13, 3);
    px(ctx, 22, legTop + 1, INK, 2, 2);
  } else {
    const skEnd = a.bottomStyle === 'long_skirt' ? 50 : 44;
    for (let y = 35 + torsoDrop; y < skEnd; y++) {
      const s = Math.floor((y - (35 + torsoDrop)) * 0.45);
      px(ctx, 15 - s, y, bot.base, 17 + s * 2, 1);
      px(ctx, 15 - s, y, bot.shadow, 2, 1);
      // Pleat lines
      px(ctx, 19 - Math.floor(s * 0.4), y, bot.deep, 1, 1);
      px(ctx, 24, y, bot.deep, 1, 1);
      px(ctx, 28 + Math.floor(s * 0.4), y, bot.deep, 1, 1);
      if (y === skEnd - 2) px(ctx, 15 - s, y, a.topTrimColor, 17 + s * 2, 1);
      if (y === skEnd - 1) px(ctx, 15 - s, y, bot.deep, 17 + s * 2, 1);
    }
  }

  // ── 4. SCULPTED SNEAKERS / BOOTS WITH DARK RUBBER SOLES (like Jaden sprite) ──
  const lShoeX = Math.max(2, 17 - stanceSpread - 4);
  const rShoeX = Math.min(36, 24 + stanceSpread - 1);
  // Left shoe angled outward left
  px(ctx, lShoeX + 2, 57, shoe.base, 8, 2);
  px(ctx, lShoeX, 58, shoe.base, 10, 2);
  px(ctx, lShoeX + 3, 57, shoe.light, 4, 1);
  px(ctx, lShoeX + 1, 59, shoe.shadow, 8, 1);
  px(ctx, lShoeX, 60, '#181c26', 10, 2);
  // Right shoe angled forward right
  px(ctx, rShoeX, 57, shoe.base, 8, 2);
  px(ctx, rShoeX, 58, shoe.base, 10, 2);
  px(ctx, rShoeX + 2, 57, shoe.light, 4, 1);
  px(ctx, rShoeX + 1, 59, shoe.shadow, 8, 1);
  px(ctx, rShoeX, 60, '#181c26', 10, 2);

  // ── 5. DYNAMIC 3/4 TORSO, HIGH COLLAR & OPEN ACADEMY JACKET ──
  const tw = a.build === 'athletic' ? 16 : a.build === 'slim' ? 12 : 14;
  const tx = 22 - Math.floor(tw / 2);
  // Inner undershirt (shifted slightly right for 3/4 turn)
  px(ctx, tx + 4, 21 + torsoDrop, shirt.base, tw - 6, 15);
  px(ctx, tx + 4, 21 + torsoDrop, shirt.shadow, 2, 14);
  px(ctx, tx + 4, 21 + torsoDrop, shirt.deep, tw - 6, 2);

  // Jacket sides with dark inner folds & cel highlights
  if (a.topStyle === 'turtleneck' || a.topStyle === 'hoodie') {
    px(ctx, tx, 21 + torsoDrop, top.base, tw, 15);
    px(ctx, tx + 1, 22 + torsoDrop, top.light, 4, 5);
    px(ctx, tx, 31 + torsoDrop, top.shadow, tw, 5);
    px(ctx, tx + 5, 23 + torsoDrop, top.deep, 1, 11);
    if (a.topStyle === 'hoodie') {
      px(ctx, tx + Math.floor(tw / 2), 22 + torsoDrop, a.topTrimColor, 2, 13);
    }
  } else {
    const leftPanelW = Math.floor(tw * 0.48);
    const rightPanelX = tx + tw - 5;
    // Left jacket front panel (facing camera)
    px(ctx, tx, 21 + torsoDrop, top.base, leftPanelW, 14);
    px(ctx, tx + 1, 22 + torsoDrop, top.light, leftPanelW - 2, 4);
    px(ctx, tx, 30 + torsoDrop, top.shadow, leftPanelW, 5);
    // Crisp fold crease
    px(ctx, tx + 2, 27 + torsoDrop, top.deep, 3, 1);
    // Gold/white lapel trim + inner ink line
    px(ctx, tx + leftPanelW - 1, 21 + torsoDrop, a.topTrimColor, 2, 13);
    px(ctx, tx + leftPanelW + 1, 21 + torsoDrop, INK, 1, 13);
    // Raised GX high collar
    px(ctx, tx + 1, 19 + torsoDrop, top.base, leftPanelW, 2);
    px(ctx, tx + leftPanelW - 1, 19 + torsoDrop, trim.light, 2, 2);

    // Right jacket front panel (turned away slightly)
    px(ctx, rightPanelX, 21 + torsoDrop, top.shadow, 5, 14);
    px(ctx, rightPanelX + 1, 22 + torsoDrop, top.base, 3, 8);
    px(ctx, rightPanelX - 1, 21 + torsoDrop, a.topTrimColor, 2, 13);
    px(ctx, rightPanelX - 2, 21 + torsoDrop, INK, 1, 13);
    px(ctx, rightPanelX, 19 + torsoDrop, top.shadow, 4, 2);
    // Small academy crest button dot
    px(ctx, tx + 2, 24 + torsoDrop, trim.light, 2, 1);
  }

  // Front sweeping Kaiba/mantle lapels over shoulder
  if (a.topStyle === 'capelet_blazer' || a.topStyle === 'unlock_sacred_mantle') {
    px(ctx, tx - 2, 20 + torsoDrop, top.light, tw + 4, 5);
    px(ctx, tx - 2, 25 + torsoDrop, a.topTrimColor, tw + 4, 1);
    px(ctx, tx - 2, 26 + torsoDrop, INK, tw + 4, 1);
  }

  // Belt (all 10 styles visibly distinct with ink border)
  px(ctx, tx, 35 + torsoDrop, INK, tw, 1);
  px(ctx, tx, 36 + torsoDrop, a.beltColor, tw, 2);
  if (a.beltStyle === 'double_buckle') {
    px(ctx, 20, 36 + torsoDrop, '#eab308', 2, 2);
    px(ctx, 25, 36 + torsoDrop, '#eab308', 2, 2);
  } else if (a.beltStyle === 'cyber_strap') {
    px(ctx, 20, 36 + torsoDrop, '#38bdf8', 7, 2);
    px(ctx, 22, 36 + torsoDrop, '#e0f2fe', 3, 1);
  } else if (a.beltStyle === 'studded_leather') {
    for (let sx = tx + 1; sx < tx + tw - 1; sx += 3) {
      px(ctx, sx, 36 + torsoDrop, '#e2e8f0', 1, 2);
    }
  } else if (a.beltStyle === 'cloth_sash') {
    px(ctx, tx, 36 + torsoDrop, a.topTrimColor, tw, 2);
    px(ctx, tx + tw - 4, 38 + torsoDrop, a.topTrimColor, 3, 7);
  } else if (a.beltStyle === 'angled_rival') {
    px(ctx, tx, 34 + torsoDrop, a.beltColor, Math.floor(tw / 2), 2);
    px(ctx, 22, 35 + torsoDrop, '#facc15', 3, 3);
  } else if (a.beltStyle === 'gold_crest') {
    px(ctx, 21, 35 + torsoDrop, '#facc15', 5, 4);
    px(ctx, 22, 36 + torsoDrop, '#fef08a', 3, 2);
  } else {
    px(ctx, 22, 36 + torsoDrop, '#eab308', 3, 2);
  }
  if (a.beltStyle === 'deck_holster') {
    px(ctx, tx - 2, 35 + torsoDrop, '#8c5327', 4, 6);
    px(ctx, tx - 1, 36 + torsoDrop, '#e6b88a', 2, 2);
    px(ctx, tx - 2, 38 + torsoDrop, INK, 4, 1);
  } else if (a.beltStyle === 'utility_pouch') {
    px(ctx, tx - 2, 35 + torsoDrop, '#6e4524', 3, 5);
    px(ctx, tx + tw - 1, 35 + torsoDrop, '#6e4524', 3, 5);
  } else if (a.beltStyle === 'chain_belt') {
    px(ctx, tx + 1, 38 + torsoDrop, '#cbd5e1', 5, 1);
    px(ctx, tx + 2, 39 + torsoDrop, '#94a3b8', 3, 1);
  }

  // ── 6. POSE-SPECIFIC ARMS, RAISED CARD & SCULPTED DUEL DISK BLADE ──
  const armBase = sleeveless ? skin.base : a.topStyle === 'academy_vest' ? shirt.base : top.base;
  const armLight = sleeveless ? skin.light : a.topStyle === 'academy_vest' ? shirt.light : top.light;
  const armShade = sleeveless ? skin.shadow : a.topStyle === 'academy_vest' ? shirt.shadow : top.shadow;

  if (pose === 'victory') {
    // Near arm raised triumphantly holding glowing drawn card
    px(ctx, 11, 10, armBase, 5, 13);
    px(ctx, 12, 10, armLight, 2, 9);
    px(ctx, 11, 21, INK, 5, 1);
    px(ctx, 11, 6, handBase, 4, 4);
    px(ctx, 11, 9, handShade, 4, 1);
    // Card tilted back
    px(ctx, 8, 1, '#92400e', 6, 7);
    px(ctx, 9, 2, '#f59e0b', 4, 5);
    px(ctx, 10, 3, '#fef3c7', 2, 3);
    // Far arm fist pump with Duel Disk
    px(ctx, 29, 20, armBase, 7, 4);
    px(ctx, 35, 14, handBase, 4, 6);
    if (hasDisk) {
      px(ctx, 32, 19, disk.body, 9, 5);
      px(ctx, 32, 23, disk.rim, 9, 2);
      px(ctx, 35, 20, disk.core, 3, 2);
      px(ctx, 39, 20, '#38bdf8', 1, 2);
    }
  } else if (pose === 'defeat') {
    px(ctx, 11, 26, armShade, 4, 13);
    px(ctx, 11, 39, handShade, 4, 3);
    px(ctx, 30, 26, armShade, 4, 13);
    px(ctx, 30, 39, handShade, 4, 3);
    if (hasDisk) {
      px(ctx, 32, 32, disk.body, 5, 10);
      px(ctx, 36, 32, disk.rim, 1, 10);
      px(ctx, 34, 35, disk.core, 2, 3);
    }
  } else if (pose === 'idle') {
    px(ctx, 11, 23, armBase, 4, 13);
    px(ctx, 12, 23, armLight, 1, 8);
    px(ctx, 11, 36, handBase, 4, 3);
    px(ctx, 30, 23, armBase, 4, 12);
    px(ctx, 30, 35, handBase, 4, 3);
    if (hasDisk) {
      px(ctx, 32, 27, disk.body, 6, 11);
      px(ctx, 36, 27, disk.rim, 2, 11);
      px(ctx, 34, 30, disk.core, 2, 3);
      px(ctx, 34, 35, disk.core, 2, 1);
    }
  } else {
    // Classic Jaden Yuki / Seto Kaiba dynamic battle stance!
    // Near (left) bent elbow resting across chest/waist
    px(ctx, 10, 22 + torsoDrop, armBase, 5, 10);
    px(ctx, 11, 22 + torsoDrop, armLight, 2, 6);
    px(ctx, 10, 29 + torsoDrop, armShade, 5, 3);
    px(ctx, 14, 24 + torsoDrop, INK, 1, 6);
    // Forearm bent inward toward belt/card
    px(ctx, 12, 29 + torsoDrop, armShade, 9, 4);
    px(ctx, 13, 29 + torsoDrop, armBase, 7, 2);
    px(ctx, 20, 29 + torsoDrop, handBase, 4, 4);
    px(ctx, 20, 32 + torsoDrop, handShade, 4, 1);

    // Far (right) arm raised holding Duel Disk forward!
    px(ctx, 29, 23 + torsoDrop, armShade, 7, 4);
    px(ctx, 29, 23 + torsoDrop, armBase, 6, 2);
    px(ctx, 35, 18 + torsoDrop, handBase, 5, 6);
    px(ctx, 35, 22 + torsoDrop, handShade, 5, 2);
    // Raised card held between fingers
    px(ctx, 37, 11 + torsoDrop, '#7c2d12', 5, 8);
    px(ctx, 38, 12 + torsoDrop, '#d97706', 3, 6);
    px(ctx, 39, 13 + torsoDrop, '#fef3c7', 1, 4);

    if (hasDisk) {
      // Sweeping diagonal Academy Duel Disk blade (like attached Jaden sprite!)
      for (let i = 0; i < 15; i++) {
        const dx = 37 - Math.floor(i * 0.35);
        const dy = 23 + torsoDrop + i;
        const bw = i < 4 ? 7 : i < 11 ? 6 : 4;
        px(ctx, dx - 1, dy, INK, 1, 1);
        px(ctx, dx, dy, disk.body, bw, 1);
        px(ctx, dx + bw - 2, dy, disk.rim, 2, 1);
        // Glowing card zone stripes
        if (i === 4 || i === 7 || i === 10 || i === 12) {
          px(ctx, dx + 1, dy, disk.core, 3, 1);
        }
      }
      // Deck housing & glowing LP core ring
      px(ctx, 34, 24 + torsoDrop, '#1e293b', 5, 5);
      px(ctx, 35, 25 + torsoDrop, disk.core, 3, 3);
      px(ctx, 36, 26 + torsoDrop, '#ffffff', 1, 1);
    } else if (a.accessories.wrist === 'wristband') {
      px(ctx, 34, 23 + torsoDrop, a.diskAccentColor, 4, 2);
    }
  }

  // ── 7. NECK ACCESSORY (Scarf / Pendant / Tie) ──
  if (a.accessories.neck === 'red_scarf') {
    px(ctx, 16, 20 + torsoDrop, '#dc2626', 13, 3);
    px(ctx, 16, 22 + torsoDrop, '#991b1b', 13, 1);
    px(ctx, 8, 22 + torsoDrop, '#dc2626', 8, 3);
    px(ctx, 6, 24 + torsoDrop, '#991b1b', 5, 2);
  } else if (a.accessories.neck === 'gold_pendant') {
    px(ctx, 23, 24 + torsoDrop, '#facc15', 3, 3);
    px(ctx, 24, 25 + torsoDrop, '#fef08a', 1, 1);
  } else if (a.accessories.neck === 'unlock_kaiser_scarf') {
    px(ctx, 15, 19 + torsoDrop, '#f8fafc', 16, 4);
    px(ctx, 16, 21 + torsoDrop, '#2563eb', 14, 1);
    px(ctx, 9, 21 + torsoDrop, '#e2e8f0', 7, 3);
  } else if (a.accessories.neck === 'academy_tie') {
    px(ctx, 23, 21 + torsoDrop, a.topTrimColor, 2, 9);
    px(ctx, 23, 29 + torsoDrop, trim.shadow, 2, 2);
  }

  // ── 8. NECK & TAPERED 3/4 ANIME HEAD / JAWLINE ──
  px(ctx, 20, 19 + headDrop, skin.shadow, 5, 4);
  px(ctx, 21, 19 + headDrop, skin.deep, 3, 2);

  // Tapered anime 3/4 face (never a square block!)
  px(ctx, 17, 9 + headDrop, skin.base, 14, 7);
  px(ctx, 18, 16 + headDrop, skin.base, 13, 2);
  px(ctx, 19, 18 + headDrop, skin.base, 11, 2);
  px(ctx, 21, 20 + headDrop, skin.base, 8, 1);
  px(ctx, 24, 21 + headDrop, skin.shadow, 4, 1);
  // Warm deep amber/ochre side-cheek & jaw cel shadow (matching uploaded Jaden sprite!)
  px(ctx, 17, 13 + headDrop, skin.deep, 3, 5);
  px(ctx, 19, 17 + headDrop, skin.shadow, 4, 2);
  px(ctx, 20, 19 + headDrop, skin.deep, 9, 1);
  px(ctx, 22, 20 + headDrop, skin.shadow, 6, 1);
  // Crisp forehead hair cast shadow
  px(ctx, 18, 12 + headDrop, skin.shadow, 13, 2);
  // Bright cheekbone specular highlight
  px(ctx, 24, 16 + headDrop, skin.light, 4, 2);
  // Ear
  px(ctx, 16, 13 + headDrop, skin.base, 2, 3);
  px(ctx, 16, 15 + headDrop, skin.shadow, 1, 1);

  // Face detail
  if (a.faceDetail === 'blush' || a.gender === 'female') {
    const bl = mixHex(skin.base, '#e86a7a', 0.35);
    px(ctx, 21, 17 + headDrop, bl, 2, 1);
    px(ctx, 29, 17 + headDrop, bl, 1, 1);
  } else if (a.faceDetail === 'cheek_scar' || a.faceDetail === 'eye_scar') {
    px(ctx, 22, 17 + headDrop, '#7f1d1d', 1, 3);
  } else if (a.faceDetail === 'nose_bandage') {
    px(ctx, 25, 16 + headDrop, '#f8fafc', 4, 1);
  }

  // Expressive anime eyes (upper lash + brow + iris + white specular highlight)
  if (pose === 'defeat') {
    px(ctx, 22, 15 + headDrop, INK, 4, 1);
    px(ctx, 28, 15 + headDrop, INK, 3, 1);
    px(ctx, 25, 19 + headDrop, '#4a241b', 3, 1);
  } else if (pose === 'victory') {
    px(ctx, 22, 14 + headDrop, INK, 4, 1);
    px(ctx, 28, 14 + headDrop, INK, 3, 1);
    px(ctx, 24, 18 + headDrop, INK, 5, 1);
    px(ctx, 25, 19 + headDrop, '#ffffff', 4, 1);
  } else {
    // Determined eyebrows
    px(ctx, 21, 13 + headDrop, hair.deep, 4, 1);
    px(ctx, 28, 13 + headDrop, hair.deep, 3, 1);
    // Near eye (3x3 with lash, white sclera, colored iris, pupil, specular dot)
    px(ctx, 21, 14 + headDrop, INK, 4, 1);
    px(ctx, 21, 15 + headDrop, '#ffffff', 1, 2);
    px(ctx, 22, 15 + headDrop, a.eyeColor, 2, 2);
    px(ctx, 23, 16 + headDrop, INK, 1, 1);
    px(ctx, 22, 15 + headDrop, '#ffffff', 1, 1);
    // Far eye
    px(ctx, 28, 14 + headDrop, INK, 3, 1);
    px(ctx, 28, 15 + headDrop, '#ffffff', 1, 2);
    px(ctx, 29, 15 + headDrop, a.eyeColor, 2, 2);
    px(ctx, 29, 16 + headDrop, INK, 1, 1);
    // Subtle anime nose & confident smirk
    px(ctx, 27, 17 + headDrop, skin.shadow, 1, 1);
    px(ctx, 25, 19 + headDrop, '#4a241b', 3, 1);
  }

  // Eyewear
  if (a.accessories.eyewear !== 'none') {
    const ew = a.accessories.eyewear;
    if (ew === 'shades' || ew === 'sport_visor') {
      px(ctx, 20, 14 + headDrop, ew === 'sport_visor' ? '#0284c7' : '#0f172a', 11, 3);
      px(ctx, 22, 14 + headDrop, ew === 'sport_visor' ? '#bae6fd' : '#475569', 3, 1);
    } else if (ew === 'unlock_ancient_monocle') {
      px(ctx, 27, 14 + headDrop, '#facc15', 4, 3);
      px(ctx, 28, 15 + headDrop, '#fef08a', 2, 1);
    } else {
      px(ctx, 20, 14 + headDrop, '#334155', 5, 1);
      px(ctx, 27, 14 + headDrop, '#334155', 4, 1);
      px(ctx, 25, 15 + headDrop, '#64748b', 2, 1);
    }
  }

  // ── 9. SCULPTED CEL-SHADED ANIME HAIR (All 16 Front Hair Styles!) ──
  // Base crown volume
  fillEllipse(ctx, 23, 8 + headDrop, 10, 5, hair.base);
  px(ctx, 16, 5 + headDrop, hair.light, 12, 2);
  px(ctx, 19, 4 + headDrop, hair.highlight, 6, 1);
  // Two-tone anime underlayer framing ear & cheek
  px(ctx, 13, 9 + headDrop, hairUnder.shadow, 6, 9);
  px(ctx, 15, 10 + headDrop, hairUnder.base, 4, 7);
  px(ctx, 18, 10 + headDrop, hairUnder.deep, 1, 7); // internal hair strand ink

  const fh = a.frontHair;
  if (fh === 'kuriboh_spiky' || fh === 'messy_shag') {
    // Classic Jaden Yuki two-tone flared tufts!
    px(ctx, 10, 7 + headDrop, hair.base, 5, 3);
    px(ctx, 11, 6 + headDrop, hair.light, 3, 1);
    px(ctx, 9, 10 + headDrop, hairUnder.shadow, 5, 3);
    px(ctx, 12, 13 + headDrop, hairUnder.deep, 4, 3);
    px(ctx, 29, 7 + headDrop, hair.base, 5, 3);
    px(ctx, 31, 10 + headDrop, hairTip.base, 4, 3);
    // Pointed forehead bangs
    px(ctx, 19, 10 + headDrop, hairUnder.base, 12, 3);
    px(ctx, 21, 12 + headDrop, hairUnder.deep, 2, 2);
    px(ctx, 26, 12 + headDrop, hairTip.base, 2, 3);
  } else if (fh === 'wild_layered' || fh === 'unlock_crimson_flare' || fh === 'unlock_pharaoh_spikes') {
    // High dramatic protagonist spikes!
    px(ctx, 12, 2 + headDrop, hair.base, 5, 5);
    px(ctx, 13, 2 + headDrop, hairTip.light, 3, 2);
    px(ctx, 20, 0 + headDrop, hair.base, 5, 5);
    px(ctx, 21, 0 + headDrop, hiHair.light, 3, 3);
    px(ctx, 28, 3 + headDrop, hair.base, 5, 5);
    px(ctx, 30, 4 + headDrop, hairTip.light, 3, 2);
    px(ctx, 18, 10 + headDrop, hairUnder.base, 13, 3);
    px(ctx, 24, 12 + headDrop, hiHair.light, 3, 3);
  } else if (fh === 'pompadour') {
    fillEllipse(ctx, 26, 4 + headDrop, 9, 4, hair.base);
    px(ctx, 21, 2 + headDrop, hair.highlight, 9, 2);
    px(ctx, 19, 9 + headDrop, hair.shadow, 12, 2);
  } else if (fh === 'hime_cut') {
    px(ctx, 17, 10 + headDrop, hair.base, 14, 3);
    px(ctx, 16, 12 + headDrop, hair.shadow, 4, 11);
    px(ctx, 30, 12 + headDrop, hair.shadow, 3, 9);
  } else if (fh === 'duelist_crest') {
    px(ctx, 22, 1 + headDrop, hiHair.light, 4, 6);
    px(ctx, 19, 10 + headDrop, hair.base, 12, 3);
    px(ctx, 25, 12 + headDrop, hair.deep, 2, 2);
  } else if (fh === 'visor_bangs') {
    px(ctx, 18, 10 + headDrop, hair.base, 14, 5);
    px(ctx, 20, 14 + headDrop, hairUnder.deep, 10, 1);
  } else if (fh === 'asymmetric') {
    px(ctx, 18, 10 + headDrop, hair.base, 13, 3);
    px(ctx, 26, 12 + headDrop, hairUnder.shadow, 5, 5);
  } else if (fh === 'fluffy_curls') {
    fillEllipse(ctx, 17, 9 + headDrop, 4, 4, hair.base);
    fillEllipse(ctx, 24, 8 + headDrop, 5, 4, hair.light);
    fillEllipse(ctx, 30, 10 + headDrop, 4, 3, hair.base);
  } else if (fh === 'braided_fringe') {
    px(ctx, 18, 10 + headDrop, hair.base, 13, 3);
    px(ctx, 20, 11 + headDrop, hair.highlight, 2, 1);
    px(ctx, 24, 11 + headDrop, hair.highlight, 2, 1);
    px(ctx, 28, 11 + headDrop, hair.highlight, 2, 1);
  } else if (fh === 'undercut_crop') {
    px(ctx, 15, 11 + headDrop, hairUnder.deep, 4, 5);
    px(ctx, 19, 9 + headDrop, hair.base, 11, 3);
  } else {
    // Kaiba / Chazz swept_rival, side_sweep, academy_classic
    px(ctx, 18, 10 + headDrop, hair.base, 13, 3);
    px(ctx, 22, 12 + headDrop, hairUnder.shadow, 3, 2);
    px(ctx, 27, 12 + headDrop, hair.base, 4, 3);
    px(ctx, 30, 10 + headDrop, hairTip.shadow, 2, 5);
  }

  if (a.hairHighlightPattern === 'streak') {
    px(ctx, 23, 5 + headDrop, hiHair.light, 3, 7);
  }

  // ── 10. HEADGEAR ──
  if (a.accessories.headgear === 'headband') {
    px(ctx, 14, 9 + headDrop, '#dc2626', 18, 2);
    px(ctx, 22, 9 + headDrop, '#e2e8f0', 6, 2);
    px(ctx, 8, 11 + headDrop, '#b91c1c', 6, 2);
  } else if (a.accessories.headgear === 'brass_goggles') {
    px(ctx, 14, 7 + headDrop, '#78350f', 18, 2);
    px(ctx, 24, 6 + headDrop, '#d97706', 7, 4);
    px(ctx, 25, 7 + headDrop, '#38bdf8', 5, 2);
    px(ctx, 26, 7 + headDrop, '#e0f2fe', 2, 1);
  } else if (a.accessories.headgear === 'academy_cap') {
    px(ctx, 14, 4 + headDrop, a.topColor, 17, 5);
    px(ctx, 16, 4 + headDrop, top.light, 9, 2);
    px(ctx, 18, 8 + headDrop, '#1e293b', 17, 2);
    px(ctx, 25, 6 + headDrop, '#facc15', 4, 2);
  } else if (a.accessories.headgear === 'beanie') {
    fillEllipse(ctx, 23, 6 + headDrop, 10, 4, a.topColor);
    px(ctx, 13, 8 + headDrop, '#f1f5f9', 20, 2);
  } else if (a.accessories.headgear === 'hair_ribbon') {
    px(ctx, 12, 8 + headDrop, '#dc2626', 6, 3);
    px(ctx, 11, 11 + headDrop, '#b91c1c', 2, 4);
  } else if (a.accessories.headgear === 'unlock_champion_crown') {
    px(ctx, 15, 4 + headDrop, '#eab308', 16, 3);
    px(ctx, 17, 1 + headDrop, '#facc15', 3, 3);
    px(ctx, 22, 0 + headDrop, '#fef08a', 4, 4);
    px(ctx, 27, 1 + headDrop, '#facc15', 3, 3);
    px(ctx, 23, 5 + headDrop, '#38bdf8', 2, 2);
  }

  const outlined = applyPixelOutline(rawC, '#000000', false);
  cacheSet(key, outlined);
  return outlined;
}
