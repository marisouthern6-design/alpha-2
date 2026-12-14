/**
 * Detailed GBA Pixel-Art Wardrobe Layer Renderer for Duelist Unbound (Phase 2 Xenoverse 2 Overhaul).
 * Every single clothing item, accessory, undershirt, arm gear, leg gear, footwear, pant, short, and skirt
 * renders a genuinely distinct silhouette/pattern with material finishes & per-slot multi-channel colors.
 */

import type {
  ArmAccessoryId,
  BackAccessoryId,
  BackHairId,
  BeltStyleId,
  BottomStyleId,
  CharacterAppearance,
  EarAccessoryId,
  EyewearId,
  FrontHairId,
  GloveStyleId,
  HeadgearId,
  JacketStyleId,
  LegAccessoryId,
  MaterialFinishId,
  NeckAccessoryId,
  ShoeStyleId,
  TopStyleId,
  UndershirtStyleId,
  WristAccessoryId,
} from '../types/game';
import { type ColorRamp, fillEllipse, makeRamp, mixHex, px } from './pixelArt';
import { drawCurvedHairSpike } from './jssSpriteRenderer';

const INK = '#000000';

export function makeMaterialRamp(
  hex: string,
  finish: MaterialFinishId = 'matte',
  isSkin = false
): ColorRamp {
  const base = makeRamp(hex, isSkin);
  if (isSkin || finish === 'matte') return base;
  if (finish === 'metallic') {
    return {
      ...base,
      highlight: mixHex(base.highlight, '#ffffff', 0.65),
      light: mixHex(base.light, '#ffffff', 0.35),
      shadow: mixHex(base.shadow, '#0f172a', 0.35),
      deep: mixHex(base.deep, '#020617', 0.45),
    };
  }
  if (finish === 'leather') {
    return {
      ...base,
      highlight: mixHex(base.highlight, '#ffffff', 0.5),
      shadow: mixHex(base.shadow, '#09090b', 0.4),
      deep: mixHex(base.deep, '#000000', 0.5),
    };
  }
  if (finish === 'silk') {
    return {
      ...base,
      highlight: mixHex(base.highlight, '#fffbeb', 0.45),
      light: mixHex(base.base, '#ffffff', 0.28),
    };
  }
  if (finish === 'denim') {
    return {
      ...base,
      light: mixHex(base.base, '#93c5fd', 0.16),
      shadow: mixHex(base.shadow, '#1e3a8a', 0.2),
    };
  }
  if (finish === 'cyber') {
    return {
      ...base,
      highlight: mixHex(base.highlight, '#7dd3fc', 0.55),
      light: mixHex(base.base, '#38bdf8', 0.3),
    };
  }
  // knit
  return {
    ...base,
    shadow: mixHex(base.shadow, '#27272a', 0.2),
  };
}

export function resolveSlotColors(
  a: CharacterAppearance,
  slot: string,
  fallbackPrimary: string,
  fallbackSecondary = a.topTrimColor,
  fallbackAccent = a.diskAccentColor
): { primary: string; secondary: string; accent: string; material: MaterialFinishId } {
  const ov = a.pieceColors?.[slot];
  return {
    primary: ov?.primary || fallbackPrimary,
    secondary: ov?.secondary || fallbackSecondary,
    accent: ov?.accent || fallbackAccent,
    material: a.pieceMaterials?.[slot] || 'matte',
  };
}

export function applyMaterialTexture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ramp: ColorRamp,
  finish: MaterialFinishId
): void {
  if (finish === 'matte' || w < 2 || h < 2) return;
  if (finish === 'metallic') {
    px(ctx, x, y, ramp.highlight, Math.max(1, Math.floor(w * 0.5)), 1);
    px(ctx, x + w - 1, y + h - 1, ramp.deep, 1, 1);
  } else if (finish === 'leather') {
    px(ctx, x + 1, y + 1, ramp.highlight, 1, Math.max(1, Math.floor(h * 0.4)));
  } else if (finish === 'denim') {
    for (let dy = 1; dy < h; dy += 2) {
      px(ctx, x + (dy % w), y + dy, ramp.shadow, 1, 1);
    }
  } else if (finish === 'knit') {
    for (let dy = 1; dy < h; dy += 2) {
      px(ctx, x, y + dy, ramp.shadow, w, 1);
    }
  } else if (finish === 'silk') {
    px(ctx, x + Math.floor(w * 0.25), y, ramp.highlight, Math.max(1, Math.floor(w * 0.45)), Math.max(1, h - 1));
  } else if (finish === 'cyber') {
    px(ctx, x, y + h - 1, '#38bdf8', w, 1);
  }
}

export function isSkirtStyle(b: BottomStyleId): boolean {
  return (
    b === 'pleated_skirt' ||
    b === 'long_skirt' ||
    b === 'mini_skirt' ||
    b === 'a_line_skirt' ||
    b === 'layered_skirt' ||
    b === 'box_pleat_skirt' ||
    b === 'pencil_slit_skirt' ||
    b === 'asym_wrap_skirt'
  );
}

export function isShortsStyle(b: BottomStyleId): boolean {
  return b.includes('shorts') || b === 'vintage_cutoffs';
}

export function getShortsHemRows(b: BottomStyleId, isDuel: boolean): number {
  if (b === 'athletic_shorts' || b === 'track_shorts' || b === 'bike_shorts' || b === 'tennis_shorts') {
    return isDuel ? 3 : 2;
  }
  if (b === 'knee_shorts' || b === 'bermuda_shorts' || b === 'skater_shorts' || b === 'board_shorts') {
    return isDuel ? 5 : 4;
  }
  return isDuel ? 4 : 3;
}

export function isLongOuterwear(t: TopStyleId, j: JacketStyleId): boolean {
  return (
    t === 'long_trench' ||
    t === 'unlock_sacred_mantle' ||
    t === 'unlock_pro_coat' ||
    j === 'long_duster' ||
    j === 'trench_open' ||
    j === 'rain_parka' ||
    j === 'lab_coat' ||
    j === 'gothic_tailcoat' ||
    j === 'champion_mantle' ||
    j === 'shoulder_cape' ||
    j === 'haori_coat'
  );
}

export function hasDuelDiskWrist(w: WristAccessoryId): boolean {
  return (
    w === 'academy_disk' ||
    w === 'chaos_disk' ||
    w === 'cyber_disk' ||
    w === 'unlock_gold_disk' ||
    w === 'royal_disk_emerald'
  );
}

/* ==================== BACK ACCESSORIES (ALL 25 DISTINCT) ==================== */
export function drawBackAccessory(
  ctx: CanvasRenderingContext2D,
  backId: BackAccessoryId,
  cx: number,
  topY: number,
  scale: 1 | 1.33,
  accentHex: string,
  trimHex: string,
  isRearView = false,
  a?: CharacterAppearance
): void {
  if (!backId || backId === 'none') return;
  const s = scale > 1.1 ? 1.35 : 1;
  const cOv = a ? resolveSlotColors(a, 'back', accentHex, trimHex) : { primary: accentHex, secondary: trimHex, accent: trimHex, material: 'matte' as const };
  const r = makeMaterialRamp(cOv.primary, cOv.material, false);
  const tr = makeRamp(cOv.secondary, false);
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(topY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (backId === 'angel_wings') {
    for (const side of [-1, 1] as const) {
      drawCurvedHairSpike(ctx, sx(side * 4), sy(3), sx(side * 12), sy(-2), sx(side * 15), sy(2), 2.1 * s, INK, '#cbd5e1', '#f8fafc', '#ffffff');
      drawCurvedHairSpike(ctx, sx(side * 4), sy(5), sx(side * 11), sy(4), sx(side * 13), sy(8), 1.6 * s, INK, '#cbd5e1', '#f8fafc', '#ffffff');
    }
  } else if (backId === 'card_wing_pack') {
    // Geometric holographic wing blades with glowing cyan grid
    for (const side of [-1, 1] as const) {
      px(ctx, sx(side < 0 ? -13 : 4), sy(-1), INK, sw(9), sw(3));
      px(ctx, sx(side < 0 ? -12 : 5), sy(0), '#0284c7', sw(7), sw(2));
      px(ctx, sx(side < 0 ? -11 : 6), sy(0), '#7dd3fc', sw(4), sw(1));
      px(ctx, sx(side < 0 ? -10 : 4), sy(3), '#38bdf8', sw(6), sw(2));
      px(ctx, sx(side < 0 ? -9 : 5), sy(6), '#bae6fd', sw(4), sw(1));
    }
  } else if (backId === 'demon_wings') {
    for (const side of [-1, 1] as const) {
      drawCurvedHairSpike(ctx, sx(side * 4), sy(3), sx(side * 12), sy(-3), sx(side * 15), sy(4), 2.0 * s, INK, '#1f162b', '#4c1d95', '#7c3aed');
      px(ctx, sx(side < 0 ? -13 : 6), sy(4), '#3b0764', sw(6), sw(3));
      px(ctx, sx(side < 0 ? -11 : 8), sy(7), '#1f162b', sw(2), sw(2));
    }
  } else if (backId === 'cyber_thruster') {
    px(ctx, sx(-7), sy(1), INK, sw(14), sw(7));
    px(ctx, sx(-6), sy(2), '#334155', sw(12), sw(5));
    px(ctx, sx(-8), sy(2), '#38bdf8', sw(2), sw(5));
    px(ctx, sx(6), sy(2), '#38bdf8', sw(2), sw(5));
    px(ctx, sx(-8), sy(7), '#bae6fd', sw(2), sw(2));
    px(ctx, sx(6), sy(7), '#bae6fd', sw(2), sw(2));
  } else if (backId === 'halo_ring') {
    for (let aIdx = 0; aIdx < 16; aIdx++) {
      const ang = (aIdx / 16) * Math.PI * 2;
      const rx = Math.round(cx + Math.cos(ang) * 10 * s);
      const ry = Math.round(topY + 2 * s + Math.sin(ang) * 9 * s);
      px(ctx, rx - 1, ry - 1, '#eab308', sw(2), sw(2));
      px(ctx, rx, ry, '#fef08a', 1, 1);
    }
  } else if (backId === 'spirit_orbs') {
    const pts = [[-11, -2], [11, -2], [0, -7]];
    for (const [ox, oy] of pts) {
      fillEllipse(ctx, sx(ox), sy(oy), sw(2.5), sw(2.5), '#10b981');
      px(ctx, sx(ox) - 1, sy(oy) - 1, '#a7f3d0', 1, 1);
    }
  } else if (backId === 'katana_scabbard') {
    for (let i = 0; i < 14; i++) {
      px(ctx, sx(-8 + i), sy(-4 + i), INK, sw(2), sw(2));
      px(ctx, sx(-8 + i), sy(-4 + i), i < 3 ? '#facc15' : '#1e293b', sw(1), sw(1));
    }
    px(ctx, sx(-6), sy(-2), '#dc2626', sw(2), sw(2)); // tsuba guard
  } else if (backId === 'scroll_cylinder') {
    for (let i = 0; i < 12; i++) {
      px(ctx, sx(-7 + i), sy(-2 + Math.floor(i * 0.7)), INK, sw(3), sw(3));
      px(ctx, sx(-7 + i), sy(-2 + Math.floor(i * 0.7)), i === 0 || i === 11 ? '#fef3c7' : '#a16207', sw(2), sw(2));
    }
  } else if (backId === 'twin_swords') {
    for (let i = 0; i < 14; i++) {
      px(ctx, sx(-8 + i), sy(-4 + i), i < 3 ? '#facc15' : '#475569', sw(2), sw(2));
      px(ctx, sx(8 - i), sy(-4 + i), i < 3 ? '#facc15' : '#475569', sw(2), sw(2));
    }
  } else if (backId === 'cape_flowing') {
    px(ctx, sx(-8), sy(1), INK, sw(16), sw(16));
    px(ctx, sx(-7), sy(2), '#7f1d32', sw(14), sw(14));
    px(ctx, sx(-5), sy(2), '#9f1239', sw(10), sw(12));
    px(ctx, sx(-7), sy(15), '#facc15', sw(14), sw(1));
  } else if (backId === 'jacket_draped') {
    px(ctx, sx(-9), sy(1), INK, sw(18), sw(14));
    px(ctx, sx(-8), sy(2), r.base, sw(16), sw(12));
    px(ctx, sx(-9), sy(4), r.shadow, sw(2), sw(8)); // empty dangling left sleeve
    px(ctx, sx(7), sy(4), r.shadow, sw(2), sw(8)); // empty dangling right sleeve
    px(ctx, sx(-8), sy(13), tr.base, sw(16), sw(1));
  } else if (backId === 'banner_flag') {
    px(ctx, sx(6), sy(-10), '#cbd5e1', sw(1), sw(22));
    px(ctx, sx(7), sy(-10), r.base, sw(6), sw(8));
    px(ctx, sx(8), sy(-8), tr.base, sw(4), sw(2));
  } else if (backId === 'tail_fox') {
    drawCurvedHairSpike(ctx, sx(3), sy(9), sx(11), sy(9), sx(13), sy(3), 2.5 * s, INK, '#b45309', '#f59e0b', '#fef3c7');
  } else if (backId === 'guitar_case') {
    for (let i = 0; i < 12; i++) {
      px(ctx, sx(-7 + i), sy(-3 + i), '#451a03', sw(4), sw(3));
    }
    fillEllipse(ctx, sx(2), sy(7), sw(3), sw(3), '#78350f');
    px(ctx, sx(1), sy(6), '#facc15', sw(2), sw(1));
  } else if (backId === 'skateboard_deck') {
    for (let i = 0; i < 12; i++) {
      px(ctx, sx(6 - i), sy(-3 + i), '#0284c7', sw(3), sw(2));
    }
    px(ctx, sx(4), sy(-1), '#1e293b', sw(2), sw(2));
    px(ctx, sx(-3), sy(6), '#1e293b', sw(2), sw(2));
  } else if (backId === 'umbrella_slung') {
    for (let i = 0; i < 13; i++) {
      px(ctx, sx(-6 + i), sy(-4 + i), i < 2 ? '#a16207' : '#dc2626', sw(1), sw(2));
    }
    px(ctx, sx(-7), sy(-5), '#a16207', sw(2), sw(1));
  } else {
    if (isRearView) {
      if (backId === 'shield_buckler') {
        fillEllipse(ctx, cx, sy(5), sw(5), sw(5), '#64748b');
        fillEllipse(ctx, cx, sy(5), sw(3), sw(3), tr.base);
      } else if (backId === 'ribbon_bow_big') {
        px(ctx, sx(-6), sy(4), '#e11d48', sw(12), sw(4));
        px(ctx, sx(-2), sy(5), '#fda4af', sw(4), sw(2));
      } else if (backId === 'bear_plush_pack') {
        fillEllipse(ctx, cx, sy(5), sw(5), sw(5), '#b45309');
        px(ctx, sx(-4), sy(0), '#b45309', sw(2), sw(2));
        px(ctx, sx(2), sy(0), '#b45309', sw(2), sw(2));
        px(ctx, sx(-1), sy(5), '#fde68a', sw(2), sw(2));
      } else if (backId === 'quiver_arrows') {
        px(ctx, sx(-3), sy(0), '#78350f', sw(5), sw(10));
        px(ctx, sx(-2), sy(-2), '#f8fafc', sw(1), sw(2));
        px(ctx, sx(0), sy(-2), '#dc2626', sw(1), sw(2));
        px(ctx, sx(2), sy(-2), '#facc15', sw(1), sw(2));
      } else if (backId === 'wrench_pack') {
        px(ctx, sx(-4), sy(2), '#475569', sw(8), sw(7));
        px(ctx, sx(2), sy(-1), '#cbd5e1', sw(2), sw(6));
      } else if (backId === 'backpack_academy') {
        px(ctx, sx(-5), sy(1), INK, sw(10), sw(9));
        px(ctx, sx(-4), sy(2), r.base, sw(8), sw(7));
        px(ctx, sx(-3), sy(2), tr.base, sw(6), sw(3)); // top flap
        px(ctx, sx(-1), sy(4), '#facc15', sw(2), sw(1)); // clasp
      } else if (backId === 'duel_case_pack') {
        px(ctx, sx(-6), sy(1), INK, sw(12), sw(8));
        px(ctx, sx(-5), sy(2), '#94a3b8', sw(10), sw(6));
        px(ctx, sx(-5), sy(5), '#0284c7', sw(10), sw(1));
        px(ctx, sx(-2), sy(3), '#f8fafc', sw(4), sw(2));
      } else if (backId === 'duffel_sling') {
        px(ctx, sx(-6), sy(3), INK, sw(12), sw(6));
        px(ctx, sx(-5), sy(4), '#0284c7', sw(10), sw(4));
        px(ctx, sx(-2), sy(4), '#f8fafc', sw(4), sw(4));
      } else if (backId === 'messenger_bag') {
        px(ctx, sx(-4), sy(4), INK, sw(10), sw(7));
        px(ctx, sx(-3), sy(5), '#854d0e', sw(8), sw(5));
        px(ctx, sx(-2), sy(7), '#d97706', sw(6), sw(2));
      }
    } else {
      // Front-view distinguishable straps/peeks
      if (backId === 'backpack_academy') {
        px(ctx, sx(-6), sy(1), r.shadow, sw(2), sw(7));
        px(ctx, sx(4), sy(1), r.shadow, sw(2), sw(7));
      } else if (backId === 'duel_case_pack') {
        px(ctx, sx(-7), sy(2), '#94a3b8', sw(2), sw(6));
        px(ctx, sx(5), sy(2), '#94a3b8', sw(2), sw(6));
        px(ctx, sx(-7), sy(4), '#38bdf8', sw(1), sw(2));
      } else if (backId === 'duffel_sling' || backId === 'quiver_arrows') {
        const col = backId === 'quiver_arrows' ? '#92400e' : '#0284c7';
        for (let i = 0; i < 7; i++) px(ctx, sx(-4 + i), sy(2 + i), col, sw(2), sw(1));
      } else if (backId === 'messenger_bag') {
        for (let i = 0; i < 7; i++) px(ctx, sx(4 - i), sy(2 + i), '#854d0e', sw(2), sw(1));
        px(ctx, sx(-6), sy(7), '#854d0e', sw(2), sw(4));
      } else if (backId === 'ribbon_bow_big') {
        px(ctx, sx(-8), sy(7), '#e11d48', sw(2), sw(3));
        px(ctx, sx(6), sy(7), '#e11d48', sw(2), sw(3));
      } else if (backId === 'bear_plush_pack') {
        px(ctx, sx(-6), sy(0), '#b45309', sw(2), sw(2));
        px(ctx, sx(4), sy(0), '#b45309', sw(2), sw(2));
      } else if (backId === 'wrench_pack') {
        px(ctx, sx(5), sy(-1), '#cbd5e1', sw(2), sw(3));
      } else if (backId === 'shield_buckler') {
        px(ctx, sx(-8), sy(4), '#64748b', sw(2), sw(5));
        px(ctx, sx(6), sy(4), '#64748b', sw(2), sw(5));
      }
    }
  }
}

/* ==================== EXTRA & BLACK FRONT HAIRSTYLES ==================== */
export function drawExtraFrontHair(
  ctx: CanvasRenderingContext2D,
  fh: FrontHairId,
  hair: ColorRamp,
  bang: ColorRamp,
  hairUnder: ColorRamp,
  cx: number,
  topY: number,
  scale: 1 | 1.33
): boolean {
  const s = scale > 1.1 ? 1.33 : 1;
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(topY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (fh === 'curtain_bangs') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.base);
    px(ctx, cx, sy(9), INK, 1, sw(3));
    drawCurvedHairSpike(ctx, cx, sy(10), sx(-4), sy(13), sx(-6), sy(18), 1.3 * s, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, cx, sy(10), sx(4), sy(13), sx(6), sy(18), 1.3 * s, INK, hair.deep, hair.base, hair.light);
    return true;
  }
  if (fh === 'spiky_mohawk') {
    for (let i = 0; i < 4; i++) {
      drawCurvedHairSpike(ctx, cx, sy(10 - i), sx(i % 2 === 0 ? -1 : 1), sy(4), cx, sy(1 + i), 1.8 * s, INK, hair.deep, bang.base, bang.highlight);
    }
    px(ctx, sx(-5), sy(10), hairUnder.shadow, sw(10), sw(2));
    return true;
  }
  if (fh === 'slick_back') {
    fillEllipse(ctx, cx, sy(9), sw(7), sw(4), hair.base);
    px(ctx, sx(-5), sy(7), hair.light, sw(10), sw(2));
    px(ctx, sx(-5), sy(10), hair.shadow, sw(10), sw(1));
    return true;
  }
  if (fh === 'dread_locks') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.base);
    for (let i = -5; i <= 5; i += 2) {
      px(ctx, sx(i), sy(10), i % 4 === 0 ? hair.shadow : hair.deep, sw(2), sw(7));
    }
    return true;
  }
  if (fh === 'twin_antennas') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.base);
    drawCurvedHairSpike(ctx, sx(-2), sy(8), sx(-4), sy(3), sx(-7), sy(2), 1.0 * s, INK, hair.deep, bang.base, bang.highlight);
    drawCurvedHairSpike(ctx, sx(2), sy(8), sx(4), sy(3), sx(7), sy(2), 1.0 * s, INK, hair.deep, bang.base, bang.highlight);
    px(ctx, sx(-5), sy(11), hair.base, sw(10), sw(3));
    return true;
  }
  if (fh === 'swept_bob') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.base);
    drawCurvedHairSpike(ctx, sx(-6), sy(10), sx(0), sy(12), sx(6), sy(15), 1.6 * s, INK, hair.deep, hair.base, hair.light);
    px(ctx, sx(-7), sy(12), hair.shadow, sw(2), sw(8));
    px(ctx, sx(5), sy(12), hair.shadow, sw(2), sw(8));
    return true;
  }
  if (fh === 'cornrows') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.deep);
    for (let x = -5; x <= 5; x += 2) {
      px(ctx, sx(x), sy(7), hair.base, sw(1), sw(6));
      px(ctx, sx(x), sy(8), hair.light, sw(1), sw(2));
      if (x < 5) px(ctx, sx(x + 1), sy(8), INK, 1, sw(4));
    }
    px(ctx, sx(-6), sy(12), hair.shadow, sw(12), sw(1));
    return true;
  }
  if (fh === 'box_braids') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.base);
    px(ctx, cx, sy(7), INK, 1, sw(4));
    for (const bx of [-7, -5, 4, 6]) {
      px(ctx, sx(bx), sy(10), INK, sw(2), sw(12));
      px(ctx, sx(bx), sy(11), bx < 0 ? hair.base : hair.shadow, sw(1), sw(10));
      px(ctx, sx(bx), sy(13), hair.light, sw(1), sw(1));
      px(ctx, sx(bx), sy(16), hair.light, sw(1), sw(1));
      px(ctx, sx(bx), sy(20), '#eab308', sw(2), sw(1));
    }
    return true;
  }
  if (fh === 'waves_360') {
    fillEllipse(ctx, cx, sy(10), sw(6.5), sw(3.5), hair.base);
    px(ctx, sx(-4), sy(8), hair.light, sw(8), sw(1));
    px(ctx, sx(-5), sy(10), hair.shadow, sw(10), sw(1));
    px(ctx, sx(-3), sy(9), hair.highlight, sw(2), sw(1));
    px(ctx, sx(1), sy(9), hair.highlight, sw(2), sw(1));
    px(ctx, sx(-6), sy(12), INK, sw(12), sw(1));
    return true;
  }
  if (fh === 'low_taper_fade') {
    fillEllipse(ctx, cx, sy(9), sw(6.5), sw(4), hair.base);
    for (let x = -5; x <= 4; x += 2) {
      px(ctx, sx(x), sy(7 + (Math.abs(x) % 2)), hair.light, sw(2), sw(2));
      px(ctx, sx(x + 1), sy(9), hair.shadow, sw(1), sw(2));
    }
    px(ctx, sx(-6), sy(12), INK, sw(12), sw(1));
    px(ctx, sx(-7), sy(12), hairUnder.shadow, sw(1), sw(3));
    px(ctx, sx(6), sy(12), hairUnder.shadow, sw(1), sw(3));
    return true;
  }
  if (fh === 'high_top_taper') {
    px(ctx, sx(-6), sy(3), INK, sw(12), sw(10));
    px(ctx, sx(-5), sy(4), hair.base, sw(10), sw(8));
    px(ctx, sx(-5), sy(4), hair.light, sw(10), sw(2));
    px(ctx, sx(-3), sy(5), hair.highlight, sw(2), sw(1));
    px(ctx, sx(2), sy(6), hair.highlight, sw(2), sw(1));
    px(ctx, sx(-6), sy(12), INK, sw(12), sw(1));
    return true;
  }
  if (fh === 'sponge_twists') {
    fillEllipse(ctx, cx, sy(9), sw(7), sw(4.5), hair.base);
    for (let tx = -5; tx <= 5; tx += 2) {
      px(ctx, sx(tx), sy(6 + (tx % 3 === 0 ? 1 : 0)), INK, sw(2), sw(3));
      px(ctx, sx(tx), sy(6 + (tx % 3 === 0 ? 1 : 0)), bang.light, sw(1), sw(2));
    }
    px(ctx, sx(-6), sy(12), INK, sw(12), sw(1));
    return true;
  }
  if (fh === 'freeform_locs') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.deep);
    drawCurvedHairSpike(ctx, sx(-4), sy(9), sx(-7), sy(3), sx(-9), sy(1), 1.4 * s, INK, hair.deep, hair.base, bang.light);
    drawCurvedHairSpike(ctx, cx, sy(8), sx(0), sy(2), sx(1), sy(0), 1.5 * s, INK, hair.deep, hair.base, bang.light);
    drawCurvedHairSpike(ctx, sx(4), sy(9), sx(7), sy(3), sx(9), sy(2), 1.4 * s, INK, hair.deep, hair.base, bang.light);
    px(ctx, sx(-6), sy(11), hair.shadow, sw(2), sw(6));
    px(ctx, sx(4), sy(11), hair.shadow, sw(2), sw(6));
    return true;
  }
  if (fh === 'afro_taper') {
    fillEllipse(ctx, cx, sy(9), sw(8.5), sw(5.5), hair.shadow);
    fillEllipse(ctx, cx, sy(8), sw(7.5), sw(4.5), hair.base);
    px(ctx, sx(-4), sy(5), hair.light, sw(7), sw(2));
    px(ctx, sx(-2), sy(4), hair.highlight, sw(4), sw(1));
    px(ctx, sx(-6), sy(12), INK, sw(12), sw(1));
    return true;
  }
  if (fh === 'two_strand_twists') {
    fillEllipse(ctx, cx, sy(10), sw(7), sw(4), hair.base);
    for (let tx = -6; tx <= 6; tx += 3) {
      drawCurvedHairSpike(ctx, sx(tx), sy(10), sx(tx + (tx < 0 ? -1 : 1)), sy(14), sx(tx), sy(18), 1.15 * s, INK, hair.deep, hair.base, hair.light);
      px(ctx, sx(tx), sy(17), bang.base, sw(1), sw(2));
    }
    return true;
  }
  return false;
}

/* ==================== EXTRA & BLACK BACK HAIRSTYLES ==================== */
export function drawExtraBackHair(
  ctx: CanvasRenderingContext2D,
  bh: BackHairId,
  hair: ColorRamp,
  tip: ColorRamp,
  cx: number,
  topY: number,
  scale: 1 | 1.33,
  isUp: boolean,
  tieColor = '#eab308'
): boolean {
  const s = scale > 1.1 ? 1.33 : 1;
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(topY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (bh === 'mid_back_layers') {
    px(ctx, sx(-7), sy(15), INK, sw(14), sw(12));
    px(ctx, sx(-6), sy(16), hair.shadow, sw(12), sw(10));
    px(ctx, sx(-4), sy(24), tip.base, sw(8), sw(3));
    return true;
  }
  if (bh === 'side_ponytail') {
    px(ctx, sx(-7), sy(12), tieColor, sw(2), sw(2));
    drawCurvedHairSpike(ctx, sx(-6), sy(13), sx(-12), sy(19), sx(-10), sy(28), 2.1 * s, INK, hair.deep, hair.base, tip.light);
    return true;
  }
  if (bh === 'drill_curls') {
    for (let i = 0; i < 4; i++) {
      const w = 4 - Math.floor(i * 0.5);
      fillEllipse(ctx, sx(-8), sy(16 + i * 4), sw(w), sw(2), i === 3 ? tip.base : hair.base);
      fillEllipse(ctx, sx(8), sy(16 + i * 4), sw(w), sw(2), i === 3 ? tip.base : hair.base);
    }
    return true;
  }
  if (bh === 'messy_bun') {
    fillEllipse(ctx, cx, sy(6), sw(4), sw(3), hair.base);
    px(ctx, sx(-2), sy(5), hair.light, sw(3), sw(1));
    px(ctx, sx(-3), sy(9), tieColor, sw(6), sw(1));
    return true;
  }
  if (bh === 'braided_twin_tails') {
    for (let i = 0; i < 4; i++) {
      fillEllipse(ctx, sx(-7), sy(17 + i * 3), sw(2), sw(2), i % 2 === 0 ? hair.base : hair.shadow);
      fillEllipse(ctx, sx(7), sy(17 + i * 3), sw(2), sw(2), i % 2 === 0 ? hair.base : hair.shadow);
    }
    px(ctx, sx(-8), sy(28), tieColor, sw(2), sw(2));
    px(ctx, sx(6), sy(28), tieColor, sw(2), sw(2));
    return true;
  }
  if (bh === 'shaggy_neck') {
    for (let x = -5; x <= 5; x += 3) {
      drawCurvedHairSpike(ctx, sx(x), sy(18), sx(x + (x < 0 ? -2 : 2)), sy(22), sx(x + (x < 0 ? -3 : 3)), sy(25), 1.3 * s, INK, hair.deep, hair.base, hair.light);
    }
    return true;
  }
  if (bh === 'wavy_long') {
    for (let y = 16; y <= 31; y++) {
      const wOff = Math.round(Math.sin(y * 0.6) * 1.5);
      px(ctx, sx(-8 + wOff), sy(y), INK, sw(16), sw(1));
      px(ctx, sx(-7 + wOff), sy(y), y > 26 ? tip.base : hair.base, sw(14), sw(1));
    }
    return true;
  }
  if (bh === 'buzz_fade') {
    if (isUp) px(ctx, sx(-5), sy(17), hair.deep, sw(10), sw(2));
    return true;
  }
  if (bh === 'half_up_tail') {
    px(ctx, sx(-2), sy(12), tieColor, sw(4), sw(2));
    px(ctx, sx(-6), sy(16), hair.shadow, sw(12), sw(11));
    drawCurvedHairSpike(ctx, cx, sy(13), sx(2), sy(19), cx, sy(25), 2.0 * s, INK, hair.deep, hair.base, hair.light);
    return true;
  }
  if (bh === 'crown_braid') {
    for (let x = -6; x <= 4; x += 2) {
      px(ctx, sx(x), sy(13), x % 4 === 0 ? hair.light : hair.shadow, sw(2), sw(2));
    }
    return true;
  }
  if (bh === 'afro_puff') {
    fillEllipse(ctx, cx, sy(10), sw(10), sw(8), hair.shadow);
    fillEllipse(ctx, cx, sy(9), sw(9), sw(6), hair.base);
    px(ctx, sx(-5), sy(5), hair.light, sw(8), sw(2));
    return true;
  }
  if (bh === 'braided_locs') {
    for (let x = -6; x <= 6; x += 3) {
      px(ctx, sx(x), sy(15), INK, sw(2), sw(11));
      px(ctx, sx(x), sy(16), x % 2 === 0 ? hair.base : hair.shadow, sw(1), sw(9));
      px(ctx, sx(x), sy(24), tip.base, sw(2), sw(2));
    }
    return true;
  }
  if (bh === 'long_box_braids') {
    for (let x = -7; x <= 7; x += 2) {
      px(ctx, sx(x), sy(15), INK, sw(2), sw(16));
      px(ctx, sx(x), sy(16), x % 4 === 0 ? hair.base : hair.shadow, sw(1), sw(14));
      px(ctx, sx(x), sy(29), '#eab308', sw(2), sw(1));
    }
    return true;
  }
  if (bh === 'tapered_fade') {
    if (isUp) {
      px(ctx, sx(-5), sy(16), hair.shadow, sw(10), sw(2));
      px(ctx, sx(-4), sy(18), hair.deep, sw(8), sw(1));
    }
    return true;
  }
  if (bh === 'sponge_crown') {
    fillEllipse(ctx, cx, sy(11), sw(8), sw(6), hair.base);
    if (isUp) {
      for (let x = -5; x <= 5; x += 2) {
        px(ctx, sx(x), sy(14), hair.shadow, sw(1), sw(3));
      }
    }
    return true;
  }
  if (bh === 'full_afro') {
    fillEllipse(ctx, cx, sy(11), sw(11), sw(9), hair.deep);
    fillEllipse(ctx, cx, sy(10), sw(10), sw(7.5), hair.base);
    px(ctx, sx(-6), sy(5), hair.light, sw(10), sw(2));
    return true;
  }
  if (bh === 'feathered_wings') {
    drawCurvedHairSpike(ctx, sx(-5), sy(14), sx(-13), sy(12), sx(-15), sy(16), 2.0 * s, INK, hair.deep, hair.base, hair.light);
    drawCurvedHairSpike(ctx, sx(5), sy(14), sx(13), sy(12), sx(15), sy(16), 2.0 * s, INK, hair.deep, hair.base, hair.light);
    return true;
  }
  if (bh === 'silver_spiked_back') {
    drawCurvedHairSpike(ctx, sx(-5), sy(14), sx(-13), sy(12), sx(-15), sy(16), 2.0 * s, INK, hair.deep, tip.base, hair.light);
    drawCurvedHairSpike(ctx, sx(5), sy(14), sx(13), sy(12), sx(15), sy(16), 2.0 * s, INK, hair.deep, tip.base, hair.light);
    drawCurvedHairSpike(ctx, sx(-5), sy(18), sx(-11), sy(20), sx(-13), sy(23), 1.6 * s, INK, hair.deep, hair.shadow, tip.base);
    drawCurvedHairSpike(ctx, sx(5), sy(18), sx(11), sy(20), sx(13), sy(23), 1.6 * s, INK, hair.deep, hair.shadow, tip.base);
    return true;
  }
  if (bh === 'crimson_cape_mane') {
    px(ctx, sx(-9), sy(15), INK, sw(18), sw(16));
    px(ctx, sx(-8), sy(16), hair.shadow, sw(16), sw(14));
    px(ctx, sx(-6), sy(16), hair.base, sw(12), sw(11));
    px(ctx, sx(-7), sy(28), tip.base, sw(14), sw(3));
    return true;
  }
  return false;
}

/* ==================== LAYERED UNDERSHIRT COLLAR & CHEST (14 UNIQUE) ==================== */
export function drawUndershirtLayer(
  ctx: CanvasRenderingContext2D,
  a: CharacterAppearance,
  cx: number,
  torsoTopY: number,
  scale: 1 | 1.33,
  isUp = false
): void {
  const s = scale > 1.1 ? 1.33 : 1;
  const uId: UndershirtStyleId = a.undershirtStyle ?? 'crew_tee';
  const uCfg = resolveSlotColors(a, 'undershirt', a.undershirtColor || a.shirtColor, a.topTrimColor);
  const sh = makeMaterialRamp(uCfg.primary, uCfg.material, false);
  const tr = makeRamp(uCfg.secondary, false);
  const skin = makeRamp(a.skinTone, true);
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(torsoTopY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (isUp) {
    if (uId === 'hooded_under') {
      px(ctx, sx(-3), sy(0), sh.base, sw(6), sw(3));
      px(ctx, sx(-2), sy(1), sh.shadow, sw(4), sw(2));
    } else if (uId === 'turtleneck' || uId === 'high_collar') {
      px(ctx, sx(-2), sy(0), sh.shadow, sw(4), sw(2));
    }
    return;
  }

  px(ctx, sx(-2), sy(2), INK, sw(4), sw(6));
  px(ctx, sx(-1), sy(2), sh.base, sw(2), sw(6));
  applyMaterialTexture(ctx, sx(-1), sy(2), sw(2), sw(5), sh, uCfg.material);

  if (uId === 'crew_tee') {
    px(ctx, sx(-2), sy(2), sh.shadow, sw(4), sw(1));
  } else if (uId === 'v_neck') {
    px(ctx, sx(-2), sy(2), skin.base, sw(4), sw(2));
    px(ctx, sx(-1), sy(4), skin.shadow, sw(2), sw(1));
  } else if (uId === 'turtleneck') {
    px(ctx, sx(-2), sy(0), sh.shadow, sw(4), sw(3));
    px(ctx, sx(-1), sy(1), sh.light, sw(2), sw(1));
  } else if (uId === 'ribbed_tank') {
    px(ctx, sx(-2), sy(2), skin.base, sw(4), sw(3));
    px(ctx, sx(-2), sy(5), sh.light, sw(4), sw(3));
  } else if (uId === 'dress_shirt') {
    px(ctx, sx(-2), sy(1), '#ffffff', sw(4), sw(2));
    px(ctx, sx(-1), sy(3), sh.base, sw(2), sw(5));
    px(ctx, sx(0), sy(4), '#cbd5e1', sw(1), sw(1));
    px(ctx, sx(0), sy(6), '#cbd5e1', sw(1), sw(1));
  } else if (uId === 'mock_zip') {
    px(ctx, sx(-2), sy(1), sh.base, sw(4), sw(2));
    px(ctx, sx(0), sy(2), '#e2e8f0', sw(1), sw(4));
  } else if (uId === 'compression_mesh') {
    px(ctx, sx(-2), sy(2), '#0f172a', sw(4), sw(6));
    px(ctx, sx(-1), sy(3), '#38bdf8', sw(2), sw(1));
    px(ctx, sx(-1), sy(5), '#38bdf8', sw(2), sw(1));
  } else if (uId === 'lace_camisole') {
    px(ctx, sx(-2), sy(2), skin.base, sw(4), sw(2));
    px(ctx, sx(-2), sy(4), tr.light, sw(4), sw(1));
    px(ctx, sx(-1), sy(5), sh.base, sw(2), sw(3));
  } else if (uId === 'raglan_long') {
    px(ctx, sx(-3), sy(2), tr.base, sw(1), sw(5));
    px(ctx, sx(2), sy(2), tr.base, sw(1), sw(5));
  } else if (uId === 'harness_under') {
    px(ctx, sx(-2), sy(2), skin.base, sw(4), sw(5));
    px(ctx, sx(-2), sy(3), '#1e293b', sw(1), sw(4));
    px(ctx, sx(1), sy(3), '#1e293b', sw(1), sw(4));
    px(ctx, sx(-1), sy(5), '#facc15', sw(2), sw(1));
  } else if (uId === 'high_collar') {
    px(ctx, sx(-3), sy(0), tr.base, sw(6), sw(2));
    px(ctx, sx(-1), sy(2), sh.light, sw(2), sw(5));
  } else if (uId === 'hooded_under') {
    px(ctx, sx(-3), sy(1), sh.light, sw(6), sw(2));
    px(ctx, sx(-1), sy(3), '#ffffff', sw(1), sw(3));
    px(ctx, sx(1), sy(3), '#ffffff', sw(1), sw(3));
  } else if (uId === 'cropped_bandeau') {
    px(ctx, sx(-2), sy(2), skin.base, sw(4), sw(2));
    px(ctx, sx(-2), sy(4), sh.base, sw(4), sw(2));
    px(ctx, sx(-2), sy(6), skin.base, sw(4), sw(2));
  } else if (uId === 'striped_sailor_tee') {
    px(ctx, sx(-2), sy(2), '#f8fafc', sw(4), sw(6));
    px(ctx, sx(-2), sy(3), '#1d4ed8', sw(4), sw(1));
    px(ctx, sx(-2), sy(5), '#1d4ed8', sw(4), sw(1));
    px(ctx, sx(-2), sy(7), '#1d4ed8', sw(4), sw(1));
  }
}

/* ==================== TORSO TOP (27 UNIQUE) + OUTERWEAR JACKET (26 UNIQUE) ==================== */
export function drawTopAndJacketDetail(
  ctx: CanvasRenderingContext2D,
  a: CharacterAppearance,
  cx: number,
  torsoTopY: number,
  scale: 1 | 1.33,
  isUp = false
): void {
  const s = scale > 1.1 ? 1.33 : 1;
  const topCfg = resolveSlotColors(a, 'top', a.topColor, a.topTrimColor);
  const top = makeMaterialRamp(topCfg.primary, topCfg.material, false);
  const trim = makeRamp(topCfg.secondary, false);
  const uCfg = resolveSlotColors(a, 'undershirt', a.undershirtColor || a.shirtColor, a.topTrimColor);
  const shirt = makeMaterialRamp(uCfg.primary, uCfg.material, false);
  const jacCfg = resolveSlotColors(a, 'jacket', a.jacketColor || a.topColor, a.topTrimColor);
  const jac = makeMaterialRamp(jacCfg.primary, jacCfg.material, false);
  const skin = makeRamp(a.skinTone, true);

  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(torsoTopY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (!isUp) {
    drawUndershirtLayer(ctx, a, cx, torsoTopY, scale, false);
    applyMaterialTexture(ctx, sx(-4), sy(2), sw(8), sw(5), top, topCfg.material);

    if (a.topStyle === 'slifer_jacket') {
      px(ctx, sx(-4), sy(2), top.base, sw(2), sw(6));
      px(ctx, sx(2), sy(2), top.base, sw(2), sw(6));
      px(ctx, sx(-3), sy(2), trim.light, sw(1), sw(5));
      px(ctx, sx(2), sy(2), trim.light, sw(1), sw(5));
    } else if (a.topStyle === 'ra_blazer') {
      px(ctx, sx(-3), sy(2), top.base, sw(6), sw(6));
      px(ctx, sx(-2), sy(3), '#facc15', sw(1), sw(1));
      px(ctx, sx(1), sy(3), '#facc15', sw(1), sw(1));
      px(ctx, sx(-1), sy(5), trim.base, sw(2), sw(3));
    } else if (a.topStyle === 'obelisk_coat') {
      px(ctx, sx(-5), sy(0), trim.base, sw(10), sw(2));
      px(ctx, sx(-1), sy(2), '#facc15', sw(2), sw(6));
      px(ctx, sx(-4), sy(3), trim.light, sw(1), sw(4));
      px(ctx, sx(3), sy(3), trim.light, sw(1), sw(4));
    } else if (a.topStyle === 'open_collar') {
      px(ctx, sx(-3), sy(1), trim.light, sw(2), sw(2));
      px(ctx, sx(1), sy(1), trim.light, sw(2), sw(2));
      px(ctx, sx(-1), sy(3), shirt.base, sw(2), sw(4));
    } else if (a.topStyle === 'academy_vest') {
      px(ctx, sx(-4), sy(2), top.base, sw(8), sw(6));
      px(ctx, sx(-2), sy(1), '#ffffff', sw(4), sw(2));
      px(ctx, sx(-3), sy(2), trim.light, sw(1), sw(2));
      px(ctx, sx(2), sy(2), trim.light, sw(1), sw(2));
    } else if (a.topStyle === 'sleeveless_jacket') {
      px(ctx, sx(-5), sy(1), skin.base, sw(1), sw(7));
      px(ctx, sx(4), sy(1), skin.base, sw(1), sw(7));
      px(ctx, sx(-4), sy(1), trim.base, sw(1), sw(7));
      px(ctx, sx(3), sy(1), trim.base, sw(1), sw(7));
    } else if (a.topStyle === 'long_trench') {
      px(ctx, sx(-4), sy(1), top.shadow, sw(2), sw(7));
      px(ctx, sx(2), sy(1), top.shadow, sw(2), sw(7));
      px(ctx, sx(-3), sy(2), trim.base, sw(1), sw(5));
      px(ctx, sx(2), sy(2), trim.base, sw(1), sw(5));
      px(ctx, sx(-3), sy(5), '#e2e8f0', sw(1), sw(1));
      px(ctx, sx(2), sy(5), '#e2e8f0', sw(1), sw(1));
    } else if (a.topStyle === 'hoodie') {
      px(ctx, sx(-4), sy(1), top.light, sw(8), sw(6));
      px(ctx, sx(-2), sy(2), '#ffffff', sw(1), sw(3));
      px(ctx, sx(1), sy(2), '#ffffff', sw(1), sw(3));
      px(ctx, sx(-3), sy(6), top.shadow, sw(6), sw(2)); // kangaroo pocket
    } else if (a.topStyle === 'street_jacket') {
      px(ctx, sx(-4), sy(1), trim.base, sw(8), sw(1));
      px(ctx, sx(0), sy(2), '#cbd5e1', sw(1), sw(6));
      px(ctx, sx(-4), sy(7), trim.base, sw(8), sw(1));
    } else if (a.topStyle === 'capelet_blazer') {
      // Shoulder capelet cloak drape across collar
      px(ctx, sx(-6), sy(1), top.light, sw(12), sw(3));
      px(ctx, sx(-6), sy(4), trim.base, sw(12), sw(1));
      px(ctx, sx(-1), sy(2), '#facc15', sw(2), sw(1));
    } else if (a.topStyle === 'cropped_jacket') {
      // Short cropped jacket showing undershirt midriff below
      px(ctx, sx(-4), sy(1), top.base, sw(8), sw(4));
      px(ctx, sx(-4), sy(5), trim.base, sw(8), sw(1));
      px(ctx, sx(-4), sy(6), shirt.base, sw(8), sw(2));
    } else if (a.topStyle === 'turtleneck') {
      px(ctx, sx(-2), sy(0), top.shadow, sw(4), sw(2));
      px(ctx, sx(-4), sy(2), top.base, sw(8), sw(6));
    } else if (a.topStyle === 'dress_shirt') {
      px(ctx, sx(-4), sy(1), shirt.base, sw(8), sw(7));
      px(ctx, sx(-2), sy(1), '#ffffff', sw(4), sw(1));
      px(ctx, sx(0), sy(2), '#cbd5e1', sw(1), sw(5));
    } else if (a.topStyle === 'graphic_tee') {
      px(ctx, sx(-4), sy(2), top.base, sw(8), sw(6));
      px(ctx, sx(-2), sy(4), trim.light, sw(4), sw(2));
      px(ctx, sx(-1), sy(3), '#facc15', sw(2), sw(1));
    } else if (a.topStyle === 'polo_shirt') {
      px(ctx, sx(-4), sy(1), top.base, sw(8), sw(7));
      px(ctx, sx(-2), sy(1), trim.base, sw(4), sw(2));
      px(ctx, sx(0), sy(3), '#ffffff', sw(1), sw(2));
    } else if (a.topStyle === 'tank_top') {
      px(ctx, sx(-5), sy(1), skin.base, sw(2), sw(7));
      px(ctx, sx(3), sy(1), skin.base, sw(2), sw(7));
      px(ctx, sx(-3), sy(1), top.base, sw(6), sw(7));
      px(ctx, sx(-2), sy(1), skin.base, sw(4), sw(2));
    } else if (a.topStyle === 'henley_shirt') {
      px(ctx, sx(-4), sy(1), top.base, sw(8), sw(7));
      px(ctx, sx(-1), sy(1), trim.light, sw(2), sw(4));
      px(ctx, sx(0), sy(2), '#f8fafc', sw(1), sw(1));
      px(ctx, sx(0), sy(4), '#f8fafc', sw(1), sw(1));
    } else if (a.topStyle === 'crop_tee') {
      px(ctx, sx(-4), sy(2), top.base, sw(8), sw(4));
      px(ctx, sx(-4), sy(6), skin.base, sw(8), sw(2));
    } else if (a.topStyle === 'flannel_shirt') {
      for (let ry = 2; ry <= 7; ry += 2) {
        px(ctx, sx(-4), sy(ry), trim.shadow, sw(8), sw(1));
      }
      px(ctx, sx(-2), sy(2), shirt.base, sw(4), sw(6));
    } else if (a.topStyle === 'striped_sweater') {
      for (let ry = 2; ry <= 7; ry += 2) {
        px(ctx, sx(-4), sy(ry), trim.light, sw(8), sw(1));
      }
    } else if (a.topStyle === 'kimono_top') {
      px(ctx, sx(-3), sy(1), trim.base, sw(2), sw(6));
      px(ctx, sx(1), sy(1), trim.base, sw(2), sw(6));
      px(ctx, sx(-1), sy(3), trim.light, sw(2), sw(4));
    } else if (a.topStyle === 'sailor_blouse') {
      px(ctx, sx(-5), sy(1), trim.base, sw(10), sw(2));
      px(ctx, sx(-2), sy(3), '#dc2626', sw(4), sw(2));
    } else if (a.topStyle === 'corset_top') {
      px(ctx, sx(-2), sy(3), '#0f172a', sw(4), sw(5));
      for (let ry = 3; ry <= 6; ry += 2) {
        px(ctx, sx(-1), sy(ry), trim.light, sw(2), sw(1));
      }
    } else if (a.topStyle === 'jersey_top') {
      px(ctx, sx(-2), sy(3), '#ffffff', sw(4), sw(3));
      px(ctx, sx(-1), sy(4), trim.base, sw(2), sw(2));
    } else if (a.topStyle === 'duel_tunic') {
      // Chevron duel armor chestplate tabard
      px(ctx, sx(-4), sy(2), trim.base, sw(8), sw(1));
      px(ctx, sx(-3), sy(3), trim.light, sw(6), sw(1));
      px(ctx, sx(-2), sy(4), trim.base, sw(4), sw(2));
      px(ctx, sx(-1), sy(6), '#facc15', sw(2), sw(2));
    } else if (a.topStyle === 'unlock_sacred_mantle') {
      // Ceremonial gold-crested royal mantle
      px(ctx, sx(-6), sy(0), '#facc15', sw(12), sw(2));
      px(ctx, sx(-4), sy(2), '#991b1b', sw(2), sw(6));
      px(ctx, sx(2), sy(2), '#991b1b', sw(2), sw(6));
      px(ctx, sx(-1), sy(3), '#facc15', sw(2), sw(3));
    } else if (a.topStyle === 'unlock_pro_coat') {
      // KaibaCorp flared high collar & silver chest buckles
      px(ctx, sx(-5), sy(-1), trim.base, sw(2), sw(3));
      px(ctx, sx(3), sy(-1), trim.base, sw(2), sw(3));
      px(ctx, sx(-3), sy(3), '#cbd5e1', sw(2), sw(1));
      px(ctx, sx(1), sy(3), '#cbd5e1', sw(2), sw(1));
      px(ctx, sx(-2), sy(5), '#38bdf8', sw(4), sw(1));
    }

    // Overalls bib chest straps render cleanly atop any top!
    if (a.bottomStyle === 'overalls_bottom') {
      const botCol = makeRamp(resolveSlotColors(a, 'bottom', a.bottomColor).primary, false);
      px(ctx, sx(-3), sy(2), botCol.base, sw(1), sw(6));
      px(ctx, sx(2), sy(2), botCol.base, sw(1), sw(6));
      px(ctx, sx(-2), sy(4), botCol.shadow, sw(4), sw(4));
      px(ctx, sx(-3), sy(4), '#facc15', sw(1), sw(1));
      px(ctx, sx(2), sy(4), '#facc15', sw(1), sw(1));
    }
  } else {
    drawUndershirtLayer(ctx, a, cx, torsoTopY, scale, true);
  }

  const j = a.jacketStyle;
  if (!j || j === 'none') return;

  px(ctx, sx(-6), sy(0), INK, sw(12), sw(1));
  px(ctx, sx(-5), sy(1), jac.base, sw(3), sw(7));
  px(ctx, sx(2), sy(1), jac.base, sw(3), sw(7));
  px(ctx, sx(-5), sy(1), jac.light, sw(2), sw(2));
  px(ctx, sx(3), sy(1), jac.light, sw(2), sw(2));
  applyMaterialTexture(ctx, sx(-5), sy(2), sw(3), sw(5), jac, jacCfg.material);
  applyMaterialTexture(ctx, sx(2), sy(2), sw(3), sw(5), jac, jacCfg.material);

  if (j === 'varsity_jacket') {
    px(ctx, sx(-5), sy(1), '#f8fafc', sw(2), sw(4));
    px(ctx, sx(3), sy(1), '#f8fafc', sw(2), sw(4));
    px(ctx, sx(-5), sy(7), trim.base, sw(10), sw(1));
  } else if (j === 'academy_blazer') {
    px(ctx, sx(-4), sy(2), trim.base, sw(1), sw(5));
    px(ctx, sx(3), sy(2), trim.base, sw(1), sw(5));
    px(ctx, sx(-1), sy(5), '#facc15', sw(1), sw(1));
  } else if (j === 'denim_jacket') {
    px(ctx, sx(-4), sy(2), '#93c5fd', sw(2), sw(2));
    px(ctx, sx(2), sy(2), '#93c5fd', sw(2), sw(2));
    px(ctx, sx(-4), sy(3), '#d97706', sw(1), sw(1));
    px(ctx, sx(3), sy(3), '#d97706', sw(1), sw(1));
  } else if (j === 'leather_biker') {
    px(ctx, sx(-3), sy(2), '#cbd5e1', sw(1), sw(5));
    px(ctx, sx(2), sy(2), '#cbd5e1', sw(1), sw(1));
    px(ctx, sx(-4), sy(4), '#e2e8f0', sw(1), sw(1));
    px(ctx, sx(-5), sy(7), '#94a3b8', sw(3), sw(1));
  } else if (j === 'moto_vest') {
    // Sleeveless notched biker vest with diagonal zip and silver lapel studs
    px(ctx, sx(-5), sy(1), jac.deep, sw(3), sw(6));
    px(ctx, sx(2), sy(1), jac.deep, sw(3), sw(6));
    px(ctx, sx(-4), sy(1), '#ffffff', sw(1), sw(1));
    px(ctx, sx(3), sy(1), '#ffffff', sw(1), sw(1));
    px(ctx, sx(-3), sy(3), '#cbd5e1', sw(1), sw(3));
  } else if (j === 'bomber_coat') {
    px(ctx, sx(-5), sy(0), '#1e293b', sw(10), sw(1));
    px(ctx, sx(-5), sy(7), '#1e293b', sw(10), sw(1));
    px(ctx, sx(-4), sy(3), '#f97316', sw(1), sw(2));
  } else if (j === 'cropped_bolero') {
    px(ctx, sx(-5), sy(1), jac.base, sw(3), sw(4));
    px(ctx, sx(2), sy(1), jac.base, sw(3), sw(4));
    px(ctx, sx(-4), sy(4), '#facc15', sw(2), sw(1));
    px(ctx, sx(2), sy(4), '#facc15', sw(2), sw(1));
  } else if (j === 'cropped_hoodie') {
    px(ctx, sx(-5), sy(1), jac.base, sw(3), sw(4));
    px(ctx, sx(2), sy(1), jac.base, sw(3), sw(4));
    px(ctx, sx(-5), sy(5), '#f8fafc', sw(10), sw(1));
    px(ctx, sx(-1), sy(2), '#f8fafc', sw(1), sw(3));
    px(ctx, sx(1), sy(2), '#f8fafc', sw(1), sw(3));
  } else if (j === 'fur_collar_coat') {
    px(ctx, sx(-6), sy(0), '#f8fafc', sw(12), sw(2));
    px(ctx, sx(-5), sy(1), '#cbd5e1', sw(10), sw(1));
  } else if (j === 'double_breasted') {
    px(ctx, sx(-3), sy(2), '#facc15', sw(1), sw(1));
    px(ctx, sx(2), sy(2), '#facc15', sw(1), sw(1));
    px(ctx, sx(-3), sy(5), '#facc15', sw(1), sw(1));
    px(ctx, sx(2), sy(5), '#facc15', sw(1), sw(1));
  } else if (j === 'military_tunic') {
    px(ctx, sx(-6), sy(0), '#facc15', sw(3), sw(1)); // epaulets
    px(ctx, sx(3), sy(0), '#facc15', sw(3), sw(1));
    px(ctx, sx(-3), sy(2), '#facc15', sw(1), sw(5));
    px(ctx, sx(2), sy(2), '#facc15', sw(1), sw(5));
    px(ctx, sx(-2), sy(4), trim.base, sw(4), sw(1));
  } else if (j === 'tactical_vest') {
    px(ctx, sx(-4), sy(2), jac.shadow, sw(3), sw(5));
    px(ctx, sx(1), sy(2), jac.shadow, sw(3), sw(5));
    px(ctx, sx(-4), sy(4), '#facc15', sw(2), sw(1));
    px(ctx, sx(2), sy(4), '#facc15', sw(2), sw(1));
  } else if (j === 'sleeveless_puffer') {
    // Horizontal quilted puffer baffle rows
    px(ctx, sx(-5), sy(2), jac.light, sw(3), sw(1));
    px(ctx, sx(2), sy(2), jac.light, sw(3), sw(1));
    px(ctx, sx(-5), sy(4), jac.shadow, sw(3), sw(1));
    px(ctx, sx(2), sy(4), jac.shadow, sw(3), sw(1));
    px(ctx, sx(-5), sy(6), jac.light, sw(3), sw(1));
    px(ctx, sx(2), sy(6), jac.light, sw(3), sw(1));
  } else if (j === 'lab_coat') {
    px(ctx, sx(-5), sy(1), '#f8fafc', sw(3), sw(7));
    px(ctx, sx(2), sy(1), '#f8fafc', sw(3), sw(7));
    px(ctx, sx(-4), sy(5), '#94a3b8', sw(2), sw(2)); // coat pocket
  } else if (j === 'cardigan_knit') {
    px(ctx, sx(-5), sy(1), jac.base, sw(3), sw(7));
    px(ctx, sx(2), sy(1), jac.base, sw(3), sw(7));
    px(ctx, sx(-2), sy(4), '#e2e8f0', sw(1), sw(3));
  } else if (j === 'haori_coat') {
    px(ctx, sx(-5), sy(1), jac.base, sw(3), sw(8));
    px(ctx, sx(2), sy(1), jac.base, sw(3), sw(8));
    px(ctx, sx(-2), sy(4), '#f8fafc', sw(4), sw(1)); // haori-himo tie
  } else if (j === 'rain_parka') {
    px(ctx, sx(-5), sy(0), jac.light, sw(10), sw(2));
    px(ctx, sx(-1), sy(2), trim.base, sw(2), sw(6));
    px(ctx, sx(-5), sy(6), trim.base, sw(3), sw(1));
    px(ctx, sx(2), sy(6), trim.base, sw(3), sw(1));
  } else if (j === 'long_duster') {
    px(ctx, sx(-5), sy(1), jac.shadow, sw(3), sw(8));
    px(ctx, sx(2), sy(1), jac.shadow, sw(3), sw(8));
    px(ctx, sx(-4), sy(1), trim.light, sw(1), sw(7));
    px(ctx, sx(3), sy(1), trim.light, sw(1), sw(7));
  } else if (j === 'trench_open') {
    px(ctx, sx(-5), sy(1), jac.base, sw(3), sw(8));
    px(ctx, sx(2), sy(1), jac.base, sw(3), sw(8));
    px(ctx, sx(-5), sy(2), jac.light, sw(3), sw(2)); // storm flaps
    px(ctx, sx(2), sy(2), jac.light, sw(3), sw(2));
    px(ctx, sx(-5), sy(6), '#d97706', sw(10), sw(1)); // trench waist belt
  } else if (j === 'champion_mantle') {
    px(ctx, sx(-6), sy(0), '#facc15', sw(12), sw(2));
    px(ctx, sx(-5), sy(2), '#fef08a', sw(2), sw(1));
    px(ctx, sx(3), sy(2), '#fef08a', sw(2), sw(1));
    px(ctx, sx(-4), sy(4), '#facc15', sw(8), sw(1));
  } else if (j === 'shoulder_cape') {
    px(ctx, sx(-6), sy(0), jac.light, sw(5), sw(5));
    px(ctx, sx(2), sy(0), trim.base, sw(4), sw(2));
    px(ctx, sx(-3), sy(2), '#facc15', sw(6), sw(1));
  } else if (j === 'gothic_tailcoat') {
    px(ctx, sx(-5), sy(0), '#7f1d32', sw(2), sw(4));
    px(ctx, sx(3), sy(0), '#7f1d32', sw(2), sw(4));
    px(ctx, sx(-4), sy(3), '#f8fafc', sw(1), sw(1));
    px(ctx, sx(3), sy(3), '#f8fafc', sw(1), sw(1));
  } else if (j === 'windbreaker') {
    px(ctx, sx(-5), sy(2), trim.base, sw(10), sw(1));
    px(ctx, sx(-4), sy(3), trim.light, sw(8), sw(1));
    px(ctx, sx(-3), sy(4), trim.base, sw(6), sw(1)); // chevron V
  } else if (j === 'track_zip') {
    px(ctx, sx(-5), sy(0), trim.base, sw(10), sw(1));
    px(ctx, sx(0), sy(1), '#f8fafc', sw(1), sw(7));
    px(ctx, sx(-5), sy(3), '#f8fafc', sw(1), sw(4));
    px(ctx, sx(4), sy(3), '#f8fafc', sw(1), sw(4));
  } else if (j === 'hooded_poncho') {
    px(ctx, sx(-6), sy(1), jac.base, sw(12), sw(6));
    px(ctx, sx(-5), sy(5), trim.base, sw(10), sw(1));
    px(ctx, sx(-6), sy(7), jac.shadow, sw(12), sw(1));
  }
}

/* ==================== DISTINCT SKIRT SILHOUETTES (ALL 8 UNIQUE) ==================== */
export function drawSkirtSilhouette(
  ctx: CanvasRenderingContext2D,
  bottomStyle: BottomStyleId,
  cx: number,
  topY: number,
  bot: ColorRamp,
  trimColor: string,
  isDuel: boolean
): void {
  const tr = makeRamp(trimColor, false);
  const skH =
    bottomStyle === 'long_skirt' || bottomStyle === 'pencil_slit_skirt'
      ? isDuel ? 9 : 7
      : bottomStyle === 'mini_skirt'
        ? isDuel ? 4 : 3
        : isDuel ? 6 : 5;
  const baseW = isDuel ? 14 : 10;

  for (let i = 0; i < skH; i++) {
    let w = baseW + i * 2;
    if (bottomStyle === 'pencil_slit_skirt') {
      w = baseW;
    } else if (bottomStyle === 'a_line_skirt') {
      w = baseW + Math.floor(i * 1.4);
    } else if (bottomStyle === 'layered_skirt') {
      w = baseW + (i > 2 ? (i + 1) * 2 : i * 2);
    }
    const sx = cx - Math.floor(w / 2);
    const sy = topY + i;
    px(ctx, sx - 1, sy, INK, 1, 1);
    px(ctx, sx, sy, bot.base, w, 1);
    px(ctx, sx, sy, bot.shadow, 2, 1);
    px(ctx, sx + w, sy, INK, 1, 1);

    if (bottomStyle === 'pleated_skirt') {
      px(ctx, cx - (isDuel ? 3 : 2), sy, bot.deep, 1, 1);
      px(ctx, cx + (isDuel ? 3 : 2), sy, bot.deep, 1, 1);
      if (i === skH - 2) px(ctx, sx, sy, trimColor, w, 1);
    } else if (bottomStyle === 'box_pleat_skirt') {
      px(ctx, cx - 1, sy, bot.deep, 2, 1);
      px(ctx, sx + 2, sy, bot.light, 1, 1);
      px(ctx, sx + w - 3, sy, bot.light, 1, 1);
    } else if (bottomStyle === 'mini_skirt') {
      if (i === 0) px(ctx, sx, sy, trimColor, w, 1);
      if (i === skH - 1) px(ctx, sx, sy, '#f8fafc', w, 1);
    } else if (bottomStyle === 'a_line_skirt') {
      if (i % 2 === 0) px(ctx, cx, sy, '#facc15', 1, 1);
    } else if (bottomStyle === 'layered_skirt') {
      if (i === 2 || i === skH - 1) px(ctx, sx, sy, tr.light, w, 1);
    } else if (bottomStyle === 'pencil_slit_skirt') {
      if (i >= skH - 3) px(ctx, sx + w - 3, sy, '#f7c99b', 2, 1); // side slit
    } else if (bottomStyle === 'asym_wrap_skirt') {
      const cutX = sx + Math.floor((w * (i + 1)) / skH);
      px(ctx, cutX - 1, sy, trimColor, 2, 1);
    } else if (bottomStyle === 'long_skirt') {
      if (i === skH - 2) px(ctx, sx, sy, tr.light, w, 1);
    }
    if (i === skH - 1) px(ctx, sx - 1, sy, INK, w + 2, 1);
  }
}

/* ==================== DISTINCT PANTS & SHORTS PATTERNS (ALL 51 UNIQUE) ==================== */
export function drawExtraLegPattern(
  ctx: CanvasRenderingContext2D,
  bottomStyle: BottomStyleId,
  lx: number,
  y: number,
  w: number,
  trimColor: string,
  botRamp: ColorRamp,
  side: -1 | 1,
  isDuelScale: boolean,
  rowIdx = 0,
  totalRows = 6
): void {
  const midRow = Math.floor(totalRows / 2);
  if (bottomStyle === 'track_pants' || bottomStyle === 'track_shorts') {
    px(ctx, lx + (side < 0 ? 0 : w - 1), y, '#f8fafc', 1, 1);
  } else if (bottomStyle === 'stripe_track_shorts') {
    px(ctx, lx + (side < 0 ? 0 : w - 1), y, '#facc15', 1, 1);
    px(ctx, lx + (side < 0 ? 1 : w - 2), y, '#f8fafc', 1, 1);
  } else if (bottomStyle === 'striped_trousers') {
    px(ctx, lx + (side < 0 ? 0 : w - 1), y, trimColor, 1, 1);
  } else if (bottomStyle === 'ripped_jeans' && (isDuelScale ? y === 47 || y === 48 : y === 35 || y === 36)) {
    px(ctx, lx + 1, y, '#f7c99b', Math.max(1, w - 2), 1);
  } else if (bottomStyle === 'patchwork_jeans' && (y % 3 === 0)) {
    px(ctx, lx + 1, y, mixHex(botRamp.base, '#f8fafc', 0.35), Math.max(1, w - 2), 1);
  } else if (bottomStyle === 'pinstripe_slacks') {
    px(ctx, lx + Math.floor(w / 2), y, '#e2e8f0', 1, 1);
  } else if (bottomStyle === 'formal_tux_pants') {
    px(ctx, lx + (side < 0 ? 0 : w - 1), y, '#f8fafc', 1, 1);
  } else if (bottomStyle === 'tapered_slacks' || bottomStyle === 'skinny_denim') {
    if (bottomStyle === 'skinny_denim' && rowIdx === 0) px(ctx, lx, y, '#d97706', w, 1);
    if (rowIdx >= totalRows - 2) px(ctx, lx + (side < 0 ? 0 : w - 1), y, INK, 1, 1);
  } else if (bottomStyle === 'wide_trousers' || bottomStyle === 'hakama_pants' || (bottomStyle === 'bell_bottoms' && rowIdx >= totalRows - 2)) {
    px(ctx, lx - 1, y, botRamp.base, 1, 1);
    px(ctx, lx + w, y, botRamp.shadow, 1, 1);
    if (bottomStyle === 'hakama_pants') px(ctx, lx + Math.floor(w / 2), y, botRamp.deep, 1, 1);
  } else if (bottomStyle === 'pleated_slacks' || bottomStyle === 'chinos' || bottomStyle === 'linen_trousers') {
    if (rowIdx < 2) px(ctx, lx + 1, y, bottomStyle === 'chinos' ? '#d97706' : botRamp.deep, 1, 1);
    if (bottomStyle === 'linen_trousers' && rowIdx === totalRows - 1) px(ctx, lx, y, botRamp.light, w, 1);
  } else if (bottomStyle === 'high_waist_pants' && rowIdx === 0) {
    px(ctx, lx, y - 1, botRamp.base, w, 1);
    px(ctx, lx, y, trimColor, w, 1);
  } else if (bottomStyle === 'cargo_pants' || bottomStyle === 'cargo_shorts') {
    if (rowIdx >= 1 && rowIdx <= 3) px(ctx, lx + (side < 0 ? -1 : w), y, botRamp.shadow, 1, 1);
  } else if (bottomStyle === 'utility_bdu') {
    if (rowIdx === midRow || rowIdx === midRow + 1) px(ctx, lx + 1, y, botRamp.deep, Math.max(1, w - 2), 1);
  } else if (bottomStyle === 'combat_fatigues' || bottomStyle === 'combat_shorts') {
    if (rowIdx === 2) px(ctx, lx, y, '#1e293b', w, 1);
    if (rowIdx === 2 && side > 0) px(ctx, lx + 1, y, '#facc15', 1, 1);
  } else if (bottomStyle === 'parachute_pants' || bottomStyle === 'joggers') {
    if (rowIdx === totalRows - 1) px(ctx, lx, y, trimColor, w, 1);
    if (bottomStyle === 'parachute_pants' && rowIdx === midRow) px(ctx, lx, y, '#0f172a', w, 1);
  } else if (bottomStyle === 'duel_tights' || bottomStyle === 'ribbed_leggings') {
    px(ctx, lx + Math.floor(w / 2), y, bottomStyle === 'ribbed_leggings' ? trimColor : botRamp.light, 1, 1);
  } else if (bottomStyle === 'cuffed_jeans' || bottomStyle === 'denim_shorts' || bottomStyle === 'cuffed_shorts') {
    if (rowIdx === totalRows - 1) px(ctx, lx, y, '#cbd5e1', w, 1);
  } else if (bottomStyle === 'vintage_cutoffs' && rowIdx === totalRows - 1) {
    px(ctx, lx + 1, y, '#f8fafc', 1, 1);
    px(ctx, lx + w - 2, y, '#f8fafc', 1, 1);
  } else if (bottomStyle === 'camo_shorts' && ((lx + y) % 3 === 0)) {
    px(ctx, lx + 1, y, '#365314', Math.max(1, w - 2), 1);
  } else if (bottomStyle === 'plaid_shorts' && (y % 2 === 0)) {
    px(ctx, lx, y, trimColor, w, 1);
  } else if (bottomStyle === 'board_shorts' && rowIdx === 1) {
    px(ctx, lx, y, '#fde047', w, 1);
  } else if (bottomStyle === 'boxing_shorts' && rowIdx === 0) {
    px(ctx, lx, y, '#facc15', w, 1);
  } else if (bottomStyle === 'sailor_shorts' && rowIdx === 1) {
    px(ctx, lx + (side < 0 ? 1 : w - 2), y, '#f8fafc', 1, 1);
  } else if (bottomStyle === 'zip_pocket_shorts' && rowIdx === 1) {
    px(ctx, lx + (side < 0 ? 0 : w - 1), y, '#cbd5e1', 1, 2);
  } else if (bottomStyle === 'duel_runner_shorts' && rowIdx === totalRows - 1) {
    px(ctx, lx, y, '#38bdf8', w, 1);
  } else if (bottomStyle === 'gym_mesh_shorts' && (lx % 2 === 0)) {
    px(ctx, lx, y, botRamp.shadow, 1, 1);
  } else if (bottomStyle === 'bike_shorts' && rowIdx === totalRows - 1) {
    px(ctx, lx, y, botRamp.deep, w, 1);
  } else if (bottomStyle === 'tennis_shorts' || bottomStyle === 'chino_shorts') {
    if (rowIdx === totalRows - 1) px(ctx, lx, y, '#f8fafc', w, 1);
  } else if (bottomStyle === 'bermuda_shorts' || bottomStyle === 'skater_shorts') {
    px(ctx, lx - (side < 0 ? 1 : 0), y, botRamp.base, 1, 1);
  } else if (bottomStyle === 'linen_shorts' && rowIdx === 0) {
    px(ctx, lx + 1, y, '#f8fafc', 2, 1);
  } else if (bottomStyle === 'ribbed_shorts' && (y % 2 === 0)) {
    px(ctx, lx, y, botRamp.light, w, 1);
  }
}

/* ==================== DISTINCT SHOE DETAILS (ALL 25 UNIQUE) ==================== */
export function drawExtraShoeAccent(
  ctx: CanvasRenderingContext2D,
  shoeStyle: ShoeStyleId,
  bx: number,
  by: number,
  shoeRamp: ColorRamp,
  skinRamp: ColorRamp,
  isDuel: boolean
): void {
  const w = isDuel ? 6 : 4;
  if (shoeStyle === 'sandals') {
    px(ctx, bx, by + 2, skinRamp.base, w, 1);
    px(ctx, bx, by + 1, shoeRamp.base, w, 1);
    px(ctx, bx + 1, by + 4, skinRamp.light, w - 2, 1);
  } else if (shoeStyle === 'shinobi_sandals') {
    px(ctx, bx, by + 1, '#e2e8f0', w, 2);
    px(ctx, bx + 1, by + 4, skinRamp.base, w - 2, 1);
  } else if (shoeStyle === 'fur_boots') {
    px(ctx, bx - 1, by, '#f8fafc', w + 2, 2);
  } else if (shoeStyle === 'cyber_greaves') {
    px(ctx, bx + 1, by, '#38bdf8', Math.max(1, w - 2), 2);
    px(ctx, bx, by + 4, '#7dd3fc', w, 1);
  } else if (shoeStyle === 'racing_shoes') {
    px(ctx, bx, by, '#ef4444', w, 1);
    px(ctx, bx + 1, by + 4, '#38bdf8', 2, 1);
  } else if (shoeStyle === 'platform_boots') {
    px(ctx, bx - 1, by + (isDuel ? 6 : 5), '#0f172a', w + 2, 2);
  } else if (shoeStyle === 'tall_boots') {
    px(ctx, bx, by - 2, shoeRamp.base, w, 2);
    px(ctx, bx + 1, by - 1, shoeRamp.light, Math.max(1, w - 2), 1);
  } else if (shoeStyle === 'buckle_boots') {
    px(ctx, bx + 1, by, '#facc15', Math.max(1, w - 2), 1);
    px(ctx, bx + 1, by + 2, '#facc15', Math.max(1, w - 2), 1);
  } else if (shoeStyle === 'stripe_runners') {
    px(ctx, bx, by + 4, '#f8fafc', w, 1);
  } else if (shoeStyle === 'high_tops') {
    px(ctx, bx, by + 1, '#f8fafc', w, 1);
    px(ctx, bx + 1, by + 3, '#f8fafc', 2, 1);
  } else if (shoeStyle === 'western_boots') {
    px(ctx, bx, by, '#d97706', w, 1);
    px(ctx, bx + 1, by + 1, '#facc15', 2, 1);
  } else if (shoeStyle === 'academy_sneakers') {
    px(ctx, bx + 1, by + 4, '#f8fafc', Math.max(1, w - 2), 1);
  } else if (shoeStyle === 'loafers') {
    px(ctx, bx, by + 1, skinRamp.base, w, 1);
    px(ctx, bx + 1, by + 3, '#d97706', 2, 1);
  } else if (shoeStyle === 'combat_boots') {
    px(ctx, bx + 1, by, '#94a3b8', 1, 3);
    px(ctx, bx, by + 5, '#0f172a', w, 1);
  } else if (shoeStyle === 'slip_ons') {
    px(ctx, bx, by + 1, skinRamp.base, w, 1);
    px(ctx, bx, by + 4, '#f8fafc', w, 1);
  } else if (shoeStyle === 'metal_toe') {
    px(ctx, bx + 1, by + 4, '#e2e8f0', Math.max(2, w - 1), 2);
  } else if (shoeStyle === 'ankle_boots') {
    px(ctx, bx, by + 1, shoeRamp.light, w, 1);
  } else if (shoeStyle === 'dress_oxfords') {
    px(ctx, bx, by + 1, skinRamp.base, w, 1);
    px(ctx, bx + 1, by + 3, '#cbd5e1', 1, 1);
  } else if (shoeStyle === 'canvas_chucks') {
    px(ctx, bx + 1, by + 2, '#f8fafc', 2, 2);
    px(ctx, bx, by + 5, '#ffffff', w, 1);
  } else if (shoeStyle === 'tabi_boots') {
    px(ctx, bx, by + 1, '#f8fafc', w, 2);
    px(ctx, bx + Math.floor(w / 2), by + 4, INK, 1, 2);
  } else if (shoeStyle === 'mary_janes') {
    px(ctx, bx, by + 1, '#ffffff', w, 1);
    px(ctx, bx, by + 3, '#facc15', w, 1);
  } else if (shoeStyle === 'wingtips') {
    px(ctx, bx + 1, by + 4, '#f8fafc', Math.max(1, w - 2), 1);
    px(ctx, bx, by + 3, shoeRamp.deep, w, 1);
  } else if (shoeStyle === 'hiking_boots') {
    px(ctx, bx, by, '#78350f', w, 1);
    px(ctx, bx, by + 5, '#a16207', w, 1);
  } else if (shoeStyle === 'skate_shoes') {
    px(ctx, bx, by + 2, shoeRamp.light, w, 2);
    px(ctx, bx, by + 5, '#e2e8f0', w, 1);
  } else if (shoeStyle === 'velcro_kicks') {
    px(ctx, bx, by + 2, '#ffffff', w, 1);
    px(ctx, bx, by + 4, '#facc15', w, 1);
  }
}

/* ==================== DISTINCT GLOVE DETAILS (ALL 25 ACTIVE UNIQUE) ==================== */
export function drawGloveDetail(
  ctx: CanvasRenderingContext2D,
  gloveStyle: GloveStyleId,
  wx: number,
  wy: number,
  fx: number,
  fy: number,
  skin: ColorRamp,
  glove: ColorRamp | null,
  isDuel: boolean
): void {
  if (gloveStyle === 'none' || !glove) return;
  const uw = isDuel ? 4 : 3;
  if (gloveStyle === 'fingerless') {
    px(ctx, fx, fy + (isDuel ? 2 : 1), skin.base, uw, isDuel ? 2 : 1);
  } else if (gloveStyle === 'biker_knuckles') {
    px(ctx, fx, fy + (isDuel ? 2 : 1), skin.base, uw, 1);
    px(ctx, fx, fy, '#e2e8f0', 1, 1);
    px(ctx, fx + uw - 1, fy, '#e2e8f0', 1, 1);
  } else if (gloveStyle === 'mesh_driving') {
    px(ctx, fx, fy + (isDuel ? 2 : 1), skin.base, uw, 1);
    px(ctx, fx + 1, fy, skin.shadow, 1, 1);
  } else if (gloveStyle === 'duelist_cuffs') {
    px(ctx, wx, wy - 1, glove.light, isDuel ? 5 : 4, 2);
    px(ctx, fx, fy + 1, skin.base, uw, isDuel ? 2 : 1);
  } else if (gloveStyle === 'full_leather') {
    px(ctx, fx, fy, glove.highlight, 1, 2);
  } else if (gloveStyle === 'white_formal') {
    px(ctx, wx, wy, '#cbd5e1', isDuel ? 5 : 4, 1);
    px(ctx, fx + 1, fy, '#ffffff', 1, 2);
  } else if (gloveStyle === 'studded_mitts') {
    px(ctx, fx, fy, '#e2e8f0', 1, 1);
    px(ctx, fx + Math.max(1, uw - 2), fy, '#ffffff', 1, 1);
  } else if (gloveStyle === 'knuckle_guards') {
    px(ctx, fx, fy, '#94a3b8', uw, 1);
    px(ctx, wx + 1, wy + 1, '#cbd5e1', 2, 1);
  } else if (gloveStyle === 'chain_cuffs') {
    px(ctx, wx, wy, '#e2e8f0', 1, 2);
    px(ctx, wx + 2, wy, '#cbd5e1', 1, 2);
  } else if (gloveStyle === 'pro_gauntlets') {
    px(ctx, wx, wy, '#facc15', isDuel ? 6 : 4, 1);
  } else if (gloveStyle === 'gold_vambraces') {
    px(ctx, wx, wy - 1, '#facc15', isDuel ? 6 : 4, 3);
    px(ctx, fx, fy, '#fef08a', Math.max(2, uw - 1), 1);
  } else if (gloveStyle === 'champion_wraps') {
    px(ctx, wx, wy, '#dc2626', isDuel ? 5 : 4, 2);
    px(ctx, fx, fy, '#facc15', uw, 1);
  } else if (gloveStyle === 'tech_bands') {
    px(ctx, wx, wy + 1, '#38bdf8', isDuel ? 5 : 3, 1);
  } else if (gloveStyle === 'cyber_bracers') {
    px(ctx, wx, wy - 1, '#0284c7', isDuel ? 5 : 3, 3);
    px(ctx, wx + 1, wy, '#7dd3fc', 2, 1);
  } else if (gloveStyle === 'holo_gauntlets') {
    px(ctx, wx, wy, '#38bdf8', isDuel ? 5 : 3, 2);
    px(ctx, fx, fy, '#7dd3fc', uw, 2);
  } else if (gloveStyle === 'tape_wraps') {
    px(ctx, wx, wy + 1, '#e2e8f0', isDuel ? 5 : 3, 1);
    px(ctx, fx, fy + 1, INK, uw, 1);
  } else if (gloveStyle === 'crimson_wraps') {
    px(ctx, wx, wy + 1, '#dc2626', isDuel ? 5 : 3, 1);
    px(ctx, fx, fy + 1, INK, uw, 1);
  } else if (gloveStyle === 'fur_cuff_gloves') {
    px(ctx, wx, wy, '#f8fafc', isDuel ? 6 : 4, 2);
  } else if (gloveStyle === 'shadow_claws') {
    px(ctx, fx, fy + (isDuel ? 3 : 2), '#a855f7', 1, 2);
    px(ctx, fx + uw - 1, fy + (isDuel ? 3 : 2), '#a855f7', 1, 2);
  } else if (gloveStyle === 'lace_gloves') {
    px(ctx, wx, wy - 1, glove.light, isDuel ? 5 : 3, 1);
    px(ctx, fx + 1, fy + 1, '#f8fafc', 1, 1);
  } else if (gloveStyle === 'velvet_opera') {
    px(ctx, wx, wy - 2, glove.base, isDuel ? 5 : 3, 3);
  } else if (gloveStyle === 'ribbed_armwarmers') {
    px(ctx, wx, wy - 2, glove.light, isDuel ? 5 : 3, 3);
    px(ctx, fx, fy, skin.base, uw, isDuel ? 3 : 2);
  } else if (gloveStyle === 'stripe_sweatbands') {
    px(ctx, wx, wy + 1, '#f8fafc', isDuel ? 5 : 3, 1);
    px(ctx, fx, fy, skin.base, uw, isDuel ? 3 : 2);
  } else if (gloveStyle === 'wool_mittens') {
    px(ctx, fx, fy, '#f8fafc', uw, 1);
    px(ctx, wx, wy, glove.light, isDuel ? 5 : 3, 1);
  } else if (gloveStyle === 'archery_tab') {
    px(ctx, wx, wy, '#92400e', isDuel ? 4 : 3, 2);
    px(ctx, fx, fy, '#d97706', 2, 2);
  }
}

/* ==================== DISTINCT BELT DETAILS (ALL 25 UNIQUE) ==================== */
export function drawBeltDetail(
  ctx: CanvasRenderingContext2D,
  beltStyle: BeltStyleId,
  cx: number,
  beltY: number,
  beltRamp: ColorRamp,
  trimColor: string,
  isDuel: boolean
): void {
  const half = isDuel ? 6 : 4;
  if (beltStyle === 'standard') {
    px(ctx, cx - 1, beltY, '#e2e8f0', 2, 2);
  } else if (beltStyle === 'double_buckle') {
    px(ctx, cx - (isDuel ? 3 : 2), beltY, '#facc15', isDuel ? 6 : 4, 2);
    px(ctx, cx, beltY, beltRamp.shadow, 1, 2);
  } else if (beltStyle === 'buckle_heavy') {
    px(ctx, cx - (isDuel ? 3 : 2), beltY - 1, '#facc15', isDuel ? 6 : 4, 3);
    px(ctx, cx - 1, beltY, '#fef08a', 2, 1);
  } else if (beltStyle === 'deck_holster') {
    px(ctx, cx + half - 1, beltY + 1, INK, 3, isDuel ? 4 : 3);
    px(ctx, cx + half, beltY + 2, '#92400e', 2, isDuel ? 2 : 1);
  } else if (beltStyle === 'card_clip_belt') {
    px(ctx, cx + half - 1, beltY + 1, INK, 3, isDuel ? 4 : 3);
    px(ctx, cx + half, beltY + 2, '#92400e', 2, isDuel ? 2 : 1);
    px(ctx, cx - half - 2, beltY + 1, INK, 3, isDuel ? 4 : 3);
    px(ctx, cx - half - 1, beltY + 2, trimColor, 2, 1);
  } else if (beltStyle === 'cloth_sash') {
    px(ctx, cx - half, beltY, trimColor, half * 2, 2);
    px(ctx, cx + 1, beltY + 2, trimColor, 2, 3);
  } else if (beltStyle === 'obi_sash') {
    px(ctx, cx - half, beltY - 1, trimColor, half * 2, 3);
    px(ctx, cx - 2, beltY, '#facc15', 4, 1);
  } else if (beltStyle === 'pirate_sash') {
    px(ctx, cx - half, beltY, '#dc2626', half * 2, 2);
    px(ctx, cx - half, beltY + 2, '#b91c1c', 3, 4);
  } else if (beltStyle === 'ribbon_tie') {
    px(ctx, cx - 3, beltY, trimColor, 6, 2);
    px(ctx, cx - 2, beltY + 2, '#f8fafc', 1, 3);
    px(ctx, cx + 1, beltY + 2, '#f8fafc', 1, 3);
  } else if (beltStyle === 'chain_belt') {
    for (let dx = -half; dx <= half; dx += 2) {
      px(ctx, cx + dx, beltY + 1 + (Math.abs(dx) < 3 ? 1 : 0), '#e2e8f0', 1, 1);
    }
  } else if (beltStyle === 'gold_chain') {
    for (let dx = -half; dx <= half; dx += 2) {
      px(ctx, cx + dx, beltY + 1 + (Math.abs(dx) < 3 ? 1 : 0), '#facc15', 2, 1);
    }
  } else if (beltStyle === 'utility_pouch') {
    px(ctx, cx - half, beltY + 1, beltRamp.light, isDuel ? 3 : 2, 2);
    px(ctx, cx + half - (isDuel ? 3 : 2), beltY + 1, beltRamp.light, isDuel ? 3 : 2, 2);
  } else if (beltStyle === 'twin_satchel') {
    px(ctx, cx - half - 1, beltY + 1, '#78350f', 3, 3);
    px(ctx, cx + half - 2, beltY + 1, '#78350f', 3, 3);
  } else if (beltStyle === 'tactical_rig') {
    px(ctx, cx - half, beltY, '#475569', half * 2, 2);
    px(ctx, cx - 2, beltY + 1, '#f97316', 4, 1);
  } else if (beltStyle === 'cyber_strap') {
    px(ctx, cx - 2, beltY, '#0284c7', 4, 2);
    px(ctx, cx - 1, beltY, '#7dd3fc', 2, 1);
  } else if (beltStyle === 'neon_buckle') {
    px(ctx, cx - 3, beltY, '#7c3aed', 6, 2);
    px(ctx, cx - 1, beltY, '#38bdf8', 2, 2);
  } else if (beltStyle === 'angled_rival') {
    for (let dx = -half; dx <= half; dx++) {
      px(ctx, cx + dx, beltY + (dx > 0 ? 1 : 0), trimColor, 1, 1);
    }
  } else if (beltStyle === 'studded_leather') {
    for (let dx = -half + 1; dx < half; dx += 2) px(ctx, cx + dx, beltY, '#e2e8f0', 1, 1);
  } else if (beltStyle === 'bullet_loop') {
    for (let dx = -half + 1; dx < half; dx += 2) px(ctx, cx + dx, beltY, '#facc15', 1, 2);
  } else if (beltStyle === 'ring_harness') {
    px(ctx, cx - 4, beltY, '#cbd5e1', 2, 2);
    px(ctx, cx + 2, beltY, '#cbd5e1', 2, 2);
    px(ctx, cx - 1, beltY + 1, '#e2e8f0', 2, 1);
  } else if (beltStyle === 'gold_crest') {
    px(ctx, cx - 2, beltY, '#facc15', 4, 2);
    px(ctx, cx - 1, beltY, '#38bdf8', 2, 1);
  } else if (beltStyle === 'royal_girdle') {
    px(ctx, cx - 4, beltY, '#eab308', 8, 2);
    px(ctx, cx - 1, beltY - 1, '#fef08a', 2, 3);
  } else if (beltStyle === 'rope_cord') {
    px(ctx, cx - half, beltY + 1, '#d6b37c', half * 2, 1);
    px(ctx, cx - 1, beltY + 2, '#d6b37c', 1, 2);
  } else if (beltStyle === 'braided_hide') {
    for (let dx = -half; dx < half; dx += 2) {
      px(ctx, cx + dx, beltY, '#92400e', 1, 1);
      px(ctx, cx + dx + 1, beltY + 1, '#d97706', 1, 1);
    }
  } else if (beltStyle === 'suspender_clips') {
    px(ctx, cx - 3, beltY - 3, '#cbd5e1', 1, 3);
    px(ctx, cx + 2, beltY - 3, '#cbd5e1', 1, 3);
  }
}

/* ==================== DISTINCT ARM & LEG ACCESSORIES (XENOVERSE 2 SLOTS) ==================== */
export function drawArmAccessory(
  ctx: CanvasRenderingContext2D,
  armId: ArmAccessoryId | undefined,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  side: -1 | 1,
  a: CharacterAppearance,
  isDuel: boolean
): void {
  if (!armId || armId === 'none') return;
  const cOv = resolveSlotColors(a, 'arm', a.topTrimColor, a.diskAccentColor);
  const ar = makeMaterialRamp(cOv.primary, cOv.material, false);
  const ac = makeRamp(cOv.secondary, false);
  const mx = Math.round((sx + ex) / 2);
  const my = Math.round((sy + ey) / 2);
  const w = isDuel ? 4 : 3;

  if (armId === 'duelist_armband' && side > 0) {
    px(ctx, mx - 1, my - 2, ar.base, w, 2);
    px(ctx, mx, my - 2, '#facc15', 1, 1);
  } else if (armId === 'captain_band' && side > 0) {
    px(ctx, mx - 1, my - 2, '#facc15', w, 2);
    px(ctx, mx - 1, my, '#dc2626', w, 1);
  } else if (armId === 'leather_bracer') {
    px(ctx, ex - 1, ey - 2, '#451a03', w, 3);
    px(ctx, ex, ey - 1, '#e2e8f0', 1, 1);
  } else if (armId === 'elbow_pads') {
    px(ctx, mx - 1, my, '#1e293b', w, 2);
    px(ctx, mx, my, '#94a3b8', 2, 1);
  } else if (armId === 'spike_pauldron' && side < 0) {
    px(ctx, sx - 2, sy - 2, '#1e293b', isDuel ? 5 : 4, 3);
    px(ctx, sx - 2, sy - 3, '#e2e8f0', 1, 1);
    px(ctx, sx, sy - 3, '#e2e8f0', 1, 1);
  } else if (armId === 'forearm_sleeve' && side < 0) {
    px(ctx, mx - 1, my, ar.base, w, isDuel ? 5 : 3);
  } else if (armId === 'sport_sweatband') {
    px(ctx, mx - 1, my, '#f8fafc', w, 2);
    px(ctx, mx - 1, my, ar.base, w, 1);
  } else if (armId === 'tape_wrap') {
    px(ctx, ex - 1, ey - 2, '#f8fafc', w, 1);
    px(ctx, ex - 1, ey, '#cbd5e1', w, 1);
  } else if (armId === 'cyber_gauntlet') {
    px(ctx, ex - 1, ey - 2, '#0284c7', w, 3);
    px(ctx, ex, ey - 1, '#7dd3fc', 2, 1);
  } else if (armId === 'twin_bangles') {
    px(ctx, mx - 1, my - 1, '#facc15', w, 1);
    px(ctx, mx - 1, my + 1, '#e2e8f0', w, 1);
  } else if (armId === 'dragon_guard') {
    px(ctx, ex - 1, ey - 3, '#64748b', w + 1, 3);
    px(ctx, ex + (side < 0 ? -2 : w), ey - 2, '#38bdf8', 1, 2);
  } else if (armId === 'ribbon_armband' && side > 0) {
    px(ctx, mx - 1, my - 1, ac.base, w, 1);
    px(ctx, mx + 2, my, ac.light, 1, 3);
  } else if (armId === 'studded_arm_strap') {
    px(ctx, mx - 1, my - 1, '#111827', w, 2);
    px(ctx, mx, my - 1, '#f8fafc', 1, 1);
  } else if (armId === 'arm_pouch' && side < 0) {
    px(ctx, mx - 2, my - 1, '#78350f', w, 3);
    px(ctx, mx - 1, my, '#facc15', 1, 1);
  } else if (armId === 'golden_armlet') {
    px(ctx, sx + (side < 0 ? -1 : 0), sy + 2, '#eab308', w, 2);
    px(ctx, sx + (side < 0 ? 0 : 1), sy + 2, '#fef08a', 1, 1);
  }
}

export function drawLegAccessory(
  ctx: CanvasRenderingContext2D,
  legId: LegAccessoryId | undefined,
  lx: number,
  startY: number,
  endY: number,
  w: number,
  side: -1 | 1,
  a: CharacterAppearance,
  isDuel: boolean
): void {
  if (!legId || legId === 'none') return;
  const cOv = resolveSlotColors(a, 'leg', a.topTrimColor, a.diskAccentColor);
  const lr = makeMaterialRamp(cOv.primary, cOv.material, false);
  const midY = Math.round((startY + endY) / 2);

  if (legId === 'thigh_holster' && side > 0) {
    px(ctx, lx, startY + 1, '#1e293b', w, 1);
    px(ctx, lx + w - 1, startY + 1, '#78350f', 2, isDuel ? 4 : 3);
  } else if (legId === 'knee_pads') {
    px(ctx, lx, midY, '#1e293b', w, 2);
    px(ctx, lx + 1, midY, '#94a3b8', Math.max(1, w - 2), 1);
  } else if (legId === 'garter_strap' && side < 0) {
    px(ctx, lx, startY + 2, '#111827', w, 1);
    px(ctx, lx + 1, startY + 2, '#e2e8f0', 1, 1);
  } else if (legId === 'shin_guards') {
    px(ctx, lx + 1, endY - 3, lr.base, Math.max(2, w - 2), 3);
    px(ctx, lx + 1, endY - 2, lr.light, 1, 2);
  } else if (legId === 'leg_warmers') {
    px(ctx, lx - 1, endY - 2, lr.light, w + 2, 3);
    px(ctx, lx - 1, endY - 1, lr.shadow, w + 2, 1);
  } else if (legId === 'drop_pouch' && side < 0) {
    px(ctx, lx - 1, startY + 2, '#78350f', 2, 3);
    px(ctx, lx, startY + 1, '#1e293b', w, 1);
  } else if (legId === 'ankle_tape') {
    px(ctx, lx, endY - 2, '#f8fafc', w, 2);
    px(ctx, lx, endY - 1, '#cbd5e1', w, 1);
  } else if (legId === 'cyber_shin') {
    px(ctx, lx, midY + 1, '#0f172a', w, 3);
    px(ctx, lx + 1, midY + 1, '#38bdf8', Math.max(1, w - 2), 2);
  } else if (legId === 'chain_strap' && side > 0) {
    px(ctx, lx + w - 1, startY, '#e2e8f0', 1, 3);
    px(ctx, lx + w, startY + 2, '#cbd5e1', 1, 2);
  } else if (legId === 'high_socks') {
    px(ctx, lx, midY, '#f8fafc', w, endY - midY + 1);
    px(ctx, lx, midY, lr.base, w, 1);
  } else if (legId === 'armored_greave') {
    px(ctx, lx, midY, '#64748b', w, endY - midY + 1);
    px(ctx, lx + 1, midY + 1, '#f8fafc', 1, 2);
  } else if (legId === 'bandaged_calves') {
    px(ctx, lx, endY - 3, '#334155', w, 3);
    px(ctx, lx + 1, endY - 2, '#94a3b8', Math.max(1, w - 2), 1);
  } else if (legId === 'lace_garters') {
    px(ctx, lx, startY + 2, '#be123c', w, 1);
    px(ctx, lx + 1, startY + 3, '#f8fafc', Math.max(1, w - 2), 1);
  } else if (legId === 'neon_anklet') {
    px(ctx, lx, endY - 1, '#38bdf8', w, 1);
    px(ctx, lx + 1, endY - 1, '#fef08a', 1, 1);
  } else if (legId === 'ribbon_socks') {
    px(ctx, lx, endY - 2, '#f8fafc', w, 3);
    px(ctx, lx + (side < 0 ? 0 : w - 1), endY - 2, '#f43f5e', 2, 1);
  }
}

/* ==================== DISTINCT EYEWEAR & HEADGEAR (ALL 25+ UNIQUE) ==================== */
export function drawCustomEyewear(
  ctx: CanvasRenderingContext2D,
  eyewear: EyewearId,
  cx: number,
  eyeY: number,
  scale: 1 | 1.33
): boolean {
  if (eyewear === 'none') return true;
  const s = scale > 1.1 ? 1.33 : 1;
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(eyeY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (eyewear === 'scholar_glasses') {
    px(ctx, sx(-5), sy(-1), '#1e293b', sw(4), sw(3));
    px(ctx, sx(1), sy(-1), '#1e293b', sw(4), sw(3));
    px(ctx, sx(-4), sy(0), '#bae6fd', sw(2), sw(1));
    px(ctx, sx(2), sy(0), '#bae6fd', sw(2), sw(1));
    px(ctx, sx(-1), sy(0), '#1e293b', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'half_rim') {
    px(ctx, sx(-5), sy(-1), '#334155', sw(4), sw(1));
    px(ctx, sx(1), sy(-1), '#334155', sw(4), sw(1));
    px(ctx, sx(-1), sy(-1), '#64748b', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'round_specs') {
    px(ctx, sx(-5), sy(-1), '#475569', sw(3), sw(3));
    px(ctx, sx(2), sy(-1), '#475569', sw(3), sw(3));
    px(ctx, sx(-4), sy(0), '#e0f2fe', sw(1), sw(1));
    px(ctx, sx(3), sy(0), '#e0f2fe', sw(1), sw(1));
    px(ctx, sx(-2), sy(0), '#475569', sw(4), sw(1));
    return true;
  }
  if (eyewear === 'cyber_scouter') {
    px(ctx, sx(1), sy(-1), '#22c55e', sw(5), sw(3));
    px(ctx, sx(2), sy(0), '#86efac', sw(3), sw(1));
    return true;
  }
  if (eyewear === 'cyber_visor_red') {
    px(ctx, sx(-6), sy(-1), INK, sw(12), sw(3));
    px(ctx, sx(-5), sy(0), '#ef4444', sw(10), sw(1));
    return true;
  }
  if (eyewear === 'night_vision') {
    px(ctx, sx(-6), sy(-2), '#1e293b', sw(12), sw(4));
    px(ctx, sx(-4), sy(-1), '#22c55e', sw(3), sw(2));
    px(ctx, sx(1), sy(-1), '#22c55e', sw(3), sw(2));
    return true;
  }
  if (eyewear === 'neon_shutter') {
    px(ctx, sx(-5), sy(-1), '#facc15', sw(4), sw(3));
    px(ctx, sx(1), sy(-1), '#facc15', sw(4), sw(3));
    px(ctx, sx(-5), sy(0), INK, sw(4), sw(1));
    px(ctx, sx(1), sy(0), INK, sw(4), sw(1));
    return true;
  }
  if (eyewear === 'eyepatch_left') {
    px(ctx, sx(-5), sy(-1), '#111827', sw(4), sw(3));
    px(ctx, sx(-5), sy(-2), '#475569', sw(9), sw(1));
    return true;
  }
  if (eyewear === 'bandage_eye') {
    px(ctx, sx(-5), sy(-1), '#f8fafc', sw(5), sw(3));
    px(ctx, sx(-5), sy(-2), '#cbd5e1', sw(10), sw(1));
    return true;
  }
  if (eyewear === 'eyepatch_right') {
    px(ctx, sx(1), sy(-1), '#111827', sw(4), sw(3));
    px(ctx, sx(-4), sy(-2), '#facc15', sw(9), sw(1));
    return true;
  }
  if (eyewear === 'aviator_shades') {
    px(ctx, sx(-5), sy(-1), '#1e293b', sw(4), sw(3));
    px(ctx, sx(1), sy(-1), '#1e293b', sw(4), sw(3));
    px(ctx, sx(-2), sy(-1), '#facc15', sw(4), sw(1));
    return true;
  }
  if (eyewear === 'star_shades') {
    px(ctx, sx(-6), sy(-1), '#eab308', sw(5), sw(3));
    px(ctx, sx(1), sy(-1), '#eab308', sw(5), sw(3));
    px(ctx, sx(-4), sy(-2), '#fef08a', sw(1), sw(1));
    px(ctx, sx(3), sy(-2), '#fef08a', sw(1), sw(1));
    return true;
  }
  if (eyewear === 'heart_frames') {
    px(ctx, sx(-5), sy(-1), '#ec4899', sw(4), sw(2));
    px(ctx, sx(1), sy(-1), '#ec4899', sw(4), sw(2));
    px(ctx, sx(-4), sy(1), '#f43f5e', sw(2), sw(1));
    px(ctx, sx(2), sy(1), '#f43f5e', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'tinted_oval') {
    px(ctx, sx(-5), sy(0), '#f97316', sw(4), sw(2));
    px(ctx, sx(1), sy(0), '#f97316', sw(4), sw(2));
    px(ctx, sx(-1), sy(0), '#fed7aa', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'opera_mask') {
    px(ctx, sx(-6), sy(-1), '#fef08a', sw(12), sw(3));
    px(ctx, sx(-4), sy(0), INK, sw(2), sw(1));
    px(ctx, sx(2), sy(0), INK, sw(2), sw(1));
    return true;
  }
  if (eyewear === 'tactical_goggles') {
    px(ctx, sx(-6), sy(-1), '#334155', sw(12), sw(3));
    px(ctx, sx(-5), sy(0), '#38bdf8', sw(4), sw(1));
    px(ctx, sx(1), sy(0), '#38bdf8', sw(4), sw(1));
    return true;
  }
  if (eyewear === 'welding_specs') {
    fillEllipse(ctx, sx(-3), sy(0), sw(2.5), sw(2), '#92400e');
    fillEllipse(ctx, sx(3), sy(0), sw(2.5), sw(2), '#92400e');
    px(ctx, sx(-4), sy(0), '#f59e0b', sw(2), sw(1));
    px(ctx, sx(2), sy(0), '#f59e0b', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'clear_safety') {
    px(ctx, sx(-6), sy(-1), '#94a3b8', sw(12), sw(2));
    px(ctx, sx(-5), sy(0), '#e0f2fe', sw(4), sw(1));
    px(ctx, sx(1), sy(0), '#e0f2fe', sw(4), sw(1));
    return true;
  }
  if (eyewear === 'cat_eye_frames') {
    px(ctx, sx(-6), sy(-1), '#7f1d32', sw(5), sw(2));
    px(ctx, sx(1), sy(-1), '#7f1d32', sw(5), sw(2));
    px(ctx, sx(-6), sy(-2), '#be123c', sw(2), sw(1));
    px(ctx, sx(4), sy(-2), '#be123c', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'square_nerd') {
    px(ctx, sx(-6), sy(-1), '#0f172a', sw(5), sw(3));
    px(ctx, sx(1), sy(-1), '#0f172a', sw(5), sw(3));
    px(ctx, sx(-5), sy(0), '#e2e8f0', sw(3), sw(1));
    px(ctx, sx(2), sy(0), '#e2e8f0', sw(3), sw(1));
    return true;
  }
  if (eyewear === 'wire_rims') {
    px(ctx, sx(-5), sy(0), '#facc15', sw(4), sw(2));
    px(ctx, sx(1), sy(0), '#facc15', sw(4), sw(2));
    px(ctx, sx(-1), sy(0), '#fef08a', sw(2), sw(1));
    return true;
  }
  if (eyewear === 'reading_perched') {
    px(ctx, sx(-5), sy(1), '#334155', sw(4), sw(2));
    px(ctx, sx(1), sy(1), '#334155', sw(4), sw(2));
    px(ctx, sx(-1), sy(1), '#94a3b8', sw(2), sw(1));
    return true;
  }
  return false;
}

export function drawCustomHeadgear(
  ctx: CanvasRenderingContext2D,
  hg: HeadgearId,
  accentColor: string,
  cx: number,
  topY: number,
  scale: 1 | 1.33,
  isBack = false,
  a?: CharacterAppearance
): boolean {
  if (hg === 'none') return true;
  const s = scale > 1.1 ? 1.33 : 1;
  const hgCol = a ? resolveSlotColors(a, 'headgear', accentColor, a.topTrimColor).primary : accentColor;
  const ac = makeRamp(hgCol, false);
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(topY + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (hg === 'beret_classic') {
    fillEllipse(ctx, sx(-1), sy(7), sw(7), sw(3), ac.base);
    px(ctx, sx(-8), sy(8), ac.shadow, sw(14), sw(2));
    px(ctx, cx, sy(4), ac.deep, sw(1), sw(2));
    return true;
  }
  if (hg === 'fedora_felt') {
    px(ctx, sx(-6), sy(5), '#334155', sw(12), sw(4));
    px(ctx, sx(-6), sy(8), '#dc2626', sw(12), sw(1));
    px(ctx, sx(-10), sy(9), '#1e293b', sw(20), sw(2));
    return true;
  }
  if (hg === 'cowboy_hat') {
    px(ctx, sx(-5), sy(4), '#92400e', sw(10), sw(5));
    px(ctx, sx(-5), sy(8), '#facc15', sw(10), sw(1));
    px(ctx, sx(-11), sy(8), '#78350f', sw(2), sw(2));
    px(ctx, sx(9), sy(8), '#78350f', sw(2), sw(2));
    px(ctx, sx(-9), sy(9), '#92400e', sw(18), sw(2));
    return true;
  }
  if (hg === 'straw_hat') {
    px(ctx, sx(-6), sy(5), '#fde047', sw(12), sw(4));
    px(ctx, sx(-6), sy(8), '#dc2626', sw(12), sw(1));
    px(ctx, sx(-10), sy(9), '#facc15', sw(20), sw(2));
    return true;
  }
  if (hg === 'bucket_hat') {
    px(ctx, sx(-6), sy(5), ac.base, sw(12), sw(4));
    px(ctx, sx(-9), sy(9), ac.shadow, sw(18), sw(2));
    return true;
  }
  if (hg === 'newsboy_cap') {
    fillEllipse(ctx, cx, sy(7), sw(8), sw(3), '#57534e');
    px(ctx, sx(-5), sy(9), '#292524', sw(10), sw(2));
    return true;
  }
  if (hg === 'visor_cap') {
    px(ctx, sx(-7), sy(8), '#f8fafc', sw(14), sw(2));
    px(ctx, sx(-8), sy(10), ac.base, sw(16), sw(2));
    return true;
  }
  if (hg === 'snapback_backwards') {
    fillEllipse(ctx, cx, sy(7), sw(7), sw(3.5), ac.base);
    px(ctx, sx(-3), sy(9), '#1e293b', sw(6), sw(2));
    return true;
  }
  if (hg === 'top_hat') {
    px(ctx, sx(-5), sy(1), '#111827', sw(10), sw(8));
    px(ctx, sx(-5), sy(7), '#dc2626', sw(10), sw(2));
    px(ctx, sx(-9), sy(9), '#111827', sw(18), sw(2));
    return true;
  }
  if (hg === 'witch_hat') {
    px(ctx, sx(-2), sy(1), '#3b0764', sw(4), sw(3));
    px(ctx, sx(-4), sy(4), '#581c87', sw(8), sw(3));
    px(ctx, sx(-6), sy(7), '#facc15', sw(12), sw(1));
    px(ctx, sx(-10), sy(8), '#3b0764', sw(20), sw(2));
    return true;
  }
  if (hg === 'cat_ears_band') {
    px(ctx, sx(-6), sy(8), INK, sw(12), sw(2));
    px(ctx, sx(-6), sy(4), ac.base, sw(3), sw(4));
    px(ctx, sx(3), sy(4), ac.base, sw(3), sw(4));
    px(ctx, sx(-5), sy(5), '#fda4af', sw(1), sw(2));
    px(ctx, sx(4), sy(5), '#fda4af', sw(1), sw(2));
    return true;
  }
  if (hg === 'flower_crown') {
    px(ctx, sx(-7), sy(8), '#22c55e', sw(14), sw(2));
    px(ctx, sx(-5), sy(7), '#f43f5e', sw(2), sw(2));
    px(ctx, sx(-1), sy(7), '#fde047', sw(2), sw(2));
    px(ctx, sx(3), sy(7), '#fb7185', sw(2), sw(2));
    return true;
  }
  if (hg === 'halo_band') {
    px(ctx, sx(-5), sy(2), '#facc15', sw(10), sw(2));
    px(ctx, sx(-4), sy(2), '#fef9c3', sw(8), sw(1));
    return true;
  }
  if (hg === 'oni_mask_side') {
    px(ctx, sx(2), sy(4), '#dc2626', sw(6), sw(5));
    px(ctx, sx(2), sy(2), '#facc15', sw(1), sw(2));
    px(ctx, sx(6), sy(2), '#facc15', sw(1), sw(2));
    px(ctx, sx(3), sy(7), '#ffffff', sw(4), sw(1));
    return true;
  }
  if (hg === 'kitsune_mask_side') {
    px(ctx, sx(2), sy(4), '#f8fafc', sw(6), sw(5));
    px(ctx, sx(2), sy(2), '#f8fafc', sw(2), sw(2));
    px(ctx, sx(6), sy(2), '#f8fafc', sw(2), sw(2));
    px(ctx, sx(3), sy(6), '#dc2626', sw(4), sw(1));
    return true;
  }
  if (hg === 'bandana_pirate') {
    px(ctx, sx(-7), sy(6), ac.base, sw(14), sw(5));
    px(ctx, sx(-7), sy(10), ac.shadow, sw(14), sw(1));
    if (isBack) px(ctx, sx(-1), sy(11), ac.base, sw(2), sw(3));
    return true;
  }
  if (hg === 'knit_earflap') {
    px(ctx, sx(-7), sy(6), ac.base, sw(14), sw(4));
    px(ctx, sx(-1), sy(4), '#f8fafc', sw(2), sw(2));
    px(ctx, sx(-8), sy(10), ac.shadow, sw(2), sw(5));
    px(ctx, sx(6), sy(10), ac.shadow, sw(2), sw(5));
    return true;
  }
  if (hg === 'headset_mic') {
    px(ctx, sx(-7), sy(6), '#1e293b', sw(14), sw(2));
    px(ctx, sx(-8), sy(10), '#38bdf8', sw(2), sw(4));
    px(ctx, sx(6), sy(10), '#38bdf8', sw(2), sw(4));
    return true;
  }
  if (hg === 'duel_helm') {
    fillEllipse(ctx, cx, sy(9), sw(8), sw(5), ac.base);
    px(ctx, sx(-6), sy(11), '#38bdf8', sw(12), sw(3));
    return true;
  }
  return false;
}

/* ==================== DISTINCT NECKWEAR (ALL 25 ACTIVE UNIQUE) ==================== */
export function drawCustomNeckwear(
  ctx: CanvasRenderingContext2D,
  neck: NeckAccessoryId,
  trimColor: string,
  cx: number,
  y: number,
  scale: 1 | 1.33,
  a?: CharacterAppearance
): boolean {
  if (neck === 'none') return true;
  const s = scale > 1.1 ? 1.33 : 1;
  const colCfg = a ? resolveSlotColors(a, 'neck', trimColor, a.topTrimColor) : { primary: trimColor, secondary: trimColor, accent: trimColor, material: 'matte' as const };
  const nc = colCfg.primary;
  const sx = (dx: number) => Math.round(cx + dx * s);
  const sy = (dy: number) => Math.round(y + dy * s);
  const sw = (w: number) => Math.max(1, Math.round(w * s));

  if (neck === 'bow_tie') {
    px(ctx, sx(-2), sy(0), '#dc2626', sw(4), sw(2));
    px(ctx, sx(-1), sy(0), '#fca5a5', sw(2), sw(1));
    return true;
  }
  if (neck === 'ribbon_cravat') {
    px(ctx, sx(-2), sy(0), '#be123c', sw(4), sw(2));
    px(ctx, sx(-1), sy(2), '#be123c', sw(2), sw(4));
    return true;
  }
  if (neck === 'ascot_silk') {
    px(ctx, sx(-3), sy(0), '#e2e8f0', sw(6), sw(2));
    px(ctx, sx(-1), sy(2), '#f8fafc', sw(2), sw(4));
    px(ctx, cx, sy(1), '#facc15', sw(1), sw(1));
    return true;
  }
  if (neck === 'striped_tie') {
    px(ctx, sx(0), sy(0), nc, sw(1), sw(5));
    px(ctx, sx(0), sy(2), '#f8fafc', sw(1), sw(1));
    px(ctx, sx(0), sy(4), '#f8fafc', sw(1), sw(1));
    return true;
  }
  if (neck === 'whistle_lanyard') {
    px(ctx, sx(-2), sy(0), nc, sw(4), sw(2));
    px(ctx, sx(0), sy(2), '#cbd5e1', sw(1), sw(3));
    return true;
  }
  if (neck === 'long_scarf_cozy') {
    px(ctx, sx(-5), sy(-1), nc, sw(10), sw(2));
    px(ctx, sx(-3), sy(-1), '#f8fafc', sw(2), sw(1));
    px(ctx, sx(2), sy(1), nc, sw(2), sw(5));
    return true;
  }
  if (neck === 'bandana_neck') {
    px(ctx, sx(-4), sy(-1), '#dc2626', sw(8), sw(2));
    px(ctx, sx(-2), sy(1), '#dc2626', sw(4), sw(2));
    px(ctx, sx(-1), sy(3), '#f8fafc', sw(2), sw(1));
    return true;
  }
  if (neck === 'feather_boa') {
    fillEllipse(ctx, sx(-3), sy(0), sw(3), sw(2), '#ec4899');
    fillEllipse(ctx, sx(3), sy(0), sw(3), sw(2), '#f472b6');
    return true;
  }
  if (neck === 'fur_stole') {
    px(ctx, sx(-6), sy(-1), '#f8fafc', sw(12), sw(3));
    px(ctx, sx(-5), sy(1), '#cbd5e1', sw(10), sw(1));
    return true;
  }
  if (neck === 'sacred_collar') {
    px(ctx, sx(-5), sy(0), '#eab308', sw(10), sw(2));
    px(ctx, sx(-2), sy(1), '#0284c7', sw(4), sw(1));
    return true;
  }
  if (neck === 'crystal_amulet') {
    px(ctx, sx(-1), sy(0), '#38bdf8', sw(2), sw(3));
    px(ctx, cx, sy(1), '#e0f2fe', sw(1), sw(1));
    return true;
  }
  if (neck === 'dog_tags') {
    px(ctx, sx(-2), sy(0), '#94a3b8', sw(4), sw(1));
    px(ctx, sx(-2), sy(1), '#cbd5e1', sw(1), sw(2));
    px(ctx, sx(1), sy(1), '#e2e8f0', sw(1), sw(2));
    return true;
  }
  if (neck === 'pearl_necklace') {
    px(ctx, sx(-3), sy(0), '#fefce8', sw(1), sw(1));
    px(ctx, sx(-1), sy(1), '#ffffff', sw(1), sw(1));
    px(ctx, sx(1), sy(1), '#fefce8', sw(1), sw(1));
    px(ctx, sx(3), sy(0), '#ffffff', sw(1), sw(1));
    return true;
  }
  if (neck === 'chain_silver') {
    px(ctx, sx(-3), sy(0), '#cbd5e1', sw(6), sw(1));
    px(ctx, sx(-1), sy(1), '#94a3b8', sw(2), sw(1));
    return true;
  }
  if (neck === 'key_chain_neck') {
    px(ctx, sx(-2), sy(0), '#334155', sw(4), sw(1));
    px(ctx, sx(-1), sy(1), '#facc15', sw(2), sw(3));
    return true;
  }
  if (neck === 'headphones_neck') {
    px(ctx, sx(-4), sy(0), '#334155', sw(8), sw(1));
    px(ctx, sx(-4), sy(1), '#38bdf8', sw(2), sw(2));
    px(ctx, sx(2), sy(1), '#38bdf8', sw(2), sw(2));
    return true;
  }
  if (neck === 'stethoscope') {
    px(ctx, sx(-3), sy(0), '#1e293b', sw(6), sw(2));
    px(ctx, sx(0), sy(2), '#e2e8f0', sw(2), sw(2));
    return true;
  }
  if (neck === 'goggles_neck') {
    px(ctx, sx(-4), sy(1), '#92400e', sw(8), sw(1));
    px(ctx, sx(-3), sy(1), '#f59e0b', sw(2), sw(2));
    px(ctx, sx(1), sy(1), '#f59e0b', sw(2), sw(2));
    return true;
  }
  if (neck === 'bell_choker') {
    px(ctx, sx(-3), sy(-1), '#dc2626', sw(6), sw(1));
    px(ctx, cx, sy(0), '#facc15', sw(2), sw(2));
    return true;
  }
  if (neck === 'collar_spiked') {
    px(ctx, sx(-3), sy(-1), '#111827', sw(6), sw(1));
    px(ctx, sx(-2), sy(-1), '#e2e8f0', sw(1), sw(1));
    px(ctx, sx(1), sy(-1), '#e2e8f0', sw(1), sw(1));
    return true;
  }
  return false;
}

/* ==================== DISTINCT WRIST WATCHES & BRACELETS (ALL 21 NON-DISK UNIQUE) ==================== */
export function drawWatchOrBracelet(
  ctx: CanvasRenderingContext2D,
  wrist: WristAccessoryId,
  x: number,
  y: number
): void {
  if (wrist === 'none' || hasDuelDiskWrist(wrist)) return;
  if (wrist === 'gold_luxury_watch') {
    px(ctx, x, y, '#eab308', 3, 2);
    px(ctx, x + 1, y, '#fef08a', 1, 1);
  } else if (wrist === 'gold_cuff') {
    px(ctx, x - 1, y, '#eab308', 4, 2);
    px(ctx, x, y + 1, '#fef08a', 2, 1);
  } else if (wrist === 'brass_compass_watch') {
    px(ctx, x, y, '#b45309', 3, 2);
    px(ctx, x + 1, y, '#38bdf8', 1, 1);
  } else if (wrist === 'cyber_holo_watch') {
    px(ctx, x, y, '#0284c7', 3, 2);
    px(ctx, x, y - 1, '#7dd3fc', 3, 1);
  } else if (wrist === 'smart_pda_watch') {
    px(ctx, x, y, '#1e293b', 3, 2);
    px(ctx, x + 1, y, '#22c55e', 2, 1);
  } else if (wrist === 'crimson_sweatband') {
    px(ctx, x, y, '#dc2626', 3, 2);
    px(ctx, x, y + 1, '#f8fafc', 3, 1);
  } else if (wrist === 'wristband') {
    px(ctx, x, y, '#f8fafc', 3, 2);
  } else if (wrist === 'bead_bracelet') {
    px(ctx, x, y, '#14b8a6', 1, 1);
    px(ctx, x + 1, y, '#f59e0b', 1, 1);
    px(ctx, x + 2, y, '#f43f5e', 1, 1);
  } else if (wrist === 'friendship_bands') {
    px(ctx, x, y, '#38bdf8', 3, 1);
    px(ctx, x, y + 1, '#facc15', 3, 1);
  } else if (wrist === 'spiked_cuff') {
    px(ctx, x, y, '#111827', 3, 2);
    px(ctx, x + 1, y, '#e2e8f0', 1, 1);
  } else if (wrist === 'chronograph_watch') {
    px(ctx, x, y, '#64748b', 3, 2);
    px(ctx, x + 1, y, '#ffffff', 1, 1);
  } else if (wrist === 'digital_retro_watch') {
    px(ctx, x, y, '#1e293b', 3, 2);
    px(ctx, x + 1, y, '#bef264', 1, 1);
  } else if (wrist === 'leather_strap_watch') {
    px(ctx, x, y, '#78350f', 3, 2);
    px(ctx, x + 1, y, '#fef3c7', 1, 1);
  } else if (wrist === 'pocket_watch_wrist') {
    px(ctx, x, y, '#facc15', 2, 2);
    px(ctx, x + 2, y + 1, '#d97706', 1, 2);
  } else if (wrist === 'sport_tracker') {
    px(ctx, x, y, '#0f172a', 3, 1);
    px(ctx, x + 1, y, '#38bdf8', 1, 1);
  } else if (wrist === 'charm_bracelet') {
    px(ctx, x, y, '#cbd5e1', 3, 1);
    px(ctx, x + 1, y + 1, '#f43f5e', 1, 1);
  } else if (wrist === 'silver_bangle') {
    px(ctx, x, y, '#e2e8f0', 3, 1);
    px(ctx, x, y + 2, '#94a3b8', 3, 1);
  } else if (wrist === 'power_gauntlet_l') {
    px(ctx, x - 1, y - 1, '#334155', 4, 3);
    px(ctx, x, y, '#ef4444', 2, 1);
  } else if (wrist === 'twin_bracelets') {
    px(ctx, x, y, '#78350f', 3, 1);
    px(ctx, x, y + 1, '#facc15', 3, 1);
  } else if (wrist === 'rope_bracelet') {
    px(ctx, x, y, '#1e3a8a', 2, 2);
    px(ctx, x + 2, y, '#f8fafc', 1, 2);
  }
}

/* ==================== DISTINCT EAR ACCESSORIES (ALL 25 ACTIVE UNIQUE) ==================== */
export function drawCustomEarAccessory(
  ctx: CanvasRenderingContext2D,
  ear: EarAccessoryId,
  xLeft: number,
  xRight: number,
  y: number
): void {
  if (ear === 'none') return;
  if (ear === 'cyber_earpiece') {
    px(ctx, xRight, y - 2, '#1e293b', 2, 3);
    px(ctx, xRight, y - 1, '#38bdf8', 1, 1);
    return;
  }
  if (ear === 'cross_earring') {
    px(ctx, xLeft, y, '#f8fafc', 1, 3);
    px(ctx, xLeft - 1, y + 1, '#f8fafc', 3, 1);
    return;
  }
  if (ear === 'feather_drop') {
    px(ctx, xLeft, y, '#10b981', 1, 3);
    px(ctx, xRight, y, '#34d399', 1, 3);
    return;
  }
  if (ear === 'chain_ear') {
    px(ctx, xLeft, y - 1, '#e2e8f0', 1, 3);
    px(ctx, xRight, y - 1, '#cbd5e1', 1, 3);
    return;
  }
  if (ear === 'flower_clip') {
    px(ctx, xRight, y - 4, '#ec4899', 2, 2);
    px(ctx, xRight, y - 3, '#fde047', 1, 1);
    return;
  }
  if (ear === 'ribbon_clip_pair') {
    px(ctx, xLeft, y - 4, '#be123c', 2, 2);
    px(ctx, xRight, y - 4, '#be123c', 2, 2);
    return;
  }
  if (ear === 'butterfly_pin') {
    px(ctx, xRight, y - 4, '#38bdf8', 2, 2);
    px(ctx, xRight, y - 3, '#ffffff', 1, 1);
    return;
  }
  if (ear === 'pearl_drops') {
    px(ctx, xLeft, y, '#fefce8', 1, 2);
    px(ctx, xRight, y, '#fefce8', 1, 2);
    return;
  }
  if (ear === 'ruby_studs' || ear === 'sapphire_drops' || ear === 'emerald_clips') {
    const col = ear === 'ruby_studs' ? '#f43f5e' : ear === 'sapphire_drops' ? '#3b82f6' : '#10b981';
    px(ctx, xLeft, y, col, 1, ear === 'sapphire_drops' ? 2 : 1);
    px(ctx, xRight, y, col, 1, ear === 'sapphire_drops' ? 2 : 1);
    return;
  }
  if (ear === 'heart_pin') {
    px(ctx, xLeft, y - 4, '#f43f5e', 2, 2);
    px(ctx, xLeft, y - 3, '#fda4af', 1, 1);
    return;
  }
  if (ear === 'crescent_clip') {
    px(ctx, xRight, y - 4, '#facc15', 2, 2);
    px(ctx, xRight + 1, y - 4, '#1e293b', 1, 1);
    return;
  }
  if (ear === 'kuriboh_pin') {
    px(ctx, xLeft, y - 4, '#92400e', 2, 2);
    px(ctx, xLeft, y - 3, '#facc15', 1, 1);
    return;
  }
  if (ear === 'flame_clip') {
    px(ctx, xLeft, y - 5, '#f97316', 1, 3);
    px(ctx, xLeft + 1, y - 4, '#ef4444', 1, 2);
    return;
  }
  if (ear === 'ear_cuff_twin') {
    px(ctx, xLeft, y - 1, '#cbd5e1', 1, 2);
    px(ctx, xRight, y - 1, '#cbd5e1', 1, 2);
    return;
  }
  if (ear === 'gauge_ring') {
    px(ctx, xLeft, y, '#0f172a', 2, 2);
    px(ctx, xRight, y, '#0f172a', 2, 2);
    return;
  }
  if (ear === 'lightning_stud') {
    px(ctx, xLeft, y, '#facc15', 1, 2);
    px(ctx, xLeft + 1, y + 1, '#fef08a', 1, 1);
    return;
  }
  if (ear === 'bell_clip') {
    px(ctx, xRight, y, '#eab308', 2, 2);
    px(ctx, xRight, y - 1, '#dc2626', 1, 1);
    return;
  }
  if (ear === 'card_suit_clip') {
    px(ctx, xLeft, y - 4, '#ef4444', 2, 2);
    px(ctx, xRight, y - 4, '#111827', 2, 2);
    return;
  }
  if (ear === 'skull_stud') {
    px(ctx, xLeft, y, '#f8fafc', 1, 2);
    px(ctx, xRight, y, '#f8fafc', 1, 2);
    return;
  }
  if (ear === 'wing_clip') {
    px(ctx, xLeft, y - 4, '#f8fafc', 2, 2);
    px(ctx, xLeft - 1, y - 5, '#cbd5e1', 1, 2);
    return;
  }
  if (ear === 'star_pin') {
    px(ctx, xRight, y - 4, '#facc15', 2, 2);
    px(ctx, xRight, y - 5, '#fef08a', 1, 1);
    return;
  }
  if (ear === 'silver_hoops') {
    px(ctx, xLeft, y, '#e2e8f0', 1, 2);
    px(ctx, xRight, y, '#e2e8f0', 1, 2);
    return;
  }
  px(ctx, xLeft, y, '#facc15', 1, 1);
  px(ctx, xRight, y, '#facc15', 1, 1);
}
