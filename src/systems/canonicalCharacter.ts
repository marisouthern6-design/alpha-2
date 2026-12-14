/**
 * Canonical Player Character & Shared Progression Store (Phase 12)
 *
 * Enforces the unified Xenoverse 2 / Shinobi Striker model:
 * - ONE canonical main character identity (characterId, name, appearance) shared
 *   across Story Mode, Online Mode, and Endless Mode.
 * - Shared cosmetic unlocks, shared Board config, and ONE shared cardCollection.
 * - Mode-specific isolation: Story saves remain strictly separate from Online
 *   ranked/social progression and Endless Mode runs/records.
 */

import type { CharacterAppearance, DormId, MerchantStats, SaveData } from '../types/game';
import { DEFAULT_APPEARANCE, normalizeAppearance } from '../data/appearance';
import type { BoardConfig } from '../data/duelBoards';
import { CARD_BY_PASSCODE, STARTER_DECKS } from '../data/tcgCards';

const CANONICAL_CHAR_KEY = 'duelist_unbound_canonical_character_v1';
const ONLINE_PROFILE_KEY = 'duelist_unbound_online_profile_v1';
const LEGACY_ONLINE_AVATAR_KEY = 'duelist_unbound_online_avatar_v1';
const ACTIVE_DECK_KEY = 'duelist_unbound_active_deck_v1';
const ACTIVE_BOARD_KEY = 'duelist_unbound_active_board_v1';
const STORY_SAVE_PREFIX = 'ygo_duelist_unbound_';
const STORY_SLOTS = ['auto_save', 'slot_1', 'slot_2', 'slot_3'];

export interface IdentityConflictSnapshot {
  storyName: string;
  storyAppearance: CharacterAppearance;
  onlineName: string;
  onlineAppearance: CharacterAppearance;
  detectedAt: string;
}

export interface CanonicalCharacterRecord {
  schemaVersion: 1;
  characterId: string;
  name: string;
  appearance: CharacterAppearance;
  unlockedCosmetics: string[];
  equippedTitle: string;
  equippedTitleFx?: string;
  equippedProfileFrame?: string;
  equippedCardSleeve?: string;
  equippedDeckBox?: string;
  equippedShowcasePose?: string;
  acquiredTitles?: Record<string, { acquiredAt: string; rewardsGranted: boolean }>;
  unlockedTitleTracks?: string[];
  merchantStats?: MerchantStats;
  equippedBoard?: BoardConfig;
  cardCollection: Record<string, number>;
  collectionUpdatedAt: string;
  activeDeckId: string;
  createdAt: string;
  updatedAt: string;
  pendingIdentityConflict?: IdentityConflictSnapshot | null;
}

export interface OnlineMatchHistoryEntry {
  id: string;
  opponentId: string;
  opponentName: string;
  mode: 'casual' | 'ranked' | 'private' | 'tag' | 'tournament' | 'ruleset';
  rulesetId?: string;
  seriesScore?: string;
  result: 'win' | 'loss';
  mmrDelta: number;
  rpDelta: number;
  dpDelta: number;
  turns: number;
  date: string;
}

export interface OnlineTournamentHistoryEntry {
  id: string;
  title: string;
  placement: string;
  date: string;
}

export interface OnlinePrivacySettings {
  showDeck: boolean;
  showHistory: boolean;
  allowChallenges: boolean;
  allowTrades: boolean;
  allowFriendRequests: boolean;
}

export const DEFAULT_ONLINE_PRIVACY: OnlinePrivacySettings = {
  showDeck: true,
  showHistory: true,
  allowChallenges: true,
  allowTrades: true,
  allowFriendRequests: true,
};

export interface OnlineTradeHistoryEntry {
  id: string;
  partnerId: string;
  partnerName: string;
  gave: string[];
  received: string[];
  dpDelta: number;
  date: string;
}

export interface SeasonChallengeProgress {
  progress: number;
  target: number;
  claimed: boolean;
}

export interface OnlineNotificationPreferences {
  challenges: boolean;
  trades: boolean;
  clubChat: boolean;
  events: boolean;
  party: boolean;
  exhibitions: boolean;
}

export const DEFAULT_ONLINE_NOTIFICATIONS: OnlineNotificationPreferences = {
  challenges: true,
  trades: true,
  clubChat: true,
  events: true,
  party: true,
  exhibitions: true,
};

export interface OnlineProfileRecord {
  characterId: string;
  rank: string;
  division: string;
  mmr: number;
  rp: number;
  placementPlayed: number;
  currentWinStreak: number;
  bestWinStreak: number;
  onlineXp: number;
  onlineLevel: number;
  dormAffiliation: DormId;
  dormContributionPts: number;
  clubContributionPts: number;
  wins: number;
  losses: number;
  rankedWins: number;
  rankedLosses: number;
  casualWins: number;
  casualLosses: number;
  tournamentsWon: number;
  onlineDp: number;
  reputation: number;
  honor: number;
  undergroundRep: number;
  undergroundWins: number;
  friends: string[];
  blocked: string[];
  privacy: OnlinePrivacySettings;
  notificationPrefs: OnlineNotificationPreferences;
  lastMapId?: string;
  titles: string[];
  unlockedCosmetics: string[];
  clubId?: string;
  clubName?: string;
  clubRole?: 'leader' | 'officer' | 'member';
  seasonId: string;
  seasonPoints: number;
  seasonChallenges: Record<string, SeasonChallengeProgress>;
  seasonTierClaims: string[];
  achievements: string[];
  npcWins: Record<string, number>;
  npcChallengeClears: string[];
  npcDailyClaims: Record<string, string>;
  dormWeeklyClaims: string[];
  discoveredSpots: string[];
  scavengedCaches?: string[];
  visitedOnlineZones?: string[];
  uniqueTradePartners?: string[];
  cardsTradedCount?: number;
  p2pTradesCompleted?: number;
  onlineTourneyMatchWins?: number;
  bo3Wins?: number;
  tagWins?: number;
  emotesUsedCount?: number;
  partyActionsCount?: number;
  worldEventsJoined?: number;
  cheersGiven?: number;
  clubChallengesClaimedCount?: number;
  acquiredTitles?: Record<string, { acquiredAt: string; rewardsGranted: boolean }>;
  unlockedTitleTracks?: string[];
  merchantStats?: { shopTxCount: number; shopDpSpent: number; blackMarketTxCount: number };
  equippedTitleFx?: string;
  equippedProfileFrame?: string;
  equippedCardSleeve?: string;
  equippedDeckBox?: string;
  equippedShowcasePose?: string;
  activityProgress: Record<string, { progress: number; claimed: boolean }>;
  matchHistory: OnlineMatchHistoryEntry[];
  tournamentHistory: OnlineTournamentHistoryEntry[];
  tradeHistory: OnlineTradeHistoryEntry[];
  updatedAt: string;
}

function makeCharacterId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `duelist_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `duelist_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`;
}

export function sanitizeCardCollection(col?: Record<string, number> | null): Record<string, number> {
  const out: Record<string, number> = {};
  if (!col || typeof col !== 'object') return out;
  for (const [passcode, qty] of Object.entries(col)) {
    const cleanQty = Math.floor(Number(qty) || 0);
    if (cleanQty > 0 && CARD_BY_PASSCODE[passcode]) {
      out[passcode] = Math.min(99, cleanQty);
    }
  }
  return out;
}

export function seedStarterCardCollection(existing?: Record<string, number> | null): Record<string, number> {
  const clean = sanitizeCardCollection(existing);
  if (Object.keys(clean).length > 0) return clean;
  const col: Record<string, number> = {};
  for (const deck of STARTER_DECKS) {
    for (const p of [...deck.mainDeck, ...deck.extraDeck]) {
      col[p] = Math.min(3, (col[p] ?? 0) + 1);
    }
  }
  return col;
}

function appearancesDiffer(a: CharacterAppearance, b: CharacterAppearance): boolean {
  const na = normalizeAppearance(a);
  const nb = normalizeAppearance(b);
  return JSON.stringify(na) !== JSON.stringify(nb);
}

interface LegacyStorySnapshot {
  name: string;
  appearance: CharacterAppearance;
  cardCollection: Record<string, number>;
  ownedClothing: string[];
  savedAt: string;
  title?: string;
}

function readLegacyStorySaves(): LegacyStorySnapshot[] {
  const results: LegacyStorySnapshot[] = [];
  try {
    for (const slot of STORY_SLOTS) {
      const raw = localStorage.getItem(`${STORY_SAVE_PREFIX}${slot}`);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (!parsed?.player?.name || !parsed.player.appearance) continue;
      results.push({
        name: parsed.player.name,
        appearance: normalizeAppearance(parsed.player.appearance),
        cardCollection: sanitizeCardCollection(parsed.cardCollection),
        ownedClothing: Array.isArray(parsed.ownedClothing) ? parsed.ownedClothing : [],
        savedAt: parsed.savedAt ?? new Date(0).toISOString(),
        title: parsed.competitive?.equippedTitle,
      });
    }
  } catch {
    // Ignore parse errors
  }
  results.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
  return results;
}

interface LegacyOnlineAvatarSnapshot {
  playerId?: string;
  name?: string;
  title?: string;
  rank?: string;
  onlineDp?: number;
  wins?: number;
  losses?: number;
  reputation?: number;
  activeDeckId?: string;
  cardCollection?: Record<string, number>;
  equippedBoard?: BoardConfig;
  appearance?: CharacterAppearance;
  createdAt?: string;
  updatedAt?: string;
}

function readLegacyOnlineAvatar(): LegacyOnlineAvatarSnapshot | null {
  try {
    const raw = localStorage.getItem(LEGACY_ONLINE_AVATAR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LegacyOnlineAvatarSnapshot;
    if (!parsed || !parsed.name || !parsed.appearance) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readStoredActiveDeckId(): string {
  try {
    return localStorage.getItem(ACTIVE_DECK_KEY) || STARTER_DECKS[0].id;
  } catch {
    return STARTER_DECKS[0].id;
  }
}

function readStoredBoard(): BoardConfig | undefined {
  try {
    const raw = localStorage.getItem(ACTIVE_BOARD_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as BoardConfig;
    return parsed?.themeId ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function loadCanonicalCharacter(): CanonicalCharacterRecord | null {
  try {
    const raw = localStorage.getItem(CANONICAL_CHAR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CanonicalCharacterRecord>;
    if (!parsed || !parsed.name || !parsed.appearance) return null;
    const now = new Date().toISOString();
    const record: CanonicalCharacterRecord = {
      schemaVersion: 1,
      characterId: parsed.characterId || makeCharacterId(),
      name: parsed.name.trim() || 'Ren',
      appearance: normalizeAppearance(parsed.appearance),
      unlockedCosmetics: Array.isArray(parsed.unlockedCosmetics)
        ? Array.from(new Set(parsed.unlockedCosmetics))
        : [],
      equippedTitle: parsed.equippedTitle ?? 'Academy Challenger',
      equippedTitleFx: parsed.equippedTitleFx ?? 'none',
      equippedProfileFrame: parsed.equippedProfileFrame ?? 'standard_steel',
      equippedCardSleeve: parsed.equippedCardSleeve ?? 'classic_walnut',
      equippedDeckBox: parsed.equippedDeckBox ?? 'academy_standard',
      equippedShowcasePose: parsed.equippedShowcasePose ?? 'academy_salute',
      acquiredTitles: parsed.acquiredTitles && typeof parsed.acquiredTitles === 'object' ? parsed.acquiredTitles : {},
      unlockedTitleTracks: Array.isArray(parsed.unlockedTitleTracks) ? Array.from(new Set(parsed.unlockedTitleTracks)) : [],
      merchantStats: parsed.merchantStats ?? {
        shopTxCount: 0,
        shopDpSpent: 0,
        foilStampsApplied: 0,
        draftPacksOpened: 0,
        blackMarketTxCount: 0,
      },
      equippedBoard: parsed.equippedBoard ?? readStoredBoard(),
      cardCollection: seedStarterCardCollection(parsed.cardCollection),
      collectionUpdatedAt: parsed.collectionUpdatedAt ?? parsed.updatedAt ?? now,
      activeDeckId: parsed.activeDeckId ?? readStoredActiveDeckId(),
      createdAt: parsed.createdAt ?? now,
      updatedAt: parsed.updatedAt ?? now,
      pendingIdentityConflict: parsed.pendingIdentityConflict ?? null,
    };
    return record;
  } catch {
    return null;
  }
}

function writeCanonicalCharacter(record: CanonicalCharacterRecord): CanonicalCharacterRecord {
  try {
    localStorage.setItem(CANONICAL_CHAR_KEY, JSON.stringify(record));
  } catch {
    // Ignore quota errors
  }
  return record;
}

/**
 * Loads the canonical character or migrates safely from existing Story saves and/or
 * legacy Online Avatar without duplicating cards or silently overwriting divergent edits.
 * Returns null if the player has never created a character in any mode yet.
 */
export function ensureCanonicalFromExisting(): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter();
  if (existing) return existing;

  const storySaves = readLegacyStorySaves();
  const primaryStory = storySaves[0] ?? null;
  const legacyOnline = readLegacyOnlineAvatar();

  if (!primaryStory && !legacyOnline) {
    return null;
  }

  const now = new Date().toISOString();
  // Merge card collection non-destructively (one-time migration max across legacy sources)
  const mergedCollection: Record<string, number> = {};
  for (const s of storySaves) {
    for (const [passcode, qty] of Object.entries(s.cardCollection)) {
      mergedCollection[passcode] = Math.max(mergedCollection[passcode] ?? 0, qty);
    }
  }
  if (legacyOnline?.cardCollection) {
    for (const [passcode, qty] of Object.entries(sanitizeCardCollection(legacyOnline.cardCollection))) {
      mergedCollection[passcode] = Math.max(mergedCollection[passcode] ?? 0, qty);
    }
  }

  const mergedCosmetics = Array.from(
    new Set(storySaves.flatMap((s) => s.ownedClothing))
  );

  let chosenName = primaryStory?.name ?? legacyOnline?.name ?? 'Ren';
  let chosenAppearance = normalizeAppearance(
    primaryStory?.appearance ?? legacyOnline?.appearance ?? DEFAULT_APPEARANCE
  );
  let conflict: IdentityConflictSnapshot | null = null;

  if (primaryStory && legacyOnline?.name && legacyOnline?.appearance) {
    const onlineNorm = normalizeAppearance(legacyOnline.appearance);
    const sameName = primaryStory.name.trim() === legacyOnline.name.trim();
    const sameLook = !appearancesDiffer(primaryStory.appearance, onlineNorm);
    if (!sameName || !sameLook) {
      conflict = {
        storyName: primaryStory.name,
        storyAppearance: primaryStory.appearance,
        onlineName: legacyOnline.name.trim(),
        onlineAppearance: onlineNorm,
        detectedAt: now,
      };
    }
  }

  const characterId = legacyOnline?.playerId || makeCharacterId();
  const canonical: CanonicalCharacterRecord = {
    schemaVersion: 1,
    characterId,
    name: chosenName,
    appearance: chosenAppearance,
    unlockedCosmetics: mergedCosmetics,
    equippedTitle: primaryStory?.title ?? legacyOnline?.title ?? 'Academy Challenger',
    equippedBoard: legacyOnline?.equippedBoard ?? readStoredBoard(),
    cardCollection: seedStarterCardCollection(mergedCollection),
    collectionUpdatedAt: now,
    activeDeckId: legacyOnline?.activeDeckId ?? readStoredActiveDeckId(),
    createdAt: legacyOnline?.createdAt ?? now,
    updatedAt: now,
    pendingIdentityConflict: conflict,
  };
  writeCanonicalCharacter(canonical);

  // Migrate online progression separately from character identity
  if (legacyOnline) {
    const onlineProfile = loadOnlineProfile(canonical);
    saveOnlineProfile({
      ...onlineProfile,
      characterId: canonical.characterId,
      rank: legacyOnline.rank ?? onlineProfile.rank,
      onlineDp: typeof legacyOnline.onlineDp === 'number' ? legacyOnline.onlineDp : onlineProfile.onlineDp,
      wins: typeof legacyOnline.wins === 'number' ? legacyOnline.wins : onlineProfile.wins,
      losses: typeof legacyOnline.losses === 'number' ? legacyOnline.losses : onlineProfile.losses,
      reputation:
        typeof legacyOnline.reputation === 'number' ? legacyOnline.reputation : onlineProfile.reputation,
    });
  }

  return canonical;
}

export function createOrUpdateCanonicalCharacter(
  name: string,
  appearance: CharacterAppearance,
  opts?: {
    cardCollection?: Record<string, number>;
    unlockedCosmetics?: string[];
    activeDeckId?: string;
    equippedBoard?: BoardConfig;
    equippedTitle?: string;
    clearConflict?: boolean;
  }
): CanonicalCharacterRecord {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  const now = new Date().toISOString();
  const cleanName = name.trim().slice(0, 18) || existing?.name || 'Ren';
  const cleanAppearance = normalizeAppearance(appearance);
  const nextCosmetics = Array.from(
    new Set([...(existing?.unlockedCosmetics ?? []), ...(opts?.unlockedCosmetics ?? [])])
  );
  const nextCollection = opts?.cardCollection
    ? sanitizeCardCollection(opts.cardCollection)
    : existing?.cardCollection ?? seedStarterCardCollection();

  const record: CanonicalCharacterRecord = {
    schemaVersion: 1,
    characterId: existing?.characterId ?? makeCharacterId(),
    name: cleanName,
    appearance: cleanAppearance,
    unlockedCosmetics: nextCosmetics,
    equippedTitle: opts?.equippedTitle ?? existing?.equippedTitle ?? 'Academy Challenger',
    equippedTitleFx: existing?.equippedTitleFx ?? 'none',
    equippedProfileFrame: existing?.equippedProfileFrame ?? 'standard_steel',
    equippedCardSleeve: existing?.equippedCardSleeve ?? 'classic_walnut',
    equippedDeckBox: existing?.equippedDeckBox ?? 'academy_standard',
    equippedShowcasePose: existing?.equippedShowcasePose ?? 'academy_salute',
    acquiredTitles: existing?.acquiredTitles ?? {},
    unlockedTitleTracks: existing?.unlockedTitleTracks ?? [],
    merchantStats: existing?.merchantStats ?? {
      shopTxCount: 0,
      shopDpSpent: 0,
      foilStampsApplied: 0,
      draftPacksOpened: 0,
      blackMarketTxCount: 0,
    },
    equippedBoard: opts?.equippedBoard ?? existing?.equippedBoard ?? readStoredBoard(),
    cardCollection: Object.keys(nextCollection).length > 0 ? nextCollection : seedStarterCardCollection(),
    collectionUpdatedAt: opts?.cardCollection ? now : existing?.collectionUpdatedAt ?? now,
    activeDeckId: opts?.activeDeckId ?? existing?.activeDeckId ?? readStoredActiveDeckId(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    pendingIdentityConflict: opts?.clearConflict ? null : existing?.pendingIdentityConflict ?? null,
  };
  return writeCanonicalCharacter(record);
}

export function resolveCanonicalIdentityConflict(
  choice: 'story' | 'online'
): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  const conflict = existing.pendingIdentityConflict;
  if (!conflict) return existing;

  const chosenName = choice === 'story' ? conflict.storyName : conflict.onlineName;
  const chosenAppearance =
    choice === 'story' ? conflict.storyAppearance : conflict.onlineAppearance;

  return createOrUpdateCanonicalCharacter(chosenName, chosenAppearance, {
    clearConflict: true,
  });
}

export function syncCanonicalCardCollection(
  nextCollection: Record<string, number>
): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  const now = new Date().toISOString();
  return writeCanonicalCharacter({
    ...existing,
    cardCollection: sanitizeCardCollection(nextCollection),
    collectionUpdatedAt: now,
    updatedAt: now,
  });
}

export function grantCanonicalCards(passcodes: string[]): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  const next = { ...existing.cardCollection };
  for (const code of passcodes) {
    if (CARD_BY_PASSCODE[code]) {
      next[code] = Math.min(99, (next[code] ?? 0) + 1);
    }
  }
  return syncCanonicalCardCollection(next);
}

export function unlockCanonicalCosmetics(keys: string[]): CanonicalCharacterRecord | null {
  if (keys.length === 0) return loadCanonicalCharacter();
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  const merged = Array.from(new Set([...existing.unlockedCosmetics, ...keys]));
  return writeCanonicalCharacter({
    ...existing,
    unlockedCosmetics: merged,
    updatedAt: new Date().toISOString(),
  });
}

export function saveCanonicalBoard(board: BoardConfig): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  return writeCanonicalCharacter({
    ...existing,
    equippedBoard: board,
    updatedAt: new Date().toISOString(),
  });
}

export function setCanonicalTitleLoadout(patch: {
  equippedTitle?: string;
  equippedTitleFx?: string;
  equippedProfileFrame?: string;
  equippedCardSleeve?: string;
  equippedDeckBox?: string;
  equippedShowcasePose?: string;
}): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  return writeCanonicalCharacter({
    ...existing,
    ...(patch.equippedTitle !== undefined ? { equippedTitle: patch.equippedTitle } : {}),
    ...(patch.equippedTitleFx !== undefined ? { equippedTitleFx: patch.equippedTitleFx } : {}),
    ...(patch.equippedProfileFrame !== undefined ? { equippedProfileFrame: patch.equippedProfileFrame } : {}),
    ...(patch.equippedCardSleeve !== undefined ? { equippedCardSleeve: patch.equippedCardSleeve } : {}),
    ...(patch.equippedDeckBox !== undefined ? { equippedDeckBox: patch.equippedDeckBox } : {}),
    ...(patch.equippedShowcasePose !== undefined ? { equippedShowcasePose: patch.equippedShowcasePose } : {}),
    updatedAt: new Date().toISOString(),
  });
}

export function syncTitleUnlocksToCanonical(
  acquiredTitles: Record<string, { acquiredAt: string; rewardsGranted: boolean }>,
  unlockedTracks: string[],
  unlockedCosmetics: string[] = []
): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  const mergedTitles = { ...(existing.acquiredTitles ?? {}) };
  for (const [id, rec] of Object.entries(acquiredTitles)) {
    const prev = mergedTitles[id];
    mergedTitles[id] = prev
      ? {
          acquiredAt: prev.acquiredAt || rec.acquiredAt,
          rewardsGranted: prev.rewardsGranted || rec.rewardsGranted,
        }
      : rec;
  }
  const mergedTracks = Array.from(new Set([...(existing.unlockedTitleTracks ?? []), ...unlockedTracks]));
  const mergedCosmetics = Array.from(new Set([...(existing.unlockedCosmetics ?? []), ...unlockedCosmetics]));
  return writeCanonicalCharacter({
    ...existing,
    acquiredTitles: mergedTitles,
    unlockedTitleTracks: mergedTracks,
    unlockedCosmetics: mergedCosmetics,
    updatedAt: new Date().toISOString(),
  });
}

export function recordCanonicalMerchantTx(delta: Partial<MerchantStats>): CanonicalCharacterRecord | null {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) return null;
  const cur = existing.merchantStats ?? {
    shopTxCount: 0,
    shopDpSpent: 0,
    foilStampsApplied: 0,
    draftPacksOpened: 0,
    blackMarketTxCount: 0,
  };
  return writeCanonicalCharacter({
    ...existing,
    merchantStats: {
      shopTxCount: cur.shopTxCount + Math.max(0, delta.shopTxCount ?? 0),
      shopDpSpent: cur.shopDpSpent + Math.max(0, delta.shopDpSpent ?? 0),
      foilStampsApplied: cur.foilStampsApplied + Math.max(0, delta.foilStampsApplied ?? 0),
      draftPacksOpened: cur.draftPacksOpened + Math.max(0, delta.draftPacksOpened ?? 0),
      blackMarketTxCount: cur.blackMarketTxCount + Math.max(0, delta.blackMarketTxCount ?? 0),
    },
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Syncs a Story save WITH the canonical character on load/save while strictly isolating
 * Story campaign flags/chapter/bonds/missions from Online/Endless progression.
 */
export function syncStorySaveWithCanonical(save: SaveData, direction: 'to_canonical' | 'from_canonical'): SaveData {
  const existing = loadCanonicalCharacter() ?? ensureCanonicalFromExisting();
  if (!existing) {
    createOrUpdateCanonicalCharacter(save.player.name, save.player.appearance, {
      cardCollection: save.cardCollection,
      unlockedCosmetics: save.ownedClothing,
      activeDeckId: save.starterDeckId,
      equippedTitle: save.competitive?.equippedTitle,
    });
    return save;
  }

  const mergedClothing = Array.from(
    new Set([...(existing.unlockedCosmetics ?? []), ...(save.ownedClothing ?? [])])
  );

  if (direction === 'to_canonical') {
    const canonTs = new Date(existing.updatedAt).getTime();
    const saveTs = new Date(save.savedAt || 0).getTime();
    const colTs = new Date(existing.collectionUpdatedAt || 0).getTime();
    // If online modified canonical collection or appearance more recently than this save,
    // adopt canonical's collection/appearance rather than clobbering it on save load.
    const useCanonicalIdentity = canonTs > saveTs;
    const useCanonicalCollection = colTs > saveTs;
    const finalName = useCanonicalIdentity ? existing.name : save.player.name;
    const finalAppearance = useCanonicalIdentity
      ? existing.appearance
      : normalizeAppearance(save.player.appearance);
    const finalCollection = useCanonicalCollection
      ? { ...existing.cardCollection }
      : sanitizeCardCollection(save.cardCollection);

    writeCanonicalCharacter({
      ...existing,
      name: finalName,
      appearance: finalAppearance,
      unlockedCosmetics: mergedClothing,
      cardCollection: finalCollection,
      collectionUpdatedAt: useCanonicalCollection ? existing.collectionUpdatedAt : new Date().toISOString(),
      equippedTitle: save.competitive?.equippedTitle ?? existing.equippedTitle,
      updatedAt: new Date().toISOString(),
    });

    return {
      ...save,
      player: {
        ...save.player,
        name: finalName,
        appearance: finalAppearance,
      },
      ownedClothing: mergedClothing,
      cardCollection: finalCollection,
    };
  }

  // direction === 'from_canonical': hydrate Story save with canonical identity, cosmetics & shared collection
  const canonColTs = new Date(existing.collectionUpdatedAt || 0).getTime();
  const saveTs = new Date(save.savedAt || 0).getTime();
  const col =
    canonColTs >= saveTs
      ? { ...existing.cardCollection }
      : sanitizeCardCollection(save.cardCollection);

  return {
    ...save,
    player: {
      ...save.player,
      name: existing.name,
      appearance: normalizeAppearance(existing.appearance),
    },
    ownedClothing: mergedClothing,
    cardCollection: col,
  };
}

// ── ONLINE MODE PROGRESSION (SEPARATE FROM STORY CAMPAIGN & ENDLESS) ──

export function createDefaultOnlineProfile(characterId: string): OnlineProfileRecord {
  return {
    characterId,
    rank: 'Bronze IV',
    division: 'Bronze',
    mmr: 1000,
    rp: 0,
    placementPlayed: 0,
    currentWinStreak: 0,
    bestWinStreak: 0,
    onlineXp: 0,
    onlineLevel: 1,
    dormAffiliation: 'slifer',
    dormContributionPts: 0,
    clubContributionPts: 0,
    wins: 0,
    losses: 0,
    rankedWins: 0,
    rankedLosses: 0,
    casualWins: 0,
    casualLosses: 0,
    tournamentsWon: 0,
    onlineDp: 600,
    reputation: 0,
    honor: 100,
    undergroundRep: 0,
    undergroundWins: 0,
    friends: [],
    blocked: [],
    privacy: { ...DEFAULT_ONLINE_PRIVACY },
    notificationPrefs: { ...DEFAULT_ONLINE_NOTIFICATIONS },
    lastMapId: 'academy_plaza',
    titles: ['Academy Challenger'],
    unlockedCosmetics: [],
    seasonId: 'season_1_academy_rising',
    seasonPoints: 0,
    seasonChallenges: {},
    seasonTierClaims: [],
    achievements: [],
    npcWins: {},
    npcChallengeClears: [],
    npcDailyClaims: {},
    dormWeeklyClaims: [],
    discoveredSpots: [],
    scavengedCaches: [],
    visitedOnlineZones: ['academy_plaza'],
    uniqueTradePartners: [],
    cardsTradedCount: 0,
    p2pTradesCompleted: 0,
    onlineTourneyMatchWins: 0,
    bo3Wins: 0,
    tagWins: 0,
    emotesUsedCount: 0,
    partyActionsCount: 0,
    worldEventsJoined: 0,
    cheersGiven: 0,
    clubChallengesClaimedCount: 0,
    acquiredTitles: {},
    unlockedTitleTracks: [],
    merchantStats: { shopTxCount: 0, shopDpSpent: 0, blackMarketTxCount: 0 },
    equippedTitleFx: 'none',
    equippedProfileFrame: 'standard_steel',
    equippedCardSleeve: 'classic_walnut',
    equippedDeckBox: 'academy_standard',
    equippedShowcasePose: 'academy_salute',
    activityProgress: {},
    matchHistory: [],
    tournamentHistory: [],
    tradeHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadOnlineProfile(canonical?: CanonicalCharacterRecord | null): OnlineProfileRecord {
  const canon = canonical ?? ensureCanonicalFromExisting();
  const charId = canon?.characterId ?? makeCharacterId();
  try {
    const raw = localStorage.getItem(ONLINE_PROFILE_KEY);
    if (!raw) {
      const legacy = readLegacyOnlineAvatar();
      const base = createDefaultOnlineProfile(charId);
      if (legacy) {
        const migrated: OnlineProfileRecord = {
          ...base,
          rank: legacy.rank ?? base.rank,
          onlineDp: typeof legacy.onlineDp === 'number' ? legacy.onlineDp : base.onlineDp,
          wins: typeof legacy.wins === 'number' ? legacy.wins : 0,
          losses: typeof legacy.losses === 'number' ? legacy.losses : 0,
          reputation: typeof legacy.reputation === 'number' ? legacy.reputation : 0,
        };
        saveOnlineProfile(migrated);
        return migrated;
      }
      return base;
    }
    const parsed = JSON.parse(raw) as Partial<OnlineProfileRecord>;
    const base = createDefaultOnlineProfile(charId);
    return {
      ...base,
      ...parsed,
      characterId: charId,
      placementPlayed: Number.isFinite(Number(parsed.placementPlayed))
        ? Math.max(0, Number(parsed.placementPlayed))
        : 0,
      currentWinStreak: Number.isFinite(Number(parsed.currentWinStreak))
        ? Math.max(0, Number(parsed.currentWinStreak))
        : 0,
      bestWinStreak: Number.isFinite(Number(parsed.bestWinStreak))
        ? Math.max(0, Number(parsed.bestWinStreak))
        : 0,
      onlineXp: Number.isFinite(Number(parsed.onlineXp)) ? Math.max(0, Number(parsed.onlineXp)) : 0,
      onlineLevel: Number.isFinite(Number(parsed.onlineLevel)) ? Math.max(1, Number(parsed.onlineLevel)) : 1,
      dormAffiliation:
        parsed.dormAffiliation === 'ra' || parsed.dormAffiliation === 'obelisk'
          ? parsed.dormAffiliation
          : 'slifer',
      dormContributionPts: Number.isFinite(Number(parsed.dormContributionPts))
        ? Math.max(0, Number(parsed.dormContributionPts))
        : 0,
      clubContributionPts: Number.isFinite(Number(parsed.clubContributionPts))
        ? Math.max(0, Number(parsed.clubContributionPts))
        : 0,
      friends: Array.isArray(parsed.friends) ? parsed.friends : [],
      blocked: Array.isArray(parsed.blocked) ? parsed.blocked : [],
      privacy: { ...DEFAULT_ONLINE_PRIVACY, ...(parsed.privacy ?? {}) },
      notificationPrefs: { ...DEFAULT_ONLINE_NOTIFICATIONS, ...(parsed.notificationPrefs ?? {}) },
      titles: Array.isArray(parsed.titles) ? parsed.titles : base.titles,
      unlockedCosmetics: Array.isArray(parsed.unlockedCosmetics) ? parsed.unlockedCosmetics : [],
      seasonChallenges:
        parsed.seasonChallenges && typeof parsed.seasonChallenges === 'object'
          ? parsed.seasonChallenges
          : {},
      seasonTierClaims: Array.isArray(parsed.seasonTierClaims) ? parsed.seasonTierClaims : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      npcWins: parsed.npcWins && typeof parsed.npcWins === 'object' ? parsed.npcWins : {},
      npcChallengeClears: Array.isArray(parsed.npcChallengeClears) ? parsed.npcChallengeClears : [],
      npcDailyClaims:
        parsed.npcDailyClaims && typeof parsed.npcDailyClaims === 'object' ? parsed.npcDailyClaims : {},
      dormWeeklyClaims: Array.isArray(parsed.dormWeeklyClaims) ? parsed.dormWeeklyClaims : [],
      discoveredSpots: Array.isArray(parsed.discoveredSpots) ? parsed.discoveredSpots : [],
      scavengedCaches: Array.isArray(parsed.scavengedCaches) ? parsed.scavengedCaches : [],
      visitedOnlineZones: Array.isArray(parsed.visitedOnlineZones) ? parsed.visitedOnlineZones : ['academy_plaza'],
      uniqueTradePartners: Array.isArray(parsed.uniqueTradePartners) ? parsed.uniqueTradePartners : [],
      acquiredTitles:
        parsed.acquiredTitles && typeof parsed.acquiredTitles === 'object' ? parsed.acquiredTitles : {},
      unlockedTitleTracks: Array.isArray(parsed.unlockedTitleTracks) ? parsed.unlockedTitleTracks : [],
      merchantStats:
        parsed.merchantStats && typeof parsed.merchantStats === 'object'
          ? {
              shopTxCount: Number(parsed.merchantStats.shopTxCount ?? 0),
              shopDpSpent: Number(parsed.merchantStats.shopDpSpent ?? 0),
              blackMarketTxCount: Number(parsed.merchantStats.blackMarketTxCount ?? 0),
            }
          : { shopTxCount: 0, shopDpSpent: 0, blackMarketTxCount: 0 },
      equippedTitleFx: typeof parsed.equippedTitleFx === 'string' ? parsed.equippedTitleFx : 'none',
      equippedProfileFrame:
        typeof parsed.equippedProfileFrame === 'string' ? parsed.equippedProfileFrame : 'standard_steel',
      equippedCardSleeve:
        typeof parsed.equippedCardSleeve === 'string' ? parsed.equippedCardSleeve : 'classic_walnut',
      equippedDeckBox:
        typeof parsed.equippedDeckBox === 'string' ? parsed.equippedDeckBox : 'academy_standard',
      equippedShowcasePose:
        typeof parsed.equippedShowcasePose === 'string' ? parsed.equippedShowcasePose : 'academy_salute',
      activityProgress:
        parsed.activityProgress && typeof parsed.activityProgress === 'object'
          ? parsed.activityProgress
          : {},
      matchHistory: Array.isArray(parsed.matchHistory) ? parsed.matchHistory : [],
      tournamentHistory: Array.isArray(parsed.tournamentHistory) ? parsed.tournamentHistory : [],
      tradeHistory: Array.isArray(parsed.tradeHistory) ? parsed.tradeHistory : [],
    };
  } catch {
    return createDefaultOnlineProfile(charId);
  }
}

export function saveOnlineProfile(profile: OnlineProfileRecord): OnlineProfileRecord {
  const next: OnlineProfileRecord = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(ONLINE_PROFILE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota
  }
  return next;
}

export function updateOnlineProfile(
  updater: (prev: OnlineProfileRecord) => OnlineProfileRecord
): OnlineProfileRecord {
  const prev = loadOnlineProfile();
  return saveOnlineProfile(updater(prev));
}

const ONLINE_ACCOUNT_SECRET_KEY = 'duelist_unbound_online_secret_v1';

export function getOrCreateCanonicalOnlineSecret(characterId: string): string {
  const safeId = characterId.trim() || 'default';
  const key = `${ONLINE_ACCOUNT_SECRET_KEY}:${safeId}`;
  try {
    const existing = localStorage.getItem(key);
    if (existing && existing.length >= 24) return existing;
    const bytes = new Uint8Array(24);
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      globalThis.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const generated = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(key, generated);
    return generated;
  } catch {
    return `ephemeral_${safeId}_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

