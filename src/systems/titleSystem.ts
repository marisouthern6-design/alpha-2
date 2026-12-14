/**
 * Client-Side Title Progress Snapshot & Idempotent Local Reward Evaluator
 *
 * Enforces:
 * - Story / Endless / Shared progression titles evaluate cleanly from genuine gameplay state.
 * - Online-exclusive competitive titles remain strictly server-authoritative (merged via WS ledger/events).
 * - One canonical inventory: all cosmetics/boards/titles/loadouts write back to canonicalCharacter + save.
 */

import type { SaveData } from '../types/game';
import { CARD_BY_PASSCODE } from '../data/tcgCards';
import {
  ONLINE_EXPLORATION_SPOTS,
  ONLINE_SCAVENGE_CACHES,
} from '../data/onlineWorldData';
import {
  CARD_SLEEVES,
  DECK_BOXES,
  EMPTY_TITLE_SNAPSHOT,
  PROFILE_FRAMES,
  SHOWCASE_POSES,
  TITLE_BY_ID,
  TITLE_BY_NAME,
  TITLE_CATALOG,
  TITLE_TRACK_COLLECTIONS,
  TITLE_TREATMENTS,
  computeTitleProgress,
  evaluateUnlockedTitles,
  evaluateUnlockedTracks,
  type AcquiredTitleRecord,
  type TitleDefinition,
  type TitleProgressSnapshot,
  type TitleRewardItem,
  type TitleTrackDefinition,
} from '../data/titleCatalog';
import {
  type CanonicalCharacterRecord,
  type OnlineProfileRecord,
  loadCanonicalCharacter,
  loadOnlineProfile,
  syncTitleUnlocksToCanonical,
} from './canonicalCharacter';
import {
  type EndlessRecords,
  type StoryRunRecords,
  loadCustomDecks,
  loadEndlessRecords,
  loadStoryRunRecords,
} from './modeStorage';
import { unlockBoardThemeInStorage } from './undergroundSystem';
import { createInitialCompetitiveProfile } from './saveSystem';

export interface TitleSnapshotInputs {
  save?: SaveData | null;
  canonical?: CanonicalCharacterRecord | null;
  onlineProfile?: OnlineProfileRecord | null;
  endless?: EndlessRecords | null;
  storyRuns?: StoryRunRecords | null;
  customDecksCount?: number;
}

export function buildClientTitleSnapshot(inputs: TitleSnapshotInputs = {}): TitleProgressSnapshot {
  const canonical = inputs.canonical ?? loadCanonicalCharacter();
  const online = inputs.onlineProfile ?? (canonical ? loadOnlineProfile(canonical) : null);
  const save = inputs.save ?? null;
  const endless = inputs.endless ?? loadEndlessRecords();
  const storyRuns = inputs.storyRuns ?? loadStoryRunRecords();
  const customDecksCount = inputs.customDecksCount ?? loadCustomDecks().length;

  // Shared card collection (canonical takes freshest copy when SaveData isn't passed)
  const collection = save?.cardCollection ?? canonical?.cardCollection ?? {};
  let uniqueCardsOwned = 0;
  let totalCardCopies = 0;
  let uniqueMonstersOwned = 0;
  let uniqueSpellsOwned = 0;
  let uniqueTrapsOwned = 0;
  let uniqueFusionsOwned = 0;

  for (const [code, rawQty] of Object.entries(collection)) {
    const qty = Math.floor(Number(rawQty) || 0);
    if (qty <= 0) continue;
    const card = CARD_BY_PASSCODE[code];
    if (!card) continue;
    uniqueCardsOwned += 1;
    totalCardCopies += qty;
    if (card.category === 'monster') {
      uniqueMonstersOwned += 1;
      if (card.frame === 'fusion') uniqueFusionsOwned += 1;
    } else if (card.category === 'spell') {
      uniqueSpellsOwned += 1;
    } else if (card.category === 'trap') {
      uniqueTrapsOwned += 1;
    }
  }

  // Merchant stats (take cumulative max between canonical merchant stats & save merchant stats + P2P trades)
  const canonM = canonical?.merchantStats;
  const saveM = save?.merchantStats;
  const shopTx = Math.max(canonM?.shopTxCount ?? 0, saveM?.shopTxCount ?? 0);
  const shopDpSpent = Math.max(canonM?.shopDpSpent ?? 0, saveM?.shopDpSpent ?? 0);
  const blackMarketTxCount = Math.max(
    canonM?.blackMarketTxCount ?? 0,
    saveM?.blackMarketTxCount ?? 0,
    save?.underground?.purchasedItems?.length ?? 0
  );
  const draftPacksOpened = Math.max(canonM?.draftPacksOpened ?? 0, saveM?.draftPacksOpened ?? 0);
  const foilStampsApplied = Math.max(
    canonM?.foilStampsApplied ?? 0,
    saveM?.foilStampsApplied ?? 0,
    save?.foilStampedCards?.length ?? 0
  );
  const p2pTradesCompleted = online?.p2pTradesCompleted ?? 0;
  const uniqueTradePartnersCount = online?.uniqueTradePartners?.length ?? 0;
  const cardsTradedCount = online?.cardsTradedCount ?? 0;
  const merchantTotalTx = shopTx + p2pTradesCompleted;

  // Scavenger stats
  const storyChestsOpened = (save?.openedChests?.length ?? 0) + (save?.exploration?.openedSecrets?.length ?? 0);
  const onlineCacheIds = online?.scavengedCaches ?? [];
  const onlineCachesFound = onlineCacheIds.length;
  const relicCacheIds = new Set(
    ONLINE_SCAVENGE_CACHES.filter((c) => c.rarity === 'Relic').map((c) => c.id)
  );
  const onlineRelicCachesFound = onlineCacheIds.filter((id) => relicCacheIds.has(id)).length;
  const totalCachesFound = storyChestsOpened + onlineCachesFound;
  const artifactsCollected = save?.exploration?.artifacts?.length ?? 0;
  const keyItemsFound = Object.values(save?.exploration?.keys ?? {}).filter((v) => v > 0).length;

  // Exploration stats
  const storyMapsVisited = save?.visitedMaps?.length ?? 0;
  const discoveredSpots = online?.discoveredSpots ?? [];
  const onlineSpotsFound = discoveredSpots.length;
  const mythicSpotIds = new Set(
    ONLINE_EXPLORATION_SPOTS.filter((s) => s.rarity === 'Mythic').map((s) => s.id)
  );
  const onlineMythicSpotsFound = discoveredSpots.filter((id) => mythicSpotIds.has(id)).length;
  const uniqueOnlineZonesVisited = online?.visitedOnlineZones?.length ?? (online ? 1 : 0);
  const secretLocationsFound = save?.story?.discoveredSecrets?.length ?? 0;
  const puzzlesSolved = save?.exploration?.solvedPuzzles?.length ?? 0;

  // Duelist & Competitive
  const pvpWins = online?.wins ?? 0;
  const rankedWins = online?.rankedWins ?? 0;
  const casualWins = online?.casualWins ?? 0;
  const placementComplete = (online?.placementPlayed ?? 0) >= 5 ? 1 : 0;
  const rankedRp = online?.rp ?? 0;
  const bestWinStreak = Math.max(online?.bestWinStreak ?? 0, online?.currentWinStreak ?? 0);
  const bo3Wins = online?.bo3Wins ?? 0;
  const tagWins = online?.tagWins ?? 0;
  const onlineHonor = online?.honor ?? 0;
  const totalWinsAllModes =
    (save?.player?.wins ?? 0) +
    pvpWins +
    (endless.survivalTotalWins ?? 0);

  // Tournaments & Spectating
  const storyTournamentsWon = Math.max(
    save?.competitive?.tournamentsWon ?? 0,
    save?.story?.wonTournaments?.length ?? 0
  );
  const onlineTournamentsWon = online?.tournamentsWon ?? 0;
  const onlineTourneyMatchWins = online?.onlineTourneyMatchWins ?? 0;
  const ugTournamentsWon = save?.underground?.wonTournaments?.length ?? 0;
  const totalTournamentsWon = storyTournamentsWon + onlineTournamentsWon + ugTournamentsWon;
  const spectatorMatchesWatched = save?.livingAcademy?.spectatorMatchesWatched ?? 0;
  const cheersGiven = online?.cheersGiven ?? 0;

  // Academy & Dorms
  const classesAttended = save?.academic?.attendance ?? 0;
  const examScoresList = Object.values(save?.academic?.examScores ?? {});
  const examsPassed =
    save?.academic?.completedExamIds?.length ??
    examScoresList.filter((s) => s >= 60).length;
  const examAPlusCount = examScoresList.filter((s) => s >= 90).length;
  const facultyApprovalTotal = Object.values(save?.livingAcademy?.facultyApproval ?? {}).reduce(
    (sum, val) => sum + (Number(val) || 0),
    0
  );
  const dormActivitiesCompleted = save?.dormState?.dormActivitiesCompleted ?? 0;
  const storyDormPts = save?.dormState?.dormPoints
    ? Math.max(...Object.values(save.dormState.dormPoints))
    : 0;
  const dormPointsTotal = Math.max(storyDormPts, online?.dormContributionPts ?? 0);
  const dormWeeklyClaims = online?.dormWeeklyClaims?.length ?? 0;
  const onlineActivitiesClaimed = Object.values(online?.activityProgress ?? {}).filter(
    (a) => a.claimed
  ).length;

  // Social & NPCs
  const friendsCount = online?.friends?.length ?? 0;
  const onlineNpcDefeatedUnique = Object.keys(online?.npcWins ?? {}).filter(
    (k) => (online?.npcWins?.[k] ?? 0) > 0
  ).length;
  const npcChallengeClears = online?.npcChallengeClears?.length ?? 0;
  const clubJoined = online?.clubId ? 1 : 0;
  const clubContribPts = online?.clubContributionPts ?? 0;
  const clubChallengesClaimed = Math.max(
    online?.clubChallengesClaimedCount ?? 0,
    Object.keys(online?.activityProgress ?? {}).filter(
      (k) => k.startsWith('club:') && online?.activityProgress?.[k]?.claimed
    ).length
  );
  const emotesUsedCount = online?.emotesUsedCount ?? 0;
  const partyActionsCount = online?.partyActionsCount ?? 0;
  const storyBondsTrusted = Object.values(save?.npcBonds ?? {}).filter(
    (b) => b.friendship >= 25
  ).length;

  // Story & Underground
  const storyChaptersCleared = save?.story?.completedChapters?.length ?? 0;
  const characterEpisodesCleared = save?.story?.completedCharacterEpisodes?.length ?? 0;
  const sideQuestsCleared = save?.story?.completedSideQuests?.length ?? 0;
  const postGameContractsCleared = save?.story?.completedPostGameIds?.length ?? 0;
  const legendaryDuelistsDefeated = save?.exploration?.defeatedLegendaries?.length ?? 0;
  const undergroundRep = Math.max(save?.underground?.reputation ?? 0, online?.undergroundRep ?? 0);
  const shadowDuelsWon = save?.underground?.shadowWins ?? 0;
  const bountiesClaimed = Object.values(save?.underground?.bountiesProgress ?? {}).filter(
    (b) => b.claimed
  ).length;
  const ugArenasDiscovered = save?.underground?.discoveredArenaIds?.length ?? 0;
  const storyCampaignClears =
    (storyRuns.normalClears ?? 0) +
    (storyRuns.speedrunClears ?? 0) +
    (save?.story?.epilogueCleared ? 1 : 0);
  const speedrunClears = storyRuns.speedrunClears ?? 0;

  // Endless
  const classicBestStage = endless.survivalBestStage ?? 0;
  const classicBestStreak = endless.survivalBestStreak ?? 0;
  const hardBestStage = Math.max(
    endless.classicDifficultyBests?.hard?.bestStage ?? 0,
    endless.roguelikeDifficultyBests?.hard?.bestWave ?? 0
  );
  const unboundBestStage = Math.max(
    endless.classicDifficultyBests?.unbound?.bestStage ?? 0,
    endless.roguelikeDifficultyBests?.unbound?.bestWave ?? 0
  );
  const rogueBestWave = endless.roguelikeBestStage ?? 0;
  const rogueClears = endless.roguelikeClears ?? 0;
  const endlessBossesDefeated =
    (endless.survivalBossWins ?? 0) + (endless.roguelikeBossWins ?? 0);
  const endlessChallengersUnlocked = endless.unlockedOpponents?.length ?? 0;

  // Composite / Secret Milestones
  const kogMilestones =
    (onlineTournamentsWon >= 1 ? 1 : 0) +
    (rankedRp >= 2100 ? 1 : 0) +
    (rankedWins >= 20 ? 1 : 0);
  const shadowSovereignMilestones =
    (shadowDuelsWon >= 5 ? 1 : 0) +
    (ugTournamentsWon >= 3 ? 1 : 0) +
    (undergroundRep >= 800 ? 1 : 0);
  const polymathExplorerMilestones =
    (storyMapsVisited >= 100 ? 1 : 0) +
    (onlineSpotsFound >= 16 ? 1 : 0) +
    (onlineCachesFound >= 25 ? 1 : 0);
  const cosmopolitanTraderMilestones =
    (merchantTotalTx >= 100 ? 1 : 0) +
    (shopDpSpent >= 25000 ? 1 : 0) +
    (uniqueTradePartnersCount >= 10 ? 1 : 0);
  const archivistSupremeMilestones =
    (uniqueCardsOwned >= 1800 ? 1 : 0) +
    (foilStampsApplied >= 10 ? 1 : 0) +
    (customDecksCount >= 5 ? 1 : 0);
  const guildArchitectMilestones =
    (clubJoined >= 1 && clubContribPts >= 400 ? 1 : 0) +
    ((online?.dormContributionPts ?? 0) >= 600 ? 1 : 0) +
    (friendsCount >= 8 ? 1 : 0);
  const unboundApexMilestones =
    (storyCampaignClears >= 1 ? 1 : 0) +
    (rogueClears >= 1 ? 1 : 0) +
    (unboundBestStage >= 8 ? 1 : 0);
  const sacredSealMilestones =
    (legendaryDuelistsDefeated >= 5 ? 1 : 0) +
    (artifactsCollected >= 6 ? 1 : 0) +
    (secretLocationsFound >= 7 ? 1 : 0);

  const seasonPoints = online?.seasonPoints ?? 0;
  const worldEventsJoined = online?.worldEventsJoined ?? 0;
  const seasonChallengesClaimed = Object.values(online?.seasonChallenges ?? {}).filter(
    (c) => c.claimed
  ).length;
  const starterHeirloomSecured =
    (save?.starterHeirloom?.cardPasscode && (save?.foilStampedCards?.length ?? 0) >= 1) ||
    Boolean(save?.starterHeirloom && (save?.story?.completedChapters?.length ?? 0) >= 1)
      ? 1
      : 0;
  const midnightExplorerScore =
    (discoveredSpots.includes('spot_misty_isle_altar') ? 1 : 0) +
    (onlineCacheIds.includes('cache_misty_tide_relic') ? 1 : 0);
  const blitzTrialClear = npcChallengeClears;
  const kaiserRivalrySweep = ['zane', 'kaito', 'chazz', 'crowler'].filter(
    (id) => (online?.npcWins?.[id] ?? 0) > 0
  ).length;

  return {
    ...EMPTY_TITLE_SNAPSHOT,
    merchantTotalTx,
    shopDpSpent,
    p2pTradesCompleted,
    uniqueTradePartnersCount,
    cardsTradedCount,
    blackMarketTxCount,
    draftPacksOpened,
    totalCachesFound,
    onlineCachesFound,
    onlineRelicCachesFound,
    storyChestsOpened,
    artifactsCollected,
    keyItemsFound,
    storyMapsVisited,
    onlineSpotsFound,
    onlineMythicSpotsFound,
    uniqueOnlineZonesVisited,
    secretLocationsFound,
    puzzlesSolved,
    totalWinsAllModes,
    pvpWins,
    rankedWins,
    casualWins,
    placementComplete,
    rankedRp,
    bestWinStreak,
    bo3Wins,
    tagWins,
    onlineHonor,
    totalTournamentsWon,
    storyTournamentsWon,
    onlineTournamentsWon,
    onlineTourneyMatchWins,
    ugTournamentsWon,
    spectatorMatchesWatched,
    cheersGiven,
    uniqueCardsOwned,
    totalCardCopies,
    uniqueMonstersOwned,
    uniqueSpellsOwned,
    uniqueTrapsOwned,
    uniqueFusionsOwned,
    foilStampsApplied,
    customDecksBuilt: customDecksCount,
    classesAttended,
    examsPassed,
    examAPlusCount,
    facultyApprovalTotal,
    dormActivitiesCompleted,
    dormPointsTotal,
    dormWeeklyClaims,
    onlineActivitiesClaimed,
    friendsCount,
    onlineNpcDefeatedUnique,
    npcChallengeClears,
    clubJoined,
    clubContribPts,
    clubChallengesClaimed,
    emotesUsedCount,
    partyActionsCount,
    storyBondsTrusted,
    storyChaptersCleared,
    characterEpisodesCleared,
    sideQuestsCleared,
    postGameContractsCleared,
    legendaryDuelistsDefeated,
    undergroundRep,
    shadowDuelsWon,
    bountiesClaimed,
    ugArenasDiscovered,
    storyCampaignClears,
    speedrunClears,
    classicBestStage,
    classicBestStreak,
    hardBestStage,
    unboundBestStage,
    rogueBestWave,
    rogueClears,
    endlessBossesDefeated,
    endlessChallengersUnlocked,
    kogMilestones,
    shadowSovereignMilestones,
    polymathExplorerMilestones,
    guildArchitectMilestones,
    archivistSupremeMilestones,
    cosmopolitanTraderMilestones,
    unboundApexMilestones,
    sacredSealMilestones,
    seasonPoints,
    worldEventsJoined,
    seasonChallengesClaimed,
    starterHeirloomSecured,
    midnightExplorerScore,
    blitzTrialClear,
    facultyCouncilHonor: facultyApprovalTotal,
    kaiserRivalrySweep,
  };
}

/**
 * Evaluates local Story/Endless/Shared titles on the client and grants non-online rewards
 * idempotently once per title ID. Online-only titles are NEVER unlocked locally — they come
 * exclusively from server-authoritative ledger snapshots.
 */
export function evaluateAndGrantLocalTitles(save?: SaveData | null): {
  nextSave: SaveData | null;
  newlyUnlocked: TitleDefinition[];
  newlyUnlockedTracks: TitleTrackDefinition[];
  snapshot: TitleProgressSnapshot;
} {
  const canonical = loadCanonicalCharacter();
  const online = canonical ? loadOnlineProfile(canonical) : null;
  const endless = loadEndlessRecords();
  const storyRuns = loadStoryRunRecords();
  const snapshot = buildClientTitleSnapshot({
    save,
    canonical,
    onlineProfile: online,
    endless,
    storyRuns,
  });

  const existingAcquired: Record<string, AcquiredTitleRecord> = {
    ...(canonical?.acquiredTitles ?? {}),
    ...(online?.acquiredTitles ?? {}),
    ...(save?.competitive?.acquiredTitles ?? {}),
  };
  const existingTracks = Array.from(
    new Set([
      ...(canonical?.unlockedTitleTracks ?? []),
      ...(online?.unlockedTitleTracks ?? []),
      ...(save?.competitive?.unlockedTitleTracks ?? []),
    ])
  );

  // Evaluate strictly local scopes ('story', 'endless', 'shared') client-side
  const { acquiredMap, newlyUnlocked } = evaluateUnlockedTitles(
    snapshot,
    existingAcquired,
    new Date().toISOString(),
    ['story', 'endless', 'shared']
  );

  let dpGain = 0;
  const newCosmetics: string[] = [];
  const nextAcquired = { ...acquiredMap };

  for (const title of newlyUnlocked) {
    if (nextAcquired[title.id]?.rewardsGranted) continue;
    dpGain += title.rewardDp;
    for (const r of title.rewards) {
      if (r.kind === 'cosmetic') newCosmetics.push(r.key);
      if (r.kind === 'board_theme') unlockBoardThemeInStorage(r.key);
      if (r.kind === 'card_sleeve' || r.kind === 'profile_frame' || r.kind === 'title_fx' || r.kind === 'deck_box' || r.kind === 'pose' || r.kind === 'emote' || r.kind === 'hologram') {
        newCosmetics.push(`${r.kind}:${r.key}`);
      }
    }
    nextAcquired[title.id] = {
      ...nextAcquired[title.id],
      rewardsGranted: true,
    };
  }

  const { unlockedTrackIds, newlyUnlockedTracks } = evaluateUnlockedTracks(
    nextAcquired,
    existingTracks
  );

  for (const track of newlyUnlockedTracks) {
    dpGain += track.bonusDp;
    for (const r of track.bundleRewards) {
      if (r.kind === 'cosmetic') newCosmetics.push(r.key);
      if (r.kind === 'board_theme') unlockBoardThemeInStorage(r.key);
      if (r.kind === 'card_sleeve' || r.kind === 'profile_frame' || r.kind === 'title_fx' || r.kind === 'deck_box' || r.kind === 'pose' || r.kind === 'emote' || r.kind === 'hologram') {
        newCosmetics.push(`${r.kind}:${r.key}`);
      }
    }
  }

  if (canonical) {
    syncTitleUnlocksToCanonical(nextAcquired, unlockedTrackIds, newCosmetics);
  }

  let nextSave = save ?? null;
  if (nextSave) {
    const prevComp = nextSave.competitive ?? createInitialCompetitiveProfile();
    const earnedTitleNames = Array.from(
      new Set([
        ...(prevComp.titles ?? ['Academy Challenger']),
        ...Object.keys(nextAcquired)
          .map((id) => TITLE_BY_ID[id]?.name)
          .filter((n): n is string => Boolean(n)),
      ])
    );
    const mergedClothing = Array.from(
      new Set([...(nextSave.ownedClothing ?? []), ...newCosmetics.filter((k) => !k.startsWith('hologram:') && !k.startsWith('emote:'))])
    );
    const unlockedHolo = Array.from(
      new Set([
        ...prevComp.unlockedHolograms,
        ...newCosmetics
          .filter((k) => k.startsWith('hologram:'))
          .map((k) => k.replace('hologram:', '') as typeof prevComp.equippedHologram),
      ])
    );
    nextSave = {
      ...nextSave,
      player: {
        ...nextSave.player,
        dp: nextSave.player.dp + dpGain,
      },
      ownedClothing: mergedClothing,
      competitive: {
        ...prevComp,
        titles: earnedTitleNames,
        acquiredTitles: nextAcquired,
        unlockedTitleTracks: unlockedTrackIds,
        unlockedHolograms: unlockedHolo,
      },
    };
  }

  return {
    nextSave,
    newlyUnlocked,
    newlyUnlockedTracks,
    snapshot,
  };
}

export function getEquippedTitleLoadout(save?: SaveData | null) {
  const canon = loadCanonicalCharacter();
  const titleName = canon?.equippedTitle || save?.competitive?.equippedTitle || 'Academy Challenger';
  const titleDef = TITLE_BY_NAME[titleName];
  const titleFxId = canon?.equippedTitleFx || save?.competitive?.equippedTitleFx || 'none';
  const frameId = canon?.equippedProfileFrame || save?.competitive?.equippedProfileFrame || 'standard_steel';
  const sleeveId = canon?.equippedCardSleeve || save?.competitive?.equippedCardSleeve || 'classic_walnut';
  const deckBoxId = canon?.equippedDeckBox || save?.competitive?.equippedDeckBox || 'academy_standard';
  const poseId = canon?.equippedShowcasePose || save?.competitive?.equippedShowcasePose || 'academy_salute';
  return {
    titleName,
    titleDef,
    titleFx: TITLE_TREATMENTS[titleFxId] ?? TITLE_TREATMENTS.none,
    profileFrame: PROFILE_FRAMES[frameId] ?? PROFILE_FRAMES.standard_steel,
    cardSleeve: CARD_SLEEVES[sleeveId] ?? CARD_SLEEVES.classic_walnut,
    deckBox: DECK_BOXES[deckBoxId] ?? DECK_BOXES.academy_standard,
    showcasePose: SHOWCASE_POSES[poseId] ?? SHOWCASE_POSES.academy_salute,
  };
}

export function formatRewardKindLabel(kind: TitleRewardItem['kind']): string {
  switch (kind) {
    case 'cosmetic':
      return 'Outfit / Gear';
    case 'board_theme':
      return 'Duel Board';
    case 'card_sleeve':
      return 'Card Sleeve';
    case 'profile_frame':
      return 'Profile Frame';
    case 'title_fx':
      return 'Title Plate FX';
    case 'deck_box':
      return 'Deck Box';
    case 'emote':
      return 'Plaza Emote';
    case 'hologram':
      return 'Duel Hologram';
    case 'pose':
      return 'Showcase Pose';
    case 'dp':
      return 'Duelist Points';
  }
}

export {
  CARD_SLEEVES,
  DECK_BOXES,
  PROFILE_FRAMES,
  SHOWCASE_POSES,
  TITLE_BY_ID,
  TITLE_BY_NAME,
  TITLE_CATALOG,
  TITLE_TRACK_COLLECTIONS,
  TITLE_TREATMENTS,
  computeTitleProgress,
};
