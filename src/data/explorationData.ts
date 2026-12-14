/**
 * Expanded World Exploration, Secret Locations, Multi-Floor Dungeon Puzzles,
 * Collectible Keys/Artifacts, and 5 Legendary Duelist Encounters.
 * All decks & card rewards strictly reference authentic Yu-Gi-Oh! TCG cards in tcgCards.ts.
 */

import type { DeckDefinition } from './tcgCards';
import type { CharacterAppearance, HologramStyleId, MapId, TimeOfDay, WeatherId } from '../types/game';
import type { BoardThemeId } from './duelBoards';

export interface KeyItemDef {
  id: string;
  name: string;
  description: string;
  rarity: 'Key Item' | 'Relic Key';
}

export const KEY_ITEMS: Record<string, KeyItemDef> = {
  spirit_compass: {
    id: 'spirit_compass',
    name: 'Spirit Navigator Compass',
    description: 'Allows passage from Southern Harbor to Misty Spirit Isle regardless of weather.',
    rarity: 'Key Item',
  },
  obsidian_key: {
    id: 'obsidian_key',
    name: 'Obsidian Sanctum Key',
    description: 'Carved basalt key that opens the sealed gate inside Obsidian Temple B1.',
    rarity: 'Relic Key',
  },
  lab_keycard: {
    id: 'lab_keycard',
    name: 'KaibaCorp Alpha Keycard',
    description: 'Clearance pass granting elevator access to the Abandoned Lab Prototype Vault.',
    rarity: 'Key Item',
  },
  millennium_seal: {
    id: 'millennium_seal',
    name: 'Millennium Sun Seal',
    description: 'Ancient stone crest allowing passage into Millennium Ruins at any time of day.',
    rarity: 'Relic Key',
  },
};

export interface ArtifactDef {
  id: string;
  name: string;
  locationName: string;
  rarity: 'Rare' | 'Ultra Rare' | 'Mythic Relic';
  lore: string;
}

export const COLLECTIBLE_ARTIFACTS: ArtifactDef[] = [
  {
    id: 'art_mist_pearl',
    name: 'Tidal Spirit Pearl',
    locationName: 'Misty Spirit Isle',
    rarity: 'Rare',
    lore: 'A luminous pearl washed ashore when sea mist meets Duel Academy harbor tides.',
  },
  {
    id: 'art_obsidian_tablet',
    name: 'Obsidian Hieroglyph Tablet',
    locationName: 'Obsidian Temple B1',
    rarity: 'Ultra Rare',
    lore: 'Inscribed with twin-monster summoning glyphs from before Duel Academy was built.',
  },
  {
    id: 'art_sanctum_crown',
    name: 'High Priest Emblem',
    locationName: 'Obsidian Temple Sanctum',
    rarity: 'Mythic Relic',
    lore: 'Ceremonial dragon crest guarded by the Spirit of the Obsidian Sanctum.',
  },
  {
    id: 'art_holo_core',
    name: 'Solid Vision Mk-Zero Core',
    locationName: 'Abandoned Lab — Reactor Vault',
    rarity: 'Ultra Rare',
    lore: 'KaibaCorp experimental hologram prism capable of projecting solid-light battle arenas.',
  },
  {
    id: 'art_millennium_sundial',
    name: 'Pharaoh Sun Dial Fragment',
    locationName: 'Millennium Sandstone Ruins',
    rarity: 'Mythic Relic',
    lore: 'Ancient sandstone relic aligned to sunset and starlight over Duel Academy Island.',
  },
  {
    id: 'art_grand_trophy',
    name: 'World Summit Laurels',
    locationName: 'Global Championship Stadium',
    rarity: 'Mythic Relic',
    lore: 'Gilded crest awarded to contenders who ascend the KaibaCorp Championship Stage.',
  },
];

export interface SecretLocationMeta {
  mapId: MapId;
  name: string;
  category: 'Hidden Island' | 'Multi-Floor Dungeon' | 'Abandoned Lab' | 'Ancient Ruins' | 'Championship Arena';
  accessFrom: string;
  discoveryHint: string;
  allowedWeather?: WeatherId[];
  allowedTimes?: TimeOfDay[];
  minChapter?: number;
}

export const SECRET_LOCATIONS: SecretLocationMeta[] = [
  {
    mapId: 'misty_spirit_isle',
    name: 'Misty Spirit Isle',
    category: 'Hidden Island',
    accessFrom: 'Southern Harbor West Pier',
    discoveryHint: 'Board the secret skiff on Southern Harbor West Beach during Fog, Rain, Heavy Rain, or Night (or carry a Spirit Compass).',
    allowedWeather: ['fog', 'rain', 'heavy_rain', 'storm'],
    allowedTimes: ['night'],
  },
  {
    mapId: 'obsidian_temple_b1',
    name: 'Obsidian Temple — B1',
    category: 'Multi-Floor Dungeon',
    accessFrom: 'Spirit Cavern North-East Seal',
    discoveryHint: 'Investigate the northern obsidian stairways inside Spirit Cavern.',
  },
  {
    mapId: 'obsidian_temple_sanctum',
    name: 'Obsidian Temple — Sanctum',
    category: 'Multi-Floor Dungeon',
    accessFrom: 'Obsidian Temple — B1 (Locked Gate)',
    discoveryHint: 'Solve the 3-Rune Pedestal puzzle in Obsidian Temple B1 and unlock the Sanctum gate with an Obsidian Key.',
  },
  {
    mapId: 'abandoned_lab_f1',
    name: 'Abandoned Research Wing',
    category: 'Abandoned Lab',
    accessFrom: 'Abandoned Dorm Grounds East',
    discoveryHint: 'Reach Chapter 2+ and inspect the overgrown steel bunker door east of Abandoned Dorm Grounds.',
    minChapter: 2,
  },
  {
    mapId: 'abandoned_lab_vault',
    name: 'Solid Vision Prototype Vault',
    category: 'Abandoned Lab',
    accessFrom: 'Abandoned Research Wing Elevator',
    discoveryHint: 'Bypass the Lab Security Terminal on Floor 1 to obtain the KaibaCorp Alpha Keycard.',
  },
  {
    mapId: 'millennium_ruins',
    name: 'Millennium Sandstone Ruins',
    category: 'Ancient Ruins',
    accessFrom: 'Volcano Ridge West Overlook',
    discoveryHint: 'Travel west along Volcano Ridge during Sunset, Evening, or Night (or hold the Millennium Sun Seal).',
    allowedTimes: ['sunset', 'evening', 'night'],
  },
  {
    mapId: 'championship_stadium',
    name: 'Global Championship Stadium',
    category: 'Championship Arena',
    accessFrom: 'Grand Duel Arena North Tunnel',
    discoveryHint: 'Walk through the north VIP corridor inside the Grand Duel Arena Hall.',
  },
];

export interface LegendaryDuelistDef {
  id: string;
  name: string;
  title: string;
  mapId: MapId;
  locationLabel: string;
  strategyLabel: string;
  difficulty: 'rival' | 'boss';
  startingLp: number;
  introQuote: string;
  victoryQuote: string;
  boardThemeId: BoardThemeId;
  appearance: Partial<CharacterAppearance> & {
    gender: 'male' | 'female';
    hairColor: string;
    skinTone: string;
    eyeColor: string;
  };
  deck: DeckDefinition;
  rewardDp: number;
  rewardRep: number;
  rewardCards: Record<string, number>;
  rewardArtifactId?: string;
  rewardHologramId?: HologramStyleId;
  rewardClothing?: string[];
  rewardTitle: string;
  rematchBonusDp: number;
}

export const LEGENDARY_DUELISTS: LegendaryDuelistDef[] = [
  {
    id: 'legend_mist_siren',
    name: 'Siren Asteria',
    title: 'Keeper of Misty Spirit Isle',
    mapId: 'misty_spirit_isle',
    locationLabel: 'Misty Spirit Isle Tide Altar',
    strategyLabel: 'Oceanic Dragon Control & Defense Piercing',
    difficulty: 'rival',
    startingLp: 8000,
    introQuote:
      'Only duelists guided by fog, tide, or spirit reach this hidden cove, {player}. Let the waves test your resolve!',
    victoryQuote:
      'Your monsters cut straight through the mist! Take this relic and the Prism Tide Holo Lens.',
    boardThemeId: 'ancient_egyptian',
    appearance: {
      gender: 'female',
      frontHair: 'hime_cut',
      backHair: 'wavy_long',
      hairColor: '#38bdf8',
      hairHighlightColor: '#e0f2fe',
      hairHighlightPattern: 'tips',
      skinTone: '#fdd4bc',
      eyeColor: '#0284c7',
      topStyle: 'kimono_top',
      topColor: '#0e7490',
      jacketStyle: 'haori_coat',
      jacketColor: '#164e63',
      bottomStyle: 'layered_skirt',
      bottomColor: '#083344',
      shoeStyle: 'sandals',
      accessories: {
        eyewear: 'none',
        headgear: 'flower_crown',
        neck: 'pearl_necklace',
        wrist: 'royal_disk_emerald',
        ear: 'sapphire_drops',
        back: 'spirit_orbs',
      },
    },
    deck: {
      id: 'legend_mist_siren_deck',
      name: 'Abyssal Tide Protocol',
      archetype: 'Water',
      description: 'Empowered WATER beatdown fueled by A Legendary Ocean, Water Dragon, and trap disruption.',
      acePasscode: '85066822',
      mainDeck: [
        '85066822', '85066822',
        '22587018', '22587018', '22587018',
        '49003308', '49003308', '49003308',
        '85639257', '85639257',
        '79979666', '79979666',
        '00295517', '00295517', '00295517',
        '73628505',
        '55144522',
        '83764718',
        '05318639',
        '44095762',
        '62279055',
        '97077563',
        '56120475',
        '12607053',
      ],
      extraDeck: [],
    },
    rewardDp: 900,
    rewardRep: 45,
    rewardCards: { '85066822': 1, '00295517': 1 },
    rewardArtifactId: 'art_mist_pearl',
    rewardHologramId: 'solid_vision_cyan',
    rewardTitle: 'Mist Voyager',
    rematchBonusDp: 450,
  },
  {
    id: 'legend_priest_seto',
    name: 'High Priest Seto-Rei',
    title: 'Guardian of Obsidian Sanctum',
    mapId: 'obsidian_temple_sanctum',
    locationLabel: 'Obsidian Temple — B2 Sanctum',
    strategyLabel: 'Blue-Eyes Dragon Majesty & Flute Rush',
    difficulty: 'boss',
    startingLp: 8000,
    introQuote:
      'You solved the obsidian glyphs and crossed the sealed threshold. Behold the White Dragon etched in stone!',
    victoryQuote:
      'Magnificent! The Blue-Eyes acknowledges your strength. Wear the Royal Crest with pride!',
    boardThemeId: 'ancient_egyptian',
    appearance: {
      gender: 'male',
      frontHair: 'kaiser_part',
      backHair: 'spiky_mane',
      hairColor: '#472a18',
      skinTone: '#f1c29b',
      eyeColor: '#2563eb',
      topStyle: 'duel_tunic',
      topColor: '#f8fafc',
      topTrimColor: '#e8b931',
      jacketStyle: 'long_duster',
      jacketColor: '#f8fafc',
      bottomStyle: 'formal_tux_pants',
      bottomColor: '#1e293b',
      shoeStyle: 'tall_boots',
      accessories: {
        eyewear: 'none',
        headgear: 'none',
        neck: 'gold_pendant',
        wrist: 'unlock_gold_disk',
        ear: 'gold_studs',
        back: 'cape_flowing',
      },
    },
    deck: {
      id: 'legend_priest_seto_deck',
      name: 'Obsidian Blue-Eyes Majesty',
      archetype: 'Blue-Eyes',
      description: 'Devastating 3000 ATK Blue-Eyes White Dragon beatdown backed by Lord of D. & Flute surges.',
      acePasscode: '89631139',
      mainDeck: [
        '89631139', '89631139', '89631139',
        '17985575', '17985575',
        '43973174', '43973174',
        '11091375', '11091375', '11091375',
        '97590288', '97590288',
        '62113340', '62113340',
        '55144522',
        '79571449',
        '83764718',
        '53129443',
        '40619825',
        '44095762',
        '62279055',
        '97077563',
        '56120475',
      ],
      extraDeck: [],
    },
    rewardDp: 1500,
    rewardRep: 70,
    rewardCards: { '89631139': 1, '43973174': 1 },
    rewardArtifactId: 'art_sanctum_crown',
    rewardHologramId: 'obelisk_gold',
    rewardClothing: ['jacketStyle:long_duster'],
    rewardTitle: 'Sanctum Dragonmaster',
    rematchBonusDp: 700,
  },
  {
    id: 'legend_dr_kronos',
    name: 'Director Voss',
    title: 'Rogue Solid Vision Architect',
    mapId: 'abandoned_lab_vault',
    locationLabel: 'Abandoned Lab — Reactor Vault',
    strategyLabel: 'Power Bond Cyber Dragon OTK & Piercing Gears',
    difficulty: 'boss',
    startingLp: 8000,
    introQuote:
      'Step carefully around the Mk-Zero hologram emitters, {player}. My Cyber End protocol calculates zero chance of your survival!',
    victoryQuote:
      'Unbelievable! My reactor algorithms shattered... Take the Cyber Neon Projector firmware!',
    boardThemeId: 'cybernetic',
    appearance: {
      gender: 'male',
      frontHair: 'visor_bangs',
      backHair: 'tapered_fade',
      hairColor: '#94a3b8',
      skinTone: '#fdd4bc',
      eyeColor: '#38bdf8',
      topStyle: 'turtleneck',
      topColor: '#0f172a',
      jacketStyle: 'lab_coat',
      jacketColor: '#f8fafc',
      bottomStyle: 'tapered_slacks',
      bottomColor: '#1e293b',
      shoeStyle: 'cyber_greaves',
      accessories: {
        eyewear: 'cyber_visor_red',
        headgear: 'headset_mic',
        neck: 'chain_silver',
        wrist: 'cyber_disk',
        ear: 'cyber_earpiece',
        back: 'cyber_thruster',
      },
    },
    deck: {
      id: 'legend_dr_kronos_deck',
      name: 'Mk-Zero Cyber End Surge',
      archetype: 'Cyber Dragon',
      description: 'Double-Power Bond Cyber Twin & Cyber End Dragon OTK reinforced with Ancient Gear Golem.',
      acePasscode: '74157028',
      mainDeck: [
        '70095154', '70095154', '70095154',
        '83104731', '83104731',
        '26439287', '26439287',
        '03370104', '03370104',
        '71218746', '71218746',
        '37630732', '37630732', '37630732',
        '24094653', '24094653',
        '55144522',
        '79571449',
        '83764718',
        '05318639',
        '44095762',
        '62279055',
        '97077563',
      ],
      extraDeck: ['74157028', '74157028', '01546123', '01546123'],
    },
    rewardDp: 1650,
    rewardRep: 80,
    rewardCards: { '74157028': 1, '37630732': 1 },
    rewardArtifactId: 'art_holo_core',
    rewardHologramId: 'cyber_neon',
    rewardClothing: ['jacketStyle:lab_coat', 'eyewear:cyber_visor_red'],
    rewardTitle: 'Cyber Architect',
    rematchBonusDp: 800,
  },
  {
    id: 'legend_pharaoh_echo',
    name: 'Shadow Pharaoh Echo',
    title: 'Remnant of the Ancient Ruins',
    mapId: 'millennium_ruins',
    locationLabel: 'Millennium Sandstone Ruins Altar',
    strategyLabel: 'Millennium Dark Magician Spell & Trap Mastery',
    difficulty: 'boss',
    startingLp: 8000,
    introQuote:
      'Sunset awakens the stone obelisk, challenger. Show this ancient civilization the heart of a true King of Games!',
    victoryQuote:
      'The light of your spirit shines brighter than gold! Claim the Millennium Prism Hologram!',
    boardThemeId: 'ancient_egyptian',
    appearance: {
      gender: 'male',
      frontHair: 'unlock_pharaoh_spikes',
      backHair: 'silver_spiked_back',
      hairColor: '#1e1b2e',
      hairHighlightColor: '#facc15',
      hairHighlightPattern: 'tips',
      skinTone: '#d99864',
      eyeColor: '#a855f7',
      topStyle: 'unlock_sacred_mantle',
      topColor: '#312e81',
      topTrimColor: '#facc15',
      jacketStyle: 'champion_mantle',
      jacketColor: '#3b0764',
      bottomStyle: 'formal_tux_pants',
      bottomColor: '#111827',
      shoeStyle: 'tall_boots',
      accessories: {
        eyewear: 'unlock_ancient_monocle',
        headgear: 'none',
        neck: 'gold_pendant',
        wrist: 'unlock_gold_disk',
        ear: 'gold_studs',
        back: 'cape_flowing',
      },
    },
    deck: {
      id: 'legend_pharaoh_echo_deck',
      name: 'Millennium Spellcaster Legacy',
      archetype: 'Dark Magician',
      description: 'Legend-tier Spellcaster & Fiend control with Dark Magician, Summoned Skull, Change of Heart & Mirror Force.',
      acePasscode: '46986414',
      mainDeck: [
        '46986414', '46986414', '46986414',
        '38033121', '38033121',
        '70781052', '70781052',
        '73752131', '73752131',
        '71413901', '71413901',
        '04031928',
        '72892473',
        '55144522',
        '79571449',
        '83764718',
        '72302403',
        '53129443',
        '05318639',
        '44095762',
        '62279055',
        '97077563',
        '12607053',
      ],
      extraDeck: [],
    },
    rewardDp: 2000,
    rewardRep: 100,
    rewardCards: { '46986414': 1, '04031928': 1, '44095762': 1 },
    rewardArtifactId: 'art_millennium_sundial',
    rewardHologramId: 'millennium_prism',
    rewardClothing: ['frontHair:unlock_pharaoh_spikes', 'eyewear:unlock_ancient_monocle'],
    rewardTitle: 'Millennium Heir',
    rematchBonusDp: 950,
  },
  {
    id: 'legend_apex_champion',
    name: 'Grandmaster Vaelen',
    title: 'Global Circuit Hall of Famer',
    mapId: 'championship_stadium',
    locationLabel: 'Global Championship Center Ring',
    strategyLabel: 'Toons, Relinquished & Crimson Flare Dominance',
    difficulty: 'boss',
    startingLp: 8000,
    introQuote:
      'Every spotlight in the World Championship Stadium points to center stage, {player}. Let’s give the crowd a legendary exhibition!',
    victoryQuote:
      'What a finish! The entire stadium is on its feet — you are ready to rule the World Championship!',
    boardThemeId: 'tournament_arena',
    appearance: {
      gender: 'male',
      frontHair: 'unlock_crimson_flare',
      backHair: 'crimson_cape_mane',
      hairColor: '#dc2626',
      hairHighlightColor: '#fde047',
      hairHighlightPattern: 'streak',
      skinTone: '#f1c29b',
      eyeColor: '#f59e0b',
      topStyle: 'unlock_pro_coat',
      topColor: '#1d4ed8',
      topTrimColor: '#facc15',
      jacketStyle: 'champion_mantle',
      jacketColor: '#0f172a',
      bottomStyle: 'formal_tux_pants',
      bottomColor: '#0f172a',
      shoeStyle: 'racing_shoes',
      accessories: {
        eyewear: 'aviator_shades',
        headgear: 'unlock_champion_crown',
        neck: 'unlock_kaiser_scarf',
        wrist: 'royal_disk_emerald',
        ear: 'star_pin',
        back: 'card_wing_pack',
      },
    },
    deck: {
      id: 'legend_apex_champion_deck',
      name: 'World Circuit Crimson Fusion',
      archetype: 'Elemental HERO',
      description: 'Exhibition tournament powerhouse combining Neos, Flame Wingman, Skyscraper & Relinquished.',
      acePasscode: '89943723',
      mainDeck: [
        '89943723', '89943723',
        '40044918', '40044918',
        '59793705', '59793705',
        '21844576', '58932615', '20721928', '84327329',
        '64631466', '41426869',
        '24094653', '45906428',
        '63035430', '32807846', '00213326',
        '55144522', '83764718', '05318639',
        '44095762', '62279055', '97077563',
      ],
      extraDeck: ['35809262', '35809262', '25366484', '61204971'],
    },
    rewardDp: 2200,
    rewardRep: 120,
    rewardCards: { '89943723': 1, '64631466': 1, '62279055': 1 },
    rewardArtifactId: 'art_grand_trophy',
    rewardHologramId: 'crimson_flare',
    rewardClothing: ['topStyle:unlock_pro_coat', 'frontHair:unlock_crimson_flare'],
    rewardTitle: 'Stadium Sovereign',
    rematchBonusDp: 1100,
  },
];

export function getLegendaryDuelist(id: string): LegendaryDuelistDef | undefined {
  return LEGENDARY_DUELISTS.find((d) => d.id === id);
}
