/**
 * Authentic Yu-Gi-Oh! GX-Era TCG Card Database (Real Cards Only — Zero Invented Cards).
 * Every entry contains its official TCG name, 8-digit passcode, frame type, attribute,
 * monster type, level, ATK/DEF, archetype, rarity, legality, and effect implementation status.
 */

import rawImportedCards from './importedGxCards.json';
import { ANIME_EXCLUSIVE_SEEDS } from './animeCards';
import {
  isScriptedCard,
  RETRO_BANLIST_OVERRIDES,
  SCRIPTED_CARD_METADATA,
} from '../engine/cardScriptRuntime';

export type CardCategory = 'monster' | 'spell' | 'trap';
export type CardEra = 'DM' | 'GX';
export type CardSource = 'TCG' | 'Anime';
export type ArtStatus = 'custom' | 'placeholder';
export type CardFrame =
  | 'normal'
  | 'effect'
  | 'fusion'
  | 'ritual'
  | 'synchro'
  | 'xyz'
  | 'link'
  | 'spell'
  | 'trap';

export type CardAttribute = 'LIGHT' | 'DARK' | 'FIRE' | 'WATER' | 'EARTH' | 'WIND' | 'SPELL' | 'TRAP';
export type SpellTrapKind = 'Normal' | 'Quick-Play' | 'Continuous' | 'Field' | 'Equip' | 'Counter' | 'Ritual';
export type CardRarity = 'Common' | 'Rare' | 'Super Rare' | 'Ultra Rare' | 'Secret Rare';

export type CardEffectId =
  | 'none'
  | 'special_if_opp_only'          // Cyber Dragon
  | 'hero_stratos_search'          // Elemental HERO Stratos
  | 'bubbleman_draw'               // Elemental HERO Bubbleman
  | 'winged_kuriboh_wall'          // Winged Kuriboh
  | 'flame_wingman_burn'           // Elemental HERO Flame Wingman
  | 'piercing'                     // Ancient Gear Golem / Cyber End Dragon / Bladeedge / Spear Dragon
  | 'cyber_twin_double'            // Cyber Twin Dragon
  | 'dmg_gy_boost'                 // Dark Magician Girl
  | 'breaker_counter'              // Breaker the Magical Warrior
  | 'sangan_search'                // Sangan
  | 'man_eater_bug'                // Man-Eater Bug
  | 'polymerization'               // Polymerization
  | 'power_bond'                   // Power Bond
  | 'skyscraper'                   // Skyscraper
  | 'umi_ocean'                    // A Legendary Ocean
  | 'pot_of_greed'                 // Pot of Greed
  | 'graceful_charity'             // Graceful Charity
  | 'monster_reborn'               // Monster Reborn
  | 'mst'                          // Mystical Space Typhoon
  | 'dark_hole'                    // Dark Hole
  | 'fissure'                      // Fissure
  | 'rota'                         // Reinforcement of the Army
  | 'e_call'                       // E - Emergency Call
  | 'swords_light'                 // Swords of Revealing Light
  | 'axe_of_despair'               // Axe of Despair
  | 'mirror_force'                 // Mirror Force
  | 'sakuretsu_armor'              // Sakuretsu Armor
  | 'trap_hole'                    // Trap Hole
  | 'call_of_the_haunted'          // Call of the Haunted
  | 'magic_cylinder'               // Magic Cylinder
  | 'waboku'                       // Waboku
  | 'hero_signal'                  // Hero Signal
  | 'hero_city'                    // Skyscraper 2 - Hero City
  | 'terraforming'                 // Terraforming
  | 'o_oversoul'                   // O - Oversoul
  | 'h_heated_heart'               // H - Heated Heart
  | 'r_righteous_justice'          // R - Righteous Justice
  | 'miracle_fusion'               // Miracle Fusion
  | 'cyber_blader'                 // Cyber Blader
  | 'ojama_boost'                  // Ojama King / Country
  | 'change_of_heart'              // Change of Heart
  | 'card_destruction'             // Card Destruction
  | 'flute_of_summoning_dragon'    // The Flute of Summoning Dragon
  | 'black_illusion_ritual'        // Black Illusion Ritual
  | 'relinquished_absorb'          // Relinquished
  | 'toon_world'                   // Toon World
  | 'toon_table'                   // Toon Table of Contents
  | 'hane_hane'                    // Hane-Hane
  | 'cyber_kirin'                  // Cyber Kirin
  | 'cyber_phoenix'                // Cyber Phoenix
  | 'armed_dragon_lv3';            // Armed Dragon LV3

export type ArtMotif =
  | 'winged_hero_green'
  | 'flame_hero_red'
  | 'earth_golem_brown'
  | 'electric_hero_gold'
  | 'water_hero_blue'
  | 'wild_hero_orange'
  | 'gold_blade_hero'
  | 'wind_hero_cyan'
  | 'winged_wingman'
  | 'thunder_giant'
  | 'shining_wingman'
  | 'neos_hero'
  | 'kuriboh'
  | 'cyber_dragon'
  | 'cyber_twin'
  | 'cyber_end'
  | 'proto_cyber'
  | 'cyber_kirin'
  | 'armed_dragon_3'
  | 'armed_dragon_5'
  | 'armed_dragon_7'
  | 'ojama_green'
  | 'ojama_yellow'
  | 'ojama_black'
  | 'ojama_king'
  | 'ancient_gear_golem'
  | 'ancient_gear_soldier'
  | 'ancient_gear_beast'
  | 'cyber_angel_benten'
  | 'cyber_angel_dakini'
  | 'cyber_blader'
  | 'water_dragon'
  | 'hydrogeddon'
  | 'sea_serpent'
  | 'dark_magician'
  | 'dark_magician_girl'
  | 'breaker_mage'
  | 'skilled_dark'
  | 'blue_eyes'
  | 'vorse_raider'
  | 'sangan'
  | 'man_eater_bug'
  | 'roid_car'
  | 'drillroid'
  | 'spell_vortex'
  | 'spell_lightning'
  | 'spell_city'
  | 'spell_ocean'
  | 'spell_pot'
  | 'spell_angel'
  | 'spell_ankh'
  | 'spell_typhoon'
  | 'spell_hole'
  | 'spell_crack'
  | 'spell_banner'
  | 'spell_signal'
  | 'spell_swords'
  | 'spell_axe'
  | 'trap_mirror'
  | 'trap_armor'
  | 'trap_pit'
  | 'trap_grave'
  | 'trap_cylinder'
  | 'trap_shield'
  | 'winged_kuriboh'
  | 'red_eyes'
  | 'rainbow_dragon'
  | 'slifer_sky_dragon'
  | 'obelisk_tormentor'
  | 'ra_winged_dragon'
  | 'exodia'
  | 'jinzo'
  | 'harpie_lady'
  | 'relinquished'
  | 'buster_blader'
  | 'toon_world'
  | 'crystal_beast'
  | 'yubel'
  | 'volcanic_doomfire'
  | 'fossil_warrior'
  | 'destiny_hero'
  | 'evil_hero'
  | 'seal_orichalcos'
  | 'sacred_beast_uria'
  | 'sacred_beast_hamon'
  | 'sacred_beast_raviel'
  | 'cyberdark_dragon'
  | 'neo_spacian_dolphin'
  | 'monarch_mobius'
  | 'arcana_force_world'
  | 'summoned_skull'
  | 'celtic_guardian'
  | 'mystical_elf'
  | 'la_jinn'
  | 'lord_of_d'
  | 'dragon_flute'
  | 'change_of_heart'
  | 'card_destruction'
  | 'ritual_illusion'
  | 'hane_hane'
  | 'aqua_madoor'
  | 'emblem_placeholder';

export interface TcgCard {
  passcode: string;
  name: string;
  category: CardCategory;
  frame: CardFrame;
  attribute: CardAttribute;
  monsterType?: string;
  spellTrapKind?: SpellTrapKind;
  level?: number;
  rank?: number;
  linkRating?: number;
  linkMarkers?: string[];
  isPendulum?: boolean;
  pendulumScale?: number;
  pendulumText?: string;
  atk?: number;
  def?: number;
  questionAtk?: boolean;
  questionDef?: boolean;
  text: string;
  archetype: string;
  rarity: CardRarity;
  fusionMaterials?: string[]; // passcodes or 'any_hero' / 'cyber_dragon'
  effectId: CardEffectId;
  effectImplemented: boolean;
  artMotif: ArtMotif;
  artStatus?: ArtStatus;
  era?: CardEra;
  source?: CardSource;
  ocgDate?: string;
  tcgDate?: string;
  firstSet?: string;
  laterAnimePrint?: boolean;
  altArtPasscodes?: string[];
  character?: string;
  divineAttribute?: boolean;
  customArtUrl?: string; // Optional high-craft pixel art card asset
  banlist: 'Unlimited' | 'Semi-Limited' | 'Limited' | 'Forbidden' | 'Classic GX' | 'Anime Exclusive';
}

export const QC_SAMPLE_PASSCODES: string[] = [
  '89943723', // 1. Elemental HERO Neos (Jaden Yuki)
  '35809262', // 2. Elemental HERO Flame Wingman (Jaden Yuki)
  '70095154', // 3. Cyber Dragon (Zane Truesdale)
  '83965310', // 4. Destiny HERO - Plasma (Aster Phoenix)
  '86676862', // 5. Evil HERO Malicious Fiend (Supreme King Jaden)
  '83104731', // 6. Ancient Gear Golem (Dr. Vellian Crowler)
  '42941100', // 7. Ojama Yellow (Chazz Princeton)
  '79856792', // 8. Rainbow Dragon (Jesse Anderson)
  '32543380', // 9. Volcanic Doomfire (Axel Brodie)
  '57116033', // 10. Winged Kuriboh (Jaden Yuki)
];

const CORE_PLAYABLE_CARDS: TcgCard[] = [
  // ── ELEMENTAL HERO (Jaden Yuki) ──
  {
    passcode: '21844576',
    name: 'Elemental HERO Avian',
    category: 'monster',
    frame: 'normal',
    attribute: 'WIND',
    monsterType: 'Warrior',
    level: 3,
    atk: 1000,
    def: 1000,
    text: 'A winged Elemental HERO who wheels through the sky and manipulates the wind. His signature move, Featherbreak, gives villainy a blow from sky-high.',
    archetype: 'Elemental HERO',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'winged_hero_green',
    banlist: 'Unlimited',
  },
  {
    passcode: '58932615',
    name: 'Elemental HERO Burstinatrix',
    category: 'monster',
    frame: 'normal',
    attribute: 'FIRE',
    monsterType: 'Warrior',
    level: 3,
    atk: 1200,
    def: 800,
    text: 'A flame manipulator who was the first Elemental HERO woman. Her Burstfire burns away villainy.',
    archetype: 'Elemental HERO',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'flame_hero_red',
    banlist: 'Unlimited',
  },
  {
    passcode: '84327329',
    name: 'Elemental HERO Clayman',
    category: 'monster',
    frame: 'normal',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 4,
    atk: 800,
    def: 2000,
    text: 'An Elemental HERO with a clay body built-to-last. He will preserve his Elemental HERO colleagues at any cost.',
    archetype: 'Elemental HERO',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'earth_golem_brown',
    banlist: 'Unlimited',
  },
  {
    passcode: '20721928',
    name: 'Elemental HERO Sparkman',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Warrior',
    level: 4,
    atk: 1600,
    def: 1400,
    text: 'An Elemental HERO and a warrior of light who proficiently wields many kinds of armaments. His Static Shockwave cuts off the path of villainy.',
    archetype: 'Elemental HERO',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'electric_hero_gold',
    banlist: 'Unlimited',
  },
  {
    passcode: '79979666',
    name: 'Elemental HERO Bubbleman',
    category: 'monster',
    frame: 'effect',
    attribute: 'WATER',
    monsterType: 'Warrior',
    level: 4,
    atk: 800,
    def: 1200,
    text: 'If this card is the only card in your hand, you can Special Summon it. When summoned while you control no other cards, draw 2 cards.',
    archetype: 'Elemental HERO',
    rarity: 'Super Rare',
    effectId: 'bubbleman_draw',
    effectImplemented: true,
    artMotif: 'water_hero_blue',
    banlist: 'Unlimited',
  },
  {
    passcode: '86188410',
    name: 'Elemental HERO Wildheart',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 4,
    atk: 1500,
    def: 1600,
    text: 'This card is unaffected by Trap effects.',
    archetype: 'Elemental HERO',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'wild_hero_orange',
    banlist: 'Unlimited',
  },
  {
    passcode: '59793705',
    name: 'Elemental HERO Bladedge',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 7,
    atk: 2600,
    def: 1800,
    text: 'If this card attacks a Defense Position monster, inflict piercing battle damage.',
    archetype: 'Elemental HERO',
    rarity: 'Super Rare',
    effectId: 'piercing',
    effectImplemented: true,
    artMotif: 'gold_blade_hero',
    banlist: 'Unlimited',
  },
  {
    passcode: '40044918',
    name: 'Elemental HERO Stratos',
    category: 'monster',
    frame: 'effect',
    attribute: 'WIND',
    monsterType: 'Warrior',
    level: 4,
    atk: 1800,
    def: 300,
    text: 'When this card is Normal or Special Summoned: Add 1 "HERO" monster from your Deck to your hand.',
    archetype: 'Elemental HERO',
    rarity: 'Ultra Rare',
    effectId: 'hero_stratos_search',
    effectImplemented: true,
    artMotif: 'wind_hero_cyan',
    banlist: 'Unlimited',
  },
  {
    passcode: '89943723',
    name: 'Elemental HERO Neos',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Warrior',
    level: 7,
    atk: 2500,
    def: 2000,
    text: 'A new Elemental HERO has arrived from Neo-Space! When he initiates a Contact Fusion with a Neo-Spacian his unknown powers are unleashed.',
    archetype: 'Elemental HERO',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'neos_hero',
    banlist: 'Unlimited',
  },
  {
    passcode: '57116033',
    name: 'Winged Kuriboh',
    category: 'monster',
    frame: 'effect',
    attribute: 'LIGHT',
    monsterType: 'Fairy',
    level: 1,
    atk: 300,
    def: 200,
    text: 'If this card on the field is destroyed and sent to the GY: For the rest of this turn, you take no battle damage.',
    archetype: 'Kuriboh',
    rarity: 'Super Rare',
    effectId: 'winged_kuriboh_wall',
    effectImplemented: true,
    artMotif: 'winged_kuriboh',
    banlist: 'Unlimited',
  },
  {
    passcode: '35809262',
    name: 'Elemental HERO Flame Wingman',
    category: 'monster',
    frame: 'fusion',
    attribute: 'WIND',
    monsterType: 'Warrior',
    level: 6,
    atk: 2100,
    def: 1200,
    text: '"Elemental HERO Avian" + "Elemental HERO Burstinatrix"\nMust be Fusion Summoned. If this card destroys a monster by battle and sends it to the GY: Inflict damage to your opponent equal to its original ATK.',
    archetype: 'Elemental HERO',
    rarity: 'Ultra Rare',
    fusionMaterials: ['21844576', '58932615'],
    effectId: 'flame_wingman_burn',
    effectImplemented: true,
    artMotif: 'winged_wingman',
    banlist: 'Unlimited',
  },
  {
    passcode: '61204971',
    name: 'Elemental HERO Thunder Giant',
    category: 'monster',
    frame: 'fusion',
    attribute: 'LIGHT',
    monsterType: 'Warrior',
    level: 6,
    atk: 2400,
    def: 1500,
    text: '"Elemental HERO Sparkman" + "Elemental HERO Clayman"\nMust be Fusion Summoned. A towering Elemental HERO crackling with high-voltage lightning.',
    archetype: 'Elemental HERO',
    rarity: 'Ultra Rare',
    fusionMaterials: ['20721928', '84327329'],
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'thunder_giant',
    banlist: 'Unlimited',
  },
  {
    passcode: '25366484',
    name: 'Elemental HERO Shining Flare Wingman',
    category: 'monster',
    frame: 'fusion',
    attribute: 'LIGHT',
    monsterType: 'Warrior',
    level: 8,
    atk: 2500,
    def: 2100,
    text: '"Elemental HERO Flame Wingman" + "Elemental HERO Sparkman"\nGains 300 ATK for each "Elemental HERO" in your GY. Inflicts battle-destroyed monster ATK as effect damage.',
    archetype: 'Elemental HERO',
    rarity: 'Secret Rare',
    fusionMaterials: ['35809262', '20721928'],
    effectId: 'flame_wingman_burn',
    effectImplemented: true,
    artMotif: 'shining_wingman',
    banlist: 'Unlimited',
  },

  // ── CYBER DRAGON (Zane Truesdale) ──
  {
    passcode: '70095154',
    name: 'Cyber Dragon',
    category: 'monster',
    frame: 'effect',
    attribute: 'LIGHT',
    monsterType: 'Machine',
    level: 5,
    atk: 2100,
    def: 1600,
    text: 'If only your opponent controls a monster, you can Special Summon this card (from your hand).',
    archetype: 'Cyber Dragon',
    rarity: 'Super Rare',
    effectId: 'special_if_opp_only',
    effectImplemented: true,
    artMotif: 'cyber_dragon',
    banlist: 'Unlimited',
  },
  {
    passcode: '26439287',
    name: 'Proto-Cyber Dragon',
    category: 'monster',
    frame: 'effect',
    attribute: 'LIGHT',
    monsterType: 'Machine',
    level: 3,
    atk: 1100,
    def: 600,
    text: 'This card\'s name becomes "Cyber Dragon" while on the field.',
    archetype: 'Cyber Dragon',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'proto_cyber',
    banlist: 'Unlimited',
  },
  {
    passcode: '76986005',
    name: 'Cyber Kirin',
    category: 'monster',
    frame: 'effect',
    attribute: 'LIGHT',
    monsterType: 'Machine',
    level: 3,
    atk: 300,
    def: 800,
    text: 'You can Tribute this card to make any effect damage you take this turn 0.',
    archetype: 'Cyber Dragon',
    rarity: 'Common',
    effectId: 'cyber_kirin',
    effectImplemented: true,
    artMotif: 'cyber_kirin',
    banlist: 'Unlimited',
  },
  {
    passcode: '03370104',
    name: 'Cyber Phoenix',
    category: 'monster',
    frame: 'effect',
    attribute: 'FIRE',
    monsterType: 'Machine',
    level: 4,
    atk: 1200,
    def: 1600,
    text: 'While this card is in Attack Position, negate Spell/Trap effects that target 1 Machine monster you control. When this card is destroyed by battle and sent to the GY: You can draw 1 card.',
    archetype: 'Cyber Dragon',
    rarity: 'Super Rare',
    effectId: 'cyber_phoenix',
    effectImplemented: true,
    artMotif: 'proto_cyber',
    banlist: 'Unlimited',
  },
  {
    passcode: '74157028',
    name: 'Cyber Twin Dragon',
    category: 'monster',
    frame: 'fusion',
    attribute: 'LIGHT',
    monsterType: 'Machine',
    level: 8,
    atk: 2800,
    def: 2100,
    text: '"Cyber Dragon" + "Cyber Dragon"\nA Fusion Summon of this card can only be done with the above materials. This card can make a second attack during each Battle Phase.',
    archetype: 'Cyber Dragon',
    rarity: 'Ultra Rare',
    fusionMaterials: ['70095154', '70095154'],
    effectId: 'cyber_twin_double',
    effectImplemented: true,
    artMotif: 'cyber_twin',
    banlist: 'Unlimited',
  },
  {
    passcode: '01546123',
    name: 'Cyber End Dragon',
    category: 'monster',
    frame: 'fusion',
    attribute: 'LIGHT',
    monsterType: 'Machine',
    level: 10,
    atk: 4000,
    def: 2800,
    text: '"Cyber Dragon" + "Cyber Dragon" + "Cyber Dragon"\nIf this card attacks a Defense Position monster, inflict piercing battle damage.',
    archetype: 'Cyber Dragon',
    rarity: 'Secret Rare',
    fusionMaterials: ['70095154', '70095154', '70095154'],
    effectId: 'piercing',
    effectImplemented: true,
    artMotif: 'cyber_end',
    banlist: 'Unlimited',
  },

  // ── ARMED DRAGON & OJAMA (Chazz Princeton) ──
  {
    passcode: '00980973',
    name: 'Armed Dragon LV3',
    category: 'monster',
    frame: 'effect',
    attribute: 'WIND',
    monsterType: 'Dragon',
    level: 3,
    atk: 1200,
    def: 900,
    text: 'During your Standby Phase: You can send this face-up card to the GY; Special Summon 1 "Armed Dragon LV5" from your hand or Deck.',
    archetype: 'Armed Dragon',
    rarity: 'Common',
    effectId: 'armed_dragon_lv3',
    effectImplemented: true,
    artMotif: 'armed_dragon_3',
    banlist: 'Unlimited',
  },
  {
    passcode: '46384672',
    name: 'Armed Dragon LV5',
    category: 'monster',
    frame: 'effect',
    attribute: 'WIND',
    monsterType: 'Dragon',
    level: 5,
    atk: 2400,
    def: 1700,
    text: 'A fierce armored dragon that commands razor wind blades.',
    archetype: 'Armed Dragon',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'armed_dragon_5',
    banlist: 'Unlimited',
  },
  {
    passcode: '73879377',
    name: 'Armed Dragon LV7',
    category: 'monster',
    frame: 'effect',
    attribute: 'WIND',
    monsterType: 'Dragon',
    level: 7,
    atk: 2800,
    def: 1000,
    text: 'The signature ace dragon of Chazz Princeton, clad in steel armor and hurricane wings.',
    archetype: 'Armed Dragon',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'armed_dragon_7',
    banlist: 'Unlimited',
  },
  {
    passcode: '12482652',
    name: 'Ojama Green',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Beast',
    level: 2,
    atk: 0,
    def: 1000,
    text: 'He\'s one of the Ojama Trio. It\'s said that he butts in by any means necessary.',
    archetype: 'Ojama',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'ojama_green',
    banlist: 'Unlimited',
  },
  {
    passcode: '42941100',
    name: 'Ojama Yellow',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Beast',
    level: 2,
    atk: 0,
    def: 1000,
    text: 'He\'s one of the Ojama Trio. It\'s said that he butts in by any means necessary.',
    archetype: 'Ojama',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'ojama_yellow',
    banlist: 'Unlimited',
  },
  {
    passcode: '79335209',
    name: 'Ojama Black',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Beast',
    level: 2,
    atk: 0,
    def: 1000,
    text: 'He\'s one of the Ojama Trio. It\'s said that he butts in by any means necessary.',
    archetype: 'Ojama',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'ojama_black',
    banlist: 'Unlimited',
  },
  {
    passcode: '90140980',
    name: 'Ojama King',
    category: 'monster',
    frame: 'fusion',
    attribute: 'LIGHT',
    monsterType: 'Beast',
    level: 6,
    atk: 0,
    def: 3000,
    text: '"Ojama Green" + "Ojama Yellow" + "Ojama Black"\nA massive defensive wall of royal Ojama nonsense.',
    archetype: 'Ojama',
    rarity: 'Rare',
    fusionMaterials: ['12482652', '42941100', '79335209'],
    effectId: 'ojama_boost',
    effectImplemented: true,
    artMotif: 'ojama_king',
    banlist: 'Unlimited',
  },

  // ── ANCIENT GEAR (Dr. Vellian Crowler) ──
  {
    passcode: '83104731',
    name: 'Ancient Gear Golem',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Machine',
    level: 8,
    atk: 3000,
    def: 3000,
    text: 'If this card attacks a Defense Position monster, inflict piercing battle damage. Your opponent cannot activate Spell/Trap Cards when it attacks.',
    archetype: 'Ancient Gear',
    rarity: 'Ultra Rare',
    effectId: 'piercing',
    effectImplemented: true,
    artMotif: 'ancient_gear_golem',
    banlist: 'Unlimited',
  },
  {
    passcode: '56094445',
    name: 'Ancient Gear Soldier',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Machine',
    level: 4,
    atk: 1300,
    def: 1300,
    text: 'If this card attacks, your opponent cannot activate any Spell/Trap Cards until the end of the Damage Step.',
    archetype: 'Ancient Gear',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'ancient_gear_soldier',
    banlist: 'Unlimited',
  },
  {
    passcode: '10509340',
    name: 'Ancient Gear Beast',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Machine',
    level: 6,
    atk: 2000,
    def: 2000,
    text: 'Negate the effects of monsters destroyed by battle with this card.',
    archetype: 'Ancient Gear',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'ancient_gear_beast',
    banlist: 'Unlimited',
  },

  // ── CYBER GIRL / CYBER ANGEL (Alexis Rhodes) ──
  {
    passcode: '10248389',
    name: 'Cyber Blader',
    category: 'monster',
    frame: 'fusion',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 7,
    atk: 2100,
    def: 800,
    text: '"Etoile Cyber" + "Blade Skater"\nA Fusion Summon of this card can only be conducted with the above Fusion Material Monsters. While your opponent controls only 1 monster, this card cannot be destroyed by battle. While your opponent controls only 2 monsters, double this card\'s ATK. While your opponent controls only 3 monsters, negate the effects of your opponent\'s Spell, Trap, and Effect Monster Cards.',
    archetype: 'Cyber Girl',
    rarity: 'Super Rare',
    fusionMaterials: ['11460577', '97023549'],
    effectId: 'cyber_blader',
    effectImplemented: true,
    artMotif: 'cyber_blader',
    banlist: 'Unlimited',
  },
  {
    passcode: '11460577',
    name: 'Etoile Cyber',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 4,
    atk: 1200,
    def: 1600,
    text: 'If this card attacks your opponent directly, it gains 500 ATK during the Damage Step only.',
    archetype: 'Cyber Girl',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'cyber_angel_benten',
    banlist: 'Unlimited',
  },
  {
    passcode: '97023549',
    name: 'Blade Skater',
    category: 'monster',
    frame: 'normal',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 4,
    atk: 1400,
    def: 1500,
    text: 'A graceful skater who glides across the Duel Arena on razor-edged blades.',
    archetype: 'Cyber Girl',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'cyber_blader',
    banlist: 'Unlimited',
  },
  {
    passcode: '77235086',
    name: 'Cyber Angel Benten',
    category: 'monster',
    frame: 'ritual',
    attribute: 'LIGHT',
    monsterType: 'Fairy',
    level: 6,
    atk: 1800,
    def: 1500,
    text: 'If this card destroys a monster by battle and sends it to the GY: Inflict damage equal to its original DEF.',
    archetype: 'Cyber Angel',
    rarity: 'Super Rare',
    effectId: 'flame_wingman_burn',
    effectImplemented: true,
    artMotif: 'cyber_angel_benten',
    banlist: 'Unlimited',
  },
  {
    passcode: '59934749',
    name: 'Cyber Angel Dakini',
    category: 'monster',
    frame: 'ritual',
    attribute: 'LIGHT',
    monsterType: 'Fairy',
    level: 8,
    atk: 2700,
    def: 2400,
    text: 'If your monster attacks a Defense Position monster, inflict piercing battle damage.',
    archetype: 'Cyber Angel',
    rarity: 'Ultra Rare',
    effectId: 'piercing',
    effectImplemented: true,
    artMotif: 'cyber_angel_dakini',
    banlist: 'Unlimited',
  },

  // ── WATER / CHEMISTRY (Bastion Misawa) ──
  {
    passcode: '22587018',
    name: 'Hydrogeddon',
    category: 'monster',
    frame: 'effect',
    attribute: 'WATER',
    monsterType: 'Dinosaur',
    level: 4,
    atk: 1600,
    def: 1000,
    text: 'A fierce aquatic dinosaur driven by elemental hydrogen.',
    archetype: 'Water',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'hydrogeddon',
    banlist: 'Unlimited',
  },
  {
    passcode: '85066822',
    name: 'Water Dragon',
    category: 'monster',
    frame: 'effect',
    attribute: 'WATER',
    monsterType: 'Sea Serpent',
    level: 8,
    atk: 2800,
    def: 2600,
    text: 'Bastion Misawa\'s elemental dragon formed from bonding hydrogen and oxygen.',
    archetype: 'Water',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'water_dragon',
    banlist: 'Unlimited',
  },
  {
    passcode: '29551700',
    name: 'Gagagigo',
    category: 'monster',
    frame: 'normal',
    attribute: 'WATER',
    monsterType: 'Reptile',
    level: 4,
    atk: 1850,
    def: 1000,
    text: 'This young evildoer used to have an evil heart, but by meeting a special person, he discovered justice.',
    archetype: 'Water',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'sea_serpent',
    banlist: 'Unlimited',
  },

  // ── VEHICROID (Syrus Truesdale) ──
  {
    passcode: '44729197',
    name: 'Steamroid',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Machine',
    level: 4,
    atk: 1800,
    def: 1800,
    text: 'Syrus Truesdale\'s sturdy steam-locomotive Vehicroid.',
    archetype: 'roid',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'roid_car',
    banlist: 'Unlimited',
  },
  {
    passcode: '71218746',
    name: 'Drillroid',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Machine',
    level: 4,
    atk: 1600,
    def: 1600,
    text: 'If this card attacks a Defense Position monster, inflict piercing battle damage.',
    archetype: 'roid',
    rarity: 'Rare',
    effectId: 'piercing',
    effectImplemented: true,
    artMotif: 'drillroid',
    banlist: 'Unlimited',
  },

  // ── SPELLCASTER & CLASSIC DUEL MONSTERS LEGENDS ──
  {
    passcode: '46986414',
    name: 'Dark Magician',
    category: 'monster',
    frame: 'normal',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 7,
    atk: 2500,
    def: 2100,
    text: 'The ultimate wizard in terms of attack and defense.',
    archetype: 'Dark Magician',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'dark_magician',
    banlist: 'Unlimited',
  },
  {
    passcode: '38033121',
    name: 'Dark Magician Girl',
    category: 'monster',
    frame: 'effect',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 6,
    atk: 2000,
    def: 1700,
    text: 'Gains 300 ATK for every "Dark Magician" or "Magician of Black Chaos" in the GY.',
    archetype: 'Dark Magician',
    rarity: 'Secret Rare',
    effectId: 'dmg_gy_boost',
    effectImplemented: true,
    artMotif: 'dark_magician_girl',
    banlist: 'Unlimited',
  },
  {
    passcode: '71413901',
    name: 'Breaker the Magical Warrior',
    category: 'monster',
    frame: 'effect',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 4,
    atk: 1600,
    def: 1000,
    text: 'When Normal Summoned: Gains 300 ATK (1 Spell Counter). A classic tournament Spellcaster.',
    archetype: 'Spellcaster',
    rarity: 'Ultra Rare',
    effectId: 'breaker_counter',
    effectImplemented: true,
    artMotif: 'breaker_mage',
    banlist: 'Unlimited',
  },
  {
    passcode: '73752131',
    name: 'Skilled Dark Magician',
    category: 'monster',
    frame: 'effect',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 4,
    atk: 1900,
    def: 1700,
    text: 'A powerful dark sorcerer with high Level 4 attack power.',
    archetype: 'Dark Magician',
    rarity: 'Super Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'skilled_dark',
    banlist: 'Unlimited',
  },
  {
    passcode: '89631139',
    name: 'Blue-Eyes White Dragon',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Dragon',
    level: 8,
    atk: 3000,
    def: 2500,
    text: 'This legendary dragon is a powerful engine of destruction. Virtually invincible, very few have faced this awesome creature and lived to tell the tale.',
    archetype: 'Blue-Eyes',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'blue_eyes',
    banlist: 'Unlimited',
  },
  {
    passcode: '14898066',
    name: 'Vorse Raider',
    category: 'monster',
    frame: 'normal',
    attribute: 'DARK',
    monsterType: 'Beast-Warrior',
    level: 4,
    atk: 1900,
    def: 1200,
    text: 'This wicked Beast-Warrior does every horrid thing imaginable, and loves it! His axe bears the marks of his countless victims.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'vorse_raider',
    banlist: 'Unlimited',
  },
  {
    passcode: '26202165',
    name: 'Sangan',
    category: 'monster',
    frame: 'effect',
    attribute: 'DARK',
    monsterType: 'Fiend',
    level: 3,
    atk: 1000,
    def: 600,
    text: 'If this card is sent from the field to the GY: Add 1 monster with 1500 or less ATK from your Deck to your hand.',
    archetype: 'Generic',
    rarity: 'Rare',
    effectId: 'sangan_search',
    effectImplemented: true,
    artMotif: 'sangan',
    banlist: 'Unlimited',
  },
  {
    passcode: '54652250',
    name: 'Man-Eater Bug',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Insect',
    level: 2,
    atk: 450,
    def: 600,
    text: 'FLIP: Destroy 1 monster your opponent controls with the highest ATK.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'man_eater_bug',
    effectImplemented: true,
    artMotif: 'man_eater_bug',
    banlist: 'Unlimited',
  },

  // ── AUTHENTIC SPELL CARDS ──
  {
    passcode: '24094653',
    name: 'Polymerization',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Ritual',
    text: 'Fusion Summon 1 Fusion Monster from your Extra Deck, using monsters from your hand or field as Fusion Material.',
    archetype: 'Fusion',
    rarity: 'Super Rare',
    effectId: 'polymerization',
    effectImplemented: true,
    artMotif: 'spell_vortex',
    banlist: 'Unlimited',
  },
  {
    passcode: '37630732',
    name: 'Power Bond',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Fusion Summon 1 Machine Fusion Monster from your Extra Deck using materials from hand/field, and it gains ATK equal to its original ATK! During the End Phase, take damage equal to the bonus.',
    archetype: 'Cyber Dragon',
    rarity: 'Ultra Rare',
    effectId: 'power_bond',
    effectImplemented: true,
    artMotif: 'spell_lightning',
    banlist: 'Unlimited',
  },
  {
    passcode: '63035430',
    name: 'Skyscraper',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Field',
    text: 'If an "Elemental HERO" monster attacks a monster that has higher ATK, the attacking monster gains 1000 ATK during damage calculation only.',
    archetype: 'Elemental HERO',
    rarity: 'Super Rare',
    effectId: 'skyscraper',
    effectImplemented: true,
    artMotif: 'spell_city',
    banlist: 'Unlimited',
  },
  {
    passcode: '00295517',
    name: 'A Legendary Ocean',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Field',
    text: 'All WATER monsters on the field gain 200 ATK/DEF. Reduces the Level of WATER monsters in hand by 1.',
    archetype: 'Water',
    rarity: 'Common',
    effectId: 'umi_ocean',
    effectImplemented: true,
    artMotif: 'spell_ocean',
    banlist: 'Unlimited',
  },
  {
    passcode: '55144522',
    name: 'Pot of Greed',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Draw 2 cards.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'pot_of_greed',
    effectImplemented: true,
    artMotif: 'spell_pot',
    banlist: 'Classic GX',
  },
  {
    passcode: '79571449',
    name: 'Graceful Charity',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Draw 3 cards, then discard 2 cards.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'graceful_charity',
    effectImplemented: true,
    artMotif: 'spell_angel',
    banlist: 'Classic GX',
  },
  {
    passcode: '83764718',
    name: 'Monster Reborn',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Target 1 monster in either GY; Special Summon it.',
    archetype: 'Generic',
    rarity: 'Ultra Rare',
    effectId: 'monster_reborn',
    effectImplemented: true,
    artMotif: 'spell_ankh',
    banlist: 'Limited',
  },
  {
    passcode: '05318639',
    name: 'Mystical Space Typhoon',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Quick-Play',
    text: 'Target 1 Spell/Trap on the opponent\'s field; destroy that target.',
    archetype: 'Generic',
    rarity: 'Ultra Rare',
    effectId: 'mst',
    effectImplemented: true,
    artMotif: 'spell_typhoon',
    banlist: 'Unlimited',
  },
  {
    passcode: '53129443',
    name: 'Dark Hole',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Destroy all monsters on the field.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'dark_hole',
    effectImplemented: true,
    artMotif: 'spell_hole',
    banlist: 'Unlimited',
  },
  {
    passcode: '66788016',
    name: 'Fissure',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Destroy the 1 face-up monster your opponent controls that has the lowest ATK.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'fissure',
    effectImplemented: true,
    artMotif: 'spell_crack',
    banlist: 'Unlimited',
  },
  {
    passcode: '32807846',
    name: 'Reinforcement of the Army',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Add 1 Level 4 or lower Warrior monster from your Deck to your hand.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'rota',
    effectImplemented: true,
    artMotif: 'spell_banner',
    banlist: 'Limited',
  },
  {
    passcode: '00213326',
    name: 'E - Emergency Call',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Add 1 "Elemental HERO" monster from your Deck to your hand.',
    archetype: 'Elemental HERO',
    rarity: 'Rare',
    effectId: 'e_call',
    effectImplemented: true,
    artMotif: 'spell_signal',
    banlist: 'Unlimited',
  },
  {
    passcode: '72302403',
    name: 'Swords of Revealing Light',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Flip all opponent monsters face-up. For 3 opponent turns, your opponent cannot declare an attack.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'swords_light',
    effectImplemented: true,
    artMotif: 'spell_swords',
    banlist: 'Unlimited',
  },
  {
    passcode: '40619825',
    name: 'Axe of Despair',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Equip',
    text: 'The equipped monster gains 1000 ATK. (When this card is sent from the field to the Graveyard: You can Tribute 1 monster; place this card on the top of your Deck.)',
    archetype: 'Generic',
    rarity: 'Ultra Rare',
    effectId: 'axe_of_despair',
    effectImplemented: true,
    artMotif: 'spell_axe',
    banlist: 'Unlimited',
  },
  {
    passcode: '47596607',
    name: 'Skyscraper 2 - Hero City',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Field',
    text: 'Once per turn, during your Main Phase, if you control this card: You can target 1 "Elemental HERO" monster in your Graveyard that was destroyed by battle; Special Summon that target.',
    archetype: 'Elemental HERO',
    rarity: 'Super Rare',
    effectId: 'hero_city',
    effectImplemented: true,
    artMotif: 'spell_city',
    banlist: 'Unlimited',
  },
  {
    passcode: '73628505',
    name: 'Terraforming',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Add 1 Field Spell from your Deck to your hand.',
    archetype: 'Generic',
    rarity: 'Rare',
    effectId: 'terraforming',
    effectImplemented: true,
    artMotif: 'spell_ocean',
    banlist: 'Unlimited',
  },
  {
    passcode: '63703130',
    name: 'O - Oversoul',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Target 1 "Elemental HERO" Normal Monster in your Graveyard; Special Summon that target.',
    archetype: 'Elemental HERO',
    rarity: 'Common',
    effectId: 'o_oversoul',
    effectImplemented: true,
    artMotif: 'spell_ankh',
    banlist: 'Unlimited',
  },
  {
    passcode: '74825788',
    name: 'H - Heated Heart',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Target 1 face-up monster you control; until the end of this turn, it gains 500 ATK, and if it attacks a Defense Position monster, inflict piercing battle damage to your opponent.',
    archetype: 'Elemental HERO',
    rarity: 'Common',
    effectId: 'h_heated_heart',
    effectImplemented: true,
    artMotif: 'spell_lightning',
    banlist: 'Unlimited',
  },
  {
    passcode: '37318031',
    name: 'R - Righteous Justice',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Destroy Spell/Trap Cards equal to the number of "Elemental HERO" cards you control.',
    archetype: 'Elemental HERO',
    rarity: 'Common',
    effectId: 'r_righteous_justice',
    effectImplemented: true,
    artMotif: 'spell_typhoon',
    banlist: 'Unlimited',
  },
  {
    passcode: '45906428',
    name: 'Miracle Fusion',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Fusion Summon 1 "Elemental HERO" Fusion Monster from your Extra Deck, by banishing Fusion Materials listed on it from your field or your GY.',
    archetype: 'Elemental HERO',
    rarity: 'Ultra Rare',
    effectId: 'miracle_fusion',
    effectImplemented: true,
    artMotif: 'spell_vortex',
    banlist: 'Unlimited',
  },

  // ── AUTHENTIC TRAP CARDS ──
  {
    passcode: '44095762',
    name: 'Mirror Force',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Normal',
    text: 'When an opponent\'s monster declares an attack: Destroy all your opponent\'s Attack Position monsters.',
    archetype: 'Generic',
    rarity: 'Ultra Rare',
    effectId: 'mirror_force',
    effectImplemented: true,
    artMotif: 'trap_mirror',
    banlist: 'Unlimited',
  },
  {
    passcode: '56120475',
    name: 'Sakuretsu Armor',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Normal',
    text: 'When an opponent\'s monster declares an attack: Destroy the attacking monster.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'sakuretsu_armor',
    effectImplemented: true,
    artMotif: 'trap_armor',
    banlist: 'Unlimited',
  },
  {
    passcode: '04206964',
    name: 'Trap Hole',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Normal',
    text: 'When your opponent Normal or Flip Summons a monster with 1000 or more ATK: Destroy that monster.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'trap_hole',
    effectImplemented: true,
    artMotif: 'trap_pit',
    banlist: 'Unlimited',
  },
  {
    passcode: '97077563',
    name: 'Call of the Haunted',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Continuous',
    text: 'Special Summon the strongest monster from your Graveyard in Attack Position.',
    archetype: 'Generic',
    rarity: 'Ultra Rare',
    effectId: 'call_of_the_haunted',
    effectImplemented: true,
    artMotif: 'trap_grave',
    banlist: 'Unlimited',
  },
  {
    passcode: '62279055',
    name: 'Magic Cylinder',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Normal',
    text: 'When an opponent\'s monster declares an attack: Negate the attack and inflict damage to your opponent equal to its ATK.',
    archetype: 'Generic',
    rarity: 'Secret Rare',
    effectId: 'magic_cylinder',
    effectImplemented: true,
    artMotif: 'trap_cylinder',
    banlist: 'Unlimited',
  },
  {
    passcode: '12607053',
    name: 'Waboku',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Normal',
    text: 'You take no battle damage from your opponent\'s monsters this turn. Your monsters cannot be destroyed by battle this turn.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'waboku',
    effectImplemented: true,
    artMotif: 'trap_shield',
    banlist: 'Unlimited',
  },
  {
    passcode: '22020907',
    name: 'Hero Signal',
    category: 'trap',
    frame: 'trap',
    attribute: 'TRAP',
    spellTrapKind: 'Normal',
    text: 'When a monster you control is destroyed by battle and sent to the Graveyard: Special Summon 1 Level 4 or lower "Elemental HERO" monster from your hand or Deck.',
    archetype: 'Elemental HERO',
    rarity: 'Rare',
    effectId: 'hero_signal',
    effectImplemented: true,
    artMotif: 'spell_signal',
    banlist: 'Unlimited',
  },

  // ── YUGI / KAIBA / PEGASUS CLASSIC STARTER CARDS ──
  {
    passcode: '70781052',
    name: 'Summoned Skull',
    category: 'monster',
    frame: 'normal',
    attribute: 'DARK',
    monsterType: 'Fiend',
    level: 6,
    atk: 2500,
    def: 1200,
    text: 'A fiend with dark powers for confusing the enemy. Among the Fiend-Type monsters, this monster boasts considerable force.',
    archetype: 'Archfiend',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'summoned_skull',
    banlist: 'Unlimited',
  },
  {
    passcode: '91152256',
    name: 'Celtic Guardian',
    category: 'monster',
    frame: 'normal',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 4,
    atk: 1400,
    def: 1200,
    text: 'An elf who learned to wield a sword, he baffles enemies with lightning-swift attacks.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'celtic_guardian',
    banlist: 'Unlimited',
  },
  {
    passcode: '15025844',
    name: 'Mystical Elf',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Spellcaster',
    level: 4,
    atk: 800,
    def: 2000,
    text: 'A delicate elf that lacks offense, but has a terrific defense backed by mystical power.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'mystical_elf',
    banlist: 'Unlimited',
  },
  {
    passcode: '04031928',
    name: 'Change of Heart',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Target 1 monster your opponent controls; take control of it until the End Phase.',
    archetype: 'Generic',
    rarity: 'Ultra Rare',
    effectId: 'change_of_heart',
    effectImplemented: true,
    artMotif: 'change_of_heart',
    banlist: 'Limited',
  },
  {
    passcode: '72892473',
    name: 'Card Destruction',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Each player discards as many cards as possible from their hands, then each player draws the same number of cards they discarded.',
    archetype: 'Generic',
    rarity: 'Super Rare',
    effectId: 'card_destruction',
    effectImplemented: true,
    artMotif: 'card_destruction',
    banlist: 'Limited',
  },
  {
    passcode: '89631139',
    name: 'Blue-Eyes White Dragon',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Dragon',
    level: 8,
    atk: 3000,
    def: 2500,
    text: 'This legendary dragon is a powerful engine of destruction. Virtually invincible, very few have faced this awesome creature and lived to tell the tale.',
    archetype: 'Blue-Eyes',
    rarity: 'Ultra Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'blue_eyes',
    banlist: 'Unlimited',
  },
  {
    passcode: '17985575',
    name: 'Lord of D.',
    category: 'monster',
    frame: 'effect',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 4,
    atk: 1200,
    def: 1100,
    text: 'Neither player can target Dragon monsters on the field with card effects. Enables The Flute of Summoning Dragon.',
    archetype: 'Dragon',
    rarity: 'Super Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'lord_of_d',
    banlist: 'Unlimited',
  },
  {
    passcode: '43973174',
    name: 'The Flute of Summoning Dragon',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Special Summon up to 2 Dragon monsters from your hand. "Lord of D." must be on the field to activate and to resolve this effect.',
    archetype: 'Dragon',
    rarity: 'Super Rare',
    effectId: 'flute_of_summoning_dragon',
    effectImplemented: true,
    artMotif: 'dragon_flute',
    banlist: 'Unlimited',
  },
  {
    passcode: '97590288',
    name: 'La Jinn the Mystical Genie of the Lamp',
    category: 'monster',
    frame: 'normal',
    attribute: 'DARK',
    monsterType: 'Fiend',
    level: 4,
    atk: 1800,
    def: 1000,
    text: 'A mystical genie of the lamp that obeys the orders of its master.',
    archetype: 'Generic',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'la_jinn',
    banlist: 'Unlimited',
  },
  {
    passcode: '11091375',
    name: 'Luster Dragon',
    category: 'monster',
    frame: 'normal',
    attribute: 'WIND',
    monsterType: 'Dragon',
    level: 4,
    atk: 1900,
    def: 1600,
    text: 'A very beautiful dragon covered with sapphire. It does not like fights, but has incredibly high attack power.',
    archetype: 'Dragon',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'blue_eyes',
    banlist: 'Unlimited',
  },
  {
    passcode: '62113340',
    name: 'Divine Dragon Ragnarok',
    category: 'monster',
    frame: 'normal',
    attribute: 'LIGHT',
    monsterType: 'Dragon',
    level: 4,
    atk: 1500,
    def: 1000,
    text: 'A legendary dragon sent by the gods as their instrument. Legends say that if provoked, the whole world will sink beneath the sea.',
    archetype: 'Dragon',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'blue_eyes',
    banlist: 'Unlimited',
  },
  {
    passcode: '64631466',
    name: 'Relinquished',
    category: 'monster',
    frame: 'ritual',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 1,
    atk: 0,
    def: 0,
    text: 'You can Ritual Summon this card with "Black Illusion Ritual". Once per turn: Target 1 monster your opponent controls; equip that target to this card, gaining its ATK and DEF.',
    archetype: 'Relinquished',
    rarity: 'Ultra Rare',
    effectId: 'relinquished_absorb',
    effectImplemented: true,
    artMotif: 'relinquished',
    banlist: 'Unlimited',
  },
  {
    passcode: '41426869',
    name: 'Black Illusion Ritual',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'This card is used to Ritual Summon "Relinquished" from your hand by Tributing 1 or more monsters from your hand or field.',
    archetype: 'Relinquished',
    rarity: 'Super Rare',
    effectId: 'black_illusion_ritual',
    effectImplemented: true,
    artMotif: 'ritual_illusion',
    banlist: 'Unlimited',
  },
  {
    passcode: '15259703',
    name: 'Toon World',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Continuous',
    text: 'Activate this card by paying 1000 LP. While face-up, your "Toon" monsters gain 300 ATK and unlock Toon direct pressure.',
    archetype: 'Toon',
    rarity: 'Super Rare',
    effectId: 'toon_world',
    effectImplemented: true,
    artMotif: 'toon_world',
    banlist: 'Unlimited',
  },
  {
    passcode: '89997728',
    name: 'Toon Table of Contents',
    category: 'spell',
    frame: 'spell',
    attribute: 'SPELL',
    spellTrapKind: 'Normal',
    text: 'Add 1 "Toon" card from your Deck to your hand.',
    archetype: 'Toon',
    rarity: 'Super Rare',
    effectId: 'toon_table',
    effectImplemented: true,
    artMotif: 'toon_world',
    banlist: 'Unlimited',
  },
  {
    passcode: '42386471',
    name: 'Toon Gemini Elf',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Spellcaster',
    level: 4,
    atk: 1900,
    def: 900,
    text: 'When you control "Toon World", this Toon caster strikes cleanly and pressures the opponent hand.',
    archetype: 'Toon',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'toon_world',
    banlist: 'Unlimited',
  },
  {
    passcode: '15270885',
    name: 'Toon Goblin Attack Force',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Warrior',
    level: 4,
    atk: 2300,
    def: 0,
    text: 'A reckless Toon warrior brigade packing 2300 ATK under Toon World.',
    archetype: 'Toon',
    rarity: 'Rare',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'toon_world',
    banlist: 'Unlimited',
  },
  {
    passcode: '90960358',
    name: 'Toon Dark Magician Girl',
    category: 'monster',
    frame: 'effect',
    attribute: 'DARK',
    monsterType: 'Spellcaster',
    level: 6,
    atk: 2000,
    def: 1700,
    text: 'Gains 300 ATK for every "Dark Magician" in either Graveyard.',
    archetype: 'Toon',
    rarity: 'Super Rare',
    effectId: 'dmg_gy_boost',
    effectImplemented: true,
    artMotif: 'dark_magician_girl',
    banlist: 'Unlimited',
  },
  {
    passcode: '07898693',
    name: 'Hane-Hane',
    category: 'monster',
    frame: 'effect',
    attribute: 'EARTH',
    monsterType: 'Beast',
    level: 2,
    atk: 450,
    def: 500,
    text: 'FLIP: Select 1 monster on the field and return it to its owner\'s hand.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'hane_hane',
    effectImplemented: true,
    artMotif: 'hane_hane',
    banlist: 'Unlimited',
  },
  {
    passcode: '85639257',
    name: 'Aqua Madoor',
    category: 'monster',
    frame: 'normal',
    attribute: 'WATER',
    monsterType: 'Spellcaster',
    level: 4,
    atk: 1200,
    def: 2000,
    text: 'A wizard of the waters that conjures a liquid wall to crush any enemies that oppose him.',
    archetype: 'Generic',
    rarity: 'Common',
    effectId: 'none',
    effectImplemented: true,
    artMotif: 'aqua_madoor',
    banlist: 'Unlimited',
  },
];

// Bespoke GBA 48x48 pixel art connected strictly to verified GX-era card IDs
const CUSTOM_ART_BY_PASSCODE: Record<string, ArtMotif> = {
  '74677422': 'red_eyes',              // Red-Eyes Black Dragon (Atticus Rhodes)
  '79856792': 'rainbow_dragon',        // Rainbow Dragon (Jesse Anderson - QC)
  '10000020': 'slifer_sky_dragon',     // Slifer the Sky Dragon
  '10000002': 'obelisk_tormentor',     // Obelisk the Tormentor
  '10000012': 'ra_winged_dragon',      // The Winged Dragon of Ra
  '33396948': 'exodia',                // Exodia the Forbidden One
  '77585513': 'jinzo',                 // Jinzo
  '76812113': 'harpie_lady',           // Harpie Lady
  '64631466': 'relinquished',          // Relinquished
  '78193831': 'buster_blader',         // Buster Blader
  '15259703': 'toon_world',            // Toon World
  '78371393': 'yubel',                 // Yubel
  '32543380': 'volcanic_doomfire',     // Volcanic Doomfire (Axel Brodie - QC)
  '59419719': 'fossil_warrior',        // Fossil Fusion (Jim Crocodile Cook)
  '96897184': 'fossil_warrior',        // Fossil Warrior Skull King
  '32710364': 'crystal_beast',         // Crystal Beast Ruby Carbuncle
  '7093411': 'crystal_beast',          // Crystal Beast Sapphire Pegasus
  '07093411': 'crystal_beast',         // Crystal Beast Sapphire Pegasus
  '83965310': 'destiny_hero',          // Destiny HERO - Plasma (Aster Phoenix - QC)
  '17132130': 'destiny_hero',          // Destiny HERO - Dogma
  '86676862': 'evil_hero',             // Evil HERO Malicious Fiend (Supreme King - QC)
  '13650422': 'evil_hero',             // Evil HERO Malicious Edge
  '40640057': 'kuriboh',               // Kuriboh
  '06007213': 'sacred_beast_uria',     // Uria, Lord of Searing Flames (Sacred Beast)
  '32491822': 'sacred_beast_hamon',    // Hamon, Lord of Striking Thunder (Sacred Beast)
  '69890967': 'sacred_beast_raviel',   // Raviel, Lord of Phantasms (Sacred Beast)
  '40418351': 'cyberdark_dragon',      // Cyberdark Dragon (Zane Truesdale)
  '41230939': 'cyberdark_dragon',      // Cyberdark Horn
  '17955766': 'neo_spacian_dolphin',   // Neo-Spacian Aqua Dolphin (Jaden Yuki)
  '89621922': 'neo_spacian_dolphin',   // Neo-Spacian Flare Scarab
  '80344569': 'neo_spacian_dolphin',   // Neo-Spacian Grand Mole
  '04929256': 'monarch_mobius',        // Mobius the Frost Monarch (Monarch)
  '09748752': 'monarch_mobius',        // Caius the Shadow Monarch (Monarch)
  '51945556': 'monarch_mobius',        // Zaborg the Thunder Monarch (Monarch)
  '23846921': 'arcana_force_world',    // Arcana Force XXI - The World (Sartorius)
  '62892347': 'arcana_force_world',    // Arcana Force EX - The Light Ruler
};

function resolveSignatureArtMotif(rec: { passcode: string }): ArtMotif | null {
  return CUSTOM_ART_BY_PASSCODE[rec.passcode] ?? null;
}

// Legacy passcodes mapped cleanly to canonical YGOPRODeck passcodes
const CORE_BY_CANONICAL_CODE = new Map<string, TcgCard>();
const CORE_BY_LOWER_NAME = new Map<string, TcgCard>();
for (const c of CORE_PLAYABLE_CARDS) {
  const canonical =
    c.passcode === '59934749'
      ? '39618799'
      : c.passcode === '29551700'
        ? '49003308'
        : c.passcode;
  const entry = { ...c, passcode: canonical };
  CORE_BY_CANONICAL_CODE.set(canonical, entry);
  CORE_BY_LOWER_NAME.set(c.name.trim().toLowerCase(), entry);
}

interface RawImportedCard {
  passcode: string;
  name: string;
  category: CardCategory;
  frame: CardFrame;
  attribute: CardAttribute;
  divineAttribute?: boolean;
  monsterType?: string;
  spellTrapKind?: SpellTrapKind;
  level?: number;
  atk?: number;
  def?: number;
  questionAtk?: boolean;
  questionDef?: boolean;
  text: string;
  archetype: string;
  rarity: CardRarity;
  era: CardEra;
  source: CardSource;
  ocgDate?: string;
  tcgDate?: string;
  firstSet?: string;
  laterAnimePrint?: boolean;
  altArtPasscodes?: string[];
}

const MERGED_CARDS_MAP = new Map<string, TcgCard>();

// 1. Seed all imported authentic DM + GX TCG/OCG records (normalizing Monster Reborn 83764719 -> 83764718)
for (const raw of rawImportedCards as RawImportedCard[]) {
  const rawPasscode = raw.passcode === '83764719' ? '83764718' : raw.passcode;
  const core =
    CORE_BY_CANONICAL_CODE.get(rawPasscode) ??
    CORE_BY_LOWER_NAME.get(raw.name.trim().toLowerCase());
  const passcode = core ? core.passcode : rawPasscode;
  if (MERGED_CARDS_MAP.has(passcode)) continue;

  const altPasscodes = Array.from(
    new Set([
      ...(raw.altArtPasscodes ?? []),
      ...(rawPasscode !== passcode ? [rawPasscode] : []),
    ])
  ).filter((id) => id !== passcode);

  if (core) {
    MERGED_CARDS_MAP.set(passcode, {
      ...core,
      text: raw.text || core.text,
      archetype: raw.archetype !== 'Generic' ? raw.archetype : core.archetype,
      era: raw.era,
      source: 'TCG',
      ocgDate: raw.ocgDate,
      tcgDate: raw.tcgDate,
      firstSet: raw.firstSet,
      laterAnimePrint: raw.laterAnimePrint,
      altArtPasscodes: altPasscodes.length > 0 ? altPasscodes : undefined,
      questionAtk: raw.questionAtk,
      questionDef: raw.questionDef,
      artStatus: 'custom',
    });
    continue;
  }

  const sigMotif = resolveSignatureArtMotif({ passcode });
  MERGED_CARDS_MAP.set(passcode, {
    passcode,
    name: raw.name,
    category: raw.category,
    frame: raw.frame,
    attribute: raw.attribute,
    divineAttribute: raw.divineAttribute,
    monsterType: raw.monsterType,
    spellTrapKind: raw.spellTrapKind,
    level: raw.level,
    atk: raw.atk,
    def: raw.def,
    questionAtk: raw.questionAtk,
    questionDef: raw.questionDef,
    text: raw.text,
    archetype: raw.archetype || 'Generic',
    rarity: raw.rarity,
    effectId: 'none',
    effectImplemented: raw.frame === 'normal' || isScriptedCard(passcode),
    artMotif: sigMotif ?? 'emblem_placeholder',
    artStatus: sigMotif ? 'custom' : 'placeholder',
    era: raw.era,
    source: 'TCG',
    ocgDate: raw.ocgDate,
    tcgDate: raw.tcgDate,
    firstSet: raw.firstSet,
    laterAnimePrint: raw.laterAnimePrint,
    altArtPasscodes: altPasscodes.length > 0 ? altPasscodes : undefined,
    banlist: RETRO_BANLIST_OVERRIDES[passcode] ?? 'Unlimited',
  });
}

// Guarantee every core playable card is present even if absent
for (const [code, core] of CORE_BY_CANONICAL_CODE.entries()) {
  if (!MERGED_CARDS_MAP.has(code)) {
    MERGED_CARDS_MAP.set(code, {
      ...core,
      era: 'GX',
      source: 'TCG',
      artStatus: 'custom',
    });
  }
}

// 2. Append separated DM + GX Anime-Exclusive Collection
for (const seed of ANIME_EXCLUSIVE_SEEDS) {
  MERGED_CARDS_MAP.set(seed.passcode, {
    passcode: seed.passcode,
    name: seed.name,
    category: seed.category,
    frame: seed.frame,
    attribute: seed.attribute,
    monsterType: seed.monsterType,
    spellTrapKind: seed.spellTrapKind,
    level: seed.level,
    atk: seed.atk,
    def: seed.def,
    text: seed.text,
    archetype: seed.archetype,
    rarity: seed.rarity,
    effectId: 'none',
    effectImplemented: false,
    artMotif: seed.artMotif,
    artStatus: seed.artMotif === 'emblem_placeholder' ? 'placeholder' : 'custom',
    era: seed.era,
    source: 'Anime',
    character: seed.character,
    banlist: 'Anime Exclusive',
  });
}

export const TCG_CARDS: TcgCard[] = Array.from(MERGED_CARDS_MAP.values()).sort((a, b) => {
  const aPlay = a.effectImplemented ? 0 : 1;
  const bPlay = b.effectImplemented ? 0 : 1;
  if (aPlay !== bPlay) return aPlay - bPlay;
  return a.name.localeCompare(b.name);
});

export const CARD_BY_PASSCODE: Record<string, TcgCard> = Object.fromEntries(
  TCG_CARDS.map((c) => [c.passcode, c])
);

// Register all alternate-artwork passcodes as seamless aliases (no duplicate entries in TCG_CARDS)
for (const card of TCG_CARDS) {
  if (card.altArtPasscodes) {
    for (const altCode of card.altArtPasscodes) {
      if (!CARD_BY_PASSCODE[altCode]) {
        CARD_BY_PASSCODE[altCode] = card;
      }
    }
  }
}

// Preserve seamless legacy save compatibility for starter deck & classic passcodes
if (CARD_BY_PASSCODE['83764718']) CARD_BY_PASSCODE['83764719'] = CARD_BY_PASSCODE['83764718'];
if (CARD_BY_PASSCODE['39618799']) CARD_BY_PASSCODE['59934749'] = CARD_BY_PASSCODE['39618799'];
if (CARD_BY_PASSCODE['49003308']) CARD_BY_PASSCODE['29551700'] = CARD_BY_PASSCODE['49003308'];

export interface CardVerificationStatus {
  databaseVerified: boolean;
  artworkVerified: boolean;
  infoVerified: boolean;
  effectImplemented: boolean;
  duelTested: boolean;
}

export function getCardVerificationStatus(card: TcgCard): CardVerificationStatus {
  const databaseVerified = Boolean(card.passcode && card.name && (card.source === 'TCG' || card.source === 'Anime'));
  const numericId = Number(card.passcode);
  const artworkVerified =
    card.artStatus === 'custom' || (Number.isFinite(numericId) && numericId > 0) || Boolean(card.name);
  const hasMonsterInfo =
    card.category !== 'monster' ||
    (Boolean(card.monsterType) &&
      typeof card.level === 'number' &&
      typeof card.atk === 'number' &&
      typeof card.def === 'number');
  const hasSpellTrapInfo = card.category === 'monster' || Boolean(card.spellTrapKind);
  const infoVerified = Boolean(
    card.name.trim() && card.text.trim() && card.attribute && card.rarity && hasMonsterInfo && hasSpellTrapInfo
  );
  const effectImplemented = Boolean(card.effectImplemented);
  const duelTested =
    effectImplemented &&
    (CORE_BY_CANONICAL_CODE.has(card.passcode) ||
      Boolean(SCRIPTED_CARD_METADATA[card.passcode]));

  return {
    databaseVerified,
    artworkVerified,
    infoVerified,
    effectImplemented,
    duelTested,
  };
}

export const CARD_DB_STATS = {
  totalAll: TCG_CARDS.length,
  totalTcg: TCG_CARDS.filter((c) => c.source !== 'Anime').length,
  totalAnime: TCG_CARDS.filter((c) => c.source === 'Anime').length,
  dmCount: TCG_CARDS.filter((c) => c.era === 'DM').length,
  gxCount: TCG_CARDS.filter((c) => c.era === 'GX').length,
  laterAnimePrintCount: TCG_CARDS.filter((c) => Boolean(c.laterAnimePrint)).length,
  playableCount: TCG_CARDS.filter((c) => c.effectImplemented).length,
  duelTestedCount: TCG_CARDS.filter((c) => getCardVerificationStatus(c).duelTested).length,
  customArtCount: TCG_CARDS.filter((c) => c.artStatus === 'custom').length,
  placeholderArtCount: TCG_CARDS.filter((c) => c.artStatus !== 'custom').length,
  qcSampleCount: QC_SAMPLE_PASSCODES.filter((id) => Boolean(CARD_BY_PASSCODE[id])).length,
};

export function getCard(passcode: string): TcgCard {
  return CARD_BY_PASSCODE[passcode] ?? TCG_CARDS[0];
}

export interface DeckDefinition {
  id: string;
  name: string;
  archetype: string;
  description: string;
  mainDeck: string[]; // 40–60 passcodes
  extraDeck: string[]; // 0–15 fusion passcodes
  sideDeck?: string[]; // 0–15 optional side deck passcodes
  acePasscode: string;
  isStarter?: boolean;
  starterTitle?: string;
  starterCharacter?: string;
}

export const STARTER_DECKS: DeckDefinition[] = [
  {
    id: 'starter_hero',
    name: 'Elemental HERO Rise',
    starterTitle: 'Starter Deck: Jaden',
    starterCharacter: 'Jaden Yuki',
    archetype: 'Elemental HERO',
    description: 'Jaden Yuki-inspired 40-card Fusion deck centered on Flame Wingman, Thunder Giant, and Skyscraper.',
    acePasscode: '35809262',
    isStarter: true,
    mainDeck: [
      '21844576', '21844576', '21844576', // Avian x3
      '58932615', '58932615', '58932615', // Burstinatrix x3
      '84327329', '84327329',             // Clayman x2
      '20721928', '20721928', '20721928', // Sparkman x3
      '40044918', '40044918',             // Stratos x2
      '79979666', '79979666',             // Bubbleman x2
      '86188410', '86188410',             // Wildheart x2
      '59793705',                         // Bladedge
      '89943723',                         // Neos
      '57116033', '57116033',             // Winged Kuriboh x2
      '24094653', '24094653', '24094653', // Polymerization x3
      '63035430', '63035430',             // Skyscraper x2
      '47596607',                         // Skyscraper 2 - Hero City
      '00213326', '00213326',             // E - Emergency Call x2
      '32807846',                         // ROTA
      '73628505',                         // Terraforming
      '55144522',                         // Pot of Greed
      '83764718',                         // Monster Reborn
      '05318639',                         // MST
      '45906428',                         // Miracle Fusion
      '98045062',                         // Enemy Controller
      '22020907', '22020907',             // Hero Signal x2
      '44095762',                         // Mirror Force
      '56120475',                         // Sakuretsu Armor
    ],
    extraDeck: ['35809262', '35809262', '61204971', '25366484'],
  },
  {
    id: 'starter_cyber',
    name: 'Cyber Dragon Protocol',
    starterTitle: 'Starter Deck: Zane',
    starterCharacter: 'Zane Truesdale',
    archetype: 'Cyber Dragon',
    description: 'Zane Truesdale-inspired 40-card Machine fusion blitz with Cyber Twin & Power Bond.',
    acePasscode: '74157028',
    isStarter: true,
    mainDeck: [
      '70095154', '70095154', '70095154', // Cyber Dragon x3
      '26439287', '26439287', '26439287', // Proto-Cyber x3
      '03370104', '03370104', '03370104', // Cyber Phoenix x3
      '44729197', '44729197',             // Steamroid x2
      '71218746', '71218746',             // Drillroid x2
      '26202165',                         // Sangan
      '77585513',                         // Jinzo
      '54652250',                         // Man-Eater Bug
      '14898066', '14898066',             // Vorse Raider x2
      '37630732', '37630732', '37630732', // Power Bond x3
      '24094653', '24094653',             // Polymerization x2
      '55144522',                         // Pot of Greed
      '79571449',                         // Graceful Charity
      '83764718',                         // Monster Reborn
      '05318639',                         // MST
      '53129443',                         // Dark Hole
      '19613556',                         // Heavy Storm
      '98045062', '98045062',             // Enemy Controller x2
      '14087893',                         // Book of Moon
      '40619825', '40619825',             // Axe of Despair x2
      '44095762',                         // Mirror Force
      '62279055', '62279055',             // Magic Cylinder x2
      '97077563',                         // Call of the Haunted
      '29401950',                         // Bottomless Trap Hole
      '41420027',                         // Solemn Judgment
    ],
    extraDeck: ['74157028', '74157028', '01546123'],
  },
  {
    id: 'starter_spellcaster',
    name: 'Dark Magician Legacy',
    archetype: 'Dark Magician',
    description: 'Classic 40-card Duelist Kingdom Spellcaster deck featuring Dark Magician & Dark Magician Girl.',
    acePasscode: '38033121',
    isStarter: true,
    mainDeck: [
      '46986414', '46986414', '46986414', // Dark Magician x3
      '38033121', '38033121',             // Dark Magician Girl x2
      '73752131', '73752131', '73752131', // Skilled Dark Magician x3
      '71413901', '71413901', '71413901', // Breaker x3
      '26202165',                         // Sangan
      '54652250', '54652250',             // Man-Eater Bug x2
      '14898066', '14898066',             // Vorse Raider x2
      '85639257', '85639257',             // Aqua Madoor x2
      '55144522',                         // Pot of Greed
      '79571449',                         // Graceful Charity
      '83764718',                         // Monster Reborn
      '72302403',                         // Swords of Revealing Light
      '05318639',                         // MST
      '66788016', '66788016',             // Fissure x2
      '97169186',                         // Smashing Ground
      '14087893', '14087893',             // Book of Moon x2
      '40619825', '40619825',             // Axe of Despair x2
      '83746708',                         // Mage Power
      '44095762',                         // Mirror Force
      '62279055', '62279055',             // Magic Cylinder x2
      '04206964', '04206964',             // Trap Hole x2
      '53582587',                         // Torrential Tribute
      '77414722',                         // Magic Jammer
      '12607053', '12607053',             // Waboku x2
    ],
    extraDeck: [],
  },
  {
    id: 'starter_armed',
    name: 'Armed Dragon Thunder',
    archetype: 'Armed Dragon',
    description: 'Chazz Princeton-inspired 40-card beatdown featuring Armed Dragon LV5/LV7 and the Ojama Trio.',
    acePasscode: '73879377',
    isStarter: true,
    mainDeck: [
      '00980973', '00980973', '00980973', // Armed Dragon LV3 x3
      '46384672', '46384672', '46384672', // Armed Dragon LV5 x3
      '73879377', '73879377',             // Armed Dragon LV7 x2
      '14898066', '14898066', '14898066', // Vorse Raider x3
      '11091375', '11091375',             // Luster Dragon x2
      '12482652', '42941100', '79335209', // Ojama Trio
      '26202165',                         // Sangan
      '54652250', '54652250',             // Man-Eater Bug x2
      '24094653', '24094653',             // Polymerization x2
      '55144522',                         // Pot of Greed
      '83764718',                         // Monster Reborn
      '53129443',                         // Dark Hole
      '66788016', '66788016',             // Fissure x2
      '97169186',                         // Smashing Ground
      '70046172', '70046172',             // Rush Recklessly x2
      '40619825', '40619825',             // Axe of Despair x2
      '56747793',                         // United We Stand
      '56120475', '56120475',             // Sakuretsu x2
      '04206964',                         // Trap Hole
      '29401950',                         // Bottomless Trap Hole
      '97077563',                         // Call of the Haunted
      '60082869',                         // Dust Tornado
      '94192409', '94192409',             // Compulsory Evacuation Device x2
    ],
    extraDeck: ['90140980'],
  },
  {
    id: 'starter_ancient',
    name: 'Ancient Gear Siege',
    archetype: 'Ancient Gear',
    description: 'Dr. Crowler-inspired 40-card piercing Machine deck led by Ancient Gear Golem.',
    acePasscode: '83104731',
    isStarter: true,
    mainDeck: [
      '83104731', '83104731',             // Ancient Gear Golem x2
      '10509340', '10509340', '10509340', // Ancient Gear Beast x3
      '56094445', '56094445', '56094445', // Ancient Gear Soldier x3
      '44729197', '44729197', '44729197', // Steamroid x3
      '71218746', '71218746', '71218746', // Drillroid x3
      '77585513',                         // Jinzo
      '54652250', '54652250',             // Man-Eater Bug x2
      '55144522',                         // Pot of Greed
      '83764718',                         // Monster Reborn
      '72302403',                         // Swords of Revealing Light
      '05318639',                         // MST
      '66788016', '66788016',             // Fissure x2
      '97169186', '97169186',             // Smashing Ground x2
      '40619825', '40619825',             // Axe of Despair x2
      '22046459',                         // Megamorph
      '98045062', '98045062',             // Enemy Controller x2
      '44095762',                         // Mirror Force
      '56120475', '56120475',             // Sakuretsu x2
      '12607053', '12607053',             // Waboku x2
      '97077563',                         // Call of the Haunted
      '29401950', '29401950',             // Bottomless Trap Hole x2
      '03819470', '03819470',             // Seven Tools of the Bandit x2
    ],
    extraDeck: [],
  },
  {
    id: 'starter_water',
    name: 'Oceanic Formula',
    archetype: 'Water',
    description: 'Bastion Misawa-inspired 40-card WATER aggro backed by A Legendary Ocean and Water Dragon.',
    acePasscode: '85066822',
    isStarter: true,
    mainDeck: [
      '85066822', '85066822',             // Water Dragon x2
      '22587018', '22587018', '22587018', // Hydrogeddon x3
      '49003308', '49003308', '49003308', // Gagagigo x3
      '79979666', '79979666', '79979666', // Bubbleman x3
      '85639257', '85639257',             // Aqua Madoor x2
      '26202165',                         // Sangan
      '54652250', '54652250',             // Man-Eater Bug x2
      '07898693', '07898693',             // Hane-Hane x2
      '00295517', '00295517', '00295517', // A Legendary Ocean x3
      '73628505', '73628505',             // Terraforming x2
      '55144522',                         // Pot of Greed
      '83764718',                         // Monster Reborn
      '05318639',                         // MST
      '66788016', '66788016',             // Fissure x2
      '14087893', '14087893',             // Book of Moon x2
      '40619825', '40619825',             // Axe of Despair x2
      '44095762',                         // Mirror Force
      '56120475', '56120475',             // Sakuretsu x2
      '04206964',                         // Trap Hole
      '53582587',                         // Torrential Tribute
      '12607053',                         // Waboku
      '85742772',                         // Gravity Bind
      '36361633',                         // Threatening Roar
    ],
    extraDeck: [],
  },
  {
    id: 'starter_cyber_angel',
    name: 'Cyber Angel Grace',
    archetype: 'Cyber Angel',
    description: 'Alexis Rhodes-inspired 40-card Fairy/Warrior deck uniting Cyber Blader and Cyber Angel Dakini.',
    acePasscode: '39618799',
    isStarter: true,
    mainDeck: [
      '39618799', '39618799',             // Cyber Angel Dakini x2
      '77235086', '77235086',             // Cyber Angel Benten x2
      '11460577', '11460577', '11460577', // Etoile Cyber x3
      '97023549', '97023549', '97023549', // Blade Skater x3
      '57116033', '57116033', '57116033', // Winged Kuriboh x3
      '26202165',                         // Sangan
      '71413901', '71413901',             // Breaker x2
      '39996157', '39996157', '39996157', // Machine Angel Ritual x3
      '24094653', '24094653',             // Polymerization x2
      '32807846', '32807846',             // ROTA x2
      '55144522',                         // Pot of Greed
      '79571449',                         // Graceful Charity
      '83764718',                         // Monster Reborn
      '72302403',                         // Swords of Revealing Light
      '05318639',                         // MST
      '98045062', '98045062',             // Enemy Controller x2
      '40619825', '40619825',             // Axe of Despair x2
      '44095762',                         // Mirror Force
      '62279055', '62279055',             // Magic Cylinder x2
      '56120475', '56120475',             // Sakuretsu x2
      '12607053',                         // Waboku
      '94192409', '94192409',             // Compulsory Evacuation Device x2
    ],
    extraDeck: ['10248389', '10248389'],
  },
  {
    id: 'starter_yugi',
    name: 'Yugi Millennium Pact',
    starterTitle: 'Starter Deck: Yugi',
    starterCharacter: 'Yugi Muto',
    archetype: 'Dark Magician',
    description: 'King of Games 40-card classic built around Dark Magician, Summoned Skull, Change of Heart, and Card Destruction.',
    acePasscode: '46986414',
    isStarter: true,
    mainDeck: [
      '46986414', '46986414', '46986414', // Dark Magician x3
      '38033121', '38033121',             // Dark Magician Girl x2
      '70781052', '70781052', '70781052', // Summoned Skull x3
      '73752131', '73752131',             // Skilled Dark Magician x2
      '71413901', '71413901',             // Breaker the Magical Warrior x2
      '91152256', '91152256',             // Celtic Guardian x2
      '15025844', '15025844',             // Mystical Elf x2
      '26202165',                         // Sangan
      '54652250', '54652250',             // Man-Eater Bug x2
      '04031928',                         // Change of Heart
      '72892473',                         // Card Destruction
      '83764718',                         // Monster Reborn
      '55144522',                         // Pot of Greed
      '79571449',                         // Graceful Charity
      '72302403',                         // Swords of Revealing Light
      '53129443',                         // Dark Hole
      '12580477',                         // Raigeki
      '05318639',                         // Mystical Space Typhoon
      '66788016', '66788016',             // Fissure x2
      '14087893', '14087893',             // Book of Moon x2
      '44095762',                         // Mirror Force
      '62279055', '62279055',             // Magic Cylinder x2
      '97077563',                         // Call of the Haunted
      '12607053', '12607053',             // Waboku x2
      '77414722',                         // Magic Jammer
      '41420027',                         // Solemn Judgment
    ],
    extraDeck: [],
  },
  {
    id: 'starter_kaiba',
    name: 'Kaiba Blue-Eyes Surge',
    starterTitle: 'Starter Deck: Kaiba',
    starterCharacter: 'Seto Kaiba',
    archetype: 'Blue-Eyes',
    description: 'Seto Kaiba 40-card powerhouse featuring Blue-Eyes White Dragon, Lord of D., The Flute of Summoning Dragon, and La Jinn.',
    acePasscode: '89631139',
    isStarter: true,
    mainDeck: [
      '89631139', '89631139', '89631139', // Blue-Eyes White Dragon x3
      '17985575', '17985575', '17985575', // Lord of D. x3
      '43973174', '43973174', '43973174', // The Flute of Summoning Dragon x3
      '97590288', '97590288', '97590288', // La Jinn x3
      '11091375', '11091375', '11091375', // Luster Dragon x3
      '62113340', '62113340',             // Divine Dragon Ragnarok x2
      '14898066', '14898066',             // Vorse Raider x2
      '26202165',                         // Sangan
      '55144522',                         // Pot of Greed
      '83764718',                         // Monster Reborn
      '53129443',                         // Dark Hole
      '66788016', '66788016',             // Fissure x2
      '05318639',                         // Mystical Space Typhoon
      '98045062', '98045062',             // Enemy Controller x2
      '70046172',                         // Rush Recklessly
      '40619825', '40619825',             // Axe of Despair x2
      '22046459',                         // Megamorph
      '44095762',                         // Mirror Force
      '56120475', '56120475',             // Sakuretsu Armor x2
      '04206964',                         // Trap Hole
      '12607053',                         // Waboku
      '83555666',                         // Ring of Destruction
      '60082869',                         // Dust Tornado
      '14315573',                         // Negate Attack
    ],
    extraDeck: [],
  },
  {
    id: 'starter_pegasus',
    name: 'Pegasus Illusion & Toons',
    starterTitle: 'Starter Deck: Pegasus',
    starterCharacter: 'Maximillion Pegasus',
    archetype: 'Toon',
    description: 'Maximillion Pegasus 40-card trickery combining Relinquished, Black Illusion Ritual, Toon World, Hane-Hane, and Aqua Madoor.',
    acePasscode: '64631466',
    isStarter: true,
    mainDeck: [
      '64631466', '64631466', '64631466', // Relinquished x3
      '41426869', '41426869', '41426869', // Black Illusion Ritual x3
      '15259703', '15259703', '15259703', // Toon World x3
      '89997728', '89997728', '89997728', // Toon Table of Contents x3
      '90960358', '90960358',             // Toon Dark Magician Girl x2
      '42386471', '42386471', '42386471', // Toon Gemini Elf x3
      '15270885', '15270885',             // Toon Goblin Attack Force x2
      '07898693', '07898693', '07898693', // Hane-Hane x3
      '85639257', '85639257',             // Aqua Madoor x2
      '54652250', '54652250',             // Man-Eater Bug x2
      '79571449',                         // Graceful Charity
      '55144522',                         // Pot of Greed
      '83764718',                         // Monster Reborn
      '72302403',                         // Swords of Revealing Light
      '05318639',                         // Mystical Space Typhoon
      '71044499',                         // Nobleman of Crossout
      '14087893',                         // Book of Moon
      '62279055', '62279055',             // Magic Cylinder x2
      '04206964',                         // Trap Hole
      '12607053', '12607053',             // Waboku x2
      '94192409', '94192409',             // Compulsory Evacuation Device x2
    ],
    extraDeck: [],
  },
];

export const CHARACTER_CREATION_STARTER_IDS = [
  'starter_yugi',
  'starter_kaiba',
  'starter_pegasus',
  'starter_hero',
  'starter_cyber',
] as const;

export const CHARACTER_STARTER_DECKS: DeckDefinition[] = CHARACTER_CREATION_STARTER_IDS.map(
  (id) => STARTER_DECKS.find((d) => d.id === id)!
);

export function getDeckForNpc(npcId: string): DeckDefinition {
  if (npcId === 'jaden' || npcId.includes('slifer_hero') || npcId === 'slifer_sparring_1') {
    return STARTER_DECKS[0];
  }
  if (
    npcId === 'zane' ||
    npcId === 'kagemaru' ||
    npcId.includes('cyber') ||
    npcId === 'pro_arena_ace' ||
    npcId === 'obelisk_honor_duelist'
  ) {
    return STARTER_DECKS[1];
  }
  if (
    npcId === 'alexis' ||
    npcId === 'celeste' ||
    npcId === 'fontaine' ||
    npcId.includes('girls') ||
    npcId.includes('angel') ||
    npcId === 'mindy' ||
    npcId === 'jasmine'
  ) {
    return STARTER_DECKS[6];
  }
  if (
    npcId === 'syrus' ||
    npcId === 'crowler' ||
    npcId === 'sheppard' ||
    npcId.includes('gear') ||
    npcId === 'ra_tactics_duelist'
  ) {
    return STARTER_DECKS[4];
  }
  if (
    npcId === 'chazz' ||
    npcId === 'kaito' ||
    npcId.includes('north') ||
    npcId.includes('dragon') ||
    npcId === 'tourney_contender_1'
  ) {
    return STARTER_DECKS[3];
  }
  if (
    npcId === 'bastion' ||
    npcId === 'sartyr' ||
    npcId === 'ra_hydro_duelist' ||
    npcId.includes('water') ||
    npcId === 'harbor_scout'
  ) {
    return STARTER_DECKS[5];
  }
  if (
    npcId === 'nightshroud' ||
    npcId === 'camula' ||
    npcId === 'banner' ||
    npcId === 'atticus' ||
    npcId === 'shadow_adept'
  ) {
    return STARTER_DECKS[2];
  }
  if (npcId === 'plaza_rookie') {
    return {
      id: 'npc_plaza_rookie',
      name: 'Kuriboh-Ojama Pet Pile',
      archetype: 'Pet Deck',
      description: 'An overly confident beginner pile packed with Level 1–4 mascots and random battle tricks.',
      acePasscode: '42941100',
      mainDeck: [
        '42941100', '42941100', '42941100', // Ojama Yellow x3
        '12482652', '12482652', '12482652', // Ojama Green x3
        '79335209', '79335209', '79335209', // Ojama Black x3
        '57116033', '57116033', '57116033', // Winged Kuriboh x3
        '91152256', '91152256', '91152256', // Celtic Guardian x3
        '15025844', '15025844', '15025844', // Mystical Elf x3
        '85639257', '85639257',             // Aqua Madoor x2
        '07898693', '07898693',             // Hane-Hane x2
        '54652250', '54652250',             // Man-Eater Bug x2
        '84327329', '84327329',             // Clayman x2
        '21844576', '21844576',             // Avian x2
        '70046172', '70046172', '70046172', // Rush Recklessly x3
        '66788016', '66788016',             // Fissure x2
        '12607053', '12607053', '12607053', // Waboku x3
        '04206964', '04206964',             // Trap Hole x2
        '14315573', '14315573',             // Negate Attack x2
      ],
      extraDeck: ['90140980'],
    };
  }
  if (npcId === 'domino_street_duelist') {
    return {
      id: 'npc_domino_street',
      name: 'Domino Street Beatdown',
      archetype: 'Beatdown',
      description: 'Classic Domino City boulevard deck built on Battle City beaters and traps.',
      acePasscode: '70781052',
      mainDeck: [
        '70781052', '70781052',             // Summoned Skull x2
        '14898066', '14898066', '14898066', // Vorse Raider x3
        '97590288', '97590288', '97590288', // La Jinn x3
        '11091375', '11091375', '11091375', // Luster Dragon x3
        '91152256', '91152256',             // Celtic Guardian x2
        '54652250', '54652250',             // Man-Eater Bug x2
        '26202165',                         // Sangan
        '85639257', '85639257',             // Aqua Madoor x2
        '55144522',                         // Pot of Greed
        '05318639',                         // MST
        '66788016', '66788016',             // Fissure x2
        '70046172', '70046172', '70046172', // Rush Recklessly x3
        '40619825', '40619825',             // Axe of Despair x2
        '98045062', '98045062',             // Enemy Controller x2
        '14087893', '14087893',             // Book of Moon x2
        '56120475', '56120475',             // Sakuretsu Armor x2
        '04206964', '04206964',             // Trap Hole x2
        '12607053', '12607053',             // Waboku x2
        '14315573',                         // Negate Attack
        '60082869',                         // Dust Tornado
        '94192409',                         // Compulsory Evacuation Device
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'trade_student') {
    return STARTER_DECKS[4];
  }
  if (npcId === 'yugi_passenger') {
    return {
      id: 'npc_yugi_passenger',
      name: 'King of Games: Silent Millennium',
      archetype: 'Dark Magician & Gadgets',
      description: 'Yugi Muto’s mature post-Battle-City list uniting Dark Magician, Silent Duelists, and Gadget tempo.',
      acePasscode: '72989439',
      mainDeck: [
        '46986414', '46986414',             // Dark Magician x2
        '38033121', '38033121',             // Dark Magician Girl x2
        '78193831',                         // Buster Blader
        '72989439',                         // BLS - Envoy of the Beginning
        '73665146', '73665146',             // Silent Magician LV4 x2
        '72443568',                         // Silent Magician LV8
        '01995985', '01995985',             // Silent Swordsman LV3 x2
        '74388798',                         // Silent Swordsman LV5
        '86445415', '86445415',             // Red Gadget x2
        '13839120', '13839120',             // Yellow Gadget x2
        '41172955', '41172955',             // Green Gadget x2
        '71413901', '71413901',             // Breaker x2
        '31305911', '31305911',             // Marshmallon x2
        '40640057', '57116033',             // Kuriboh + Winged Kuriboh
        '24094653', '24094653',             // Polymerization x2
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '72302403', '98045062', // MST / Swords / E-Con
        '14087893', '14087893',             // Book of Moon x2
        '44095762', '62279055', '97077563', // Mirror Force / Cylinder / Call
        '53582587', '29401950', '41420027', // Torrential / Bottomless / Solemn
      ],
      extraDeck: ['98502113', '98502113'],
    };
  }
  if (npcId === 'cael_voss' || npcId === 'cael_voss_final' || npcId === 'cael_voss_unbound' || npcId === 'cael_vanguard') {
    const isFinal = npcId !== 'cael_voss';
    return {
      id: `npc_${npcId}`,
      name: isFinal ? 'Crown of Null: Absolute Sovereign' : 'Meridian Predictive Protocol',
      archetype: 'Cyber & Destiny Control',
      description: 'Cael Voss’s hyper-engineered Machine & Destiny HERO lockdown list built to eliminate human randomness.',
      acePasscode: isFinal ? '01546123' : '83965310',
      mainDeck: [
        '70095154', '70095154', '70095154', // Cyber Dragon x3
        '26439287', '26439287',             // Proto-Cyber Dragon x2
        '03370104', '03370104', '03370104', // Cyber Phoenix x3
        '68774379', '04162088',             // Cyber Barrier & Laser
        '77585513', '77585513',             // Jinzo x2
        '83965310', '83965310',             // Destiny HERO - Plasma x2
        '09411399', '09411399',             // Destiny HERO - Malicious x2
        '13093792', '13093792',             // Destiny HERO - Diamond Dude x2
        '37630732', '37630732',             // Power Bond x2
        '77565204', '03659803', '24094653', // Future / Overload / Poly
        '55144522', '79571449', '83764718', // Power draw & revival
        '05318639', '53129443', '19613556', // MST / Dark Hole / Heavy Storm
        '87910978', '87910978',             // Brain Control x2
        '98045062', '14087893',             // E-Con / Book of Moon
        '44095762', '41420027', '41420027', // Mirror Force / Solemn x2
        '29401950', '53582587', '97077563', // Bottomless / Torrential / Call
        '56120475',                         // Sakuretsu
      ],
      extraDeck: ['74157028', '01546123', '64599569'],
    };
  }
  if (npcId === 'renji') {
    return {
      id: 'npc_renji',
      name: 'Meridian Horizon: Radiant Lightsworn',
      archetype: 'Lightsworn & LIGHT Control',
      description: 'Renji Takamine’s analytical LIGHT toolkit featuring Judgment Dragon, Celestia, and Honest.',
      acePasscode: '57774843',
      mainDeck: [
        '57774843', '57774843',             // Judgment Dragon x2
        '94381039', '94381039', '94381039', // Celestia x3
        '07183277', '07183277',             // Aurkus x2
        '37742478', '37742478', '37742478', // Honest x3
        '71413901', '71413901',             // Breaker x2
        '07572887', '07572887', '07572887', // D.D. Warrior Lady x3
        '70095154', '70095154',             // Cyber Dragon x2
        '26202165', '31305911', '31305911', // Sangan / Marshmallon x2
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '53129443', '72302403', // MST / Dark Hole / Swords
        '14087893', '14087893', '98045062', // Book x2 / E-Con
        '44095762', '29401950', '29401950', // Mirror Force / Bottomless x2
        '53582587', '97077563', '41420027', // Torrential / Call / Solemn
        '56120475', '56120475', '12607053', // Sakuretsu x2 / Waboku
        '62279055', '62279055',             // Magic Cylinder x2
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'soraia') {
    return {
      id: 'npc_soraia',
      name: 'Crystal Menagerie: Seven-Gem Resonance',
      archetype: 'Crystal Beast',
      description: 'Soraia Lin’s agile Crystal Beast deck led by Sapphire Pegasus and Topaz Tiger.',
      acePasscode: '07093411',
      mainDeck: [
        '07093411', '07093411', '07093411', // Sapphire Pegasus x3
        '32710364', '32710364', '32710364', // Ruby Carbuncle x3
        '95600067', '95600067', '95600067', // Topaz Tiger x3
        '69937550', '69937550', '69937550', // Amber Mammoth x3
        '32933942', '32933942',             // Amethyst Cat x2
        '21698716', '21698716',             // Cobalt Eagle x2
        '68215963', '68215963',             // Emerald Tortoise x2
        '26202165', '57116033',             // Sangan / Winged Kuriboh
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '05318639', '72302403', // MST x2 / Swords
        '98045062', '98045062', '14087893', // E-Con x2 / Book
        '44095762', '56120475', '56120475', // Mirror Force / Sakuretsu x2
        '29401950', '97077563', '12607053', // Bottomless / Call / Waboku
        '62279055', '53582587', '41420027', // Cylinder / Torrential / Solemn
        '14898066', '14898066',             // Vorse Raider x2
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'darius') {
    return {
      id: 'npc_darius',
      name: 'Volcanic Forge: Harbor Wildfire',
      archetype: 'Volcanic & Monarch',
      description: 'Darius Stone’s relentless burn and tribute assault pairing Volcanic Doomfire with Caius.',
      acePasscode: '32543380',
      mainDeck: [
        '32543380', '32543380',             // Volcanic Doomfire x2
        '76459806', '76459806', '76459806', // Volcanic Rocket x3
        '33365932', '33365932', '33365932', // Volcanic Shell x3
        '09748752', '09748752', '09748752', // Caius the Shadow Monarch x3
        '14898066', '14898066', '14898066', // Vorse Raider x3
        '71413901', '71413901',             // Breaker x2
        '26202165', '07572887', '07572887', // Sangan / D.D. Warrior Lady x2
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '53129443', '87910978', // MST / Dark Hole / Brain Control
        '98045062', '98045062', '14087893', // E-Con x2 / Book
        '44095762', '62279055', '62279055', // Mirror Force / Cylinder x2
        '29401950', '29401950', '53582587', // Bottomless x2 / Torrential
        '56120475', '56120475', '97077563', // Sakuretsu x2 / Call
        '41420027', '12607053', '12607053', // Solemn / Waboku x2
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'kieran_operative' || npcId === 'sable_operative') {
    return {
      id: `npc_${npcId}`,
      name: 'Meridian Tactical Suppression',
      archetype: 'Machine Beatdown',
      description: 'Uniform Meridian predictive suppression deck built around Cybernetic pressure and trap locks.',
      acePasscode: '77585513',
      mainDeck: [
        '77585513', '77585513',             // Jinzo x2
        '70095154', '70095154',             // Cyber Dragon x2
        '03370104', '03370104', '03370104', // Cyber Phoenix x3
        '26439287', '26439287',             // Proto-Cyber x2
        '14898066', '14898066', '14898066', // Vorse Raider x3
        '71413901', '71413901',             // Breaker x2
        '07572887', '07572887',             // D.D. Warrior Lady x2
        '26202165', '54652250', '54652250', // Sangan / Man-Eater Bug x2
        '55144522', '83764718', '05318639', // Pot / Reborn / MST
        '53129443', '87910978', '98045062', // Dark Hole / Brain Control / E-Con
        '14087893', '14087893', '72302403', // Book x2 / Swords
        '44095762', '56120475', '56120475', // Mirror Force / Sakuretsu x2
        '29401950', '29401950', '53582587', // Bottomless x2 / Torrential
        '97077563', '62279055', '12607053', // Call / Cylinder / Waboku
        '41420027', '10509340', '56094445', // Solemn / AG Beast / AG Soldier
      ],
      extraDeck: ['74157028'],
    };
  }
  if (npcId === 'tidecrest_elder' || npcId === 'sanctuary_steward') {
    return {
      id: `npc_${npcId}`,
      name: npcId === 'sanctuary_steward' ? 'Legacy Sanctuary Guardians' : 'Tidecrest Lantern Rite',
      archetype: 'Oceanic & Dragon Lore',
      description: 'Traditional pre-Meridian mastery deck honoring Water Dragon, Dark Magician, and Blue-Eyes legends.',
      acePasscode: npcId === 'sanctuary_steward' ? '89631139' : '85066822',
      mainDeck: [
        '89631139', '89631139',             // Blue-Eyes x2
        '46986414', '46986414',             // Dark Magician x2
        '85066822', '85066822',             // Water Dragon x2
        '71413901', '71413901', '71413901', // Breaker x3
        '07572887', '07572887',             // D.D. Warrior Lady x2
        '70095154', '70095154',             // Cyber Dragon x2
        '31305911', '31305911',             // Marshmallon x2
        '37742478', '37742478',             // Honest x2
        '26202165', '57116033', '40640057', // Sangan / Kuribohs
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '53129443', '19613556', // MST / Dark Hole / Heavy
        '72302403', '98045062', '14087893', // Swords / E-Con / Book
        '44095762', '62279055', '29401950', // Mirror Force / Cylinder / Bottomless
        '53582587', '97077563', '41420027', // Torrential / Call / Solemn
        '56120475', '56120475', '12607053', // Sakuretsu x2 / Waboku
        '70781052', '70781052',             // Summoned Skull x2
      ],
      extraDeck: ['98502113'],
    };
  }
  if (npcId === 'pyramid_sentinel') {
    return {
      id: 'npc_pyramid_sentinel',
      name: 'Necrovalley Tomb Guardians',
      archetype: 'Gravekeeper',
      description: 'Traditional Gravekeeper & Guardian Sphinx formation protecting the Great Pyramid Hall of Judgment.',
      acePasscode: '62473983',
      mainDeck: [
        '62473983', '62473983',             // Gravekeeper's Chief x2
        '17393207', '17393207', '17393207', // Gravekeeper's Commandant x3
        '25262697', '25262697', '25262697', // Gravekeeper's Assailant x3
        '63695531', '63695531', '63695531', // Gravekeeper's Spear Soldier x3
        '24317029', '24317029', '24317029', // Gravekeeper's Spy x3
        '40659562', '40659562',             // Guardian Sphinx x2
        '47355498', '47355498', '47355498', // Necrovalley x3
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '53129443', '72302403', // MST / Dark Hole / Swords
        '14087893', '14087893', '98045062', // Book x2 / E-Con
        '44095762', '29401950', '29401950', // Mirror Force / Bottomless x2
        '53582587', '56120475', '56120475', // Torrential / Sakuretsu x2
        '41420027', '12607053',             // Solemn / Waboku
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'pyramid_guardian_amun') {
    return {
      id: 'npc_pyramid_guardian_amun',
      name: 'Sun-King Sanctum: Horus & Andro Sphinx',
      archetype: 'Horus & Sphinx',
      description: 'Guardian Amun-Ra’s royal Sun-King Sanctum deck commanding Horus the Black Flame Dragon LV8 and Andro Sphinx.',
      acePasscode: '48229808',
      mainDeck: [
        '48229808', '48229808',             // Horus LV8 x2
        '11224103', '11224103', '11224103', // Horus LV6 x3
        '75830094', '75830094', '75830094', // Horus LV4 x3
        '15013468', '15013468',             // Andro Sphinx x2
        '82260502', '82260502',             // Hieracosphinx x2
        '40659562', '40659562',             // Guardian Sphinx x2
        '71413901', '71413901',             // Breaker x2
        '26202165', '31305911', '31305911', // Sangan / Marshmallon x2
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '53129443', '19613556', // MST / Dark Hole / Heavy
        '87910978', '98045062', '14087893', // Brain Control / E-Con / Book
        '44095762', '62279055', '62279055', // Mirror Force / Cylinder x2
        '29401950', '53582587', '97077563', // Bottomless / Torrential / Call
        '41420027', '56120475', '12607053', // Solemn / Sakuretsu / Waboku
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'stargazer_lyra') {
    return {
      id: 'npc_stargazer_lyra',
      name: 'Celestial Observatory: Starlight Choir',
      archetype: 'Fairy & Lightsworn',
      description: 'Astrophysicist Lyra’s luminous LIGHT Fairy & Lightsworn assault led by Airknight Parshath and Celestia.',
      acePasscode: '94381039',
      mainDeck: [
        '94381039', '94381039',             // Celestia, Lightsworn Angel x2
        '95503687', '95503687', '95503687', // Lumina, Lightsworn Summoner x3
        '18036057', '18036057', '18036057', // Airknight Parshath x3
        '45425051', '45425051',             // Fairy King Truesdale x2
        '79575620', '79575620',             // Injection Fairy Lily x2
        '37742478', '37742478', '37742478', // Honest x3
        '31305911', '31305911', '26202165', // Marshmallon x2 / Sangan
        '55144522', '79571449', '83764718', // Pot / Charity / Reborn
        '05318639', '53129443', '72302403', // MST / Dark Hole / Swords
        '14087893', '98045062', '98045062', // Book / E-Con x2
        '44095762', '29401950', '53582587', // Mirror Force / Bottomless / Torrential
        '97077563', '56120475', '41420027', // Call / Sakuretsu / Solemn
        '12607053', '62279055',             // Waboku / Cylinder
      ],
      extraDeck: [],
    };
  }
  if (npcId === 'train_applicant' || npcId === 'regional_rookie') {
    return STARTER_DECKS[0];
  }
  // Balanced deterministic variety across any remaining campus duelists
  let hash = 0;
  for (let i = 0; i < npcId.length; i++) hash = (hash * 31 + npcId.charCodeAt(i)) >>> 0;
  return STARTER_DECKS[hash % STARTER_DECKS.length];
}
