import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  History,
  Layers,
  Lock,
  Palette,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import type { ArenaVenueId, CharacterAppearance } from '../types/game';
import {
  CARD_BY_PASSCODE,
  type DeckDefinition,
  getCard,
  STARTER_DECKS,
  type TcgCard,
} from '../data/tcgCards';
import { ARENA_VENUES } from '../data/tournamentData';
import type { BoardConfig } from '../data/duelBoards';
import { getNpcBoardConfig } from '../systems/boardStorage';
import { validateDeckDefinition } from '../systems/deckValidation';
import { grantCanonicalCards } from '../systems/canonicalCharacter';
import {
  type EndlessDifficulty,
  type EndlessRecords,
  getAllDecks,
  loadEndlessRecords,
  type RoguelikeRunRecord,
  saveEndlessRecords,
  type SavedClassicRun,
  type SavedRoguelikeRoute,
  type SavedRoguelikeRun,
  type SavedRoguelikeShopItem,
} from '../systems/modeStorage';
import {
  addCardToRunDeck,
  buildRandomRogueEvent,
  buildRoguelikeShopInventory,
  type BossChallengeDef,
  CLASSIC_TIERS,
  ENDLESS_ACHIEVEMENTS,
  ENDLESS_BOSS_CHALLENGES,
  ENDLESS_DIFFICULTIES,
  type EndlessChallengeDef,
  evaluateAchievements,
  generateRoguelikeRoutes,
  getActForWave,
  getClassicOpponentForStage,
  getDailyChallengeForDate,
  getEndlessOpponentDeck,
  getTodayDateKey,
  pickNpc,
  removeCardFromRunDeck,
  ROGUELIKE_RELICS,
  rollDraftChoices,
  SPECIAL_CHALLENGES,
  UNLOCKABLE_OPPONENTS,
  validateDeckForChallenge,
} from '../systems/endlessSystem';
import { evaluateAndGrantLocalTitles } from '../systems/titleSystem';
import { DuelArena, type DuelResult } from './DuelArena';
import { DuelSpriteCanvas } from './PixelCanvas';
import { CardInspectModal } from './PixelCard';
import { EndlessExpeditionView } from './EndlessExpeditionView';
import { TitleVaultModal } from './TitleVaultModal';
import { audio, type TrackId } from '../audio/sfx';

interface EndlessModeProps {
  playerName: string;
  playerAppearance: CharacterAppearance;
  playerBoardConfig?: BoardConfig;
  onExit: () => void;
  onOpenDeckBuilder: () => void;
  onOpenBoardEditor: () => void;
}

type HubTab = 'hub' | 'classic' | 'roguelike' | 'bosses' | 'challenges' | 'records' | 'history';

interface ActiveChallengeDuel {
  kind: 'boss' | 'challenge';
  id: string;
  title: string;
  npcId: string;
  venueId: ArenaVenueId;
  lpMode: 4000 | 8000;
  aiDifficulty: 'academy' | 'rival' | 'boss';
  bossDef?: BossChallengeDef;
  challengeDef?: EndlessChallengeDef;
}

export function EndlessMode({
  playerName,
  playerAppearance,
  playerBoardConfig,
  onExit,
  onOpenDeckBuilder,
  onOpenBoardEditor,
}: EndlessModeProps) {
  const [records, setRecords] = useState<EndlessRecords>(() => loadEndlessRecords());
  const [tab, setTab] = useState<HubTab>('hub');
  const [difficulty, setDifficulty] = useState<EndlessDifficulty>('normal');
  const [lpMode, setLpMode] = useState<4000 | 8000>(8000);
  const [deckRefreshTick, setDeckRefreshTick] = useState(0);
  const decks = useMemo(() => getAllDecks(), [tab, deckRefreshTick]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>(decks[0]?.id ?? STARTER_DECKS[0].id);

  // Active runs (initialized from persisted active runs if saved)
  const [classicRun, setClassicRun] = useState<SavedClassicRun | null>(
    () => loadEndlessRecords().activeClassicRun ?? null
  );
  const [classicDuelOpen, setClassicDuelOpen] = useState(false);
  const [classicEndedSummary, setClassicEndedSummary] = useState<{
    stage: number;
    streak: number;
    bosses: number;
    dpEarned: number;
    highestOpponent: string;
    difficulty: EndlessDifficulty;
  } | null>(null);

  const [rogueRun, setRogueRun] = useState<SavedRoguelikeRun | null>(
    () => loadEndlessRecords().activeRoguelikeRun ?? null
  );
  const [specialDuel, setSpecialDuel] = useState<ActiveChallengeDuel | null>(null);
  const [newlyEarnedAchievements, setNewlyEarnedAchievements] = useState<string[]>([]);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [inspectCard, setInspectCard] = useState<TcgCard | null>(null);
  const [titleVaultOpen, setTitleVaultOpen] = useState(false);

  const chosenDeck = decks.find((d) => d.id === selectedDeckId) ?? STARTER_DECKS[0];
  const chosenDeckValidation = useMemo(
    () => validateDeckDefinition(chosenDeck, 'casual'),
    [chosenDeck]
  );
  const dailyChallenge = useMemo(() => getDailyChallengeForDate(), []);

  const commitRecords = (mutator: (prev: EndlessRecords) => EndlessRecords) => {
    setRecords((prev) => {
      let next = mutator(prev);
      // Unlock eligible opponents automatically with DP bonus
      const nextUnlockedOps = new Set(next.unlockedOpponents);
      let opponentBonusDp = 0;
      const newOpNames: string[] = [];
      for (const op of UNLOCKABLE_OPPONENTS) {
        if (!nextUnlockedOps.has(op.npcId) && op.isUnlocked(next)) {
          nextUnlockedOps.add(op.npcId);
          opponentBonusDp += op.rewardDpBonus;
          newOpNames.push(op.codename);
        }
      }
      if (newOpNames.length > 0) {
        next = {
          ...next,
          unlockedOpponents: Array.from(nextUnlockedOps),
          bankedDp: next.bankedDp + opponentBonusDp,
        };
      }

      const achEval = evaluateAchievements(next);
      next = achEval.nextRecords;
      if (achEval.newlyUnlocked.length > 0) {
        const rewardCards = achEval.newlyUnlocked
          .map((a) => a.rewardCardPasscode)
          .filter((code): code is string => Boolean(code));
        if (rewardCards.length > 0) {
          grantCanonicalCards(rewardCards);
        }
        const titles = achEval.newlyUnlocked.map((a) => `${a.title} (+${a.rewardDp} DP)`);
        setNewlyEarnedAchievements((cur) => Array.from(new Set([...cur, ...titles])));
        setBannerNotice(`Achievement Unlocked: ${titles.join(' · ')}`);
      } else if (newOpNames.length > 0) {
        setBannerNotice(`New Endless Challenger Unlocked: ${newOpNames.join(', ')}!`);
      }

      saveEndlessRecords(next);
      queueMicrotask(() => {
        const titleEval = evaluateAndGrantLocalTitles(null);
        if (titleEval.newlyUnlocked.length > 0 || titleEval.newlyUnlockedTracks.length > 0) {
          const labels = [
            ...titleEval.newlyUnlocked.map((t) => `Title "${t.name}"`),
            ...titleEval.newlyUnlockedTracks.map((tr) => `Track "${tr.name}"`),
          ];
          setBannerNotice(`Title Vault Unlocked: ${labels.join(' · ')}`);
        }
      });
      return next;
    });
  };

  // ── CLASSIC ENDLESS TOURNAMENT ──
  const startClassicTournament = () => {
    if (!chosenDeckValidation.valid) {
      audio.cancel();
      setBannerNotice(chosenDeckValidation.errors[0] ?? 'Selected deck is not legal.');
      return;
    }
    audio.confirm();
    setClassicEndedSummary(null);
    const fresh: SavedClassicRun = {
      id: `classic_${Date.now()}`,
      startedAt: new Date().toISOString(),
      difficulty,
      lpMode,
      stage: 1,
      streak: 0,
      bosses: 0,
      dpEarned: 0,
      deck: {
        ...chosenDeck,
        mainDeck: [...chosenDeck.mainDeck],
        extraDeck: [...chosenDeck.extraDeck],
      },
    };
    setClassicRun(fresh);
    commitRecords((prev) => ({ ...prev, activeClassicRun: fresh }));
    setClassicDuelOpen(true);
    setTab('classic');
  };

  const endClassicRunCleanly = (
    run: SavedClassicRun,
    outcome: 'defeated' | 'retired'
  ) => {
    const reachedStage = Math.max(1, run.stage - (outcome === 'defeated' ? 1 : 0));
    setClassicEndedSummary({
      stage: reachedStage,
      streak: run.streak,
      bosses: run.bosses,
      dpEarned: run.dpEarned,
      highestOpponent: run.highestOpponentName ?? 'None',
      difficulty: run.difficulty,
    });
    const entry: RoguelikeRunRecord = {
      id: run.id,
      date: new Date().toLocaleDateString(),
      mode: 'classic',
      difficulty: run.difficulty,
      deckName: run.deck.name,
      highestStage: reachedStage,
      bossesDefeated: run.bosses,
      highestOpponent: run.highestOpponentName,
      dpEarned: run.dpEarned,
      outcome,
    };
    commitRecords((prev) => ({
      ...prev,
      classicTotalRuns: prev.classicTotalRuns + 1,
      activeClassicRun: null,
      runHistory: [entry, ...prev.runHistory].slice(0, 24),
    }));
    setClassicRun(null);
    setClassicDuelOpen(false);
    audio.startBgm('anime_skys_the_limit');
  };

  const handleClassicDuelDone = (res: DuelResult) => {
    if (!classicRun) return;
    setClassicDuelOpen(false);
    const match = getClassicOpponentForStage(classicRun.stage, classicRun.difficulty, records);

    if (res.won) {
      const nextStreak = classicRun.streak + 1;
      const nextBosses = classicRun.bosses + (match.isBoss ? 1 : 0);
      const gain = match.dpReward;
      const updatedRun: SavedClassicRun = {
        ...classicRun,
        stage: classicRun.stage + 1,
        streak: nextStreak,
        bosses: nextBosses,
        dpEarned: classicRun.dpEarned + gain,
        highestOpponentName: match.npc.name,
      };
      setClassicRun(updatedRun);
      commitRecords((prev) => {
        const diffBest = prev.classicDifficultyBests[classicRun.difficulty];
        return {
          ...prev,
          survivalBestStage: Math.max(prev.survivalBestStage, classicRun.stage),
          survivalBestStreak: Math.max(prev.survivalBestStreak, nextStreak),
          survivalTotalWins: prev.survivalTotalWins + 1,
          survivalBossWins: prev.survivalBossWins + (match.isBoss ? 1 : 0),
          classicHighestOpponent: match.npc.name,
          classicDifficultyBests: {
            ...prev.classicDifficultyBests,
            [classicRun.difficulty]: {
              bestStage: Math.max(diffBest.bestStage, classicRun.stage),
              bestStreak: Math.max(diffBest.bestStreak, nextStreak),
              wins: diffBest.wins + 1,
              bosses: diffBest.bosses + (match.isBoss ? 1 : 0),
            },
          },
          bankedDp: prev.bankedDp + gain,
          activeClassicRun: updatedRun,
        };
      });
    } else {
      endClassicRunCleanly(classicRun, 'defeated');
    }
  };

  // ── ROGUELIKE EXPEDITION FLOW ──
  const syncRogueRun = (next: SavedRoguelikeRun | null) => {
    setRogueRun(next);
    commitRecords((prev) => ({
      ...prev,
      activeRoguelikeRun: next && next.phase !== 'SUMMARY' ? next : null,
    }));
  };

  const startRoguelikeExpedition = () => {
    if (!chosenDeckValidation.valid) {
      audio.cancel();
      setBannerNotice(chosenDeckValidation.errors[0] ?? 'Selected deck is not legal.');
      return;
    }
    audio.confirm();
    setNewlyEarnedAchievements([]);
    const diffCfg = ENDLESS_DIFFICULTIES[difficulty];
    const isolatedDeck: DeckDefinition = {
      ...chosenDeck,
      id: `temp_rogue_${Date.now()}`,
      mainDeck: [...chosenDeck.mainDeck],
      extraDeck: [...chosenDeck.extraDeck],
    };
    const fresh: SavedRoguelikeRun = {
      id: `rogue_${Date.now()}`,
      startedAt: new Date().toISOString(),
      difficulty,
      lpMode,
      stage: 1,
      act: 1,
      bosses: 0,
      gold: diffCfg.baseStartingGold,
      goldMultiplier: diffCfg.goldMultiplier,
      bankableDp: 0,
      baseDeckName: chosenDeck.name,
      runDeck: isolatedDeck,
      atkBonus: 0,
      bonusCards: 0,
      bonusLp: 0,
      reviveCharm: false,
      relicIds: [],
      routes: generateRoguelikeRoutes(1, difficulty, records),
      phase: 'MAP',
      activeRoute: null,
      draftChoices: [],
      shopInventory: [],
      eventResult: null,
    };
    syncRogueRun(fresh);
    setTab('roguelike');
    audio.startBgm('anime_deathcity');
  };

  const finishRoguelikeRun = (
    run: SavedRoguelikeRun,
    outcome: 'cleared' | 'defeated' | 'retired'
  ) => {
    const summaryRun: SavedRoguelikeRun = {
      ...run,
      phase: 'SUMMARY',
      outcome,
      activeRoute: null,
    };
    setRogueRun(summaryRun);
    const entry: RoguelikeRunRecord = {
      id: run.id,
      date: new Date().toLocaleDateString(),
      mode: 'roguelike',
      difficulty: run.difficulty,
      deckName: run.baseDeckName,
      highestStage: run.stage,
      actReached: run.act,
      bossesDefeated: run.bosses,
      highestOpponent: run.highestOpponentName,
      dpEarned: run.bankableDp,
      outcome,
    };
    commitRecords((prev) => {
      const diffBest = prev.roguelikeDifficultyBests[run.difficulty];
      return {
        ...prev,
        roguelikeBestStage: Math.max(prev.roguelikeBestStage, run.stage),
        roguelikeBestAct: Math.max(prev.roguelikeBestAct, run.act),
        roguelikeTotalRuns: prev.roguelikeTotalRuns + 1,
        roguelikeClears: prev.roguelikeClears + (outcome === 'cleared' ? 1 : 0),
        roguelikeBossWins: prev.roguelikeBossWins + run.bosses,
        roguelikeDifficultyBests: {
          ...prev.roguelikeDifficultyBests,
          [run.difficulty]: {
            bestWave: Math.max(diffBest.bestWave, run.stage),
            bestAct: Math.max(diffBest.bestAct, run.act),
            clears: diffBest.clears + (outcome === 'cleared' ? 1 : 0),
            bosses: diffBest.bosses + run.bosses,
          },
        },
        bankedDp: prev.bankedDp + run.bankableDp,
        activeRoguelikeRun: null,
        runHistory: [entry, ...prev.runHistory].slice(0, 24),
      };
    });
    audio.startBgm('anime_skys_the_limit');
  };

  const advanceRogueToNextWave = (run: SavedRoguelikeRun, patch: Partial<SavedRoguelikeRun> = {}) => {
    const nextWave = run.stage + 1;
    const nextAct = getActForWave(nextWave);
    const updated: SavedRoguelikeRun = {
      ...run,
      ...patch,
      stage: nextWave,
      act: nextAct,
      routes: generateRoguelikeRoutes(nextWave, run.difficulty, records),
      activeRoute: null,
      eventTitle: undefined,
      eventPrompt: undefined,
      eventChoices: undefined,
      eventResult: null,
      phase: 'MAP',
    };
    syncRogueRun(updated);
  };

  const handleEnterRogueRoute = (opt: SavedRoguelikeRoute) => {
    if (!rogueRun) return;
    audio.confirm();
    if (
      opt.kind === 'duel' ||
      opt.kind === 'elite' ||
      opt.kind === 'boss' ||
      opt.kind === 'rare' ||
      opt.kind === 'secret'
    ) {
      syncRogueRun({ ...rogueRun, activeRoute: opt, phase: 'DUEL' });
    } else if (opt.kind === 'shop') {
      syncRogueRun({
        ...rogueRun,
        activeRoute: opt,
        shopInventory: buildRoguelikeShopInventory(rogueRun),
        phase: 'SHOP',
      });
    } else if (opt.kind === 'rest') {
      syncRogueRun({ ...rogueRun, activeRoute: opt, phase: 'REST' });
    } else if (opt.kind === 'booster') {
      syncRogueRun({
        ...rogueRun,
        activeRoute: opt,
        gold: rogueRun.gold + 60,
        draftChoices: rollDraftChoices(rogueRun.runDeck, 3, true),
        phase: 'BOOSTER',
      });
    } else if (opt.kind === 'card_reward') {
      syncRogueRun({
        ...rogueRun,
        activeRoute: opt,
        bankableDp: rogueRun.bankableDp + opt.rewardDp,
        draftChoices: rollDraftChoices(rogueRun.runDeck, 3, true),
        phase: 'DRAFT',
      });
    } else if (opt.kind === 'event' || opt.kind === 'gamble') {
      const ev = buildRandomRogueEvent(opt.kind);
      syncRogueRun({
        ...rogueRun,
        activeRoute: opt,
        eventTitle: ev.title,
        eventPrompt: ev.prompt,
        eventChoices: ev.choices,
        eventResult: null,
        phase: opt.kind === 'gamble' ? 'GAMBLE' : 'EVENT',
      });
    }
  };

  const handleRogueDuelDone = (res: DuelResult) => {
    if (!rogueRun || !rogueRun.activeRoute) return;
    const route = rogueRun.activeRoute;
    const npc = pickNpc(route.npcId ?? 'syrus');
    if (!res.won) {
      finishRoguelikeRun(rogueRun, 'defeated');
      return;
    }

    const isBoss = route.kind === 'boss';
    const isRareOrSecret = route.kind === 'rare' || route.kind === 'secret';
    const isElite = route.kind === 'elite';
    const baseGold = isBoss ? 320 : isRareOrSecret ? 250 : isElite ? 210 : 125;
    const goldGain = Math.round(baseGold * rogueRun.goldMultiplier);
    const dpGain = route.rewardDp;
    const nextBosses = rogueRun.bosses + (isBoss ? 1 : 0);

    // Defeating Wave 15 Boss marks Act III Conquered and awards a relic + lets player inspect Summary or keep pushing if desired!
    if (isBoss && rogueRun.stage === 15) {
      const clearedRun: SavedRoguelikeRun = {
        ...rogueRun,
        bosses: nextBosses,
        gold: rogueRun.gold + goldGain,
        bankableDp: rogueRun.bankableDp + dpGain + 500,
        highestOpponentName: npc.name,
      };
      finishRoguelikeRun(clearedRun, 'cleared');
      return;
    }

    // Track boss/wave milestone in records immediately so Wave 5 / Wave 10 unlocks update live
    commitRecords((prev) => ({
      ...prev,
      roguelikeBestStage: Math.max(prev.roguelikeBestStage, rogueRun.stage),
      roguelikeBestAct: Math.max(prev.roguelikeBestAct, rogueRun.act),
      roguelikeBossWins: prev.roguelikeBossWins + (isBoss ? 1 : 0),
    }));

    syncRogueRun({
      ...rogueRun,
      bosses: nextBosses,
      gold: rogueRun.gold + goldGain,
      bankableDp: rogueRun.bankableDp + dpGain,
      highestOpponentName: npc.name,
      draftChoices: rollDraftChoices(rogueRun.runDeck, 3, isBoss || isElite || isRareOrSecret),
      phase: isRareOrSecret ? 'BOOSTER' : 'DRAFT',
    });
    audio.startBgm('anime_deathcity');
  };

  const handlePickDraftCard = (passcode: string | null) => {
    if (!rogueRun) return;
    audio.cursor();
    if (!passcode) {
      advanceRogueToNextWave(rogueRun, { gold: rogueRun.gold + 40 });
      return;
    }
    const inserted = addCardToRunDeck(rogueRun.runDeck, passcode);
    if (!inserted.added) {
      audio.cancel();
      setBannerNotice(inserted.reason ?? 'Could not add card.');
      return;
    }
    advanceRogueToNextWave(rogueRun, { runDeck: inserted.deck });
  };

  const handleBuyShopItem = (item: SavedRoguelikeShopItem, removePasscode?: string) => {
    if (!rogueRun || item.sold || rogueRun.gold < item.cost) {
      audio.cancel();
      return;
    }

    let nextRun: SavedRoguelikeRun = {
      ...rogueRun,
      gold: rogueRun.gold - item.cost,
      shopInventory: rogueRun.shopInventory.map((s) =>
        s.id === item.id ? { ...s, sold: true } : s
      ),
    };

    if (item.kind === 'relic' && item.relicId) {
      const relic = ROGUELIKE_RELICS.find((r) => r.id === item.relicId);
      if (!relic) return;
      nextRun = {
        ...nextRun,
        relicIds: [...nextRun.relicIds, relic.id],
        atkBonus: nextRun.atkBonus + (relic.atkBonus ?? 0),
        bonusCards: Math.min(3, nextRun.bonusCards + (relic.bonusCards ?? 0)),
        bonusLp: nextRun.bonusLp + (relic.bonusLp ?? 0),
        reviveCharm: nextRun.reviveCharm || Boolean(relic.reviveCharm),
        goldMultiplier: Number((nextRun.goldMultiplier + (relic.goldMultiplierBonus ?? 0)).toFixed(2)),
      };
    } else if (item.kind === 'card' && item.passcode) {
      const res = addCardToRunDeck(nextRun.runDeck, item.passcode);
      if (!res.added) {
        audio.cancel();
        setBannerNotice(res.reason ?? 'Card cannot be added.');
        return;
      }
      nextRun = { ...nextRun, runDeck: res.deck };
    } else if (item.kind === 'remove' && removePasscode) {
      const res = removeCardFromRunDeck(nextRun.runDeck, removePasscode, 'main');
      if (!res.removed) {
        audio.cancel();
        setBannerNotice(res.reason ?? 'Cannot remove card.');
        return;
      }
      nextRun = { ...nextRun, runDeck: res.deck };
    }

    audio.reward();
    syncRogueRun(nextRun);
  };

  const handleResolveRest = (
    choice: 'vitality' | 'atk_tune' | 'remove_card',
    removePasscode?: string
  ) => {
    if (!rogueRun) return;
    audio.reward();
    if (choice === 'vitality') {
      advanceRogueToNextWave(rogueRun, {
        bonusLp: rogueRun.bonusLp + 1000,
        gold: rogueRun.gold + 75,
      });
    } else if (choice === 'atk_tune') {
      advanceRogueToNextWave(rogueRun, {
        atkBonus: rogueRun.atkBonus + 200,
      });
    } else if (choice === 'remove_card' && removePasscode) {
      const res = removeCardFromRunDeck(rogueRun.runDeck, removePasscode, 'main');
      if (!res.removed) {
        audio.cancel();
        setBannerNotice(res.reason ?? 'Cannot remove card.');
        return;
      }
      advanceRogueToNextWave(rogueRun, { runDeck: res.deck });
    }
  };

  const handleResolveEventChoice = (choiceId: string) => {
    if (!rogueRun) return;
    audio.confirm();
    if (choiceId === 'ev_atk_brew') {
      syncRogueRun({
        ...rogueRun,
        atkBonus: rogueRun.atkBonus + 250,
        eventResult: 'You drank the Spirit Surge Elixir! All your monsters gain +250 ATK for this run.',
      });
    } else if (choiceId === 'ev_card_draw') {
      syncRogueRun({
        ...rogueRun,
        draftChoices: rollDraftChoices(rogueRun.runDeck, 3, true),
        phase: 'DRAFT',
      });
    } else if (choiceId === 'ev_dp_stash') {
      syncRogueRun({
        ...rogueRun,
        gold: rogueRun.gold + 180,
        bankableDp: rogueRun.bankableDp + 150,
        eventResult: 'Golden Alchemy Dust harvested! +180 Run Gold and +150 permanent DP.',
      });
    } else if (choiceId === 'ev_kuriboh') {
      if (!rogueRun.reviveCharm) {
        syncRogueRun({
          ...rogueRun,
          reviveCharm: true,
          eventResult: 'Winged Kuriboh joined your spirit bond! Survive lethal damage once per duel.',
        });
      } else {
        syncRogueRun({
          ...rogueRun,
          bonusLp: rogueRun.bonusLp + 1000,
          eventResult: 'Winged Kuriboh blessed your Vitality! Gained +1000 Max LP.',
        });
      }
    } else if (choiceId === 'ev_opening_hand') {
      syncRogueRun({
        ...rogueRun,
        bonusCards: Math.min(3, rogueRun.bonusCards + 1),
        eventResult: 'Heart of the Cards sharpened! +1 extra card in your opening hand.',
      });
    } else if (choiceId === 'ev_cash_out') {
      syncRogueRun({
        ...rogueRun,
        gold: rogueRun.gold + 220,
        bankableDp: rogueRun.bankableDp + 100,
        eventResult: 'Found an untouched stipend locker! +220 Run Gold and +100 permanent DP.',
      });
    } else if (choiceId === 'gamble_gold_double') {
      if (rogueRun.gold < 100) {
        syncRogueRun({
          ...rogueRun,
          eventResult: 'Insufficient Run Gold (100G needed), so the shrine returned +40G pity dust.',
          gold: rogueRun.gold + 40,
        });
        return;
      }
      const won = Math.random() < 0.5;
      if (won) {
        audio.reward();
        syncRogueRun({
          ...rogueRun,
          gold: rogueRun.gold + 240,
          bankableDp: rogueRun.bankableDp + 120,
          eventResult: 'SHINING HEADS! The Millennium Scale erupted with +240 Run Gold and +120 DP!',
        });
      } else {
        audio.cancel();
        syncRogueRun({
          ...rogueRun,
          gold: Math.max(0, rogueRun.gold - 100),
          eventResult: 'TAILS... The shrine claimed 100 Run Gold.',
        });
      }
    } else if (choiceId === 'gamble_kuriboh_pact') {
      const nextLp = rogueRun.bonusLp - 500;
      if (!rogueRun.reviveCharm) {
        syncRogueRun({
          ...rogueRun,
          bonusLp: nextLp,
          reviveCharm: true,
          eventResult: 'Pact sealed (-500 Max LP): Gained the Winged Kuriboh Charm!',
        });
      } else {
        syncRogueRun({
          ...rogueRun,
          bonusLp: nextLp,
          atkBonus: rogueRun.atkBonus + 250,
          eventResult: 'Pact sealed (-500 Max LP): Monsters gained +250 ATK!',
        });
      }
    } else {
      syncRogueRun({
        ...rogueRun,
        gold: rogueRun.gold + 75,
        eventResult: 'You collected +75 Run Gold safely from the shrine tray.',
      });
    }
  };

  // ── BOSS & CHALLENGE LAUNCHERS ──
  const launchBossChallenge = (boss: BossChallengeDef) => {
    if (!chosenDeckValidation.valid) {
      audio.cancel();
      setBannerNotice(chosenDeckValidation.errors[0] ?? 'Selected deck is not legal.');
      return;
    }
    audio.confirm();
    setSpecialDuel({
      kind: 'boss',
      id: boss.id,
      title: boss.title,
      npcId: boss.npcId,
      venueId: boss.venueId,
      lpMode,
      aiDifficulty: 'boss',
      bossDef: boss,
    });
  };

  const launchChallengeDuel = (ch: EndlessChallengeDef) => {
    const check = validateDeckForChallenge(chosenDeck, ch);
    if (!check.valid) {
      audio.cancel();
      setBannerNotice(check.errors[0] ?? 'Deck violates challenge rules.');
      return;
    }
    audio.confirm();
    setSpecialDuel({
      kind: 'challenge',
      id: ch.id,
      title: ch.title,
      npcId: ch.npcId,
      venueId: ch.venueId,
      lpMode: ch.lpMode,
      aiDifficulty: ch.aiDifficulty,
      challengeDef: ch,
    });
  };

  const handleSpecialDuelDone = (res: DuelResult) => {
    if (!specialDuel) return;
    const duelMeta = specialDuel;
    setSpecialDuel(null);
    audio.startBgm('anime_skys_the_limit');

    if (duelMeta.kind === 'boss' && duelMeta.bossDef) {
      const boss = duelMeta.bossDef;
      const firstClear = !records.defeatedBossIds.includes(boss.id);
      const gain = res.won ? (firstClear ? boss.firstClearDp : boss.rematchDp) : 0;
      const npc = pickNpc(boss.npcId);
      const entry: RoguelikeRunRecord = {
        id: `boss_${boss.id}_${Date.now()}`,
        date: new Date().toLocaleDateString(),
        mode: 'boss_challenge',
        deckName: chosenDeck.name,
        highestStage: 1,
        bossesDefeated: res.won ? 1 : 0,
        highestOpponent: npc.name,
        dpEarned: gain,
        outcome: res.won ? 'cleared' : 'defeated',
      };
      commitRecords((prev) => ({
        ...prev,
        defeatedBossIds: res.won
          ? Array.from(new Set([...prev.defeatedBossIds, boss.id]))
          : prev.defeatedBossIds,
        survivalBossWins: prev.survivalBossWins + (res.won ? 1 : 0),
        bankedDp: prev.bankedDp + gain,
        runHistory: [entry, ...prev.runHistory].slice(0, 24),
      }));
      setBannerNotice(
        res.won
          ? `Defeated ${npc.name}! +${gain} DP banked${firstClear ? ' (First Clear Bonus!)' : ''}.`
          : `${npc.name} held the Boss Gate — refine your deck and rematch anytime!`
      );
    } else if (duelMeta.kind === 'challenge' && duelMeta.challengeDef) {
      const ch = duelMeta.challengeDef;
      const npc = pickNpc(ch.npcId);
      const todayKey = getTodayDateKey();
      const alreadyClearedToday =
        ch.isDaily && records.completedChallenges[ch.id]?.lastCompletedDate === todayKey;
      const gain = res.won ? (alreadyClearedToday ? Math.round(ch.rewardDp * 0.4) : ch.rewardDp) : 0;

      const entry: RoguelikeRunRecord = {
        id: `chal_${ch.id}_${Date.now()}`,
        date: new Date().toLocaleDateString(),
        mode: ch.isDaily ? 'daily_challenge' : 'special_challenge',
        deckName: chosenDeck.name,
        highestStage: 1,
        bossesDefeated: res.won ? 1 : 0,
        highestOpponent: npc.name,
        dpEarned: gain,
        outcome: res.won ? 'cleared' : 'defeated',
      };
      commitRecords((prev) => {
        const existing = prev.completedChallenges[ch.id];
        const nextCompleted = res.won
          ? {
              ...prev.completedChallenges,
              [ch.id]: {
                count: (existing?.count ?? 0) + 1,
                lastCompletedDate: todayKey,
                bestTurns:
                  existing?.bestTurns != null
                    ? Math.min(existing.bestTurns, res.turns)
                    : res.turns,
              },
            }
          : prev.completedChallenges;
        return {
          ...prev,
          completedChallenges: nextCompleted,
          bankedDp: prev.bankedDp + gain,
          runHistory: [entry, ...prev.runHistory].slice(0, 24),
        };
      });
      setBannerNotice(
        res.won
          ? `${ch.title} Cleared! +${gain} DP earned.`
          : `${ch.title} failed against ${npc.name}. Try adjusting your strategy!`
      );
    }
  };

  // ── ACTIVE DUEL RENDERING (REAL DUEL ENGINE + TRADITIONAL CARDS + GOLD COIN) ──
  if (tab === 'classic' && classicRun && classicDuelOpen) {
    const match = getClassicOpponentForStage(classicRun.stage, classicRun.difficulty, records);
    const track: TrackId = match.isBoss
      ? 'anime_treachery'
      : classicRun.stage % 3 === 0
        ? 'anime_jet_set_run'
        : 'anime_time_make_history';
    return (
      <DuelArena
        playerName={playerName}
        playerAppearance={playerAppearance}
        playerDeck={classicRun.deck}
        opponentName={match.npc.name}
        opponentTitle={`${match.tier.label} · Stage ${classicRun.stage}`}
        opponentAppearance={match.npc.appearance}
        opponentDeck={getEndlessOpponentDeck(match.npc.id)}
        boardConfig={playerBoardConfig}
        opponentBoardConfig={getNpcBoardConfig(match.npc.id)}
        venueId={match.venueId}
        venueName={ARENA_VENUES[match.venueId].name}
        onOpenBoardEditor={onOpenBoardEditor}
        bgmTrack={track}
        modeBadge={`CLASSIC ENDLESS (${ENDLESS_DIFFICULTIES[classicRun.difficulty].label.toUpperCase()}) · STAGE ${classicRun.stage}`}
        modifiers={{
          startingLp: classicRun.lpMode,
          aiDifficulty: match.aiDifficulty,
        }}
        onComplete={handleClassicDuelDone}
      />
    );
  }

  if (tab === 'roguelike' && rogueRun && rogueRun.phase === 'DUEL' && rogueRun.activeRoute) {
    const route = rogueRun.activeRoute;
    const npc = pickNpc(route.npcId ?? 'syrus');
    const isBoss = route.kind === 'boss';
    const isElite = route.kind === 'elite' || route.kind === 'rare' || route.kind === 'secret';
    return (
      <DuelArena
        playerName={playerName}
        playerAppearance={playerAppearance}
        playerDeck={rogueRun.runDeck}
        opponentName={npc.name}
        opponentTitle={
          isBoss
            ? `ACT ${rogueRun.act} BOSS · WAVE ${rogueRun.stage}`
            : route.kind === 'rare' || route.kind === 'secret'
              ? `SECRET CHALLENGER · WAVE ${rogueRun.stage}`
              : isElite
                ? `ELITE RIVAL · WAVE ${rogueRun.stage}`
                : `EXPEDITION WAVE ${rogueRun.stage}`
        }
        opponentAppearance={npc.appearance}
        opponentDeck={getEndlessOpponentDeck(npc.id)}
        boardConfig={playerBoardConfig}
        opponentBoardConfig={getNpcBoardConfig(npc.id)}
        venueId={route.venueId}
        venueName={route.venueId ? ARENA_VENUES[route.venueId].name : undefined}
        onOpenBoardEditor={onOpenBoardEditor}
        bgmTrack={isBoss ? 'anime_treachery' : isElite ? 'anime_clavar_la_espada' : 'anime_reach_out_truth'}
        modeBadge={`ROGUELIKE EXPEDITION · ACT ${rogueRun.act} WAVE ${rogueRun.stage}`}
        modifiers={{
          startingLp: rogueRun.lpMode,
          playerAtkBonus: rogueRun.atkBonus,
          playerBonusCards: rogueRun.bonusCards,
          playerBonusLp: rogueRun.bonusLp,
          playerReviveOnce: rogueRun.reviveCharm,
          aiDifficulty: isBoss ? 'boss' : isElite ? 'rival' : 'academy',
        }}
        onComplete={handleRogueDuelDone}
      />
    );
  }

  if (specialDuel) {
    const npc = pickNpc(specialDuel.npcId);
    return (
      <DuelArena
        playerName={playerName}
        playerAppearance={playerAppearance}
        playerDeck={chosenDeck}
        opponentName={npc.name}
        opponentTitle={specialDuel.title}
        opponentAppearance={npc.appearance}
        opponentDeck={getEndlessOpponentDeck(npc.id)}
        boardConfig={playerBoardConfig}
        opponentBoardConfig={getNpcBoardConfig(npc.id)}
        venueId={specialDuel.venueId}
        venueName={ARENA_VENUES[specialDuel.venueId].name}
        onOpenBoardEditor={onOpenBoardEditor}
        bgmTrack={specialDuel.kind === 'boss' ? 'anime_treachery' : 'anime_clavar_la_espada'}
        modeBadge={specialDuel.title.toUpperCase()}
        modifiers={{
          startingLp: specialDuel.lpMode,
          aiDifficulty: specialDuel.aiDifficulty,
        }}
        onComplete={handleSpecialDuelDone}
      />
    );
  }

  const dailyValidation = validateDeckForChallenge(chosenDeck, dailyChallenge);
  const dailyClearedToday =
    records.completedChallenges[dailyChallenge.id]?.lastCompletedDate === getTodayDateKey();

  return (
    <div className="fixed inset-0 z-40 bg-[#050d1f] flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="gba-frame max-w-5xl w-full h-[calc(100dvh-1rem)] sm:h-[calc(100dvh-2rem)] flex flex-col overflow-hidden text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 sm:py-3 border-b-3 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet shrink-0" aria-hidden="true" />
            <span className="font-pixel text-[10px] sm:text-sm text-[#fff0a8] truncate">
              ENDLESS MODE HUB · TOURNAMENT &amp; EXPEDITION
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                audio.cursor();
                setTitleVaultOpen(true);
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <Award className="w-3 h-3 text-[#ca8a04]" /> TITLES
            </button>
            <button
              type="button"
              onClick={() => {
                audio.cursor();
                onOpenBoardEditor();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <Palette className="w-3 h-3 text-[#0f766e]" /> BOARD
            </button>
            <button
              type="button"
              onClick={() => {
                audio.cursor();
                setDeckRefreshTick((t) => t + 1);
                onOpenDeckBuilder();
              }}
              className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <Layers className="w-3 h-3" /> DECKS
            </button>
            <button
              type="button"
              onClick={() => {
                audio.cancel();
                onExit();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" /> BACK
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#1b3b66] border-b-2 border-[#142342] px-3 py-2 flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              { id: 'hub', label: 'OVERVIEW', icon: Sparkles },
              { id: 'classic', label: 'CLASSIC TOURNAMENT', icon: Flame },
              { id: 'roguelike', label: 'ROGUELIKE EXPEDITION', icon: Compass },
              { id: 'bosses', label: 'BOSS CHALLENGES', icon: Crown },
              { id: 'challenges', label: 'DAILY & SPECIAL', icon: Calendar },
              { id: 'records', label: 'RECORDS & UNLOCKS', icon: Trophy },
              { id: 'history', label: 'RUN HISTORY', icon: History },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  audio.cursor();
                  setTab(item.id);
                }}
                className={`px-2.5 py-1.5 font-pixel text-[8.5px] sm:text-[9px] border-2 flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#e8b931] text-[#142342] border-[#142342]'
                    : 'bg-[#0f2342] text-sky-100 border-[#38598a] hover:bg-[#163460]'
                }`}
              >
                <Icon className="w-3 h-3" /> {item.label}
              </button>
            );
          })}
        </div>

        {bannerNotice && (
          <div className="bg-[#fef9c3] border-b-2 border-[#ca8a04] px-4 py-2 flex items-center justify-between gap-2 text-xs text-[#713f12] font-bold shrink-0">
            <span>★ {bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              className="px-2 py-0.5 bg-[#713f12] text-[#fef9c3] font-pixel text-[8px] shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* Scrollable Content Region */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* ── TAB 1: OVERVIEW HUB ── */}
        {tab === 'hub' && (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Key Endless Stats */}
            <div className="gba-inset p-3 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div>
                <div className="text-[10px] font-bold text-[#4b5a75]">CLASSIC BEST</div>
                <div className="font-mono-num text-sm font-bold text-[#1b3b66]">
                  STAGE {records.survivalBestStage}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-[#4b5a75]">BEST STREAK</div>
                <div className="font-mono-num text-sm font-bold text-[#c9232c]">
                  {records.survivalBestStreak} WINS
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-[#4b5a75]">EXPEDITION BEST</div>
                <div className="font-mono-num text-sm font-bold text-[#6b21a8]">
                  WAVE {records.roguelikeBestStage} (ACT {records.roguelikeBestAct})
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-[#4b5a75]">BOSSES SLAIN</div>
                <div className="font-mono-num text-sm font-bold text-[#0f766e]">
                  {records.defeatedBossIds.length}/{ENDLESS_BOSS_CHALLENGES.length}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold text-[#4b5a75]">BANKED DP</div>
                <div className="font-mono-num text-sm font-bold text-[#a67a12]">
                  {records.bankedDp} DP
                </div>
              </div>
            </div>

            {/* Active Run Resume Banners */}
            {(classicRun || (rogueRun && rogueRun.phase !== 'SUMMARY')) && (
              <div className="grid sm:grid-cols-2 gap-3">
                {classicRun && (
                  <div className="border-2 border-[#c2410c] bg-[#fff7ed] p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-pixel text-[9.5px] text-[#9a3412]">
                        SAVED CLASSIC RUN IN PROGRESS
                      </div>
                      <div className="text-xs text-[#7c2d12]">
                        Stage {classicRun.stage} · {classicRun.streak} Streak ·{' '}
                        {ENDLESS_DIFFICULTIES[classicRun.difficulty].label}
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTab('classic')}
                        className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8.5px]"
                      >
                        RESUME
                      </button>
                      <button
                        type="button"
                        onClick={() => endClassicRunCleanly(classicRun, 'retired')}
                        className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8.5px]"
                      >
                        END
                      </button>
                    </div>
                  </div>
                )}

                {rogueRun && rogueRun.phase !== 'SUMMARY' && (
                  <div className="border-2 border-[#6b21a8] bg-[#faf5ff] p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-pixel text-[9.5px] text-[#581c87]">
                        SAVED EXPEDITION RUN IN PROGRESS
                      </div>
                      <div className="text-xs text-[#6b21a8]">
                        Act {rogueRun.act} Wave {rogueRun.stage} · {rogueRun.gold}G ·{' '}
                        {rogueRun.runDeck.mainDeck.length} Cards
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTab('roguelike')}
                        className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8.5px]"
                      >
                        RESUME
                      </button>
                      <button
                        type="button"
                        onClick={() => finishRoguelikeRun(rogueRun, 'retired')}
                        className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8.5px]"
                      >
                        RETIRE
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Global Loadout: Difficulty, LP & Deck Validation */}
            <div className="gba-inset p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-pixel text-[10px] text-[#1b3b66]">
                  RUN SETUP · DIFFICULTY &amp; STARTING DECK
                </span>
                <div className="flex items-center gap-1.5 text-[10px] font-pixel">
                  <button
                    type="button"
                    onClick={() => setLpMode(4000)}
                    className={`px-2 py-1 border-2 ${
                      lpMode === 4000
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-white text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    4000 LP (GX)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLpMode(8000)}
                    className={`px-2 py-1 border-2 ${
                      lpMode === 8000
                        ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                        : 'bg-white text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    8000 LP (TCG)
                  </button>
                </div>
              </div>

              {/* Difficulty Cards */}
              <div className="grid sm:grid-cols-3 gap-2">
                {(['normal', 'hard', 'unbound'] as const).map((diffId) => {
                  const cfg = ENDLESS_DIFFICULTIES[diffId];
                  const active = difficulty === diffId;
                  return (
                    <button
                      key={diffId}
                      type="button"
                      onClick={() => {
                        audio.cursor();
                        setDifficulty(diffId);
                      }}
                      className={`p-2.5 text-left border-2 transition-transform cursor-pointer ${
                        active
                          ? 'bg-[#142342] text-white border-[#e8b931] -translate-y-0.5'
                          : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-pixel text-[9.5px]">{cfg.label}</span>
                        <span className="font-pixel text-[7.5px] text-[#eab308]">{cfg.badge}</span>
                      </div>
                      <p className="text-[10.5px] opacity-85 mt-1">{cfg.summary}</p>
                    </button>
                  );
                })}
              </div>

              {/* Deck Selector */}
              <div className="flex flex-wrap gap-1.5">
                {decks.map((d) => {
                  const val = validateDeckDefinition(d, 'casual');
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        audio.cursor();
                        setSelectedDeckId(d.id);
                      }}
                      className={`px-2.5 py-1.5 text-left border-2 transition-transform cursor-pointer ${
                        selectedDeckId === d.id
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342] -translate-y-0.5'
                          : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      <div className="font-pixel text-[9px] flex items-center gap-1">
                        {d.name}
                        {!val.valid && <ShieldAlert className="w-3 h-3 text-rose-400" />}
                      </div>
                      <div className="text-[9px] opacity-85">
                        {d.mainDeck.length} Main · {d.extraDeck.length} Fusion
                      </div>
                    </button>
                  );
                })}
              </div>

              {!chosenDeckValidation.valid && (
                <div className="border-2 border-[#dc2626] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b] font-bold">
                  Deck Legality Error: {chosenDeckValidation.errors[0]}
                </div>
              )}
            </div>

            {/* 4 Featured Modes */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="border-3 border-[#142342] bg-[#10203d] text-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-pixel text-xs text-[#fef08a] flex items-center gap-2 mb-1">
                    <Flame className="w-4 h-4 text-[#f97316]" /> CLASSIC ENDLESS TOURNAMENT
                  </div>
                  <p className="text-xs text-sky-100/90 leading-relaxed">
                    Climb an infinite ladder: Academy Students, Dorm Champions, Rivals, Pro
                    Duelists, Tournament Champions, Unlockable Challengers &amp; Milestone Bosses
                    every 5 stages. Equal LP rules — pure strategy!
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={startClassicTournament}
                    className="gba-btn gba-btn-gold flex-1 py-2.5 font-pixel text-[10px] flex items-center justify-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" /> START CLASSIC RUN
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('classic')}
                    className="gba-btn gba-btn-cream px-3 py-2.5 font-pixel text-[9px]"
                  >
                    TIERS
                  </button>
                </div>
              </div>

              <div className="border-3 border-[#142342] bg-[#211238] text-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-pixel text-xs text-[#fef08a] flex items-center gap-2 mb-1">
                    <Compass className="w-4 h-4 text-[#c084fc]" /> ROGUELIKE EXPEDITION
                  </div>
                  <p className="text-xs text-purple-100/90 leading-relaxed">
                    PokéRogue-inspired multi-act expedition! Pick branching risk/reward routes, open
                    TCG boosters, buy relics &amp; card singles with Run Gold, tune or thin your
                    temporary Run Deck, and battle Act Bosses.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={startRoguelikeExpedition}
                    className="gba-btn gba-btn-blue flex-1 py-2.5 font-pixel text-[10px] flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" /> LAUNCH EXPEDITION
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('roguelike')}
                    className="gba-btn gba-btn-cream px-3 py-2.5 font-pixel text-[9px]"
                  >
                    RULES
                  </button>
                </div>
              </div>

              <div className="border-3 border-[#142342] bg-[#2b0f1b] text-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-pixel text-xs text-[#fde047] flex items-center gap-2 mb-1">
                    <Crown className="w-4 h-4 text-[#facc15]" /> BOSS CHALLENGES (
                    {records.defeatedBossIds.length}/{ENDLESS_BOSS_CHALLENGES.length})
                  </div>
                  <p className="text-xs text-rose-100/90 leading-relaxed">
                    Challenge Duel Academy Dorm Bosses, Shadow Riders, Millennium Guardians, and
                    Cael Voss Unbound directly inside themed Championship Venues for huge DP bounties.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('bosses')}
                  className="gba-btn gba-btn-red w-full py-2 font-pixel text-[10px]"
                >
                  ENTER BOSS ARENA ▶
                </button>
              </div>

              <div className="border-3 border-[#142342] bg-[#0f2a2b] text-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-pixel text-xs text-[#a7f3d0] flex items-center gap-2 mb-1">
                    <Calendar className="w-4 h-4 text-[#34d399]" /> TODAY&apos;S DAILY CHALLENGE
                  </div>
                  <p className="text-xs text-emerald-100/90 leading-relaxed">
                    <strong>{dailyChallenge.title}</strong> — {dailyChallenge.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('challenges')}
                  className="gba-btn gba-btn-emerald w-full py-2 font-pixel text-[10px]"
                >
                  VIEW DAILY &amp; SPECIAL TRIALS ▶
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: CLASSIC ENDLESS TOURNAMENT ── */}
        {tab === 'classic' && (
          <div className="p-4 sm:p-5 space-y-4">
            {classicRun && !classicDuelOpen ? (
              <div className="text-center space-y-4 py-2">
                {(() => {
                  const nextMatch = getClassicOpponentForStage(
                    classicRun.stage,
                    classicRun.difficulty,
                    records
                  );
                  return (
                    <>
                      <div className="font-pixel text-sm text-[#1b3b66]">
                        CLASSIC STAGE {classicRun.stage} READY (
                        {ENDLESS_DIFFICULTIES[classicRun.difficulty].label.toUpperCase()})
                      </div>
                      <div className="flex justify-center">
                        <div className="p-2 bg-[#0e1e38] border-2 border-[#142342]">
                          <DuelSpriteCanvas
                            appearance={nextMatch.npc.appearance}
                            pose="stance"
                            scale={2}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="font-pixel text-xs text-[#142342]">
                          {nextMatch.npc.name}{' '}
                          {nextMatch.isBoss && (
                            <span className="text-[#c9232c]">★ MILESTONE BOSS</span>
                          )}
                        </div>
                        <div className="text-xs text-[#4b5a75]">
                          Tier: <strong>{nextMatch.tier.label}</strong> · Venue:{' '}
                          <strong>{ARENA_VENUES[nextMatch.venueId].name}</strong> · Reward:{' '}
                          <strong className="text-[#a67a12]">+{nextMatch.dpReward} DP</strong>
                        </div>
                      </div>
                      <div className="gba-inset p-3 grid grid-cols-3 gap-2 font-mono-num text-xs max-w-md mx-auto">
                        <div>
                          <div className="text-[9px] text-[#5b667d]">STREAK</div>
                          <div className="font-bold">{classicRun.streak}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-[#5b667d]">BOSSES</div>
                          <div className="font-bold">{classicRun.bosses}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-[#5b667d]">DP EARNED</div>
                          <div className="font-bold text-[#a67a12]">+{classicRun.dpEarned}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setClassicDuelOpen(true)}
                          className="gba-btn gba-btn-gold px-6 py-2.5 font-pixel text-xs flex items-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5" /> BEGIN STAGE {classicRun.stage} ▶
                        </button>
                        <button
                          type="button"
                          onClick={() => endClassicRunCleanly(classicRun, 'retired')}
                          className="gba-btn gba-btn-cream px-4 py-2.5 font-pixel text-xs"
                        >
                          RETIRE &amp; BANK RUN
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : classicEndedSummary ? (
              <div className="p-4 text-center space-y-4">
                <Trophy className="w-9 h-9 text-[#eab308] mx-auto" />
                <div className="font-pixel text-sm text-[#1b3b66]">
                  CLASSIC RUN COMPLETE
                </div>
                <div className="gba-inset p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num text-xs max-w-xl mx-auto">
                  <div>
                    <div className="text-[9px] text-[#5b667d]">STAGE REACHED</div>
                    <div className="font-bold">Stage {classicEndedSummary.stage}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#5b667d]">STREAK</div>
                    <div className="font-bold">{classicEndedSummary.streak} Wins</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#5b667d]">BOSSES</div>
                    <div className="font-bold">{classicEndedSummary.bosses}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#5b667d]">BANKED DP</div>
                    <div className="font-bold text-[#a67a12]">+{classicEndedSummary.dpEarned}</div>
                  </div>
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={startClassicTournament}
                    className="gba-btn gba-btn-gold px-6 py-2.5 font-pixel text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> PLAY AGAIN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClassicEndedSummary(null);
                      setTab('hub');
                    }}
                    className="gba-btn gba-btn-cream px-4 py-2.5 font-pixel text-xs"
                  >
                    HUB
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-xs text-[#1b3b66]">
                      CLASSIC ENDLESS TOURNAMENT LADDER
                    </div>
                    <p className="text-xs text-[#4b5a75]">
                      Difficulty adjusts tier pacing &amp; DP payout with zero unfair opponent LP
                      inflation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startClassicTournament}
                    className="gba-btn gba-btn-gold px-5 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" /> START ({ENDLESS_DIFFICULTIES[difficulty].label.toUpperCase()})
                  </button>
                </div>

                {/* Per-Difficulty Personal Bests */}
                <div className="grid sm:grid-cols-3 gap-3">
                  {(['normal', 'hard', 'unbound'] as const).map((diffId) => {
                    const best = records.classicDifficultyBests[diffId];
                    return (
                      <div key={diffId} className="gba-inset p-3 space-y-1">
                        <div className="font-pixel text-[9.5px] text-[#1b3b66]">
                          {ENDLESS_DIFFICULTIES[diffId].label}
                        </div>
                        <div className="font-mono-num text-xs">
                          Best Stage: <strong>{best.bestStage}</strong> · Best Streak:{' '}
                          <strong>{best.bestStreak}</strong>
                        </div>
                        <div className="font-mono-num text-[11px] text-[#4b5a75]">
                          Wins: {best.wins} · Bosses: {best.bosses}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Tier Progression Breakdown */}
                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-[9.5px] text-[#1b3b66]">
                    OPPONENT PROGRESSION TIERS
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    {CLASSIC_TIERS.map((t, idx) => (
                      <div
                        key={t.id}
                        className="bg-white/75 border border-[#96a4bd] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-pixel text-[9px] text-[#142342]">
                            TIER {idx + 1}: {t.label.toUpperCase()}
                          </div>
                          <div className="text-[11px] text-[#4b5a75]">
                            {t.npcIds.map((id) => pickNpc(id).name).slice(0, 3).join(', ')}...
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-[#26568f] shrink-0">
                          {ARENA_VENUES[t.venueId].name.split(' ')[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: ROGUELIKE EXPEDITION ── */}
        {tab === 'roguelike' &&
          (rogueRun ? (
            <EndlessExpeditionView
              run={rogueRun}
              newlyEarnedAchievementTitles={newlyEarnedAchievements}
              onEnterRoute={handleEnterRogueRoute}
              onPickDraftCard={handlePickDraftCard}
              onBuyShopItem={handleBuyShopItem}
              onLeaveShop={() => advanceRogueToNextWave(rogueRun)}
              onResolveRest={handleResolveRest}
              onResolveEventChoice={handleResolveEventChoice}
              onFinishEvent={() => advanceRogueToNextWave(rogueRun)}
              onRetire={() => finishRoguelikeRun(rogueRun, 'retired')}
              onPlayAgain={startRoguelikeExpedition}
              onReturnToHub={() => {
                setRogueRun(null);
                setTab('hub');
              }}
            />
          ) : (
            <div className="p-4 sm:p-5 space-y-4">
              <div className="border-3 border-[#142342] bg-[#211238] text-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-pixel text-xs sm:text-sm text-[#fef08a] flex items-center gap-2">
                      <Compass className="w-4 h-4 text-[#c084fc]" /> POKÉROGUE-INSPIRED EXPEDITION
                    </div>
                    <p className="text-xs text-purple-100/90 mt-1">
                      Build your temporary Run Deck wave-by-wave across 3 Acts (Waves 1–15) plus
                      Unbound Endless Overdrive (Wave 16+). All drafted cards and relics stay
                      isolated inside this run!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startRoguelikeExpedition}
                    className="gba-btn gba-btn-gold px-5 py-2.5 font-pixel text-xs"
                  >
                    START EXPEDITION ▶
                  </button>
                </div>
                <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-purple-400/25 text-xs">
                  <div className="bg-black/30 p-2.5 border border-purple-400/30">
                    <div className="font-pixel text-[9px] text-[#fde047]">BRANCHING NODES</div>
                    <p className="text-[11px] text-purple-100/85 mt-1">
                      Choose between Standard Clashes, High-Risk Elites, Rare Challengers, Shops,
                      Boosters, Rest Camps, Shrines &amp; Boss Gates.
                    </p>
                  </div>
                  <div className="bg-black/30 p-2.5 border border-purple-400/30">
                    <div className="font-pixel text-[9px] text-[#86efac]">REAL TCG DRAFTING</div>
                    <p className="text-[11px] text-purple-100/85 mt-1">
                      Draft cards from the 3,239-card database or thin weak cards in shops/camps.
                      3-copy limits &amp; Extra Deck rules stay enforced.
                    </p>
                  </div>
                  <div className="bg-black/30 p-2.5 border border-purple-400/30">
                    <div className="font-pixel text-[9px] text-[#7dd3fc]">RUN RELICS &amp; GOLD</div>
                    <p className="text-[11px] text-purple-100/85 mt-1">
                      Spend temporary Run Gold on relics (+ATK, +Opening Hand, +Max LP, Kuriboh
                      Charm, Gold Multiplier) that reset on run end.
                    </p>
                  </div>
                </div>
              </div>

              {/* Difficulty PBs */}
              <div className="grid sm:grid-cols-3 gap-3">
                {(['normal', 'hard', 'unbound'] as const).map((diffId) => {
                  const best = records.roguelikeDifficultyBests[diffId];
                  return (
                    <div key={diffId} className="gba-inset p-3 space-y-1">
                      <div className="font-pixel text-[9.5px] text-[#6b21a8]">
                        {ENDLESS_DIFFICULTIES[diffId].label}
                      </div>
                      <div className="font-mono-num text-xs">
                        Best Wave: <strong>{best.bestWave}</strong> (Act {best.bestAct})
                      </div>
                      <div className="font-mono-num text-[11px] text-[#4b5a75]">
                        Act III Clears: {best.clears} · Bosses: {best.bosses}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

        {/* ── TAB 4: BOSS CHALLENGES ── */}
        {tab === 'bosses' && (
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-pixel text-xs text-[#1b3b66]">
                  ENDLESS BOSS CHALLENGES ({records.defeatedBossIds.length}/
                  {ENDLESS_BOSS_CHALLENGES.length} CLEARED)
                </div>
                <p className="text-xs text-[#4b5a75]">
                  Fight major Duel Academy, Shadow Rider, and Unbound Apex Bosses directly using
                  your active deck ({chosenDeck.name}).
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {ENDLESS_BOSS_CHALLENGES.map((boss) => {
                const npc = pickNpc(boss.npcId);
                const unlocked = boss.isUnlocked(records);
                const defeated = records.defeatedBossIds.includes(boss.id);
                const venue = ARENA_VENUES[boss.venueId];

                return (
                  <div
                    key={boss.id}
                    className={`border-2 p-3 flex flex-col justify-between gap-3 ${
                      unlocked
                        ? 'bg-[#111c36] text-white border-[#142342]'
                        : 'bg-[#ebe4cb] text-[#4b5a75] border-[#96a4bd]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 bg-black/30 border border-white/15 shrink-0">
                        <DuelSpriteCanvas appearance={npc.appearance} pose="stance" scale={1.35} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-pixel text-[8px] text-[#facc15]">
                            {boss.tier.toUpperCase()}
                          </span>
                          {defeated && (
                            <span className="text-[10px] font-bold text-[#86efac] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> CLEARED
                            </span>
                          )}
                        </div>
                        <div className="font-pixel text-[10px] mt-0.5 truncate">{boss.title}</div>
                        <div className="text-[11px] opacity-85 mt-1">{boss.strategyTip}</div>
                        <div className="text-[10px] opacity-75 mt-1">
                          Venue: {venue.name} · Payout:{' '}
                          <strong>
                            +{defeated ? boss.rematchDp : boss.firstClearDp} DP
                          </strong>
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => launchBossChallenge(boss)}
                        className={`gba-btn w-full py-2 font-pixel text-[9.5px] ${
                          defeated ? 'gba-btn-cream' : 'gba-btn-gold'
                        }`}
                      >
                        {defeated ? 'REMATCH BOSS ▶' : 'CHALLENGE BOSS ▶'}
                      </button>
                    ) : (
                      <div className="px-2.5 py-1.5 bg-black/10 border border-[#96a4bd] text-[10.5px] font-bold flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        {boss.unlockHint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TAB 5: DAILY & SPECIAL CHALLENGES ── */}
        {tab === 'challenges' && (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                Active Deck Checked Against Rules: <strong>{chosenDeck.name}</strong> (
                {chosenDeck.mainDeck.length} Main / {chosenDeck.extraDeck.length} Fusion)
              </span>
              <button
                type="button"
                onClick={() => {
                  setDeckRefreshTick((t) => t + 1);
                  onOpenDeckBuilder();
                }}
                className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[8.5px]"
              >
                EDIT DECKS
              </button>
            </div>

            {/* Today's Daily Challenge */}
            <div className="border-3 border-[#142342] bg-[#0f292a] text-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-pixel text-[9px] text-[#6ee7b7]">
                    DAILY ROTATION ({dailyChallenge.dateKey})
                  </div>
                  <div className="font-pixel text-xs sm:text-sm text-[#fef08a] mt-0.5">
                    {dailyChallenge.title}
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-black/35 border border-[#34d399] font-mono-num text-xs font-bold text-[#a7f3d0]">
                  +{dailyChallenge.rewardDp} DP · {dailyChallenge.lpMode} LP
                </span>
              </div>
              <p className="text-xs text-emerald-100/90">
                Opponent: <strong>{pickNpc(dailyChallenge.npcId).name}</strong> ·{' '}
                {dailyChallenge.subtitle}
              </p>

              {!dailyValidation.valid && (
                <div className="bg-rose-950/90 border border-rose-400 p-2.5 text-xs text-rose-100 space-y-1">
                  <div className="font-bold">Selected deck does not satisfy today&apos;s rule:</div>
                  {dailyValidation.errors.slice(0, 3).map((err, i) => (
                    <div key={i}>• {err}</div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-emerald-200 font-bold">
                  {dailyClearedToday ? '★ Cleared Today (Replayable for 40% DP)' : 'Ready to Attempt'}
                </span>
                <button
                  type="button"
                  disabled={!dailyValidation.valid}
                  onClick={() => launchChallengeDuel(dailyChallenge)}
                  className="gba-btn gba-btn-gold px-5 py-2 font-pixel text-[10px] disabled:opacity-45"
                >
                  START DAILY CHALLENGE ▶
                </button>
              </div>
            </div>

            {/* Special Challenges */}
            <div className="space-y-2">
              <div className="font-pixel text-xs text-[#1b3b66]">SPECIAL CHALLENGE TRIALS</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {SPECIAL_CHALLENGES.map((ch) => {
                  const val = validateDeckForChallenge(chosenDeck, ch);
                  const cleared = Boolean(records.completedChallenges[ch.id]);
                  const npc = pickNpc(ch.npcId);
                  return (
                    <div
                      key={ch.id}
                      className="gba-inset p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-pixel text-[9.5px] text-[#1b3b66]">{ch.title}</span>
                          {cleared && (
                            <span className="text-[10px] font-bold text-[#15803d]">★ CLEARED</span>
                          )}
                        </div>
                        <div className="text-xs text-[#4b5a75] mt-1">
                          vs. <strong>{npc.name}</strong> ({ch.lpMode} LP) · +{ch.rewardDp} DP
                        </div>
                        <p className="text-xs text-[#142342] mt-1">{ch.subtitle}</p>
                        {!val.valid && (
                          <div className="mt-2 text-[11px] font-bold text-[#b91c1c]">
                            Rule Violation: {val.errors[0]}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!val.valid}
                        onClick={() => launchChallengeDuel(ch)}
                        className="gba-btn gba-btn-steel w-full py-2 font-pixel text-[9.5px] disabled:opacity-45"
                      >
                        {cleared ? 'REPLAY TRIAL ▶' : 'ENTER TRIAL ▶'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 6: RECORDS, UNLOCKABLES & ACHIEVEMENTS ── */}
        {tab === 'records' && (
          <div className="p-4 sm:p-5 space-y-5">
            {/* Lifetime Summary */}
            <div className="gba-inset p-3.5 space-y-2">
              <div className="font-pixel text-xs text-[#1b3b66]">ENDLESS LIFETIME RECORDS</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[#4b5a75]">Classic Total Wins:</span>{' '}
                  <strong>{records.survivalTotalWins}</strong>
                </div>
                <div>
                  <span className="text-[#4b5a75]">Classic Boss Wins:</span>{' '}
                  <strong>{records.survivalBossWins}</strong>
                </div>
                <div>
                  <span className="text-[#4b5a75]">Highest Opponent:</span>{' '}
                  <strong>{records.classicHighestOpponent ?? '—'}</strong>
                </div>
                <div>
                  <span className="text-[#4b5a75]">Expedition Clears:</span>{' '}
                  <strong>{records.roguelikeClears}</strong>
                </div>
              </div>
            </div>

            {/* Unlockable Opponents */}
            <div className="space-y-2">
              <div className="font-pixel text-xs text-[#1b3b66]">
                UNLOCKABLE OPPONENTS (
                {UNLOCKABLE_OPPONENTS.filter((u) => u.isUnlocked(records)).length}/
                {UNLOCKABLE_OPPONENTS.length})
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {UNLOCKABLE_OPPONENTS.map((op) => {
                  const unlocked = op.isUnlocked(records);
                  const npc = pickNpc(op.npcId);
                  return (
                    <div
                      key={op.npcId}
                      className={`border-2 p-2.5 flex items-center gap-3 ${
                        unlocked
                          ? 'bg-[#ecfdf5] border-[#15803d] text-[#14532d]'
                          : 'bg-[#f7f3e3] border-[#96a4bd] text-[#4b5a75]'
                      }`}
                    >
                      <div className="p-1 bg-[#0e1e38] border border-[#142342] shrink-0">
                        <DuelSpriteCanvas appearance={npc.appearance} pose="stance" scale={1.1} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel text-[9.5px] flex items-center gap-1">
                          {unlocked ? (
                            <Unlock className="w-3.5 h-3.5 text-[#15803d]" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#64748b]" />
                          )}
                          {op.codename}
                        </div>
                        <div className="text-[10.5px] font-bold">{op.tierLabel}</div>
                        <div className="text-[10.5px] opacity-85">{op.unlockRequirementText}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Achievements & Prize Cards */}
            <div className="space-y-2">
              <div className="font-pixel text-xs text-[#1b3b66]">
                ACHIEVEMENTS &amp; MILESTONE REWARDS (
                {Object.keys(records.achievements).length}/{ENDLESS_ACHIEVEMENTS.length})
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {ENDLESS_ACHIEVEMENTS.map((ach) => {
                  const earnedAt = records.achievements[ach.id];
                  const prizeCard = ach.rewardCardPasscode
                    ? CARD_BY_PASSCODE[ach.rewardCardPasscode]
                    : undefined;
                  return (
                    <div
                      key={ach.id}
                      className={`border-2 p-3 flex items-start justify-between gap-2 ${
                        earnedAt
                          ? 'bg-[#fefce8] border-[#ca8a04]'
                          : 'bg-[#f7f3e3] border-[#96a4bd] opacity-75'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-pixel text-[9.5px] text-[#142342] flex items-center gap-1.5">
                          <Award
                            className={`w-3.5 h-3.5 ${
                              earnedAt ? 'text-[#ca8a04]' : 'text-[#64748b]'
                            }`}
                          />
                          {ach.title}
                        </div>
                        <p className="text-[11px] text-[#4b5a75]">{ach.desc}</p>
                        <div className="text-[10px] font-bold text-[#a67a12]">
                          Reward: +{ach.rewardDp} DP
                          {prizeCard ? ` · Card Prize: ${prizeCard.name}` : ''}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="font-pixel text-[8px]">
                          {earnedAt ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                        {prizeCard && (
                          <button
                            type="button"
                            onClick={() => setInspectCard(getCard(prizeCard.passcode))}
                            className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[7.5px]"
                          >
                            PRIZE CARD
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 7: RUN HISTORY ── */}
        {tab === 'history' && (
          <div className="p-4 sm:p-5 space-y-3">
            <div className="font-pixel text-xs text-[#1b3b66]">
              ENDLESS RUN &amp; CHALLENGE HISTORY ({records.runHistory.length})
            </div>
            {records.runHistory.length === 0 ? (
              <div className="gba-inset p-6 text-center text-xs text-[#4b5a75]">
                No completed Endless runs yet. Launch Classic Endless, Roguelike Expedition, Boss
                Challenges, or Daily Trials to begin your ledger!
              </div>
            ) : (
              <div className="gba-inset p-3 space-y-2">
                {records.runHistory.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d8cfa8] pb-2 last:border-0 last:pb-0 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#142342]">
                        [{(r.mode ?? 'roguelike').replace('_', ' ').toUpperCase()}] {r.deckName}
                        {r.difficulty ? ` · ${ENDLESS_DIFFICULTIES[r.difficulty].label}` : ''}
                      </div>
                      <div className="text-[11px] text-[#4b5a75]">
                        {r.date}
                        {r.highestOpponent ? ` · Top Opponent: ${r.highestOpponent}` : ''}
                      </div>
                    </div>
                    <div className="font-mono-num text-right text-[11px]">
                      <div className="font-bold text-[#1b3b66]">
                        {r.actReached ? `Act ${r.actReached} · ` : ''}Stage/Wave {r.highestStage} ·{' '}
                        {r.bossesDefeated} Boss
                      </div>
                      <div className="text-[#a67a12] font-bold">
                        +{r.dpEarned} DP ({r.outcome.toUpperCase()})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {inspectCard && (
        <CardInspectModal card={inspectCard} onClose={() => setInspectCard(null)} />
      )}

      <TitleVaultModal
        open={titleVaultOpen}
        onClose={() => setTitleVaultOpen(false)}
        mode="story"
        playerName={playerName}
        appearance={playerAppearance}
      />
    </div>
  );
}
