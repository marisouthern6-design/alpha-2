/**
 * Underground Duelist Network Progression & Transaction Helpers
 * Safely updates SaveData.underground, cardCollection, DP, ownedClothing, and Board Shop unlocks.
 */
import type { MapId, SaveData, UndergroundState } from '../types/game';
import {
  BOUNTY_CONTRACTS,
  SHADOW_DUELS,
  UNDERGROUND_ARENAS,
  UNDERGROUND_OPPONENTS,
  UNDERGROUND_TIERS,
  UNDERGROUND_TOURNAMENTS,
  type BlackMarketOffer,
  type BountyContractDef,
  type BountyStageDef,
  type ShadowDuelDef,
  type UndergroundTierDef,
} from '../data/undergroundData';
import { createInitialUndergroundState } from './saveSystem';
import { loadPurchasedBoardItems, savePurchasedBoardItems } from './boardStorage';
import { recordCanonicalMerchantTx } from './canonicalCharacter';
import { getCard } from '../data/tcgCards';

export function getUndergroundState(save: SaveData): UndergroundState {
  return save.underground ?? createInitialUndergroundState();
}

export function getCurrentUndergroundTier(rep: number): UndergroundTierDef {
  let active = UNDERGROUND_TIERS[0];
  for (const t of UNDERGROUND_TIERS) {
    if (rep >= t.minRep) active = t;
  }
  return active;
}

export function getNextUndergroundTier(rep: number): UndergroundTierDef | null {
  return UNDERGROUND_TIERS.find((t) => t.minRep > rep) ?? null;
}

export function getRotationSeedForSave(save: SaveData, serverSeed?: number): number {
  if (typeof serverSeed === 'number' && serverSeed > 0) return serverSeed;
  const day = save.academic?.day ?? 1;
  const periodIdx =
    save.academic?.period === 'Class 1'
      ? 1
      : save.academic?.period === 'Class 2'
        ? 2
        : save.academic?.period === 'Lunch'
          ? 3
          : save.academic?.period === 'Free'
            ? 4
            : 5;
  return day * 7 + periodIdx;
}

export function getActiveBountyStage(
  save: SaveData,
  bounty: BountyContractDef
): { contract: BountyContractDef; stage: BountyStageDef } | null {
  const ug = getUndergroundState(save);
  const prog = ug.bountiesProgress[bounty.id];
  if (prog?.claimed) return null;
  const defeated = new Set(prog?.defeatedStages ?? []);
  const nextStage = bounty.stages.find((s) => !defeated.has(s.stage));
  if (!nextStage) return null;
  return { contract: bounty, stage: nextStage };
}

export function getBountyTargetsForMap(
  save: SaveData,
  mapId: MapId
): Array<{ contract: BountyContractDef; stage: BountyStageDef }> {
  const ug = getUndergroundState(save);
  const rep = ug.reputation;
  const results: Array<{ contract: BountyContractDef; stage: BountyStageDef }> = [];
  for (const contract of BOUNTY_CONTRACTS) {
    // Allow encountering tracked bounty OR any unlocked bounty whose active stage is on this map
    const unlocked = ug.activeBountyId === contract.id || rep >= contract.minRep;
    if (!unlocked) continue;
    const active = getActiveBountyStage(save, contract);
    if (active && active.stage.mapId === mapId) {
      results.push(active);
    }
  }
  return results;
}

export function unlockBoardThemeInStorage(themeId: string): void {
  const key = `theme:${themeId}`;
  const existing = loadPurchasedBoardItems();
  if (!existing.includes(key)) {
    savePurchasedBoardItems([...existing, key]);
  }
}

export function recordArenaVisit(save: SaveData, mapId: MapId): SaveData {
  const arena = UNDERGROUND_ARENAS.find((a) => a.mapId === mapId);
  if (!arena) return save;
  const ug = getUndergroundState(save);
  const discovered = ug.discoveredArenaIds.includes(arena.id)
    ? ug.discoveredArenaIds
    : [...ug.discoveredArenaIds, arena.id];
  const shadowUnlocked = ug.shadowUnlocked || mapId === 'shadow_sanctum';
  if (discovered === ug.discoveredArenaIds && shadowUnlocked === ug.shadowUnlocked) {
    return save;
  }
  return {
    ...save,
    underground: {
      ...ug,
      discoveredArenaIds: discovered,
      shadowUnlocked,
    },
  };
}

export function applyUndergroundOpponentResult(
  save: SaveData,
  opponentId: string,
  won: boolean
): { next: SaveData; summary: string } {
  const opp = UNDERGROUND_OPPONENTS.find((o) => o.id === opponentId);
  const ug = getUndergroundState(save);
  if (!opp) return { next: save, summary: '' };

  if (!won) {
    const dpLoss = opp.stakeDp > 0 ? Math.min(save.player.dp, opp.stakeDp) : 0;
    return {
      next: {
        ...save,
        player: {
          ...save.player,
          dp: Math.max(0, save.player.dp - dpLoss),
          losses: save.player.losses + 1,
        },
      },
      summary: dpLoss > 0 ? `Lost ${dpLoss} DP stake in the Underground Ring.` : 'Defeated in Underground Duel.',
    };
  }

  const nextCards = { ...save.cardCollection };
  const cardNotes: string[] = [];
  if (opp.rewardCards) {
    for (const [code, qty] of Object.entries(opp.rewardCards)) {
      nextCards[code] = (nextCards[code] ?? 0) + qty;
      cardNotes.push(getCard(code).name);
    }
  }
  const nextClothing = new Set(save.ownedClothing ?? []);
  if (opp.rewardClothing) {
    for (const item of opp.rewardClothing) nextClothing.add(item);
  }
  if (opp.rewardPlaymat) {
    unlockBoardThemeInStorage(opp.rewardPlaymat);
  }

  const nextRep = ug.reputation + opp.rewardRep;
  const defeated = ug.defeatedOpponents.includes(opp.id)
    ? ug.defeatedOpponents
    : [...ug.defeatedOpponents, opp.id];

  const parts = [`+${opp.rewardDp} DP`, `+${opp.rewardRep} Rep`];
  if (cardNotes.length) parts.push(cardNotes.join(', '));
  if (opp.rewardPlaymat) parts.push(`Playmat Unlocked`);

  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + opp.rewardDp,
        reputation: save.player.reputation + Math.ceil(opp.rewardRep / 4),
        wins: save.player.wins + 1,
      },
      cardCollection: nextCards,
      ownedClothing: Array.from(nextClothing),
      underground: {
        ...ug,
        reputation: nextRep,
        wins: ug.wins + 1,
        defeatedOpponents: defeated,
        shadowUnlocked: ug.shadowUnlocked || nextRep >= 500,
      },
    },
    summary: `Victory vs. ${opp.name}! ${parts.join(' · ')}`,
  };
}

export function applyUndergroundTournamentVictory(
  save: SaveData,
  tournamentId: string
): { next: SaveData; summary: string } {
  const cup = UNDERGROUND_TOURNAMENTS.find((t) => t.id === tournamentId);
  const ug = getUndergroundState(save);
  if (!cup) return { next: save, summary: '' };

  const nextCards = { ...save.cardCollection };
  const cardNames: string[] = [];
  for (const [code, qty] of Object.entries(cup.rewardCards)) {
    nextCards[code] = (nextCards[code] ?? 0) + qty;
    cardNames.push(getCard(code).name);
  }
  const nextClothing = new Set(save.ownedClothing ?? []);
  if (cup.rewardClothing) {
    for (const item of cup.rewardClothing) nextClothing.add(item);
  }
  if (cup.rewardPlaymat) {
    unlockBoardThemeInStorage(cup.rewardPlaymat);
  }

  const wonTournaments = ug.wonTournaments.includes(cup.id)
    ? ug.wonTournaments
    : [...ug.wonTournaments, cup.id];
  const storyTournaments = save.story?.wonTournaments ?? [];
  const nextStoryTournaments = storyTournaments.includes(cup.id)
    ? storyTournaments
    : [...storyTournaments, cup.id];

  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + cup.rewardDp,
        reputation: save.player.reputation + Math.ceil(cup.rewardRep / 3),
        wins: save.player.wins + 1,
      },
      cardCollection: nextCards,
      ownedClothing: Array.from(nextClothing),
      story: save.story
        ? { ...save.story, wonTournaments: nextStoryTournaments }
        : save.story,
      underground: {
        ...ug,
        reputation: ug.reputation + cup.rewardRep,
        wins: ug.wins + 1,
        wonTournaments,
      },
    },
    summary: `Champion: ${cup.name}! +${cup.rewardDp} DP · +${cup.rewardRep} Rep · ${cardNames.join(', ')}`,
  };
}

export function applyShadowDuelResult(
  save: SaveData,
  shadowDef: ShadowDuelDef,
  won: boolean
): { next: SaveData; summary: string } {
  const ug = getUndergroundState(save);
  if (!won) {
    return {
      next: {
        ...save,
        player: { ...save.player, losses: save.player.losses + 1 },
      },
      summary: `${shadowDef.name} overwhelmed you in the Shadow Realm.`,
    };
  }
  const nextCards = { ...save.cardCollection };
  const cardNames: string[] = [];
  for (const [code, qty] of Object.entries(shadowDef.rewardCards)) {
    nextCards[code] = (nextCards[code] ?? 0) + qty;
    cardNames.push(getCard(code).name);
  }
  const nextClothing = new Set(save.ownedClothing ?? []);
  if (shadowDef.rewardClothing) {
    for (const item of shadowDef.rewardClothing) nextClothing.add(item);
  }
  if (shadowDef.rewardPlaymat) {
    unlockBoardThemeInStorage(shadowDef.rewardPlaymat);
  }
  const defeated = ug.defeatedOpponents.includes(shadowDef.id)
    ? ug.defeatedOpponents
    : [...ug.defeatedOpponents, shadowDef.id];

  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + shadowDef.rewardDp,
        reputation: save.player.reputation + Math.ceil(shadowDef.rewardRep / 3),
        wins: save.player.wins + 1,
      },
      cardCollection: nextCards,
      ownedClothing: Array.from(nextClothing),
      underground: {
        ...ug,
        reputation: ug.reputation + shadowDef.rewardRep,
        wins: ug.wins + 1,
        shadowWins: ug.shadowWins + 1,
        defeatedOpponents: defeated,
        shadowUnlocked: true,
      },
    },
    summary: `Shadow Duel Cleared vs. ${shadowDef.name}! +${shadowDef.rewardDp} DP · +${shadowDef.rewardRep} Rep · ${cardNames.join(', ')}`,
  };
}

export function applyBountyStageResult(
  save: SaveData,
  contractId: string,
  stageNum: number,
  won: boolean
): { next: SaveData; summary: string; readyToClaim: boolean } {
  const contract = BOUNTY_CONTRACTS.find((b) => b.id === contractId);
  const ug = getUndergroundState(save);
  if (!contract) return { next: save, summary: '', readyToClaim: false };
  const stg = contract.stages.find((s) => s.stage === stageNum);
  if (!stg) return { next: save, summary: '', readyToClaim: false };

  if (!won) {
    return {
      next: {
        ...save,
        player: { ...save.player, losses: save.player.losses + 1 },
      },
      summary: `Target ${stg.targetName} escaped! Track them down again.`,
      readyToClaim: false,
    };
  }

  const prevProg = ug.bountiesProgress[contract.id] ?? {
    stage: 1,
    defeatedStages: [],
    discoveredMaps: [],
    claimed: false,
  };
  const defeatedStages = prevProg.defeatedStages.includes(stageNum)
    ? prevProg.defeatedStages
    : [...prevProg.defeatedStages, stageNum];
  const discoveredMaps = prevProg.discoveredMaps.includes(stg.mapId)
    ? prevProg.discoveredMaps
    : [...prevProg.discoveredMaps, stg.mapId];

  const allCleared = contract.stages.every((s) => defeatedStages.includes(s.stage));
  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + stg.stageRewardDp,
        reputation: save.player.reputation + Math.ceil(stg.stageRewardRep / 4),
        wins: save.player.wins + 1,
      },
      underground: {
        ...ug,
        reputation: ug.reputation + stg.stageRewardRep,
        wins: ug.wins + 1,
        bountiesProgress: {
          ...ug.bountiesProgress,
          [contract.id]: {
            stage: Math.min(contract.stages.length, stageNum + 1),
            defeatedStages,
            discoveredMaps,
            claimed: prevProg.claimed,
          },
        },
      },
    },
    summary: allCleared
      ? `Bounty Target Eliminated! Claim final reward on the Bounty Board (+${stg.stageRewardDp} DP).`
      : `Stage ${stageNum} Cleared! +${stg.stageRewardDp} DP · +${stg.stageRewardRep} Rep · Next clue unlocked.`,
    readyToClaim: allCleared,
  };
}

export function claimBountyReward(
  save: SaveData,
  contractId: string
): { next: SaveData; summary: string } | null {
  const contract = BOUNTY_CONTRACTS.find((b) => b.id === contractId);
  const ug = getUndergroundState(save);
  if (!contract) return null;
  const prog = ug.bountiesProgress[contract.id];
  if (!prog || prog.claimed) return null;
  const allCleared = contract.stages.every((s) => prog.defeatedStages.includes(s.stage));
  if (!allCleared) return null;

  const nextCards = { ...save.cardCollection };
  const cardNames: string[] = [];
  for (const [code, qty] of Object.entries(contract.finalRewardCards)) {
    nextCards[code] = (nextCards[code] ?? 0) + qty;
    cardNames.push(getCard(code).name);
  }
  const nextClothing = new Set(save.ownedClothing ?? []);
  if (contract.finalRewardClothing) {
    for (const item of contract.finalRewardClothing) nextClothing.add(item);
  }
  if (contract.finalRewardPlaymat) {
    unlockBoardThemeInStorage(contract.finalRewardPlaymat);
  }

  return {
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + contract.finalRewardDp,
        reputation: save.player.reputation + Math.ceil(contract.finalRewardRep / 4),
      },
      cardCollection: nextCards,
      ownedClothing: Array.from(nextClothing),
      underground: {
        ...ug,
        reputation: ug.reputation + contract.finalRewardRep,
        activeBountyId: ug.activeBountyId === contract.id ? undefined : ug.activeBountyId,
        bountiesProgress: {
          ...ug.bountiesProgress,
          [contract.id]: { ...prog, claimed: true },
        },
      },
    },
    summary: `Bounty Complete: ${contract.codeName}! +${contract.finalRewardDp} DP · +${contract.finalRewardRep} Rep · ${cardNames.join(', ')}`,
  };
}

export function purchaseBlackMarketOffer(
  save: SaveData,
  offer: BlackMarketOffer
): { ok: true; next: SaveData; pulledNames: string[]; summary: string } | { ok: false; error: string } {
  const ug = getUndergroundState(save);
  if (ug.reputation < offer.minRep) {
    return { ok: false, error: `Requires ${offer.minRep} Underground Rep.` };
  }
  if (save.player.dp < offer.priceDp) {
    return { ok: false, error: `Need ${offer.priceDp} DP.` };
  }
  if (offer.category === 'cosmetic' && offer.clothingKey && save.ownedClothing?.includes(offer.clothingKey)) {
    return { ok: false, error: 'Already owned in Wardrobe.' };
  }
  if (offer.category === 'playmat' && offer.boardThemeId && loadPurchasedBoardItems().includes(`theme:${offer.boardThemeId}`)) {
    return { ok: false, error: 'Playmat already unlocked in Board Editor.' };
  }

  const nextCards = { ...save.cardCollection };
  const pulledNames: string[] = [];
  if (offer.category === 'card' && offer.passcode) {
    nextCards[offer.passcode] = (nextCards[offer.passcode] ?? 0) + 1;
    pulledNames.push(getCard(offer.passcode).name);
  } else if (offer.category === 'pack' && offer.packCardPasscodes) {
    for (const code of offer.packCardPasscodes) {
      nextCards[code] = (nextCards[code] ?? 0) + 1;
      pulledNames.push(getCard(code).name);
    }
  }

  const nextClothing = new Set(save.ownedClothing ?? []);
  if (offer.category === 'cosmetic' && offer.clothingKey) {
    nextClothing.add(offer.clothingKey);
    pulledNames.push(offer.name);
  }
  if (offer.category === 'playmat' && offer.boardThemeId) {
    unlockBoardThemeInStorage(offer.boardThemeId);
    pulledNames.push(offer.name);
  }

  const purchasedItems = ug.purchasedItems.includes(offer.id)
    ? ug.purchasedItems
    : [...ug.purchasedItems, offer.id];

  recordCanonicalMerchantTx({
    shopTxCount: 1,
    shopDpSpent: offer.priceDp,
    blackMarketTxCount: 1,
  });

  return {
    ok: true,
    pulledNames,
    summary: `Purchased ${pulledNames.join(', ')} (-${offer.priceDp} DP)`,
    next: {
      ...save,
      player: { ...save.player, dp: save.player.dp - offer.priceDp },
      cardCollection: nextCards,
      ownedClothing: Array.from(nextClothing),
      underground: {
        ...ug,
        purchasedItems,
        reputation: ug.reputation + 15,
      },
      merchantStats: {
        shopTxCount: (save.merchantStats?.shopTxCount ?? 0) + 1,
        shopDpSpent: (save.merchantStats?.shopDpSpent ?? 0) + offer.priceDp,
        foilStampsApplied: save.merchantStats?.foilStampsApplied ?? (save.foilStampedCards?.length ?? 0),
        draftPacksOpened: save.merchantStats?.draftPacksOpened ?? 0,
        blackMarketTxCount: (save.merchantStats?.blackMarketTxCount ?? 0) + 1,
      },
    },
  };
}

export { SHADOW_DUELS };
