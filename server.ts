import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  CARD_BY_PASSCODE,
  getDeckForNpc,
  STARTER_DECKS,
  type DeckDefinition,
} from './src/data/tcgCards';
import { MAPS } from './src/data/maps';
import { LEGENDARY_DUELISTS } from './src/data/explorationData';
import type { DormId, TileType } from './src/types/game';
import { isTileSolid } from './src/engine/tilesetRenderer';
import {
  CLUB_CATEGORIES,
  CLUB_EMBLEMS,
  computeClubLevelFromXp,
  computeOnlineLevelFromXp,
  computeServerAcademicState,
  computeWorldEventScheduleWindows,
  getActivityPeriodKeys,
  MAP_SOFT_DENSITY_CAP,
  MAX_WORLD_INSTANCE_CAPACITY,
  ONLINE_ACTIVITIES,
  ONLINE_CLUB_CHALLENGES,
  ONLINE_COMPETITIVE_RULESETS,
  ONLINE_DORMS,
  ONLINE_DORM_OBJECTIVES,
  ONLINE_DUELIST_NPC_IDS,
  ONLINE_EMOTES,
  ONLINE_EXPLORATION_SPOTS,
  ONLINE_NPC_CHALLENGES,
  ONLINE_NPC_ROSTER,
  ONLINE_PLACEMENT_MATCHES,
  ONLINE_RANK_TIERS,
  ONLINE_SCAVENGE_CACHES,
  type ClubCategory,
  type ClubRole,
  type OnlineActivityDef,
  type OnlineDormId,
  type OnlineLeaderboardCategory,
  type OnlineRulesetId,
  type OnlineTournamentFormat,
  type OnlineWorldEventInstance,
} from './src/data/onlineWorldData';
import {
  CARD_SLEEVES,
  DECK_BOXES,
  EMPTY_TITLE_SNAPSHOT,
  PROFILE_FRAMES,
  SHOWCASE_POSES,
  TITLE_BY_ID,
  TITLE_BY_NAME,
  TITLE_TRACK_COLLECTIONS,
  TITLE_TREATMENTS,
  evaluateUnlockedTitles,
  evaluateUnlockedTracks,
  type AcquiredTitleRecord,
  type TitleProgressSnapshot,
} from './src/data/titleCatalog';
import {
  checkDeckOwnership,
  validateDeckDefinition,
  type DeckFormat,
} from './src/systems/deckValidation';
import { BOOSTER_PACKS, FEATURED_SINGLES } from './src/systems/economyCatalog';
import { getRotatingBlackMarketOffers } from './src/data/undergroundData';
import {
  createDuel,
  resolveCoinToss,
  runOpponentTurn,
  type DuelState,
} from './src/engine/duelEngine';
import {
  applyDuelAction,
  redactDuelStateForViewer,
  type DuelActionCommand,
} from './src/engine/duelActions';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SESSION_SECRET_CONFIGURED =
  Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16);

// Ephemeral fallback avoids any hardcoded secret in local dev while keeping tokens verifiable per process lifetime
const SESSION_SECRET = SESSION_SECRET_CONFIGURED
  ? (process.env.SESSION_SECRET as string)
  : crypto.randomBytes(32).toString('hex');

const MAX_INSTANCE_CAPACITY = MAX_WORLD_INSTANCE_CAPACITY;
const VALID_MAPS = new Set<string>(Object.keys(MAPS));

const ANIME_NAME_ALIASES: Record<string, string> = {
  "philosopher's stone - sabatiel": "Sabatiel - The Philosopher's Stone",
  'white knight dragon': 'White Night Dragon',
  'sacred beast awakening': 'Awakening of the Sacred Beasts',
  submarineroid: 'Submarineroid',
  'golden rule': 'Golden Rule',
  'd-force': 'D - Force',
  'cybernetic hidden technology': 'Cybernetic Hidden Technology',
};

const negativeNameCache = new Set<string>();

export interface PrivacySettings {
  showDeck: boolean;
  showHistory: boolean;
  allowChallenges: boolean;
  allowTrades: boolean;
  allowFriendRequests: boolean;
}

const DEFAULT_PRIVACY: PrivacySettings = {
  showDeck: true,
  showHistory: true,
  allowChallenges: true,
  allowTrades: true,
  allowFriendRequests: true,
};

export interface OnlineMatchHistoryEntry {
  id: string;
  opponentId: string;
  opponentName: string;
  mode: 'casual' | 'ranked' | 'private' | 'tag' | 'tournament' | 'ruleset';
  rulesetId?: OnlineRulesetId;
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

export interface SeasonChallengeDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  rewardPts: number;
  rewardDp: number;
  rewardTitle?: string;
  rewardCosmetic?: string;
}

export const ACTIVE_SEASON = {
  id: 'season_1_academy_rising',
  title: 'Season 1: Academy Rising — GX Fusion Circuit',
  subtitle: 'Ranked duels, atomic marketplace trades, and live bracket championships earn seasonal glory.',
  bonusRule: 'Ranked Competitive Format & Live Bracket Wins grant 1.5x Season Points!',
  endsAt: '2027-01-31T23:59:59.000Z',
  challenges: [
    {
      id: 'win_3_duels',
      title: 'Island Challenger',
      desc: 'Win 3 real-time PvP or Tag Duels.',
      target: 3,
      rewardPts: 150,
      rewardDp: 250,
    },
    {
      id: 'win_1_ranked',
      title: 'Ranked Contender',
      desc: 'Win 1 Ranked Competitive 1v1 Duel.',
      target: 1,
      rewardPts: 200,
      rewardDp: 150,
      rewardTitle: 'Academy Contender',
    },
    {
      id: 'complete_1_trade',
      title: 'Atomic Merchant',
      desc: 'Complete 1 server-verified card trade.',
      target: 1,
      rewardPts: 120,
      rewardDp: 200,
    },
    {
      id: 'win_1_tournament',
      title: 'Circuit Striker',
      desc: 'Win a live Online Tournament bracket match.',
      target: 1,
      rewardPts: 300,
      rewardDp: 400,
      rewardTitle: 'Circuit Striker',
      rewardCosmetic: 'obelisk_coat',
    },
  ] as SeasonChallengeDef[],
};

export interface NotificationPreferences {
  challenges: boolean;
  trades: boolean;
  clubChat: boolean;
  events: boolean;
  party: boolean;
  exhibitions: boolean;
}

export const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  challenges: true,
  trades: true,
  clubChat: true,
  events: true,
  party: true,
  exhibitions: true,
};

export interface OnlineTransactionRecord {
  id: string;
  kind: string;
  dpDelta: number;
  xpDelta: number;
  summary: string;
  at: string;
}

export interface PersistedPlayerLedger {
  playerId: string;
  name: string;
  title: string;
  titles: string[];
  rank: string;
  division: string;
  mmr: number;
  rp: number;
  onlineXp: number;
  onlineLevel: number;
  dormAffiliation: DormId;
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
  appearance: Record<string, unknown>;
  equippedBoard?: Record<string, unknown>;
  activeDeckId?: string;
  cardCollection: Record<string, number>;
  friends: string[];
  blocked: string[];
  privacy: PrivacySettings;
  notificationPrefs: NotificationPreferences;
  clubId?: string;
  clubName?: string;
  clubRole?: ClubRole;
  seasonId: string;
  seasonPoints: number;
  seasonChallenges: Record<string, SeasonChallengeProgress>;
  achievements: string[];
  npcWins: Record<string, number>;
  discoveredSpots: string[];
  visitedZonesDaily: Record<string, string[]>;
  activityProgress: Record<string, { progress: number; claimed: boolean }>;
  eventParticipation: Record<string, { registered: boolean; cheered: boolean; claimed: boolean }>;
  dormClaims: string[];
  placementPlayed: number;
  currentWinStreak: number;
  bestWinStreak: number;
  dormContributionPts: number;
  clubContributionPts: number;
  unlockedCosmetics: string[];
  seasonTierClaims: string[];
  npcChallengeClears: string[];
  npcDailyClaims: Record<string, string>;
  dormWeeklyClaims: string[];
  scavengedCaches: string[];
  visitedOnlineZones: string[];
  uniqueTradePartners: string[];
  cardsTradedCount: number;
  p2pTradesCompleted: number;
  onlineTourneyMatchWins: number;
  bo3Wins: number;
  tagWins: number;
  emotesUsedCount: number;
  partyActionsCount: number;
  worldEventsJoined: number;
  cheersGiven: number;
  clubChallengesClaimedCount: number;
  merchantStats: {
    shopTxCount: number;
    shopDpSpent: number;
    blackMarketTxCount: number;
  };
  equippedTitleFx?: string;
  equippedProfileFrame?: string;
  equippedCardSleeve?: string;
  equippedDeckBox?: string;
  equippedShowcasePose?: string;
  acquiredTitles: Record<string, AcquiredTitleRecord>;
  unlockedTitleTracks: string[];
  recentOpponents: Record<string, number[]>;
  processedTxIds: string[];
  transactionLog: OnlineTransactionRecord[];
  matchHistory: OnlineMatchHistoryEntry[];
  tournamentHistory: OnlineTournamentHistoryEntry[];
  tradeHistory: OnlineTradeHistoryEntry[];
  lastMapId: string;
  updatedAt: string;
}

export interface OnlinePlayerProfile {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  mmr: number;
  rp: number;
  division: string;
  onlineXp: number;
  onlineLevel: number;
  dormAffiliation: DormId;
  tournamentsWon: number;
  onlineDp: number;
  wins: number;
  losses: number;
  reputation: number;
  honor: number;
  undergroundRep: number;
  undergroundWins: number;
  appearance: Record<string, unknown>;
  equippedBoard?: Record<string, unknown>;
  activeDeckId?: string;
  deckSummary?: { name: string; mainCount: number; extraCount: number };
  mapId: string;
  instanceIndex: number;
  worldInstanceId: number;
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  running?: boolean;
  hangoutAction?: 'none' | 'sitting' | 'dancing';
  hangoutLabel?: string;
  status: 'lobby' | 'dueling' | 'trading';
  partyId?: string | null;
  clubId?: string;
  clubName?: string;
  seasonPoints: number;
  titleFx?: string;
  profileFrame?: string;
  cardSleeve?: string;
  deckBox?: string;
  showcasePose?: string;
  lastSeen: number;
}

export type ChatChannel = 'local' | 'party' | 'whisper' | 'global' | 'club' | 'event' | 'system' | 'emote';

export interface ChatEntry {
  id: string;
  playerId: string;
  name: string;
  rank: string;
  text: string;
  ts: number;
  kind: 'chat' | 'system' | 'emote';
  channel: ChatChannel;
  mapId?: string;
  instanceIndex?: number;
  partyId?: string;
  clubId?: string;
  eventId?: string;
  emoteId?: string;
  recipientId?: string;
  recipientName?: string;
}

interface DuelRoom {
  id: string;
  hostId: string;
  guestId: string;
  hostName: string;
  guestName: string;
  mode: '1v1' | 'tag' | 'npc';
  matchKind: 'casual' | 'ranked' | 'private' | 'tag' | 'tournament' | 'npc';
  rulesetId?: OnlineRulesetId;
  challengeId?: string;
  series?: {
    bestOf: 1 | 3;
    gameNumber: number;
    hostWins: number;
    guestWins: number;
  };
  lpMode: 4000 | 8000 | 16000;
  format: DeckFormat;
  turnTimerSec: number;
  venueId: string;
  npcId?: string;
  status: 'active' | 'finished';
  winnerId?: string;
  turnNumber: number;
  activeSeat: 'host' | 'guest';
  hostDeck: DeckDefinition;
  guestDeck: DeckDefinition;
  authState: DuelState;
  commentary: string[];
  cheers: number;
  createdAt: number;
  updatedAt: number;
  tournamentRef?: { tournamentId: string; matchId: string };
  coinToss?: {
    callerId: string;
    callerChoice: 'HEADS' | 'TAILS';
    coinResult: 'HEADS' | 'TAILS';
    winnerSeat: 'host' | 'guest';
    winnerSide: 'player' | 'opponent';
  };
  disconnectGraceTimers?: Partial<Record<'host' | 'guest', NodeJS.Timeout>>;
  aiTurnTimer?: NodeJS.Timeout;
}

type MatchmakingQueueMode = '1v1_casual' | '1v1_ranked' | 'tag_coop';

interface MatchmakingEntry {
  playerId: string;
  queueMode: MatchmakingQueueMode;
  format: DeckFormat;
  rulesetId: OnlineRulesetId;
  deck: DeckDefinition;
  mmr: number;
  joinedAt: number;
}

interface PendingMatchProposal {
  id: string;
  queueMode: MatchmakingQueueMode;
  format: DeckFormat;
  rulesetId: OnlineRulesetId;
  entryA: MatchmakingEntry;
  entryB: MatchmakingEntry;
  accepted: Set<string>;
  timer: NodeJS.Timeout;
}

interface PrivateDuelLobby {
  code: string;
  hostId: string;
  hostName: string;
  mode: '1v1' | 'tag';
  lpMode: 4000 | 8000 | 16000;
  format: DeckFormat;
  rulesetId: OnlineRulesetId;
  deck: DeckDefinition;
  venueId: string;
  createdAt: number;
}

interface OnlineTournamentMatch {
  id: string;
  round: number;
  playerA: string;
  playerB: string;
  playerAId?: string;
  playerBId?: string;
  duelRoomId?: string;
  winner?: string;
  winnerId?: string;
  nextMatchId?: string;
  nextSlot?: 'A' | 'B';
  status: 'pending' | 'active' | 'done';
}

interface OnlineTournamentStanding {
  playerId: string;
  name: string;
  wins: number;
  losses: number;
}

interface OnlineTournamentLobby {
  id: string;
  title: string;
  format: OnlineTournamentFormat;
  rulesetId?: OnlineRulesetId;
  venueId: string;
  hostId: string;
  hostName: string;
  status: 'waiting' | 'in_progress' | 'completed';
  participants: Array<{ playerId: string; name: string; division: string }>;
  matches: OnlineTournamentMatch[];
  standings?: OnlineTournamentStanding[];
  championName?: string;
  createdAt: number;
}

interface ChampionshipAnnouncement {
  id: string;
  title: string;
  body: string;
  venueId: string;
  ts: number;
}

interface TradeOffer {
  passcodes: string[];
  dp: number;
  locked: boolean;
  confirmed: boolean;
}

interface TradeRoom {
  id: string;
  playerA: string;
  playerB: string;
  nameA: string;
  nameB: string;
  offerA: TradeOffer;
  offerB: TradeOffer;
  status: 'open' | 'completed' | 'cancelled';
}

interface PartyRoom {
  id: string;
  leaderId: string;
  memberIds: string[];
  createdAt: number;
}

interface ModerationReport {
  id: string;
  reporterId: string;
  reporterName: string;
  targetId: string;
  targetName: string;
  reason: string;
  details: string;
  createdAt: string;
}

interface PersistedLeaderboardEntry {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  mmr: number;
  rp: number;
  division: string;
  tournamentsWon: number;
  wins: number;
  losses: number;
  reputation: number;
  undergroundRep: number;
  undergroundWins: number;
  seasonPoints: number;
  currentWinStreak?: number;
  bestWinStreak?: number;
  clubName?: string;
  dormAffiliation?: DormId;
  updatedAt: string;
}

export interface OnlineClubMember {
  playerId: string;
  name: string;
  role: ClubRole;
  joinedAt: string;
}

export interface OnlineClub {
  id: string;
  name: string;
  tag: string;
  emblem: string;
  category: ClubCategory;
  description: string;
  announcement?: {
    id: string;
    text: string;
    authorName: string;
    ts: number;
  } | null;
  leaderId: string;
  leaderName: string;
  members: OnlineClubMember[];
  chat: ChatEntry[];
  clubPoints: number;
  clubXp: number;
  clubLevel: number;
  challengeProgress: Record<string, { progress: number; claimed: boolean; periodKey?: string }>;
  activityLog: Array<{ id: string; text: string; at: string }>;
  createdAt: string;
}

export interface DormCompetitionStanding {
  points: number;
  wins: number;
  events: number;
}

interface PersistedOnlineState {
  schemaVersion: number;
  leaderboard: PersistedLeaderboardEntry[];
  chat: ChatEntry[];
  announcements: ChampionshipAnnouncement[];
  reports: ModerationReport[];
  clubs: OnlineClub[];
  dormScores: Record<OnlineDormId, DormCompetitionStanding>;
  eventStats: Record<string, { participants: string[]; cheers: number }>;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizePasscodes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && CARD_BY_PASSCODE[item]) {
      out.push(item);
      if (out.length >= 12) break;
    }
  }
  return out;
}

function sanitizeCollection(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [code, qty] of Object.entries(raw as Record<string, unknown>)) {
    const n = Math.floor(Number(qty) || 0);
    if (n > 0 && CARD_BY_PASSCODE[code]) {
      out[code] = Math.min(99, n);
    }
  }
  return out;
}

function seedStarterCollectionServer(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const deck of STARTER_DECKS) {
    for (const p of [...deck.mainDeck, ...deck.extraDeck]) {
      out[p] = Math.min(3, (out[p] ?? 0) + 1);
    }
  }
  return out;
}

function sanitizeDeckPayload(raw: unknown): DeckDefinition | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<DeckDefinition>;
  if (!Array.isArray(obj.mainDeck)) return null;
  const mainDeck = obj.mainDeck.filter((p): p is string => typeof p === 'string' && Boolean(CARD_BY_PASSCODE[p]));
  const extraDeck = Array.isArray(obj.extraDeck)
    ? obj.extraDeck.filter((p): p is string => typeof p === 'string' && Boolean(CARD_BY_PASSCODE[p]))
    : [];
  const sideDeck = Array.isArray(obj.sideDeck)
    ? obj.sideDeck.filter((p): p is string => typeof p === 'string' && Boolean(CARD_BY_PASSCODE[p]))
    : [];
  return {
    id: sanitizeText(obj.id, 48) || 'online_deck',
    name: sanitizeText(obj.name, 40) || 'Duelist Deck',
    archetype: sanitizeText(obj.archetype, 40) || 'Custom',
    description: sanitizeText(obj.description, 120) || 'Custom Deck',
    acePasscode:
      typeof obj.acePasscode === 'string' && CARD_BY_PASSCODE[obj.acePasscode]
        ? obj.acePasscode
        : mainDeck[0] ?? STARTER_DECKS[0].acePasscode,
    mainDeck,
    extraDeck,
    sideDeck,
  };
}

function computeRankFromRp(rp: number): { rank: string; division: string } {
  if (rp >= 1500) return { rank: 'Diamond Sovereign', division: 'diamond_legend' };
  if (rp >= 1000) return { rank: 'Obelisk Master', division: 'platinum_master' };
  if (rp >= 650) return { rank: 'Obelisk Ace', division: 'gold_elite' };
  if (rp >= 350) return { rank: 'Ra Yellow II', division: 'silver_rising' };
  if (rp >= 150) return { rank: 'Ra Yellow IV', division: 'silver_rising' };
  if (rp >= 50) return { rank: 'Bronze II', division: 'bronze_beginner' };
  return { rank: 'Bronze IV', division: 'bronze_beginner' };
}

function signSessionToken(playerId: string, name: string): string {
  const payload = {
    sub: playerId,
    name,
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: unknown): { playerId: string; name: string } | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub?: string;
      name?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return { playerId: parsed.sub, name: parsed.name || 'Duelist' };
  } catch {
    return null;
  }
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'DuelistUnbound/1.0', Accept: 'image/*' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.startsWith('image/')) return null;
    const arr = await res.arrayBuffer();
    if (arr.byteLength < 512 || arr.byteLength > 4_000_000) return null;
    return Buffer.from(arr);
  } catch {
    return null;
  }
}

export interface ServerInstanceOptions {
  port?: number;
  dataDir?: string;
  attachVite?: boolean;
  requireProdConfig?: boolean;
}

export interface RunningDuelistServer {
  port: number;
  server: http.Server;
  wss: WebSocketServer;
  close: () => Promise<void>;
}

export async function createDuelistServer(
  options: ServerInstanceOptions = {}
): Promise<RunningDuelistServer> {
  const port = options.port ?? DEFAULT_PORT;
  const cacheDir = path.resolve(__dirname, '.cache', 'card-art');
  const dataDir = options.dataDir ? path.resolve(options.dataDir) : path.resolve(__dirname, '.data');
  const onlineStateFile = path.resolve(dataDir, 'online_state.json');
  const onlinePlayersFile = path.resolve(dataDir, 'online_players.json');
  const onlineSecretsFile = path.resolve(dataDir, 'online_secrets.json');

  const safeCachePath = (filename: string): string => {
    const cleaned = filename.replace(/[^a-zA-Z0-9_.-]/g, '_');
    const resolved = path.resolve(cacheDir, cleaned);
    if (!resolved.startsWith(cacheDir + path.sep)) {
      throw new Error('Invalid cache path');
    }
    return resolved;
  };

  if (IS_PROD && options.requireProdConfig && !SESSION_SECRET_CONFIGURED && process.env.ALLOW_EPHEMERAL_SESSION_SECRET !== '1') {
    throw new Error(
      'Production startup blocked: SESSION_SECRET env var (>= 16 chars) is required in NODE_ENV=production.'
    );
  }
  if (IS_PROD && options.requireProdConfig && !(process.env.ALLOWED_ORIGIN || '').trim()) {
    console.warn(
      '[Duelist Unbound] Warning: ALLOWED_ORIGIN is unset in production; configure comma-separated private alpha origin(s) for strict CORS.'
    );
  }

  await fs.mkdir(cacheDir, { recursive: true });
  await fs.mkdir(dataDir, { recursive: true });

  const createStarterClubs = (): OnlineClub[] => [
    {
      id: 'club_slifer_fusion',
      name: 'Slifer Fusion Society',
      tag: 'HERO',
      emblem: '🔥',
      category: 'Fusion',
      description: 'Elemental HERO, Polymerization combos, and friendly campus sparring!',
      leaderId: 'npc_jaden_founder',
      leaderName: 'Jaden Yuki',
      members: [],
      chat: [],
      clubPoints: 120,
      clubXp: 120,
      clubLevel: computeClubLevelFromXp(120).level,
      challengeProgress: {},
      activityLog: [{ id: 'init_slifer', text: 'Slifer Fusion Society chartered for Season 1.', at: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'club_ra_tactics',
      name: 'Ra Tactical Archivists',
      tag: 'TACT',
      emblem: '⚡',
      category: 'Deck-Building',
      description: 'Deck theory, side-deck tech, and Ritual / Dragon formula tuning.',
      leaderId: 'npc_bastion_founder',
      leaderName: 'Bastion Misawa',
      members: [],
      chat: [],
      clubPoints: 110,
      clubXp: 110,
      clubLevel: computeClubLevelFromXp(110).level,
      challengeProgress: {},
      activityLog: [{ id: 'init_ra', text: 'Ra Tactical Archivists opened deck lab notebooks.', at: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'club_obelisk_vanguard',
      name: 'Obelisk Cyber Vanguard',
      tag: 'CYBR',
      emblem: '🛡️',
      category: 'Competitive',
      description: 'Competitive tournament prep, Cyber Dragon lines, and Arena showcases.',
      leaderId: 'npc_zane_founder',
      leaderName: 'Zane Truesdale',
      members: [],
      chat: [],
      clubPoints: 140,
      clubXp: 140,
      clubLevel: computeClubLevelFromXp(140).level,
      challengeProgress: {},
      activityLog: [{ id: 'init_obelisk', text: 'Obelisk Cyber Vanguard posted tournament drills.', at: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
    },
  ];

  const defaultDormScores = (): Record<OnlineDormId, DormCompetitionStanding> => ({
    slifer: { points: 100, wins: 0, events: 0 },
    ra: { points: 100, wins: 0, events: 0 },
    obelisk: { points: 100, wins: 0, events: 0 },
  });

  const toOnlineDormId = (dorm?: DormId | null): OnlineDormId =>
    dorm === 'ra' || dorm === 'obelisk' ? dorm : 'slifer';

  const readJsonWithBackup = async <T>(filePath: string): Promise<T | null> => {
    for (const candidate of [filePath, `${filePath}.bak`]) {
      try {
        const raw = await fs.readFile(candidate, 'utf8');
        if (!raw.trim()) continue;
        return JSON.parse(raw) as T;
      } catch {
        // Try backup or fallback
      }
    }
    return null;
  };

  const writeQueues = new Map<string, Promise<void>>();
  const enqueueAtomicWrite = (filePath: string, payload: unknown): Promise<void> => {
    const prev = writeQueues.get(filePath) ?? Promise.resolve();
    const next = prev
      .catch(() => undefined)
      .then(async () => {
        const json = JSON.stringify(payload, null, 2);
        const tmpPath = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
        await fs.writeFile(tmpPath, json, 'utf8');
        // Rotate current file to .bak before atomic rename when it exists
        try {
          await fs.copyFile(filePath, `${filePath}.bak`);
        } catch {
          // Ignore on first write
        }
        await fs.rename(tmpPath, filePath);
      })
      .catch((err) => {
        console.error(`Atomic write failed for ${path.basename(filePath)}:`, err);
      });
    writeQueues.set(filePath, next);
    return next;
  };

  const loadPersistedState = async (): Promise<PersistedOnlineState> => {
    const parsed = await readJsonWithBackup<Partial<PersistedOnlineState>>(onlineStateFile);
    if (!parsed) {
      return {
        schemaVersion: 2,
        leaderboard: [],
        chat: [],
        announcements: [],
        reports: [],
        clubs: createStarterClubs(),
        dormScores: defaultDormScores(),
        eventStats: {},
      };
    }
    return {
      schemaVersion: 2,
      leaderboard: Array.isArray(parsed.leaderboard)
        ? parsed.leaderboard.slice(0, 100).map((e) => ({
            ...e,
            mmr: Number.isFinite(Number(e.mmr)) ? Number(e.mmr) : 1000,
            rp: Number.isFinite(Number(e.rp)) ? Number(e.rp) : (e.wins || 0) * 35,
            division: typeof e.division === 'string' ? e.division : 'bronze_beginner',
            tournamentsWon: Number.isFinite(Number(e.tournamentsWon)) ? Number(e.tournamentsWon) : 0,
            seasonPoints: Number.isFinite(Number(e.seasonPoints)) ? Number(e.seasonPoints) : 0,
            currentWinStreak: Number.isFinite(Number(e.currentWinStreak)) ? Number(e.currentWinStreak) : 0,
            bestWinStreak: Number.isFinite(Number(e.bestWinStreak)) ? Number(e.bestWinStreak) : 0,
          }))
        : [],
      chat: Array.isArray(parsed.chat) ? parsed.chat.slice(-60) : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements.slice(-24) : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports.slice(-100) : [],
      clubs:
        Array.isArray(parsed.clubs) && parsed.clubs.length > 0
          ? parsed.clubs.slice(0, 60).map((c) => {
              const cxp = Number.isFinite(Number(c.clubXp))
                ? Math.max(0, Number(c.clubXp))
                : Number.isFinite(Number(c.clubPoints))
                  ? Math.max(0, Number(c.clubPoints))
                  : 0;
              return {
                ...c,
                members: Array.isArray(c.members) ? c.members : [],
                chat: Array.isArray(c.chat) ? c.chat.slice(-40) : [],
                clubPoints: Number.isFinite(Number(c.clubPoints)) ? Number(c.clubPoints) : 0,
                clubXp: cxp,
                clubLevel: Number.isFinite(Number(c.clubLevel))
                  ? Math.max(1, Number(c.clubLevel))
                  : computeClubLevelFromXp(cxp).level,
                challengeProgress:
                  c.challengeProgress && typeof c.challengeProgress === 'object' ? c.challengeProgress : {},
                activityLog: Array.isArray(c.activityLog) ? c.activityLog.slice(0, 25) : [],
              };
            })
          : createStarterClubs(),
      dormScores: {
        ...defaultDormScores(),
        ...(parsed.dormScores && typeof parsed.dormScores === 'object' ? parsed.dormScores : {}),
      },
      eventStats:
        parsed.eventStats && typeof parsed.eventStats === 'object' ? parsed.eventStats : {},
    };
  };

  const loadPlayerLedgers = async (): Promise<Map<string, PersistedPlayerLedger>> => {
    const map = new Map<string, PersistedPlayerLedger>();
    const parsed = await readJsonWithBackup<Record<string, PersistedPlayerLedger>>(onlinePlayersFile);
    if (parsed && typeof parsed === 'object') {
      for (const [id, ledger] of Object.entries(parsed)) {
        if (ledger && typeof ledger === 'object') {
          const xp = Number.isFinite(Number(ledger.onlineXp)) ? Math.max(0, Number(ledger.onlineXp)) : 0;
          const lvlInfo = computeOnlineLevelFromXp(xp);
          const dorm: DormId =
            ledger.dormAffiliation === 'ra' || ledger.dormAffiliation === 'obelisk'
              ? ledger.dormAffiliation
              : 'slifer';
          const legacyWins = Number.isFinite(Number(ledger.rankedWins))
            ? Number(ledger.rankedWins)
            : Number.isFinite(Number(ledger.wins))
              ? Number(ledger.wins)
              : 0;
          map.set(id, {
            ...ledger,
            playerId: id,
            onlineXp: xp,
            onlineLevel: Number.isFinite(Number(ledger.onlineLevel)) ? Math.max(1, Number(ledger.onlineLevel)) : lvlInfo.level,
            dormAffiliation: dorm,
            cardCollection: sanitizeCollection(ledger.cardCollection),
            friends: Array.isArray(ledger.friends) ? ledger.friends : [],
            blocked: Array.isArray(ledger.blocked) ? ledger.blocked : [],
            privacy: { ...DEFAULT_PRIVACY, ...(ledger.privacy ?? {}) },
            notificationPrefs: { ...DEFAULT_NOTIFICATIONS, ...(ledger.notificationPrefs ?? {}) },
            titles: Array.isArray(ledger.titles) ? ledger.titles : ['Academy Challenger'],
            seasonId: ledger.seasonId || ACTIVE_SEASON.id,
            seasonPoints: Number.isFinite(Number(ledger.seasonPoints)) ? Number(ledger.seasonPoints) : 0,
            seasonChallenges:
              ledger.seasonChallenges && typeof ledger.seasonChallenges === 'object'
                ? ledger.seasonChallenges
                : {},
            achievements: Array.isArray(ledger.achievements) ? ledger.achievements : [],
            npcWins: ledger.npcWins && typeof ledger.npcWins === 'object' ? ledger.npcWins : {},
            discoveredSpots: Array.isArray(ledger.discoveredSpots) ? ledger.discoveredSpots : [],
            visitedZonesDaily:
              ledger.visitedZonesDaily && typeof ledger.visitedZonesDaily === 'object'
                ? ledger.visitedZonesDaily
                : {},
            activityProgress:
              ledger.activityProgress && typeof ledger.activityProgress === 'object'
                ? ledger.activityProgress
                : {},
            eventParticipation:
              ledger.eventParticipation && typeof ledger.eventParticipation === 'object'
                ? ledger.eventParticipation
                : {},
            dormClaims: Array.isArray(ledger.dormClaims) ? ledger.dormClaims : [],
            placementPlayed: Number.isFinite(Number(ledger.placementPlayed))
              ? Math.max(0, Math.min(ONLINE_PLACEMENT_MATCHES, Number(ledger.placementPlayed)))
              : Math.min(ONLINE_PLACEMENT_MATCHES, legacyWins + Number(ledger.rankedLosses || 0)),
            currentWinStreak: Number.isFinite(Number(ledger.currentWinStreak)) ? Math.max(0, Number(ledger.currentWinStreak)) : 0,
            bestWinStreak: Number.isFinite(Number(ledger.bestWinStreak)) ? Math.max(0, Number(ledger.bestWinStreak)) : 0,
            dormContributionPts: Number.isFinite(Number(ledger.dormContributionPts)) ? Math.max(0, Number(ledger.dormContributionPts)) : 0,
            clubContributionPts: Number.isFinite(Number(ledger.clubContributionPts)) ? Math.max(0, Number(ledger.clubContributionPts)) : 0,
            unlockedCosmetics: Array.isArray(ledger.unlockedCosmetics) ? ledger.unlockedCosmetics : [],
            seasonTierClaims: Array.isArray(ledger.seasonTierClaims) ? ledger.seasonTierClaims : [],
            npcChallengeClears: Array.isArray(ledger.npcChallengeClears) ? ledger.npcChallengeClears : [],
            npcDailyClaims: ledger.npcDailyClaims && typeof ledger.npcDailyClaims === 'object' ? ledger.npcDailyClaims : {},
            dormWeeklyClaims: Array.isArray(ledger.dormWeeklyClaims) ? ledger.dormWeeklyClaims : [],
            scavengedCaches: Array.isArray(ledger.scavengedCaches) ? ledger.scavengedCaches : [],
            visitedOnlineZones: Array.isArray(ledger.visitedOnlineZones) ? ledger.visitedOnlineZones : ['academy_plaza'],
            uniqueTradePartners: Array.isArray(ledger.uniqueTradePartners) ? ledger.uniqueTradePartners : [],
            cardsTradedCount: Number.isFinite(Number(ledger.cardsTradedCount)) ? Math.max(0, Number(ledger.cardsTradedCount)) : 0,
            p2pTradesCompleted: Number.isFinite(Number(ledger.p2pTradesCompleted)) ? Math.max(0, Number(ledger.p2pTradesCompleted)) : 0,
            onlineTourneyMatchWins: Number.isFinite(Number(ledger.onlineTourneyMatchWins)) ? Math.max(0, Number(ledger.onlineTourneyMatchWins)) : 0,
            bo3Wins: Number.isFinite(Number(ledger.bo3Wins)) ? Math.max(0, Number(ledger.bo3Wins)) : 0,
            tagWins: Number.isFinite(Number(ledger.tagWins)) ? Math.max(0, Number(ledger.tagWins)) : 0,
            emotesUsedCount: Number.isFinite(Number(ledger.emotesUsedCount)) ? Math.max(0, Number(ledger.emotesUsedCount)) : 0,
            partyActionsCount: Number.isFinite(Number(ledger.partyActionsCount)) ? Math.max(0, Number(ledger.partyActionsCount)) : 0,
            worldEventsJoined: Number.isFinite(Number(ledger.worldEventsJoined)) ? Math.max(0, Number(ledger.worldEventsJoined)) : 0,
            cheersGiven: Number.isFinite(Number(ledger.cheersGiven)) ? Math.max(0, Number(ledger.cheersGiven)) : 0,
            clubChallengesClaimedCount: Number.isFinite(Number(ledger.clubChallengesClaimedCount)) ? Math.max(0, Number(ledger.clubChallengesClaimedCount)) : 0,
            merchantStats: {
              shopTxCount: Number.isFinite(Number(ledger.merchantStats?.shopTxCount)) ? Math.max(0, Number(ledger.merchantStats?.shopTxCount)) : 0,
              shopDpSpent: Number.isFinite(Number(ledger.merchantStats?.shopDpSpent)) ? Math.max(0, Number(ledger.merchantStats?.shopDpSpent)) : 0,
              blackMarketTxCount: Number.isFinite(Number(ledger.merchantStats?.blackMarketTxCount)) ? Math.max(0, Number(ledger.merchantStats?.blackMarketTxCount)) : 0,
            },
            equippedTitleFx: typeof ledger.equippedTitleFx === 'string' ? ledger.equippedTitleFx : 'none',
            equippedProfileFrame: typeof ledger.equippedProfileFrame === 'string' ? ledger.equippedProfileFrame : 'standard_steel',
            equippedCardSleeve: typeof ledger.equippedCardSleeve === 'string' ? ledger.equippedCardSleeve : 'classic_walnut',
            equippedDeckBox: typeof ledger.equippedDeckBox === 'string' ? ledger.equippedDeckBox : 'academy_standard',
            equippedShowcasePose: typeof ledger.equippedShowcasePose === 'string' ? ledger.equippedShowcasePose : 'academy_salute',
            acquiredTitles: ledger.acquiredTitles && typeof ledger.acquiredTitles === 'object' ? ledger.acquiredTitles : {},
            unlockedTitleTracks: Array.isArray(ledger.unlockedTitleTracks) ? ledger.unlockedTitleTracks : [],
            recentOpponents: ledger.recentOpponents && typeof ledger.recentOpponents === 'object' ? ledger.recentOpponents : {},
            processedTxIds: Array.isArray(ledger.processedTxIds) ? ledger.processedTxIds.slice(-1000) : [],
            transactionLog: Array.isArray(ledger.transactionLog) ? ledger.transactionLog.slice(0, 40) : [],
            matchHistory: Array.isArray(ledger.matchHistory) ? ledger.matchHistory : [],
            tournamentHistory: Array.isArray(ledger.tournamentHistory) ? ledger.tournamentHistory : [],
            tradeHistory: Array.isArray(ledger.tradeHistory) ? ledger.tradeHistory : [],
            lastMapId: VALID_MAPS.has(ledger.lastMapId) ? ledger.lastMapId : 'academy_plaza',
          });
        }
      }
    }
    return map;
  };

  const loadAccountSecretHashes = async (): Promise<Map<string, string>> => {
    const map = new Map<string, string>();
    const parsed = await readJsonWithBackup<Record<string, string>>(onlineSecretsFile);
    if (parsed && typeof parsed === 'object') {
      for (const [id, hash] of Object.entries(parsed)) {
        if (typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash)) {
          map.set(id, hash);
        }
      }
    }
    return map;
  };

  const persisted = await loadPersistedState();
  const playerLedgers = await loadPlayerLedgers();
  const accountSecretHashes = await loadAccountSecretHashes();

  let saveTimer: NodeJS.Timeout | null = null;
  let savePlayersTimer: NodeJS.Timeout | null = null;
  let saveSecretsTimer: NodeJS.Timeout | null = null;
  const persistStateNow = async () => {
    await enqueueAtomicWrite(onlineStateFile, persisted);
  };
  const schedulePersist = () => {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void persistStateNow();
    }, 300);
  };
  const persistLedgersNow = async () => {
    const obj: Record<string, PersistedPlayerLedger> = {};
    for (const [id, ledger] of playerLedgers.entries()) {
      obj[id] = ledger;
    }
    await enqueueAtomicWrite(onlinePlayersFile, obj);
  };
  const schedulePersistLedgers = () => {
    if (savePlayersTimer) return;
    savePlayersTimer = setTimeout(() => {
      savePlayersTimer = null;
      void persistLedgersNow();
    }, 300);
  };
  const persistSecretsNow = async () => {
    const obj: Record<string, string> = {};
    for (const [id, hash] of accountSecretHashes.entries()) {
      obj[id] = hash;
    }
    await enqueueAtomicWrite(onlineSecretsFile, obj);
  };
  const schedulePersistSecrets = () => {
    if (saveSecretsTimer) return;
    saveSecretsTimer = setTimeout(() => {
      saveSecretsTimer = null;
      void persistSecretsNow();
    }, 300);
  };

  const hasProcessedTx = (ledger: PersistedPlayerLedger, txId: string): boolean =>
    Boolean(txId && ledger.processedTxIds.includes(txId));

  const recordTransaction = (
    ledger: PersistedPlayerLedger,
    txId: string,
    kind: string,
    dpDelta: number,
    xpDelta: number,
    summary: string
  ) => {
    if (txId) {
      ledger.processedTxIds.push(txId);
      if (ledger.processedTxIds.length > 1000) {
        ledger.processedTxIds.splice(0, ledger.processedTxIds.length - 1000);
      }
    }
    ledger.transactionLog.unshift({
      id: txId || `tx_${crypto.randomUUID().slice(0, 8)}`,
      kind,
      dpDelta,
      xpDelta,
      summary,
      at: new Date().toISOString(),
    });
    if (ledger.transactionLog.length > 40) {
      ledger.transactionLog.length = 40;
    }
  };

  const grantOnlineXp = (ledger: PersistedPlayerLedger, xpDelta: number): void => {
    if (xpDelta <= 0) return;
    ledger.onlineXp = Math.max(0, (ledger.onlineXp || 0) + xpDelta);
    ledger.onlineLevel = computeOnlineLevelFromXp(ledger.onlineXp).level;
  };

  const advanceOnlineActivity = (
    ledger: PersistedPlayerLedger,
    kind: OnlineActivityDef['kind'] | 'social_chat',
    delta = 1
  ): void => {
    const { dailyKey, weeklyKey } = getActivityPeriodKeys();
    for (const def of ONLINE_ACTIVITIES) {
      if (def.kind !== kind) continue;
      const periodKey = def.cadence === 'daily' ? dailyKey : weeklyKey;
      const key = `${periodKey}:${def.id}`;
      const cur = ledger.activityProgress[key] ?? { progress: 0, claimed: false };
      if (cur.progress < def.target) {
        cur.progress = Math.min(def.target, cur.progress + delta);
        ledger.activityProgress[key] = cur;
      }
    }
  };

  const recordClubActivity = (club: OnlineClub, text: string) => {
    club.activityLog = [
      { id: `clog_${crypto.randomUUID().slice(0, 8)}`, text: sanitizeText(text, 120), at: new Date().toISOString() },
      ...(Array.isArray(club.activityLog) ? club.activityLog : []),
    ].slice(0, 25);
  };

  const advanceClubChallenge = (
    club: OnlineClub | undefined,
    kind: 'club_wins' | 'club_chat' | 'club_events',
    delta = 1
  ) => {
    if (!club) return;
    const { weeklyKey } = getActivityPeriodKeys();
    club.challengeProgress = club.challengeProgress || {};
    for (const def of ONLINE_CLUB_CHALLENGES) {
      if (def.kind !== kind) continue;
      const cur = club.challengeProgress[def.id];
      const nextBase = cur && cur.periodKey === weeklyKey ? cur : { progress: 0, claimed: false, periodKey: weeklyKey };
      if (nextBase.progress < def.target) {
        nextBase.progress = Math.min(def.target, nextBase.progress + delta);
      }
      club.challengeProgress[def.id] = nextBase;
    }
  };

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const allowedOrigins = (process.env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const isOriginAllowed = (origin: string | undefined, hostHeader?: string): boolean => {
    if (!origin) return true;
    if (allowedOrigins.length === 0) return true;
    if (allowedOrigins.includes(origin)) return true;
    if (hostHeader) {
      try {
        const parsedOrigin = new URL(origin);
        if (parsedOrigin.host === hostHeader) return true;
      } catch {
        return false;
      }
    }
    return false;
  };

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const origin = req.headers.origin;
    if (origin) {
      if (!isOriginAllowed(origin, req.headers.host)) {
        if (req.path.startsWith('/api/')) {
          res.status(403).json({ error: 'Origin not allowed' });
          return;
        }
      } else if (allowedOrigins.length > 0) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      }
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const httpRateBuckets = new Map<string, number[]>();
  const checkHttpRate = (ip: string | undefined, maxReq: number, windowMs: number): boolean => {
    const key = ip || 'local';
    const now = Date.now();
    const kept = (httpRateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (kept.length >= maxReq) {
      httpRateBuckets.set(key, kept);
      return false;
    }
    kept.push(now);
    httpRateBuckets.set(key, kept);
    if (httpRateBuckets.size > 500) {
      for (const [k, v] of httpRateBuckets.entries()) {
        if (v.length === 0 || now - v[v.length - 1] >= windowMs) httpRateBuckets.delete(k);
      }
    }
    return true;
  };

  // ── 1. Health, Readiness & Authentic Yu-Gi-Oh! Card Art Cache Proxy ──
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      season: ACTIVE_SEASON.id,
      onlinePlayers: players.size,
      environment: process.env.NODE_ENV || 'development',
      storageBackend: 'json_file',
    });
  });

  app.get('/api/readiness', async (_req, res) => {
    try {
      await fs.access(dataDir, fs.constants.R_OK | fs.constants.W_OK);
      res.json({
        ready: true,
        environment: process.env.NODE_ENV || 'development',
        storageBackend: 'json_file',
        storageWritable: true,
        sessionSecretConfigured: SESSION_SECRET_CONFIGURED,
        allowedOriginConfigured: allowedOrigins.length > 0,
        schemaVersion: persisted.schemaVersion ?? 2,
        activeConnections: players.size,
        persistedPlayers: playerLedgers.size,
        clubs: persisted.clubs.length,
        worldShards: getWorldShardSummaries(),
        memoryRssMb: Math.round((process.memoryUsage().rss / (1024 * 1024)) * 10) / 10,
      });
    } catch {
      res.status(503).json({
        ready: false,
        storageBackend: 'json_file',
        storageWritable: false,
        error: 'Persistence directory unavailable',
      });
    }
  });

  app.get('/api/card-art/by-name/:rawName', async (req, res) => {
    const rawName = decodeURIComponent(req.params.rawName || '').trim();
    const cleanedName = rawName
      .replace(/\s*\(Anime[^)]*\)/gi, '')
      .replace(/\s*\[Anime[^\]]*\]/gi, '')
      .trim();
    if (!cleanedName || cleanedName.length > 100) {
      res.status(400).json({ error: 'Invalid card name' });
      return;
    }
    const mappedQuery = ANIME_NAME_ALIASES[cleanedName.toLowerCase()] ?? cleanedName;
    const slug = mappedQuery.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 72);
    const cacheFile = safeCachePath(`name_${slug}.jpg`);
    try {
      const cached = await fs.readFile(cacheFile);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.send(cached);
      return;
    } catch {
      // Cache miss
    }
    if (negativeNameCache.has(slug)) {
      res.status(404).json({ error: 'No official print artwork found' });
      return;
    }
    try {
      const apiUrl = `https://db.ygoprodeck.com/api/v7/cardinfo.php?name=${encodeURIComponent(mappedQuery)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const infoRes = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (!infoRes.ok) {
        negativeNameCache.add(slug);
        res.status(404).json({ error: 'Artwork lookup unavailable' });
        return;
      }
      const payload = (await infoRes.json()) as { data?: Array<{ id?: number }> };
      const numericId = payload?.data?.[0]?.id;
      if (!numericId || !Number.isFinite(numericId)) {
        negativeNameCache.add(slug);
        res.status(404).json({ error: 'No numeric print ID' });
        return;
      }
      const buf =
        (await fetchImageBuffer(`https://images.ygoprodeck.com/images/cards_cropped/${numericId}.jpg`)) ??
        (await fetchImageBuffer(`https://images.ygoprodeck.com/images/cards/${numericId}.jpg`));
      if (!buf) {
        negativeNameCache.add(slug);
        res.status(404).json({ error: 'Card artwork not found' });
        return;
      }
      await fs.writeFile(cacheFile, buf).catch(() => undefined);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.send(buf);
    } catch {
      res.status(404).json({ error: 'Artwork lookup failed' });
    }
  });

  app.get('/api/card-art/:id', async (req, res) => {
    const rawId = String(req.params.id || '').replace(/\.jpg$/i, '').trim();
    if (!/^\d{3,10}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid numeric card passcode' });
      return;
    }
    const mode = req.query.full === '1' ? 'full' : 'cropped';
    const numericNoPad = String(Number(rawId));
    const cacheFile = safeCachePath(`${mode}_${rawId}.jpg`);
    try {
      const cached = await fs.readFile(cacheFile);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.send(cached);
      return;
    } catch {
      // Cache miss
    }
    const candidates =
      mode === 'full'
        ? [
            `https://images.ygoprodeck.com/images/cards/${numericNoPad}.jpg`,
            `https://images.ygoprodeck.com/images/cards/${rawId}.jpg`,
            `https://images.ygoprodeck.com/images/cards_cropped/${numericNoPad}.jpg`,
          ]
        : [
            `https://images.ygoprodeck.com/images/cards_cropped/${numericNoPad}.jpg`,
            `https://images.ygoprodeck.com/images/cards_cropped/${rawId}.jpg`,
            `https://images.ygoprodeck.com/images/cards/${numericNoPad}.jpg`,
          ];
    let buf: Buffer | null = null;
    for (const url of candidates) {
      buf = await fetchImageBuffer(url);
      if (buf) break;
    }
    if (!buf) {
      const cardMeta =
        CARD_BY_PASSCODE[rawId] ??
        CARD_BY_PASSCODE[rawId.padStart(8, '0')] ??
        CARD_BY_PASSCODE[numericNoPad];
      if (cardMeta?.name) {
        const cleanName = cardMeta.name
          .replace(/\s*\(Anime[^)]*\)/gi, '')
          .replace(/\s*\[Anime[^\]]*\]/gi, '')
          .trim();
        const mappedName = ANIME_NAME_ALIASES[cleanName.toLowerCase()] ?? cleanName;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 5000);
          const infoRes = await fetch(
            `https://db.ygoprodeck.com/api/v7/cardinfo.php?name=${encodeURIComponent(mappedName)}`,
            { signal: controller.signal }
          );
          clearTimeout(timer);
          if (infoRes.ok) {
            const payload = (await infoRes.json()) as { data?: Array<{ id?: number }> };
            const resolvedId = payload?.data?.[0]?.id;
            if (resolvedId && Number.isFinite(resolvedId)) {
              const fallbackUrls =
                mode === 'full'
                  ? [
                      `https://images.ygoprodeck.com/images/cards/${resolvedId}.jpg`,
                      `https://images.ygoprodeck.com/images/cards_cropped/${resolvedId}.jpg`,
                    ]
                  : [
                      `https://images.ygoprodeck.com/images/cards_cropped/${resolvedId}.jpg`,
                      `https://images.ygoprodeck.com/images/cards/${resolvedId}.jpg`,
                    ];
              for (const fbUrl of fallbackUrls) {
                buf = await fetchImageBuffer(fbUrl);
                if (buf) break;
              }
            }
          }
        } catch {
          // ignore
        }
      }
    }
    if (!buf) {
      res.status(404).json({ error: 'Card art unavailable' });
      return;
    }
    await fs.writeFile(cacheFile, buf).catch(() => undefined);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=2592000');
    res.send(buf);
  });

  // ── 2. Shared World State ──
  const socketsByPlayer = new Map<string, WebSocket>();
  const players = new Map<string, OnlinePlayerProfile>();
  const playerDecks = new Map<string, DeckDefinition>();
  const duelRooms = new Map<string, DuelRoom>();
  const spectatorsByRoom = new Map<string, Set<WebSocket>>();
  const onlineTournaments = new Map<string, OnlineTournamentLobby>();
  const tradeRooms = new Map<string, TradeRoom>();
  const partyRooms = new Map<string, PartyRoom>();
  const privateLobbies = new Map<string, PrivateDuelLobby>();
  const matchmakingQueue = new Map<string, MatchmakingEntry>();
  const pendingMatches = new Map<string, PendingMatchProposal>();
  const pendingClubInvites = new Map<string, { clubId: string; fromId: string; fromName: string; ts: number }>();
  // Spatial / Map+Shard interest index: key = `${worldInstanceId}:${mapId}` -> Set<playerId>
  const mapShardIndex = new Map<string, Set<string>>();

  const shardKey = (worldInstanceId: number, mapId: string) => `${worldInstanceId}:${mapId}`;

  const indexPlayerInShard = (p: OnlinePlayerProfile) => {
    const key = shardKey(p.worldInstanceId, p.mapId);
    let set = mapShardIndex.get(key);
    if (!set) {
      set = new Set();
      mapShardIndex.set(key, set);
    }
    set.add(p.playerId);
  };

  const unindexPlayerFromShard = (playerId: string, worldInstanceId: number, mapId: string) => {
    const key = shardKey(worldInstanceId, mapId);
    const set = mapShardIndex.get(key);
    if (!set) return;
    set.delete(playerId);
    if (set.size === 0) mapShardIndex.delete(key);
  };

  // ── Auth Endpoint ──
  app.post('/api/online/auth', (req, res) => {
    if (!checkHttpRate(req.ip, 120, 10_000)) {
      res.status(429).json({ error: 'Too many authentication requests; wait a moment.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const rawId = sanitizeText(body?.characterId, 48) || `duelist_${crypto.randomUUID().slice(0, 12)}`;
    if (!/^[a-zA-Z0-9_-]{3,48}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid characterId format' });
      return;
    }
    const name = sanitizeText(body?.name, 24);
    if (!name) {
      res.status(400).json({ error: 'Character name is required' });
      return;
    }
    const rawSecret = typeof body?.accountSecret === 'string' ? body.accountSecret.trim() : '';
    const presentedSecretHash =
      rawSecret.length >= 16 ? crypto.createHash('sha256').update(rawSecret).digest('hex') : null;
    const storedSecretHash = accountSecretHashes.get(rawId);
    if (storedSecretHash) {
      const a = Buffer.from(storedSecretHash, 'utf8');
      const b = Buffer.from(presentedSecretHash || '', 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ error: 'Character credential mismatch for this Online Duelist ID.' });
        return;
      }
    } else if (presentedSecretHash) {
      accountSecretHashes.set(rawId, presentedSecretHash);
      schedulePersistSecrets();
    }
    const title = sanitizeText(body?.title, 40) || 'Academy Challenger';
    const appearance =
      typeof body?.appearance === 'object' && body.appearance
        ? (body.appearance as Record<string, unknown>)
        : {};
    const equippedBoard =
      typeof body?.equippedBoard === 'object' && body.equippedBoard
        ? (body.equippedBoard as Record<string, unknown>)
        : undefined;
    const activeDeckId = sanitizeText(body?.activeDeckId, 48) || undefined;
    const requestedDorm: DormId =
      body?.dormAffiliation === 'ra' || body?.dormAffiliation === 'obelisk'
        ? body.dormAffiliation
        : 'slifer';

    let ledger = playerLedgers.get(rawId);
    if (!ledger) {
      const safeInitialTitle =
        TITLE_BY_NAME[title] || TITLE_BY_ID[title] ? 'Academy Challenger' : title;
      const seededCol = sanitizeCollection(body?.cardCollection);
      const initialCollection =
        Object.keys(seededCol).length > 0 ? seededCol : seedStarterCollectionServer();
      const initialDp = Math.min(2500, Math.max(600, Math.floor(Number(body?.onlineDp) || 600)));
      ledger = {
        playerId: rawId,
        name,
        title: safeInitialTitle,
        titles: Array.from(new Set(['Academy Challenger', safeInitialTitle])),
        rank: 'Bronze IV',
        division: 'bronze_beginner',
        mmr: 1000,
        rp: 0,
        onlineXp: 0,
        onlineLevel: 1,
        dormAffiliation: requestedDorm,
        wins: 0,
        losses: 0,
        rankedWins: 0,
        rankedLosses: 0,
        casualWins: 0,
        casualLosses: 0,
        tournamentsWon: 0,
        onlineDp: initialDp,
        reputation: 0,
        honor: 100,
        undergroundRep: 0,
        undergroundWins: 0,
        appearance,
        equippedBoard,
        activeDeckId,
        cardCollection: initialCollection,
        friends: [],
        blocked: [],
        privacy: { ...DEFAULT_PRIVACY },
        notificationPrefs: { ...DEFAULT_NOTIFICATIONS },
        seasonId: ACTIVE_SEASON.id,
        seasonPoints: 0,
        seasonChallenges: {},
        achievements: [],
        npcWins: {},
        discoveredSpots: [],
        visitedZonesDaily: {},
        activityProgress: {},
        eventParticipation: {},
        dormClaims: [],
        placementPlayed: 0,
        currentWinStreak: 0,
        bestWinStreak: 0,
        dormContributionPts: 0,
        clubContributionPts: 0,
        unlockedCosmetics: [],
        seasonTierClaims: [],
        npcChallengeClears: [],
        npcDailyClaims: {},
        dormWeeklyClaims: [],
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
        merchantStats: {
          shopTxCount: 0,
          shopDpSpent: 0,
          blackMarketTxCount: 0,
        },
        equippedTitleFx: 'none',
        equippedProfileFrame: 'standard_steel',
        equippedCardSleeve: 'classic_walnut',
        equippedDeckBox: 'academy_standard',
        equippedShowcasePose: 'academy_salute',
        acquiredTitles: {},
        unlockedTitleTracks: [],
        recentOpponents: {},
        processedTxIds: [],
        transactionLog: [],
        matchHistory: [],
        tournamentHistory: [],
        tradeHistory: [],
        lastMapId: 'academy_plaza',
        updatedAt: new Date().toISOString(),
      };
      playerLedgers.set(rawId, ledger);
    } else {
      // Sync canonical appearance, name & board without touching authoritative server progression/inventory/titles
      ledger.name = name;
      if (!ledger.title) ledger.title = 'Academy Challenger';
      if (!ledger.titles.includes('Academy Challenger')) ledger.titles.unshift('Academy Challenger');
      ledger.appearance = appearance;
      if (equippedBoard) ledger.equippedBoard = equippedBoard;
      if (activeDeckId) ledger.activeDeckId = activeDeckId;
      ledger.updatedAt = new Date().toISOString();
    }
    schedulePersistLedgers();

    const token = signSessionToken(ledger.playerId, ledger.name);
    res.json({
      ok: true,
      token,
      profile: ledger,
      season: ACTIVE_SEASON,
    });
  });

  // ── World Shard (100 Players/World) & Map Interest Helpers ──
  const getWorldInstanceOccupancy = (worldId: number): number => {
    let count = 0;
    for (const p of players.values()) {
      if (p.worldInstanceId === worldId) count += 1;
    }
    return count;
  };

  const getInstancePlayers = (mapId: string, worldInstanceId: number): OnlinePlayerProfile[] => {
    const ids = mapShardIndex.get(shardKey(worldInstanceId, mapId));
    if (!ids || ids.size === 0) return [];
    const list: OnlinePlayerProfile[] = [];
    for (const id of ids) {
      const p = players.get(id);
      if (p) list.push(p);
    }
    return list;
  };

  const getWorldInstanceCount = (): number => {
    let maxIdx = 1;
    for (const p of players.values()) {
      if (p.worldInstanceId > maxIdx) {
        maxIdx = p.worldInstanceId;
      }
    }
    return maxIdx;
  };

  const getInstanceCountForMap = (_mapId: string): number => getWorldInstanceCount();

  const assignWorldInstance = (preferredWorldId?: number, friendIds?: string[]): number => {
    if (preferredWorldId && preferredWorldId >= 1 && preferredWorldId <= 25) {
      if (getWorldInstanceOccupancy(preferredWorldId) < MAX_INSTANCE_CAPACITY) {
        return preferredWorldId;
      }
    }
    if (friendIds && friendIds.length > 0) {
      for (const fid of friendIds) {
        const friendOnline = players.get(fid);
        if (
          friendOnline &&
          getWorldInstanceOccupancy(friendOnline.worldInstanceId) < MAX_INSTANCE_CAPACITY
        ) {
          return friendOnline.worldInstanceId;
        }
      }
    }
    for (let idx = 1; idx <= 25; idx++) {
      if (getWorldInstanceOccupancy(idx) < MAX_INSTANCE_CAPACITY) {
        return idx;
      }
    }
    return 1;
  };

  const getWorldShardSummaries = () => {
    const count = Math.max(1, getWorldInstanceCount());
    const summaries: Array<{
      worldId: number;
      playerCount: number;
      capacity: number;
      statusLabel: string;
    }> = [];
    for (let idx = 1; idx <= count; idx++) {
      const pc = getWorldInstanceOccupancy(idx);
      summaries.push({
        worldId: idx,
        playerCount: pc,
        capacity: MAX_INSTANCE_CAPACITY,
        statusLabel: pc >= MAX_INSTANCE_CAPACITY ? 'FULL' : pc >= 70 ? 'BUSY' : 'OPEN',
      });
    }
    return summaries;
  };

  const clampCoordsForMap = (mapId: string, x: number, y: number): { x: number; y: number } => {
    const map = MAPS[mapId as keyof typeof MAPS];
    const maxW = map ? Math.max(8, map.width - 1) : 48;
    const maxH = map ? Math.max(8, map.height - 1) : 48;
    return {
      x: Math.max(0, Math.min(maxW, Number.isFinite(x) ? x : map?.defaultSpawn.x ?? 18)),
      y: Math.max(0, Math.min(maxH, Number.isFinite(y) ? y : map?.defaultSpawn.y ?? 16)),
    };
  };

  const getMatchmakingCounts = () => {
    const counts: Record<MatchmakingQueueMode, number> = {
      '1v1_casual': 0,
      '1v1_ranked': 0,
      tag_coop: 0,
    };
    for (const entry of matchmakingQueue.values()) {
      counts[entry.queueMode] += 1;
    }
    return counts;
  };

  const buildMatchmakingStatus = (playerId: string) => {
    const mine = matchmakingQueue.get(playerId);
    const queues = getMatchmakingCounts();
    if (!mine) return { inQueue: false, queues };
    const matching = Array.from(matchmakingQueue.values())
      .filter((e) => e.queueMode === mine.queueMode)
      .sort((a, b) => a.joinedAt - b.joinedAt);
    const idx = matching.findIndex((e) => e.playerId === playerId);
    return {
      inQueue: true,
      queueMode: mine.queueMode,
      format: mine.format,
      position: idx >= 0 ? idx + 1 : 1,
      queues,
    };
  };

  const findActiveRoomForPlayer = (playerId: string): DuelRoom | undefined => {
    for (const r of duelRooms.values()) {
      if (r.status === 'active' && (r.hostId === playerId || r.guestId === playerId)) {
        return r;
      }
    }
    return undefined;
  };

  const findOpenTradeForPlayer = (playerId: string): TradeRoom | undefined => {
    for (const r of tradeRooms.values()) {
      if (r.status === 'open' && (r.playerA === playerId || r.playerB === playerId)) {
        return r;
      }
    }
    return undefined;
  };

  const getBlackMarketRotationSeed = (): number => Math.floor(Date.now() / (15 * 60 * 1000));

  const sortedLeaderboard = (): PersistedLeaderboardEntry[] =>
    persisted.leaderboard
      .slice()
      .sort(
        (a, b) =>
          (b.rp ?? 0) + b.undergroundRep + b.wins * 40 -
          ((a.rp ?? 0) + a.undergroundRep + a.wins * 40)
      )
      .slice(0, 25);

  const buildCategoryLeaderboard = (category: OnlineLeaderboardCategory) => {
    if (category === 'dorms') {
      return (['slifer', 'ra', 'obelisk'] as OnlineDormId[])
        .map((dormId) => ({
          id: dormId,
          name: ONLINE_DORMS[dormId].name,
          subtitle: `${persisted.dormScores[dormId].wins} wins · ${persisted.dormScores[dormId].events} events`,
          score: persisted.dormScores[dormId].points,
          wins: persisted.dormScores[dormId].wins,
          badge: dormId === 'slifer' ? '🔴' : dormId === 'ra' ? '🟡' : '🔵',
        }))
        .sort((a, b) => b.score - a.score);
    }
    if (category === 'clubs') {
      return persisted.clubs
        .slice()
        .sort((a, b) => b.clubPoints - a.clubPoints || (b.clubXp || 0) - (a.clubXp || 0))
        .slice(0, 25)
        .map((c) => ({
          id: c.id,
          name: `[${c.tag}] ${c.name}`,
          subtitle: `Lv.${c.clubLevel || 1} · ${c.members.length} members · ${c.category}`,
          score: c.clubPoints,
          wins: c.clubXp || 0,
          badge: c.emblem,
        }));
    }
    if (category === 'tournaments') {
      return persisted.leaderboard
        .slice()
        .sort((a, b) => b.tournamentsWon - a.tournamentsWon || (b.rp ?? 0) - (a.rp ?? 0))
        .slice(0, 25);
    }
    if (category === 'streaks') {
      return persisted.leaderboard
        .slice()
        .sort((a, b) => (b.bestWinStreak ?? 0) - (a.bestWinStreak ?? 0) || (b.currentWinStreak ?? 0) - (a.currentWinStreak ?? 0))
        .slice(0, 25);
    }
    if (category === 'events') {
      return persisted.leaderboard
        .slice()
        .sort((a, b) => b.seasonPoints - a.seasonPoints || b.wins - a.wins)
        .slice(0, 25);
    }
    return sortedLeaderboard();
  };

  const buildSeasonStatePayload = (ledger?: PersistedPlayerLedger | null) => {
    const seasonLeaderboard = Array.from(playerLedgers.values())
      .slice()
      .sort((a, b) => b.seasonPoints - a.seasonPoints)
      .slice(0, 15)
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        rank: p.rank,
        seasonPoints: p.seasonPoints,
        wins: p.wins,
      }));
    return {
      season: ACTIVE_SEASON,
      playerSeasonPoints: ledger?.seasonPoints ?? 0,
      playerChallenges: ledger?.seasonChallenges ?? {},
      seasonLeaderboard,
    };
  };

  const summarizeLiveDuels = () => {
    const list: Array<{
      roomId: string;
      hostId: string;
      guestId: string;
      hostName: string;
      guestName: string;
      mode: '1v1' | 'tag';
      lpMode: 4000 | 8000 | 16000;
      venueId: string;
      turnNumber: number;
      spectatorCount: number;
      hostLp: number;
      guestLp: number;
      latestCommentary: string;
    }> = [];
    for (const room of duelRooms.values()) {
      if (room.status !== 'active') continue;
      list.push({
        roomId: room.id,
        hostId: room.hostId,
        guestId: room.guestId,
        hostName: room.hostName,
        guestName: room.guestName,
        mode: room.mode === 'tag' ? 'tag' : '1v1',
        lpMode: room.lpMode,
        venueId: room.venueId,
        turnNumber: room.authState.turn,
        spectatorCount: spectatorsByRoom.get(room.id)?.size ?? 0,
        hostLp: room.authState.player.lp,
        guestLp: room.authState.opponent.lp,
        latestCommentary:
          room.commentary[0] ?? `${room.hostName} vs ${room.guestName} live in ${room.venueId}!`,
      });
    }
    return list;
  };

  const buildWorldDirectory = () =>
    Array.from(players.values()).map((p) => ({
      playerId: p.playerId,
      name: p.name,
      title: p.title,
      rank: p.rank,
      mmr: p.mmr,
      rp: p.rp,
      division: p.division,
      onlineLevel: p.onlineLevel,
      dormAffiliation: p.dormAffiliation,
      wins: p.wins,
      losses: p.losses,
      mapId: p.mapId,
      instanceIndex: p.worldInstanceId,
      worldInstanceId: p.worldInstanceId,
      status: p.status,
      clubId: p.clubId,
      clubName: p.clubName,
      appearance: players.size <= 45 ? p.appearance : undefined,
    }));

  const sendTo = (ws: WebSocket | undefined, payload: unknown): void => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify(payload));
  };

  const broadcastAll = (payload: unknown): void => {
    const raw = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(raw);
      }
    }
  };

  let directoryTimer: NodeJS.Timeout | null = null;
  let lastDirectoryPayload = '';
  const scheduleWorldDirectoryBroadcast = () => {
    if (directoryTimer) return;
    const delayMs = players.size > 60 ? 2500 : players.size > 25 ? 1000 : 250;
    directoryTimer = setTimeout(() => {
      directoryTimer = null;
      const raw = JSON.stringify({
        type: 'world_directory',
        worldPlayers: buildWorldDirectory(),
        worldShards: getWorldShardSummaries(),
      });
      if (raw === lastDirectoryPayload) return;
      lastDirectoryPayload = raw;
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(raw);
        }
      }
    }, delayMs);
  };

  const broadcastInstance = (mapId: string, worldInstanceId: number, payload: unknown, exceptPlayerId?: string): void => {
    const ids = mapShardIndex.get(shardKey(worldInstanceId, mapId));
    if (!ids || ids.size === 0) return;
    const raw = JSON.stringify(payload);
    for (const pid of ids) {
      if (pid === exceptPlayerId) continue;
      const sock = socketsByPlayer.get(pid);
      if (sock && sock.readyState === WebSocket.OPEN) {
        sock.send(raw);
      }
    }
  };

  const broadcastSpectators = (roomId: string, payload: unknown): void => {
    const watchers = spectatorsByRoom.get(roomId);
    if (!watchers || watchers.size === 0) return;
    const raw = JSON.stringify(payload);
    for (const w of watchers) {
      if (w.readyState === WebSocket.OPEN) w.send(raw);
    }
  };

  const getEventWindowKey = (startsAt: string) => Math.floor(Date.parse(startsAt) / 60000);

  const buildWorldEventsPayload = (ledger?: PersistedPlayerLedger | null): OnlineWorldEventInstance[] => {
    const windows = computeWorldEventScheduleWindows(Date.now());
    return windows.map((w) => {
      const stat = persisted.eventStats[w.def.id] ?? { participants: [], cheers: 0 };
      const winKey = `${w.def.id}:${getEventWindowKey(w.startsAt)}`;
      const part = ledger?.eventParticipation[winKey];
      return {
        ...w.def,
        status: w.status,
        startsAt: w.startsAt,
        endsAt: w.endsAt,
        participantCount: stat.participants.length,
        cheerCount: stat.cheers,
        userRegistered: Boolean(part?.registered),
        userClaimed: Boolean(part?.claimed),
      };
    });
  };

  const buildActivitiesPayload = (ledger?: PersistedPlayerLedger | null) => {
    const { dailyKey, weeklyKey } = getActivityPeriodKeys();
    return {
      dailyKey,
      weeklyKey,
      items: ONLINE_ACTIVITIES.map((def) => {
        const key = `${def.cadence === 'daily' ? dailyKey : weeklyKey}:${def.id}`;
        const cur = ledger?.activityProgress[key] ?? { progress: 0, claimed: false };
        return {
          ...def,
          progress: cur.progress,
          claimed: cur.claimed,
        };
      }),
    };
  };

  const buildDormCompetitionPayload = (ledger?: PersistedPlayerLedger | null) => {
    const standings = (['slifer', 'ra', 'obelisk'] as OnlineDormId[]).map((dormId) => ({
      ...ONLINE_DORMS[dormId],
      ...persisted.dormScores[dormId],
    }));
    standings.sort((a, b) => b.points - a.points);
    const { weeklyKey } = getActivityPeriodKeys();
    return {
      standings,
      myDorm: ledger?.dormAffiliation ?? 'slifer',
      claimedMilestones: ledger?.dormClaims ?? [],
      personalContributionPts: ledger?.dormContributionPts ?? 0,
      weeklyObjectives: ONLINE_DORM_OBJECTIVES.map((obj) => ({
        ...obj,
        claimed: Boolean(ledger?.dormWeeklyClaims.includes(`${weeklyKey}:${obj.id}`)),
      })),
    };
  };

  const buildClubsPayload = () => {
    const { weeklyKey } = getActivityPeriodKeys();
    return persisted.clubs.map((c) => {
      const cxp = c.clubXp ?? c.clubPoints ?? 0;
      const lvl = computeClubLevelFromXp(cxp);
      return {
        ...c,
        clubXp: cxp,
        clubLevel: lvl.level,
        memberCount: c.members.length,
        chat: c.chat.slice(-25),
        challenges: ONLINE_CLUB_CHALLENGES.map((def) => {
          const prog = c.challengeProgress?.[def.id];
          const samePeriod = prog?.periodKey === weeklyKey;
          return {
            ...def,
            progress: samePeriod ? prog.progress : 0,
            claimed: samePeriod ? Boolean(prog.claimed) : false,
          };
        }),
        activityLog: (c.activityLog ?? []).slice(0, 15),
      };
    });
  };

  const buildPhase13Bundle = (ledger?: PersistedPlayerLedger | null) => ({
    academicClock: computeServerAcademicState(Date.now()),
    worldShards: getWorldShardSummaries(),
    mapSoftCap: MAP_SOFT_DENSITY_CAP,
    clubs: buildClubsPayload(),
    worldEvents: buildWorldEventsPayload(ledger),
    activities: buildActivitiesPayload(ledger),
    dormCompetition: buildDormCompetitionPayload(ledger),
    explorationSpots: ONLINE_EXPLORATION_SPOTS,
    scavengeCaches: ONLINE_SCAVENGE_CACHES,
    npcRoster: ONLINE_NPC_ROSTER,
    npcChallenges: ONLINE_NPC_CHALLENGES,
  });

  const addAnnouncement = (title: string, body: string, venueId = 'world_summit_hall'): ChampionshipAnnouncement => {
    const ann: ChampionshipAnnouncement = {
      id: `ann_${crypto.randomUUID().slice(0, 8)}`,
      title: sanitizeText(title, 64),
      body: sanitizeText(body, 200),
      venueId: sanitizeText(venueId, 40) || 'world_summit_hall',
      ts: Date.now(),
    };
    persisted.announcements.unshift(ann);
    if (persisted.announcements.length > 20) persisted.announcements.length = 20;
    schedulePersist();
    for (const [pid, sock] of socketsByPlayer.entries()) {
      const ledger = playerLedgers.get(pid);
      if (ledger?.notificationPrefs?.events === false) continue;
      sendTo(sock, { type: 'championship_announcement', announcement: ann });
    }
    return ann;
  };

  const buildTournamentMatches = (
    participants: Array<{ playerId: string; name: string; division: string }>,
    format: OnlineTournamentFormat
  ): { matches: OnlineTournamentMatch[]; standings?: OnlineTournamentStanding[] } => {
    if (format === 'round_robin') {
      const matches: OnlineTournamentMatch[] = [];
      let idx = 1;
      for (let i = 0; i < participants.length; i++) {
        for (let j = i + 1; j < participants.length; j++) {
          matches.push({
            id: `rr_${idx++}`,
            round: 1,
            playerA: participants[i].name,
            playerB: participants[j].name,
            playerAId: participants[i].playerId,
            playerBId: participants[j].playerId,
            status: 'active',
          });
        }
      }
      const standings: OnlineTournamentStanding[] = participants.map((p) => ({
        playerId: p.playerId,
        name: p.name,
        wins: 0,
        losses: 0,
      }));
      return { matches, standings };
    }

    const p = participants;
    if (p.length <= 2) {
      return {
        matches: [
          {
            id: 'finals',
            round: 1,
            playerA: p[0].name,
            playerB: p[1].name,
            playerAId: p[0].playerId,
            playerBId: p[1].playerId,
            status: 'active',
          },
        ],
      };
    }
    if (p.length <= 4) {
      return {
        matches: [
          {
            id: 'sf1',
            round: 1,
            playerA: p[0].name,
            playerB: p[1].name,
            playerAId: p[0].playerId,
            playerBId: p[1].playerId,
            nextMatchId: 'finals',
            nextSlot: 'A',
            status: 'active',
          },
          {
            id: 'sf2',
            round: 1,
            playerA: p[2].name,
            playerB: p[3]?.name ?? 'BYE',
            playerAId: p[2].playerId,
            playerBId: p[3]?.playerId,
            winner: p[3] ? undefined : p[2].name,
            winnerId: p[3] ? undefined : p[2].playerId,
            nextMatchId: 'finals',
            nextSlot: 'B',
            status: p[3] ? 'active' : 'done',
          },
          {
            id: 'finals',
            round: 2,
            playerA: 'TBD',
            playerB: p[3] ? 'TBD' : p[2].name,
            playerBId: p[3] ? undefined : p[2].playerId,
            status: 'pending',
          },
        ],
      };
    }

    // 5 to 8 entrants: Quarterfinals -> Semifinals -> Finals
    const slots: Array<{ playerId: string; name: string } | null> = Array.from({ length: 8 }, (_, idx) =>
      p[idx] ? { playerId: p[idx].playerId, name: p[idx].name } : null
    );
    const qfs: OnlineTournamentMatch[] = [];
    for (let i = 0; i < 4; i++) {
      const a = slots[i * 2]!;
      const b = slots[i * 2 + 1];
      const nextMatchId = i < 2 ? 'sf1' : 'sf2';
      const nextSlot: 'A' | 'B' = i % 2 === 0 ? 'A' : 'B';
      qfs.push({
        id: `qf${i + 1}`,
        round: 1,
        playerA: a.name,
        playerB: b?.name ?? 'BYE',
        playerAId: a.playerId,
        playerBId: b?.playerId,
        winner: b ? undefined : a.name,
        winnerId: b ? undefined : a.playerId,
        nextMatchId,
        nextSlot,
        status: b ? 'active' : 'done',
      });
    }
    const sfs: OnlineTournamentMatch[] = ['sf1', 'sf2'].map((sfId, sfIdx) => {
      const mA = qfs[sfIdx * 2];
      const mB = qfs[sfIdx * 2 + 1];
      const pA = mA.winnerId ? mA.winner : 'TBD';
      const pAId = mA.winnerId;
      const pB = mB.winnerId ? mB.winner : 'TBD';
      const pBId = mB.winnerId;
      return {
        id: sfId,
        round: 2,
        playerA: pA ?? 'TBD',
        playerB: pB ?? 'TBD',
        playerAId: pAId,
        playerBId: pBId,
        nextMatchId: 'finals',
        nextSlot: sfIdx === 0 ? 'A' : 'B',
        status: pAId && pBId ? 'active' : 'pending',
      };
    });
    const finals: OnlineTournamentMatch = {
      id: 'finals',
      round: 3,
      playerA: 'TBD',
      playerB: 'TBD',
      status: 'pending',
    };
    return { matches: [...qfs, ...sfs, finals] };
  };

  const crownTournamentChampion = (lobby: OnlineTournamentLobby, championId: string, championName: string) => {
    lobby.status = 'completed';
    lobby.championName = championName;
    const champLedger = playerLedgers.get(championId);
    if (champLedger) {
      champLedger.tournamentsWon += 1;
      champLedger.seasonPoints += 250;
      champLedger.onlineDp += 500;
      grantOnlineXp(champLedger, 220);
      champLedger.tournamentHistory.unshift({
        id: lobby.id,
        title: lobby.title,
        placement: '1st Place Champion',
        date: new Date().toISOString(),
      });
      upsertLeaderboardFromLedger(champLedger);
      const champOnline = players.get(championId);
      evaluateServerTitlesAndTracks(champLedger, champOnline, socketsByPlayer.get(championId));
      if (champOnline) syncOnlineProfileToPlayer(champLedger, champOnline);
    }
    addAnnouncement(
      `Champion Crowned: ${championName}!`,
      `${championName} conquered the ${lobby.title} live PvP tournament!`,
      lobby.venueId
    );
  };

  const resolveTournamentMatchWinner = (
    lobby: OnlineTournamentLobby,
    tMatch: OnlineTournamentMatch,
    winnerId: string,
    winnerName: string
  ) => {
    if (tMatch.status === 'done') return;
    tMatch.winner = winnerName;
    tMatch.winnerId = winnerId;
    tMatch.status = 'done';

    const winnerLedger = playerLedgers.get(winnerId);
    if (winnerLedger) {
      winnerLedger.onlineTourneyMatchWins = (winnerLedger.onlineTourneyMatchWins ?? 0) + 1;
      evaluateServerTitlesAndTracks(winnerLedger, players.get(winnerId), socketsByPlayer.get(winnerId));
    }

    if (lobby.format === 'round_robin') {
      if (lobby.standings) {
        const wStanding = lobby.standings.find((s) => s.playerId === winnerId);
        if (wStanding) wStanding.wins += 1;
        const loserId = tMatch.playerAId === winnerId ? tMatch.playerBId : tMatch.playerAId;
        const lStanding = loserId ? lobby.standings.find((s) => s.playerId === loserId) : undefined;
        if (lStanding) lStanding.losses += 1;
        lobby.standings.sort((a, b) => b.wins - a.wins || a.losses - b.losses);
      }
      if (lobby.matches.every((m) => m.status === 'done') && lobby.standings && lobby.standings.length > 0) {
        const top = lobby.standings[0];
        crownTournamentChampion(lobby, top.playerId, top.name);
      }
      return;
    }

    if (tMatch.id === 'finals') {
      crownTournamentChampion(lobby, winnerId, winnerName);
      return;
    }

    const nextId = tMatch.nextMatchId || 'finals';
    const nextMatch = lobby.matches.find((m) => m.id === nextId);
    if (nextMatch) {
      const slot =
        tMatch.nextSlot ??
        (tMatch.id === 'sf1' || tMatch.id === 'qf1' || tMatch.id === 'qf3' ? 'A' : 'B');
      if (slot === 'A') {
        nextMatch.playerA = winnerName;
        nextMatch.playerAId = winnerId;
      } else {
        nextMatch.playerB = winnerName;
        nextMatch.playerBId = winnerId;
      }
      if (nextMatch.playerAId && nextMatch.playerBId && nextMatch.playerA !== 'TBD' && nextMatch.playerB !== 'TBD') {
        nextMatch.status = 'active';
      }
    }
  };

  const upsertLeaderboardFromLedger = (ledger: PersistedPlayerLedger): void => {
    const idx = persisted.leaderboard.findIndex((e) => e.playerId === ledger.playerId);
    const entry: PersistedLeaderboardEntry = {
      playerId: ledger.playerId,
      name: ledger.name,
      title: ledger.title,
      rank: ledger.rank,
      mmr: ledger.mmr,
      rp: ledger.rp,
      division: ledger.division,
      tournamentsWon: ledger.tournamentsWon,
      wins: ledger.wins,
      losses: ledger.losses,
      reputation: ledger.reputation,
      undergroundRep: ledger.undergroundRep,
      undergroundWins: ledger.undergroundWins,
      seasonPoints: ledger.seasonPoints,
      currentWinStreak: ledger.currentWinStreak ?? 0,
      bestWinStreak: ledger.bestWinStreak ?? 0,
      clubName: ledger.clubName,
      dormAffiliation: ledger.dormAffiliation,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) persisted.leaderboard[idx] = entry;
    else persisted.leaderboard.push(entry);
    schedulePersist();
  };

  const isBlockedBetween = (idA: string, idB: string): boolean => {
    const a = playerLedgers.get(idA);
    const b = playerLedgers.get(idB);
    return Boolean(a?.blocked.includes(idB) || b?.blocked.includes(idA));
  };

  const sendFriendsSync = (playerId: string): void => {
    const ledger = playerLedgers.get(playerId);
    const sock = socketsByPlayer.get(playerId);
    if (!ledger || !sock) return;
    const friendList = ledger.friends.map((fid) => {
      const online = players.get(fid);
      const fl = playerLedgers.get(fid);
      return {
        playerId: fid,
        name: online?.name ?? fl?.name ?? 'Duelist',
        rank: online?.rank ?? fl?.rank ?? 'Bronze IV',
        online: Boolean(online),
        status: online?.status ?? 'offline',
        mapId: online?.mapId ?? fl?.lastMapId ?? 'academy_plaza',
        instanceIndex: online?.instanceIndex ?? 1,
      };
    });
    sendTo(sock, {
      type: 'friends_sync',
      friends: friendList,
      blocked: ledger.blocked,
    });
  };

  const buildPartyPayload = (party: PartyRoom) => ({
    id: party.id,
    leaderId: party.leaderId,
    members: party.memberIds.map((id) => {
      const p = players.get(id);
      const l = playerLedgers.get(id);
      return {
        playerId: id,
        name: p?.name ?? l?.name ?? 'Duelist',
        rank: p?.rank ?? l?.rank ?? 'Bronze IV',
        mapId: p?.mapId ?? 'academy_plaza',
        instanceIndex: p?.instanceIndex ?? 1,
        status: p?.status ?? 'lobby',
      };
    }),
  });

  const broadcastPartyState = (party: PartyRoom): void => {
    const payload = { type: 'party_state', party: buildPartyPayload(party) };
    for (const memberId of party.memberIds) {
      sendTo(socketsByPlayer.get(memberId), payload);
    }
  };

  const leavePartyForPlayer = (playerId: string): void => {
    const profile = players.get(playerId);
    if (!profile?.partyId) return;
    const party = partyRooms.get(profile.partyId);
    profile.partyId = null;
    sendTo(socketsByPlayer.get(playerId), { type: 'party_state', party: null });
    if (!party) return;
    party.memberIds = party.memberIds.filter((id) => id !== playerId);
    if (party.memberIds.length === 0) {
      partyRooms.delete(party.id);
      return;
    }
    if (party.leaderId === playerId) {
      party.leaderId = party.memberIds[0];
    }
    broadcastPartyState(party);
  };

  const syncOnlineProfileToPlayer = (ledger: PersistedPlayerLedger, p: OnlinePlayerProfile) => {
    p.rank = ledger.rank;
    p.division = ledger.division;
    p.mmr = ledger.mmr;
    p.rp = ledger.rp;
    p.onlineXp = ledger.onlineXp;
    p.onlineLevel = ledger.onlineLevel;
    p.dormAffiliation = ledger.dormAffiliation;
    p.wins = ledger.wins;
    p.losses = ledger.losses;
    p.tournamentsWon = ledger.tournamentsWon;
    p.onlineDp = ledger.onlineDp;
    p.reputation = ledger.reputation;
    p.honor = ledger.honor;
    p.seasonPoints = ledger.seasonPoints;
    p.title = ledger.title;
    p.clubId = ledger.clubId;
    p.clubName = ledger.clubName;
    p.titleFx = ledger.equippedTitleFx ?? 'none';
    p.profileFrame = ledger.equippedProfileFrame ?? 'standard_steel';
    p.cardSleeve = ledger.equippedCardSleeve ?? 'classic_walnut';
    p.deckBox = ledger.equippedDeckBox ?? 'academy_standard';
    p.showcasePose = ledger.equippedShowcasePose ?? 'academy_salute';
  };

  const buildServerTitleSnapshot = (ledger: PersistedPlayerLedger): TitleProgressSnapshot => {
    let uniqueCardsOwned = 0;
    let totalCardCopies = 0;
    let uniqueMonstersOwned = 0;
    let uniqueSpellsOwned = 0;
    let uniqueTrapsOwned = 0;
    let uniqueFusionsOwned = 0;
    for (const [code, rawQty] of Object.entries(ledger.cardCollection || {})) {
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
    const relicCacheSet = new Set(ONLINE_SCAVENGE_CACHES.filter((c) => c.rarity === 'Relic').map((c) => c.id));
    const mythicSpotSet = new Set(ONLINE_EXPLORATION_SPOTS.filter((s) => s.rarity === 'Mythic').map((s) => s.id));
    const onlineCachesFound = ledger.scavengedCaches?.length ?? 0;
    const onlineRelicCachesFound = (ledger.scavengedCaches ?? []).filter((id) => relicCacheSet.has(id)).length;
    const onlineSpotsFound = ledger.discoveredSpots?.length ?? 0;
    const onlineMythicSpotsFound = (ledger.discoveredSpots ?? []).filter((id) => mythicSpotSet.has(id)).length;
    const uniqueOnlineZonesVisited = Math.max(1, ledger.visitedOnlineZones?.length ?? 0);
    const p2pTradesCompleted = ledger.p2pTradesCompleted ?? 0;
    const uniqueTradePartnersCount = ledger.uniqueTradePartners?.length ?? 0;
    const cardsTradedCount = ledger.cardsTradedCount ?? 0;
    const shopTxCount = ledger.merchantStats?.shopTxCount ?? 0;
    const shopDpSpent = ledger.merchantStats?.shopDpSpent ?? 0;
    const blackMarketTxCount = ledger.merchantStats?.blackMarketTxCount ?? 0;
    const merchantTotalTx = shopTxCount + p2pTradesCompleted;
    const pvpWins = ledger.wins ?? 0;
    const rankedWins = ledger.rankedWins ?? 0;
    const casualWins = ledger.casualWins ?? 0;
    const placementComplete = (ledger.placementPlayed ?? 0) >= ONLINE_PLACEMENT_MATCHES ? 1 : 0;
    const rankedRp = ledger.rp ?? 0;
    const bestWinStreak = Math.max(ledger.bestWinStreak ?? 0, ledger.currentWinStreak ?? 0);
    const bo3Wins = ledger.bo3Wins ?? 0;
    const tagWins = ledger.tagWins ?? 0;
    const onlineHonor = ledger.honor ?? 0;
    const onlineTournamentsWon = ledger.tournamentsWon ?? 0;
    const onlineTourneyMatchWins = ledger.onlineTourneyMatchWins ?? 0;
    const cheersGiven = ledger.cheersGiven ?? 0;
    const friendsCount = ledger.friends?.length ?? 0;
    const onlineNpcDefeatedUnique = Object.values(ledger.npcWins || {}).filter((n) => n > 0).length;
    const npcChallengeClears = ledger.npcChallengeClears?.length ?? 0;
    const clubJoined = ledger.clubId ? 1 : 0;
    const clubContribPts = ledger.clubContributionPts ?? 0;
    const clubChallengesClaimed = ledger.clubChallengesClaimedCount ?? 0;
    const emotesUsedCount = ledger.emotesUsedCount ?? 0;
    const partyActionsCount = ledger.partyActionsCount ?? 0;
    const dormPointsTotal = ledger.dormContributionPts ?? 0;
    const dormWeeklyClaims = ledger.dormWeeklyClaims?.length ?? 0;
    const onlineActivitiesClaimed = Object.values(ledger.activityProgress || {}).filter((a) => a.claimed).length;
    const seasonPoints = ledger.seasonPoints ?? 0;
    const worldEventsJoined = ledger.worldEventsJoined ?? 0;
    const seasonChallengesClaimed = Object.values(ledger.seasonChallenges || {}).filter((c) => c.claimed).length;

    return {
      ...EMPTY_TITLE_SNAPSHOT,
      merchantTotalTx,
      shopDpSpent,
      p2pTradesCompleted,
      uniqueTradePartnersCount,
      cardsTradedCount,
      blackMarketTxCount,
      totalCachesFound: onlineCachesFound,
      onlineCachesFound,
      onlineRelicCachesFound,
      onlineSpotsFound,
      onlineMythicSpotsFound,
      uniqueOnlineZonesVisited,
      totalWinsAllModes: pvpWins,
      pvpWins,
      rankedWins,
      casualWins,
      placementComplete,
      rankedRp,
      bestWinStreak,
      bo3Wins,
      tagWins,
      onlineHonor,
      totalTournamentsWon: onlineTournamentsWon,
      onlineTournamentsWon,
      onlineTourneyMatchWins,
      cheersGiven,
      uniqueCardsOwned,
      totalCardCopies,
      uniqueMonstersOwned,
      uniqueSpellsOwned,
      uniqueTrapsOwned,
      uniqueFusionsOwned,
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
      seasonPoints,
      worldEventsJoined,
      seasonChallengesClaimed,
      undergroundRep: ledger.undergroundRep ?? 0,
      kogMilestones: (onlineTournamentsWon >= 1 ? 1 : 0) + (rankedRp >= 2100 ? 1 : 0) + (rankedWins >= 20 ? 1 : 0),
      guildArchitectMilestones: (clubJoined >= 1 && clubContribPts >= 400 ? 1 : 0) + (dormPointsTotal >= 600 ? 1 : 0) + (friendsCount >= 8 ? 1 : 0),
      cosmopolitanTraderMilestones: (merchantTotalTx >= 100 ? 1 : 0) + (shopDpSpent >= 25000 ? 1 : 0) + (uniqueTradePartnersCount >= 10 ? 1 : 0),
      polymathExplorerMilestones: (onlineSpotsFound >= 16 ? 1 : 0) + (onlineCachesFound >= 25 ? 1 : 0),
      midnightExplorerScore:
        (ledger.discoveredSpots?.includes('spot_misty_isle_altar') ? 1 : 0) +
        (ledger.scavengedCaches?.includes('cache_misty_tide_relic') ? 1 : 0),
      blitzTrialClear: npcChallengeClears,
      kaiserRivalrySweep: ['zane', 'kaito', 'chazz', 'crowler'].filter((id) => (ledger.npcWins?.[id] ?? 0) > 0).length,
    };
  };

  const evaluateServerTitlesAndTracks = (
    ledger: PersistedPlayerLedger,
    profile?: OnlinePlayerProfile,
    ws?: WebSocket,
    opts?: { skipDpReward?: boolean }
  ) => {
    const snap = buildServerTitleSnapshot(ledger);
    const nowIso = new Date().toISOString();
    const { acquiredMap, newlyUnlocked } = evaluateUnlockedTitles(
      snap,
      ledger.acquiredTitles ?? {},
      nowIso,
      ['online', 'shared']
    );

    const grantedTitles: typeof newlyUnlocked = [];
    for (const title of newlyUnlocked) {
      const txId = `title:${title.id}`;
      const alreadyGranted = hasProcessedTx(ledger, txId) || Boolean(ledger.acquiredTitles?.[title.id]?.rewardsGranted);
      ledger.acquiredTitles[title.id] = {
        acquiredAt: acquiredMap[title.id]?.acquiredAt || nowIso,
        rewardsGranted: true,
      };
      if (!ledger.titles.includes(title.name)) ledger.titles.push(title.name);
      if (!alreadyGranted) {
        const dpGrant = opts?.skipDpReward ? 0 : title.rewardDp;
        ledger.onlineDp += dpGrant;
        for (const r of title.rewards) {
          if (r.kind === 'cosmetic') {
            if (!ledger.unlockedCosmetics.includes(r.key)) ledger.unlockedCosmetics.push(r.key);
          } else if (r.kind !== 'dp') {
            const k = `${r.kind}:${r.key}`;
            if (!ledger.unlockedCosmetics.includes(k)) ledger.unlockedCosmetics.push(k);
          }
        }
        recordTransaction(ledger, txId, 'title_unlock', dpGrant, 0, `Earned Title: ${title.name}`);
        grantedTitles.push(title);
      }
    }

    const { unlockedTrackIds, newlyUnlockedTracks } = evaluateUnlockedTracks(
      ledger.acquiredTitles,
      ledger.unlockedTitleTracks ?? []
    );
    ledger.unlockedTitleTracks = unlockedTrackIds;
    const grantedTracks: typeof newlyUnlockedTracks = [];
    for (const track of newlyUnlockedTracks) {
      const txId = `track:${track.id}`;
      if (!hasProcessedTx(ledger, txId)) {
        const trackDpGrant = opts?.skipDpReward ? 0 : track.bonusDp;
        ledger.onlineDp += trackDpGrant;
        for (const r of track.bundleRewards) {
          if (r.kind === 'cosmetic') {
            if (!ledger.unlockedCosmetics.includes(r.key)) ledger.unlockedCosmetics.push(r.key);
          } else if (r.kind !== 'dp') {
            const k = `${r.kind}:${r.key}`;
            if (!ledger.unlockedCosmetics.includes(k)) ledger.unlockedCosmetics.push(k);
          }
        }
        recordTransaction(ledger, txId, 'title_track', trackDpGrant, 0, `Completed Track: ${track.name}`);
        grantedTracks.push(track);
      }
    }

    if (grantedTitles.length > 0 || grantedTracks.length > 0) {
      ledger.updatedAt = nowIso;
      if (profile) syncOnlineProfileToPlayer(ledger, profile);
      schedulePersistLedgers();
      if (ws) {
        sendTo(ws, {
          type: 'title_unlocked',
          newlyUnlocked: grantedTitles,
          newlyUnlockedTracks: grantedTracks,
          updatedProfile: ledger,
        });
      }
    }
  };

  const advanceSeasonChallenge = (ledger: PersistedPlayerLedger, challengeId: string, delta = 1) => {
    const def = ACTIVE_SEASON.challenges.find((c) => c.id === challengeId);
    if (!def) return;
    const cur = ledger.seasonChallenges[challengeId] ?? {
      progress: 0,
      target: def.target,
      claimed: false,
    };
    if (cur.progress < def.target) {
      cur.progress = Math.min(def.target, cur.progress + delta);
      ledger.seasonChallenges[challengeId] = cur;
    }
  };

  const buildPublicRoomMeta = (room: DuelRoom) => ({
    id: room.id,
    hostId: room.hostId,
    guestId: room.guestId,
    hostName: room.hostName,
    guestName: room.guestName,
    mode: room.mode,
    rulesetId: room.rulesetId,
    seriesGame: room.series?.gameNumber,
    seriesScore: room.series ? `${room.series.hostWins}-${room.series.guestWins}` : undefined,
    lpMode: room.lpMode,
    venueId: room.venueId,
    status: room.status,
    winnerId: room.winnerId,
    turnNumber: room.authState.turn,
  });

  const emitRoomStates = (room: DuelRoom, summary?: string) => {
    const hostWs = socketsByPlayer.get(room.hostId);
    const guestWs = socketsByPlayer.get(room.guestId);
    if (room.mode === 'tag') {
      sendTo(hostWs, {
        type: 'duel_peer_snapshot',
        roomId: room.id,
        fromId: 'server',
        snapshot: redactDuelStateForViewer(room.authState, 'player', 0),
        logEntry: summary,
      });
      sendTo(guestWs, {
        type: 'duel_peer_snapshot',
        roomId: room.id,
        fromId: 'server',
        snapshot: redactDuelStateForViewer(room.authState, 'player', 1),
        logEntry: summary,
      });
    } else {
      sendTo(hostWs, {
        type: 'duel_peer_snapshot',
        roomId: room.id,
        fromId: 'server',
        snapshot: redactDuelStateForViewer(room.authState, 'player'),
        logEntry: summary,
      });
      sendTo(guestWs, {
        type: 'duel_peer_snapshot',
        roomId: room.id,
        fromId: 'server',
        snapshot: redactDuelStateForViewer(room.authState, 'opponent'),
        logEntry: summary,
      });
    }
    broadcastSpectators(room.id, {
      type: 'spectate_frame',
      roomId: room.id,
      room: buildPublicRoomMeta(room),
      snapshot: redactDuelStateForViewer(room.authState, 'spectator'),
      commentary: room.commentary,
      spectatorCount: spectatorsByRoom.get(room.id)?.size ?? 0,
    });
  };

  const scheduleTagAiStepIfNeeded = (room: DuelRoom) => {
    if (room.status !== 'active' || (room.mode !== 'tag' && room.mode !== 'npc')) return;
    if (room.authState.winner) return;
    if (
      room.authState.activeSide !== 'opponent' ||
      room.authState.pendingChoice ||
      room.authState.responseWindow ||
      room.authState.pendingReplay
    ) {
      return;
    }
    if (room.aiTurnTimer) clearTimeout(room.aiTurnTimer);
    room.aiTurnTimer = setTimeout(() => {
      room.aiTurnTimer = undefined;
      if (room.status !== 'active' || room.authState.winner || room.authState.activeSide !== 'opponent') return;
      const next = runOpponentTurn(room.authState);
      if (next !== room.authState) {
        room.authState = next;
        room.turnNumber = next.turn;
        room.updatedAt = Date.now();
        const line =
          next.log[0] ||
          (room.mode === 'npc' ? `${room.guestName} Turn ${next.turn}` : `Tag Boss Duel Turn ${next.turn}`);
        room.commentary = [line, ...room.commentary].slice(0, 24);
        emitRoomStates(room, line);
        if (next.winner) {
          const winnerId =
            room.mode === 'npc'
              ? next.winner === 'player'
                ? room.hostId
                : room.guestId
              : next.winner === 'player'
                ? 'tag_team'
                : 'tag_boss';
          advanceSeriesOrFinalize(room, winnerId, next.winReason || 'Duel Concluded');
        } else {
          scheduleTagAiStepIfNeeded(room);
        }
      }
    }, 600);
  };

  const advanceSeriesOrFinalize = (room: DuelRoom, gameWinnerId: string, reason?: string) => {
    if (room.series && room.series.bestOf === 3 && room.mode === '1v1') {
      if (gameWinnerId === room.hostId) room.series.hostWins += 1;
      else room.series.guestWins += 1;
      const seriesScoreStr = `${room.series.hostWins}-${room.series.guestWins}`;
      const seriesScoreObj = { hostWins: room.series.hostWins, guestWins: room.series.guestWins };
      if (room.series.hostWins < 2 && room.series.guestWins < 2) {
        const gameCompleted = room.series.gameNumber;
        room.series.gameNumber += 1;
        const gameWinnerName = gameWinnerId === room.hostId ? room.hostName : room.guestName;
        const nextState = createDuel(room.hostName, room.hostDeck, room.guestName, room.guestDeck, {
          startingLp: room.lpMode,
          pvpHumanOpponent: true,
          turnOrderMethod: 'coin',
          turnTimerSec: room.turnTimerSec,
        });
        room.authState = nextState;
        room.coinToss = undefined;
        room.turnNumber = 1;
        room.activeSeat = 'host';
        room.updatedAt = Date.now();
        const line = `${gameWinnerName} took Game ${gameCompleted}! Series ${seriesScoreStr} -> Launching Game ${room.series.gameNumber} of 3!`;
        room.commentary = [line, ...room.commentary].slice(0, 24);

        const hostSnap = redactDuelStateForViewer(room.authState, 'player');
        const guestSnap = redactDuelStateForViewer(room.authState, 'opponent');
        sendTo(socketsByPlayer.get(room.hostId), {
          type: 'series_game_transition',
          roomId: room.id,
          gameCompleted,
          nextGame: room.series.gameNumber,
          gameWinnerId,
          gameWinnerName,
          seriesGame: room.series.gameNumber,
          seriesScore: seriesScoreObj,
          reason: reason || line,
          snapshot: hostSnap,
        });
        sendTo(socketsByPlayer.get(room.guestId), {
          type: 'series_game_transition',
          roomId: room.id,
          gameCompleted,
          nextGame: room.series.gameNumber,
          gameWinnerId,
          gameWinnerName,
          seriesGame: room.series.gameNumber,
          seriesScore: seriesScoreObj,
          reason: reason || line,
          snapshot: guestSnap,
        });
        broadcastSpectators(room.id, {
          type: 'series_game_transition',
          roomId: room.id,
          gameCompleted,
          nextGame: room.series.gameNumber,
          gameWinnerId,
          gameWinnerName,
          seriesGame: room.series.gameNumber,
          seriesScore: seriesScoreObj,
          reason: reason || line,
        });
        emitRoomStates(room, line);
        return;
      }
    }
    finalizeDuelRoom(room, gameWinnerId, reason);
  };

  const finalizeDuelRoom = (room: DuelRoom, winnerId: string, reason?: string) => {
    if (room.status === 'finished') return;
    if (room.disconnectGraceTimers) {
      Object.values(room.disconnectGraceTimers).forEach((t) => t && clearTimeout(t));
      room.disconnectGraceTimers = undefined;
    }
    if (room.aiTurnTimer) {
      clearTimeout(room.aiTurnTimer);
      room.aiTurnTimer = undefined;
    }
    room.status = 'finished';
    room.winnerId = winnerId;

    const host = players.get(room.hostId);
    const guest = room.mode === 'npc' ? undefined : players.get(room.guestId);
    const hostLedger = playerLedgers.get(room.hostId);
    const guestLedger = room.mode === 'npc' ? undefined : playerLedgers.get(room.guestId);
    const isTagTeamWin = room.mode === 'tag' && winnerId === 'tag_team';
    const winnerName =
      room.mode === 'tag'
        ? isTagTeamWin
          ? `${room.hostName} & ${room.guestName}`
          : 'Cyber & Armed Tag Boss Duo'
        : winnerId === room.hostId
          ? room.hostName
          : room.guestName;

    // Dedicated authoritative resolution for Online NPC Duelist PvE matches
    if (room.mode === 'npc') {
      const hostWonNpc = winnerId === room.hostId;
      const roster = room.npcId ? ONLINE_NPC_ROSTER.find((n) => n.npcId === room.npcId) : undefined;
      let dailyNpcBonusDp = 0;
      let challengeCleared: {
        id: string;
        title: string;
        rewardDp: number;
        rewardTitle?: string;
        rewardCosmetic?: string;
      } | null = null;
      if (host) host.status = 'lobby';
      if (hostLedger) {
        const baseDp = roster?.rewardDp ?? 160;
        const baseXp = roster?.rewardXp ?? 85;
        let dpDelta = hostWonNpc ? baseDp : Math.max(45, Math.round(baseDp * 0.25));
        let xpDelta = hostWonNpc ? baseXp : Math.max(25, Math.round(baseXp * 0.28));
        const dormPts = hostWonNpc ? 15 : 3;
        const { dailyKey } = getActivityPeriodKeys();

        if (hostWonNpc && room.npcId) {
          hostLedger.npcWins[room.npcId] = (hostLedger.npcWins[room.npcId] ?? 0) + 1;
          advanceOnlineActivity(hostLedger, 'win_npc', 1);
          if (hostLedger.npcDailyClaims[room.npcId] !== dailyKey) {
            hostLedger.npcDailyClaims[room.npcId] = dailyKey;
            dailyNpcBonusDp = roster?.dailyBonusDp ?? 50;
            dpDelta += dailyNpcBonusDp;
          }
          const matchingChallenge =
            (room.challengeId
              ? ONLINE_NPC_CHALLENGES.find((c) => c.id === room.challengeId)
              : ONLINE_NPC_CHALLENGES.find((c) => c.npcId === room.npcId && !hostLedger.npcChallengeClears.includes(c.id))) ??
            null;
          if (matchingChallenge && !hostLedger.npcChallengeClears.includes(matchingChallenge.id)) {
            const turnsOk = !matchingChallenge.maxTurns || room.authState.turn <= matchingChallenge.maxTurns;
            const lpOk = !matchingChallenge.minRemainingLp || room.authState.player.lp >= matchingChallenge.minRemainingLp;
            const lpModeOk = !matchingChallenge.lpMode || room.lpMode === matchingChallenge.lpMode;
            const formatOk = !matchingChallenge.format || room.format === matchingChallenge.format;
            if (turnsOk && lpOk && lpModeOk && formatOk) {
              hostLedger.npcChallengeClears.push(matchingChallenge.id);
              dpDelta += matchingChallenge.rewardDp;
              xpDelta += matchingChallenge.rewardXp;
              if (matchingChallenge.rewardTitle && !hostLedger.titles.includes(matchingChallenge.rewardTitle)) {
                hostLedger.titles.push(matchingChallenge.rewardTitle);
              }
              if (
                matchingChallenge.rewardCosmetic &&
                !hostLedger.unlockedCosmetics.includes(matchingChallenge.rewardCosmetic)
              ) {
                hostLedger.unlockedCosmetics.push(matchingChallenge.rewardCosmetic);
              }
              challengeCleared = {
                id: matchingChallenge.id,
                title: matchingChallenge.title,
                rewardDp: matchingChallenge.rewardDp,
                rewardTitle: matchingChallenge.rewardTitle,
                rewardCosmetic: matchingChallenge.rewardCosmetic,
              };
            }
          }
        }

        hostLedger.onlineDp += dpDelta;
        hostLedger.reputation += hostWonNpc ? 8 : 2;
        hostLedger.dormContributionPts = (hostLedger.dormContributionPts || 0) + dormPts;
        grantOnlineXp(hostLedger, xpDelta);
        const dormId = toOnlineDormId(hostLedger.dormAffiliation);
        persisted.dormScores[dormId].points += dormPts;
        if (hostWonNpc) persisted.dormScores[dormId].wins += 1;
        recordTransaction(
          hostLedger,
          `duel:${room.id}`,
          'npc_duel',
          dpDelta,
          xpDelta,
          `${hostWonNpc ? 'Defeated' : 'Dueled'} ${room.guestName} Online${challengeCleared ? ` · Contract: ${challengeCleared.title}` : ''}`
        );
        hostLedger.updatedAt = new Date().toISOString();
        evaluateServerTitlesAndTracks(hostLedger, host, socketsByPlayer.get(room.hostId));
        if (host) syncOnlineProfileToPlayer(hostLedger, host);
        schedulePersistLedgers();
        schedulePersist();
      }
      if (host) {
        broadcastInstance(host.mapId, host.worldInstanceId, { type: 'player_updated', player: host });
      }
      broadcastSpectators(room.id, {
        type: 'spectate_ended',
        roomId: room.id,
        winnerId,
        winnerName,
      });
      spectatorsByRoom.delete(room.id);
      broadcastAll({ type: 'live_duels_list', duels: summarizeLiveDuels() });
      sendTo(socketsByPlayer.get(room.hostId), {
        type: 'duel_ended',
        roomId: room.id,
        mode: room.mode,
        rulesetId: room.rulesetId,
        winnerId,
        winnerName,
        reason: reason || room.authState.winReason || 'NPC Duel Concluded',
        dailyNpcBonusDp,
        challengeCleared,
        updatedProfile: hostLedger ?? null,
        season: buildSeasonStatePayload(hostLedger),
        activities: buildActivitiesPayload(hostLedger),
        dormCompetition: buildDormCompetitionPayload(hostLedger),
      });
      return;
    }

    // Elo K=32 calculation + Win-Trade Guard + Placement Calibration + Series Scaling
    const hostWon = room.mode === 'tag' ? isTagTeamWin : winnerId === room.hostId;
    const guestWon = room.mode === 'tag' ? isTagTeamWin : winnerId === room.guestId;
    const hostMmr = hostLedger?.mmr ?? 1000;
    const guestMmr = guestLedger?.mmr ?? 1000;
    const expectedHost = 1 / (1 + Math.pow(10, (guestMmr - hostMmr) / 400));
    const seriesMult = room.series?.bestOf === 3 ? 1.35 : 1;
    const hostEloDelta =
      room.mode === 'tag'
        ? hostWon
          ? 24
          : -10
        : Math.round(32 * seriesMult * ((hostWon ? 1 : 0) - expectedHost));
    const guestEloDelta = room.mode === 'tag' ? (guestWon ? 24 : -10) : -hostEloDelta;
    const seriesScore = room.series ? `${room.series.hostWins}-${room.series.guestWins}` : undefined;
    const seriesScoreObj = room.series
      ? { hostWins: room.series.hostWins, guestWins: room.series.guestWins }
      : undefined;

    const applyResultToLedger = (
      ledger: PersistedPlayerLedger | undefined,
      profile: OnlinePlayerProfile | undefined,
      won: boolean,
      oppId: string,
      oppName: string,
      mmrDelta: number
    ): number => {
      if (profile) profile.status = 'lobby';
      if (!ledger) return 0;
      const isRanked = room.matchKind === 'ranked' || room.matchKind === 'tournament';

      // Anti-win-trade dampening if >= 3 matches vs same opponent within 10 minutes
      const nowMs = Date.now();
      const recentList = (ledger.recentOpponents?.[oppId] ?? []).filter((ts) => nowMs - ts < 600_000);
      recentList.push(nowMs);
      ledger.recentOpponents = { ...(ledger.recentOpponents || {}), [oppId]: recentList.slice(-10) };
      const antiAbuseScale = room.mode !== 'tag' && recentList.length > 3 ? 0.25 : 1;

      const scaledMmrDelta = Math.round(mmrDelta * antiAbuseScale);
      const baseRp = won ? (isRanked ? 48 : 30) : isRanked ? -14 : 0;
      let rpDelta = Math.round(baseRp * seriesMult * (won ? antiAbuseScale : 1));
      let placementCompletedBonus = 0;

      if (isRanked && (ledger.placementPlayed ?? 0) < ONLINE_PLACEMENT_MATCHES) {
        ledger.placementPlayed = (ledger.placementPlayed ?? 0) + 1;
        if (ledger.placementPlayed === ONLINE_PLACEMENT_MATCHES) {
          placementCompletedBonus = 110;
          rpDelta += placementCompletedBonus;
        }
      }

      if (won) {
        ledger.currentWinStreak = (ledger.currentWinStreak ?? 0) + 1;
        ledger.bestWinStreak = Math.max(ledger.bestWinStreak ?? 0, ledger.currentWinStreak);
      } else {
        ledger.currentWinStreak = 0;
      }

      const dpDelta = Math.round((won ? (room.mode === 'tag' ? 300 : isRanked ? 280 : 200) : 70) * (room.series?.bestOf === 3 ? 1.25 : 1));
      const repDelta = won ? (isRanked ? 22 : 12) : 2;
      const seasonDelta = Math.round((won ? (isRanked ? 90 : 50) : 15) * (room.series?.bestOf === 3 ? 1.25 : 1));
      const xpDelta = Math.round((won ? (isRanked ? 120 : 85) : 30) * (room.series?.bestOf === 3 ? 1.25 : 1));
      const dormPts = won ? (isRanked ? 35 : 20) : 5;
      const clubPts = won ? 25 : 8;

      ledger.mmr = Math.max(400, ledger.mmr + scaledMmrDelta);
      ledger.rp = Math.max(0, ledger.rp + rpDelta);
      const { rank, division } = computeRankFromRp(ledger.rp);
      ledger.rank = rank;
      ledger.division = division;
      grantOnlineXp(ledger, xpDelta);
      advanceOnlineActivity(ledger, 'play_pvp', 1);
      if (won) {
        ledger.wins += 1;
        if (isRanked) ledger.rankedWins += 1;
        else ledger.casualWins += 1;
        if (room.series?.bestOf === 3) ledger.bo3Wins = (ledger.bo3Wins ?? 0) + 1;
        if (room.mode === 'tag') ledger.tagWins = (ledger.tagWins ?? 0) + 1;
        advanceSeasonChallenge(ledger, 'win_3_duels', 1);
        advanceOnlineActivity(ledger, 'win_pvp', 1);
        if (room.matchKind === 'ranked') advanceSeasonChallenge(ledger, 'win_1_ranked', 1);
        if (room.matchKind === 'tournament') {
          advanceSeasonChallenge(ledger, 'win_1_tournament', 1);
          advanceOnlineActivity(ledger, 'tournament_match', 1);
        }
      } else {
        ledger.losses += 1;
        if (isRanked) ledger.rankedLosses += 1;
        else ledger.casualLosses += 1;
      }
      ledger.onlineDp += dpDelta;
      ledger.reputation += repDelta;
      ledger.seasonPoints += seasonDelta;
      ledger.dormContributionPts = (ledger.dormContributionPts ?? 0) + dormPts;
      ledger.clubContributionPts = (ledger.clubContributionPts ?? 0) + clubPts;

      const dormId = toOnlineDormId(ledger.dormAffiliation);
      persisted.dormScores[dormId].points += dormPts;
      if (won) persisted.dormScores[dormId].wins += 1;

      if (ledger.clubId) {
        const club = persisted.clubs.find((c) => c.id === ledger.clubId);
        if (club) {
          club.clubPoints += clubPts;
          club.clubXp = (club.clubXp ?? 0) + (won ? 45 : 15);
          club.clubLevel = computeClubLevelFromXp(club.clubXp).level;
          if (won) {
            advanceClubChallenge(club, 'club_wins', 1);
            recordClubActivity(club, `${ledger.name} earned a Club victory (+${clubPts} pts).`);
          }
        }
      }

      recordTransaction(
        ledger,
        `duel:${room.id}:${ledger.playerId}`,
        `pvp_${room.matchKind}`,
        dpDelta,
        xpDelta,
        `${won ? 'Won' : 'Completed'} ${room.matchKind} duel vs ${oppName}${seriesScore ? ` (${seriesScore})` : ''}`
      );

      ledger.matchHistory.unshift({
        id: room.id,
        opponentId: oppId,
        opponentName: oppName,
        mode: room.rulesetId && room.matchKind === 'casual' ? 'ruleset' : room.matchKind === 'npc' ? 'casual' : room.matchKind,
        rulesetId: room.rulesetId,
        seriesScore,
        result: won ? 'win' : 'loss',
        mmrDelta: scaledMmrDelta,
        rpDelta,
        dpDelta,
        turns: room.authState.turn,
        date: new Date().toISOString(),
      });
      if (ledger.matchHistory.length > 30) ledger.matchHistory.length = 30;
      ledger.updatedAt = new Date().toISOString();

      evaluateServerTitlesAndTracks(ledger, profile, socketsByPlayer.get(ledger.playerId));
      if (profile) syncOnlineProfileToPlayer(ledger, profile);
      upsertLeaderboardFromLedger(ledger);
      return placementCompletedBonus;
    };

    const hostPlacementBonus = applyResultToLedger(hostLedger, host, hostWon, room.guestId, room.guestName, hostEloDelta);
    const guestPlacementBonus = applyResultToLedger(guestLedger, guest, guestWon, room.hostId, room.hostName, guestEloDelta);

    // Advance Tournament Bracket automatically from real authoritative outcome
    if (room.tournamentRef) {
      const lobby = onlineTournaments.get(room.tournamentRef.tournamentId);
      const tMatch = lobby?.matches.find((m) => m.id === room.tournamentRef?.matchId);
      if (lobby && tMatch && tMatch.status === 'active') {
        const bracketWinnerName = winnerId === room.hostId ? room.hostName : room.guestName;
        resolveTournamentMatchWinner(lobby, tMatch, winnerId, bracketWinnerName);
        broadcastAll({
          type: 'online_tournaments_list',
          tournaments: Array.from(onlineTournaments.values()),
        });
      }
    }

    schedulePersistLedgers();
    schedulePersist();

    if (host) broadcastInstance(host.mapId, host.worldInstanceId, { type: 'player_updated', player: host });
    if (guest) broadcastInstance(guest.mapId, guest.worldInstanceId, { type: 'player_updated', player: guest });
    broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
    broadcastSpectators(room.id, {
      type: 'spectate_ended',
      roomId: room.id,
      winnerId,
      winnerName,
    });
    spectatorsByRoom.delete(room.id);
    broadcastAll({ type: 'live_duels_list', duels: summarizeLiveDuels() });
    addAnnouncement(
      room.mode === 'tag' ? `Tag Duel Result: ${winnerName}!` : `PvP Result: ${winnerName} Wins!`,
      `${room.hostName} vs ${room.guestName} concluded in ${room.authState.turn} turns (${room.lpMode} LP${seriesScore ? ` · Series ${seriesScore}` : ''}).`,
      room.venueId
    );

    sendTo(socketsByPlayer.get(room.hostId), {
      type: 'duel_ended',
      roomId: room.id,
      mode: room.mode,
      rulesetId: room.rulesetId,
      seriesScore: seriesScoreObj,
      placementCompletedBonus: hostPlacementBonus,
      winnerId,
      winnerName,
      reason: reason || room.authState.winReason || 'Duel Concluded',
      updatedProfile: hostLedger ?? null,
      season: buildSeasonStatePayload(hostLedger),
      activities: buildActivitiesPayload(hostLedger),
      dormCompetition: buildDormCompetitionPayload(hostLedger),
    });
    sendTo(socketsByPlayer.get(room.guestId), {
      type: 'duel_ended',
      roomId: room.id,
      mode: room.mode,
      rulesetId: room.rulesetId,
      seriesScore: seriesScoreObj,
      placementCompletedBonus: guestPlacementBonus,
      winnerId,
      winnerName,
      reason: reason || room.authState.winReason || 'Duel Concluded',
      updatedProfile: guestLedger ?? null,
      season: buildSeasonStatePayload(guestLedger),
      activities: buildActivitiesPayload(guestLedger),
      dormCompetition: buildDormCompetitionPayload(guestLedger),
    });
  };

  const launchAuthoritativeDuelRoom = (params: {
    roomId?: string;
    host: OnlinePlayerProfile;
    guest: OnlinePlayerProfile;
    hostDeck: DeckDefinition;
    guestDeck: DeckDefinition;
    mode: '1v1' | 'tag' | 'npc';
    matchKind: 'casual' | 'ranked' | 'private' | 'tag' | 'tournament' | 'npc';
    rulesetId?: OnlineRulesetId;
    bestOf?: 1 | 3;
    challengeId?: string;
    npcAiDifficulty?: 'rookie' | 'rival' | 'boss';
    lpMode: 4000 | 8000 | 16000;
    format: DeckFormat;
    venueId?: string;
    npcId?: string;
    tournamentRef?: { tournamentId: string; matchId: string };
  }): DuelRoom => {
    const {
      roomId,
      host,
      guest,
      hostDeck,
      guestDeck,
      mode,
      matchKind,
      rulesetId,
      bestOf,
      challengeId,
      npcAiDifficulty,
      lpMode,
      format,
      venueId = 'world_summit_hall',
      npcId,
      tournamentRef,
    } = params;

    const turnTimerSec = format === 'competitive' ? 90 : 120;
    const tagOpponentDeck = STARTER_DECKS[1] ?? hostDeck;
    const authState =
      mode === 'tag'
        ? createDuel(host.name, hostDeck, 'Cyber & Armed Tag Duo', tagOpponentDeck, {
            startingLp: 16000,
            aiDifficulty: 'boss',
            pvpHumanOpponent: true,
            turnOrderMethod: 'coin',
            turnTimerSec,
            tagDuel: {
              enabled: true,
              sharedLpPool: 16000,
              partnerNames: [host.name, guest.name],
              activePartnerIdx: 0,
              partnerDeck: guestDeck,
            },
          })
        : mode === 'npc'
          ? createDuel(host.name, hostDeck, guest.name, guestDeck, {
              startingLp: lpMode,
              aiDifficulty: npcAiDifficulty ?? 'rival',
              pvpHumanOpponent: false,
              turnOrderMethod: 'coin',
              turnTimerSec,
            })
          : createDuel(host.name, hostDeck, guest.name, guestDeck, {
              startingLp: lpMode,
              pvpHumanOpponent: true,
              turnOrderMethod: 'coin',
              turnTimerSec,
            });

    const isBo3 = mode === '1v1' && (bestOf === 3 || rulesetId === 'best_of_three');
    const room: DuelRoom = {
      id: roomId || `duel_${crypto.randomUUID().slice(0, 8)}`,
      hostId: host.playerId,
      guestId: guest.playerId,
      hostName: host.name,
      guestName: guest.name,
      mode,
      matchKind,
      rulesetId,
      challengeId,
      series: isBo3 ? { bestOf: 3, gameNumber: 1, hostWins: 0, guestWins: 0 } : undefined,
      lpMode,
      format,
      turnTimerSec,
      venueId,
      npcId,
      status: 'active',
      turnNumber: 1,
      activeSeat: 'host',
      hostDeck,
      guestDeck,
      authState,
      commentary: [
        mode === 'tag'
          ? `Live Tag Duel: ${host.name} & ${guest.name} vs Tag Boss Duo (16,000 Shared LP)!`
          : mode === 'npc'
            ? `Online Academy Match: ${host.name} vs ${guest.name} (${lpMode} LP)!`
            : `Live PvP Duel: ${host.name} vs ${guest.name} (${lpMode} LP · ${format.toUpperCase()}${isBo3 ? ' · Bo3' : ''})!`,
      ],
      cheers: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tournamentRef,
    };

    duelRooms.set(room.id, room);
    host.status = 'dueling';
    if (mode !== 'npc') {
      guest.status = 'dueling';
    }
    matchmakingQueue.delete(host.playerId);
    matchmakingQueue.delete(guest.playerId);

    broadcastInstance(host.mapId, host.worldInstanceId, { type: 'player_updated', player: host });
    if (mode !== 'npc') {
      broadcastInstance(guest.mapId, guest.worldInstanceId, { type: 'player_updated', player: guest });
    }
    broadcastAll({ type: 'live_duels_list', duels: summarizeLiveDuels() });

    const hostSnap = redactDuelStateForViewer(authState, 'player', mode === 'tag' ? 0 : undefined);
    sendTo(socketsByPlayer.get(host.playerId), {
      type: 'duel_started',
      roomId: room.id,
      seat: 'host',
      mode: room.mode,
      matchKind: room.matchKind,
      rulesetId: room.rulesetId,
      seriesGame: room.series?.gameNumber,
      seriesScore: room.series ? { hostWins: room.series.hostWins, guestWins: room.series.guestWins } : undefined,
      lpMode: room.lpMode,
      format: room.format,
      turnTimerSec: room.turnTimerSec,
      opponent: guest,
      opponentDeck: guestDeck,
      snapshot: hostSnap,
    });
    if (mode !== 'npc') {
      const guestSnap = redactDuelStateForViewer(
        authState,
        mode === 'tag' ? 'player' : 'opponent',
        mode === 'tag' ? 1 : undefined
      );
      sendTo(socketsByPlayer.get(guest.playerId), {
        type: 'duel_started',
        roomId: room.id,
        seat: 'guest',
        mode: room.mode,
        matchKind: room.matchKind,
        rulesetId: room.rulesetId,
        seriesGame: room.series?.gameNumber,
        seriesScore: room.series ? { hostWins: room.series.hostWins, guestWins: room.series.guestWins } : undefined,
        lpMode: room.lpMode,
        format: room.format,
        turnTimerSec: room.turnTimerSec,
        opponent: host,
        opponentDeck: hostDeck,
        snapshot: guestSnap,
      });
    }

    return room;
  };

  // ── 3. Authenticated & Online REST Endpoints ──
  app.get('/api/online/status', (_req, res) => {
    const liveDuels = summarizeLiveDuels();
    res.json({
      onlineCount: players.size,
      activeDuels: liveDuels.length,
      activeDuelList: liveDuels,
      tournaments: Array.from(onlineTournaments.values()),
      announcements: persisted.announcements.slice(0, 10),
      leaderboard: sortedLeaderboard(),
      blackMarketSeed: getBlackMarketRotationSeed(),
      season: buildSeasonStatePayload(null),
      academicClock: computeServerAcademicState(Date.now()),
      worldShards: getWorldShardSummaries(),
      clubs: buildClubsPayload(),
      worldEvents: buildWorldEventsPayload(null),
      dormCompetition: buildDormCompetitionPayload(null),
      serverTime: new Date().toISOString(),
    });
  });

  app.get('/api/online/leaderboard', (req, res) => {
    const rawCat = sanitizeText(req.query.category, 24) as OnlineLeaderboardCategory;
    const validCats: OnlineLeaderboardCategory[] = ['ranked', 'tournaments', 'streaks', 'dorms', 'clubs', 'events'];
    const category: OnlineLeaderboardCategory = validCats.includes(rawCat) ? rawCat : 'ranked';
    res.json({
      category,
      entries: buildCategoryLeaderboard(category),
      leaderboard: sortedLeaderboard(),
      activeDuels: summarizeLiveDuels(),
      tournaments: Array.from(onlineTournaments.values()),
      announcements: persisted.announcements.slice(0, 12),
      season: buildSeasonStatePayload(null),
      serverTime: new Date().toISOString(),
    });
  });

  app.post('/api/deck/validate', (req, res) => {
    const body = req.body as { deck?: { mainDeck?: unknown; extraDeck?: unknown }; format?: unknown };
    const format: DeckFormat = body?.format === 'competitive' ? 'competitive' : 'casual';
    const rawDeck = body?.deck;
    if (!rawDeck || !Array.isArray(rawDeck.mainDeck)) {
      res.status(400).json({ error: 'Missing deck.mainDeck array' });
      return;
    }
    const mainDeck = rawDeck.mainDeck.filter((p): p is string => typeof p === 'string');
    const extraDeck = Array.isArray(rawDeck.extraDeck)
      ? rawDeck.extraDeck.filter((p): p is string => typeof p === 'string')
      : [];
    res.json(validateDeckDefinition({ mainDeck, extraDeck }, format));
  });

  app.get('/api/economy/packs', (_req, res) => {
    res.json({
      packs: BOOSTER_PACKS,
      singles: FEATURED_SINGLES.map((s) => ({
        ...s,
        name: CARD_BY_PASSCODE[s.passcode]?.name ?? s.passcode,
      })),
    });
  });

  app.post('/api/economy/open-pack', (req, res) => {
    if (!checkHttpRate(req.ip, 60, 10_000)) {
      res.status(429).json({ error: 'Too many pack requests; slow down a moment.' });
      return;
    }
    const body = req.body as { packId?: unknown; currentDp?: unknown };
    const packId = sanitizeText(body?.packId, 48);
    const pack = BOOSTER_PACKS.find((p) => p.id === packId);
    if (!pack) {
      res.status(404).json({ error: 'Booster pack not found' });
      return;
    }

    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const authUser = bearer ? verifySessionToken(bearer) : null;
    if (bearer && !authUser) {
      res.status(401).json({ error: 'Invalid or expired session token' });
      return;
    }

    const ledger = authUser ? playerLedgers.get(authUser.playerId) : undefined;
    const availableDp = ledger
      ? ledger.onlineDp
      : Math.max(0, Math.floor(Number(body?.currentDp) || 0));

    if (availableDp < pack.cost) {
      res.status(400).json({ error: `Need ${pack.cost} DP for ${pack.name}` });
      return;
    }
    const pulledPasscodes: string[] = [];
    for (let i = 0; i < 3; i++) {
      const idx = crypto.randomInt(0, pack.poolPasscodes.length);
      pulledPasscodes.push(pack.poolPasscodes[idx]);
    }

    let remainingDp = availableDp - pack.cost;
    if (ledger) {
      ledger.onlineDp = remainingDp;
      ledger.merchantStats = {
        shopTxCount: (ledger.merchantStats?.shopTxCount ?? 0) + 1,
        shopDpSpent: (ledger.merchantStats?.shopDpSpent ?? 0) + pack.cost,
        blackMarketTxCount: ledger.merchantStats?.blackMarketTxCount ?? 0,
      };
      for (const code of pulledPasscodes) {
        if (CARD_BY_PASSCODE[code]) {
          ledger.cardCollection[code] = Math.min(99, (ledger.cardCollection[code] ?? 0) + 1);
        }
      }
      recordTransaction(ledger, `pack:${pack.id}:${Date.now()}`, 'pack_buy', -pack.cost, 0, `Opened ${pack.name}`);
      ledger.updatedAt = new Date().toISOString();
      const online = players.get(ledger.playerId);
      evaluateServerTitlesAndTracks(ledger, online, socketsByPlayer.get(ledger.playerId));
      if (online) {
        online.onlineDp = ledger.onlineDp;
        broadcastInstance(online.mapId, online.worldInstanceId, { type: 'player_updated', player: online });
      }
      schedulePersistLedgers();
    }

    res.json({
      ok: true,
      packId: pack.id,
      packName: pack.name,
      dpCost: pack.cost,
      remainingDp,
      pulledPasscodes,
      updatedCollection: ledger?.cardCollection,
    });
  });

  app.get('/api/matchmaking/status', (_req, res) => {
    res.json({
      queues: getMatchmakingCounts(),
      activeDuels: summarizeLiveDuels().length,
      liveDuels: summarizeLiveDuels(),
      serverTime: new Date().toISOString(),
    });
  });

  // ── 4. WebSocket Server ──
  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 64 * 1024,
    verifyClient: (info, done) => {
      if (allowedOrigins.length > 0 && info.origin && !isOriginAllowed(info.origin, info.req.headers.host)) {
        done(false, 403, 'Origin not allowed');
        return;
      }
      done(true);
    },
  });
  const wsAliveMap = new WeakMap<WebSocket, boolean>();

  // Protocol-level WebSocket heartbeat every 25s + Academic Clock sync every 60s
  const heartbeatTimer = setInterval(() => {
    for (const client of wss.clients) {
      if (wsAliveMap.get(client) === false) {
        client.terminate();
        continue;
      }
      wsAliveMap.set(client, false);
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25_000);

  const academicClockTimer = setInterval(() => {
    if (players.size === 0) return;
    broadcastAll({
      type: 'academic_clock_sync',
      academicClock: computeServerAcademicState(Date.now()),
    });
  }, 60_000);

  // Anti-ghost stale connection sweep every 30s
  const staleSweepTimer = setInterval(() => {
    const cutoff = Date.now() - 120_000;
    let removedAny = false;
    for (const [playerId, profile] of players.entries()) {
      const sock = socketsByPlayer.get(playerId);
      if (!sock || sock.readyState !== WebSocket.OPEN || profile.lastSeen < cutoff) {
        socketsByPlayer.delete(playerId);
        unindexPlayerFromShard(playerId, profile.worldInstanceId, profile.mapId);
        players.delete(playerId);
        matchmakingQueue.delete(playerId);
        leavePartyForPlayer(playerId);
        broadcastInstance(
          profile.mapId,
          profile.worldInstanceId,
          { type: 'player_left', playerId },
          playerId
        );
        removedAny = true;
      }
    }
    if (removedAny) scheduleWorldDirectoryBroadcast();
  }, 30_000);

  wss.on('connection', (ws) => {
    wsAliveMap.set(ws, true);
    ws.on('pong', () => {
      wsAliveMap.set(ws, true);
    });
    let currentPlayerId: string | null = null;
    let spectatingRoomId: string | null = null;
    const rateWindows = {
      move: [] as number[],
      chat: [] as number[],
      social: [] as number[],
      duel: [] as number[],
    };

    const checkRate = (bucket: keyof typeof rateWindows, maxCount: number, windowMs: number): boolean => {
      const now = Date.now();
      const arr = rateWindows[bucket].filter((t) => now - t < windowMs);
      if (arr.length >= maxCount) {
        rateWindows[bucket] = arr;
        return false;
      }
      arr.push(now);
      rateWindows[bucket] = arr;
      return true;
    };

    const leaveSpectate = () => {
      if (!spectatingRoomId) return;
      const set = spectatorsByRoom.get(spectatingRoomId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) spectatorsByRoom.delete(spectatingRoomId);
      }
      spectatingRoomId = null;
    };

    const validateAndFetchDeck = (
      rawDeck: unknown,
      format: DeckFormat,
      playerId: string,
      rulesetId?: OnlineRulesetId
    ): { ok: true; deck: DeckDefinition } | { ok: false; error: string } => {
      const parsed = sanitizeDeckPayload(rawDeck) ?? playerDecks.get(playerId) ?? STARTER_DECKS[0];
      const check = validateDeckDefinition(parsed, format);
      if (!check.valid) {
        return { ok: false, error: check.errors[0] || 'Deck failed legality check.' };
      }
      if (rulesetId === 'fusion_rush_4000') {
        const hasFusionCore =
          parsed.extraDeck.some((p) => {
            const card = CARD_BY_PASSCODE[p];
            return card?.frame === 'fusion';
          }) || parsed.mainDeck.some((p) => p === '24094653' || p === '37630732' || p === '94820406');
        if (!hasFusionCore) {
          return {
            ok: false,
            error: 'Fusion Rush 4000 requires at least 1 Fusion Monster in Extra Deck or Polymerization / Fusion spell.',
          };
        }
      }
      const ledger = playerLedgers.get(playerId);
      if (ledger) {
        const ownCheck = checkDeckOwnership(parsed, ledger.cardCollection);
        if (!ownCheck.valid) {
          return { ok: false, error: ownCheck.errors[0] || 'Deck uses unowned cards.' };
        }
      }
      playerDecks.set(playerId, parsed);
      return { ok: true, deck: parsed };
    };

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawBuf)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = msg.type;
      if (typeof type !== 'string') return;

      if (type === 'ping') {
        if (currentPlayerId && players.has(currentPlayerId)) {
          players.get(currentPlayerId)!.lastSeen = Date.now();
        }
        sendTo(ws, { type: 'pong' });
        return;
      }

      if (type === 'spectate_list') {
        sendTo(ws, {
          type: 'live_duels_list',
          duels: summarizeLiveDuels(),
          tournaments: Array.from(onlineTournaments.values()),
          announcements: persisted.announcements.slice(0, 10),
        });
        return;
      }

      if (type === 'spectate_join') {
        const roomId = sanitizeText(msg.roomId, 48);
        const room = duelRooms.get(roomId);
        if (!room || room.status !== 'active') {
          sendTo(ws, { type: 'error', message: 'That live duel is no longer active.' });
          return;
        }
        leaveSpectate();
        spectatingRoomId = roomId;
        let set = spectatorsByRoom.get(roomId);
        if (!set) {
          set = new Set();
          spectatorsByRoom.set(roomId, set);
        }
        set.add(ws);
        sendTo(ws, {
          type: 'spectate_joined',
          room: buildPublicRoomMeta(room),
          snapshot: redactDuelStateForViewer(room.authState, 'spectator'),
          commentary: room.commentary,
          spectatorCount: set.size,
        });
        return;
      }

      if (type === 'spectate_leave') {
        leaveSpectate();
        return;
      }

      if (type === 'tournament_list') {
        sendTo(ws, {
          type: 'online_tournaments_list',
          tournaments: Array.from(onlineTournaments.values()),
        });
        return;
      }

      // ── Authenticated Join ──
      if (type === 'join') {
        const verified = verifySessionToken(msg.token);
        if (!verified) {
          sendTo(ws, { type: 'error', message: 'Authentication required. Please reconnect your session.' });
          ws.close(4001, 'Unauthorized');
          return;
        }

        const rawId = verified.playerId;
        let ledger = playerLedgers.get(rawId);
        if (!ledger) {
          sendTo(ws, { type: 'error', message: 'Character profile not initialized via auth.' });
          ws.close(4001, 'Missing Ledger');
          return;
        }

        // Refresh canonical appearance/name/deck metadata from authenticated join without clobbering server titles
        const cleanName = sanitizeText(msg.name, 24) || ledger.name;
        ledger.name = cleanName;
        if (!ledger.title) ledger.title = 'Academy Challenger';
        if (typeof msg.appearance === 'object' && msg.appearance) {
          ledger.appearance = msg.appearance as Record<string, unknown>;
        }
        if (typeof msg.equippedBoard === 'object' && msg.equippedBoard) {
          ledger.equippedBoard = msg.equippedBoard as Record<string, unknown>;
        }
        if (typeof msg.activeDeckId === 'string') {
          ledger.activeDeckId = sanitizeText(msg.activeDeckId, 48) || ledger.activeDeckId;
        }
        const deckFromJoin = sanitizeDeckPayload(msg.deck);
        if (deckFromJoin) {
          playerDecks.set(rawId, deckFromJoin);
        }

        const rawMap = sanitizeText(msg.mapId, 40);
        const mapId = VALID_MAPS.has(rawMap) ? rawMap : ledger.lastMapId || 'academy_plaza';
        const reqWorldRaw = msg.worldInstanceId ?? msg.instanceIndex;
        const reqWorldId = Number.isFinite(Number(reqWorldRaw))
          ? Math.floor(Number(reqWorldRaw))
          : undefined;
        const worldInstanceId = assignWorldInstance(reqWorldId, ledger.friends);
        const clamped = clampCoordsForMap(mapId, Number(msg.x), Number(msg.y));
        const facing =
          msg.facing === 'up' || msg.facing === 'down' || msg.facing === 'left' || msg.facing === 'right'
            ? msg.facing
            : 'down';

        currentPlayerId = rawId;
        const prevExistingProfile = players.get(rawId);
        if (prevExistingProfile) {
          unindexPlayerFromShard(rawId, prevExistingProfile.worldInstanceId, prevExistingProfile.mapId);
          broadcastInstance(
            prevExistingProfile.mapId,
            prevExistingProfile.worldInstanceId,
            { type: 'player_left', playerId: rawId },
            rawId
          );
        }
        const existingSocket = socketsByPlayer.get(rawId);
        if (existingSocket && existingSocket !== ws) {
          existingSocket.close(4002, 'Replaced by new session');
        }
        socketsByPlayer.set(rawId, ws);

        const existingActiveRoom = findActiveRoomForPlayer(rawId);
        if (existingActiveRoom?.disconnectGraceTimers) {
          const seatKey = existingActiveRoom.hostId === rawId ? 'host' : 'guest';
          const gt = existingActiveRoom.disconnectGraceTimers[seatKey];
          if (gt) {
            clearTimeout(gt);
            delete existingActiveRoom.disconnectGraceTimers[seatKey];
          }
        }

        const activeDeck = playerDecks.get(rawId);
        const profile: OnlinePlayerProfile = {
          playerId: rawId,
          name: ledger.name,
          title: ledger.title,
          rank: ledger.rank,
          mmr: ledger.mmr,
          rp: ledger.rp,
          division: ledger.division,
          onlineXp: ledger.onlineXp,
          onlineLevel: ledger.onlineLevel,
          dormAffiliation: ledger.dormAffiliation,
          tournamentsWon: ledger.tournamentsWon,
          onlineDp: ledger.onlineDp,
          wins: ledger.wins,
          losses: ledger.losses,
          reputation: ledger.reputation,
          honor: ledger.honor,
          undergroundRep: ledger.undergroundRep,
          undergroundWins: ledger.undergroundWins,
          appearance: ledger.appearance,
          equippedBoard: ledger.equippedBoard,
          activeDeckId: ledger.activeDeckId,
          deckSummary: activeDeck
            ? {
                name: activeDeck.name,
                mainCount: activeDeck.mainDeck.length,
                extraCount: activeDeck.extraDeck.length,
              }
            : undefined,
          mapId,
          instanceIndex: worldInstanceId,
          worldInstanceId,
          x: clamped.x,
          y: clamped.y,
          facing,
          hangoutAction: 'none',
          status: existingActiveRoom ? 'dueling' : 'lobby',
          partyId: null,
          clubId: ledger.clubId,
          clubName: ledger.clubName,
          seasonPoints: ledger.seasonPoints,
          titleFx: ledger.equippedTitleFx ?? 'none',
          profileFrame: ledger.equippedProfileFrame ?? 'standard_steel',
          cardSleeve: ledger.equippedCardSleeve ?? 'classic_walnut',
          deckBox: ledger.equippedDeckBox ?? 'academy_standard',
          showcasePose: ledger.equippedShowcasePose ?? 'academy_salute',
          lastSeen: Date.now(),
        };

        ledger.lastMapId = mapId;
        if (!ledger.visitedOnlineZones.includes(mapId)) {
          ledger.visitedOnlineZones.push(mapId);
        }
        const { dailyKey } = getActivityPeriodKeys();
        const visitedToday = ledger.visitedZonesDaily[dailyKey] ?? [];
        if (!visitedToday.includes(mapId)) {
          visitedToday.push(mapId);
          ledger.visitedZonesDaily[dailyKey] = visitedToday.slice(-50);
          advanceOnlineActivity(ledger, 'visit_zones', 1);
        }

        evaluateServerTitlesAndTracks(ledger, profile, undefined, { skipDpReward: true });
        players.set(rawId, profile);
        indexPlayerInShard(profile);
        upsertLeaderboardFromLedger(ledger);
        schedulePersistLedgers();

        const instancePlayers = getInstancePlayers(mapId, worldInstanceId);
        sendTo(ws, {
          type: 'world_snapshot',
          selfId: rawId,
          mapId,
          instanceIndex: worldInstanceId,
          worldInstanceId,
          instanceCount: getWorldInstanceCount(),
          players: instancePlayers,
          worldPlayers: buildWorldDirectory(),
          chat: persisted.chat.filter((c) => c.channel === 'global' || c.channel === 'system').slice(-40),
          leaderboard: sortedLeaderboard(),
          liveDuels: summarizeLiveDuels(),
          tournaments: Array.from(onlineTournaments.values()),
          announcements: persisted.announcements.slice(0, 10),
          blackMarketSeed: getBlackMarketRotationSeed(),
          matchmaking: buildMatchmakingStatus(rawId),
          activeDuelRoomId: existingActiveRoom?.id,
          selfLedger: ledger,
          season: buildSeasonStatePayload(ledger),
          ...buildPhase13Bundle(ledger),
        });

        sendFriendsSync(rawId);
        for (const fid of ledger.friends) {
          sendFriendsSync(fid);
        }

        broadcastInstance(mapId, worldInstanceId, { type: 'player_joined', player: profile }, rawId);
        scheduleWorldDirectoryBroadcast();
        return;
      }

      if (!currentPlayerId) return;
      const actor = players.get(currentPlayerId);
      const actorLedger = playerLedgers.get(currentPlayerId);
      if (!actor || !actorLedger) return;
      actor.lastSeen = Date.now();

      // ── Movement, Map Transitions, 100-Player World Shards & Party Travel ──
      if (type === 'move' || type === 'instance_switch') {
        if (!checkRate('move', 45, 1000)) return;
        const prevMapId = actor.mapId;
        const prevWorldId = actor.worldInstanceId;
        const rawMap = sanitizeText(msg.mapId, 40);
        const nextMapId = VALID_MAPS.has(rawMap) ? rawMap : actor.mapId;
        const mapChanged = nextMapId !== prevMapId;
        const preferredWorldRaw = msg.worldInstanceId ?? msg.instanceIndex;
        const preferredWorld = Number.isFinite(Number(preferredWorldRaw))
          ? Math.floor(Number(preferredWorldRaw))
          : undefined;

        let nextWorldId = actor.worldInstanceId;
        if (type === 'instance_switch' && preferredWorld && preferredWorld !== prevWorldId) {
          if (preferredWorld < 1 || preferredWorld > 25) {
            sendTo(ws, { type: 'error', message: 'Invalid World Shard number.' });
            return;
          }
          const party = actor.partyId ? partyRooms.get(actor.partyId) : undefined;
          if (party && party.leaderId !== actor.playerId) {
            sendTo(ws, {
              type: 'error',
              message: 'Only the Party Leader can switch World Shards for your party. Leave party first to travel solo.',
            });
            return;
          }
          let neededSeats = 1;
          if (party && party.leaderId === actor.playerId) {
            neededSeats = party.memberIds.filter((mid) => {
              const m = players.get(mid);
              return m && (mid === actor.playerId || m.status === 'lobby') && m.worldInstanceId !== preferredWorld;
            }).length;
          }
          const occ = getWorldInstanceOccupancy(preferredWorld);
          if (occ + neededSeats > MAX_INSTANCE_CAPACITY) {
            const openShards = getWorldShardSummaries()
              .filter((s) => s.playerCount + neededSeats <= MAX_INSTANCE_CAPACITY)
              .map((s) => `World #${s.worldId} (${s.playerCount}/${s.capacity})`);
            sendTo(ws, {
              type: 'error',
              message: `World #${preferredWorld} cannot fit ${neededSeats === 1 ? 'you' : `your party of ${neededSeats}`} (${occ}/${MAX_INSTANCE_CAPACITY}). ${
                openShards.length > 0 ? `Available: ${openShards.slice(0, 3).join(', ')}.` : 'Use World #2+.'
              }`,
            });
            return;
          }
          nextWorldId = preferredWorld;
        }
        const worldChanged = nextWorldId !== prevWorldId;

        const clamped = clampCoordsForMap(nextMapId, Number(msg.x ?? actor.x), Number(msg.y ?? actor.y));
        const movedDist = Math.hypot(clamped.x - actor.x, clamped.y - actor.y);

        // Intra-map teleport & wall-collision sanity guard
        if (!mapChanged && !worldChanged && movedDist > 12) {
          sendTo(ws, {
            type: 'player_moved',
            playerId: actor.playerId,
            mapId: actor.mapId,
            instanceIndex: actor.worldInstanceId,
            worldInstanceId: actor.worldInstanceId,
            x: actor.x,
            y: actor.y,
            facing: actor.facing,
            running: false,
            hangoutAction: actor.hangoutAction,
            hangoutLabel: actor.hangoutLabel,
          });
          return;
        }

        const mapDef = MAPS[nextMapId as keyof typeof MAPS];
        const tileY = Math.round(clamped.y);
        const tileX = Math.round(clamped.x);
        const targetTile = mapDef?.tiles?.[tileY]?.[tileX] as TileType | undefined;
        const hitsSolid = !mapChanged && targetTile !== undefined && isTileSolid(targetTile);

        actor.mapId = nextMapId;
        actor.worldInstanceId = nextWorldId;
        actor.instanceIndex = nextWorldId;
        if (!hitsSolid) {
          actor.x = clamped.x;
          actor.y = clamped.y;
        }
        actor.running = Boolean(msg.running);
        if ((mapChanged || worldChanged || (!hitsSolid && movedDist > 0.75)) && actor.hangoutAction === 'sitting') {
          actor.hangoutAction = 'none';
          actor.hangoutLabel = undefined;
        }
        if (
          msg.facing === 'up' ||
          msg.facing === 'down' ||
          msg.facing === 'left' ||
          msg.facing === 'right'
        ) {
          actor.facing = msg.facing;
        }
        actorLedger.lastMapId = nextMapId;

        if (mapChanged || worldChanged) {
          unindexPlayerFromShard(actor.playerId, prevWorldId, prevMapId);
          indexPlayerInShard(actor);

          if (mapChanged) {
            if (!actorLedger.visitedOnlineZones.includes(nextMapId)) {
              actorLedger.visitedOnlineZones.push(nextMapId);
            }
            const { dailyKey } = getActivityPeriodKeys();
            const visited = actorLedger.visitedZonesDaily[dailyKey] ?? [];
            if (!visited.includes(nextMapId)) {
              visited.push(nextMapId);
              actorLedger.visitedZonesDaily[dailyKey] = visited.slice(-50);
              advanceOnlineActivity(actorLedger, 'visit_zones', 1);
            }
            evaluateServerTitlesAndTracks(actorLedger, actor, ws);
            schedulePersistLedgers();
          }

          broadcastInstance(prevMapId, prevWorldId, { type: 'player_left', playerId: actor.playerId }, actor.playerId);
          sendTo(ws, {
            type: 'instance_sync',
            mapId: actor.mapId,
            instanceIndex: actor.worldInstanceId,
            worldInstanceId: actor.worldInstanceId,
            instanceCount: getWorldInstanceCount(),
            worldShards: getWorldShardSummaries(),
            players: getInstancePlayers(actor.mapId, actor.worldInstanceId),
            activities: buildActivitiesPayload(actorLedger),
          });
          broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_joined', player: actor }, actor.playerId);
          scheduleWorldDirectoryBroadcast();

          // Party Travel: if Party Leader warps to a new map or switches World Shard, move eligible party members together
          if (actor.partyId) {
            const party = partyRooms.get(actor.partyId);
            if (party && party.leaderId === actor.playerId) {
              for (const mid of party.memberIds) {
                if (mid === actor.playerId) continue;
                const member = players.get(mid);
                const mWs = socketsByPlayer.get(mid);
                if (!member || !mWs) continue;
                if (member.status !== 'lobby') {
                  sendTo(ws, {
                    type: 'error',
                    message: `${member.name} is currently ${member.status} and stayed behind.`,
                  });
                  continue;
                }
                const mPrevMap = member.mapId;
                const mPrevWorld = member.worldInstanceId;
                unindexPlayerFromShard(member.playerId, mPrevWorld, mPrevMap);
                broadcastInstance(mPrevMap, mPrevWorld, { type: 'player_left', playerId: member.playerId }, member.playerId);
                member.mapId = actor.mapId;
                member.worldInstanceId = actor.worldInstanceId;
                member.instanceIndex = actor.worldInstanceId;
                const mPos = clampCoordsForMap(actor.mapId, actor.x + 1, actor.y);
                member.x = mPos.x;
                member.y = mPos.y;
                member.hangoutAction = 'none';
                member.hangoutLabel = undefined;
                indexPlayerInShard(member);
                const mLedger = playerLedgers.get(mid);
                if (mLedger) mLedger.lastMapId = member.mapId;
                sendTo(mWs, {
                  type: 'party_travel',
                  mapId: member.mapId,
                  instanceIndex: member.worldInstanceId,
                  worldInstanceId: member.worldInstanceId,
                  instanceCount: getWorldInstanceCount(),
                  x: member.x,
                  y: member.y,
                  leaderName: actor.name,
                  players: getInstancePlayers(member.mapId, member.worldInstanceId),
                });
                broadcastInstance(member.mapId, member.worldInstanceId, { type: 'player_joined', player: member }, member.playerId);
              }
              broadcastPartyState(party);
              scheduleWorldDirectoryBroadcast();
            }
          }
        } else {
          broadcastInstance(
            actor.mapId,
            actor.worldInstanceId,
            {
              type: 'player_moved',
              playerId: actor.playerId,
              mapId: actor.mapId,
              instanceIndex: actor.worldInstanceId,
              worldInstanceId: actor.worldInstanceId,
              x: actor.x,
              y: actor.y,
              facing: actor.facing,
              running: actor.running,
              hangoutAction: actor.hangoutAction,
              hangoutLabel: actor.hangoutLabel,
            },
            actor.playerId
          );
        }
        return;
      }

      // ── Canonical Profile Cosmetic/Deck Metadata Sync ──
      if (type === 'profile_sync') {
        if (typeof msg.title === 'string') {
          const cleanTitle = sanitizeText(msg.title, 40);
          if (cleanTitle) {
            actorLedger.title = cleanTitle;
            actor.title = cleanTitle;
          }
        }
        if (typeof msg.clubName === 'string' && !actorLedger.clubId) {
          const cleanClub = sanitizeText(msg.clubName, 32);
          actorLedger.clubName = cleanClub || undefined;
          actor.clubName = actorLedger.clubName;
        }
        if (typeof msg.appearance === 'object' && msg.appearance) {
          actorLedger.appearance = msg.appearance as Record<string, unknown>;
          actor.appearance = actorLedger.appearance;
        }
        if (typeof msg.equippedBoard === 'object' && msg.equippedBoard) {
          actorLedger.equippedBoard = msg.equippedBoard as Record<string, unknown>;
          actor.equippedBoard = actorLedger.equippedBoard;
        }
        if (typeof msg.activeDeckId === 'string') {
          actorLedger.activeDeckId = sanitizeText(msg.activeDeckId, 48) || actorLedger.activeDeckId;
          actor.activeDeckId = actorLedger.activeDeckId;
        }
        const updatedDeck = sanitizeDeckPayload(msg.deck);
        if (updatedDeck) {
          playerDecks.set(actor.playerId, updatedDeck);
          actor.deckSummary = {
            name: updatedDeck.name,
            mainCount: updatedDeck.mainDeck.length,
            extraCount: updatedDeck.extraDeck.length,
          };
        }
        schedulePersistLedgers();
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        scheduleWorldDirectoryBroadcast();
        return;
      }

      // ── Privacy & Profile View ──
      if (type === 'privacy_update') {
        const p = (typeof msg.privacy === 'object' && msg.privacy ? msg.privacy : {}) as Partial<PrivacySettings>;
        actorLedger.privacy = {
          showDeck: typeof p.showDeck === 'boolean' ? p.showDeck : actorLedger.privacy.showDeck,
          showHistory: typeof p.showHistory === 'boolean' ? p.showHistory : actorLedger.privacy.showHistory,
          allowChallenges:
            typeof p.allowChallenges === 'boolean' ? p.allowChallenges : actorLedger.privacy.allowChallenges,
          allowTrades: typeof p.allowTrades === 'boolean' ? p.allowTrades : actorLedger.privacy.allowTrades,
          allowFriendRequests:
            typeof p.allowFriendRequests === 'boolean'
              ? p.allowFriendRequests
              : actorLedger.privacy.allowFriendRequests,
        };
        actorLedger.updatedAt = new Date().toISOString();
        schedulePersistLedgers();
        sendTo(ws, { type: 'privacy_updated', privacy: actorLedger.privacy });
        return;
      }

      if (type === 'profile_view') {
        const targetId = sanitizeText(msg.targetId, 48);
        const tl = playerLedgers.get(targetId);
        const to = players.get(targetId);
        if (!tl) {
          sendTo(ws, { type: 'error', message: 'Duelist profile not found.' });
          return;
        }
        const isSelf = targetId === actor.playerId;
        const deck = playerDecks.get(targetId);
        sendTo(ws, {
          type: 'profile_data',
          profile: {
            playerId: tl.playerId,
            name: tl.name,
            title: tl.title,
            rank: tl.rank,
            division: tl.division,
            mmr: tl.mmr,
            rp: tl.rp,
            wins: tl.wins,
            losses: tl.losses,
            tournamentsWon: tl.tournamentsWon,
            reputation: tl.reputation,
            honor: tl.honor,
            clubName: tl.clubName,
            seasonPoints: tl.seasonPoints,
            appearance: tl.appearance,
            online: Boolean(to),
            mapId: to?.mapId ?? tl.lastMapId,
            privacy: tl.privacy,
            deckSummary:
              isSelf || tl.privacy.showDeck
                ? deck
                  ? { name: deck.name, archetype: deck.archetype, mainCount: deck.mainDeck.length, extraCount: deck.extraDeck.length }
                  : to?.deckSummary ?? null
                : null,
            matchHistory: isSelf || tl.privacy.showHistory ? tl.matchHistory.slice(0, 12) : null,
            tournamentHistory: isSelf || tl.privacy.showHistory ? tl.tournamentHistory.slice(0, 8) : null,
            isFriend: actorLedger.friends.includes(targetId),
            isBlocked: actorLedger.blocked.includes(targetId),
          },
        });
        return;
      }

      // ── Friends, Block & Moderation Reports ──
      if (type === 'friend_request') {
        if (!checkRate('social', 10, 5000)) return;
        const targetId = sanitizeText(msg.targetId, 48);
        if (!targetId || targetId === actor.playerId) return;
        if (isBlockedBetween(actor.playerId, targetId)) {
          sendTo(ws, { type: 'error', message: 'Unable to send friend request due to block settings.' });
          return;
        }
        const tl = playerLedgers.get(targetId);
        const tWs = socketsByPlayer.get(targetId);
        if (!tl || !tWs) {
          sendTo(ws, { type: 'error', message: 'Target duelist must be online to receive a friend request.' });
          return;
        }
        if (!tl.privacy.allowFriendRequests) {
          sendTo(ws, { type: 'error', message: `${tl.name} has disabled incoming friend requests.` });
          return;
        }
        if (actorLedger.friends.includes(targetId)) {
          sendTo(ws, { type: 'error', message: `${tl.name} is already on your friends list.` });
          return;
        }
        sendTo(tWs, {
          type: 'friend_request_received',
          fromId: actor.playerId,
          fromName: actor.name,
          fromRank: actor.rank,
        });
        return;
      }

      if (type === 'friend_response') {
        const fromId = sanitizeText(msg.fromId, 48);
        const accepted = Boolean(msg.accepted);
        const fromLedger = playerLedgers.get(fromId);
        const fromWs = socketsByPlayer.get(fromId);
        if (!fromLedger) return;
        if (!accepted) {
          sendTo(fromWs, { type: 'error', message: `${actor.name} declined your friend request.` });
          return;
        }
        if (!actorLedger.friends.includes(fromId)) actorLedger.friends.push(fromId);
        if (!fromLedger.friends.includes(actor.playerId)) fromLedger.friends.push(actor.playerId);
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        evaluateServerTitlesAndTracks(fromLedger, players.get(fromId), fromWs);
        schedulePersistLedgers();
        sendFriendsSync(actor.playerId);
        sendFriendsSync(fromId);
        return;
      }

      if (type === 'friend_remove') {
        const targetId = sanitizeText(msg.targetId, 48);
        actorLedger.friends = actorLedger.friends.filter((id) => id !== targetId);
        const tl = playerLedgers.get(targetId);
        if (tl) {
          tl.friends = tl.friends.filter((id) => id !== actor.playerId);
        }
        schedulePersistLedgers();
        sendFriendsSync(actor.playerId);
        sendFriendsSync(targetId);
        return;
      }

      if (type === 'player_block') {
        const targetId = sanitizeText(msg.targetId, 48);
        if (!targetId || targetId === actor.playerId) return;
        if (!actorLedger.blocked.includes(targetId)) actorLedger.blocked.push(targetId);
        actorLedger.friends = actorLedger.friends.filter((id) => id !== targetId);
        const tl = playerLedgers.get(targetId);
        if (tl) tl.friends = tl.friends.filter((id) => id !== actor.playerId);
        schedulePersistLedgers();
        sendFriendsSync(actor.playerId);
        sendFriendsSync(targetId);
        return;
      }

      if (type === 'player_unblock') {
        const targetId = sanitizeText(msg.targetId, 48);
        actorLedger.blocked = actorLedger.blocked.filter((id) => id !== targetId);
        schedulePersistLedgers();
        sendFriendsSync(actor.playerId);
        return;
      }

      if (type === 'player_report') {
        if (!checkRate('social', 5, 10000)) return;
        const targetId = sanitizeText(msg.targetId, 48);
        const targetName = sanitizeText(msg.targetName, 24) || playerLedgers.get(targetId)?.name || 'Unknown';
        const reason = sanitizeText(msg.reason, 48) || 'Unsportsmanlike conduct';
        const details = sanitizeText(msg.details, 200);
        if (!targetId || targetId === actor.playerId) return;
        const report: ModerationReport = {
          id: `rep_${crypto.randomUUID().slice(0, 8)}`,
          reporterId: actor.playerId,
          reporterName: actor.name,
          targetId,
          targetName,
          reason,
          details,
          createdAt: new Date().toISOString(),
        };
        persisted.reports.unshift(report);
        if (persisted.reports.length > 100) persisted.reports.length = 100;
        schedulePersist();
        sendTo(ws, { type: 'report_submitted', reportId: report.id, targetName });
        return;
      }

      // ── Parties & Co-op Squads ──
      if (type === 'party_invite') {
        if (!checkRate('social', 10, 5000)) return;
        const targetId = sanitizeText(msg.targetId, 48);
        if (!targetId || targetId === actor.playerId || isBlockedBetween(actor.playerId, targetId)) return;
        const target = players.get(targetId);
        const targetWs = socketsByPlayer.get(targetId);
        if (!target || !targetWs) {
          sendTo(ws, { type: 'error', message: 'Target duelist is offline.' });
          return;
        }
        let party = actor.partyId ? partyRooms.get(actor.partyId) : undefined;
        if (!party) {
          party = {
            id: `party_${crypto.randomUUID().slice(0, 8)}`,
            leaderId: actor.playerId,
            memberIds: [actor.playerId],
            createdAt: Date.now(),
          };
          partyRooms.set(party.id, party);
          actor.partyId = party.id;
          broadcastPartyState(party);
        }
        if (party.leaderId !== actor.playerId) {
          sendTo(ws, { type: 'error', message: 'Only the Party Leader can invite members.' });
          return;
        }
        if (party.memberIds.length >= 4) {
          sendTo(ws, { type: 'error', message: 'Party is already full (max 4 duelists).' });
          return;
        }
        actorLedger.partyActionsCount = (actorLedger.partyActionsCount ?? 0) + 1;
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        sendTo(targetWs, {
          type: 'party_invite_received',
          partyId: party.id,
          fromId: actor.playerId,
          fromName: actor.name,
        });
        return;
      }

      if (type === 'party_response') {
        const partyId = sanitizeText(msg.partyId, 48);
        const accepted = Boolean(msg.accepted);
        const party = partyRooms.get(partyId);
        if (!party) {
          if (accepted) sendTo(ws, { type: 'error', message: 'Party no longer exists.' });
          return;
        }
        if (isBlockedBetween(actor.playerId, party.leaderId)) {
          sendTo(ws, { type: 'error', message: 'Cannot join this party due to block settings.' });
          return;
        }
        if (!accepted) {
          sendTo(socketsByPlayer.get(party.leaderId), {
            type: 'error',
            message: `${actor.name} declined the party invite.`,
          });
          return;
        }
        if (party.memberIds.length >= 4) {
          sendTo(ws, { type: 'error', message: 'Party is full.' });
          return;
        }
        if (actor.partyId && actor.partyId !== party.id) {
          leavePartyForPlayer(actor.playerId);
        }
        if (!party.memberIds.includes(actor.playerId)) {
          party.memberIds.push(actor.playerId);
        }
        actor.partyId = party.id;
        actorLedger.partyActionsCount = (actorLedger.partyActionsCount ?? 0) + 1;
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        // Align joining member into Leader's world shard when capacity allows so parties stay united
        const leader = players.get(party.leaderId);
        if (
          leader &&
          actor.status === 'lobby' &&
          actor.worldInstanceId !== leader.worldInstanceId &&
          getWorldInstanceOccupancy(leader.worldInstanceId) < MAX_INSTANCE_CAPACITY
        ) {
          const prevW = actor.worldInstanceId;
          unindexPlayerFromShard(actor.playerId, prevW, actor.mapId);
          broadcastInstance(actor.mapId, prevW, { type: 'player_left', playerId: actor.playerId }, actor.playerId);
          actor.worldInstanceId = leader.worldInstanceId;
          actor.instanceIndex = leader.worldInstanceId;
          indexPlayerInShard(actor);
          sendTo(ws, {
            type: 'instance_sync',
            mapId: actor.mapId,
            instanceIndex: actor.worldInstanceId,
            worldInstanceId: actor.worldInstanceId,
            instanceCount: getWorldInstanceCount(),
            worldShards: getWorldShardSummaries(),
            players: getInstancePlayers(actor.mapId, actor.worldInstanceId),
            activities: buildActivitiesPayload(actorLedger),
          });
          broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_joined', player: actor }, actor.playerId);
          scheduleWorldDirectoryBroadcast();
        }
        broadcastPartyState(party);
        return;
      }

      if (type === 'party_leave') {
        leavePartyForPlayer(actor.playerId);
        return;
      }

      if (type === 'party_kick') {
        const targetId = sanitizeText(msg.targetId, 48);
        const party = actor.partyId ? partyRooms.get(actor.partyId) : undefined;
        if (!party || party.leaderId !== actor.playerId || targetId === actor.playerId) return;
        leavePartyForPlayer(targetId);
        return;
      }

      // ── Hangouts, Sitting & Social Emotes ──
      if (type === 'hangout_update') {
        if (!checkRate('chat', 10, 5000)) return;
        const action =
          msg.action === 'sitting' || msg.action === 'dancing' ? msg.action : 'none';
        const label = sanitizeText(msg.label, 32);
        actor.hangoutAction = action;
        actor.hangoutLabel = action === 'none' ? undefined : label || (action === 'sitting' ? 'Sitting' : 'Dancing');
        if (Number.isFinite(Number(msg.x)) && Number.isFinite(Number(msg.y))) {
          const snapped = clampCoordsForMap(actor.mapId, Number(msg.x), Number(msg.y));
          actor.x = snapped.x;
          actor.y = snapped.y;
        }
        if (msg.facing === 'up' || msg.facing === 'down' || msg.facing === 'left' || msg.facing === 'right') {
          actor.facing = msg.facing;
        }
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      // ── Multi-Channel Chat (Local, Party, Club, Event, Whisper, Global, Emote) ──
      if (type === 'chat' || type === 'emote') {
        if (!checkRate('chat', 8, 5000)) {
          sendTo(ws, { type: 'error', message: 'Chat rate limit reached. Wait a moment.' });
          return;
        }
        const emoteDef =
          typeof msg.emoteId === 'string'
            ? ONLINE_EMOTES.find((e) => e.id === msg.emoteId)
            : undefined;
        const text = emoteDef ? `${emoteDef.badge} ${emoteDef.label}` : sanitizeText(msg.text, 180);
        if (!text) return;

        if (emoteDef) {
          actorLedger.emotesUsedCount = (actorLedger.emotesUsedCount ?? 0) + 1;
          evaluateServerTitlesAndTracks(actorLedger, actor, ws);
          if (emoteDef.id === 'sit') {
            actor.hangoutAction = 'sitting';
            actor.hangoutLabel = 'Resting';
            broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
          } else if (emoteDef.id === 'dance') {
            actor.hangoutAction = 'dancing';
            actor.hangoutLabel = 'Dancing';
            broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
          } else if (emoteDef.id === 'stand') {
            actor.hangoutAction = 'none';
            actor.hangoutLabel = undefined;
            broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
          }
        } else if (type === 'emote') {
          actorLedger.emotesUsedCount = (actorLedger.emotesUsedCount ?? 0) + 1;
          evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        }

        const rawChannel = sanitizeText(msg.channel, 16);
        const channel: ChatChannel =
          type === 'emote'
            ? 'emote'
            : rawChannel === 'local' ||
                rawChannel === 'party' ||
                rawChannel === 'whisper' ||
                rawChannel === 'club' ||
                rawChannel === 'event'
              ? rawChannel
              : 'global';

        if (channel === 'whisper') {
          const targetId = sanitizeText(msg.recipientId, 48);
          const target = players.get(targetId);
          const targetWs = socketsByPlayer.get(targetId);
          if (!target || !targetWs) {
            sendTo(ws, { type: 'error', message: 'Whisper target is not online.' });
            return;
          }
          if (isBlockedBetween(actor.playerId, targetId)) {
            sendTo(ws, { type: 'error', message: 'Cannot whisper this player.' });
            return;
          }
          const entry: ChatEntry = {
            id: crypto.randomUUID(),
            playerId: actor.playerId,
            name: actor.name,
            rank: actor.rank,
            text,
            ts: Date.now(),
            kind: 'chat',
            channel: 'whisper',
            recipientId: target.playerId,
            recipientName: target.name,
          };
          sendTo(ws, { type: 'chat_message', entry });
          if (targetWs !== ws) sendTo(targetWs, { type: 'chat_message', entry });
          return;
        }

        if (channel === 'party') {
          if (!actor.partyId || !partyRooms.has(actor.partyId)) {
            sendTo(ws, { type: 'error', message: 'Join a party before using Party chat.' });
            return;
          }
          const party = partyRooms.get(actor.partyId)!;
          const entry: ChatEntry = {
            id: crypto.randomUUID(),
            playerId: actor.playerId,
            name: actor.name,
            rank: actor.rank,
            text,
            ts: Date.now(),
            kind: 'chat',
            channel: 'party',
            partyId: party.id,
          };
          for (const mid of party.memberIds) {
            const mLedger = playerLedgers.get(mid);
            if (!mLedger?.blocked.includes(actor.playerId)) {
              sendTo(socketsByPlayer.get(mid), { type: 'chat_message', entry });
            }
          }
          return;
        }

        if (channel === 'club') {
          const club = actorLedger.clubId ? persisted.clubs.find((c) => c.id === actorLedger.clubId) : undefined;
          if (!club) {
            sendTo(ws, { type: 'error', message: 'Join a Duel Club first to use Club chat.' });
            return;
          }
          const entry: ChatEntry = {
            id: crypto.randomUUID(),
            playerId: actor.playerId,
            name: actor.name,
            rank: actor.rank,
            text,
            ts: Date.now(),
            kind: 'chat',
            channel: 'club',
            clubId: club.id,
          };
          club.chat.push(entry);
          if (club.chat.length > 40) club.chat.splice(0, club.chat.length - 40);
          schedulePersist();
          for (const member of club.members) {
            const mLedger = playerLedgers.get(member.playerId);
            if (!mLedger?.blocked.includes(actor.playerId)) {
              sendTo(socketsByPlayer.get(member.playerId), { type: 'chat_message', entry });
            }
          }
          advanceOnlineActivity(actorLedger, 'club_activity', 1);
          advanceClubChallenge(club, 'club_chat', 1);
          schedulePersist();
          sendTo(ws, { type: 'activities_sync', activities: buildActivitiesPayload(actorLedger) });
          return;
        }

        const entry: ChatEntry = {
          id: crypto.randomUUID(),
          playerId: actor.playerId,
          name: actor.name,
          rank: actor.rank,
          text,
          ts: Date.now(),
          kind: type === 'emote' ? 'emote' : 'chat',
          channel,
          mapId: channel === 'local' || channel === 'emote' ? actor.mapId : undefined,
          instanceIndex: channel === 'local' || channel === 'emote' ? actor.worldInstanceId : undefined,
          emoteId: emoteDef?.id,
        };

        if (channel === 'local' || channel === 'emote') {
          const shardIds = mapShardIndex.get(shardKey(actor.worldInstanceId, actor.mapId));
          if (shardIds) {
            for (const pid of shardIds) {
              const pLedger = playerLedgers.get(pid);
              if (!pLedger?.blocked.includes(actor.playerId)) {
                sendTo(socketsByPlayer.get(pid), { type: 'chat_message', entry });
              }
            }
          }
          if (channel === 'local') {
            advanceOnlineActivity(actorLedger, 'social_chat', 1);
            sendTo(ws, { type: 'activities_sync', activities: buildActivitiesPayload(actorLedger) });
          }
          return;
        }

        if (channel === 'event') {
          advanceOnlineActivity(actorLedger, 'social_chat', 1);
          for (const p of players.values()) {
            const pLedger = playerLedgers.get(p.playerId);
            if (!pLedger?.blocked.includes(actor.playerId) && (p.playerId === actor.playerId || pLedger?.notificationPrefs.events !== false)) {
              sendTo(socketsByPlayer.get(p.playerId), { type: 'chat_message', entry });
            }
          }
          sendTo(ws, { type: 'activities_sync', activities: buildActivitiesPayload(actorLedger) });
          return;
        }

        persisted.chat.push(entry);
        if (persisted.chat.length > 50) persisted.chat.splice(0, persisted.chat.length - 50);
        advanceOnlineActivity(actorLedger, 'social_chat', 1);
        schedulePersist();
        for (const p of players.values()) {
          const pLedger = playerLedgers.get(p.playerId);
          if (!pLedger?.blocked.includes(actor.playerId)) {
            sendTo(socketsByPlayer.get(p.playerId), { type: 'chat_message', entry });
          }
        }
        sendTo(ws, { type: 'activities_sync', activities: buildActivitiesPayload(actorLedger) });
        return;
      }

      // ── Server-Backed Online NPC Duelist Battles (18-Roster Tiers + Special Contracts) ──
      if (type === 'npc_duel_start') {
        if (!checkRate('duel', 6, 5000)) return;
        if (actor.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Finish your current match or trade first.' });
          return;
        }
        const npcId = sanitizeText(msg.npcId, 48);
        const challengeId = sanitizeText(msg.challengeId, 48) || undefined;
        const challengeDef = challengeId
          ? ONLINE_NPC_CHALLENGES.find((c) => c.id === challengeId && c.npcId === npcId)
          : undefined;
        const legend = LEGENDARY_DUELISTS.find((l) => l.id === npcId);
        const roster = ONLINE_NPC_ROSTER.find((n) => n.npcId === npcId);
        const isKnownNpc = ONLINE_DUELIST_NPC_IDS.has(npcId) || Boolean(legend) || Boolean(roster);
        if (!npcId || !isKnownNpc) {
          sendTo(ws, { type: 'error', message: 'This NPC is not available for Online Duelist challenges.' });
          return;
        }
        const format: DeckFormat =
          challengeDef?.format ?? (msg.format === 'competitive' ? 'competitive' : 'casual');
        const lpMode: 4000 | 8000 =
          challengeDef?.lpMode ?? (msg.lpMode === 4000 ? 4000 : 8000);
        const deckCheck = validateAndFetchDeck(msg.deck, format, actor.playerId);
        if (!deckCheck.ok) {
          sendTo(ws, { type: 'error', message: deckCheck.error });
          return;
        }
        const npcDeck = legend ? legend.deck : getDeckForNpc(npcId);
        const npcDisplayName =
          legend?.name ??
          roster?.name ??
          npcId.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());

        const npcProfile: OnlinePlayerProfile = {
          playerId: `npc_${npcId}`,
          name: npcDisplayName,
          title: roster ? `${roster.tier.toUpperCase()} · ${roster.deckTheme}` : legend ? 'Legendary Duelist' : 'Academy Duelist',
          rank: roster?.tier === 'Legendary' || legend ? 'Grandmaster Duelist' : roster?.tier === 'Elite' ? 'Obelisk Master' : 'Obelisk Ace',
          mmr: 1200,
          rp: 600,
          division: 'gold_elite',
          onlineXp: 0,
          onlineLevel: 10,
          dormAffiliation: npcId === 'jaden' || npcId === 'syrus' || npcId === 'jesse' ? 'slifer' : npcId === 'bastion' || npcId === 'hassleberry' ? 'ra' : 'obelisk',
          tournamentsWon: 0,
          onlineDp: 0,
          wins: 0,
          losses: 0,
          reputation: 0,
          honor: 100,
          undergroundRep: 0,
          undergroundWins: 0,
          appearance: {},
          mapId: actor.mapId,
          instanceIndex: actor.worldInstanceId,
          worldInstanceId: actor.worldInstanceId,
          x: actor.x,
          y: actor.y,
          facing: 'down',
          status: 'dueling',
          seasonPoints: 0,
          lastSeen: Date.now(),
        };

        launchAuthoritativeDuelRoom({
          host: actor,
          guest: npcProfile,
          hostDeck: deckCheck.deck,
          guestDeck: npcDeck,
          mode: 'npc',
          matchKind: 'npc',
          challengeId: challengeDef?.id,
          npcAiDifficulty: legend ? 'boss' : roster?.aiDifficulty ?? 'rival',
          lpMode,
          format,
          venueId: actor.mapId,
          npcId,
        });
        return;
      }

      // ── Duel Clubs & Roles (Leader / Officer / Member) ──
      if (type === 'club_create') {
        if (!checkRate('social', 5, 10_000)) {
          sendTo(ws, { type: 'error', message: 'Please wait a moment before founding a Club.' });
          return;
        }
        if (actorLedger.clubId) {
          sendTo(ws, { type: 'error', message: 'Leave your current Club before founding a new one.' });
          return;
        }
        const name = sanitizeText(msg.name, 32);
        const tag = sanitizeText(msg.tag, 5).toUpperCase().replace(/[^A-Z0-9]/g, '');
        const emblem = (CLUB_EMBLEMS as readonly string[]).includes(String(msg.emblem))
          ? String(msg.emblem)
          : '🛡️';
        const category: ClubCategory = CLUB_CATEGORIES.includes(msg.category as ClubCategory)
          ? (msg.category as ClubCategory)
          : 'Social';
        const description = sanitizeText(msg.description, 120) || 'Academy Duel Club';
        if (name.length < 3 || tag.length < 2) {
          sendTo(ws, { type: 'error', message: 'Club name (3+ chars) and tag (2-5 letters) required.' });
          return;
        }
        if (persisted.clubs.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
          sendTo(ws, { type: 'error', message: 'A Club with that name already exists.' });
          return;
        }
        const club: OnlineClub = {
          id: `club_${crypto.randomUUID().slice(0, 8)}`,
          name,
          tag,
          emblem,
          category,
          description,
          leaderId: actor.playerId,
          leaderName: actor.name,
          members: [{ playerId: actor.playerId, name: actor.name, role: 'leader', joinedAt: new Date().toISOString() }],
          chat: [],
          clubPoints: 0,
          clubXp: 0,
          clubLevel: 1,
          challengeProgress: {},
          activityLog: [{ id: `clog_${crypto.randomUUID().slice(0, 8)}`, text: `${actor.name} founded ${name}!`, at: new Date().toISOString() }],
          createdAt: new Date().toISOString(),
        };
        persisted.clubs.push(club);
        actorLedger.clubId = club.id;
        actorLedger.clubName = club.name;
        actorLedger.clubRole = 'leader';
        actor.clubId = club.id;
        actor.clubName = club.name;
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        schedulePersist();
        schedulePersistLedgers();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        sendTo(ws, { type: 'ledger_synced', updatedProfile: actorLedger });
        return;
      }

      if (type === 'club_join') {
        if (!checkRate('social', 8, 5000)) return;
        if (actorLedger.clubId) {
          sendTo(ws, { type: 'error', message: 'Leave your current Club before joining another.' });
          return;
        }
        const clubId = sanitizeText(msg.clubId, 48);
        const club = persisted.clubs.find((c) => c.id === clubId);
        if (!club) {
          sendTo(ws, { type: 'error', message: 'Club not found.' });
          return;
        }
        if (club.members.length >= 100) {
          sendTo(ws, { type: 'error', message: 'This Club has reached its 100-member cap.' });
          return;
        }
        if (!club.members.some((m) => m.playerId === actor.playerId)) {
          club.members.push({
            playerId: actor.playerId,
            name: actor.name,
            role: 'member',
            joinedAt: new Date().toISOString(),
          });
        }
        actorLedger.clubId = club.id;
        actorLedger.clubName = club.name;
        actorLedger.clubRole = 'member';
        actor.clubId = club.id;
        actor.clubName = club.name;
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        schedulePersist();
        schedulePersistLedgers();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        sendTo(ws, { type: 'ledger_synced', updatedProfile: actorLedger });
        return;
      }

      if (type === 'club_leave') {
        const club = actorLedger.clubId ? persisted.clubs.find((c) => c.id === actorLedger.clubId) : undefined;
        if (club) {
          club.members = club.members.filter((m) => m.playerId !== actor.playerId);
          if (club.leaderId === actor.playerId && club.members.length > 0) {
            const nextLeader = club.members.find((m) => m.role === 'officer') ?? club.members[0];
            nextLeader.role = 'leader';
            club.leaderId = nextLeader.playerId;
            club.leaderName = nextLeader.name;
            const nlLedger = playerLedgers.get(nextLeader.playerId);
            if (nlLedger) nlLedger.clubRole = 'leader';
          }
          const isStarter = club.id === 'club_slifer_fusion' || club.id === 'club_ra_tactics' || club.id === 'club_obelisk_vanguard';
          if (club.members.length === 0 && !isStarter) {
            persisted.clubs = persisted.clubs.filter((c) => c.id !== club.id);
          }
        }
        actorLedger.clubId = undefined;
        actorLedger.clubName = undefined;
        actorLedger.clubRole = undefined;
        actor.clubId = undefined;
        actor.clubName = undefined;
        schedulePersist();
        schedulePersistLedgers();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        sendTo(ws, { type: 'ledger_synced', updatedProfile: actorLedger });
        return;
      }

      if (type === 'club_invite') {
        if (!checkRate('social', 8, 5000)) return;
        const club = actorLedger.clubId ? persisted.clubs.find((c) => c.id === actorLedger.clubId) : undefined;
        const myMember = club?.members.find((m) => m.playerId === actor.playerId);
        if (!club || !myMember || (myMember.role !== 'leader' && myMember.role !== 'officer')) {
          sendTo(ws, { type: 'error', message: 'Only Club Leaders or Officers can send Club invites.' });
          return;
        }
        const targetId = sanitizeText(msg.targetId, 48);
        const targetWs = socketsByPlayer.get(targetId);
        if (!targetWs || targetId === actor.playerId || isBlockedBetween(actor.playerId, targetId)) {
          sendTo(ws, { type: 'error', message: 'Target duelist unavailable for Club invite.' });
          return;
        }
        pendingClubInvites.set(`${club.id}:${targetId}`, {
          clubId: club.id,
          fromId: actor.playerId,
          fromName: actor.name,
          ts: Date.now(),
        });
        sendTo(targetWs, {
          type: 'club_invite_received',
          clubId: club.id,
          clubName: club.name,
          emblem: club.emblem,
          fromId: actor.playerId,
          fromName: actor.name,
        });
        return;
      }

      if (type === 'club_invite_response') {
        const clubId = sanitizeText(msg.clubId, 48);
        const accepted = Boolean(msg.accepted);
        const key = `${clubId}:${actor.playerId}`;
        const invite = pendingClubInvites.get(key);
        pendingClubInvites.delete(key);
        if (!invite || !accepted) return;
        const club = persisted.clubs.find((c) => c.id === clubId);
        if (!club || club.members.length >= 100 || actorLedger.clubId) return;
        club.members.push({
          playerId: actor.playerId,
          name: actor.name,
          role: 'member',
          joinedAt: new Date().toISOString(),
        });
        actorLedger.clubId = club.id;
        actorLedger.clubName = club.name;
        actorLedger.clubRole = 'member';
        actor.clubId = club.id;
        actor.clubName = club.name;
        schedulePersist();
        schedulePersistLedgers();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        sendTo(ws, { type: 'ledger_synced', updatedProfile: actorLedger });
        return;
      }

      if (type === 'club_kick' || type === 'club_set_role') {
        const club = actorLedger.clubId ? persisted.clubs.find((c) => c.id === actorLedger.clubId) : undefined;
        const myMember = club?.members.find((m) => m.playerId === actor.playerId);
        const targetId = sanitizeText(msg.targetId, 48);
        const targetMember = club?.members.find((m) => m.playerId === targetId);
        if (!club || !myMember || !targetMember || targetId === actor.playerId) return;

        if (type === 'club_kick') {
          const canKick =
            myMember.role === 'leader' ||
            (myMember.role === 'officer' && targetMember.role === 'member');
          if (!canKick) {
            sendTo(ws, { type: 'error', message: 'Insufficient Club permissions.' });
            return;
          }
          club.members = club.members.filter((m) => m.playerId !== targetId);
          const tl = playerLedgers.get(targetId);
          if (tl && tl.clubId === club.id) {
            tl.clubId = undefined;
            tl.clubName = undefined;
            tl.clubRole = undefined;
          }
          const to = players.get(targetId);
          if (to && to.clubId === club.id) {
            to.clubId = undefined;
            to.clubName = undefined;
            broadcastInstance(to.mapId, to.worldInstanceId, { type: 'player_updated', player: to });
          }
          sendTo(socketsByPlayer.get(targetId), { type: 'ledger_synced', updatedProfile: tl ?? null });
        } else {
          if (myMember.role !== 'leader') {
            sendTo(ws, { type: 'error', message: 'Only the Club Leader can assign roles.' });
            return;
          }
          const nextRole: ClubRole =
            msg.role === 'officer' ? 'officer' : msg.role === 'leader' ? 'leader' : 'member';
          if (nextRole === 'leader') {
            myMember.role = 'officer';
            actorLedger.clubRole = 'officer';
            club.leaderId = targetMember.playerId;
            club.leaderName = targetMember.name;
          }
          targetMember.role = nextRole;
          const tl = playerLedgers.get(targetId);
          if (tl) tl.clubRole = nextRole;
        }
        schedulePersist();
        schedulePersistLedgers();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        return;
      }

      if (type === 'club_announce') {
        if (!checkRate('social', 5, 10_000)) return;
        const club = actorLedger.clubId ? persisted.clubs.find((c) => c.id === actorLedger.clubId) : undefined;
        const myMember = club?.members.find((m) => m.playerId === actor.playerId);
        if (!club || !myMember || (myMember.role !== 'leader' && myMember.role !== 'officer')) {
          sendTo(ws, { type: 'error', message: 'Only Club Leaders or Officers can post announcements.' });
          return;
        }
        const text = sanitizeText(msg.text, 140);
        if (!text) return;
        club.announcement = {
          id: `cann_${crypto.randomUUID().slice(0, 8)}`,
          text,
          authorName: actor.name,
          ts: Date.now(),
        };
        const notice: ChatEntry = {
          id: crypto.randomUUID(),
          playerId: actor.playerId,
          name: actor.name,
          rank: actor.rank,
          text: `📢 [Club Notice] ${text}`,
          ts: Date.now(),
          kind: 'system',
          channel: 'club',
          clubId: club.id,
        };
        club.chat.push(notice);
        if (club.chat.length > 40) club.chat.splice(0, club.chat.length - 40);
        schedulePersist();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        for (const member of club.members) {
          const mLedger = playerLedgers.get(member.playerId);
          if (!mLedger?.blocked.includes(actor.playerId) && mLedger?.notificationPrefs?.clubChat !== false) {
            sendTo(socketsByPlayer.get(member.playerId), { type: 'chat_message', entry: notice });
          }
        }
        return;
      }

      // ── Dorm Competition & Affiliation ──
      if (type === 'dorm_select') {
        const dormId: DormId =
          msg.dormId === 'ra' ? 'ra' : msg.dormId === 'obelisk' ? 'obelisk' : 'slifer';
        actorLedger.dormAffiliation = dormId;
        actor.dormAffiliation = dormId;
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'dorm_competition_sync',
          dormCompetition: buildDormCompetitionPayload(actorLedger),
          updatedProfile: actorLedger,
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      if (type === 'dorm_claim_milestone') {
        const milestoneId = sanitizeText(msg.milestoneId, 32);
        const MILESTONES: Record<string, { threshold: number; dp: number; xp: number }> = {
          dorm_200: { threshold: 200, dp: 120, xp: 50 },
          dorm_500: { threshold: 500, dp: 250, xp: 100 },
          dorm_1000: { threshold: 1000, dp: 400, xp: 180 },
        };
        const m = MILESTONES[milestoneId];
        const dormId = toOnlineDormId(actorLedger.dormAffiliation);
        if (!m || persisted.dormScores[dormId].points < m.threshold) {
          sendTo(ws, { type: 'error', message: 'Dorm milestone threshold not yet reached.' });
          return;
        }
        const txId = `dorm:${milestoneId}`;
        if (hasProcessedTx(actorLedger, txId) || actorLedger.dormClaims.includes(milestoneId)) {
          sendTo(ws, { type: 'error', message: 'Dorm milestone already claimed.' });
          return;
        }
        actorLedger.dormClaims.push(milestoneId);
        actorLedger.onlineDp += m.dp;
        grantOnlineXp(actorLedger, m.xp);
        recordTransaction(actorLedger, txId, 'dorm_milestone', m.dp, m.xp, `Claimed ${dormId} milestone ${milestoneId}`);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'dorm_competition_sync',
          dormCompetition: buildDormCompetitionPayload(actorLedger),
          updatedProfile: actorLedger,
        });
        return;
      }

      if (type === 'dorm_weekly_claim') {
        const objectiveId = sanitizeText(msg.objectiveId, 48);
        const obj = ONLINE_DORM_OBJECTIVES.find((o) => o.id === objectiveId);
        if (!obj) {
          sendTo(ws, { type: 'error', message: 'Dorm weekly objective not found.' });
          return;
        }
        const { weeklyKey } = getActivityPeriodKeys();
        const key = `${weeklyKey}:${obj.id}`;
        const txId = `dorm_weekly:${key}`;
        if ((actorLedger.dormContributionPts ?? 0) < obj.requiredContrib) {
          sendTo(ws, {
            type: 'error',
            message: `Need ${obj.requiredContrib} personal Dorm contribution pts (currently ${actorLedger.dormContributionPts ?? 0}).`,
          });
          return;
        }
        if (actorLedger.dormWeeklyClaims.includes(key) || hasProcessedTx(actorLedger, txId)) {
          sendTo(ws, { type: 'error', message: 'Dorm weekly objective already claimed this week.' });
          return;
        }
        actorLedger.dormWeeklyClaims.push(key);
        actorLedger.onlineDp += obj.rewardDp;
        grantOnlineXp(actorLedger, obj.rewardXp);
        const dormId = toOnlineDormId(actorLedger.dormAffiliation);
        persisted.dormScores[dormId].points += 40;
        recordTransaction(actorLedger, txId, 'dorm_weekly', obj.rewardDp, obj.rewardXp, `Completed Dorm Objective: ${obj.title}`);
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersist();
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'dorm_weekly_claimed',
          objectiveId: obj.id,
          rewardDp: obj.rewardDp,
          rewardXp: obj.rewardXp,
          rewardDormPts: 40,
          dormCompetition: buildDormCompetitionPayload(actorLedger),
          updatedProfile: actorLedger,
        });
        return;
      }

      if (type === 'club_claim_challenge') {
        const challengeId = sanitizeText(msg.challengeId, 48);
        const club = actorLedger.clubId ? persisted.clubs.find((c) => c.id === actorLedger.clubId) : undefined;
        const ch = ONLINE_CLUB_CHALLENGES.find((c) => c.id === challengeId);
        if (!club || !ch) {
          sendTo(ws, { type: 'error', message: 'Club challenge not available.' });
          return;
        }
        const { weeklyKey } = getActivityPeriodKeys();
        const prog = club.challengeProgress?.[ch.id];
        if (!prog || prog.periodKey !== weeklyKey || prog.progress < ch.target) {
          sendTo(ws, { type: 'error', message: 'Club challenge target not yet completed.' });
          return;
        }
        if (prog.claimed) {
          sendTo(ws, { type: 'error', message: 'Club challenge already claimed for this week.' });
          return;
        }
        prog.claimed = true;
        club.clubPoints += ch.rewardClubPts;
        club.clubXp = (club.clubXp ?? 0) + ch.rewardClubXp;
        club.clubLevel = computeClubLevelFromXp(club.clubXp).level;
        recordClubActivity(club, `${actor.name} claimed Club Challenge "${ch.title}" (+${ch.rewardClubPts} Club Pts)!`);
        actorLedger.onlineDp += ch.rewardMemberDp;
        actorLedger.clubChallengesClaimedCount = (actorLedger.clubChallengesClaimedCount ?? 0) + 1;
        grantOnlineXp(actorLedger, 45);
        recordTransaction(
          actorLedger,
          `club_ch:${club.id}:${weeklyKey}:${ch.id}`,
          'club_challenge',
          ch.rewardMemberDp,
          45,
          `Claimed Club Challenge ${ch.title}`
        );
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersist();
        schedulePersistLedgers();
        broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
        sendTo(ws, {
          type: 'club_challenge_claimed',
          clubId: club.id,
          challengeId: ch.id,
          rewardClubXp: ch.rewardClubXp,
          rewardClubPts: ch.rewardClubPts,
          rewardMemberDp: ch.rewardMemberDp,
          clubs: buildClubsPayload(),
          updatedProfile: actorLedger,
        });
        return;
      }

      // ── World Events, Exhibitions & Spectator Cheering ──
      if (type === 'event_register' || type === 'event_cheer' || type === 'event_claim') {
        const eventId = sanitizeText(msg.eventId, 48);
        const windows = computeWorldEventScheduleWindows(Date.now());
        const win = windows.find((w) => w.def.id === eventId);
        if (!win) {
          sendTo(ws, { type: 'error', message: 'World event not found.' });
          return;
        }
        if (!persisted.eventStats[eventId]) {
          persisted.eventStats[eventId] = { participants: [], cheers: 0 };
        }
        const stat = persisted.eventStats[eventId];
        const winKey = `${eventId}:${getEventWindowKey(win.startsAt)}`;
        const part = actorLedger.eventParticipation[winKey] ?? {
          registered: false,
          cheered: false,
          claimed: false,
        };

        if (type === 'event_register') {
          if (!stat.participants.includes(actor.playerId)) {
            stat.participants.push(actor.playerId);
            persisted.dormScores[toOnlineDormId(actorLedger.dormAffiliation)].events += 1;
            if (actorLedger.clubId) {
              const club = persisted.clubs.find((c) => c.id === actorLedger.clubId);
              advanceClubChallenge(club, 'club_events', 1);
            }
          }
          if (!part.registered) {
            actorLedger.worldEventsJoined = (actorLedger.worldEventsJoined ?? 0) + 1;
          }
          part.registered = true;
          actorLedger.eventParticipation[winKey] = part;
          evaluateServerTitlesAndTracks(actorLedger, actor, ws);
          schedulePersist();
          schedulePersistLedgers();
          broadcastAll({ type: 'clubs_sync', clubs: buildClubsPayload() });
          sendTo(ws, {
            type: 'world_events_sync',
            worldEvents: buildWorldEventsPayload(actorLedger),
            dormCompetition: buildDormCompetitionPayload(actorLedger),
          });
          return;
        }

        if (type === 'event_cheer') {
          if (!checkRate('social', 10, 5000)) return;
          stat.cheers += 1;
          part.cheered = true;
          actorLedger.eventParticipation[winKey] = part;
          actorLedger.cheersGiven = (actorLedger.cheersGiven ?? 0) + 1;
          advanceOnlineActivity(actorLedger, 'attend_exhibition', 1);
          const txId = `event_cheer:${winKey}`;
          if (!hasProcessedTx(actorLedger, txId)) {
            grantOnlineXp(actorLedger, 15);
            recordTransaction(actorLedger, txId, 'event_cheer', 0, 15, `Cheered at ${win.def.title}`);
          }
          evaluateServerTitlesAndTracks(actorLedger, actor, ws);
          syncOnlineProfileToPlayer(actorLedger, actor);
          schedulePersist();
          schedulePersistLedgers();
          sendTo(ws, {
            type: 'world_events_sync',
            worldEvents: buildWorldEventsPayload(actorLedger),
            activities: buildActivitiesPayload(actorLedger),
            updatedProfile: actorLedger,
          });
          return;
        }

        if (type === 'event_claim') {
          if (!part.registered && !part.cheered) {
            sendTo(ws, { type: 'error', message: 'Join or cheer at the event before claiming participation rewards.' });
            return;
          }
          const txId = `event_claim:${winKey}`;
          if (hasProcessedTx(actorLedger, txId) || part.claimed) {
            sendTo(ws, { type: 'error', message: 'Event reward already claimed for this schedule window.' });
            return;
          }
          part.claimed = true;
          actorLedger.eventParticipation[winKey] = part;
          actorLedger.onlineDp += win.def.rewardDp;
          grantOnlineXp(actorLedger, win.def.rewardXp);
          persisted.dormScores[toOnlineDormId(actorLedger.dormAffiliation)].points += win.def.rewardDormPts;
          recordTransaction(
            actorLedger,
            txId,
            'event_reward',
            win.def.rewardDp,
            win.def.rewardXp,
            `Participated in ${win.def.title}`
          );
          evaluateServerTitlesAndTracks(actorLedger, actor, ws);
          syncOnlineProfileToPlayer(actorLedger, actor);
          schedulePersist();
          schedulePersistLedgers();
          sendTo(ws, {
            type: 'event_reward_claimed',
            eventId,
            rewardDp: win.def.rewardDp,
            rewardXp: win.def.rewardXp,
            worldEvents: buildWorldEventsPayload(actorLedger),
            dormCompetition: buildDormCompetitionPayload(actorLedger),
            updatedProfile: actorLedger,
          });
          return;
        }
      }

      if (type === 'exhibition_cheer') {
        if (!checkRate('social', 6, 6000)) return;
        const roomId = sanitizeText(msg.roomId, 48);
        const room = duelRooms.get(roomId);
        if (!room || room.status !== 'active') return;
        room.cheers += 1;
        actorLedger.cheersGiven = (actorLedger.cheersGiven ?? 0) + 1;
        const cheerLine = `📣 ${actor.name} cheered for the live match! (${room.cheers} cheers)`;
        room.commentary = [cheerLine, ...room.commentary].slice(0, 24);
        advanceOnlineActivity(actorLedger, 'attend_exhibition', 1);
        const txId = `exhibition_cheer:${room.id}`;
        if (!hasProcessedTx(actorLedger, txId)) {
          grantOnlineXp(actorLedger, 15);
          recordTransaction(actorLedger, txId, 'exhibition_cheer', 0, 15, `Cheered in ${room.hostName} vs ${room.guestName}`);
        }
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersistLedgers();
        const cheerPayload = {
          type: 'exhibition_cheered',
          roomId: room.id,
          cheers: room.cheers,
          fromName: actor.name,
          commentary: room.commentary,
        };
        sendTo(ws, {
          ...cheerPayload,
          activities: buildActivitiesPayload(actorLedger),
          updatedProfile: actorLedger,
        });
        broadcastSpectators(room.id, cheerPayload);
        sendTo(socketsByPlayer.get(room.hostId), cheerPayload);
        if (room.mode !== 'npc') sendTo(socketsByPlayer.get(room.guestId), cheerPayload);
        return;
      }

      // ── Island Exploration Spots (16 Walkable Zones + Co-op Bonus + Cosmetics) ──
      if (type === 'explore_claim') {
        const spotId = sanitizeText(msg.spotId, 48);
        const spot = ONLINE_EXPLORATION_SPOTS.find((s) => s.id === spotId);
        if (!spot) {
          sendTo(ws, { type: 'error', message: 'Exploration landmark not found.' });
          return;
        }
        if (actor.mapId !== spot.mapId) {
          sendTo(ws, { type: 'error', message: `Travel to ${spot.title} first to claim this discovery.` });
          return;
        }
        const txId = `explore:${spot.id}`;
        if (hasProcessedTx(actorLedger, txId) || actorLedger.discoveredSpots.includes(spot.id)) {
          sendTo(ws, { type: 'error', message: 'Exploration spot already discovered.' });
          return;
        }
        const nearbyShardIds = mapShardIndex.get(shardKey(actor.worldInstanceId, actor.mapId));
        const hasCoopPartner = nearbyShardIds
          ? Array.from(nearbyShardIds).some((pid) => pid !== actor.playerId)
          : false;
        const partyBonusDp = hasCoopPartner ? spot.partyBonusDp : 0;
        const totalDp = spot.rewardDp + partyBonusDp;

        actorLedger.discoveredSpots.push(spot.id);
        actorLedger.onlineDp += totalDp;
        grantOnlineXp(actorLedger, spot.rewardXp + (hasCoopPartner ? 20 : 0));
        if (spot.rewardTitle && !actorLedger.titles.includes(spot.rewardTitle)) {
          actorLedger.titles.push(spot.rewardTitle);
        }
        if (spot.rewardCosmetic && !actorLedger.unlockedCosmetics.includes(spot.rewardCosmetic)) {
          actorLedger.unlockedCosmetics.push(spot.rewardCosmetic);
        }
        advanceOnlineActivity(actorLedger, 'explore_spot', 1);
        if (hasCoopPartner) {
          advanceOnlineActivity(actorLedger, 'coop_explore', 1);
        }
        recordTransaction(
          actorLedger,
          txId,
          'exploration',
          totalDp,
          spot.rewardXp,
          `Discovered ${spot.title}${hasCoopPartner ? ' (Co-op Bonus)' : ''}`
        );
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'exploration_claimed',
          spotId: spot.id,
          rewardDp: totalDp,
          partyBonusDp,
          rewardXp: spot.rewardXp + (hasCoopPartner ? 20 : 0),
          rewardTitle: spot.rewardTitle ?? null,
          rewardCosmetic: spot.rewardCosmetic ?? null,
          updatedProfile: actorLedger,
          activities: buildActivitiesPayload(actorLedger),
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      // ── Online Hidden Scavenge Caches (25 Non-Repeatable Island Caches) ──
      if (type === 'scavenge_claim') {
        const cacheId = sanitizeText(msg.cacheId, 48);
        const cache = ONLINE_SCAVENGE_CACHES.find((c) => c.id === cacheId);
        if (!cache) {
          sendTo(ws, { type: 'error', message: 'Scavenge cache not found.' });
          return;
        }
        if (actor.mapId !== cache.mapId) {
          sendTo(ws, { type: 'error', message: `Travel to ${cache.mapId} to scavenge ${cache.name}.` });
          return;
        }
        const txId = `scavenge:${cache.id}`;
        if (hasProcessedTx(actorLedger, txId) || actorLedger.scavengedCaches.includes(cache.id)) {
          sendTo(ws, { type: 'error', message: 'Scavenge cache already claimed.' });
          return;
        }
        actorLedger.scavengedCaches.push(cache.id);
        actorLedger.onlineDp += cache.rewardDp;
        grantOnlineXp(actorLedger, cache.rewardXp);
        recordTransaction(
          actorLedger,
          txId,
          'scavenge_claim',
          cache.rewardDp,
          cache.rewardXp,
          `Scavenged ${cache.name} (${cache.rarity})`
        );
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        upsertLeaderboardFromLedger(actorLedger);
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'scavenge_claimed',
          cacheId: cache.id,
          cacheName: cache.name,
          rarity: cache.rarity,
          rewardDp: cache.rewardDp,
          rewardXp: cache.rewardXp,
          updatedProfile: actorLedger,
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      // ── Authoritative Title & Reward Loadout Equip Validation ──
      if (type === 'title_equip') {
        const nextTitleRaw = typeof msg.title === 'string' ? sanitizeText(msg.title, 48) : undefined;
        const nextTitleFx = typeof msg.titleFx === 'string' ? sanitizeText(msg.titleFx, 40) : undefined;
        const nextFrame = typeof msg.profileFrame === 'string' ? sanitizeText(msg.profileFrame, 40) : undefined;
        const nextSleeve = typeof msg.cardSleeve === 'string' ? sanitizeText(msg.cardSleeve, 40) : undefined;
        const nextDeckBox = typeof msg.deckBox === 'string' ? sanitizeText(msg.deckBox, 40) : undefined;
        const nextPose = typeof msg.showcasePose === 'string' ? sanitizeText(msg.showcasePose, 40) : undefined;

        if (nextTitleRaw !== undefined) {
          const defById = TITLE_BY_ID[nextTitleRaw];
          const defByName = TITLE_BY_NAME[nextTitleRaw];
          const resolvedName = defById?.name ?? defByName?.name ?? nextTitleRaw;
          const resolvedId = defById?.id ?? defByName?.id;
          const isEarned =
            resolvedName === 'Academy Challenger' ||
            actorLedger.titles.includes(resolvedName) ||
            (resolvedId ? Boolean(actorLedger.acquiredTitles?.[resolvedId]) : false);
          if (!isEarned) {
            sendTo(ws, { type: 'error', message: `Title "${resolvedName}" is not unlocked on your Online ledger.` });
            return;
          }
          actorLedger.title = resolvedName;
          if (!actorLedger.titles.includes(resolvedName)) actorLedger.titles.push(resolvedName);
        }

        const validateLoadoutItem = (
          kind: 'title_fx' | 'profile_frame' | 'card_sleeve' | 'deck_box' | 'pose',
          id: string | undefined,
          defaultId: string,
          validDict: Record<string, unknown>
        ): string | null => {
          if (id === undefined) return null;
          if (!validDict[id]) return `Unknown ${kind.replace('_', ' ')} selection.`;
          if (id === defaultId) return null;
          const unlockedKey = `${kind}:${id}`;
          if (!actorLedger.unlockedCosmetics.includes(unlockedKey)) {
            return `${kind.replace('_', ' ')} "${id}" is not unlocked on your Online ledger.`;
          }
          return null;
        };

        const loadoutErr =
          validateLoadoutItem('title_fx', nextTitleFx, 'none', TITLE_TREATMENTS) ||
          validateLoadoutItem('profile_frame', nextFrame, 'standard_steel', PROFILE_FRAMES) ||
          validateLoadoutItem('card_sleeve', nextSleeve, 'classic_walnut', CARD_SLEEVES) ||
          validateLoadoutItem('deck_box', nextDeckBox, 'academy_standard', DECK_BOXES) ||
          validateLoadoutItem('pose', nextPose, 'academy_salute', SHOWCASE_POSES);

        if (loadoutErr) {
          sendTo(ws, { type: 'error', message: loadoutErr });
          return;
        }

        if (nextTitleFx !== undefined) actorLedger.equippedTitleFx = nextTitleFx;
        if (nextFrame !== undefined) actorLedger.equippedProfileFrame = nextFrame;
        if (nextSleeve !== undefined) actorLedger.equippedCardSleeve = nextSleeve;
        if (nextDeckBox !== undefined) actorLedger.equippedDeckBox = nextDeckBox;
        if (nextPose !== undefined) actorLedger.equippedShowcasePose = nextPose;

        actorLedger.updatedAt = new Date().toISOString();
        syncOnlineProfileToPlayer(actorLedger, actor);
        upsertLeaderboardFromLedger(actorLedger);
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'title_loadout_updated',
          updatedProfile: actorLedger,
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      if (type === 'activity_claim') {
        const activityId = sanitizeText(msg.activityId, 48);
        const def = ONLINE_ACTIVITIES.find((a) => a.id === activityId);
        if (!def) {
          sendTo(ws, { type: 'error', message: 'Activity not found.' });
          return;
        }
        const { dailyKey, weeklyKey } = getActivityPeriodKeys();
        const periodKey = def.cadence === 'daily' ? dailyKey : weeklyKey;
        const key = `${periodKey}:${def.id}`;
        const cur = actorLedger.activityProgress[key];
        if (!cur || cur.progress < def.target) {
          sendTo(ws, { type: 'error', message: 'Activity objective not yet completed.' });
          return;
        }
        const txId = `activity:${key}`;
        if (cur.claimed || hasProcessedTx(actorLedger, txId)) {
          sendTo(ws, { type: 'error', message: 'Activity reward already claimed.' });
          return;
        }
        cur.claimed = true;
        actorLedger.onlineDp += def.rewardDp;
        grantOnlineXp(actorLedger, def.rewardXp);
        const dormId = toOnlineDormId(actorLedger.dormAffiliation);
        persisted.dormScores[dormId].points += def.rewardDormPts;
        recordTransaction(actorLedger, txId, `activity_${def.cadence}`, def.rewardDp, def.rewardXp, `Completed ${def.title}`);
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersist();
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'activity_claimed',
          activityId: def.id,
          rewardDp: def.rewardDp,
          rewardXp: def.rewardXp,
          rewardDormPts: def.rewardDormPts,
          activities: buildActivitiesPayload(actorLedger),
          dormCompetition: buildDormCompetitionPayload(actorLedger),
          updatedProfile: actorLedger,
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      if (type === 'notifications_update') {
        const n = (typeof msg.prefs === 'object' && msg.prefs ? msg.prefs : {}) as Partial<NotificationPreferences>;
        actorLedger.notificationPrefs = {
          challenges: typeof n.challenges === 'boolean' ? n.challenges : actorLedger.notificationPrefs.challenges,
          trades: typeof n.trades === 'boolean' ? n.trades : actorLedger.notificationPrefs.trades,
          clubChat: typeof n.clubChat === 'boolean' ? n.clubChat : actorLedger.notificationPrefs.clubChat,
          events: typeof n.events === 'boolean' ? n.events : actorLedger.notificationPrefs.events,
          party: typeof n.party === 'boolean' ? n.party : actorLedger.notificationPrefs.party,
          exhibitions: typeof n.exhibitions === 'boolean' ? n.exhibitions : actorLedger.notificationPrefs.exhibitions,
        };
        schedulePersistLedgers();
        sendTo(ws, { type: 'notifications_updated', prefs: actorLedger.notificationPrefs });
        return;
      }

      // ── Online Tournaments (Live-Match Backed: 2-8 Players, Ruleset-Aware) ──
      if (type === 'tournament_create') {
        const title = sanitizeText(msg.title, 48) || `${actor.name}'s Circuit Bracket`;
        const format: OnlineTournamentFormat =
          msg.format === 'best_of_three'
            ? 'best_of_three'
            : msg.format === 'round_robin'
              ? 'round_robin'
              : 'single_elimination';
        const rawRuleset = sanitizeText(msg.rulesetId, 32) as OnlineRulesetId;
        const rulesetId: OnlineRulesetId = ONLINE_COMPETITIVE_RULESETS[rawRuleset]
          ? rawRuleset
          : format === 'best_of_three'
            ? 'best_of_three'
            : 'standard_8000';
        const venueId = sanitizeText(msg.venueId, 32) || 'world_summit_hall';
        const lobby: OnlineTournamentLobby = {
          id: `tour_${crypto.randomUUID().slice(0, 8)}`,
          title,
          format,
          rulesetId,
          venueId,
          hostId: actor.playerId,
          hostName: actor.name,
          status: 'waiting',
          participants: [{ playerId: actor.playerId, name: actor.name, division: actor.division }],
          matches: [],
          createdAt: Date.now(),
        };
        onlineTournaments.set(lobby.id, lobby);
        broadcastAll({
          type: 'online_tournaments_list',
          tournaments: Array.from(onlineTournaments.values()),
        });
        return;
      }

      if (type === 'tournament_join') {
        const tournamentId = sanitizeText(msg.tournamentId, 48);
        const lobby = onlineTournaments.get(tournamentId);
        if (!lobby || lobby.status !== 'waiting') {
          sendTo(ws, { type: 'error', message: 'Tournament lobby is not open.' });
          return;
        }
        const maxEntrants = 8;
        if (!lobby.participants.some((p) => p.playerId === actor.playerId) && lobby.participants.length < maxEntrants) {
          lobby.participants.push({
            playerId: actor.playerId,
            name: actor.name,
            division: actor.division,
          });
        }
        if (lobby.participants.length >= maxEntrants) {
          lobby.status = 'in_progress';
          const built = buildTournamentMatches(lobby.participants, lobby.format);
          lobby.matches = built.matches;
          lobby.standings = built.standings;
          addAnnouncement(
            `${lobby.title} Bracket Locked!`,
            `${lobby.participants.map((x) => x.name).join(' · ')} enter the live tournament!`,
            lobby.venueId
          );
        }
        broadcastAll({
          type: 'online_tournaments_list',
          tournaments: Array.from(onlineTournaments.values()),
        });
        return;
      }

      if (type === 'tournament_start') {
        const tournamentId = sanitizeText(msg.tournamentId, 48);
        const lobby = onlineTournaments.get(tournamentId);
        if (!lobby || lobby.hostId !== actor.playerId || lobby.status !== 'waiting') return;
        if (lobby.participants.length < 2) {
          sendTo(ws, { type: 'error', message: 'Need at least 2 real duelists to start.' });
          return;
        }
        lobby.status = 'in_progress';
        const built = buildTournamentMatches(lobby.participants, lobby.format);
        lobby.matches = built.matches;
        lobby.standings = built.standings;
        addAnnouncement(
          `${lobby.title} Underway!`,
          `${lobby.participants.map((x) => x.name).join(' · ')} clash in ${lobby.format.replace(/_/g, ' ')}!`,
          lobby.venueId
        );
        broadcastAll({
          type: 'online_tournaments_list',
          tournaments: Array.from(onlineTournaments.values()),
        });
        return;
      }

      if (type === 'tournament_forfeit') {
        const tournamentId = sanitizeText(msg.tournamentId, 48);
        const lobby = onlineTournaments.get(tournamentId);
        if (!lobby) return;
        if (lobby.status === 'waiting') {
          lobby.participants = lobby.participants.filter((p) => p.playerId !== actor.playerId);
          if (lobby.participants.length === 0) {
            onlineTournaments.delete(lobby.id);
          } else if (lobby.hostId === actor.playerId) {
            lobby.hostId = lobby.participants[0].playerId;
            lobby.hostName = lobby.participants[0].name;
          }
          broadcastAll({
            type: 'online_tournaments_list',
            tournaments: Array.from(onlineTournaments.values()),
          });
          return;
        }
        if (lobby.status === 'in_progress') {
          for (const m of lobby.matches) {
            if (m.status === 'active' && (m.playerAId === actor.playerId || m.playerBId === actor.playerId)) {
              const oppId = m.playerAId === actor.playerId ? m.playerBId : m.playerAId;
              const oppName = m.playerAId === actor.playerId ? m.playerB : m.playerA;
              if (m.duelRoomId) {
                const room = duelRooms.get(m.duelRoomId);
                if (room && room.status === 'active' && oppId) {
                  finalizeDuelRoom(room, oppId, `${actor.name} forfeited tournament match`);
                }
              } else if (oppId && oppName && oppName !== 'BYE' && oppName !== 'TBD') {
                resolveTournamentMatchWinner(lobby, m, oppId, oppName);
              }
            }
          }
          broadcastAll({
            type: 'online_tournaments_list',
            tournaments: Array.from(onlineTournaments.values()),
          });
        }
        return;
      }

      if (type === 'tournament_launch_match') {
        const tournamentId = sanitizeText(msg.tournamentId, 48);
        const matchId = sanitizeText(msg.matchId, 24);
        const lobby = onlineTournaments.get(tournamentId);
        if (!lobby || lobby.status !== 'in_progress') {
          sendTo(ws, { type: 'error', message: 'Tournament is not active.' });
          return;
        }
        const m = lobby.matches.find((x) => x.id === matchId);
        if (!m || m.status !== 'active' || m.duelRoomId) {
          sendTo(ws, { type: 'error', message: 'Bracket match already launched or finished.' });
          return;
        }
        if (actor.playerId !== m.playerAId && actor.playerId !== m.playerBId && actor.playerId !== lobby.hostId) {
          sendTo(ws, { type: 'error', message: 'Only bracket match participants or host can launch.' });
          return;
        }
        const pA = m.playerAId ? players.get(m.playerAId) : undefined;
        const pB = m.playerBId ? players.get(m.playerBId) : undefined;
        if (!pA || !pB) {
          sendTo(ws, { type: 'error', message: 'Both bracket players must be online to start.' });
          return;
        }
        if (pA.status !== 'lobby' || pB.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Both bracket players must be free in lobby.' });
          return;
        }
        const rulesetId: OnlineRulesetId =
          lobby.rulesetId && ONLINE_COMPETITIVE_RULESETS[lobby.rulesetId]
            ? lobby.rulesetId
            : lobby.format === 'best_of_three'
              ? 'best_of_three'
              : 'standard_8000';
        const rulesetDef = ONLINE_COMPETITIVE_RULESETS[rulesetId];
        const deckACheck = validateAndFetchDeck(
          actor.playerId === pA.playerId ? msg.deck : undefined,
          rulesetDef.format,
          pA.playerId,
          rulesetId
        );
        if (!deckACheck.ok) {
          sendTo(ws, { type: 'error', message: `${pA.name}: ${deckACheck.error}` });
          return;
        }
        const deckBCheck = validateAndFetchDeck(
          actor.playerId === pB.playerId ? msg.deck : undefined,
          rulesetDef.format,
          pB.playerId,
          rulesetId
        );
        if (!deckBCheck.ok) {
          sendTo(ws, { type: 'error', message: `${pB.name}: ${deckBCheck.error}` });
          return;
        }
        const room = launchAuthoritativeDuelRoom({
          host: pA,
          guest: pB,
          hostDeck: deckACheck.deck,
          guestDeck: deckBCheck.deck,
          mode: '1v1',
          matchKind: 'tournament',
          rulesetId,
          bestOf: lobby.format === 'best_of_three' || rulesetDef.bestOf === 3 ? 3 : 1,
          lpMode: rulesetDef.lpMode,
          format: rulesetDef.format,
          venueId: lobby.venueId,
          tournamentRef: { tournamentId: lobby.id, matchId: m.id },
        });
        m.duelRoomId = room.id;
        broadcastAll({
          type: 'online_tournaments_list',
          tournaments: Array.from(onlineTournaments.values()),
        });
        return;
      }

      // ── Seasonal Challenge Claim ──
      if (type === 'season_claim_reward') {
        const challengeId = sanitizeText(msg.challengeId, 48);
        const def = ACTIVE_SEASON.challenges.find((c) => c.id === challengeId);
        if (!def) {
          sendTo(ws, { type: 'error', message: 'Seasonal challenge not found.' });
          return;
        }
        const prog = actorLedger.seasonChallenges[challengeId];
        if (!prog || prog.progress < def.target) {
          sendTo(ws, { type: 'error', message: 'Challenge requirements not yet completed.' });
          return;
        }
        const txId = `season:${ACTIVE_SEASON.id}:${challengeId}`;
        if (prog.claimed || hasProcessedTx(actorLedger, txId)) {
          sendTo(ws, { type: 'error', message: 'Reward already claimed.' });
          return;
        }
        prog.claimed = true;
        actorLedger.seasonPoints += def.rewardPts;
        actorLedger.onlineDp += def.rewardDp;
        grantOnlineXp(actorLedger, 40);
        recordTransaction(actorLedger, txId, 'season_reward', def.rewardDp, 40, `Claimed ${def.title}`);
        if (def.rewardTitle && !actorLedger.titles.includes(def.rewardTitle)) {
          actorLedger.titles.push(def.rewardTitle);
        }
        if (def.rewardCosmetic && !actorLedger.achievements.includes(challengeId)) {
          actorLedger.achievements.push(challengeId);
        }
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        upsertLeaderboardFromLedger(actorLedger);
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'season_reward_claimed',
          challengeId,
          rewardPts: def.rewardPts,
          rewardDp: def.rewardDp,
          rewardTitle: def.rewardTitle ?? null,
          rewardCosmetic: def.rewardCosmetic ?? null,
          updatedProfile: actorLedger,
          season: buildSeasonStatePayload(actorLedger),
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        return;
      }

      if (type === 'season_claim_tier') {
        const divisionId = sanitizeText(msg.divisionId, 48);
        const tier = ONLINE_RANK_TIERS.find((t) => t.divisionId === divisionId);
        if (!tier) {
          sendTo(ws, { type: 'error', message: 'Ranked tier milestone not found.' });
          return;
        }
        if (actorLedger.rp < tier.minRp) {
          sendTo(ws, { type: 'error', message: `Need ${tier.minRp} RP to unlock ${tier.tierLabel} rewards.` });
          return;
        }
        const txId = `tier:${ACTIVE_SEASON.id}:${tier.divisionId}`;
        if (actorLedger.seasonTierClaims.includes(tier.divisionId) || hasProcessedTx(actorLedger, txId)) {
          sendTo(ws, { type: 'error', message: 'Rank tier reward already claimed.' });
          return;
        }
        actorLedger.seasonTierClaims.push(tier.divisionId);
        actorLedger.onlineDp += tier.rewardDp;
        grantOnlineXp(actorLedger, 60);
        if (tier.rewardTitle && !actorLedger.titles.includes(tier.rewardTitle)) {
          actorLedger.titles.push(tier.rewardTitle);
        }
        if (tier.rewardCosmetic && !actorLedger.unlockedCosmetics.includes(tier.rewardCosmetic)) {
          actorLedger.unlockedCosmetics.push(tier.rewardCosmetic);
        }
        recordTransaction(actorLedger, txId, 'season_tier', tier.rewardDp, 60, `Claimed ${tier.tierLabel} tier rewards`);
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        schedulePersistLedgers();
        sendTo(ws, {
          type: 'season_tier_claimed',
          divisionId: tier.divisionId,
          rewardDp: tier.rewardDp,
          rewardTitle: tier.rewardTitle ?? null,
          rewardCosmetic: tier.rewardCosmetic ?? null,
          updatedProfile: actorLedger,
        });
        return;
      }

      if (type === 'leaderboard_query') {
        const rawCat = sanitizeText(msg.category, 24) as OnlineLeaderboardCategory;
        const validCats: OnlineLeaderboardCategory[] = ['ranked', 'tournaments', 'streaks', 'dorms', 'clubs', 'events'];
        const category: OnlineLeaderboardCategory = validCats.includes(rawCat) ? rawCat : 'ranked';
        sendTo(ws, {
          type: 'leaderboard_data',
          category,
          entries: buildCategoryLeaderboard(category),
        });
        return;
      }

      // ── Matchmaking with Rulesets, MMR Tolerance & Accept/Decline Gate ──
      if (type === 'matchmaking_join') {
        if (actor.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Finish your current match or trade before queueing.' });
          return;
        }
        const rawMode = msg.queueMode;
        const queueMode: MatchmakingQueueMode =
          rawMode === '1v1_ranked' || rawMode === 'tag_coop' ? rawMode : '1v1_casual';
        const rawRuleset = sanitizeText(msg.rulesetId, 32) as OnlineRulesetId;
        const rulesetId: OnlineRulesetId = ONLINE_COMPETITIVE_RULESETS[rawRuleset]
          ? rawRuleset
          : queueMode === 'tag_coop'
            ? 'tag_coop'
            : 'standard_8000';
        const rulesetDef = ONLINE_COMPETITIVE_RULESETS[rulesetId];
        const format: DeckFormat =
          queueMode === '1v1_ranked' || rulesetDef.format === 'competitive' || msg.format === 'competitive'
            ? 'competitive'
            : 'casual';
        const deckCheck = validateAndFetchDeck(msg.deck, format, actor.playerId, rulesetId);
        if (!deckCheck.ok) {
          sendTo(ws, { type: 'error', message: deckCheck.error });
          return;
        }

        const myEntry: MatchmakingEntry = {
          playerId: actor.playerId,
          queueMode,
          format,
          rulesetId,
          deck: deckCheck.deck,
          mmr: actorLedger.mmr,
          joinedAt: Date.now(),
        };
        matchmakingQueue.set(actor.playerId, myEntry);

        const now = Date.now();
        const candidates = Array.from(matchmakingQueue.values())
          .filter((e) => e.queueMode === queueMode && e.rulesetId === rulesetId && e.playerId !== actor.playerId)
          .sort((a, b) => a.joinedAt - b.joinedAt);

        const peerEntry = candidates.find((e) => {
          const p = players.get(e.playerId);
          if (!p || p.status !== 'lobby' || !socketsByPlayer.has(e.playerId)) return false;
          if (isBlockedBetween(actor.playerId, e.playerId)) return false;
          if (queueMode !== '1v1_ranked') return true;
          const maxWait = Math.max(now - e.joinedAt, 0);
          const tolerance = maxWait >= 30_000 ? 10_000 : 150 + Math.floor(maxWait / 5000) * 75;
          return Math.abs(e.mmr - myEntry.mmr) <= tolerance;
        });

        if (peerEntry) {
          matchmakingQueue.delete(actor.playerId);
          matchmakingQueue.delete(peerEntry.playerId);
          const peer = players.get(peerEntry.playerId)!;
          const peerWs = socketsByPlayer.get(peerEntry.playerId)!;
          const proposalId = `match_${crypto.randomUUID().slice(0, 8)}`;

          const timer = setTimeout(() => {
            const prop = pendingMatches.get(proposalId);
            if (!prop) return;
            pendingMatches.delete(proposalId);
            sendTo(socketsByPlayer.get(prop.entryA.playerId), {
              type: 'matchmaking_declined',
              reason: 'Match ready confirmation timed out.',
            });
            sendTo(socketsByPlayer.get(prop.entryB.playerId), {
              type: 'matchmaking_declined',
              reason: 'Match ready confirmation timed out.',
            });
          }, 15_000);

          const proposal: PendingMatchProposal = {
            id: proposalId,
            queueMode,
            format,
            rulesetId,
            entryA: peerEntry,
            entryB: myEntry,
            accepted: new Set<string>(),
            timer,
          };
          pendingMatches.set(proposalId, proposal);

          sendTo(peerWs, {
            type: 'matchmaking_found',
            proposalId,
            queueMode,
            format,
            rulesetId,
            opponentName: actor.name,
            opponentRank: actor.rank,
            opponentMmr: actor.mmr,
          });
          sendTo(ws, {
            type: 'matchmaking_found',
            proposalId,
            queueMode,
            format,
            rulesetId,
            opponentName: peer.name,
            opponentRank: peer.rank,
            opponentMmr: peer.mmr,
          });
        } else {
          sendTo(ws, { type: 'matchmaking_status', status: buildMatchmakingStatus(actor.playerId) });
        }
        return;
      }

      if (type === 'matchmaking_accept') {
        const proposalId = sanitizeText(msg.proposalId, 48);
        const accepted = Boolean(msg.accepted);
        const prop = pendingMatches.get(proposalId);
        if (!prop) return;
        if (prop.entryA.playerId !== actor.playerId && prop.entryB.playerId !== actor.playerId) return;

        if (!accepted) {
          clearTimeout(prop.timer);
          pendingMatches.delete(proposalId);
          const otherEntry = prop.entryA.playerId === actor.playerId ? prop.entryB : prop.entryA;
          if (players.get(otherEntry.playerId)?.status === 'lobby') {
            matchmakingQueue.set(otherEntry.playerId, otherEntry);
          }
          sendTo(socketsByPlayer.get(otherEntry.playerId), {
            type: 'matchmaking_declined',
            reason: `${actor.name} declined the match. Returned to queue.`,
          });
          sendTo(socketsByPlayer.get(otherEntry.playerId), {
            type: 'matchmaking_status',
            status: buildMatchmakingStatus(otherEntry.playerId),
          });
          sendTo(ws, { type: 'matchmaking_status', status: buildMatchmakingStatus(actor.playerId) });
          return;
        }

        prop.accepted.add(actor.playerId);
        if (prop.accepted.has(prop.entryA.playerId) && prop.accepted.has(prop.entryB.playerId)) {
          clearTimeout(prop.timer);
          pendingMatches.delete(proposalId);
          const pA = players.get(prop.entryA.playerId);
          const pB = players.get(prop.entryB.playerId);
          if (!pA || !pB || pA.status !== 'lobby' || pB.status !== 'lobby') {
            sendTo(ws, { type: 'error', message: 'Match could not start — opponent unavailable.' });
            return;
          }
          const mode: '1v1' | 'tag' = prop.queueMode === 'tag_coop' ? 'tag' : '1v1';
          const rulesetDef = ONLINE_COMPETITIVE_RULESETS[prop.rulesetId];
          const lpMode: 4000 | 8000 | 16000 = mode === 'tag' ? 16000 : rulesetDef.lpMode;
          const matchKind =
            mode === 'tag' ? 'tag' : prop.queueMode === '1v1_ranked' ? 'ranked' : 'casual';
          launchAuthoritativeDuelRoom({
            host: pA,
            guest: pB,
            hostDeck: prop.entryA.deck,
            guestDeck: prop.entryB.deck,
            mode,
            matchKind,
            rulesetId: prop.rulesetId,
            bestOf: rulesetDef.bestOf,
            lpMode,
            format: prop.format,
            venueId: 'world_summit_hall',
          });
        }
        return;
      }

      if (type === 'matchmaking_leave') {
        matchmakingQueue.delete(actor.playerId);
        sendTo(ws, { type: 'matchmaking_status', status: buildMatchmakingStatus(actor.playerId) });
        return;
      }

      // ── Private Room Codes ──
      if (type === 'private_duel_create') {
        if (actor.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Finish your active duel or trade first.' });
          return;
        }
        const mode: '1v1' | 'tag' = msg.mode === 'tag' ? 'tag' : '1v1';
        const rawRuleset = sanitizeText(msg.rulesetId, 32) as OnlineRulesetId;
        const rulesetId: OnlineRulesetId = ONLINE_COMPETITIVE_RULESETS[rawRuleset]
          ? rawRuleset
          : mode === 'tag'
            ? 'tag_coop'
            : 'standard_8000';
        const rulesetDef = ONLINE_COMPETITIVE_RULESETS[rulesetId];
        const lpMode: 4000 | 8000 | 16000 =
          mode === 'tag' || msg.lpMode === 16000
            ? 16000
            : msg.lpMode === 4000 || rulesetDef.lpMode === 4000
              ? 4000
              : 8000;
        const format: DeckFormat =
          msg.format === 'competitive' || rulesetDef.format === 'competitive' ? 'competitive' : 'casual';
        const deckCheck = validateAndFetchDeck(msg.deck, format, actor.playerId, rulesetId);
        if (!deckCheck.ok) {
          sendTo(ws, { type: 'error', message: deckCheck.error });
          return;
        }
        const code = crypto.randomBytes(3).toString('hex').toUpperCase();
        privateLobbies.set(code, {
          code,
          hostId: actor.playerId,
          hostName: actor.name,
          mode,
          lpMode,
          format,
          rulesetId,
          deck: deckCheck.deck,
          venueId: sanitizeText(msg.venueId, 32) || 'world_summit_hall',
          createdAt: Date.now(),
        });
        sendTo(ws, { type: 'private_duel_created', code, mode, lpMode, format, rulesetId });
        return;
      }

      if (type === 'private_duel_join') {
        if (actor.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Finish your active duel or trade first.' });
          return;
        }
        const code = sanitizeText(msg.code, 12).toUpperCase();
        const lobby = privateLobbies.get(code);
        if (!lobby) {
          sendTo(ws, { type: 'error', message: 'Private duel room code not found.' });
          return;
        }
        if (lobby.hostId === actor.playerId) {
          sendTo(ws, { type: 'error', message: 'Cannot join your own private room code.' });
          return;
        }
        if (isBlockedBetween(actor.playerId, lobby.hostId)) {
          sendTo(ws, { type: 'error', message: 'Cannot join this private room.' });
          return;
        }
        const host = players.get(lobby.hostId);
        if (!host || host.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Private room host is currently unavailable.' });
          return;
        }
        const guestDeckCheck = validateAndFetchDeck(msg.deck, lobby.format, actor.playerId, lobby.rulesetId);
        if (!guestDeckCheck.ok) {
          sendTo(ws, { type: 'error', message: guestDeckCheck.error });
          return;
        }
        privateLobbies.delete(code);
        launchAuthoritativeDuelRoom({
          host,
          guest: actor,
          hostDeck: lobby.deck,
          guestDeck: guestDeckCheck.deck,
          mode: lobby.mode,
          matchKind: 'private',
          rulesetId: lobby.rulesetId,
          bestOf: ONLINE_COMPETITIVE_RULESETS[lobby.rulesetId].bestOf,
          lpMode: lobby.lpMode,
          format: lobby.format,
          venueId: lobby.venueId,
        });
        return;
      }

      // ── Direct Challenges & Rematch ──
      if (type === 'duel_challenge') {
        if (!checkRate('duel', 12, 5000)) return;
        const targetId = sanitizeText(msg.targetId, 48);
        const target = players.get(targetId);
        const targetWs = socketsByPlayer.get(targetId);
        const targetLedger = playerLedgers.get(targetId);
        if (!target || !targetWs || targetId === actor.playerId) {
          sendTo(ws, { type: 'error', message: 'Target duelist is no longer available.' });
          return;
        }
        if (isBlockedBetween(actor.playerId, targetId)) {
          sendTo(ws, { type: 'error', message: 'Cannot challenge this player.' });
          return;
        }
        if (targetLedger && !targetLedger.privacy.allowChallenges) {
          sendTo(ws, { type: 'error', message: `${target.name} has disabled direct duel challenges.` });
          return;
        }
        if (target.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: `${target.name} is already busy.` });
          return;
        }
        const mode: '1v1' | 'tag' = msg.mode === 'tag' ? 'tag' : '1v1';
        const rawRuleset = sanitizeText(msg.rulesetId, 32) as OnlineRulesetId;
        const rulesetId: OnlineRulesetId = ONLINE_COMPETITIVE_RULESETS[rawRuleset]
          ? rawRuleset
          : mode === 'tag'
            ? 'tag_coop'
            : 'standard_8000';
        const rulesetDef = ONLINE_COMPETITIVE_RULESETS[rulesetId];
        const lpMode: 4000 | 8000 | 16000 =
          mode === 'tag' || msg.lpMode === 16000
            ? 16000
            : msg.lpMode === 4000 || rulesetDef.lpMode === 4000
              ? 4000
              : 8000;
        const format: DeckFormat =
          msg.format === 'competitive' || rulesetDef.format === 'competitive' ? 'competitive' : 'casual';
        const deckCheck = validateAndFetchDeck(msg.deck, format, actor.playerId, rulesetId);
        if (!deckCheck.ok) {
          sendTo(ws, { type: 'error', message: deckCheck.error });
          return;
        }
        const roomId = `duel_${crypto.randomUUID().slice(0, 8)}`;
        sendTo(targetWs, {
          type: 'duel_invite',
          roomId,
          fromId: actor.playerId,
          fromName: actor.name,
          fromRank: actor.rank,
          fromAppearance: actor.appearance,
          fromDeck: deckCheck.deck,
          mode,
          lpMode,
          format,
          rulesetId,
        });
        return;
      }

      if (type === 'duel_response') {
        const fromId = sanitizeText(msg.fromId, 48);
        const roomId = sanitizeText(msg.roomId, 48) || `duel_${crypto.randomUUID().slice(0, 8)}`;
        const accepted = Boolean(msg.accepted);
        const mode: '1v1' | 'tag' = msg.mode === 'tag' ? 'tag' : '1v1';
        const rawRuleset = sanitizeText(msg.rulesetId, 32) as OnlineRulesetId;
        const rulesetId: OnlineRulesetId = ONLINE_COMPETITIVE_RULESETS[rawRuleset]
          ? rawRuleset
          : mode === 'tag'
            ? 'tag_coop'
            : 'standard_8000';
        const rulesetDef = ONLINE_COMPETITIVE_RULESETS[rulesetId];
        const lpMode: 4000 | 8000 | 16000 =
          mode === 'tag' || msg.lpMode === 16000
            ? 16000
            : msg.lpMode === 4000 || rulesetDef.lpMode === 4000
              ? 4000
              : 8000;
        const format: DeckFormat =
          msg.format === 'competitive' || rulesetDef.format === 'competitive' ? 'competitive' : 'casual';
        const venueId = sanitizeText(msg.venueId, 32) || 'world_summit_hall';
        const challenger = players.get(fromId);
        const challengerWs = socketsByPlayer.get(fromId);
        if (!challenger || !challengerWs) {
          sendTo(ws, { type: 'error', message: 'Challenger disconnected.' });
          return;
        }
        if (isBlockedBetween(actor.playerId, challenger.playerId)) {
          sendTo(ws, { type: 'error', message: 'Cannot duel due to block settings.' });
          return;
        }
        if (!accepted) {
          sendTo(challengerWs, { type: 'duel_declined', byName: actor.name });
          return;
        }
        if (challenger.status !== 'lobby' || actor.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'One of the duelists is already in another activity.' });
          return;
        }
        const hostDeckCheck = validateAndFetchDeck(msg.fromDeck, format, challenger.playerId, rulesetId);
        if (!hostDeckCheck.ok) {
          sendTo(ws, { type: 'error', message: `${challenger.name}: ${hostDeckCheck.error}` });
          return;
        }
        const guestDeckCheck = validateAndFetchDeck(msg.deck, format, actor.playerId, rulesetId);
        if (!guestDeckCheck.ok) {
          sendTo(ws, { type: 'error', message: guestDeckCheck.error });
          return;
        }
        launchAuthoritativeDuelRoom({
          roomId,
          host: challenger,
          guest: actor,
          hostDeck: hostDeckCheck.deck,
          guestDeck: guestDeckCheck.deck,
          mode,
          matchKind: mode === 'tag' ? 'tag' : format === 'competitive' ? 'ranked' : 'casual',
          rulesetId,
          bestOf: rulesetDef.bestOf,
          lpMode,
          format,
          venueId,
        });
        return;
      }

      if (type === 'duel_rematch_request') {
        const prevRoomId = sanitizeText(msg.roomId, 48);
        const prev = duelRooms.get(prevRoomId);
        if (!prev || prev.status !== 'finished') return;
        const oppId = prev.hostId === actor.playerId ? prev.guestId : prev.hostId;
        if (isBlockedBetween(actor.playerId, oppId)) {
          sendTo(ws, { type: 'error', message: 'Cannot request rematch with this player.' });
          return;
        }
        const oppWs = socketsByPlayer.get(oppId);
        const opp = players.get(oppId);
        if (!oppWs || !opp || opp.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Opponent is unavailable for a rematch.' });
          return;
        }
        sendTo(oppWs, {
          type: 'duel_rematch_offer',
          roomId: prev.id,
          fromId: actor.playerId,
          fromName: actor.name,
          mode: prev.mode,
          lpMode: prev.lpMode,
          format: prev.format,
        });
        return;
      }

      if (type === 'duel_rematch_response') {
        const prevRoomId = sanitizeText(msg.roomId, 48);
        const accepted = Boolean(msg.accepted);
        const prev = duelRooms.get(prevRoomId);
        if (!prev) return;
        const oppId = prev.hostId === actor.playerId ? prev.guestId : prev.hostId;
        if (isBlockedBetween(actor.playerId, oppId)) return;
        const opp = players.get(oppId);
        if (!accepted) {
          sendTo(socketsByPlayer.get(oppId), { type: 'duel_declined', byName: actor.name });
          return;
        }
        if (!opp || opp.status !== 'lobby' || actor.status !== 'lobby') {
          sendTo(ws, { type: 'error', message: 'Cannot start rematch right now.' });
          return;
        }
        launchAuthoritativeDuelRoom({
          host: opp,
          guest: actor,
          hostDeck: prev.hostId === opp.playerId ? prev.hostDeck : prev.guestDeck,
          guestDeck: prev.hostId === actor.playerId ? prev.hostDeck : prev.guestDeck,
          mode: prev.mode,
          matchKind: prev.matchKind === 'tournament' ? 'casual' : prev.matchKind,
          rulesetId: prev.rulesetId,
          bestOf: prev.series?.bestOf,
          lpMode: prev.lpMode,
          format: prev.format,
          venueId: prev.venueId,
        });
        return;
      }

      // ── Authoritative Duel Reconnection, Coin Toss, and Action Execution ──
      if (type === 'duel_reconnect') {
        const room = findActiveRoomForPlayer(actor.playerId);
        if (!room) {
          sendTo(ws, { type: 'error', message: 'No active duel session found to reconnect.' });
          return;
        }
        const seat: 'host' | 'guest' = room.hostId === actor.playerId ? 'host' : 'guest';
        const peerId = seat === 'host' ? room.guestId : room.hostId;
        const peerProfile = players.get(peerId) ?? {
          playerId: peerId,
          name: seat === 'host' ? room.guestName : room.hostName,
          title: 'Duelist',
          rank: 'Bronze IV',
          mmr: 1000,
          rp: 0,
          division: 'bronze_beginner',
          onlineXp: 0,
          onlineLevel: 1,
          dormAffiliation: 'slifer' as DormId,
          tournamentsWon: 0,
          onlineDp: 0,
          wins: 0,
          losses: 0,
          reputation: 0,
          honor: 100,
          undergroundRep: 0,
          undergroundWins: 0,
          appearance: {},
          mapId: 'academy_plaza',
          instanceIndex: 1,
          worldInstanceId: 1,
          x: 19,
          y: 17,
          facing: 'down' as const,
          status: 'dueling' as const,
          seasonPoints: 0,
          lastSeen: Date.now(),
        };
        actor.status = 'dueling';
        const viewerSide: 'player' | 'opponent' =
          room.mode === 'tag' || seat === 'host' ? 'player' : 'opponent';
        const tagSeat = room.mode === 'tag' ? (seat === 'host' ? 0 : 1) : undefined;
        sendTo(ws, {
          type: 'duel_reconnected',
          roomId: room.id,
          seat,
          mode: room.mode,
          lpMode: room.lpMode,
          opponent: peerProfile,
          snapshot: redactDuelStateForViewer(room.authState, viewerSide, tagSeat),
          coinToss: room.coinToss ?? null,
        });
        return;
      }

      if (type === 'duel_coin_toss') {
        const roomId = sanitizeText(msg.roomId, 48);
        const room = duelRooms.get(roomId);
        if (!room || room.status !== 'active') return;
        if (room.hostId !== actor.playerId && room.guestId !== actor.playerId) return;

        if (room.coinToss) {
          sendTo(ws, {
            type: 'duel_coin_result',
            roomId: room.id,
            callerChoice: room.coinToss.callerChoice,
            coinResult: room.coinToss.coinResult,
            winnerSeat: room.coinToss.winnerSeat,
            winnerSide: room.coinToss.winnerSide,
          });
          return;
        }
        if (room.hostId !== actor.playerId) {
          sendTo(ws, { type: 'error', message: 'Host calls the opening coin toss.' });
          return;
        }
        const callerChoice: 'HEADS' | 'TAILS' = msg.choice === 'TAILS' ? 'TAILS' : 'HEADS';
        const coinResult: 'HEADS' | 'TAILS' = crypto.randomInt(0, 2) === 0 ? 'HEADS' : 'TAILS';
        const hostWon = callerChoice === coinResult;
        const winnerSeat: 'host' | 'guest' = hostWon ? 'host' : 'guest';
        const winnerSide: 'player' | 'opponent' = hostWon ? 'player' : 'opponent';

        room.authState = resolveCoinToss(room.authState, 'player', callerChoice, coinResult);
        room.coinToss = {
          callerId: actor.playerId,
          callerChoice,
          coinResult,
          winnerSeat,
          winnerSide,
        };
        room.activeSeat = winnerSeat;
        const firstLabel =
          room.mode === 'tag'
            ? hostWon
              ? `${room.hostName} & ${room.guestName}`
              : 'Tag Boss Duo'
            : hostWon
              ? room.hostName
              : room.guestName;
        const line = `Coin Toss: ${room.hostName} called ${callerChoice} -> ${coinResult}! ${firstLabel} goes first!`;
        room.commentary = [line, ...room.commentary].slice(0, 24);
        room.updatedAt = Date.now();

        const payload = {
          type: 'duel_coin_result',
          roomId: room.id,
          callerChoice,
          coinResult,
          winnerSeat,
          winnerSide,
        };
        sendTo(socketsByPlayer.get(room.hostId), payload);
        sendTo(socketsByPlayer.get(room.guestId), payload);
        emitRoomStates(room, line);
        scheduleTagAiStepIfNeeded(room);
        return;
      }

      if (type === 'duel_action') {
        if (!checkRate('duel', 25, 2000)) return;
        const roomId = sanitizeText(msg.roomId, 48);
        const room = duelRooms.get(roomId);
        if (!room || room.status !== 'active') return;
        const isHost = room.hostId === actor.playerId;
        const isGuest = room.guestId === actor.playerId;
        if (!isHost && !isGuest) return;
        const command = msg.command as DuelActionCommand;
        const senderSide = room.mode === 'tag' || isHost ? 'player' : 'opponent';
        const tagSeat = room.mode === 'tag' ? (isHost ? 0 : 1) : undefined;

        const applied = applyDuelAction(room.authState, senderSide, command, { tagSeat });
        if (!applied.ok) {
          sendTo(ws, {
            type: 'duel_action_rejected',
            roomId: room.id,
            reason: applied.reason,
            snapshot: redactDuelStateForViewer(room.authState, senderSide, tagSeat),
          });
          return;
        }

        room.authState = applied.nextState;
        room.turnNumber = applied.nextState.turn;
        room.updatedAt = Date.now();
        room.commentary = [applied.summary, ...room.commentary].slice(0, 24);
        emitRoomStates(room, applied.summary);

        if (applied.nextState.winner) {
          const winnerId =
            room.mode === 'tag'
              ? applied.nextState.winner === 'player'
                ? 'tag_team'
                : 'tag_boss'
              : applied.nextState.winner === 'player'
                ? room.hostId
                : room.guestId;
          advanceSeriesOrFinalize(room, winnerId, applied.nextState.winReason || applied.summary);
        } else {
          scheduleTagAiStepIfNeeded(room);
        }
        return;
      }

      // ── Server-Validated Atomic Card Trading ──
      if (type === 'trade_invite') {
        if (!checkRate('social', 8, 5000)) return;
        const targetId = sanitizeText(msg.targetId, 48);
        const target = players.get(targetId);
        const targetWs = socketsByPlayer.get(targetId);
        const targetLedger = playerLedgers.get(targetId);
        if (!target || !targetWs || targetId === actor.playerId) {
          sendTo(ws, { type: 'error', message: 'Target duelist unavailable for trade.' });
          return;
        }
        if (isBlockedBetween(actor.playerId, targetId)) {
          sendTo(ws, { type: 'error', message: 'Cannot trade with this duelist.' });
          return;
        }
        if (targetLedger && !targetLedger.privacy.allowTrades) {
          sendTo(ws, { type: 'error', message: `${target.name} has disabled incoming trade requests.` });
          return;
        }
        if (actor.status !== 'lobby' || findOpenTradeForPlayer(actor.playerId)) {
          sendTo(ws, { type: 'error', message: 'Finish your current trade or duel first.' });
          return;
        }
        if (target.status !== 'lobby' || findOpenTradeForPlayer(targetId)) {
          sendTo(ws, { type: 'error', message: `${target.name} is busy.` });
          return;
        }
        const roomId = `trade_${crypto.randomUUID().slice(0, 8)}`;
        sendTo(targetWs, {
          type: 'trade_request',
          roomId,
          fromId: actor.playerId,
          fromName: actor.name,
        });
        return;
      }

      if (type === 'trade_response') {
        const fromId = sanitizeText(msg.fromId, 48);
        const roomId = sanitizeText(msg.roomId, 48) || `trade_${crypto.randomUUID().slice(0, 8)}`;
        const accepted = Boolean(msg.accepted);
        const initiator = players.get(fromId);
        const initiatorWs = socketsByPlayer.get(fromId);
        if (!initiator || !initiatorWs) return;
        if (isBlockedBetween(actor.playerId, initiator.playerId)) {
          sendTo(ws, { type: 'error', message: 'Cannot trade due to block settings.' });
          return;
        }
        if (!accepted) {
          sendTo(initiatorWs, { type: 'trade_declined', byName: actor.name });
          return;
        }
        if (
          initiator.status !== 'lobby' ||
          actor.status !== 'lobby' ||
          findOpenTradeForPlayer(initiator.playerId) ||
          findOpenTradeForPlayer(actor.playerId)
        ) {
          sendTo(ws, { type: 'error', message: 'Trade cannot open while another session is active.' });
          return;
        }
        const room: TradeRoom = {
          id: roomId,
          playerA: initiator.playerId,
          playerB: actor.playerId,
          nameA: initiator.name,
          nameB: actor.name,
          offerA: { passcodes: [], dp: 0, locked: false, confirmed: false },
          offerB: { passcodes: [], dp: 0, locked: false, confirmed: false },
          status: 'open',
        };
        tradeRooms.set(room.id, room);
        initiator.status = 'trading';
        actor.status = 'trading';
        broadcastInstance(initiator.mapId, initiator.worldInstanceId, { type: 'player_updated', player: initiator });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
        sendTo(initiatorWs, { type: 'trade_opened', room });
        sendTo(ws, { type: 'trade_opened', room });
        return;
      }

      if (type === 'trade_update') {
        const roomId = sanitizeText(msg.roomId, 48);
        const room = tradeRooms.get(roomId);
        if (!room || room.status !== 'open') return;
        const isA = room.playerA === actor.playerId;
        const isB = room.playerB === actor.playerId;
        if (!isA && !isB) return;

        const cleanPasscodes = sanitizePasscodes(msg.passcodes);
        const requestedDp = Math.max(0, Math.min(50000, Math.floor(Number(msg.dp) || 0)));

        // Validate ownership and non-tradable card rules on server ledger
        const counts: Record<string, number> = {};
        for (const p of cleanPasscodes) {
          const card = CARD_BY_PASSCODE[p];
          if (!card || card.source === 'Anime') {
            sendTo(ws, { type: 'trade_error', roomId: room.id, message: `${card?.name ?? p} is non-tradable.` });
            return;
          }
          counts[p] = (counts[p] ?? 0) + 1;
          if (counts[p] > (actorLedger.cardCollection[p] ?? 0)) {
            sendTo(ws, {
              type: 'trade_error',
              roomId: room.id,
              message: `Insufficient copies of ${card.name} in your verified inventory.`,
            });
            return;
          }
        }
        if (requestedDp > actorLedger.onlineDp) {
          sendTo(ws, {
            type: 'trade_error',
            roomId: room.id,
            message: `Insufficient Online DP (have ${actorLedger.onlineDp}, offered ${requestedDp}).`,
          });
          return;
        }

        const targetOffer = isA ? room.offerA : room.offerB;
        targetOffer.passcodes = cleanPasscodes;
        targetOffer.dp = requestedDp;
        // Any offer modification unlocks and unconfirms BOTH sides atomically
        room.offerA.locked = false;
        room.offerA.confirmed = false;
        room.offerB.locked = false;
        room.offerB.confirmed = false;

        sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_state', room });
        sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_state', room });
        return;
      }

      if (type === 'trade_lock') {
        const roomId = sanitizeText(msg.roomId, 48);
        const room = tradeRooms.get(roomId);
        if (!room || room.status !== 'open') return;
        const isA = room.playerA === actor.playerId;
        const isB = room.playerB === actor.playerId;
        if (!isA && !isB) return;
        const myOffer = isA ? room.offerA : room.offerB;
        myOffer.locked = Boolean(msg.locked);
        if (!myOffer.locked) {
          room.offerA.confirmed = false;
          room.offerB.confirmed = false;
        }
        sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_state', room });
        sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_state', room });
        return;
      }

      if (type === 'trade_confirm') {
        const roomId = sanitizeText(msg.roomId, 48);
        const room = tradeRooms.get(roomId);
        if (!room || room.status !== 'open') return;
        if (!room.offerA.locked || !room.offerB.locked) {
          sendTo(ws, { type: 'trade_error', roomId: room.id, message: 'Both duelists must lock their offers first.' });
          return;
        }
        const isA = room.playerA === actor.playerId;
        const isB = room.playerB === actor.playerId;
        if (!isA && !isB) return;
        const myOffer = isA ? room.offerA : room.offerB;
        myOffer.confirmed = true;

        if (room.offerA.confirmed && room.offerB.confirmed) {
          if (room.playerA === room.playerB) {
            room.status = 'cancelled';
            sendTo(ws, { type: 'trade_error', roomId: room.id, message: 'Self-trading is prohibited.' });
            return;
          }
          const hasTransferValue =
            room.offerA.passcodes.length + room.offerB.passcodes.length > 0 ||
            room.offerA.dp > 0 ||
            room.offerB.dp > 0;
          if (!hasTransferValue) {
            room.offerA.confirmed = false;
            room.offerB.confirmed = false;
            const errText = 'Cannot confirm a zero-value trade — include at least one card or DP.';
            sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_error', roomId: room.id, message: errText });
            sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_error', roomId: room.id, message: errText });
            sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_state', room });
            sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_state', room });
            return;
          }
          const ledgerA = playerLedgers.get(room.playerA);
          const ledgerB = playerLedgers.get(room.playerB);
          if (!ledgerA || !ledgerB) {
            room.status = 'cancelled';
            sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_cancelled', roomId: room.id });
            sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_cancelled', roomId: room.id });
            return;
          }

          // Re-verify full inventory, DP, and receiver 99-copy cap atomically before mutating
          const verifyTransfer = (
            giver: PersistedPlayerLedger,
            receiver: PersistedPlayerLedger,
            offer: TradeOffer
          ): string | null => {
            if (offer.dp > giver.onlineDp) return `${giver.name} no longer has ${offer.dp} Online DP.`;
            const counts: Record<string, number> = {};
            for (const p of offer.passcodes) {
              const card = CARD_BY_PASSCODE[p];
              if (!card || card.source === 'Anime') return `${card?.name ?? p} is non-tradable.`;
              counts[p] = (counts[p] ?? 0) + 1;
            }
            for (const [p, qty] of Object.entries(counts)) {
              if ((giver.cardCollection[p] ?? 0) < qty) {
                return `${giver.name} no longer owns enough copies of ${CARD_BY_PASSCODE[p]?.name ?? p}.`;
              }
              if ((receiver.cardCollection[p] ?? 0) + qty > 99) {
                return `${receiver.name} would exceed the 99-copy inventory cap for ${CARD_BY_PASSCODE[p]?.name ?? p}.`;
              }
            }
            return null;
          };

          const errA = verifyTransfer(ledgerA, ledgerB, room.offerA);
          const errB = verifyTransfer(ledgerB, ledgerA, room.offerB);
          if (errA || errB) {
            room.offerA.locked = false;
            room.offerA.confirmed = false;
            room.offerB.locked = false;
            room.offerB.confirmed = false;
            const errText = errA || errB || 'Atomic trade validation failed.';
            sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_error', roomId: room.id, message: errText });
            sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_error', roomId: room.id, message: errText });
            sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_state', room });
            sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_state', room });
            return;
          }

          // Commit atomic swap on both server ledgers
          for (const p of room.offerA.passcodes) {
            ledgerA.cardCollection[p] = Math.max(0, (ledgerA.cardCollection[p] ?? 0) - 1);
            if (ledgerA.cardCollection[p] === 0) delete ledgerA.cardCollection[p];
            ledgerB.cardCollection[p] = Math.min(99, (ledgerB.cardCollection[p] ?? 0) + 1);
          }
          for (const p of room.offerB.passcodes) {
            ledgerB.cardCollection[p] = Math.max(0, (ledgerB.cardCollection[p] ?? 0) - 1);
            if (ledgerB.cardCollection[p] === 0) delete ledgerB.cardCollection[p];
            ledgerA.cardCollection[p] = Math.min(99, (ledgerA.cardCollection[p] ?? 0) + 1);
          }
          const deltaA = room.offerB.dp - room.offerA.dp;
          const deltaB = room.offerA.dp - room.offerB.dp;
          ledgerA.onlineDp = Math.max(0, ledgerA.onlineDp + deltaA);
          ledgerB.onlineDp = Math.max(0, ledgerB.onlineDp + deltaB);
          const nowIso = new Date().toISOString();

          const histA: OnlineTradeHistoryEntry = {
            id: room.id,
            partnerId: room.playerB,
            partnerName: room.nameB,
            gave: [...room.offerA.passcodes],
            received: [...room.offerB.passcodes],
            dpDelta: deltaA,
            date: nowIso,
          };
          const histB: OnlineTradeHistoryEntry = {
            id: room.id,
            partnerId: room.playerA,
            partnerName: room.nameA,
            gave: [...room.offerB.passcodes],
            received: [...room.offerA.passcodes],
            dpDelta: deltaB,
            date: nowIso,
          };
          ledgerA.tradeHistory.unshift(histA);
          ledgerB.tradeHistory.unshift(histB);
          if (ledgerA.tradeHistory.length > 30) ledgerA.tradeHistory.length = 30;
          if (ledgerB.tradeHistory.length > 30) ledgerB.tradeHistory.length = 30;

          const tradedCardsTotal = room.offerA.passcodes.length + room.offerB.passcodes.length;
          ledgerA.p2pTradesCompleted = (ledgerA.p2pTradesCompleted ?? 0) + 1;
          ledgerB.p2pTradesCompleted = (ledgerB.p2pTradesCompleted ?? 0) + 1;
          ledgerA.cardsTradedCount = (ledgerA.cardsTradedCount ?? 0) + tradedCardsTotal;
          ledgerB.cardsTradedCount = (ledgerB.cardsTradedCount ?? 0) + tradedCardsTotal;
          if (!ledgerA.uniqueTradePartners.includes(room.playerB)) ledgerA.uniqueTradePartners.push(room.playerB);
          if (!ledgerB.uniqueTradePartners.includes(room.playerA)) ledgerB.uniqueTradePartners.push(room.playerA);

          advanceSeasonChallenge(ledgerA, 'complete_1_trade', 1);
          advanceSeasonChallenge(ledgerB, 'complete_1_trade', 1);
          grantOnlineXp(ledgerA, 35);
          grantOnlineXp(ledgerB, 35);
          recordTransaction(ledgerA, `trade:${room.id}:${ledgerA.playerId}`, 'trade', deltaA, 35, `Traded with ${room.nameB}`);
          recordTransaction(ledgerB, `trade:${room.id}:${ledgerB.playerId}`, 'trade', deltaB, 35, `Traded with ${room.nameA}`);
          ledgerA.updatedAt = nowIso;
          ledgerB.updatedAt = nowIso;

          room.status = 'completed';
          const pA = players.get(room.playerA);
          const pB = players.get(room.playerB);
          evaluateServerTitlesAndTracks(ledgerA, pA, socketsByPlayer.get(room.playerA));
          evaluateServerTitlesAndTracks(ledgerB, pB, socketsByPlayer.get(room.playerB));
          schedulePersistLedgers();

          if (pA) {
            pA.status = 'lobby';
            syncOnlineProfileToPlayer(ledgerA, pA);
            broadcastInstance(pA.mapId, pA.worldInstanceId, { type: 'player_updated', player: pA });
          }
          if (pB) {
            pB.status = 'lobby';
            syncOnlineProfileToPlayer(ledgerB, pB);
            broadcastInstance(pB.mapId, pB.worldInstanceId, { type: 'player_updated', player: pB });
          }

          sendTo(socketsByPlayer.get(room.playerA), {
            type: 'trade_executed',
            roomId: room.id,
            givePasscodes: room.offerA.passcodes,
            receivePasscodes: room.offerB.passcodes,
            dpDelta: deltaA,
            partnerName: room.nameB,
            updatedCollection: ledgerA.cardCollection,
            updatedDp: ledgerA.onlineDp,
            tradeHistoryEntry: histA,
            updatedProfile: ledgerA,
            season: buildSeasonStatePayload(ledgerA),
          });
          sendTo(socketsByPlayer.get(room.playerB), {
            type: 'trade_executed',
            roomId: room.id,
            givePasscodes: room.offerB.passcodes,
            receivePasscodes: room.offerA.passcodes,
            dpDelta: deltaB,
            partnerName: room.nameA,
            updatedCollection: ledgerB.cardCollection,
            updatedDp: ledgerB.onlineDp,
            tradeHistoryEntry: histB,
            updatedProfile: ledgerB,
            season: buildSeasonStatePayload(ledgerB),
          });
        } else {
          sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_state', room });
          sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_state', room });
        }
        return;
      }

      if (type === 'trade_cancel') {
        const roomId = sanitizeText(msg.roomId, 48);
        const room = tradeRooms.get(roomId);
        if (!room || room.status !== 'open') return;
        if (room.playerA !== actor.playerId && room.playerB !== actor.playerId) return;
        room.status = 'cancelled';
        const pA = players.get(room.playerA);
        const pB = players.get(room.playerB);
        if (pA) {
          pA.status = 'lobby';
          broadcastInstance(pA.mapId, pA.worldInstanceId, { type: 'player_updated', player: pA });
        }
        if (pB) {
          pB.status = 'lobby';
          broadcastInstance(pB.mapId, pB.worldInstanceId, { type: 'player_updated', player: pB });
        }
        sendTo(socketsByPlayer.get(room.playerA), { type: 'trade_cancelled', roomId: room.id });
        sendTo(socketsByPlayer.get(room.playerB), { type: 'trade_cancelled', roomId: room.id });
        return;
      }

      if (type === 'market_buy') {
        if (!checkRate('social', 10, 5000)) return;
        const offerId = sanitizeText(msg.offerId, 48);
        const seed = getBlackMarketRotationSeed();
        const offers = getRotatingBlackMarketOffers(seed, actorLedger.reputation);
        const offer = offers.find((o) => o.id === offerId);
        if (!offer) {
          sendTo(ws, { type: 'error', message: 'Black Market offer rotated or not found.' });
          return;
        }
        if (actorLedger.reputation < offer.minRep) {
          sendTo(ws, { type: 'error', message: `Need ${offer.minRep} Online Reputation.` });
          return;
        }
        if (actorLedger.onlineDp < offer.priceDp) {
          sendTo(ws, { type: 'error', message: `Need ${offer.priceDp} Online DP.` });
          return;
        }

        const gainedPasscodes: string[] = [];
        if (offer.category === 'card' && offer.passcode && CARD_BY_PASSCODE[offer.passcode]) {
          actorLedger.cardCollection[offer.passcode] = Math.min(
            99,
            (actorLedger.cardCollection[offer.passcode] ?? 0) + 1
          );
          gainedPasscodes.push(offer.passcode);
        } else if (offer.category === 'pack' && offer.packCardPasscodes) {
          for (const p of offer.packCardPasscodes) {
            if (CARD_BY_PASSCODE[p]) {
              actorLedger.cardCollection[p] = Math.min(99, (actorLedger.cardCollection[p] ?? 0) + 1);
              gainedPasscodes.push(p);
            }
          }
        }
        if (offer.clothingKey && !actorLedger.unlockedCosmetics.includes(offer.clothingKey)) {
          actorLedger.unlockedCosmetics.push(offer.clothingKey);
        }

        actorLedger.onlineDp -= offer.priceDp;
        actorLedger.reputation += 15;
        actorLedger.merchantStats = {
          shopTxCount: (actorLedger.merchantStats?.shopTxCount ?? 0) + 1,
          shopDpSpent: (actorLedger.merchantStats?.shopDpSpent ?? 0) + offer.priceDp,
          blackMarketTxCount: (actorLedger.merchantStats?.blackMarketTxCount ?? 0) + 1,
        };
        grantOnlineXp(actorLedger, 15);
        recordTransaction(
          actorLedger,
          `market:${offer.id}:${Date.now()}`,
          'market_buy',
          -offer.priceDp,
          15,
          `Purchased ${offer.name}`
        );
        actorLedger.updatedAt = new Date().toISOString();
        evaluateServerTitlesAndTracks(actorLedger, actor, ws);
        syncOnlineProfileToPlayer(actorLedger, actor);
        upsertLeaderboardFromLedger(actorLedger);
        schedulePersistLedgers();

        sendTo(ws, {
          type: 'market_purchase_complete',
          offerId: offer.id,
          offerName: offer.name,
          category: offer.category,
          gainedPasscodes,
          clothingKey: offer.clothingKey ?? null,
          boardThemeId: offer.boardThemeId ?? null,
          priceDp: offer.priceDp,
          updatedProfile: actorLedger,
        });
        broadcastInstance(actor.mapId, actor.worldInstanceId, { type: 'player_updated', player: actor });
      }
    });

    ws.on('close', () => {
      leaveSpectate();
      if (!currentPlayerId) return;
      const disconnectedId = currentPlayerId;
      matchmakingQueue.delete(disconnectedId);
      if (socketsByPlayer.get(disconnectedId) === ws) {
        const prevProfile = players.get(disconnectedId);
        leavePartyForPlayer(disconnectedId);
        socketsByPlayer.delete(disconnectedId);
        if (prevProfile) {
          unindexPlayerFromShard(disconnectedId, prevProfile.worldInstanceId, prevProfile.mapId);
        }
        players.delete(disconnectedId);
        if (prevProfile) {
          broadcastInstance(
            prevProfile.mapId,
            prevProfile.worldInstanceId,
            { type: 'player_left', playerId: disconnectedId },
            disconnectedId
          );
        }
        scheduleWorldDirectoryBroadcast();

        for (const fid of playerLedgers.get(disconnectedId)?.friends ?? []) {
          sendFriendsSync(fid);
        }

        for (const room of duelRooms.values()) {
          if (room.status === 'active' && (room.hostId === disconnectedId || room.guestId === disconnectedId)) {
            const seatKey: 'host' | 'guest' = room.hostId === disconnectedId ? 'host' : 'guest';
            room.disconnectGraceTimers = room.disconnectGraceTimers ?? {};
            room.disconnectGraceTimers[seatKey] = setTimeout(() => {
              if (room.status !== 'active' || socketsByPlayer.has(disconnectedId)) return;
              const winnerId = seatKey === 'host' ? room.guestId : room.hostId;
              finalizeDuelRoom(room, winnerId, 'Opponent disconnected');
            }, 20_000);
          }
        }
        for (const room of tradeRooms.values()) {
          if (room.status === 'open' && (room.playerA === disconnectedId || room.playerB === disconnectedId)) {
            room.status = 'cancelled';
            const otherId = room.playerA === disconnectedId ? room.playerB : room.playerA;
            const other = players.get(otherId);
            if (other) {
              other.status = 'lobby';
              broadcastInstance(other.mapId, other.worldInstanceId, { type: 'player_updated', player: other });
            }
            sendTo(socketsByPlayer.get(otherId), { type: 'trade_cancelled', roomId: room.id });
          }
        }
        let tourChanged = false;
        for (const [tid, lobby] of onlineTournaments.entries()) {
          if (lobby.status === 'waiting') {
            const before = lobby.participants.length;
            lobby.participants = lobby.participants.filter((p) => p.playerId !== disconnectedId);
            if (lobby.participants.length === 0) {
              onlineTournaments.delete(tid);
              tourChanged = true;
            } else if (lobby.participants.length !== before) {
              if (lobby.hostId === disconnectedId) {
                lobby.hostId = lobby.participants[0].playerId;
                lobby.hostName = lobby.participants[0].name;
              }
              tourChanged = true;
            }
          }
        }
        if (tourChanged) {
          broadcastAll({
            type: 'online_tournaments_list',
            tournaments: Array.from(onlineTournaments.values()),
          });
        }
      }
    });
  });

  if (options.attachVite !== false) {
    if (IS_PROD) {
      const distDir = path.resolve(__dirname, 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false, ws: false },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  await new Promise<void>((resolve) => {
    server.listen(port, '0.0.0.0', () => resolve());
  });
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;

  const close = async () => {
    clearInterval(heartbeatTimer);
    clearInterval(academicClockTimer);
    clearInterval(staleSweepTimer);
    if (directoryTimer) clearTimeout(directoryTimer);
    if (saveTimer) clearTimeout(saveTimer);
    if (savePlayersTimer) clearTimeout(savePlayersTimer);
    if (saveSecretsTimer) clearTimeout(saveSecretsTimer);
    for (const r of duelRooms.values()) {
      if (r.aiTurnTimer) clearTimeout(r.aiTurnTimer);
      if (r.disconnectGraceTimers) {
        Object.values(r.disconnectGraceTimers).forEach((t) => t && clearTimeout(t));
      }
    }
    for (const p of pendingMatches.values()) {
      clearTimeout(p.timer);
    }
    await persistSecretsNow();
    await persistLedgersNow();
    await persistStateNow();
    for (const c of wss.clients) {
      c.terminate();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => server.close(() => resolve()));
  };

  return { port: actualPort, server, wss, close };
}

const isMainEntry =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === __filename;

if (isMainEntry) {
  createDuelistServer({ requireProdConfig: IS_PROD })
    .then(({ port, close }) => {
      console.log(`Duelist Unbound server listening on http://0.0.0.0:${port}`);
      const shutdown = () => {
        void close().finally(() => process.exit(0));
      };
      process.once('SIGINT', shutdown);
      process.once('SIGTERM', shutdown);
    })
    .catch((err) => {
      console.error('Failed to start Duelist Unbound server:', err);
      process.exit(1);
    });
}
