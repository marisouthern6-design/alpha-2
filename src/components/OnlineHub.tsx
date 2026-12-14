import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Ban,
  Calendar,
  Check,
  Coins,
  Compass,
  Crown,
  Eye,
  Flag,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Megaphone,
  MessageSquare,
  Palette,
  Send,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Swords,
  Trophy,
  Tv,
  Unlock,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AcademicState, Direction, MapId, NpcDefinition } from '../types/game';
import {
  getAllDecks,
  getUnlockedCampaignTitle,
  loadOnlineAvatar,
  type OnlineAvatarRecord,
  setActiveDeckId,
  updateOnlineAvatarRecord,
} from '../systems/modeStorage';
import {
  createOrUpdateCanonicalCharacter,
  DEFAULT_ONLINE_NOTIFICATIONS,
  loadCanonicalCharacter,
  loadOnlineProfile,
  setCanonicalTitleLoadout,
  type OnlineNotificationPreferences,
  type OnlinePrivacySettings,
  type OnlineProfileRecord,
  syncCanonicalCardCollection,
  syncTitleUnlocksToCanonical,
  unlockCanonicalCosmetics,
  updateOnlineProfile,
} from '../systems/canonicalCharacter';
import {
  OnlineWorldClient,
  type ChampionshipAnnouncement,
  type DormCompetitionPayload,
  type FriendStatusEntry,
  type InspectedPlayerProfile,
  type LiveDuelSummary,
  type MatchmakingStatusInfo,
  type OnlineActivitiesPayload,
  type OnlineChatEntry,
  type OnlineClubInfo,
  type OnlineLeaderboardEntry,
  type OnlinePlayerProfile,
  type OnlineTournamentLobby,
  type OnlineTradeRoom,
  type PartyStateInfo,
  type SeasonStatePayload,
  type ServerLedgerSnapshot,
  type ServerWorldMessage,
  type WorldDirectoryEntry,
  type WorldShardSummary,
} from '../systems/onlineClient';
import {
  buildOnlineNpcGreeting,
  canChallengeNpcOnline,
  computeOnlineLevelFromXp,
  computeServerAcademicState,
  ONLINE_COMPETITIVE_RULESETS,
  ONLINE_DORMS,
  ONLINE_EMOTES,
  ONLINE_EXPLORATION_SPOTS,
  ONLINE_NPC_CHALLENGES,
  ONLINE_NPC_ROSTER,
  ONLINE_SCAVENGE_CACHES,
  ONLINE_TOURNAMENT_PRESETS,
  ONLINE_TRAVEL_ZONES,
  SITTABLE_PROP_KINDS,
  type OnlineDormId,
  type OnlineLeaderboardCategory,
  type OnlineRulesetId,
  type OnlineTournamentFormat,
  type OnlineWorldEventInstance,
  type ServerAcademicClock,
} from '../data/onlineWorldData';
import {
  CARD_SLEEVES,
  DECK_BOXES,
  PROFILE_FRAMES,
  SHOWCASE_POSES,
  TITLE_CATALOG,
  TITLE_TREATMENTS,
} from '../data/titleCatalog';
import { type DeckFormat, validateDeckDefinition } from '../systems/deckValidation';
import { CARD_BY_PASSCODE, type DeckDefinition, getCard, STARTER_DECKS, type TcgCard } from '../data/tcgCards';
import { type CoinSide, type DuelSide, type DuelState } from '../engine/duelEngine';
import { getRotatingBlackMarketOffers, type BlackMarketOffer } from '../data/undergroundData';
import { unlockBoardThemeInStorage } from '../systems/undergroundSystem';
import { loadActiveBoardConfig, loadPurchasedBoardItems } from '../systems/boardStorage';
import { buildConfigFromTheme, type BoardThemeId } from '../data/duelBoards';
import { getMap, MAPS } from '../data/maps';
import { getNpcsForMap } from '../data/npcs';
import {
  getBuildingCanvas,
  getPropCanvas,
  getTileCanvas,
  isTileSolid,
  TILE_SIZE,
} from '../engine/tilesetRenderer';
import { getOverworldSprite } from '../engine/characterRenderer';
import { DuelArena } from './DuelArena';
import { OnlineClubsPanel, OnlineEventsAndDormsPanel } from './OnlineCommunityPanels';
import { OnlinePdaModal } from './OnlinePdaModal';
import { CardInspectModal, PixelCard } from './PixelCard';
import { DuelSpriteCanvas, OverworldSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import { TitleVaultModal } from './TitleVaultModal';
import { audio } from '../audio/sfx';
import { getDuelTrackForContext } from '../audio/soundtrack';

interface OnlineHubProps {
  onCreateOrEditAvatar: (existing: OnlineAvatarRecord | null) => void;
  onOpenDeckBuilder: () => void;
  onOpenBoardEditor: () => void;
  onExit: () => void;
}

type OnlineTab =
  | 'plaza'
  | 'players'
  | 'clubs'
  | 'events'
  | 'brackets'
  | 'spectate'
  | 'leaderboard'
  | 'market'
  | 'profile';

interface IncomingDuelInvite {
  roomId: string;
  fromId: string;
  fromName: string;
  fromRank: string;
  fromAppearance: Record<string, unknown>;
  fromDeck?: DeckDefinition;
  mode: '1v1' | 'tag';
  lpMode: 4000 | 8000 | 16000;
  format: DeckFormat;
  rulesetId?: OnlineRulesetId;
}

interface IncomingTradeInvite {
  roomId: string;
  fromId: string;
  fromName: string;
}

interface IncomingFriendRequest {
  fromId: string;
  fromName: string;
  fromRank: string;
}

interface IncomingPartyInvite {
  partyId: string;
  fromId: string;
  fromName: string;
}

interface IncomingClubInvite {
  clubId: string;
  clubName: string;
  emblem: string;
  fromId: string;
  fromName: string;
}

interface MatchProposalPrompt {
  proposalId: string;
  queueMode: '1v1_casual' | '1v1_ranked' | 'tag_coop';
  format: 'casual' | 'competitive';
  opponentName: string;
  opponentRank: string;
  opponentMmr: number;
}

interface RematchPrompt {
  roomId: string;
  fromId: string;
  fromName: string;
  mode: '1v1' | 'tag';
  lpMode: 4000 | 8000 | 16000;
  format: 'casual' | 'competitive';
}

interface ActivePvpSession {
  roomId: string;
  seat: 'host' | 'guest';
  mode: '1v1' | 'tag' | 'npc';
  lpMode: 4000 | 8000 | 16000;
  rulesetId?: OnlineRulesetId;
  seriesGame?: number;
  seriesScore?: { hostWins: number; guestWins: number };
  opponent: OnlinePlayerProfile;
  opponentDeck: DeckDefinition;
  myDeck: DeckDefinition;
  duelState: DuelState | null;
}

const TAG_BOSS_DECK: DeckDefinition = {
  id: 'online_tag_boss_duo',
  name: 'Cyber & Armed Tag Boss Duo',
  archetype: 'Cyber & Dragon Alliance',
  acePasscode: '01546123',
  description: 'Twin-engine Tag Boss deck uniting Cyber End Dragon and Armed Dragon.',
  mainDeck: [
    '70095154', '70095154', '70095154',
    '23557835', '23557835',
    '46384672', '46384672',
    '00980973', '00980973',
    '10509340', '10509340',
    '26202165', '14898066', '78658564',
    '37630732', '24094653', '55144522',
    '83764718', '72302403', '05318639',
    '66788016', '44095762', '56120475', '97077563',
  ],
  extraDeck: ['01546123', '74157028'],
};

const DIR_VEC: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

function sanitizeDeck(raw: DeckDefinition | undefined, fallback: DeckDefinition): DeckDefinition {
  if (!raw || !Array.isArray(raw.mainDeck) || raw.mainDeck.length < 10) return fallback;
  const main = raw.mainDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p]));
  const extra = (raw.extraDeck ?? []).filter((p) => Boolean(CARD_BY_PASSCODE[p]));
  if (main.length < 10) return fallback;
  return {
    ...raw,
    mainDeck: main,
    extraDeck: extra,
  };
}

function formatMapLabel(mapId: string): string {
  const m = MAPS[mapId as MapId];
  return m ? m.name : mapId.replace(/_/g, ' ');
}

export function OnlineHub({
  onCreateOrEditAvatar,
  onOpenDeckBuilder,
  onOpenBoardEditor,
  onExit,
}: OnlineHubProps) {
  const [avatar, setAvatar] = useState<OnlineAvatarRecord | null>(() => loadOnlineAvatar());
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;

  const [onlineProfile, setOnlineProfile] = useState<OnlineProfileRecord>(() => loadOnlineProfile());
  const [canonicalCosmetics, setCanonicalCosmetics] = useState<string[]>(
    () => loadCanonicalCharacter()?.unlockedCosmetics ?? []
  );

  const [tab, setTab] = useState<OnlineTab>('plaza');
  const [connStatus, setConnStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  // Multi-map & Instance State
  const [currentMapId, setCurrentMapId] = useState<MapId>(() => {
    const saved = loadOnlineProfile().lastMapId as MapId | undefined;
    return saved && MAPS[saved] ? saved : 'academy_plaza';
  });
  const currentMapIdRef = useRef<MapId>(currentMapId);
  currentMapIdRef.current = currentMapId;
  const [currentInstanceIndex, setCurrentInstanceIndex] = useState(1);
  const [instanceCount, setInstanceCount] = useState(1);

  const [players, setPlayers] = useState<OnlinePlayerProfile[]>([]);
  const [worldDirectory, setWorldDirectory] = useState<WorldDirectoryEntry[]>([]);
  const [worldShards, setWorldShards] = useState<WorldShardSummary[]>([]);
  const [academicClock, setAcademicClock] = useState<ServerAcademicClock>(() =>
    computeServerAcademicState(Date.now())
  );
  const academicClockRef = useRef(academicClock);
  academicClockRef.current = academicClock;
  const [clubs, setClubs] = useState<OnlineClubInfo[]>([]);
  const [worldEvents, setWorldEvents] = useState<OnlineWorldEventInstance[]>([]);
  const [activities, setActivities] = useState<OnlineActivitiesPayload | null>(null);
  const [dormCompetition, setDormCompetition] = useState<DormCompetitionPayload | null>(null);
  const [pdaOpen, setPdaOpen] = useState(false);
  const [titleVaultOpen, setTitleVaultOpen] = useState(false);
  const [titleVaultTab, setTitleVaultTab] = useState<'catalog' | 'tracks' | 'loadout'>('catalog');
  const [selectedNpc, setSelectedNpc] = useState<NpcDefinition | null>(null);
  const [localHangout, setLocalHangout] = useState<{
    action: 'none' | 'sitting' | 'dancing';
    label?: string;
  }>({ action: 'none' });
  const localHangoutRef = useRef(localHangout);
  localHangoutRef.current = localHangout;

  const [chatFeed, setChatFeed] = useState<OnlineChatEntry[]>([]);
  const [chatChannel, setChatChannel] = useState<
    'global' | 'local' | 'party' | 'club' | 'event' | 'whisper'
  >('global');
  const [whisperTargetId, setWhisperTargetId] = useState<string>('');
  const [chatInput, setChatInput] = useState('');

  const [leaderboard, setLeaderboard] = useState<OnlineLeaderboardEntry[]>([]);
  const [leaderboardCategory, setLeaderboardCategory] = useState<OnlineLeaderboardCategory>('ranked');
  const [categoryEntries, setCategoryEntries] = useState<Array<Record<string, unknown>>>([]);
  const [liveDuels, setLiveDuels] = useState<LiveDuelSummary[]>([]);
  const [tournaments, setTournaments] = useState<OnlineTournamentLobby[]>([]);
  const [announcements, setAnnouncements] = useState<ChampionshipAnnouncement[]>([]);
  const [seasonState, setSeasonState] = useState<SeasonStatePayload | null>(null);

  const [watchingSnapshot, setWatchingSnapshot] = useState<{
    roomId: string;
    hostName: string;
    guestName: string;
    state: DuelState | null;
    commentary: string[];
    spectatorCount: number;
    cheers?: number;
  } | null>(null);
  const [newTourTitle, setNewTourTitle] = useState('');
  const [newTourFormat, setNewTourFormat] = useState<OnlineTournamentFormat>('single_elimination');
  const [blackMarketSeed, setBlackMarketSeed] = useState<number>(() =>
    Math.floor(Date.now() / (15 * 60 * 1000))
  );
  const [toast, setToast] = useState<string | null>(null);

  // Social, Party & Moderation State
  const [selectedPlayer, setSelectedPlayer] = useState<OnlinePlayerProfile | null>(null);
  const [friends, setFriends] = useState<FriendStatusEntry[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [partyState, setPartyState] = useState<PartyStateInfo | null>(null);
  const [incomingFriendReq, setIncomingFriendReq] = useState<IncomingFriendRequest | null>(null);
  const [incomingPartyInvite, setIncomingPartyInvite] = useState<IncomingPartyInvite | null>(null);
  const [incomingClubInvite, setIncomingClubInvite] = useState<IncomingClubInvite | null>(null);
  const [inspectedProfile, setInspectedProfile] = useState<InspectedPlayerProfile | null>(null);
  const [reportTarget, setReportTarget] = useState<{ playerId: string; name: string } | null>(null);
  const [reportReason, setReportReason] = useState('Unsportsmanlike conduct');
  const [reportDetails, setReportDetails] = useState('');
  const [clubDraft, setClubDraft] = useState(() => loadOnlineProfile().clubName ?? '');

  // Duel, Matchmaking, Private Room & Rematch State
  const [incomingDuel, setIncomingDuel] = useState<IncomingDuelInvite | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<IncomingTradeInvite | null>(null);
  const [matchProposal, setMatchProposal] = useState<MatchProposalPrompt | null>(null);
  const [rematchOffer, setRematchOffer] = useState<RematchPrompt | null>(null);
  const [lastFinishedDuel, setLastFinishedDuel] = useState<{
    roomId: string;
    opponentName: string;
  } | null>(null);
  const [privateRoomCode, setPrivateRoomCode] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');

  const [pvpSession, setPvpSession] = useState<ActivePvpSession | null>(null);
  const [pvpCoinEvent, setPvpCoinEvent] = useState<{
    roomId: string;
    callerChoice: CoinSide;
    coinResult: CoinSide;
    winnerSide: DuelSide;
  } | null>(null);
  const pvpSessionRef = useRef<ActivePvpSession | null>(null);
  pvpSessionRef.current = pvpSession;

  const [tradeRoom, setTradeRoom] = useState<OnlineTradeRoom | null>(null);
  const [tradeDpInput, setTradeDpInput] = useState(0);
  const [tradePasscodes, setTradePasscodes] = useState<string[]>([]);
  const [inspectedCard, setInspectedCard] = useState<TcgCard | null>(null);
  const [matchmakingStatus, setMatchmakingStatus] = useState<MatchmakingStatusInfo | null>(null);
  const [activeReconnectRoomId, setActiveReconnectRoomId] = useState<string | null>(null);
  const [matchFormat, setMatchFormat] = useState<DeckFormat>('casual');
  const [selectedRuleset, setSelectedRuleset] = useState<OnlineRulesetId>('standard_8000');
  const [newTourRuleset, setNewTourRuleset] = useState<OnlineRulesetId>('retro_competitive');
  const [newTourVenue, setNewTourVenue] = useState<string>('world_summit_hall');
  const [selectedNpcChallengeId, setSelectedNpcChallengeId] = useState<string>('');

  const clientRef = useRef<OnlineWorldClient | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const bubblesRef = useRef<Record<string, { text: string; expiresAt: number }>>({});
  const remotePlayersRef = useRef<OnlinePlayerProfile[]>([]);
  const remotePlayersByIdRef = useRef<Map<string, OnlinePlayerProfile>>(new Map());
  remotePlayersRef.current = players;
  const onlineProfileRef = useRef(onlineProfile);
  onlineProfileRef.current = onlineProfile;

  const remoteInterpRef = useRef<
    Record<
      string,
      {
        px: number;
        py: number;
        targetX: number;
        targetY: number;
        facing: Direction;
        running: boolean;
        walkPhase: number;
      }
    >
  >({});

  const initialMap = getMap(currentMapId);
  const localPosRef = useRef({
    x: initialMap.defaultSpawn.x,
    y: initialMap.defaultSpawn.y,
    px: initialMap.defaultSpawn.x,
    py: initialMap.defaultSpawn.y,
    startX: initialMap.defaultSpawn.x,
    startY: initialMap.defaultSpawn.y,
    targetX: initialMap.defaultSpawn.x,
    targetY: initialMap.defaultSpawn.y,
    facing: initialMap.defaultSpawn.facing,
    moving: false,
    moveT: 0,
    walkFrame: 0,
    stepPhase: 0,
    running: false,
  });

  const decks = getAllDecks();
  const activeDeck = useMemo(
    () => decks.find((d) => d.id === avatar?.activeDeckId) ?? decks[0] ?? STARTER_DECKS[0],
    [decks, avatar?.activeDeckId]
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3800);
  }, []);

  const syncRemoteMapFromArray = useCallback((list: OnlinePlayerProfile[]) => {
    const map = new Map<string, OnlinePlayerProfile>();
    for (const rp of list) {
      map.set(rp.playerId, rp);
    }
    remotePlayersByIdRef.current = map;
  }, []);

  const syncLedgerToLocal = useCallback((ledger: ServerLedgerSnapshot) => {
    if (ledger.cardCollection && Object.keys(ledger.cardCollection).length > 0) {
      syncCanonicalCardCollection(ledger.cardCollection);
    }
    if (ledger.unlockedCosmetics && ledger.unlockedCosmetics.length > 0) {
      const updatedCanon = unlockCanonicalCosmetics(ledger.unlockedCosmetics);
      if (updatedCanon) setCanonicalCosmetics(updatedCanon.unlockedCosmetics);
      for (const k of ledger.unlockedCosmetics) {
        if (k.startsWith('board_theme:')) {
          unlockBoardThemeInStorage(k.replace('board_theme:', '') as BoardThemeId);
        }
      }
    }
    if (ledger.acquiredTitles || ledger.unlockedTitleTracks || ledger.unlockedCosmetics) {
      syncTitleUnlocksToCanonical(
        ledger.acquiredTitles ?? {},
        ledger.unlockedTitleTracks ?? [],
        ledger.unlockedCosmetics ?? []
      );
    }
    setCanonicalTitleLoadout({
      ...(ledger.title ? { equippedTitle: ledger.title } : {}),
      ...(ledger.equippedTitleFx ? { equippedTitleFx: ledger.equippedTitleFx } : {}),
      ...(ledger.equippedProfileFrame ? { equippedProfileFrame: ledger.equippedProfileFrame } : {}),
      ...(ledger.equippedCardSleeve ? { equippedCardSleeve: ledger.equippedCardSleeve } : {}),
      ...(ledger.equippedDeckBox ? { equippedDeckBox: ledger.equippedDeckBox } : {}),
      ...(ledger.equippedShowcasePose ? { equippedShowcasePose: ledger.equippedShowcasePose } : {}),
    });
    if (ledger.title) {
      updateOnlineAvatarRecord((prev) => ({ ...prev, title: ledger.title }));
    }
    const nextProf = updateOnlineProfile((prev) => ({
      ...prev,
      rank: ledger.rank,
      division: ledger.division,
      mmr: ledger.mmr,
      rp: ledger.rp,
      placementPlayed: typeof ledger.placementPlayed === 'number' ? ledger.placementPlayed : prev.placementPlayed,
      currentWinStreak:
        typeof ledger.currentWinStreak === 'number' ? ledger.currentWinStreak : prev.currentWinStreak,
      bestWinStreak: typeof ledger.bestWinStreak === 'number' ? ledger.bestWinStreak : prev.bestWinStreak,
      onlineXp: typeof ledger.onlineXp === 'number' ? ledger.onlineXp : prev.onlineXp,
      onlineLevel: typeof ledger.onlineLevel === 'number' ? ledger.onlineLevel : prev.onlineLevel,
      dormAffiliation: ledger.dormAffiliation ?? prev.dormAffiliation,
      dormContributionPts:
        typeof ledger.dormContributionPts === 'number'
          ? ledger.dormContributionPts
          : prev.dormContributionPts,
      clubContributionPts:
        typeof ledger.clubContributionPts === 'number'
          ? ledger.clubContributionPts
          : prev.clubContributionPts,
      wins: ledger.wins,
      losses: ledger.losses,
      rankedWins: ledger.rankedWins,
      rankedLosses: ledger.rankedLosses,
      casualWins: ledger.casualWins,
      casualLosses: ledger.casualLosses,
      tournamentsWon: ledger.tournamentsWon,
      onlineDp: ledger.onlineDp,
      reputation: ledger.reputation,
      honor: ledger.honor,
      undergroundRep: ledger.undergroundRep,
      undergroundWins: ledger.undergroundWins,
      friends: ledger.friends,
      blocked: ledger.blocked,
      privacy: ledger.privacy,
      notificationPrefs: ledger.notificationPrefs ?? prev.notificationPrefs ?? { ...DEFAULT_ONLINE_NOTIFICATIONS },
      clubId: ledger.clubId,
      clubName: ledger.clubName,
      clubRole: ledger.clubRole,
      titles: ledger.titles,
      unlockedCosmetics: ledger.unlockedCosmetics ?? prev.unlockedCosmetics,
      seasonId: ledger.seasonId,
      seasonPoints: ledger.seasonPoints,
      seasonChallenges: ledger.seasonChallenges,
      seasonTierClaims: ledger.seasonTierClaims ?? prev.seasonTierClaims,
      achievements: ledger.achievements,
      npcWins: ledger.npcWins ?? prev.npcWins,
      npcChallengeClears: ledger.npcChallengeClears ?? prev.npcChallengeClears,
      npcDailyClaims: ledger.npcDailyClaims ?? prev.npcDailyClaims,
      dormWeeklyClaims: ledger.dormWeeklyClaims ?? prev.dormWeeklyClaims,
      discoveredSpots: ledger.discoveredSpots ?? prev.discoveredSpots,
      scavengedCaches: ledger.scavengedCaches ?? prev.scavengedCaches,
      visitedOnlineZones: ledger.visitedOnlineZones ?? prev.visitedOnlineZones,
      uniqueTradePartners: ledger.uniqueTradePartners ?? prev.uniqueTradePartners,
      cardsTradedCount: typeof ledger.cardsTradedCount === 'number' ? ledger.cardsTradedCount : prev.cardsTradedCount,
      p2pTradesCompleted:
        typeof ledger.p2pTradesCompleted === 'number' ? ledger.p2pTradesCompleted : prev.p2pTradesCompleted,
      onlineTourneyMatchWins:
        typeof ledger.onlineTourneyMatchWins === 'number'
          ? ledger.onlineTourneyMatchWins
          : prev.onlineTourneyMatchWins,
      bo3Wins: typeof ledger.bo3Wins === 'number' ? ledger.bo3Wins : prev.bo3Wins,
      tagWins: typeof ledger.tagWins === 'number' ? ledger.tagWins : prev.tagWins,
      emotesUsedCount:
        typeof ledger.emotesUsedCount === 'number' ? ledger.emotesUsedCount : prev.emotesUsedCount,
      partyActionsCount:
        typeof ledger.partyActionsCount === 'number' ? ledger.partyActionsCount : prev.partyActionsCount,
      worldEventsJoined:
        typeof ledger.worldEventsJoined === 'number' ? ledger.worldEventsJoined : prev.worldEventsJoined,
      cheersGiven: typeof ledger.cheersGiven === 'number' ? ledger.cheersGiven : prev.cheersGiven,
      clubChallengesClaimedCount:
        typeof ledger.clubChallengesClaimedCount === 'number'
          ? ledger.clubChallengesClaimedCount
          : prev.clubChallengesClaimedCount,
      merchantStats: ledger.merchantStats ?? prev.merchantStats,
      equippedTitleFx: ledger.equippedTitleFx ?? prev.equippedTitleFx,
      equippedProfileFrame: ledger.equippedProfileFrame ?? prev.equippedProfileFrame,
      equippedCardSleeve: ledger.equippedCardSleeve ?? prev.equippedCardSleeve,
      equippedDeckBox: ledger.equippedDeckBox ?? prev.equippedDeckBox,
      equippedShowcasePose: ledger.equippedShowcasePose ?? prev.equippedShowcasePose,
      acquiredTitles: ledger.acquiredTitles ?? prev.acquiredTitles,
      unlockedTitleTracks: ledger.unlockedTitleTracks ?? prev.unlockedTitleTracks,
      activityProgress: ledger.activityProgress ?? prev.activityProgress,
      matchHistory: ledger.matchHistory,
      tournamentHistory: ledger.tournamentHistory,
      tradeHistory: ledger.tradeHistory,
      lastMapId: ledger.lastMapId,
    }));
    setOnlineProfile(nextProf);
    setBlockedIds(ledger.blocked);
    setClubDraft(ledger.clubName ?? '');
    const refreshed = loadOnlineAvatar();
    if (refreshed) setAvatar(refreshed);
  }, []);

  const warpToMap = useCallback(
    (targetMapId: MapId, tx?: number, ty?: number, tfacing?: Direction) => {
      const targetMap = getMap(targetMapId);
      const sx = typeof tx === 'number' ? tx : targetMap.defaultSpawn.x;
      const sy = typeof ty === 'number' ? ty : targetMap.defaultSpawn.y;
      const sf = tfacing ?? targetMap.defaultSpawn.facing;
      const p = localPosRef.current;
      p.x = sx;
      p.y = sy;
      p.px = sx;
      p.py = sy;
      p.startX = sx;
      p.startY = sy;
      p.targetX = sx;
      p.targetY = sy;
      p.moving = false;
      p.moveT = 0;
      p.walkFrame = 0;
      p.facing = sf;
      setCurrentMapId(targetMapId);
      updateOnlineProfile((prev) => ({ ...prev, lastMapId: targetMapId }));
      clientRef.current?.updateJoinPayload({ mapId: targetMapId, x: sx, y: sy, facing: sf });
      setLocalHangout({ action: 'none' });
      setSelectedNpc(null);
      setSelectedPlayer(null);
      clientRef.current?.send({
        type: 'move',
        mapId: targetMapId,
        x: sx,
        y: sy,
        facing: sf,
        running: false,
      });
    },
    []
  );

  // Periodic local campus clock refresh every 20s so day/weather transitions stay smooth
  useEffect(() => {
    const t = window.setInterval(() => {
      setAcademicClock(computeServerAcademicState(Date.now()));
    }, 20_000);
    return () => window.clearInterval(t);
  }, []);

  // Connect Authenticated WebSocket Client whenever Canonical Character exists
  useEffect(() => {
    const curAvatar = loadOnlineAvatar();
    setAvatar(curAvatar);
    if (!curAvatar) return;

    const allDecks = getAllDecks();
    const curDeck =
      allDecks.find((d) => d.id === curAvatar.activeDeckId) ?? allDecks[0] ?? STARTER_DECKS[0];
    const startMapId = currentMapIdRef.current;

    const client = new OnlineWorldClient({
      playerId: curAvatar.playerId,
      name: curAvatar.name,
      title: curAvatar.title,
      rank: curAvatar.rank,
      dormAffiliation: onlineProfileRef.current.dormAffiliation,
      onlineDp: curAvatar.onlineDp,
      wins: curAvatar.wins,
      losses: curAvatar.losses,
      reputation: curAvatar.reputation,
      undergroundRep: curAvatar.reputation,
      undergroundWins: 0,
      appearance: curAvatar.appearance,
      equippedBoard: curAvatar.equippedBoard ?? loadActiveBoardConfig(),
      activeDeckId: curAvatar.activeDeckId,
      deck: curDeck,
      cardCollection: curAvatar.cardCollection,
      mapId: startMapId,
      x: localPosRef.current.x,
      y: localPosRef.current.y,
      facing: localPosRef.current.facing,
    });
    clientRef.current = client;

    const unsubStatus = client.onStatus((s) => setConnStatus(s));
    const unsubMsg = client.subscribe((msg: ServerWorldMessage) => {
      const prefs = onlineProfileRef.current.notificationPrefs;
      if (msg.type === 'world_snapshot') {
        if (msg.mapId && MAPS[msg.mapId as MapId]) {
          setCurrentMapId(msg.mapId as MapId);
        }
        setCurrentInstanceIndex(msg.worldInstanceId ?? msg.instanceIndex ?? 1);
        setInstanceCount(msg.instanceCount ?? 1);
        setPlayers(msg.players);
        syncRemoteMapFromArray(msg.players);
        if (msg.worldPlayers) setWorldDirectory(msg.worldPlayers);
        if (msg.worldShards) setWorldShards(msg.worldShards);
        if (msg.academicClock) setAcademicClock(msg.academicClock);
        if (msg.clubs) setClubs(msg.clubs);
        if (msg.worldEvents) setWorldEvents(msg.worldEvents);
        if (msg.activities) setActivities(msg.activities);
        if (msg.dormCompetition) setDormCompetition(msg.dormCompetition);
        setChatFeed(msg.chat);
        setLeaderboard(msg.leaderboard);
        if (msg.liveDuels) setLiveDuels(msg.liveDuels);
        if (msg.tournaments) setTournaments(msg.tournaments);
        if (msg.announcements) setAnnouncements(msg.announcements);
        if (msg.blackMarketSeed) setBlackMarketSeed(msg.blackMarketSeed);
        if (msg.matchmaking) setMatchmakingStatus(msg.matchmaking);
        if (msg.season) setSeasonState(msg.season);
        if (msg.selfLedger) syncLedgerToLocal(msg.selfLedger);
        setActiveReconnectRoomId(msg.activeDuelRoomId ?? null);
      } else if (msg.type === 'instance_sync') {
        if (msg.mapId && MAPS[msg.mapId as MapId]) setCurrentMapId(msg.mapId as MapId);
        setCurrentInstanceIndex(msg.worldInstanceId ?? msg.instanceIndex);
        setInstanceCount(msg.instanceCount);
        if (msg.worldShards) setWorldShards(msg.worldShards);
        if (msg.activities) setActivities(msg.activities);
        setPlayers(msg.players);
        syncRemoteMapFromArray(msg.players);
        remoteInterpRef.current = {};
      } else if (msg.type === 'party_travel') {
        const dest = (MAPS[msg.mapId as MapId] ? msg.mapId : 'academy_plaza') as MapId;
        const p = localPosRef.current;
        p.x = msg.x;
        p.y = msg.y;
        p.px = msg.x;
        p.py = msg.y;
        p.targetX = msg.x;
        p.targetY = msg.y;
        p.moving = false;
        setLocalHangout({ action: 'none' });
        setCurrentMapId(dest);
        setCurrentInstanceIndex(msg.worldInstanceId ?? msg.instanceIndex);
        setInstanceCount(msg.instanceCount);
        setPlayers(msg.players);
        syncRemoteMapFromArray(msg.players);
        remoteInterpRef.current = {};
        updateOnlineProfile((prev) => ({ ...prev, lastMapId: dest }));
        if (prefs.party) notify(`Party Travel: Followed ${msg.leaderName} to ${formatMapLabel(dest)}`);
      } else if (msg.type === 'world_directory') {
        setWorldDirectory(msg.worldPlayers);
        if (msg.worldShards) setWorldShards(msg.worldShards);
      } else if (msg.type === 'academic_clock_sync') {
        setAcademicClock(msg.academicClock);
      } else if (msg.type === 'clubs_sync') {
        setClubs(msg.clubs);
      } else if (msg.type === 'club_invite_received') {
        audio.confirm();
        setIncomingClubInvite(msg);
      } else if (msg.type === 'dorm_competition_sync') {
        setDormCompetition(msg.dormCompetition);
        if (msg.updatedProfile) syncLedgerToLocal(msg.updatedProfile);
      } else if (msg.type === 'world_events_sync') {
        setWorldEvents(msg.worldEvents);
        if (msg.dormCompetition) setDormCompetition(msg.dormCompetition);
        if (msg.activities) setActivities(msg.activities);
        if (msg.updatedProfile) syncLedgerToLocal(msg.updatedProfile);
      } else if (msg.type === 'event_reward_claimed') {
        audio.reward();
        setWorldEvents(msg.worldEvents);
        setDormCompetition(msg.dormCompetition);
        syncLedgerToLocal(msg.updatedProfile);
        notify(`Event Reward Claimed: +${msg.rewardDp} DP · +${msg.rewardXp} XP!`);
      } else if (msg.type === 'exhibition_cheered') {
        setWatchingSnapshot((prev) =>
          prev && prev.roomId === msg.roomId
            ? { ...prev, commentary: msg.commentary, cheers: msg.cheers }
            : prev
        );
        if (msg.activities) setActivities(msg.activities);
        if (msg.updatedProfile) syncLedgerToLocal(msg.updatedProfile);
        if (prefs.exhibitions) notify(`📣 ${msg.fromName} cheered! (+${msg.cheers} total)`);
      } else if (msg.type === 'exploration_claimed') {
        audio.reward();
        if (msg.rewardCosmetic) {
          const updatedCanon = unlockCanonicalCosmetics([msg.rewardCosmetic]);
          if (updatedCanon) setCanonicalCosmetics(updatedCanon.unlockedCosmetics);
        }
        syncLedgerToLocal(msg.updatedProfile);
        setActivities(msg.activities);
        notify(
          `Landmark Discovered! +${msg.rewardDp} DP${
            msg.partyBonusDp ? ` (incl. +${msg.partyBonusDp} Co-op Bonus!)` : ''
          } · +${msg.rewardXp} XP${msg.rewardTitle ? ` · Title "${msg.rewardTitle}"` : ''}${
            msg.rewardCosmetic ? ' · New Cosmetic Unlocked!' : ''
          }`
        );
      } else if (msg.type === 'scavenge_claimed') {
        audio.reward();
        syncLedgerToLocal(msg.updatedProfile);
        notify(`Scavenged ${msg.cacheName}! +${msg.rewardDp} DP · +${msg.rewardXp} XP`);
      } else if (msg.type === 'title_unlocked') {
        audio.reward();
        syncLedgerToLocal(msg.updatedProfile);
        const titleNames = msg.newlyUnlocked.map((t) => t.name).join(', ');
        const trackNote =
          msg.newlyUnlockedTracks && msg.newlyUnlockedTracks.length > 0
            ? ` · Track Completed: ${msg.newlyUnlockedTracks[0].name}`
            : '';
        if (titleNames) {
          notify(`Title Unlocked: ${titleNames}${trackNote}!`);
        }
      } else if (msg.type === 'title_loadout_updated') {
        audio.confirm();
        syncLedgerToLocal(msg.updatedProfile);
        notify('Title & Prestige Loadout updated.');
      } else if (msg.type === 'activity_claimed') {
        audio.reward();
        setActivities(msg.activities);
        setDormCompetition(msg.dormCompetition);
        syncLedgerToLocal(msg.updatedProfile);
        notify(`Activity Reward: +${msg.rewardDp} DP · +${msg.rewardXp} XP · +${msg.rewardDormPts} Dorm Pts!`);
      } else if (msg.type === 'activities_sync') {
        setActivities(msg.activities);
      } else if (msg.type === 'notifications_updated') {
        setOnlineProfile((prev) => updateOnlineProfile((p) => ({ ...p, notificationPrefs: msg.prefs })) ?? prev);
        notify('Online notification preferences saved.');
      } else if (msg.type === 'ledger_synced') {
        if (msg.updatedProfile) syncLedgerToLocal(msg.updatedProfile);
      } else if (msg.type === 'matchmaking_status') {
        setMatchmakingStatus(msg.status);
      } else if (msg.type === 'matchmaking_found') {
        audio.confirm();
        setMatchProposal(msg);
      } else if (msg.type === 'matchmaking_declined') {
        setMatchProposal(null);
        notify(msg.reason);
      } else if (msg.type === 'private_duel_created') {
        setPrivateRoomCode(msg.code);
        audio.confirm();
        notify(`Private Duel Code ${msg.code} ready!`);
      } else if (msg.type === 'friends_sync') {
        setFriends(msg.friends);
        setBlockedIds(msg.blocked);
      } else if (msg.type === 'friend_request_received') {
        audio.confirm();
        setIncomingFriendReq(msg);
      } else if (msg.type === 'party_state') {
        setPartyState(msg.party);
      } else if (msg.type === 'party_invite_received') {
        if (prefs.party) audio.confirm();
        setIncomingPartyInvite(msg);
      } else if (msg.type === 'privacy_updated') {
        setOnlineProfile((prev) => {
          const next = updateOnlineProfile((p) => ({ ...p, privacy: msg.privacy }));
          return next ?? prev;
        });
        notify('Privacy settings saved.');
      } else if (msg.type === 'profile_data') {
        setInspectedProfile(msg.profile);
      } else if (msg.type === 'report_submitted') {
        setReportTarget(null);
        setReportDetails('');
        notify(`Report ${msg.reportId} logged against ${msg.targetName}.`);
      } else if (msg.type === 'duel_reconnected') {
        const av = avatarRef.current;
        if (!av) return;
        const myDecks = getAllDecks();
        const myDeck = myDecks.find((d) => d.id === av.activeDeckId) ?? myDecks[0] ?? STARTER_DECKS[0];
        setActiveReconnectRoomId(null);
        setPvpCoinEvent(
          msg.coinToss
            ? {
                roomId: msg.roomId,
                callerChoice: msg.coinToss.callerChoice,
                coinResult: msg.coinToss.coinResult,
                winnerSide: msg.coinToss.winnerSide,
              }
            : null
        );
        setPvpSession({
          roomId: msg.roomId,
          seat: msg.seat,
          mode: msg.mode,
          lpMode: msg.lpMode,
          opponent: msg.opponent,
          opponentDeck: STARTER_DECKS[1] ?? STARTER_DECKS[0],
          myDeck,
          duelState: msg.snapshot,
        });
        notify('Reconnected to live authoritative duel!');
      } else if (msg.type === 'live_duels_list') {
        setLiveDuels(msg.duels);
        if (msg.tournaments) setTournaments(msg.tournaments);
        if (msg.announcements) setAnnouncements(msg.announcements);
      } else if (msg.type === 'online_tournaments_list') {
        setTournaments(msg.tournaments);
      } else if (msg.type === 'championship_announcement') {
        setAnnouncements((prev) => [msg.announcement, ...prev].slice(0, 15));
        if (prefs.events) notify(`★ ${msg.announcement.title}`);
      } else if (msg.type === 'spectate_joined' || msg.type === 'spectate_frame') {
        setWatchingSnapshot((prev) => ({
          roomId: msg.room.id,
          hostName: msg.room.hostName,
          guestName: msg.room.guestName,
          state: msg.snapshot,
          commentary: msg.commentary,
          spectatorCount: msg.spectatorCount,
          cheers: prev?.roomId === msg.room.id ? prev.cheers : 0,
        }));
      } else if (msg.type === 'spectate_ended') {
        setWatchingSnapshot((prev) =>
          prev && prev.roomId === msg.roomId
            ? {
                ...prev,
                commentary: [`GAME SET! ${msg.winnerName} wins!`, ...prev.commentary],
              }
            : prev
        );
      } else if (msg.type === 'player_joined') {
        remotePlayersByIdRef.current.set(msg.player.playerId, msg.player);
        setPlayers((prev) => {
          const rest = prev.filter((p) => p.playerId !== msg.player.playerId);
          return [...rest, msg.player];
        });
      } else if (msg.type === 'player_moved') {
        // High-frequency path at 100 players: mutate ref-backed state + canvas interpolation WITHOUT triggering full React tree re-renders
        const cur = remotePlayersByIdRef.current.get(msg.playerId);
        if (cur) {
          remotePlayersByIdRef.current.set(msg.playerId, {
            ...cur,
            mapId: msg.mapId,
            instanceIndex: msg.worldInstanceId ?? msg.instanceIndex ?? cur.instanceIndex,
            worldInstanceId: msg.worldInstanceId ?? cur.worldInstanceId,
            x: msg.x,
            y: msg.y,
            facing: msg.facing,
            running: msg.running,
            hangoutAction: msg.hangoutAction ?? cur.hangoutAction,
            hangoutLabel: msg.hangoutLabel ?? cur.hangoutLabel,
          });
        }
        const existingInterp = remoteInterpRef.current[msg.playerId];
        remoteInterpRef.current[msg.playerId] = {
          px: existingInterp ? existingInterp.px : msg.x,
          py: existingInterp ? existingInterp.py : msg.y,
          targetX: msg.x,
          targetY: msg.y,
          facing: msg.facing,
          running: Boolean(msg.running),
          walkPhase: existingInterp ? existingInterp.walkPhase : 0,
        };
      } else if (msg.type === 'player_updated') {
        remotePlayersByIdRef.current.set(msg.player.playerId, msg.player);
        setPlayers((prev) =>
          prev.map((p) => (p.playerId === msg.player.playerId ? msg.player : p))
        );
        setLeaderboard((prev) => {
          const existing = prev.find((e) => e.playerId === msg.player.playerId);
          const rest = prev.filter((e) => e.playerId !== msg.player.playerId);
          return [
            ...rest,
            {
              playerId: msg.player.playerId,
              name: msg.player.name,
              title: msg.player.title,
              rank: msg.player.rank,
              mmr: msg.player.mmr ?? existing?.mmr ?? 1000,
              rp: msg.player.rp ?? existing?.rp ?? 0,
              division: msg.player.division ?? existing?.division,
              tournamentsWon: msg.player.tournamentsWon ?? existing?.tournamentsWon,
              wins: msg.player.wins,
              losses: msg.player.losses,
              reputation: msg.player.reputation,
              undergroundRep: msg.player.undergroundRep,
              undergroundWins: msg.player.undergroundWins,
              seasonPoints: msg.player.seasonPoints ?? existing?.seasonPoints,
              updatedAt: new Date().toISOString(),
            },
          ].sort(
            (a, b) =>
              (b.rp ?? 0) + b.undergroundRep + b.wins * 40 -
              ((a.rp ?? 0) + a.undergroundRep + a.wins * 40)
          );
        });
      } else if (msg.type === 'player_left') {
        remotePlayersByIdRef.current.delete(msg.playerId);
        setPlayers((prev) => prev.filter((p) => p.playerId !== msg.playerId));
        delete remoteInterpRef.current[msg.playerId];
      } else if (msg.type === 'chat_message') {
        setChatFeed((prev) => [...prev.slice(-99), msg.entry]);
        bubblesRef.current[msg.entry.playerId] = {
          text: msg.entry.text.slice(0, 28),
          expiresAt: performance.now() + 4200,
        };
      } else if (msg.type === 'duel_invite') {
        if (prefs.challenges) audio.confirm();
        setIncomingDuel({
          roomId: msg.roomId,
          fromId: msg.fromId,
          fromName: msg.fromName,
          fromRank: msg.fromRank,
          fromAppearance: msg.fromAppearance as Record<string, unknown>,
          fromDeck: msg.fromDeck,
          mode: msg.mode === 'tag' ? 'tag' : '1v1',
          lpMode: msg.lpMode,
          format: msg.format === 'competitive' ? 'competitive' : 'casual',
          rulesetId: msg.rulesetId,
        });
      } else if (msg.type === 'duel_declined') {
        audio.bump();
        notify(`${msg.byName} declined the duel.`);
      } else if (msg.type === 'duel_started') {
        const av = avatarRef.current;
        if (!av) return;
        const mode: '1v1' | 'tag' | 'npc' =
          msg.mode === 'tag' ? 'tag' : msg.mode === 'npc' ? 'npc' : '1v1';
        const myDecks = getAllDecks();
        const myDeck = myDecks.find((d) => d.id === av.activeDeckId) ?? myDecks[0] ?? STARTER_DECKS[0];
        const oppDeck = sanitizeDeck(msg.opponentDeck, STARTER_DECKS[1] ?? STARTER_DECKS[0]);
        setMatchmakingStatus(null);
        setMatchProposal(null);
        setRematchOffer(null);
        setPrivateRoomCode(null);
        setActiveReconnectRoomId(null);
        setSelectedPlayer(null);
        setSelectedNpc(null);
        setIncomingDuel(null);
        setPvpCoinEvent(null);
        setPvpSession({
          roomId: msg.roomId,
          seat: msg.seat,
          mode,
          lpMode: mode === 'tag' ? 16000 : msg.lpMode,
          rulesetId: msg.rulesetId,
          seriesGame: msg.seriesGame,
          seriesScore: msg.seriesScore,
          opponent: msg.opponent,
          opponentDeck: mode === 'tag' ? TAG_BOSS_DECK : oppDeck,
          myDeck,
          duelState: msg.snapshot ?? null,
        });
      } else if (msg.type === 'duel_coin_result') {
        setPvpCoinEvent({
          roomId: msg.roomId,
          callerChoice: msg.callerChoice,
          coinResult: msg.coinResult,
          winnerSide: msg.winnerSide,
        });
      } else if (msg.type === 'duel_peer_snapshot') {
        setPvpSession((prev) =>
          prev && prev.roomId === msg.roomId ? { ...prev, duelState: msg.snapshot } : prev
        );
      } else if (msg.type === 'duel_action_rejected') {
        audio.bump();
        setPvpSession((prev) =>
          prev && prev.roomId === msg.roomId ? { ...prev, duelState: msg.snapshot } : prev
        );
        notify(msg.reason);
      } else if (msg.type === 'duel_rematch_offer') {
        audio.confirm();
        setRematchOffer(msg);
      } else if (msg.type === 'series_game_transition') {
        audio.confirm();
        setPvpCoinEvent(null);
        setPvpSession((prev) =>
          prev && prev.roomId === msg.roomId
            ? {
                ...prev,
                duelState: msg.snapshot,
                seriesGame: msg.nextGame,
                seriesScore: msg.seriesScore,
              }
            : prev
        );
        notify(
          `Best-of-3 Game ${msg.gameCompleted} -> ${msg.gameWinnerName} (${msg.seriesScore.hostWins}-${msg.seriesScore.guestWins}) · Starting Game ${msg.nextGame}!`
        );
      } else if (msg.type === 'duel_ended') {
        setPvpCoinEvent(null);
        if (msg.season) setSeasonState(msg.season);
        if (msg.activities) setActivities(msg.activities);
        if (msg.dormCompetition) setDormCompetition(msg.dormCompetition);
        if (msg.updatedProfile) syncLedgerToLocal(msg.updatedProfile);
        if (msg.challengeCleared?.rewardCosmetic) {
          const updatedCanon = unlockCanonicalCosmetics([msg.challengeCleared.rewardCosmetic]);
          if (updatedCanon) setCanonicalCosmetics(updatedCanon.unlockedCosmetics);
        }
        const session = pvpSessionRef.current;
        const av = avatarRef.current;
        if (session && session.roomId === msg.roomId) {
          const won =
            session.mode === 'tag'
              ? msg.winnerId === 'tag_team'
              : msg.winnerId === av?.playerId;
          if (session.mode !== 'npc') {
            setLastFinishedDuel({
              roomId: msg.roomId,
              opponentName: session.opponent.name,
            });
          }
          setPvpSession(null);
          const extras: string[] = [];
          if (msg.dailyNpcBonusDp) extras.push(`+${msg.dailyNpcBonusDp} Daily NPC Bonus`);
          if (msg.challengeCleared) extras.push(`Contract "${msg.challengeCleared.title}" Cleared!`);
          if (msg.placementCompletedBonus) extras.push(`+${msg.placementCompletedBonus} RP Calibration Bonus!`);
          notify(
            won
              ? `Victory! ${msg.reason ?? 'Duel won'}${extras.length ? ` · ${extras.join(' · ')}` : ' · Online XP, DP & Dorm Pts updated!'}`
              : `Duel Complete (${msg.reason ?? 'Match concluded'})`
          );
        }
      } else if (msg.type === 'club_challenge_claimed') {
        audio.reward();
        setClubs(msg.clubs);
        syncLedgerToLocal(msg.updatedProfile);
        notify(
          `Club Challenge Claimed! +${msg.rewardClubXp} Club XP · +${msg.rewardClubPts} Club Pts · +${msg.rewardMemberDp} DP!`
        );
      } else if (msg.type === 'dorm_weekly_claimed') {
        audio.reward();
        setDormCompetition(msg.dormCompetition);
        syncLedgerToLocal(msg.updatedProfile);
        notify(
          `Dorm Weekly Objective Claimed! +${msg.rewardDp} DP · +${msg.rewardXp} XP · +${msg.rewardDormPts} Dorm Pts!`
        );
      } else if (msg.type === 'season_tier_claimed') {
        audio.reward();
        syncLedgerToLocal(msg.updatedProfile);
        if (msg.rewardCosmetic) {
          const updatedCanon = unlockCanonicalCosmetics([msg.rewardCosmetic]);
          if (updatedCanon) setCanonicalCosmetics(updatedCanon.unlockedCosmetics);
        }
        notify(
          `Ranked Tier Milestone Unlocked! +${msg.rewardDp} DP · Title "${msg.rewardTitle}"!`
        );
      } else if (msg.type === 'leaderboard_data') {
        setCategoryEntries(msg.entries);
      } else if (msg.type === 'season_reward_claimed') {
        audio.reward();
        setSeasonState(msg.season);
        syncLedgerToLocal(msg.updatedProfile);
        if (msg.rewardCosmetic) {
          const updatedCanon = unlockCanonicalCosmetics([msg.rewardCosmetic]);
          if (updatedCanon) setCanonicalCosmetics(updatedCanon.unlockedCosmetics);
        }
        if (msg.rewardTitle) {
          const cur = loadCanonicalCharacter();
          if (cur) {
            createOrUpdateCanonicalCharacter(cur.name, cur.appearance, {
              equippedTitle: msg.rewardTitle,
            });
          }
        }
        notify(`Season Reward Claimed: +${msg.rewardPts} Pts · +${msg.rewardDp} DP!`);
      } else if (msg.type === 'market_purchase_complete') {
        audio.reward();
        syncLedgerToLocal(msg.updatedProfile);
        if (msg.clothingKey) {
          const updatedCanon = unlockCanonicalCosmetics([msg.clothingKey]);
          if (updatedCanon) setCanonicalCosmetics(updatedCanon.unlockedCosmetics);
        }
        if (msg.boardThemeId) {
          unlockBoardThemeInStorage(msg.boardThemeId as BoardThemeId);
        }
        notify(`Purchased ${msg.offerName} (-${msg.priceDp} Online DP)`);
      } else if (msg.type === 'trade_request') {
        if (prefs.trades) audio.confirm();
        setIncomingTrade({
          roomId: msg.roomId,
          fromId: msg.fromId,
          fromName: msg.fromName,
        });
      } else if (msg.type === 'trade_declined') {
        audio.bump();
        notify(`${msg.byName} declined your trade request.`);
      } else if (msg.type === 'trade_opened' || msg.type === 'trade_state') {
        setIncomingTrade(null);
        setSelectedPlayer(null);
        setTradeRoom(msg.room);
      } else if (msg.type === 'trade_error') {
        audio.bump();
        notify(msg.message);
      } else if (msg.type === 'trade_executed') {
        if (msg.updatedCollection) {
          syncCanonicalCardCollection(msg.updatedCollection);
        }
        if (msg.updatedProfile) {
          syncLedgerToLocal(msg.updatedProfile);
        } else {
          const nextProf = updateOnlineProfile((prev) => ({
            ...prev,
            onlineDp:
              typeof msg.updatedDp === 'number'
                ? msg.updatedDp
                : Math.max(0, prev.onlineDp + msg.dpDelta),
            tradeHistory: msg.tradeHistoryEntry
              ? [msg.tradeHistoryEntry, ...prev.tradeHistory].slice(0, 30)
              : prev.tradeHistory,
          }));
          setOnlineProfile(nextProf);
        }
        if (msg.season) setSeasonState(msg.season);
        const refreshed = loadOnlineAvatar();
        if (refreshed) setAvatar(refreshed);
        setTradeRoom(null);
        setTradePasscodes([]);
        setTradeDpInput(0);
        audio.reward();
        notify(`Atomic trade executed with ${msg.partnerName}!`);
      } else if (msg.type === 'trade_cancelled') {
        setTradeRoom(null);
        setTradePasscodes([]);
        setTradeDpInput(0);
        notify('Trade cancelled.');
      } else if (msg.type === 'error') {
        audio.bump();
        notify(msg.message);
      }
    });

    client.connect();

    return () => {
      unsubStatus();
      unsubMsg();
      client.disconnect();
      clientRef.current = null;
    };
  }, [notify, syncLedgerToLocal, syncRemoteMapFromArray]);

  // Walkable World Keyboard Listener (WASD / Arrows + Shift Sprint + M Online PDA)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'm') {
        setPdaOpen((prev) => !prev);
        return;
      }
      if (
        k === 'w' ||
        k === 'a' ||
        k === 's' ||
        k === 'd' ||
        k === 'arrowup' ||
        k === 'arrowdown' ||
        k === 'arrowleft' ||
        k === 'arrowright' ||
        k === 'shift'
      ) {
        keysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysRef.current.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Multi-Map 60fps Renderer, Scheduled Academy NPCs, Weather Lighting, Exploration Spots & Ref-Backed Remote Players
  useEffect(() => {
    if (!avatar || tab !== 'plaza') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = getMap(currentMapId);
    const clk = academicClockRef.current;
    const syntheticAcademic = clk as unknown as AcademicState;
    const npcs = getNpcsForMap(currentMapId, syntheticAcademic);
    const mapSpots = ONLINE_EXPLORATION_SPOTS.filter((s) => s.mapId === currentMapId);
    const mapCaches = ONLINE_SCAVENGE_CACHES.filter((c) => c.mapId === currentMapId);

    const isBlockedTile = (tx: number, ty: number) => {
      if (tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return true;
      if (isTileSolid(map.tiles[ty][tx])) return true;
      for (const s of map.structures) {
        for (const r of s.solidRects) {
          if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return true;
        }
      }
      for (const pr of map.props) {
        if (pr.solid && pr.x === tx && pr.y === ty) return true;
      }
      for (const n of npcs) {
        if (n.x === tx && n.y === ty) return true;
      }
      return false;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = Math.max(320, parent.clientWidth);
      canvas.height = Math.max(260, parent.clientHeight);
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = localPosRef.current;
      const animFrame = Math.floor(now / 300) % 4;
      const modalBusy = Boolean(
        pvpSessionRef.current || tradeRoom || inspectedProfile || reportTarget || selectedNpc || pdaOpen
      );

      if (!modalBusy) {
        const sprinting = keysRef.current.has('shift');
        p.running = sprinting;
        const speed = sprinting ? 7.6 : 4.6;

        if (p.moving) {
          p.moveT += dt * speed;
          if (p.moveT >= 1) {
            p.x = p.targetX;
            p.y = p.targetY;
            p.px = p.x;
            p.py = p.y;
            p.moving = false;
            p.moveT = 0;
            p.stepPhase = (p.stepPhase + 1) % 2;

            // Check step-on map warp
            const warp = map.warps.find((w) => w.triggerOnStep && w.x === p.x && w.y === p.y && !w.elevatorBuildingId);
            if (warp && MAPS[warp.targetMap]) {
              warpToMap(warp.targetMap, warp.targetX, warp.targetY, warp.targetFacing);
              return;
            }

            if (localHangoutRef.current.action === 'sitting') {
              setLocalHangout({ action: 'none' });
            }

            clientRef.current?.send({
              type: 'move',
              mapId: currentMapId,
              x: p.x,
              y: p.y,
              facing: p.facing,
              running: p.running,
            });
          } else {
            p.px = p.startX + (p.targetX - p.startX) * p.moveT;
            p.py = p.startY + (p.targetY - p.startY) * p.moveT;
            p.walkFrame = p.moveT < 0.5 ? (p.stepPhase === 0 ? 1 : 3) : 0;
          }
        }
        if (!p.moving) {
          const ks = keysRef.current;
          const dir: Direction | null = ks.has('w') || ks.has('arrowup')
            ? 'up'
            : ks.has('s') || ks.has('arrowdown')
              ? 'down'
              : ks.has('a') || ks.has('arrowleft')
                ? 'left'
                : ks.has('d') || ks.has('arrowright')
                  ? 'right'
                  : null;
          if (dir) {
            p.facing = dir;
            const [dx, dy] = DIR_VEC[dir];
            const nx = p.x + dx;
            const ny = p.y + dy;
            if (!isBlockedTile(nx, ny)) {
              p.startX = p.x;
              p.startY = p.y;
              p.targetX = nx;
              p.targetY = ny;
              p.moving = true;
              p.moveT = 0;
            }
          } else {
            p.walkFrame = 0;
          }
        }
      }

      // Draw Map + Entities
      const scale = 2;
      const ts = TILE_SIZE * scale;
      const camX = Math.max(
        0,
        Math.min(map.width * ts - canvas.width, Math.round((p.px + 0.5) * ts - canvas.width / 2))
      );
      const camY = Math.max(
        0,
        Math.min(map.height * ts - canvas.height, Math.round((p.py + 0.5) * ts - canvas.height / 2))
      );

      ctx.fillStyle = map.ambientSky || '#071124';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(-camX, -camY);

      const startX = Math.max(0, Math.floor(camX / ts) - 1);
      const endX = Math.min(map.width - 1, Math.ceil((camX + canvas.width) / ts) + 1);
      const startY = Math.max(0, Math.floor(camY / ts) - 1);
      const endY = Math.min(map.height - 1, Math.ceil((camY + canvas.height) / ts) + 1);

      for (let ty = startY; ty <= endY; ty++) {
        for (let tx = startX; tx <= endX; tx++) {
          const tc = getTileCanvas(map.tiles[ty][tx], (tx * 7 + ty * 13) & 3, animFrame, false);
          ctx.drawImage(tc, tx * ts, ty * ts, ts, ts);
        }
      }

      const drawables: Array<{ sortY: number; draw: () => void }> = [];
      for (const s of map.structures) {
        drawables.push({
          sortY: (s.y + s.h) * ts,
          draw: () => {
            const bc = getBuildingCanvas(s.kind, s.w, s.h, animFrame);
            ctx.drawImage(bc, s.x * ts, s.y * ts, s.w * ts, s.h * ts);
          },
        });
      }
      for (const pr of map.props) {
        drawables.push({
          sortY: (pr.y + 0.9) * ts,
          draw: () => {
            const pc = getPropCanvas(pr.kind, animFrame);
            ctx.drawImage(
              pc.canvas,
              Math.round((pr.x + 0.5) * ts - pc.anchorX * scale),
              Math.round((pr.y + 1) * ts - pc.anchorY * scale),
              pc.canvas.width * scale,
              pc.canvas.height * scale
            );
          },
        });
      }

      // Online Exploration Landmarks on Current Map
      const discoveredSet = new Set(onlineProfileRef.current.discoveredSpots);
      for (const spot of mapSpots) {
        const found = discoveredSet.has(spot.id);
        drawables.push({
          sortY: (spot.y + 0.85) * ts,
          draw: () => {
            const cx = Math.round((spot.x + 0.5) * ts);
            const cy = Math.round((spot.y + 0.5) * ts + Math.sin(now / 280) * 2);
            ctx.fillStyle = found ? 'rgba(22, 163, 74, 0.25)' : 'rgba(250, 204, 21, 0.35)';
            ctx.beginPath();
            ctx.arc(cx, cy, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = found ? '#4ade80' : '#facc15';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = found ? '#bbf7d0' : '#fef08a';
            ctx.fillText(found ? '✓' : '★', cx, cy + 4);
          },
        });
      }

      // Online Scavenge Caches on Current Map
      const scavengedSet = new Set(onlineProfileRef.current.scavengedCaches ?? []);
      for (const cache of mapCaches) {
        const claimed = scavengedSet.has(cache.id);
        drawables.push({
          sortY: (cache.y + 0.85) * ts,
          draw: () => {
            const cx = Math.round((cache.x + 0.5) * ts);
            const cy = Math.round((cache.y + 0.5) * ts + Math.cos(now / 320) * 1.5);
            ctx.fillStyle = claimed ? 'rgba(22, 163, 74, 0.22)' : 'rgba(14, 165, 233, 0.35)';
            ctx.fillRect(cx - 10, cy - 9, 20, 18);
            ctx.strokeStyle = claimed ? '#4ade80' : cache.rarity === 'Relic' ? '#facc15' : '#38bdf8';
            ctx.lineWidth = 2;
            ctx.strokeRect(cx - 10, cy - 9, 20, 18);
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = claimed ? '#bbf7d0' : '#fef08a';
            ctx.fillText(claimed ? '✓' : '◆', cx, cy + 4);
          },
        });
      }

      const drawAvatarEntity = (
        entAvatar: Partial<typeof avatar.appearance>,
        ex: number,
        ey: number,
        facing: Direction,
        walkFrame: number,
        running: boolean,
        label: string,
        sublabel: string,
        badgeKind: 'self' | 'player' | 'npc',
        entityId: string,
        hangoutAction: 'none' | 'sitting' | 'dancing' = 'none'
      ) => {
        drawables.push({
          sortY: (ey + 0.96) * ts,
          draw: () => {
            const sprite = getOverworldSprite(entAvatar, facing, walkFrame, false, running);
            const sw = 36;
            const sh = 48;
            const sitOffsetY = hangoutAction === 'sitting' ? 5 : 0;
            const danceOffsetY = hangoutAction === 'dancing' ? Math.round(Math.sin(now / 140) * 3) : 0;
            const sx = Math.round(ex * ts);
            const drawX = sx + Math.round((ts - sw) / 2);
            const sy = Math.round((ey + 1) * ts - sh) + sitOffsetY + danceOffsetY;
            const centerX = sx + Math.round(ts / 2);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.ellipse(centerX, Math.round((ey + 0.92) * ts), 8 * scale, 3 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(sprite, drawX, sy, sw, sh);

            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            const tw = Math.max(46, ctx.measureText(label).width + 10);
            ctx.fillStyle =
              badgeKind === 'self'
                ? 'rgba(30, 58, 138, 0.9)'
                : badgeKind === 'npc'
                  ? 'rgba(20, 83, 45, 0.85)'
                  : 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(Math.round(centerX - tw / 2), sy - 16, Math.round(tw), 14);
            ctx.strokeStyle =
              badgeKind === 'self' ? '#facc15' : badgeKind === 'npc' ? '#4ade80' : '#38bdf8';
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(centerX - tw / 2), sy - 16, Math.round(tw), 14);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, centerX, sy - 6);

            const bubble = bubblesRef.current[entityId];
            if (bubble && bubble.expiresAt > now) {
              const bw = Math.max(54, ctx.measureText(bubble.text).width + 12);
              ctx.fillStyle = '#fefce8';
              ctx.fillRect(Math.round(centerX - bw / 2), sy - 34, Math.round(bw), 15);
              ctx.strokeStyle = '#142342';
              ctx.strokeRect(Math.round(centerX - bw / 2), sy - 34, Math.round(bw), 15);
              ctx.fillStyle = '#142342';
              ctx.fillText(bubble.text, centerX, sy - 23);
            } else if (sublabel) {
              ctx.font = '9px sans-serif';
              ctx.fillStyle = badgeKind === 'npc' ? '#bbf7d0' : '#fde68a';
              ctx.fillText(sublabel, centerX, sy + sh + 11);
            }
          },
        });
      };

      // Scheduled Living World NPCs coexisting in Online World (with idle facing turn)
      const dirs: Direction[] = ['down', 'left', 'right', 'up'];
      for (let ni = 0; ni < npcs.length; ni++) {
        const npc = npcs[ni];
        const idleTurn = canChallengeNpcOnline(npc) ? dirs[(Math.floor(now / 3600) + ni) % 3] : npc.facing;
        drawAvatarEntity(
          npc.appearance,
          npc.x,
          npc.y,
          idleTurn,
          0,
          false,
          npc.name,
          canChallengeNpcOnline(npc) ? '[ONLINE DUELIST]' : '[NPC]',
          'npc',
          `npc_${npc.id}`
        );
      }

      // Local Canonical Character
      const myClubPrefix = onlineProfileRef.current.clubName ? `[${onlineProfileRef.current.clubName.slice(0, 6)}] ` : '';
      const selfSub =
        localHangoutRef.current.action === 'sitting'
          ? '🪑 Sitting'
          : localHangoutRef.current.action === 'dancing'
            ? '💃 Dancing'
            : `${myClubPrefix}${avatar.rank}`;
      drawAvatarEntity(
        avatar.appearance,
        p.px,
        p.py,
        p.facing,
        p.walkFrame,
        p.running,
        avatar.name,
        selfSub,
        'self',
        avatar.playerId,
        localHangoutRef.current.action
      );

      // Remote Human Players with smooth ref-backed interpolation (no React re-render per packet)
      for (const rp of remotePlayersByIdRef.current.values()) {
        if (rp.playerId === avatar.playerId || rp.mapId !== currentMapId) continue;
        let interp = remoteInterpRef.current[rp.playerId];
        if (!interp) {
          interp = {
            px: rp.x,
            py: rp.y,
            targetX: rp.x,
            targetY: rp.y,
            facing: rp.facing,
            running: Boolean(rp.running),
            walkPhase: 0,
          };
          remoteInterpRef.current[rp.playerId] = interp;
        }
        interp.targetX = rp.x;
        interp.targetY = rp.y;
        interp.facing = rp.facing;
        interp.running = Boolean(rp.running);
        const dx = interp.targetX - interp.px;
        const dy = interp.targetY - interp.py;
        const dist = Math.hypot(dx, dy);
        let walkFrame = 0;
        if (dist > 0.04) {
          const step = Math.min(1, dt * (interp.running ? 14 : 10));
          interp.px += dx * step;
          interp.py += dy * step;
          interp.walkPhase = (interp.walkPhase + dt * 10) % 4;
          walkFrame = Math.floor(interp.walkPhase);
        } else {
          interp.px = interp.targetX;
          interp.py = interp.targetY;
        }
        const rpSub =
          rp.status !== 'lobby'
            ? `[${rp.status.toUpperCase()}]`
            : rp.hangoutAction === 'sitting'
              ? '🪑 Sitting'
              : rp.hangoutAction === 'dancing'
                ? '💃 Dancing'
                : rp.clubName
                  ? `[${rp.clubName.slice(0, 6)}] ${rp.rank}`
                  : rp.rank;
        drawAvatarEntity(
          rp.appearance,
          interp.px,
          interp.py,
          interp.facing,
          walkFrame,
          interp.running,
          rp.name,
          rpSub,
          'player',
          rp.playerId,
          rp.hangoutAction === 'sitting' || rp.hangoutAction === 'dancing' ? rp.hangoutAction : 'none'
        );
      }

      drawables.sort((a, b) => a.sortY - b.sortY);
      for (const d of drawables) d.draw();
      ctx.restore();

      // Campus Time-of-Day Tint & Live Rain Weather Effect
      const clkNow = academicClockRef.current;
      if (!map.isInterior) {
        if (clkNow.timeOfDay === 'sunset' || clkNow.timeOfDay === 'evening') {
          ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (clkNow.timeOfDay === 'night') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        if (clkNow.weather === 'rain') {
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let r = 0; r < 34; r++) {
            const rx = ((r * 97 + Math.floor(now * 0.25)) % canvas.width);
            const ry = ((r * 73 + Math.floor(now * 0.55)) % canvas.height);
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 4, ry + 11);
          }
          ctx.stroke();
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [
    avatar,
    tab,
    currentMapId,
    academicClock.period,
    academicClock.weather,
    tradeRoom,
    inspectedProfile,
    reportTarget,
    selectedNpc,
    pdaOpen,
    warpToMap,
  ]);

  const handlePlazaCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !avatar) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const map = getMap(currentMapId);
    const ts = TILE_SIZE * 2;
    const p = localPosRef.current;
    const camX = Math.max(
      0,
      Math.min(map.width * ts - canvas.width, Math.round((p.px + 0.5) * ts - canvas.width / 2))
    );
    const camY = Math.max(
      0,
      Math.min(map.height * ts - canvas.height, Math.round((p.py + 0.5) * ts - canvas.height / 2))
    );
    const worldX = (cx + camX) / ts;
    const worldY = (cy + camY) / ts;

    // Click near a connected remote player in same map+instance
    const clickedRemote = Array.from(remotePlayersByIdRef.current.values()).find(
      (rp) =>
        rp.playerId !== avatar.playerId &&
        rp.mapId === currentMapId &&
        Math.abs((remoteInterpRef.current[rp.playerId]?.px ?? rp.x) + 0.5 - worldX) < 1.2 &&
        Math.abs((remoteInterpRef.current[rp.playerId]?.py ?? rp.y) + 0.5 - worldY) < 1.3
    );
    if (clickedRemote) {
      audio.cursor();
      setSelectedPlayer(clickedRemote);
      setSelectedNpc(null);
      return;
    }

    // Click near a scheduled map NPC -> Open Online NPC Interaction & Duel Challenge Modal
    const npcs = getNpcsForMap(currentMapId, academicClock as unknown as AcademicState);
    const clickedNpc = npcs.find(
      (n) => Math.abs(n.x + 0.5 - worldX) < 1.1 && Math.abs(n.y + 0.5 - worldY) < 1.2
    );
    if (clickedNpc) {
      audio.cursor();
      setSelectedNpc(clickedNpc);
      setSelectedPlayer(null);
      return;
    }

    // Click near an Exploration Landmark on this map
    const clickedSpot = ONLINE_EXPLORATION_SPOTS.find(
      (s) => s.mapId === currentMapId && Math.abs(s.x + 0.5 - worldX) < 1.4 && Math.abs(s.y + 0.5 - worldY) < 1.4
    );
    if (clickedSpot) {
      if (onlineProfile.discoveredSpots.includes(clickedSpot.id)) {
        notify(`${clickedSpot.title}: Already discovered!`);
      } else {
        clientRef.current?.send({ type: 'explore_claim', spotId: clickedSpot.id });
      }
      return;
    }

    // Click near a Scavenge Cache on this map
    const clickedCache = ONLINE_SCAVENGE_CACHES.find(
      (c) => c.mapId === currentMapId && Math.abs(c.x + 0.5 - worldX) < 1.4 && Math.abs(c.y + 0.5 - worldY) < 1.4
    );
    if (clickedCache) {
      if ((onlineProfile.scavengedCaches ?? []).includes(clickedCache.id)) {
        notify(`${clickedCache.name}: Already scavenged!`);
      } else {
        clientRef.current?.send({ type: 'scavenge_claim', cacheId: clickedCache.id });
      }
      return;
    }

    // Click near a sittable prop -> Sit or Stand
    const clickedSeat = map.props.find(
      (pr) =>
        SITTABLE_PROP_KINDS.has(pr.kind) &&
        Math.abs(pr.x + 0.5 - worldX) < 1.1 &&
        Math.abs(pr.y + 0.5 - worldY) < 1.1
    );
    if (clickedSeat && Math.hypot(clickedSeat.x - p.x, clickedSeat.y - p.y) <= 2.4) {
      const nextAct = localHangout.action === 'sitting' ? 'none' : 'sitting';
      setLocalHangout({ action: nextAct, label: clickedSeat.kind });
      clientRef.current?.send({
        type: 'hangout_update',
        action: nextAct,
        label: clickedSeat.kind.replace(/_/g, ' '),
        x: clickedSeat.x,
        y: clickedSeat.y,
        facing: p.facing,
      });
      return;
    }

    // Step 1 tile toward clicked coordinates
    const dx = Math.floor(worldX) - p.x;
    const dy = Math.floor(worldY) - p.y;
    if (dx === 0 && dy === 0) return;
    const dir: Direction =
      Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    const [sx, sy] = DIR_VEC[dir];
    const nx = p.x + sx;
    const ny = p.y + sy;
    if (nx > 0 && ny > 0 && nx < map.width - 1 && ny < map.height - 1 && !isTileSolid(map.tiles[ny][nx])) {
      p.facing = dir;
      p.x = nx;
      p.y = ny;
      p.px = nx;
      p.py = ny;
      const warp = map.warps.find((w) => w.triggerOnStep && w.x === nx && w.y === ny && !w.elevatorBuildingId);
      if (warp && MAPS[warp.targetMap]) {
        warpToMap(warp.targetMap, warp.targetX, warp.targetY, warp.targetFacing);
        return;
      }
      clientRef.current?.send({
        type: 'move',
        mapId: currentMapId,
        x: nx,
        y: ny,
        facing: dir,
      });
    }
  };

  const sendChat = (kind: 'chat' | 'emote', text: string, emoteId?: string) => {
    const clean = text.trim();
    if (!clean && !emoteId) return;
    if (kind === 'chat' && chatChannel === 'whisper' && !whisperTargetId) {
      notify('Select a duelist to Whisper first.');
      return;
    }
    const sent = clientRef.current?.send({
      type: kind,
      channel: kind === 'emote' ? 'emote' : chatChannel,
      recipientId: chatChannel === 'whisper' ? whisperTargetId : undefined,
      text: clean,
      emoteId,
    });
    if (!sent) notify('Reconnecting to live server...');
    if (kind === 'chat') setChatInput('');
  };

  const validateDeckForRuleset = (deck: DeckDefinition, rulesetId: OnlineRulesetId, overrideFormat?: DeckFormat) => {
    const meta = ONLINE_COMPETITIVE_RULESETS[rulesetId] ?? ONLINE_COMPETITIVE_RULESETS.standard_8000;
    const format = overrideFormat ?? meta.format;
    const baseCheck = validateDeckDefinition(deck, format);
    if (!baseCheck.valid) return baseCheck;
    if (meta.requiresFusion) {
      const hasFusion =
        (deck.extraDeck ?? []).some((p) => {
          const c = CARD_BY_PASSCODE[p];
          return c?.frame === 'fusion';
        }) ||
        deck.mainDeck.some(
          (p) => p === '24094653' || p === '37630732' || CARD_BY_PASSCODE[p]?.name.toLowerCase().includes('fusion')
        );
      if (!hasFusion) {
        return {
          ...baseCheck,
          valid: false,
          errors: ['Fusion Rush 4000 requires at least 1 Fusion Monster in Extra Deck or Polymerization / Fusion Spell.'],
        };
      }
    }
    return baseCheck;
  };

  const handleSendChallenge = (targetId: string, lpMode: 4000 | 8000 | 16000, mode: '1v1' | 'tag' = '1v1') => {
    const rulesetMeta = ONLINE_COMPETITIVE_RULESETS[selectedRuleset];
    const effectiveMode = mode === 'tag' ? 'tag' : rulesetMeta.mode;
    const effectiveLp = effectiveMode === 'tag' ? 16000 : lpMode;
    const check = validateDeckForRuleset(activeDeck, selectedRuleset, matchFormat);
    if (!check.valid) {
      audio.cancel();
      notify(check.errors[0] || `Active deck is not legal in ${rulesetMeta.shortLabel}.`);
      return;
    }
    audio.confirm();
    clientRef.current?.send({
      type: 'duel_challenge',
      targetId,
      mode: effectiveMode,
      lpMode: effectiveLp,
      format: matchFormat,
      rulesetId: selectedRuleset,
      deck: activeDeck,
    });
    notify(
      effectiveMode === 'tag'
        ? 'Tag Duel invite sent (16,000 Shared LP)...'
        : `Challenge sent (${rulesetMeta.shortLabel} · ${effectiveLp} LP)...`
    );
  };

  const handleJoinMatchmaking = (queueMode: '1v1_casual' | '1v1_ranked' | 'tag_coop') => {
    const rulesetId: OnlineRulesetId =
      queueMode === '1v1_ranked'
        ? selectedRuleset === 'best_of_three'
          ? 'best_of_three'
          : 'retro_competitive'
        : queueMode === 'tag_coop'
          ? 'tag_coop'
          : selectedRuleset === 'fusion_rush_4000'
            ? 'fusion_rush_4000'
            : 'standard_8000';
    const format: DeckFormat = queueMode === '1v1_ranked' ? 'competitive' : matchFormat;
    const check = validateDeckForRuleset(activeDeck, rulesetId, format);
    if (!check.valid) {
      audio.cancel();
      notify(check.errors[0] || `Deck failed ${format} validation.`);
      return;
    }
    audio.confirm();
    clientRef.current?.send({
      type: 'matchmaking_join',
      queueMode,
      format,
      rulesetId,
      deck: activeDeck,
    });
  };

  const handleCreatePrivateRoom = (mode: '1v1' | 'tag') => {
    const rulesetMeta = ONLINE_COMPETITIVE_RULESETS[selectedRuleset];
    const check = validateDeckForRuleset(activeDeck, selectedRuleset, matchFormat);
    if (!check.valid) {
      audio.cancel();
      notify(check.errors[0] || `Active deck is not legal in ${matchFormat} format.`);
      return;
    }
    clientRef.current?.send({
      type: 'private_duel_create',
      mode,
      lpMode: mode === 'tag' ? 16000 : rulesetMeta.lpMode === 16000 ? 8000 : rulesetMeta.lpMode,
      format: matchFormat,
      rulesetId: selectedRuleset,
      deck: activeDeck,
    });
  };

  const handleJoinPrivateRoom = () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;
    const check = validateDeckForRuleset(activeDeck, selectedRuleset, matchFormat);
    if (!check.valid) {
      audio.cancel();
      notify(check.errors[0] || `Active deck is not legal in ${matchFormat} format.`);
      return;
    }
    clientRef.current?.send({
      type: 'private_duel_join',
      code,
      deck: activeDeck,
    });
  };

  const handleSendTradeInvite = (targetId: string) => {
    audio.confirm();
    clientRef.current?.send({ type: 'trade_invite', targetId });
    notify('Trade request sent...');
  };

  const onlineMarketOffers = useMemo(
    () => getRotatingBlackMarketOffers(blackMarketSeed, onlineProfile.reputation),
    [blackMarketSeed, onlineProfile.reputation]
  );

  const handleBuyOnlineOffer = (offer: BlackMarketOffer) => {
    if (!avatar) return;
    if (onlineProfile.reputation < offer.minRep) {
      audio.bump();
      notify(`Need ${offer.minRep} Online Reputation.`);
      return;
    }
    if (onlineProfile.onlineDp < offer.priceDp) {
      audio.bump();
      notify(`Need ${offer.priceDp} Online DP.`);
      return;
    }
    if (offer.category === 'cosmetic' && offer.clothingKey && canonicalCosmetics.includes(offer.clothingKey)) {
      notify('Cosmetic item already unlocked on your canonical character.');
      return;
    }
    if (offer.category === 'playmat' && offer.boardThemeId) {
      if (loadPurchasedBoardItems().includes(`theme:${offer.boardThemeId}`)) {
        notify('Playmat already unlocked in Board Editor.');
        return;
      }
    }
    clientRef.current?.send({ type: 'market_buy', offerId: offer.id });
  };

  const updatePrivacyFlag = (key: keyof OnlinePrivacySettings, val: boolean) => {
    const next = { ...onlineProfile.privacy, [key]: val };
    const saved = updateOnlineProfile((prev) => ({ ...prev, privacy: next }));
    setOnlineProfile(saved);
    clientRef.current?.send({ type: 'privacy_update', privacy: next });
  };

  // Active Live Authoritative PvP / Tag / NPC Duel Arena Screen
  if (avatar && pvpSession) {
    const isTag = pvpSession.mode === 'tag';
    const isNpc = pvpSession.mode === 'npc';
    const localSide: 'player' | 'opponent' =
      isTag || isNpc ? 'player' : pvpSession.seat === 'host' ? 'player' : 'opponent';
    const tagSeat: 0 | 1 | undefined = isTag ? (pvpSession.seat === 'host' ? 0 : 1) : undefined;
    const oppBoard =
      pvpSession.opponent.equippedBoard ??
      buildConfigFromTheme(isNpc ? 'tournament_arena' : 'cybernetic', pvpSession.opponent.name);

    if (!pvpSession.duelState) {
      return (
        <div className="fixed inset-0 z-50 bg-[#050b18] text-white flex flex-col items-center justify-center gap-3 p-6">
          <Swords className="w-10 h-10 text-[#facc15]" />
          <div className="font-pixel text-sm text-[#fff0a8]">
            SYNCING {isTag ? 'ONLINE TAG DUEL' : isNpc ? 'ONLINE NPC DUEL' : 'SERVER-AUTHORITATIVE PVP DUEL'} WITH{' '}
            {pvpSession.opponent.name.toUpperCase()}...
          </div>
          <button
            onClick={() => setPvpSession(null)}
            className="gba-btn gba-btn-cream px-4 py-2 font-pixel text-[10px] text-[#142342]"
          >
            CANCEL
          </button>
        </div>
      );
    }

    return (
      <DuelArena
        playerName={isTag ? `${avatar.name} & ${pvpSession.opponent.name}` : avatar.name}
        playerAppearance={avatar.appearance}
        playerDeck={pvpSession.myDeck}
        opponentName={isTag ? 'Cyber & Armed Tag Boss Duo' : pvpSession.opponent.name}
        opponentTitle={isTag ? '16,000 LP TAG BOSS DUO' : pvpSession.opponent.rank}
        opponentAppearance={pvpSession.opponent.appearance}
        opponentDeck={pvpSession.opponentDeck}
        boardConfig={avatar.equippedBoard ?? loadActiveBoardConfig()}
        opponentBoardConfig={oppBoard}
        bgmTrack={getDuelTrackForContext({ isBoss: isTag, isRival: true })}
        venueId={isTag ? 'world_summit_hall' : isNpc ? 'island_colosseum' : 'academy_stadium'}
        venueName={
          isTag
            ? 'ONLINE TAG ARENA · 16,000 SHARED LP'
            : isNpc
              ? `ONLINE NPC CIRCUIT · ${formatMapLabel(currentMapId).toUpperCase()}`
              : 'ONLINE WORLD PLAZA STAGE'
        }
        modeBadge={
          isTag
            ? 'ONLINE TAG DUEL · 16,000 SHARED LP'
            : isNpc
              ? `ONLINE NPC CHALLENGE · ${pvpSession.lpMode} LP`
              : pvpSession.seriesGame && pvpSession.seriesScore
                ? `BO3 GAME ${pvpSession.seriesGame} (${pvpSession.seriesScore.hostWins}-${pvpSession.seriesScore.guestWins}) · ${pvpSession.lpMode} LP`
                : `LIVE ONLINE PVP · ${pvpSession.lpMode} LP`
        }
        modifiers={{
          startingLp: pvpSession.lpMode,
          aiDifficulty: isTag ? 'boss' : 'rival',
          pvpHumanOpponent: true,
        }}
        pvpMode={{
          localSide,
          tagSeat,
          partnerAppearance: isTag ? pvpSession.opponent.appearance : undefined,
          externalState: pvpSession.duelState,
          onLocalAction: () => {
            // Authoritative snapshots come from server duel_peer_snapshot
          },
          onActionCommand: (command) => {
            clientRef.current?.send({
              type: 'duel_action',
              roomId: pvpSession.roomId,
              command,
            });
          },
          onSurrender: () => {
            clientRef.current?.send({
              type: 'duel_action',
              roomId: pvpSession.roomId,
              command: { kind: 'concede' },
            });
          },
          coinToss: {
            canCallCoin: pvpSession.seat === 'host',
            opponentCallingName: pvpSession.opponent.name,
            serverResult:
              pvpCoinEvent && pvpCoinEvent.roomId === pvpSession.roomId
                ? {
                    callerChoice: pvpCoinEvent.callerChoice,
                    coinResult: pvpCoinEvent.coinResult,
                    winnerSide: pvpCoinEvent.winnerSide,
                  }
                : null,
            onRequestServerToss: (choice) => {
              clientRef.current?.send({
                type: 'duel_coin_toss',
                roomId: pvpSession.roomId,
                choice,
              });
            },
          },
        }}
        onComplete={() => {
          setPvpSession(null);
        }}
      />
    );
  }

  const otherPlayers = players.filter((p) => p.playerId !== avatar?.playerId);
  const friendIds = new Set(friends.map((f) => f.playerId));
  const blockedSet = new Set(blockedIds);
  const visibleChatFeed = chatFeed.filter(
    (c) =>
      !blockedSet.has(c.playerId) &&
      (chatChannel === 'global'
        ? !c.channel || c.channel === 'global' || c.channel === 'system'
        : chatChannel === 'local'
          ? c.channel === 'local' || c.channel === 'emote'
          : chatChannel === 'party'
            ? c.channel === 'party'
            : chatChannel === 'club'
              ? c.channel === 'club'
              : chatChannel === 'event'
                ? c.channel === 'event'
                : c.channel === 'whisper')
  );

  const myTradeSeat =
    tradeRoom && avatar ? (tradeRoom.playerA === avatar.playerId ? 'A' : 'B') : null;
  const myOffer =
    tradeRoom && myTradeSeat ? (myTradeSeat === 'A' ? tradeRoom.offerA : tradeRoom.offerB) : null;
  const partnerOffer =
    tradeRoom && myTradeSeat ? (myTradeSeat === 'A' ? tradeRoom.offerB : tradeRoom.offerA) : null;
  const partnerName =
    tradeRoom && myTradeSeat ? (myTradeSeat === 'A' ? tradeRoom.nameB : tradeRoom.nameA) : '';

  const renderPlayerActionButtons = (target: OnlinePlayerProfile) => {
    const isFriend = friendIds.has(target.playerId);
    const isBlocked = blockedSet.has(target.playerId);
    const busy = target.status !== 'lobby';
    return (
      <div className="flex flex-wrap gap-1.5">
        <button
          disabled={busy || isBlocked}
          onClick={() => handleSendChallenge(target.playerId, 8000, '1v1')}
          className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
        >
          DUEL 8000
        </button>
        <button
          disabled={busy || isBlocked}
          onClick={() => handleSendChallenge(target.playerId, 16000, 'tag')}
          className="gba-btn gba-btn-blue px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
        >
          TAG 16000
        </button>
        <button
          disabled={busy || isBlocked}
          onClick={() => handleSendTradeInvite(target.playerId)}
          className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
        >
          TRADE
        </button>
        <button
          onClick={() => clientRef.current?.send({ type: 'profile_view', targetId: target.playerId })}
          className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px]"
        >
          PROFILE
        </button>
        {!isFriend ? (
          <button
            disabled={isBlocked}
            onClick={() => clientRef.current?.send({ type: 'friend_request', targetId: target.playerId })}
            className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1 disabled:opacity-45"
          >
            <UserPlus className="w-3 h-3" /> FRIEND
          </button>
        ) : (
          <button
            onClick={() => clientRef.current?.send({ type: 'friend_remove', targetId: target.playerId })}
            className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px]"
          >
            UNFRIEND
          </button>
        )}
        <button
          disabled={isBlocked}
          onClick={() => clientRef.current?.send({ type: 'party_invite', targetId: target.playerId })}
          className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
        >
          PARTY
        </button>
        <button
          disabled={isBlocked}
          onClick={() => {
            setWhisperTargetId(target.playerId);
            setChatChannel('whisper');
            notify(`Whispering ${target.name} in chat dock.`);
          }}
          className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
        >
          WHISPER
        </button>
        <button
          onClick={() =>
            clientRef.current?.send({
              type: isBlocked ? 'player_unblock' : 'player_block',
              targetId: target.playerId,
            })
          }
          className="px-2 py-1 bg-[#fee2e2] border border-[#dc2626] text-[#991b1b] font-pixel text-[8px]"
        >
          {isBlocked ? 'UNBLOCK' : 'BLOCK'}
        </button>
        <button
          onClick={() => setReportTarget({ playerId: target.playerId, name: target.name })}
          className="px-2 py-1 bg-[#fef3c7] border border-[#d97706] text-[#92400e] font-pixel text-[8px]"
        >
          REPORT
        </button>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#040c1c] flex flex-col p-2 sm:p-4 overflow-hidden">
      <div className="gba-frame max-w-6xl w-full mx-auto flex-1 min-h-0 flex flex-col overflow-hidden text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-3 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet" aria-hidden="true" />
            <Globe className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
              ONLINE WORLD · {formatMapLabel(currentMapId).toUpperCase()} (WORLD #{currentInstanceIndex}) ·{' '}
              {worldDirectory.length || players.length}/100
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden md:inline px-2 py-1 bg-[#0b1326] border border-[#26568f] text-[9.5px] font-bold text-[#fef08a]">
              {academicClock.dateLabel} · {academicClock.clockLabel} · {academicClock.weatherLabel}
            </span>
            {getUnlockedCampaignTitle() && (
              <span className="hidden xl:inline px-2 py-1 bg-[#1e1b4b] border border-[#facc15] text-[10px] font-pixel text-[#fef08a]">
                ★ {getUnlockedCampaignTitle()}
              </span>
            )}
            {avatar && (
              <>
                <button
                  onClick={() => {
                    audio.cursor();
                    setPdaOpen(true);
                  }}
                  className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                >
                  <Smartphone className="w-3.5 h-3.5" /> PDA [M]
                </button>
                <span className="px-2 py-1 bg-[#0b1326] border border-[#26568f] text-[10px] font-pixel text-[#38bdf8]">
                  {connStatus === 'connected' ? 'LIVE WS' : connStatus.toUpperCase()}
                </span>
              </>
            )}
            <button
              onClick={() => {
                audio.cancel();
                onExit();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> EXIT
            </button>
          </div>
        </div>

        {/* Live Action Banners */}
        {matchProposal && (
          <div className="px-4 py-2.5 bg-[#0f172a] text-white border-b-2 border-[#22c55e] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#bbf7d0]">
              ⚔ MATCH FOUND ({matchProposal.queueMode.replace('_', ' ').toUpperCase()}) vs{' '}
              {matchProposal.opponentName} ({matchProposal.opponentRank} · {matchProposal.opponentMmr} MMR)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'matchmaking_accept',
                    proposalId: matchProposal.proposalId,
                    accepted: true,
                  });
                  notify('Accepted match — waiting on opponent...');
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                READY UP ✓
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'matchmaking_accept',
                    proposalId: matchProposal.proposalId,
                    accepted: false,
                  });
                  setMatchProposal(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {incomingDuel && (
          <div className="px-4 py-2.5 bg-[#1e1b4b] text-white border-b-2 border-[#facc15] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#fef08a]">
              {incomingDuel.mode === 'tag'
                ? `⚔ ${incomingDuel.fromName} (${incomingDuel.fromRank}) invites you to a TAG DUEL (16,000 Shared LP)!`
                : `⚔ ${incomingDuel.fromName} (${incomingDuel.fromRank}) challenges you to a ${incomingDuel.lpMode} LP (${incomingDuel.format}) Duel!`}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'duel_response',
                    roomId: incomingDuel.roomId,
                    fromId: incomingDuel.fromId,
                    fromDeck: incomingDuel.fromDeck,
                    deck: activeDeck,
                    mode: incomingDuel.mode,
                    lpMode: incomingDuel.lpMode,
                    format: incomingDuel.format,
                    rulesetId: incomingDuel.rulesetId,
                    accepted: true,
                  });
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                {incomingDuel.mode === 'tag' ? 'JOIN TAG TEAM' : 'ACCEPT DUEL'}
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'duel_response',
                    roomId: incomingDuel.roomId,
                    fromId: incomingDuel.fromId,
                    mode: incomingDuel.mode,
                    accepted: false,
                  });
                  setIncomingDuel(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {rematchOffer && (
          <div className="px-4 py-2 bg-[#1e1b4b] text-white border-b-2 border-[#38bdf8] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#e0f2fe]">
              ↻ {rematchOffer.fromName} requests an immediate Rematch ({rematchOffer.lpMode} LP)!
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'duel_rematch_response',
                    roomId: rematchOffer.roomId,
                    accepted: true,
                  });
                  setRematchOffer(null);
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                ACCEPT REMATCH
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'duel_rematch_response',
                    roomId: rematchOffer.roomId,
                    accepted: false,
                  });
                  setRematchOffer(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {incomingTrade && (
          <div className="px-4 py-2.5 bg-[#0f172a] text-white border-b-2 border-[#38bdf8] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#e0f2fe]">
              ⇄ {incomingTrade.fromName} invited you to an Atomic Card Trade!
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'trade_response',
                    roomId: incomingTrade.roomId,
                    fromId: incomingTrade.fromId,
                    accepted: true,
                  });
                  setTradePasscodes([]);
                  setTradeDpInput(0);
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                OPEN TRADE
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'trade_response',
                    roomId: incomingTrade.roomId,
                    fromId: incomingTrade.fromId,
                    accepted: false,
                  });
                  setIncomingTrade(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {incomingFriendReq && (
          <div className="px-4 py-2 bg-[#064e3b] text-white border-b-2 border-[#34d399] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#d1fae5]">
              ★ {incomingFriendReq.fromName} ({incomingFriendReq.fromRank}) sent a Friend Request!
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'friend_response',
                    fromId: incomingFriendReq.fromId,
                    accepted: true,
                  });
                  setIncomingFriendReq(null);
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                ADD FRIEND
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'friend_response',
                    fromId: incomingFriendReq.fromId,
                    accepted: false,
                  });
                  setIncomingFriendReq(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {incomingPartyInvite && (
          <div className="px-4 py-2 bg-[#312e81] text-white border-b-2 border-[#818cf8] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#e0e7ff]">
              ⚑ {incomingPartyInvite.fromName} invited you to join their Party Squad!
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'party_response',
                    partyId: incomingPartyInvite.partyId,
                    accepted: true,
                  });
                  setIncomingPartyInvite(null);
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                JOIN PARTY
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'party_response',
                    partyId: incomingPartyInvite.partyId,
                    accepted: false,
                  });
                  setIncomingPartyInvite(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {incomingClubInvite && (
          <div className="px-4 py-2 bg-[#14532d] text-white border-b-2 border-[#4ade80] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="font-pixel text-xs text-[#dcfce7]">
              {incomingClubInvite.emblem} {incomingClubInvite.fromName} invited you to join Club "{incomingClubInvite.clubName}"!
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'club_invite_response',
                    clubId: incomingClubInvite.clubId,
                    accepted: true,
                  });
                  setIncomingClubInvite(null);
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
              >
                JOIN CLUB
              </button>
              <button
                onClick={() => {
                  clientRef.current?.send({
                    type: 'club_invite_response',
                    clubId: incomingClubInvite.clubId,
                    accepted: false,
                  });
                  setIncomingClubInvite(null);
                }}
                className="gba-btn gba-btn-red px-3 py-1 font-pixel text-[9px]"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        {toast && (
          <div className="px-4 py-1.5 bg-[#ecfdf5] border-b border-[#16a34a] text-xs font-bold text-[#14532d] shrink-0">
            ★ {toast}
          </div>
        )}

        {!avatar ? (
          <div className="p-6 sm:p-8 text-center space-y-4 my-auto overflow-y-auto">
            <Sparkles className="w-10 h-10 text-[#26568f] mx-auto" />
            <div className="font-pixel text-base text-[#1b3b66]">
              CREATE YOUR CANONICAL DUELIST CHARACTER
            </div>
            <p className="text-xs text-[#4b5a75] max-w-md mx-auto leading-relaxed">
              Your single main Duelist character is shared across Story Mode, Online World, and Endless Mode—carrying your appearance, unlocked cosmetics, Duel Board, and card binder everywhere while keeping Online ranked progression dedicated.
            </p>
            <button
              onClick={() => {
                audio.confirm();
                onCreateOrEditAvatar(null);
              }}
              className="gba-btn gba-btn-gold px-6 py-3 font-pixel text-xs"
            >
              CREATE MAIN CHARACTER ▶
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Sub-bar: Canonical Stats + Mode Tabs */}
            <div className="px-3 py-2 bg-[#ebe4cb] border-b-2 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'plaza', label: 'Island World', icon: Compass },
                    { id: 'players', label: `Duelists (${otherPlayers.length})`, icon: Users },
                    { id: 'clubs', label: `Clubs (${clubs.length})`, icon: Shield },
                    { id: 'events', label: 'Events & Dorms', icon: Sparkles },
                    { id: 'brackets', label: 'Tourneys', icon: Calendar },
                    { id: 'spectate', label: `Spectate (${liveDuels.length})`, icon: Eye },
                    { id: 'leaderboard', label: 'Rankings', icon: Trophy },
                    { id: 'market', label: 'Market', icon: ShoppingBag },
                    { id: 'profile', label: 'Profile', icon: UserCog },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => {
                      audio.cursor();
                      setTab(id);
                    }}
                    className={`px-2 py-1 font-pixel text-[8px] border-2 flex items-center gap-1 ${
                      tab === id
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    <Icon className="w-3 h-3" /> {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
                <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] font-pixel text-[8px]">
                  LV.{computeOnlineLevelFromXp(onlineProfile.onlineXp).level}
                </span>
                <span className="font-bold text-[#a67a12] flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> {onlineProfile.onlineDp} DP
                </span>
                <span className="font-bold text-[#1b3b66]">
                  {onlineProfile.mmr} MMR · {onlineProfile.wins}W-{onlineProfile.losses}L
                </span>
                <select
                  value={activeDeck.id}
                  onChange={(e) => {
                    const id = e.target.value;
                    setActiveDeckId(id);
                    const nextDeck = decks.find((d) => d.id === id);
                    const updated = updateOnlineAvatarRecord((prev) => ({ ...prev, activeDeckId: id }));
                    if (updated) setAvatar(updated);
                    if (nextDeck) {
                      clientRef.current?.updateJoinPayload({ activeDeckId: id, deck: nextDeck });
                      clientRef.current?.send({
                        type: 'profile_sync',
                        activeDeckId: id,
                        deck: nextDeck,
                      });
                    }
                  }}
                  className="bg-[#fffdf4] border-2 border-[#142342] px-2 py-1 text-[11px] font-bold"
                  aria-label="Active Online Deck"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      Deck: {d.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onOpenDeckBuilder()}
                  className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1"
                >
                  <Layers className="w-3 h-3" /> DECKS
                </button>
                <button
                  onClick={() => onOpenBoardEditor()}
                  className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1 whitespace-nowrap"
                >
                  <Palette className="w-3 h-3 text-[#0f766e]" /> BOARDS
                </button>
                <button
                  onClick={() => {
                    audio.cursor();
                    setTitleVaultTab('catalog');
                    setTitleVaultOpen(true);
                  }}
                  className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1 whitespace-nowrap"
                >
                  <Crown className="w-3 h-3 text-[#b45309]" /> TITLES ({Object.keys(onlineProfile.acquiredTitles ?? {}).length}/{TITLE_CATALOG.length})
                </button>
                <button
                  onClick={() => onCreateOrEditAvatar(avatar)}
                  className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] flex items-center gap-1 whitespace-nowrap"
                >
                  <UserCog className="w-3 h-3" /> WARDROBE
                </button>
              </div>
            </div>

            {/* Main Grid: Active Tab + Multi-Channel Chat */}
            <div className="flex-1 min-h-0 grid lg:grid-cols-3">
              <div className="lg:col-span-2 min-h-[340px] flex flex-col overflow-y-auto bg-[#f6f2e2]">
                {tab === 'plaza' && (
                  <div className="flex-1 flex flex-col">
                    {/* Map & World Shard Bar */}
                    <div className="px-3 py-1.5 bg-[#0b1326] text-white border-b border-[#26568f] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-pixel text-[9px] text-[#fff0a8]">ZONE:</span>
                        <select
                          value={currentMapId}
                          onChange={(e) => warpToMap(e.target.value as MapId)}
                          className="bg-[#142342] border border-[#38bdf8] text-[#fff0a8] px-2 py-0.5 text-[11px] font-bold"
                          aria-label="Fast Travel Zone"
                        >
                          {!ONLINE_TRAVEL_ZONES.some((z) => z.mapId === currentMapId) && (
                            <option value={currentMapId}>{formatMapLabel(currentMapId)}</option>
                          )}
                          {(['Campus Core', 'Dorms', 'Academy Hall', 'Special Venues', 'Island Wilds'] as const).map(
                            (region) => (
                              <optgroup key={region} label={region}>
                                {ONLINE_TRAVEL_ZONES.filter((z) => z.region === region).map((z) => (
                                  <option key={z.mapId} value={z.mapId}>
                                    {z.label}
                                  </option>
                                ))}
                              </optgroup>
                            )
                          )}
                        </select>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-pixel text-[8.5px] text-[#93c5fd]">
                          WORLD #{currentInstanceIndex} (
                          {worldShards.find((s) => s.worldId === currentInstanceIndex)?.playerCount ??
                            worldDirectory.length}
                          /100)
                        </span>
                        <select
                          value={currentInstanceIndex}
                          onChange={(e) =>
                            clientRef.current?.send({
                              type: 'instance_switch',
                              mapId: currentMapId,
                              worldInstanceId: Number(e.target.value),
                            })
                          }
                          className="bg-[#142342] border border-[#26568f] text-white px-1.5 py-0.5 text-[10px]"
                          aria-label="Switch World Shard"
                        >
                          {(worldShards.length > 0
                            ? worldShards
                            : [{ worldId: 1, playerCount: worldDirectory.length, capacity: 100, statusLabel: 'OPEN' }]
                          ).map((sh) => (
                            <option key={sh.worldId} value={sh.worldId}>
                              World #{sh.worldId} ({sh.playerCount}/{sh.capacity} {sh.statusLabel})
                            </option>
                          ))}
                          {!worldShards.some((s) => s.worldId === 2) && (
                            <option value={2}>World #2 (0/100 OPEN)</option>
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="relative flex-1 min-h-[320px] bg-[#071124]">
                      <canvas
                        ref={canvasRef}
                        onClick={handlePlazaCanvasClick}
                        className="block w-full h-full cursor-pointer pixelated"
                      />
                      <div className="absolute top-2 left-2 right-2 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
                        <div className="bg-[#0b1326]/85 border border-[#26568f] px-2.5 py-1 text-[9px] font-pixel text-[#fff0a8]">
                          WASD WALK · SHIFT SPRINT · CLICK NPC/PLAYER/SEAT/★ RELIC · [M] PDA
                        </div>
                        <div className="flex items-center gap-1 pointer-events-auto">
                          <button
                            onClick={() => {
                              const nextAction = localHangout.action === 'sitting' ? 'none' : 'sitting';
                              setLocalHangout({ action: nextAction, label: 'Resting' });
                              clientRef.current?.send({
                                type: 'hangout_update',
                                action: nextAction,
                                label: 'Resting',
                              });
                            }}
                            className="px-2 py-1 bg-[#142342]/90 border border-[#38bdf8] text-[#fff0a8] font-pixel text-[8px]"
                          >
                            {localHangout.action === 'sitting' ? '🧍 STAND' : '🪑 SIT'}
                          </button>
                          <button
                            onClick={() => {
                              const nextAction = localHangout.action === 'dancing' ? 'none' : 'dancing';
                              setLocalHangout({ action: nextAction, label: 'Dancing' });
                              clientRef.current?.send({
                                type: 'hangout_update',
                                action: nextAction,
                                label: 'Dancing',
                              });
                            }}
                            className="px-2 py-1 bg-[#142342]/90 border border-[#facc15] text-[#fef08a] font-pixel text-[8px]"
                          >
                            {localHangout.action === 'dancing' ? '🧍 STOP' : '💃 DANCE'}
                          </button>
                          {ONLINE_EXPLORATION_SPOTS.filter(
                            (s) => s.mapId === currentMapId && !onlineProfile.discoveredSpots.includes(s.id)
                          ).map((spot) => (
                            <button
                              key={spot.id}
                              onClick={() => clientRef.current?.send({ type: 'explore_claim', spotId: spot.id })}
                              className="px-2 py-1 bg-[#854d0e] border border-[#facc15] text-[#fef08a] font-pixel text-[8px] whitespace-nowrap"
                            >
                              ★ CLAIM {spot.title.toUpperCase()}
                            </button>
                          ))}
                          {ONLINE_SCAVENGE_CACHES.filter(
                            (c) =>
                              c.mapId === currentMapId &&
                              !(onlineProfile.scavengedCaches ?? []).includes(c.id)
                          ).map((cache) => (
                            <button
                              key={cache.id}
                              onClick={() => clientRef.current?.send({ type: 'scavenge_claim', cacheId: cache.id })}
                              className="px-2 py-1 bg-[#0c4a6e] border border-[#38bdf8] text-[#e0f2fe] font-pixel text-[8px] whitespace-nowrap"
                            >
                              ◆ SCAVENGE {cache.name.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>

                      {selectedPlayer && (
                        <div className="absolute bottom-2 left-2 right-2 sm:right-auto sm:w-96 gba-frame p-3 text-[#142342] space-y-2 shadow-lg">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <PortraitCanvas appearance={selectedPlayer.appearance} size={36} />
                              <div>
                                <div className="font-pixel text-xs text-[#1b3b66]">
                                  {selectedPlayer.name}
                                  {selectedPlayer.clubName ? ` [${selectedPlayer.clubName}]` : ''}
                                </div>
                                <div className="text-[10px] font-bold text-[#4b5a75]">
                                  Lv.{selectedPlayer.onlineLevel ?? 1} · {selectedPlayer.rank} ·{' '}
                                  {selectedPlayer.mmr ?? 1000} MMR · {selectedPlayer.wins}W-{selectedPlayer.losses}L
                                </div>
                              </div>
                            </div>
                            <button onClick={() => setSelectedPlayer(null)} className="text-xs font-bold">
                              ✕
                            </button>
                          </div>
                          {renderPlayerActionButtons(selectedPlayer)}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {tab === 'players' && (
                  <div className="p-4 space-y-3">
                    {activeReconnectRoomId && (
                      <div className="p-3 bg-[#1e1b4b] border-2 border-[#facc15] text-white flex flex-wrap items-center justify-between gap-2">
                        <span className="font-pixel text-[10px] text-[#fef08a]">
                          ACTIVE DUEL SESSION DETECTED — RECONNECT IN GRACE WINDOW!
                        </span>
                        <button
                          onClick={() => clientRef.current?.send({ type: 'duel_reconnect' })}
                          className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] text-[#142342]"
                        >
                          REJOIN DUEL ▶
                        </button>
                      </div>
                    )}

                    {lastFinishedDuel && (
                      <div className="p-2.5 bg-[#fffdf4] border-2 border-[#26568f] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>
                          Last match vs <strong>{lastFinishedDuel.opponentName}</strong> finished.
                        </span>
                        <button
                          onClick={() => {
                            clientRef.current?.send({
                              type: 'duel_rematch_request',
                              roomId: lastFinishedDuel.roomId,
                            });
                            notify('Rematch request sent!');
                          }}
                          className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[8.5px]"
                        >
                          REQUEST REMATCH ↻
                        </button>
                      </div>
                    )}

                    {/* Matchmaking Queue + Phase 14 Competitive Ruleset Picker */}
                    <div className="gba-inset p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-pixel text-[10px] text-[#1b3b66]">
                          COMPETITIVE RULESET &amp; MATCHMAKING QUEUE
                        </span>
                        <button
                          onClick={() =>
                            setMatchFormat((f) => (f === 'casual' ? 'competitive' : 'casual'))
                          }
                          className={`px-2 py-0.5 font-pixel text-[8px] border ${
                            matchFormat === 'competitive'
                              ? 'bg-[#7c2d12] text-[#fef08a] border-[#142342]'
                              : 'bg-[#e2e8f0] text-[#142342] border-[#64748b]'
                          }`}
                        >
                          FORMAT: {matchFormat === 'competitive' ? 'RETRO BANLIST (40-60)' : 'CASUAL (20-60)'}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(Object.values(ONLINE_COMPETITIVE_RULESETS) as Array<
                          (typeof ONLINE_COMPETITIVE_RULESETS)[OnlineRulesetId]
                        >).map((rs) => (
                          <button
                            key={rs.id}
                            onClick={() => {
                              audio.cursor();
                              setSelectedRuleset(rs.id);
                              setMatchFormat(rs.format);
                            }}
                            title={rs.description}
                            className={`px-2 py-1 font-pixel text-[8px] border ${
                              selectedRuleset === rs.id
                                ? 'bg-[#1e3a8a] text-[#fff0a8] border-[#facc15]'
                                : 'bg-white text-[#142342] border-[#96a4bd]'
                            }`}
                          >
                            {rs.shortLabel}
                          </button>
                        ))}
                      </div>
                      <div className="text-[10.5px] text-[#4b5a75]">
                        {ONLINE_COMPETITIVE_RULESETS[selectedRuleset].description}
                      </div>
                      {matchmakingStatus?.inQueue ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#eff6ff] border border-[#2563eb] px-3 py-2 text-xs">
                          <span className="font-bold text-[#1e3a8a]">
                            Searching for opponent ({matchmakingStatus.queueMode?.replace('_', ' ').toUpperCase()}) · Position #{matchmakingStatus.position ?? 1}...
                          </span>
                          <button
                            onClick={() => clientRef.current?.send({ type: 'matchmaking_leave' })}
                            className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[8px]"
                          >
                            LEAVE QUEUE
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleJoinMatchmaking('1v1_casual')}
                            className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[8.5px]"
                          >
                            QUEUE CASUAL 1v1 (8000 LP)
                          </button>
                          <button
                            onClick={() => handleJoinMatchmaking('1v1_ranked')}
                            className="gba-btn gba-btn-red px-3 py-1.5 font-pixel text-[8.5px]"
                          >
                            QUEUE RANKED 1v1 (MMR + BANLIST)
                          </button>
                          <button
                            onClick={() => handleJoinMatchmaking('tag_coop')}
                            className="gba-btn gba-btn-blue px-3 py-1.5 font-pixel text-[8.5px]"
                          >
                            QUEUE TAG CO-OP (16000 LP)
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Private Duel Room Codes */}
                    <div className="gba-inset p-3 space-y-2">
                      <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-[#a67a12]" /> PRIVATE DUEL ROOM CODES
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          onClick={() => handleCreatePrivateRoom('1v1')}
                          className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[8px]"
                        >
                          CREATE 1v1 CODE
                        </button>
                        <button
                          onClick={() => handleCreatePrivateRoom('tag')}
                          className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[8px]"
                        >
                          CREATE TAG CODE
                        </button>
                        {privateRoomCode && (
                          <span className="px-2.5 py-1 bg-[#fef9c3] border border-[#ca8a04] font-pixel text-[10px] text-[#92400e]">
                            ROOM CODE: {privateRoomCode}
                          </span>
                        )}
                        <div className="flex items-center gap-1 ml-auto">
                          <input
                            value={joinCodeInput}
                            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                            placeholder="Enter Code"
                            maxLength={8}
                            className="w-24 px-2 py-1 bg-white border border-[#142342] text-xs font-mono-num uppercase"
                          />
                          <button
                            onClick={handleJoinPrivateRoom}
                            className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px]"
                          >
                            JOIN
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Party & Friends Row */}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="gba-inset p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1">
                            <Crown className="w-3.5 h-3.5 text-[#ca8a04]" /> PARTY SQUAD (UP TO 4)
                          </span>
                          {partyState && (
                            <button
                              onClick={() => clientRef.current?.send({ type: 'party_leave' })}
                              className="px-2 py-0.5 bg-[#fee2e2] border border-[#dc2626] text-[9px] font-bold text-[#991b1b]"
                            >
                              Leave
                            </button>
                          )}
                        </div>
                        {!partyState ? (
                          <p className="text-[11px] text-[#4b5a75]">
                            Invite a duelist to form a Party. When the Leader travels between Island zones, party members warp together!
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {partyState.members.map((m) => (
                              <div
                                key={m.playerId}
                                className="bg-white border border-[#cbbd94] px-2 py-1 flex items-center justify-between text-[11px]"
                              >
                                <span>
                                  {m.playerId === partyState.leaderId ? '★ ' : ''}
                                  <strong>{m.name}</strong> ({formatMapLabel(m.mapId)})
                                </span>
                                {partyState.leaderId === avatar.playerId && m.playerId !== avatar.playerId && (
                                  <button
                                    onClick={() =>
                                      clientRef.current?.send({ type: 'party_kick', targetId: m.playerId })
                                    }
                                    className="text-[10px] text-[#dc2626] font-bold"
                                  >
                                    Kick
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="gba-inset p-3 space-y-2 text-xs">
                        <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-[#15803d]" /> FRIENDS ({friends.length})
                        </div>
                        {friends.length === 0 ? (
                          <p className="text-[11px] text-[#4b5a75]">
                            Click any online duelist to send a Friend Request and see their live zone & duel status.
                          </p>
                        ) : (
                          <div className="space-y-1 max-h-28 overflow-y-auto">
                            {friends.map((f) => (
                              <div
                                key={f.playerId}
                                className="bg-white border border-[#cbbd94] px-2 py-1 flex items-center justify-between text-[11px]"
                              >
                                <span>
                                  <span
                                    className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                                      f.online ? 'bg-[#16a34a]' : 'bg-[#94a3b8]'
                                    }`}
                                  />
                                  <strong>{f.name}</strong> ·{' '}
                                  {f.online ? formatMapLabel(f.mapId) : 'Offline'}
                                </span>
                                {f.online && (
                                  <button
                                    onClick={() => warpToMap((MAPS[f.mapId as MapId] ? f.mapId : 'academy_plaza') as MapId)}
                                    className="text-[10px] font-bold text-[#2563eb]"
                                  >
                                    Travel
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Self Canonical Card */}
                    <div className="gba-inset p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <OverworldSpriteCanvas appearance={avatar.appearance} direction="down" frame={0} scale={2} />
                        <div>
                          <div className="font-pixel text-xs text-[#1b3b66]">
                            {avatar.name} (YOU) · {onlineProfile.rank} ({onlineProfile.division})
                          </div>
                          <div className="text-xs text-[#4b5a75]">
                            Deck: <strong>{activeDeck.name}</strong> · Canonical Binder:{' '}
                            {Object.values(avatar.cardCollection).reduce((s, n) => s + n, 0)} cards
                          </div>
                        </div>
                      </div>
                      <DuelSpriteCanvas appearance={avatar.appearance} pose="stance" scale={2} />
                    </div>

                    {/* Nearby Players in Current Map/Instance + World Directory */}
                    {otherPlayers.length === 0 ? (
                      <div className="gba-inset p-5 text-center text-xs text-[#4b5a75] space-y-2">
                        <div className="font-pixel text-xs text-[#1b3b66]">
                          NO OTHER DUELISTS IN {formatMapLabel(currentMapId).toUpperCase()} (INST #{currentInstanceIndex})
                        </div>
                        <p>
                          Real multiplayer never uses fake AI stand-ins. Open another browser tab/client or check the World Directory below if friends are in another Island zone.
                        </p>
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {otherPlayers.map((op) => (
                          <div key={op.playerId} className="gba-inset p-3 space-y-2">
                            <div className="flex items-center gap-2.5">
                              <PortraitCanvas appearance={op.appearance} size={44} />
                              <div className="flex-1 min-w-0">
                                <div className="font-pixel text-xs text-[#1b3b66] truncate">{op.name}</div>
                                <div className="text-[11px] font-bold text-[#4b5a75]">
                                  {op.rank} · {op.mmr ?? 1000} MMR · {op.wins}W-{op.losses}L ·{' '}
                                  {op.status.toUpperCase()}
                                </div>
                              </div>
                            </div>
                            {renderPlayerActionButtons(op)}
                          </div>
                        ))}
                      </div>
                    )}

                    {worldDirectory.length > 1 && (
                      <div className="gba-inset p-3 space-y-1.5 text-xs">
                        <div className="font-pixel text-[9.5px] text-[#1b3b66]">
                          WORLD DIRECTORY ({worldDirectory.length} ONLINE ACROSS ISLAND)
                        </div>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {worldDirectory
                            .filter((w) => w.playerId !== avatar.playerId)
                            .map((w) => (
                              <div
                                key={w.playerId}
                                className="bg-white border border-[#cbbd94] px-2.5 py-1.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold truncate">
                                    {w.name} ({w.rank})
                                  </div>
                                  <div className="text-[10px] text-[#5b667d] truncate">
                                    {formatMapLabel(w.mapId)} · Inst #{w.instanceIndex} · {w.status.toUpperCase()}
                                  </div>
                                </div>
                                <div className="flex gap-1 shrink-0">
                                  <button
                                    onClick={() => {
                                      warpToMap((MAPS[w.mapId as MapId] ? w.mapId : 'academy_plaza') as MapId);
                                      setTab('plaza');
                                    }}
                                    className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px]"
                                  >
                                    JOIN MAP
                                  </button>
                                  <button
                                    onClick={() => clientRef.current?.send({ type: 'profile_view', targetId: w.playerId })}
                                    className="gba-btn gba-btn-blue px-2 py-0.5 font-pixel text-[8px]"
                                  >
                                    INFO
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {tab === 'clubs' && (
                  <OnlineClubsPanel
                    playerId={avatar.playerId}
                    clubs={clubs}
                    myClubId={onlineProfile.clubId}
                    worldDirectory={worldDirectory}
                    onSend={(payload) => clientRef.current?.send(payload)}
                    onOpenClubChat={() => setChatChannel('club')}
                    onCreateClubTournament={(clubName) => {
                      setNewTourTitle(`${clubName} Invitational`);
                      setNewTourRuleset('fusion_rush_4000');
                      setNewTourVenue('duel_arena_mezzanine');
                      setTab('brackets');
                    }}
                  />
                )}

                {tab === 'events' && (
                  <OnlineEventsAndDormsPanel
                    currentMapId={currentMapId}
                    onlineProfile={onlineProfile}
                    academicClock={academicClock}
                    worldEvents={worldEvents}
                    activities={activities}
                    dormCompetition={dormCompetition}
                    onWarpToMap={(dest) => {
                      warpToMap(dest);
                      setTab('plaza');
                    }}
                    onSend={(payload) => clientRef.current?.send(payload)}
                  />
                )}

                {tab === 'brackets' && (
                  <div className="p-4 space-y-4">
                    {/* Active Seasonal Event & Challenges */}
                    {seasonState && (
                      <div className="gba-inset p-3 space-y-2.5 border-2 border-[#ca8a04]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-pixel text-xs text-[#92400e] flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-[#ca8a04]" /> {seasonState.season.title}
                            </div>
                            <div className="text-[11px] text-[#4b5a75]">{seasonState.season.bonusRule}</div>
                          </div>
                          <span className="px-2.5 py-1 bg-[#1e1b4b] border border-[#facc15] font-pixel text-[10px] text-[#fef08a]">
                            SEASON PTS: {seasonState.playerSeasonPoints}
                          </span>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {seasonState.season.challenges.map((ch) => {
                            const prog = seasonState.playerChallenges[ch.id] ?? {
                              progress: 0,
                              target: ch.target,
                              claimed: false,
                            };
                            const done = prog.progress >= ch.target;
                            return (
                              <div
                                key={ch.id}
                                className="bg-white border border-[#cbbd94] p-2.5 text-xs flex flex-col justify-between gap-1.5"
                              >
                                <div>
                                  <div className="font-bold text-[#1b3b66] flex justify-between">
                                    <span>{ch.title}</span>
                                    <span className="font-mono-num text-[#15803d]">
                                      {prog.progress}/{ch.target}
                                    </span>
                                  </div>
                                  <div className="text-[10.5px] text-[#4b5a75]">{ch.desc}</div>
                                  <div className="text-[10px] text-[#a67a12] font-bold">
                                    +{ch.rewardPts} Pts · +{ch.rewardDp} DP
                                    {ch.rewardTitle ? ` · Title: "${ch.rewardTitle}"` : ''}
                                  </div>
                                </div>
                                <button
                                  disabled={!done || prog.claimed}
                                  onClick={() =>
                                    clientRef.current?.send({
                                      type: 'season_claim_reward',
                                      challengeId: ch.id,
                                    })
                                  }
                                  className="gba-btn gba-btn-gold py-1 font-pixel text-[8px] disabled:opacity-45"
                                >
                                  {prog.claimed ? 'CLAIMED ✓' : done ? 'CLAIM REWARD' : 'IN PROGRESS'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Live-Match-Backed Tournaments & Presets */}
                    <div className="gba-inset p-3 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-pixel text-[8.5px] text-[#1b3b66] mr-1">PRESETS:</span>
                        {ONLINE_TOURNAMENT_PRESETS.map((pr) => (
                          <button
                            key={pr.id}
                            onClick={() => {
                              audio.cursor();
                              setNewTourTitle(pr.title);
                              setNewTourFormat(pr.format);
                              setNewTourRuleset(pr.rulesetId);
                              setNewTourVenue(pr.venueId);
                            }}
                            title={pr.desc}
                            className="px-2 py-0.5 bg-[#fffdf4] border border-[#26568f] font-pixel text-[8px] text-[#1b3b66] hover:bg-[#fef9c3]"
                          >
                            {pr.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={newTourTitle}
                          onChange={(e) => setNewTourTitle(e.target.value)}
                          placeholder="Tournament Name (e.g. Friday GX Cup)"
                          maxLength={40}
                          className="flex-1 min-w-[180px] px-2.5 py-1.5 bg-white border-2 border-[#142342] text-xs"
                        />
                        <select
                          value={newTourFormat}
                          onChange={(e) => setNewTourFormat(e.target.value as OnlineTournamentFormat)}
                          className="px-2 py-1.5 bg-white border-2 border-[#142342] text-xs font-bold"
                          aria-label="Tournament Format"
                        >
                          <option value="single_elimination">Single Elimination (2-8)</option>
                          <option value="best_of_three">Best-of-3 Bracket</option>
                          <option value="round_robin">Round Robin League</option>
                        </select>
                        <select
                          value={newTourRuleset}
                          onChange={(e) => setNewTourRuleset(e.target.value as OnlineRulesetId)}
                          className="px-2 py-1.5 bg-white border-2 border-[#142342] text-xs font-bold"
                          aria-label="Tournament Ruleset"
                        >
                          {(Object.values(ONLINE_COMPETITIVE_RULESETS) as Array<
                            (typeof ONLINE_COMPETITIVE_RULESETS)[OnlineRulesetId]
                          >)
                            .filter((r) => r.mode === '1v1')
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.shortLabel}
                              </option>
                            ))}
                        </select>
                        <button
                          onClick={() => {
                            audio.confirm();
                            clientRef.current?.send({
                              type: 'tournament_create',
                              title: newTourTitle.trim() || `${avatar.name}'s Circuit Bracket`,
                              format: newTourFormat,
                              rulesetId: newTourRuleset,
                              venueId: newTourVenue,
                            });
                            setNewTourTitle('');
                          }}
                          className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px]"
                        >
                          CREATE LOBBY
                        </button>
                      </div>
                    </div>

                    {tournaments.length === 0 ? (
                      <div className="gba-inset p-6 text-center text-xs text-[#4b5a75]">
                        No active online tournament lobbies yet. Create one above so connected duelists can join and battle in live server-refereed matches!
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {tournaments.map((t) => {
                          const joined = t.participants.some((p) => p.playerId === avatar.playerId);
                          const isHost = t.hostId === avatar.playerId;
                          return (
                            <div key={t.id} className="gba-inset p-3 space-y-2 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-pixel text-[11px] text-[#1b3b66]">{t.title}</span>
                                <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] font-pixel text-[8px]">
                                  {t.format.replace(/_/g, ' ').toUpperCase()} · {t.status.toUpperCase()}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#4b5a75]">
                                Entrants ({t.participants.length}/8):{' '}
                                {t.participants.map((p) => p.name).join(', ')}
                              </div>
                              {t.championName && (
                                <div className="p-2 bg-[#fef9c3] border border-[#ca8a04] font-pixel text-[10px] text-[#92400e]">
                                  ★ CHAMPION: {t.championName}
                                </div>
                              )}
                              {t.standings && t.standings.length > 0 && (
                                <div className="bg-white border border-[#cbbd94] p-2 space-y-0.5 text-[10.5px]">
                                  <div className="font-pixel text-[8.5px] text-[#1b3b66]">ROUND-ROBIN STANDINGS</div>
                                  {t.standings.map((st, idx) => (
                                    <div key={st.playerId} className="flex justify-between">
                                      <span>#{idx + 1} {st.name}</span>
                                      <span className="font-mono-num">{st.wins}W - {st.losses}L</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="flex flex-wrap gap-2">
                                {t.status === 'waiting' && !joined && (
                                  <button
                                    onClick={() =>
                                      clientRef.current?.send({
                                        type: 'tournament_join',
                                        tournamentId: t.id,
                                      })
                                    }
                                    className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px]"
                                  >
                                    JOIN BRACKET
                                  </button>
                                )}
                                {t.status === 'waiting' && isHost && t.participants.length >= 2 && (
                                  <button
                                    onClick={() =>
                                      clientRef.current?.send({
                                        type: 'tournament_start',
                                        tournamentId: t.id,
                                      })
                                    }
                                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                                  >
                                    START BRACKET
                                  </button>
                                )}
                                {joined && t.status !== 'completed' && (
                                  <button
                                    onClick={() =>
                                      clientRef.current?.send({
                                        type: 'tournament_forfeit',
                                        tournamentId: t.id,
                                      })
                                    }
                                    className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[8px]"
                                  >
                                    {t.status === 'waiting' ? 'LEAVE' : 'FORFEIT'}
                                  </button>
                                )}
                              </div>
                              {t.matches.length > 0 && (
                                <div className="space-y-1 max-h-48 overflow-y-auto">
                                  {t.matches.map((m) => {
                                    const canLaunch =
                                      m.status === 'active' &&
                                      !m.duelRoomId &&
                                      (isHost ||
                                        m.playerAId === avatar.playerId ||
                                        m.playerBId === avatar.playerId);
                                    return (
                                      <div
                                        key={m.id}
                                        className="bg-white border border-[#cbbd94] px-2 py-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px]"
                                      >
                                        <span>
                                          R{m.round}: {m.playerA} vs {m.playerB}
                                        </span>
                                        {m.winner ? (
                                          <span className="font-bold text-[#15803d]">
                                            Winner: {m.winner}
                                          </span>
                                        ) : m.duelRoomId ? (
                                          <button
                                            onClick={() => {
                                              clientRef.current?.send({
                                                type: 'spectate_join',
                                                roomId: m.duelRoomId,
                                              });
                                              setTab('spectate');
                                            }}
                                            className="gba-btn gba-btn-blue px-2 py-0.5 font-pixel text-[8px]"
                                          >
                                            SPECTATE LIVE ▶
                                          </button>
                                        ) : canLaunch ? (
                                          <button
                                            onClick={() => {
                                              const tourRuleset = t.rulesetId ?? 'retro_competitive';
                                              const check = validateDeckForRuleset(activeDeck, tourRuleset);
                                              if (!check.valid) {
                                                notify(check.errors[0] || `Deck failed ${tourRuleset} validation.`);
                                                return;
                                              }
                                              clientRef.current?.send({
                                                type: 'tournament_launch_match',
                                                tournamentId: t.id,
                                                matchId: m.id,
                                                deck: activeDeck,
                                              });
                                            }}
                                            className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px]"
                                          >
                                            PLAY MATCH ▶
                                          </button>
                                        ) : (
                                          <span className="text-[#64748b]">{m.status.toUpperCase()}</span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'spectate' && (
                  <div className="p-4 space-y-3">
                    {announcements.length > 0 && (
                      <div className="px-3 py-2 bg-[#1e1b4b] border-2 border-[#facc15] text-white text-xs flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-[#facc15] shrink-0" />
                        <span className="truncate">
                          <strong>{announcements[0].title}:</strong> {announcements[0].body}
                        </span>
                      </div>
                    )}

                    {watchingSnapshot ? (
                      <div className="gba-inset p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                            <Tv className="w-4 h-4 text-[#dc2626]" />
                            {watchingSnapshot.hostName} VS {watchingSnapshot.guestName} ({watchingSnapshot.spectatorCount} Watching)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                clientRef.current?.send({
                                  type: 'exhibition_cheer',
                                  roomId: watchingSnapshot.roomId,
                                })
                              }
                              className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                            >
                              📣 CHEER ({watchingSnapshot.cheers ?? 0})
                            </button>
                            <button
                              onClick={() => {
                                clientRef.current?.send({ type: 'spectate_leave' });
                                setWatchingSnapshot(null);
                              }}
                              className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[8px]"
                            >
                              LEAVE STREAM
                            </button>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-2 text-xs font-mono-num">
                          <div className="bg-[#eff6ff] border border-[#93c5fd] p-2.5 space-y-1">
                            <div className="flex justify-between">
                              <strong>{watchingSnapshot.hostName}</strong>
                              <span className="font-bold text-[#1d4ed8]">
                                {watchingSnapshot.state?.player.lp ?? '—'} LP
                              </span>
                            </div>
                            {watchingSnapshot.state && (
                              <div className="text-[10.5px] text-[#334155]">
                                Hand: {watchingSnapshot.state.player.hand.length} · Monsters:{' '}
                                {watchingSnapshot.state.player.monsters.filter(Boolean).length}/5 · S/T:{' '}
                                {watchingSnapshot.state.player.spellTraps.filter(Boolean).length}/5 · GY:{' '}
                                {watchingSnapshot.state.player.graveyard.length}
                                <div className="mt-1.5 flex flex-wrap gap-1.5 items-center">
                                  {watchingSnapshot.state.player.monsters.map((m, idx) => {
                                    if (!m) return null;
                                    const cardInfo = m.faceDown ? null : getCard(m.passcode);
                                    if (!m.faceDown && cardInfo) {
                                      return (
                                        <div key={idx} className="flex flex-col items-center gap-0.5">
                                          <PixelCard
                                            card={cardInfo}
                                            size="xs"
                                            onClick={() => setInspectedCard(cardInfo)}
                                          />
                                          <span className="text-[8.5px] font-bold text-[#1d4ed8]">
                                            {(cardInfo.atk ?? 0) + (m.atkBonus ?? 0)}/{(cardInfo.def ?? 0) + (m.defBonus ?? 0)}
                                          </span>
                                        </div>
                                      );
                                    }
                                    return (
                                      <span key={idx} className="px-1.5 py-1 bg-white border border-[#93c5fd] text-[9px]">
                                        Set Monster
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="bg-[#fef2f2] border border-[#fca5a5] p-2.5 space-y-1">
                            <div className="flex justify-between">
                              <strong>{watchingSnapshot.guestName}</strong>
                              <span className="font-bold text-[#b91c1c]">
                                {watchingSnapshot.state?.opponent.lp ?? '—'} LP
                              </span>
                            </div>
                            {watchingSnapshot.state && (
                              <div className="text-[10.5px] text-[#334155]">
                                Hand: {watchingSnapshot.state.opponent.hand.length} · Monsters:{' '}
                                {watchingSnapshot.state.opponent.monsters.filter(Boolean).length}/5 · S/T:{' '}
                                {watchingSnapshot.state.opponent.spellTraps.filter(Boolean).length}/5 · GY:{' '}
                                {watchingSnapshot.state.opponent.graveyard.length}
                                <div className="mt-1.5 flex flex-wrap gap-1.5 items-center">
                                  {watchingSnapshot.state.opponent.monsters.map((m, idx) => {
                                    if (!m) return null;
                                    const cardInfo = m.faceDown ? null : getCard(m.passcode);
                                    if (!m.faceDown && cardInfo) {
                                      return (
                                        <div key={idx} className="flex flex-col items-center gap-0.5">
                                          <PixelCard
                                            card={cardInfo}
                                            size="xs"
                                            onClick={() => setInspectedCard(cardInfo)}
                                          />
                                          <span className="text-[8.5px] font-bold text-[#b91c1c]">
                                            {(cardInfo.atk ?? 0) + (m.atkBonus ?? 0)}/{(cardInfo.def ?? 0) + (m.defBonus ?? 0)}
                                          </span>
                                        </div>
                                      );
                                    }
                                    return (
                                      <span key={idx} className="px-1.5 py-1 bg-white border border-[#fca5a5] text-[9px]">
                                        Set Monster
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {watchingSnapshot.state && (
                          <div className="text-[10.5px] font-bold text-[#4b5a75] bg-white border border-[#cbbd94] px-2.5 py-1 flex justify-between">
                            <span>Turn {watchingSnapshot.state.turn} · Phase: {watchingSnapshot.state.phase}</span>
                            <span>Active: {watchingSnapshot.state.activeSide === 'player' ? watchingSnapshot.hostName : watchingSnapshot.guestName}</span>
                          </div>
                        )}

                        <div className="max-h-36 overflow-y-auto space-y-1 text-[11px]">
                          {watchingSnapshot.commentary.map((line, i) => (
                            <div key={i} className="bg-white border border-[#cbbd94] px-2 py-1">
                              {line}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : liveDuels.length === 0 ? (
                      <div className="gba-inset p-6 text-center text-xs text-[#4b5a75]">
                        No active human PvP duels running right now. Challenge a player or queue up to broadcast a match!
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {liveDuels.map((d) => (
                          <div key={d.roomId} className="gba-inset p-3 space-y-2 text-xs">
                            <div className="flex justify-between font-pixel text-[9px] text-[#dc2626]">
                              <span>LIVE · TURN {d.turnNumber}</span>
                              <span>{d.spectatorCount} SPECTATORS</span>
                            </div>
                            <div className="font-bold text-[#1b3b66]">
                              {d.hostName} ({d.hostLp} LP) vs {d.guestName} ({d.guestLp} LP)
                            </div>
                            <div className="text-[11px] text-[#4b5a75] truncate">{d.latestCommentary}</div>
                            <button
                              onClick={() =>
                                clientRef.current?.send({
                                  type: 'spectate_join',
                                  roomId: d.roomId,
                                })
                              }
                              className="gba-btn gba-btn-blue w-full py-1.5 font-pixel text-[9px]"
                            >
                              SPECTATE LIVE ▶
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'leaderboard' && (
                  <div className="p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-[#b45309]" /> PERSISTENT ONLINE RANKINGS
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            { id: 'ranked', label: 'Ranked RP' },
                            { id: 'tournaments', label: 'Tourney Cups' },
                            { id: 'streaks', label: 'Win Streaks' },
                            { id: 'dorms', label: 'Dorms' },
                            { id: 'clubs', label: 'Clubs' },
                            { id: 'events', label: 'Season Pts' },
                          ] as const
                        ).map((cat) => (
                          <button
                            key={cat.id}
                            onClick={() => {
                              audio.cursor();
                              setLeaderboardCategory(cat.id);
                              clientRef.current?.send({
                                type: 'leaderboard_query',
                                category: cat.id,
                              });
                            }}
                            className={`px-2 py-1 font-pixel text-[8px] border ${
                              leaderboardCategory === cat.id
                                ? 'bg-[#142342] text-[#fff0a8] border-[#facc15]'
                                : 'bg-white text-[#142342] border-[#96a4bd]'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {leaderboardCategory === 'dorms' || leaderboardCategory === 'clubs' ? (
                      categoryEntries.length === 0 ? (
                        <div className="gba-inset p-6 text-center text-xs text-[#4b5a75]">
                          Loading {leaderboardCategory} standings...
                        </div>
                      ) : (
                        <div className="border-2 border-[#142342] bg-[#fffdf4] overflow-hidden">
                          {categoryEntries.map((row, idx) => (
                            <div
                              key={String(row.id ?? idx)}
                              className="px-3 py-2 border-b border-[#d8cfa8] last:border-b-0 flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="font-pixel text-[10px] text-[#26568f] w-6">#{idx + 1}</span>
                                <span className="text-base">{String(row.badge ?? '★')}</span>
                                <div>
                                  <div className="font-bold text-[#142342]">{String(row.name ?? '')}</div>
                                  <div className="text-[10px] text-[#5b667d]">{String(row.subtitle ?? '')}</div>
                                </div>
                              </div>
                              <div className="font-mono-num text-right font-bold text-[#a67a12]">
                                {Number(row.score ?? 0)} PTS
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    ) : (() => {
                      const rows =
                        leaderboardCategory === 'ranked' && categoryEntries.length === 0
                          ? (leaderboard as unknown as Array<Record<string, unknown>>)
                          : categoryEntries;
                      if (rows.length === 0) {
                        return (
                          <div className="gba-inset p-6 text-center text-xs text-[#4b5a75]">
                            No standings recorded for this category yet.
                          </div>
                        );
                      }
                      return (
                        <div className="border-2 border-[#142342] bg-[#fffdf4] overflow-hidden">
                          {rows.map((row, idx) => {
                            const pid = String(row.playerId ?? idx);
                            const name = String(row.name ?? 'Duelist');
                            const title = String(row.title ?? '');
                            const rank = String(row.rank ?? 'Slifer Novice');
                            const mmr = Number(row.mmr ?? 1000);
                            const rp = Number(row.rp ?? 0);
                            const wins = Number(row.wins ?? 0);
                            const losses = Number(row.losses ?? 0);
                            const bestStreak = Number(row.bestWinStreak ?? 0);
                            const curStreak = Number(row.currentWinStreak ?? 0);
                            const cups = Number(row.tournamentsWon ?? 0);
                            const sPts = Number(row.seasonPoints ?? 0);
                            return (
                              <div
                                key={pid}
                                className="px-3 py-2 border-b border-[#d8cfa8] last:border-b-0 flex items-center justify-between text-xs"
                              >
                                <div className="flex items-center gap-2.5">
                                  <span className="font-pixel text-[10px] text-[#26568f] w-6">#{idx + 1}</span>
                                  <div>
                                    <div className="font-bold text-[#142342]">
                                      {name} <span className="text-[10px] text-[#4b5a75]">({title})</span>
                                    </div>
                                    <div className="text-[10px] text-[#5b667d]">
                                      {rank} · {mmr} MMR · {rp} RP
                                    </div>
                                  </div>
                                </div>
                                <div className="font-mono-num text-right">
                                  <div className="font-bold text-[#15803d]">
                                    {leaderboardCategory === 'tournaments'
                                      ? `${cups} Cups (${wins}W)`
                                      : leaderboardCategory === 'streaks'
                                        ? `Best ${bestStreak}🔥 (Now ${curStreak})`
                                        : `${wins}W - ${losses}L`}
                                  </div>
                                  <div className="text-[10px] text-[#7e22ce]">
                                    {sPts} Season Pts
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {tab === 'market' && (
                  <div className="p-4 space-y-3">
                    <div className="gba-inset p-2.5 flex items-center justify-between text-xs">
                      <span>
                        Synced Online Black Market (Seed #{blackMarketSeed}) · Balance:{' '}
                        <strong className="text-[#a67a12]">{onlineProfile.onlineDp} DP</strong> · Rep:{' '}
                        <strong className="text-[#7e22ce]">{onlineProfile.reputation}</strong>
                      </span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {onlineMarketOffers.map((offer) => {
                        const card = offer.passcode ? getCard(offer.passcode) : null;
                        const preview = offer.packCardPasscodes?.[0]
                          ? getCard(offer.packCardPasscodes[0])
                          : null;
                        const locked = onlineProfile.reputation < offer.minRep;
                        const cantAfford = onlineProfile.onlineDp < offer.priceDp;
                        const alreadyOwnedCosmetic =
                          offer.category === 'cosmetic' &&
                          Boolean(offer.clothingKey && canonicalCosmetics.includes(offer.clothingKey));
                        return (
                          <div key={offer.id} className="gba-inset p-3 flex gap-2.5 items-center justify-between">
                            <div className="shrink-0">
                              {card || preview ? (
                                <PixelCard
                                  card={(card || preview)!}
                                  size="xs"
                                  onClick={() => setInspectedCard((card || preview)!)}
                                />
                              ) : (
                                <div className="w-[54px] h-[78px] border-2 border-[#142342] bg-[#1e1035] text-[#fff0a8] flex items-center justify-center font-pixel text-[8px] text-center p-1">
                                  {offer.category === 'cosmetic' ? 'WARDROBE' : 'PLAYMAT'}
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="font-pixel text-[10px] text-[#1b3b66] truncate">
                                {card ? card.name : offer.name}
                              </div>
                              <div className="text-[10px] text-[#4b5a75] leading-snug">
                                {offer.description}
                              </div>
                              <button
                                disabled={locked || cantAfford || alreadyOwnedCosmetic}
                                onClick={() => handleBuyOnlineOffer(offer)}
                                className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] disabled:opacity-45"
                              >
                                {alreadyOwnedCosmetic
                                  ? 'UNLOCKED ✓'
                                  : locked
                                    ? `NEED ${offer.minRep} REP`
                                    : `BUY · ${offer.priceDp} DP`}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === 'profile' && (() => {
                  const pFrame =
                    PROFILE_FRAMES[onlineProfile.equippedProfileFrame ?? 'standard_steel'] ??
                    PROFILE_FRAMES.standard_steel;
                  const pFx =
                    TITLE_TREATMENTS[onlineProfile.equippedTitleFx ?? 'none'] ?? TITLE_TREATMENTS.none;
                  const pSleeve =
                    CARD_SLEEVES[onlineProfile.equippedCardSleeve ?? 'classic_walnut'] ??
                    CARD_SLEEVES.classic_walnut;
                  const pBox =
                    DECK_BOXES[onlineProfile.equippedDeckBox ?? 'academy_standard'] ??
                    DECK_BOXES.academy_standard;
                  const pPose =
                    SHOWCASE_POSES[onlineProfile.equippedShowcasePose ?? 'academy_salute'] ??
                    SHOWCASE_POSES.academy_salute;
                  const earnedCount = Object.keys(onlineProfile.acquiredTitles ?? {}).length;

                  return (
                  <div className="p-4 space-y-4 text-xs">
                    <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="p-1 border-2 shrink-0"
                          style={{ background: pFrame.bgGradient, borderColor: pFrame.borderColor }}
                        >
                          <PortraitCanvas appearance={avatar.appearance} size={56} />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-pixel text-sm text-[#1b3b66]">{avatar.name}</span>
                            <span
                              className="px-2 py-0.5 border font-pixel text-[8.5px]"
                              style={{ background: pFx.bg, borderColor: pFx.border, color: pFx.text }}
                            >
                              {pFx.prefixIcon} {avatar.title}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-[#a67a12]">
                            {onlineProfile.rank} ({onlineProfile.division}) · {earnedCount}/{TITLE_CATALOG.length} Titles
                          </div>
                          <div className="text-[11px] text-[#4b5a75]">
                            {onlineProfile.mmr} MMR · {onlineProfile.rp} RP · Honor {onlineProfile.honor} ·{' '}
                            {onlineProfile.tournamentsWon} Tourney Wins
                          </div>
                          <div className="text-[10px] text-[#334155]">
                            Sleeve: <strong>{pSleeve.name}</strong> · Box: <strong>{pBox.name}</strong> · Pose:{' '}
                            <strong>{pPose.name}</strong>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => {
                            audio.cursor();
                            setTitleVaultTab('catalog');
                            setTitleVaultOpen(true);
                          }}
                          className="gba-btn gba-btn-gold px-2.5 py-1.5 font-pixel text-[8.5px] whitespace-nowrap"
                        >
                          OPEN TITLE VAULT
                        </button>
                        <button
                          onClick={() => {
                            audio.cursor();
                            setTitleVaultTab('loadout');
                            setTitleVaultOpen(true);
                          }}
                          className="gba-btn gba-btn-blue px-2.5 py-1.5 font-pixel text-[8.5px] whitespace-nowrap"
                        >
                          LOADOUT FX
                        </button>
                        <select
                          value={avatar.title}
                          onChange={(e) => {
                            const nextTitle = e.target.value;
                            clientRef.current?.send({ type: 'title_equip', title: nextTitle });
                          }}
                          className="bg-white border border-[#142342] px-2 py-1 text-xs"
                          aria-label="Equipped Online Title"
                        >
                          {Array.from(new Set(['Academy Challenger', ...onlineProfile.titles, avatar.title])).map((t) => (
                            <option key={t} value={t}>
                              Title: {t}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-1">
                          <input
                            value={clubDraft}
                            onChange={(e) => setClubDraft(e.target.value)}
                            placeholder="Club / Team Tag"
                            maxLength={24}
                            className="w-32 bg-white border border-[#142342] px-2 py-1 text-xs"
                          />
                          <button
                            onClick={() => {
                              const saved = updateOnlineProfile((p) => ({
                                ...p,
                                clubName: clubDraft.trim() || undefined,
                              }));
                              setOnlineProfile(saved);
                              clientRef.current?.send({
                                type: 'profile_sync',
                                clubName: clubDraft.trim(),
                              });
                              notify('Club tag updated.');
                            }}
                            className="gba-btn gba-btn-blue px-2 py-1 font-pixel text-[8px]"
                          >
                            SAVE
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Privacy Toggles */}
                    <div className="gba-inset p-3 space-y-2">
                      <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" /> PRIVACY & INTERACTION CONTROLS
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {(
                          [
                            ['showDeck', 'Show Active Deck Summary on Profile'],
                            ['showHistory', 'Show Match & Tournament History'],
                            ['allowChallenges', 'Allow Direct Duel Challenges'],
                            ['allowTrades', 'Allow Incoming Card Trade Requests'],
                            ['allowFriendRequests', 'Allow Friend Requests'],
                          ] as Array<[keyof OnlinePrivacySettings, string]>
                        ).map(([key, label]) => (
                          <label
                            key={key}
                            className="flex items-center gap-2 bg-white border border-[#cbbd94] px-2.5 py-1.5 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={onlineProfile.privacy[key]}
                              onChange={(e) => updatePrivacyFlag(key, e.target.checked)}
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Match & Trade History */}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="gba-inset p-3 space-y-1.5">
                        <div className="font-pixel text-[10px] text-[#1b3b66]">RECENT MATCH HISTORY</div>
                        {onlineProfile.matchHistory.length === 0 ? (
                          <div className="text-[11px] text-[#5b667d]">No PvP matches logged yet.</div>
                        ) : (
                          <div className="space-y-1 max-h-48 overflow-y-auto">
                            {onlineProfile.matchHistory.map((m) => (
                              <div
                                key={m.id}
                                className="bg-white border border-[#cbbd94] px-2 py-1 flex justify-between text-[11px]"
                              >
                                <span>
                                  <strong
                                    className={m.result === 'win' ? 'text-[#15803d]' : 'text-[#dc2626]'}
                                  >
                                    {m.result.toUpperCase()}
                                  </strong>{' '}
                                  vs {m.opponentName} ({m.mode})
                                </span>
                                <span className="font-mono-num">
                                  {m.mmrDelta >= 0 ? `+${m.mmrDelta}` : m.mmrDelta} MMR
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="gba-inset p-3 space-y-1.5">
                        <div className="font-pixel text-[10px] text-[#1b3b66]">TRADE LEDGER</div>
                        {onlineProfile.tradeHistory.length === 0 ? (
                          <div className="text-[11px] text-[#5b667d]">No atomic trades executed yet.</div>
                        ) : (
                          <div className="space-y-1 max-h-48 overflow-y-auto">
                            {onlineProfile.tradeHistory.map((tr) => (
                              <div
                                key={tr.id}
                                className="bg-white border border-[#cbbd94] px-2 py-1 text-[11px]"
                              >
                                <div className="font-bold">With {tr.partnerName}</div>
                                <div className="text-[10px] text-[#4b5a75]">
                                  Gave {tr.gave.length} card(s) · Got {tr.received.length} card(s) ·{' '}
                                  {tr.dpDelta >= 0 ? `+${tr.dpDelta}` : tr.dpDelta} DP
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })()}
              </div>

              {/* Right Column: Multi-Channel Live Chat & Quick Emotes */}
              <div className="border-t-2 lg:border-t-0 lg:border-l-2 border-[#142342] bg-[#ebe4cb] flex flex-col min-h-[240px]">
                <div className="px-3 py-2 bg-[#142342] text-[#fff0a8] font-pixel text-[10px] flex items-center justify-between gap-1.5 shrink-0">
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> MULTI-CHANNEL CHAT
                  </span>
                </div>
                <div className="px-2 py-1.5 bg-[#d9d0b4] border-b border-[#cbbd94] flex flex-wrap gap-1 shrink-0">
                  {(['global', 'local', 'party', 'club', 'event', 'whisper'] as const).map((ch) => (
                    <button
                      key={ch}
                      onClick={() => setChatChannel(ch)}
                      className={`px-1.5 py-0.5 font-pixel text-[7.5px] border ${
                        chatChannel === ch
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {ch.toUpperCase()}
                    </button>
                  ))}
                </div>
                {chatChannel === 'whisper' && (
                  <div className="px-2 py-1 bg-[#f6f2e2] border-b border-[#cbbd94] text-[11px] shrink-0">
                    <select
                      value={whisperTargetId}
                      onChange={(e) => setWhisperTargetId(e.target.value)}
                      className="w-full bg-white border border-[#142342] px-1.5 py-0.5 text-[11px]"
                    >
                      <option value="">Select Whisper Recipient...</option>
                      {worldDirectory
                        .filter((w) => w.playerId !== avatar.playerId && !blockedSet.has(w.playerId))
                        .map((w) => (
                          <option key={w.playerId} value={w.playerId}>
                            To: {w.name} ({formatMapLabel(w.mapId)})
                          </option>
                        ))}
                    </select>
                  </div>
                )}
                <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5 text-xs">
                  {visibleChatFeed.length === 0 ? (
                    <div className="text-[11px] text-[#5b667d] italic p-2">
                      No messages in {chatChannel.toUpperCase()} channel yet.
                    </div>
                  ) : (
                    visibleChatFeed.map((c) => (
                      <div key={c.id} className="bg-[#fffdf4] border border-[#cbbd94] px-2 py-1.5">
                        <span className="font-bold text-[#1b3b66]">
                          {c.channel === 'whisper'
                            ? `[W -> ${c.recipientName ?? ''}] ${c.name}`
                            : c.channel === 'club'
                              ? `[CLUB] ${c.name}`
                              : c.channel === 'event'
                                ? `[EVENT] ${c.name}`
                                : c.name}
                          :{' '}
                        </span>
                        <span className={c.kind === 'emote' ? 'italic text-[#7e22ce]' : 'text-[#142342]'}>
                          {c.text}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-2 border-t border-[#cbbd94] space-y-1.5 shrink-0">
                  <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                    {ONLINE_EMOTES.map((em) => (
                      <button
                        key={em.id}
                        title={em.bubbleText}
                        onClick={() => {
                          if (em.id === 'sit' || em.id === 'dance' || em.id === 'stand') {
                            const nextAct =
                              em.id === 'sit' ? 'sitting' : em.id === 'dance' ? 'dancing' : 'none';
                            setLocalHangout({ action: nextAct, label: em.label });
                          }
                          sendChat('emote', em.bubbleText, em.id);
                        }}
                        className="px-1.5 py-0.5 bg-[#f6f2e2] border border-[#96a4bd] text-[9px] font-bold hover:border-[#26568f]"
                      >
                        {em.badge} {em.label}
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendChat('chat', chatInput);
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Message (${chatChannel})...`}
                      maxLength={140}
                      className="flex-1 min-w-0 px-2 py-1.5 bg-white border-2 border-[#142342] text-xs"
                    />
                    <button type="submit" className="gba-btn gba-btn-blue px-2.5 py-1.5">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Player Profile Inspection Modal */}
      {inspectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="gba-frame max-w-lg w-full overflow-hidden text-[#142342]">
            <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fff0a8]">
                DUELIST PROFILE · {inspectedProfile.name.toUpperCase()}
              </span>
              <button onClick={() => setInspectedProfile(null)} className="text-white font-bold">
                ✕
              </button>
            </div>
            <div className="p-4 bg-[#f6f2e2] space-y-3 text-xs max-h-[calc(100dvh-6rem)] overflow-y-auto">
              <div className="flex items-center gap-3">
                <PortraitCanvas appearance={inspectedProfile.appearance} size={56} />
                <div>
                  <div className="font-pixel text-sm text-[#1b3b66]">{inspectedProfile.name}</div>
                  <div className="font-bold text-[#a67a12]">
                    {inspectedProfile.title} · {inspectedProfile.rank} ({inspectedProfile.mmr} MMR)
                  </div>
                  <div className="text-[11px] text-[#4b5a75]">
                    {inspectedProfile.wins}W-{inspectedProfile.losses}L · {inspectedProfile.tournamentsWon} Tourney Wins ·{' '}
                    {inspectedProfile.online ? `Online (${formatMapLabel(inspectedProfile.mapId ?? 'academy_plaza')})` : 'Offline'}
                  </div>
                </div>
              </div>
              <div className="gba-inset p-2.5">
                <strong>Active Deck:</strong>{' '}
                {inspectedProfile.deckSummary
                  ? `${inspectedProfile.deckSummary.name} (${inspectedProfile.deckSummary.mainCount} Main / ${inspectedProfile.deckSummary.extraCount} Extra)`
                  : 'Private (Hidden by player)'}
              </div>
              <div className="gba-inset p-2.5 space-y-1">
                <div className="font-pixel text-[9px] text-[#1b3b66]">RECENT MATCHES</div>
                {!inspectedProfile.matchHistory ? (
                  <div className="text-[#5b667d]">Match history hidden by privacy settings.</div>
                ) : inspectedProfile.matchHistory.length === 0 ? (
                  <div className="text-[#5b667d]">No recent matches.</div>
                ) : (
                  inspectedProfile.matchHistory.slice(0, 6).map((m) => (
                    <div key={m.id} className="flex justify-between text-[11px]">
                      <span>
                        {m.result.toUpperCase()} vs {m.opponentName} ({m.mode})
                      </span>
                      <span>{m.mmrDelta >= 0 ? `+${m.mmrDelta}` : m.mmrDelta} MMR</span>
                    </div>
                  ))
                )}
              </div>
              <div className="flex flex-wrap gap-2 justify-end">
                <button
                  onClick={() =>
                    setReportTarget({ playerId: inspectedProfile.playerId, name: inspectedProfile.name })
                  }
                  className="px-2.5 py-1 bg-[#fef3c7] border border-[#d97706] font-pixel text-[8px] flex items-center gap-1"
                >
                  <Flag className="w-3 h-3" /> REPORT
                </button>
                <button
                  onClick={() =>
                    clientRef.current?.send({
                      type: inspectedProfile.isBlocked ? 'player_unblock' : 'player_block',
                      targetId: inspectedProfile.playerId,
                    })
                  }
                  className="px-2.5 py-1 bg-[#fee2e2] border border-[#dc2626] font-pixel text-[8px] flex items-center gap-1"
                >
                  <Ban className="w-3 h-3" /> {inspectedProfile.isBlocked ? 'UNBLOCK' : 'BLOCK'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Player Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="gba-frame max-w-md w-full overflow-hidden text-[#142342]">
            <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fff0a8]">
                REPORT {reportTarget.name.toUpperCase()}
              </span>
              <button onClick={() => setReportTarget(null)} className="text-white font-bold">
                ✕
              </button>
            </div>
            <div className="p-4 bg-[#f6f2e2] space-y-3 text-xs">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full bg-white border border-[#142342] px-2 py-1.5"
              >
                <option value="Unsportsmanlike conduct">Unsportsmanlike conduct</option>
                <option value="Abusive chat or harassment">Abusive chat or harassment</option>
                <option value="Intentional stalling / griefing">Intentional stalling / griefing</option>
                <option value="Suspected exploit">Suspected exploit</option>
              </select>
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Optional details (max 200 chars)..."
                maxLength={200}
                rows={3}
                className="w-full bg-white border border-[#142342] p-2"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setReportTarget(null)}
                  className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[8.5px]"
                >
                  CANCEL
                </button>
                <button
                  onClick={() =>
                    clientRef.current?.send({
                      type: 'player_report',
                      targetId: reportTarget.playerId,
                      targetName: reportTarget.name,
                      reason: reportReason,
                      details: reportDetails,
                    })
                  }
                  className="gba-btn gba-btn-red px-3 py-1.5 font-pixel text-[8.5px]"
                >
                  SUBMIT REPORT
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Atomic 2-Step Live Card & DP Trading Modal */}
      {avatar && tradeRoom && myOffer && partnerOffer && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
          <div className="gba-frame max-w-4xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
            <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fff0a8] flex items-center gap-1.5">
                <ArrowLeftRight className="w-4 h-4" /> ATOMIC TRADE WITH {partnerName.toUpperCase()}
              </span>
              <button
                onClick={() => clientRef.current?.send({ type: 'trade_cancel', roomId: tradeRoom.id })}
                className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[9px]"
              >
                CANCEL TRADE
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 grid md:grid-cols-2 gap-4 bg-[#f6f2e2]">
              {/* Your Offer */}
              <div className="gba-inset p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-xs text-[#1b3b66]">YOUR OFFER</span>
                  <span className="text-[10px] font-bold">
                    {myOffer.locked ? 'LOCKED ✓' : 'Editing'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <label className="font-bold">Offer DP (max {onlineProfile.onlineDp}):</label>
                  <input
                    type="number"
                    min={0}
                    max={onlineProfile.onlineDp}
                    value={tradeDpInput}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(onlineProfile.onlineDp, Number(e.target.value) || 0));
                      setTradeDpInput(val);
                      clientRef.current?.send({
                        type: 'trade_update',
                        roomId: tradeRoom.id,
                        passcodes: tradePasscodes,
                        dp: val,
                      });
                    }}
                    className="w-24 px-2 py-1 bg-white border border-[#142342] font-mono-num"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[78px] bg-[#ebe4cb] p-2 border border-[#cbbd94]">
                  {tradePasscodes.map((p, idx) => (
                    <PixelCard
                      key={`${p}_${idx}`}
                      card={getCard(p)}
                      size="xs"
                      onClick={() => {
                        const next = tradePasscodes.filter((_, i) => i !== idx);
                        setTradePasscodes(next);
                        clientRef.current?.send({
                          type: 'trade_update',
                          roomId: tradeRoom.id,
                          passcodes: next,
                          dp: tradeDpInput,
                        });
                      }}
                    />
                  ))}
                </div>
                <div className="text-[10px] font-bold text-[#4b5a75]">
                  Click owned tradable cards below to add (max 12):
                </div>
                <div className="max-h-40 overflow-y-auto grid grid-cols-2 gap-1 text-[10px]">
                  {Object.entries(avatar.cardCollection)
                    .filter(([p, q]) => q > 0 && CARD_BY_PASSCODE[p]?.source !== 'Anime')
                    .slice(0, 60)
                    .map(([p, q]) => {
                      const c = getCard(p);
                      const used = tradePasscodes.filter((x) => x === p).length;
                      return (
                        <button
                          key={p}
                          disabled={used >= q || tradePasscodes.length >= 12}
                          onClick={() => {
                            const next = [...tradePasscodes, p];
                            setTradePasscodes(next);
                            clientRef.current?.send({
                              type: 'trade_update',
                              roomId: tradeRoom.id,
                              passcodes: next,
                              dp: tradeDpInput,
                            });
                          }}
                          className="px-2 py-1 bg-white border border-[#96a4bd] text-left truncate disabled:opacity-40"
                        >
                          {c.name} ({q - used})
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Partner Offer */}
              <div className="gba-inset p-3 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-xs text-[#7e22ce]">{partnerName}&apos;S OFFER</span>
                    <span className="text-[10px] font-bold">
                      {partnerOffer.locked ? 'LOCKED ✓' : 'Editing...'}
                    </span>
                  </div>
                  <div className="text-xs font-mono-num font-bold text-[#a67a12]">
                    DP Offered: {partnerOffer.dp} DP
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-[120px] bg-[#ebe4cb] p-2 border border-[#cbbd94]">
                    {partnerOffer.passcodes.length === 0 ? (
                      <span className="text-xs text-[#5b667d]">No cards offered yet.</span>
                    ) : (
                      partnerOffer.passcodes.map((p, idx) => (
                        <PixelCard
                          key={`${p}_${idx}`}
                          card={getCard(p)}
                          size="xs"
                          onClick={() => setInspectedCard(getCard(p))}
                        />
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#cbbd94]">
                  <button
                    onClick={() =>
                      clientRef.current?.send({
                        type: 'trade_lock',
                        roomId: tradeRoom.id,
                        locked: !myOffer.locked,
                      })
                    }
                    className={`gba-btn w-full py-2 font-pixel text-[9px] flex items-center justify-center gap-1 ${
                      myOffer.locked ? 'gba-btn-cream' : 'gba-btn-blue'
                    }`}
                  >
                    {myOffer.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {myOffer.locked ? 'UNLOCK OFFER' : 'STEP 1: LOCK MY OFFER'}
                  </button>
                  <button
                    disabled={!myOffer.locked || !partnerOffer.locked || myOffer.confirmed}
                    onClick={() =>
                      clientRef.current?.send({
                        type: 'trade_confirm',
                        roomId: tradeRoom.id,
                      })
                    }
                    className="gba-btn gba-btn-gold w-full py-2 font-pixel text-[9px] flex items-center justify-center gap-1 disabled:opacity-45"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {myOffer.confirmed
                      ? 'WAITING FOR PARTNER...'
                      : 'STEP 2: CONFIRM ATOMIC SWAP'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Online NPC Interaction & Duel Challenge Modal (Strictly Isolated from Story Bonds/Progress) */}
      {avatar && selectedNpc && (() => {
        const dormId = (
          onlineProfile.dormAffiliation === 'ra' || onlineProfile.dormAffiliation === 'obelisk'
            ? onlineProfile.dormAffiliation
            : 'slifer'
        ) as OnlineDormId;
        const info = buildOnlineNpcGreeting(selectedNpc, {
          playerName: avatar.name,
          onlineRank: onlineProfile.rank,
          onlineLevel: computeOnlineLevelFromXp(onlineProfile.onlineXp).level,
          onlineWins: onlineProfile.wins,
          dormName: ONLINE_DORMS[dormId].name,
          clockLabel: academicClock.clockLabel,
          weatherLabel: academicClock.weatherLabel,
        });
        const rosterMeta = ONLINE_NPC_ROSTER.find((r) => r.npcId === selectedNpc.id);
        const npcChallenges = ONLINE_NPC_CHALLENGES.filter((c) => c.npcId === selectedNpc.id);
        const onlineWinsAgainstNpc = onlineProfile.npcWins[selectedNpc.id] ?? 0;
        const todayKey = new Date().toISOString().slice(0, 10);
        const dailyAvailable = rosterMeta ? onlineProfile.npcDailyClaims?.[selectedNpc.id] !== todayKey : false;
        const activeContract = npcChallenges.find((c) => c.id === selectedNpcChallengeId) ?? null;

        return (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="gba-frame max-w-md w-full max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden text-[#142342]">
              <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between shrink-0">
                <span className="font-pixel text-xs text-[#fff0a8]">
                  ONLINE CAMPUS NPC · {selectedNpc.name.toUpperCase()}
                </span>
                <button
                  onClick={() => {
                    setSelectedNpc(null);
                    setSelectedNpcChallengeId('');
                  }}
                  className="text-white font-bold"
                >
                  ✕
                </button>
              </div>
              <div className="p-4 bg-[#f6f2e2] space-y-3 text-xs overflow-y-auto">
                <div className="flex items-center gap-3">
                  <PortraitCanvas appearance={selectedNpc.appearance} size={56} />
                  <div>
                    <div className="font-pixel text-sm text-[#1b3b66]">{selectedNpc.name}</div>
                    <div className="text-[11px] font-bold text-[#15803d]">{info.roleLine}</div>
                    {rosterMeta && (
                      <div className="text-[10.5px] font-bold text-[#92400e]">
                        Tier: {rosterMeta.tier} · Deck: {rosterMeta.deckTheme}
                      </div>
                    )}
                    <div className="text-[10.5px] text-[#4b5a75]">
                      Online Record: <strong>{onlineWinsAgainstNpc} Wins</strong>
                      {rosterMeta && (
                        <span className="ml-2 text-[#15803d]">
                          {dailyAvailable ? `· Daily +${rosterMeta.dailyBonusDp} DP Ready!` : '· Daily Bonus Claimed'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="gba-inset p-3 leading-relaxed bg-[#fffdf4]">{info.greeting}</div>

                {info.canDuel && npcChallenges.length > 0 && (
                  <div className="gba-inset p-2.5 space-y-1.5">
                    <div className="font-pixel text-[8.5px] text-[#92400e]">
                      SPECIAL CHALLENGE CONTRACTS
                    </div>
                    {npcChallenges.map((ch) => {
                      const cleared = onlineProfile.npcChallengeClears?.includes(ch.id);
                      const picked = selectedNpcChallengeId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          onClick={() =>
                            setSelectedNpcChallengeId(picked ? '' : ch.id)
                          }
                          className={`w-full text-left p-2 border ${
                            picked
                              ? 'bg-[#fef9c3] border-[#ca8a04]'
                              : 'bg-white border-[#cbbd94]'
                          }`}
                        >
                          <div className="flex justify-between font-bold text-[#1b3b66]">
                            <span>{ch.title}</span>
                            <span className={cleared ? 'text-[#15803d]' : 'text-[#a67a12]'}>
                              {cleared ? 'CLEARED ✓' : `+${ch.rewardDp} DP`}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#4b5a75]">{ch.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 justify-end">
                  {info.canDuel && activeContract ? (
                    <button
                      onClick={() => {
                        const check = validateDeckDefinition(activeDeck, activeContract.format);
                        if (!check.valid) {
                          notify(check.errors[0] || `Contract requires ${activeContract.format} deck.`);
                          return;
                        }
                        audio.confirm();
                        clientRef.current?.send({
                          type: 'npc_duel_start',
                          npcId: selectedNpc.id,
                          challengeId: activeContract.id,
                          lpMode: activeContract.lpMode,
                          format: activeContract.format,
                          deck: activeDeck,
                        });
                      }}
                      className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[8.5px]"
                    >
                      ★ START CONTRACT ({activeContract.lpMode} LP)
                    </button>
                  ) : info.canDuel ? (
                    <>
                      <button
                        onClick={() => {
                          const check = validateDeckDefinition(activeDeck, matchFormat);
                          if (!check.valid) {
                            notify(check.errors[0] || `Active deck failed ${matchFormat} validation.`);
                            return;
                          }
                          audio.confirm();
                          clientRef.current?.send({
                            type: 'npc_duel_start',
                            npcId: selectedNpc.id,
                            lpMode: 8000,
                            format: matchFormat,
                            deck: activeDeck,
                          });
                        }}
                        className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[8.5px]"
                      >
                        ⚔ DUEL 8000 LP
                      </button>
                      <button
                        onClick={() => {
                          const check = validateDeckDefinition(activeDeck, matchFormat);
                          if (!check.valid) {
                            notify(check.errors[0] || `Active deck failed ${matchFormat} validation.`);
                            return;
                          }
                          audio.confirm();
                          clientRef.current?.send({
                            type: 'npc_duel_start',
                            npcId: selectedNpc.id,
                            lpMode: 4000,
                            format: matchFormat,
                            deck: activeDeck,
                          });
                        }}
                        className="gba-btn gba-btn-blue px-3 py-1.5 font-pixel text-[8.5px]"
                      >
                        ⚡ SPEED 4000 LP
                      </button>
                    </>
                  ) : null}
                  <button
                    onClick={() => {
                      setSelectedNpc(null);
                      setSelectedNpcChallengeId('');
                    }}
                    className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[8.5px]"
                  >
                    CLOSE
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Dedicated Online PDA Overlay */}
      {avatar && (
        <OnlinePdaModal
          open={pdaOpen}
          onClose={() => setPdaOpen(false)}
          playerName={avatar.name}
          currentMapId={currentMapId}
          currentInstanceIndex={currentInstanceIndex}
          onlineProfile={onlineProfile}
          academicClock={academicClock}
          worldShards={worldShards}
          worldDirectory={worldDirectory}
          friends={friends}
          partyState={partyState}
          clubs={clubs}
          worldEvents={worldEvents}
          activities={activities}
          tournaments={tournaments}
          announcements={announcements}
          onWarpToMap={(dest) => {
            warpToMap(dest);
            setTab('plaza');
          }}
          onSwitchShard={(worldId) =>
            clientRef.current?.send({
              type: 'instance_switch',
              mapId: currentMapId,
              worldInstanceId: worldId,
            })
          }
          onUpdateNotifications={(prefs) => {
            setOnlineProfile((prev) => updateOnlineProfile((p) => ({ ...p, notificationPrefs: prefs })) ?? prev);
            clientRef.current?.send({ type: 'notifications_update', prefs });
          }}
          onSend={(payload) => clientRef.current?.send(payload)}
          onJumpTab={(nextTab) => setTab(nextTab)}
          onOpenTitleVault={() => {
            setTitleVaultTab('catalog');
            setTitleVaultOpen(true);
          }}
        />
      )}

      {avatar && (
        <TitleVaultModal
          open={titleVaultOpen}
          onClose={() => setTitleVaultOpen(false)}
          mode="online"
          playerName={avatar.name}
          appearance={avatar.appearance}
          onlineProfile={onlineProfile}
          equippedTitleOverride={avatar.title}
          initialTab={titleVaultTab}
          onEquipOnline={(payload) => {
            clientRef.current?.send({ type: 'title_equip', ...payload });
          }}
        />
      )}

      {inspectedCard && (
        <CardInspectModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
      )}
    </div>
  );
}
