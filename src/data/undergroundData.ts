/**
 * Underground Duelist Network Catalog & Progression Definitions
 * Arenas, Ranked Opponents, High-Stakes Ante Duels, Tournaments, Secret Championship,
 * Shadow Duels, Multi-Stage Bounties, Reputation Tiers, and Rotating Black Market.
 * Strictly uses authentic TCG cards from tcgCards.ts, cosmetics from appearance.ts,
 * and playmat themes from duelBoards.ts.
 */
import type { MapId } from '../types/game';
import type { BoardThemeId } from './duelBoards';
import { clothingItemKey } from './appearance';

export interface UndergroundTierDef {
  tier: number;
  title: string;
  minRep: number;
  badgeColor: string;
  unlocksSummary: string;
}

export const UNDERGROUND_TIERS: UndergroundTierDef[] = [
  {
    tier: 1,
    title: 'Pier Whisperer',
    minRep: 0,
    badgeColor: '#64748b',
    unlocksSummary: 'Harbor Smuggler Pit, Black Market Tier 1, Island Bounties',
  },
  {
    tier: 2,
    title: 'Vault Contender',
    minRep: 100,
    badgeColor: '#38bdf8',
    unlocksSummary: 'Undercroft Duel Colosseum, High-Stakes Ante Duels, Tier 2 Black Market',
  },
  {
    tier: 3,
    title: 'Iron Syndicate',
    minRep: 250,
    badgeColor: '#22c55e',
    unlocksSummary: 'Midnight Gauntlet Cup, Crimson Bounty Contracts, Exclusive Wardrobe',
  },
  {
    tier: 4,
    title: 'Eclipse Duelist',
    minRep: 500,
    badgeColor: '#a855f7',
    unlocksSummary: 'Shadow Caldera Sanctum & Shadow Duels unlocked, Rare Playmats',
  },
  {
    tier: 5,
    title: 'Abyssal Challenger',
    minRep: 850,
    badgeColor: '#ef4444',
    unlocksSummary: 'Secret Shadow Sovereign Championship & Ultimate Black Market Vault',
  },
  {
    tier: 6,
    title: 'King of the Underworld',
    minRep: 1300,
    badgeColor: '#facc15',
    unlocksSummary: 'Apex Shadow Rematches, Master Prestige & Full Network Clearance',
  },
];

export interface UndergroundDeckTemplate {
  name: string;
  archetype: string;
  acePasscode: string;
  mainDeck: string[];
  extraDeck: string[];
}

export interface UndergroundArenaDef {
  id: string;
  name: string;
  mapId: MapId;
  minRep: number;
  environmentTag: string;
  accentHex: string;
  description: string;
  boardThemeId: BoardThemeId;
}

export const UNDERGROUND_ARENAS: UndergroundArenaDef[] = [
  {
    id: 'arena_harbor_pit',
    name: 'Harbor Smuggler Pit',
    mapId: 'underground_vault',
    minRep: 0,
    environmentTag: 'Sub-Pier Neon Vault',
    accentHex: '#38bdf8',
    description:
      'Welded steel grating hidden beneath the Southern Harbor Warehouse. Neon rail lights frame illicit warm-up matches and Black Market trade.',
    boardThemeId: 'cybernetic',
  },
  {
    id: 'arena_colosseum',
    name: 'Undercroft Duel Colosseum',
    mapId: 'underground_colosseum',
    minRep: 100,
    environmentTag: 'Subterranean Cage Ring',
    accentHex: '#ef4444',
    description:
      'A roaring underground fighting ring linked to the Abandoned Dorm sub-level. High-stakes ante wagers and three-round syndicate cups run nightly.',
    boardThemeId: 'red_eyes',
  },
  {
    id: 'arena_shadow_sanctum',
    name: 'Shadow Caldera Sanctum',
    mapId: 'shadow_sanctum',
    minRep: 500,
    environmentTag: 'Arcane Shadow Abyss',
    accentHex: '#a855f7',
    description:
      'A forbidden rune chamber below Camula’s Throne Hall where Shadow Duels exact a real Life Point toll each End Phase.',
    boardThemeId: 'shadow_realm',
  },
];

export interface UndergroundOpponentDef {
  id: string;
  name: string;
  title: string;
  arenaId: string;
  rankOrder: number;
  minRep: number;
  stakeDp: number;
  rewardDp: number;
  rewardRep: number;
  rewardCards?: Record<string, number>;
  rewardClothing?: string[];
  rewardPlaymat?: BoardThemeId;
  aiTier: 2 | 3 | 4;
  startingLp?: number;
  introLine: string;
  victoryLine: string;
  deck: UndergroundDeckTemplate;
}

export const UNDERGROUND_OPPONENTS: UndergroundOpponentDef[] = [
  {
    id: 'ug_rookie_crane',
    name: 'Dockhand Vance',
    title: 'Rank #6 · Pier Enforcer',
    arenaId: 'arena_harbor_pit',
    rankOrder: 1,
    minRep: 0,
    stakeDp: 0,
    rewardDp: 220,
    rewardRep: 45,
    rewardCards: { '71218746': 1 }, // Drillroid
    aiTier: 2,
    introLine: 'No faculty whistles down here under the harbor pier. Let’s see what your deck really does!',
    victoryLine: 'Sharp reads, rookie. Take this Drillroid and keep your head down.',
    deck: {
      name: 'Harbor Heavy Metal',
      archetype: 'Machine',
      acePasscode: '83104731',
      mainDeck: [
        '83104731', '10509340', '56094445', '56094445', '56094445',
        '44729197', '44729197', '71218746', '71218746', '26439287',
        '26439287', '26202165', '54652250', '55144522', '05318639',
        '66788016', '40619825', '56120475', '56120475', '04206964',
        '12607053', '97077563',
      ],
      extraDeck: [],
    },
  },
  {
    id: 'ug_cyber_fixer',
    name: 'Nyx Circuit',
    title: 'Rank #5 · Vault Data Broker',
    arenaId: 'arena_harbor_pit',
    rankOrder: 2,
    minRep: 50,
    stakeDp: 150,
    rewardDp: 360,
    rewardRep: 65,
    rewardCards: { '26439287': 1 }, // Proto-Cyber Dragon
    aiTier: 3,
    introLine: 'Buy-in is 150 DP on the steel grate. Back out now or watch Cyber Dragons shred your field!',
    victoryLine: 'Clean sweep. Double payout plus network rep — you earned a seat at the Colosseum.',
    deck: {
      name: 'Black-Wire Cyber Swarm',
      archetype: 'Cyber Dragon',
      acePasscode: '70095154',
      mainDeck: [
        '70095154', '70095154', '26439287', '26439287', '03370104',
        '03370104', '77625948', '41230939', '03019642', '44729197',
        '71218746', '37630732', '24094653', '55144522', '79571449',
        '83764718', '05318639', '44095762', '62279055', '56120475',
      ],
      extraDeck: ['74157028', '01546123'],
    },
  },
  {
    id: 'ug_iron_brawler',
    name: 'Garrick Chains',
    title: 'Rank #4 · Colosseum Bruiser',
    arenaId: 'arena_colosseum',
    rankOrder: 3,
    minRep: 100,
    stakeDp: 250,
    rewardDp: 520,
    rewardRep: 85,
    rewardCards: { '74677422': 1 }, // Red-Eyes Black Dragon
    aiTier: 3,
    startingLp: 8000,
    introLine: 'Welcome to the Undercroft Cage! Put 250 DP in the pot and test your grit against Dragon firepower!',
    victoryLine: 'Garrick tips his hat. Red-Eyes respects no coward — take a copy for your binder.',
    deck: {
      name: 'Crimson Wyvern Cage',
      archetype: 'Dragon',
      acePasscode: '74677422',
      mainDeck: [
        '74677422', '74677422', '96561011', '89631139', '17985575',
        '17985575', '43973174', '11091375', '11091375', '62113340',
        '62113340', '14898066', '14898066', '26202165', '55144522',
        '83764718', '53129443', '05318639', '40619825', '44095762',
        '56120475', '97077563',
      ],
      extraDeck: [],
    },
  },
  {
    id: 'ug_crimson_duchess',
    name: 'Vespera Voss',
    title: 'Rank #3 · Crimson Strategist',
    arenaId: 'arena_colosseum',
    rankOrder: 4,
    minRep: 220,
    stakeDp: 350,
    rewardDp: 720,
    rewardRep: 110,
    rewardCards: { '38033121': 1 }, // Dark Magician Girl
    rewardClothing: [clothingItemKey('jacketStyle', 'gothic_tailcoat')],
    aiTier: 4,
    startingLp: 8000,
    introLine: 'Only duelists who embrace real risk enter Ring Three. Spellcasters rule the Undercroft!',
    victoryLine: 'Impeccable timing. Take my Gothic Tailcoat pattern and move up toward the Eclipse tier.',
    deck: {
      name: 'Velvet Hex Spellbook',
      archetype: 'Dark Magician',
      acePasscode: '40737112',
      mainDeck: [
        '46986414', '46986414', '40737112', '38033121', '38033121',
        '73752131', '73752131', '73752131', '71413901', '71413901',
        '26202165', '54652250', '04031928', '72892473', '55144522',
        '79571449', '83764718', '72302403', '05318639', '44095762',
        '62279055', '97077563',
      ],
      extraDeck: [],
    },
  },
  {
    id: 'ug_ringmaster_kuro',
    name: 'Ringmaster Kuro',
    title: 'Rank #2 · Colosseum Boss',
    arenaId: 'arena_colosseum',
    rankOrder: 5,
    minRep: 380,
    stakeDp: 500,
    rewardDp: 1050,
    rewardRep: 145,
    rewardCards: { '77585513': 1 }, // Jinzo
    rewardPlaymat: 'red_eyes',
    aiTier: 4,
    startingLp: 8000,
    introLine: 'Five hundred DP on the line. Beat me in my own pit and the Red-Eyes Forge playmat is yours!',
    victoryLine: 'You actually crushed my Armed Dragon & Jinzo lockdown! You’re ready for the Shadow Caldera.',
    deck: {
      name: 'Syndicate Jinzo Lockdown',
      archetype: 'Armed Dragon',
      acePasscode: '77585513',
      mainDeck: [
        '77585513', '77585513', '73879377', '46384672', '46384672',
        '00980973', '00980973', '70095154', '70095154', '14898066',
        '14898066', '26202165', '55144522', '79571449', '83764718',
        '53129443', '05318639', '40619825', '44095762', '62279055',
        '97077563', '56120475',
      ],
      extraDeck: ['74157028', '90140980'],
    },
  },
  {
    id: 'ug_apex_kaiser',
    name: 'Underground Kaiser',
    title: 'Rank #1 · Masked Legend',
    arenaId: 'arena_shadow_sanctum',
    rankOrder: 6,
    minRep: 680,
    stakeDp: 750,
    rewardDp: 1650,
    rewardRep: 220,
    rewardCards: { '01546123': 1 }, // Cyber End Dragon
    rewardClothing: [clothingItemKey('wrist', 'chaos_disk')],
    aiTier: 4,
    startingLp: 8000,
    introLine: 'Respect means nothing down here unless your Cyber End Dragon breaks every chain. All in!',
    victoryLine: 'Unbelievable finish. Take this Chaos Duel Disk — the Shadow Sovereign Championship awaits.',
    deck: {
      name: 'Hell Kaiser Cyberdark Overload',
      archetype: 'Cyber Dragon',
      acePasscode: '01546123',
      mainDeck: [
        '70095154', '70095154', '70095154', '40418351', '77625948',
        '41230939', '03019642', '26439287', '26439287', '03370104',
        '03370104', '37630732', '37630732', '24094653', '55144522',
        '79571449', '83764718', '53129443', '05318639', '44095762',
        '62279055', '97077563',
      ],
      extraDeck: ['01546123', '74157028', '74157028'],
    },
  },
];

export interface UndergroundTournamentDef {
  id: string;
  name: string;
  arenaId: string;
  minRep: number;
  entryFeeDp: number;
  rewardDp: number;
  rewardRep: number;
  rewardCards: Record<string, number>;
  rewardPlaymat?: BoardThemeId;
  rewardClothing?: string[];
  isSecretChampionship?: boolean;
  subtitle: string;
  opponentIds: string[];
}

export const UNDERGROUND_TOURNAMENTS: UndergroundTournamentDef[] = [
  {
    id: 'ug_cup_harbor',
    name: 'Neon Pier Underground Open',
    arenaId: 'arena_harbor_pit',
    minRep: 0,
    entryFeeDp: 100,
    rewardDp: 650,
    rewardRep: 120,
    rewardCards: { '70095154': 1, '37630732': 1 }, // Cyber Dragon + Power Bond
    subtitle: '2-round Harbor Vault qualifier open to pier challengers.',
    opponentIds: ['ug_rookie_crane', 'ug_cyber_fixer'],
  },
  {
    id: 'ug_cup_midnight',
    name: 'Midnight Colosseum Gauntlet',
    arenaId: 'arena_colosseum',
    minRep: 250,
    entryFeeDp: 300,
    rewardDp: 1450,
    rewardRep: 240,
    rewardCards: { '44095762': 1, '77585513': 1 }, // Mirror Force + Jinzo
    rewardPlaymat: 'se_madness_wavelength',
    subtitle: '3-round Undercroft knockout tournament with syndicate heavyweights.',
    opponentIds: ['ug_iron_brawler', 'ug_crimson_duchess', 'ug_ringmaster_kuro'],
  },
  {
    id: 'ug_cup_sovereign',
    name: 'Shadow Sovereign Secret Championship',
    arenaId: 'arena_shadow_sanctum',
    minRep: 850,
    entryFeeDp: 600,
    rewardDp: 3200,
    rewardRep: 450,
    rewardCards: { '40737112': 1, '23995346': 1 }, // Dark Magician of Chaos + Blue-Eyes Ultimate Dragon
    rewardPlaymat: 'jjk_domain_shrine',
    rewardClothing: [clothingItemKey('back', 'card_wing_pack')],
    isSecretChampionship: true,
    subtitle: 'Secret 3-round Shadow Sanctum championship where every duel invokes Shadow Burn.',
    opponentIds: ['ug_crimson_duchess', 'ug_ringmaster_kuro', 'ug_apex_kaiser'],
  },
];

export interface ShadowDuelDef {
  id: string;
  name: string;
  title: string;
  minRep: number;
  arenaTitle: string;
  introQuote: string;
  hazardText: string;
  hazardLpPerTurn: number;
  auraHex: string;
  startingLp: number;
  aiTier: 3 | 4;
  rewardDp: number;
  rewardRep: number;
  rewardCards: Record<string, number>;
  rewardClothing?: string[];
  rewardPlaymat?: BoardThemeId;
  boardThemeId: BoardThemeId;
  deck: UndergroundDeckTemplate;
}

export const SHADOW_DUELS: ShadowDuelDef[] = [
  {
    id: 'shadow_nocturne_malice',
    name: 'Nocturne Malice',
    title: 'Shadow Duelist · Illusion Reaper',
    minRep: 400,
    arenaTitle: 'SHADOW REALM · PHANTOM GATE',
    introQuote:
      'Step across the crimson seal, mortal. Every turn your spirit lingers in the Shadow Gate, the abyss drinks 150 Life Points!',
    hazardText: 'Shadow Burn: -150 LP / End Phase',
    hazardLpPerTurn: 150,
    auraHex: '#a855f7',
    startingLp: 8000,
    aiTier: 3,
    rewardDp: 950,
    rewardRep: 180,
    rewardCards: { '64631466': 1, '41426869': 1 }, // Relinquished + Black Illusion Ritual
    rewardPlaymat: 'shadow_realm',
    boardThemeId: 'shadow_realm',
    deck: {
      name: 'Phantom Illusion Ritual',
      archetype: 'Toon',
      acePasscode: '64631466',
      mainDeck: [
        '64631466', '64631466', '41426869', '41426869', '15259703',
        '89997728', '90960358', '42386471', '42386471', '15270885',
        '07898693', '07898693', '85639257', '54652250', '79571449',
        '55144522', '83764718', '72302403', '05318639', '62279055',
        '04206964', '12607053',
      ],
      extraDeck: [],
    },
  },
  {
    id: 'shadow_dusk_orlov',
    name: 'Dusk Alchemist Orlov',
    title: 'Shadow Duelist · Vampire Aristocrat',
    minRep: 550,
    arenaTitle: 'SHADOW SANCTUM · CRIMSON ECLIPSE',
    introQuote:
      'Life is fleeting under Camula’s subterranean seal. Surrender 200 LP each turn and face Vampire Lord’s endless court!',
    hazardText: 'Eclipse Toll: -200 LP / End Phase',
    hazardLpPerTurn: 200,
    auraHex: '#ef4444',
    startingLp: 8000,
    aiTier: 4,
    rewardDp: 1350,
    rewardRep: 220,
    rewardCards: { '53839837': 1, '04031928': 1 }, // Vampire Lord + Change of Heart
    rewardClothing: [clothingItemKey('back', 'demon_wings')],
    boardThemeId: 'se_crescent_moon',
    deck: {
      name: 'Crimson Nocturne Covenant',
      archetype: 'Dark',
      acePasscode: '53839837',
      mainDeck: [
        '53839837', '53839837', '22056710', '46986414', '38033121',
        '73752131', '73752131', '71413901', '26202165', '54652250',
        '04031928', '72892473', '55144522', '79571449', '83764718',
        '53129443', '05318639', '40619825', '44095762', '62279055',
        '97077563',
      ],
      extraDeck: [],
    },
  },
  {
    id: 'shadow_sovereign_vane',
    name: 'Shadow Sovereign Vane',
    title: 'Apex Shadow Rider · Caldera Seal',
    minRep: 850,
    arenaTitle: 'ABYSSAL DOMAIN · SACRED FLAME SEAL',
    introQuote:
      'I forged the dark circuit below Duel Academy Island. Endure -250 LP every End Phase and survive the Sacred Beast Dominion!',
    hazardText: 'Abyssal Curse: -250 LP / End Phase',
    hazardLpPerTurn: 250,
    auraHex: '#c084fc',
    startingLp: 8000,
    aiTier: 4,
    rewardDp: 2200,
    rewardRep: 320,
    rewardCards: { '06007213': 1, '32491822': 1, '69890967': 1 }, // Uria, Hamon, Raviel!
    rewardPlaymat: 'yyh_demon_forest',
    rewardClothing: [clothingItemKey('back', 'halo_ring')],
    boardThemeId: 'jjk_domain_shrine',
    deck: {
      name: 'Shadow Caldera Armageddon',
      archetype: 'Sacred Beast',
      acePasscode: '65192027',
      mainDeck: [
        '65192027', '77585513', '74677422', '74677422', '70095154',
        '70095154', '46986414', '73752131', '73752131', '71413901',
        '26202165', '04031928', '55144522', '79571449', '83764718',
        '53129443', '05318639', '40619825', '44095762', '62279055',
        '97077563',
      ],
      extraDeck: ['74157028', '01546123'],
    },
  },
  {
    id: 'shadow_camula_eclipse',
    name: 'Queen Camula (Eclipse)',
    title: 'Shadow Throne Rematch',
    minRep: 1000,
    arenaTitle: 'CAMULA THRONE · BLOOD MOON ECLIPSE',
    introQuote:
      'You broke my surface castle once, {player}. Enter my hidden sanctum where the Blood Moon claims 250 LP every turn!',
    hazardText: 'Blood Moon Curse: -250 LP / End Phase',
    hazardLpPerTurn: 250,
    auraHex: '#e11d48',
    startingLp: 8000,
    aiTier: 4,
    rewardDp: 2500,
    rewardRep: 380,
    rewardCards: { '78371393': 1, '89631139': 1 }, // Yubel + Blue-Eyes White Dragon
    rewardClothing: [clothingItemKey('topStyle', 'unlock_sacred_mantle')],
    boardThemeId: 'se_crescent_moon',
    deck: {
      name: 'Eclipse Vampire Sovereign',
      archetype: 'Shadow',
      acePasscode: '78371393',
      mainDeck: [
        '78371393', '53839837', '53839837', '40737112', '38033121',
        '38033121', '73752131', '73752131', '71413901', '26202165',
        '54652250', '04031928', '72892473', '55144522', '79571449',
        '83764718', '72302403', '05318639', '44095762', '62279055',
        '97077563',
      ],
      extraDeck: [],
    },
  },
];

export interface BountyStageDef {
  stage: number;
  targetName: string;
  targetTitle: string;
  mapId: MapId;
  locationLabel: string;
  clueText: string;
  aiTier: 2 | 3 | 4;
  startingLp: number;
  deck: UndergroundDeckTemplate;
  stageRewardDp: number;
  stageRewardRep: number;
}

export interface BountyContractDef {
  id: string;
  codeName: string;
  minRep: number;
  difficulty: 'D-Rank' | 'B-Rank' | 'A-Rank' | 'S-Rank' | 'EX-Rank';
  summary: string;
  finalRewardDp: number;
  finalRewardRep: number;
  finalRewardCards: Record<string, number>;
  finalRewardClothing?: string[];
  finalRewardPlaymat?: BoardThemeId;
  stages: BountyStageDef[];
}

export const BOUNTY_CONTRACTS: BountyContractDef[] = [
  {
    id: 'bounty_harbor_smuggler',
    codeName: 'Operation: Cargo Manifest',
    minRep: 0,
    difficulty: 'D-Rank',
    summary: 'Track two rogue deck couriers hiding along Southern Harbor and the Warehouse interior.',
    finalRewardDp: 450,
    finalRewardRep: 90,
    finalRewardCards: { '32807846': 1, '05318639': 1 }, // ROTA + Mystical Space Typhoon
    stages: [
      {
        stage: 1,
        targetName: 'Lookout Rafe',
        targetTitle: 'Harbor Pier Courier',
        mapId: 'academy_harbor',
        locationLabel: 'Southern Harbor Pier',
        clueText: 'Scout the wooden crates and lighthouse bluffs of Southern Harbor (academy_harbor).',
        aiTier: 2,
        startingLp: 8000,
        stageRewardDp: 180,
        stageRewardRep: 35,
        deck: {
          name: 'Pier Runner Swarm',
          archetype: 'Warrior',
          acePasscode: '59793705',
          mainDeck: [
            '21844576', '21844576', '58932615', '58932615', '84327329',
            '20721928', '86188410', '59793705', '24094653', '32807846',
            '55144522', '05318639', '66788016', '56120475', '04206964',
            '12607053', '97077563', '26202165', '14898066', '40619825',
          ],
          extraDeck: ['35809262'],
        },
      },
      {
        stage: 2,
        targetName: 'Quartermaster Briggs',
        targetTitle: 'Warehouse Syndicate Handler',
        mapId: 'harbor_warehouse_interior',
        locationLabel: 'Harbor Warehouse Interior',
        clueText: 'Enter the Harbor Warehouse door on the northwest pier (harbor_warehouse_interior).',
        aiTier: 3,
        startingLp: 8000,
        stageRewardDp: 260,
        stageRewardRep: 50,
        deck: {
          name: 'Warehouse Siege Gear',
          archetype: 'Ancient Gear',
          acePasscode: '83104731',
          mainDeck: [
            '83104731', '10509340', '10509340', '56094445', '56094445',
            '44729197', '71218746', '54652250', '55144522', '83764718',
            '72302403', '05318639', '66788016', '40619825', '44095762',
            '56120475', '56120475', '12607053', '97077563', '26439287',
          ],
          extraDeck: [],
        },
      },
    ],
  },
  {
    id: 'bounty_forest_poachers',
    codeName: 'Operation: Spirit Mist',
    minRep: 100,
    difficulty: 'B-Rank',
    summary: 'Intercept rogue Spirit Charm hunters operating between Slifer Creek and Forest Lake.',
    finalRewardDp: 750,
    finalRewardRep: 130,
    finalRewardCards: { '85066822': 1, '00295517': 1 }, // Water Dragon + A Legendary Ocean
    finalRewardClothing: [clothingItemKey('eyewear', 'brass_goggles')],
    stages: [
      {
        stage: 1,
        targetName: 'Trapper Kael',
        targetTitle: 'Slifer Woods Poacher',
        mapId: 'slifer_district',
        locationLabel: 'Slifer Red District',
        clueText: 'Search the wooded boardwalks of Slifer Red District (slifer_district).',
        aiTier: 3,
        startingLp: 8000,
        stageRewardDp: 260,
        stageRewardRep: 45,
        deck: {
          name: 'Mist Reef Ambush',
          archetype: 'Water',
          acePasscode: '85066822',
          mainDeck: [
            '85066822', '22587018', '22587018', '22587018', '49003308',
            '49003308', '49003308', '79979666', '26202165', '54652250',
            '00295517', '00295517', '55144522', '83764718', '05318639',
            '66788016', '40619825', '44095762', '56120475', '04206964',
          ],
          extraDeck: [],
        },
      },
      {
        stage: 2,
        targetName: 'Siren Mira',
        targetTitle: 'Forest Lake Collector',
        mapId: 'forest_lake',
        locationLabel: 'Forest Lake Shrine Trail',
        clueText: 'Corner the collector beside the misty shrine dock at Forest Lake (forest_lake).',
        aiTier: 3,
        startingLp: 8000,
        stageRewardDp: 360,
        stageRewardRep: 60,
        deck: {
          name: 'Lake Mirage Angels',
          archetype: 'Cyber Angel',
          acePasscode: '39618799',
          mainDeck: [
            '39618799', '39618799', '77235086', '77235086', '11460577',
            '11460577', '97023549', '97023549', '57116033', '24094653',
            '24094653', '32807846', '55144522', '83764718', '72302403',
            '05318639', '40619825', '44095762', '62279055', '56120475',
          ],
          extraDeck: ['10248389', '10248389'],
        },
      },
    ],
  },
  {
    id: 'bounty_abandoned_phantom',
    codeName: 'Operation: Dorm Zero',
    minRep: 250,
    difficulty: 'A-Rank',
    summary: 'Purge three rogue duelists trafficking banned shadow tablets around the Abandoned Dorm.',
    finalRewardDp: 1100,
    finalRewardRep: 185,
    finalRewardCards: { '46986414': 1, '53129443': 1 }, // Dark Magician + Dark Hole
    finalRewardPlaymat: 'destiny_hero',
    stages: [
      {
        stage: 1,
        targetName: 'Scout Sable',
        targetTitle: 'Abandoned Courtyard Watch',
        mapId: 'abandoned_grounds',
        locationLabel: 'Abandoned Dorm Grounds',
        clueText: 'Sweep the overgrown courtyard outside the Abandoned Dorm (abandoned_grounds).',
        aiTier: 3,
        startingLp: 8000,
        stageRewardDp: 340,
        stageRewardRep: 55,
        deck: {
          name: 'Dusk Ojama Control',
          archetype: 'Armed Dragon',
          acePasscode: '73879377',
          mainDeck: [
            '00980973', '00980973', '46384672', '46384672', '73879377',
            '14898066', '14898066', '12482652', '42941100', '79335209',
            '26202165', '54652250', '24094653', '55144522', '83764718',
            '53129443', '66788016', '40619825', '56120475', '97077563',
          ],
          extraDeck: ['90140980'],
        },
      },
      {
        stage: 2,
        targetName: 'Acolyte Moris',
        targetTitle: 'Cavern Seal Breaker',
        mapId: 'spirit_cavern',
        locationLabel: 'Spirit Cavern',
        clueText: 'Track his trail into the crystal chambers of Spirit Cavern (spirit_cavern).',
        aiTier: 3,
        startingLp: 8000,
        stageRewardDp: 420,
        stageRewardRep: 70,
        deck: {
          name: 'Crystal Shadow Curse',
          archetype: 'Toon',
          acePasscode: '64631466',
          mainDeck: [
            '64631466', '41426869', '15259703', '89997728', '90960358',
            '42386471', '42386471', '15270885', '07898693', '85639257',
            '54652250', '79571449', '55144522', '83764718', '72302403',
            '05318639', '62279055', '04206964', '12607053', '44095762',
          ],
          extraDeck: [],
        },
      },
      {
        stage: 3,
        targetName: 'Warden Hex',
        targetTitle: 'Dorm Zero Ringleader',
        mapId: 'underground_colosseum',
        locationLabel: 'Undercroft Duel Colosseum',
        clueText: 'Finish the sweep inside the Undercroft Duel Colosseum (underground_colosseum).',
        aiTier: 4,
        startingLp: 8000,
        stageRewardDp: 560,
        stageRewardRep: 95,
        deck: {
          name: 'Dorm Zero Dark Covenant',
          archetype: 'Dark Magician',
          acePasscode: '40737112',
          mainDeck: [
            '40737112', '46986414', '46986414', '38033121', '38033121',
            '73752131', '73752131', '71413901', '71413901', '26202165',
            '54652250', '04031928', '72892473', '55144522', '79571449',
            '83764718', '72302403', '05318639', '44095762', '62279055',
            '97077563',
          ],
          extraDeck: [],
        },
      },
    ],
  },
  {
    id: 'bounty_volcano_warlord',
    codeName: 'Operation: Caldera Ember',
    minRep: 500,
    difficulty: 'S-Rank',
    summary: 'Hunt down the Crimson Mercenary attempting to harvest magma energy at Volcano Ridge.',
    finalRewardDp: 1600,
    finalRewardRep: 240,
    finalRewardCards: { '32543380': 1, '79856792': 1 }, // Volcanic Doomfire + Rainbow Dragon
    finalRewardClothing: [clothingItemKey('jacketStyle', 'leather_biker')],
    stages: [
      {
        stage: 1,
        targetName: 'Pyro Runner Ash',
        targetTitle: 'Caldera Scout',
        mapId: 'volcano_ridge',
        locationLabel: 'Volcano Ridge Trail',
        clueText: 'Intercept the scout along the lava trails of Volcano Ridge (volcano_ridge).',
        aiTier: 4,
        startingLp: 8000,
        stageRewardDp: 520,
        stageRewardRep: 85,
        deck: {
          name: 'Volcanic Forge Strike',
          archetype: 'Volcanic',
          acePasscode: '32543380',
          mainDeck: [
            '32543380', '81020140', '66436257', '54514594', '58932615',
            '58932615', '59793705', '40044918', '26202165', '55144522',
            '79571449', '83764718', '53129443', '05318639', '40619825',
            '44095762', '62279055', '56120475', '97077563', '24094653',
          ],
          extraDeck: ['35809262'],
        },
      },
      {
        stage: 2,
        targetName: 'Crimson Warlord Rex',
        targetTitle: 'High-Priority Fugitive',
        mapId: 'shadow_sanctum',
        locationLabel: 'Shadow Caldera Sanctum',
        clueText: 'Track Rex into the Shadow Caldera Sanctum below Camula’s Throne (shadow_sanctum).',
        aiTier: 4,
        startingLp: 8000,
        stageRewardDp: 750,
        stageRewardRep: 120,
        deck: {
          name: 'Blue-Eyes Obsidian Syndicate',
          archetype: 'Blue-Eyes',
          acePasscode: '89631139',
          mainDeck: [
            '89631139', '89631139', '74677422', '17985575', '17985575',
            '43973174', '43973174', '97590288', '11091375', '62113340',
            '14898066', '26202165', '55144522', '79571449', '83764718',
            '53129443', '05318639', '40619825', '44095762', '56120475',
            '97077563',
          ],
          extraDeck: ['23995346'],
        },
      },
    ],
  },
  {
    id: 'bounty_eclipse_phantom',
    codeName: 'Operation: Moonlit Throne',
    minRep: 750,
    difficulty: 'EX-Rank',
    summary: 'Eliminate the Shadow Broker syndicate cell inside Camula’s Gothic Keep.',
    finalRewardDp: 2400,
    finalRewardRep: 350,
    finalRewardCards: { '40418351': 1, '83965310': 1 }, // Cyberdark Dragon + Destiny HERO - Plasma
    finalRewardPlaymat: 'se_academy_gothic',
    stages: [
      {
        stage: 1,
        targetName: 'Gatekeeper Thorne',
        targetTitle: 'Gothic Courtyard Warden',
        mapId: 'camula_castle',
        locationLabel: 'Camula Castle Grounds',
        clueText: 'Confront Thorne before the moonlit doors of Camula’s Castle (camula_castle).',
        aiTier: 4,
        startingLp: 8000,
        stageRewardDp: 680,
        stageRewardRep: 100,
        deck: {
          name: 'Gothic Cyberdark',
          archetype: 'Cyberdark',
          acePasscode: '40418351',
          mainDeck: [
            '40418351', '77625948', '41230939', '03019642', '70095154',
            '70095154', '26439287', '03370104', '37630732', '24094653',
            '55144522', '79571449', '83764718', '53129443', '05318639',
            '44095762', '62279055', '56120475', '97077563', '77585513',
          ],
          extraDeck: ['74157028', '01546123'],
        },
      },
      {
        stage: 2,
        targetName: 'Inquisitor Corvus',
        targetTitle: 'Throne Room Shadow Agent',
        mapId: 'camula_throne_interior',
        locationLabel: 'Camula Throne Hall',
        clueText: 'Enter Camula’s Castle Keep doors and corner Corvus inside (camula_throne_interior).',
        aiTier: 4,
        startingLp: 8000,
        stageRewardDp: 950,
        stageRewardRep: 150,
        deck: {
          name: 'Destiny Eclipse Tribunal',
          archetype: 'Destiny HERO',
          acePasscode: '83965310',
          mainDeck: [
            '83965310', '81866673', '54749427', '86676862', '40044918',
            '59793705', '89943723', '57116033', '24094653', '45906428',
            '32807846', '55144522', '79571449', '83764718', '53129443',
            '05318639', '40619825', '44095762', '62279055', '97077563',
          ],
          extraDeck: ['35809262', '61204971', '25366484'],
        },
      },
    ],
  },
];

export type BlackMarketCategory = 'card' | 'pack' | 'cosmetic' | 'playmat';

export interface BlackMarketOffer {
  id: string;
  category: BlackMarketCategory;
  name: string;
  description: string;
  priceDp: number;
  minRep: number;
  passcode?: string;
  packCardPasscodes?: string[];
  clothingKey?: string;
  boardThemeId?: BoardThemeId;
  badgeText: string;
}

const BLACK_MARKET_SINGLES_POOL: Array<{
  passcode: string;
  priceDp: number;
  minRep: number;
  note: string;
}> = [
  { passcode: '70095154', priceDp: 420, minRep: 0, note: 'Signature Level 5 Machine Special Summon.' },
  { passcode: '44095762', priceDp: 480, minRep: 0, note: 'Classic battle-phase Trap staple.' },
  { passcode: '83764718', priceDp: 500, minRep: 0, note: 'Revive any monster from either Graveyard.' },
  { passcode: '74677422', priceDp: 460, minRep: 50, note: 'Iconic DARK Dragon powerhouse.' },
  { passcode: '77585513', priceDp: 580, minRep: 100, note: 'Locks down opponent Trap Cards completely.' },
  { passcode: '38033121', priceDp: 540, minRep: 100, note: 'Beloved Spellcaster empowered by Graveyard magicians.' },
  { passcode: '46986414', priceDp: 560, minRep: 150, note: 'The ultimate wizard in terms of attack and defense.' },
  { passcode: '89631139', priceDp: 680, minRep: 200, note: 'Legendary 3000 ATK Dragon engine of destruction.' },
  { passcode: '40737112', priceDp: 720, minRep: 250, note: 'Forbidden Ritual/Chaos Spellcaster staple.' },
  { passcode: '01546123', priceDp: 760, minRep: 350, note: '4000 ATK piercing Cyber Dragon Fusion.' },
  { passcode: '83965310', priceDp: 820, minRep: 450, note: 'Destiny HERO boss monster.' },
  { passcode: '32543380', priceDp: 790, minRep: 450, note: 'Axel Brodie’s blazing Volcanic boss monster.' },
  { passcode: '79856792', priceDp: 850, minRep: 500, note: '4000 ATK Ultimate Crystal Beast dragon.' },
  { passcode: '40418351', priceDp: 840, minRep: 550, note: 'Underground Cyberdark Dragon fusion ace.' },
  { passcode: '53839837', priceDp: 780, minRep: 500, note: 'Camula’s immortal Vampire aristocrat.' },
  { passcode: '65192027', priceDp: 960, minRep: 700, note: 'Dark Armed Dragon — apex DARK destroyer.' },
  { passcode: '06007213', priceDp: 1100, minRep: 850, note: 'Sacred Beast — Uria, Lord of Searing Flames.' },
  { passcode: '32491822', priceDp: 1100, minRep: 850, note: 'Sacred Beast — Hamon, Lord of Striking Thunder.' },
  { passcode: '69890967', priceDp: 1100, minRep: 850, note: 'Sacred Beast — Raviel, Lord of Phantasms.' },
];

const BLACK_MARKET_PACKS: Array<{
  id: string;
  name: string;
  description: string;
  priceDp: number;
  minRep: number;
  pool: string[];
}> = [
  {
    id: 'pack_smuggler_vault',
    name: 'Smuggler’s Iron Crate (3 Cards)',
    description: 'Guaranteed 3 authentic GX Machine, HERO, or staple Spell/Trap cards.',
    priceDp: 340,
    minRep: 0,
    pool: ['70095154', '26439287', '37630732', '83104731', '40044918', '05318639', '56120475', '32807846'],
  },
  {
    id: 'pack_crimson_ring',
    name: 'Colosseum High-Rollers Pack (3 Cards)',
    description: 'High-value Underground ring pulls: Dragons, Armed Dragons, and Dark Magicians.',
    priceDp: 560,
    minRep: 150,
    pool: ['74677422', '96561011', '73879377', '46986414', '38033121', '77585513', '44095762', '83764718'],
  },
  {
    id: 'pack_shadow_reliquary',
    name: 'Shadow Caldera Reliquary (3 Cards)',
    description: 'Forbidden Shadow Duel rares: Cyberdarks, Vampires, Sacred Beasts & Chaos staples.',
    priceDp: 890,
    minRep: 450,
    pool: ['53839837', '40418351', '65192027', '40737112', '83965310', '78371393', '06007213', '32491822', '69890967', '04031928'],
  },
];

const BLACK_MARKET_COSMETICS: BlackMarketOffer[] = [
  {
    id: 'cos_bm_gothic_coat',
    category: 'cosmetic',
    name: 'Nocturne Gothic Tailcoat',
    description: 'High-collar swallowtail coat unlocked in your Wardrobe & Boutique.',
    priceDp: 420,
    minRep: 0,
    clothingKey: clothingItemKey('jacketStyle', 'gothic_tailcoat'),
    badgeText: 'Jacket',
  },
  {
    id: 'cos_bm_chaos_disk',
    category: 'cosmetic',
    name: 'Shadow Chaos Duel Disk',
    description: 'Violet obsidian Duel Disk frame worn by Shadow Rider duelists.',
    priceDp: 520,
    minRep: 100,
    clothingKey: clothingItemKey('wrist', 'chaos_disk'),
    badgeText: 'Duel Disk',
  },
  {
    id: 'cos_bm_opera_mask',
    category: 'cosmetic',
    name: 'Nightshroud Phantom Visor',
    description: 'Half-face midnight masquerade mask for anonymous Colosseum duels.',
    priceDp: 460,
    minRep: 150,
    clothingKey: clothingItemKey('eyewear', 'opera_mask'),
    badgeText: 'Eyewear',
  },
  {
    id: 'cos_bm_demon_wings',
    category: 'cosmetic',
    name: 'Nightshade Obsidian Wings',
    description: 'Signature dark gothic back wings worn by Shadow elites.',
    priceDp: 680,
    minRep: 350,
    clothingKey: clothingItemKey('back', 'demon_wings'),
    badgeText: 'Back Gear',
  },
  {
    id: 'cos_bm_prism_wings',
    category: 'cosmetic',
    name: 'Prism Hologram Wing Pack',
    description: 'Rare crystalline duel wing projectors confiscated from KaibaCorp test vaults.',
    priceDp: 820,
    minRep: 600,
    clothingKey: clothingItemKey('back', 'card_wing_pack'),
    badgeText: 'Back Gear',
  },
];

const BLACK_MARKET_PLAYMATS: BlackMarketOffer[] = [
  {
    id: 'mat_bm_shadow_realm',
    category: 'playmat',
    name: 'Playmat: Shadow Realm Abyss',
    description: 'Equips & unlocks the official Shadow Realm playmat inside Board Editor.',
    priceDp: 600,
    minRep: 100,
    boardThemeId: 'shadow_realm',
    badgeText: 'Playmat',
  },
  {
    id: 'mat_bm_red_eyes',
    category: 'playmat',
    name: 'Playmat: Red-Eyes Obsidian Forge',
    description: 'Equips & unlocks the Red-Eyes Black Dragon volcanic playmat.',
    priceDp: 650,
    minRep: 200,
    boardThemeId: 'red_eyes',
    badgeText: 'Playmat',
  },
  {
    id: 'mat_bm_se_madness',
    category: 'playmat',
    name: 'Playmat: Crescent Resonance',
    description: 'Unlocks the Soul Eater-inspired Crimson Crescent Madness playmat.',
    priceDp: 680,
    minRep: 300,
    boardThemeId: 'se_madness_wavelength',
    badgeText: 'Playmat',
  },
  {
    id: 'mat_bm_jjk_domain',
    category: 'playmat',
    name: 'Playmat: Abyssal Domain Shrine',
    description: 'Unlocks the Abyssal Domain Shrine playmat in Board Editor.',
    priceDp: 780,
    minRep: 500,
    boardThemeId: 'jjk_domain_shrine',
    badgeText: 'Playmat',
  },
];

export function getRotatingBlackMarketOffers(
  rotationSeed: number,
  playerRep: number
): BlackMarketOffer[] {
  const seed = Math.abs(Math.floor(rotationSeed)) || 1;
  // Deterministic rotation picking 6 singles + all unlocked/next packs + 3 cosmetics + 2 playmats
  const rotatedSingles: BlackMarketOffer[] = [];
  const poolLen = BLACK_MARKET_SINGLES_POOL.length;
  const pickedIndices = new Set<number>();
  for (let i = 0; i < 8; i++) {
    const idx = (seed * 3 + i * 5) % poolLen;
    if (pickedIndices.has(idx)) continue;
    pickedIndices.add(idx);
    const entry = BLACK_MARKET_SINGLES_POOL[idx];
    rotatedSingles.push({
      id: `bm_card_${entry.passcode}`,
      category: 'card',
      name: entry.note,
      description: entry.note,
      priceDp: entry.priceDp,
      minRep: entry.minRep,
      passcode: entry.passcode,
      badgeText: entry.minRep > playerRep ? `Rep ${entry.minRep}` : 'Single',
    });
  }

  const packOffers: BlackMarketOffer[] = BLACK_MARKET_PACKS.map((p, idx) => {
    const pick: string[] = [];
    for (let j = 0; j < 3; j++) {
      pick.push(p.pool[(seed + idx * 2 + j * 3) % p.pool.length]);
    }
    return {
      id: p.id,
      category: 'pack',
      name: p.name,
      description: p.description,
      priceDp: p.priceDp,
      minRep: p.minRep,
      packCardPasscodes: pick,
      badgeText: '3-Pack',
    };
  });

  const cosmetics: BlackMarketOffer[] = [];
  for (let i = 0; i < 3; i++) {
    cosmetics.push(BLACK_MARKET_COSMETICS[(seed + i) % BLACK_MARKET_COSMETICS.length]);
  }
  const mats: BlackMarketOffer[] = [];
  for (let i = 0; i < 2; i++) {
    mats.push(BLACK_MARKET_PLAYMATS[(seed + i) % BLACK_MARKET_PLAYMATS.length]);
  }

  return [...rotatedSingles, ...packOffers, ...cosmetics, ...mats];
}
