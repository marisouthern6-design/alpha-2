/**
 * Declarative Card-Script Runtime & Deterministic Continuous Modifier Stack
 * Inspired by YGO: Reborn!'s decoupled engine architecture:
 * - Static printed card data stays in tcgCards.ts
 * - Gameplay effects, Spell Speeds (1/2/3), activation costs, targeting,
 *   resolution, timing class ('when_optional' vs 'if_optional' vs 'mandatory'),
 *   and continuous board modifiers live cleanly here without polluting the turn loop.
 */

import type { TcgCard } from '../data/tcgCards';

export type SpellSpeed = 1 | 2 | 3;

export type ScriptTimingClass =
  | 'ignition'
  | 'quick'
  | 'trigger_mandatory'
  | 'trigger_when_optional'
  | 'trigger_if_optional'
  | 'continuous'
  | 'counter';

export interface ContinuousModifierEntry {
  sourceUid: string;
  sourcePasscode: string;
  targetUid?: string;
  atkDelta?: number;
  defDelta?: number;
  atkMultiplier?: number; // e.g., 2 for double original, 0.5 for halve original
  negatesTrapsOnField?: boolean;
  negatesMonsterEffectsOnField?: boolean;
  blocksAttackOverLevel?: number;
  label: string;
}

export interface CardScriptMeta {
  passcode: string;
  name: string;
  spellSpeed: SpellSpeed;
  timing: ScriptTimingClass;
  hasActivationCost?: boolean;
  costDescription?: string;
  targetsOnActivation?: boolean;
  banlist?: 'Unlimited' | 'Limited' | 'Semi-Limited' | 'Forbidden';
  summary: string;
}

export const EXODIA_PASSCODES = [
  '33396948', // Exodia the Forbidden One
  '70903634', // Right Arm of the Forbidden One
  '07902349', // Left Arm of the Forbidden One
  '44519536', // Right Leg of the Forbidden One
  '08124921', // Left Leg of the Forbidden One
] as const;

/**
 * Curated Retro/Goat + GX Banlist Registry (can be enforced in Competitive/Repository checks
 * or relaxed in Casual/Story rooms).
 */
export const RETRO_BANLIST_OVERRIDES: Record<string, 'Forbidden' | 'Limited' | 'Semi-Limited'> = {
  // Forbidden on Retro Competitive Banlist (never in Starter Decks)
  '82301904': 'Forbidden', // Chaos Emperor Dragon - Envoy of the End
  '69015963': 'Forbidden', // Cyber-Stein
  '34206604': 'Forbidden', // Magical Scientist
  '78706415': 'Forbidden', // Fiber Jar
  '03078576': 'Forbidden', // Yata-Garasu
  '74191942': 'Forbidden', // Painful Choice
  '44763025': 'Forbidden', // Delinquent Duo
  '17375316': 'Forbidden', // Confiscation
  '42829885': 'Forbidden', // The Forceful Sentry
  '61740673': 'Forbidden', // Imperial Order
  '44910027': 'Forbidden', // Victory Dragon
  '57728570': 'Forbidden', // Crush Card Virus
  '28566710': 'Forbidden', // Last Turn
  '03280747': 'Forbidden', // Sixth Sense
  '17484499': 'Forbidden', // Exchange of the Spirit
  '21593977': 'Forbidden', // Makyura the Destructor
  '29762407': 'Forbidden', // Temple of the Kings
  '35316708': 'Forbidden', // Time Seal
  '63519819': 'Forbidden', // Thousand-Eyes Restrict
  '41482598': 'Forbidden', // Mirage of Nightmare
  // Limited (1 copy max in Competitive Retro format)
  '55144522': 'Limited', // Pot of Greed
  '79571449': 'Limited', // Graceful Charity
  '83764718': 'Limited', // Monster Reborn
  '04031928': 'Limited', // Change of Heart
  '53129443': 'Limited', // Dark Hole
  '12580477': 'Limited', // Raigeki
  '19613556': 'Limited', // Heavy Storm
  '45986603': 'Limited', // Snatch Steal
  '70828912': 'Limited', // Premature Burial
  '44095762': 'Limited', // Mirror Force
  '53582587': 'Limited', // Torrential Tribute
  '83555666': 'Limited', // Ring of Destruction
  '41420027': 'Limited', // Solemn Judgment
  '72892473': 'Limited', // Card Destruction
  '33396948': 'Limited', // Exodia the Forbidden One
  '70903634': 'Limited', // Right Arm
  '07902349': 'Limited', // Left Arm
  '44519536': 'Limited', // Right Leg
  '08124921': 'Limited', // Left Leg
  '05318639': 'Limited', // Mystical Space Typhoon
  '72302403': 'Limited', // Swords of Revealing Light
  '26202165': 'Limited', // Sangan
  '46411259': 'Limited', // Metamorphosis
  '73915051': 'Limited', // Scapegoat
  '77585513': 'Limited', // Jinzo
  // Semi-Limited (2 copies max in Competitive Retro format)
  '32807846': 'Semi-Limited', // Reinforcement of the Army
  '71044499': 'Semi-Limited', // Nobleman of Crossout
  '14087893': 'Semi-Limited', // Book of Moon
};

export const SCRIPTED_CARD_METADATA: Record<string, CardScriptMeta> = {
  // ── Exodia Alternate Win Condition ──
  '33396948': { passcode: '33396948', name: 'Exodia the Forbidden One', spellSpeed: 1, timing: 'continuous', banlist: 'Limited', summary: 'Hold all 5 Forbidden One pieces simultaneously to win the duel immediately.' },
  '70903634': { passcode: '70903634', name: 'Right Arm of the Forbidden One', spellSpeed: 1, timing: 'continuous', banlist: 'Limited', summary: 'Exodia piece 2/5.' },
  '07902349': { passcode: '07902349', name: 'Left Arm of the Forbidden One', spellSpeed: 1, timing: 'continuous', banlist: 'Limited', summary: 'Exodia piece 3/5.' },
  '44519536': { passcode: '44519536', name: 'Right Leg of the Forbidden One', spellSpeed: 1, timing: 'continuous', banlist: 'Limited', summary: 'Exodia piece 4/5.' },
  '08124921': { passcode: '08124921', name: 'Left Leg of the Forbidden One', spellSpeed: 1, timing: 'continuous', banlist: 'Limited', summary: 'Exodia piece 5/5.' },

  // ── Spell Speed 3 Counter Traps ──
  '41420027': {
    passcode: '41420027',
    name: 'Solemn Judgment',
    spellSpeed: 3,
    timing: 'counter',
    hasActivationCost: true,
    costDescription: 'Pay half your LP',
    banlist: 'Limited',
    summary: 'Pay half your LP; negate the activation of a Spell/Trap Card or Monster Summon, and destroy it.',
  },
  '77414722': {
    passcode: '77414722',
    name: 'Magic Jammer',
    spellSpeed: 3,
    timing: 'counter',
    hasActivationCost: true,
    costDescription: 'Discard 1 card',
    summary: 'Discard 1 card; negate the activation of a Spell Card and destroy it.',
  },
  '03819470': {
    passcode: '03819470',
    name: 'Seven Tools of the Bandit',
    spellSpeed: 3,
    timing: 'counter',
    hasActivationCost: true,
    costDescription: 'Pay 1000 LP',
    summary: 'Pay 1000 LP; negate the activation of a Trap Card and destroy it.',
  },
  '14315573': {
    passcode: '14315573',
    name: 'Negate Attack',
    spellSpeed: 3,
    timing: 'counter',
    summary: 'Negate the attack of an opponent monster and immediately end their Battle Phase.',
  },

  // ── Spell Speed 2 Quick-Play Spells & Traps ──
  '05318639': { passcode: '05318639', name: 'Mystical Space Typhoon', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Destroy 1 Spell/Trap on the field.' },
  '98045062': { passcode: '98045062', name: 'Enemy Controller', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Change opponent monster position OR Tribute 1 monster to take control until End Phase.' },
  '14087893': { passcode: '14087893', name: 'Book of Moon', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Flip 1 face-up monster into face-down Defense Position.' },
  '70046172': { passcode: '70046172', name: 'Rush Recklessly', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Target 1 face-up monster; it gains 700 ATK until the End Phase.' },
  '55713623': { passcode: '55713623', name: 'Shrink', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Halve the original ATK of 1 face-up monster until the End Phase.' },
  '73915051': { passcode: '73915051', name: 'Scapegoat', spellSpeed: 2, timing: 'quick', summary: 'Special Summon 4 Sheep Tokens (0 ATK/DEF) in Defense Position.' },
  '44095762': { passcode: '44095762', name: 'Mirror Force', spellSpeed: 2, timing: 'trigger_when_optional', summary: 'When opponent declares an attack: Destroy all Attack Position monsters they control.' },
  '56120475': { passcode: '56120475', name: 'Sakuretsu Armor', spellSpeed: 2, timing: 'trigger_when_optional', targetsOnActivation: true, summary: 'When opponent declares an attack: Destroy the attacking monster.' },
  '62279055': { passcode: '62279055', name: 'Magic Cylinder', spellSpeed: 2, timing: 'trigger_when_optional', targetsOnActivation: true, summary: 'Negate attack and inflict damage equal to attacker ATK.' },
  '04206964': { passcode: '04206964', name: 'Trap Hole', spellSpeed: 2, timing: 'trigger_when_optional', targetsOnActivation: true, summary: 'When opponent Normal/Flip Summons a 1000+ ATK monster: Destroy it.' },
  '29401950': { passcode: '29401950', name: 'Bottomless Trap Hole', spellSpeed: 2, timing: 'trigger_when_optional', targetsOnActivation: true, summary: 'When opponent Summons a 1500+ ATK monster: Destroy and banish it.' },
  '53582587': { passcode: '53582587', name: 'Torrential Tribute', spellSpeed: 2, timing: 'trigger_when_optional', summary: 'When a monster is Summoned: Destroy all monsters on the field.' },
  '83555666': { passcode: '83555666', name: 'Ring of Destruction', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Destroy 1 face-up monster and inflict its ATK as damage to both players.' },
  '94192409': { passcode: '94192409', name: 'Compulsory Evacuation Device', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Return 1 monster on the field to its owner hand.' },
  '60082869': { passcode: '60082869', name: 'Dust Tornado', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Destroy 1 Spell/Trap your opponent controls.' },
  '36361633': { passcode: '36361633', name: 'Threatening Roar', spellSpeed: 2, timing: 'quick', summary: 'Opponent cannot declare an attack this turn.' },
  '12607053': { passcode: '12607053', name: 'Waboku', spellSpeed: 2, timing: 'quick', summary: 'Take no battle damage and your monsters cannot be destroyed by battle this turn.' },
  '97077563': { passcode: '97077563', name: 'Call of the Haunted', spellSpeed: 2, timing: 'quick', targetsOnActivation: true, summary: 'Special Summon 1 properly-summoned monster from your GY in ATK.' },
  '83968380': { passcode: '83968380', name: 'Jar of Greed', spellSpeed: 2, timing: 'quick', summary: 'Draw 1 card.' },
  '22020907': { passcode: '22020907', name: 'Hero Signal', spellSpeed: 2, timing: 'trigger_when_optional', summary: 'When your monster is destroyed by battle: Special Summon 1 Level 4 or lower Elemental HERO.' },

  // ── Spell Speed 1 Normal / Equip / Field / Ritual Spells ──
  '55144522': { passcode: '55144522', name: 'Pot of Greed', spellSpeed: 1, timing: 'ignition', summary: 'Draw 2 cards.' },
  '79571449': { passcode: '79571449', name: 'Graceful Charity', spellSpeed: 1, timing: 'ignition', summary: 'Draw 3 cards, then discard 2 cards.' },
  '70368879': { passcode: '70368879', name: 'Upstart Goblin', spellSpeed: 1, timing: 'ignition', summary: 'Draw 1 card, then opponent gains 1000 LP.' },
  '83764718': { passcode: '83764718', name: 'Monster Reborn', spellSpeed: 1, timing: 'ignition', targetsOnActivation: true, summary: 'Special Summon 1 properly-summoned monster from either GY.' },
  '70828912': { passcode: '70828912', name: 'Premature Burial', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Pay 800 LP', targetsOnActivation: true, summary: 'Pay 800 LP; Special Summon 1 properly-summoned monster from your GY equipped with this card.' },
  '53129443': { passcode: '53129443', name: 'Dark Hole', spellSpeed: 1, timing: 'ignition', summary: 'Destroy all monsters on the field.' },
  '12580477': { passcode: '12580477', name: 'Raigeki', spellSpeed: 1, timing: 'ignition', summary: 'Destroy all monsters your opponent controls.' },
  '19613556': { passcode: '19613556', name: 'Heavy Storm', spellSpeed: 1, timing: 'ignition', summary: 'Destroy all Spell and Trap Cards on the field.' },
  '42703248': { passcode: '42703248', name: 'Giant Trunade', spellSpeed: 1, timing: 'ignition', summary: 'Return all Spell and Trap Cards on the field to the hand.' },
  '69162969': { passcode: '69162969', name: 'Lightning Vortex', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Discard 1 card', summary: 'Discard 1 card; destroy all face-up monsters your opponent controls.' },
  '66788016': { passcode: '66788016', name: 'Fissure', spellSpeed: 1, timing: 'ignition', summary: 'Destroy the 1 face-up monster your opponent controls with the lowest ATK.' },
  '97169186': { passcode: '97169186', name: 'Smashing Ground', spellSpeed: 1, timing: 'ignition', summary: 'Destroy the 1 face-up monster your opponent controls with the highest DEF.' },
  '71044499': { passcode: '71044499', name: 'Nobleman of Crossout', spellSpeed: 1, timing: 'ignition', targetsOnActivation: true, summary: 'Target 1 face-down Defense Position monster; destroy and banish it.' },
  '04031928': { passcode: '04031928', name: 'Change of Heart', spellSpeed: 1, timing: 'ignition', targetsOnActivation: true, summary: 'Take control of 1 opponent monster until the End Phase.' },
  '87910978': { passcode: '87910978', name: 'Brain Control', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Pay 800 LP', targetsOnActivation: true, summary: 'Pay 800 LP; take control of 1 face-up opponent monster until the End Phase.' },
  '45986603': { passcode: '45986603', name: 'Snatch Steal', spellSpeed: 1, timing: 'continuous', targetsOnActivation: true, summary: 'Equip to an opponent monster and take control of it.' },
  '81439173': { passcode: '81439173', name: 'Foolish Burial', spellSpeed: 1, timing: 'ignition', summary: 'Send 1 monster from your Main Deck to the GY.' },
  '46411259': { passcode: '46411259', name: 'Metamorphosis', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Tribute 1 monster', summary: 'Tribute 1 monster; Special Summon 1 Fusion Monster of the same Level (not properly Fusion Summoned).' },
  '24094653': { passcode: '24094653', name: 'Polymerization', spellSpeed: 1, timing: 'ignition', summary: 'Fusion Summon 1 Fusion Monster using materials from hand or field.' },
  '37630732': { passcode: '37630732', name: 'Power Bond', spellSpeed: 1, timing: 'ignition', summary: 'Fusion Summon 1 Machine Fusion with doubled ATK; take recoil equal to base ATK at End Phase.' },
  '45906428': { passcode: '45906428', name: 'Miracle Fusion', spellSpeed: 1, timing: 'ignition', summary: 'Banish Elemental HERO materials from field/GY to Fusion Summon.' },
  '39996157': { passcode: '39996157', name: 'Machine Angel Ritual', spellSpeed: 1, timing: 'ignition', summary: 'Ritual Summon 1 Cyber Angel Ritual Monster by Tributing monsters whose total Levels >= its Level.' },
  '41426869': { passcode: '41426869', name: 'Black Illusion Ritual', spellSpeed: 1, timing: 'ignition', summary: 'Ritual Summon Relinquished from your hand.' },
  '40619825': { passcode: '40619825', name: 'Axe of Despair', spellSpeed: 1, timing: 'continuous', targetsOnActivation: true, summary: 'Equipped monster gains 1000 ATK.' },
  '56747793': { passcode: '56747793', name: 'United We Stand', spellSpeed: 1, timing: 'continuous', targetsOnActivation: true, summary: 'Equipped monster gains 800 ATK/DEF for each face-up monster you control.' },
  '83746708': { passcode: '83746708', name: 'Mage Power', spellSpeed: 1, timing: 'continuous', targetsOnActivation: true, summary: 'Equipped monster gains 500 ATK/DEF for each Spell/Trap you control.' },
  '22046459': { passcode: '22046459', name: 'Megamorph', spellSpeed: 1, timing: 'continuous', targetsOnActivation: true, summary: 'While your LP is lower than opponent LP, double original ATK; while higher, halve original ATK.' },
  '32807846': { passcode: '32807846', name: 'Reinforcement of the Army', spellSpeed: 1, timing: 'ignition', summary: 'Add 1 Level 4 or lower Warrior monster from your Deck to your hand.' },
  '00213326': { passcode: '00213326', name: 'E - Emergency Call', spellSpeed: 1, timing: 'ignition', summary: 'Add 1 Elemental HERO monster from your Deck to your hand.' },
  '73628505': { passcode: '73628505', name: 'Terraforming', spellSpeed: 1, timing: 'ignition', summary: 'Add 1 Field Spell from your Deck to your hand.' },
  '72302403': { passcode: '72302403', name: 'Swords of Revealing Light', spellSpeed: 1, timing: 'continuous', summary: 'Flip all opponent face-down monsters face-up; opponent cannot attack for 3 of their turns.' },
  '63035430': { passcode: '63035430', name: 'Skyscraper', spellSpeed: 1, timing: 'continuous', summary: 'Elemental HERO attacking a higher-ATK monster gains +1000 ATK during Damage Calculation.' },
  '47596607': { passcode: '47596607', name: 'Skyscraper 2 - Hero City', spellSpeed: 1, timing: 'ignition', summary: 'Once per turn: Special Summon 1 battle-destroyed Elemental HERO from your GY.' },
  '00295517': { passcode: '00295517', name: 'A Legendary Ocean', spellSpeed: 1, timing: 'continuous', summary: 'Reduce Level of all WATER monsters by 1; WATER monsters gain 200 ATK/DEF.' },

  // ── Continuous Negation & Lock Cards ──
  '77585513': { passcode: '77585513', name: 'Jinzo', spellSpeed: 1, timing: 'continuous', summary: 'Trap Cards and their effects on the field cannot be activated, and Trap effects on the field are negated.' },
  '51452091': { passcode: '51452091', name: 'Royal Decree', spellSpeed: 2, timing: 'continuous', summary: 'Negate all other Trap effects on the field.' },
  '82732705': { passcode: '82732705', name: 'Skill Drain', spellSpeed: 2, timing: 'continuous', hasActivationCost: true, costDescription: 'Pay 1000 LP', summary: 'Pay 1000 LP; negate the effects of all face-up monsters while they are face-up on the field.' },
  '85742772': { passcode: '85742772', name: 'Gravity Bind', spellSpeed: 2, timing: 'continuous', summary: 'Level 4 or higher monsters cannot attack.' },
  '69015963': { passcode: '69015963', name: 'Cyber-Stein', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Pay 5000 LP', summary: 'Pay 5000 LP; Special Summon 1 Fusion Monster from your Extra Deck (not properly Fusion Summoned).' },

  // ── GX & Classic Effect Monsters ──
  '76986005': { passcode: '76986005', name: 'Cyber Kirin', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Tribute this card', summary: 'Tribute this card; any effect damage you take this turn becomes 0.' },
  '03370104': { passcode: '03370104', name: 'Cyber Phoenix', spellSpeed: 1, timing: 'continuous', summary: 'While in ATK: Negate Spell/Trap effects that target 1 Machine monster you control. When destroyed by battle: Draw 1 card.' },
  '00980973': { passcode: '00980973', name: 'Armed Dragon LV3', spellSpeed: 1, timing: 'trigger_when_optional', summary: 'During your Standby Phase: Send this face-up card to the GY; Special Summon 1 "Armed Dragon LV5" from hand or Deck.' },
  '46384672': { passcode: '46384672', name: 'Armed Dragon LV5', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Send 1 monster from hand to GY', targetsOnActivation: true, summary: 'Send 1 monster from hand to GY to destroy 1 opponent monster with ATK <= that monster; levels up into LV7 after destroying a monster by battle.' },
  '73879377': { passcode: '73879377', name: 'Armed Dragon LV7', spellSpeed: 1, timing: 'ignition', hasActivationCost: true, costDescription: 'Send 1 monster from hand to GY', summary: 'Send 1 monster from hand to GY; destroy all face-up opponent monsters with ATK <= that monster.' },
  '22587018': { passcode: '22587018', name: 'Hydrogeddon', spellSpeed: 1, timing: 'trigger_when_optional', summary: 'When this card destroys an opponent monster by battle: Special Summon 1 "Hydrogeddon" from your Deck.' },
  '85066822': { passcode: '85066822', name: 'Water Dragon', spellSpeed: 1, timing: 'continuous', summary: 'While face-up on the field, the ATK of all FIRE and Pyro monsters becomes 0.' },
  '10509340': { passcode: '10509340', name: 'Ancient Gear Beast', spellSpeed: 1, timing: 'continuous', summary: 'Negate the effects of monsters destroyed by battle with this card.' },
  '83104731': { passcode: '83104731', name: 'Ancient Gear Golem', spellSpeed: 1, timing: 'continuous', summary: 'Piercing damage; opponent cannot activate Spell/Trap Cards when this card attacks.' },
  '56094445': { passcode: '56094445', name: 'Ancient Gear Soldier', spellSpeed: 1, timing: 'continuous', summary: 'Opponent cannot activate Spell/Trap Cards when this card attacks.' },
  '10248389': { passcode: '10248389', name: 'Cyber Blader', spellSpeed: 1, timing: 'continuous', summary: '1 opp: cannot be destroyed by battle; 2 opp: double ATK; 3 opp: negate opponent Spell/Trap/Monster effects.' },
  '64631466': { passcode: '64631466', name: 'Relinquished', spellSpeed: 1, timing: 'ignition', targetsOnActivation: true, summary: 'Absorb 1 opponent monster; gains its ATK/DEF, uses it as battle destruction shield, and reflects battle damage.' },
  '35809262': { passcode: '35809262', name: 'Elemental HERO Flame Wingman', spellSpeed: 1, timing: 'trigger_mandatory', summary: 'Inflict effect damage equal to the destroyed monster original ATK.' },
  '25366484': { passcode: '25366484', name: 'Elemental HERO Shining Flare Wingman', spellSpeed: 1, timing: 'trigger_mandatory', summary: '+300 ATK per Elemental HERO in GY; burn equal to destroyed monster original ATK.' },
  '77235086': { passcode: '77235086', name: 'Cyber Angel Benten', spellSpeed: 1, timing: 'trigger_mandatory', summary: 'Inflict effect damage equal to the destroyed monster original DEF.' },
  '59934749': { passcode: '59934749', name: 'Cyber Angel Dakini', spellSpeed: 1, timing: 'continuous', summary: 'Inflicts piercing battle damage.' },
  '40044918': { passcode: '40044918', name: 'Elemental HERO Stratos', spellSpeed: 1, timing: 'trigger_when_optional', summary: 'On Summon: Search 1 HERO monster from Deck OR destroy S/T up to other HERO monsters.' },
  '54652250': { passcode: '54652250', name: 'Man-Eater Bug', spellSpeed: 1, timing: 'trigger_mandatory', targetsOnActivation: true, summary: 'FLIP: Destroy 1 monster on the field.' },
  '07898693': { passcode: '07898693', name: 'Hane-Hane', spellSpeed: 1, timing: 'trigger_mandatory', targetsOnActivation: true, summary: 'FLIP: Return 1 monster on the field to its owner hand.' },
  '71413901': { passcode: '71413901', name: 'Breaker the Magical Warrior', spellSpeed: 1, timing: 'ignition', targetsOnActivation: true, summary: 'Gains 1 Spell Counter (+300 ATK) on Normal Summon; remove 1 counter to destroy 1 S/T.' },
  '26202165': { passcode: '26202165', name: 'Sangan', spellSpeed: 1, timing: 'trigger_mandatory', banlist: 'Limited', summary: 'When sent from field to GY: Add 1 monster with 1500 or less ATK from Deck to hand.' },
  '57116033': { passcode: '57116033', name: 'Winged Kuriboh', spellSpeed: 1, timing: 'trigger_mandatory', summary: 'When destroyed and sent to GY: Reduce all battle damage you take this turn to 0.' },
};

export function getCardSpellSpeed(card: TcgCard): SpellSpeed {
  const meta = SCRIPTED_CARD_METADATA[card.passcode];
  if (meta) return meta.spellSpeed;
  if (card.category === 'trap') {
    return card.spellTrapKind === 'Counter' ? 3 : 2;
  }
  if (card.category === 'spell' && card.spellTrapKind === 'Quick-Play') {
    return 2;
  }
  return 1;
}

export function isScriptedCard(passcode: string): boolean {
  return Boolean(SCRIPTED_CARD_METADATA[passcode]);
}

export function isExodiaPasscode(passcode: string): boolean {
  return (EXODIA_PASSCODES as readonly string[]).includes(passcode);
}
