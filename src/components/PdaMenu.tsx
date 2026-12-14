import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  ClipboardList,
  CloudSun,
  Compass,
  Crown,
  Download,
  Eye,
  Gem,
  Gift,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  Music,
  Navigation,
  Palette,
  Play,
  Save,
  Settings,
  ShoppingBag,
  Skull,
  Sparkles,
  Square,
  Swords,
  Timer,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  BattlePose,
  GameSettings,
  HologramStyleId,
  MapId,
  QuestCategory,
  SaveData,
  TimeOfDay,
  UndergroundTab,
  WeatherId,
} from '../types/game';
import { getMap, MAPS } from '../data/maps';
import { getNpcsForMap, NPCS } from '../data/npcs';
import { COSMETIC_UNLOCKS, isCosmeticUnlocked } from '../data/appearance';
import {
  formatGameClock,
  formatSeasonDate,
  formatTimePhaseLabel,
  formatWeatherLabel,
  getScheduledSlot,
  getWeatherForecast,
  timeOfDayToMinute,
} from '../systems/academicSystem';
import {
  ALL_EXPLORABLE_MAPS,
  computeCompletionStats,
  ISLAND_SECRETS,
  OPTIONAL_TOURNAMENTS,
  SIDE_QUESTS,
  STORY_CHAPTERS,
} from '../data/storyCampaign';
import {
  ALL_MAIN_MISSIONS,
  ALL_SAGAS,
  CAMPAIGN_ENDINGS,
  CHARACTER_EPISODES,
  MERIDIAN_LORE_ENTRIES,
  POSTGAME_CONTRACTS,
  SAGA_BY_ID,
  type PostGameContractDef,
  type SagaId,
} from '../data/campaign';
import {
  getCurrentMission,
  getMissionsForSaga,
  getStoryCampaignSummary,
  isCharacterEpisodeUnlocked,
  isMissionCompleted,
  isMissionUnlocked,
} from '../systems/storyMissionSystem';
import { getActiveDeck, loadStoryRunRecords } from '../systems/modeStorage';
import { formatPlayTime, formatSpeedrunClock } from '../systems/saveSystem';
import { DuelSpriteCanvas, OverworldSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import { audio, type TrackId } from '../audio/sfx';
import {
  CATEGORY_LABELS,
  type FranchiseSeriesId,
  SERIES_INFO,
  SERIES_MAP,
  SOUNDTRACK_CATALOG,
  type TrackCategory,
} from '../audio/soundtrack';
import { SoundtrackModal } from './SoundtrackModal';
import { TitleVaultModal } from './TitleVaultModal';
import {
  TITLE_CATALOG,
  evaluateAndGrantLocalTitles,
  getEquippedTitleLoadout,
} from '../systems/titleSystem';
import {
  BOUNTY_CONTRACTS,
  UNDERGROUND_ARENAS,
  UNDERGROUND_TOURNAMENTS,
} from '../data/undergroundData';
import {
  getActiveBountyStage,
  getCurrentUndergroundTier,
  getNextUndergroundTier,
  getUndergroundState,
} from '../systems/undergroundSystem';
import {
  COLLECTIBLE_ARTIFACTS,
  KEY_ITEMS,
  LEGENDARY_DUELISTS,
  SECRET_LOCATIONS,
} from '../data/explorationData';
import { computeExplorationSummary, getExplorationState } from '../systems/explorationSystem';
import { getActiveSchoolEvent } from '../data/academyData';
import { CARD_BY_PASSCODE } from '../data/tcgCards';
import { QUEST_CATEGORY_LABELS } from '../data/questData';
import {
  claimDailyTaskReward,
  claimSideQuestReward,
  computeUnifiedProgression,
  evaluateAllQuests,
  evaluateTodayDailies,
} from '../systems/questSystem';
import {
  buyGiftItem,
  claimBondMilestone,
  getNpcAffinityTier,
  getNpcBond,
  getSocialMilestoneSummary,
  GIFT_CATALOG,
  giveCardGiftToNpc,
  giveGiftToNpc,
  hangOutWithNpc,
  NPC_SOCIAL_BY_ID,
} from '../systems/socialSystem';
import { computeDormStandingsLeaderboard } from '../systems/tournamentSystem';
import {
  FACULTY_PROFILES,
  canAttemptDormStandingExam,
  ensureLivingAcademy,
  getCampusEventSchedule,
  getChallengeableRankRivals,
  getFacultyApprovalTier,
  getFacultyLeniencyChance,
  getFacultyShopDiscount,
  getPlayerDormBedroom,
  getSchoolRankTier,
  getSchoolReputationTier,
  isCurfewActive,
  respondToNpcRankChallenge,
} from '../systems/livingAcademySystem';

const HOLOGRAM_STYLE_NAMES: Record<HologramStyleId, string> = {
  solid_vision_cyan: 'Solid Vision Cyan',
  obelisk_gold: 'Obelisk Pharaoh Gold',
  crimson_flare: 'Crimson Flare',
  cyber_neon: 'Cyber Overdrive',
  millennium_prism: 'Millennium Prism',
  shadow_obsidian: 'Shadow Obsidian',
};

interface PdaMenuProps {
  save: SaveData;
  onClose: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  onOpenMirror: () => void;
  onOpenBoardEditor?: () => void;
  onOpenBoutique?: () => void;
  onOpenCardShop?: () => void;
  onOpenStudyDesk?: () => void;
  onOpenFastTravel?: () => void;
  onWarpToMap?: (mapId: MapId) => void;
  onOpenDeckBuilder?: () => void;
  onOpenUnderground?: (tab?: UndergroundTab) => void;
  onOpenTournamentCircuit?: () => void;
  onOpenSpectatorMode?: () => void;
  onUpdateSave?: (next: SaveData) => void;
  onOpenDuelShowcase: (tab: 'vs' | 'cards', opponentId?: string) => void;
  onLaunchStoryMission?: (missionId: string, mode: 'play' | 'replay') => void;
  onLaunchCharacterEpisode?: (episodeId: string) => void;
  onLaunchPostGameContract?: (contractId: string) => void;
  onLaunchRankDuel?: (npcId: string, label: string) => void;
  onOpenDormStandingExam?: () => void;
  onOpenEndingModal?: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onReturnToTitle: () => void;
  initialTab?: PdaTab;
  initialFocusNpcId?: string;
}

export type PdaTab =
  | 'id'
  | 'missions'
  | 'exploration'
  | 'map'
  | 'academy'
  | 'underground'
  | 'social'
  | 'jukebox'
  | 'unlocks'
  | 'options';
const POSES: BattlePose[] = ['stance', 'idle', 'victory', 'defeat'];
const ALL_TIMES: TimeOfDay[] = [
  'early_morning',
  'morning',
  'midday',
  'afternoon',
  'sunset',
  'evening',
  'night',
];
const ALL_WEATHERS: WeatherId[] = [
  'clear',
  'breeze',
  'cloudy',
  'overcast',
  'fog',
  'wind',
  'rain',
  'heavy_rain',
  'storm',
];

export function PdaMenu({
  save,
  onClose,
  onOpenSave,
  onOpenLoad,
  onOpenMirror,
  onOpenBoardEditor,
  onOpenBoutique,
  onOpenCardShop,
  onOpenStudyDesk,
  onOpenFastTravel,
  onWarpToMap,
  onOpenDeckBuilder,
  onOpenUnderground,
  onOpenTournamentCircuit,
  onOpenSpectatorMode,
  onUpdateSave,
  onOpenDuelShowcase,
  onLaunchStoryMission,
  onLaunchCharacterEpisode,
  onLaunchPostGameContract,
  onLaunchRankDuel,
  onOpenDormStandingExam,
  onOpenEndingModal,
  onUpdateSettings,
  onReturnToTitle,
  initialTab,
  initialFocusNpcId,
}: PdaMenuProps) {
  const [tab, setTab] = useState<PdaTab>(initialTab ?? 'id');
  const [idPose, setIdPose] = useState<BattlePose>('stance');
  const [missionSubTab, setMissionSubTab] = useState<
    'story' | 'episodes' | 'archives' | 'postgame' | 'dailies' | 'quests' | 'secrets' | 'tournaments'
  >('story');
  const [questCatFilter, setQuestCatFilter] = useState<QuestCategory | 'all'>('all');
  const [postGameCatFilter, setPostGameCatFilter] = useState<PostGameContractDef['category'] | 'all'>('all');
  const [focusedNpcId, setFocusedNpcId] = useState<string>(initialFocusNpcId ?? 'jaden');
  const [selectedGiftCardCode, setSelectedGiftCardCode] = useState<string>('');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const campaignSummary = useMemo(() => getStoryCampaignSummary(save), [save]);
  const [selectedSagaId, setSelectedSagaId] = useState<SagaId>(
    () => (save.story?.activeSagaId as SagaId) ?? campaignSummary.activeSaga.id ?? 'prologue'
  );
  const [selectedMissionId, setSelectedMissionId] = useState<string>(
    () => save.story?.currentMissionId ?? campaignSummary.activeMission.id ?? 'prologue_01'
  );
  const [jukeboxCat, setJukeboxCat] = useState<TrackCategory | 'all'>('all');
  const [jukeboxSeries, setJukeboxSeries] = useState<FranchiseSeriesId | 'all'>('all');
  const [soundtrackStudioOpen, setSoundtrackStudioOpen] = useState(false);
  const [titleVaultOpen, setTitleVaultOpen] = useState(false);
  const [titleVaultTab, setTitleVaultTab] = useState<'catalog' | 'tracks' | 'loadout'>('catalog');
  const [playingTrack, setPlayingTrack] = useState<TrackId | null>(() => audio.getCurrentTrack());
  const [debugDumpMsg, setDebugDumpMsg] = useState<string | null>(null);

  const [selectedPinMapId, setSelectedPinMapId] = useState<MapId>(save.position.mapId);
  const currentMap = getMap(save.position.mapId);
  const activeWeather = save.academic.weather ?? save.settings.weather ?? 'breeze';
  const weatherForecast = getWeatherForecast(
    save.academic.day,
    save.academic.season ?? 'Spring',
    save.academic.month ?? 4,
    activeWeather
  );
  const currentChapterNum = save.story?.chapter ?? save.storyChapter ?? 1;
  const mapNpcs = getNpcsForMap(save.position.mapId, save.academic, activeWeather, currentChapterNum, save);
  const unlockedCount = COSMETIC_UNLOCKS.filter((u) => isCosmeticUnlocked(u.id, save)).length;
  const completion = computeCompletionStats(save);
  const runRecords = loadStoryRunRecords();
  const activeChapterDef =
    STORY_CHAPTERS.find((c) => c.chapter === currentChapterNum) ?? STORY_CHAPTERS[0];
  const scheduledSlot = getScheduledSlot(save.academic.weekday, save.academic.period);
  const ug = getUndergroundState(save);
  const ugTier = getCurrentUndergroundTier(ug.reputation);
  const ugNextTier = getNextUndergroundTier(ug.reputation);
  const expState = getExplorationState(save);
  const expSummary = computeExplorationSummary(save);
  const activeEvent = save.academic.enrolled
    ? getActiveSchoolEvent(save.academic.day, save.academic.weekday)
    : null;
  const evaluatedQuests = useMemo(() => evaluateAllQuests(save), [save]);
  const evaluatedDailies = useMemo(() => evaluateTodayDailies(save), [save]);
  const unifiedProgression = useMemo(() => computeUnifiedProgression(save), [save]);
  const dormStandings = useMemo(() => computeDormStandingsLeaderboard(save), [save]);
  const spareGiftableCards = useMemo(() => {
    const inDeckCounts: Record<string, number> = {};
    for (const p of save.activeDeck) inDeckCounts[p] = (inDeckCounts[p] ?? 0) + 1;
    return Object.entries(save.cardCollection)
      .filter(([code, qty]) => qty > 1 && qty > (inDeckCounts[code] ?? 0) && Boolean(CARD_BY_PASSCODE[code]))
      .map(([code, qty]) => ({
        code,
        card: CARD_BY_PASSCODE[code],
        spareCount: qty - Math.max(1, inDeckCounts[code] ?? 0),
      }))
      .sort((a, b) => a.card.name.localeCompare(b.card.name));
  }, [save.activeDeck, save.cardCollection]);

  useEffect(() => {
    return audio.subscribe((t) => setPlayingTrack(t));
  }, []);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialFocusNpcId) setFocusedNpcId(initialFocusNpcId);
  }, [initialFocusNpcId]);

  useEffect(() => {
    const res = evaluateAndGrantLocalTitles(save);
    if ((res.newlyUnlocked.length > 0 || res.newlyUnlockedTracks.length > 0) && res.nextSave && onUpdateSave) {
      onUpdateSave(res.nextSave);
    }
    // Evaluate once on PDA open so newly earned Story/Endless/Shared titles sync smoothly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const titleLoadout = useMemo(() => getEquippedTitleLoadout(save), [save, titleVaultOpen]);
  const earnedTitleCount = Object.keys(save.competitive?.acquiredTitles ?? {}).length;

  useEffect(() => {
    if (!selectedGiftCardCode && spareGiftableCards.length > 0) {
      setSelectedGiftCardCode(spareGiftableCards[0].code);
    }
  }, [selectedGiftCardCode, spareGiftableCards]);

  const missions = [
    {
      id: 'enroll_check',
      title: 'Arrival at Southern Harbor',
      status: save.talkedToNpcs.includes('officer') || save.visitedMaps.includes('academy_plaza') ? 'Done' : 'Active',
      location: 'Southern Harbor Pier',
      npcId: 'jaden',
      desc: 'Greet the Arrival Officer on the pier and head north through the welcome gate to Central Campus Plaza.',
    },
    {
      id: 'meet_jaden',
      title: 'Meet Jaden Yuki',
      status: save.talkedToNpcs.includes('jaden') ? 'Done' : 'Active',
      location: 'Southern Harbor / Plaza',
      npcId: 'jaden',
      desc: 'Introduce yourself to the energetic fellow applicant Jaden Yuki before the entrance exam.',
    },
    {
      id: 'explore_island',
      title: 'Tour Duel Academy Island',
      status: save.visitedMaps.length >= 3 ? 'Done' : 'Active',
      location: 'Harbor, Plaza & Grand Hall',
      npcId: 'alexis',
      desc: `Explore all 3 connected campus zones (${save.visitedMaps.length}/3 visited).`,
    },
    {
      id: 'register_crowler',
      title: 'Report to Dr. Crowler',
      status: save.talkedToNpcs.includes('crowler') ? 'Done' : 'Active',
      location: 'Main Academy — Grand Hall',
      npcId: 'crowler',
      desc: 'Visit the Main Academy Grand Hall registration desk and speak with Dr. Vellian Crowler.',
    },
    {
      id: 'campus_social',
      title: 'Freshman Networking',
      status: save.talkedToNpcs.length >= 6 ? 'Done' : save.talkedToNpcs.length >= 4 ? 'Reward' : 'Active',
      location: 'Across Duel Academy',
      npcId: 'syrus',
      desc: `Meet 6 or more students and faculty members (${save.talkedToNpcs.length}/${NPCS.length} met) to unlock rare CAC cosmetics.`,
    },
    {
      id: 'rival_clash',
      title: 'Cross Paths with Zane & Chazz',
      status: save.talkedToNpcs.includes('zane') && save.talkedToNpcs.includes('chazz') ? 'Done' : 'Active',
      location: 'Central Campus Plaza',
      npcId: 'zane',
      desc: 'Speak with Obelisk Blue standouts Zane Truesdale and Chazz Princeton.',
    },
  ] as const;

  const dormLabel = {
    unassigned: 'Incoming Applicant',
    slifer: 'Slifer Red',
    ra: 'Ra Yellow',
    obelisk: 'Obelisk Blue',
  }[save.player.dorm];

  const navItems: Array<{ id: PdaTab; label: string; icon: typeof User }> = [
    { id: 'id', label: 'Student ID', icon: User },
    { id: 'missions', label: `Story & Quests (${completion.mainStoryPct}%)`, icon: ClipboardList },
    { id: 'exploration', label: `Relics & Secrets (${expSummary.secretsDiscovered}/${expSummary.totalSecrets})`, icon: Gem },
    { id: 'map', label: `Island Map (${completion.mapsVisited}/${completion.totalMaps})`, icon: Compass },
    { id: 'academy', label: 'Academy & Runs', icon: BookOpen },
    { id: 'underground', label: `Underground (T${ugTier.tier})`, icon: Skull },
    { id: 'social', label: 'Cast & Faculty', icon: Users },
    { id: 'jukebox', label: `Soundtrack (${SOUNDTRACK_CATALOG.length})`, icon: Music },
    { id: 'unlocks', label: `Unlocks (${unlockedCount})`, icon: Award },
    { id: 'options', label: 'Options', icon: Settings },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Student PDA Menu"
    >
      <div className="gba-frame w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
        {/* GX Blue-Steel Top PDA Header */}
        <div className="gba-steel-header flex items-center justify-between px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="gba-rivet" aria-hidden="true" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8] whitespace-nowrap">
              DUEL ACADEMY PDA
            </span>
            <span className="hidden sm:inline text-xs text-sky-100/90 truncate">
              · {formatGameClock(save.academic.minuteOfDay)} · {formatSeasonDate(save.academic)} ·{' '}
              {formatWeatherLabel(activeWeather)} · Story {completion.mainStoryPct}% · Total {completion.fullCompletionPct}%
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                audio.reward();
                onOpenDuelShowcase('vs');
              }}
              className="gba-btn gba-btn-cream hidden sm:flex items-center gap-1 px-2.5 py-1.5 font-pixel text-[10px] whitespace-nowrap"
            >
              <Swords className="w-3.5 h-3.5 text-[#c9232c]" />
              DUEL FX
            </button>
            <button
              onClick={() => {
                audio.cursor();
                onOpenSave();
              }}
              className="gba-btn gba-btn-gold flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px] whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              SAVE
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="p-1 text-white hover:text-[#fff0a8]"
              aria-label="Close PDA"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Layout */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Sidebar Navigation */}
          <aside className="md:w-52 bg-[#ebe4cb] border-b-2 md:border-b-0 md:border-r-2 border-[#142342] p-2.5 flex md:flex-col gap-1.5 overflow-x-auto shrink-0">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  audio.cursor();
                  setTab(id);
                }}
                className={`flex items-center gap-2 px-3 py-2 font-pixel text-[10px] whitespace-nowrap shrink-0 border-2 transition-colors ${
                  tab === id
                    ? 'bg-[#26568f] text-[#fff0a8] border-[#142342] shadow-[inset_0_-2px_0_#e8b931]'
                    : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd] hover:border-[#26568f]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}

            <div className="hidden md:block mt-auto pt-3 border-t-2 border-[#d8cfa8] space-y-1.5">
              <button
                onClick={() => {
                  audio.cursor();
                  onOpenMirror();
                }}
                className="gba-btn gba-btn-gold w-full text-left px-3 py-2 font-pixel text-[10px]"
              >
                EDIT APPEARANCE
              </button>
              {onOpenBoardEditor && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenBoardEditor();
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                >
                  <Palette className="w-3.5 h-3.5 text-[#0f766e]" /> DUEL BOARDS
                </button>
              )}
              {onOpenBoutique && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenBoutique();
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#7e22ce]" /> BOUTIQUE
                </button>
              )}
              {onOpenCardShop && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenCardShop();
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#b45309]" /> CARD SHOP
                </button>
              )}
              {onOpenStudyDesk && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenStudyDesk();
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#1d4ed8]" /> STUDY DESK
                </button>
              )}
              {onOpenDeckBuilder && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenDeckBuilder();
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px]"
                >
                  DECK MANAGER
                </button>
              )}
              {onOpenUnderground && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenUnderground('hub');
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5 text-[#581c87]"
                >
                  <Skull className="w-3.5 h-3.5 text-[#7e22ce]" /> UNDERGROUND
                </button>
              )}
              {onOpenTournamentCircuit && (
                <button
                  onClick={() => {
                    audio.confirm();
                    onOpenTournamentCircuit();
                  }}
                  className="gba-btn gba-btn-gold w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#142342]" /> TOURNAMENTS
                </button>
              )}
              {onOpenSpectatorMode && (
                <button
                  onClick={() => {
                    audio.cursor();
                    onOpenSpectatorMode();
                  }}
                  className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-[#26568f]" /> SPECTATE LIVE
                </button>
              )}
              <button
                onClick={() => {
                  audio.cursor();
                  onOpenDuelShowcase('cards');
                }}
                className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px]"
              >
                CARD VIEWER
              </button>
              <button
                onClick={() => {
                  audio.cursor();
                  onOpenLoad();
                }}
                className="gba-btn gba-btn-cream w-full text-left px-3 py-2 font-pixel text-[10px]"
              >
                LOAD SAVE
              </button>
              <button
                onClick={() => {
                  audio.cancel();
                  onReturnToTitle();
                }}
                className="gba-btn gba-btn-red w-full flex items-center gap-2 px-3 py-2 font-pixel text-[10px]"
              >
                <LogOut className="w-3.5 h-3.5" />
                TITLE SCREEN
              </button>
            </div>
          </aside>

          {/* Active Tab Content */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#f6f2e2]">
            {tab === 'id' && (
              <div className="space-y-5">
                <div className="gba-inset p-4 flex flex-col sm:flex-row items-center sm:items-start gap-5">
                  <div className="flex items-center gap-3">
                    <div
                      className="border-3 p-1"
                      style={{
                        background: titleLoadout.profileFrame.bgGradient,
                        borderColor: titleLoadout.profileFrame.borderColor,
                      }}
                    >
                      <PortraitCanvas appearance={save.player.appearance} size={104} />
                    </div>
                    <button
                      onClick={() => {
                        audio.cursor();
                        setIdPose(POSES[(POSES.indexOf(idPose) + 1) % POSES.length]);
                      }}
                      className="gba-tech-stage p-2 flex flex-col items-center cursor-pointer"
                      title="Click to cycle battle pose"
                    >
                      <DuelSpriteCanvas appearance={save.player.appearance} pose={idPose} scale={2} />
                      <span className="font-pixel text-[8px] text-[#fff0a8] uppercase mt-0.5">
                        {idPose}
                      </span>
                    </button>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="text-xs font-bold text-[#26568f]">
                      Duel Academy · {dormLabel} · {save.academic.studentIdCode}
                      {(save.story?.newGamePlusCount ?? 0) > 0 && ` · NG+${save.story?.newGamePlusCount}`}
                    </div>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
                      <h2 className="font-pixel text-2xl text-[#142342]">
                        {save.player.name}
                      </h2>
                      <span
                        className="px-2 py-0.5 border font-pixel text-[8.5px]"
                        style={{
                          background: titleLoadout.titleFx.bg,
                          borderColor: titleLoadout.titleFx.border,
                          color: titleLoadout.titleFx.text,
                        }}
                      >
                        {titleLoadout.titleFx.prefixIcon} {titleLoadout.titleName}
                      </span>
                    </div>
                    <p className="text-xs text-[#4b5a75] mt-1 font-medium">
                      {activeChapterDef.title} · GPA{' '}
                      <strong className="text-[#142342]">{save.academic.gpa.toFixed(2)}</strong> ·{' '}
                      {save.academic.academicRank} · Sleeve: <strong>{titleLoadout.cardSleeve.name}</strong>
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-1.5">
                      <button
                        onClick={() => {
                          audio.confirm();
                          setTitleVaultTab('catalog');
                          setTitleVaultOpen(true);
                        }}
                        className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8.5px] whitespace-nowrap"
                      >
                        TITLE VAULT ({earnedTitleCount}/{TITLE_CATALOG.length})
                      </button>
                      <button
                        onClick={() => {
                          audio.cursor();
                          setTitleVaultTab('loadout');
                          setTitleVaultOpen(true);
                        }}
                        className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[8.5px] whitespace-nowrap"
                      >
                        SLEEVE &amp; FRAME LOADOUT
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-1.5 md:hidden">
                      <button
                        onClick={onOpenMirror}
                        className="gba-btn gba-btn-gold px-2.5 py-1.5 font-pixel text-[9px]"
                      >
                        EDIT LOOK
                      </button>
                      {onOpenBoutique && (
                        <button
                          onClick={onOpenBoutique}
                          className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[9px]"
                        >
                          BOUTIQUE
                        </button>
                      )}
                      {onOpenCardShop && (
                        <button
                          onClick={onOpenCardShop}
                          className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[9px]"
                        >
                          CARD SHOP
                        </button>
                      )}
                      {onOpenBoardEditor && (
                        <button
                          onClick={onOpenBoardEditor}
                          className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[9px]"
                        >
                          BOARDS
                        </button>
                      )}
                      <button
                        onClick={() => onOpenDuelShowcase('vs')}
                        className="gba-btn gba-btn-steel px-2.5 py-1.5 font-pixel text-[9px]"
                      >
                        DUEL FX
                      </button>
                      {onOpenTournamentCircuit && (
                        <button
                          onClick={onOpenTournamentCircuit}
                          className="gba-btn gba-btn-gold px-2.5 py-1.5 font-pixel text-[9px]"
                        >
                          TOURNEYS
                        </button>
                      )}
                      {onOpenSpectatorMode && (
                        <button
                          onClick={onOpenSpectatorMode}
                          className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[9px]"
                        >
                          SPECTATE
                        </button>
                      )}
                      <button
                        onClick={onOpenLoad}
                        className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[9px]"
                      >
                        LOAD
                      </button>
                      <button
                        onClick={onReturnToTitle}
                        className="gba-btn gba-btn-red px-2.5 py-1.5 font-pixel text-[9px]"
                      >
                        TITLE
                      </button>
                    </div>
                  </div>
                </div>

                {/* Key Numeric Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    ['Reputation', String(save.player.reputation), 'text-[#26568f]'],
                    ['Duel Points', `${save.player.dp} DP`, 'text-[#a67a12]'],
                    ['Story · 100%', `${completion.mainStoryPct}% · ${completion.fullCompletionPct}%`, 'text-[#142342]'],
                    ['Play Time', formatPlayTime(save.playTimeSeconds), 'text-[#15803d]'],
                  ].map(([k, v, col]) => (
                    <div key={k} className="gba-inset p-3">
                      <div className="text-[11px] font-bold text-[#4b5a75]">{k}</div>
                      <div className={`font-mono-num text-base sm:text-lg font-bold mt-0.5 ${col}`}>{v}</div>
                    </div>
                  ))}
                </div>

                {/* Current Campaign Objective & Timetable */}
                <div className="gba-inset p-4 space-y-2">
                  <div className="font-pixel text-[11px] text-[#c9232c]">
                    CURRENT OBJECTIVE · CHAPTER {currentChapterNum}/6
                  </div>
                  <p className="text-sm text-[#182238] font-medium leading-relaxed">
                    {save.story?.epilogueCleared
                      ? 'Island Campaign Complete! Continue exploring secrets, arena tournaments, classes, or start New Game+ anytime.'
                      : save.story?.objectiveText || activeChapterDef.objective}
                  </p>
                  <div className="pt-2 border-t border-[#d8cfa8] text-xs text-[#4b5a75] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Now ({save.academic.period}): <strong className="text-[#142342]">{scheduledSlot.title}</strong> ({scheduledSlot.location})
                    </span>
                    {onOpenFastTravel && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenFastTravel();
                        }}
                        className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <Navigation className="w-3 h-3" /> FAST TRAVEL
                      </button>
                    )}
                  </div>
                </div>

                {/* Campus Reputation, Signature Closer & Sleeve Provenance */}
                {(() => {
                  const finisherEntries = Object.entries(save.finisherCounts ?? {}).sort((a, b) => b[1] - a[1]);
                  const topFinisher = finisherEntries[0];
                  const lossRumor = typeof save.flags?.last_loss_rumor === 'string' ? save.flags.last_loss_rumor : null;
                  return (
                    <div className="gba-inset p-4 space-y-2">
                      <div className="font-pixel text-[10px] text-[#1b3b66]">
                        CAMPUS DUELIST PROFILE &amp; BONDS
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="border border-[#d8cfa8] bg-[#fffdf4] p-2.5">
                          <div className="text-[10px] font-bold text-[#4b5a75] uppercase">
                            Signature Campus Closer
                          </div>
                          <div className="font-bold text-[#142342] mt-0.5">
                            {topFinisher
                              ? `${topFinisher[0]} (${topFinisher[1]} finish${topFinisher[1] === 1 ? '' : 'es'})`
                              : 'No signature finisher recorded yet'}
                          </div>
                          {topFinisher && topFinisher[1] >= 2 && (
                            <div className="text-[10px] text-[#a67a12] font-bold mt-0.5">
                              Campus Nickname: &ldquo;{topFinisher[0]} Closer&rdquo;
                            </div>
                          )}
                        </div>

                        <div className="border border-[#d8cfa8] bg-[#fffdf4] p-2.5">
                          <div className="text-[10px] font-bold text-[#4b5a75] uppercase">
                            Loaned &amp; Heirloom Cards
                          </div>
                          {save.lentCardToNpc ? (
                            <div className="text-[11px] font-bold text-[#26568f] mt-0.5">
                              Lent {save.lentCardToNpc.cardName} to {NPCS.find((n) => n.id === save.lentCardToNpc?.npcId)?.name ?? save.lentCardToNpc.npcId}
                            </div>
                          ) : (
                            <div className="text-[11px] text-[#4b5a75] mt-0.5">
                              No spare cards loaned out yet.
                            </div>
                          )}
                          {save.starterHeirloom && (
                            <div className="text-[10px] text-[#5b667d] mt-0.5 truncate">
                              Sleeve Tell: {save.starterHeirloom.sleeveNote}
                            </div>
                          )}
                        </div>
                      </div>
                      {lossRumor && (
                        <div className="border border-[#fca5a5] bg-[#fef2f2] px-2.5 py-1.5 text-[11px] text-[#991b1b] font-medium">
                          Campus Rumor Mill: {lossRumor}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Active School Event & Unified Career Mastery */}
                {activeEvent && (
                  <div className="border-2 border-[#b45309] bg-[#fffbeb] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-pixel text-[9px] text-[#b45309]">
                        TODAY&apos;S ACADEMY EVENT · {activeEvent.title.toUpperCase()}
                      </span>
                      <div className="text-[11px] text-[#451a03] mt-0.5">{activeEvent.description}</div>
                    </div>
                    <span className="font-bold text-[#92400e] text-[11px] shrink-0">
                      {activeEvent.dpMultiplierNote}
                    </span>
                  </div>
                )}

                <div className="gba-inset p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-pixel text-[10px] text-[#1b3b66]">
                        UNIFIED DUELIST MASTERY · {unifiedProgression.careerRankTitle.toUpperCase()}
                      </div>
                      <div className="text-[11px] text-[#4b5a75]">
                        Overall RPG Career Rating across Academics, Circuit, Bonds, Relics &amp; Collection
                      </div>
                    </div>
                    <span className="font-mono-num font-bold text-sm text-[#15803d]">
                      {unifiedProgression.overallPct}% Mastery
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {unifiedProgression.categories.map((cat) => (
                      <div key={cat.id} className="border border-[#d8cfa8] bg-[#fffdf4] p-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#142342]">
                          <span>{cat.label}</span>
                          <span className="font-mono-num text-[#26568f]">{cat.scoreLabel}</span>
                        </div>
                        <div className="h-1.5 bg-[#e5dec3] border border-[#96a4bd] mt-1">
                          <div className="h-full bg-[#26568f]" style={{ width: `${cat.pct}%` }} />
                        </div>
                        <div className="text-[10px] text-[#5b667d] mt-0.5 truncate">{cat.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'map' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-pixel text-sm text-[#1b3b66]">{currentMap.name}</h3>
                    <p className="text-xs text-[#4b5a75] mt-0.5">
                      {currentMap.subtitle} · Tile ({save.position.x}, {save.position.y})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {onOpenFastTravel && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenFastTravel();
                        }}
                        className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <Navigation className="w-3 h-3" /> FAST TRAVEL
                      </button>
                    )}
                    <div className="text-[11px] font-bold text-[#334155] flex items-center gap-3">
                      <span>Gold = You</span>
                      <span>Cyan = Warp</span>
                      <span>White = NPC</span>
                    </div>
                  </div>
                </div>

                {/* Interactive Duel Academy Island Overview Pin Map (1:1 GX Aerial Layout) */}
                {(() => {
                  const visitedSet = new Set<MapId>(save.visitedMaps);
                  const pins: Array<{ mapId: MapId; x: number; y: number; short: string; color: string }> = [
                    { mapId: 'domino_city', x: 14, y: 142, short: 'Domino', color: '#38bdf8' },
                    { mapId: 'academy_harbor', x: 26, y: 108, short: 'Harbor', color: '#38bdf8' },
                    { mapId: 'harbor_bridge', x: 54, y: 106, short: 'Bridge', color: '#bae6fd' },
                    { mapId: 'slifer_district', x: 76, y: 74, short: 'Slifer', color: '#dc2626' },
                    { mapId: 'ra_district', x: 96, y: 98, short: 'Ra Yellow', color: '#eab308' },
                    { mapId: 'academy_plaza', x: 148, y: 74, short: 'Academy', color: '#facc15' },
                    { mapId: 'volcano_ridge', x: 186, y: 26, short: 'Volcano', color: '#ea580c' },
                    { mapId: 'forest_lake', x: 196, y: 66, short: 'Forest', color: '#22c55e' },
                    { mapId: 'camula_castle', x: 224, y: 54, short: 'Castle', color: '#7e22ce' },
                    { mapId: 'abandoned_grounds', x: 248, y: 82, short: 'Old Dorm', color: '#991b1b' },
                    { mapId: 'spirit_cavern', x: 242, y: 62, short: 'Cavern', color: '#a855f7' },
                    { mapId: 'obelisk_district', x: 156, y: 118, short: 'Obelisk', color: '#2563eb' },
                    { mapId: 'beach_cove', x: 218, y: 120, short: 'Beach', color: '#fcd34d' },
                    { mapId: 'infirmary_cape', x: 294, y: 92, short: 'Infirmary', color: '#e0f2fe' },
                  ];
                  const selectedMap = getMap(selectedPinMapId);
                  const selectedVisited = visitedSet.has(selectedPinMapId);
                  const isAtSelected = save.position.mapId === selectedPinMapId;

                  return (
                    <div className="gba-inset p-2.5 space-y-2 bg-[#efe9d4]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-pixel text-[10px] text-[#1b3b66]">
                          DUEL ACADEMY ISLAND CHART — 1:1 GX GEOGRAPHY (CLICK PIN TO INSPECT / WARP)
                        </span>
                        <span className="text-[10px] font-bold text-[#4b5a75]">
                          {save.visitedMaps.length}/{ALL_EXPLORABLE_MAPS.length} Zones Charted
                        </span>
                      </div>
                      <div className="gba-tech-stage p-2">
                        <svg viewBox="0 0 320 156" className="w-full h-auto pixelated">
                          {/* Pacific Ocean */}
                          <rect x="0" y="0" width="320" height="156" fill="#0d4a8a" />
                          <rect x="0" y="134" width="320" height="22" fill="#0b3b70" />

                          {/* Domino Express Ferry Link */}
                          <line x1="14" y1="142" x2="26" y2="118" stroke="#93c5fd" strokeWidth="1.5" strokeDasharray="3 2" />

                          {/* Offshore Academy Harbor Island (Twin Helipads & Ferry Pier) */}
                          <rect x="10" y="96" width="32" height="20" rx="3" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
                          <circle cx="20" cy="105" r="4" fill="#94a3b8" stroke="#1e293b" strokeWidth="1" />
                          <circle cx="31" cy="105" r="4" fill="#94a3b8" stroke="#1e293b" strokeWidth="1" />
                          <rect x="22" y="116" width="6" height="10" fill="#9c663b" />

                          {/* Suspension Bridge Span */}
                          <line x1="42" y1="106" x2="72" y2="106" stroke="#cbd5e1" strokeWidth="3" />
                          <line x1="46" y1="101" x2="68" y2="101" stroke="#64748b" strokeWidth="1" />

                          {/* Main Duel Academy Island Silhouette */}
                          <polygon
                            points="64,120 66,68 128,42 182,16 244,44 306,86 286,104 236,124 202,130 168,128 156,118 140,128 104,132"
                            fill="#357a38"
                            stroke="#1f4d24"
                            strokeWidth="3"
                          />

                          {/* South Obelisk Lagoon & Twin Waterfalls */}
                          <ellipse cx="156" cy="124" rx="18" ry="8" fill="#1d74b8" />
                          <rect x="142" y="128" width="4" height="12" fill="#7dd3fc" opacity="0.85" />
                          <rect x="166" y="128" width="4" height="12" fill="#7dd3fc" opacity="0.85" />

                          {/* South-East White Sand Crescent Beach Cove */}
                          <path d="M 196,126 Q 218,116 242,122 L 236,130 Q 216,126 196,132 Z" fill="#fef3c7" />

                          {/* Mt. Duel Volcano Caldera & Smoke Plume */}
                          <polygon points="154,50 186,12 222,48" fill="#8b3a1a" stroke="#431407" strokeWidth="2" />
                          <ellipse cx="186" cy="22" rx="10" ry="4" fill="#ea580c" opacity="0.7" />
                          <circle cx="186" cy="10" r="5" fill="#cbd5e1" opacity="0.55" />

                          {/* Main Academy Citadel & Twin Golden Spires */}
                          <rect x="134" y="60" width="28" height="18" fill="#e8b931" stroke="#142342" strokeWidth="2" />
                          <rect x="142" y="52" width="12" height="10" fill="#e0f2fe" stroke="#142342" strokeWidth="1.5" />

                          {/* Far East Flying-Saucer Infirmary Silhouette */}
                          <line x1="294" y1="92" x2="294" y2="104" stroke="#94a3b8" strokeWidth="2" />
                          <ellipse cx="294" cy="90" rx="11" ry="4.5" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.5" />

                          {/* Road Network */}
                          <polyline
                            points="26,108 54,106 96,98 76,74 148,74 156,118 218,120 294,92 248,82 224,54 196,66 148,74"
                            fill="none"
                            stroke="#ebd396"
                            strokeWidth="2"
                            opacity="0.72"
                          />

                          {/* Interactive Landmark Pins */}
                          {pins.map((pin) => {
                            const isCur = save.position.mapId === pin.mapId;
                            const isVis = visitedSet.has(pin.mapId);
                            const isSel = selectedPinMapId === pin.mapId;
                            return (
                              <g
                                key={pin.mapId}
                                onClick={() => {
                                  audio.cursor();
                                  setSelectedPinMapId(pin.mapId);
                                }}
                                className="cursor-pointer"
                              >
                                {(isCur || isSel) && (
                                  <rect
                                    x={pin.x - 6}
                                    y={pin.y - 6}
                                    width="12"
                                    height="12"
                                    fill="none"
                                    stroke={isCur ? '#fde047' : '#ffffff'}
                                    strokeWidth="1.5"
                                  />
                                )}
                                <circle
                                  cx={pin.x}
                                  cy={pin.y}
                                  r="4.5"
                                  fill={isVis ? pin.color : '#475569'}
                                  stroke="#070c17"
                                  strokeWidth="1.5"
                                />
                                {isCur && (
                                  <polygon
                                    points={`${pin.x},${pin.y - 13} ${pin.x - 3.5},${pin.y - 8} ${pin.x + 3.5},${pin.y - 8}`}
                                    fill="#fde047"
                                    stroke="#070c17"
                                    strokeWidth="1"
                                  />
                                )}
                                <text
                                  x={pin.x}
                                  y={pin.y + 11}
                                  textAnchor="middle"
                                  fontSize="5.5"
                                  fontFamily="Silkscreen, monospace"
                                  fill={isVis ? '#fff0a8' : '#94a3b8'}
                                >
                                  {pin.short}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-pixel text-[10px] text-[#142342]">
                            {selectedMap.name}
                          </span>
                          <span className="text-[11px] text-[#4b5a75] ml-2">
                            {selectedVisited ? selectedMap.subtitle : 'Visit on foot once to chart this district'}
                          </span>
                        </div>
                        {onWarpToMap && selectedVisited && !isAtSelected && (
                          <button
                            onClick={() => {
                              audio.confirm();
                              onWarpToMap(selectedPinMapId);
                            }}
                            className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px]"
                          >
                            WARP HERE ▶
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="gba-tech-stage p-3 flex justify-center overflow-auto">
                  <svg
                    viewBox={`0 0 ${currentMap.width} ${currentMap.height}`}
                    className="w-full max-w-lg h-auto pixelated"
                  >
                    {currentMap.tiles.map((row, y) =>
                      row.map((t, x) => {
                        const fill = t === 'waterfall_cliff'
                          ? '#7dd3fc'
                          : t === 'cliff_ledge'
                            ? '#78350f'
                            : t === 'beach_boardwalk'
                              ? '#b45309'
                              : t === 'bridge_cable'
                                ? '#94a3b8'
                                : t === 'helipad_tile'
                                  ? '#cbd5e1'
                                  : t.startsWith('water')
                                    ? '#1e699c'
                                    : t.startsWith('sand')
                                      ? '#ebd396'
                                      : t.startsWith('grass')
                                        ? '#4f9442'
                                        : t.startsWith('carpet_red')
                                          ? '#b8252f'
                                          : t.startsWith('carpet_yellow')
                                            ? '#d49a1e'
                                            : t.startsWith('carpet_blue')
                                              ? '#234fa3'
                                              : t.startsWith('carpet_gold')
                                                ? '#a62639'
                                                : t.startsWith('pier')
                                                  ? '#9c663b'
                                                  : t.startsWith('arena')
                                                    ? '#2c3d59'
                                                    : t.startsWith('volcano')
                                                      ? '#7c2d12'
                                                      : t.startsWith('cavern')
                                                        ? '#4c1d95'
                                                        : t.startsWith('wall') || t === 'cliff_wall'
                                                          ? '#334155'
                                                          : '#cbd5e1';
                        return <rect key={`${x}_${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
                      })
                    )}
                    {currentMap.structures.map((s) => (
                      <rect
                        key={s.id}
                        x={s.x}
                        y={s.y}
                        width={s.w}
                        height={s.h}
                        fill={
                          s.kind.includes('slifer')
                            ? '#dc2626'
                            : s.kind.includes('ra_')
                              ? '#eab308'
                              : s.kind.includes('obelisk') || s.kind === 'main_academy'
                                ? '#2563eb'
                                : s.kind === 'card_shop' || s.kind === 'boutique_shop'
                                  ? '#b45309'
                                  : '#64748b'
                        }
                        opacity={0.92}
                      />
                    ))}
                    {currentMap.warps.map((w) => (
                      <rect key={w.id} x={w.x} y={w.y} width={1} height={1} fill="#38bdf8" />
                    ))}
                    {mapNpcs.map((n) => (
                      <rect key={n.id} x={n.x} y={n.y} width={1} height={1} fill="#ffffff" />
                    ))}
                    <rect
                      x={save.position.x - 0.25}
                      y={save.position.y - 0.25}
                      width={1.5}
                      height={1.5}
                      fill="#facc15"
                      stroke="#000"
                      strokeWidth={0.25}
                    />
                  </svg>
                </div>

                {/* 5-Day Island Weather Forecast */}
                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                      <CloudSun className="w-3.5 h-3.5 text-[#26568f]" /> 5-DAY ISLAND WEATHER FORECAST
                    </span>
                    <span className="text-[10px] font-bold text-[#4b5a75]">
                      {save.academic.season ?? 'Spring'} · Day {save.academic.day}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {weatherForecast.map((fc) => (
                      <div
                        key={fc.dayNumber}
                        className={`p-2 border-2 ${
                          fc.dayOffset === 0
                            ? 'bg-[#26568f] text-white border-[#142342]'
                            : 'bg-[#fffdf4] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        <div className="font-pixel text-[9px] uppercase">
                          {fc.dayOffset === 0 ? 'TODAY' : `DAY ${fc.dayNumber}`}
                        </div>
                        <div
                          className={`text-xs font-bold mt-0.5 ${
                            fc.dayOffset === 0 ? 'text-[#fff0a8]' : 'text-[#1b3b66]'
                          }`}
                        >
                          {fc.label}
                        </div>
                        <div
                          className={`text-[10px] leading-snug mt-1 ${
                            fc.dayOffset === 0 ? 'text-sky-100' : 'text-[#4b5a75]'
                          }`}
                        >
                          {fc.advisory}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {ALL_EXPLORABLE_MAPS.map((mapId) => {
                    const m = MAPS[mapId];
                    const visited = save.visitedMaps.includes(m.id);
                    const here = save.position.mapId === m.id;
                    return (
                      <div
                        key={m.id}
                        className={`p-2.5 border-2 ${
                          here
                            ? 'bg-[#26568f] text-white border-[#142342]'
                            : 'gba-inset text-[#142342]'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{m.name}</div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            here ? 'text-[#fff0a8]' : 'text-[#5b667d]'
                          }`}
                        >
                          {here ? 'Current Location' : visited ? 'Discovered' : 'Unvisited'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Secret Locations Registry (only revealed by name once visited!) */}
                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-[10px] text-[#7e22ce]">
                      SECRET SANCTUARIES &amp; DUNGEONS
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#1b3b66]">
                      {expSummary.secretsDiscovered} / {expSummary.totalSecrets} Found
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SECRET_LOCATIONS.map((sec) => {
                      const found =
                        expState.discoveredLocations.includes(sec.mapId) ||
                        save.visitedMaps.includes(sec.mapId);
                      const here = save.position.mapId === sec.mapId;
                      return (
                        <div
                          key={sec.mapId}
                          className={`p-2 border-2 ${
                            here
                              ? 'bg-[#4c1d95] text-white border-[#142342]'
                              : found
                                ? 'bg-[#dcfce7] border-[#15803d] text-[#142342]'
                                : 'bg-[#ece6cf] border-[#96a4bd] text-[#4b5a75]'
                          }`}
                        >
                          <div className="text-xs font-bold truncate">
                            {found ? sec.name : `Uncharted ${sec.category}`}
                          </div>
                          <div className={`text-[10px] mt-0.5 ${here ? 'text-[#fde68a]' : 'opacity-80'}`}>
                            {here ? 'Current Zone' : found ? sec.category : 'Undiscovered Secret'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {tab === 'social' && (() => {
              const focusNpc = NPCS.find((n) => n.id === focusedNpcId) ?? NPCS.find((n) => n.id === 'jaden') ?? NPCS[0];
              const focusProfile = NPC_SOCIAL_BY_ID[focusNpc.id];
              const focusBond = getNpcBond(save, focusNpc.id);
              const focusTier = getNpcAffinityTier(focusBond);
              const focusMilestones = getSocialMilestoneSummary(focusBond);
              const focusRec = save.npcDuels?.[focusNpc.id];
              const focusMet = save.talkedToNpcs.includes(focusNpc.id);
              const isTagPartner = save.activeTagPartnerId === focusNpc.id;
              const partnerProfile = save.activeTagPartnerId ? NPC_SOCIAL_BY_ID[save.activeTagPartnerId] : null;

              const runSocialResult = (res: { next: SaveData; ok: boolean; message: string; reaction?: string }) => {
                if (res.ok && onUpdateSave) {
                  audio.confirm();
                  onUpdateSave(res.next);
                } else {
                  audio.bump();
                }
                setActionToast(res.reaction ? `${res.message} — ${res.reaction}` : res.message);
              };

              return (
                <div className="space-y-4">
                  {actionToast && (
                    <div className="border-2 border-[#142342] bg-[#fef9c3] px-3 py-2 text-xs font-bold text-[#142342] flex items-center justify-between gap-2">
                      <span>{actionToast}</span>
                      <button
                        onClick={() => setActionToast(null)}
                        className="text-[10px] font-pixel text-[#92400e]"
                      >
                        OK
                      </button>
                    </div>
                  )}

                  {/* Active Tag Partner & Faculty Overview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="gba-inset p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-pixel text-[9px] text-[#26568f]">ACTIVE TAG PARTNER</div>
                        <div className="text-xs font-bold text-[#142342] mt-0.5">
                          {partnerProfile ? `${partnerProfile.name} (${partnerProfile.dormLabel})` : 'None Selected'}
                        </div>
                        <div className="text-[10px] text-[#4b5a75]">
                          Reach 55 Friendship with any cast member to unlock Tag Partner status.
                        </div>
                      </div>
                      {partnerProfile && onUpdateSave && (
                        <button
                          onClick={() => {
                            audio.cursor();
                            onUpdateSave({ ...save, activeTagPartnerId: undefined });
                            setActionToast('Cleared active Tag Partner.');
                          }}
                          className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] shrink-0"
                        >
                          CLEAR
                        </button>
                      )}
                    </div>

                    <div className="gba-inset p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-pixel text-[9px] text-[#92400e]">DR. CROWLER IMPRESSION</div>
                        <div className="text-xs font-bold text-[#142342] mt-0.5">
                          {save.professorImpressions.crowler ?? 40} / 100 · {save.academic.onTimeClasses ?? 0} On-Time
                        </div>
                        <div className="text-[10px] text-[#4b5a75]">
                          Punctuality, exam mastery &amp; espresso gifts boost standing.
                        </div>
                      </div>
                      <div className="w-20 h-2.5 bg-[#d8cfa8] border border-[#142342] shrink-0">
                        <div
                          className="h-full bg-[#e8b931]"
                          style={{ width: `${Math.min(100, save.professorImpressions.crowler ?? 40)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Campus Gift Shop Strip */}
                  <div className="gba-inset p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-[#c9232c]" /> CAMPUS GIFT STAND &amp; SATCHEL ({save.player.dp} DP)
                      </span>
                      <span className="text-[10px] text-[#4b5a75]">
                        Match an NPC&apos;s favorite gift for 1.8x Friendship points
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {GIFT_CATALOG.map((g) => {
                        const owned = save.giftInventory?.[g.id] ?? 0;
                        return (
                          <div
                            key={g.id}
                            className="border border-[#96a4bd] bg-[#fffdf4] p-2 flex items-center justify-between gap-1.5"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-[#142342] truncate">{g.name}</div>
                              <div className="text-[10px] text-[#4b5a75] font-mono-num">
                                Bag: <strong>{owned}</strong> · {g.costDp} DP
                              </div>
                            </div>
                            {onUpdateSave && (
                              <button
                                onClick={() => runSocialResult(buyGiftItem(save, g.id))}
                                className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] shrink-0"
                              >
                                BUY
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tag Force Cast Selector + Focused Bond Profile */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className="lg:col-span-5 space-y-1.5 max-h-96 overflow-y-auto pr-1">
                      {NPCS.filter((n) => n.id !== 'officer').map((npc) => {
                        const met = save.talkedToNpcs.includes(npc.id);
                        const bond = getNpcBond(save, npc.id);
                        const tier = getNpcAffinityTier(bond);
                        const isSel = focusNpc.id === npc.id;
                        return (
                          <button
                            key={npc.id}
                            onClick={() => {
                              audio.cursor();
                              setFocusedNpcId(npc.id);
                            }}
                            className={`w-full p-2 border-2 flex items-center gap-2.5 text-left transition-colors ${
                              isSel
                                ? 'bg-[#26568f] text-white border-[#142342]'
                                : 'gba-inset text-[#142342] hover:border-[#26568f]'
                            }`}
                          >
                            <div className="w-10 h-10 shrink-0 border-2 border-[#142342] bg-[#0e1e38] overflow-hidden">
                              <PortraitCanvas appearance={npc.appearance} size={40} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">
                                {met ? npc.name : '???'}{' '}
                                {save.activeTagPartnerId === npc.id ? '★' : ''}
                              </div>
                              <div className={`text-[10px] truncate ${isSel ? 'text-[#fff0a8]' : 'text-[#5b667d]'}`}>
                                {met ? `${tier} · Bond ${bond.friendship}/100` : `Found near ${getMap(npc.mapId).name}`}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="lg:col-span-7 gba-inset p-3.5 space-y-3 bg-[#fffdf4]">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 border-2 border-[#142342] bg-[#0e1e38] shrink-0">
                            <PortraitCanvas appearance={focusNpc.appearance} size={56} />
                          </div>
                          <div>
                            <div className="font-pixel text-[9px] text-[#26568f]">
                              {focusTier.toUpperCase()} · {focusProfile?.dormLabel ?? 'Academy'}
                            </div>
                            <div className="font-pixel text-sm text-[#142342] mt-0.5">
                              {focusMet ? focusNpc.name : 'Unknown Duelist'}
                            </div>
                            <div className="text-[11px] text-[#4b5a75]">
                              {focusProfile?.title ?? focusNpc.title}
                              {focusRec ? ` · Duel Record ${focusRec.wins}W-${focusRec.losses}L` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {['jaden', 'zane', 'chazz', 'alexis', 'kaito'].includes(focusNpc.id) && (
                            <button
                              onClick={() => {
                                audio.reward();
                                onOpenDuelShowcase('vs', focusNpc.id);
                              }}
                              className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px]"
                            >
                              VS INTRO
                            </button>
                          )}
                          {onUpdateSave && (focusBond.tagPartnerUnlocked || focusBond.friendship >= 55) && (
                            <button
                              onClick={() => {
                                audio.confirm();
                                onUpdateSave({
                                  ...save,
                                  activeTagPartnerId: isTagPartner ? undefined : focusNpc.id,
                                });
                                setActionToast(
                                  isTagPartner
                                    ? `Removed ${focusNpc.name} as active Tag Partner.`
                                    : `${focusNpc.name} set as your Active Tag Partner!`
                                );
                              }}
                              className={`gba-btn px-2.5 py-1 font-pixel text-[8px] ${
                                isTagPartner ? 'gba-btn-gold' : 'gba-btn-blue'
                              }`}
                            >
                              {isTagPartner ? 'TAG PARTNER ★' : 'SET TAG PARTNER'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Friendship & Rivalry Meters */}
                      <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                        <div>
                          <div className="flex justify-between font-bold text-[#15803d]">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3 h-3" /> Friendship
                            </span>
                            <span className="font-mono-num">{focusBond.friendship}/100</span>
                          </div>
                          <div className="h-2 bg-[#e2e8f0] border border-[#142342] mt-0.5">
                            <div className="h-full bg-[#16a34a]" style={{ width: `${focusBond.friendship}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-bold text-[#c9232c]">
                            <span className="flex items-center gap-1">
                              <Swords className="w-3 h-3" /> Rivalry
                            </span>
                            <span className="font-mono-num">{focusBond.rivalry}/100</span>
                          </div>
                          <div className="h-2 bg-[#e2e8f0] border border-[#142342] mt-0.5">
                            <div className="h-full bg-[#dc2626]" style={{ width: `${focusBond.rivalry}%` }} />
                          </div>
                        </div>
                      </div>

                      {focusProfile && (
                        <div className="border border-[#d8cfa8] bg-[#f6f2e2] p-2.5 text-[11px] space-y-1">
                          <div>
                            <strong>Favorite Gifts:</strong>{' '}
                            {focusProfile.favoriteGifts
                              .map((gid) => GIFT_CATALOG.find((g) => g.id === gid)?.name ?? gid)
                              .join(', ')}
                          </div>
                          <div>
                            <strong>Card Preferences:</strong> {focusProfile.likedCardKeywords.slice(0, 3).join(', ')}
                          </div>
                          {focusBond.friendship >= 20 && (
                            <div className="text-[#1b3b66] pt-0.5">
                              <strong>Duel Tip:</strong> {focusProfile.deckTip}
                            </div>
                          )}
                        </div>
                      )}

                      {onUpdateSave && (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={() => runSocialResult(hangOutWithNpc(save, focusNpc.id))}
                              className="gba-btn gba-btn-gold px-2.5 py-1.5 font-pixel text-[8px]"
                            >
                              {focusBond.lastHangoutDay === save.academic.day
                                ? 'HUNG OUT TODAY ✓'
                                : 'HANG OUT (+BOND & 60 DP)'}
                            </button>
                            {GIFT_CATALOG.filter((g) => (save.giftInventory?.[g.id] ?? 0) > 0).map((g) => (
                              <button
                                key={g.id}
                                onClick={() => runSocialResult(giveGiftToNpc(save, focusNpc.id, g.id))}
                                className="gba-btn gba-btn-cream px-2 py-1 text-[10px] font-bold"
                              >
                                Gift {g.name} ({save.giftInventory?.[g.id] ?? 0})
                              </button>
                            ))}
                          </div>

                          {/* Spare Card Gifting */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#e5dec3]">
                            <select
                              value={selectedGiftCardCode}
                              onChange={(e) => setSelectedGiftCardCode(e.target.value)}
                              className="flex-1 min-w-0 border border-[#96a4bd] bg-white px-2 py-1 text-[11px] text-[#142342]"
                            >
                              {spareGiftableCards.length === 0 ? (
                                <option value="">No spare copies outside Active Deck to gift</option>
                              ) : (
                                spareGiftableCards.map((item) => (
                                  <option key={item.code} value={item.code}>
                                    {item.card.name} ({item.spareCount} spare · {item.card.attribute ?? item.card.category})
                                  </option>
                                ))
                              )}
                            </select>
                            <button
                              disabled={!selectedGiftCardCode || spareGiftableCards.length === 0}
                              onClick={() => {
                                if (!selectedGiftCardCode) return;
                                runSocialResult(giveCardGiftToNpc(save, focusNpc.id, selectedGiftCardCode));
                              }}
                              className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px] disabled:opacity-45"
                            >
                              GIFT CARD COPY
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Bond Milestones */}
                      <div className="space-y-1 pt-1 border-t border-[#e5dec3]">
                        <div className="font-pixel text-[9px] text-[#1b3b66]">BOND MILESTONE REWARDS</div>
                        {focusMilestones.map((ms) => (
                          <div
                            key={ms.id}
                            className={`px-2 py-1.5 border text-[10px] flex items-center justify-between gap-2 ${
                              ms.claimed
                                ? 'bg-[#dcfce7] border-[#16a34a]'
                                : ms.reached
                                  ? 'bg-[#fef9c3] border-[#ca8a04]'
                                  : 'bg-white border-[#cbd5e1] opacity-80'
                            }`}
                          >
                            <span>
                              <strong>Lv.{ms.threshold}:</strong> {ms.label}
                              {ms.id === 'tier_55' && focusProfile
                                ? ` (${focusProfile.milestoneRewardLabel})`
                                : ''}
                            </span>
                            {ms.claimed ? (
                              <span className="font-pixel text-[8px] text-[#15803d]">CLAIMED</span>
                            ) : ms.reached && onUpdateSave ? (
                              <button
                                onClick={() => runSocialResult(claimBondMilestone(save, focusNpc.id, ms.id))}
                                className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px]"
                              >
                                CLAIM
                              </button>
                            ) : (
                              <span className="font-mono-num text-[#64748b]">{focusBond.friendship}/{ms.threshold}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {tab === 'unlocks' && (
              <div className="space-y-3">
                <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-xs text-[#1b3b66]">
                      278-TITLE VAULT &amp; PRESTIGE REWARD LOADOUT ({earnedTitleCount}/{TITLE_CATALOG.length})
                    </div>
                    <div className="text-xs text-[#4b5a75] mt-0.5">
                      Equipped: <strong>{titleLoadout.titleName}</strong> · Sleeve:{' '}
                      <strong>{titleLoadout.cardSleeve.name}</strong> · Frame:{' '}
                      <strong>{titleLoadout.profileFrame.name}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => {
                        audio.confirm();
                        setTitleVaultTab('catalog');
                        setTitleVaultOpen(true);
                      }}
                      className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] whitespace-nowrap"
                    >
                      OPEN TITLE VAULT
                    </button>
                    <button
                      onClick={() => {
                        audio.cursor();
                        setTitleVaultTab('loadout');
                        setTitleVaultOpen(true);
                      }}
                      className="gba-btn gba-btn-blue px-3 py-1.5 font-pixel text-[9px] whitespace-nowrap"
                    >
                      CUSTOMIZE LOADOUT
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-pixel text-xs text-[#1b3b66]">
                      RARE COSMETIC UNLOCKS ({unlockedCount} / {COSMETIC_UNLOCKS.length})
                    </h3>
                    <p className="text-xs text-[#4b5a75] mt-0.5">
                      Equip unlocked items anytime via <strong>Edit Appearance</strong>.
                    </p>
                  </div>
                  <button
                    onClick={onOpenMirror}
                    className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[10px]"
                  >
                    OPEN MIRROR
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COSMETIC_UNLOCKS.map((u) => {
                    const ok = isCosmeticUnlocked(u.id, save);
                    return (
                      <div
                        key={u.id}
                        className={`p-3 border-2 flex items-start justify-between gap-2 ${
                          ok
                            ? 'bg-[#dcfce7] border-[#15803d]'
                            : 'gba-inset opacity-85'
                        }`}
                      >
                        <div>
                          <div className="text-[10px] font-bold text-[#26568f] uppercase">
                            {u.category}
                          </div>
                          <div className="text-xs font-bold text-[#142342] mt-0.5">
                            {u.label}
                          </div>
                          <div className="text-[11px] text-[#4b5a75] mt-0.5">
                            {ok ? 'Unlocked!' : u.requirementText}
                          </div>
                        </div>
                        {ok ? (
                          <Check className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                        ) : (
                          <Lock className="w-4 h-4 text-[#64748b] shrink-0 mt-0.5" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'options' && (
              <div className="space-y-4 max-w-lg">
                <div className="border-2 border-[#142342] bg-[#1b3b66] text-white p-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-pixel text-[10px] text-[#fff0a8]">
                      FRANCHISE SOUNDTRACK STUDIO
                    </div>
                    <div className="text-[11px] text-sky-100 mt-0.5">
                      Configure presets, custom playlists, shuffle &amp; all 9 series
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      audio.confirm();
                      setSoundtrackStudioOpen(true);
                    }}
                    className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] shrink-0"
                  >
                    OPEN STUDIO
                  </button>
                </div>

                <div className="gba-inset p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[#142342]">Background Music</div>
                    <div className="text-[11px] text-[#5b667d]">16-bit synthesized island melodies</div>
                  </div>
                  <button
                    onClick={() => onUpdateSettings({ bgmEnabled: !save.settings.bgmEnabled })}
                    className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                      save.settings.bgmEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
                    }`}
                  >
                    {save.settings.bgmEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-[#142342]">Sound Effects</div>
                      <div className="text-[11px] text-[#5b667d]">Footsteps, dialogue blips, duel chimes</div>
                    </div>
                    <button
                      onClick={() => onUpdateSettings({ sfxEnabled: !save.settings.sfxEnabled })}
                      className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                        save.settings.sfxEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
                      }`}
                    >
                      {save.settings.sfxEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#d8cfa8]">
                    <label className="text-[11px] font-bold text-[#1b3b66] flex flex-col gap-1">
                      <span>Music Volume: {Math.round(save.settings.bgmVolume * 100)}%</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(save.settings.bgmVolume * 100)}
                        onChange={(e) =>
                          onUpdateSettings({ bgmVolume: Number(e.target.value) / 100 })
                        }
                        className="accent-[#26568f]"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-[#1b3b66] flex flex-col gap-1">
                      <span>SFX Volume: {Math.round(save.settings.sfxVolume * 100)}%</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(save.settings.sfxVolume * 100)}
                        onChange={(e) =>
                          onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })
                        }
                        className="accent-[#e8b931]"
                      />
                    </label>
                  </div>
                </div>

                <div className="gba-inset p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[#142342]">GBA LCD Scanlines</div>
                    <div className="text-[11px] text-[#5b667d]">Subtle authentic handheld screen lines</div>
                  </div>
                  <button
                    onClick={() => {
                      audio.cursor();
                      onUpdateSettings({ lcdScanlines: !save.settings.lcdScanlines });
                    }}
                    className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                      save.settings.lcdScanlines ? 'gba-btn-gold' : 'gba-btn-cream'
                    }`}
                  >
                    {save.settings.lcdScanlines ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="gba-inset p-3">
                  <div className="text-xs font-bold text-[#142342] mb-2">Dialogue Text Speed</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                      <button
                        key={sp}
                        onClick={() => {
                          audio.cursor();
                          onUpdateSettings({ textSpeed: sp });
                        }}
                        className={`py-1.5 font-pixel text-[10px] uppercase border-2 ${
                          save.settings.textSpeed === sp
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gba-inset p-3">
                  <div className="text-xs font-bold text-[#142342] mb-2">
                    Time of Day ({formatTimePhaseLabel(save.settings.timeOfDay)} · {formatGameClock(save.academic.minuteOfDay)})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {ALL_TIMES.map((tod) => (
                      <button
                        key={tod}
                        onClick={() => {
                          audio.cursor();
                          onUpdateSettings({ timeOfDay: tod });
                        }}
                        className={`py-1.5 px-1 font-pixel text-[8px] uppercase border-2 ${
                          save.settings.timeOfDay === tod
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                        title={`Set clock to ${formatGameClock(timeOfDayToMinute(tod))}`}
                      >
                        {formatTimePhaseLabel(tod)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gba-inset p-3">
                  <div className="text-xs font-bold text-[#142342] mb-2">
                    Island Weather ({formatWeatherLabel(activeWeather)})
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ALL_WEATHERS.map((w) => (
                      <button
                        key={w}
                        onClick={() => {
                          audio.cursor();
                          onUpdateSettings({ weather: w });
                        }}
                        className={`py-1.5 px-1 font-pixel text-[8px] uppercase border-2 ${
                          activeWeather === w
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {formatWeatherLabel(w)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#142342]">Speedrun Mode Timer</div>
                      <div className="text-[11px] text-[#5b667d]">Live 0.1s HUD timer &amp; separate PB splits</div>
                    </div>
                    <button
                      onClick={() => {
                        audio.cursor();
                        onUpdateSettings({ speedrunMode: !save.settings.speedrunMode });
                      }}
                      className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                        save.settings.speedrunMode ? 'gba-btn-gold' : 'gba-btn-cream'
                      }`}
                    >
                      {save.settings.speedrunMode ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#d8cfa8]">
                    <div>
                      <div className="text-xs font-bold text-[#142342]">Auto-Skip Linear Cutscenes</div>
                      <div className="text-[11px] text-[#5b667d]">Stops automatically at choices &amp; boss duels</div>
                    </div>
                    <button
                      onClick={() => {
                        audio.cursor();
                        onUpdateSettings({ autoSkipCutscenes: !save.settings.autoSkipCutscenes });
                      }}
                      className={`gba-btn px-4 py-1.5 font-pixel text-[10px] ${
                        save.settings.autoSkipCutscenes ? 'gba-btn-gold' : 'gba-btn-cream'
                      }`}
                    >
                      {save.settings.autoSkipCutscenes ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="gba-inset p-3">
                  <div className="text-xs font-bold text-[#142342] mb-2">On-Screen Touch D-Pad</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['auto', 'always', 'never'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          audio.cursor();
                          onUpdateSettings({ showTouchControls: m });
                        }}
                        className={`py-1.5 font-pixel text-[10px] uppercase border-2 ${
                          save.settings.showTouchControls === m
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#142342]">Crash-Proof Debug State Dump</div>
                    <div className="text-[11px] text-[#5b667d]">
                      Exports active deck, flags, duel memory, position &amp; bookmark JSON
                    </div>
                    {debugDumpMsg && (
                      <div className="text-[10px] font-bold text-[#15803d] mt-0.5">{debugDumpMsg}</div>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      audio.confirm();
                      let bookmarkRaw: string | null = null;
                      try {
                        bookmarkRaw = localStorage.getItem('ygo_duel_bookmark_v1');
                      } catch {
                        bookmarkRaw = null;
                      }
                      const snapshot = {
                        exportedAt: new Date().toISOString(),
                        player: save.player,
                        position: save.position,
                        academic: save.academic,
                        flags: save.flags,
                        npcDuels: save.npcDuels ?? {},
                        finisherCounts: save.finisherCounts ?? {},
                        activeDeck: getActiveDeck(),
                        duelBookmark: bookmarkRaw ? JSON.parse(bookmarkRaw) : null,
                      };
                      const json = JSON.stringify(snapshot, null, 2);
                      try {
                        void navigator.clipboard?.writeText(json);
                      } catch {
                        // ignore clipboard errors
                      }
                      try {
                        const blob = new Blob([json], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `gx_debug_state_${Date.now()}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      } catch {
                        // ignore download errors
                      }
                      setDebugDumpMsg('Debug snapshot downloaded & copied to clipboard!');
                    }}
                    className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1.5 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> EXPORT DEBUG STATE
                  </button>
                </div>
              </div>
            )}

            {/* Full Phase 6 Campaign, Character Episodes, Meridian Archives, Post-Game, Quests & Tournaments */}
            {tab === 'missions' && (() => {
              const curMission = getCurrentMission(save);
              const sagaMissions = getMissionsForSaga(selectedSagaId);
              const selectedMission =
                sagaMissions.find((m) => m.id === selectedMissionId) ??
                sagaMissions[0] ??
                ALL_MAIN_MISSIONS[0];
              const activeSagaDef = SAGA_BY_ID[selectedSagaId] ?? ALL_SAGAS[0];
              const mNpc = NPCS.find((n) => n.id === selectedMission.keyNpcId) ?? NPCS[0];
              const isSelectedDone = isMissionCompleted(selectedMission.id, save);
              const isSelectedUnlocked = isMissionUnlocked(selectedMission, save);
              const recordedChoiceId = save.story?.missionChoices?.[selectedMission.id];
              const recordedChoiceLabel = selectedMission.branchChoices?.find(
                (c) => c.id === recordedChoiceId
              )?.label;
              const postGameOpen = Boolean(
                save.story?.postGameUnlocked || save.story?.epilogueCleared
              );
              const decisionFlags = save.story?.decisionFlags ?? {};

              return (
                <div className="space-y-3">
                  <div className="gba-inset p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold text-[#142342]">
                        <span>The Meridian Conspiracy</span>
                        <span className="font-mono-num text-[#26568f]">
                          {campaignSummary.missionsCompleted}/{campaignSummary.totalMissions} ({campaignSummary.storyPct}%)
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#d8cfa8] border border-[#142342] mt-1">
                        <div className="h-full bg-[#26568f]" style={{ width: `${campaignSummary.storyPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold text-[#142342]">
                        <span>Episodes &amp; Lore</span>
                        <span className="font-mono-num text-[#7e22ce]">
                          {campaignSummary.episodesCompleted}/{campaignSummary.totalEpisodes} Ep · {campaignSummary.loreFound}/{campaignSummary.totalLore} Lore
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#d8cfa8] border border-[#142342] mt-1">
                        <div
                          className="h-full bg-[#7e22ce]"
                          style={{
                            width: `${Math.round(
                              ((campaignSummary.episodesCompleted + campaignSummary.loreFound) /
                                Math.max(1, campaignSummary.totalEpisodes + campaignSummary.totalLore)) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold text-[#142342]">
                        <span>100% Unbound Completion</span>
                        <span className="font-mono-num text-[#15803d]">{completion.fullCompletionPct}%</span>
                      </div>
                      <div className="h-2.5 bg-[#d8cfa8] border border-[#142342] mt-1">
                        <div className="h-full bg-[#15803d]" style={{ width: `${completion.fullCompletionPct}%` }} />
                      </div>
                    </div>
                  </div>

                  {actionToast && (
                    <div className="border-2 border-[#142342] bg-[#fef9c3] px-3 py-2 text-xs font-bold text-[#142342] flex items-center justify-between gap-2">
                      <span>{actionToast}</span>
                      <button
                        onClick={() => setActionToast(null)}
                        className="text-[10px] font-pixel text-[#92400e]"
                      >
                        OK
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['story', `Story (${campaignSummary.missionsCompleted}/${campaignSummary.totalMissions})`],
                        ['episodes', `Episodes (${campaignSummary.episodesCompleted}/${campaignSummary.totalEpisodes})`],
                        ['archives', `Lore (${campaignSummary.loreFound}/${campaignSummary.totalLore})`],
                        ['postgame', `Post-Game (${campaignSummary.postGameCompleted}/${campaignSummary.totalPostGame})`],
                        [
                          'dailies',
                          `Dailies (${evaluatedDailies.filter((d) => d.claimed).length}/${evaluatedDailies.length})`,
                        ],
                        [
                          'quests',
                          `Side Quests (${evaluatedQuests.filter((q) => q.completed).length}/${evaluatedQuests.length})`,
                        ],
                        ['secrets', `Secrets (${completion.secretsFound}/${completion.totalSecrets})`],
                        ['tournaments', `Cups (${completion.tournamentsWon}/${completion.totalTournaments})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => {
                          audio.cursor();
                          setMissionSubTab(id);
                        }}
                        className={`px-2.5 py-1.5 font-pixel text-[9px] border-2 ${
                          missionSubTab === id
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {missionSubTab === 'story' && (
                    <div className="space-y-2.5">
                      <div className="border-2 border-[#142342] bg-[#16233d] text-white p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-pixel text-[9px] text-[#38bdf8]">
                            ACTIVE OBJECTIVE · {campaignSummary.activeSaga.label.toUpperCase()}
                          </div>
                          <div className="font-bold text-xs text-[#fff0a8] truncate">
                            #{curMission.order} {curMission.title} ({curMission.locationLabel})
                          </div>
                          <div className="text-[11px] text-slate-200 leading-snug mt-0.5">
                            {curMission.objective}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {save.story?.epilogueCleared && onOpenEndingModal && (
                            <button
                              onClick={onOpenEndingModal}
                              className="gba-btn gba-btn-gold px-2.5 py-1.5 font-pixel text-[8px]"
                            >
                              ENDING SUMMARY
                            </button>
                          )}
                          {onLaunchStoryMission && !save.story?.epilogueCleared && (
                            <button
                              onClick={() => onLaunchStoryMission(curMission.id, 'play')}
                              className="gba-btn gba-btn-emerald px-3 py-1.5 font-pixel text-[9px]"
                            >
                              GO / LAUNCH
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {ALL_SAGAS.map((saga) => {
                          const sMissions = getMissionsForSaga(saga.id);
                          const sDone = sMissions.filter((m) => isMissionCompleted(m.id, save)).length;
                          const sel = saga.id === selectedSagaId;
                          return (
                            <button
                              key={saga.id}
                              onClick={() => {
                                audio.cursor();
                                setSelectedSagaId(saga.id);
                                const first = sMissions[0];
                                if (first) setSelectedMissionId(first.id);
                              }}
                              className={`px-2 py-1 text-[10px] font-bold border ${
                                sel
                                  ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                                  : sDone === sMissions.length
                                    ? 'bg-[#dcfce7] text-[#14532d] border-[#15803d]'
                                    : 'bg-white text-[#142342] border-[#96a4bd]'
                              }`}
                            >
                              {saga.label} ({sDone}/{sMissions.length})
                            </button>
                          );
                        })}
                      </div>

                      <div className="border-2 border-[#142342] bg-[#1e2638] text-white overflow-hidden flex flex-col">
                        <div className="bg-[#111827] px-3.5 py-2 border-b-2 border-[#60a5fa] flex items-center justify-between gap-2">
                          <span className="font-pixel text-[10px] sm:text-[11px] text-[#fff0a8] truncate">
                            {activeSagaDef.label}: {activeSagaDef.title}
                          </span>
                          <span className="font-mono-num text-[11px] text-sky-300 font-bold shrink-0">
                            {activeSagaDef.subtitle}
                          </span>
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-[#334155]">
                          {sagaMissions.map((m) => {
                            const isSel = m.id === selectedMission.id;
                            const isDone = isMissionCompleted(m.id, save);
                            const isCur = m.id === curMission.id && !save.story?.epilogueCleared;
                            const unlocked = isMissionUnlocked(m, save);
                            const badgeCol = isDone
                              ? 'text-[#4ade80]'
                              : isCur
                                ? 'text-[#fbbf24]'
                                : unlocked
                                  ? 'text-sky-300'
                                  : 'text-slate-400';
                            const statusLabel = isDone
                              ? 'Cleared'
                              : isCur
                                ? 'Active'
                                : unlocked
                                  ? 'Ready'
                                  : 'Locked';
                            return (
                              <button
                                key={m.id}
                                onClick={() => {
                                  audio.cursor();
                                  setSelectedMissionId(m.id);
                                }}
                                className={`w-full px-3.5 py-2 flex items-center justify-between text-left transition-colors ${
                                  isSel ? 'bg-[#2a3b5c]' : 'hover:bg-[#25314a]'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-pixel text-[9px] text-[#fff0a8] w-3 shrink-0">
                                    {isSel ? '▶' : ''}
                                  </span>
                                  <span className="font-mono-num text-[10px] text-sky-300 shrink-0">
                                    #{m.order}
                                  </span>
                                  <span className="font-pixel text-[9px] sm:text-[10px] truncate">
                                    {m.title}
                                  </span>
                                </div>
                                <span className={`font-pixel text-[8px] shrink-0 ml-2 ${badgeCol}`}>
                                  {m.kind.replace('_', ' ').toUpperCase()} · {statusLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="h-1.5 bg-[#e2e8f0] border-y-2 border-[#60a5fa]" />
                        <div className="bg-[#171f30] p-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-pixel text-[9px] text-[#fff0a8]">
                            <span>Location: {selectedMission.locationLabel}</span>
                            <span className="text-emerald-300">
                              +{selectedMission.rewardDp} DP · +{selectedMission.rewardRep} Rep
                              {selectedMission.rewardLoreId ? ' · +Archive' : ''}
                            </span>
                          </div>
                          <div className="flex items-start gap-3">
                            <div className="w-14 h-14 bg-[#e2e8f0] border-2 border-[#94a3b8] flex items-center justify-center shrink-0">
                              <OverworldSpriteCanvas
                                appearance={mNpc.appearance}
                                direction="down"
                                frame={0}
                                scale={1}
                              />
                            </div>
                            <div className="space-y-1 flex-1 min-w-0">
                              <p className="text-xs text-slate-100 leading-relaxed font-medium">
                                {selectedMission.objective}
                              </p>
                              <p className="text-[11px] text-slate-300">{selectedMission.summary}</p>
                              {recordedChoiceLabel && (
                                <p className="text-[10px] text-[#fde047] font-bold">
                                  Branch Recorded: {recordedChoiceLabel}
                                </p>
                              )}
                            </div>
                          </div>
                          {onLaunchStoryMission && (
                            <div className="flex flex-wrap justify-end gap-2 pt-1">
                              {isSelectedDone && selectedMission.replayable !== false && (
                                <button
                                  onClick={() => onLaunchStoryMission(selectedMission.id, 'replay')}
                                  className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px]"
                                >
                                  REPLAY MISSION
                                </button>
                              )}
                              {!isSelectedDone && isSelectedUnlocked && (
                                <button
                                  onClick={() => onLaunchStoryMission(selectedMission.id, 'play')}
                                  className="gba-btn gba-btn-emerald px-3 py-1.5 font-pixel text-[9px]"
                                >
                                  LAUNCH / GO TO LOCATION
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {missionSubTab === 'episodes' && (
                    <div className="space-y-2.5">
                      <div className="gba-inset p-3 text-xs text-[#334155]">
                        <div className="font-pixel text-[10px] text-[#1b3b66] mb-0.5">
                          CHARACTER EPISODES ({campaignSummary.episodesCompleted}/{CHARACTER_EPISODES.length})
                        </div>
                        Optional character arcs reveal companions&apos; hidden motivations, grant Bond &amp; cards, and influence Endgame dialogue and epilogues.
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {CHARACTER_EPISODES.map((ep) => {
                          const done = Boolean(save.story?.completedCharacterEpisodes?.includes(ep.id));
                          const active = save.story?.activeCharacterEpisodeId === ep.id;
                          const gate = isCharacterEpisodeUnlocked(ep, save);
                          const epSaga = SAGA_BY_ID[ep.unlockAfterSaga]?.label ?? ep.unlockAfterSaga;
                          return (
                            <div
                              key={ep.id}
                              className={`p-3 border-2 space-y-2 ${
                                done
                                  ? 'bg-[#dcfce7] border-[#15803d]'
                                  : active
                                    ? 'bg-[#fef9c3] border-[#ca8a04]'
                                    : 'gba-inset'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-[9px] font-bold text-[#26568f] uppercase">
                                    {ep.characterName} · After {epSaga}
                                  </div>
                                  <div className="font-pixel text-[10px] text-[#142342] mt-0.5">
                                    {ep.title}
                                  </div>
                                </div>
                                <span
                                  className={`font-pixel text-[8px] shrink-0 ${
                                    done ? 'text-[#15803d]' : gate.unlocked ? 'text-[#26568f]' : 'text-[#92400e]'
                                  }`}
                                >
                                  {done ? 'CLEARED' : active ? 'ACTIVE' : gate.unlocked ? 'READY' : gate.reason}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#334155] leading-snug">{ep.synopsis}</p>
                              <div className="text-[10px] text-[#4b5a75]">{ep.downstreamImpact}</div>
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <span className="text-[10px] font-bold text-[#92400e]">
                                  +{ep.rewardDp} DP · +{ep.rewardBond} Bond
                                </span>
                                {onLaunchCharacterEpisode && gate.unlocked && (
                                  <button
                                    onClick={() => onLaunchCharacterEpisode(ep.id)}
                                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                                  >
                                    {done ? 'REVIEW' : active ? 'CONTINUE' : 'START EPISODE'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {missionSubTab === 'archives' && (
                    <div className="space-y-3">
                      <div className="gba-inset p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-pixel text-[10px] text-[#1b3b66]">
                            DECISION CHRONICLE &amp; ROUTE FLAGS
                          </span>
                          {save.story?.endingId && onOpenEndingModal && (
                            <button
                              onClick={onOpenEndingModal}
                              className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                            >
                              VIEW ENDING
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                          {[
                            ['Opening Creed', String(decisionFlags.opening_creed ?? 'Undecided')],
                            ['Express Lesson', String(decisionFlags.train_yugi_bond ?? 'Pending')],
                            ['Academy Approach', String(decisionFlags.academy_meridian_response ?? 'Pending')],
                            ['Renji Alliance', String(decisionFlags.renji_trust ?? 'Pending')],
                            [
                              'Earned Ending',
                              save.story?.endingId
                                ? CAMPAIGN_ENDINGS.find((e) => e.id === save.story?.endingId)?.title ?? save.story.endingId
                                : 'Play through Saga 10',
                            ],
                          ].map(([k, v]) => (
                            <div key={k} className="bg-[#efe9d4] border border-[#96a4bd] px-2.5 py-1.5 flex justify-between gap-2">
                              <span className="font-bold text-[#142342]">{k}</span>
                              <span className="text-[#26568f] font-mono text-[10px] truncate">{v}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {MERIDIAN_LORE_ENTRIES.map((lore) => {
                          const found = Boolean(save.story?.discoveredLoreIds?.includes(lore.id));
                          return (
                            <div
                              key={lore.id}
                              className={`p-3 border-2 space-y-1 ${
                                found ? 'bg-[#dcfce7] border-[#15803d]' : 'gba-inset opacity-85'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-pixel text-[9px] text-[#26568f]">
                                  {lore.code} · {lore.category.replace('_', ' ').toUpperCase()}
                                </span>
                                <span
                                  className={`font-pixel text-[8px] ${
                                    found ? 'text-[#15803d]' : 'text-[#92400e]'
                                  }`}
                                >
                                  {found ? 'DECRYPTED' : 'ENCRYPTED'}
                                </span>
                              </div>
                              <div className="font-pixel text-[10px] text-[#142342]">
                                {found ? lore.title : 'Sealed Meridian File'}
                              </div>
                              <div className="text-[10px] font-bold text-[#4b5a75]">
                                Author: {lore.author}
                              </div>
                              <p className="text-[11px] text-[#334155] leading-snug">
                                {found
                                  ? lore.body.replaceAll('{player}', save.player.name)
                                  : `Inspect terminals or progress ${SAGA_BY_ID[lore.sagaSource]?.label ?? 'the campaign'} to recover this file.`}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {missionSubTab === 'postgame' && (() => {
                    const activeEnding = save.story?.endingId
                      ? CAMPAIGN_ENDINGS.find((e) => e.id === save.story?.endingId)
                      : undefined;
                    return (
                    <div className="space-y-3">
                      <div
                        className="border-2 bg-[#16233d] text-white p-3 space-y-2"
                        style={{ borderColor: activeEnding?.themeColor ?? '#142342' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-pixel text-[10px] text-[#fff0a8]">
                              POST-GAME: ACADEMY LEGACY ({campaignSummary.postGameCompleted}/{POSTGAME_CONTRACTS.length})
                            </div>
                            <div className="text-[11px] text-slate-200 mt-0.5">
                              {postGameOpen
                                ? activeEnding
                                  ? `${activeEnding.title} — ${activeEnding.subtitle}`
                                  : 'Challenge World Champions, Sovereign Rematches, and Unbound Remnants at full competitive stakes.'
                                : 'Clear Saga 10 Part VI ("Dawn Over Duel Academy") to unlock all 16 Post-Game Legacy Contracts.'}
                            </div>
                          </div>
                          <span
                            className={`font-pixel text-[9px] px-2 py-1 border ${
                              postGameOpen
                                ? 'bg-[#15803d] border-[#86efac] text-white'
                                : 'bg-[#334155] border-slate-500 text-slate-200'
                            }`}
                          >
                            {postGameOpen ? 'UNLOCKED' : 'LOCKED'}
                          </span>
                        </div>
                        {postGameOpen && activeEnding && (
                          <div className="border-t border-white/15 pt-2 text-[11px] space-y-1">
                            <div className="text-amber-200 font-semibold">
                              World Legacy: {activeEnding.worldStateImpact}
                            </div>
                            <div className="text-sky-200 italic">
                              Chronicle Epilogue: &ldquo;{activeEnding.creditsTagline}&rdquo;
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ['all', 'All Contracts'],
                            ['grand_circuit', 'Grand Circuit'],
                            ['rival_rematch', 'Rival Rematches'],
                            ['legendary_hunt', 'Legendary Hunts'],
                            ['boss_challenge', 'Boss Challenges'],
                            ['sanctuary_trial', 'Sanctuary Trials'],
                            ['epilogue_bond', 'Epilogue Bonds'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            onClick={() => setPostGameCatFilter(id)}
                            className={`px-2 py-1 text-[10px] font-bold border ${
                              postGameCatFilter === id
                                ? 'bg-[#142342] text-[#fff0a8] border-[#142342]'
                                : 'bg-white text-[#142342] border-[#96a4bd]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {POSTGAME_CONTRACTS.filter(
                          (c) => postGameCatFilter === 'all' || c.category === postGameCatFilter
                        ).map((contract) => {
                          const cleared = Boolean(
                            save.story?.completedPostGameIds?.includes(contract.id)
                          );
                          const pgOppName =
                            NPCS.find((n) => n.id === contract.opponentId)?.name ??
                            contract.opponentId;
                          return (
                            <div
                              key={contract.id}
                              className={`p-3 border-2 space-y-1.5 ${
                                cleared ? 'bg-[#dcfce7] border-[#15803d]' : 'gba-inset'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-[9px] font-bold text-[#26568f] uppercase">
                                    {pgOppName} · {contract.startingLp} LP · {contract.difficulty.toUpperCase()}
                                  </div>
                                  <div className="font-pixel text-[10px] text-[#142342] mt-0.5">
                                    {contract.title}
                                  </div>
                                </div>
                                <span
                                  className={`font-pixel text-[8px] shrink-0 ${
                                    cleared ? 'text-[#15803d]' : 'text-[#7c2d12]'
                                  }`}
                                >
                                  {cleared ? 'CLEARED' : 'ACTIVE'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#334155] leading-snug">{contract.description}</p>
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <span className="text-[10px] font-bold text-[#92400e]">
                                  +{contract.rewardDp} DP · +{contract.rewardRep} Rep
                                  {contract.rewardTitle ? ` · "${contract.rewardTitle}"` : ''}
                                </span>
                                {postGameOpen && onLaunchPostGameContract && (
                                  <button
                                    onClick={() => onLaunchPostGameContract(contract.id)}
                                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                                  >
                                    {cleared ? 'REMATCH' : 'CHALLENGE'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })()}

                  {missionSubTab === 'dailies' && (
                    <div className="space-y-3">
                      <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#b45309]" /> DAY {save.academic.day} ({save.academic.weekday}) ROTATING TASKS
                          </div>
                          <div className="text-[11px] text-[#4b5a75]">
                            Refreshes every new Academy day when you sleep or advance the calendar.
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {evaluatedDailies.map((task) => {
                          const pct = Math.round((task.current / Math.max(1, task.target)) * 100);
                          return (
                            <div
                              key={task.def.id}
                              className={`p-3 border-2 space-y-2 ${
                                task.claimed
                                  ? 'bg-[#dcfce7] border-[#15803d]'
                                  : task.completed
                                    ? 'bg-[#fef9c3] border-[#ca8a04]'
                                    : 'gba-inset'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-pixel text-[10px] text-[#142342]">{task.def.title}</span>
                                <span className="font-mono-num text-[11px] font-bold text-[#26568f]">
                                  {task.current}/{task.target}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#334155]">{task.def.description}</p>
                              <div className="h-1.5 bg-[#d8cfa8] border border-[#142342]">
                                <div className="h-full bg-[#26568f]" style={{ width: `${pct}%` }} />
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="font-bold text-[#92400e]">
                                  +{task.def.rewardDp} DP · +{task.def.rewardDormPoints} Dorm Pts
                                  {task.def.rewardGiftId ? ' · +Gift' : ''}
                                </span>
                                {task.claimed ? (
                                  <span className="font-pixel text-[8px] text-[#15803d]">CLAIMED</span>
                                ) : task.completed && onUpdateSave ? (
                                  <button
                                    onClick={() => {
                                      const res = claimDailyTaskReward(save, task.def.id);
                                      if (res.ok) {
                                        audio.reward();
                                        onUpdateSave(res.next);
                                      } else audio.bump();
                                      setActionToast(res.message);
                                    }}
                                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                                  >
                                    CLAIM
                                  </button>
                                ) : (
                                  <span className="text-[#4b5a75]">IN PROGRESS</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {missionSubTab === 'quests' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1">
                        <button
                          onClick={() => setQuestCatFilter('all')}
                          className={`px-2 py-1 text-[10px] font-bold border ${
                            questCatFilter === 'all'
                              ? 'bg-[#142342] text-[#fff0a8] border-[#142342]'
                              : 'bg-white text-[#142342] border-[#96a4bd]'
                          }`}
                        >
                          All ({evaluatedQuests.length})
                        </button>
                        {(Object.keys(QUEST_CATEGORY_LABELS) as QuestCategory[]).map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setQuestCatFilter(cat)}
                            className={`px-2 py-1 text-[10px] font-bold border ${
                              questCatFilter === cat
                                ? 'bg-[#142342] text-[#fff0a8] border-[#142342]'
                                : 'bg-white text-[#142342] border-[#96a4bd]'
                            }`}
                          >
                            {QUEST_CATEGORY_LABELS[cat]}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {evaluatedQuests
                          .filter((q) => questCatFilter === 'all' || q.def.category === questCatFilter)
                          .map((q) => {
                            const pct = Math.round((q.current / Math.max(1, q.target)) * 100);
                            const legacyDone = (save.story?.completedSideQuests ?? []).includes(q.def.id);
                            const isClaimed = q.claimed || legacyDone;
                            return (
                              <div
                                key={q.def.id}
                                className={`p-3 border-2 space-y-2 ${
                                  isClaimed
                                    ? 'bg-[#dcfce7] border-[#15803d]'
                                    : q.completed
                                      ? 'bg-[#fef9c3] border-[#ca8a04]'
                                      : 'gba-inset'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-[9px] font-bold text-[#26568f] uppercase">
                                      {QUEST_CATEGORY_LABELS[q.def.category]} · {q.def.giverName}
                                    </div>
                                    <div className="font-pixel text-[10px] text-[#142342] mt-0.5">
                                      {q.def.title}
                                    </div>
                                  </div>
                                  <span className="font-mono-num text-[11px] font-bold text-[#1b3b66] shrink-0">
                                    {q.current}/{q.target}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#334155] leading-snug">{q.def.description}</p>
                                <div className="h-1.5 bg-[#d8cfa8] border border-[#142342]">
                                  <div className="h-full bg-[#15803d]" style={{ width: `${pct}%` }} />
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[10px]">
                                  <span className="font-bold text-[#92400e] truncate">
                                    {q.def.rewardLabel}
                                  </span>
                                  {isClaimed ? (
                                    <span className="font-pixel text-[8px] text-[#15803d] shrink-0">CLAIMED</span>
                                  ) : q.completed && onUpdateSave ? (
                                    <button
                                      onClick={() => {
                                        const res = claimSideQuestReward(save, q.def.id);
                                        if (res.ok) {
                                          audio.reward();
                                          onUpdateSave(res.next);
                                        } else audio.bump();
                                        setActionToast(res.message);
                                      }}
                                      className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] shrink-0"
                                    >
                                      CLAIM
                                    </button>
                                  ) : (
                                    <span className="text-[#4b5a75] shrink-0">{q.def.location}</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>

                      {/* Legacy Story Side Quests Sync Check */}
                      {SIDE_QUESTS.some((sq) => !evaluatedQuests.some((eq) => eq.def.id === sq.id)) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {SIDE_QUESTS.map((sq) => {
                            const done = (save.story?.completedSideQuests ?? []).includes(sq.id);
                            return (
                              <div
                                key={sq.id}
                                className={`p-2.5 border ${done ? 'bg-[#dcfce7] border-[#15803d]' : 'gba-inset'}`}
                              >
                                <div className="flex justify-between text-[11px] font-bold">
                                  <span>{sq.title}</span>
                                  <span>{done ? 'DONE' : 'CAMPAIGN'}</span>
                                </div>
                                <div className="text-[10px] text-[#4b5a75]">{sq.location} · {sq.rewardLabel}</div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {missionSubTab === 'secrets' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ISLAND_SECRETS.map((sec) => {
                        const found = (save.story?.discoveredSecrets ?? []).includes(sec.id);
                        return (
                          <div
                            key={sec.id}
                            className={`p-3 border-2 ${
                              found ? 'bg-[#dcfce7] border-[#15803d]' : 'gba-inset'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-pixel text-[10px] text-[#142342]">
                                {found ? sec.title : 'Hidden Island Cache'}
                              </span>
                              <span
                                className={`font-pixel text-[9px] ${
                                  found ? 'text-[#15803d]' : 'text-[#a67a12]'
                                }`}
                              >
                                {found ? 'FOUND' : 'HIDDEN'}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-[#4b5a75] mt-0.5">
                              Zone: {getMap(sec.mapId).name}
                            </div>
                            <p className="text-[11px] text-[#334155] mt-1">{sec.hint}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {missionSubTab === 'tournaments' && (
                    <div className="space-y-2.5">
                      {OPTIONAL_TOURNAMENTS.map((cup) => {
                        const won = (save.story?.wonTournaments ?? []).includes(cup.id);
                        return (
                          <div
                            key={cup.id}
                            className={`p-3 border-2 flex items-center justify-between gap-3 ${
                              won ? 'bg-[#dcfce7] border-[#15803d]' : 'gba-inset'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <Trophy className="w-3.5 h-3.5 text-[#a67a12]" />
                                <span className="font-pixel text-[10px] text-[#142342]">{cup.name}</span>
                              </div>
                              <p className="text-[11px] text-[#334155] mt-1">{cup.desc}</p>
                              <div className="text-[10px] font-bold text-[#26568f] mt-0.5">
                                Location: Duel Arena Hall · +{cup.rewardDp} DP · +{cup.rewardRep} Rep
                              </div>
                            </div>
                            <span
                              className={`font-pixel text-[9px] shrink-0 ${
                                won ? 'text-[#15803d]' : 'text-[#4b5a75]'
                              }`}
                            >
                              {won ? 'CHAMPION' : 'ENTER ARENA'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Complete Yu-Gi-Oh! Franchise Soundtrack Jukebox */}
            {tab === 'jukebox' && (
              <div className="space-y-3">
                <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-[10px] text-[#1b3b66]">
                      FRANCHISE SOUNDTRACK ({SOUNDTRACK_CATALOG.length} TRACKS · 9 SERIES)
                    </div>
                    <div className="text-[11px] text-[#4b5a75] mt-0.5">
                      Now Playing:{' '}
                      <span className="font-bold text-[#142342]">
                        {playingTrack ? audio.getTrackMeta(playingTrack).title : 'Stopped'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        audio.confirm();
                        setSoundtrackStudioOpen(true);
                      }}
                      className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                    >
                      <Music className="w-3 h-3" /> PLAYLISTS &amp; PRESETS
                    </button>
                    <button
                      onClick={() => {
                        audio.unlock();
                        if (!save.settings.bgmEnabled) {
                          onUpdateSettings({ bgmEnabled: true });
                        }
                        if (playingTrack) audio.stopBgm();
                        else audio.startBgm('main_title', true, true);
                      }}
                      className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                    >
                      {playingTrack ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {playingTrack ? 'STOP' : 'PLAY'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setJukeboxSeries('all');
                    }}
                    className={`px-2 py-1 font-pixel text-[8px] border-2 ${
                      jukeboxSeries === 'all'
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    ALL SERIES
                  </button>
                  {SERIES_INFO.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        audio.cursor();
                        setJukeboxSeries(s.id);
                      }}
                      className={`px-2 py-1 font-pixel text-[8px] border-2 ${
                        jukeboxSeries === s.id
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {s.shortName}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'title', 'exploration', 'duels', 'story'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        audio.cursor();
                        setJukeboxCat(cat);
                      }}
                      className={`px-2.5 py-1 font-pixel text-[9px] border-2 ${
                        jukeboxCat === cat
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {cat === 'all' ? `ALL (${SOUNDTRACK_CATALOG.length})` : CATEGORY_LABELS[cat].toUpperCase()}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SOUNDTRACK_CATALOG.filter(
                    (tr) =>
                      (jukeboxCat === 'all' || tr.category === jukeboxCat) &&
                      (jukeboxSeries === 'all' || tr.series === jukeboxSeries)
                  ).map((tr) => {
                    const isPlaying = playingTrack === tr.id;
                    return (
                      <button
                        key={tr.id}
                        onClick={() => {
                          audio.unlock();
                          if (!save.settings.bgmEnabled) {
                            onUpdateSettings({ bgmEnabled: true });
                          }
                          void audio.previewTrack(tr.id);
                        }}
                        className={`p-2.5 border-2 text-left flex items-center justify-between gap-2 transition-colors ${
                          isPlaying
                            ? 'bg-[#26568f] text-white border-[#142342] shadow-[inset_0_0_0_2px_#e8b931]'
                            : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd] hover:border-[#26568f]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{tr.title}</div>
                          <div
                            className={`text-[10px] truncate ${
                              isPlaying ? 'text-[#fff0a8]' : 'text-[#5b667d]'
                            }`}
                          >
                            {SERIES_MAP[tr.series].shortName} · {tr.audioSource === 'external_placeholder' ? 'Placeholder Slot' : `${tr.bpm} BPM`} · {tr.mood}
                          </div>
                        </div>
                        <Play
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isPlaying ? 'text-[#e8b931] fill-[#e8b931]' : 'text-[#26568f]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'academy' && (() => {
              const la = ensureLivingAcademy(save);
              const bedroom = getPlayerDormBedroom(save);
              const repTier = getSchoolReputationTier(la.schoolReputation);
              const rankTier = getSchoolRankTier(save);
              const rivals = getChallengeableRankRivals(save);
              const standingExam = canAttemptDormStandingExam(save);
              const campusEv = getCampusEventSchedule(save);
              const curfewOn = isCurfewActive(save);
              const shopDiscPct = Math.round(getFacultyShopDiscount(save) * 100);
              const pendingNpcOffer =
                la.ranking.pendingNpcChallenge?.status === 'pending'
                  ? la.ranking.pendingNpcChallenge
                  : null;
              return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="gba-inset p-3">
                    <div className="text-[11px] font-bold text-[#4b5a75]">GPA &amp; Year</div>
                    <div className="font-mono-num text-base font-bold text-[#1b3b66] mt-0.5">
                      {save.academic.gpa.toFixed(2)} · Yr {save.academic.yearLevel}
                    </div>
                  </div>
                  <div className="gba-inset p-3">
                    <div className="text-[11px] font-bold text-[#4b5a75]">Punctuality</div>
                    <div className="font-mono-num text-base font-bold text-[#15803d] mt-0.5">
                      {save.academic.onTimeClasses ?? save.academic.attendance} On-Time · {save.academic.lateClasses ?? 0} Late
                    </div>
                  </div>
                  <div className="gba-inset p-3">
                    <div className="text-[11px] font-bold text-[#4b5a75]">Credits</div>
                    <div className="font-mono-num text-base font-bold text-[#a67a12] mt-0.5">
                      {save.academic.credits} CR
                    </div>
                  </div>
                  <div className="gba-inset p-3">
                    <div className="text-[11px] font-bold text-[#4b5a75]">Missed Notes</div>
                    <div className="font-mono-num text-base font-bold text-[#c9232c] mt-0.5">
                      {save.academic.missedLessons.filter((m) => !m.madeUp).length} Open
                    </div>
                  </div>
                </div>

                {/* Assigned Dorm Bedroom & Curfew Monitor */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-pixel text-[10px] text-[#1b3b66]">
                      ASSIGNED DORM QUARTERS &amp; CURFEW STATUS
                    </div>
                    <span
                      className={`px-2 py-0.5 font-pixel text-[8px] border ${
                        curfewOn
                          ? 'bg-[#7f1d1d] text-[#fef08a] border-[#dc2626]'
                          : 'bg-[#dcfce7] text-[#14532d] border-[#15803d]'
                      }`}
                    >
                      {curfewOn ? '10 PM CURFEW ACTIVE' : 'CAMPUS HOURS OPEN'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fffdf4] border border-[#cbbd94] p-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-[#142342]">{bedroom.label}</div>
                      <div className="text-[11px] text-[#4b5a75]">{bedroom.wingNote}</div>
                      <div className="text-[10px] text-[#64748b] mt-0.5">
                        Warnings: {la.curfew.warnings} · Detentions: {la.curfew.detentions} · Night Pass:{' '}
                        {save.flags.curfew_night_pass || save.flags.authorized_night_mission
                          ? 'Authorized'
                          : 'Standard Hours Only'}
                      </div>
                    </div>
                    {onWarpToMap && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onWarpToMap(bedroom.mapId);
                        }}
                        className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[8px] shrink-0"
                      >
                        RETURN TO {bedroom.roomNumber.toUpperCase()} ▶
                      </button>
                    )}
                  </div>
                </div>

                {/* School-Wide Reputation & Recent Log */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-[#1b3b66]">
                      SCHOOL-WIDE REPUTATION
                    </span>
                    <span
                      className="px-2 py-0.5 text-white font-pixel text-[8px] border border-[#142342]"
                      style={{ backgroundColor: repTier.badgeColor }}
                    >
                      {repTier.title.toUpperCase()} ({la.schoolReputation})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#334155]">{repTier.summary}</p>
                  {la.reputationHistory.length > 0 && (
                    <div className="space-y-1 max-h-28 overflow-y-auto text-[11px]">
                      {la.reputationHistory.slice(0, 6).map((entry) => (
                        <div
                          key={entry.id}
                          className="bg-[#fffdf4] border border-[#d8cfa8] px-2 py-1 flex justify-between gap-2"
                        >
                          <span className="truncate">
                            Day {entry.day}: {entry.reason}
                          </span>
                          <span
                            className={`font-mono-num font-bold shrink-0 ${
                              entry.delta >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                            }`}
                          >
                            {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Faculty Approval & Bounded Curfew Leniency */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-[#1b3b66]">
                      FACULTY APPROVAL ROSTER
                    </span>
                    <span className="text-[10px] font-bold text-[#15803d]">
                      Shop Goodwill: -{shopDiscPct}% DP · Max Curfew Leniency Cap: 45%
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {FACULTY_PROFILES.map((fp) => {
                      const score = la.facultyApproval[fp.id] ?? 50;
                      const tierLabel = getFacultyApprovalTier(score);
                      const leniencyPct = Math.round(getFacultyLeniencyChance(save, fp.id) * 100);
                      return (
                        <div
                          key={fp.id}
                          className="border border-[#cbd5e1] bg-[#fffdf4] p-2 text-xs"
                        >
                          <div className="font-bold text-[#142342] truncate">{fp.name}</div>
                          <div className="text-[10px] text-[#4b5a75] truncate">{fp.roleTitle}</div>
                          <div className="flex items-center justify-between mt-1 text-[10px]">
                            <span className="font-bold" style={{ color: tierLabel.color }}>
                              {score}/100 ({tierLabel.label})
                            </span>
                            <span className="text-[#64748b] font-mono-num">
                              Grace {leniencyPct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Competitive School Rankings, Challenges & Dorm-Standing Exam */}
                <div className="gba-inset p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-[#1b3b66]">
                      COMPETITIVE SCHOOL RANKINGS &amp; DORM-STANDING EXAMS
                    </span>
                    <span className="px-2 py-0.5 bg-[#26568f] text-[#fff0a8] font-pixel text-[8px] border border-[#142342]">
                      {rankTier.title.toUpperCase()} · {la.ranking.rankPoints} PTS
                    </span>
                  </div>
                  <p className="text-[11px] text-[#334155]">
                    {rankTier.summary} · Wins vs Higher Ranks: <strong>{la.ranking.winsAgainstHigherRank}</strong>
                  </p>

                  {pendingNpcOffer && (
                    <div className="p-2.5 bg-[#fef9c3] border-2 border-[#ca8a04] space-y-1.5 text-xs">
                      <div className="font-pixel text-[9px] text-[#92400e]">
                        INCOMING CHALLENGE: {pendingNpcOffer.challengerName.toUpperCase()} (
                        {pendingNpcOffer.challengerRankTitle})
                      </div>
                      <div className="text-[11px] text-[#422006]">{pendingNpcOffer.stakesLabel}</div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            const resp = respondToNpcRankChallenge(save, true);
                            onUpdateSave?.(resp.next);
                            if (resp.acceptedOffer && onLaunchRankDuel) {
                              onLaunchRankDuel(
                                resp.acceptedOffer.challengerNpcId,
                                `Campus Rank Match vs ${resp.acceptedOffer.challengerName}`
                              );
                            }
                          }}
                          className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[8px]"
                        >
                          ACCEPT DUEL ▶
                        </button>
                        <button
                          onClick={() => {
                            audio.cancel();
                            const resp = respondToNpcRankChallenge(save, false);
                            onUpdateSave?.(resp.next);
                          }}
                          className="gba-btn gba-btn-cream px-3 py-1 font-pixel text-[8px]"
                        >
                          DECLINE (0 PENALTY)
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {rivals.map(({ rival, eligible, defeated, reason }) => (
                      <div
                        key={rival.npcId}
                        className="border border-[#cbd5e1] bg-[#fffdf4] p-2 text-xs flex flex-col justify-between gap-1.5"
                      >
                        <div>
                          <div className="font-bold text-[#142342] flex items-center justify-between gap-1">
                            <span className="truncate">{rival.name}</span>
                            {defeated && (
                              <span className="text-[9px] font-bold text-[#15803d]">CLEARED</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#4b5a75]">
                            {rival.rankTitle} · {rival.dormLabel}
                          </div>
                        </div>
                        <button
                          disabled={!eligible || !onLaunchRankDuel}
                          onClick={() => {
                            audio.confirm();
                            onLaunchRankDuel?.(
                              rival.npcId,
                              `Campus Rank Challenge vs ${rival.name}`
                            );
                          }}
                          title={reason ?? `Challenge ${rival.name}`}
                          className={`gba-btn w-full py-1 font-pixel text-[8px] ${
                            eligible && onLaunchRankDuel
                              ? 'gba-btn-blue'
                              : 'gba-btn-cream opacity-55 cursor-not-allowed'
                          }`}
                        >
                          {eligible ? `CHALLENGE (+${rival.rewardPoints} PTS)` : 'CHALLENGED TODAY'}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Formal Dorm-Standing Examination */}
                  <div className="p-2.5 bg-[#efe9d4] border-2 border-[#96a4bd] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[#142342]">
                        Formal Dorm-Standing Examination (Promotes or Demotes Dorms)
                      </div>
                      <p className="text-[11px] text-[#7f1d1d] font-medium mt-0.5">
                        {standingExam.warningText}
                      </p>
                    </div>
                    <button
                      disabled={!standingExam.allowed || !onOpenDormStandingExam}
                      onClick={() => {
                        audio.confirm();
                        onOpenDormStandingExam?.();
                      }}
                      className={`gba-btn px-3 py-1.5 font-pixel text-[8px] shrink-0 ${
                        standingExam.allowed && onOpenDormStandingExam
                          ? 'gba-btn-steel'
                          : 'gba-btn-cream opacity-55 cursor-not-allowed'
                      }`}
                    >
                      ENTER DORM EXAM ▶
                    </button>
                  </div>
                </div>

                {/* Campus Events & Live Arena Broadcast */}
                <div className="gba-inset p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-pixel text-[10px] text-[#1b3b66]">
                      CAMPUS ARENA &amp; LIVE EXHIBITIONS
                    </div>
                    <div className="text-xs font-bold text-[#142342] mt-0.5">
                      {campusEv.activeEventTitle} — {campusEv.activeEventLocation}
                    </div>
                    <div className="text-[11px] text-[#4b5a75]">{campusEv.announcerNote}</div>
                  </div>
                  {onOpenSpectatorMode && (
                    <button
                      onClick={() => {
                        audio.confirm();
                        onOpenSpectatorMode();
                      }}
                      className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[8px] shrink-0"
                    >
                      WATCH LIVE ARENA ▶
                    </button>
                  )}
                </div>

                {/* Inter-Dorm Cup Live Standings */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-[#1b3b66]">INTER-DORM CUP STANDINGS</span>
                    {activeEvent && (
                      <span className="text-[10px] font-bold text-[#b45309]">
                        Event Active: {activeEvent.shortTitle}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {dormStandings.map((d) => (
                      <div
                        key={d.id}
                        className={`p-2 border-2 text-xs ${
                          d.isPlayerDorm ? 'bg-[#fef9c3] border-[#ca8a04]' : 'bg-[#fffdf4] border-[#cbd5e1]'
                        }`}
                      >
                        <div className="font-bold text-[#142342] truncate">
                          #{d.rank} {d.name}
                        </div>
                        <div className="font-mono-num font-bold text-[#26568f] mt-0.5">{d.points} pts</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="gba-inset p-3.5 space-y-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66]">CAMPUS SERVICES &amp; SHOPS</div>
                  <div className="flex flex-wrap gap-2">
                    {onOpenStudyDesk && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenStudyDesk();
                        }}
                        className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> DORM STUDY DESK
                      </button>
                    )}
                    {onOpenBoutique && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenBoutique();
                        }}
                        className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-[#7e22ce]" /> FASHION BOUTIQUE
                      </button>
                    )}
                    {onOpenCardShop && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenCardShop();
                        }}
                        className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#b45309]" /> DOROTHY&apos;S CARD SHOP
                      </button>
                    )}
                    {onOpenFastTravel && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenFastTravel();
                        }}
                        className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <Navigation className="w-3.5 h-3.5 text-[#26568f]" /> FAST TRAVEL ({completion.mapsVisited}/{completion.totalMaps})
                      </button>
                    )}
                  </div>
                </div>

                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#1b3b66]">
                      <Timer className="w-3.5 h-3.5 text-[#c9232c]" />
                      CAMPAIGN COMPLETION &amp; SPEEDRUN RECORDS
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#26568f]">
                      Run: {formatSpeedrunClock(save.speedrun?.runElapsedSeconds ?? 0)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="border-2 border-[#96a4bd] bg-[#f6f2e2] p-2.5">
                      <div className="font-bold text-[#142342]">Normal Story Clears: {runRecords.normalClears}</div>
                      <div className="text-[11px] text-[#4b5a75] mt-0.5 font-mono-num">
                        Best Clear: {runRecords.normalBestTimeSeconds !== null ? formatPlayTime(runRecords.normalBestTimeSeconds) : 'No clear yet'}
                      </div>
                    </div>
                    <div className="border-2 border-[#96a4bd] bg-[#f6f2e2] p-2.5">
                      <div className="font-bold text-[#142342]">Speedrun Clears: {runRecords.speedrunClears}</div>
                      <div className="text-[11px] text-[#4b5a75] mt-0.5 font-mono-num">
                        Best PB: {runRecords.speedrunBestTimeSeconds !== null ? formatSpeedrunClock(runRecords.speedrunBestTimeSeconds) : 'No clear yet'}
                      </div>
                    </div>
                  </div>
                  {(save.speedrun?.splits?.length || runRecords.speedrunBestSplits.length) > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(save.speedrun?.splits?.length ? save.speedrun.splits : runRecords.speedrunBestSplits).map((sp) => (
                        <div
                          key={sp.id}
                          className="border border-[#96a4bd] bg-[#fffdf4] px-2 py-1 text-[10px] font-mono-num font-bold text-[#142342]"
                        >
                          {sp.label}: {formatSpeedrunClock(sp.timeSeconds)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {save.academic.messages.length > 0 && (
                  <div className="gba-inset p-3.5 space-y-2">
                    <div className="font-pixel text-[10px] text-[#1b3b66]">CAMPUS NOTICES</div>
                    {save.academic.messages.slice(0, 3).map((msg) => (
                      <div key={msg.id} className="border border-[#d8cfa8] bg-[#fffdf4] p-2 text-xs">
                        <div className="font-bold text-[#142342]">
                          {msg.title} <span className="text-[10px] text-[#5b667d]">· Day {msg.day} ({msg.from})</span>
                        </div>
                        <p className="text-[11px] text-[#334155] mt-0.5">{msg.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              );
            })()}

            {tab === 'underground' && (() => {
              const trackedContract = BOUNTY_CONTRACTS.find((c) => c.id === ug.activeBountyId);
              const trackedStage = trackedContract
                ? getActiveBountyStage(save, trackedContract)
                : null;
              return (
                <div className="space-y-4">
                  <div className="border-2 border-[#4c1d95] bg-[#160f29] text-slate-100 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-pixel text-[10px] text-[#c084fc]">
                          UNDERGROUND SYNDICATE · TIER {ugTier.tier}
                        </div>
                        <div className="font-pixel text-base text-white mt-0.5">{ugTier.title}</div>
                      </div>
                      <div className="text-right font-mono-num text-xs">
                        <div className="font-bold text-[#fde68a]">{ug.reputation} UG Rep</div>
                        <div className="text-slate-300">
                          {ugNextTier ? `Next: ${ugNextTier.minRep} Rep` : 'Apex Clearance'}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300">{ugTier.unlocksSummary}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono-num">
                    <div className="gba-inset p-3">
                      <div className="text-[10px] text-[#4b5a75] font-bold">RING WINS</div>
                      <div className="text-base font-bold text-[#1b3b66] mt-0.5">{ug.wins}</div>
                    </div>
                    <div className="gba-inset p-3">
                      <div className="text-[10px] text-[#4b5a75] font-bold">SHADOW WINS</div>
                      <div className="text-base font-bold text-[#7e22ce] mt-0.5">{ug.shadowWins}</div>
                    </div>
                    <div className="gba-inset p-3">
                      <div className="text-[10px] text-[#4b5a75] font-bold">ARENAS FOUND</div>
                      <div className="text-base font-bold text-[#0f766e] mt-0.5">
                        {ug.discoveredArenaIds.length} / {UNDERGROUND_ARENAS.length}
                      </div>
                    </div>
                    <div className="gba-inset p-3">
                      <div className="text-[10px] text-[#4b5a75] font-bold">SYNDICATE CUPS</div>
                      <div className="text-base font-bold text-[#a67a12] mt-0.5">
                        {ug.wonTournaments.length} / {UNDERGROUND_TOURNAMENTS.length}
                      </div>
                    </div>
                  </div>

                  {trackedStage ? (
                    <div className="gba-inset p-3.5 space-y-1">
                      <div className="font-pixel text-[10px] text-[#c9232c]">
                        ACTIVE BOUNTY TARGET · {trackedStage.contract.codeName}
                      </div>
                      <div className="text-xs font-bold text-[#142342]">
                        Stage {trackedStage.stage.stage}: {trackedStage.stage.targetName} ({trackedStage.stage.locationLabel})
                      </div>
                      <p className="text-xs text-[#334155]">{trackedStage.stage.clueText}</p>
                    </div>
                  ) : (
                    <div className="gba-inset p-3 text-xs text-[#4b5a75]">
                      No Bounty Contract currently tracked. Open the Underground Bounty Board to track wanted duelists across the islands.
                    </div>
                  )}

                  {onOpenUnderground && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenUnderground('hub');
                        }}
                        className="gba-btn gba-btn-gold px-3.5 py-2 font-pixel text-[10px]"
                      >
                        OPEN UNDERGROUND NETWORK ▶
                      </button>
                      <button
                        onClick={() => {
                          audio.cursor();
                          onOpenUnderground('market');
                        }}
                        className="gba-btn gba-btn-cream px-3.5 py-2 font-pixel text-[10px]"
                      >
                        BLACK MARKET
                      </button>
                      <button
                        onClick={() => {
                          audio.cursor();
                          onOpenUnderground('bounties');
                        }}
                        className="gba-btn gba-btn-cream px-3.5 py-2 font-pixel text-[10px]"
                      >
                        BOUNTY BOARD
                      </button>
                      <button
                        onClick={() => {
                          audio.cursor();
                          onOpenUnderground('shadow');
                        }}
                        className="gba-btn gba-btn-cream px-3.5 py-2 font-pixel text-[10px]"
                      >
                        SHADOW DUELS
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {tab === 'exploration' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono-num">
                  <div className="gba-inset p-3">
                    <div className="text-[10px] text-[#4b5a75] font-bold">SECRET ZONES</div>
                    <div className="text-base font-bold text-[#1b3b66] mt-0.5">
                      {expSummary.secretsDiscovered} / {expSummary.totalSecrets}
                    </div>
                  </div>
                  <div className="gba-inset p-3">
                    <div className="text-[10px] text-[#4b5a75] font-bold">ARTIFACTS</div>
                    <div className="text-base font-bold text-[#a67a12] mt-0.5">
                      {expSummary.artifactsFound} / {expSummary.totalArtifacts}
                    </div>
                  </div>
                  <div className="gba-inset p-3">
                    <div className="text-[10px] text-[#4b5a75] font-bold">LEGENDARIES</div>
                    <div className="text-base font-bold text-[#c9232c] mt-0.5">
                      {expSummary.legendariesCleared} / {expSummary.totalLegendaries}
                    </div>
                  </div>
                  <div className="gba-inset p-3">
                    <div className="text-[10px] text-[#4b5a75] font-bold">PUZZLES SOLVED</div>
                    <div className="text-base font-bold text-[#15803d] mt-0.5">
                      {expSummary.puzzlesSolved}
                    </div>
                  </div>
                </div>

                {/* Key Items Satchel */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#1b3b66]">
                    <KeyRound className="w-3.5 h-3.5 text-[#a67a12]" /> KEY ITEMS &amp; DUNGEON KEYS
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Object.values(KEY_ITEMS).map((ki) => {
                      const qty = expState.keys[ki.id] ?? 0;
                      const held = qty > 0;
                      return (
                        <div
                          key={ki.id}
                          className={`p-2.5 border-2 ${
                            held ? 'bg-[#dcfce7] border-[#15803d]' : 'bg-[#ece6cf] border-[#96a4bd] opacity-80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#142342]">
                              {held ? ki.name : `Unclaimed ${ki.rarity}`}
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-[#26568f]">
                              {held ? `x${qty}` : 'MISSING'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#334155] mt-1">
                            {held ? ki.description : 'Explore hidden docks, temples, and security consoles to recover this key.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Collectible Artifacts */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#1b3b66]">
                    <Gem className="w-3.5 h-3.5 text-[#7e22ce]" /> ANCIENT ARTIFACTS &amp; RELICS
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COLLECTIBLE_ARTIFACTS.map((art) => {
                      const found = expState.artifacts.includes(art.id);
                      return (
                        <div
                          key={art.id}
                          className={`p-2.5 border-2 ${
                            found ? 'bg-[#fef3c7] border-[#d97706]' : 'bg-[#ece6cf] border-[#96a4bd] opacity-85'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#142342]">
                              {found ? art.name : 'Unrecovered Island Artifact'}
                            </span>
                            <span className="font-pixel text-[8px] text-[#b45309]">
                              {found ? art.rarity.toUpperCase() : 'LOCKED'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#334155] mt-1">
                            {found ? `${art.locationName} — ${art.lore}` : `Hidden inside: ${art.locationName}`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Secret Locations & Weather/Time Gating Rumors */}
                <div className="gba-inset p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#1b3b66]">
                    <Compass className="w-3.5 h-3.5 text-[#0f766e]" /> EXPLORATION RUMORS &amp; SECRET LOCATIONS
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SECRET_LOCATIONS.map((loc) => {
                      const found =
                        expState.discoveredLocations.includes(loc.mapId) ||
                        save.visitedMaps.includes(loc.mapId);
                      return (
                        <div
                          key={loc.mapId}
                          className={`p-2.5 border-2 ${
                            found ? 'bg-[#dcfce7] border-[#15803d]' : 'bg-[#fffdf4] border-[#96a4bd]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#142342]">
                              {found ? loc.name : `Secret ${loc.category}`}
                            </span>
                            <span
                              className={`font-pixel text-[8px] ${
                                found ? 'text-[#15803d]' : 'text-[#26568f]'
                              }`}
                            >
                              {found ? 'CHARTED' : 'RUMOR'}
                            </span>
                          </div>
                          <div className="text-[10px] font-bold text-[#4b5a75] mt-0.5">
                            Entrance: {loc.accessFrom}
                          </div>
                          <p className="text-[11px] text-[#334155] mt-1">{loc.discoveryHint}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 5 Legendary Duelists & Hologram Loadout */}
                <div className="gba-inset p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#c9232c]">
                      <Crown className="w-3.5 h-3.5" /> LEGENDARY DUELIST BOUNTIES
                    </div>
                    {onOpenTournamentCircuit && (
                      <button
                        onClick={() => {
                          audio.confirm();
                          onOpenTournamentCircuit();
                        }}
                        className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <Trophy className="w-3 h-3" /> OPEN TOURNAMENT CIRCUIT
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {LEGENDARY_DUELISTS.map((leg) => {
                      const wins = expState.legendaryWins[leg.id] ?? 0;
                      const defeated = expState.defeatedLegendaries.includes(leg.id);
                      return (
                        <div
                          key={leg.id}
                          className={`p-2.5 border-2 flex flex-wrap items-center justify-between gap-2 ${
                            defeated ? 'bg-[#dcfce7] border-[#15803d]' : 'bg-[#fffdf4] border-[#96a4bd]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#142342]">
                              {leg.name} · <span className="text-[#26568f]">{leg.title}</span>
                            </div>
                            <div className="text-[10px] text-[#4b5a75]">
                              {leg.locationLabel} · {leg.startingLp} LP · {leg.strategyLabel}
                            </div>
                            <div className="text-[10px] font-bold text-[#a67a12] mt-0.5">
                              Reward: {leg.rewardDp} DP · {leg.rewardTitle} · Hologram:{' '}
                              {leg.rewardHologramId ? HOLOGRAM_STYLE_NAMES[leg.rewardHologramId] : 'None'}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={`font-pixel text-[9px] ${defeated ? 'text-[#15803d]' : 'text-[#c9232c]'}`}>
                              {defeated ? `DEFEATED (${wins}W)` : 'UNDEFEATED'}
                            </div>
                            <div className="text-[10px] text-[#5b667d]">
                              {defeated ? `Rematch: +${leg.rematchBonusDp} DP` : 'Explore & Challenge'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Solid Vision Hologram & Title Quick Loadout */}
                {save.competitive && onUpdateSave && (
                  <div className="gba-inset p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-pixel text-[10px] text-[#1b3b66]">
                          SOLID VISION HOLOGRAM EMITTER
                        </div>
                        <div className="text-[11px] text-[#4b5a75]">
                          Equipped: <strong>{HOLOGRAM_STYLE_NAMES[save.competitive.equippedHologram]}</strong> · Title:{' '}
                          <strong>{save.competitive.equippedTitle}</strong>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          audio.cursor();
                          onUpdateSave({
                            ...save,
                            competitive: {
                              ...save.competitive!,
                              hologramsEnabled: !save.competitive!.hologramsEnabled,
                            },
                          });
                        }}
                        className={`gba-btn px-3 py-1 font-pixel text-[9px] ${
                          save.competitive.hologramsEnabled ? 'gba-btn-gold' : 'gba-btn-cream'
                        }`}
                      >
                        HOLOGRAMS: {save.competitive.hologramsEnabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {save.competitive.unlockedHolograms.map((styleId) => (
                        <button
                          key={styleId}
                          onClick={() => {
                            audio.confirm();
                            onUpdateSave({
                              ...save,
                              competitive: {
                                ...save.competitive!,
                                equippedHologram: styleId,
                              },
                            });
                          }}
                          className={`px-2.5 py-1 font-pixel text-[8px] border-2 ${
                            save.competitive!.equippedHologram === styleId
                              ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                              : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                          }`}
                        >
                          {HOLOGRAM_STYLE_NAMES[styleId]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {soundtrackStudioOpen && (
        <SoundtrackModal
          onClose={() => setSoundtrackStudioOpen(false)}
          onSyncSettings={onUpdateSettings}
        />
      )}

      <TitleVaultModal
        open={titleVaultOpen}
        onClose={() => setTitleVaultOpen(false)}
        mode="story"
        playerName={save.player.name}
        appearance={save.player.appearance}
        save={save}
        onUpdateSave={onUpdateSave}
        initialTab={titleVaultTab}
      />
    </div>
  );
}
