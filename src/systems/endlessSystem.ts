import type { ArenaVenueId, NpcDefinition } from '../types/game';
import { NPCS } from '../data/npcs';
import { LEGENDARY_DUELISTS } from '../data/explorationData';
import {
  CARD_BY_PASSCODE,
  type DeckDefinition,
  getCard,
  getDeckForNpc,
  TCG_CARDS,
} from '../data/tcgCards';
import {
  type CampusEventRuleId,
  validateCampusEventRule,
  validateDeckDefinition,
} from './deckValidation';
import {
  type EndlessDifficulty,
  type EndlessRecords,
  hasClearedStoryCampaign,
  type SavedRoguelikeRoute,
  type SavedRoguelikeRun,
  type SavedRoguelikeShopItem,
} from './modeStorage';

export interface DifficultyConfig {
  id: EndlessDifficulty;
  label: string;
  badge: string;
  summary: string;
  dpMultiplier: number;
  goldMultiplier: number;
  baseStartingGold: number;
  shopPriceMultiplier: number;
}

export const ENDLESS_DIFFICULTIES: Record<EndlessDifficulty, DifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'Normal Circuit',
    badge: 'STANDARD · 1.0x DP',
    summary: 'Balanced GX academy ramp. Opponents start at Academy AI before climbing to Rivals and Bosses.',
    dpMultiplier: 1,
    goldMultiplier: 1,
    baseStartingGold: 180,
    shopPriceMultiplier: 1,
  },
  hard: {
    id: 'hard',
    label: 'Pro Challenger',
    badge: 'HARD · 1.35x DP',
    summary: 'Faster tier escalation with Rival & Boss AI arriving early, sharper shop pricing, and +35% DP.',
    dpMultiplier: 1.35,
    goldMultiplier: 1.1,
    baseStartingGold: 160,
    shopPriceMultiplier: 1.1,
  },
  unbound: {
    id: 'unbound',
    label: 'Unbound Apex',
    badge: 'UNBOUND · 1.75x DP',
    summary: 'Champion & Shadow Duelists from Wave 1, relentless Boss AI scaling, high-risk routes, and +75% DP.',
    dpMultiplier: 1.75,
    goldMultiplier: 1.25,
    baseStartingGold: 150,
    shopPriceMultiplier: 1.2,
  },
};

export interface ClassicTierMeta {
  id: 'academy_student' | 'dorm_champion' | 'campaign_rival' | 'pro_duelist' | 'tournament_champion' | 'secret_challenger' | 'milestone_boss';
  label: string;
  npcIds: string[];
  venueId: ArenaVenueId;
}

export const CLASSIC_TIERS: ClassicTierMeta[] = [
  {
    id: 'academy_student',
    label: 'Academy Student',
    npcIds: ['plaza_rookie', 'slifer_sparring_1', 'syrus', 'student_yellow_1', 'ra_hydro_duelist'],
    venueId: 'academy_stadium',
  },
  {
    id: 'dorm_champion',
    label: 'Dorm Champion',
    npcIds: ['bastion', 'alexis', 'chazz', 'obelisk_honor_duelist', 'ra_dorm_prefect'],
    venueId: 'academy_stadium',
  },
  {
    id: 'campaign_rival',
    label: 'Returning Rival',
    npcIds: ['jaden', 'kaito', 'crowler', 'sheppard', 'banner'],
    venueId: 'island_colosseum',
  },
  {
    id: 'pro_duelist',
    label: 'Pro Duelist',
    npcIds: ['pro_arena_ace', 'tourney_contender_1', 'darius', 'soraia', 'renji'],
    venueId: 'kaiba_dome',
  },
  {
    id: 'tournament_champion',
    label: 'Tournament Champion',
    npcIds: ['zane', 'legend_apex_champion', 'legend_priest_seto', 'legend_dr_kronos'],
    venueId: 'world_summit_hall',
  },
  {
    id: 'secret_challenger',
    label: 'Unlockable Challenger',
    npcIds: ['legend_mist_siren', 'yugi_passenger', 'tidecrest_elder', 'sanctuary_steward', 'legend_pharaoh_echo'],
    venueId: 'shadow_arena',
  },
  {
    id: 'milestone_boss',
    label: 'Milestone Boss',
    npcIds: ['chazz', 'jaden', 'nightshroud', 'camula', 'zane', 'kagemaru', 'cael_voss_final', 'cael_voss_unbound'],
    venueId: 'world_summit_hall',
  },
];

export interface UnlockableOpponentMeta {
  npcId: string;
  codename: string;
  tierLabel: string;
  unlockRequirementText: string;
  rewardDpBonus: number;
  isUnlocked: (records: EndlessRecords) => boolean;
}

export const UNLOCKABLE_OPPONENTS: UnlockableOpponentMeta[] = [
  {
    npcId: 'legend_mist_siren',
    codename: 'Siren Asteria',
    tierLabel: 'Tide Altar Duelist',
    unlockRequirementText: 'Reach Stage 4 in Classic Endless OR defeat 1 Endless Boss.',
    rewardDpBonus: 200,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('legend_mist_siren') ||
      rec.survivalBestStage >= 4 ||
      rec.defeatedBossIds.length >= 1 ||
      hasClearedStoryCampaign(),
  },
  {
    npcId: 'renji',
    codename: 'Renji Takamine',
    tierLabel: 'Lightsworn Horizon Pro',
    unlockRequirementText: 'Build a 5-win Classic Endless streak OR clear Story Mode.',
    rewardDpBonus: 220,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('renji') ||
      rec.survivalBestStreak >= 5 ||
      hasClearedStoryCampaign(),
  },
  {
    npcId: 'soraia',
    codename: 'Soraia Lin',
    tierLabel: 'Crystal Beast Ace',
    unlockRequirementText: 'Reach Roguelike Wave 5 OR defeat 2 Endless Bosses.',
    rewardDpBonus: 220,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('soraia') ||
      rec.roguelikeBestStage >= 5 ||
      rec.defeatedBossIds.length >= 2 ||
      hasClearedStoryCampaign(),
  },
  {
    npcId: 'darius',
    codename: 'Darius Stone',
    tierLabel: 'Volcanic Forge Enforcer',
    unlockRequirementText: 'Reach Stage 8 in Classic Endless OR complete 1 Daily Challenge.',
    rewardDpBonus: 250,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('darius') ||
      rec.survivalBestStage >= 8 ||
      Object.keys(rec.completedChallenges).length >= 1 ||
      hasClearedStoryCampaign(),
  },
  {
    npcId: 'yugi_passenger',
    codename: 'Yugi Muto',
    tierLabel: 'King of Games',
    unlockRequirementText: 'Reach Classic Stage 10 OR clear a Roguelike Expedition Act II.',
    rewardDpBonus: 400,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('yugi_passenger') ||
      rec.survivalBestStage >= 10 ||
      rec.roguelikeBestAct >= 2 ||
      hasClearedStoryCampaign(),
  },
  {
    npcId: 'cael_voss_final',
    codename: 'Cael Voss (Crown Sovereign)',
    tierLabel: 'Meridian Apex Boss',
    unlockRequirementText: 'Defeat 4 Boss Challenges OR reach Classic Stage 15.',
    rewardDpBonus: 500,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('cael_voss_final') ||
      rec.defeatedBossIds.length >= 4 ||
      rec.survivalBestStage >= 15 ||
      hasClearedStoryCampaign(),
  },
  {
    npcId: 'cael_voss_unbound',
    codename: 'Cael Voss Unbound',
    tierLabel: 'True Endless Sovereign',
    unlockRequirementText: 'Clear Roguelike Act III (Wave 15) OR conquer Unbound Classic Stage 15.',
    rewardDpBonus: 750,
    isUnlocked: (rec) =>
      rec.unlockedOpponents.includes('cael_voss_unbound') ||
      rec.roguelikeClears >= 1 ||
      rec.classicDifficultyBests.unbound.bestStage >= 15 ||
      hasClearedStoryCampaign(),
  },
];

export interface BossChallengeDef {
  id: string;
  npcId: string;
  title: string;
  subtitle: string;
  tier: 'Dorm Boss' | 'Shadow Boss' | 'Legend Boss' | 'Apex Boss';
  venueId: ArenaVenueId;
  strategyTip: string;
  firstClearDp: number;
  rematchDp: number;
  unlockHint?: string;
  isUnlocked: (rec: EndlessRecords) => boolean;
}

export const ENDLESS_BOSS_CHALLENGES: BossChallengeDef[] = [
  {
    id: 'boss_chazz',
    npcId: 'chazz',
    title: 'Chazz Princeton — Armed Dragon Trial',
    subtitle: 'Obelisk Blue Prodigy',
    tier: 'Dorm Boss',
    venueId: 'academy_stadium',
    strategyTip: 'Expect aggressive Armed Dragon tributes and Ojama disruption.',
    firstClearDp: 350,
    rematchDp: 180,
    isUnlocked: () => true,
  },
  {
    id: 'boss_jaden',
    npcId: 'jaden',
    title: 'Jaden Yuki — Elemental HERO Fusion',
    subtitle: 'Slifer Red Ace',
    tier: 'Dorm Boss',
    venueId: 'academy_stadium',
    strategyTip: 'Watch out for Skyscraper ATK boosts and Flame Wingman burn damage.',
    firstClearDp: 420,
    rematchDp: 210,
    isUnlocked: () => true,
  },
  {
    id: 'boss_zane',
    npcId: 'zane',
    title: 'Kaiser Zane — Cyber End Overdrive',
    subtitle: 'Undefeated Academy Kaiser',
    tier: 'Dorm Boss',
    venueId: 'kaiba_dome',
    strategyTip: 'Protect against piercing Power Bond Cyber Twin & Cyber End Dragon OTKs.',
    firstClearDp: 550,
    rematchDp: 270,
    isUnlocked: () => true,
  },
  {
    id: 'boss_nightshroud',
    npcId: 'nightshroud',
    title: 'Nightshroud — Red-Eyes Darkness',
    subtitle: 'Shadow Rider Warden',
    tier: 'Shadow Boss',
    venueId: 'shadow_arena',
    strategyTip: 'Dragon beatdown reinforced by graveyard revival traps.',
    firstClearDp: 620,
    rematchDp: 310,
    isUnlocked: () => true,
  },
  {
    id: 'boss_camula',
    npcId: 'camula',
    title: 'Camula — Vampire Shadow Gate',
    subtitle: 'Shadow Rider Baroness',
    tier: 'Shadow Boss',
    venueId: 'shadow_arena',
    strategyTip: 'Control-heavy traps and relentless tribute pressure.',
    firstClearDp: 650,
    rematchDp: 325,
    unlockHint: 'Win 2 Classic duels or defeat Nightshroud.',
    isUnlocked: (rec) => rec.survivalTotalWins >= 2 || rec.defeatedBossIds.includes('boss_nightshroud'),
  },
  {
    id: 'boss_kagemaru',
    npcId: 'kagemaru',
    title: 'Kagemaru — Sacred Beast Caldera',
    subtitle: 'Master of the Sacred Beasts',
    tier: 'Shadow Boss',
    venueId: 'island_colosseum',
    strategyTip: 'High-impact Cyber & Machine suppression with boss finishers.',
    firstClearDp: 780,
    rematchDp: 390,
    unlockHint: 'Win 5 Classic duels or defeat 2 Bosses.',
    isUnlocked: (rec) => rec.survivalTotalWins >= 5 || rec.defeatedBossIds.length >= 2,
  },
  {
    id: 'boss_pharaoh_echo',
    npcId: 'legend_pharaoh_echo',
    title: 'Shadow Pharaoh Echo — Millennium Altar',
    subtitle: 'Ancient Ruins Monarch',
    tier: 'Legend Boss',
    venueId: 'island_colosseum',
    strategyTip: 'Dark Magician spellcraft backed by Mirror Force & Change of Heart.',
    firstClearDp: 950,
    rematchDp: 460,
    unlockHint: 'Defeat 3 Boss Challenges or clear Roguelike Act I.',
    isUnlocked: (rec) => rec.defeatedBossIds.length >= 3 || rec.roguelikeBestStage >= 5,
  },
  {
    id: 'boss_cael_unbound',
    npcId: 'cael_voss_unbound',
    title: 'Cael Voss Unbound — Crown of Null',
    subtitle: 'True Endless Apex Sovereign',
    tier: 'Apex Boss',
    venueId: 'world_summit_hall',
    strategyTip: 'Peak Cyber & Destiny HERO lockdown with Solemn Judgment disruption.',
    firstClearDp: 1400,
    rematchDp: 650,
    unlockHint: 'Defeat 5 Boss Challenges or clear Story / Roguelike Act III.',
    isUnlocked: (rec) =>
      rec.defeatedBossIds.length >= 5 ||
      rec.roguelikeClears >= 1 ||
      hasClearedStoryCampaign(),
  },
];

export interface EndlessChallengeDef {
  id: string;
  isDaily: boolean;
  title: string;
  subtitle: string;
  ruleId: CampusEventRuleId;
  competitiveBanlist?: boolean;
  lpMode: 4000 | 8000;
  npcId: string;
  venueId: ArenaVenueId;
  aiDifficulty: 'academy' | 'rival' | 'boss';
  rewardDp: number;
  dateKey?: string;
}

const DAILY_ROTATION: Array<Omit<EndlessChallengeDef, 'id' | 'isDaily' | 'dateKey'>> = [
  {
    title: 'Daily Trial: Campus Singleton Showdown',
    subtitle: 'Only 1 copy of each card permitted across Main, Extra & Side Deck.',
    ruleId: 'singleton',
    lpMode: 8000,
    npcId: 'bastion',
    venueId: 'academy_stadium',
    aiDifficulty: 'rival',
    rewardDp: 480,
  },
  {
    title: 'Daily Trial: Rookie Lv<=4 Speed Rush',
    subtitle: 'All Main Deck Monsters must be Level 4 or lower in 4000 LP GX play.',
    ruleId: 'low_level_cap',
    lpMode: 4000,
    npcId: 'jaden',
    venueId: 'island_colosseum',
    aiDifficulty: 'rival',
    rewardDp: 520,
  },
  {
    title: 'Daily Trial: Mono-Attribute Convergence',
    subtitle: 'Every Monster in your Main Deck must share a single Attribute.',
    ruleId: 'mono_attribute',
    lpMode: 8000,
    npcId: 'alexis',
    venueId: 'kaiba_dome',
    aiDifficulty: 'rival',
    rewardDp: 550,
  },
  {
    title: 'Daily Trial: Pro Circuit Banlist Standard',
    subtitle: '40+ Main Deck cards following strict Retro Banlist limits vs Kaiser Zane.',
    ruleId: 'standard',
    competitiveBanlist: true,
    lpMode: 8000,
    npcId: 'zane',
    venueId: 'world_summit_hall',
    aiDifficulty: 'boss',
    rewardDp: 650,
  },
  {
    title: 'Daily Trial: Shadow Sanctum Singleton',
    subtitle: 'Singleton 1-copy deck challenge inside the Shadow Arena.',
    ruleId: 'singleton',
    lpMode: 8000,
    npcId: 'nightshroud',
    venueId: 'shadow_arena',
    aiDifficulty: 'boss',
    rewardDp: 620,
  },
];

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeForDate(date = new Date()): EndlessChallengeDef {
  const dateKey = getTodayDateKey(date);
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const tpl = DAILY_ROTATION[hash % DAILY_ROTATION.length];
  return {
    ...tpl,
    id: `daily_${dateKey}`,
    isDaily: true,
    dateKey,
  };
}

export const SPECIAL_CHALLENGES: EndlessChallengeDef[] = [
  {
    id: 'spec_gx_4000_blitz',
    isDaily: false,
    title: 'GX Anime 4000 LP Blitz',
    subtitle: 'High-tempo 4000 LP clash against Kaito Vance with standard deck legality.',
    ruleId: 'standard',
    lpMode: 4000,
    npcId: 'kaito',
    venueId: 'island_colosseum',
    aiDifficulty: 'rival',
    rewardDp: 420,
  },
  {
    id: 'spec_singleton_master',
    isDaily: false,
    title: 'Singleton Tactician Trial',
    subtitle: 'No duplicate cards allowed — outplay Pro Duelist Renji Takamine.',
    ruleId: 'singleton',
    lpMode: 8000,
    npcId: 'renji',
    venueId: 'kaiba_dome',
    aiDifficulty: 'boss',
    rewardDp: 700,
  },
  {
    id: 'spec_rookie_cup',
    isDaily: false,
    title: 'Academy Lv<=4 Ironman',
    subtitle: 'Pure Level 1–4 Main Deck Monsters against Grandmaster Vaelen.',
    ruleId: 'low_level_cap',
    lpMode: 8000,
    npcId: 'legend_apex_champion',
    venueId: 'world_summit_hall',
    aiDifficulty: 'boss',
    rewardDp: 850,
  },
  {
    id: 'spec_king_of_games',
    isDaily: false,
    title: 'Exhibition vs. King of Games',
    subtitle: '40+ card Competitive Retro Banlist duel against Yugi Muto.',
    ruleId: 'standard',
    competitiveBanlist: true,
    lpMode: 8000,
    npcId: 'yugi_passenger',
    venueId: 'world_summit_hall',
    aiDifficulty: 'boss',
    rewardDp: 950,
  },
];

export function validateDeckForChallenge(
  deck: DeckDefinition,
  challenge: EndlessChallengeDef
): { valid: boolean; errors: string[] } {
  const format = challenge.competitiveBanlist ? 'competitive' : 'casual';
  const base = validateDeckDefinition(deck, format);
  const rule = validateCampusEventRule(deck, challenge.ruleId);
  return {
    valid: base.valid && rule.valid,
    errors: [...base.errors, ...rule.errors],
  };
}

export interface RelicDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  atkBonus?: number;
  bonusCards?: number;
  bonusLp?: number;
  reviveCharm?: boolean;
  goldMultiplierBonus?: number;
  maxCopies?: number;
}

export const ROGUELIKE_RELICS: RelicDef[] = [
  {
    id: 'atk_boost',
    name: 'Duel Spirit Emblem',
    desc: '+250 ATK to all your monsters this run',
    cost: 160,
    atkBonus: 250,
    maxCopies: 4,
  },
  {
    id: 'tribute_emblem',
    name: 'Crown of Might',
    desc: '+400 ATK to all your monsters this run',
    cost: 240,
    atkBonus: 400,
    maxCopies: 2,
  },
  {
    id: 'bonus_card',
    name: 'Heart of the Cards',
    desc: '+1 extra card in your opening hand',
    cost: 220,
    bonusCards: 1,
    maxCopies: 2,
  },
  {
    id: 'pot_greed_charm',
    name: 'Millennium Tome',
    desc: '+1 extra card in your opening hand',
    cost: 250,
    bonusCards: 1,
    maxCopies: 1,
  },
  {
    id: 'bonus_lp',
    name: 'Academy Vitality',
    desc: '+1000 starting Life Points per duel',
    cost: 150,
    bonusLp: 1000,
    maxCopies: 3,
  },
  {
    id: 'crimson_ward',
    name: 'Obelisk Aegis',
    desc: '+1500 starting Life Points per duel',
    cost: 210,
    bonusLp: 1500,
    maxCopies: 2,
  },
  {
    id: 'revive',
    name: 'Winged Kuriboh Charm',
    desc: 'Survive lethal damage once per duel with 1000 LP',
    cost: 260,
    reviveCharm: true,
    maxCopies: 1,
  },
  {
    id: 'gold_magnet',
    name: 'KaibaCorp Stipend',
    desc: '+45% temporary Run Gold earned from duel victories',
    cost: 180,
    goldMultiplierBonus: 0.45,
    maxCopies: 2,
  },
];

export interface EndlessAchievementDef {
  id: string;
  title: string;
  desc: string;
  rewardDp: number;
  rewardCardPasscode?: string;
  check: (rec: EndlessRecords) => boolean;
}

export const ENDLESS_ACHIEVEMENTS: EndlessAchievementDef[] = [
  {
    id: 'ach_first_win',
    title: 'First Endless Step',
    desc: 'Win your first duel in Classic Endless Tournament.',
    rewardDp: 150,
    check: (rec) => rec.survivalTotalWins >= 1,
  },
  {
    id: 'ach_streak_5',
    title: 'Academy Striker',
    desc: 'Reach a 5-win consecutive streak in Classic Endless.',
    rewardDp: 300,
    rewardCardPasscode: '57116033', // Winged Kuriboh
    check: (rec) => rec.survivalBestStreak >= 5,
  },
  {
    id: 'ach_stage_10',
    title: 'Dorm Gauntlet Veteran',
    desc: 'Reach Stage 10 in Classic Endless Tournament.',
    rewardDp: 500,
    rewardCardPasscode: '70095154', // Cyber Dragon
    check: (rec) => rec.survivalBestStage >= 10,
  },
  {
    id: 'ach_stage_20',
    title: 'Endless Legend',
    desc: 'Reach Stage 20 in Classic Endless Tournament.',
    rewardDp: 1000,
    rewardCardPasscode: '89631139', // Blue-Eyes White Dragon
    check: (rec) => rec.survivalBestStage >= 20,
  },
  {
    id: 'ach_hard_5',
    title: 'Pro Circuit Contender',
    desc: 'Reach Stage 5 on Pro Challenger (Hard) or Unbound difficulty.',
    rewardDp: 450,
    check: (rec) =>
      rec.classicDifficultyBests.hard.bestStage >= 5 ||
      rec.classicDifficultyBests.unbound.bestStage >= 5,
  },
  {
    id: 'ach_rogue_act1',
    title: 'Expedition Explorer',
    desc: 'Clear Act I (Wave 5 Boss) in Roguelike Expedition.',
    rewardDp: 350,
    check: (rec) => rec.roguelikeBestStage >= 5,
  },
  {
    id: 'ach_rogue_act2',
    title: 'Shadow Ruin Pathfinder',
    desc: 'Clear Act II (Wave 10 Boss) in Roguelike Expedition.',
    rewardDp: 650,
    rewardCardPasscode: '46986414', // Dark Magician
    check: (rec) => rec.roguelikeBestStage >= 10,
  },
  {
    id: 'ach_rogue_clear',
    title: 'World Summit Conqueror',
    desc: 'Complete all 3 Acts (Wave 15 Victory) in a Roguelike Expedition.',
    rewardDp: 1200,
    rewardCardPasscode: '89943723', // Elemental HERO Neos
    check: (rec) => rec.roguelikeClears >= 1,
  },
  {
    id: 'ach_boss_slayer_3',
    title: 'Boss Hunter',
    desc: 'Defeat 3 distinct Boss Challenges.',
    rewardDp: 450,
    check: (rec) => rec.defeatedBossIds.length >= 3,
  },
  {
    id: 'ach_boss_slayer_all',
    title: 'Crown Breaker',
    desc: 'Defeat all 8 Boss Challenges in Endless Mode.',
    rewardDp: 1500,
    rewardCardPasscode: '74157028', // Cyber End Dragon
    check: (rec) => rec.defeatedBossIds.length >= ENDLESS_BOSS_CHALLENGES.length,
  },
  {
    id: 'ach_challenger',
    title: 'Daily & Special Tactician',
    desc: 'Clear 3 Daily or Special Challenges.',
    rewardDp: 500,
    check: (rec) => Object.keys(rec.completedChallenges).length >= 3,
  },
  {
    id: 'ach_wins_25',
    title: 'Duelist Unbound Eternal',
    desc: 'Achieve 25 total victories across Classic Endless.',
    rewardDp: 800,
    check: (rec) => rec.survivalTotalWins >= 25,
  },
];

export function evaluateAchievements(records: EndlessRecords): {
  nextRecords: EndlessRecords;
  newlyUnlocked: EndlessAchievementDef[];
} {
  const nowIso = new Date().toISOString();
  const nextAch = { ...records.achievements };
  const nextUnlockCards = new Set(records.unlockedRewardCards);
  const newlyUnlocked: EndlessAchievementDef[] = [];
  let bonusDp = 0;

  for (const ach of ENDLESS_ACHIEVEMENTS) {
    if (nextAch[ach.id]) continue;
    if (ach.check(records)) {
      nextAch[ach.id] = nowIso;
      bonusDp += ach.rewardDp;
      if (ach.rewardCardPasscode && CARD_BY_PASSCODE[ach.rewardCardPasscode]) {
        nextUnlockCards.add(ach.rewardCardPasscode);
      }
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextRecords: records, newlyUnlocked: [] };
  }

  return {
    newlyUnlocked,
    nextRecords: {
      ...records,
      achievements: nextAch,
      bankedDp: records.bankedDp + bonusDp,
      unlockedRewardCards: Array.from(nextUnlockCards),
    },
  };
}

export function pickNpc(id: string): NpcDefinition {
  return NPCS.find((n) => n.id === id) ?? NPCS[0];
}

export function getEndlessOpponentDeck(npcId: string): DeckDefinition {
  const legend = LEGENDARY_DUELISTS.find((l) => l.id === npcId);
  if (legend) return legend.deck;
  return getDeckForNpc(npcId);
}

export interface ClassicOpponentMatch {
  npc: NpcDefinition;
  tier: ClassicTierMeta;
  isBoss: boolean;
  aiDifficulty: 'academy' | 'rival' | 'boss';
  venueId: ArenaVenueId;
  dpReward: number;
}

export function getClassicOpponentForStage(
  stage: number,
  difficulty: EndlessDifficulty,
  records: EndlessRecords
): ClassicOpponentMatch {
  const cfg = ENDLESS_DIFFICULTIES[difficulty];
  const isMilestoneBoss = stage % 5 === 0;
  const unlockedSecretPool = UNLOCKABLE_OPPONENTS.filter((u) => u.isUnlocked(records)).map(
    (u) => u.npcId
  );

  let tier: ClassicTierMeta;
  let npcId: string;
  let aiDifficulty: 'academy' | 'rival' | 'boss';

  if (isMilestoneBoss) {
    tier = CLASSIC_TIERS[6]; // milestone_boss
    const bossIndex = Math.floor(stage / 5) - 1;
    const bossPool =
      difficulty === 'unbound'
        ? ['zane', 'nightshroud', 'camula', 'kagemaru', 'cael_voss_final', 'cael_voss_unbound']
        : difficulty === 'hard'
          ? ['chazz', 'jaden', 'zane', 'nightshroud', 'camula', 'kagemaru', 'cael_voss_final']
          : ['chazz', 'jaden', 'zane', 'nightshroud', 'camula', 'kagemaru', 'cael_voss_final'];
    npcId = bossPool[bossIndex % bossPool.length];
    aiDifficulty = 'boss';
  } else {
    // Difficulty adjusts curve pacing without unfair opponent LP inflation
    const effectiveStage =
      difficulty === 'unbound' ? stage + 8 : difficulty === 'hard' ? stage + 4 : stage;
    if (effectiveStage <= 3) {
      tier = CLASSIC_TIERS[0];
      aiDifficulty = 'academy';
    } else if (effectiveStage <= 7) {
      tier = CLASSIC_TIERS[1];
      aiDifficulty = difficulty === 'normal' ? 'academy' : 'rival';
    } else if (effectiveStage <= 11) {
      tier = CLASSIC_TIERS[2];
      aiDifficulty = 'rival';
    } else if (effectiveStage <= 15) {
      tier = CLASSIC_TIERS[3];
      aiDifficulty = difficulty === 'unbound' ? 'boss' : 'rival';
    } else if (stage % 4 === 3 && unlockedSecretPool.length > 0) {
      tier = CLASSIC_TIERS[5];
      aiDifficulty = 'boss';
    } else {
      tier = CLASSIC_TIERS[4];
      aiDifficulty = 'boss';
    }

    const pool =
      tier.id === 'secret_challenger' && unlockedSecretPool.length > 0
        ? unlockedSecretPool
        : tier.npcIds;
    npcId = pool[(stage - 1) % pool.length];
  }

  const npc = pickNpc(npcId);
  const baseDp = isMilestoneBoss ? 320 + stage * 28 : 115 + stage * 16;
  const dpReward = Math.round(baseDp * cfg.dpMultiplier);

  return {
    npc,
    tier,
    isBoss: isMilestoneBoss,
    aiDifficulty,
    venueId: tier.venueId,
    dpReward,
  };
}

// ── ROGUELIKE EXPEDITION ENGINE (PokéRogue-Inspired) ──

export function getActForWave(wave: number): number {
  if (wave <= 5) return 1;
  if (wave <= 10) return 2;
  if (wave <= 15) return 3;
  return 4;
}

export function getActMeta(act: number): {
  title: string;
  subtitle: string;
  venueId: ArenaVenueId;
} {
  if (act === 1) {
    return {
      title: 'ACT I · ACADEMY GROUNDS',
      subtitle: 'Dorm Challengers & Foundation Rivals (Waves 1–5)',
      venueId: 'academy_stadium',
    };
  }
  if (act === 2) {
    return {
      title: 'ACT II · SHADOW SANCTUM',
      subtitle: 'Pro Contenders & Shadow Riders (Waves 6–10)',
      venueId: 'shadow_arena',
    };
  }
  if (act === 3) {
    return {
      title: 'ACT III · WORLD SUMMIT',
      subtitle: 'Tournament Champions & Apex Bosses (Waves 11–15)',
      venueId: 'world_summit_hall',
    };
  }
  return {
    title: 'ACT ∞ · UNBOUND OVERDRIVE',
    subtitle: 'Infinite Apex Expedition Beyond Act III (Waves 16+)',
    venueId: 'world_summit_hall',
  };
}

const LEGAL_DRAFT_POOL = TCG_CARDS.filter(
  (c) => c.source !== 'Anime' && c.frame !== 'ritual'
);

export function rollDraftChoices(
  runDeck: DeckDefinition,
  count: number,
  preferRare = false
): string[] {
  const counts: Record<string, number> = {};
  for (const p of [...runDeck.mainDeck, ...runDeck.extraDeck]) {
    counts[p] = (counts[p] ?? 0) + 1;
  }
  const hasPoly = runDeck.mainDeck.some((p) => {
    const c = CARD_BY_PASSCODE[p];
    return c && /polymerization|fusion|power bond/i.test(c.name);
  });

  const eligible = LEGAL_DRAFT_POOL.filter((c) => {
    if ((counts[c.passcode] ?? 0) >= 3) return false;
    if (c.frame === 'fusion') {
      return hasPoly && runDeck.extraDeck.length < 15;
    }
    if (runDeck.mainDeck.length >= 60) return false;
    if (preferRare) {
      return c.rarity === 'Ultra Rare' || c.rarity === 'Super Rare' || c.rarity === 'Secret Rare' || (c.atk ?? 0) >= 1800 || c.category !== 'monster';
    }
    return true;
  });

  const pool = eligible.length >= count ? eligible : LEGAL_DRAFT_POOL.filter((c) => c.frame !== 'fusion' && (counts[c.passcode] ?? 0) < 3);
  const picked: string[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (picked.length < count && pool.length > 0 && guard < 120) {
    guard++;
    const candidate = pool[Math.floor(Math.random() * pool.length)];
    if (!used.has(candidate.passcode)) {
      used.add(candidate.passcode);
      picked.push(candidate.passcode);
    }
  }
  return picked;
}

export function addCardToRunDeck(
  deck: DeckDefinition,
  passcode: string
): { deck: DeckDefinition; added: boolean; reason?: string } {
  const card = CARD_BY_PASSCODE[passcode];
  if (!card) return { deck, added: false, reason: 'Card does not exist in TCG database.' };
  if (card.source === 'Anime') {
    return { deck, added: false, reason: `${card.name} is an Anime-only card.` };
  }
  const totalCopies = [...deck.mainDeck, ...deck.extraDeck, ...(deck.sideDeck ?? [])].filter(
    (p) => p === passcode
  ).length;
  if (totalCopies >= 3) {
    return { deck, added: false, reason: `Maximum 3 copies of ${card.name} already in deck.` };
  }
  if (card.frame === 'fusion') {
    if (deck.extraDeck.length >= 15) {
      return { deck, added: false, reason: 'Extra Deck is full (15/15).' };
    }
    return {
      deck: { ...deck, extraDeck: [...deck.extraDeck, passcode] },
      added: true,
    };
  }
  if (deck.mainDeck.length >= 60) {
    return { deck, added: false, reason: 'Main Deck is full (60/60).' };
  }
  return {
    deck: { ...deck, mainDeck: [...deck.mainDeck, passcode] },
    added: true,
  };
}

export function removeCardFromRunDeck(
  deck: DeckDefinition,
  passcode: string,
  zone: 'main' | 'extra'
): { deck: DeckDefinition; removed: boolean; reason?: string } {
  if (zone === 'extra') {
    const idx = deck.extraDeck.indexOf(passcode);
    if (idx === -1) return { deck, removed: false, reason: 'Card not found in Extra Deck.' };
    const nextExtra = [...deck.extraDeck];
    nextExtra.splice(idx, 1);
    return { deck: { ...deck, extraDeck: nextExtra }, removed: true };
  }
  if (deck.mainDeck.length <= 20) {
    return { deck, removed: false, reason: 'Main Deck cannot drop below 20 cards.' };
  }
  const idx = deck.mainDeck.indexOf(passcode);
  if (idx === -1) return { deck, removed: false, reason: 'Card not found in Main Deck.' };
  const nextMain = [...deck.mainDeck];
  nextMain.splice(idx, 1);
  return { deck: { ...deck, mainDeck: nextMain }, removed: true };
}

export function buildRoguelikeShopInventory(
  run: SavedRoguelikeRun
): SavedRoguelikeShopItem[] {
  const diff = ENDLESS_DIFFICULTIES[run.difficulty];
  const price = (base: number) => Math.round(base * diff.shopPriceMultiplier);

  const availableRelics = ROGUELIKE_RELICS.filter((r) => {
    const ownedCount = run.relicIds.filter((id) => id === r.id).length;
    return ownedCount < (r.maxCopies ?? 99);
  });
  const pickedRelics: RelicDef[] = [];
  const relicPool = [...availableRelics];
  while (pickedRelics.length < 3 && relicPool.length > 0) {
    const idx = Math.floor(Math.random() * relicPool.length);
    pickedRelics.push(relicPool.splice(idx, 1)[0]);
  }

  const cardSingles = rollDraftChoices(run.runDeck, 3, true);
  const items: SavedRoguelikeShopItem[] = [
    ...pickedRelics.map((r) => ({
      id: `shop_relic_${r.id}_${run.stage}`,
      kind: 'relic' as const,
      title: r.name,
      subtitle: r.desc,
      cost: price(r.cost),
      relicId: r.id,
    })),
    ...cardSingles.map((passcode, i) => {
      const card = getCard(passcode);
      return {
        id: `shop_card_${passcode}_${i}`,
        kind: 'card' as const,
        title: card.name,
        subtitle: `${card.frame.toUpperCase()} · ${card.rarity}${card.atk !== undefined ? ` · ATK ${card.atk}` : ''}`,
        cost: price(card.rarity === 'Ultra Rare' || card.rarity === 'Secret Rare' ? 140 : 95),
        passcode,
      };
    }),
  ];

  if (run.runDeck.mainDeck.length > 20) {
    items.push({
      id: `shop_remove_${run.stage}`,
      kind: 'remove',
      title: 'Deck Thinning Service',
      subtitle: 'Remove 1 card from your temporary Run Deck for sharper draws.',
      cost: price(85),
    });
  }

  return items;
}

export function generateRoguelikeRoutes(
  wave: number,
  difficulty: EndlessDifficulty,
  records: EndlessRecords
): SavedRoguelikeRoute[] {
  const act = getActForWave(wave);
  const actMeta = getActMeta(act);
  const diffCfg = ENDLESS_DIFFICULTIES[difficulty];
  const unlockedSecretPool = UNLOCKABLE_OPPONENTS.filter((u) => u.isUnlocked(records)).map(
    (u) => u.npcId
  );

  // Act Boss Gate every 5 waves!
  if (wave % 5 === 0) {
    const bossId =
      wave === 5
        ? difficulty === 'unbound'
          ? 'zane'
          : 'chazz'
        : wave === 10
          ? difficulty === 'unbound'
            ? 'kagemaru'
            : 'camula'
          : wave === 15
            ? difficulty === 'unbound'
              ? 'cael_voss_unbound'
              : 'legend_apex_champion'
            : wave % 20 === 0
              ? 'cael_voss_unbound'
              : 'legend_pharaoh_echo';
    const boss = pickNpc(bossId);
    return [
      {
        id: `boss_w${wave}`,
        kind: 'boss',
        title: `ACT ${act} BOSS: ${boss.name}`,
        subtitle: `${actMeta.subtitle} — Boss Gate Duel`,
        riskLabel: 'BOSS GATE',
        rewardHint: `+${Math.round((420 + wave * 45) * diffCfg.dpMultiplier)} DP · Relic Boost · Rare Draft`,
        npcId: bossId,
        venueId: actMeta.venueId,
        rewardDp: Math.round((420 + wave * 45) * diffCfg.dpMultiplier),
      },
    ];
  }

  const tierIdx = Math.min(4, act - 1 + (difficulty === 'unbound' ? 2 : difficulty === 'hard' ? 1 : 0));
  const stdPool = CLASSIC_TIERS[Math.min(3, tierIdx)].npcIds;
  const elitePool = CLASSIC_TIERS[Math.min(4, tierIdx + 1)].npcIds;
  const stdId = stdPool[(wave + Math.floor(Math.random() * stdPool.length)) % stdPool.length];
  const eliteId = elitePool[(wave * 2 + Math.floor(Math.random() * elitePool.length)) % elitePool.length];

  const leftOption: SavedRoguelikeRoute = {
    id: `duel_w${wave}_a`,
    kind: 'duel',
    title: `Clash: ${pickNpc(stdId).name}`,
    subtitle: 'Standard duel encounter in this sector.',
    riskLabel: 'LOW RISK',
    rewardHint: `Run Gold + Card Draft + ${Math.round((120 + wave * 18) * diffCfg.dpMultiplier)} DP`,
    npcId: stdId,
    venueId: actMeta.venueId,
    rewardDp: Math.round((120 + wave * 18) * diffCfg.dpMultiplier),
  };

  // Middle high-value tactical route: rotates between elite, rare opponent, and secret anomaly
  const midRoll = Math.random();
  let midOption: SavedRoguelikeRoute;
  if (wave >= 3 && midRoll < 0.24 && unlockedSecretPool.length > 0) {
    const rareId = unlockedSecretPool[wave % unlockedSecretPool.length];
    midOption = {
      id: `rare_w${wave}_b`,
      kind: 'rare',
      title: `Rare Challenger: ${pickNpc(rareId).name}`,
      subtitle: 'Secret high-skill rival offering rare rewards.',
      riskLabel: 'HIGH RISK',
      rewardHint: `2.2x Gold + Booster Pack + ${Math.round((250 + wave * 28) * diffCfg.dpMultiplier)} DP`,
      npcId: rareId,
      venueId: 'shadow_arena',
      rewardDp: Math.round((250 + wave * 28) * diffCfg.dpMultiplier),
    };
  } else if (wave >= 4 && midRoll < 0.36) {
    const secretId = wave >= 9 ? 'legend_pharaoh_echo' : 'legend_mist_siren';
    midOption = {
      id: `secret_w${wave}_b`,
      kind: 'secret',
      title: `Secret Anomaly: ${pickNpc(secretId).name}`,
      subtitle: 'Hidden Legendary guardian challenge!',
      riskLabel: 'HIGH RISK',
      rewardHint: `Bonus Gold + Rare Card Cache + ${Math.round((280 + wave * 30) * diffCfg.dpMultiplier)} DP`,
      npcId: secretId,
      venueId: 'island_colosseum',
      rewardDp: Math.round((280 + wave * 30) * diffCfg.dpMultiplier),
    };
  } else {
    midOption = {
      id: `elite_w${wave}_b`,
      kind: 'elite',
      title: `Elite: ${pickNpc(eliteId).name}`,
      subtitle: 'Stronger AI duelist with elevated prize payout.',
      riskLabel: 'HIGH RISK',
      rewardHint: `Double Gold + Rare Draft + ${Math.round((210 + wave * 24) * diffCfg.dpMultiplier)} DP`,
      npcId: eliteId,
      venueId: act >= 2 ? 'kaiba_dome' : actMeta.venueId,
      rewardDp: Math.round((210 + wave * 24) * diffCfg.dpMultiplier),
    };
  }

  // Right utility / mystery route covers all remaining PokéRogue node categories!
  const utilityPool: SavedRoguelikeRoute['kind'][] =
    wave === 1
      ? ['card_reward', 'booster', 'event']
      : difficulty === 'unbound'
        ? ['shop', 'gamble', 'event', 'booster', 'card_reward', 'rest']
        : ['shop', 'rest', 'event', 'booster', 'card_reward', 'gamble'];
  const utilKind = utilityPool[(wave + Math.floor(Math.random() * utilityPool.length)) % utilityPool.length];

  let rightOption: SavedRoguelikeRoute;
  if (utilKind === 'shop') {
    rightOption = {
      id: `shop_w${wave}_c`,
      kind: 'shop',
      title: 'Expedition Quartermaster',
      subtitle: 'Spend Run Gold on relics, authentic singles, or deck thinning.',
      riskLabel: 'SAFE',
      rewardHint: 'Buy Relics · Singles · Card Removal',
      rewardDp: 0,
    };
  } else if (utilKind === 'rest') {
    rightOption = {
      id: `rest_w${wave}_c`,
      kind: 'rest',
      title: 'Dorm Sanctuary Camp',
      subtitle: 'Choose recovery: +1000 LP, +200 ATK spirit tune, or remove a card.',
      riskLabel: 'SAFE',
      rewardHint: 'Heal Max LP / Tune Deck / Gain Gold',
      rewardDp: 0,
    };
  } else if (utilKind === 'booster') {
    rightOption = {
      id: `booster_w${wave}_c`,
      kind: 'booster',
      title: 'GX Expedition Booster',
      subtitle: 'Crack a 3-card pack of real TCG cards & add 1 to your Run Deck.',
      riskLabel: 'SAFE',
      rewardHint: '3-Card Pack Pick + 60 Run Gold',
      rewardDp: 0,
    };
  } else if (utilKind === 'card_reward') {
    rightOption = {
      id: `cache_w${wave}_c`,
      kind: 'card_reward',
      title: 'Tactical Card Cache',
      subtitle: 'Draft 1 high-impact card tailored for this expedition.',
      riskLabel: 'SAFE',
      rewardHint: 'Rare Card Selection + 50 DP',
      rewardDp: 50,
    };
  } else if (utilKind === 'gamble') {
    rightOption = {
      id: `gamble_w${wave}_c`,
      kind: 'gamble',
      title: 'Millennium Wager Shrine',
      subtitle: 'Wager Run Gold or Life Points on a high-stakes coin shrine.',
      riskLabel: 'BALANCED',
      rewardHint: 'High Gold / Relic Jackpot or Risk Penalty',
      rewardDp: 0,
    };
  } else {
    rightOption = {
      id: `event_w${wave}_c`,
      kind: 'event',
      title: 'Campus Anomaly Event',
      subtitle: 'Interactive GX encounter with tactical choices.',
      riskLabel: 'BALANCED',
      rewardHint: 'Relic, Gold, Card, or Permanent DP',
      rewardDp: 0,
    };
  }

  return [leftOption, midOption, rightOption];
}

export interface RogueInteractiveEvent {
  title: string;
  prompt: string;
  choices: Array<{ id: string; label: string; summary: string }>;
}

export function buildRandomRogueEvent(kind: 'event' | 'gamble'): RogueInteractiveEvent {
  if (kind === 'gamble') {
    return {
      title: 'Millennium Coin Wager Shrine',
      prompt: 'An ancient gilded scale balances gold against vitality. Choose how you want to test your fate:',
      choices: [
        {
          id: 'gamble_gold_double',
          label: 'Wager 100 Gold (50/50 Double or Nothing)',
          summary: 'Heads: +240 Gold & +120 DP. Tails: Lose 100 Gold.',
        },
        {
          id: 'gamble_kuriboh_pact',
          label: 'Sacrifice 500 Max LP for a Relic Trial',
          summary: 'Gain Winged Kuriboh Charm (or +250 ATK if already held) at the cost of -500 LP.',
        },
        {
          id: 'gamble_walk_away',
          label: 'Take Safe Offerings Instead',
          summary: 'Collect +75 Run Gold cleanly with zero risk.',
        },
      ],
    };
  }

  const events: RogueInteractiveEvent[] = [
    {
      title: "Professor Banner's Spirit Alchemy Lab",
      prompt: 'Smoke curls from Banner’s cauldron beside Pharaoh the cat. Pick one experiment to carry into your next duel:',
      choices: [
        {
          id: 'ev_atk_brew',
          label: 'Drink Spirit Surge Elixir',
          summary: 'Gain +250 ATK to all monsters for the rest of this expedition.',
        },
        {
          id: 'ev_card_draw',
          label: 'Study Ancient Spellbook',
          summary: 'Draft 1 extra rare card from a 3-card pool into your Run Deck.',
        },
        {
          id: 'ev_dp_stash',
          label: 'Harvest Golden Alchemy Dust',
          summary: 'Gain +180 Run Gold and +150 permanent DP.',
        },
      ],
    },
    {
      title: 'Abandoned Dorm Spirit Mirror',
      prompt: 'A faint Duel Spirit beckons from an untouched locker in the Abandoned Dormitory:',
      choices: [
        {
          id: 'ev_kuriboh',
          label: 'Befriend the Stray Winged Kuriboh',
          summary: 'Gain the Winged Kuriboh Charm (or +1000 LP if owned).',
        },
        {
          id: 'ev_opening_hand',
          label: 'Meditate on Heart of the Cards',
          summary: 'Gain +1 extra card in your opening hand (max +3 bonus).',
        },
        {
          id: 'ev_cash_out',
          label: 'Search Locker for Stipend Voucher',
          summary: 'Collect +220 Run Gold & +100 permanent DP.',
        },
      ],
    },
  ];
  return events[Math.floor(Math.random() * events.length)];
}
