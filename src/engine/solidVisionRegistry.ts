import { TCG_CARDS, type SpellTrapKind, type TcgCard } from '../data/tcgCards';

export type SolidVisionRenderingTier =
  | 'tier1_3d_bespoke'
  | 'tier2_3d_archetype_rig'
  | 'tier3_2_5d_reconstruction'
  | 'tier_spell_trap_3d';

export type SolidVisionCoverageClass =
  | 'fully_modeled_3d'
  | 'archetype_3d_rig'
  | 'card_specific_2_5d'
  | 'spell_trap_holo_3d'
  | 'basic_fallback'
  | 'missing_or_broken';

export type SolidVisionSummonOrActivationPresentation =
  | 'normal_summon_beam'
  | 'tribute_ascension_beam'
  | 'special_portal'
  | 'fusion_vortex'
  | 'ritual_summoning_circle'
  | 'flip_shatter_reveal'
  | 'spell_vertical_burst'
  | 'quick_play_flash'
  | 'continuous_spell_beacon'
  | 'equip_tether_bind'
  | 'field_arena_terraform'
  | 'trap_ambush_flip'
  | 'continuous_trap_beacon'
  | 'counter_trap_intercept'
  | 'trap_monster_morph';

export type SolidVisionActiveVisualRepresentation =
  | 'tier1_bespoke_3d'
  | 'tier2_archetype_rig'
  | 'tier3_layered_holo_2_5d'
  | 'spell_vertical_card'
  | 'continuous_spell_projection'
  | 'equip_attachment_projection'
  | 'field_environment_projection'
  | 'trap_vertical_card'
  | 'continuous_trap_projection'
  | 'trap_monster_hybrid';

export type SolidVisionAnimationProfile =
  | 'dragon_aerial'
  | 'warrior_strike'
  | 'machine_artillery'
  | 'spellcaster_arcane'
  | 'beast_predator'
  | 'winged_hover'
  | 'fiend_abyss'
  | 'aqua_tide'
  | 'pyro_inferno'
  | 'thunder_surge'
  | 'rock_titan'
  | 'plant_bloom'
  | 'fairy_radiance'
  | 'zombie_phantom'
  | 'divine_ascendant'
  | 'spell_resolve'
  | 'trap_snap'
  | 'field_dome';

export type SolidVisionEffectCategory =
  | 'destruction'
  | 'recovery'
  | 'negation'
  | 'burn'
  | 'healing'
  | 'fusion'
  | 'ritual'
  | 'search'
  | 'special_summon'
  | 'banishment'
  | 'bounce'
  | 'tribute'
  | 'buff_equip'
  | 'field_transform'
  | 'control_shift'
  | 'draw'
  | 'standard';

export type SolidVisionDestructionPresentation =
  | 'polygon_shatter'
  | 'upward_dissolve'
  | 'banish_vortex'
  | 'bounce_recall'
  | 'tribute_ascension'
  | 'trap_snap_dissolve';

export type EquipAttachmentKind =
  | 'blade'
  | 'axe'
  | 'armor'
  | 'wings'
  | 'shield'
  | 'orb'
  | 'mech_upgrade'
  | 'cursed_aura'
  | 'ribbon';

export type FieldEnvironmentId =
  | 'skyscraper_city'
  | 'hero_city_twilight'
  | 'neo_space_cosmos'
  | 'ocean_umi'
  | 'clock_tower_gothic'
  | 'rainbow_ruins'
  | 'geartown_clockwork'
  | 'necrovalley_desert'
  | 'fusion_gate_portal'
  | 'molten_volcano'
  | 'forest_canopy'
  | 'venom_swamp'
  | 'sanctuary_sky'
  | 'shadow_sanctum'
  | 'dark_city_noir'
  | 'orichalcos_seal'
  | 'ojama_country'
  | 'toon_kingdom'
  | 'colosseum_arena'
  | 'shien_mist_castle'
  | 'canyon_rock'
  | 'light_barrier_prism'
  | 'jurassic_wilds'
  | 'arcana_nexus';

export type VisualCompletionStatus =
  | 'COMPLETE'
  | 'NEEDS_ARTWORK'
  | 'NEEDS_MODEL_REFINEMENT'
  | 'NEEDS_ANIMATION'
  | 'VERIFIED';

/**
 * Verified anime-exclusive passcodes without an official TCG/OCG Konami print on YGOProDeck.
 * Audited honestly against the full 3,239-card database (never masked as completed official artwork).
 */
export const OFFICIAL_ARTWORK_UNAVAILABLE_PASSCODES = new Set<string>([
  'ANIME_GX_002', // Alchemy Beast - Ouroboros the Snake
  'ANIME_GX_003', // Alchemy Beast - Salamandra the Steel
  'ANIME_GX_004', // Alchemy Beast - Moonface the Silver
  'ANIME_GX_005', // Alchemy Beast - Eken the Lead
  'ANIME_GX_006', // Alchemy Beast - Leon the Gold
  'ANIME_GX_007', // Alchemy Beast - Aretos the Tin
  'ANIME_GX_012', // Darkness Raincrow
  'ANIME_GX_013', // Darkness Eye
  'ANIME_GX_014', // Darkness
  'ANIME_GX_016', // Clay Wrap
  'ANIME_GX_021', // Magnet Warrior Omega Minus
  'ANIME_GX_023', // Forbidden Beast Boa Bolan
]);

export interface SolidVisionCardProfile {
  passcode: string;
  name: string;
  cardType: 'monster' | 'spell' | 'trap';
  frame: TcgCard['frame'];
  spellTrapKind?: SpellTrapKind;
  monsterType?: string;
  attribute?: string;
  archetype?: string;
  summonOrActivationPresentation: SolidVisionSummonOrActivationPresentation;
  activeVisualRepresentation: SolidVisionActiveVisualRepresentation;
  animationProfile: SolidVisionAnimationProfile;
  effectCategory: SolidVisionEffectCategory;
  destructionOrResolutionPresentation: SolidVisionDestructionPresentation;
  equipAttachmentKind?: EquipAttachmentKind;
  fieldEnvironmentId?: FieldEnvironmentId;
  isTrapMonster: boolean;
  hasAuthenticOfficialArtwork: boolean;
  requiredAssets: string[];
  renderingTier: SolidVisionRenderingTier;
  coverageClass: SolidVisionCoverageClass;
  modelKey: string;
  assetAvailabilityStatus: 'procedural_ready' | 'procedural_plus_card_art' | 'procedural_missing_official_art';
  visualVerificationStatus: 'verified_registry_only' | 'verified_browser_webgl';
  visualCompletionStatus: VisualCompletionStatus;
}

export const TIER1_BESPOKE_PASSCODES = [
  // Original 18 Phase 9 signature aces (all preserved)
  '89943723', // Elemental HERO Neos
  '35809262', // Elemental HERO Flame Wingman
  '59793705', // Elemental HERO Bladedge
  '25366484', // Elemental HERO Shining Flare Wingman
  '70095154', // Cyber Dragon
  '01546123', // Cyber End Dragon
  '89631139', // Blue-Eyes White Dragon
  '46986414', // Dark Magician
  '38033121', // Dark Magician Girl
  '83104731', // Ancient Gear Golem
  '73879377', // Armed Dragon LV7
  '78371393', // Yubel
  '06007213', // Uria, Lord of Searing Flames
  '32491822', // Hamon, Lord of Striking Thunder
  '69890967', // Raviel, Lord of Phantasms
  '79856792', // Rainbow Dragon
  '57116033', // Winged Kuriboh
  '77585513', // Jinzo
  // Phase 9.5 GX & DM bespoke 3D roster
  '21844576', // Elemental HERO Avian
  '58932615', // Elemental HERO Burstinatrix
  '20721928', // Elemental HERO Sparkman
  '84327329', // Elemental HERO Clayman
  '79979666', // Elemental HERO Bubbleman
  '86188410', // Elemental HERO Wildheart
  '40044918', // Elemental HERO Stratos
  '61204971', // Elemental HERO Thunder Giant
  '83121692', // Elemental HERO Tempest
  '74157028', // Cyber Twin Dragon
  '03370104', // Cyber Phoenix
  '77235086', // Cyber Angel Benten
  '39618799', // Cyber Angel Dakini
  '10248389', // Cyber Blader
  '46384672', // Armed Dragon LV5
  '00980973', // Armed Dragon LV3
  '10509340', // Ancient Gear Beast
  '85066822', // Water Dragon
  '22587018', // Hydrogeddon
  '90140980', // Ojama King
  '42941100', // Ojama Yellow
  '12482652', // Ojama Green
  '79335209', // Ojama Black
  '74677427', // Red-Eyes Black Dragon
  '64631466', // Relinquished
  '33396948', // Exodia the Forbidden One
  '82301904', // Chaos Emperor Dragon - Envoy of the End
  '53839837', // Vampire Lord
  '07093411', // Crystal Beast Sapphire Pegasus
  '32710364', // Crystal Beast Ruby Carbuncle
  '32543380', // Volcanic Doomfire
  '83965310', // Destiny HERO - Plasma
  '65192027', // Dark Armed Dragon
  // Trap Monster & Special Entities (5)
  '28649820', // Embodiment of Apophis
  '26905245', // Metal Reflect Slime
  '13955608', // Stronghold the Moving Fortress
  '79852326', // Zoma the Spirit
  '90440725', // Cyber Shadow Gardna
  // Phase 9.75 Expanded Bespoke 3D Roster (+82 Iconic DM, GX, God, Ritual, Fusion & Campaign Bosses = 138 total)
  '10000000', // Obelisk the Tormentor
  '10000020', // Slifer the Sky Dragon
  '10000010', // The Winged Dragon of Ra
  '05405694', // Black Luster Soldier
  '72989439', // Black Luster Soldier - Envoy of the Beginning
  '70781052', // Summoned Skull
  '78193831', // Buster Blader
  '98502113', // Dark Paladin
  '40640057', // Kuriboh
  '91152256', // Celtic Guardian
  '45231178', // Flame Swordsman
  '06368038', // Gaia The Fierce Knight
  '28279543', // Curse of Dragon
  '23995348', // Blue-Eyes Ultimate Dragon
  '62873545', // Dragon Master Knight
  '11901678', // Black Skull Dragon
  '30208479', // Magician of Black Chaos
  '40737112', // Dark Magician of Chaos
  '91842653', // Toon Summoned Skull
  '75347539', // Valkyrion the Magna Warrior
  '91998119', // XYZ-Dragon Cannon
  '84243274', // VWXYZ-Dragon Catapult Cannon
  '40418351', // Cyberdark Dragon
  '41230939', // Cyberdark Horn
  '77625948', // Cyberdark Edge
  '03019642', // Cyberdark Keel
  '64599569', // Chimeratech Overdragon
  '79229522', // Chimeratech Fortress Dragon
  '59464593', // Armed Dragon LV10
  '48229808', // Horus the Black Flame Dragon LV8
  '72443568', // Silent Magician LV8
  '37267041', // Silent Swordsman LV7
  '17132130', // Destiny HERO - Dogma
  '40591390', // Destiny HERO - Dreadmaster
  '76263644', // Destiny End Dragoon
  '86676862', // Evil HERO Malicious Fiend
  '58332301', // Evil HERO Dark Gaia
  '55171412', // Elemental HERO Aqua Neos
  '81566151', // Elemental HERO Flare Neos
  '28677304', // Elemental HERO Dark Neos
  '11502550', // Elemental HERO Air Neos
  '48996569', // Elemental HERO Grand Neos
  '85507811', // Elemental HERO Glow Neos
  '17032740', // Elemental HERO Chaos Neos
  '78512663', // Elemental HERO Magma Neos
  '31111109', // Elemental HERO Divine Neos
  '52031567', // Elemental HERO Mudballman
  '47737087', // Elemental HERO Rampart Blaster
  '81197327', // Elemental HERO Steam Healer
  '14225239', // Elemental HERO Mariner
  '81003500', // Elemental HERO Necroid Shaman
  '60493189', // Elemental HERO Plasma Vice
  '29343734', // Elemental HERO Electrum
  '88820235', // Elemental HERO Shining Phoenix Enforcer
  '41436536', // Elemental HERO Phoenix Enforcer
  '10526791', // Elemental HERO Wildedge
  '74711057', // Elemental HERO Terra Firma
  '17955766', // Neo-Spacian Aqua Dolphin
  '89621922', // Neo-Spacian Flare Scarab
  '43237273', // Neo-Spacian Dark Panther
  '54959865', // Neo-Spacian Air Hummingbird
  '80344569', // Neo-Spacian Grand Mole
  '17732278', // Neo-Spacian Glow Moss
  '57774843', // Judgment Dragon
  '09748752', // Caius the Shadow Monarch
  '04929256', // Mobius the Frost Monarch
  '51945556', // Zaborg the Thunder Monarch
  '73125233', // Raiza the Storm Monarch
  '26205777', // Thestalos the Firestorm Monarch
  '50933533', // Ancient Gear Gadjiltron Dragon
  '04779091', // Yubel - Terror Incarnate
  '31764700', // Yubel - The Ultimate Nightmare
  '05861892', // Arcana Force EX - The Light Ruler
  '69831560', // Arcana Force EX - The Dark Ruler
  '23846921', // Arcana Force XXI - The World
  '43378048', // Armityle the Chaos Phantasm
  '60417395', // Darkness Neosphere
  '37057012', // Cyber Ogre 2
  '95600067', // Crystal Beast Topaz Tiger
  '69937550', // Crystal Beast Amber Mammoth
  '21698716', // Crystal Beast Cobalt Eagle
  '68215963', // Crystal Beast Emerald Tortoise
  '32933942', // Crystal Beast Amethyst Cat
  '36256625', // Super Vehicroid Jumbo Drill
  '05368615', // Steam Gyroid
  '32752319', // UFOroid Fighter
  '22056710', // Vampire Genesis
  '96561011', // Red-Eyes Darkness Dragon
  '72426662', // Demise, King of Armageddon
  '46427957', // Ruin, Queen of Oblivion
  '12206212', // Harpie Lady Sisters
  '27346636', // Gladiator Beast Heraklinos
  '48156348', // Gladiator Beast Gyzarus
  '08062132', // Vennominaga the Deity of Poisonous Snakes
  '87997872', // Theinen the Great Sphinx
  '42009836', // Fossil Dyna Pachycephalo
  '37742478', // Honest
  '44330098', // Gorz the Emissary of Darkness
  '26202165', // Sangan
  '54652250', // Man-Eater Bug
  '07898693', // Hane-Hane
  '31305911', // Marshmallon
  '23205979', // Spirit Reaper
  '34124316', // Cyber Jar
  '71413901', // Breaker the Magical Warrior
  'ANIME_GX_019', // White Knight Dragon (Anime)
] as const;

export const TIER1_PASSCODE_SET = new Set<string>(TIER1_BESPOKE_PASSCODES);

export const TRAP_MONSTER_PASSCODES: Record<
  string,
  { monsterType: string; attribute: 'EARTH' | 'WATER' | 'DARK'; level: number; atk: number; def: number; frame: 'normal' | 'effect' }
> = {
  '28649820': { monsterType: 'Reptile', attribute: 'EARTH', level: 4, atk: 1600, def: 1800, frame: 'normal' },
  '26905245': { monsterType: 'Aqua', attribute: 'WATER', level: 10, atk: 0, def: 3000, frame: 'effect' },
  '13955608': { monsterType: 'Machine', attribute: 'EARTH', level: 4, atk: 0, def: 2000, frame: 'effect' },
  '79852326': { monsterType: 'Zombie', attribute: 'DARK', level: 4, atk: 1800, def: 500, frame: 'effect' },
  '90440725': { monsterType: 'Machine', attribute: 'EARTH', level: 4, atk: 0, def: 0, frame: 'effect' },
};

export function isTrapMonsterCard(card: TcgCard): boolean {
  return (
    Boolean(TRAP_MONSTER_PASSCODES[card.passcode]) ||
    (card.category === 'trap' && /Special Summon this card.*Monster/i.test(card.text || ''))
  );
}

const SUPPORTED_TIER2_ARCHETYPE_FAMILIES: Array<{
  test: RegExp;
  key: string;
  label: string;
}> = [
  { test: /elemental hero|neo-spacian|evil hero/i, key: 'arch_e_hero', label: 'HERO Vanguard Rig' },
  { test: /destiny hero/i, key: 'arch_d_hero', label: 'Destiny HERO Noir Rig' },
  { test: /cyber dragon|cyberdark|cyber/i, key: 'arch_cyber', label: 'Cybernetic Dragon Rig' },
  { test: /ancient gear/i, key: 'arch_ancient_gear', label: 'Ancient Gear Clockwork Rig' },
  { test: /armed dragon/i, key: 'arch_armed_dragon', label: 'Armed Dragon Armor Rig' },
  { test: /blue-eyes/i, key: 'arch_blue_eyes', label: 'Blue-Eyes Sovereign Rig' },
  { test: /dark magician|magician|gravekeeper/i, key: 'arch_spellcaster', label: 'Arcane Spellcaster Rig' },
  { test: /red-eyes/i, key: 'arch_red_eyes', label: 'Red-Eyes Wyvern Rig' },
  { test: /toon/i, key: 'arch_toon', label: 'Toon Animated Rig' },
  { test: /crystal beast/i, key: 'arch_crystal_beast', label: 'Crystal Beast Prism Rig' },
  { test: /sacred beast|uria|hamon|raviel|yubel/i, key: 'arch_sacred_beast', label: 'Sacred Phantom Rig' },
  { test: /vampire|zombie/i, key: 'arch_vampire', label: 'Vampire Undead Rig' },
  { test: /roid/i, key: 'arch_roid', label: 'Vehicroid Mech Rig' },
  { test: /ojama/i, key: 'arch_ojama', label: 'Ojama Trio Rig' },
  { test: /gladiator beast/i, key: 'arch_gladiator', label: 'Gladiator Arena Rig' },
  { test: /lightsworn/i, key: 'arch_lightsworn', label: 'Lightsworn Radiant Rig' },
  { test: /volcanic/i, key: 'arch_volcanic', label: 'Volcanic Cannon Rig' },
  { test: /cloudian/i, key: 'arch_cloudian', label: 'Cloudian Vapor Rig' },
  { test: /harpie/i, key: 'arch_harpie', label: 'Harpie Winged Rig' },
  { test: /six samurai|ninja/i, key: 'arch_samurai', label: 'Samurai Blade Rig' },
  { test: /dark world|archfiend/i, key: 'arch_fiend', label: 'Archfiend Abyss Rig' },
  { test: /alien/i, key: 'arch_alien', label: 'Alien Cosmic Rig' },
  { test: /amazoness/i, key: 'arch_warrior', label: 'Amazoness Warrior Rig' },
  { test: /arcana force/i, key: 'arch_fairy', label: 'Arcana Force Celestial Rig' },
  { test: /batteryman/i, key: 'arch_thunder', label: 'Batteryman Volt Rig' },
  { test: /fossil/i, key: 'arch_rock', label: 'Fossil Stone Rig' },
  { test: /venom/i, key: 'arch_reptile', label: 'Venom Serpent Rig' },
  { test: /frog/i, key: 'arch_aqua', label: 'Frog Aqua Rig' },
  { test: /guardian/i, key: 'arch_warrior', label: 'Guardian Armory Rig' },
];

export const TIER2_ARCHETYPE_RIG_KEYS = Array.from(
  new Set([
    ...SUPPORTED_TIER2_ARCHETYPE_FAMILIES.map((f) => f.key),
    'rig_dragon',
    'rig_warrior',
    'rig_machine',
    'rig_spellcaster',
    'rig_beast',
    'rig_winged',
    'rig_aqua',
    'rig_dinosaur',
    'rig_zombie',
    'rig_fairy',
    'rig_insect',
    'rig_reptile',
    'rig_plant',
    'rig_pyro',
    'rig_thunder',
    'rig_rock',
    'rig_fiend',
    'rig_divine',
  ])
);

const MONSTER_TYPE_RIG_MAP: Record<
  string,
  { key: string; anim: SolidVisionAnimationProfile }
> = {
  Dragon: { key: 'rig_dragon', anim: 'dragon_aerial' },
  Warrior: { key: 'rig_warrior', anim: 'warrior_strike' },
  Machine: { key: 'rig_machine', anim: 'machine_artillery' },
  Spellcaster: { key: 'rig_spellcaster', anim: 'spellcaster_arcane' },
  Beast: { key: 'rig_beast', anim: 'beast_predator' },
  'Beast-Warrior': { key: 'rig_beast', anim: 'warrior_strike' },
  'Winged Beast': { key: 'rig_winged', anim: 'winged_hover' },
  Fairy: { key: 'rig_fairy', anim: 'fairy_radiance' },
  Fiend: { key: 'rig_fiend', anim: 'fiend_abyss' },
  Zombie: { key: 'rig_zombie', anim: 'zombie_phantom' },
  Aqua: { key: 'rig_aqua', anim: 'aqua_tide' },
  Fish: { key: 'rig_aqua', anim: 'aqua_tide' },
  'Sea Serpent': { key: 'rig_aqua', anim: 'aqua_tide' },
  Rock: { key: 'rig_rock', anim: 'rock_titan' },
  Pyro: { key: 'rig_pyro', anim: 'pyro_inferno' },
  Thunder: { key: 'rig_thunder', anim: 'thunder_surge' },
  Dinosaur: { key: 'rig_dinosaur', anim: 'beast_predator' },
  Reptile: { key: 'rig_reptile', anim: 'beast_predator' },
  Insect: { key: 'rig_insect', anim: 'winged_hover' },
  Plant: { key: 'rig_plant', anim: 'plant_bloom' },
  'Divine-Beast': { key: 'rig_divine', anim: 'divine_ascendant' },
};

const FIELD_ENVIRONMENT_EXACT: Record<string, FieldEnvironmentId> = {
  '63035430': 'skyscraper_city', // Skyscraper
  '47596607': 'hero_city_twilight', // Skyscraper 2 - Hero City
  '42015635': 'neo_space_cosmos', // Neo Space
  '00295517': 'ocean_umi', // A Legendary Ocean
  '22702055': 'ocean_umi', // Umi
  '82999629': 'ocean_umi', // Umiiruka
  '02084239': 'venom_swamp', // Wetlands
  '35956022': 'venom_swamp', // Acidic Downpour
  '54306223': 'venom_swamp', // Venom Swamp
  '75041269': 'clock_tower_gothic', // Clock Tower Prison
  '53527835': 'dark_city_noir', // Dark City
  '16625614': 'shadow_sanctum', // Dark Sanctuary
  ANIME_GX_014: 'shadow_sanctum', // Darkness
  '18161786': 'shadow_sanctum', // Mystic Plasma Zone
  '59197169': 'shadow_sanctum', // Yami
  '94585852': 'shadow_sanctum', // Pandemonium
  '34487429': 'rainbow_ruins', // Ancient City - Rainbow Ruins
  '36099620': 'sanctuary_sky', // Realm of Light
  '56433456': 'sanctuary_sky', // The Sanctuary in the Sky
  '81777047': 'sanctuary_sky', // Luminous Spark
  '81380218': 'sanctuary_sky', // Chorus of Sanctuary
  '37694547': 'geartown_clockwork', // Geartown
  '01801154': 'geartown_clockwork', // Centrifugal Field
  '47355498': 'necrovalley_desert', // Necrovalley
  '80921533': 'necrovalley_desert', // Mausoleum of the Emperor
  '33550694': 'fusion_gate_portal', // Fusion Gate
  '33900648': 'light_barrier_prism', // Clear World
  '69296555': 'light_barrier_prism', // Array of Revealing Light
  '73206827': 'light_barrier_prism', // Light Barrier
  '60946968': 'arcana_nexus', // Otherworld - The "A" Zone
  '19384334': 'molten_volcano', // Molten Destruction
  '87430998': 'forest_canopy', // Forest
  '86318356': 'forest_canopy', // Sogen
  '75782277': 'canyon_rock', // Harpies' Hunting Ground
  '45778932': 'canyon_rock', // Rising Air Current
  '50913601': 'canyon_rock', // Mountain
  '28120197': 'canyon_rock', // Canyon
  '56594520': 'canyon_rock', // Gaia Power
  '23424603': 'necrovalley_desert', // Wasteland
  '10080320': 'jurassic_wilds', // Jurassic World
  '48179391': 'orichalcos_seal', // The Seal of Orichalcos
  '90011152': 'ojama_country', // Ojama Country
  '43175858': 'toon_kingdom', // Toon Kingdom
  '52518793': 'colosseum_arena', // Colosseum - Cage of the Gladiator Beasts
  '11102908': 'shien_mist_castle', // Shien's Castle of Mist
};

export function resolveFieldEnvironmentId(card: TcgCard): FieldEnvironmentId {
  if (FIELD_ENVIRONMENT_EXACT[card.passcode]) {
    return FIELD_ENVIRONMENT_EXACT[card.passcode];
  }
  const blob = `${card.name} ${card.archetype ?? ''} ${card.text}`.toLowerCase();
  if (/city|tower|metropolis|street|highway/.test(blob)) return 'skyscraper_city';
  if (/space|galaxy|cosmos|alien|star|neo/.test(blob)) return 'neo_space_cosmos';
  if (/ocean|sea|water|aqua|umi|wave|flood/.test(blob)) return 'ocean_umi';
  if (/gear|machine|factory|clock|mech/.test(blob)) return 'geartown_clockwork';
  if (/lava|fire|pyro|molten|volcan|flame/.test(blob)) return 'molten_volcano';
  if (/swamp|venom|acid|toxic|wetland/.test(blob)) return 'venom_swamp';
  if (/forest|plant|woods|meadow|beast/.test(blob)) return 'forest_canopy';
  if (/desert|grave|pyramid|valley|ruin|sand/.test(blob)) return 'necrovalley_desert';
  if (/sky|sanctuary|light|fairy|heaven|angel/.test(blob)) return 'sanctuary_sky';
  if (/shadow|dark|fiend|night|underworld/.test(blob)) return 'shadow_sanctum';
  if (/dino|jurassic|prehistoric/.test(blob)) return 'jurassic_wilds';
  if (/fusion|dimension|gate|portal/.test(blob)) return 'fusion_gate_portal';
  return 'arcana_nexus';
}

export function deriveEquipAttachmentKind(card: TcgCard): EquipAttachmentKind {
  const blob = `${card.name} ${card.text}`.toLowerCase();
  if (/axe|hatchet|hammer/.test(blob)) return 'axe';
  if (/sword|blade|dagger|katana|fang|claw|knuckle/.test(blob)) return 'blade';
  if (/wing|feather|jet|booster/.test(blob)) return 'wings';
  if (/shield|aegis|barrier|guard/.test(blob)) return 'shield';
  if (/armor|mail|plate|helm/.test(blob)) return 'armor';
  if (/cyber|machine|cannon|gear|laser|unit/.test(blob)) return 'mech_upgrade';
  if (/mage|wand|rod|staff|orb|stone|pendant|gem/.test(blob)) return 'orb';
  if (/snatch|curse|despair|dark|parasite|burial|haunted/.test(blob)) return 'cursed_aura';
  return 'ribbon';
}

export function classifyCardEffectCategory(card: TcgCard): SolidVisionEffectCategory {
  if (card.spellTrapKind === 'Field') return 'field_transform';
  if (card.spellTrapKind === 'Equip') return 'buff_equip';
  if (card.spellTrapKind === 'Ritual') return 'ritual';
  if (card.effectId === 'polymerization' || card.effectId === 'power_bond' || card.effectId === 'miracle_fusion') {
    return 'fusion';
  }
  const txt = `${card.name} ${card.text}`.toLowerCase();
  if (/negate/.test(txt)) return 'negation';
  if (/fusion summon/.test(txt)) return 'fusion';
  if (/ritual summon/.test(txt)) return 'ritual';
  if (/banish|remove from play/.test(txt)) return 'banishment';
  if (/take control|switch control/.test(txt)) return 'control_shift';
  if (/return.*to the hand/.test(txt)) return 'bounce';
  if (/destroy/.test(txt)) return 'destruction';
  if (/inflict.*damage|burn/.test(txt)) return 'burn';
  if (/gain.*lp|recover/.test(txt)) return 'healing';
  if (/add 1 .*from your deck to your hand|search/.test(txt)) return 'search';
  if (/draw /.test(txt)) return 'draw';
  if (/special summon/.test(txt) && /graveyard|gy/.test(txt)) return 'recovery';
  if (/special summon/.test(txt)) return 'special_summon';
  if (/tribute/.test(txt)) return 'tribute';
  if (/gain.*atk|double.*atk|equip/.test(txt)) return 'buff_equip';
  return 'standard';
}

const verifiedInDuelPasscodes = new Set<string>();

export function markCardVisuallyVerifiedInDuel(passcode: string): void {
  if (!passcode || passcode === '__hidden__') return;
  verifiedInDuelPasscodes.add(passcode);
  const entry = SOLID_VISION_REGISTRY[passcode];
  if (entry) {
    entry.visualVerificationStatus = 'verified_browser_webgl';
    if (entry.hasAuthenticOfficialArtwork) {
      entry.visualCompletionStatus = 'VERIFIED';
    }
  }
}

export function getVerifiedInDuelPasscodes(): string[] {
  return Array.from(verifiedInDuelPasscodes);
}

export function buildSolidVisionProfile(card: TcgCard): SolidVisionCardProfile {
  const trapMon = isTrapMonsterCard(card);
  const effectCategory = classifyCardEffectCategory(card);
  const hasAuthenticOfficialArtwork = !OFFICIAL_ARTWORK_UNAVAILABLE_PASSCODES.has(card.passcode);
  const numericPasscode = Number(card.passcode);
  const artAssetRef =
    card.customArtUrl ??
    (Number.isFinite(numericPasscode) && numericPasscode > 0
      ? `card_art:/api/card-art/${numericPasscode}`
      : hasAuthenticOfficialArtwork
        ? `card_art:/api/card-art/by-name/${encodeURIComponent(card.name)}`
        : 'procedural_missing_official_art');

  const requiredAssets = [`procedural:${card.category}`, artAssetRef];

  const assetAvailabilityStatus: SolidVisionCardProfile['assetAvailabilityStatus'] =
    hasAuthenticOfficialArtwork ? 'procedural_plus_card_art' : 'procedural_missing_official_art';
  const baseCompletionStatus: VisualCompletionStatus = hasAuthenticOfficialArtwork
    ? verifiedInDuelPasscodes.has(card.passcode)
      ? 'VERIFIED'
      : 'COMPLETE'
    : 'NEEDS_ARTWORK';

  const destructionOrResolutionPresentation: SolidVisionDestructionPresentation =
    effectCategory === 'banishment'
      ? 'banish_vortex'
      : effectCategory === 'bounce'
        ? 'bounce_recall'
        : card.category === 'trap'
          ? 'trap_snap_dissolve'
          : card.category === 'spell'
            ? 'upward_dissolve'
            : 'polygon_shatter';

  if (card.category === 'monster') {
    const mtInfo = MONSTER_TYPE_RIG_MAP[card.monsterType ?? 'Warrior'] ?? MONSTER_TYPE_RIG_MAP.Warrior;
    const isBespoke = TIER1_PASSCODE_SET.has(card.passcode);
    const search = `${card.archetype ?? ''} ${card.name}`;
    const archMatch = SUPPORTED_TIER2_ARCHETYPE_FAMILIES.find((f) => f.test.test(search));

    // Tier 1 = Bespoke multi-part 3D models
    // Tier 2 = Card-customized archetype/type 3D rigs
    // Tier 3 = Card-specific 4-layer 2.5D holographic depth reconstruction
    let renderingTier: SolidVisionRenderingTier = 'tier3_2_5d_reconstruction';
    let coverageClass: SolidVisionCoverageClass = 'card_specific_2_5d';
    let activeVisualRepresentation: SolidVisionActiveVisualRepresentation = 'tier3_layered_holo_2_5d';
    let modelKey = `holo25d_${card.passcode}`;

    if (isBespoke) {
      renderingTier = 'tier1_3d_bespoke';
      coverageClass = 'fully_modeled_3d';
      activeVisualRepresentation = 'tier1_bespoke_3d';
      modelKey = `ace_${card.passcode}`;
    } else if (archMatch || card.frame === 'fusion' || card.frame === 'ritual' || (card.level ?? 1) >= 5) {
      renderingTier = 'tier2_3d_archetype_rig';
      coverageClass = 'archetype_3d_rig';
      activeVisualRepresentation = 'tier2_archetype_rig';
      modelKey = `${archMatch ? archMatch.key : mtInfo.key}:${card.passcode}`;
    }

    const summonOrActivationPresentation: SolidVisionSummonOrActivationPresentation =
      card.frame === 'fusion'
        ? 'fusion_vortex'
        : card.frame === 'ritual'
          ? 'ritual_summoning_circle'
          : (card.level ?? 1) >= 5
            ? 'tribute_ascension_beam'
            : 'normal_summon_beam';

    return {
      passcode: card.passcode,
      name: card.name,
      cardType: 'monster',
      frame: card.frame,
      monsterType: card.monsterType,
      attribute: card.divineAttribute ? 'DIVINE' : card.attribute,
      archetype: card.archetype,
      summonOrActivationPresentation,
      activeVisualRepresentation,
      animationProfile: card.divineAttribute ? 'divine_ascendant' : mtInfo.anim,
      effectCategory,
      destructionOrResolutionPresentation,
      isTrapMonster: false,
      hasAuthenticOfficialArtwork,
      requiredAssets,
      renderingTier,
      coverageClass,
      modelKey,
      assetAvailabilityStatus,
      visualVerificationStatus: verifiedInDuelPasscodes.has(card.passcode)
        ? 'verified_browser_webgl'
        : 'verified_registry_only',
      visualCompletionStatus: baseCompletionStatus,
    };
  }

  if (card.category === 'spell') {
    const kind = card.spellTrapKind ?? 'Normal';
    const isField = kind === 'Field';
    const isEquip = kind === 'Equip';
    const isContinuous = kind === 'Continuous';
    const isRitual = kind === 'Ritual';
    const isQuick = kind === 'Quick-Play';

    return {
      passcode: card.passcode,
      name: card.name,
      cardType: 'spell',
      frame: card.frame,
      spellTrapKind: kind,
      attribute: 'SPELL',
      archetype: card.archetype,
      summonOrActivationPresentation: isField
        ? 'field_arena_terraform'
        : isEquip
          ? 'equip_tether_bind'
          : isRitual
            ? 'ritual_summoning_circle'
            : isContinuous
              ? 'continuous_spell_beacon'
              : isQuick
                ? 'quick_play_flash'
                : 'spell_vertical_burst',
      activeVisualRepresentation: isField
        ? 'field_environment_projection'
        : isEquip
          ? 'equip_attachment_projection'
          : isContinuous
            ? 'continuous_spell_projection'
            : 'spell_vertical_card',
      animationProfile: isField ? 'field_dome' : 'spell_resolve',
      effectCategory,
      destructionOrResolutionPresentation,
      equipAttachmentKind: isEquip ? deriveEquipAttachmentKind(card) : undefined,
      fieldEnvironmentId: isField ? resolveFieldEnvironmentId(card) : undefined,
      isTrapMonster: false,
      hasAuthenticOfficialArtwork,
      requiredAssets,
      renderingTier: 'tier_spell_trap_3d',
      coverageClass: 'spell_trap_holo_3d',
      modelKey: isField
        ? `field_${resolveFieldEnvironmentId(card)}`
        : isEquip
          ? `equip_${deriveEquipAttachmentKind(card)}`
          : `spell_${kind.toLowerCase()}_${effectCategory}`,
      assetAvailabilityStatus,
      visualVerificationStatus: verifiedInDuelPasscodes.has(card.passcode)
        ? 'verified_browser_webgl'
        : 'verified_registry_only',
      visualCompletionStatus: baseCompletionStatus,
    };
  }

  // Traps (Normal, Continuous, Counter, plus Trap Monsters)
  const trapKind = card.spellTrapKind ?? 'Normal';
  const isContinuous = trapKind === 'Continuous';
  const isCounter = trapKind === 'Counter';
  const trapMonMeta = TRAP_MONSTER_PASSCODES[card.passcode];

  return {
    passcode: card.passcode,
    name: card.name,
    cardType: 'trap',
    frame: card.frame,
    spellTrapKind: trapKind,
    monsterType: trapMonMeta?.monsterType,
    attribute: trapMonMeta?.attribute ?? 'TRAP',
    archetype: card.archetype,
    summonOrActivationPresentation: trapMon
      ? 'trap_monster_morph'
      : isCounter
        ? 'counter_trap_intercept'
        : isContinuous
          ? 'continuous_trap_beacon'
          : 'trap_ambush_flip',
    activeVisualRepresentation: trapMon
      ? 'trap_monster_hybrid'
      : isContinuous
        ? 'continuous_trap_projection'
        : 'trap_vertical_card',
    animationProfile: trapMon
      ? (MONSTER_TYPE_RIG_MAP[trapMonMeta?.monsterType ?? 'Reptile']?.anim ?? 'beast_predator')
      : 'trap_snap',
    effectCategory: trapMon ? 'special_summon' : effectCategory,
    destructionOrResolutionPresentation: trapMon ? 'polygon_shatter' : 'trap_snap_dissolve',
    isTrapMonster: trapMon,
    hasAuthenticOfficialArtwork,
    requiredAssets,
    renderingTier: trapMon && TIER1_PASSCODE_SET.has(card.passcode) ? 'tier1_3d_bespoke' : 'tier_spell_trap_3d',
    coverageClass: trapMon && TIER1_PASSCODE_SET.has(card.passcode) ? 'fully_modeled_3d' : 'spell_trap_holo_3d',
    modelKey: trapMon ? `trap_monster_${card.passcode}` : `trap_${trapKind.toLowerCase()}_${effectCategory}`,
    assetAvailabilityStatus,
    visualVerificationStatus: verifiedInDuelPasscodes.has(card.passcode)
      ? 'verified_browser_webgl'
      : 'verified_registry_only',
    visualCompletionStatus: baseCompletionStatus,
  };
}

export const SOLID_VISION_REGISTRY_LIST: SolidVisionCardProfile[] = TCG_CARDS.map(buildSolidVisionProfile);

export const SOLID_VISION_REGISTRY: Record<string, SolidVisionCardProfile> = Object.fromEntries(
  SOLID_VISION_REGISTRY_LIST.map((entry) => [entry.passcode, entry])
);

export function getSolidVisionProfile(card: TcgCard): SolidVisionCardProfile {
  return SOLID_VISION_REGISTRY[card.passcode] ?? buildSolidVisionProfile(card);
}

export interface SolidVisionCoverageAuditReport {
  totalDatabaseCards: number;
  monsterCards: number;
  spellCards: number;
  trapCards: number;
  full3DMonsterModels: number;
  archetypeBasedMonsterRigs: number;
  cardSpecific25DMonsterPresentations: number;
  spellPresentations: number;
  trapPresentations: number;
  trapMonsterPresentations: number;
  fieldSpellEnvironmentProfiles: number;
  distinctFieldEnvironmentsUsed: number;
  equipAttachmentProfiles: number;
  basicFallbackCount: number;
  missingPresentations: number;
  missingPasscodes: string[];
  verifiedOfficialArtworkCards: number;
  missingOfficialArtworkCards: number;
  missingOfficialArtworkPasscodes: string[];
  visuallyVerifiedInDuelCount: number;
  statusBreakdown: Record<VisualCompletionStatus, number>;
  breakdownByTier: Record<SolidVisionRenderingTier, number>;
  breakdownByCoverageClass: Record<SolidVisionCoverageClass, number>;
}

export function runSolidVisionCoverageAudit(): SolidVisionCoverageAuditReport {
  const breakdownByTier: Record<SolidVisionRenderingTier, number> = {
    tier1_3d_bespoke: 0,
    tier2_3d_archetype_rig: 0,
    tier3_2_5d_reconstruction: 0,
    tier_spell_trap_3d: 0,
  };
  const breakdownByCoverageClass: Record<SolidVisionCoverageClass, number> = {
    fully_modeled_3d: 0,
    archetype_3d_rig: 0,
    card_specific_2_5d: 0,
    spell_trap_holo_3d: 0,
    basic_fallback: 0,
    missing_or_broken: 0,
  };
  const statusBreakdown: Record<VisualCompletionStatus, number> = {
    COMPLETE: 0,
    NEEDS_ARTWORK: 0,
    NEEDS_MODEL_REFINEMENT: 0,
    NEEDS_ANIMATION: 0,
    VERIFIED: 0,
  };

  let monsterCards = 0;
  let spellCards = 0;
  let trapCards = 0;
  let full3DMonsterModels = 0;
  let archetypeBasedMonsterRigs = 0;
  let cardSpecific25DMonsterPresentations = 0;
  let spellPresentations = 0;
  let trapPresentations = 0;
  let trapMonsterPresentations = 0;
  let fieldSpellEnvironmentProfiles = 0;
  let equipAttachmentProfiles = 0;
  let verifiedOfficialArtworkCards = 0;
  const missingOfficialArtworkPasscodes: string[] = [];
  const distinctFieldEnvs = new Set<FieldEnvironmentId>();
  const missingPasscodes: string[] = [];

  for (const card of TCG_CARDS) {
    const p = SOLID_VISION_REGISTRY[card.passcode];
    if (!p || !p.modelKey || !p.animationProfile || !p.summonOrActivationPresentation) {
      breakdownByCoverageClass.missing_or_broken += 1;
      statusBreakdown.NEEDS_MODEL_REFINEMENT += 1;
      missingPasscodes.push(card.passcode);
      continue;
    }

    breakdownByTier[p.renderingTier] += 1;
    breakdownByCoverageClass[p.coverageClass] += 1;
    statusBreakdown[p.visualCompletionStatus] += 1;

    if (p.hasAuthenticOfficialArtwork) {
      verifiedOfficialArtworkCards += 1;
    } else {
      missingOfficialArtworkPasscodes.push(`${card.passcode}:${card.name}`);
    }

    if (p.cardType === 'monster') {
      monsterCards += 1;
      if (p.coverageClass === 'fully_modeled_3d') full3DMonsterModels += 1;
      else if (p.coverageClass === 'archetype_3d_rig') archetypeBasedMonsterRigs += 1;
      else if (p.coverageClass === 'card_specific_2_5d') cardSpecific25DMonsterPresentations += 1;
    } else if (p.cardType === 'spell') {
      spellCards += 1;
      spellPresentations += 1;
      if (p.fieldEnvironmentId) {
        fieldSpellEnvironmentProfiles += 1;
        distinctFieldEnvs.add(p.fieldEnvironmentId);
      }
      if (p.equipAttachmentKind) equipAttachmentProfiles += 1;
    } else {
      trapCards += 1;
      trapPresentations += 1;
      if (p.isTrapMonster) trapMonsterPresentations += 1;
    }
  }

  return {
    totalDatabaseCards: TCG_CARDS.length,
    monsterCards,
    spellCards,
    trapCards,
    full3DMonsterModels,
    archetypeBasedMonsterRigs,
    cardSpecific25DMonsterPresentations,
    spellPresentations,
    trapPresentations,
    trapMonsterPresentations,
    fieldSpellEnvironmentProfiles,
    distinctFieldEnvironmentsUsed: distinctFieldEnvs.size,
    equipAttachmentProfiles,
    basicFallbackCount: breakdownByCoverageClass.basic_fallback,
    missingPresentations: missingPasscodes.length,
    missingPasscodes,
    verifiedOfficialArtworkCards,
    missingOfficialArtworkCards: missingOfficialArtworkPasscodes.length,
    missingOfficialArtworkPasscodes,
    visuallyVerifiedInDuelCount: statusBreakdown.VERIFIED,
    statusBreakdown,
    breakdownByTier,
    breakdownByCoverageClass,
  };
}
