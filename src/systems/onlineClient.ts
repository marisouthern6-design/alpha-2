/**
 * Authenticated WebSocket & HTTP Client for Duelist Unbound Persistent Online World
 *
 * Security:
 * - Authenticates via POST /api/online/auth and holds the signed Bearer token
 *   strictly in JS memory (never written to localStorage or sessionStorage).
 * - Connects real human players for multi-map exploration, parties, friends,
 *   multi-channel chat, server-authoritative PvP duels, atomic trading,
 *   live tournaments, and seasonal events.
 */
import type { CharacterAppearance, Direction, DormId } from '../types/game';
import type { BoardConfig } from '../data/duelBoards';
import type { DeckDefinition } from '../data/tcgCards';
import type { DuelState } from '../engine/duelEngine';
import type {
  ClubCategory,
  ClubRole,
  OnlineActivityDef,
  OnlineClubChallengeDef,
  OnlineDormObjectiveDef,
  OnlineExplorationSpot,
  OnlineLeaderboardCategory,
  OnlineRulesetId,
  OnlineScavengeCache,
  OnlineTournamentFormat,
  OnlineWorldEventInstance,
  ServerAcademicClock,
} from '../data/onlineWorldData';
import type { AcquiredTitleRecord, TitleDefinition, TitleTrackDefinition } from '../data/titleCatalog';
import {
  getOrCreateCanonicalOnlineSecret,
  type OnlineMatchHistoryEntry,
  type OnlineNotificationPreferences,
  type OnlinePrivacySettings,
  type OnlineTournamentHistoryEntry,
  type OnlineTradeHistoryEntry,
  type SeasonChallengeProgress,
} from './canonicalCharacter';

export interface OnlinePlayerProfile {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  mmr?: number;
  rp?: number;
  division?: string;
  onlineXp?: number;
  onlineLevel?: number;
  dormAffiliation?: DormId;
  tournamentsWon?: number;
  onlineDp: number;
  wins: number;
  losses: number;
  reputation: number;
  honor?: number;
  undergroundRep: number;
  undergroundWins: number;
  appearance: Partial<CharacterAppearance>;
  equippedBoard?: BoardConfig;
  activeDeckId?: string;
  deckSummary?: { name: string; mainCount: number; extraCount: number };
  mapId: string;
  instanceIndex?: number;
  worldInstanceId?: number;
  x: number;
  y: number;
  facing: Direction;
  running?: boolean;
  hangoutAction?: 'none' | 'sitting' | 'dancing';
  hangoutLabel?: string;
  status: 'lobby' | 'dueling' | 'trading';
  partyId?: string | null;
  clubId?: string;
  clubName?: string;
  seasonPoints?: number;
  titleFx?: string;
  profileFrame?: string;
  cardSleeve?: string;
  deckBox?: string;
  showcasePose?: string;
  lastSeen: number;
}

export interface WorldDirectoryEntry {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  mmr: number;
  rp: number;
  division: string;
  onlineLevel?: number;
  dormAffiliation?: DormId;
  wins: number;
  losses: number;
  mapId: string;
  instanceIndex: number;
  worldInstanceId?: number;
  status: 'lobby' | 'dueling' | 'trading';
  clubId?: string;
  clubName?: string;
  appearance?: Partial<CharacterAppearance>;
}

export type ChatChannel =
  | 'local'
  | 'party'
  | 'whisper'
  | 'global'
  | 'club'
  | 'event'
  | 'system'
  | 'emote';

export interface OnlineChatEntry {
  id: string;
  playerId: string;
  name: string;
  rank: string;
  text: string;
  ts: number;
  kind: 'chat' | 'system' | 'emote';
  channel?: ChatChannel;
  mapId?: string;
  instanceIndex?: number;
  partyId?: string;
  clubId?: string;
  eventId?: string;
  emoteId?: string;
  recipientId?: string;
  recipientName?: string;
}

export interface OnlineLeaderboardEntry {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  mmr?: number;
  rp?: number;
  division?: string;
  tournamentsWon?: number;
  wins: number;
  losses: number;
  currentWinStreak?: number;
  bestWinStreak?: number;
  clubName?: string;
  dormAffiliation?: DormId;
  reputation: number;
  undergroundRep: number;
  undergroundWins: number;
  seasonPoints?: number;
  updatedAt: string;
}

export interface LiveDuelSummary {
  roomId: string;
  hostId: string;
  guestId: string;
  hostName: string;
  guestName: string;
  mode?: '1v1' | 'tag';
  rulesetId?: OnlineRulesetId;
  seriesGame?: number;
  seriesScore?: { hostWins: number; guestWins: number };
  lpMode: 4000 | 8000 | 16000;
  venueId: string;
  turnNumber: number;
  spectatorCount: number;
  hostLp: number;
  guestLp: number;
  latestCommentary: string;
}

export interface LiveDuelRoomMeta {
  id: string;
  hostId: string;
  guestId: string;
  hostName: string;
  guestName: string;
  mode?: '1v1' | 'tag';
  rulesetId?: OnlineRulesetId;
  seriesGame?: number;
  seriesScore?: { hostWins: number; guestWins: number };
  lpMode: 4000 | 8000 | 16000;
  venueId: string;
  status: 'active' | 'finished';
  winnerId?: string;
  turnNumber: number;
}

export interface OnlineTournamentMatch {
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

export interface OnlineTournamentStanding {
  playerId: string;
  name: string;
  wins: number;
  losses: number;
}

export interface OnlineTournamentLobby {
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

export interface ChampionshipAnnouncement {
  id: string;
  title: string;
  body: string;
  venueId: string;
  ts: number;
}

export interface OnlineTradeOffer {
  passcodes: string[];
  dp: number;
  locked: boolean;
  confirmed: boolean;
}

export interface OnlineTradeRoom {
  id: string;
  playerA: string;
  playerB: string;
  nameA: string;
  nameB: string;
  offerA: OnlineTradeOffer;
  offerB: OnlineTradeOffer;
  status: 'open' | 'completed' | 'cancelled';
}

export interface MatchmakingStatusInfo {
  inQueue: boolean;
  queueMode?: '1v1_casual' | '1v1_ranked' | 'tag_coop';
  format?: 'casual' | 'competitive';
  position?: number;
  queues: {
    '1v1_casual': number;
    '1v1_ranked': number;
    tag_coop: number;
  };
}

export interface FriendStatusEntry {
  playerId: string;
  name: string;
  rank: string;
  online: boolean;
  status: 'lobby' | 'dueling' | 'trading' | 'offline';
  mapId: string;
  instanceIndex: number;
}

export interface PartyStateInfo {
  id: string;
  leaderId: string;
  members: Array<{
    playerId: string;
    name: string;
    rank: string;
    mapId: string;
    instanceIndex: number;
    status: 'lobby' | 'dueling' | 'trading';
  }>;
}

export interface InspectedPlayerProfile {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  division: string;
  mmr: number;
  rp: number;
  wins: number;
  losses: number;
  tournamentsWon: number;
  reputation: number;
  honor: number;
  clubName?: string;
  seasonPoints: number;
  appearance: Partial<CharacterAppearance>;
  online: boolean;
  mapId?: string;
  privacy: OnlinePrivacySettings;
  deckSummary: { name: string; archetype: string; mainCount: number; extraCount: number } | null;
  matchHistory: OnlineMatchHistoryEntry[] | null;
  tournamentHistory: OnlineTournamentHistoryEntry[] | null;
  isFriend: boolean;
  isBlocked: boolean;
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

export interface SeasonStatePayload {
  season: {
    id: string;
    title: string;
    subtitle: string;
    bonusRule: string;
    endsAt: string;
    challenges: SeasonChallengeDef[];
  };
  playerSeasonPoints: number;
  playerChallenges: Record<string, SeasonChallengeProgress>;
  seasonLeaderboard: Array<{
    playerId: string;
    name: string;
    rank: string;
    seasonPoints: number;
    wins: number;
  }>;
}

export interface WorldShardSummary {
  worldId: number;
  playerCount: number;
  capacity: number;
  statusLabel: string;
}

export interface OnlineClubMemberInfo {
  playerId: string;
  name: string;
  role: ClubRole;
  joinedAt: string;
}

export interface OnlineClubInfo {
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
  members: OnlineClubMemberInfo[];
  memberCount?: number;
  chat: OnlineChatEntry[];
  clubPoints: number;
  clubXp?: number;
  clubLevel?: number;
  challenges?: Array<OnlineClubChallengeDef & { progress: number; claimed: boolean }>;
  challengeProgress?: Record<string, { progress: number; claimed: boolean }>;
  activityLog?: Array<{ id: string; text: string; at: string }>;
  createdAt: string;
}

export interface DormStandingEntry {
  id: DormId;
  name: string;
  shortName: string;
  motto: string;
  badgeColor: string;
  points: number;
  wins: number;
  events: number;
}

export interface DormCompetitionPayload {
  standings: DormStandingEntry[];
  myDorm: DormId;
  claimedMilestones: string[];
  personalContributionPts?: number;
  weeklyObjectives?: Array<OnlineDormObjectiveDef & { claimed: boolean }>;
}

export interface OnlineActivityInstance extends OnlineActivityDef {
  progress: number;
  claimed: boolean;
}

export interface OnlineActivitiesPayload {
  dailyKey: string;
  weeklyKey: string;
  items: OnlineActivityInstance[];
}

export interface ServerLedgerSnapshot {
  playerId: string;
  name: string;
  title: string;
  titles: string[];
  unlockedCosmetics?: string[];
  rank: string;
  division: string;
  mmr: number;
  rp: number;
  placementPlayed?: number;
  currentWinStreak?: number;
  bestWinStreak?: number;
  onlineXp?: number;
  onlineLevel?: number;
  dormAffiliation?: DormId;
  dormContributionPts?: number;
  clubContributionPts?: number;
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
  cardCollection: Record<string, number>;
  friends: string[];
  blocked: string[];
  privacy: OnlinePrivacySettings;
  notificationPrefs?: OnlineNotificationPreferences;
  clubId?: string;
  clubName?: string;
  clubRole?: ClubRole;
  seasonId: string;
  seasonPoints: number;
  seasonChallenges: Record<string, SeasonChallengeProgress>;
  seasonTierClaims?: string[];
  achievements: string[];
  npcWins?: Record<string, number>;
  npcChallengeClears?: string[];
  npcDailyClaims?: Record<string, string>;
  dormWeeklyClaims?: string[];
  discoveredSpots?: string[];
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
  merchantStats?: {
    shopTxCount: number;
    shopDpSpent: number;
    blackMarketTxCount: number;
  };
  equippedTitleFx?: string;
  equippedProfileFrame?: string;
  equippedCardSleeve?: string;
  equippedDeckBox?: string;
  equippedShowcasePose?: string;
  acquiredTitles?: Record<string, AcquiredTitleRecord>;
  unlockedTitleTracks?: string[];
  activityProgress?: Record<string, { progress: number; claimed: boolean }>;
  dormClaims?: string[];
  matchHistory: OnlineMatchHistoryEntry[];
  tournamentHistory: OnlineTournamentHistoryEntry[];
  tradeHistory: OnlineTradeHistoryEntry[];
  lastMapId: string;
}

export type ServerWorldMessage =
  | {
      type: 'world_snapshot';
      selfId: string;
      mapId: string;
      instanceIndex: number;
      worldInstanceId?: number;
      instanceCount: number;
      players: OnlinePlayerProfile[];
      worldPlayers?: WorldDirectoryEntry[];
      worldShards?: WorldShardSummary[];
      mapSoftCap?: number;
      academicClock?: ServerAcademicClock;
      clubs?: OnlineClubInfo[];
      worldEvents?: OnlineWorldEventInstance[];
      activities?: OnlineActivitiesPayload;
      dormCompetition?: DormCompetitionPayload;
      explorationSpots?: OnlineExplorationSpot[];
      scavengeCaches?: OnlineScavengeCache[];
      chat: OnlineChatEntry[];
      leaderboard: OnlineLeaderboardEntry[];
      liveDuels?: LiveDuelSummary[];
      tournaments?: OnlineTournamentLobby[];
      announcements?: ChampionshipAnnouncement[];
      blackMarketSeed: number;
      matchmaking?: MatchmakingStatusInfo;
      activeDuelRoomId?: string;
      selfLedger?: ServerLedgerSnapshot;
      season?: SeasonStatePayload;
    }
  | {
      type: 'instance_sync';
      mapId: string;
      instanceIndex: number;
      worldInstanceId?: number;
      instanceCount: number;
      worldShards?: WorldShardSummary[];
      players: OnlinePlayerProfile[];
      activities?: OnlineActivitiesPayload;
    }
  | {
      type: 'party_travel';
      mapId: string;
      instanceIndex: number;
      worldInstanceId?: number;
      instanceCount: number;
      x: number;
      y: number;
      leaderName: string;
      players: OnlinePlayerProfile[];
    }
  | { type: 'world_directory'; worldPlayers: WorldDirectoryEntry[]; worldShards?: WorldShardSummary[] }
  | { type: 'player_joined'; player: OnlinePlayerProfile }
  | {
      type: 'player_moved';
      playerId: string;
      mapId: string;
      instanceIndex?: number;
      worldInstanceId?: number;
      x: number;
      y: number;
      facing: Direction;
      running?: boolean;
      hangoutAction?: 'none' | 'sitting' | 'dancing';
      hangoutLabel?: string;
    }
  | { type: 'player_updated'; player: OnlinePlayerProfile }
  | { type: 'player_left'; playerId: string }
  | { type: 'chat_message'; entry: OnlineChatEntry }
  | { type: 'friends_sync'; friends: FriendStatusEntry[]; blocked: string[] }
  | { type: 'friend_request_received'; fromId: string; fromName: string; fromRank: string }
  | { type: 'party_state'; party: PartyStateInfo | null }
  | { type: 'party_invite_received'; partyId: string; fromId: string; fromName: string }
  | { type: 'privacy_updated'; privacy: OnlinePrivacySettings }
  | { type: 'profile_data'; profile: InspectedPlayerProfile }
  | { type: 'report_submitted'; reportId: string; targetName: string }
  | { type: 'clubs_sync'; clubs: OnlineClubInfo[] }
  | {
      type: 'club_invite_received';
      clubId: string;
      clubName: string;
      emblem: string;
      fromId: string;
      fromName: string;
    }
  | {
      type: 'dorm_competition_sync';
      dormCompetition: DormCompetitionPayload;
      updatedProfile?: ServerLedgerSnapshot | null;
    }
  | {
      type: 'world_events_sync';
      worldEvents: OnlineWorldEventInstance[];
      dormCompetition?: DormCompetitionPayload;
      activities?: OnlineActivitiesPayload;
      updatedProfile?: ServerLedgerSnapshot | null;
    }
  | {
      type: 'event_reward_claimed';
      eventId: string;
      rewardDp: number;
      rewardXp: number;
      worldEvents: OnlineWorldEventInstance[];
      dormCompetition: DormCompetitionPayload;
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'exhibition_cheered';
      roomId: string;
      cheers: number;
      fromName: string;
      commentary: string[];
      activities?: OnlineActivitiesPayload;
      updatedProfile?: ServerLedgerSnapshot | null;
    }
  | {
      type: 'exploration_claimed';
      spotId: string;
      rewardDp: number;
      rewardXp: number;
      partyBonusDp?: number;
      rewardTitle: string | null;
      rewardCosmetic?: string | null;
      updatedProfile: ServerLedgerSnapshot;
      activities: OnlineActivitiesPayload;
    }
  | {
      type: 'activity_claimed';
      activityId: string;
      rewardDp: number;
      rewardXp: number;
      rewardDormPts: number;
      activities: OnlineActivitiesPayload;
      dormCompetition: DormCompetitionPayload;
      updatedProfile: ServerLedgerSnapshot;
    }
  | { type: 'activities_sync'; activities: OnlineActivitiesPayload }
  | { type: 'notifications_updated'; prefs: OnlineNotificationPreferences }
  | { type: 'academic_clock_sync'; academicClock: ServerAcademicClock }
  | { type: 'ledger_synced'; updatedProfile: ServerLedgerSnapshot | null }
  | {
      type: 'matchmaking_found';
      proposalId: string;
      queueMode: '1v1_casual' | '1v1_ranked' | 'tag_coop';
      format: 'casual' | 'competitive';
      opponentName: string;
      opponentRank: string;
      opponentMmr: number;
    }
  | { type: 'matchmaking_declined'; reason: string }
  | {
      type: 'private_duel_created';
      code: string;
      mode: '1v1' | 'tag';
      lpMode: 4000 | 8000 | 16000;
      format: 'casual' | 'competitive';
    }
  | {
      type: 'duel_invite';
      roomId: string;
      fromId: string;
      fromName: string;
      fromRank: string;
      fromAppearance: Partial<CharacterAppearance>;
      fromDeck?: DeckDefinition;
      mode?: '1v1' | 'tag';
      lpMode: 4000 | 8000 | 16000;
      format?: 'casual' | 'competitive';
      rulesetId?: OnlineRulesetId;
    }
  | { type: 'duel_declined'; byName: string }
  | {
      type: 'duel_started';
      roomId: string;
      seat: 'host' | 'guest';
      mode?: '1v1' | 'tag' | 'npc';
      matchKind?: 'casual' | 'ranked' | 'private' | 'tag' | 'tournament' | 'npc';
      rulesetId?: OnlineRulesetId;
      seriesGame?: number;
      seriesScore?: { hostWins: number; guestWins: number };
      lpMode: 4000 | 8000 | 16000;
      format?: 'casual' | 'competitive';
      turnTimerSec?: number;
      opponent: OnlinePlayerProfile;
      opponentDeck?: DeckDefinition;
      snapshot?: DuelState;
    }
  | {
      type: 'duel_peer_snapshot';
      roomId: string;
      fromId: string;
      snapshot: DuelState;
      logEntry?: string;
    }
  | {
      type: 'duel_action_rejected';
      roomId: string;
      reason: string;
      snapshot: DuelState;
    }
  | {
      type: 'duel_rematch_offer';
      roomId: string;
      fromId: string;
      fromName: string;
      mode: '1v1' | 'tag';
      lpMode: 4000 | 8000 | 16000;
      format: 'casual' | 'competitive';
    }
  | {
      type: 'duel_reconnected';
      roomId: string;
      seat: 'host' | 'guest';
      mode: '1v1' | 'tag' | 'npc';
      lpMode: 4000 | 8000 | 16000;
      opponent: OnlinePlayerProfile;
      snapshot: DuelState | null;
      coinToss?: {
        callerChoice: 'HEADS' | 'TAILS';
        coinResult: 'HEADS' | 'TAILS';
        winnerSeat: 'host' | 'guest';
        winnerSide: 'player' | 'opponent';
      } | null;
    }
  | {
      type: 'duel_coin_result';
      roomId: string;
      callerChoice: 'HEADS' | 'TAILS';
      coinResult: 'HEADS' | 'TAILS';
      winnerSeat: 'host' | 'guest';
      winnerSide: 'player' | 'opponent';
    }
  | {
      type: 'series_game_transition';
      roomId: string;
      gameCompleted: number;
      nextGame: number;
      gameWinnerId: string;
      gameWinnerName: string;
      seriesScore: { hostWins: number; guestWins: number };
      snapshot: DuelState;
    }
  | {
      type: 'duel_ended';
      roomId: string;
      mode?: '1v1' | 'tag' | 'npc';
      rulesetId?: OnlineRulesetId;
      seriesScore?: { hostWins: number; guestWins: number };
      winnerId: string;
      winnerName?: string;
      reason?: string;
      challengeCleared?: {
        id: string;
        title: string;
        rewardDp: number;
        rewardXp: number;
        rewardTitle?: string | null;
        rewardCosmetic?: string | null;
      } | null;
      dailyNpcBonusDp?: number;
      placementCompletedBonus?: number;
      updatedProfile?: ServerLedgerSnapshot | null;
      season?: SeasonStatePayload;
      activities?: OnlineActivitiesPayload;
      dormCompetition?: DormCompetitionPayload;
    }
  | {
      type: 'club_challenge_claimed';
      clubId: string;
      challengeId: string;
      rewardClubXp: number;
      rewardClubPts: number;
      rewardMemberDp: number;
      clubs: OnlineClubInfo[];
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'dorm_weekly_claimed';
      objectiveId: string;
      rewardDp: number;
      rewardXp: number;
      rewardDormPts: number;
      dormCompetition: DormCompetitionPayload;
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'season_tier_claimed';
      divisionId: string;
      rewardDp: number;
      rewardTitle: string;
      rewardCosmetic: string | null;
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'leaderboard_data';
      category: OnlineLeaderboardCategory;
      entries: Array<Record<string, unknown>>;
    }
  | { type: 'matchmaking_status'; status: MatchmakingStatusInfo }
  | {
      type: 'live_duels_list';
      duels: LiveDuelSummary[];
      tournaments?: OnlineTournamentLobby[];
      announcements?: ChampionshipAnnouncement[];
    }
  | {
      type: 'spectate_joined';
      room: LiveDuelRoomMeta;
      snapshot: DuelState | null;
      commentary: string[];
      spectatorCount: number;
    }
  | {
      type: 'spectate_frame';
      roomId: string;
      room: LiveDuelRoomMeta;
      snapshot: DuelState | null;
      commentary: string[];
      spectatorCount: number;
    }
  | {
      type: 'spectate_ended';
      roomId: string;
      winnerId: string;
      winnerName: string;
    }
  | {
      type: 'online_tournaments_list';
      tournaments: OnlineTournamentLobby[];
    }
  | {
      type: 'championship_announcement';
      announcement: ChampionshipAnnouncement;
    }
  | {
      type: 'season_reward_claimed';
      challengeId: string;
      rewardPts: number;
      rewardDp: number;
      rewardTitle: string | null;
      rewardCosmetic: string | null;
      updatedProfile: ServerLedgerSnapshot;
      season: SeasonStatePayload;
    }
  | { type: 'trade_request'; roomId: string; fromId: string; fromName: string }
  | { type: 'trade_declined'; byName: string }
  | { type: 'trade_opened'; room: OnlineTradeRoom }
  | { type: 'trade_state'; room: OnlineTradeRoom }
  | { type: 'trade_error'; roomId: string; message: string }
  | {
      type: 'trade_executed';
      roomId: string;
      givePasscodes: string[];
      receivePasscodes: string[];
      dpDelta: number;
      partnerName: string;
      updatedCollection?: Record<string, number>;
      updatedDp?: number;
      tradeHistoryEntry?: OnlineTradeHistoryEntry;
      updatedProfile?: ServerLedgerSnapshot;
      season?: SeasonStatePayload;
    }
  | { type: 'trade_cancelled'; roomId: string }
  | {
      type: 'market_purchase_complete';
      offerId: string;
      offerName: string;
      category: 'card' | 'pack' | 'cosmetic' | 'playmat';
      gainedPasscodes: string[];
      clothingKey: string | null;
      boardThemeId: string | null;
      priceDp: number;
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'scavenge_claimed';
      cacheId: string;
      cacheName: string;
      rarity: 'Common' | 'Rare' | 'Relic';
      rewardDp: number;
      rewardXp: number;
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'title_unlocked';
      newlyUnlocked: TitleDefinition[];
      newlyUnlockedTracks: TitleTrackDefinition[];
      updatedProfile: ServerLedgerSnapshot;
    }
  | {
      type: 'title_loadout_updated';
      updatedProfile: ServerLedgerSnapshot;
    }
  | { type: 'error'; message: string }
  | { type: 'pong' };

export interface OnlineJoinPayload {
  playerId: string;
  name: string;
  title: string;
  rank: string;
  rp?: number;
  division?: string;
  dormAffiliation?: DormId;
  tournamentsWon?: number;
  onlineDp: number;
  wins: number;
  losses: number;
  reputation: number;
  undergroundRep: number;
  undergroundWins: number;
  appearance: Partial<CharacterAppearance>;
  equippedBoard?: BoardConfig;
  activeDeckId?: string;
  deck?: DeckDefinition;
  cardCollection?: Record<string, number>;
  mapId: string;
  instanceIndex?: number;
  worldInstanceId?: number;
  x: number;
  y: number;
  facing: Direction;
}

export class OnlineWorldClient {
  private ws: WebSocket | null = null;
  private joinPayload: OnlineJoinPayload;
  private authToken: string | null = null;
  private closedManually = false;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private retryMs = 1000;
  private listeners = new Set<(msg: ServerWorldMessage) => void>();
  private statusListeners = new Set<(state: 'connecting' | 'connected' | 'disconnected') => void>();

  constructor(initialJoin: OnlineJoinPayload) {
    this.joinPayload = initialJoin;
  }

  public getAuthToken(): string | null {
    return this.authToken;
  }

  public updateJoinPayload(patch: Partial<OnlineJoinPayload>): void {
    this.joinPayload = { ...this.joinPayload, ...patch };
  }

  public subscribe(fn: (msg: ServerWorldMessage) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public onStatus(fn: (state: 'connecting' | 'connected' | 'disconnected') => void): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  private emitStatus(s: 'connecting' | 'connected' | 'disconnected'): void {
    for (const fn of this.statusListeners) fn(s);
  }

  private async ensureSessionToken(): Promise<string> {
    if (this.authToken) return this.authToken;
    const accountSecret = getOrCreateCanonicalOnlineSecret(this.joinPayload.playerId);
    const res = await fetch('/api/online/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        characterId: this.joinPayload.playerId,
        accountSecret,
        name: this.joinPayload.name,
        title: this.joinPayload.title,
        appearance: this.joinPayload.appearance,
        equippedBoard: this.joinPayload.equippedBoard,
        activeDeckId: this.joinPayload.activeDeckId,
        cardCollection: this.joinPayload.cardCollection,
        onlineDp: this.joinPayload.onlineDp,
      }),
    });
    const data = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Failed to authenticate online session.');
    }
    this.authToken = data.token;
    return data.token;
  }

  public async connect(): Promise<void> {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.closedManually = false;
    this.emitStatus('connecting');

    let token: string;
    try {
      token = await this.ensureSessionToken();
    } catch (err) {
      this.emitStatus('disconnected');
      for (const fn of this.listeners) {
        fn({
          type: 'error',
          message: err instanceof Error ? err.message : 'Unable to authenticate with Online server.',
        });
      }
      return;
    }

    if (this.closedManually) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      this.retryMs = 1000;
      this.emitStatus('connected');
      this.send({ type: 'join', token, ...this.joinPayload });
      if (this.pingTimer) window.clearInterval(this.pingTimer);
      this.pingTimer = window.setInterval(() => {
        if (this.ws?.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 20_000);
    };

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as ServerWorldMessage;
        for (const fn of this.listeners) fn(parsed);
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = (ev) => {
      if (this.pingTimer) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (ev.code === 4001) {
        this.authToken = null;
      }
      if (ev.code === 4002) {
        this.authToken = null;
        this.closedManually = true;
        for (const fn of this.listeners) {
          fn({
            type: 'error',
            message: 'Session moved to another tab or window. Click Reconnect to resume here.',
          });
        }
      }
      this.emitStatus('disconnected');
      if (!this.closedManually) {
        if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
        const wait = this.retryMs;
        this.retryMs = Math.min(6000, Math.round(this.retryMs * 1.5));
        this.reconnectTimer = window.setTimeout(() => void this.connect(), wait);
      }
    };
  }

  public send(payload: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(payload));
    return true;
  }

  public disconnect(): void {
    this.closedManually = true;
    this.authToken = null;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      this.ws.close(1000, 'Left Online Hub');
      this.ws = null;
    }
  }
}
