/**
 * Quest Progress Evaluation, Daily Activity Synchronization & Claiming,
 * and Unified Career Mastery / Reputation Progression Breakdown.
 */

import {
  getDailyActivitiesForDay,
  SIDE_QUEST_CATALOG,
  type DailyActivityDef,
  type SideQuestEntryDef,
} from '../data/questData';
import { CARD_BY_PASSCODE, TCG_CARDS } from '../data/tcgCards';
import { STORY_CHAPTERS } from '../data/storyCampaign';
import type { QuestProgressState, SaveData } from '../types/game';
import { GIFT_BY_ID } from './socialSystem';

export interface EvaluatedQuest {
  def: SideQuestEntryDef;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export interface EvaluatedDailyTask {
  def: DailyActivityDef;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export function ensureDailyStateFresh(save: SaveData): SaveData {
  const prev = save.quests ?? {
    activeQuestIds: [],
    completedQuestIds: [],
    claimedQuestIds: [],
    dailyDay: save.academic.day,
    claimedDailyIds: [],
    dailyExtraProgress: {},
    questCustomCounters: {},
  };
  if (prev.dailyDay === save.academic.day) return save;
  return {
    ...save,
    quests: {
      ...prev,
      dailyDay: save.academic.day,
      claimedDailyIds: [],
      dailyExtraProgress: {},
    },
  };
}

export function bumpDailyMetric(
  save: SaveData,
  metric: 'duel_wins_today' | 'shop_or_card_today' | 'maps_today',
  delta = 1
): SaveData {
  const synced = ensureDailyStateFresh(save);
  const q = synced.quests!;
  return {
    ...synced,
    quests: {
      ...q,
      dailyExtraProgress: {
        ...q.dailyExtraProgress,
        [metric]: (q.dailyExtraProgress[metric] ?? 0) + delta,
      },
    },
  };
}

export function evaluateAllQuests(save: SaveData): EvaluatedQuest[] {
  const claimed = new Set(save.quests?.claimedQuestIds ?? []);
  return SIDE_QUEST_CATALOG.map((def) => {
    const raw = def.getProgress(save);
    const current = Math.min(def.targetCount, Math.max(0, raw));
    const isClaimed = claimed.has(def.id);
    const completed = isClaimed || current >= def.targetCount;
    return {
      def,
      current: isClaimed ? def.targetCount : current,
      target: def.targetCount,
      completed,
      claimed: isClaimed,
    };
  });
}

export function evaluateTodayDailies(save: SaveData): EvaluatedDailyTask[] {
  const synced = ensureDailyStateFresh(save);
  const tasks = getDailyActivitiesForDay(synced.academic.day, synced.academic.weekday);
  const claimed = new Set(synced.quests?.claimedDailyIds ?? []);
  return tasks.map((def) => {
    const raw = def.getProgress(synced);
    const current = Math.min(def.targetCount, Math.max(0, raw));
    const isClaimed = claimed.has(def.id);
    const completed = isClaimed || current >= def.targetCount;
    return {
      def,
      current: isClaimed ? def.targetCount : current,
      target: def.targetCount,
      completed,
      claimed: isClaimed,
    };
  });
}

export function claimSideQuestReward(
  save: SaveData,
  questId: string
): { next: SaveData; ok: boolean; message: string } {
  const def = SIDE_QUEST_CATALOG.find((q) => q.id === questId);
  if (!def) return { next: save, ok: false, message: 'Quest not found.' };

  const prevQ: QuestProgressState = save.quests ?? {
    activeQuestIds: [],
    completedQuestIds: [],
    claimedQuestIds: [],
    dailyDay: save.academic.day,
    claimedDailyIds: [],
    dailyExtraProgress: {},
    questCustomCounters: {},
  };

  if (prevQ.claimedQuestIds.includes(questId)) {
    return { next: save, ok: false, message: 'Quest reward already claimed.' };
  }
  if (def.getProgress(save) < def.targetCount) {
    return { next: save, ok: false, message: 'Quest objectives not yet complete.' };
  }

  const nextCollection = { ...save.cardCollection };
  const grantedNames: string[] = [];
  if (def.rewardCards) {
    for (const [passcode, count] of Object.entries(def.rewardCards)) {
      nextCollection[passcode] = (nextCollection[passcode] ?? 0) + count;
      const c = CARD_BY_PASSCODE[passcode];
      if (c) grantedNames.push(c.name);
    }
  }

  const nextGifts = { ...(save.giftInventory ?? {}) };
  if (def.rewardGifts) {
    for (const [gid, count] of Object.entries(def.rewardGifts)) {
      nextGifts[gid] = (nextGifts[gid] ?? 0) + count;
    }
  }

  const dormKey: 'slifer' | 'ra' | 'obelisk' =
    save.player.dorm === 'obelisk'
      ? 'obelisk'
      : save.player.dorm === 'ra'
        ? 'ra'
        : 'slifer';

  const nextDormState = save.dormState
    ? {
        ...save.dormState,
        dormPoints: {
          ...save.dormState.dormPoints,
          [dormKey]: (save.dormState.dormPoints[dormKey] ?? 0) + def.rewardDormPoints,
        },
      }
    : undefined;

  const nextTitles =
    def.rewardTitle && save.competitive && !save.competitive.titles.includes(def.rewardTitle)
      ? [...save.competitive.titles, def.rewardTitle]
      : save.competitive?.titles;

  const next: SaveData = {
    ...save,
    player: {
      ...save.player,
      dp: save.player.dp + def.rewardDp,
      reputation: save.player.reputation + def.rewardRep,
    },
    cardCollection: nextCollection,
    giftInventory: nextGifts,
    ...(nextDormState ? { dormState: nextDormState } : {}),
    ...(save.competitive && nextTitles
      ? { competitive: { ...save.competitive, titles: nextTitles } }
      : {}),
    story: save.story
      ? {
          ...save.story,
          completedSideQuests: Array.from(
            new Set([...save.story.completedSideQuests, questId])
          ),
        }
      : save.story,
    quests: {
      ...prevQ,
      completedQuestIds: Array.from(new Set([...prevQ.completedQuestIds, questId])),
      claimedQuestIds: Array.from(new Set([...prevQ.claimedQuestIds, questId])),
    },
  };

  return {
    ok: true,
    next,
    message: `Quest Complete: ${def.title} (+${def.rewardDp} DP, +${def.rewardRep} Rep${
      grantedNames.length > 0 ? `, +${grantedNames.join(', ')}` : ''
    })`,
  };
}

export function claimDailyTaskReward(
  save: SaveData,
  taskId: string
): { next: SaveData; ok: boolean; message: string } {
  const synced = ensureDailyStateFresh(save);
  const tasks = getDailyActivitiesForDay(synced.academic.day, synced.academic.weekday);
  const def = tasks.find((t) => t.id === taskId);
  if (!def) return { next: save, ok: false, message: 'Daily task not active today.' };
  const q = synced.quests!;
  if (q.claimedDailyIds.includes(taskId)) {
    return { next: save, ok: false, message: 'Daily reward already claimed today.' };
  }
  if (def.getProgress(synced) < def.targetCount) {
    return { next: save, ok: false, message: 'Daily task is not finished yet.' };
  }

  const nextGifts = { ...(synced.giftInventory ?? {}) };
  if (def.rewardGiftId) {
    nextGifts[def.rewardGiftId] = (nextGifts[def.rewardGiftId] ?? 0) + 1;
  }

  const dormKey: 'slifer' | 'ra' | 'obelisk' =
    synced.player.dorm === 'obelisk'
      ? 'obelisk'
      : synced.player.dorm === 'ra'
        ? 'ra'
        : 'slifer';

  const nextDormState = synced.dormState
    ? {
        ...synced.dormState,
        dormPoints: {
          ...synced.dormState.dormPoints,
          [dormKey]: (synced.dormState.dormPoints[dormKey] ?? 0) + def.rewardDormPoints,
        },
      }
    : undefined;

  const giftLabel = def.rewardGiftId ? GIFT_BY_ID[def.rewardGiftId]?.name : undefined;

  const next: SaveData = {
    ...synced,
    player: {
      ...synced.player,
      dp: synced.player.dp + def.rewardDp,
      reputation: synced.player.reputation + def.rewardRep,
    },
    giftInventory: nextGifts,
    ...(nextDormState ? { dormState: nextDormState } : {}),
    quests: {
      ...q,
      claimedDailyIds: [...q.claimedDailyIds, taskId],
    },
  };

  return {
    ok: true,
    next,
    message: `Daily Clear: ${def.title} (+${def.rewardDp} DP, +${def.rewardDormPoints} Dorm Pts${
      giftLabel ? `, +${giftLabel}` : ''
    })`,
  };
}

export interface CareerCategoryScore {
  id: string;
  label: string;
  scoreLabel: string;
  pct: number;
  detail: string;
}

export interface UnifiedProgressionSummary {
  overallPct: number;
  careerRankTitle: string;
  categories: CareerCategoryScore[];
}

export function computeUnifiedProgression(save: SaveData): UnifiedProgressionSummary {
  const distinctCards = Object.values(save.cardCollection).filter((c) => c > 0).length;
  const totalCards = Math.max(1, TCG_CARDS.length);
  const creditsPct = Math.min(100, Math.round((save.academic.credits / 14) * 100));
  const tourneyPct = Math.min(
    100,
    Math.round((((save.competitive?.rp ?? 0) / 1750) * 60) + ((save.competitive?.tournamentsWon ?? 0) * 10))
  );
  const bondsList = Object.values(save.npcBonds ?? {});
  const maxFriend = bondsList.reduce((acc, b) => Math.max(acc, b.friendship), 0);
  const unlockedPartners = bondsList.filter((b) => b.tagPartnerUnlocked || b.friendship >= 55).length;
  const socialPct = Math.min(100, Math.round((maxFriend / 85) * 50 + Math.min(5, unlockedPartners) * 10));

  const visitedPct = Math.min(100, Math.round((new Set(save.visitedMaps).size / 30) * 65 + ((save.exploration?.artifacts.length ?? 0) * 9)));
  const questsDone = evaluateAllQuests(save).filter((q) => q.completed).length;
  const questPct = Math.min(100, Math.round((questsDone / SIDE_QUEST_CATALOG.length) * 100));
  const collectionPct = Math.min(100, Math.round((distinctCards / Math.min(80, totalCards)) * 100));
  const storyDone = save.story?.completedChapters.length ?? 0;
  const repPct = Math.min(100, Math.round((save.player.reputation / 120) * 60 + (storyDone / STORY_CHAPTERS.length) * 40));

  const categories: CareerCategoryScore[] = [
    {
      id: 'academics',
      label: 'Academy Scholarship',
      scoreLabel: `GPA ${save.academic.gpa.toFixed(2)} · ${save.academic.credits} Credits`,
      pct: creditsPct,
      detail: `${save.academic.onTimeClasses ?? save.academic.attendance} on-time classes · ${save.academic.completedExamIds.length} exams passed`,
    },
    {
      id: 'circuit',
      label: 'Duel Circuit & Arena',
      scoreLabel: `${save.competitive?.rp ?? 0} RP · ${save.competitive?.tournamentsWon ?? 0} Titles`,
      pct: tourneyPct,
      detail: `${save.player.wins}W-${save.player.losses}L total · ${save.competitive?.division.replaceAll('_', ' ') ?? 'Bronze'}`,
    },
    {
      id: 'reputation',
      label: 'Campus Reputation & Story',
      scoreLabel: `${save.player.reputation} Rep · Ch.${save.story?.chapter ?? save.storyChapter}`,
      pct: repPct,
      detail: `${storyDone}/${STORY_CHAPTERS.length} campaign chapters cleared`,
    },
    {
      id: 'social',
      label: 'Tag Force Bonds',
      scoreLabel: `${unlockedPartners} Partners · Max ${maxFriend}`,
      pct: socialPct,
      detail: `${bondsList.reduce((a, b) => a + b.totalGifts, 0)} gifts shared across Academy`,
    },
    {
      id: 'exploration',
      label: 'Island Discovery',
      scoreLabel: `${new Set(save.visitedMaps).size} Zones · ${save.exploration?.artifacts.length ?? 0} Relics`,
      pct: visitedPct,
      detail: `${save.exploration?.solvedPuzzles.length ?? 0} puzzles · ${save.openedChests?.length ?? 0} caches opened`,
    },
    {
      id: 'quests',
      label: 'Quests & Campus Life',
      scoreLabel: `${questsDone}/${SIDE_QUEST_CATALOG.length} Quests`,
      pct: questPct,
      detail: `${save.dormState?.dormActivitiesCompleted ?? 0} dorm routines completed`,
    },
    {
      id: 'collection',
      label: 'Card Album Mastery',
      scoreLabel: `${distinctCards}/${totalCards} Cards`,
      pct: collectionPct,
      detail: `${save.foilStampedCards?.length ?? 0} foil-stamped signatures`,
    },
  ];

  const overallPct = Math.round(
    categories.reduce((sum, c) => sum + c.pct, 0) / categories.length
  );

  let careerRankTitle = 'Freshman Applicant';
  if (overallPct >= 88) careerRankTitle = 'Legendary King of Games';
  else if (overallPct >= 72) careerRankTitle = 'Obelisk Valedictorian Ace';
  else if (overallPct >= 52) careerRankTitle = 'Veteran Duel Scholar';
  else if (overallPct >= 30) careerRankTitle = 'Rising Academy Contender';
  else if (save.academic.enrolled) careerRankTitle = 'Enrolled Duelist';

  return { overallPct, careerRankTitle, categories };
}
