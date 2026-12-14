/**
 * Dormitory Life, Room Customization, Trophies, Evening Activities & Inter-Dorm Cup System
 */

import type {
  DormDeskSetupId,
  DormLampId,
  DormLifeState,
  DormPosterId,
  DormRoomThemeId,
  SaveData,
} from '../types/game';
import { createInitialDormState } from './saveSystem';

export interface DormThemeMeta {
  id: DormRoomThemeId;
  name: string;
  costDp: number;
  rugHex: string;
  trimHex: string;
  bannerHex: string;
  desc: string;
}

export const DORM_THEMES: DormThemeMeta[] = [
  {
    id: 'slifer_cozy',
    name: 'Slifer Crimson Cozy',
    costDp: 0,
    rugHex: '#b8252f',
    trimHex: '#7f1d1d',
    bannerHex: '#dc2626',
    desc: 'Warm cedar floorboards and signature Slifer Red woven rug.',
  },
  {
    id: 'ra_scholar',
    name: 'Ra Yellow Honors Suite',
    costDp: 320,
    rugHex: '#d49a1e',
    trimHex: '#854d0e',
    bannerHex: '#eab308',
    desc: 'Sunlit amber carpet & brass honors trim fit for Ra top scholars.',
  },
  {
    id: 'obelisk_suite',
    name: 'Obelisk Royal Marble',
    costDp: 500,
    rugHex: '#234fa3',
    trimHex: '#1e3a8a',
    bannerHex: '#2563eb',
    desc: 'Polished blue royal rug & gilded chateau wall trim.',
  },
  {
    id: 'cyber_lab',
    name: 'KaibaCorp Cyber Quarters',
    costDp: 650,
    rugHex: '#0f766e',
    trimHex: '#134e4a',
    bannerHex: '#22d3ee',
    desc: 'Sleek Solid-Vision cyan grid carpet and duel telemetry accents.',
  },
  {
    id: 'pharaoh_gold',
    name: 'Pharaoh Sanctuary Gold',
    costDp: 850,
    rugHex: '#92400e',
    trimHex: '#451a03',
    bannerHex: '#facc15',
    desc: 'Millennium-inspired gilded sanctuary tapestry & bronze trim.',
  },
];

export interface DormPosterMeta {
  id: DormPosterId;
  name: string;
  costDp: number;
  frameHex: string;
  artHex: string;
  desc: string;
}

export const DORM_POSTERS: DormPosterMeta[] = [
  {
    id: 'none',
    name: 'Bare Wall',
    costDp: 0,
    frameHex: '#64748b',
    artHex: '#cbd5e1',
    desc: 'Minimalist plaster dorm wall.',
  },
  {
    id: 'winged_kuriboh',
    name: 'Winged Kuriboh Sketch',
    costDp: 0,
    frameHex: '#78350f',
    artHex: '#fde68a',
    desc: 'Cheerful framed duel spirit sketch gifted to freshmen.',
  },
  {
    id: 'elemental_hero',
    name: 'Elemental HERO Neos Banner',
    costDp: 240,
    frameHex: '#1e3a8a',
    artHex: '#38bdf8',
    desc: 'Limited Neo-Space hero poster signed by Slifer dormmates.',
  },
  {
    id: 'cyber_dragon',
    name: 'Cyber Dragon Blueprint',
    costDp: 340,
    frameHex: '#0f172a',
    artHex: '#22d3ee',
    desc: 'Precision Solid-Vision technical schematic from KaibaDome.',
  },
  {
    id: 'dark_magician_girl',
    name: 'Dark Magician Girl Lithograph',
    costDp: 380,
    frameHex: '#581c87',
    artHex: '#f472b6',
    desc: 'Collector gallery print from Domino City Museum.',
  },
  {
    id: 'sacred_beasts',
    name: 'Sacred Beasts Chronicle Scroll',
    costDp: 600,
    frameHex: '#7f1d1d',
    artHex: '#f59e0b',
    desc: 'Rare archival scroll commemorating the Spirit Keys arc.',
  },
];

export const DORM_DESK_SETUPS: Array<{
  id: DormDeskSetupId;
  name: string;
  desc: string;
}> = [
  {
    id: 'standard_desk',
    name: 'Standard Oak Desk',
    desc: 'Clean lecture notebook and brass ink tray.',
  },
  {
    id: 'deck_workbench',
    name: 'Duelist Sleeve Workbench',
    desc: 'Equipped with holographic sleeves, card sorter, and mat.',
  },
  {
    id: 'kaiba_terminal',
    name: 'KaibaCorp Dual Monitor Rig',
    desc: 'Solid-Vision deck simulator and live Academy bracket feed.',
  },
];

export const DORM_LAMPS: Array<{
  id: DormLampId;
  name: string;
  glowHex: string;
  desc: string;
}> = [
  {
    id: 'warm_lamp',
    name: 'Warm Amber Study Lamp',
    glowHex: '#fde68a',
    desc: 'Gentle evening glow for late-night deck tuning.',
  },
  {
    id: 'cyan_holo_lamp',
    name: 'Cyan Holo Emitter Lamp',
    glowHex: '#67e8f9',
    desc: 'Cool cybernetic solid-vision ambient beacon.',
  },
  {
    id: 'gold_lantern',
    name: 'Millennium Sun Lantern',
    glowHex: '#fcd34d',
    desc: 'Golden spirit lantern radiating warm prestige.',
  },
];

export interface DormActivityDef {
  id: 'evening_study' | 'deck_drill' | 'midnight_noodles' | 'honor_review';
  title: string;
  rewardSummary: string;
  desc: string;
}

export const DORM_ACTIVITIES: DormActivityDef[] = [
  {
    id: 'evening_study',
    title: 'Evening Textbook Review',
    rewardSummary: '+1 Academic Credit · +65 DP · +12 Dorm Pts',
    desc: 'Review class transcripts at your desk before tomorrow’s lecture.',
  },
  {
    id: 'deck_drill',
    title: 'Opening-Hand Ratio Drill',
    rewardSummary: '+90 DP · +15 Dorm Pts · +2 Rep',
    desc: 'Goldfish 20 opening hands to sharpen Fusion & Tribute consistency.',
  },
  {
    id: 'midnight_noodles',
    title: 'Dorm Ramen & Tag Chat',
    rewardSummary: '+10 Bond w/ Tag Partner (or Jaden) · +45 DP · +10 Dorm Pts',
    desc: 'Share hot instant noodles in the dorm common room and swap deck stories.',
  },
  {
    id: 'honor_review',
    title: 'Inter-Dorm Cup Prep',
    rewardSummary: '+20 Dorm Pts · +5 Crowler Impression · +50 DP',
    desc: 'Organize study notes and drill duel manners for Dorm Cup points.',
  },
];

export function getDormState(save: SaveData): DormLifeState {
  return save.dormState ?? createInitialDormState(save.player.dorm);
}

export function computeEarnedDormTrophies(save: SaveData): string[] {
  const trophies = new Set<string>(getDormState(save).unlockedTrophies ?? []);
  if (save.academic.credits >= 3) trophies.add('Academy Scholar Ribbon');
  if ((save.competitive?.tournamentsWon ?? 0) >= 1) trophies.add('Campus Champion Cup');
  if ((save.exploration?.artifacts.length ?? 0) >= 2) trophies.add('Island Relic Plaque');
  if ((save.story?.completedChapters.length ?? 0) >= 6) trophies.add('Spirit Key Guardian Trophy');
  if (Object.values(save.npcBonds ?? {}).some((b) => b.friendship >= 55)) {
    trophies.add('Tag Force Emblem');
  }
  return Array.from(trophies);
}

export function unlockOrEquipDormTheme(
  save: SaveData,
  themeId: DormRoomThemeId
): { next: SaveData; ok: boolean; message: string } {
  const meta = DORM_THEMES.find((t) => t.id === themeId);
  if (!meta) return { next: save, ok: false, message: 'Theme not found.' };
  const dorm = getDormState(save);
  const owned = dorm.unlockedThemes.includes(themeId);

  if (!owned) {
    if (save.player.dp < meta.costDp) {
      return { next: save, ok: false, message: `Need ${meta.costDp} DP to unlock ${meta.name}.` };
    }
    return {
      ok: true,
      message: `Unlocked & applied "${meta.name}" (-${meta.costDp} DP)!`,
      next: {
        ...save,
        player: { ...save.player, dp: save.player.dp - meta.costDp },
        dormState: {
          ...dorm,
          roomTheme: themeId,
          unlockedThemes: [...dorm.unlockedThemes, themeId],
        },
      },
    };
  }

  return {
    ok: true,
    message: `Applied "${meta.name}" to your quarters!`,
    next: {
      ...save,
      dormState: {
        ...dorm,
        roomTheme: themeId,
      },
    },
  };
}

export function unlockOrEquipDormPoster(
  save: SaveData,
  posterId: DormPosterId
): { next: SaveData; ok: boolean; message: string } {
  const meta = DORM_POSTERS.find((p) => p.id === posterId);
  if (!meta) return { next: save, ok: false, message: 'Poster not found.' };
  const dorm = getDormState(save);
  const owned = dorm.unlockedPosters.includes(posterId);

  if (!owned) {
    if (save.player.dp < meta.costDp) {
      return { next: save, ok: false, message: `Need ${meta.costDp} DP to purchase ${meta.name}.` };
    }
    return {
      ok: true,
      message: `Hung "${meta.name}" (-${meta.costDp} DP)!`,
      next: {
        ...save,
        player: { ...save.player, dp: save.player.dp - meta.costDp },
        dormState: {
          ...dorm,
          poster: posterId,
          unlockedPosters: [...dorm.unlockedPosters, posterId],
        },
      },
    };
  }

  return {
    ok: true,
    message: `Wall decor updated: ${meta.name}!`,
    next: {
      ...save,
      dormState: {
        ...dorm,
        poster: posterId,
      },
    },
  };
}

export function setDormDeskOrLamp(
  save: SaveData,
  patch: { deskSetup?: DormDeskSetupId; lamp?: DormLampId }
): SaveData {
  const dorm = getDormState(save);
  return {
    ...save,
    dormState: {
      ...dorm,
      ...(patch.deskSetup ? { deskSetup: patch.deskSetup } : {}),
      ...(patch.lamp ? { lamp: patch.lamp } : {}),
    },
  };
}

export function performDormActivity(
  save: SaveData,
  activityId: DormActivityDef['id']
): { next: SaveData; ok: boolean; message: string } {
  const dorm = getDormState(save);
  const day = save.academic.day;
  if (dorm.lastDormActivityDay === day) {
    return {
      next: save,
      ok: false,
      message: 'You already completed your daily Dormitory activity today. Rest for tomorrow!',
    };
  }

  const dormKey: 'slifer' | 'ra' | 'obelisk' =
    save.player.dorm === 'obelisk'
      ? 'obelisk'
      : save.player.dorm === 'ra'
        ? 'ra'
        : 'slifer';

  let dpGain = 50;
  let repGain = 1;
  let creditGain = 0;
  let dormPts = 12;
  let crowlerDelta = 0;
  let bondTargetId: string | null = null;
  let bondGain = 0;

  if (activityId === 'evening_study') {
    dpGain = 65;
    creditGain = 1;
    dormPts = 12;
  } else if (activityId === 'deck_drill') {
    dpGain = 90;
    repGain = 2;
    dormPts = 15;
  } else if (activityId === 'midnight_noodles') {
    dpGain = 45;
    dormPts = 10;
    bondTargetId = save.activeTagPartnerId || 'jaden';
    bondGain = 10;
  } else if (activityId === 'honor_review') {
    dpGain = 50;
    dormPts = 20;
    crowlerDelta = 5;
  }

  const nextBonds = { ...(save.npcBonds ?? {}) };
  const nextRels = { ...save.relationships };
  if (bondTargetId) {
    const curB = nextBonds[bondTargetId] ?? {
      friendship: Math.max(0, nextRels[bondTargetId] ?? 0),
      rivalry: 0,
      totalGifts: 0,
      tagPartnerUnlocked: false,
      claimedMilestones: [],
    };
    const nextFriend = Math.min(100, curB.friendship + bondGain);
    nextBonds[bondTargetId] = {
      ...curB,
      friendship: nextFriend,
      tagPartnerUnlocked: curB.tagPartnerUnlocked || nextFriend >= 55,
    };
    nextRels[bondTargetId] = nextFriend;
  }

  const next: SaveData = {
    ...save,
    player: {
      ...save.player,
      dp: save.player.dp + dpGain,
      reputation: save.player.reputation + repGain,
    },
    academic: {
      ...save.academic,
      credits: save.academic.credits + creditGain,
    },
    professorImpressions: {
      ...save.professorImpressions,
      crowler: Math.min(100, (save.professorImpressions.crowler ?? 40) + crowlerDelta),
    },
    relationships: nextRels,
    npcBonds: nextBonds,
    dormState: {
      ...dorm,
      lastDormActivityDay: day,
      dormActivitiesCompleted: (dorm.dormActivitiesCompleted ?? 0) + 1,
      unlockedTrophies: computeEarnedDormTrophies(save),
      dormPoints: {
        ...dorm.dormPoints,
        [dormKey]: (dorm.dormPoints[dormKey] ?? 0) + dormPts,
      },
    },
  };

  const act = DORM_ACTIVITIES.find((a) => a.id === activityId);
  return {
    ok: true,
    next,
    message: `${act?.title ?? 'Dorm Activity'}: ${act?.rewardSummary ?? ''}`,
  };
}
