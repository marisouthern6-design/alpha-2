import type {
  CampaignEndingId,
  NpcBondState,
  SaveData,
  StoryState,
} from '../types/game';
import {
  ALL_MAIN_MISSIONS,
  ALL_SAGAS,
  CAMPAIGN_ENDINGS,
  CHARACTER_EPISODES,
  EPISODE_BY_ID,
  getSagaOrder,
  LORE_BY_ID,
  MERIDIAN_LORE_ENTRIES,
  MISSION_BY_ID,
  POSTGAME_BY_ID,
  POSTGAME_CONTRACTS,
  SAGA_BY_ID,
  type CampaignEndingDef,
  type CharacterEpisodeDef,
  type PostGameContractDef,
  type SagaDef,
  type SagaId,
  type StoryMissionDef,
} from '../data/campaign';
import { STORY_CHAPTERS } from '../data/storyCampaign';
import { stampCardHistory } from './saveSystem';

export function ensureStoryState(save: SaveData): StoryState {
  const cur = save.story;
  if (cur) {
    return {
      ...cur,
      completedChapters: [...(cur.completedChapters ?? [])],
      completedSideQuests: [...(cur.completedSideQuests ?? [])],
      discoveredSecrets: [...(cur.discoveredSecrets ?? [])],
      wonTournaments: [...(cur.wonTournaments ?? [])],
      activeSagaId: cur.activeSagaId ?? 'prologue',
      currentMissionId: cur.currentMissionId ?? 'prologue_01',
      completedMissionIds: [...(cur.completedMissionIds ?? [])],
      missionChoices: { ...(cur.missionChoices ?? {}) },
      decisionFlags: { ...(cur.decisionFlags ?? {}) },
      activeCharacterEpisodeId: cur.activeCharacterEpisodeId ?? null,
      completedCharacterEpisodes: [...(cur.completedCharacterEpisodes ?? [])],
      discoveredLoreIds: [...(cur.discoveredLoreIds ?? [])],
      endingId: cur.endingId ?? null,
      postGameUnlocked: Boolean(cur.postGameUnlocked || cur.epilogueCleared),
      completedPostGameIds: [...(cur.completedPostGameIds ?? [])],
      replayingMissionId: cur.replayingMissionId ?? null,
    };
  }
  return {
    chapter: save.storyChapter || 1,
    stage: 1,
    objectiveText: ALL_MAIN_MISSIONS[0].objective,
    completedChapters: [],
    epilogueCleared: false,
    newGamePlusCount: 0,
    completedSideQuests: [],
    discoveredSecrets: [],
    wonTournaments: [],
    activeSagaId: 'prologue',
    currentMissionId: 'prologue_01',
    completedMissionIds: [],
    missionChoices: {},
    decisionFlags: {},
    activeCharacterEpisodeId: null,
    completedCharacterEpisodes: [],
    discoveredLoreIds: [],
    endingId: null,
    postGameUnlocked: false,
    completedPostGameIds: [],
    replayingMissionId: null,
  };
}

export function getMissionById(id?: string | null): StoryMissionDef | undefined {
  if (!id) return undefined;
  return MISSION_BY_ID[id];
}

export function getSagaById(id?: string | null): SagaDef | undefined {
  if (!id) return undefined;
  return SAGA_BY_ID[id as SagaId];
}

export function getMissionsForSaga(sagaId: SagaId): StoryMissionDef[] {
  return ALL_MAIN_MISSIONS.filter((m) => m.sagaId === sagaId).sort(
    (a, b) => a.order - b.order
  );
}

export function getCurrentMission(save: SaveData): StoryMissionDef {
  const story = ensureStoryState(save);
  const replaying = story.replayingMissionId
    ? MISSION_BY_ID[story.replayingMissionId]
    : undefined;
  if (replaying) return replaying;
  const current = story.currentMissionId
    ? MISSION_BY_ID[story.currentMissionId]
    : undefined;
  if (current) return current;
  const done = new Set(story.completedMissionIds ?? []);
  return (
    ALL_MAIN_MISSIONS.find((m) => !done.has(m.id)) ??
    ALL_MAIN_MISSIONS[ALL_MAIN_MISSIONS.length - 1]
  );
}

export function isMissionCompleted(missionId: string, save: SaveData): boolean {
  return Boolean(save.story?.completedMissionIds?.includes(missionId));
}

export function isMissionUnlocked(mission: StoryMissionDef, save: SaveData): boolean {
  const story = ensureStoryState(save);
  const done = new Set(story.completedMissionIds ?? []);
  if (done.has(mission.id) || story.currentMissionId === mission.id) return true;
  if (mission.order <= 1) return true;
  const prev = ALL_MAIN_MISSIONS.find((m) => m.order === mission.order - 1);
  if (!prev) return true;
  return done.has(prev.id);
}

function adjustBondInMap(
  relationships: Record<string, number>,
  npcBonds: Record<string, NpcBondState> | undefined,
  npcId: string,
  delta: number
): {
  relationships: Record<string, number>;
  npcBonds: Record<string, NpcBondState>;
} {
  const prevRel = relationships[npcId] ?? 0;
  const nextRel = Math.max(-50, Math.min(100, prevRel + delta));
  const nextRelationships = { ...relationships, [npcId]: nextRel };

  const prevBond = npcBonds?.[npcId] ?? {
    friendship: Math.max(0, prevRel),
    rivalry: prevRel < 0 ? Math.abs(prevRel) : 0,
    totalGifts: 0,
    tagPartnerUnlocked: prevRel >= 55,
    claimedMilestones: [],
  };
  const nextFriend = Math.max(
    0,
    Math.min(100, prevBond.friendship + (delta > 0 ? delta : 0))
  );
  const nextRivalry = Math.max(
    0,
    Math.min(100, prevBond.rivalry + (delta < 0 ? Math.abs(delta) : 0))
  );
  const nextBonds: Record<string, NpcBondState> = {
    ...(npcBonds ?? {}),
    [npcId]: {
      ...prevBond,
      friendship: nextFriend,
      rivalry: nextRivalry,
      tagPartnerUnlocked: prevBond.tagPartnerUnlocked || nextFriend >= 55,
    },
  };
  return { relationships: nextRelationships, npcBonds: nextBonds };
}

function resolveNextMissionId(
  mission: StoryMissionDef,
  choiceId?: string
): string | null {
  if (choiceId && mission.branchChoices) {
    const picked = mission.branchChoices.find((c) => c.id === choiceId);
    if (picked?.nextMissionId !== undefined) return picked.nextMissionId ?? null;
  }
  if (mission.nextMissionId !== undefined) return mission.nextMissionId;
  const nextByOrder = ALL_MAIN_MISSIONS.find((m) => m.order === mission.order + 1);
  return nextByOrder ? nextByOrder.id : null;
}

export function applyWarpUnlockFlags(
  flags: Record<string, string | boolean | number>,
  activeSagaId: string,
  completedMissionIds: string[]
): Record<string, string | boolean | number> {
  const out = { ...flags };
  const sagaOrder = getSagaOrder(activeSagaId);
  const doneSet = new Set(completedMissionIds);
  if (doneSet.has('prologue_03') || doneSet.has('prologue_04') || sagaOrder >= 1) {
    out.train_yugi_talked = true;
  }
  if (doneSet.has('prologue_05') || sagaOrder >= 1) {
    out.entrance_exam_passed = true;
  }
  if (sagaOrder >= 5 || doneSet.has('saga4_08')) {
    out.saga5_unlocked = true;
  }
  if (sagaOrder >= 7 || doneSet.has('saga6_08')) {
    out.saga7_unlocked = true;
  }
  if (sagaOrder >= 10 || doneSet.has('saga9_06')) {
    out.saga10_unlocked = true;
  }
  if (doneSet.has('saga10_08')) {
    out.postgame_unlocked = true;
    out.ch6_finale_cleared = true;
  }
  return out;
}

export function startMissionReplay(save: SaveData, missionId: string): SaveData {
  const mission = MISSION_BY_ID[missionId];
  if (!mission) return save;
  const story = ensureStoryState(save);
  return {
    ...save,
    story: {
      ...story,
      replayingMissionId: mission.id,
    },
  };
}

export function cancelMissionReplay(save: SaveData): SaveData {
  const story = ensureStoryState(save);
  return {
    ...save,
    story: {
      ...story,
      replayingMissionId: null,
    },
  };
}

export function recordStoryDecision(
  save: SaveData,
  patch: Record<string, string | boolean | number>
): SaveData {
  const story = ensureStoryState(save);
  return {
    ...save,
    flags: { ...save.flags, ...patch },
    story: {
      ...story,
      decisionFlags: {
        ...(story.decisionFlags ?? {}),
        ...patch,
      },
    },
  };
}

export function unlockMeridianLore(save: SaveData, loreId: string): SaveData {
  if (!LORE_BY_ID[loreId]) return save;
  const story = ensureStoryState(save);
  const discovered = new Set(story.discoveredLoreIds ?? []);
  discovered.add(loreId);
  return {
    ...save,
    story: {
      ...story,
      discoveredLoreIds: Array.from(discovered),
    },
  };
}

export function completeStoryMission(
  save: SaveData,
  missionId: string,
  choiceId?: string
): {
  next: SaveData;
  completedMission?: StoryMissionDef;
  nextMission?: StoryMissionDef;
  unlockedEnding?: CampaignEndingDef;
  toast?: string;
} {
  const mission = MISSION_BY_ID[missionId];
  if (!mission) return { next: save };

  const curStory = ensureStoryState(save);
  const isReplay =
    curStory.replayingMissionId === missionId ||
    Boolean(curStory.completedMissionIds?.includes(missionId));

  let relationships = { ...save.relationships };
  let npcBonds = save.npcBonds ? { ...save.npcBonds } : undefined;
  const decisionFlags: Record<string, string | boolean | number> = {
    ...(curStory.decisionFlags ?? {}),
  };
  const missionChoices = { ...(curStory.missionChoices ?? {}) };

  if (choiceId && mission.branchChoices) {
    const picked = mission.branchChoices.find((c) => c.id === choiceId);
    if (picked) {
      missionChoices[mission.id] = picked.id;
      Object.assign(decisionFlags, picked.decisionFlags);
      if (picked.bondAdjustments) {
        for (const [npcId, delta] of Object.entries(picked.bondAdjustments)) {
          const res = adjustBondInMap(relationships, npcBonds, npcId, delta);
          relationships = res.relationships;
          npcBonds = res.npcBonds;
        }
      }
    }
  }

  const nextFlags = { ...save.flags, ...decisionFlags };
  if (mission.setsLegacyFlag) {
    nextFlags[mission.setsLegacyFlag] = true;
  }

  // Replaying an already completed mission records choices/XP lightly without duplicating milestone loot
  if (isReplay && curStory.replayingMissionId === missionId) {
    const bonusDp = Math.round(mission.rewardDp * 0.25);
    return {
      next: {
        ...save,
        player: {
          ...save.player,
          dp: save.player.dp + bonusDp,
        },
        flags: nextFlags,
        relationships,
        npcBonds,
        story: {
          ...curStory,
          missionChoices,
          decisionFlags,
          replayingMissionId: null,
        },
      },
      completedMission: mission,
      toast: `Replayed "${mission.title}" (+${bonusDp} Replay DP)`,
    };
  }

  const completedSet = new Set(curStory.completedMissionIds ?? []);
  const firstTime = !completedSet.has(mission.id);
  completedSet.add(mission.id);

  let dpGain = firstTime ? mission.rewardDp : 0;
  let repGain = firstTime ? mission.rewardRep : 0;
  const cardCollection = { ...save.cardCollection };
  let cardHistory = save.cardHistory;
  const ownedClothing = new Set(save.ownedClothing ?? []);
  const discoveredLoreIds = new Set(curStory.discoveredLoreIds ?? []);
  const titles = new Set(save.competitive?.titles ?? ['Academy Challenger']);

  let tempSaveForStamp: SaveData = { ...save, cardHistory };
  if (firstTime && mission.rewardCards) {
    for (const [code, qty] of Object.entries(mission.rewardCards)) {
      cardCollection[code] = (cardCollection[code] ?? 0) + qty;
      cardHistory = stampCardHistory(
        tempSaveForStamp,
        code,
        `Mission Reward: ${mission.title}`
      );
      tempSaveForStamp = { ...tempSaveForStamp, cardHistory };
    }
  }
  if (firstTime && mission.rewardClothing) {
    for (const item of mission.rewardClothing) ownedClothing.add(item);
  }
  if (firstTime && mission.rewardTitle) {
    titles.add(mission.rewardTitle);
  }
  if (mission.rewardLoreId && LORE_BY_ID[mission.rewardLoreId]) {
    discoveredLoreIds.add(mission.rewardLoreId);
  }

  const nextId = resolveNextMissionId(mission, choiceId);
  const nextMission = nextId ? MISSION_BY_ID[nextId] : undefined;

  const isFinalMission = mission.id === 'saga10_08';
  const resolvedActiveSagaId = nextMission
    ? nextMission.sagaId
    : isFinalMission
      ? 'saga_10'
      : mission.sagaId;

  const sagaLegacyChapter =
    mission.setsStoryChapter ??
    SAGA_BY_ID[resolvedActiveSagaId as SagaId]?.legacyChapterMap ??
    curStory.chapter;

  const nextLegacyChapter = Math.max(curStory.chapter, sagaLegacyChapter);
  const completedChaptersSet = new Set(curStory.completedChapters);
  for (const ch of STORY_CHAPTERS) {
    const alreadyCompletedCh = completedChaptersSet.has(ch.chapter);
    if (ch.chapter < nextLegacyChapter || nextFlags[ch.flagKey] || isFinalMission) {
      completedChaptersSet.add(ch.chapter);
      if (!alreadyCompletedCh && ch.rewardClothing) {
        for (const item of ch.rewardClothing) ownedClothing.add(item);
      }
    }
  }

  let unlockedEnding: CampaignEndingDef | undefined;
  let endingId = curStory.endingId ?? null;
  if (isFinalMission) {
    const pickedEndingId = (decisionFlags.chosen_ending ??
      curStory.endingId ??
      'liberation_unbound') as CampaignEndingId;
    unlockedEnding =
      CAMPAIGN_ENDINGS.find((e) => e.id === pickedEndingId) ?? CAMPAIGN_ENDINGS[0];
    endingId = unlockedEnding.id;
    if (!curStory.epilogueCleared) {
      dpGain += unlockedEnding.rewardDp;
      titles.add(unlockedEnding.rewardTitle);
      for (const [code, qty] of Object.entries(unlockedEnding.rewardCards)) {
        cardCollection[code] = (cardCollection[code] ?? 0) + qty;
        cardHistory = stampCardHistory(
          tempSaveForStamp,
          code,
          `Ending Reward: ${unlockedEnding.title}`
        );
        tempSaveForStamp = { ...tempSaveForStamp, cardHistory };
      }
    }
  }

  const completedList = Array.from(completedSet);
  const syncedFlags = applyWarpUnlockFlags(
    nextFlags,
    resolvedActiveSagaId,
    completedList
  );

  const nextObjective = isFinalMission
    ? 'Campaign Complete! Post-Game: Academy Legacy & New Game+ are now open.'
    : nextMission
      ? `${nextMission.title} (${nextMission.locationLabel}): ${nextMission.objective}`
      : curStory.objectiveText;

  const nextSave: SaveData = {
    ...save,
    storyChapter: nextLegacyChapter,
    player: {
      ...save.player,
      dp: save.player.dp + dpGain,
      reputation: save.player.reputation + repGain,
    },
    flags: syncedFlags,
    relationships,
    npcBonds,
    cardCollection,
    cardHistory,
    ownedClothing: Array.from(ownedClothing),
    competitive: save.competitive
      ? {
          ...save.competitive,
          titles: Array.from(titles),
          equippedTitle:
            mission.rewardTitle ??
            unlockedEnding?.rewardTitle ??
            save.competitive.equippedTitle,
        }
      : save.competitive,
    story: {
      ...curStory,
      chapter: nextLegacyChapter,
      stage: completedList.length + 1,
      objectiveText: nextObjective,
      completedChapters: Array.from(completedChaptersSet),
      epilogueCleared: isFinalMission ? true : curStory.epilogueCleared,
      activeSagaId: resolvedActiveSagaId,
      currentMissionId: nextMission ? nextMission.id : mission.id,
      completedMissionIds: completedList,
      missionChoices,
      decisionFlags,
      discoveredLoreIds: Array.from(discoveredLoreIds),
      endingId,
      postGameUnlocked: isFinalMission ? true : Boolean(curStory.postGameUnlocked),
      replayingMissionId: null,
    },
  };

  return {
    next: nextSave,
    completedMission: mission,
    nextMission,
    unlockedEnding,
    toast: firstTime
      ? `Mission Complete: ${mission.title}! (+${dpGain} DP · +${repGain} Rep)`
      : undefined,
  };
}

export function isCharacterEpisodeUnlocked(
  ep: CharacterEpisodeDef,
  save: SaveData
): { unlocked: boolean; reason?: string } {
  const story = ensureStoryState(save);
  const curOrder = getSagaOrder(story.activeSagaId);
  const reqOrder = getSagaOrder(ep.unlockAfterSaga);
  const doneInSaga = getMissionsForSaga(ep.unlockAfterSaga).every((m) =>
    story.completedMissionIds?.includes(m.id)
  );
  if (curOrder <= reqOrder && !doneInSaga && !story.epilogueCleared) {
    const sagaLabel = SAGA_BY_ID[ep.unlockAfterSaga]?.label ?? ep.unlockAfterSaga;
    return { unlocked: false, reason: `Clear ${sagaLabel}` };
  }
  const bondVal =
    save.npcBonds?.[ep.characterId]?.friendship ??
    save.relationships[ep.characterId] ??
    0;
  if (ep.minBond > 0 && bondVal < ep.minBond) {
    return { unlocked: false, reason: `Need ${ep.minBond} Bond (${bondVal})` };
  }
  return { unlocked: true };
}

export function startCharacterEpisode(save: SaveData, episodeId: string): SaveData {
  const ep = EPISODE_BY_ID[episodeId];
  if (!ep) return save;
  const story = ensureStoryState(save);
  return {
    ...save,
    story: {
      ...story,
      activeCharacterEpisodeId: ep.id,
    },
  };
}

export function completeCharacterEpisode(
  save: SaveData,
  episodeId: string
): { next: SaveData; episode?: CharacterEpisodeDef; toast?: string } {
  const ep = EPISODE_BY_ID[episodeId];
  if (!ep) return { next: save };
  const story = ensureStoryState(save);
  const already = Boolean(story.completedCharacterEpisodes?.includes(ep.id));

  const completedSet = new Set(story.completedCharacterEpisodes ?? []);
  completedSet.add(ep.id);
  const decisionFlags = {
    ...(story.decisionFlags ?? {}),
    [ep.decisionKey]: true,
  };

  let dpGain = already ? 0 : ep.rewardDp;
  let repGain = already ? 0 : ep.rewardRep;
  const bondRes = already
    ? { relationships: save.relationships, npcBonds: save.npcBonds }
    : adjustBondInMap(save.relationships, save.npcBonds, ep.characterId, ep.rewardBond);

  const cardCollection = { ...save.cardCollection };
  let cardHistory = save.cardHistory;
  let tempSaveForStamp: SaveData = { ...save, cardHistory };
  if (!already && ep.rewardCards) {
    for (const [code, qty] of Object.entries(ep.rewardCards)) {
      cardCollection[code] = (cardCollection[code] ?? 0) + qty;
      cardHistory = stampCardHistory(
        tempSaveForStamp,
        code,
        `Character Episode: ${ep.title}`
      );
      tempSaveForStamp = { ...tempSaveForStamp, cardHistory };
    }
  }
  const ownedClothing = new Set(save.ownedClothing ?? []);
  if (!already && ep.rewardClothing) {
    for (const item of ep.rewardClothing) ownedClothing.add(item);
  }
  const titles = new Set(save.competitive?.titles ?? ['Academy Challenger']);
  if (!already && ep.rewardTitle) {
    titles.add(ep.rewardTitle);
  }

  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + dpGain,
        reputation: save.player.reputation + repGain,
      },
      flags: { ...save.flags, [ep.decisionKey]: true },
      relationships: bondRes.relationships,
      npcBonds: bondRes.npcBonds,
      cardCollection,
      cardHistory,
      ownedClothing: Array.from(ownedClothing),
      competitive: save.competitive
        ? { ...save.competitive, titles: Array.from(titles) }
        : save.competitive,
      story: {
        ...story,
        activeCharacterEpisodeId: null,
        completedCharacterEpisodes: Array.from(completedSet),
        decisionFlags,
      },
    },
    episode: ep,
    toast: already
      ? `Episode Reviewed: ${ep.title}`
      : `Episode Complete: ${ep.characterName} (+${ep.rewardBond} Bond · +${dpGain} DP)`,
  };
}

export function completePostGameContract(
  save: SaveData,
  contractId: string
): { next: SaveData; contract?: PostGameContractDef; toast?: string } {
  const contract = POSTGAME_BY_ID[contractId];
  if (!contract) return { next: save };
  const story = ensureStoryState(save);
  const completedSet = new Set(story.completedPostGameIds ?? []);
  const firstClear = !completedSet.has(contract.id);
  completedSet.add(contract.id);

  const dpGain = firstClear ? contract.rewardDp : Math.round(contract.rewardDp * 0.35);
  const repGain = firstClear ? contract.rewardRep : 10;

  const cardCollection = { ...save.cardCollection };
  let cardHistory = save.cardHistory;
  let tempSaveForStamp: SaveData = { ...save, cardHistory };
  if (firstClear && contract.rewardCards) {
    for (const [code, qty] of Object.entries(contract.rewardCards)) {
      cardCollection[code] = (cardCollection[code] ?? 0) + qty;
      cardHistory = stampCardHistory(
        tempSaveForStamp,
        code,
        `Post-Game Legacy: ${contract.title}`
      );
      tempSaveForStamp = { ...tempSaveForStamp, cardHistory };
    }
  }
  const titles = new Set(save.competitive?.titles ?? ['Academy Challenger']);
  if (firstClear && contract.rewardTitle) {
    titles.add(contract.rewardTitle);
  }

  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + dpGain,
        reputation: save.player.reputation + repGain,
      },
      cardCollection,
      cardHistory,
      competitive: save.competitive
        ? {
            ...save.competitive,
            titles: Array.from(titles),
            equippedTitle: contract.rewardTitle ?? save.competitive.equippedTitle,
          }
        : save.competitive,
      story: {
        ...story,
        completedPostGameIds: Array.from(completedSet),
      },
    },
    contract,
    toast: `Legacy Contract Clear: ${contract.title} (+${dpGain} DP · +${repGain} Rep)`,
  };
}

export function applyCampaignEnding(
  save: SaveData,
  endingId: CampaignEndingId
): { next: SaveData; ending?: CampaignEndingDef } {
  const ending = CAMPAIGN_ENDINGS.find((e) => e.id === endingId) ?? CAMPAIGN_ENDINGS[0];
  const story = ensureStoryState(save);
  const updated = recordStoryDecision(save, {
    chosen_ending: ending.id,
    final_core_choice: ending.id,
  });
  return {
    next: {
      ...updated,
      story: {
        ...ensureStoryState(updated),
        endingId: ending.id,
      },
    },
    ending,
  };
}

export function resolveStoryDuelVictory(
  save: SaveData,
  opponentId: string
): {
  next: SaveData;
  completedMission?: StoryMissionDef;
  completedEpisode?: CharacterEpisodeDef;
  unlockedEnding?: CampaignEndingDef;
  toast?: string;
} {
  const story = ensureStoryState(save);

  // 1. Active Character Episode takes precedence if opponent matches
  if (story.activeCharacterEpisodeId) {
    const activeEp = EPISODE_BY_ID[story.activeCharacterEpisodeId];
    if (activeEp && activeEp.opponentId === opponentId) {
      const epRes = completeCharacterEpisode(save, activeEp.id);
      return {
        next: epRes.next,
        completedEpisode: epRes.episode,
        toast: epRes.toast,
      };
    }
  }

  // 2. Active Mission (or Replay) whose opponent matches
  const activeMission = getCurrentMission(save);
  if (activeMission.opponentId && activeMission.opponentId === opponentId) {
    const mRes = completeStoryMission(save, activeMission.id);
    return {
      next: mRes.next,
      completedMission: mRes.completedMission,
      unlockedEnding: mRes.unlockedEnding,
      toast: mRes.toast,
    };
  }

  return { next: save };
}

export function resetStoryForNewGamePlus(save: SaveData): SaveData {
  const prevCount = save.story?.newGamePlusCount ?? 0;
  const firstMission = ALL_MAIN_MISSIONS[0];
  return {
    ...save,
    storyChapter: 1,
    position: { mapId: 'moving_train_car', x: 4, y: 5, facing: 'right' },
    visitedMaps: Array.from(new Set([...save.visitedMaps, 'moving_train_car'])),
    flags: {
      starter_deck_received: true,
      heirloom_inspected: Boolean(save.flags.heirloom_inspected),
      story_prologue_active: true,
    },
    story: {
      chapter: 1,
      stage: 1,
      objectiveText: firstMission.objective,
      completedChapters: [],
      epilogueCleared: false,
      newGamePlusCount: prevCount + 1,
      completedSideQuests: save.story?.completedSideQuests ?? [],
      discoveredSecrets: save.story?.discoveredSecrets ?? [],
      wonTournaments: save.story?.wonTournaments ?? [],
      activeSagaId: 'prologue',
      currentMissionId: 'prologue_01',
      completedMissionIds: [],
      missionChoices: {},
      decisionFlags: {},
      activeCharacterEpisodeId: null,
      completedCharacterEpisodes: [],
      discoveredLoreIds: save.story?.discoveredLoreIds ?? [],
      endingId: null,
      postGameUnlocked: false,
      completedPostGameIds: save.story?.completedPostGameIds ?? [],
      replayingMissionId: null,
    },
  };
}

export interface CampaignSummary {
  sagasCompleted: number;
  totalSagas: number;
  missionsCompleted: number;
  totalMissions: number;
  storyPct: number;
  episodesCompleted: number;
  totalEpisodes: number;
  loreFound: number;
  totalLore: number;
  postGameCompleted: number;
  totalPostGame: number;
  activeSaga: SagaDef;
  activeMission: StoryMissionDef;
  activeEnding: CampaignEndingDef | null;
}

export function getStoryCampaignSummary(save: SaveData): CampaignSummary {
  const story = ensureStoryState(save);
  const doneSet = new Set(story.completedMissionIds ?? []);
  const sagasCompleted = ALL_SAGAS.filter((saga) => {
    const missions = getMissionsForSaga(saga.id);
    return missions.length > 0 && missions.every((m) => doneSet.has(m.id));
  }).length;
  const missionsCompleted = Math.min(ALL_MAIN_MISSIONS.length, doneSet.size);
  const storyPct = Math.round((missionsCompleted / ALL_MAIN_MISSIONS.length) * 100);
  const activeMission = getCurrentMission(save);
  const activeSaga =
    SAGA_BY_ID[(story.activeSagaId as SagaId) ?? activeMission.sagaId] ?? ALL_SAGAS[0];
  const activeEnding = story.endingId
    ? CAMPAIGN_ENDINGS.find((e) => e.id === story.endingId) ?? null
    : null;

  return {
    sagasCompleted,
    totalSagas: ALL_SAGAS.length,
    missionsCompleted,
    totalMissions: ALL_MAIN_MISSIONS.length,
    storyPct,
    episodesCompleted: Math.min(
      CHARACTER_EPISODES.length,
      story.completedCharacterEpisodes?.length ?? 0
    ),
    totalEpisodes: CHARACTER_EPISODES.length,
    loreFound: Math.min(
      MERIDIAN_LORE_ENTRIES.length,
      story.discoveredLoreIds?.length ?? 0
    ),
    totalLore: MERIDIAN_LORE_ENTRIES.length,
    postGameCompleted: Math.min(
      POSTGAME_CONTRACTS.length,
      story.completedPostGameIds?.length ?? 0
    ),
    totalPostGame: POSTGAME_CONTRACTS.length,
    activeSaga,
    activeMission,
    activeEnding,
  };
}
