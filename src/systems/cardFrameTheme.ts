import type { CardCategory, CardFrame, TcgCard } from '../data/tcgCards';

export type CanonicalCardFrameId =
  | 'normal'
  | 'effect'
  | 'ritual'
  | 'fusion'
  | 'synchro'
  | 'xyz'
  | 'link'
  | 'spell'
  | 'trap';

export interface CardFrameCanvasPalette {
  outer: string;
  inner: string;
  border: string;
  textBg: string;
  label: string;
}

export interface CardFrameTheme {
  id: CanonicalCardFrameId;
  label: string;
  shortLabel: string;
  isMonster: boolean;
  isExtraDeck: boolean;
  isPendulum: boolean;
  isDivine: boolean;
  isToken: boolean;
  outerBorder: string;
  innerBevel: string;
  frameGradient: string;
  textureOverlay?: string;
  titleBg: string;
  titleBorder: string;
  titleText: string;
  stripBg: string;
  stripText: string;
  artFrameBorder: string;
  artFrameOuter: string;
  textBoxBg: string;
  textBoxBorder: string;
  textColor: string;
  subTextColor: string;
  starBg: string;
  starBorder: string;
  starColor: string;
  starAlign: 'left' | 'right';
  pendulumGradient: string;
  pendulumBg: string;
  pendulumBorder: string;
  pendulumAccent: string;
  badgeBg: string;
  badgeText: string;
  canvasPalette: CardFrameCanvasPalette;
}

type FrameSpec = Omit<
  CardFrameTheme,
  'isPendulum' | 'isDivine' | 'isToken' | 'pendulumGradient' | 'pendulumBg' | 'pendulumBorder' | 'pendulumAccent'
>;

const FRAME_SPECS: Record<CanonicalCardFrameId, FrameSpec> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'NORMAL',
    isMonster: true,
    isExtraDeck: false,
    outerBorder: '#4a320d',
    innerBevel: 'rgba(255, 248, 214, 0.55)',
    frameGradient: 'linear-gradient(155deg, #ebd07e 0%, #dab555 52%, #bf9033 100%)',
    textureOverlay:
      'radial-gradient(circle at 22% 18%, rgba(255,250,220,0.22), transparent 55%)',
    titleBg: '#f3db93',
    titleBorder: '#5b3f12',
    titleText: '#1a1204',
    stripBg: 'rgba(74, 50, 13, 0.14)',
    stripText: '#1a1204',
    artFrameBorder: '#5b3f12',
    artFrameOuter: '#bfa054',
    textBoxBg: '#faf0d6',
    textBoxBorder: '#6e4e18',
    textColor: '#1a1409',
    subTextColor: '#5b431c',
    starBg: '#dc2626',
    starBorder: '#fef08a',
    starColor: '#fef08a',
    starAlign: 'right',
    badgeBg: '#f3db93',
    badgeText: '#4a320d',
    canvasPalette: {
      outer: '#e2c165',
      inner: '#f2d98e',
      border: '#4a320d',
      textBg: '#faf0d6',
      label: 'NORMAL',
    },
  },
  effect: {
    id: 'effect',
    label: 'Effect',
    shortLabel: 'EFFECT',
    isMonster: true,
    isExtraDeck: false,
    outerBorder: '#431907',
    innerBevel: 'rgba(255, 224, 196, 0.45)',
    frameGradient: 'linear-gradient(155deg, #df7e42 0%, #c66028 52%, #a24317 100%)',
    textureOverlay:
      'radial-gradient(circle at 25% 15%, rgba(255,215,180,0.18), transparent 55%)',
    titleBg: '#eba06c',
    titleBorder: '#4e200b',
    titleText: '#1b0902',
    stripBg: 'rgba(67, 25, 7, 0.16)',
    stripText: '#1b0902',
    artFrameBorder: '#4e200b',
    artFrameOuter: '#c9713b',
    textBoxBg: '#fbe7d5',
    textBoxBorder: '#6a2e10',
    textColor: '#1a0e07',
    subTextColor: '#6a2e10',
    starBg: '#dc2626',
    starBorder: '#fef08a',
    starColor: '#fef08a',
    starAlign: 'right',
    badgeBg: '#eba06c',
    badgeText: '#431907',
    canvasPalette: {
      outer: '#d57138',
      inner: '#eba06c',
      border: '#431907',
      textBg: '#fbe7d5',
      label: 'EFFECT',
    },
  },
  ritual: {
    id: 'ritual',
    label: 'Ritual',
    shortLabel: 'RITUAL',
    isMonster: true,
    isExtraDeck: false,
    outerBorder: '#102145',
    innerBevel: 'rgba(219, 234, 254, 0.5)',
    frameGradient: 'linear-gradient(155deg, #6093de 0%, #4472ba 52%, #2c5091 100%)',
    textureOverlay:
      'radial-gradient(circle at 20% 20%, rgba(191,219,254,0.22), transparent 55%)',
    titleBg: '#8cb6f0',
    titleBorder: '#183063',
    titleText: '#08142b',
    stripBg: 'rgba(16, 33, 69, 0.16)',
    stripText: '#08142b',
    artFrameBorder: '#183063',
    artFrameOuter: '#5785c9',
    textBoxBg: '#e4eefa',
    textBoxBorder: '#234382',
    textColor: '#0c1830',
    subTextColor: '#234382',
    starBg: '#dc2626',
    starBorder: '#fef08a',
    starColor: '#fef08a',
    starAlign: 'right',
    badgeBg: '#8cb6f0',
    badgeText: '#102145',
    canvasPalette: {
      outer: '#4d7ec7',
      inner: '#8cb6f0',
      border: '#102145',
      textBg: '#e4eefa',
      label: 'RITUAL',
    },
  },
  fusion: {
    id: 'fusion',
    label: 'Fusion',
    shortLabel: 'FUSION',
    isMonster: true,
    isExtraDeck: true,
    outerBorder: '#280b3c',
    innerBevel: 'rgba(243, 232, 255, 0.45)',
    frameGradient: 'linear-gradient(155deg, #9d5fc2 0%, #7d40a3 52%, #5c2680 100%)',
    textureOverlay:
      'radial-gradient(circle at 22% 18%, rgba(233,213,255,0.22), transparent 55%)',
    titleBg: '#c08ce0',
    titleBorder: '#3b1357',
    titleText: '#180624',
    stripBg: 'rgba(40, 11, 60, 0.18)',
    stripText: '#180624',
    artFrameBorder: '#3b1357',
    artFrameOuter: '#8f55b5',
    textBoxBg: '#f2e6fc',
    textBoxBorder: '#4c1d6e',
    textColor: '#1b0a29',
    subTextColor: '#4c1d6e',
    starBg: '#dc2626',
    starBorder: '#fef08a',
    starColor: '#fef08a',
    starAlign: 'right',
    badgeBg: '#c08ce0',
    badgeText: '#280b3c',
    canvasPalette: {
      outer: '#8b4fb3',
      inner: '#c08ce0',
      border: '#280b3c',
      textBg: '#f2e6fc',
      label: 'FUSION',
    },
  },
  synchro: {
    id: 'synchro',
    label: 'Synchro',
    shortLabel: 'SYNCHRO',
    isMonster: true,
    isExtraDeck: true,
    outerBorder: '#334155',
    innerBevel: 'rgba(255, 255, 255, 0.85)',
    frameGradient: 'linear-gradient(155deg, #f8fafc 0%, #e2e8f0 52%, #cbd5e1 100%)',
    textureOverlay:
      'linear-gradient(125deg, rgba(255,255,255,0.65) 0%, rgba(226,232,240,0.25) 45%, rgba(255,255,255,0.55) 100%)',
    titleBg: '#ffffff',
    titleBorder: '#475569',
    titleText: '#0f172a',
    stripBg: 'rgba(51, 65, 85, 0.12)',
    stripText: '#0f172a',
    artFrameBorder: '#475569',
    artFrameOuter: '#cbd5e1',
    textBoxBg: '#f8fafc',
    textBoxBorder: '#475569',
    textColor: '#0f172a',
    subTextColor: '#334155',
    starBg: '#dc2626',
    starBorder: '#fef08a',
    starColor: '#fef08a',
    starAlign: 'right',
    badgeBg: '#e2e8f0',
    badgeText: '#0f172a',
    canvasPalette: {
      outer: '#e2e8f0',
      inner: '#f8fafc',
      border: '#334155',
      textBg: '#ffffff',
      label: 'SYNCHRO',
    },
  },
  xyz: {
    id: 'xyz',
    label: 'Xyz',
    shortLabel: 'XYZ',
    isMonster: true,
    isExtraDeck: true,
    outerBorder: '#05070b',
    innerBevel: 'rgba(250, 204, 21, 0.35)',
    frameGradient: 'linear-gradient(155deg, #272b3a 0%, #151822 55%, #090b10 100%)',
    textureOverlay:
      'radial-gradient(circle at 20% 20%, rgba(250,204,21,0.14) 0px, transparent 35%), radial-gradient(circle at 80% 75%, rgba(148,163,184,0.16) 0px, transparent 40%)',
    titleBg: '#2e3447',
    titleBorder: '#090b10',
    titleText: '#fef9c3',
    stripBg: 'rgba(250, 204, 21, 0.12)',
    stripText: '#fde047',
    artFrameBorder: '#64748b',
    artFrameOuter: '#1c202d',
    textBoxBg: '#e6eaf2',
    textBoxBorder: '#334155',
    textColor: '#0f172a',
    subTextColor: '#334155',
    starBg: '#090d16',
    starBorder: '#fde047',
    starColor: '#fde047',
    starAlign: 'left',
    badgeBg: '#111827',
    badgeText: '#fde047',
    canvasPalette: {
      outer: '#202430',
      inner: '#2e3447',
      border: '#05070b',
      textBg: '#e6eaf2',
      label: 'XYZ',
    },
  },
  link: {
    id: 'link',
    label: 'Link',
    shortLabel: 'LINK',
    isMonster: true,
    isExtraDeck: true,
    outerBorder: '#071a38',
    innerBevel: 'rgba(147, 197, 253, 0.45)',
    frameGradient: 'linear-gradient(155deg, #1e5cb3 0%, #134185 55%, #0a2959 100%)',
    textureOverlay:
      'repeating-linear-gradient(60deg, rgba(147,197,253,0.09) 0px, rgba(147,197,253,0.09) 1px, transparent 1px, transparent 8px), repeating-linear-gradient(-60deg, rgba(147,197,253,0.09) 0px, rgba(147,197,253,0.09) 1px, transparent 1px, transparent 8px)',
    titleBg: '#2a6dc9',
    titleBorder: '#09224a',
    titleText: '#ffffff',
    stripBg: 'rgba(7, 26, 56, 0.45)',
    stripText: '#e0f2fe',
    artFrameBorder: '#0c2c5e',
    artFrameOuter: '#1b55a6',
    textBoxBg: '#e4eefb',
    textBoxBorder: '#163f7d',
    textColor: '#0c1b33',
    subTextColor: '#1e427d',
    starBg: '#0c2c5e',
    starBorder: '#93c5fd',
    starColor: '#e0f2fe',
    starAlign: 'right',
    badgeBg: '#0c2c5e',
    badgeText: '#bae6fd',
    canvasPalette: {
      outer: '#18509e',
      inner: '#2a6dc9',
      border: '#071a38',
      textBg: '#e4eefb',
      label: 'LINK',
    },
  },
  spell: {
    id: 'spell',
    label: 'Spell',
    shortLabel: 'SPELL',
    isMonster: false,
    isExtraDeck: false,
    outerBorder: '#072e24',
    innerBevel: 'rgba(167, 243, 208, 0.5)',
    frameGradient: 'linear-gradient(155deg, #2ca387 0%, #19856d 55%, #0f5f4d 100%)',
    textureOverlay:
      'radial-gradient(circle at 25% 20%, rgba(167,243,208,0.2), transparent 55%)',
    titleBg: '#5ac7ad',
    titleBorder: '#0b3d30',
    titleText: '#04241c',
    stripBg: 'rgba(7, 46, 36, 0.14)',
    stripText: '#04241c',
    artFrameBorder: '#0b3d30',
    artFrameOuter: '#2d9980',
    textBoxBg: '#dcf5ee',
    textBoxBorder: '#115746',
    textColor: '#08241d',
    subTextColor: '#115746',
    starBg: '#0f5f4d',
    starBorder: '#a7f3d0',
    starColor: '#a7f3d0',
    starAlign: 'right',
    badgeBg: '#5ac7ad',
    badgeText: '#072e24',
    canvasPalette: {
      outer: '#23947a',
      inner: '#5ac7ad',
      border: '#072e24',
      textBg: '#dcf5ee',
      label: 'SPELL',
    },
  },
  trap: {
    id: 'trap',
    label: 'Trap',
    shortLabel: 'TRAP',
    isMonster: false,
    isExtraDeck: false,
    outerBorder: '#3b0823',
    innerBevel: 'rgba(251, 207, 232, 0.48)',
    frameGradient: 'linear-gradient(155deg, #c24683 0%, #9b2a62 55%, #751847 100%)',
    textureOverlay:
      'radial-gradient(circle at 25% 20%, rgba(251,207,232,0.2), transparent 55%)',
    titleBg: '#df78ab',
    titleBorder: '#4a0d2d',
    titleText: '#260616',
    stripBg: 'rgba(59, 8, 35, 0.16)',
    stripText: '#260616',
    artFrameBorder: '#4a0d2d',
    artFrameOuter: '#b03c75',
    textBoxBg: '#fae2ef',
    textBoxBorder: '#691540',
    textColor: '#240716',
    subTextColor: '#691540',
    starBg: '#751847',
    starBorder: '#fbcfe8',
    starColor: '#fbcfe8',
    starAlign: 'right',
    badgeBg: '#df78ab',
    badgeText: '#3b0823',
    canvasPalette: {
      outer: '#b03c75',
      inner: '#df78ab',
      border: '#3b0823',
      textBg: '#fae2ef',
      label: 'TRAP',
    },
  },
};

export interface CardFrameInput {
  category?: CardCategory;
  frame?: CardFrame;
  monsterType?: string;
  divineAttribute?: boolean;
  isPendulum?: boolean;
  pendulumScale?: number;
  pendulumText?: string;
  linkRating?: number;
  rank?: number;
}

export function resolveCardFrameId(card: CardFrameInput): CanonicalCardFrameId {
  if (card.category === 'spell') return 'spell';
  if (card.category === 'trap') return 'trap';
  if (
    card.frame === 'normal' ||
    card.frame === 'effect' ||
    card.frame === 'ritual' ||
    card.frame === 'fusion' ||
    card.frame === 'synchro' ||
    card.frame === 'xyz' ||
    card.frame === 'link' ||
    card.frame === 'spell' ||
    card.frame === 'trap'
  ) {
    return card.frame;
  }
  const mt = (card.monsterType ?? '').toLowerCase();
  if (mt.includes('link') || typeof card.linkRating === 'number') return 'link';
  if (mt.includes('xyz') || typeof card.rank === 'number') return 'xyz';
  if (mt.includes('synchro')) return 'synchro';
  if (mt.includes('fusion')) return 'fusion';
  if (mt.includes('ritual')) return 'ritual';
  if (mt.includes('effect')) return 'effect';
  return 'normal';
}

export function classifyCardFrame(card: CardFrameInput): CardFrameTheme {
  const id = resolveCardFrameId(card);
  const spec = FRAME_SPECS[id];
  const isPendulum = Boolean(
    spec.isMonster &&
      (card.isPendulum ||
        typeof card.pendulumScale === 'number' ||
        Boolean(card.pendulumText) ||
        (card.monsterType ?? '').toLowerCase().includes('pendulum'))
  );
  const isDivine = Boolean(card.divineAttribute);
  const isToken = Boolean((card.monsterType ?? '').toLowerCase().includes('token'));

  const pendulumGradient = isPendulum
    ? `linear-gradient(180deg, transparent 0%, transparent 48%, #1d8a71 54%, #136350 100%)`
    : spec.frameGradient;

  return {
    ...spec,
    isPendulum,
    isDivine,
    isToken,
    pendulumGradient,
    pendulumBg: '#dff5ee',
    pendulumBorder: '#0f5f4d',
    pendulumAccent: '#19856d',
  };
}

export function isExtraDeckCard(card: Pick<TcgCard, 'category' | 'frame' | 'monsterType' | 'linkRating' | 'rank'>): boolean {
  return classifyCardFrame(card).isExtraDeck;
}

export function getCardFrameBadgeLabel(card: CardFrameInput): string {
  const theme = classifyCardFrame(card);
  if (theme.isPendulum) {
    return `${theme.label} Pendulum`;
  }
  if (theme.isDivine) {
    return `${theme.label} · DIVINE`;
  }
  return theme.label;
}

export function getFramePaletteMap(): Record<CardFrame, CardFrameCanvasPalette> {
  return {
    normal: FRAME_SPECS.normal.canvasPalette,
    effect: FRAME_SPECS.effect.canvasPalette,
    fusion: FRAME_SPECS.fusion.canvasPalette,
    ritual: FRAME_SPECS.ritual.canvasPalette,
    synchro: FRAME_SPECS.synchro.canvasPalette,
    xyz: FRAME_SPECS.xyz.canvasPalette,
    link: FRAME_SPECS.link.canvasPalette,
    spell: FRAME_SPECS.spell.canvasPalette,
    trap: FRAME_SPECS.trap.canvasPalette,
  };
}
