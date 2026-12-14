/**
 * Separate persistent storage modules enforcing the Master Blueprint rule:
 * - Story Mode protagonist saves live in saveSystem.ts
 * - Online Avatar has its OWN separate character record (NOT merged with Story save)
 * - Endless Survival records & Roguelike run history are tracked independently
 * - Normal vs Speedrun completion records & split PBs are stored separately
 * - Shared Deck Manager stores validated real-card DeckDefinitions
 */

import type { CharacterAppearance, SpeedrunSplit } from '../types/game';
import { normalizeAppearance } from '../data/appearance';
import type { BoardConfig } from '../data/duelBoards';
import { CARD_BY_PASSCODE, type DeckDefinition, STARTER_DECKS } from '../data/tcgCards';

import {
  createOrUpdateCanonicalCharacter,
  ensureCanonicalFromExisting,
  loadOnlineProfile,
  saveCanonicalBoard,
  seedStarterCardCollection,
  syncCanonicalCardCollection,
  updateOnlineProfile,
} from './canonicalCharacter';

const DECKS_KEY = 'duelist_unbound_decks_v1';
const ACTIVE_DECK_KEY = 'duelist_unbound_active_deck_v1';
const ENDLESS_KEY = 'duelist_unbound_endless_v1';
const STORY_RUNS_KEY = 'duelist_unbound_story_runs_v1';

// ── 1. SHARED DECK STORAGE ──
export function loadCustomDecks(): DeckDefinition[] {
  try {
    const raw = localStorage.getItem(DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DeckDefinition[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((d) => ({
      ...d,
      mainDeck: Array.isArray(d.mainDeck) ? d.mainDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p])) : [],
      extraDeck: Array.isArray(d.extraDeck) ? d.extraDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p])) : [],
      sideDeck: Array.isArray(d.sideDeck) ? d.sideDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p])) : [],
    }));
  } catch {
    return [];
  }
}

export function saveCustomDecks(decks: DeckDefinition[]): void {
  try {
    localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
  } catch {
    // Ignore quota errors
  }
}

export function getAllDecks(): DeckDefinition[] {
  return [...STARTER_DECKS, ...loadCustomDecks()];
}

export function getActiveDeckId(): string {
  try {
    return localStorage.getItem(ACTIVE_DECK_KEY) || STARTER_DECKS[0].id;
  } catch {
    return STARTER_DECKS[0].id;
  }
}

export function setActiveDeckId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_DECK_KEY, id);
  } catch {
    // Ignore
  }
}

export function getActiveDeck(): DeckDefinition {
  const id = getActiveDeckId();
  return getAllDecks().find((d) => d.id === id) ?? STARTER_DECKS[0];
}

// ── 2. UNIFIED CANONICAL CHARACTER + ONLINE PROGRESSION ADAPTER ──
export interface OnlineAvatarRecord {
  playerId: string;
  name: string;
  title: string;
  appearance: CharacterAppearance;
  createdAt: string;
  updatedAt: string;
  rank: string;
  onlineDp: number;
  wins: number;
  losses: number;
  reputation: number;
  activeDeckId: string;
  cardCollection: Record<string, number>;
  equippedBoard?: BoardConfig;
}

export function seedOnlineCardCollection(existing?: Record<string, number>): Record<string, number> {
  return seedStarterCardCollection(existing);
}

export function loadOnlineAvatar(): OnlineAvatarRecord | null {
  const canon = ensureCanonicalFromExisting();
  if (!canon) return null;
  const profile = loadOnlineProfile(canon);
  return {
    playerId: canon.characterId,
    name: canon.name,
    title: canon.equippedTitle,
    appearance: normalizeAppearance(canon.appearance),
    createdAt: canon.createdAt,
    updatedAt: canon.updatedAt,
    rank: profile.rank,
    onlineDp: profile.onlineDp,
    wins: profile.wins,
    losses: profile.losses,
    reputation: profile.reputation,
    activeDeckId: canon.activeDeckId,
    cardCollection: canon.cardCollection,
    equippedBoard: canon.equippedBoard,
  };
}

export function saveOnlineAvatar(
  name: string,
  appearance: CharacterAppearance,
  existing?: OnlineAvatarRecord | null
): OnlineAvatarRecord {
  const canon = createOrUpdateCanonicalCharacter(name, appearance, {
    equippedTitle: existing?.title,
    activeDeckId: existing?.activeDeckId,
    equippedBoard: existing?.equippedBoard,
  });
  const profile = loadOnlineProfile(canon);
  return {
    playerId: canon.characterId,
    name: canon.name,
    title: canon.equippedTitle,
    appearance: canon.appearance,
    createdAt: canon.createdAt,
    updatedAt: canon.updatedAt,
    rank: profile.rank,
    onlineDp: profile.onlineDp,
    wins: profile.wins,
    losses: profile.losses,
    reputation: profile.reputation,
    activeDeckId: canon.activeDeckId,
    cardCollection: canon.cardCollection,
    equippedBoard: canon.equippedBoard,
  };
}

export function updateOnlineAvatarRecord(
  updater: (prev: OnlineAvatarRecord) => OnlineAvatarRecord
): OnlineAvatarRecord | null {
  const current = loadOnlineAvatar();
  if (!current) return null;
  const next = updater(current);
  if (next.cardCollection !== current.cardCollection) {
    syncCanonicalCardCollection(next.cardCollection);
  }
  const canon = createOrUpdateCanonicalCharacter(next.name, next.appearance, {
    equippedTitle: next.title,
    activeDeckId: next.activeDeckId,
    equippedBoard: next.equippedBoard,
  });
  const profile = updateOnlineProfile((prev) => ({
    ...prev,
    rank: next.rank,
    onlineDp: next.onlineDp,
    wins: next.wins,
    losses: next.losses,
    reputation: next.reputation,
  }));
  return {
    playerId: canon.characterId,
    name: canon.name,
    title: canon.equippedTitle,
    appearance: canon.appearance,
    createdAt: canon.createdAt,
    updatedAt: canon.updatedAt,
    rank: profile.rank,
    onlineDp: profile.onlineDp,
    wins: profile.wins,
    losses: profile.losses,
    reputation: profile.reputation,
    activeDeckId: canon.activeDeckId,
    cardCollection: canon.cardCollection,
    equippedBoard: canon.equippedBoard,
  };
}

export function saveOnlineAvatarBoard(board: BoardConfig): OnlineAvatarRecord | null {
  saveCanonicalBoard(board);
  return loadOnlineAvatar();
}

// ── 3. ENDLESS MODE SEPARATE RECORDS & EXPANSION ──
export type EndlessDifficulty = 'normal' | 'hard' | 'unbound';

export interface ClassicDifficultyBest {
  bestStage: number;
  bestStreak: number;
  wins: number;
  bosses: number;
}

export interface RoguelikeDifficultyBest {
  bestWave: number;
  bestAct: number;
  clears: number;
  bosses: number;
}

export interface RoguelikeRunRecord {
  id: string;
  date: string;
  mode?: 'classic' | 'roguelike' | 'boss_challenge' | 'daily_challenge' | 'special_challenge';
  difficulty?: EndlessDifficulty;
  deckName: string;
  highestStage: number;
  actReached?: number;
  bossesDefeated: number;
  highestOpponent?: string;
  dpEarned: number;
  outcome: 'cleared' | 'defeated' | 'retired';
}

export interface SavedClassicRun {
  id: string;
  startedAt: string;
  difficulty: EndlessDifficulty;
  lpMode: 4000 | 8000;
  stage: number;
  streak: number;
  bosses: number;
  dpEarned: number;
  deck: DeckDefinition;
  highestOpponentName?: string;
}

export interface SavedRoguelikeRoute {
  id: string;
  kind:
    | 'duel'
    | 'elite'
    | 'boss'
    | 'rare'
    | 'card_reward'
    | 'booster'
    | 'rest'
    | 'shop'
    | 'event'
    | 'gamble'
    | 'secret';
  title: string;
  subtitle: string;
  riskLabel: 'LOW RISK' | 'BALANCED' | 'HIGH RISK' | 'BOSS GATE' | 'SAFE';
  rewardHint: string;
  npcId?: string;
  venueId?: 'academy_stadium' | 'kaiba_dome' | 'island_colosseum' | 'shadow_arena' | 'world_summit_hall';
  rewardDp: number;
}

export interface SavedRoguelikeShopItem {
  id: string;
  kind: 'relic' | 'card' | 'remove';
  title: string;
  subtitle: string;
  cost: number;
  relicId?: string;
  passcode?: string;
  sold?: boolean;
}

export interface SavedRoguelikeRun {
  id: string;
  startedAt: string;
  difficulty: EndlessDifficulty;
  lpMode: 4000 | 8000;
  stage: number;
  act: number;
  bosses: number;
  gold: number;
  goldMultiplier: number;
  bankableDp: number;
  baseDeckName: string;
  runDeck: DeckDefinition;
  atkBonus: number;
  bonusCards: number;
  bonusLp: number;
  reviveCharm: boolean;
  relicIds: string[];
  routes: SavedRoguelikeRoute[];
  phase: 'MAP' | 'DUEL' | 'DRAFT' | 'BOOSTER' | 'SHOP' | 'REST' | 'EVENT' | 'GAMBLE' | 'SUMMARY';
  activeRoute: SavedRoguelikeRoute | null;
  draftChoices: string[];
  shopInventory: SavedRoguelikeShopItem[];
  eventTitle?: string;
  eventPrompt?: string;
  eventChoices?: Array<{ id: string; label: string; summary: string }>;
  eventResult: string | null;
  highestOpponentName?: string;
  outcome?: 'cleared' | 'defeated' | 'retired';
}

export interface ChallengeCompletionRecord {
  count: number;
  lastCompletedDate: string;
  bestTurns: number | null;
}

export interface EndlessRecords {
  schemaVersion?: number;
  survivalBestStage: number;
  survivalBestStreak: number;
  survivalTotalWins: number;
  survivalBossWins: number;
  classicTotalRuns: number;
  classicHighestOpponent: string | null;
  classicDifficultyBests: Record<EndlessDifficulty, ClassicDifficultyBest>;
  roguelikeBestStage: number;
  roguelikeBestAct: number;
  roguelikeTotalRuns: number;
  roguelikeClears: number;
  roguelikeBossWins: number;
  roguelikeDifficultyBests: Record<EndlessDifficulty, RoguelikeDifficultyBest>;
  bankedDp: number;
  runHistory: RoguelikeRunRecord[];
  defeatedBossIds: string[];
  unlockedOpponents: string[];
  achievements: Record<string, string>;
  completedChallenges: Record<string, ChallengeCompletionRecord>;
  unlockedRewardCards: string[];
  activeClassicRun: SavedClassicRun | null;
  activeRoguelikeRun: SavedRoguelikeRun | null;
}

const DEFAULT_CLASSIC_DIFF: Record<EndlessDifficulty, ClassicDifficultyBest> = {
  normal: { bestStage: 0, bestStreak: 0, wins: 0, bosses: 0 },
  hard: { bestStage: 0, bestStreak: 0, wins: 0, bosses: 0 },
  unbound: { bestStage: 0, bestStreak: 0, wins: 0, bosses: 0 },
};

const DEFAULT_ROGUELIKE_DIFF: Record<EndlessDifficulty, RoguelikeDifficultyBest> = {
  normal: { bestWave: 0, bestAct: 1, clears: 0, bosses: 0 },
  hard: { bestWave: 0, bestAct: 1, clears: 0, bosses: 0 },
  unbound: { bestWave: 0, bestAct: 1, clears: 0, bosses: 0 },
};

const DEFAULT_ENDLESS: EndlessRecords = {
  schemaVersion: 2,
  survivalBestStage: 0,
  survivalBestStreak: 0,
  survivalTotalWins: 0,
  survivalBossWins: 0,
  classicTotalRuns: 0,
  classicHighestOpponent: null,
  classicDifficultyBests: {
    normal: { ...DEFAULT_CLASSIC_DIFF.normal },
    hard: { ...DEFAULT_CLASSIC_DIFF.hard },
    unbound: { ...DEFAULT_CLASSIC_DIFF.unbound },
  },
  roguelikeBestStage: 0,
  roguelikeBestAct: 1,
  roguelikeTotalRuns: 0,
  roguelikeClears: 0,
  roguelikeBossWins: 0,
  roguelikeDifficultyBests: {
    normal: { ...DEFAULT_ROGUELIKE_DIFF.normal },
    hard: { ...DEFAULT_ROGUELIKE_DIFF.hard },
    unbound: { ...DEFAULT_ROGUELIKE_DIFF.unbound },
  },
  bankedDp: 0,
  runHistory: [],
  defeatedBossIds: [],
  unlockedOpponents: [],
  achievements: {},
  completedChallenges: {},
  unlockedRewardCards: [],
  activeClassicRun: null,
  activeRoguelikeRun: null,
};

function sanitizeDeckForStorage(deck?: DeckDefinition | null): DeckDefinition | null {
  if (!deck || typeof deck !== 'object') return null;
  return {
    ...deck,
    mainDeck: Array.isArray(deck.mainDeck) ? deck.mainDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p])) : [],
    extraDeck: Array.isArray(deck.extraDeck) ? deck.extraDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p])) : [],
    sideDeck: Array.isArray(deck.sideDeck) ? deck.sideDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p])) : [],
  };
}

export function loadEndlessRecords(): EndlessRecords {
  try {
    const raw = localStorage.getItem(ENDLESS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_ENDLESS,
        classicDifficultyBests: {
          normal: { ...DEFAULT_CLASSIC_DIFF.normal },
          hard: { ...DEFAULT_CLASSIC_DIFF.hard },
          unbound: { ...DEFAULT_CLASSIC_DIFF.unbound },
        },
        roguelikeDifficultyBests: {
          normal: { ...DEFAULT_ROGUELIKE_DIFF.normal },
          hard: { ...DEFAULT_ROGUELIKE_DIFF.hard },
          unbound: { ...DEFAULT_ROGUELIKE_DIFF.unbound },
        },
      };
    }
    const parsed = JSON.parse(raw) as Partial<EndlessRecords>;
    const classicDiff: Record<EndlessDifficulty, ClassicDifficultyBest> = {
      normal: { ...DEFAULT_CLASSIC_DIFF.normal, ...(parsed.classicDifficultyBests?.normal ?? {}) },
      hard: { ...DEFAULT_CLASSIC_DIFF.hard, ...(parsed.classicDifficultyBests?.hard ?? {}) },
      unbound: { ...DEFAULT_CLASSIC_DIFF.unbound, ...(parsed.classicDifficultyBests?.unbound ?? {}) },
    };
    const rogueDiff: Record<EndlessDifficulty, RoguelikeDifficultyBest> = {
      normal: { ...DEFAULT_ROGUELIKE_DIFF.normal, ...(parsed.roguelikeDifficultyBests?.normal ?? {}) },
      hard: { ...DEFAULT_ROGUELIKE_DIFF.hard, ...(parsed.roguelikeDifficultyBests?.hard ?? {}) },
      unbound: { ...DEFAULT_ROGUELIKE_DIFF.unbound, ...(parsed.roguelikeDifficultyBests?.unbound ?? {}) },
    };
    let activeClassicRun = parsed.activeClassicRun ?? null;
    if (activeClassicRun) {
      const cleanDeck = sanitizeDeckForStorage(activeClassicRun.deck);
      activeClassicRun = cleanDeck && cleanDeck.mainDeck.length >= 20 ? { ...activeClassicRun, deck: cleanDeck } : null;
    }
    let activeRoguelikeRun = parsed.activeRoguelikeRun ?? null;
    if (activeRoguelikeRun) {
      const cleanDeck = sanitizeDeckForStorage(activeRoguelikeRun.runDeck);
      activeRoguelikeRun =
        cleanDeck && cleanDeck.mainDeck.length >= 20 && activeRoguelikeRun.phase !== 'SUMMARY'
          ? { ...activeRoguelikeRun, runDeck: cleanDeck }
          : null;
    }
    return {
      ...DEFAULT_ENDLESS,
      ...parsed,
      schemaVersion: 2,
      classicDifficultyBests: classicDiff,
      roguelikeDifficultyBests: rogueDiff,
      runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : [],
      defeatedBossIds: Array.isArray(parsed.defeatedBossIds) ? parsed.defeatedBossIds : [],
      unlockedOpponents: Array.isArray(parsed.unlockedOpponents) ? parsed.unlockedOpponents : [],
      achievements: parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
      completedChallenges:
        parsed.completedChallenges && typeof parsed.completedChallenges === 'object'
          ? parsed.completedChallenges
          : {},
      unlockedRewardCards: Array.isArray(parsed.unlockedRewardCards) ? parsed.unlockedRewardCards : [],
      activeClassicRun,
      activeRoguelikeRun,
    };
  } catch {
    return { ...DEFAULT_ENDLESS };
  }
}

export function saveEndlessRecords(rec: EndlessRecords): void {
  try {
    localStorage.setItem(ENDLESS_KEY, JSON.stringify({ ...rec, schemaVersion: 2 }));
  } catch {
    // Ignore
  }
}

export function updateEndlessRecords(updater: (prev: EndlessRecords) => EndlessRecords): EndlessRecords {
  const prev = loadEndlessRecords();
  const next = updater(prev);
  saveEndlessRecords(next);
  return next;
}

// ── 4. SEPARATED NORMAL VS SPEEDRUN COMPLETION RECORDS ──
export interface StoryRunRecords {
  normalClears: number;
  normalBestTimeSeconds: number | null;
  speedrunClears: number;
  speedrunBestTimeSeconds: number | null;
  speedrunBestSplits: SpeedrunSplit[];
  lastSpeedrunSplits: SpeedrunSplit[];
  unlockedTitles?: string[];
  latestTitle?: string | null;
}

const DEFAULT_STORY_RUNS: StoryRunRecords = {
  normalClears: 0,
  normalBestTimeSeconds: null,
  speedrunClears: 0,
  speedrunBestTimeSeconds: null,
  speedrunBestSplits: [],
  lastSpeedrunSplits: [],
  unlockedTitles: [],
  latestTitle: null,
};

export function loadStoryRunRecords(): StoryRunRecords {
  try {
    const raw = localStorage.getItem(STORY_RUNS_KEY);
    if (!raw) return { ...DEFAULT_STORY_RUNS };
    return { ...DEFAULT_STORY_RUNS, ...(JSON.parse(raw) as Partial<StoryRunRecords>) };
  } catch {
    return { ...DEFAULT_STORY_RUNS };
  }
}

export function hasClearedStoryCampaign(): boolean {
  const rec = loadStoryRunRecords();
  return rec.normalClears + rec.speedrunClears > 0;
}

export function getUnlockedCampaignTitle(): string | null {
  const rec = loadStoryRunRecords();
  if (rec.latestTitle) return rec.latestTitle;
  if (rec.unlockedTitles && rec.unlockedTitles.length > 0) {
    return rec.unlockedTitles[rec.unlockedTitles.length - 1];
  }
  return hasClearedStoryCampaign() ? 'Duelist Unbound' : null;
}

export function recordStoryCampaignClear(
  isSpeedrun: boolean,
  elapsedSeconds: number,
  splits: SpeedrunSplit[],
  accoladeTitle = 'Duelist Unbound'
): StoryRunRecords {
  const prev = loadStoryRunRecords();
  const prevTitles = prev.unlockedTitles ?? [];
  const unlockedTitles = prevTitles.includes(accoladeTitle)
    ? prevTitles
    : [...prevTitles, accoladeTitle];
  const next: StoryRunRecords = {
    ...prev,
    unlockedTitles,
    latestTitle: accoladeTitle,
  };
  if (isSpeedrun) {
    next.speedrunClears += 1;
    next.lastSpeedrunSplits = splits;
    if (prev.speedrunBestTimeSeconds === null || elapsedSeconds < prev.speedrunBestTimeSeconds) {
      next.speedrunBestTimeSeconds = elapsedSeconds;
      next.speedrunBestSplits = splits;
    }
  } else {
    next.normalClears += 1;
    if (prev.normalBestTimeSeconds === null || elapsedSeconds < prev.normalBestTimeSeconds) {
      next.normalBestTimeSeconds = elapsedSeconds;
    }
  }
  try {
    localStorage.setItem(STORY_RUNS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}
