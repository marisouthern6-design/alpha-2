/**
 * Stateful branching dialogue helpers for evaluating conditions,
 * interpolating player tokens, and applying story/shop/bed/quest/reward effects.
 */

import type {
  CampaignEndingId,
  DialogueCondition,
  DialogueEffect,
  Direction,
  MapId,
  SaveData,
} from '../types/game';
import { getSagaOrder, MISSION_BY_ID } from '../data/campaign';
import { STORY_CHAPTERS } from '../data/storyCampaign';
import { getCard } from '../data/tcgCards';
import { formatWeatherLabel, minuteToPeriod, minuteToTimeOfDay } from './academicSystem';
import { stampCardHistory } from './saveSystem';
import {
  applyCampaignEnding,
  completeCharacterEpisode,
  completePostGameContract,
  completeStoryMission,
  ensureStoryState,
  recordStoryDecision,
  startCharacterEpisode,
  unlockMeridianLore,
} from './storyMissionSystem';

export function evaluateCondition(
  cond: DialogueCondition | undefined,
  save: SaveData
): boolean {
  if (!cond) return true;
  if (cond.flagEquals) {
    if (save.flags[cond.flagEquals.key] !== cond.flagEquals.value) return false;
  }
  if (cond.flagNotSet) {
    if (save.flags[cond.flagNotSet] !== undefined && save.flags[cond.flagNotSet] !== false) {
      return false;
    }
  }
  if (cond.minReputation !== undefined && save.player.reputation < cond.minReputation) {
    return false;
  }
  if (cond.minChapter !== undefined) {
    const ch = save.story?.chapter ?? save.storyChapter ?? 1;
    if (ch < cond.minChapter) return false;
  }
  if (cond.dormIs && save.player.dorm !== cond.dormIs) {
    return false;
  }
  if (cond.enrolled !== undefined && Boolean(save.academic?.enrolled) !== cond.enrolled) {
    return false;
  }
  if (cond.hasKey) {
    if ((save.exploration?.keys?.[cond.hasKey] ?? 0) <= 0) return false;
  }
  if (cond.hasArtifact) {
    if (!(save.exploration?.artifacts ?? []).includes(cond.hasArtifact)) return false;
  }
  if (cond.missionIs) {
    if (save.story?.currentMissionId !== cond.missionIs && save.story?.replayingMissionId !== cond.missionIs) {
      return false;
    }
  }
  if (cond.missionCompleted) {
    if (!save.story?.completedMissionIds?.includes(cond.missionCompleted)) return false;
  }
  if (cond.missionNotCompleted) {
    if (save.story?.completedMissionIds?.includes(cond.missionNotCompleted)) return false;
  }
  if (cond.sagaAtLeast) {
    if (getSagaOrder(save.story?.activeSagaId) < getSagaOrder(cond.sagaAtLeast)) return false;
  }
  if (cond.episodeActive) {
    if (save.story?.activeCharacterEpisodeId !== cond.episodeActive) return false;
  }
  if (cond.episodeCompleted) {
    if (!save.story?.completedCharacterEpisodes?.includes(cond.episodeCompleted)) return false;
  }
  if (cond.decisionEquals) {
    const val = save.story?.decisionFlags?.[cond.decisionEquals.key] ?? save.flags[cond.decisionEquals.key];
    if (val !== cond.decisionEquals.value) return false;
  }
  if (cond.bondAtLeast) {
    const bond =
      save.npcBonds?.[cond.bondAtLeast.npcId]?.friendship ??
      save.relationships[cond.bondAtLeast.npcId] ??
      0;
    if (bond < cond.bondAtLeast.value) return false;
  }
  if (cond.postGameUnlocked !== undefined) {
    if (Boolean(save.story?.postGameUnlocked) !== cond.postGameUnlocked) return false;
  }
  return true;
}

export interface DialogueAction {
  openEntranceExam?: boolean;
  startCrowlerEscort?: boolean;
  openClassroom?: NonNullable<DialogueEffect['openClassroom']>;
  openDormDesk?: boolean;
  openDormBed?: boolean;
  openBoutique?: boolean;
  openCardShop?: boolean;
  openFastTravel?: boolean;
  openUnderground?: NonNullable<DialogueEffect['openUnderground']>;
  openTournamentCircuit?: boolean;
  openSpectatorMode?: boolean;
  openGiftDrawer?: string;
  setTagPartner?: string;
  warpTo?: { mapId: MapId; x: number; y: number; facing: Direction };
  launchStoryDuel?: string;
  endingTriggered?: CampaignEndingId;
}

export function applyDialogueEffect(
  effect: DialogueEffect | undefined,
  save: SaveData
): { next: SaveData; toast?: string; action?: DialogueAction } {
  if (!effect) return { next: save };
  let next: SaveData = {
    ...save,
    player: { ...save.player },
    flags: { ...save.flags },
    relationships: { ...save.relationships },
    professorImpressions: { ...save.professorImpressions },
    cardCollection: { ...save.cardCollection },
    ownedClothing: [...(save.ownedClothing ?? [])],
    exploration: save.exploration
      ? {
          ...save.exploration,
          discoveredLocations: [...save.exploration.discoveredLocations],
          keys: { ...save.exploration.keys },
          artifacts: [...save.exploration.artifacts],
          solvedPuzzles: [...save.exploration.solvedPuzzles],
          openedSecrets: [...save.exploration.openedSecrets],
          defeatedLegendaries: [...save.exploration.defeatedLegendaries],
          legendaryWins: { ...save.exploration.legendaryWins },
          discoveredHints: [...save.exploration.discoveredHints],
        }
      : {
          discoveredLocations: [],
          keys: {},
          artifacts: [],
          solvedPuzzles: [],
          openedSecrets: [],
          defeatedLegendaries: [],
          legendaryWins: {},
          discoveredHints: [],
        },
    competitive: save.competitive
      ? {
          ...save.competitive,
          wonEventIds: [...save.competitive.wonEventIds],
          titles: [...save.competitive.titles],
          unlockedHolograms: [...save.competitive.unlockedHolograms],
          matchHistory: [...save.competitive.matchHistory],
        }
      : {
          rp: 0,
          division: 'bronze_beginner',
          bestDivision: 'bronze_beginner',
          wins: 0,
          losses: 0,
          tournamentsWon: 0,
          wonEventIds: [],
          titles: ['Academy Challenger'],
          equippedTitle: 'Academy Challenger',
          unlockedHolograms: ['solid_vision_cyan'],
          equippedHologram: 'solid_vision_cyan',
          hologramsEnabled: true,
          matchHistory: [],
          activeRun: null,
        },
    story: ensureStoryState(save),
  };
  const notes: string[] = [];

  if (effect.setFlag) {
    for (const [k, v] of Object.entries(effect.setFlag)) {
      next.flags[k] = v;
    }
  }
  if (effect.addReputation) {
    next.player.reputation += effect.addReputation;
    notes.push(`${effect.addReputation > 0 ? '+' : ''}${effect.addReputation} Rep`);
  }
  if (effect.addDp) {
    next.player.dp += effect.addDp;
    notes.push(`+${effect.addDp} DP`);
  }
  if (effect.adjustRelationship) {
    const { npcId, delta } = effect.adjustRelationship;
    const prev = next.relationships[npcId] ?? 0;
    const nextVal = Math.max(-50, Math.min(100, prev + delta));
    next.relationships[npcId] = nextVal;
    const prevBond = next.npcBonds?.[npcId] ?? {
      friendship: Math.max(0, prev),
      rivalry: prev < 0 ? Math.abs(prev) : 0,
      totalGifts: 0,
      tagPartnerUnlocked: prev >= 55,
      claimedMilestones: [],
    };
    const nextFriend = Math.max(0, Math.min(100, prevBond.friendship + (delta > 0 ? delta : 0)));
    const nextRivalry = Math.max(0, Math.min(100, prevBond.rivalry + (delta < 0 ? Math.abs(delta) : 0)));
    next.npcBonds = {
      ...(next.npcBonds ?? {}),
      [npcId]: {
        ...prevBond,
        friendship: nextFriend,
        rivalry: nextRivalry,
        tagPartnerUnlocked: prevBond.tagPartnerUnlocked || nextFriend >= 55,
      },
    };
  }
  if (effect.addDormPoints && next.dormState) {
    const { dorm, points } = effect.addDormPoints;
    next.dormState = {
      ...next.dormState,
      dormPoints: {
        ...next.dormState.dormPoints,
        [dorm]: Math.max(0, (next.dormState.dormPoints[dorm] ?? 0) + points),
      },
    };
    notes.push(`+${points} Dorm Points`);
  }
  if (effect.setTagPartner) {
    next.activeTagPartnerId = effect.setTagPartner;
    notes.push(`Tag Partner: ${effect.setTagPartner}`);
  }
  if (effect.adjustProfessor) {
    const { professorId, delta } = effect.adjustProfessor;
    const prev = next.professorImpressions[professorId] ?? 40;
    next.professorImpressions[professorId] = Math.max(0, Math.min(100, prev + delta));
    notes.push(`Faculty ${delta > 0 ? '+' : ''}${delta}`);
  }
  if (effect.grantCards) {
    for (const [passcode, count] of Object.entries(effect.grantCards)) {
      next.cardCollection[passcode] = (next.cardCollection[passcode] ?? 0) + count;
      const wLabel = formatWeatherLabel(next.academic?.weather ?? next.settings?.weather ?? 'breeze');
      next.cardHistory = stampCardHistory(
        next,
        passcode,
        `Gifted on Day ${next.academic?.day ?? 1} · ${wLabel}`
      );
    }
    notes.push(`+${Object.values(effect.grantCards).reduce((a, b) => a + b, 0)} Card(s)`);
  }
  if (effect.grantRandomHelpfulCard) {
    const pool = ['57116033', '44095762', '24094653', '05318639', '56120475', '83764718'];
    const unowned = pool.filter((code) => (next.cardCollection[code] ?? 0) < 3);
    const candidates = unowned.length > 0 ? unowned : pool;
    const pickedCode = candidates[Math.floor(Math.random() * candidates.length)];
    next.cardCollection[pickedCode] = (next.cardCollection[pickedCode] ?? 0) + 1;
    const pickedCard = getCard(pickedCode);
    const cardName = pickedCard?.name ?? 'Winged Kuriboh';
    next.flags.mysterious_gift_card = cardName;
    const wLabel = formatWeatherLabel(next.academic?.weather ?? next.settings?.weather ?? 'breeze');
    next.cardHistory = stampCardHistory(
      next,
      pickedCode,
      `Handed over on Domino Street · ${wLabel}`
    );
    notes.push(`Received ${cardName}!`);
  }
  if (effect.setRecommendedCard) {
    next.recommendedStudentCard = { ...effect.setRecommendedCard };
  }
  if (effect.setLentCard) {
    next.lentCardToNpc = { ...effect.setLentCard };
    next.cardHistory = stampCardHistory(
      next,
      effect.setLentCard.passcode,
      `Loaned copy noted in ${effect.setLentCard.npcId}'s side-deck`
    );
    notes.push(`Loaned ${effect.setLentCard.cardName} copy!`);
  }
  if (effect.setClockMinute !== undefined) {
    const targetMin = ((Math.floor(effect.setClockMinute) % 1440) + 1440) % 1440;
    next.academic = {
      ...next.academic,
      minuteOfDay: targetMin,
      period: minuteToPeriod(targetMin),
    };
    next.settings = {
      ...next.settings,
      timeOfDay: minuteToTimeOfDay(targetMin),
    };
  }
  if (effect.grantClothing && effect.grantClothing.length > 0) {
    const set = new Set(next.ownedClothing ?? []);
    for (const item of effect.grantClothing) set.add(item);
    next.ownedClothing = Array.from(set);
    notes.push(`Wardrobe +${effect.grantClothing.length}`);
  }
  if (effect.advanceStoryChapter && next.story) {
    const targetCh = effect.advanceStoryChapter;
    const prevCh = next.story.chapter;
    if (targetCh > prevCh) {
      for (let c = 1; c < targetCh; c++) {
        if (!next.story.completedChapters.includes(c)) {
          next.story.completedChapters.push(c);
        }
      }
      next.story.chapter = Math.min(6, targetCh);
      next.storyChapter = next.story.chapter;
      const chDef = STORY_CHAPTERS.find((s) => s.chapter === next.story!.chapter);
      if (chDef) next.story.objectiveText = chDef.objective;
      notes.push(`Story Chapter ${next.story.chapter}!`);
    }
  }
  if (effect.completeSideQuest && next.story) {
    if (!next.story.completedSideQuests.includes(effect.completeSideQuest)) {
      next.story.completedSideQuests.push(effect.completeSideQuest);
      notes.push('Side Quest Complete!');
    }
  }
  if (effect.discoverSecret && next.story) {
    if (!next.story.discoveredSecrets.includes(effect.discoverSecret)) {
      next.story.discoveredSecrets.push(effect.discoverSecret);
      notes.push('Island Secret Discovered!');
    }
  }
  if (effect.winTournament && next.story) {
    if (!next.story.wonTournaments.includes(effect.winTournament)) {
      next.story.wonTournaments.push(effect.winTournament);
      notes.push('Tournament Champion!');
    }
  }
  if (effect.grantKeys && next.exploration) {
    for (const [keyId, count] of Object.entries(effect.grantKeys)) {
      next.exploration.keys[keyId] = Math.max(0, (next.exploration.keys[keyId] ?? 0) + count);
    }
    notes.push('Dungeon Key Obtained!');
  }
  if (effect.grantArtifacts && next.exploration) {
    for (const art of effect.grantArtifacts) {
      if (!next.exploration.artifacts.includes(art)) {
        next.exploration.artifacts.push(art);
        notes.push('Ancient Artifact Found!');
      }
    }
  }
  if (effect.discoverLocation && next.exploration) {
    if (!next.exploration.discoveredLocations.includes(effect.discoverLocation)) {
      next.exploration.discoveredLocations.push(effect.discoverLocation);
      notes.push('Secret Location Charted!');
    }
  }
  if (effect.solvePuzzle && next.exploration) {
    if (!next.exploration.solvedPuzzles.includes(effect.solvePuzzle)) {
      next.exploration.solvedPuzzles.push(effect.solvePuzzle);
      notes.push('Ancient Puzzle Solved!');
    }
  }
  if (effect.grantHologram && next.competitive) {
    if (!next.competitive.unlockedHolograms.includes(effect.grantHologram)) {
      next.competitive.unlockedHolograms.push(effect.grantHologram);
      notes.push('Hologram Style Unlocked!');
    }
  }
  if (effect.grantTitle && next.competitive) {
    if (!next.competitive.titles.includes(effect.grantTitle)) {
      next.competitive.titles.push(effect.grantTitle);
      notes.push(`Title: ${effect.grantTitle}`);
    }
  }

  /* ── PHASE 6 CAMPAIGN EFFECTS ── */
  if (effect.recordDecision) {
    next = recordStoryDecision(next, effect.recordDecision);
  }
  if (effect.unlockLore) {
    next = unlockMeridianLore(next, effect.unlockLore);
    notes.push('Meridian Archive Unlocked!');
  }
  if (effect.startMission && MISSION_BY_ID[effect.startMission]) {
    const m = MISSION_BY_ID[effect.startMission];
    next.story = {
      ...ensureStoryState(next),
      activeSagaId: m.sagaId,
      currentMissionId: m.id,
      objectiveText: `${m.title} (${m.locationLabel}): ${m.objective}`,
    };
  }
  if (effect.completeMissionChoice) {
    const res = completeStoryMission(
      next,
      effect.completeMissionChoice.missionId,
      effect.completeMissionChoice.choiceId
    );
    next = res.next;
    if (res.toast) notes.push(res.toast);
  }
  if (effect.completeMission) {
    const res = completeStoryMission(next, effect.completeMission);
    next = res.next;
    if (res.toast) notes.push(res.toast);
  }
  if (effect.startCharacterEpisode) {
    next = startCharacterEpisode(next, effect.startCharacterEpisode);
    notes.push('Character Episode Started!');
  }
  if (effect.completeCharacterEpisode) {
    const res = completeCharacterEpisode(next, effect.completeCharacterEpisode);
    next = res.next;
    if (res.toast) notes.push(res.toast);
  }
  if (effect.completePostGameActivity) {
    const res = completePostGameContract(next, effect.completePostGameActivity);
    next = res.next;
    if (res.toast) notes.push(res.toast);
  }
  let endingTriggered: CampaignEndingId | undefined;
  if (effect.triggerCampaignEnding) {
    const res = applyCampaignEnding(next, effect.triggerCampaignEnding);
    next = res.next;
    if (next.story?.epilogueCleared) {
      endingTriggered = effect.triggerCampaignEnding;
    }
  }

  // Multi-pedestal puzzle completion regardless of activation order
  if (
    next.flags.temple_r1 &&
    next.flags.temple_r2 &&
    next.flags.temple_r3 &&
    !next.flags.temple_runes_solved
  ) {
    next.flags.temple_runes_solved = true;
    next.player.reputation += 25;
    if (next.exploration && !next.exploration.solvedPuzzles.includes('obsidian_temple_runes')) {
      next.exploration.solvedPuzzles.push('obsidian_temple_runes');
    }
    notes.push('Sanctum Rune Gate Unsealed! (+25 Rep)');
  }
  if (
    next.flags.ruins_p1 &&
    next.flags.ruins_p2 &&
    next.flags.ruins_p3 &&
    !next.flags.ruins_vault_unlocked
  ) {
    next.flags.ruins_vault_unlocked = true;
    next.player.reputation += 30;
    if (next.exploration && !next.exploration.solvedPuzzles.includes('millennium_sun_pillars')) {
      next.exploration.solvedPuzzles.push('millennium_sun_pillars');
    }
    notes.push('Millennium Sun Vault Unsealed! (+30 Rep)');
  }

  const action: DialogueAction | undefined =
    effect.openEntranceExam ||
    effect.startCrowlerEscort ||
    effect.openClassroom ||
    effect.openDormDesk ||
    effect.openDormBed ||
    effect.openBoutique ||
    effect.openCardShop ||
    effect.openFastTravel ||
    effect.openUnderground ||
    effect.openTournamentCircuit ||
    effect.openSpectatorMode ||
    effect.openGiftDrawer ||
    effect.warpTo ||
    effect.launchStoryDuel ||
    endingTriggered
      ? {
          openEntranceExam: effect.openEntranceExam,
          startCrowlerEscort: effect.startCrowlerEscort,
          openClassroom: effect.openClassroom,
          openDormDesk: effect.openDormDesk,
          openDormBed: effect.openDormBed,
          openBoutique: effect.openBoutique,
          openCardShop: effect.openCardShop,
          openFastTravel: effect.openFastTravel,
          openUnderground: effect.openUnderground,
          openTournamentCircuit: effect.openTournamentCircuit,
          openSpectatorMode: effect.openSpectatorMode,
          openGiftDrawer: effect.openGiftDrawer,
          warpTo: effect.warpTo,
          launchStoryDuel: effect.launchStoryDuel,
          endingTriggered,
        }
      : undefined;

  return {
    next,
    toast: notes.length > 0 ? notes.join(' · ') : undefined,
    action,
  };
}

export function interpolateText(text: string, save: SaveData): string {
  const dormLabels = {
    unassigned: 'Applicant',
    slifer: 'Slifer Red',
    ra: 'Ra Yellow',
    obelisk: 'Obelisk Blue',
  };
  return text
    .replaceAll('{player}', save.player.name)
    .replaceAll('{dorm}', dormLabels[save.player.dorm])
    .replaceAll('{dp}', String(save.player.dp))
    .replaceAll('{rep}', String(save.player.reputation));
}
