/**
 * Shared Authentic Yu-Gi-Oh! Turn-Based Duel Engine
 * Implemented from verified official TCG card text and rulings:
 * - Phases: DP -> SP -> MP1 -> BP -> MP2 -> EP
 * - Normal Summon / Set (1 per turn), Tribute Summon (Lv5-6 = 1, Lv7+ = 2)
 * - Special Summon (Cyber Dragon, Bubbleman, Monster Reborn, Call of the Haunted, O - Oversoul, Hero Signal, Skyscraper 2)
 * - Fusion Summon from Extra Deck (Polymerization, Power Bond, Miracle Fusion)
 * - Battle Position Changes & Flip Summon (Man-Eater Bug)
 * - Field Spells:
 *   * Skyscraper: If an "Elemental HERO" monster attacks a monster with higher ATK (even in DEF!), +1000 ATK during damage calc only.
 *   * Skyscraper 2 - Hero City: Once per turn during MP, target 1 battle-destroyed "Elemental HERO" in GY; Special Summon it.
 *   * A Legendary Ocean: WATER -1 Level in hand/field, +200 ATK/DEF on field.
 * - Mandatory & Optional Player Choice Resolution (PendingDuelChoice):
 *   * Never guesses/randomizes when a card requires player selection from Deck, Hand, GY, or Field!
 * - Opponent AI uses strategic evaluation (Fusion completion, lethal/counter picks, threat removal).
 */

import { type DeckDefinition, getCard, type TcgCard } from '../data/tcgCards';
import {
  type ContinuousModifierEntry,
  EXODIA_PASSCODES,
  getCardSpellSpeed,
  type SpellSpeed,
} from './cardScriptRuntime';
import { resolveFieldEnvironmentId, TRAP_MONSTER_PASSCODES } from './solidVisionRegistry';

export type DuelPhase = 'DP' | 'SP' | 'MP1' | 'BP' | 'MP2' | 'EP';
export type DuelSide = 'player' | 'opponent';
export type BattleStep = 'START' | 'BATTLE' | 'DAMAGE_CALC' | 'DAMAGE_AFTER' | 'END';
export type PriorityMode = 'auto' | 'on' | 'off';

export interface FieldMonster {
  uid: string;
  passcode: string;
  position: 'ATK' | 'DEF';
  faceDown: boolean;
  owner?: DuelSide;
  controller?: DuelSide;
  properlySummoned?: boolean;
  atkBonus: number;
  defBonus: number;
  attacksMade: number;
  summonedThisTurn: boolean;
  positionChangedThisTurn: boolean;
  spellCounters?: number;
  counters?: Record<string, number>;
  piercingThisTurn?: boolean;
  tempAtkBonusThisTurn?: number;
  atkHalvedThisTurn?: boolean;
  powerBondRecoil?: number;
  controlledTempUntilEp?: boolean;
  relinquishedUsedThisTurn?: boolean;
  effectsNegated?: boolean;
  destroyedMonsterByBattleThisTurn?: boolean;
  equippedStats?: { atk: number; def: number; name: string; passcode?: string; ownerSide?: DuelSide };
  equipLinks?: string[];
  isToken?: boolean;
}

export interface FieldSpellTrap {
  uid: string;
  passcode: string;
  faceDown: boolean;
  setThisTurn: boolean;
  owner?: DuelSide;
  controller?: DuelSide;
  equippedToUid?: string;
  linkedMonsterUid?: string;
  turnsRemaining?: number; // For Swords of Revealing Light
}

export interface GyRecord {
  uid: string;
  passcode: string;
  destroyedByBattle?: boolean;
  properlySummoned?: boolean;
}

export interface ChainLink {
  id: string;
  linkNumber: number;
  side: DuelSide;
  passcode: string;
  cardName: string;
  spellSpeed: SpellSpeed;
  sourceZone: 'hand' | 'spellTrap' | 'monster' | 'gy' | 'field';
  sourceSlot?: number;
  targetId?: string;
  costPaidDesc?: string;
  negated?: boolean;
  extraPayload?: Record<string, unknown>;
}

export interface ResponseWindowState {
  id: string;
  responderSide: DuelSide;
  triggerEvent: 'chain_link' | 'attack_declared' | 'monster_summoned' | 'phase_end';
  minSpellSpeed: SpellSpeed;
  prompt: string;
  candidates: Array<{
    id: string;
    passcode: string;
    name: string;
    spellSpeed: SpellSpeed;
    costDesc?: string;
  }>;
  attackerSide?: DuelSide;
  attackerSlot?: number;
  targetSlot?: number | 'direct';
  summonedSide?: DuelSide;
  summonedSlot?: number;
  wasNormalOrFlip?: boolean;
  resumeOpponentTurn?: boolean;
  resumeOpponentStage?: 'main' | 'battle' | 'turn_main';
}

export interface TriggerQueueEntry {
  id: string;
  side: DuelSide;
  passcode: string;
  timing: 'mandatory' | 'if_optional' | 'when_optional';
  triggeredAtChainHeight: number;
  label: string;
  targetId?: string;
}

export interface DuelActionEvent {
  seq: number;
  turn: number;
  phase: DuelPhase;
  actor: DuelSide | 'system';
  kind: string;
  summary: string;
  payload?: Record<string, unknown>;
}

export type CoinSide = 'HEADS' | 'TAILS';

export interface TurnOrderSelection {
  method: 'coin' | 'rps';
  winner: DuelSide;
  resolved: boolean;
  chosenFirst?: DuelSide;
  playerChoice?: CoinSide;
  opponentChoice?: CoinSide;
  coinResult?: CoinSide;
  tossLocked?: boolean;
}

export interface DuelistState {
  name: string;
  lp: number;
  maxLp: number;
  deck: string[];
  extraDeck: string[];
  hand: { uid: string; passcode: string }[];
  monsters: (FieldMonster | null)[]; // 5 zones
  spellTraps: (FieldSpellTrap | null)[]; // 5 zones
  fieldSpell: string | null;
  graveyard: string[];
  gyMeta: GyRecord[];
  banished: string[];
  normalSummonedThisTurn: boolean;
  noBattleDamageThisTurn: boolean;
  noBattleDestroyThisTurn: boolean;
  attacksBlockedThisTurn?: boolean;
  noEffectDamageThisTurn?: boolean;
  swordsTurnsLeft: number; // kept in sync with Swords on field
  heroCityUsedThisTurn: boolean;
  restrictedNamesThisTurn: string[]; // Sangan restriction
  usedMonsterEffectsThisTurn?: Record<string, boolean>;
  reviveUsed?: boolean;
  priorityMode?: PriorityMode;
  extraMonsterZones?: (FieldMonster | null)[];
  pendulumZones?: [FieldSpellTrap | null, FieldSpellTrap | null];
}

export interface TagPartnerConfig {
  enabled: boolean;
  sharedLpPool?: number; // 16000 shared LP
  partnerNames: [string, string];
  activePartnerIdx?: 0 | 1;
  partnerDeck: DeckDefinition;
}

export interface DuelModifiers {
  startingLp?: number; // 8000 (Standard), 4000 (Speed), or 16000 (Tag Shared LP)
  playerBonusCards?: number;
  playerAtkBonus?: number;
  playerBonusLp?: number;
  playerReviveOnce?: boolean;
  aiDifficulty?: 'rookie' | 'academy' | 'rival' | 'boss';
  pvpHumanOpponent?: boolean;
  shadowHazardLpPerTurn?: number;
  shadowHazardLabel?: string;
  tagDuel?: TagPartnerConfig;
  enableTurnOrderChoice?: boolean;
  turnOrderMethod?: 'coin' | 'rps';
  skipOpeningCoinToss?: boolean;
  turnTimerSec?: number;
}

export interface DuelEventFlash {
  id: number;
  kind: 'summon' | 'fusion' | 'attack' | 'damage_player' | 'damage_opp' | 'trap' | 'spell';
  text: string;
  amount?: number;
}

export interface SelectionOption {
  id: string;
  passcode: string;
  sourceLabel: string;
  zoneMeta?: string;
}

export type PendingChoiceKind =
  | 'deck_search'
  | 'hero_signal'
  | 'hero_city'
  | 'stratos_mode'
  | 'gy_revive'
  | 'hand_discard'
  | 'field_target'
  | 'miracle_fusion'
  | 'replay_target'
  | 'turn_order';

export interface PendingDuelChoice {
  id: string;
  side: DuelSide;
  kind: PendingChoiceKind;
  sourcePasscode: string;
  title: string;
  prompt: string;
  minSelect: number;
  maxSelect: number;
  optional: boolean;
  searchable: boolean;
  options: SelectionOption[];
  context?: {
    handIndex?: number;
    fieldSlot?: number;
    spellSlot?: number;
    spellPasscode?: string;
    effectTag?: string;
    remainingPicks?: number;
    resumeOpponentTurn?: boolean;
    resumeOpponentStage?: 'main' | 'battle' | 'turn_main';
    finishEndPhaseAfter?: boolean;
    postBattleSlot?: number;
    attackerSlot?: number;
  };
}

export interface TagDuelRuntimeState {
  enabled: boolean;
  sharedLpPool: number;
  partnerNames: [string, string];
  activePartnerIdx: 0 | 1;
  partnerDecks: [string[], string[]];
  partnerExtraDecks: [string[], string[]];
  partnerHands: [Array<{ uid: string; passcode: string }>, Array<{ uid: string; passcode: string }>];
}

export interface PendingBattleContext {
  attackerSide: DuelSide;
  attackerSlot: number;
  targetSlot: number | 'direct';
  resumeOpponentTurn?: boolean;
  originalOpponentMonsterCount: number;
  negated?: boolean;
  endedBattlePhase?: boolean;
}

export interface PendingSummonContext {
  side: DuelSide;
  slot: number;
  passcode?: string;
  wasFaceUp?: boolean;
  wasNormalOrFlip: boolean;
  negated?: boolean;
  summonEffectsPending?: boolean;
  isFlipEffectPending?: boolean;
}

export interface DuelState {
  turn: number;
  activeSide: DuelSide;
  phase: DuelPhase;
  battleStep?: BattleStep;
  pendingReplay?: { attackerSlot: number; originalOpponentMonsterCount: number } | null;
  pendingBattle?: PendingBattleContext | null;
  pendingSummon?: PendingSummonContext | null;
  postChoiceSummon?: {
    side: DuelSide;
    slot: number;
    passcode?: string;
    wasFaceUp?: boolean;
    wasNormalOrFlip: boolean;
    flipEffectPending?: boolean;
  } | null;
  player: DuelistState;
  opponent: DuelistState;
  winner: DuelSide | null;
  winReason: string | null;
  log: string[];
  modifiers: DuelModifiers;
  lastFlash: DuelEventFlash | null;
  pendingChoice: PendingDuelChoice | null;
  pendingChoiceQueue?: PendingDuelChoice[];
  tagState?: TagDuelRuntimeState;
  chain?: ChainLink[];
  responseWindow?: ResponseWindowState | null;
  pendingTriggerQueue?: TriggerQueueEntry[];
  turnOrder?: TurnOrderSelection;
  events?: DuelActionEvent[];
  turnTimerSec?: number;
  lastActionTimestampMs?: number;
  continuousModifiers?: ContinuousModifierEntry[];
  swingTurns?: string[];
  burnDamageDealt?: number;
  lastFinisherName?: string;
  lastFinisherPasscode?: string;
}

let uidSeq = 1;
function nextUid(prefix = 'c'): string {
  uidSeq += 1;
  return `${prefix}_${uidSeq}_${Math.random().toString(36).slice(2, 6)}`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cloneState(s: DuelState): DuelState {
  return {
    ...s,
    player: {
      ...s.player,
      deck: [...s.player.deck],
      extraDeck: [...s.player.extraDeck],
      hand: s.player.hand.map((h) => ({ ...h })),
      monsters: s.player.monsters.map((m) => (m ? { ...m } : null)),
      spellTraps: s.player.spellTraps.map((st) => (st ? { ...st } : null)),
      graveyard: [...s.player.graveyard],
      gyMeta: s.player.gyMeta.map((g) => ({ ...g })),
      banished: [...s.player.banished],
      restrictedNamesThisTurn: [...s.player.restrictedNamesThisTurn],
      usedMonsterEffectsThisTurn: { ...(s.player.usedMonsterEffectsThisTurn ?? {}) },
    },
    opponent: {
      ...s.opponent,
      deck: [...s.opponent.deck],
      extraDeck: [...s.opponent.extraDeck],
      hand: s.opponent.hand.map((h) => ({ ...h })),
      monsters: s.opponent.monsters.map((m) => (m ? { ...m } : null)),
      spellTraps: s.opponent.spellTraps.map((st) => (st ? { ...st } : null)),
      graveyard: [...s.opponent.graveyard],
      gyMeta: s.opponent.gyMeta.map((g) => ({ ...g })),
      banished: [...s.opponent.banished],
      restrictedNamesThisTurn: [...s.opponent.restrictedNamesThisTurn],
      usedMonsterEffectsThisTurn: { ...(s.opponent.usedMonsterEffectsThisTurn ?? {}) },
    },
    log: [...s.log],
    pendingChoice: s.pendingChoice
      ? {
          ...s.pendingChoice,
          options: [...s.pendingChoice.options],
          context: s.pendingChoice.context ? { ...s.pendingChoice.context } : undefined,
        }
      : null,
    pendingChoiceQueue: s.pendingChoiceQueue
      ? s.pendingChoiceQueue.map((c) => ({
          ...c,
          options: [...c.options],
          context: c.context ? { ...c.context } : undefined,
        }))
      : [],
    pendingBattle: s.pendingBattle ? { ...s.pendingBattle } : null,
    pendingSummon: s.pendingSummon ? { ...s.pendingSummon } : null,
    postChoiceSummon: s.postChoiceSummon ? { ...s.postChoiceSummon } : null,
    chain: s.chain ? s.chain.map((c) => ({ ...c })) : [],
    responseWindow: s.responseWindow
      ? { ...s.responseWindow, candidates: [...s.responseWindow.candidates] }
      : null,
    pendingTriggerQueue: s.pendingTriggerQueue ? [...s.pendingTriggerQueue] : [],
    events: s.events ? [...s.events] : [],
    continuousModifiers: s.continuousModifiers ? [...s.continuousModifiers] : [],
    swingTurns: s.swingTurns ? [...s.swingTurns] : [],
  };
}

function enqueuePendingChoice(
  s: DuelState,
  choice: PendingDuelChoice,
  front = false
): void {
  if (!s.pendingChoiceQueue) s.pendingChoiceQueue = [];
  if (!s.pendingChoice) {
    s.pendingChoice = choice;
    return;
  }
  if (front) {
    s.pendingChoiceQueue.unshift(s.pendingChoice);
    s.pendingChoice = choice;
  } else {
    s.pendingChoiceQueue.push(choice);
  }
}

function popPendingChoiceQueue(
  s: DuelState,
  carriedContext?: PendingDuelChoice['context']
): boolean {
  if (s.pendingChoice || !s.pendingChoiceQueue || s.pendingChoiceQueue.length === 0) {
    return false;
  }
  const next = s.pendingChoiceQueue.shift()!;
  if (carriedContext) {
    next.context = {
      ...next.context,
      finishEndPhaseAfter: next.context?.finishEndPhaseAfter ?? carriedContext.finishEndPhaseAfter,
      resumeOpponentTurn: next.context?.resumeOpponentTurn ?? carriedContext.resumeOpponentTurn,
      resumeOpponentStage: next.context?.resumeOpponentStage ?? carriedContext.resumeOpponentStage,
      postBattleSlot: next.context?.postBattleSlot ?? carriedContext.postBattleSlot,
    };
  }
  s.pendingChoice = next;
  return true;
}

function pushSwingTurn(s: DuelState, note: string): void {
  if (!s.swingTurns) s.swingTurns = [];
  if (s.swingTurns[s.swingTurns.length - 1] === note) return;
  s.swingTurns.push(note);
  if (s.swingTurns.length > 3) s.swingTurns.shift();
}

function recordDuelEvent(
  s: DuelState,
  actor: DuelSide | 'system',
  kind: string,
  summary: string,
  payload?: Record<string, unknown>
): void {
  if (!s.events) s.events = [];
  const nextSeq = (s.events[s.events.length - 1]?.seq ?? 0) + 1;
  s.events.push({
    seq: nextSeq,
    turn: s.turn,
    phase: s.phase,
    actor,
    kind,
    summary,
    payload,
  });
  if (s.events.length > 400) s.events.shift();
}

function emitSpellTrapEvent(
  s: DuelState,
  side: DuelSide,
  card: TcgCard,
  opts?: { slot?: number; fromHand?: boolean; phase?: 'activate' | 'resolve' }
): void {
  const kind = card.category === 'trap' ? 'trap_activate' : 'spell_activate';
  recordDuelEvent(s, side, kind, `${card.name} activated`, {
    side,
    slot: opts?.slot,
    fromHand: opts?.fromHand ?? false,
    phase: opts?.phase ?? 'activate',
    passcode: card.passcode,
    cardName: card.name,
    category: card.category,
    spellTrapKind: card.spellTrapKind ?? 'Normal',
  });
}

function emitSummonEvent(
  s: DuelState,
  side: DuelSide,
  slot: number,
  passcode: string,
  summonType: 'NORMAL' | 'SPECIAL' | 'FLIP' | 'FUSION' | 'RITUAL',
  faceDown = false
): void {
  const c = getCard(passcode);
  recordDuelEvent(
    s,
    side,
    'summon',
    `${faceDown ? 'Set Monster' : c.name} (${summonType})`,
    faceDown
      ? {
          side,
          slot,
          summonType,
          faceDown: true,
        }
      : {
          side,
          slot,
          passcode,
          cardName: c.name,
          summonType,
          faceDown: false,
          attribute: c.divineAttribute ? 'DIVINE' : c.attribute ?? 'LIGHT',
          monsterType: c.monsterType ?? 'Warrior',
          atk: c.atk ?? 0,
        }
  );
}

function pushLog(s: DuelState, msg: string): void {
  s.log.unshift(`[T${s.turn}] ${msg}`);
  if (s.log.length > 64) s.log.length = 64;
  recordDuelEvent(s, s.activeSide, 'log', msg);
}

function setFlash(
  s: DuelState,
  kind: DuelEventFlash['kind'],
  text: string,
  amount?: number
): void {
  uidSeq += 1;
  s.lastFlash = { id: uidSeq, kind, text, amount };
}

export function checkAlternateWinConditions(s: DuelState): void {
  if (s.winner) return;
  for (const side of ['player', 'opponent'] as const) {
    const handCodes = new Set(s[side].hand.map((h) => h.passcode));
    if (EXODIA_PASSCODES.every((code) => handCodes.has(code))) {
      s.winner = side;
      s.winReason = `${s[side].name} assembled all 5 pieces of Exodia the Forbidden One!`;
      setFlash(s, 'fusion', 'EXODIA OBLITERATE!');
      pushLog(s, `ALTERNATE VICTORY! ${s[side].name} holds all 5 Forbidden One pieces!`);
      return;
    }
  }
}

export function isElementalHero(card: TcgCard): boolean {
  return card.archetype === 'Elemental HERO' || card.name.includes('Elemental HERO');
}

export function isHeroMonster(card: TcgCard): boolean {
  return (
    card.category === 'monster' &&
    (card.archetype === 'Elemental HERO' ||
      card.archetype === 'Destiny HERO' ||
      card.archetype === 'Evil HERO' ||
      /\bHERO\b/i.test(card.name))
  );
}

export function canBeSpecialSummonedFromGy(card: TcgCard, gyRecord?: GyRecord): boolean {
  if (card.category !== 'monster') return false;
  const txt = card.text;
  if (/Cannot be Special Summoned\./i.test(txt)) return false;
  if (/Cannot be Special Summoned by other ways/i.test(txt)) return false;
  if (/Must be Fusion Summoned/i.test(txt) && !/Must first be/i.test(txt)) return false;
  if (/Must first be/i.test(txt) && !gyRecord?.properlySummoned) return false;
  if ((card.frame === 'fusion' || card.frame === 'ritual') && gyRecord && gyRecord.properlySummoned === false) {
    return false;
  }
  return true;
}

function addCardToGy(
  duelist: DuelistState,
  passcode: string,
  opts: { destroyedByBattle?: boolean; properlySummoned?: boolean } = {}
): void {
  duelist.graveyard.push(passcode);
  duelist.gyMeta.push({
    uid: nextUid('gy'),
    passcode,
    destroyedByBattle: opts.destroyedByBattle,
    properlySummoned: opts.properlySummoned,
  });
}

function removeGyByIndex(duelist: DuelistState, gyIndex: number): string | null {
  if (gyIndex < 0 || gyIndex >= duelist.graveyard.length) return null;
  const [removed] = duelist.graveyard.splice(gyIndex, 1);
  if (gyIndex < duelist.gyMeta.length) {
    duelist.gyMeta.splice(gyIndex, 1);
  }
  return removed;
}

function isWildheartImmune(card: TcgCard, stOwner: DuelistState, opp: DuelistState): boolean {
  if (card.passcode !== '86188410') return false;
  // Wildheart is unaffected by Trap effects unless Cyber Blader negates? Wait: Wildheart is unaffected by Traps.
  void stOwner;
  void opp;
  return true;
}

function isCyberBladerNegatingOpp(state: DuelState, side: DuelSide): boolean {
  const me = state[side];
  const opp = state[side === 'player' ? 'opponent' : 'player'];
  const oppCount = countMonsters(opp);
  return (
    oppCount === 3 &&
    !isSkillDrainActive(state) &&
    me.monsters.some((m) => m && !m.faceDown && !m.effectsNegated && m.passcode === '10248389')
  );
}

export function isProtectedByCyberPhoenix(
  state: DuelState,
  targetSide: DuelSide,
  targetMonster: FieldMonster | null
): boolean {
  if (!targetMonster || targetMonster.faceDown || isSkillDrainActive(state)) return false;
  if (getCard(targetMonster.passcode).monsterType !== 'Machine') return false;
  return state[targetSide].monsters.some(
    (m) =>
      m &&
      !m.faceDown &&
      m.position === 'ATK' &&
      !m.effectsNegated &&
      m.passcode === '03370104'
  );
}

function isWaterDragonActive(state: DuelState): boolean {
  if (isSkillDrainActive(state)) return false;
  return (
    state.player.monsters.some((m) => m && !m.faceDown && !m.effectsNegated && m.passcode === '85066822') ||
    state.opponent.monsters.some((m) => m && !m.faceDown && !m.effectsNegated && m.passcode === '85066822')
  );
}

export function getEffectiveLevel(card: TcgCard, owner: DuelistState, other: DuelistState): number {
  const base = card.level ?? 4;
  const hasOcean =
    owner.fieldSpell === '00295517' || other.fieldSpell === '00295517';
  if (hasOcean && card.attribute === 'WATER') {
    return Math.max(1, base - 1);
  }
  return base;
}

export function getRequiredTributes(card: TcgCard, owner: DuelistState, other: DuelistState): number {
  const lv = getEffectiveLevel(card, owner, other);
  if (lv <= 4) return 0;
  if (lv <= 6) return 1;
  return 2;
}

export function isTrapNegatedOnField(state: DuelState): boolean {
  const hasJinzo =
    state.player.monsters.some((m) => m && !m.faceDown && m.passcode === '77585513') ||
    state.opponent.monsters.some((m) => m && !m.faceDown && m.passcode === '77585513');
  if (hasJinzo && !isSkillDrainActive(state)) return true;
  const hasDecree =
    state.player.spellTraps.some((st) => st && !st.faceDown && st.passcode === '51452091') ||
    state.opponent.spellTraps.some((st) => st && !st.faceDown && st.passcode === '51452091');
  return hasDecree;
}

export function isSkillDrainActive(state: DuelState): boolean {
  return (
    state.player.spellTraps.some((st) => st && !st.faceDown && st.passcode === '82732705') ||
    state.opponent.spellTraps.some((st) => st && !st.faceDown && st.passcode === '82732705')
  );
}

export function isGravityBindActive(state: DuelState): boolean {
  if (isTrapNegatedOnField(state)) return false;
  return (
    state.player.spellTraps.some((st) => st && !st.faceDown && st.passcode === '85742772') ||
    state.opponent.spellTraps.some((st) => st && !st.faceDown && st.passcode === '85742772')
  );
}

export function recomputeContinuousModifiers(state: DuelState): ContinuousModifierEntry[] {
  const list: ContinuousModifierEntry[] = [];
  for (const side of ['player', 'opponent'] as const) {
    const d = state[side];
    d.monsters.forEach((m) => {
      if (!m || m.faceDown || m.effectsNegated || isSkillDrainActive(state)) return;
      if (m.passcode === '77585513') {
        list.push({
          sourceUid: m.uid,
          sourcePasscode: m.passcode,
          negatesTrapsOnField: true,
          label: 'Jinzo (Traps Negated)',
        });
      } else if (m.passcode === '85066822') {
        list.push({
          sourceUid: m.uid,
          sourcePasscode: m.passcode,
          label: 'Water Dragon (FIRE/Pyro ATK -> 0)',
        });
      } else if (m.passcode === '03370104' && m.position === 'ATK') {
        list.push({
          sourceUid: m.uid,
          sourcePasscode: m.passcode,
          label: 'Cyber Phoenix (Machine Target S/T Shield)',
        });
      }
    });
    d.spellTraps.forEach((st) => {
      if (!st || st.faceDown) return;
      if (st.passcode === '51452091') {
        list.push({
          sourceUid: st.uid,
          sourcePasscode: st.passcode,
          negatesTrapsOnField: true,
          label: 'Royal Decree (Traps Negated)',
        });
      } else if (st.passcode === '82732705') {
        list.push({
          sourceUid: st.uid,
          sourcePasscode: st.passcode,
          negatesMonsterEffectsOnField: true,
          label: 'Skill Drain (Field Monster Effects Negated)',
        });
      } else if (st.passcode === '85742772' && !isTrapNegatedOnField(state)) {
        list.push({
          sourceUid: st.uid,
          sourcePasscode: st.passcode,
          blocksAttackOverLevel: 4,
          label: 'Gravity Bind (Lv4+ Attacks Blocked)',
        });
      }
    });
  }
  state.continuousModifiers = list;
  return list;
}

export function getEffectiveStats(
  m: FieldMonster,
  side: DuelSide,
  state: DuelState
): { atk: number; def: number } {
  const card = getCard(m.passcode);
  const tmSpec = TRAP_MONSTER_PASSCODES[m.passcode];
  const baseAtk = card.atk ?? tmSpec?.atk ?? 0;
  const effOrigAtk = m.atkHalvedThisTurn ? Math.floor(baseAtk / 2) : baseAtk;
  let atk = effOrigAtk;
  atk += m.atkBonus + (m.tempAtkBonusThisTurn ?? 0);
  let def = (card.def ?? tmSpec?.def ?? 0) + m.defBonus;
  const owner = state[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = state[oppSide];
  const skillDrained = isSkillDrainActive(state) && !m.faceDown;

  // Roguelike run relic ATK bonus for player
  if (side === 'player' && state.modifiers.playerAtkBonus) {
    atk += state.modifiers.playerAtkBonus;
  }

  // Equip Spells on either side targeting this monster
  for (const eqSide of ['player', 'opponent'] as const) {
    const eqDuelist = state[eqSide];
    const eqOpp = state[eqSide === 'player' ? 'opponent' : 'player'];
    for (const st of eqDuelist.spellTraps) {
      if (!st || st.faceDown || st.equippedToUid !== m.uid) continue;
      if (st.passcode === '40619825') {
        atk += 1000; // Axe of Despair
      } else if (st.passcode === '56747793') {
        const faceUpCount = eqDuelist.monsters.filter((xm) => xm && !xm.faceDown).length;
        atk += faceUpCount * 800; // United We Stand
        def += faceUpCount * 800;
      } else if (st.passcode === '83746708') {
        const stCount =
          eqDuelist.spellTraps.filter((x) => x !== null).length + (eqDuelist.fieldSpell ? 1 : 0);
        atk += stCount * 500; // Mage Power
        def += stCount * 500;
      } else if (st.passcode === '22046459') {
        if (eqDuelist.lp < eqOpp.lp) {
          atk += effOrigAtk; // Megamorph doubles current original ATK
        } else if (eqDuelist.lp > eqOpp.lp) {
          atk -= Math.floor(effOrigAtk / 2); // Megamorph halves current original ATK
        }
      }
    }
  }

  // A Legendary Ocean (+200 ATK/DEF to WATER)
  const hasOcean =
    owner.fieldSpell === '00295517' || opp.fieldSpell === '00295517';
  if (hasOcean && card.attribute === 'WATER') {
    atk += 200;
    def += 200;
  }

  if (!skillDrained) {
    // Breaker the Magical Warrior (+300 ATK per Spell Counter)
    if (card.effectId === 'breaker_counter' && !m.faceDown) {
      atk += (m.spellCounters ?? 0) * 300;
    }

    // Dark Magician Girl (+300 ATK per Dark Magician in either GY)
    if (card.effectId === 'dmg_gy_boost' && !m.faceDown) {
      const dmCount =
        owner.graveyard.filter((p) => p === '46986414').length +
        opp.graveyard.filter((p) => p === '46986414').length;
      atk += dmCount * 300;
    }

    // Shining Flare Wingman (+300 ATK per Elemental HERO in owner's GY)
    if (card.passcode === '25366484' && !m.faceDown) {
      const heroCount = owner.graveyard.filter((p) => isElementalHero(getCard(p))).length;
      atk += heroCount * 300;
    }

    // Cyber Blader (While opponent controls only 2 monsters, double ATK)
    if (card.passcode === '10248389' && !m.faceDown && countMonsters(opp) === 2) {
      atk *= 2;
    }
  }

  // Relinquished absorbed monster stats
  if (m.equippedStats && !m.faceDown) {
    atk += m.equippedStats.atk;
    def += m.equippedStats.def;
  }

  // Toon World active (+300 ATK to Toon monsters)
  const hasToonWorld =
    owner.spellTraps.some((st) => st && !st.faceDown && st.passcode === '15259703') ||
    opp.spellTraps.some((st) => st && !st.faceDown && st.passcode === '15259703');
  if (hasToonWorld && card.archetype === 'Toon' && !m.faceDown) {
    atk += 300;
  }

  // Water Dragon (85066822): FIRE and Pyro monsters' ATK become 0 while face-up on field
  if (
    !m.faceDown &&
    (card.attribute === 'FIRE' || card.monsterType === 'Pyro') &&
    isWaterDragonActive(state)
  ) {
    atk = 0;
  }

  return { atk: Math.max(0, atk), def: Math.max(0, def) };
}

export function getSkyscraperPreview(
  state: DuelState,
  side: DuelSide,
  attackerSlot: number,
  targetSlot: number
): { active: boolean; baseAtk: number; boostedAtk: number; defenderAtk: number } {
  const me = state[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = state[oppSide];
  const atkM = me.monsters[attackerSlot];
  const defM = opp.monsters[targetSlot];
  if (!atkM || !defM) return { active: false, baseAtk: 0, boostedAtk: 0, defenderAtk: 0 };

  const atkCard = getCard(atkM.passcode);
  const { atk } = getEffectiveStats(atkM, side, state);
  const hasSkyscraper = me.fieldSpell === '63035430' || opp.fieldSpell === '63035430';
  if (!hasSkyscraper || !isElementalHero(atkCard) || defM.faceDown) {
    return { active: false, baseAtk: atk, boostedAtk: atk, defenderAtk: 0 };
  }
  const defStats = getEffectiveStats(defM, oppSide, state);
  const triggers = atk < defStats.atk;
  return {
    active: triggers,
    baseAtk: atk,
    boostedAtk: triggers ? atk + 1000 : atk,
    defenderAtk: defStats.atk,
  };
}

function isEffectDamageReason(reason: string): boolean {
  if (
    reason === 'Battle' ||
    reason.includes('direct attack') ||
    reason.includes('piercing') ||
    reason.includes('Defense recoil') ||
    reason.includes('activation') ||
    reason === 'Cyber-Stein' ||
    reason === 'Brain Control' ||
    reason === 'Premature Burial'
  ) {
    return false;
  }
  return true;
}

function dealDamage(s: DuelState, targetSide: DuelSide, amount: number, reason: string): void {
  if (amount <= 0 || s.winner) return;
  const target = s[targetSide];
  if (isEffectDamageReason(reason) && target.noEffectDamageThisTurn) {
    pushLog(s, `Cyber Kirin's effect reduced ${amount} effect damage (${reason}) to ${target.name} to 0!`);
    setFlash(s, 'spell', 'CYBER KIRIN: 0 EFFECT DMG!');
    return;
  }
  if (targetSide === 'opponent' && isEffectDamageReason(reason)) {
    s.burnDamageDealt = (s.burnDamageDealt ?? 0) + amount;
  }
  target.lp = Math.max(0, target.lp - amount);
  setFlash(
    s,
    targetSide === 'player' ? 'damage_player' : 'damage_opp',
    `-${amount} LP`,
    amount
  );
  recordDuelEvent(s, targetSide === 'player' ? 'opponent' : 'player', 'damage', `${target.name} took ${amount} damage (${reason})`, {
    targetSide,
    attackerSide: targetSide === 'player' ? 'opponent' : 'player',
    amount,
    reason,
    remainingLp: target.lp,
  });
  pushLog(s, `${target.name} took ${amount} damage (${reason}). LP: ${target.lp}`);
  if (targetSide === 'player' && (amount >= 1500 || (target.lp > 0 && target.lp <= 1500))) {
    const emptyHandNote =
      target.hand.length === 0 ? 'empty hand, no response left' : `${target.hand.length} card(s) in hand`;
    pushSwingTurn(
      s,
      `Turn ${s.turn}: Took ${amount} LP (${reason}) — down to ${target.lp} LP (${emptyHandNote}).`
    );
  }
  if (target.lp <= 0) {
    if (targetSide === 'player' && s.modifiers.playerReviveOnce && !target.reviveUsed) {
      target.reviveUsed = true;
      target.lp = 1000;
      pushLog(s, `Kuriboh Charm activated! ${target.name} endures with 1000 LP!`);
      return;
    }
    s.winner = targetSide === 'player' ? 'opponent' : 'player';
    s.winReason = `${target.name}'s Life Points dropped to 0!`;
    if (reason && reason !== 'Battle') {
      const cleaned = reason.replace(/ direct attack$/, '').replace(/ effect$/, '').replace(/ piercing$/, '');
      if (!s.lastFinisherName) s.lastFinisherName = cleaned;
    }
    pushLog(s, `DUEL OVER! ${s[s.winner].name} wins!`);
  }
}

function drawCards(s: DuelState, side: DuelSide, count: number): number {
  const me = s[side];
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    const next = me.deck.shift();
    if (!next) {
      s.winner = side === 'player' ? 'opponent' : 'player';
      s.winReason = `${me.name} ran out of cards (Deck Out)!`;
      pushLog(s, `${me.name} cannot draw — Deck Out!`);
      return drawn;
    }
    me.hand.push({ uid: nextUid('h'), passcode: next });
    drawn += 1;
  }
  checkAlternateWinConditions(s);
  return drawn;
}

function firstEmptyZone<T>(zones: (T | null)[]): number {
  return zones.findIndex((z) => z === null);
}

function countMonsters(d: DuelistState): number {
  return d.monsters.filter((m) => m !== null).length;
}

function cleanupLinkedCardsForMonster(s: DuelState, monsterUid: string): void {
  for (const side of ['player', 'opponent'] as const) {
    const d = s[side];
    for (let i = 0; i < 5; i++) {
      const st = d.spellTraps[i];
      if (!st) continue;
      if (st.equippedToUid === monsterUid) {
        d.spellTraps[i] = null;
        addCardToGy(d, st.passcode);
        recordDuelEvent(s, side, 'equip_detach', `${getCard(st.passcode).name} detached`, {
          side,
          slot: i,
          passcode: st.passcode,
          equippedToUid: monsterUid,
        });
        pushLog(s, `${getCard(st.passcode).name} was sent to the GY because the equipped monster left the field.`);
      } else if (st.linkedMonsterUid === monsterUid) {
        d.spellTraps[i] = null;
        addCardToGy(d, st.passcode);
        recordDuelEvent(s, side, 'destroy_st', `${getCard(st.passcode).name} destroyed`, {
          side,
          slot: i,
          passcode: st.passcode,
          linkedMonsterUid: monsterUid,
        });
        pushLog(s, `${getCard(st.passcode).name} was destroyed when its summoned monster left the field.`);
      }
    }
  }
}

function returnSnatchStealControl(s: DuelState, equippedToUid: string): void {
  for (const ctrlSide of ['player', 'opponent'] as const) {
    const idx = s[ctrlSide].monsters.findIndex((m) => m?.uid === equippedToUid);
    if (idx === -1) continue;
    const m = s[ctrlSide].monsters[idx]!;
    const ownerSide: DuelSide = m.owner ?? (ctrlSide === 'player' ? 'opponent' : 'player');
    if (ownerSide === ctrlSide) return;
    s[ctrlSide].monsters[idx] = null;
    m.controller = ownerSide;
    m.controlledTempUntilEp = false;
    const retSlot = firstEmptyZone(s[ownerSide].monsters);
    if (retSlot !== -1) {
      s[ownerSide].monsters[retSlot] = m;
      pushLog(s, `${getCard(m.passcode).name} returned to ${s[ownerSide].name}'s control after Snatch Steal left the field.`);
    } else {
      addCardToGy(s[ownerSide], m.passcode);
      cleanupLinkedCardsForMonster(s, m.uid);
      pushLog(s, `${getCard(m.passcode).name} was sent to ${s[ownerSide].name}'s GY (no empty Monster Zone to return to).`);
    }
    return;
  }
}

function destroySpellTrapSlot(s: DuelState, side: DuelSide, slot: number): void {
  const d = s[side];
  const st = d.spellTraps[slot];
  if (!st) return;
  d.spellTraps[slot] = null;
  addCardToGy(d, st.passcode);
  recordDuelEvent(s, side, st.equippedToUid ? 'equip_detach' : 'destroy_st', `${getCard(st.passcode).name} left field`, {
    side,
    slot,
    passcode: st.passcode,
    equippedToUid: st.equippedToUid,
  });
  if (st.passcode === '72302403') {
    d.swordsTurnsLeft = 0;
    pushLog(s, `${d.name}'s Swords of Revealing Light was destroyed!`);
  }
  if (st.passcode === '45986603' && st.equippedToUid) {
    returnSnatchStealControl(s, st.equippedToUid);
  }
  // If Call of the Haunted / Premature Burial leaves field, destroy linked monster
  if (st.linkedMonsterUid) {
    const mIdx = d.monsters.findIndex((m) => m?.uid === st.linkedMonsterUid);
    if (mIdx !== -1) {
      const linked = d.monsters[mIdx]!;
      const lCard = getCard(linked.passcode);
      if (!isWildheartImmune(lCard, d, s[side === 'player' ? 'opponent' : 'player'])) {
        sendMonsterToGy(s, side, mIdx, { destroyedByBattle: false });
        pushLog(s, `${lCard.name} was destroyed by ${getCard(st.passcode).name} leaving the field.`);
      }
    }
  }
}

function sendMonsterToGy(
  s: DuelState,
  side: DuelSide,
  slot: number,
  opts: { destroyedByBattle?: boolean; resumeOpponentTurn?: boolean; postBattleSlot?: number } = {}
): void {
  const me = s[side];
  const m = me.monsters[slot];
  if (!m) return;
  const card = getCard(m.passcode);
  me.monsters[slot] = null;
  recordDuelEvent(s, side, 'destroy', `${card.name} destroyed`, {
    side,
    slot,
    passcode: m.passcode,
    cardName: card.name,
    attribute: card.divineAttribute ? 'DIVINE' : card.attribute ?? 'DARK',
    reason: opts.destroyedByBattle ? 'battle' : 'effect',
  });
  if (!m.isToken) {
    addCardToGy(me, m.passcode, {
      destroyedByBattle: opts.destroyedByBattle,
      properlySummoned:
        card.frame === 'fusion' || card.frame === 'ritual' ? m.properlySummoned !== false : undefined,
    });
  }

  cleanupLinkedCardsForMonster(s, m.uid);

  // If Relinquished left the field while equipped with an absorbed monster, send that monster to its owner's GY
  if (m.equippedStats?.passcode) {
    const absOwner = m.equippedStats.ownerSide ?? (side === 'player' ? 'opponent' : 'player');
    addCardToGy(s[absOwner], m.equippedStats.passcode);
    pushLog(s, `${getCard(m.equippedStats.passcode).name} (absorbed by Relinquished) was sent to ${s[absOwner].name}'s GY.`);
  }

  if (m.effectsNegated) {
    pushLog(s, `${card.name}'s GY/battle-destruction effects were negated by Ancient Gear Beast!`);
    return;
  }

  // Trigger Cyber Phoenix draw 1 when destroyed by battle and sent to GY
  if (opts.destroyedByBattle && m.passcode === '03370104' && !s.winner) {
    drawCards(s, side, 1);
    pushLog(s, `Cyber Phoenix was destroyed by battle — ${me.name} drew 1 card!`);
  }

  // Trigger Winged Kuriboh GY wall
  if (card.effectId === 'winged_kuriboh_wall') {
    me.noBattleDamageThisTurn = true;
    pushLog(s, `Winged Kuriboh's effect protects ${me.name} from battle damage this turn!`);
  }

  // Trigger Sangan search ("If this card is sent from the field to the GY: Add 1 monster with 1500 or less ATK...")
  if (card.effectId === 'sangan_search' && !s.winner) {
    const eligible = me.deck
      .map((p, idx) => ({ p, idx, c: getCard(p) }))
      .filter((x) => x.c.category === 'monster' && (x.c.atk ?? 9999) <= 1500);

    if (eligible.length === 0) {
      me.deck = shuffle(me.deck);
      pushLog(s, `Sangan's effect triggered, but no monster with 1500 or less ATK was in ${me.name}'s Deck.`);
    } else if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const pick = pickBestSearchCard(s, 'opponent', eligible.map((e) => e.idx), 'sangan');
      const [found] = me.deck.splice(pick, 1);
      me.deck = shuffle(me.deck);
      me.hand.push({ uid: nextUid('h'), passcode: found });
      const fName = getCard(found).name;
      me.restrictedNamesThisTurn.push(fName);
      pushLog(s, `Sangan searched ${fName} from ${me.name}'s Deck!`);
    } else {
      enqueuePendingChoice(s, {
        id: nextUid('choice'),
        side,
        kind: 'deck_search',
        sourcePasscode: '26202165',
        title: 'Sangan — Search Your Deck',
        prompt:
          'Mandatory Trigger: Choose 1 monster with 1500 or less ATK from your Deck to add to your hand. (You cannot activate cards or effects with that name this turn.)',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: true,
        options: eligible.map((e) => ({
          id: `deck:${e.idx}`,
          passcode: e.p,
          sourceLabel: 'Main Deck',
        })),
        context: {
          effectTag: 'sangan_search',
          resumeOpponentTurn: !s.modifiers.pvpHumanOpponent ? opts.resumeOpponentTurn : false,
          postBattleSlot: opts.postBattleSlot,
        },
      });
    }
  }

  // Check Hero Signal when destroyed by battle
  if (opts.destroyedByBattle && !s.winner) {
    const hsSlot = me.spellTraps.findIndex(
      (st) => st && st.faceDown && !st.setThisTurn && st.passcode === '22020907'
    );
    if (hsSlot !== -1 && firstEmptyZone(me.monsters) !== -1) {
      const deckOpts = me.deck
        .map((p, idx) => ({ id: `deck:${idx}`, passcode: p, sourceLabel: 'Main Deck', card: getCard(p) }))
        .filter((x) => x.card.category === 'monster' && isElementalHero(x.card) && (x.card.level ?? 9) <= 4);
      const handOpts = me.hand
        .map((h, idx) => ({ id: `hand:${idx}`, passcode: h.passcode, sourceLabel: 'Hand', card: getCard(h.passcode) }))
        .filter((x) => x.card.category === 'monster' && isElementalHero(x.card) && (x.card.level ?? 9) <= 4);
      const allOpts = [...handOpts, ...deckOpts];

      if (allOpts.length > 0) {
        if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
          me.spellTraps[hsSlot] = null;
          addCardToGy(me, '22020907');
          const picked = pickBestHeroSignal(s, 'opponent', allOpts);
          if (picked) {
            resolveHeroSignalOption(s, 'opponent', picked.id);
          }
        } else {
          enqueuePendingChoice(s, {
            id: nextUid('choice'),
            side,
            kind: 'hero_signal',
            sourcePasscode: '22020907',
            title: 'Hero Signal — Activate Trap?',
            prompt:
              'Your monster was destroyed by battle! Choose 1 Level 4 or lower "Elemental HERO" monster from your Hand or Deck to Special Summon, or Decline.',
            minSelect: 1,
            maxSelect: 1,
            optional: true,
            searchable: true,
            options: allOpts.map((o) => ({
              id: o.id,
              passcode: o.passcode,
              sourceLabel: o.sourceLabel,
            })),
            context: {
              spellSlot: hsSlot,
              resumeOpponentTurn: !s.modifiers.pvpHumanOpponent ? opts.resumeOpponentTurn : false,
              postBattleSlot: opts.postBattleSlot,
            },
          });
        }
      }
    }
  }
}

export function createDuel(
  playerName: string,
  playerDeck: DeckDefinition,
  opponentName: string,
  opponentDeck: DeckDefinition,
  modifiers: DuelModifiers = {}
): DuelState {
  const isTag = Boolean(modifiers.tagDuel?.enabled);
  const baseLp = isTag
    ? (modifiers.startingLp ?? modifiers.tagDuel?.sharedLpPool ?? 16000)
    : (modifiers.startingLp ?? 8000);
  const playerLp = baseLp + (modifiers.playerBonusLp ?? 0);

  const pDeck = shuffle([...playerDeck.mainDeck]);
  const oDeck = shuffle([...opponentDeck.mainDeck]);

  let tagState: TagDuelRuntimeState | undefined;
  let initialPlayerName = playerName;
  if (isTag && modifiers.tagDuel) {
    const partnerRawDeck = shuffle([...modifiers.tagDuel.partnerDeck.mainDeck]);
    const partnerDrawCount = Math.min(5, partnerRawDeck.length);
    const partnerHand: Array<{ uid: string; passcode: string }> = [];
    for (let i = 0; i < partnerDrawCount; i++) {
      const code = partnerRawDeck.shift()!;
      partnerHand.push({ uid: nextUid('hand'), passcode: code });
    }
    const activeIdx: 0 | 1 = modifiers.tagDuel.activePartnerIdx ?? 0;
    const pNames: [string, string] = modifiers.tagDuel.partnerNames;
    initialPlayerName = pNames[activeIdx];
    tagState = {
      enabled: true,
      sharedLpPool: playerLp,
      partnerNames: pNames,
      activePartnerIdx: activeIdx,
      partnerDecks: [pDeck, partnerRawDeck],
      partnerExtraDecks: [[...playerDeck.extraDeck], [...modifiers.tagDuel.partnerDeck.extraDeck]],
      partnerHands: [[], partnerHand],
    };
  }

  const state: DuelState = {
    turn: 1,
    activeSide: 'player',
    phase: 'MP1',
    battleStep: 'START',
    pendingReplay: null,
    player: {
      name: initialPlayerName,
      lp: playerLp,
      maxLp: playerLp,
      deck: pDeck,
      extraDeck: [...playerDeck.extraDeck],
      hand: [],
      monsters: [null, null, null, null, null],
      spellTraps: [null, null, null, null, null],
      fieldSpell: null,
      graveyard: [],
      gyMeta: [],
      banished: [],
      normalSummonedThisTurn: false,
      noBattleDamageThisTurn: false,
      noBattleDestroyThisTurn: false,
      attacksBlockedThisTurn: false,
      noEffectDamageThisTurn: false,
      swordsTurnsLeft: 0,
      heroCityUsedThisTurn: false,
      restrictedNamesThisTurn: [],
      usedMonsterEffectsThisTurn: {},
      priorityMode: 'auto',
      extraMonsterZones: [null, null],
      pendulumZones: [null, null],
    },
    opponent: {
      name: opponentName,
      lp: baseLp,
      maxLp: baseLp,
      deck: oDeck,
      extraDeck: [...opponentDeck.extraDeck],
      hand: [],
      monsters: [null, null, null, null, null],
      spellTraps: [null, null, null, null, null],
      fieldSpell: null,
      graveyard: [],
      gyMeta: [],
      banished: [],
      normalSummonedThisTurn: false,
      noBattleDamageThisTurn: false,
      noBattleDestroyThisTurn: false,
      attacksBlockedThisTurn: false,
      noEffectDamageThisTurn: false,
      swordsTurnsLeft: 0,
      heroCityUsedThisTurn: false,
      restrictedNamesThisTurn: [],
      usedMonsterEffectsThisTurn: {},
      priorityMode: 'auto',
      extraMonsterZones: [null, null],
      pendulumZones: [null, null],
    },
    winner: null,
    winReason: null,
    log: [],
    modifiers,
    lastFlash: null,
    pendingChoice: null,
    pendingBattle: null,
    pendingSummon: null,
    tagState,
    chain: [],
    responseWindow: null,
    pendingTriggerQueue: [],
    events: [],
    turnTimerSec: modifiers.turnTimerSec ?? 120,
    lastActionTimestampMs: Date.now(),
    continuousModifiers: [],
  };

  drawCards(state, 'player', 5 + (modifiers.playerBonusCards ?? 0));
  drawCards(state, 'opponent', 5);
  if (tagState && state.tagState) {
    state.tagState.partnerDecks[0] = [...state.player.deck];
    state.tagState.partnerHands[0] = state.player.hand.map((h) => ({ ...h }));
    state.tagState.partnerExtraDecks[0] = [...state.player.extraDeck];
    pushLog(
      state,
      `TAG DUEL START! ${tagState.partnerNames[0]} & ${tagState.partnerNames[1]} vs ${opponentName} (${playerLp} Shared LP)`
    );
  } else {
    pushLog(state, `DUEL START! ${playerName} vs ${opponentName} (${baseLp} LP)`);
  }

  if (!modifiers.skipOpeningCoinToss && !state.winner) {
    state.turnOrder = {
      method: modifiers.turnOrderMethod ?? 'coin',
      winner: 'player',
      resolved: false,
    };
    pushLog(state, 'Opening Coin Toss: Choose HEADS or TAILS to decide who takes Turn 1.');
  } else {
    pushLog(state, `${initialPlayerName}'s Turn 1 — Main Phase 1 (cannot attack on Turn 1).`);
  }
  checkAlternateWinConditions(state);
  return state;
}

export function findFusionMaterialSources(
  duelist: DuelistState,
  fusionPasscode: string,
  useGyInsteadOfHand = false
): { handIdx: number[]; fieldIdx: number[]; gyIdx: number[] } | null {
  const fCard = getCard(fusionPasscode);
  if (!fCard.fusionMaterials || fCard.fusionMaterials.length === 0) return null;

  const usedHand = new Set<number>();
  const usedField = new Set<number>();
  const usedGy = new Set<number>();

  for (const req of fCard.fusionMaterials) {
    if (!useGyInsteadOfHand) {
      let foundH = -1;
      for (let i = 0; i < duelist.hand.length; i++) {
        if (usedHand.has(i)) continue;
        if (duelist.hand[i].passcode === req) {
          foundH = i;
          break;
        }
      }
      if (foundH !== -1) {
        usedHand.add(foundH);
        continue;
      }
    }

    let foundF = -1;
    for (let i = 0; i < duelist.monsters.length; i++) {
      if (usedField.has(i)) continue;
      const m = duelist.monsters[i];
      if (!m) continue;
      const effectiveCode =
        m.passcode === '26439287' && !m.faceDown ? '70095154' : m.passcode;
      if (effectiveCode === req) {
        foundF = i;
        break;
      }
    }
    if (foundF !== -1) {
      usedField.add(foundF);
      continue;
    }

    if (useGyInsteadOfHand) {
      let foundG = -1;
      for (let i = 0; i < duelist.graveyard.length; i++) {
        if (usedGy.has(i)) continue;
        if (duelist.graveyard[i] === req) {
          foundG = i;
          break;
        }
      }
      if (foundG !== -1) {
        usedGy.add(foundG);
        continue;
      }
    }
    return null;
  }

  return {
    handIdx: Array.from(usedHand),
    fieldIdx: Array.from(usedField),
    gyIdx: Array.from(usedGy),
  };
}

export function getAvailableFusions(
  duelist: DuelistState,
  machineOnly = false,
  miracleHeroOnly = false
): string[] {
  const unique = Array.from(new Set(duelist.extraDeck));
  return unique.filter((code) => {
    const c = getCard(code);
    if (machineOnly && c.monsterType !== 'Machine') return false;
    if (miracleHeroOnly && !isElementalHero(c)) return false;
    return findFusionMaterialSources(duelist, code, miracleHeroOnly) !== null;
  });
}

function getAllSpellTrapOptionsOnField(s: DuelState, actingSide: DuelSide = 'player'): SelectionOption[] {
  const opts: SelectionOption[] = [];
  const otherSide: DuelSide = actingSide === 'player' ? 'opponent' : 'player';
  for (const targetSide of [otherSide, actingSide] as const) {
    const d = s[targetSide];
    const ownerTag = targetSide === actingSide ? 'Your' : 'Opponent';
    if (d.fieldSpell) {
      opts.push({
        id: `field:${targetSide}`,
        passcode: d.fieldSpell,
        sourceLabel: `${ownerTag} Field Zone`,
        zoneMeta: 'Face-Up Field Spell',
      });
    }
    d.spellTraps.forEach((st, idx) => {
      if (!st) return;
      opts.push({
        id: `st:${targetSide}:${idx}`,
        passcode: st.faceDown && targetSide !== actingSide ? '44095762' : st.passcode,
        sourceLabel: `${ownerTag} S/T #${idx + 1}`,
        zoneMeta: st.faceDown ? 'Set Face-Down Card' : getCard(st.passcode).name,
      });
    });
  }
  return opts;
}

function pickBestSearchCard(
  s: DuelState,
  side: DuelSide,
  eligibleIndices: number[],
  mode: 'e_call' | 'stratos' | 'rota' | 'sangan' | 'terraforming'
): number {
  const me = s[side];
  const opp = s[side === 'player' ? 'opponent' : 'player'];
  const hasPoly = me.hand.some((h) => h.passcode === '24094653' || h.passcode === '37630732');
  const oppHasTrap = opp.spellTraps.some((st) => st !== null);
  const oppMaxAtk = Math.max(
    0,
    ...opp.monsters.filter((m): m is FieldMonster => m !== null && !m.faceDown).map((m) => getEffectiveStats(m, side === 'player' ? 'opponent' : 'player', s).atk)
  );

  let bestIdx = eligibleIndices[0];
  let bestScore = -9999;

  for (const idx of eligibleIndices) {
    const c = getCard(me.deck[idx]);
    let score = (c.atk ?? 0) * 0.1;

    if (mode === 'terraforming') {
      score += c.passcode === '63035430' ? 500 : c.passcode === '47596607' ? 350 : 250;
    } else {
      // Check if completes a Fusion in Extra Deck when Poly is in hand
      if (hasPoly) {
        const completesFusion = me.extraDeck.some((exCode) => {
          const fc = getCard(exCode);
          return fc.fusionMaterials?.includes(c.passcode);
        });
        if (completesFusion) score += 600;
      }
      if (c.passcode === '40044918') score += 320; // Stratos searches again!
      if (c.passcode === '86188410' && oppHasTrap) score += 260; // Wildheart dodges traps
      if ((c.level ?? 4) <= 4) score += 200; // Immediately summonable
      if ((c.atk ?? 0) > oppMaxAtk) score += 150;
      if (c.passcode === '57116033' && me.lp <= 1600) score += 450; // Winged Kuriboh emergency defense
      if (c.passcode === '26439287' && hasPoly) score += 300; // Proto-Cyber Dragon
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return bestIdx;
}

function pickBestHeroSignal(
  s: DuelState,
  side: DuelSide,
  allOpts: Array<{ id: string; passcode: string; sourceLabel: string; card: TcgCard }>
) {
  const me = s[side];
  let best = allOpts[0];
  let bestScore = -999;
  for (const o of allOpts) {
    let sc = (o.card.atk ?? 0) * 0.1 + (o.card.def ?? 0) * 0.05;
    if (o.card.passcode === '40044918') sc += 400; // Stratos triggers on Special Summon!
    if (o.card.passcode === '79979666' && me.hand.length === 0 && countMonsters(me) === 0) sc += 500;
    if (o.card.passcode === '84327329') sc += 140; // Clayman 2000 DEF wall
    if (o.id.startsWith('deck:')) sc += 40; // Thin deck slightly over hand
    if (sc > bestScore) {
      bestScore = sc;
      best = o;
    }
  }
  return best;
}

function resolveHeroSignalOption(s: DuelState, side: DuelSide, optId: string): void {
  const me = s[side];
  const slot = firstEmptyZone(me.monsters);
  if (slot === -1) return;
  let passcode: string | null = null;
  if (optId.startsWith('deck:')) {
    const idx = Number(optId.split(':')[1]);
    if (!Number.isNaN(idx) && me.deck[idx]) {
      passcode = me.deck.splice(idx, 1)[0];
      me.deck = shuffle(me.deck);
    }
  } else if (optId.startsWith('hand:')) {
    const idx = Number(optId.split(':')[1]);
    if (!Number.isNaN(idx) && me.hand[idx]) {
      passcode = me.hand.splice(idx, 1)[0].passcode;
    }
  }
  if (!passcode) return;
  const c = getCard(passcode);
  const preferDef = (c.def ?? 0) > (c.atk ?? 0);
  me.monsters[slot] = {
    uid: nextUid('hs'),
    passcode,
    position: preferDef ? 'DEF' : 'ATK',
    faceDown: false,
    owner: side,
    controller: side,
    properlySummoned: true,
    atkBonus: 0,
    defBonus: 0,
    attacksMade: 0,
    summonedThisTurn: true,
    positionChangedThisTurn: true,
  };
  setFlash(s, 'trap', `HERO SIGNAL: ${c.name}!`);
  emitSummonEvent(s, side, slot, passcode, 'SPECIAL', false);
  pushLog(s, `${me.name} activated Hero Signal and Special Summoned ${c.name}!`);
  triggerOnSummonEffects(s, side, slot, false);
}

function runFlipMonsterTrigger(
  s: DuelState,
  side: DuelSide,
  slot: number
): void {
  const me = s[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = s[oppSide];
  const m = me.monsters[slot];
  if (!m || m.faceDown || isSkillDrainActive(s) || m.effectsNegated) return;
  const card = getCard(m.passcode);
  if (me.restrictedNamesThisTurn.includes(card.name)) return;

  if (card.effectId === 'man_eater_bug') {
    const allTargets = [
      ...opp.monsters
        .map((om, idx) => ({ om, idx, targetSide: oppSide }))
        .filter((x): x is { om: FieldMonster; idx: number; targetSide: DuelSide } => x.om !== null),
      ...me.monsters
        .map((mm, idx) => ({ om: mm, idx, targetSide: side }))
        .filter((x): x is { om: FieldMonster; idx: number; targetSide: DuelSide } => x.om !== null),
    ];
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const oppTargets = allTargets.filter((t) => t.targetSide === 'player');
      if (oppTargets.length > 0) {
        oppTargets.sort(
          (a, b) => getEffectiveStats(b.om, 'player', s).atk - getEffectiveStats(a.om, 'player', s).atk
        );
        const target = oppTargets[0];
        const tName = target.om.faceDown ? 'face-down monster' : getCard(target.om.passcode).name;
        sendMonsterToGy(s, 'player', target.idx);
        pushLog(s, `Man-Eater Bug's FLIP effect destroyed ${opp.name}'s ${tName}!`);
      }
    } else if (allTargets.length > 0 && !s.pendingChoice) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'field_target',
        sourcePasscode: '54652250',
        title: 'Man-Eater Bug — FLIP Target',
        prompt: 'FLIP: Target 1 monster on the field; destroy it.',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: allTargets.map((t) => ({
          id: `mon:${t.targetSide}:${t.idx}`,
          passcode: t.om.faceDown && t.targetSide !== side ? '40640057' : t.om.passcode,
          sourceLabel: `${t.targetSide !== side ? 'Opponent' : 'Your'} M${t.idx + 1}`,
          zoneMeta:
            t.om.faceDown && t.targetSide !== side
              ? 'Set Face-Down Monster'
              : `${getCard(t.om.passcode).name} (${t.om.position})`,
        })),
        context: { effectTag: 'destroy_monster' },
      };
    }
  } else if (card.effectId === 'hane_hane') {
    const allTargets = [
      ...opp.monsters
        .map((om, idx) => ({ om, idx, targetSide: oppSide }))
        .filter((x): x is { om: FieldMonster; idx: number; targetSide: DuelSide } => x.om !== null),
      ...me.monsters
        .map((mm, idx) => ({ om: mm, idx, targetSide: side }))
        .filter((x): x is { om: FieldMonster; idx: number; targetSide: DuelSide } => x.om !== null),
    ];
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const oppTargets = allTargets.filter((t) => t.targetSide === 'player');
      if (oppTargets.length > 0) {
        oppTargets.sort(
          (a, b) => getEffectiveStats(b.om, 'player', s).atk - getEffectiveStats(a.om, 'player', s).atk
        );
        const t = oppTargets[0];
        const tName = t.om.faceDown ? 'face-down monster' : getCard(t.om.passcode).name;
        const ownerSide: DuelSide = t.om.owner ?? t.targetSide;
        s[t.targetSide].monsters[t.idx] = null;
        cleanupLinkedCardsForMonster(s, t.om.uid);
        if (getCard(t.om.passcode).frame !== 'fusion') {
          s[ownerSide].hand.push({ uid: nextUid('hh'), passcode: t.om.passcode });
        } else {
          s[ownerSide].extraDeck.push(t.om.passcode);
        }
        pushLog(s, `Hane-Hane's FLIP effect returned ${tName} to the hand!`);
      }
    } else if (allTargets.length > 0 && !s.pendingChoice) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'field_target',
        sourcePasscode: '07898693',
        title: 'Hane-Hane — FLIP Bounce Target',
        prompt: "FLIP: Target 1 monster on the field; return it to its owner's hand.",
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: allTargets.map((t) => ({
          id: `mon:${t.targetSide}:${t.idx}`,
          passcode: t.om.faceDown && t.targetSide !== side ? '40640057' : t.om.passcode,
          sourceLabel: `${t.targetSide !== side ? 'Opponent' : 'Your'} M${t.idx + 1}`,
          zoneMeta:
            t.om.faceDown && t.targetSide !== side
              ? 'Set Face-Down Monster'
              : `${getCard(t.om.passcode).name} (${t.om.position})`,
        })),
        context: { effectTag: 'bounce_monster' },
      };
    }
  }
}

function runOnSummonTriggers(
  s: DuelState,
  side: DuelSide,
  slot: number,
  wasNormalOrFlip: boolean,
  flipEffectPending = false,
  summonedPasscode?: string,
  wasFaceUp?: boolean
): void {
  const me = s[side];
  const m = me.monsters[slot];
  if (flipEffectPending && m && !m.faceDown) {
    runFlipMonsterTrigger(s, side, slot);
  }
  const effPasscode = m ? (m.faceDown ? undefined : m.passcode) : wasFaceUp !== false ? summonedPasscode : undefined;
  if (!effPasscode) return;
  const card = getCard(effPasscode);

  if (!isSkillDrainActive(s) && !(m?.effectsNegated) && !me.restrictedNamesThisTurn.includes(card.name)) {
    // Elemental HERO Stratos (40044918)
    if (card.effectId === 'hero_stratos_search') {
      const heroDeck = me.deck
        .map((p, idx) => ({ p, idx, c: getCard(p) }))
        .filter((x) => isHeroMonster(x.c));
      const otherHeroes = me.monsters.filter(
        (x, i) => x !== null && !x.faceDown && i !== slot && isHeroMonster(getCard(x.passcode))
      ).length;
      const allST = getAllSpellTrapOptionsOnField(s, side);

      if (heroDeck.length === 0 && (otherHeroes === 0 || allST.length === 0)) {
        pushLog(s, `Elemental HERO Stratos: no eligible HERO monsters in ${me.name}'s Deck or Spell/Trap targets.`);
        return;
      }

      if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
        const oppST = allST.filter((o) => o.id.startsWith('field:player') || o.id.startsWith('st:player'));
        if (otherHeroes > 0 && oppST.length > 0 && heroDeck.length === 0) {
          const target = oppST[0];
          if (target.id === 'field:player') {
            addCardToGy(s.player, s.player.fieldSpell!);
            s.player.fieldSpell = null;
          } else {
            const sSlot = Number(target.id.split(':')[2]);
            destroySpellTrapSlot(s, 'player', sSlot);
          }
          pushLog(s, `Elemental HERO Stratos destroyed 1 Spell/Trap on your field!`);
        } else if (heroDeck.length > 0) {
          const pick = pickBestSearchCard(s, 'opponent', heroDeck.map((e) => e.idx), 'stratos');
          const [found] = me.deck.splice(pick, 1);
          me.deck = shuffle(me.deck);
          me.hand.push({ uid: nextUid('h'), passcode: found });
          pushLog(s, `Elemental HERO Stratos added ${getCard(found).name} to hand!`);
        }
        return;
      }

      if (otherHeroes > 0 && allST.length > 0 && heroDeck.length > 0) {
        enqueuePendingChoice(s, {
          id: nextUid('choice'),
          side,
          kind: 'stratos_mode',
          sourcePasscode: '40044918',
          title: 'Elemental HERO Stratos — Choose Effect',
          prompt: `You can activate 1 of Stratos's effects (You control ${otherHeroes} other "HERO" monster${otherHeroes > 1 ? 's' : ''}).`,
          minSelect: 1,
          maxSelect: 1,
          optional: true,
          searchable: false,
          options: [
            {
              id: 'stratos:search',
              passcode: '00213326',
              sourceLabel: 'Effect 1',
              zoneMeta: `Add 1 "HERO" monster from your Deck (${heroDeck.length} available)`,
            },
            {
              id: 'stratos:destroy',
              passcode: '05318639',
              sourceLabel: 'Effect 2',
              zoneMeta: `Destroy up to ${otherHeroes} Spell/Trap Card(s) on the field`,
            },
          ],
          context: { fieldSlot: slot, remainingPicks: otherHeroes },
        });
      } else if (heroDeck.length > 0) {
        enqueuePendingChoice(s, {
          id: nextUid('choice'),
          side,
          kind: 'deck_search',
          sourcePasscode: '40044918',
          title: 'Elemental HERO Stratos — Search "HERO" Monster',
          prompt: 'You can add 1 "HERO" monster from your Deck to your hand.',
          minSelect: 1,
          maxSelect: 1,
          optional: true,
          searchable: true,
          options: heroDeck.map((e) => ({
            id: `deck:${e.idx}`,
            passcode: e.p,
            sourceLabel: 'Main Deck',
          })),
          context: { effectTag: 'stratos_search' },
        });
      } else if (otherHeroes > 0 && allST.length > 0) {
        enqueuePendingChoice(s, {
          id: nextUid('choice'),
          side,
          kind: 'field_target',
          sourcePasscode: '40044918',
          title: 'Elemental HERO Stratos — Destroy Spell/Trap',
          prompt: `Choose up to ${otherHeroes} Spell/Trap Card(s) on the field to destroy.`,
          minSelect: 1,
          maxSelect: Math.min(otherHeroes, allST.length),
          optional: true,
          searchable: false,
          options: allST,
          context: { effectTag: 'destroy_st' },
        });
      }
    } else if (card.effectId === 'breaker_counter' && wasNormalOrFlip && m && !m.faceDown) {
      m.spellCounters = 1;
      pushLog(s, `Breaker gained 1 Spell Counter (+300 ATK)!`);
    } else if (card.effectId === 'bubbleman_draw') {
      const otherMonsters = me.monsters.filter((x, i) => x !== null && i !== slot).length;
      const otherST = me.spellTraps.filter((x) => x !== null).length;
      const hasField = Boolean(me.fieldSpell);
      if (me.hand.length === 0 && otherMonsters === 0 && otherST === 0 && !hasField) {
        drawCards(s, side, 2);
        pushLog(s, `Elemental HERO Bubbleman's effect drew 2 cards!`);
      }
    }
  }
}

function triggerOnSummonEffects(
  s: DuelState,
  side: DuelSide,
  slot: number,
  wasNormalOrFlip: boolean,
  flipEffectPending = false,
  summonedPasscode?: string,
  wasFaceUp?: boolean
): void {
  const m = s[side].monsters[slot];
  const effPasscode = m ? m.passcode : summonedPasscode;
  const effFaceUp = m ? !m.faceDown : Boolean(wasFaceUp);
  if (!effPasscode || !effFaceUp) return;
  if (s.pendingChoice) {
    s.postChoiceSummon = {
      side,
      slot,
      passcode: effPasscode,
      wasFaceUp: effFaceUp,
      wasNormalOrFlip,
      flipEffectPending,
    };
    return;
  }
  const openedWindow = maybeOpenSummonResponseWindow(s, side, slot, wasNormalOrFlip, flipEffectPending);
  if (!openedWindow && !s.winner) {
    runOnSummonTriggers(s, side, slot, wasNormalOrFlip, flipEffectPending, effPasscode, effFaceUp);
  }
}

function getEligibleSummonTraps(
  s: DuelState,
  responderSide: DuelSide,
  summonedSide: DuelSide,
  summonedSlot: number,
  wasNormalOrFlip: boolean
): ResponseWindowState['candidates'] {
  const m = s[summonedSide].monsters[summonedSlot];
  if (!m || m.faceDown) return [];
  const rawCands = getLegalChainResponses(s, responderSide, 2, 'monster_summoned');
  const effAtk = getEffectiveStats(m, summonedSide, s).atk;
  const sCard = getCard(m.passcode);
  const trapImm = isWildheartImmune(sCard, s[responderSide], s[summonedSide]);
  return rawCands.filter((cand) => {
    if (cand.passcode === '41420027') return true;
    if (trapImm) return false;
    if (cand.passcode === '04206964') {
      return wasNormalOrFlip && effAtk >= 1000 && !isProtectedByCyberPhoenix(s, summonedSide, m);
    }
    if (cand.passcode === '29401950') {
      return effAtk >= 1500;
    }
    return true;
  });
}

function maybeOpenSummonResponseWindow(
  s: DuelState,
  side: DuelSide,
  slot: number,
  wasNormalOrFlip: boolean,
  flipEffectPending = false
): boolean {
  if (s.winner || s.pendingChoice || s.responseWindow) return false;
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const m = s[side].monsters[slot];
  if (!m || m.faceDown) return false;

  const eligible = getEligibleSummonTraps(s, oppSide, side, slot, wasNormalOrFlip);
  if (eligible.length === 0) return false;

  s.pendingSummon = {
    side,
    slot,
    passcode: m.passcode,
    wasFaceUp: !m.faceDown,
    wasNormalOrFlip,
    summonEffectsPending: true,
    isFlipEffectPending: flipEffectPending,
  };

  if (oppSide === 'opponent' && !s.modifiers.pvpHumanOpponent) {
    const pick = pickBestAiSummonResponse(s, 'opponent', side, slot, eligible);
    if (pick) {
      const [zone, idxStr] = pick.id.split(':');
      const chained = activateCardToChain(s, 'opponent', {
        sourceZone: zone === 'hand' ? 'hand' : 'spellTrap',
        slot: Number(idxStr),
      });
      const top = chained.chain?.[chained.chain.length - 1];
      const minCounterSpeed: SpellSpeed = top?.spellSpeed === 3 ? 3 : 2;
      const playerCounters =
        chained.player.priorityMode !== 'off'
          ? getLegalChainResponses(chained, 'player', minCounterSpeed, 'chain_link')
          : [];
      if (playerCounters.length > 0 && top) {
        chained.responseWindow = {
          id: nextUid('rw'),
          responderSide: 'player',
          triggerEvent: 'chain_link',
          minSpellSpeed: minCounterSpeed,
          prompt: `${chained.opponent.name} activated ${top.cardName}! Chain a response?`,
          candidates: playerCounters,
          summonedSide: side,
          summonedSlot: slot,
          wasNormalOrFlip,
        };
        Object.assign(s, chained);
        return true;
      }
      const resolved = resolveChain(chained);
      Object.assign(s, resolved);
      return true;
    } else {
      s.pendingSummon = null;
    }
    return false;
  }

  if (s[oppSide].priorityMode === 'off') {
    s.pendingSummon = null;
    return false;
  }

  const mCard = getCard(m.passcode);
  s.responseWindow = {
    id: nextUid('rw'),
    responderSide: oppSide,
    triggerEvent: 'monster_summoned',
    minSpellSpeed: 2,
    prompt: `${s[side].name} summoned ${mCard.name} (${getEffectiveStats(m, side, s).atk} ATK). Activate a response?`,
    candidates: eligible,
    summonedSide: side,
    summonedSlot: slot,
    wasNormalOrFlip,
    resumeOpponentTurn: side === 'opponent' && !s.modifiers.pvpHumanOpponent,
    resumeOpponentStage: 'main',
  };
  return true;
}

export function canSpecialSummonFromHand(
  state: DuelState,
  side: DuelSide,
  handIndex: number
): boolean {
  const me = state[side];
  const opp = state[side === 'player' ? 'opponent' : 'player'];
  const item = me.hand[handIndex];
  if (!item || firstEmptyZone(me.monsters) === -1) return false;
  const card = getCard(item.passcode);
  if (me.restrictedNamesThisTurn.includes(card.name)) return false;
  if (card.effectId === 'special_if_opp_only') {
    return countMonsters(me) === 0 && countMonsters(opp) > 0;
  }
  if (card.effectId === 'bubbleman_draw') {
    return me.hand.length === 1;
  }
  return false;
}

export function summonMonster(
  prev: DuelState,
  side: DuelSide,
  handIndex: number,
  mode: 'ATK' | 'SET' | 'SPECIAL',
  tributeSlots: number[] = []
): DuelState {
  if (prev.winner || prev.activeSide !== side || prev.pendingChoice) return prev;
  if (prev.phase !== 'MP1' && prev.phase !== 'MP2') return prev;
  const s = cloneState(prev);
  const me = s[side];
  const opp = s[side === 'player' ? 'opponent' : 'player'];
  const item = me.hand[handIndex];
  if (!item) return prev;
  const card = getCard(item.passcode);
  if (card.category !== 'monster') return prev;

  if (mode === 'SPECIAL') {
    if (!canSpecialSummonFromHand(s, side, handIndex)) return prev;
    const slot = firstEmptyZone(me.monsters);
    if (slot === -1) return prev;
    me.hand.splice(handIndex, 1);
    me.monsters[slot] = {
      uid: nextUid('m'),
      passcode: card.passcode,
      position: 'ATK',
      faceDown: false,
      owner: side,
      controller: side,
      properlySummoned: true,
      atkBonus: 0,
      defBonus: 0,
      attacksMade: 0,
      summonedThisTurn: true,
      positionChangedThisTurn: true,
    };
    recomputeContinuousModifiers(s);
    setFlash(s, 'summon', `SPECIAL SUMMON: ${card.name}!`);
    emitSummonEvent(s, side, slot, card.passcode, 'SPECIAL', false);
    pushLog(s, `${me.name} Special Summoned ${card.name} (${card.atk} ATK)!`);
    triggerOnSummonEffects(s, side, slot, false);
    return s;
  }

  if (me.normalSummonedThisTurn) return prev;
  if (
    card.frame === 'ritual' ||
    card.frame === 'fusion' ||
    card.frame === 'synchro' ||
    card.frame === 'xyz' ||
    card.frame === 'link'
  ) {
    return prev;
  }
  const needed = getRequiredTributes(card, me, opp);
  let chosenTributes = Array.from(new Set(tributeSlots)).filter(
    (idx) => idx >= 0 && idx < 5 && me.monsters[idx] !== null
  );

  if (needed > 0) {
    if (tributeSlots.length > 0) {
      if (chosenTributes.length !== needed) return prev;
    } else {
      const available = me.monsters
        .map((m, idx) => ({ m, idx }))
        .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null)
        .sort(
          (a, b) =>
            getEffectiveStats(a.m, side, s).atk - getEffectiveStats(b.m, side, s).atk
        );
      if (available.length < needed) return prev;
      chosenTributes = available.slice(0, needed).map((x) => x.idx);
    }
  } else {
    chosenTributes = [];
  }

  for (const tIdx of chosenTributes) {
    const tName = me.monsters[tIdx] ? getCard(me.monsters[tIdx]!.passcode).name : 'monster';
    recordDuelEvent(s, side, 'tribute', `${tName} tributed`, {
      side,
      slot: tIdx,
      cardName: tName,
    });
    sendMonsterToGy(s, side, tIdx);
    pushLog(s, `${me.name} tributed ${tName}.`);
  }

  const slot = firstEmptyZone(me.monsters);
  if (slot === -1) return prev;

  me.hand.splice(handIndex, 1);
  me.normalSummonedThisTurn = true;
  me.monsters[slot] = {
    uid: nextUid('m'),
    passcode: card.passcode,
    position: mode === 'SET' ? 'DEF' : 'ATK',
    faceDown: mode === 'SET',
    owner: side,
    controller: side,
    properlySummoned: true,
    atkBonus: 0,
    defBonus: 0,
    attacksMade: 0,
    summonedThisTurn: true,
    positionChangedThisTurn: true,
  };

  recomputeContinuousModifiers(s);
  if (mode === 'SET') {
    emitSummonEvent(s, side, slot, card.passcode, 'NORMAL', true);
    pushLog(s, `${me.name} Set 1 monster face-down.`);
  } else {
    setFlash(s, 'summon', `${card.name}!`);
    emitSummonEvent(s, side, slot, card.passcode, 'NORMAL', false);
    pushLog(s, `${me.name} Summoned ${card.name} (${card.atk} ATK)!`);
    triggerOnSummonEffects(s, side, slot, true);
  }
  return s;
}

export function changeMonsterPosition(prev: DuelState, side: DuelSide, slot: number): DuelState {
  if (prev.winner || prev.activeSide !== side || prev.pendingChoice) return prev;
  if (prev.phase !== 'MP1' && prev.phase !== 'MP2') return prev;
  const s = cloneState(prev);
  const me = s[side];
  const m = me.monsters[slot];
  if (!m || m.summonedThisTurn || m.positionChangedThisTurn) return prev;

  m.positionChangedThisTurn = true;
  const card = getCard(m.passcode);
  if (m.faceDown) {
    m.faceDown = false;
    m.position = 'ATK';
    setFlash(s, 'summon', `FLIP: ${card.name}!`);
    emitSummonEvent(s, side, slot, m.passcode, 'FLIP', false);
    pushLog(s, `${me.name} Flip Summoned ${card.name}!`);
    const hasFlipChoiceEffect = card.effectId === 'man_eater_bug' || card.effectId === 'hane_hane';
    triggerOnSummonEffects(s, side, slot, true, hasFlipChoiceEffect);
  } else {
    m.position = m.position === 'ATK' ? 'DEF' : 'ATK';
    recordDuelEvent(s, side, 'position_change', `${card.name} -> ${m.position}`, {
      side,
      slot,
      uid: m.uid,
      passcode: m.passcode,
      position: m.position,
    });
    pushLog(s, `${me.name} switched ${card.name} to ${m.position} Position.`);
  }
  return s;
}

export function setSpellTrap(prev: DuelState, side: DuelSide, handIndex: number): DuelState {
  if (prev.winner || prev.activeSide !== side || prev.pendingChoice) return prev;
  if (prev.phase !== 'MP1' && prev.phase !== 'MP2') return prev;
  const s = cloneState(prev);
  const me = s[side];
  const item = me.hand[handIndex];
  if (!item) return prev;
  const card = getCard(item.passcode);
  if (card.category === 'monster') return prev;
  const slot = firstEmptyZone(me.spellTraps);
  if (slot === -1) return prev;
  me.hand.splice(handIndex, 1);
  me.spellTraps[slot] = {
    uid: nextUid('st'),
    passcode: card.passcode,
    faceDown: true,
    setThisTurn: true,
  };
  recordDuelEvent(s, side, 'spell_trap_set', `${me.name} Set 1 card`, {
    side,
    slot,
  });
  pushLog(s, `${me.name} Set 1 card face-down.`);
  return s;
}

const PASSCODE_EFFECT_KEY: Record<string, string> = {
  '05318639': 'mst',
  '12580477': 'raigeki',
  '19613556': 'heavy_storm',
  '42703248': 'giant_trunade',
  '69162969': 'lightning_vortex',
  '97169186': 'smashing_ground',
  '71044499': 'nobleman_of_crossout',
  '70368879': 'upstart_goblin',
  '70828912': 'premature_burial',
  '87910978': 'brain_control',
  '45986603': 'snatch_steal',
  '81439173': 'foolish_burial',
  '46411259': 'metamorphosis',
  '56747793': 'united_we_stand',
  '83746708': 'mage_power',
  '22046459': 'megamorph',
  '39996157': 'machine_angel_ritual',
  '98045062': 'enemy_controller',
  '14087893': 'book_of_moon',
  '70046172': 'rush_recklessly',
  '55713623': 'shrink',
  '73915051': 'scapegoat',
};

function getSpellEffectKey(c: TcgCard): string {
  return PASSCODE_EFFECT_KEY[c.passcode] ?? c.effectId;
}

export function canActivateHandSpell(state: DuelState, handIdx: number, side: DuelSide = 'player'): boolean {
  const me = state[side];
  const opp = state[side === 'player' ? 'opponent' : 'player'];
  const item = me.hand[handIdx];
  if (!item) return false;
  const c = getCard(item.passcode);
  if (c.category !== 'spell') return false;
  if (me.restrictedNamesThisTurn.includes(c.name)) return false;
  if (c.spellTrapKind === 'Field') return true;

  switch (getSpellEffectKey(c)) {
    case 'polymerization':
    case 'power_bond':
      return (
        me.monsters.some((m) => m === null) &&
        getAvailableFusions(me, c.effectId === 'power_bond').length > 0
      );
    case 'miracle_fusion':
      return (
        me.monsters.some((m) => m === null) &&
        getAvailableFusions(me, false, true).length > 0
      );
    case 'monster_reborn':
      return (
        me.monsters.some((m) => m === null) &&
        (me.graveyard.some((p, i) => canBeSpecialSummonedFromGy(getCard(p), me.gyMeta[i])) ||
          opp.graveyard.some((p, i) => canBeSpecialSummonedFromGy(getCard(p), opp.gyMeta[i])))
      );
    case 'premature_burial':
      return (
        me.lp > 800 &&
        firstEmptyZone(me.spellTraps) !== -1 &&
        firstEmptyZone(me.monsters) !== -1 &&
        me.graveyard.some((p, i) => canBeSpecialSummonedFromGy(getCard(p), me.gyMeta[i]))
      );
    case 'o_oversoul':
      return (
        me.monsters.some((m) => m === null) &&
        me.graveyard.some((p) => {
          const gc = getCard(p);
          return gc.category === 'monster' && gc.frame === 'normal' && isElementalHero(gc);
        })
      );
    case 'mst':
      return getAllSpellTrapOptionsOnField(state).length > 0;
    case 'r_righteous_justice': {
      const heroCardsCount =
        me.monsters.filter((m) => m && !m.faceDown && isElementalHero(getCard(m.passcode))).length +
        (me.fieldSpell && isElementalHero(getCard(me.fieldSpell)) ? 1 : 0);
      return heroCardsCount > 0 && getAllSpellTrapOptionsOnField(state).length > 0;
    }
    case 'fissure':
    case 'smashing_ground':
    case 'lightning_vortex':
      return (
        opp.monsters.some((m) => m !== null && !m.faceDown) &&
        (getSpellEffectKey(c) !== 'lightning_vortex' || me.hand.length > 1)
      );
    case 'nobleman_of_crossout':
      return (
        me.monsters.some((m) => m && m.faceDown) ||
        opp.monsters.some((m) => m && m.faceDown)
      );
    case 'axe_of_despair':
    case 'united_we_stand':
    case 'mage_power':
    case 'megamorph':
      return (
        firstEmptyZone(me.spellTraps) !== -1 &&
        (me.monsters.some((m) => m !== null && !m.faceDown) ||
          opp.monsters.some((m) => m !== null && !m.faceDown))
      );
    case 'snatch_steal':
      return (
        firstEmptyZone(me.spellTraps) !== -1 &&
        firstEmptyZone(me.monsters) !== -1 &&
        opp.monsters.some((m) => m !== null && !m.faceDown)
      );
    case 'h_heated_heart':
      return me.monsters.some((m) => m !== null && !m.faceDown);
    case 'rush_recklessly':
    case 'shrink':
    case 'book_of_moon':
      return (
        me.monsters.some((m) => m !== null && !m.faceDown) ||
        opp.monsters.some((m) => m !== null && !m.faceDown)
      );
    case 'enemy_controller':
      return opp.monsters.some((m) => m !== null && !m.faceDown);
    case 'scapegoat':
      return !me.normalSummonedThisTurn && me.monsters.filter((m) => m === null).length >= 4;
    case 'pot_of_greed':
      return me.deck.length >= 2;
    case 'graceful_charity':
      return me.deck.length >= 3;
    case 'upstart_goblin':
      return me.deck.length >= 1;
    case 'swords_light':
      return firstEmptyZone(me.spellTraps) !== -1;
    case 'dark_hole':
      return (
        me.monsters.some((m) => m !== null) ||
        opp.monsters.some((m) => m !== null)
      );
    case 'raigeki':
      return opp.monsters.some((m) => m !== null);
    case 'heavy_storm':
    case 'giant_trunade':
      return getAllSpellTrapOptionsOnField(state, side).length > 0;
    case 'rota':
      return me.deck.some((p) => {
        const dc = getCard(p);
        return dc.category === 'monster' && dc.monsterType === 'Warrior' && (dc.level ?? 9) <= 4;
      });
    case 'e_call':
      return me.deck.some((p) => {
        const dc = getCard(p);
        return dc.category === 'monster' && isElementalHero(dc);
      });
    case 'terraforming':
      return me.deck.some((p) => {
        const dc = getCard(p);
        return dc.category === 'spell' && dc.spellTrapKind === 'Field';
      });
    case 'foolish_burial':
      return me.deck.some((p) => getCard(p).category === 'monster');
    case 'change_of_heart':
      return firstEmptyZone(me.monsters) !== -1 && opp.monsters.some((m) => m !== null);
    case 'brain_control':
      return (
        me.lp > 800 &&
        firstEmptyZone(me.monsters) !== -1 &&
        opp.monsters.some((m) => m !== null && !m.faceDown)
      );
    case 'metamorphosis':
      return me.monsters.some((m) => {
        if (!m) return false;
        const mc = getCard(m.passcode);
        const lv = mc.level ?? 4;
        return me.extraDeck.some((ex) => (getCard(ex).level ?? 0) === lv);
      });
    case 'card_destruction':
      return me.hand.length > 1 || opp.hand.length > 0;
    case 'flute_of_summoning_dragon': {
      const lordPresent =
        me.monsters.some((m) => m && !m.faceDown && m.passcode === '17985575') ||
        opp.monsters.some((m) => m && !m.faceDown && m.passcode === '17985575');
      return (
        lordPresent &&
        firstEmptyZone(me.monsters) !== -1 &&
        me.hand.some((h) => getCard(h.passcode).monsterType === 'Dragon')
      );
    }
    case 'black_illusion_ritual': {
      const hasRelinq = me.hand.some((h) => h.passcode === '64631466');
      const hasEmptyZone = firstEmptyZone(me.monsters) !== -1;
      const hasHandTribute = me.hand.some(
        (h, i) => i !== handIdx && getCard(h.passcode).category === 'monster' && h.passcode !== '64631466'
      );
      const hasFieldTribute = me.monsters.some((m) => m !== null);
      return hasRelinq && (hasFieldTribute || (hasEmptyZone && hasHandTribute));
    }
    case 'machine_angel_ritual': {
      const hasEmptyZone = firstEmptyZone(me.monsters) !== -1;
      const hasFieldMonster = me.monsters.some((m) => m !== null);
      const ritualCards = me.hand.filter(
        (h) => getCard(h.passcode).frame === 'ritual' && getCard(h.passcode).name.includes('Cyber Angel')
      );
      if (ritualCards.length === 0) return false;
      return ritualCards.some((ritualInHand) => {
        const needLv = getCard(ritualInHand.passcode).level ?? 6;
        const fieldLv = me.monsters.reduce(
          (sum, m) => (m ? sum + (getCard(m.passcode).level ?? 0) : sum),
          0
        );
        const handLv = me.hand.reduce(
          (sum, h, i) =>
            i !== handIdx && h.uid !== ritualInHand.uid && getCard(h.passcode).category === 'monster'
              ? sum + (getCard(h.passcode).level ?? 0)
              : sum,
          0
        );
        if (hasEmptyZone) return fieldLv + handLv >= needLv;
        return hasFieldMonster && fieldLv + handLv >= needLv;
      });
    }
    case 'toon_world':
      return firstEmptyZone(me.spellTraps) !== -1 && me.lp > 1000;
    case 'toon_table':
      return me.deck.some((p) => getCard(p).name.includes('Toon'));
    default:
      return false;
  }
}

export function canActivateFieldSpellEffect(state: DuelState, side: DuelSide): boolean {
  if (state.winner || state.activeSide !== side || state.pendingChoice) return false;
  if (state.phase !== 'MP1' && state.phase !== 'MP2') return false;
  const me = state[side];
  if (me.fieldSpell !== '47596607' || me.heroCityUsedThisTurn) return false;
  if (firstEmptyZone(me.monsters) === -1) return false;
  return me.gyMeta.some((g) => {
    const c = getCard(g.passcode);
    return g.destroyedByBattle && isElementalHero(c) && canBeSpecialSummonedFromGy(c, g);
  });
}

export function activateFieldSpellEffect(prev: DuelState, side: DuelSide): DuelState {
  if (!canActivateFieldSpellEffect(prev, side)) return prev;
  const s = cloneState(prev);
  const me = s[side];
  const eligible = me.gyMeta
    .map((g, idx) => ({ g, idx, c: getCard(g.passcode) }))
    .filter((x) => x.g.destroyedByBattle && isElementalHero(x.c) && canBeSpecialSummonedFromGy(x.c, x.g));

  if (eligible.length === 0) return prev;
  me.heroCityUsedThisTurn = true;

  if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
    eligible.sort((a, b) => (b.c.atk ?? 0) - (a.c.atk ?? 0));
    const pick = eligible[0];
    removeGyByIndex(me, pick.idx);
    const slot = firstEmptyZone(me.monsters);
    if (slot === -1) return prev;
    me.monsters[slot] = {
      uid: nextUid('hc'),
      passcode: pick.c.passcode,
      position: 'ATK',
      faceDown: false,
      owner: side,
      controller: side,
      properlySummoned: true,
      atkBonus: 0,
      defBonus: 0,
      attacksMade: 0,
      summonedThisTurn: true,
      positionChangedThisTurn: true,
    };
    setFlash(s, 'spell', `HERO CITY: ${pick.c.name}!`);
    pushLog(s, `${me.name} activated Skyscraper 2 - Hero City to Special Summon ${pick.c.name}!`);
    triggerOnSummonEffects(s, side, slot, false);
    return s;
  }

  s.pendingChoice = {
    id: nextUid('choice'),
    side,
    kind: 'hero_city',
    sourcePasscode: '47596607',
    title: 'Skyscraper 2 - Hero City',
    prompt: 'Select 1 "Elemental HERO" monster in your Graveyard that was destroyed by battle to Special Summon.',
    minSelect: 1,
    maxSelect: 1,
    optional: false,
    searchable: true,
    options: eligible.map((x) => ({
      id: `gy_me:${x.idx}`,
      passcode: x.c.passcode,
      sourceLabel: 'Your GY (Battle Destroyed)',
    })),
  };
  return s;
}

export function canActivateMonsterIgnition(state: DuelState, side: DuelSide, slot: number): boolean {
  if (state.winner || state.activeSide !== side || state.pendingChoice) return false;
  if (state.phase !== 'MP1' && state.phase !== 'MP2') return false;
  if (isSkillDrainActive(state)) return false;
  const m = state[side].monsters[slot];
  if (!m || m.faceDown) return false;
  const c = getCard(m.passcode);
  if (state[side].restrictedNamesThisTurn.includes(c.name)) return false;
  if (c.effectId === 'breaker_counter' && (m.spellCounters ?? 0) > 0) {
    return getAllSpellTrapOptionsOnField(state, side).length > 0;
  }
  if (c.effectId === 'relinquished_absorb' && !m.relinquishedUsedThisTurn && !m.equippedStats) {
    const opp = state[side === 'player' ? 'opponent' : 'player'];
    return opp.monsters.some((om) => om !== null);
  }
  if (c.passcode === '69015963') {
    const me = state[side];
    return me.lp > 5000 && firstEmptyZone(me.monsters) !== -1 && me.extraDeck.length > 0;
  }
  if (c.passcode === '76986005') {
    return !state[side].noEffectDamageThisTurn;
  }
  if (c.passcode === '46384672' || c.passcode === '73879377') {
    const me = state[side];
    if (me.usedMonsterEffectsThisTurn?.[m.uid]) return false;
    const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
    const oppFaceUp = state[oppSide].monsters.filter((om): om is FieldMonster => om !== null && !om.faceDown);
    if (oppFaceUp.length === 0) return false;
    return me.hand.some((h) => {
      const hc = getCard(h.passcode);
      if (hc.category !== 'monster') return false;
      return oppFaceUp.some((om) => getEffectiveStats(om, oppSide, state).atk <= (hc.atk ?? 0));
    });
  }
  return false;
}

export function activateMonsterIgnition(prev: DuelState, side: DuelSide, slot: number): DuelState {
  if (!canActivateMonsterIgnition(prev, side, slot)) return prev;
  const s = cloneState(prev);
  const me = s[side];
  const m = me.monsters[slot]!;
  const c = getCard(m.passcode);
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = s[oppSide];

  // Cyber Kirin (76986005): Tribute self -> make effect damage you take this turn 0
  if (c.passcode === '76986005') {
    sendMonsterToGy(s, side, slot);
    me.noEffectDamageThisTurn = true;
    setFlash(s, 'spell', 'CYBER KIRIN SHIELD!');
    pushLog(s, `${me.name} Tributed Cyber Kirin — all effect damage this turn becomes 0!`);
    return s;
  }

  // Armed Dragon LV5 (46384672) / Armed Dragon LV7 (73879377)
  if (c.passcode === '46384672' || c.passcode === '73879377') {
    if (!me.usedMonsterEffectsThisTurn) me.usedMonsterEffectsThisTurn = {};
    const oppFaceUp = opp.monsters
      .map((om, idx) => ({ om, idx, atk: om ? getEffectiveStats(om, oppSide, s).atk : 99999 }))
      .filter((x): x is { om: FieldMonster; idx: number; atk: number } => x.om !== null && !x.om.faceDown);
    const validHandMonsters = me.hand
      .map((h, hIdx) => ({ h, hIdx, hc: getCard(h.passcode) }))
      .filter(
        (x) =>
          x.hc.category === 'monster' &&
          oppFaceUp.some((om) => om.atk <= (x.hc.atk ?? 0))
      );
    if (validHandMonsters.length === 0) return prev;
    me.usedMonsterEffectsThisTurn[m.uid] = true;

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      // AI picks the monster discard that cleanly eliminates the strongest threat(s) while keeping higher value cards if unneeded
      validHandMonsters.sort((a, b) => (a.hc.atk ?? 0) - (b.hc.atk ?? 0));
      let bestPick = validHandMonsters[validHandMonsters.length - 1];
      let bestGain = -1;
      for (const hm of validHandMonsters) {
        const killable = oppFaceUp.filter((t) => t.atk <= (hm.hc.atk ?? 0));
        const val =
          c.passcode === '73879377'
            ? killable.reduce((sum, t) => sum + t.atk, 0) - (hm.hc.atk ?? 0) * 0.25
            : Math.max(...killable.map((t) => t.atk)) - (hm.hc.atk ?? 0) * 0.25;
        if (val > bestGain) {
          bestGain = val;
          bestPick = hm;
        }
      }
      const [sent] = me.hand.splice(bestPick.hIdx, 1);
      addCardToGy(me, sent.passcode);
      const maxKillAtk = getCard(sent.passcode).atk ?? 0;
      if (c.passcode === '73879377') {
        for (let i = 0; i < 5; i++) {
          const om = opp.monsters[i];
          if (om && !om.faceDown && getEffectiveStats(om, oppSide, s).atk <= maxKillAtk) {
            sendMonsterToGy(s, oppSide, i);
          }
        }
        setFlash(s, 'spell', 'ARMED DRAGON LV7!');
        pushLog(s, `${me.name} discarded ${getCard(sent.passcode).name} for Armed Dragon LV7 to wipe monsters <= ${maxKillAtk} ATK!`);
      } else {
        const killTargets = oppFaceUp
          .filter((t) => t.atk <= maxKillAtk)
          .sort((a, b) => b.atk - a.atk);
        if (killTargets.length > 0) {
          const k = killTargets[0];
          const kName = getCard(k.om.passcode).name;
          sendMonsterToGy(s, oppSide, k.idx);
          setFlash(s, 'spell', `ARMED DRAGON LV5: ${kName}!`);
          pushLog(s, `${me.name} discarded ${getCard(sent.passcode).name} for Armed Dragon LV5 to destroy ${kName}!`);
        }
      }
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'hand_discard',
      sourcePasscode: c.passcode,
      title: `${c.name} — Send Monster to GY`,
      prompt:
        c.passcode === '73879377'
          ? 'Send 1 monster from your hand to the GY; destroy all face-up opponent monsters with ATK <= that monster.'
          : 'Send 1 monster from your hand to the GY to destroy 1 face-up opponent monster with ATK <= that monster.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: validHandMonsters.map((x) => ({
        id: `hand:${x.hIdx}`,
        passcode: x.h.passcode,
        sourceLabel: 'Your Hand',
        zoneMeta: `ATK ${x.hc.atk ?? 0}`,
      })),
      context: {
        effectTag: c.passcode === '73879377' ? 'armed_dragon_lv7_discard' : 'armed_dragon_lv5_discard',
        fieldSlot: slot,
      },
    };
    return s;
  }

  // Cyber-Stein (Pay 5000 LP; Special Summon 1 Fusion from Extra Deck — NOT properly Fusion Summoned!)
  if (c.passcode === '69015963') {
    const mSlot = firstEmptyZone(me.monsters);
    if (mSlot === -1 || me.lp <= 5000 || me.extraDeck.length === 0) return prev;
    dealDamage(s, side, 5000, 'Cyber-Stein');
    if (s.winner) return s;

    const uniqueEx = Array.from(new Set(me.extraDeck));
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      uniqueEx.sort((a, b) => (getCard(b).atk ?? 0) - (getCard(a).atk ?? 0));
      const pickCode = uniqueEx[0];
      const idx = me.extraDeck.indexOf(pickCode);
      if (idx !== -1) me.extraDeck.splice(idx, 1);
      me.monsters[mSlot] = {
        uid: nextUid('cs'),
        passcode: pickCode,
        position: 'ATK',
        faceDown: false,
        owner: side,
        controller: side,
        properlySummoned: false,
        atkBonus: 0,
        defBonus: 0,
        attacksMade: 0,
        summonedThisTurn: true,
        positionChangedThisTurn: true,
      };
      setFlash(s, 'fusion', `CYBER-STEIN: ${getCard(pickCode).name}!`);
      pushLog(s, `${me.name} paid 5000 LP for Cyber-Stein to Special Summon ${getCard(pickCode).name}!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: '69015963',
      title: 'Cyber-Stein — Special Summon Fusion',
      prompt: 'Paid 5000 LP. Choose 1 Fusion Monster from your Extra Deck to Special Summon.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: uniqueEx.map((code) => ({
        id: `extra:${code}`,
        passcode: code,
        sourceLabel: 'Extra Deck',
        zoneMeta: `${getCard(code).atk ?? 0} ATK`,
      })),
      context: { effectTag: 'cyber_stein' },
    };
    return s;
  }

  if (c.effectId === 'relinquished_absorb') {
    const oppTargets = opp.monsters
      .map((om, idx) => ({ om, idx }))
      .filter((x): x is { om: FieldMonster; idx: number } => x.om !== null);
    if (oppTargets.length === 0) return prev;
    m.relinquishedUsedThisTurn = true;

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      oppTargets.sort(
        (a, b) => getEffectiveStats(b.om, oppSide, s).atk - getEffectiveStats(a.om, oppSide, s).atk
      );
      const pick = oppTargets[0];
      const baseCard = getCard(pick.om.passcode);
      const st = { atk: baseCard.atk ?? 0, def: baseCard.def ?? 0 };
      const absorbedOwner = pick.om.owner ?? oppSide;
      s[oppSide].monsters[pick.idx] = null;
      cleanupLinkedCardsForMonster(s, pick.om.uid);
      m.equippedStats = { atk: st.atk, def: st.def, name: baseCard.name, passcode: baseCard.passcode, ownerSide: absorbedOwner };
      setFlash(s, 'spell', `ABSORBED ${baseCard.name}!`);
      pushLog(s, `Relinquished absorbed ${baseCard.name} (${st.atk} ATK / ${st.def} DEF)!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: '64631466',
      title: 'Relinquished — Absorb Monster',
      prompt: 'Choose 1 monster your opponent controls to equip & absorb its ATK/DEF.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: oppTargets.map((t) => ({
        id: `mon:${oppSide}:${t.idx}`,
        passcode: t.om.faceDown ? '40640057' : t.om.passcode,
        sourceLabel: `Opponent M${t.idx + 1}`,
        zoneMeta: t.om.faceDown
          ? 'Set Face-Down Monster'
          : `${getCard(t.om.passcode).name} (ATK ${getCard(t.om.passcode).atk ?? 0})`,
      })),
      context: { effectTag: 'relinquished_absorb', fieldSlot: slot },
    };
    return s;
  }

  const opts = getAllSpellTrapOptionsOnField(s, side);
  if (opts.length === 0) return prev;
  m.spellCounters = Math.max(0, (m.spellCounters ?? 0) - 1);

  if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
    const oppOpts = opts.filter((o) => o.id.startsWith('field:player') || o.id.startsWith('st:player'));
    const pick = oppOpts[0] ?? opts[0];
    applySpellTrapDestroyOption(s, pick.id);
    pushLog(s, `Breaker removed 1 Spell Counter to destroy 1 Spell/Trap!`);
    return s;
  }

  s.pendingChoice = {
    id: nextUid('choice'),
    side,
    kind: 'field_target',
    sourcePasscode: '71413901',
    title: 'Breaker the Magical Warrior — Target Spell/Trap',
    prompt: 'Removed 1 Spell Counter. Choose 1 Spell/Trap Card on the field to destroy.',
    minSelect: 1,
    maxSelect: 1,
    optional: false,
    searchable: false,
    options: opts,
    context: { effectTag: 'destroy_st' },
  };
  return s;
}

function applySpellTrapDestroyOption(s: DuelState, optId: string): void {
  if (optId.startsWith('field:')) {
    const targetSide = optId.split(':')[1] as DuelSide;
    const d = s[targetSide];
    if (d.fieldSpell) {
      const deadCode = d.fieldSpell;
      const deadName = getCard(deadCode).name;
      addCardToGy(d, deadCode);
      d.fieldSpell = null;
      recordDuelEvent(s, targetSide, 'destroy_st', `${deadName} destroyed`, {
        side: targetSide,
        passcode: deadCode,
        isField: true,
      });
      pushLog(s, `${deadName} was destroyed!`);
    }
  } else if (optId.startsWith('st:')) {
    const [, sideStr, idxStr] = optId.split(':');
    const targetSide = sideStr as DuelSide;
    const slotIdx = Number(idxStr);
    destroySpellTrapSlot(s, targetSide, slotIdx);
    pushLog(s, `1 Spell/Trap Card on ${s[targetSide].name}'s field was destroyed!`);
  }
}

function checkAiSpellCounter(
  s: DuelState,
  side: DuelSide,
  handIndex: number,
  chosenFusionPasscode?: string
): DuelState | null {
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const item = s[side].hand[handIndex];
  if (!item) return null;
  const extraPayload = chosenFusionPasscode ? { chosenFusionPasscode } : undefined;

  if (side === 'opponent' || s.modifiers.pvpHumanOpponent) {
    if ((s[oppSide].priorityMode ?? 'auto') !== 'off') {
      const chained = activateCardToChain(s, side, {
        sourceZone: 'hand',
        slot: handIndex,
        extraPayload,
      });
      const cands = getLegalChainResponses(chained, oppSide, 2, 'chain_link');
      if (cands.length > 0) {
        chained.responseWindow = {
          id: nextUid('rw'),
          responderSide: oppSide,
          triggerEvent: 'chain_link',
          minSpellSpeed: 2,
          prompt: `${s[side].name} activated ${getCard(item.passcode).name}! Chain a card or effect?`,
          candidates: cands,
          resumeOpponentTurn: side === 'opponent' && !s.modifiers.pvpHumanOpponent,
          resumeOpponentStage: 'turn_main',
        };
        return chained;
      }
    }
    return null;
  }

  if (isTrapNegatedOnField(s)) return null;
  const opp = s.opponent;
  const key = getSpellEffectKey(getCard(item.passcode));
  const highImpact =
    key === 'raigeki' ||
    key === 'dark_hole' ||
    key === 'heavy_storm' ||
    key === 'polymerization' ||
    key === 'power_bond' ||
    key === 'miracle_fusion' ||
    key === 'monster_reborn' ||
    key === 'change_of_heart' ||
    key === 'pot_of_greed' ||
    key === 'graceful_charity' ||
    key === 'brain_control' ||
    key === 'snatch_steal' ||
    key === 'lightning_vortex';
  if (!highImpact) return null;

  const jamIdx = opp.spellTraps.findIndex(
    (st) => st && st.faceDown && !st.setThisTurn && st.passcode === '77414722'
  );
  if (jamIdx !== -1 && opp.hand.length > 0) {
    let chained = activateCardToChain(s, side, { sourceZone: 'hand', slot: handIndex, extraPayload });
    chained = activateCardToChain(chained, 'opponent', { sourceZone: 'spellTrap', slot: jamIdx });
    if ((s[side].priorityMode ?? 'auto') !== 'off') {
      const cands = getLegalChainResponses(chained, side, 3);
      if (cands.length > 0) {
        chained.responseWindow = {
          id: nextUid('rw'),
          responderSide: side,
          triggerEvent: 'chain_link',
          minSpellSpeed: 3,
          prompt: `${opp.name} chained Magic Jammer! Respond with a Counter Trap?`,
          candidates: cands,
        };
        return chained;
      }
    }
    return resolveChain(chained);
  }
  const solIdx = opp.spellTraps.findIndex(
    (st) => st && st.faceDown && !st.setThisTurn && st.passcode === '41420027'
  );
  if (
    solIdx !== -1 &&
    opp.lp >= 2000 &&
    (key === 'raigeki' || key === 'dark_hole' || key === 'power_bond' || key === 'monster_reborn' || key === 'change_of_heart')
  ) {
    let chained = activateCardToChain(s, side, { sourceZone: 'hand', slot: handIndex, extraPayload });
    chained = activateCardToChain(chained, 'opponent', { sourceZone: 'spellTrap', slot: solIdx });
    if ((s[side].priorityMode ?? 'auto') !== 'off') {
      const cands = getLegalChainResponses(chained, side, 3);
      if (cands.length > 0) {
        chained.responseWindow = {
          id: nextUid('rw'),
          responderSide: side,
          triggerEvent: 'chain_link',
          minSpellSpeed: 3,
          prompt: `${opp.name} chained Solemn Judgment! Respond with a Counter Trap?`,
          candidates: cands,
        };
        return chained;
      }
    }
    return resolveChain(chained);
  }
  return null;
}

export function activateSpellFromHand(
  prev: DuelState,
  side: DuelSide,
  handIndex: number,
  chosenFusionPasscode?: string,
  skipCounterCheck = false
): DuelState {
  if (prev.winner || prev.activeSide !== side || prev.pendingChoice) return prev;
  if (prev.phase !== 'MP1' && prev.phase !== 'MP2') return prev;
  const s = cloneState(prev);
  const me = s[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = s[oppSide];
  const item = me.hand[handIndex];
  if (!item) return prev;
  const card = getCard(item.passcode);
  if (card.category !== 'spell') return prev;
  if (!canActivateHandSpell(s, handIndex, side)) return prev;

  if (!skipCounterCheck) {
    const countered = checkAiSpellCounter(s, side, handIndex, chosenFusionPasscode);
    if (countered) return countered;
  }

  // Field spells
  if (card.spellTrapKind === 'Field') {
    const previousField = me.fieldSpell;
    if (me.fieldSpell) addCardToGy(me, me.fieldSpell);
    me.hand.splice(handIndex, 1);
    me.fieldSpell = card.passcode;
    me.heroCityUsedThisTurn = false;
    setFlash(s, 'spell', `FIELD: ${card.name}!`);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    recordDuelEvent(s, side, 'field_spell', `Field Spell: ${card.name}`, {
      side,
      passcode: card.passcode,
      cardName: card.name,
      previousField,
      fieldEnvironmentId: resolveFieldEnvironmentId(card),
    });
    pushLog(s, `${me.name} activated Field Spell: ${card.name}!`);
    return s;
  }

  // Fusion spells (Polymerization / Power Bond / Miracle Fusion)
  if (
    card.effectId === 'polymerization' ||
    card.effectId === 'power_bond' ||
    card.effectId === 'miracle_fusion'
  ) {
    const isPowerBond = card.effectId === 'power_bond';
    const isMiracle = card.effectId === 'miracle_fusion';
    const available = getAvailableFusions(me, isPowerBond, isMiracle);
    const targetFusion =
      chosenFusionPasscode && available.includes(chosenFusionPasscode)
        ? chosenFusionPasscode
        : available[0];
    if (!targetFusion) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    const sources = findFusionMaterialSources(me, targetFusion, isMiracle);
    if (!sources) return prev;

    if (isMiracle) {
      for (const fi of sources.fieldIdx) {
        const m = me.monsters[fi];
        if (m) {
          me.monsters[fi] = null;
          me.banished.push(m.passcode);
          cleanupLinkedCardsForMonster(s, m.uid);
        }
      }
      const sortedGy = [...sources.gyIdx].sort((a, b) => b - a);
      for (const gi of sortedGy) {
        const removed = removeGyByIndex(me, gi);
        if (removed) me.banished.push(removed);
      }
    } else {
      for (const fi of sources.fieldIdx) {
        sendMonsterToGy(s, side, fi);
      }
      const sortedHand = [...sources.handIdx].sort((a, b) => b - a);
      for (const hi of sortedHand) {
        const [removed] = me.hand.splice(hi, 1);
        addCardToGy(me, removed.passcode);
      }
    }

    const exIdx = me.extraDeck.indexOf(targetFusion);
    if (exIdx !== -1) me.extraDeck.splice(exIdx, 1);

    const slot = firstEmptyZone(me.monsters);
    if (slot === -1) return prev;
    const fCard = getCard(targetFusion);
    const bonus = isPowerBond ? fCard.atk ?? 0 : 0;
    me.monsters[slot] = {
      uid: nextUid('fm'),
      passcode: targetFusion,
      position: 'ATK',
      faceDown: false,
      owner: side,
      controller: side,
      properlySummoned: true,
      atkBonus: bonus,
      defBonus: 0,
      attacksMade: 0,
      summonedThisTurn: true,
      positionChangedThisTurn: true,
      powerBondRecoil: isPowerBond ? bonus : undefined,
    };
    setFlash(s, 'fusion', `FUSION: ${fCard.name}!`);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    recordDuelEvent(s, side, 'fusion_converge', `Fusion Summon: ${fCard.name}`, {
      side,
      slot,
      spellPasscode: card.passcode,
      fusionPasscode: targetFusion,
      cardName: fCard.name,
      materialCount: sources.fieldIdx.length + sources.handIdx.length + sources.gyIdx.length,
    });
    emitSummonEvent(s, side, slot, targetFusion, 'FUSION', false);
    pushLog(
      s,
      `${me.name} activated ${card.name} and Fusion Summoned ${fCard.name} (${
        (fCard.atk ?? 0) + bonus
      } ATK)!`
    );
    triggerOnSummonEffects(s, side, slot, false);
    return s;
  }

  // Monster Reborn ("Target 1 monster in either GY; Special Summon it.")
  if (card.effectId === 'monster_reborn') {
    const gyOpts: SelectionOption[] = [
      ...me.graveyard
        .map((p, i) => ({ p, i, c: getCard(p), g: me.gyMeta[i] }))
        .filter((x) => canBeSpecialSummonedFromGy(x.c, x.g))
        .map((x) => ({
          id: `gy_me:${x.i}`,
          passcode: x.p,
          sourceLabel: 'Your GY',
        })),
      ...opp.graveyard
        .map((p, i) => ({ p, i, c: getCard(p), g: opp.gyMeta[i] }))
        .filter((x) => canBeSpecialSummonedFromGy(x.c, x.g))
        .map((x) => ({
          id: `gy_opp:${x.i}`,
          passcode: x.p,
          sourceLabel: `${opp.name}'s GY`,
        })),
    ];
    if (gyOpts.length === 0) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      gyOpts.sort((a, b) => (getCard(b.passcode).atk ?? 0) - (getCard(a.passcode).atk ?? 0));
      resolveGyReviveOption(s, side, gyOpts[0].id, 'Monster Reborn');
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'gy_revive',
      sourcePasscode: card.passcode,
      title: 'Monster Reborn — Select Target',
      prompt: 'Choose 1 monster in either Graveyard to Special Summon to your field.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: gyOpts,
      context: { effectTag: 'monster_reborn' },
    };
    return s;
  }

  // O - Oversoul ("Target 1 'Elemental HERO' Normal Monster in your GY; Special Summon that target.")
  if (card.effectId === 'o_oversoul') {
    const gyOpts = me.graveyard
      .map((p, i) => ({ p, i, c: getCard(p) }))
      .filter((x) => x.c.category === 'monster' && x.c.frame === 'normal' && isElementalHero(x.c))
      .map((x) => ({
        id: `gy_me:${x.i}`,
        passcode: x.p,
        sourceLabel: 'Your GY',
      }));
    if (gyOpts.length === 0) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      gyOpts.sort((a, b) => (getCard(b.passcode).atk ?? 0) - (getCard(a.passcode).atk ?? 0));
      resolveGyReviveOption(s, side, gyOpts[0].id, 'O - Oversoul');
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'gy_revive',
      sourcePasscode: card.passcode,
      title: 'O - Oversoul — Select Elemental HERO',
      prompt: 'Choose 1 "Elemental HERO" Normal Monster in your Graveyard to Special Summon.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: gyOpts,
      context: { effectTag: 'o_oversoul' },
    };
    return s;
  }

  // Mystical Space Typhoon ("Target 1 Spell/Trap on the field; destroy that target.")
  if (card.effectId === 'mst') {
    const stOpts = getAllSpellTrapOptionsOnField(s, side);
    if (stOpts.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const playerOpts = stOpts.filter((o) => o.id.startsWith('field:player') || o.id.startsWith('st:player'));
      const pick =
        playerOpts.find((o) => o.id === 'field:player') ??
        playerOpts.find((o) => o.zoneMeta?.includes('Swords') || o.zoneMeta?.includes('Call')) ??
        playerOpts[0] ??
        stOpts[0];
      applySpellTrapDestroyOption(s, pick.id);
      setFlash(s, 'spell', 'MST!');
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'Mystical Space Typhoon — Select Target',
      prompt: 'Choose 1 Spell/Trap Card on the field to destroy.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: stOpts,
      context: { effectTag: 'destroy_st' },
    };
    return s;
  }

  // R - Righteous Justice
  if (card.effectId === 'r_righteous_justice') {
    const heroCount =
      me.monsters.filter((m) => m && !m.faceDown && isElementalHero(getCard(m.passcode))).length +
      (me.fieldSpell && isElementalHero(getCard(me.fieldSpell)) ? 1 : 0);
    const stOpts = getAllSpellTrapOptionsOnField(s, side);
    if (heroCount <= 0 || stOpts.length === 0) return prev;
    const count = Math.min(heroCount, stOpts.length);
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const playerOpts = stOpts.filter((o) => o.id.startsWith('field:player') || o.id.startsWith('st:player'));
      for (const target of playerOpts.slice(0, count)) {
        applySpellTrapDestroyOption(s, target.id);
      }
      setFlash(s, 'spell', 'R - RIGHTEOUS JUSTICE!');
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'R - Righteous Justice',
      prompt: `Select ${count} Spell/Trap Card${count > 1 ? 's' : ''} on the field to destroy (matching your ${heroCount} Elemental HERO card${heroCount > 1 ? 's' : ''}).`,
      minSelect: count,
      maxSelect: count,
      optional: false,
      searchable: false,
      options: stOpts,
      context: { effectTag: 'destroy_st' },
    };
    return s;
  }

  // Fissure ("Destroy the 1 face-up monster your opponent controls that has the lowest ATK (your choice, if tied).")
  if (card.effectId === 'fissure') {
    const faceUp = opp.monsters
      .map((m, idx) => ({ m, idx, atk: m ? getEffectiveStats(m, oppSide, s).atk : 999999 }))
      .filter((x): x is { m: FieldMonster; idx: number; atk: number } => x.m !== null && !x.m.faceDown);
    if (faceUp.length === 0) return prev;
    const minAtk = Math.min(...faceUp.map((x) => x.atk));
    const tied = faceUp.filter((x) => x.atk === minAtk);

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (tied.length === 1 || (side === 'opponent' && !s.modifiers.pvpHumanOpponent)) {
      const target = tied[0];
      const tName = getCard(target.m.passcode).name;
      sendMonsterToGy(s, oppSide, target.idx);
      setFlash(s, 'spell', `FISSURE: ${tName}!`);
      pushLog(s, `${me.name}'s Fissure destroyed ${tName}!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'Fissure — Choose Tied Monster',
      prompt: `Multiple enemy monsters are tied for lowest ATK (${minAtk}). Choose which one to destroy.`,
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: tied.map((t) => ({
        id: `mon:${oppSide}:${t.idx}`,
        passcode: t.m.passcode,
        sourceLabel: `Opponent M${t.idx + 1}`,
        zoneMeta: `ATK ${t.atk}`,
      })),
      context: { effectTag: 'destroy_monster' },
    };
    return s;
  }

  // Axe of Despair (Equip Spell stays in Spell/Trap Zone!)
  if (card.effectId === 'axe_of_despair') {
    const equipSlot = firstEmptyZone(me.spellTraps);
    if (equipSlot === -1) return prev;
    const targets = [
      ...me.monsters
        .map((m, idx) => ({ m, idx, targetSide: side }))
        .filter((x): x is { m: FieldMonster; idx: number; targetSide: DuelSide } => x.m !== null && !x.m.faceDown),
      ...opp.monsters
        .map((m, idx) => ({ m, idx, targetSide: oppSide }))
        .filter((x): x is { m: FieldMonster; idx: number; targetSide: DuelSide } => x.m !== null && !x.m.faceDown),
    ];
    if (targets.length === 0) return prev;

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const myTargets = targets.filter((t) => t.targetSide === 'opponent');
      if (myTargets.length === 0) return prev;
      myTargets.sort((a, b) => getEffectiveStats(b.m, 'opponent', s).atk - getEffectiveStats(a.m, 'opponent', s).atk);
      me.hand.splice(handIndex, 1);
      me.spellTraps[equipSlot] = {
        uid: nextUid('eq'),
        passcode: card.passcode,
        faceDown: false,
        setThisTurn: false,
        equippedToUid: myTargets[0].m.uid,
      };
      emitSpellTrapEvent(s, side, card, { slot: equipSlot, fromHand: true });
      recordDuelEvent(s, side, 'equip_attach', `${card.name} -> ${getCard(myTargets[0].m.passcode).name}`, {
        side,
        slot: equipSlot,
        passcode: card.passcode,
        cardName: card.name,
        targetUid: myTargets[0].m.uid,
        targetSide: myTargets[0].targetSide,
        targetSlot: myTargets[0].idx,
      });
      const mName = getCard(myTargets[0].m.passcode).name;
      setFlash(s, 'spell', `${mName} +1000 ATK!`);
      pushLog(s, `${me.name} equipped Axe of Despair to ${mName} (+1000 ATK)!`);
      return s;
    }

    me.hand.splice(handIndex, 1);
    me.spellTraps[equipSlot] = {
      uid: nextUid('eq'),
      passcode: card.passcode,
      faceDown: false,
      setThisTurn: false,
    };
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'Axe of Despair — Select Monster to Equip',
      prompt: 'Choose 1 face-up monster on the field to equip with Axe of Despair (+1000 ATK).',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: targets.map((t) => ({
        id: `equip:${t.targetSide}:${t.idx}`,
        passcode: t.m.passcode,
        sourceLabel: `${t.targetSide === side ? 'Your' : 'Opponent'} M${t.idx + 1}`,
        zoneMeta: `ATK ${getEffectiveStats(t.m, t.targetSide, s).atk}`,
      })),
      context: { effectTag: 'equip_axe', spellSlot: equipSlot },
    };
    return s;
  }

  // H - Heated Heart
  if (card.effectId === 'h_heated_heart') {
    const myTargets = me.monsters
      .map((m, idx) => ({ m, idx }))
      .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null && !x.m.faceDown);
    if (myTargets.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      myTargets.sort((a, b) => getEffectiveStats(b.m, side, s).atk - getEffectiveStats(a.m, side, s).atk);
      myTargets[0].m.tempAtkBonusThisTurn = (myTargets[0].m.tempAtkBonusThisTurn ?? 0) + 500;
      myTargets[0].m.piercingThisTurn = true;
      pushLog(s, `${me.name} activated H - Heated Heart on ${getCard(myTargets[0].m.passcode).name}!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'H - Heated Heart — Select Monster',
      prompt: 'Choose 1 face-up monster you control (+500 ATK & Piercing until End Phase).',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: myTargets.map((t) => ({
        id: `mon:${side}:${t.idx}`,
        passcode: t.m.passcode,
        sourceLabel: `Your M${t.idx + 1}`,
        zoneMeta: `ATK ${getEffectiveStats(t.m, side, s).atk}`,
      })),
      context: { effectTag: 'heated_heart' },
    };
    return s;
  }

  // Pot of Greed
  if (card.effectId === 'pot_of_greed') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    setFlash(s, 'spell', 'POT OF GREED (+2)!');
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    pushLog(s, `${me.name} activated Pot of Greed and drew 2 cards!`);
    drawCards(s, side, 2);
    return s;
  }

  // Graceful Charity ("Draw 3 cards, then discard 2 cards.")
  if (card.effectId === 'graceful_charity') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    drawCards(s, side, 3);
    if (s.winner) return s;

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      for (let d = 0; d < 2 && me.hand.length > 0; d++) {
        let dropIdx = 0;
        let lowScore = 99999;
        me.hand.forEach((h, idx) => {
          const c = getCard(h.passcode);
          const sc =
            c.category === 'spell' && (c.effectId === 'polymerization' || c.effectId === 'power_bond')
              ? 2400
              : c.category === 'monster'
                ? (c.atk ?? 0)
                : 1500;
          if (sc < lowScore) {
            lowScore = sc;
            dropIdx = idx;
          }
        });
        const [dropped] = me.hand.splice(dropIdx, 1);
        addCardToGy(me, dropped.passcode);
      }
      setFlash(s, 'spell', 'GRACEFUL CHARITY!');
      pushLog(s, `${me.name} activated Graceful Charity (drew 3, discarded 2).`);
      return s;
    }

    const needDiscard = Math.min(2, me.hand.length);
    if (needDiscard > 0) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'hand_discard',
        sourcePasscode: card.passcode,
        title: 'Graceful Charity — Discard 2 Cards',
        prompt: `You drew 3 cards. Choose ${needDiscard} card${needDiscard > 1 ? 's' : ''} from your hand to discard.`,
        minSelect: needDiscard,
        maxSelect: needDiscard,
        optional: false,
        searchable: false,
        options: me.hand.map((h, idx) => ({
          id: `hand:${idx}`,
          passcode: h.passcode,
          sourceLabel: 'Your Hand',
        })),
      };
    }
    return s;
  }

  // Dark Hole
  if (card.effectId === 'dark_hole') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    for (let i = 0; i < 5; i++) {
      if (me.monsters[i]) sendMonsterToGy(s, side, i);
      if (opp.monsters[i]) sendMonsterToGy(s, oppSide, i);
    }
    setFlash(s, 'spell', 'DARK HOLE!');
    pushLog(s, `${me.name} activated Dark Hole! All monsters were destroyed!`);
    return s;
  }

  // Deck Searchers: ROTA / E - Emergency Call / Terraforming
  if (card.effectId === 'rota' || card.effectId === 'e_call' || card.effectId === 'terraforming') {
    const eligible = me.deck
      .map((p, idx) => ({ p, idx, c: getCard(p) }))
      .filter((x) => {
        if (card.effectId === 'e_call') return x.c.category === 'monster' && isElementalHero(x.c);
        if (card.effectId === 'terraforming') return x.c.category === 'spell' && x.c.spellTrapKind === 'Field';
        return x.c.category === 'monster' && x.c.monsterType === 'Warrior' && (x.c.level ?? 9) <= 4;
      });
    if (eligible.length === 0) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    recordDuelEvent(s, side, 'search', `${card.name} searched Deck`, { side, passcode: card.passcode });

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const mode = card.effectId === 'e_call' ? 'e_call' : card.effectId === 'terraforming' ? 'terraforming' : 'rota';
      const pick = pickBestSearchCard(s, 'opponent', eligible.map((e) => e.idx), mode);
      const [found] = me.deck.splice(pick, 1);
      me.deck = shuffle(me.deck);
      me.hand.push({ uid: nextUid('h'), passcode: found });
      setFlash(s, 'spell', `ADDED ${getCard(found).name}!`);
      pushLog(s, `${me.name}'s ${card.name} added ${getCard(found).name} to hand!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'deck_search',
      sourcePasscode: card.passcode,
      title: `${card.name} — Select Card from Deck`,
      prompt:
        card.effectId === 'e_call'
          ? 'Choose 1 "Elemental HERO" monster from your Deck to add to your hand.'
          : card.effectId === 'terraforming'
            ? 'Choose 1 Field Spell Card from your Deck to add to your hand.'
            : 'Choose 1 Level 4 or lower Warrior monster from your Deck to add to your hand.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: eligible.map((e) => ({
        id: `deck:${e.idx}`,
        passcode: e.p,
        sourceLabel: 'Main Deck',
      })),
      context: { effectTag: card.effectId },
    };
    return s;
  }

  // Swords of Revealing Light (stays face-up in S/T Zone for 3 opponent turns!)
  if (card.effectId === 'swords_light') {
    const slot = firstEmptyZone(me.spellTraps);
    if (slot === -1) return prev;
    me.hand.splice(handIndex, 1);
    me.spellTraps[slot] = {
      uid: nextUid('sw'),
      passcode: card.passcode,
      faceDown: false,
      setThisTurn: false,
      turnsRemaining: 3,
    };
    opp.monsters.forEach((om) => {
      if (om && om.faceDown) om.faceDown = false;
    });
    me.swordsTurnsLeft = 3;
    emitSpellTrapEvent(s, side, card, { slot, fromHand: true });
    setFlash(s, 'spell', 'SWORDS OF REVEALING LIGHT!');
    pushLog(s, `${me.name} activated Swords of Revealing Light! Enemy attacks sealed for 3 turns!`);
    return s;
  }

  // Change of Heart ("Target 1 monster your opponent controls; take control of it until the End Phase.")
  if (card.effectId === 'change_of_heart') {
    const mySlot = firstEmptyZone(me.monsters);
    const oppTargets = opp.monsters
      .map((om, idx) => ({ om, idx }))
      .filter((x): x is { om: FieldMonster; idx: number } => x.om !== null);
    if (mySlot === -1 || oppTargets.length === 0) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      oppTargets.sort(
        (a, b) => getEffectiveStats(b.om, oppSide, s).atk - getEffectiveStats(a.om, oppSide, s).atk
      );
      const t = oppTargets[0];
      const stolen = s[oppSide].monsters[t.idx]!;
      s[oppSide].monsters[t.idx] = null;
      stolen.controlledTempUntilEp = true;
      stolen.faceDown = false;
      stolen.position = 'ATK';
      me.monsters[mySlot] = stolen;
      const mName = getCard(stolen.passcode).name;
      setFlash(s, 'spell', `CHANGE OF HEART: ${mName}!`);
      pushLog(s, `${me.name} took temporary control of ${mName}!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'Change of Heart — Select Target',
      prompt: 'Choose 1 monster your opponent controls to take control of until the End Phase.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: oppTargets.map((t) => ({
        id: `mon:${oppSide}:${t.idx}`,
        passcode: t.om.faceDown ? '40640057' : t.om.passcode,
        sourceLabel: `Opponent M${t.idx + 1}`,
        zoneMeta: t.om.faceDown
          ? 'Set Face-Down Monster'
          : `${getCard(t.om.passcode).name} (ATK ${getEffectiveStats(t.om, oppSide, s).atk})`,
      })),
      context: { effectTag: 'change_of_heart' },
    };
    return s;
  }

  // Card Destruction ("Each player discards their entire hand, then draws the same number of cards.")
  if (card.effectId === 'card_destruction') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    const myCount = me.hand.length;
    const oppCount = opp.hand.length;
    while (me.hand.length > 0) {
      const h = me.hand.pop()!;
      addCardToGy(me, h.passcode);
    }
    while (opp.hand.length > 0) {
      const h = opp.hand.pop()!;
      addCardToGy(opp, h.passcode);
    }
    if (myCount > 0) drawCards(s, side, myCount);
    if (!s.winner && oppCount > 0) drawCards(s, oppSide, oppCount);
    setFlash(s, 'spell', 'CARD DESTRUCTION!');
    pushLog(
      s,
      `${me.name} activated Card Destruction! (${me.name} redrew ${myCount}, ${opp.name} redrew ${oppCount})`
    );
    return s;
  }

  // The Flute of Summoning Dragon
  if (card.effectId === 'flute_of_summoning_dragon') {
    const emptySlots = me.monsters
      .map((m, idx) => (m === null ? idx : -1))
      .filter((i) => i !== -1);
    const dragons = me.hand
      .map((h, idx) => ({ h, idx, c: getCard(h.passcode) }))
      .filter((x) => x.c.category === 'monster' && x.c.monsterType === 'Dragon');
    if (emptySlots.length === 0 || dragons.length === 0) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    const refreshedDragons = me.hand
      .map((h, idx) => ({ h, idx, c: getCard(h.passcode) }))
      .filter((x) => x.c.category === 'monster' && x.c.monsterType === 'Dragon')
      .sort((a, b) => (b.c.atk ?? 0) - (a.c.atk ?? 0))
      .slice(0, Math.min(2, emptySlots.length));

    const summonedNames: string[] = [];
    const removeIndices = refreshedDragons.map((d) => d.idx).sort((a, b) => b - a);
    for (const ri of removeIndices) {
      const [rem] = me.hand.splice(ri, 1);
      const slot = firstEmptyZone(me.monsters);
      if (slot !== -1) {
        me.monsters[slot] = {
          uid: nextUid('drg'),
          passcode: rem.passcode,
          position: 'ATK',
          faceDown: false,
          owner: side,
          controller: side,
          properlySummoned: true,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
        };
        summonedNames.push(getCard(rem.passcode).name);
        emitSummonEvent(s, side, slot, rem.passcode, 'SPECIAL', false);
      }
    }
    setFlash(s, 'summon', `DRAGON FLUTE: ${summonedNames.join(' & ')}!`);
    pushLog(s, `${me.name} activated The Flute of Summoning Dragon to summon ${summonedNames.join(' & ')}!`);
    return s;
  }

  // Black Illusion Ritual (Ritual Summon Relinquished from hand)
  if (card.effectId === 'black_illusion_ritual') {
    const relIdx = me.hand.findIndex((h) => h.passcode === '64631466');
    if (relIdx === -1) return prev;

    const needsFieldZone = firstEmptyZone(me.monsters) === -1;
    const handTributes = needsFieldZone
      ? []
      : me.hand
          .map((h, i) => ({ h, i: i > handIndex ? i - 1 : i, origIdx: i, c: getCard(h.passcode) }))
          .filter((x) => x.origIdx !== handIndex && x.c.category === 'monster' && x.h.passcode !== '64631466');
    const fieldTributes = me.monsters
      .map((m, idx) => ({ m, idx }))
      .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null);

    if (handTributes.length === 0 && fieldTributes.length === 0) return prev;

    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    const tribOpts: SelectionOption[] = [
      ...handTributes.map((x) => ({
        id: `hand:${x.i}`,
        passcode: x.h.passcode,
        sourceLabel: 'Hand Tribute',
        zoneMeta: `Lv${x.c.level ?? 1} · ${x.c.atk ?? 0} ATK`,
      })),
      ...fieldTributes.map((x) => ({
        id: `mon:${side}:${x.idx}`,
        passcode: x.m.passcode,
        sourceLabel: `Your M${x.idx + 1}`,
        zoneMeta: `Lv${getCard(x.m.passcode).level ?? 1}`,
      })),
    ];

    if (tribOpts.length === 0) return prev;
    if (tribOpts.length > 1 && (side === 'player' || s.modifiers.pvpHumanOpponent)) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'field_target',
        sourcePasscode: card.passcode,
        title: 'Black Illusion Ritual — Select Tribute',
        prompt: 'Choose 1 monster from your Hand or Field to Tribute for Relinquished.',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: tribOpts,
        context: { effectTag: 'black_illusion_tribute' },
      };
      return s;
    }

    if (handTributes.length > 0) {
      handTributes.sort((a, b) => (a.c.atk ?? 0) - (b.c.atk ?? 0));
      const [trib] = me.hand.splice(handTributes[0].i, 1);
      addCardToGy(me, trib.passcode);
      pushLog(s, `${me.name} tributed ${getCard(trib.passcode).name} from hand for Black Illusion Ritual.`);
    } else if (fieldTributes.length > 0) {
      const fIdx = fieldTributes[0].idx;
      const tName = getCard(me.monsters[fIdx]!.passcode).name;
      sendMonsterToGy(s, side, fIdx);
      pushLog(s, `${me.name} tributed ${tName} for Black Illusion Ritual.`);
    } else {
      return prev;
    }

    const updatedRelIdx = me.hand.findIndex((h) => h.passcode === '64631466');
    const slot = firstEmptyZone(me.monsters);
    if (updatedRelIdx === -1 || slot === -1) return prev;
    me.hand.splice(updatedRelIdx, 1);
    me.monsters[slot] = {
      uid: nextUid('rel'),
      passcode: '64631466',
      position: 'ATK',
      faceDown: false,
      owner: side,
      controller: side,
      properlySummoned: true,
      atkBonus: 0,
      defBonus: 0,
      attacksMade: 0,
      summonedThisTurn: true,
      positionChangedThisTurn: true,
    };
    setFlash(s, 'fusion', 'RITUAL SUMMON: RELINQUISHED!');
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    recordDuelEvent(s, side, 'ritual_summon', 'Ritual Summon: Relinquished', { side, slot, spellPasscode: card.passcode, targetPasscode: '64631466' });
    emitSummonEvent(s, side, slot, '64631466', 'RITUAL', false);
    pushLog(s, `${me.name} Ritual Summoned Relinquished!`);
    triggerOnSummonEffects(s, side, slot, false);
    return s;
  }

  // Toon World (Continuous Spell in S/T Zone, pay 1000 LP)
  if (card.effectId === 'toon_world') {
    const slot = firstEmptyZone(me.spellTraps);
    if (slot === -1 || me.lp <= 1000) return prev;
    me.hand.splice(handIndex, 1);
    dealDamage(s, side, 1000, 'Toon World activation');
    me.spellTraps[slot] = {
      uid: nextUid('tw'),
      passcode: card.passcode,
      faceDown: false,
      setThisTurn: false,
    };
    emitSpellTrapEvent(s, side, card, { slot, fromHand: true });
    setFlash(s, 'spell', 'TOON WORLD!');
    pushLog(s, `${me.name} paid 1000 LP to activate Toon World!`);
    return s;
  }

  // Toon Table of Contents (Search any "Toon" card from Deck)
  if (card.effectId === 'toon_table') {
    const eligible = me.deck
      .map((p, idx) => ({ p, idx, c: getCard(p) }))
      .filter((x) => x.c.name.includes('Toon'));
    if (eligible.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      const pick = eligible[0];
      const [found] = me.deck.splice(pick.idx, 1);
      me.deck = shuffle(me.deck);
      me.hand.push({ uid: nextUid('h'), passcode: found });
      setFlash(s, 'spell', `ADDED ${getCard(found).name}!`);
      pushLog(s, `${me.name}'s Toon Table of Contents added ${getCard(found).name} to hand!`);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'deck_search',
      sourcePasscode: card.passcode,
      title: 'Toon Table of Contents — Search "Toon" Card',
      prompt: 'Choose 1 "Toon" card from your Deck to add to your hand.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: eligible.map((e) => ({
        id: `deck:${e.idx}`,
        passcode: e.p,
        sourceLabel: 'Main Deck',
      })),
      context: { effectTag: 'toon_table' },
    };
    return s;
  }

  const key = getSpellEffectKey(card);

  if (key === 'raigeki') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    for (let i = 0; i < 5; i++) {
      if (opp.monsters[i]) sendMonsterToGy(s, oppSide, i);
    }
    setFlash(s, 'spell', 'RAIGEKI!');
    pushLog(s, `${me.name} activated Raigeki! All opponent monsters were destroyed!`);
    return s;
  }

  if (key === 'heavy_storm' || key === 'giant_trunade') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    if (key === 'giant_trunade') {
      recordDuelEvent(s, side, 'bounce', 'Giant Trunade bounced all S/T', { side });
    }
    for (const targetSide of ['player', 'opponent'] as const) {
      const d = s[targetSide];
      if (d.fieldSpell) {
        const fc = d.fieldSpell;
        d.fieldSpell = null;
        if (key === 'heavy_storm') addCardToGy(d, fc);
        else d.hand.push({ uid: nextUid('tr'), passcode: fc });
      }
      for (let i = 0; i < 5; i++) {
        const st = d.spellTraps[i];
        if (!st) continue;
        if (key === 'heavy_storm') {
          destroySpellTrapSlot(s, targetSide, i);
        } else {
          d.spellTraps[i] = null;
          d.hand.push({ uid: nextUid('tr'), passcode: st.passcode });
          if (st.passcode === '72302403') {
            d.swordsTurnsLeft = 0;
          }
          if (st.passcode === '45986603' && st.equippedToUid) {
            returnSnatchStealControl(s, st.equippedToUid);
          }
          if (st.passcode === '97077563' && st.linkedMonsterUid) {
            const mIdx = d.monsters.findIndex((m) => m?.uid === st.linkedMonsterUid);
            if (mIdx !== -1) {
              const linked = d.monsters[mIdx]!;
              if (!isWildheartImmune(getCard(linked.passcode), d, s[targetSide === 'player' ? 'opponent' : 'player'])) {
                sendMonsterToGy(s, targetSide, mIdx, { destroyedByBattle: false });
              }
            }
          }
        }
      }
    }
    recomputeContinuousModifiers(s);
    setFlash(s, 'spell', key === 'heavy_storm' ? 'HEAVY STORM!' : 'GIANT TRUNADE!');
    pushLog(s, `${me.name} activated ${card.name}!`);
    return s;
  }

  if (key === 'upstart_goblin') {
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { fromHand: true });
    drawCards(s, side, 1);
    opp.lp += 1000;
    recordDuelEvent(s, oppSide, 'heal', `${opp.name} +1000 LP`, { side: oppSide, amount: 1000 });
    setFlash(s, 'spell', 'UPSTART GOBLIN (+1)!');
    pushLog(s, `${me.name} activated Upstart Goblin (drew 1, ${opp.name} +1000 LP).`);
    return s;
  }

  if (key === 'smashing_ground') {
    const faceUp = opp.monsters
      .map((m, idx) => ({ m, idx, def: m ? getEffectiveStats(m, oppSide, s).def : -1 }))
      .filter((x): x is { m: FieldMonster; idx: number; def: number } => x.m !== null && !x.m.faceDown);
    if (faceUp.length === 0) return prev;
    faceUp.sort((a, b) => b.def - a.def);
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    const target = faceUp[0];
    const tName = getCard(target.m.passcode).name;
    sendMonsterToGy(s, oppSide, target.idx);
    setFlash(s, 'spell', `SMASHING GROUND: ${tName}!`);
    pushLog(s, `${me.name}'s Smashing Ground destroyed ${tName}!`);
    return s;
  }

  if (key === 'lightning_vortex') {
    if (me.hand.length <= 1) return prev;
    if (!opp.monsters.some((m) => m !== null && !m.faceDown)) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    if ((side === 'player' || s.modifiers.pvpHumanOpponent) && me.hand.length > 1) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'hand_discard',
        sourcePasscode: card.passcode,
        title: 'Lightning Vortex — Choose Discard',
        prompt: 'Discard 1 card from your hand to destroy all face-up monsters your opponent controls.',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: me.hand.map((h, idx) => ({
          id: `hand:${idx}`,
          passcode: h.passcode,
          sourceLabel: 'Your Hand',
        })),
        context: { effectTag: 'lightning_vortex_discard' },
      };
      return s;
    }
    const [disc] = me.hand.splice(0, 1);
    addCardToGy(me, disc.passcode);
    for (let i = 0; i < 5; i++) {
      if (opp.monsters[i] && !opp.monsters[i]!.faceDown) sendMonsterToGy(s, oppSide, i);
    }
    setFlash(s, 'spell', 'LIGHTNING VORTEX!');
    pushLog(s, `${me.name} discarded ${getCard(disc.passcode).name} for Lightning Vortex!`);
    return s;
  }

  if (key === 'scapegoat') {
    if (me.normalSummonedThisTurn || me.monsters.filter((m) => m === null).length < 4) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    me.normalSummonedThisTurn = true;
    let spawned = 0;
    for (let i = 0; i < 5 && spawned < 4; i++) {
      if (!me.monsters[i]) {
        me.monsters[i] = {
          uid: nextUid('tok'),
          passcode: '73915052',
          position: 'DEF',
          faceDown: false,
          owner: side,
          controller: side,
          properlySummoned: false,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
          isToken: true,
        };
        spawned += 1;
      }
    }
    setFlash(s, 'spell', 'SCAPEGOAT (4 TOKENS)!');
    pushLog(s, `${me.name} activated Scapegoat and summoned 4 Sheep Tokens!`);
    return s;
  }

  if (key === 'nobleman_of_crossout') {
    const fdOpts = [
      ...opp.monsters.map((m, idx) => ({ m, idx, tSide: oppSide })).filter((x) => x.m && x.m.faceDown),
      ...me.monsters.map((m, idx) => ({ m, idx, tSide: side })).filter((x) => x.m && x.m.faceDown),
    ];
    if (fdOpts.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    if (fdOpts.length === 1 || (side === 'opponent' && !s.modifiers.pvpHumanOpponent)) {
      const t = fdOpts[0];
      const m = s[t.tSide].monsters[t.idx]!;
      s[t.tSide].monsters[t.idx] = null;
      s[t.tSide].banished.push(m.passcode);
      emitSpellTrapEvent(s, side, card, { fromHand: true });
      recordDuelEvent(s, side, 'banish', `Banished ${getCard(m.passcode).name}`, { side: t.tSide, slot: t.idx, passcode: m.passcode });
      cleanupLinkedCardsForMonster(s, m.uid);
      setFlash(s, 'spell', 'NOBLEMAN OF CROSSOUT!');
      pushLog(s, `${me.name} banished face-down ${getCard(m.passcode).name}!`);
      return s;
    }
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'Nobleman of Crossout — Select Face-Down Monster',
      prompt: 'Choose 1 face-down monster on the field to destroy and banish.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: fdOpts.map((t) => ({
        id: `mon:${t.tSide}:${t.idx}`,
        passcode: '40640057',
        sourceLabel: `${t.tSide === side ? 'Your' : 'Opponent'} M${t.idx + 1}`,
        zoneMeta: 'Face-Down Defense',
      })),
      context: { effectTag: 'nobleman_of_crossout' },
    };
    return s;
  }

  if (key === 'foolish_burial') {
    const deckMon = me.deck
      .map((p, idx) => ({ p, idx, c: getCard(p) }))
      .filter((x) => x.c.category === 'monster');
    if (deckMon.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      deckMon.sort((a, b) => (b.c.atk ?? 0) - (a.c.atk ?? 0));
      const [sent] = me.deck.splice(deckMon[0].idx, 1);
      me.deck = shuffle(me.deck);
      addCardToGy(me, sent);
      pushLog(s, `${me.name} sent ${getCard(sent).name} to GY via Foolish Burial.`);
      return s;
    }
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'deck_search',
      sourcePasscode: card.passcode,
      title: 'Foolish Burial — Send Monster to GY',
      prompt: 'Choose 1 monster from your Deck to send to the Graveyard.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: deckMon.map((x) => ({ id: `deck:${x.idx}`, passcode: x.p, sourceLabel: 'Main Deck' })),
      context: { effectTag: 'foolish_burial' },
    };
    return s;
  }

  if (key === 'premature_burial') {
    const eqSlot = firstEmptyZone(me.spellTraps);
    const mSlot = firstEmptyZone(me.monsters);
    const gyOpts = me.graveyard
      .map((p, i) => ({ p, i, c: getCard(p), g: me.gyMeta[i] }))
      .filter((x) => canBeSpecialSummonedFromGy(x.c, x.g));
    if (eqSlot === -1 || mSlot === -1 || me.lp <= 800 || gyOpts.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    dealDamage(s, side, 800, 'Premature Burial');
    if (s.winner) return s;
    me.spellTraps[eqSlot] = {
      uid: nextUid('pb'),
      passcode: card.passcode,
      faceDown: false,
      setThisTurn: false,
    };
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      gyOpts.sort((a, b) => (b.c.atk ?? 0) - (a.c.atk ?? 0));
      const pick = gyOpts[0];
      removeGyByIndex(me, pick.i);
      const mUid = nextUid('pbm');
      me.monsters[mSlot] = {
        uid: mUid,
        passcode: pick.p,
        position: 'ATK',
        faceDown: false,
        owner: side,
        controller: side,
        properlySummoned: true,
        atkBonus: 0,
        defBonus: 0,
        attacksMade: 0,
        summonedThisTurn: true,
        positionChangedThisTurn: true,
      };
      me.spellTraps[eqSlot]!.linkedMonsterUid = mUid;
      me.spellTraps[eqSlot]!.equippedToUid = mUid;
      pushLog(s, `${me.name} revived ${pick.c.name} with Premature Burial!`);
      triggerOnSummonEffects(s, side, mSlot, false);
      return s;
    }
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'gy_revive',
      sourcePasscode: card.passcode,
      title: 'Premature Burial — Select Monster',
      prompt: 'Paid 800 LP. Choose 1 monster in your GY to Special Summon & equip.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: gyOpts.map((x) => ({ id: `gy_me:${x.i}`, passcode: x.p, sourceLabel: 'Your GY' })),
      context: { effectTag: 'call_of_the_haunted', spellSlot: eqSlot },
    };
    return s;
  }

  if (key === 'brain_control' || key === 'snatch_steal') {
    const mySlot = firstEmptyZone(me.monsters);
    const oppTargets = opp.monsters
      .map((om, idx) => ({ om, idx }))
      .filter((x): x is { om: FieldMonster; idx: number } => x.om !== null && !x.om.faceDown);
    if (mySlot === -1 || oppTargets.length === 0) return prev;
    if (key === 'brain_control' && me.lp <= 800) return prev;
    const eqSlot = key === 'snatch_steal' ? firstEmptyZone(me.spellTraps) : -1;
    if (key === 'snatch_steal' && eqSlot === -1) return prev;

    me.hand.splice(handIndex, 1);
    if (key === 'brain_control') {
      addCardToGy(me, card.passcode);
      dealDamage(s, side, 800, 'Brain Control');
      if (s.winner) return s;
    } else {
      me.spellTraps[eqSlot] = {
        uid: nextUid('ss'),
        passcode: card.passcode,
        faceDown: false,
        setThisTurn: false,
      };
    }
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      oppTargets.sort((a, b) => getEffectiveStats(b.om, oppSide, s).atk - getEffectiveStats(a.om, oppSide, s).atk);
      const t = oppTargets[0];
      const stolen = s[oppSide].monsters[t.idx]!;
      s[oppSide].monsters[t.idx] = null;
      stolen.controller = side;
      if (key === 'brain_control') stolen.controlledTempUntilEp = true;
      else me.spellTraps[eqSlot]!.equippedToUid = stolen.uid;
      me.monsters[mySlot] = stolen;
      pushLog(s, `${me.name} took control of ${getCard(stolen.passcode).name} via ${card.name}!`);
      return s;
    }
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: `${card.name} — Select Opponent Monster`,
      prompt: `Choose 1 face-up monster your opponent controls to take control of.`,
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: oppTargets.map((t) => ({
        id: `mon:${oppSide}:${t.idx}`,
        passcode: t.om.passcode,
        sourceLabel: `Opponent M${t.idx + 1}`,
        zoneMeta: `ATK ${getEffectiveStats(t.om, oppSide, s).atk}`,
      })),
      context: { effectTag: key === 'brain_control' ? 'change_of_heart' : 'snatch_steal', spellSlot: eqSlot },
    };
    return s;
  }

  if (key === 'united_we_stand' || key === 'mage_power' || key === 'megamorph') {
    const equipSlot = firstEmptyZone(me.spellTraps);
    const targets = [
      ...me.monsters.map((m, idx) => ({ m, idx, targetSide: side })).filter((x): x is { m: FieldMonster; idx: number; targetSide: DuelSide } => x.m !== null && !x.m.faceDown),
      ...opp.monsters.map((m, idx) => ({ m, idx, targetSide: oppSide })).filter((x): x is { m: FieldMonster; idx: number; targetSide: DuelSide } => x.m !== null && !x.m.faceDown),
    ];
    if (equipSlot === -1 || targets.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    me.spellTraps[equipSlot] = {
      uid: nextUid('eq'),
      passcode: card.passcode,
      faceDown: false,
      setThisTurn: false,
    };
    if (targets.length === 1 || (side === 'opponent' && !s.modifiers.pvpHumanOpponent)) {
      const pick = targets[0];
      me.spellTraps[equipSlot]!.equippedToUid = pick.m.uid;
      emitSpellTrapEvent(s, side, card, { slot: equipSlot, fromHand: true });
      recordDuelEvent(s, side, 'equip_attach', `${card.name} -> ${getCard(pick.m.passcode).name}`, {
        side,
        slot: equipSlot,
        passcode: card.passcode,
        cardName: card.name,
        targetUid: pick.m.uid,
        targetSide: pick.targetSide,
        targetSlot: pick.idx,
      });
      pushLog(s, `${me.name} equipped ${card.name} to ${getCard(pick.m.passcode).name}!`);
      return s;
    }
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: `${card.name} — Select Monster`,
      prompt: `Choose 1 face-up monster to equip with ${card.name}.`,
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: targets.map((t) => ({
        id: `equip:${t.targetSide}:${t.idx}`,
        passcode: t.m.passcode,
        sourceLabel: `${t.targetSide === side ? 'Your' : 'Opponent'} M${t.idx + 1}`,
        zoneMeta: `ATK ${getEffectiveStats(t.m, t.targetSide, s).atk}`,
      })),
      context: { effectTag: 'equip_generic', spellSlot: equipSlot },
    };
    return s;
  }

  if (key === 'metamorphosis') {
    const tributables = me.monsters
      .map((m, idx) => ({ m, idx }))
      .filter((x): x is { m: FieldMonster; idx: number } => {
        if (!x.m) return false;
        const lv = getCard(x.m.passcode).level ?? 4;
        return me.extraDeck.some((ex) => (getCard(ex).level ?? 0) === lv);
      });
    if (tributables.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    if ((side === 'player' || s.modifiers.pvpHumanOpponent) && tributables.length > 0) {
      if (tributables.length > 1) {
        s.pendingChoice = {
          id: nextUid('choice'),
          side,
          kind: 'field_target',
          sourcePasscode: card.passcode,
          title: 'Metamorphosis — Select Tribute',
          prompt: 'Choose 1 monster on your field to Tribute; Special Summon 1 Fusion of the same Level.',
          minSelect: 1,
          maxSelect: 1,
          optional: false,
          searchable: false,
          options: tributables.map((t) => ({
            id: `mon:${side}:${t.idx}`,
            passcode: t.m.passcode,
            sourceLabel: `Your M${t.idx + 1}`,
            zoneMeta: `Level ${getCard(t.m.passcode).level ?? 4}`,
          })),
          context: { effectTag: 'metamorphosis_tribute' },
        };
        return s;
      }
      const singleTrib = tributables[0];
      const lv = getCard(singleTrib.m.passcode).level ?? 4;
      const matchingFusions = Array.from(new Set(me.extraDeck.filter((ex) => (getCard(ex).level ?? 0) === lv)));
      if (matchingFusions.length > 1) {
        sendMonsterToGy(s, side, singleTrib.idx);
        enqueuePendingChoice(
          s,
          {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: card.passcode,
            title: 'Metamorphosis — Select Fusion Monster',
            prompt: `Tributed Level ${lv} monster. Choose 1 Level ${lv} Fusion Monster from your Extra Deck.`,
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: true,
            options: matchingFusions.map((code) => ({
              id: `extra:${code}`,
              passcode: code,
              sourceLabel: 'Extra Deck',
              zoneMeta: `Lv${lv} · ${getCard(code).atk ?? 0} ATK`,
            })),
            context: { effectTag: 'cyber_stein' },
          },
          true
        );
        return s;
      }
    }

    const trib = tributables[0];
    const lv = getCard(trib.m.passcode).level ?? 4;
    const fusionCode = me.extraDeck.find((ex) => (getCard(ex).level ?? 0) === lv);
    if (!fusionCode) return prev;
    sendMonsterToGy(s, side, trib.idx);
    const exIdx = me.extraDeck.indexOf(fusionCode);
    if (exIdx !== -1) me.extraDeck.splice(exIdx, 1);
    const mSlot = firstEmptyZone(me.monsters);
    if (mSlot !== -1) {
      me.monsters[mSlot] = {
        uid: nextUid('meta'),
        passcode: fusionCode,
        position: 'ATK',
        faceDown: false,
        owner: side,
        controller: side,
        properlySummoned: false,
        atkBonus: 0,
        defBonus: 0,
        attacksMade: 0,
        summonedThisTurn: true,
        positionChangedThisTurn: true,
      };
      setFlash(s, 'fusion', `METAMORPHOSIS: ${getCard(fusionCode).name}!`);
      emitSummonEvent(s, side, mSlot, fusionCode, 'FUSION', false);
      pushLog(s, `${me.name} tributed a Level ${lv} monster for ${getCard(fusionCode).name} (not properly Fusion Summoned)!`);
    }
    return s;
  }

  if (key === 'machine_angel_ritual') {
    const ritualCards = me.hand
      .map((h, i) => ({ h, i, c: getCard(h.passcode) }))
      .filter((x) => x.c.frame === 'ritual' && x.c.name.includes('Cyber Angel'));
    if (ritualCards.length === 0) return prev;
    if (ritualCards.length > 1 && (side === 'player' || s.modifiers.pvpHumanOpponent)) {
      me.hand.splice(handIndex, 1);
      addCardToGy(me, card.passcode);
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'field_target',
        sourcePasscode: card.passcode,
        title: 'Machine Angel Ritual — Choose Ritual Monster',
        prompt: 'Choose which Cyber Angel Ritual Monster in your hand to Ritual Summon.',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: ritualCards.map((x) => ({
          id: `ritual:${x.h.passcode}`,
          passcode: x.h.passcode,
          sourceLabel: 'Hand',
          zoneMeta: `Level ${x.c.level ?? 6} · ${x.c.atk ?? 0} ATK`,
        })),
        context: { effectTag: 'machine_angel_pick_ritual' },
      };
      return s;
    }

    const ritItem = ritualCards[0];
    const ritCard = ritItem.c;
    const needLv = ritCard.level ?? 6;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    let paidLv = 0;
    // If all 5 monster zones are occupied, tribute at least one field monster first to open a zone
    if (firstEmptyZone(me.monsters) === -1) {
      for (let i = 0; i < 5; i++) {
        if (me.monsters[i]) {
          paidLv += getCard(me.monsters[i]!.passcode).level ?? 0;
          sendMonsterToGy(s, side, i);
          break;
        }
      }
    }
    for (let i = me.hand.length - 1; i >= 0 && paidLv < needLv; i--) {
      if (me.hand[i].uid === ritItem.h.uid) continue;
      const hc = getCard(me.hand[i].passcode);
      if (hc.category === 'monster') {
        paidLv += hc.level ?? 0;
        addCardToGy(me, me.hand.splice(i, 1)[0].passcode);
      }
    }
    for (let i = 0; i < 5 && paidLv < needLv; i++) {
      if (me.monsters[i]) {
        paidLv += getCard(me.monsters[i]!.passcode).level ?? 0;
        sendMonsterToGy(s, side, i);
      }
    }
    const updIdx = me.hand.findIndex((h) => h.uid === ritItem.h.uid);
    const mSlot = firstEmptyZone(me.monsters);
    if (updIdx !== -1 && mSlot !== -1) {
      me.hand.splice(updIdx, 1);
      me.monsters[mSlot] = {
        uid: nextUid('rit'),
        passcode: ritCard.passcode,
        position: 'ATK',
        faceDown: false,
        owner: side,
        controller: side,
        properlySummoned: true,
        atkBonus: 0,
        defBonus: 0,
        attacksMade: 0,
        summonedThisTurn: true,
        positionChangedThisTurn: true,
      };
      setFlash(s, 'fusion', `RITUAL: ${ritCard.name}!`);
      emitSpellTrapEvent(s, side, card, { fromHand: true });
      recordDuelEvent(s, side, 'ritual_summon', `Ritual: ${ritCard.name}`, { side, slot: mSlot, spellPasscode: card.passcode, targetPasscode: ritCard.passcode });
      emitSummonEvent(s, side, mSlot, ritCard.passcode, 'RITUAL', false);
      pushLog(s, `${me.name} Ritual Summoned ${ritCard.name}!`);
      triggerOnSummonEffects(s, side, mSlot, false);
    }
    return s;
  }

  if (key === 'enemy_controller') {
    const oppFaceUp = opp.monsters
      .map((m, idx) => ({ m, idx }))
      .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null && !x.m.faceDown);
    if (oppFaceUp.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);

    const canTakeControl = countMonsters(me) > 0 && oppFaceUp.length > 0;
    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      oppFaceUp.sort((a, b) => getEffectiveStats(b.m, oppSide, s).atk - getEffectiveStats(a.m, oppSide, s).atk);
      const target = oppFaceUp[0];
      if (!isProtectedByCyberPhoenix(s, oppSide, target.m)) {
        target.m.position = target.m.position === 'ATK' ? 'DEF' : 'ATK';
        pushLog(s, `${me.name} switched ${getCard(target.m.passcode).name} to ${target.m.position} with Enemy Controller!`);
      } else {
        pushLog(s, `Cyber Phoenix negated Enemy Controller targeting ${getCard(target.m.passcode).name}!`);
      }
      return s;
    }

    if (canTakeControl) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'stratos_mode',
        sourcePasscode: card.passcode,
        title: 'Enemy Controller — Choose Effect',
        prompt: 'Select Mode 1 (Change Position) or Mode 2 (Tribute 1 monster to take control until End Phase).',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: [
          {
            id: 'econ:position',
            passcode: card.passcode,
            sourceLabel: 'Effect 1',
            zoneMeta: 'Change battle position of 1 face-up opponent monster',
          },
          {
            id: 'econ:tribute',
            passcode: '04031928',
            sourceLabel: 'Effect 2',
            zoneMeta: 'Tribute 1 monster you control; take control until End Phase',
          },
        ],
        context: { effectTag: 'enemy_controller_mode' },
      };
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: 'Enemy Controller — Select Monster',
      prompt: 'Choose 1 face-up opponent monster to change its battle position.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: oppFaceUp.map((t) => ({
        id: `mon:${oppSide}:${t.idx}`,
        passcode: t.m.passcode,
        sourceLabel: `Opponent M${t.idx + 1}`,
        zoneMeta: `ATK ${getEffectiveStats(t.m, oppSide, s).atk} (${t.m.position})`,
      })),
      context: { effectTag: 'enemy_controller' },
    };
    return s;
  }

  if (key === 'rush_recklessly' || key === 'shrink' || key === 'book_of_moon') {
    const allFaceUp = [
      ...me.monsters.map((m, idx) => ({ m, idx, tSide: side })).filter((x): x is { m: FieldMonster; idx: number; tSide: DuelSide } => x.m !== null && !x.m.faceDown),
      ...opp.monsters.map((m, idx) => ({ m, idx, tSide: oppSide })).filter((x): x is { m: FieldMonster; idx: number; tSide: DuelSide } => x.m !== null && !x.m.faceDown),
    ];
    if (allFaceUp.length === 0) return prev;
    me.hand.splice(handIndex, 1);
    addCardToGy(me, card.passcode);
    if (allFaceUp.length === 1 || (side === 'opponent' && !s.modifiers.pvpHumanOpponent)) {
      const oppPool = allFaceUp.filter((x) => x.tSide === oppSide);
      const myPool = allFaceUp.filter((x) => x.tSide === side);
      const pick =
        key === 'rush_recklessly'
          ? (myPool.sort((a, b) => getEffectiveStats(b.m, side, s).atk - getEffectiveStats(a.m, side, s).atk)[0] ?? allFaceUp[0])
          : (oppPool.sort((a, b) => getEffectiveStats(b.m, oppSide, s).atk - getEffectiveStats(a.m, oppSide, s).atk)[0] ?? allFaceUp[0]);
      if (isProtectedByCyberPhoenix(s, pick.tSide, pick.m)) {
        pushLog(s, `Cyber Phoenix negated ${card.name} targeting ${getCard(pick.m.passcode).name}!`);
      } else {
        if (key === 'rush_recklessly') pick.m.tempAtkBonusThisTurn = (pick.m.tempAtkBonusThisTurn ?? 0) + 700;
        else if (key === 'shrink') pick.m.atkHalvedThisTurn = true;
        else if (key === 'book_of_moon') {
          pick.m.faceDown = true;
          pick.m.position = 'DEF';
        }
        emitSpellTrapEvent(s, side, card, { fromHand: true });
        pushLog(s, `${me.name} activated ${card.name} on ${getCard(pick.m.passcode).name}!`);
      }
      return s;
    }
    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'field_target',
      sourcePasscode: card.passcode,
      title: `${card.name} — Select Monster`,
      prompt: `Choose 1 face-up monster target for ${card.name}.`,
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: false,
      options: allFaceUp.map((t) => ({
        id: `mon:${t.tSide}:${t.idx}`,
        passcode: t.m.passcode,
        sourceLabel: `${t.tSide === side ? 'Your' : 'Opponent'} M${t.idx + 1}`,
        zoneMeta: `ATK ${getEffectiveStats(t.m, t.tSide, s).atk} (${t.m.position})`,
      })),
      context: { effectTag: key },
    };
    return s;
  }

  return prev;
}

function resolveGyReviveOption(s: DuelState, side: DuelSide, optId: string, sourceName: string): void {
  const me = s[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = s[oppSide];
  const slot = firstEmptyZone(me.monsters);
  if (slot === -1) return;

  const [zone, idxStr] = optId.split(':');
  const gyIdx = Number(idxStr);
  const targetDuelist = zone === 'gy_opp' ? opp : me;
  const revivedCode = removeGyByIndex(targetDuelist, gyIdx);
  if (!revivedCode) return;

  const revived = getCard(revivedCode);
  const uid = nextUid('rev');
  me.monsters[slot] = {
    uid,
    passcode: revived.passcode,
    position: 'ATK',
    faceDown: false,
    owner: zone === 'gy_opp' ? oppSide : side,
    controller: side,
    properlySummoned: true,
    atkBonus: 0,
    defBonus: 0,
    attacksMade: 0,
    summonedThisTurn: true,
    positionChangedThisTurn: true,
  };
  setFlash(s, 'spell', `${sourceName.toUpperCase()}: ${revived.name}!`);
  emitSummonEvent(s, side, slot, revived.passcode, 'SPECIAL', false);
  pushLog(s, `${me.name} Special Summoned ${revived.name} via ${sourceName}!`);
  triggerOnSummonEffects(s, side, slot, false);
}

export function resolvePendingChoice(prev: DuelState, selectedIds: string[]): DuelState {
  if (!prev.pendingChoice || prev.winner) return prev;
  const s = cloneState(prev);
  const choice = s.pendingChoice!;
  const side = choice.side;
  const me = s[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';

  if (selectedIds.length < choice.minSelect || selectedIds.length > choice.maxSelect) {
    return prev;
  }

  s.pendingChoice = null;

  if (choice.kind === 'turn_order') {
    const chosenFirst: DuelSide = selectedIds[0] === 'order:first' ? side : oppSide;
    s.activeSide = chosenFirst;
    s.turnOrder = {
      method: s.turnOrder?.method ?? 'coin',
      winner: side,
      resolved: true,
      chosenFirst,
    };
    pushLog(s, `${s[side].name} chose for ${s[chosenFirst].name} to go First on Turn 1!`);
    return s;
  }

  if (choice.kind === 'replay_target') {
    const slot = choice.context?.attackerSlot ?? 0;
    const tStr = selectedIds[0].split(':')[1];
    const targetSlot = tStr === 'direct' ? 'direct' : Number(tStr);
    s.pendingReplay = null;
    if (s[side].monsters[slot]) s[side].monsters[slot]!.attacksMade = Math.max(0, s[side].monsters[slot]!.attacksMade - 1);
    return declareAttack(s, side, slot, targetSlot);
  }

  if (choice.kind === 'stratos_mode') {
    const pick = selectedIds[0];
    if (pick === 'stratos:search') {
      const heroDeck = me.deck
        .map((p, idx) => ({ p, idx, c: getCard(p) }))
        .filter((x) => isHeroMonster(x.c));
      if (heroDeck.length > 0) {
        enqueuePendingChoice(
          s,
          {
            id: nextUid('choice'),
            side,
            kind: 'deck_search',
            sourcePasscode: '40044918',
            title: 'Elemental HERO Stratos — Search "HERO" Monster',
            prompt: 'Choose 1 "HERO" monster from your Deck to add to your hand.',
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: true,
            options: heroDeck.map((e) => ({
              id: `deck:${e.idx}`,
              passcode: e.p,
              sourceLabel: 'Main Deck',
            })),
            context: { effectTag: 'stratos_search' },
          },
          true
        );
      }
    } else if (pick === 'stratos:destroy') {
      const allST = getAllSpellTrapOptionsOnField(s, side);
      const maxD = Math.min(choice.context?.remainingPicks ?? 1, allST.length);
      if (maxD > 0) {
        enqueuePendingChoice(
          s,
          {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: '40044918',
            title: 'Elemental HERO Stratos — Destroy Spell/Trap',
            prompt: `Choose up to ${maxD} Spell/Trap Card${maxD > 1 ? 's' : ''} on the field to destroy.`,
            minSelect: 1,
            maxSelect: maxD,
            optional: false,
            searchable: false,
            options: allST,
            context: { effectTag: 'destroy_st' },
          },
          true
        );
      }
    } else if (pick === 'econ:position') {
      const oppFaceUp = s[oppSide].monsters
        .map((m, idx) => ({ m, idx }))
        .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null && !x.m.faceDown);
      if (oppFaceUp.length === 1) {
        const target = oppFaceUp[0];
        if (isProtectedByCyberPhoenix(s, oppSide, target.m)) {
          pushLog(s, `Cyber Phoenix negated Enemy Controller targeting ${getCard(target.m.passcode).name}!`);
        } else {
          target.m.position = target.m.position === 'ATK' ? 'DEF' : 'ATK';
          pushLog(s, `${me.name}'s Enemy Controller switched ${getCard(target.m.passcode).name} to ${target.m.position}!`);
        }
      } else if (oppFaceUp.length > 1) {
        enqueuePendingChoice(
          s,
          {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: '98045062',
            title: 'Enemy Controller — Select Monster',
            prompt: 'Choose 1 face-up opponent monster to change its battle position.',
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: false,
            options: oppFaceUp.map((t) => ({
              id: `mon:${oppSide}:${t.idx}`,
              passcode: t.m.passcode,
              sourceLabel: `Opponent M${t.idx + 1}`,
              zoneMeta: `ATK ${getEffectiveStats(t.m, oppSide, s).atk} (${t.m.position})`,
            })),
            context: { effectTag: 'enemy_controller' },
          },
          true
        );
      }
    } else if (pick === 'econ:tribute') {
      const myMons = me.monsters
        .map((m, idx) => ({ m, idx }))
        .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null);
      if (myMons.length > 0) {
        enqueuePendingChoice(
          s,
          {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: '98045062',
            title: 'Enemy Controller — Select Tribute',
            prompt: 'Tribute 1 monster you control to take control of 1 face-up opponent monster until End Phase.',
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: false,
            options: myMons.map((t) => ({
              id: `mon:${side}:${t.idx}`,
              passcode: t.m.passcode,
              sourceLabel: `Your M${t.idx + 1}`,
              zoneMeta: t.m.faceDown ? 'Face-Down' : `ATK ${getEffectiveStats(t.m, side, s).atk}`,
            })),
            context: { effectTag: 'enemy_controller_tribute' },
          },
          true
        );
      }
    }
    const nextPending = (s as DuelState).pendingChoice;
    if (nextPending && choice.context) {
      nextPending.context = {
        ...nextPending.context,
        finishEndPhaseAfter: nextPending.context?.finishEndPhaseAfter ?? choice.context.finishEndPhaseAfter,
        resumeOpponentTurn: nextPending.context?.resumeOpponentTurn ?? choice.context.resumeOpponentTurn,
        resumeOpponentStage: nextPending.context?.resumeOpponentStage ?? choice.context.resumeOpponentStage,
        postBattleSlot: nextPending.context?.postBattleSlot ?? choice.context.postBattleSlot,
      };
      return s;
    }
    popPendingChoiceQueue(s, choice.context);
    if (!s.pendingChoice && !s.winner && s.postChoiceSummon) {
      const pcs = s.postChoiceSummon;
      s.postChoiceSummon = null;
      triggerOnSummonEffects(s, pcs.side, pcs.slot, pcs.wasNormalOrFlip, pcs.flipEffectPending, pcs.passcode, pcs.wasFaceUp);
    }
    if (!s.pendingChoice && !s.responseWindow && !s.winner && choice.context?.finishEndPhaseAfter) {
      return finishEndPhaseTransition(s);
    }
    if (!s.pendingChoice && !s.responseWindow && !s.winner && choice.context?.resumeOpponentTurn && s.activeSide === 'opponent') {
      if (choice.context.resumeOpponentStage === 'turn_main') return runOpponentTurn(s);
      return choice.context.resumeOpponentStage === 'main'
        ? finishOpponentMainAndBattle(s)
        : continueOpponentBattlePhase(s, choice.context.postBattleSlot ?? 0);
    }
    return s;
  }

  if (choice.kind === 'deck_search') {
    const idx = Number(selectedIds[0].split(':')[1]);
    if (!Number.isNaN(idx) && me.deck[idx]) {
      const [found] = me.deck.splice(idx, 1);
      me.deck = shuffle(me.deck);
      const foundName = getCard(found).name;
      if (choice.context?.effectTag === 'foolish_burial') {
        addCardToGy(me, found);
        setFlash(s, 'spell', `SENT ${foundName} TO GY!`);
        pushLog(s, `${me.name} sent ${foundName} from Deck to Graveyard via Foolish Burial!`);
      } else {
        me.hand.push({ uid: nextUid('h'), passcode: found });
        if (choice.context?.effectTag === 'sangan_search') {
          me.restrictedNamesThisTurn.push(foundName);
        }
        setFlash(s, 'spell', `ADDED ${foundName}!`);
        pushLog(s, `${me.name}'s ${getCard(choice.sourcePasscode).name} added ${foundName} to hand (Deck shuffled)!`);
      }
    }
  } else if (choice.kind === 'hero_signal') {
    const spSlot = choice.context?.spellSlot;
    if (spSlot !== undefined && me.spellTraps[spSlot]) {
      me.spellTraps[spSlot] = null;
      addCardToGy(me, '22020907');
    }
    resolveHeroSignalOption(s, side, selectedIds[0]);
  } else if (choice.kind === 'hero_city') {
    resolveGyReviveOption(s, side, selectedIds[0], 'Skyscraper 2 - Hero City');
  } else if (choice.kind === 'gy_revive') {
    if (choice.context?.effectTag === 'call_of_the_haunted' && choice.context.spellSlot !== undefined) {
      const idx = Number(selectedIds[0].split(':')[1]);
      const revivedCode = removeGyByIndex(me, idx);
      const mSlot = firstEmptyZone(me.monsters);
      const stSlot = choice.context.spellSlot;
      if (revivedCode && mSlot !== -1 && me.spellTraps[stSlot]) {
        const rev = getCard(revivedCode);
        const mUid = nextUid('chm');
        const stCard = me.spellTraps[stSlot]!;
        me.monsters[mSlot] = {
          uid: mUid,
          passcode: rev.passcode,
          position: 'ATK',
          faceDown: false,
          owner: side,
          controller: side,
          properlySummoned: true,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
        };
        stCard.faceDown = false;
        stCard.setThisTurn = false;
        stCard.linkedMonsterUid = mUid;
        if (stCard.passcode === '70828912') stCard.equippedToUid = mUid;
        const srcName = getCard(stCard.passcode).name;
        emitSpellTrapEvent(s, side, getCard(stCard.passcode), { slot: stSlot });
        emitSummonEvent(s, side, mSlot, rev.passcode, 'SPECIAL', false);
        if (stCard.passcode === '70828912') {
          recordDuelEvent(s, side, 'equip_attach', `${srcName} -> ${rev.name}`, {
            side,
            slot: stSlot,
            passcode: stCard.passcode,
            cardName: srcName,
            targetUid: mUid,
            targetSide: side,
            targetSlot: mSlot,
          });
        }
        setFlash(s, stCard.passcode === '70828912' ? 'spell' : 'trap', `${srcName.toUpperCase()}: ${rev.name}!`);
        pushLog(s, `${me.name} activated ${srcName} and Special Summoned ${rev.name}!`);
        triggerOnSummonEffects(s, side, mSlot, false);
      }
    } else {
      resolveGyReviveOption(s, side, selectedIds[0], getCard(choice.sourcePasscode).name);
    }
  } else if (choice.kind === 'hand_discard') {
    const tag = choice.context?.effectTag;
    if (tag === 'lightning_vortex_discard') {
      const hi = Number(selectedIds[0].split(':')[1]);
      if (!Number.isNaN(hi) && me.hand[hi]) {
        const [dropped] = me.hand.splice(hi, 1);
        addCardToGy(me, dropped.passcode);
        for (let i = 0; i < 5; i++) {
          if (s[oppSide].monsters[i] && !s[oppSide].monsters[i]!.faceDown) {
            sendMonsterToGy(s, oppSide, i);
          }
        }
        setFlash(s, 'spell', 'LIGHTNING VORTEX!');
        pushLog(s, `${me.name} discarded ${getCard(dropped.passcode).name} for Lightning Vortex!`);
      }
    } else if (tag === 'armed_dragon_lv5_discard' || tag === 'armed_dragon_lv7_discard') {
      const hi = Number(selectedIds[0].split(':')[1]);
      if (!Number.isNaN(hi) && me.hand[hi]) {
        const [dropped] = me.hand.splice(hi, 1);
        addCardToGy(me, dropped.passcode);
        const dropAtk = getCard(dropped.passcode).atk ?? 0;
        const oppFaceUp = s[oppSide].monsters
          .map((om, idx) => ({ om, idx, atk: om ? getEffectiveStats(om, oppSide, s).atk : 99999 }))
          .filter((x): x is { om: FieldMonster; idx: number; atk: number } => x.om !== null && !x.om.faceDown && x.atk <= dropAtk);
        if (tag === 'armed_dragon_lv7_discard') {
          for (const t of oppFaceUp) {
            sendMonsterToGy(s, oppSide, t.idx);
          }
          setFlash(s, 'spell', 'ARMED DRAGON LV7!');
          pushLog(s, `${me.name} sent ${getCard(dropped.passcode).name} to GY — Armed Dragon LV7 destroyed all face-up monsters <= ${dropAtk} ATK!`);
        } else if (oppFaceUp.length === 1) {
          const k = oppFaceUp[0];
          const kName = getCard(k.om.passcode).name;
          sendMonsterToGy(s, oppSide, k.idx);
          setFlash(s, 'spell', `ARMED DRAGON LV5: ${kName}!`);
          pushLog(s, `${me.name} sent ${getCard(dropped.passcode).name} to GY — Armed Dragon LV5 destroyed ${kName}!`);
        } else if (oppFaceUp.length > 1) {
          s.pendingChoice = {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: '46384672',
            title: 'Armed Dragon LV5 — Select Target to Destroy',
            prompt: `Sent ${getCard(dropped.passcode).name} (${dropAtk} ATK). Choose 1 opponent monster with ATK <= ${dropAtk} to destroy.`,
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: false,
            options: oppFaceUp.map((t) => ({
              id: `mon:${oppSide}:${t.idx}`,
              passcode: t.om.passcode,
              sourceLabel: `Opponent M${t.idx + 1}`,
              zoneMeta: `ATK ${t.atk}`,
            })),
            context: { effectTag: 'destroy_monster' },
          };
          return s;
        }
      }
    } else {
      const idxs = selectedIds
        .map((id) => Number(id.split(':')[1]))
        .filter((n) => !Number.isNaN(n))
        .sort((a, b) => b - a);
      const names: string[] = [];
      for (const hi of idxs) {
        if (me.hand[hi]) {
          const [dropped] = me.hand.splice(hi, 1);
          addCardToGy(me, dropped.passcode);
          names.push(getCard(dropped.passcode).name);
        }
      }
      setFlash(s, 'spell', 'GRACEFUL CHARITY!');
      pushLog(s, `${me.name} discarded ${names.join(', ')} via Graceful Charity.`);
    }
  } else if (choice.kind === 'field_target') {
    const tag = choice.context?.effectTag;
    if (tag === 'destroy_st') {
      for (const id of selectedIds) {
        applySpellTrapDestroyOption(s, id);
      }
      recomputeContinuousModifiers(s);
      setFlash(s, 'spell', `${getCard(choice.sourcePasscode).name.toUpperCase()}!`);
    } else if (tag === 'destroy_monster') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        const tName = targetM.faceDown ? 'face-down monster' : getCard(targetM.passcode).name;
        sendMonsterToGy(s, targetSide, mIdx);
        setFlash(s, 'spell', `DESTROYED ${tName}!`);
        pushLog(s, `${getCard(choice.sourcePasscode).name} destroyed ${tName}!`);
      }
    } else if (tag === 'ring_of_destruction') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        const tCard = getCard(targetM.passcode);
        if (isWildheartImmune(tCard, me, s[targetSide])) {
          pushLog(s, `Elemental HERO Wildheart is unaffected by Ring of Destruction!`);
        } else if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          pushLog(s, `Cyber Phoenix negated Ring of Destruction targeting ${tCard.name}!`);
        } else {
          const dmg = getEffectiveStats(targetM, targetSide, s).atk;
          sendMonsterToGy(s, targetSide, mIdx);
          dealDamage(s, side, dmg, 'Ring of Destruction');
          if (!s.winner) dealDamage(s, oppSide, dmg, 'Ring of Destruction');
          setFlash(s, 'trap', 'RING OF DESTRUCTION!');
        }
      }
    } else if (tag === 'compulsory_evac') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        const tCard = getCard(targetM.passcode);
        if (isWildheartImmune(tCard, me, s[targetSide])) {
          pushLog(s, `Elemental HERO Wildheart is unaffected by Compulsory Evacuation Device!`);
        } else if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          pushLog(s, `Cyber Phoenix negated Compulsory Evacuation Device targeting ${tCard.name}!`);
        } else {
          const ownerSide: DuelSide = targetM.owner ?? targetSide;
          s[targetSide].monsters[mIdx] = null;
          cleanupLinkedCardsForMonster(s, targetM.uid);
          if (tCard.frame !== 'fusion') {
            s[ownerSide].hand.push({ uid: nextUid('ev'), passcode: targetM.passcode });
          } else {
            s[ownerSide].extraDeck.push(targetM.passcode);
          }
          setFlash(s, 'trap', 'COMPULSORY EVAC!');
          pushLog(s, `${me.name} returned ${tCard.name} to hand with Compulsory Evacuation Device!`);
        }
      }
    } else if ((tag === 'equip_axe' || tag === 'equip_generic') && choice.context?.spellSlot !== undefined) {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      const st = me.spellTraps[choice.context.spellSlot];
      if (targetM && st) {
        if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          me.spellTraps[choice.context.spellSlot] = null;
          addCardToGy(me, st.passcode);
          pushLog(s, `Cyber Phoenix negated ${getCard(st.passcode).name} targeting ${getCard(targetM.passcode).name}!`);
        } else {
          st.equippedToUid = targetM.uid;
          const mName = getCard(targetM.passcode).name;
          emitSpellTrapEvent(s, side, getCard(st.passcode), { slot: choice.context.spellSlot });
          recordDuelEvent(s, side, 'equip_attach', `${getCard(choice.sourcePasscode).name} -> ${mName}`, {
            side,
            slot: choice.context.spellSlot,
            passcode: st.passcode,
            cardName: getCard(st.passcode).name,
            targetUid: targetM.uid,
            targetSide,
            targetSlot: mIdx,
          });
          setFlash(s, 'spell', `${getCard(choice.sourcePasscode).name.toUpperCase()} -> ${mName}!`);
          pushLog(s, `${me.name} equipped ${getCard(choice.sourcePasscode).name} to ${mName}!`);
        }
      }
    } else if (tag === 'heated_heart') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          pushLog(s, `Cyber Phoenix negated H - Heated Heart targeting ${getCard(targetM.passcode).name}!`);
        } else {
          targetM.tempAtkBonusThisTurn = (targetM.tempAtkBonusThisTurn ?? 0) + 500;
          targetM.piercingThisTurn = true;
          const mName = getCard(targetM.passcode).name;
          setFlash(s, 'spell', `${mName} +500 ATK & PIERCE!`);
          pushLog(s, `${mName} gained +500 ATK and Piercing via H - Heated Heart!`);
        }
      }
    } else if (tag === 'rush_recklessly' || tag === 'shrink' || tag === 'book_of_moon' || tag === 'enemy_controller') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          pushLog(s, `Cyber Phoenix negated ${getCard(choice.sourcePasscode).name} targeting ${getCard(targetM.passcode).name}!`);
        } else {
          if (tag === 'rush_recklessly') targetM.tempAtkBonusThisTurn = (targetM.tempAtkBonusThisTurn ?? 0) + 700;
          else if (tag === 'shrink') targetM.atkHalvedThisTurn = true;
          else if (tag === 'book_of_moon') {
            targetM.faceDown = true;
            targetM.position = 'DEF';
            recordDuelEvent(s, side, 'position_change', `${getCard(targetM.passcode).name} flipped face-down`, {
              side: targetSide,
              slot: mIdx,
              passcode: targetM.passcode,
              position: 'DEF',
              faceDown: true,
            });
          } else if (tag === 'enemy_controller') {
            targetM.position = targetM.position === 'ATK' ? 'DEF' : 'ATK';
            recordDuelEvent(s, side, 'position_change', `${getCard(targetM.passcode).name} -> ${targetM.position}`, {
              side: targetSide,
              slot: mIdx,
              passcode: targetM.passcode,
              position: targetM.position,
              faceDown: Boolean(targetM.faceDown),
            });
          }
          pushLog(s, `${getCard(choice.sourcePasscode).name} applied to ${getCard(targetM.passcode).name}!`);
        }
      }
    } else if (tag === 'enemy_controller_tribute') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      if (s[tSide as DuelSide].monsters[mIdx]) {
        sendMonsterToGy(s, tSide as DuelSide, mIdx);
        const oppFaceUp = s[oppSide].monsters
          .map((om, idx) => ({ om, idx }))
          .filter((x): x is { om: FieldMonster; idx: number } => x.om !== null && !x.om.faceDown);
        if (oppFaceUp.length === 1 && firstEmptyZone(me.monsters) !== -1) {
          const target = oppFaceUp[0];
          if (isProtectedByCyberPhoenix(s, oppSide, target.om)) {
            pushLog(s, `Cyber Phoenix negated Enemy Controller targeting ${getCard(target.om.passcode).name}!`);
          } else {
            const mySlot = firstEmptyZone(me.monsters);
            s[oppSide].monsters[target.idx] = null;
            target.om.controlledTempUntilEp = true;
            target.om.controller = side;
            me.monsters[mySlot] = target.om;
            pushLog(s, `${me.name} took control of ${getCard(target.om.passcode).name} until End Phase via Enemy Controller!`);
          }
        } else if (oppFaceUp.length > 1 && firstEmptyZone(me.monsters) !== -1) {
          s.pendingChoice = {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: '98045062',
            title: 'Enemy Controller — Select Opponent Monster',
            prompt: 'Choose 1 face-up opponent monster to take control of until the End Phase.',
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: false,
            options: oppFaceUp.map((t) => ({
              id: `mon:${oppSide}:${t.idx}`,
              passcode: t.om.passcode,
              sourceLabel: `Opponent M${t.idx + 1}`,
              zoneMeta: `ATK ${getEffectiveStats(t.om, oppSide, s).atk}`,
            })),
            context: { effectTag: 'enemy_controller_steal' },
          };
          return s;
        }
      }
    } else if (tag === 'enemy_controller_steal') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      const mySlot = firstEmptyZone(me.monsters);
      if (targetM && mySlot !== -1) {
        if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          pushLog(s, `Cyber Phoenix negated Enemy Controller targeting ${getCard(targetM.passcode).name}!`);
        } else {
          s[targetSide].monsters[mIdx] = null;
          targetM.controlledTempUntilEp = true;
          targetM.controller = side;
          me.monsters[mySlot] = targetM;
          const tName = getCard(targetM.passcode).name;
          setFlash(s, 'spell', `ENEMY CONTROLLER: ${tName}!`);
          pushLog(s, `${me.name} took control of ${tName} until End Phase!`);
        }
      }
    } else if (tag === 'nobleman_of_crossout') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        s[targetSide].monsters[mIdx] = null;
        s[targetSide].banished.push(targetM.passcode);
        recordDuelEvent(s, side, 'banish', `Banished ${getCard(targetM.passcode).name}`, {
          side: targetSide,
          slot: mIdx,
          passcode: targetM.passcode,
        });
        cleanupLinkedCardsForMonster(s, targetM.uid);
        setFlash(s, 'spell', 'BANISHED!');
        pushLog(s, `Nobleman of Crossout banished ${getCard(targetM.passcode).name}!`);
      }
    } else if (tag === 'snatch_steal' && choice.context?.spellSlot !== undefined) {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      const mySlot = firstEmptyZone(me.monsters);
      const st = me.spellTraps[choice.context.spellSlot];
      if (targetM && mySlot !== -1 && st) {
        if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          me.spellTraps[choice.context.spellSlot] = null;
          addCardToGy(me, st.passcode);
          pushLog(s, `Cyber Phoenix negated Snatch Steal targeting ${getCard(targetM.passcode).name}!`);
        } else {
          s[targetSide].monsters[mIdx] = null;
          targetM.controller = side;
          me.monsters[mySlot] = targetM;
          st.equippedToUid = targetM.uid;
          recordDuelEvent(s, side, 'equip_attach', `Snatch Steal -> ${getCard(targetM.passcode).name}`, {
            side,
            slot: choice.context.spellSlot,
            passcode: st.passcode,
            cardName: getCard(st.passcode).name,
            targetUid: targetM.uid,
            targetSide: side,
            targetSlot: mySlot,
          });
          pushLog(s, `${me.name} took control of ${getCard(targetM.passcode).name} with Snatch Steal!`);
        }
      }
    } else if (tag === 'black_illusion_tribute') {
      const sel = selectedIds[0];
      if (sel.startsWith('hand:')) {
        const hi = Number(sel.split(':')[1]);
        if (me.hand[hi]) {
          const [trib] = me.hand.splice(hi, 1);
          addCardToGy(me, trib.passcode);
          pushLog(s, `${me.name} tributed ${getCard(trib.passcode).name} from hand for Black Illusion Ritual.`);
        }
      } else if (sel.startsWith('mon:')) {
        const [, tSide, idxStr] = sel.split(':');
        const mIdx = Number(idxStr);
        const tm = s[tSide as DuelSide].monsters[mIdx];
        if (tm) {
          pushLog(s, `${me.name} tributed ${getCard(tm.passcode).name} for Black Illusion Ritual.`);
          sendMonsterToGy(s, tSide as DuelSide, mIdx);
        }
      }
      const relIdx = me.hand.findIndex((h) => h.passcode === '64631466');
      const mSlot = firstEmptyZone(me.monsters);
      if (relIdx !== -1 && mSlot !== -1) {
        me.hand.splice(relIdx, 1);
        me.monsters[mSlot] = {
          uid: nextUid('rel'),
          passcode: '64631466',
          position: 'ATK',
          faceDown: false,
          owner: side,
          controller: side,
          properlySummoned: true,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
        };
        setFlash(s, 'fusion', 'RITUAL SUMMON: RELINQUISHED!');
        emitSummonEvent(s, side, mSlot, '64631466', 'RITUAL', false);
        pushLog(s, `${me.name} Ritual Summoned Relinquished!`);
        triggerOnSummonEffects(s, side, mSlot, false);
      }
    } else if (tag === 'metamorphosis_tribute') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const tm = s[tSide as DuelSide].monsters[mIdx];
      if (tm) {
        const lv = getCard(tm.passcode).level ?? 4;
        sendMonsterToGy(s, tSide as DuelSide, mIdx);
        const matchingFusions = Array.from(new Set(me.extraDeck.filter((ex) => (getCard(ex).level ?? 0) === lv)));
        if (matchingFusions.length > 1) {
          s.pendingChoice = {
            id: nextUid('choice'),
            side,
            kind: 'field_target',
            sourcePasscode: '46411259',
            title: 'Metamorphosis — Select Fusion Monster',
            prompt: `Tributed Level ${lv} monster. Choose 1 Level ${lv} Fusion Monster from your Extra Deck.`,
            minSelect: 1,
            maxSelect: 1,
            optional: false,
            searchable: true,
            options: matchingFusions.map((code) => ({
              id: `extra:${code}`,
              passcode: code,
              sourceLabel: 'Extra Deck',
              zoneMeta: `Lv${lv} · ${getCard(code).atk ?? 0} ATK`,
            })),
            context: { effectTag: 'cyber_stein' },
          };
          return s;
        } else if (matchingFusions.length === 1) {
          const fusionCode = matchingFusions[0];
          const exIdx = me.extraDeck.indexOf(fusionCode);
          if (exIdx !== -1) me.extraDeck.splice(exIdx, 1);
          const mSlot = firstEmptyZone(me.monsters);
          if (mSlot !== -1) {
            me.monsters[mSlot] = {
              uid: nextUid('meta'),
              passcode: fusionCode,
              position: 'ATK',
              faceDown: false,
              owner: side,
              controller: side,
              properlySummoned: false,
              atkBonus: 0,
              defBonus: 0,
              attacksMade: 0,
              summonedThisTurn: true,
              positionChangedThisTurn: true,
            };
            setFlash(s, 'fusion', `METAMORPHOSIS: ${getCard(fusionCode).name}!`);
            emitSummonEvent(s, side, mSlot, fusionCode, 'FUSION', false);
            pushLog(s, `${me.name} tributed a Level ${lv} monster for ${getCard(fusionCode).name}!`);
          }
        }
      }
    } else if (tag === 'machine_angel_pick_ritual') {
      const ritualCode = selectedIds[0].split(':')[1];
      const ritCard = getCard(ritualCode);
      const ritTarget = me.hand.find((h) => h.passcode === ritualCode);
      const needLv = ritCard.level ?? 6;
      let paidLv = 0;
      if (firstEmptyZone(me.monsters) === -1) {
        for (let i = 0; i < 5; i++) {
          if (me.monsters[i]) {
            paidLv += getCard(me.monsters[i]!.passcode).level ?? 0;
            sendMonsterToGy(s, side, i);
            break;
          }
        }
      }
      for (let i = me.hand.length - 1; i >= 0 && paidLv < needLv; i--) {
        if (ritTarget && me.hand[i].uid === ritTarget.uid) continue;
        const hc = getCard(me.hand[i].passcode);
        if (hc.category === 'monster') {
          paidLv += hc.level ?? 0;
          addCardToGy(me, me.hand.splice(i, 1)[0].passcode);
        }
      }
      for (let i = 0; i < 5 && paidLv < needLv; i++) {
        if (me.monsters[i]) {
          paidLv += getCard(me.monsters[i]!.passcode).level ?? 0;
          sendMonsterToGy(s, side, i);
        }
      }
      const updIdx = ritTarget
        ? me.hand.findIndex((h) => h.uid === ritTarget.uid)
        : me.hand.findIndex((h) => h.passcode === ritCard.passcode);
      const mSlot = firstEmptyZone(me.monsters);
      if (updIdx !== -1 && mSlot !== -1) {
        me.hand.splice(updIdx, 1);
        me.monsters[mSlot] = {
          uid: nextUid('rit'),
          passcode: ritCard.passcode,
          position: 'ATK',
          faceDown: false,
          owner: side,
          controller: side,
          properlySummoned: true,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
        };
        setFlash(s, 'fusion', `RITUAL: ${ritCard.name}!`);
        emitSummonEvent(s, side, mSlot, ritCard.passcode, 'RITUAL', false);
        pushLog(s, `${me.name} Ritual Summoned ${ritCard.name}!`);
        triggerOnSummonEffects(s, side, mSlot, false);
      }
    } else if (tag === 'armed_dragon_levelup') {
      const [, slotStr, nextCode] = selectedIds[0].split(':');
      const fSlot = Number(slotStr);
      if (me.monsters[fSlot]) {
        performArmedDragonLevelUp(s, side, fSlot, nextCode);
      }
      if (choice.context?.finishEndPhaseAfter && !s.winner) {
        return finishEndPhaseTransition(s);
      }
    } else if (tag === 'cyber_stein') {
      const code = selectedIds[0].split(':')[1];
      const mSlot = firstEmptyZone(me.monsters);
      if (code && mSlot !== -1) {
        const exIdx = me.extraDeck.indexOf(code);
        if (exIdx !== -1) me.extraDeck.splice(exIdx, 1);
        me.monsters[mSlot] = {
          uid: nextUid('cs'),
          passcode: code,
          position: 'ATK',
          faceDown: false,
          owner: side,
          controller: side,
          properlySummoned: false,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
        };
        setFlash(s, 'fusion', `CYBER-STEIN: ${getCard(code).name}!`);
        emitSummonEvent(s, side, mSlot, code, 'SPECIAL', false);
        pushLog(s, `Cyber-Stein Special Summoned ${getCard(code).name}!`);
      }
    } else if (tag === 'bounce_monster') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      if (targetM) {
        const tName = targetM.faceDown ? 'face-down monster' : getCard(targetM.passcode).name;
        const ownerSide: DuelSide = targetM.owner ?? targetSide;
        s[targetSide].monsters[mIdx] = null;
        cleanupLinkedCardsForMonster(s, targetM.uid);
        if (getCard(targetM.passcode).frame !== 'fusion') {
          s[ownerSide].hand.push({ uid: nextUid('hh'), passcode: targetM.passcode });
        } else {
          s[ownerSide].extraDeck.push(targetM.passcode);
        }
        setFlash(s, 'spell', `BOUNCED ${tName}!`);
        pushLog(s, `Hane-Hane returned ${tName} to the hand!`);
      }
    } else if (tag === 'change_of_heart') {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      const mySlot = firstEmptyZone(me.monsters);
      if (targetM && mySlot !== -1) {
        if (isProtectedByCyberPhoenix(s, targetSide, targetM)) {
          pushLog(s, `Cyber Phoenix negated ${getCard(choice.sourcePasscode).name} targeting ${getCard(targetM.passcode).name}!`);
        } else {
          s[targetSide].monsters[mIdx] = null;
          targetM.controlledTempUntilEp = true;
          targetM.controller = side;
          targetM.faceDown = false;
          targetM.position = 'ATK';
          me.monsters[mySlot] = targetM;
          const tName = getCard(targetM.passcode).name;
          setFlash(s, 'spell', `CONTROL: ${tName}!`);
          pushLog(s, `${me.name} took control of ${tName} until the End Phase!`);
        }
      }
    } else if (tag === 'relinquished_absorb' && choice.context?.fieldSlot !== undefined) {
      const [, tSide, idxStr] = selectedIds[0].split(':');
      const mIdx = Number(idxStr);
      const targetSide = tSide as DuelSide;
      const targetM = s[targetSide].monsters[mIdx];
      const rel = me.monsters[choice.context.fieldSlot];
      if (targetM && rel) {
        const tCard = getCard(targetM.passcode);
        const atkVal = tCard.atk ?? 0;
        const defVal = tCard.def ?? 0;
        const absorbedOwner = targetM.owner ?? targetSide;
        s[targetSide].monsters[mIdx] = null;
        cleanupLinkedCardsForMonster(s, targetM.uid);
        rel.equippedStats = {
          atk: atkVal,
          def: defVal,
          name: tCard.name,
          passcode: targetM.passcode,
          ownerSide: absorbedOwner,
        };
        setFlash(s, 'spell', `ABSORBED ${tCard.name}!`);
        pushLog(s, `Relinquished absorbed ${tCard.name} (${atkVal} ATK / ${defVal} DEF)!`);
      }
    }
  }

  // Pop next queued mandatory/optional trigger (e.g. second Sangan tributed) before resolving post-summon windows
  if (!s.pendingChoice && !s.winner) {
    popPendingChoiceQueue(s, choice.context);
  }

  // Run deferred summon response check if tribute (e.g., Sangan) opened a choice first
  if (!s.pendingChoice && !s.winner && s.postChoiceSummon) {
    const pcs = s.postChoiceSummon;
    s.postChoiceSummon = null;
    triggerOnSummonEffects(
      s,
      pcs.side,
      pcs.slot,
      pcs.wasNormalOrFlip,
      pcs.flipEffectPending,
      pcs.passcode,
      pcs.wasFaceUp
    );
  }

  // Resume opponent Battle Phase or finish End Phase if interrupted!
  if (!s.pendingChoice && !s.responseWindow && !s.winner && choice.context?.finishEndPhaseAfter) {
    return finishEndPhaseTransition(s);
  }
  if (!s.pendingChoice && !s.responseWindow && !s.winner && choice.context?.resumeOpponentTurn && s.activeSide === 'opponent') {
    if (choice.context.resumeOpponentStage === 'turn_main') return runOpponentTurn(s);
    return choice.context.resumeOpponentStage === 'main'
      ? finishOpponentMainAndBattle(s)
      : continueOpponentBattlePhase(s, (choice.context.postBattleSlot ?? 0));
  }
  void oppSide;
  return s;
}

export function cancelPendingChoice(prev: DuelState): DuelState {
  if (!prev.pendingChoice || !prev.pendingChoice.optional) return prev;
  const s = cloneState(prev);
  const choice = s.pendingChoice!;
  s.pendingChoice = null;
  pushLog(s, `${s[choice.side].name} declined to activate ${getCard(choice.sourcePasscode).name}.`);
  if (!s.winner) {
    popPendingChoiceQueue(s, choice.context);
  }
  if (!s.pendingChoice && !s.winner && s.postChoiceSummon) {
    const pcs = s.postChoiceSummon;
    s.postChoiceSummon = null;
    triggerOnSummonEffects(
      s,
      pcs.side,
      pcs.slot,
      pcs.wasNormalOrFlip,
      pcs.flipEffectPending,
      pcs.passcode,
      pcs.wasFaceUp
    );
  }
  if (!s.pendingChoice && !s.responseWindow && !s.winner && choice.context?.finishEndPhaseAfter) {
    return finishEndPhaseTransition(s);
  }
  if (!s.pendingChoice && !s.responseWindow && !s.winner && choice.context?.resumeOpponentTurn && s.activeSide === 'opponent') {
    if (choice.context.resumeOpponentStage === 'turn_main') return runOpponentTurn(s);
    return choice.context.resumeOpponentStage === 'main'
      ? finishOpponentMainAndBattle(s)
      : continueOpponentBattlePhase(s, choice.context.postBattleSlot ?? 0);
  }
  return s;
}

function performArmedDragonLevelUp(
  s: DuelState,
  side: DuelSide,
  slot: number,
  nextPasscode: string
): boolean {
  const me = s[side];
  const cur = me.monsters[slot];
  if (!cur) return false;
  let sourceZone: 'deck' | 'hand' | null = null;
  let sourceIdx = me.hand.findIndex((h) => h.passcode === nextPasscode);
  if (sourceIdx !== -1) {
    sourceZone = 'hand';
  } else {
    sourceIdx = me.deck.indexOf(nextPasscode);
    if (sourceIdx !== -1) sourceZone = 'deck';
  }
  if (!sourceZone) return false;

  const oldName = getCard(cur.passcode).name;
  sendMonsterToGy(s, side, slot);
  const newSlot = firstEmptyZone(me.monsters);
  if (newSlot === -1) return false;

  if (sourceZone === 'hand') {
    me.hand.splice(sourceIdx, 1);
  } else {
    me.deck.splice(sourceIdx, 1);
    me.deck = shuffle(me.deck);
  }

  const nextCard = getCard(nextPasscode);
  me.monsters[newSlot] = {
    uid: nextUid('adlv'),
    passcode: nextPasscode,
    position: 'ATK',
    faceDown: false,
    owner: side,
    controller: side,
    properlySummoned: true,
    atkBonus: 0,
    defBonus: 0,
    attacksMade: 0,
    summonedThisTurn: true,
    positionChangedThisTurn: true,
  };
  setFlash(s, 'summon', `LEVEL UP: ${nextCard.name}!`);
  pushLog(s, `${me.name} sent ${oldName} to GY to Special Summon ${nextCard.name}!`);
  triggerOnSummonEffects(s, side, newSlot, false);
  return true;
}

function getAiResponseThreshold(diff: DuelModifiers['aiDifficulty']): number {
  if (diff === 'rookie') return 0.35;
  if (diff === 'academy') return 0.7;
  if (diff === 'rival') return 0.9;
  return 1.0;
}

function pickBestAiSummonResponse(
  s: DuelState,
  aiSide: DuelSide,
  summonedSide: DuelSide,
  summonedSlot: number,
  candidates: ResponseWindowState['candidates']
): ResponseWindowState['candidates'][number] | null {
  const m = s[summonedSide].monsters[summonedSlot];
  if (!m) return null;
  const diff = s.modifiers.aiDifficulty ?? 'academy';
  const oppCount = countMonsters(s[summonedSide]);
  const myCount = countMonsters(s[aiSide]);
  const effAtk = getEffectiveStats(m, summonedSide, s).atk;
  const sCard = getCard(m.passcode);

  // Rookie AI occasionally skips optimal trap response
  if (diff === 'rookie' && Math.random() > 0.55) return null;

  const bottomless = candidates.find((c) => c.passcode === '29401950');
  if (bottomless && effAtk >= 1500) return bottomless;

  const trapHole = candidates.find((c) => c.passcode === '04206964');
  if (trapHole && effAtk >= 1200) return trapHole;

  const torrential = candidates.find((c) => c.passcode === '53582587');
  if (torrential && (oppCount >= 2 || (oppCount > myCount && effAtk >= 1800))) return torrential;

  const solemn = candidates.find((c) => c.passcode === '41420027');
  if (solemn && s[aiSide].lp >= 2200 && (sCard.frame === 'fusion' || effAtk >= 2100 || sCard.effectId === 'hero_stratos_search')) {
    return solemn;
  }
  return null;
}

function pickBestAiAttackResponse(
  s: DuelState,
  aiSide: DuelSide,
  pb: PendingBattleContext,
  candidates: ResponseWindowState['candidates']
): ResponseWindowState['candidates'][number] | null {
  const me = s[aiSide];
  const atkM = s[pb.attackerSide].monsters[pb.attackerSlot];
  if (!atkM) return null;
  const atkCard = getCard(atkM.passcode);
  const atkVal = getEffectiveStats(atkM, pb.attackerSide, s).atk;
  const diff = s.modifiers.aiDifficulty ?? 'academy';
  if (diff === 'rookie' && Math.random() > 0.6) return null;

  const atkCount = s[pb.attackerSide].monsters.filter((xm) => xm && !xm.faceDown && xm.position === 'ATK').length;
  const trapImm = isWildheartImmune(atkCard, me, s[pb.attackerSide]);
  const cybProtected = isProtectedByCyberPhoenix(s, pb.attackerSide, atkM);

  const mirror = candidates.find((c) => c.passcode === '44095762');
  if (mirror && !trapImm && (atkCount >= 2 || pb.targetSlot === 'direct' || atkVal >= 1800)) return mirror;

  const negAtk = candidates.find((c) => c.passcode === '14315573');
  if (negAtk && (pb.targetSlot === 'direct' || atkVal >= 1700 || me.lp <= atkVal)) return negAtk;

  const cyl = candidates.find((c) => c.passcode === '62279055');
  if (cyl && !trapImm && (atkVal >= 1500 || s[pb.attackerSide].lp <= atkVal)) return cyl;

  const sak = candidates.find((c) => c.passcode === '56120475');
  if (sak && !trapImm && !cybProtected && (pb.targetSlot === 'direct' || atkVal >= 1500)) return sak;

  const ring = candidates.find((c) => c.passcode === '83555666');
  if (ring && !trapImm && !cybProtected && me.lp > atkVal && (s[pb.attackerSide].lp <= atkVal || atkVal >= 2200)) return ring;

  const comp = candidates.find((c) => c.passcode === '94192409');
  if (comp && !trapImm && !cybProtected && (atkCard.frame === 'fusion' || atkVal >= 1900)) return comp;

  const wab = candidates.find((c) => c.passcode === '12607053');
  if (wab && (pb.targetSlot === 'direct' || me.lp <= atkVal)) return wab;

  const roar = candidates.find((c) => c.passcode === '36361633');
  if (roar && (pb.targetSlot === 'direct' || me.lp <= atkVal)) return roar;

  return null;
}

export function activateSetCard(prev: DuelState, side: DuelSide, slot: number): DuelState {
  if (prev.winner || prev.pendingChoice || prev.responseWindow) return prev;
  const s = cloneState(prev);
  const me = s[side];
  const st = me.spellTraps[slot];
  if (!st || !st.faceDown) return prev;
  const card = getCard(st.passcode);
  if (card.category === 'trap' && (st.setThisTurn || isTrapNegatedOnField(s))) return prev;

  if (card.effectId === 'call_of_the_haunted') {
    const mSlot = firstEmptyZone(me.monsters);
    if (mSlot === -1) return prev;
    const candidates = me.graveyard
      .map((p, i) => ({ p, i, c: getCard(p), g: me.gyMeta[i] }))
      .filter((x) => canBeSpecialSummonedFromGy(x.c, x.g));
    if (candidates.length === 0) return prev;

    if (side === 'opponent' && !s.modifiers.pvpHumanOpponent) {
      candidates.sort((a, b) => (b.c.atk ?? 0) - (a.c.atk ?? 0));
      const best = candidates[0];
      removeGyByIndex(me, best.i);
      const rev = best.c;
      const mUid = nextUid('ch');
      st.faceDown = false;
      st.setThisTurn = false;
      st.linkedMonsterUid = mUid;
      me.monsters[mSlot] = {
        uid: mUid,
        passcode: rev.passcode,
        position: 'ATK',
        faceDown: false,
        owner: side,
        controller: side,
        properlySummoned: true,
        atkBonus: 0,
        defBonus: 0,
        attacksMade: 0,
        summonedThisTurn: true,
        positionChangedThisTurn: true,
      };
      setFlash(s, 'trap', `CALL OF THE HAUNTED: ${rev.name}!`);
      emitSummonEvent(s, side, mSlot, rev.passcode, 'SPECIAL', false);
      pushLog(s, `${me.name} activated Call of the Haunted to revive ${rev.name}!`);
      triggerOnSummonEffects(s, side, mSlot, false);
      return s;
    }

    s.pendingChoice = {
      id: nextUid('choice'),
      side,
      kind: 'gy_revive',
      sourcePasscode: card.passcode,
      title: 'Call of the Haunted — Select Target',
      prompt: 'Choose 1 monster in your Graveyard to Special Summon in Attack Position.',
      minSelect: 1,
      maxSelect: 1,
      optional: false,
      searchable: true,
      options: candidates.map((x) => ({
        id: `gy_me:${x.i}`,
        passcode: x.p,
        sourceLabel: 'Your GY',
      })),
      context: { effectTag: 'call_of_the_haunted', spellSlot: slot },
    };
    return s;
  }

  if (card.effectId === 'waboku' || st.passcode === '12607053') {
    me.spellTraps[slot] = null;
    addCardToGy(me, card.passcode);
    me.noBattleDamageThisTurn = true;
    me.noBattleDestroyThisTurn = true;
    emitSpellTrapEvent(s, side, card, { slot });
    setFlash(s, 'trap', 'WABOKU!');
    pushLog(s, `${me.name} activated Waboku! Protected from battle damage & destruction!`);
    return s;
  }

  if (st.passcode === '36361633') {
    const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
    me.spellTraps[slot] = null;
    addCardToGy(me, card.passcode);
    s[oppSide].attacksBlockedThisTurn = true;
    emitSpellTrapEvent(s, side, card, { slot });
    setFlash(s, 'trap', 'THREATENING ROAR!');
    pushLog(s, `${me.name} activated Threatening Roar! Opponent cannot declare attacks this turn.`);
    return s;
  }

  if (st.passcode === '83968380') {
    me.spellTraps[slot] = null;
    addCardToGy(me, card.passcode);
    emitSpellTrapEvent(s, side, card, { slot });
    drawCards(s, side, 1);
    setFlash(s, 'trap', 'JAR OF GREED (+1)!');
    pushLog(s, `${me.name} activated Jar of Greed and drew 1 card!`);
    return s;
  }

  if (st.passcode === '51452091' || st.passcode === '85742772') {
    st.faceDown = false;
    st.setThisTurn = false;
    recomputeContinuousModifiers(s);
    emitSpellTrapEvent(s, side, card, { slot });
    setFlash(s, 'trap', card.name.toUpperCase());
    pushLog(s, `${me.name} activated Continuous Trap: ${card.name}!`);
    return s;
  }

  if (st.passcode === '82732705') {
    if (me.lp <= 1000) return prev;
    dealDamage(s, side, 1000, 'Skill Drain activation');
    if (s.winner) return s;
    st.faceDown = false;
    st.setThisTurn = false;
    recomputeContinuousModifiers(s);
    emitSpellTrapEvent(s, side, card, { slot });
    setFlash(s, 'trap', 'SKILL DRAIN!');
    pushLog(s, `${me.name} paid 1000 LP to activate Skill Drain! Field monster effects negated!`);
    return s;
  }

  // Trap Monsters (Embodiment of Apophis, Metal Reflect Slime, Stronghold, Zoma, Cyber Shadow Gardna)
  if (TRAP_MONSTER_PASSCODES[st.passcode]) {
    const mSlot = firstEmptyZone(me.monsters);
    if (mSlot === -1) return prev;
    const mUid = nextUid('tm');
    st.faceDown = false;
    st.setThisTurn = false;
    st.linkedMonsterUid = mUid;
    me.monsters[mSlot] = {
      uid: mUid,
      passcode: st.passcode,
      position: st.passcode === '26905245' || st.passcode === '13955608' ? 'DEF' : 'ATK',
      faceDown: false,
      owner: side,
      controller: side,
      properlySummoned: true,
      atkBonus: 0,
      defBonus: 0,
      attacksMade: 0,
      summonedThisTurn: true,
      positionChangedThisTurn: true,
    };
    recomputeContinuousModifiers(s);
    emitSpellTrapEvent(s, side, card, { slot });
    recordDuelEvent(s, side, 'trap_monster', `${card.name} morphed into Monster Zone`, {
      side,
      stSlot: slot,
      monsterSlot: mSlot,
      passcode: card.passcode,
      cardName: card.name,
    });
    emitSummonEvent(s, side, mSlot, st.passcode, 'SPECIAL', false);
    setFlash(s, 'trap', `${card.name.toUpperCase()}!`);
    pushLog(s, `${me.name} activated ${card.name} — Trap Monster materialized!`);
    triggerOnSummonEffects(s, side, mSlot, false);
    return s;
  }

  if (st.passcode === '83555666' || st.passcode === '94192409') {
    const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
    const opp = s[oppSide];
    const pool = [
      ...opp.monsters.map((m, idx) => ({ m, idx, tSide: oppSide })),
      ...me.monsters.map((m, idx) => ({ m, idx, tSide: side })),
    ].filter((x): x is { m: FieldMonster; idx: number; tSide: DuelSide } =>
      x.m !== null && (st.passcode === '94192409' || !x.m.faceDown)
    );
    if (pool.length === 0) return prev;
    me.spellTraps[slot] = null;
    addCardToGy(me, card.passcode);

    if (pool.length > 1 && (side === 'player' || s.modifiers.pvpHumanOpponent)) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'field_target',
        sourcePasscode: card.passcode,
        title: `${card.name} — Select Monster`,
        prompt:
          st.passcode === '83555666'
            ? 'Destroy 1 face-up monster and inflict its ATK as damage to both players.'
            : 'Return 1 monster on the field to the hand.',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: pool.map((t) => ({
          id: `mon:${t.tSide}:${t.idx}`,
          passcode: t.m.faceDown && t.tSide !== side ? '40640057' : t.m.passcode,
          sourceLabel: `${t.tSide === side ? 'Your' : 'Opponent'} M${t.idx + 1}`,
          zoneMeta:
            t.m.faceDown && t.tSide !== side
              ? 'Set Face-Down Monster'
              : `ATK ${getEffectiveStats(t.m, t.tSide, s).atk}`,
        })),
        context: { effectTag: st.passcode === '83555666' ? 'ring_of_destruction' : 'compulsory_evac' },
      };
      return s;
    }

    const t = pool[0];
    const tCard = getCard(t.m.passcode);
    if (isWildheartImmune(tCard, me, s[t.tSide])) {
      pushLog(s, `Elemental HERO Wildheart is unaffected by ${card.name}!`);
      return s;
    }
    if (isProtectedByCyberPhoenix(s, t.tSide, t.m)) {
      pushLog(s, `Cyber Phoenix negated ${card.name} targeting ${tCard.name}!`);
      return s;
    }
    if (st.passcode === '83555666') {
      const dmg = getEffectiveStats(t.m, t.tSide, s).atk;
      sendMonsterToGy(s, t.tSide, t.idx);
      dealDamage(s, side, dmg, 'Ring of Destruction');
      if (!s.winner) dealDamage(s, oppSide, dmg, 'Ring of Destruction');
      setFlash(s, 'trap', 'RING OF DESTRUCTION!');
      pushLog(s, `${me.name} activated Ring of Destruction (${dmg} damage to both players)!`);
    } else {
      const ownerSide: DuelSide = t.m.owner ?? t.tSide;
      s[t.tSide].monsters[t.idx] = null;
      cleanupLinkedCardsForMonster(s, t.m.uid);
      if (tCard.frame !== 'fusion') {
        s[ownerSide].hand.push({ uid: nextUid('ev'), passcode: t.m.passcode });
      } else {
        s[ownerSide].extraDeck.push(t.m.passcode);
      }
      setFlash(s, 'trap', 'COMPULSORY EVAC!');
      pushLog(s, `${me.name} bounced ${tCard.name} with Compulsory Evacuation Device!`);
    }
    return s;
  }

  if (st.passcode === '60082869' || st.passcode === '05318639') {
    const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
    const opts = getAllSpellTrapOptionsOnField(s, side).filter((o) =>
      st.passcode === '60082869' ? o.id.includes(`:${oppSide}`) : true
    );
    if (opts.length === 0) return prev;
    me.spellTraps[slot] = null;
    addCardToGy(me, card.passcode);
    if (opts.length > 1 && (side === 'player' || s.modifiers.pvpHumanOpponent)) {
      s.pendingChoice = {
        id: nextUid('choice'),
        side,
        kind: 'field_target',
        sourcePasscode: card.passcode,
        title: `${card.name} — Select Spell/Trap`,
        prompt: 'Choose 1 Spell/Trap Card on the field to destroy.',
        minSelect: 1,
        maxSelect: 1,
        optional: false,
        searchable: false,
        options: opts,
        context: { effectTag: 'destroy_st' },
      };
      return s;
    }
    applySpellTrapDestroyOption(s, opts[0].id);
    recomputeContinuousModifiers(s);
    setFlash(s, 'trap', `${card.name.toUpperCase()}!`);
    return s;
  }

  if (
    card.category === 'spell' &&
    card.spellTrapKind === 'Quick-Play' &&
    !st.setThisTurn
  ) {
    me.spellTraps[slot] = null;
    me.hand.push({ uid: nextUid('qp'), passcode: st.passcode });
    const after = activateSpellFromHand(s, side, me.hand.length - 1);
    if (after === s) return prev;
    return after;
  }

  return prev;
}

export function canMonsterAttack(state: DuelState, side: DuelSide, slot: number): boolean {
  if (
    state.winner ||
    state.activeSide !== side ||
    state.phase !== 'BP' ||
    state.pendingChoice ||
    state.responseWindow ||
    state.pendingReplay ||
    state.pendingBattle
  ) {
    return false;
  }
  if (state.turn === 1) return false;
  if (state[side].attacksBlockedThisTurn) return false;
  const opp = state[side === 'player' ? 'opponent' : 'player'];
  if (opp.swordsTurnsLeft > 0) return false;
  const m = state[side].monsters[slot];
  if (!m || m.faceDown || m.position !== 'ATK') return false;
  const card = getCard(m.passcode);
  if (
    isGravityBindActive(state) &&
    card.frame !== 'xyz' &&
    card.frame !== 'link' &&
    getEffectiveLevel(card, state[side], opp) >= 4
  ) {
    return false;
  }
  const maxAttacks = card.effectId === 'cyber_twin_double' ? 2 : 1;
  return m.attacksMade < maxAttacks;
}

function handleBattleDestructionOrRelinquishedShield(
  s: DuelState,
  targetSide: DuelSide,
  targetSlot: number,
  opts: {
    negatedByBeast?: boolean;
    resumeOpponentTurn?: boolean;
    postBattleSlot?: number;
  }
): boolean {
  const d = s[targetSide];
  const m = d.monsters[targetSlot];
  if (!m) return false;
  if (m.passcode === '64631466' && m.equippedStats) {
    const eq = m.equippedStats;
    m.equippedStats = undefined;
    if (eq.passcode) {
      const ownerSide = eq.ownerSide ?? (targetSide === 'player' ? 'opponent' : 'player');
      addCardToGy(s[ownerSide], eq.passcode);
    }
    pushLog(s, `Relinquished's equipped ${eq.name} was destroyed instead of Relinquished!`);
    setFlash(s, 'spell', 'EQUIP SHIELD ABSORBED!');
    return false;
  }
  if (opts.negatedByBeast) {
    m.effectsNegated = true;
  }
  sendMonsterToGy(s, targetSide, targetSlot, {
    destroyedByBattle: true,
    resumeOpponentTurn: opts.resumeOpponentTurn,
    postBattleSlot: opts.postBattleSlot,
  });
  return true;
}

function triggerHydrogeddonOnBattleDestroy(
  s: DuelState,
  side: DuelSide,
  attackerSlot: number
): void {
  const atkM = s[side].monsters[attackerSlot];
  if (!atkM || atkM.passcode !== '22587018' || isSkillDrainActive(s) || atkM.effectsNegated) return;
  const me = s[side];
  const emptySlot = firstEmptyZone(me.monsters);
  const deckIdx = me.deck.indexOf('22587018');
  if (emptySlot === -1 || deckIdx === -1) return;
  me.deck.splice(deckIdx, 1);
  me.deck = shuffle(me.deck);
  me.monsters[emptySlot] = {
    uid: nextUid('hyd'),
    passcode: '22587018',
    position: 'ATK',
    faceDown: false,
    owner: side,
    controller: side,
    properlySummoned: true,
    atkBonus: 0,
    defBonus: 0,
    attacksMade: 0,
    summonedThisTurn: false,
    positionChangedThisTurn: false,
  };
  setFlash(s, 'summon', 'HYDROGEDDON PACK!');
  pushLog(s, `${me.name}'s Hydrogeddon Special Summoned another Hydrogeddon from the Deck!`);
}

function executeBattleDamageCalc(s: DuelState, pb: PendingBattleContext): DuelState {
  if (s.winner) return s;
  const side = pb.attackerSide;
  const attackerSlot = pb.attackerSlot;
  const targetSlot = pb.targetSlot;
  const resumeOpponentTurn = Boolean(pb.resumeOpponentTurn);
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const me = s[side];
  const opp = s[oppSide];
  const atkM = me.monsters[attackerSlot];
  if (!atkM || atkM.faceDown || atkM.position !== 'ATK') return s;
  const atkCard = getCard(atkM.passcode);

  s.battleStep = 'DAMAGE_CALC';
  let { atk } = getEffectiveStats(atkM, side, s);

  if (targetSlot === 'direct') {
    if (countMonsters(opp) > 0) return s;
    if (atkCard.passcode === '11460577') atk += 500;
    setFlash(s, 'attack', `${atkCard.name} DIRECT!`);
    pushLog(s, `${atkCard.name} attacks ${opp.name} directly!`);
    if (!opp.noBattleDamageThisTurn) {
      dealDamage(s, oppSide, atk, `${atkCard.name} direct attack`);
      if (s.winner === side) {
        s.lastFinisherName = atkCard.name;
        s.lastFinisherPasscode = atkCard.passcode;
      }
    } else {
      pushLog(s, `Battle damage was prevented!`);
    }
    s.battleStep = 'DAMAGE_AFTER';
    return s;
  }

  const defM = opp.monsters[targetSlot];
  if (!defM) return s;
  const wasFaceDown = defM.faceDown;
  if (wasFaceDown) {
    defM.faceDown = false;
    emitSummonEvent(s, oppSide, targetSlot, defM.passcode, 'FLIP', false);
  }
  const defCard = getCard(defM.passcode);
  const defStats = getEffectiveStats(defM, oppSide, s);

  const hasSkyscraper = me.fieldSpell === '63035430' || opp.fieldSpell === '63035430';
  if (hasSkyscraper && isElementalHero(atkCard) && atk < defStats.atk) {
    atk += 1000;
    pushLog(
      s,
      `Skyscraper activates! ${atkCard.name} vs ${defCard.name} (${defStats.atk} ATK) — gains +1000 ATK (${atk} ATK) during damage calculation!`
    );
  }

  const atkCannotBeDestroyed = atkCard.passcode === '10248389' && countMonsters(opp) === 1;
  const defCannotBeDestroyed = defCard.passcode === '10248389' && countMonsters(me) === 1;
  const isBeast = atkCard.passcode === '10509340' && !isSkillDrainActive(s) && !atkM.effectsNegated;
  const atkIsEquippedRelinq = atkM.passcode === '64631466' && Boolean(atkM.equippedStats) && !isSkillDrainActive(s);
  const defIsEquippedRelinq = defM.passcode === '64631466' && Boolean(defM.equippedStats) && !isSkillDrainActive(s);

  setFlash(s, 'attack', `${atkCard.name} VS ${defCard.name}!`);
  const hasPiercing =
    (atkCard.effectId === 'piercing' && !isSkillDrainActive(s) && !atkM.effectsNegated) ||
    Boolean(atkM.piercingThisTurn);

  if (defM.position === 'ATK') {
    if (atk > defStats.atk) {
      const diff = atk - defStats.atk;
      let destroyedDef = false;
      if (!opp.noBattleDestroyThisTurn && !defCannotBeDestroyed) {
        destroyedDef = handleBattleDestructionOrRelinquishedShield(s, oppSide, targetSlot, {
          negatedByBeast: isBeast,
          resumeOpponentTurn,
          postBattleSlot: attackerSlot,
        });
        if (destroyedDef) {
          pushLog(s, `${atkCard.name} (${atk}) destroyed ${defCard.name} (${defStats.atk})!`);
          if (atkCard.passcode === '46384672') atkM.destroyedMonsterByBattleThisTurn = true;
          triggerHydrogeddonOnBattleDestroy(s, side, attackerSlot);
        }
      } else {
        pushLog(s, `${defCard.name} could not be destroyed by battle!`);
      }
      if (!opp.noBattleDamageThisTurn && diff > 0) {
        dealDamage(s, oppSide, diff, 'Battle');
        if (defIsEquippedRelinq && !s.winner) {
          dealDamage(s, side, diff, 'Relinquished reflection');
        }
      }
      if (destroyedDef && atkCard.effectId === 'flame_wingman_burn' && !s.winner) {
        const burn = atkCard.passcode === '77235086' ? defCard.def ?? 0 : defCard.atk ?? 0;
        if (burn > 0) dealDamage(s, oppSide, burn, `${atkCard.name} effect`);
      }
    } else if (atk < defStats.atk) {
      const diff = defStats.atk - atk;
      if (!me.noBattleDestroyThisTurn && !atkCannotBeDestroyed) {
        handleBattleDestructionOrRelinquishedShield(s, side, attackerSlot, {
          resumeOpponentTurn,
          postBattleSlot: attackerSlot,
        });
      }
      pushLog(s, `${defCard.name} (${defStats.atk}) overpowered ${atkCard.name} (${atk})!`);
      if (!me.noBattleDamageThisTurn && diff > 0) {
        dealDamage(s, side, diff, 'Battle');
        if (atkIsEquippedRelinq && !s.winner) {
          dealDamage(s, oppSide, diff, 'Relinquished reflection');
        }
      }
    } else {
      if (atk > 0) {
        let destroyedDef = false;
        if (!opp.noBattleDestroyThisTurn && !defCannotBeDestroyed) {
          destroyedDef = handleBattleDestructionOrRelinquishedShield(s, oppSide, targetSlot, {
            negatedByBeast: isBeast,
            resumeOpponentTurn,
            postBattleSlot: attackerSlot,
          });
          if (destroyedDef && atkCard.passcode === '46384672') {
            atkM.destroyedMonsterByBattleThisTurn = true;
          }
        }
        if (!me.noBattleDestroyThisTurn && !atkCannotBeDestroyed) {
          handleBattleDestructionOrRelinquishedShield(s, side, attackerSlot, {
            resumeOpponentTurn,
            postBattleSlot: attackerSlot,
          });
        }
        pushLog(s, `${atkCard.name} and ${defCard.name} clashed at equal ATK (${atk})!`);
      } else {
        pushLog(s, `0 ATK monsters cannot destroy each other by battle.`);
      }
    }
  } else {
    if (atk > defStats.def) {
      let destroyedDef = false;
      if (!opp.noBattleDestroyThisTurn && !defCannotBeDestroyed) {
        destroyedDef = handleBattleDestructionOrRelinquishedShield(s, oppSide, targetSlot, {
          negatedByBeast: isBeast,
          resumeOpponentTurn,
          postBattleSlot: attackerSlot,
        });
        if (destroyedDef) {
          pushLog(s, `${atkCard.name} (${atk}) shattered ${defCard.name} (${defStats.def} DEF)!`);
          if (atkCard.passcode === '46384672') atkM.destroyedMonsterByBattleThisTurn = true;
          triggerHydrogeddonOnBattleDestroy(s, side, attackerSlot);
        }
      } else {
        pushLog(s, `${defCard.name} could not be destroyed by battle!`);
      }
      if (hasPiercing && !opp.noBattleDamageThisTurn) {
        const pierceDmg = atk - defStats.def;
        dealDamage(s, oppSide, pierceDmg, `${atkCard.name} piercing`);
        if (defIsEquippedRelinq && !s.winner) {
          dealDamage(s, side, pierceDmg, 'Relinquished reflection');
        }
      }
      if (destroyedDef && atkCard.effectId === 'flame_wingman_burn' && !s.winner) {
        const burn = atkCard.passcode === '77235086' ? defCard.def ?? 0 : defCard.atk ?? 0;
        if (burn > 0) dealDamage(s, oppSide, burn, `${atkCard.name} effect`);
      }
    } else if (atk < defStats.def) {
      const diff = defStats.def - atk;
      pushLog(s, `${defCard.name} (${defStats.def} DEF) repelled ${atkCard.name} (${atk})!`);
      if (!me.noBattleDamageThisTurn) {
        dealDamage(s, side, diff, 'Defense recoil');
        if (atkIsEquippedRelinq && !s.winner) {
          dealDamage(s, oppSide, diff, 'Relinquished reflection');
        }
      }
    } else {
      pushLog(s, `${atkCard.name} (${atk}) tied against ${defCard.name}'s DEF (${defStats.def}).`);
    }
  }

  // Man-Eater Bug / Hane-Hane FLIP triggers if flipped face-up and not negated (Skill Drain / Ancient Gear Beast)
  if (wasFaceDown && !defM.effectsNegated && !isSkillDrainActive(s) && !s.winner) {
    if (defCard.effectId === 'man_eater_bug') {
      const targets = me.monsters
        .map((xm, idx) => ({ xm, idx }))
        .filter((x): x is { xm: FieldMonster; idx: number } => x.xm !== null)
        .sort((a, b) => getEffectiveStats(b.xm, side, s).atk - getEffectiveStats(a.xm, side, s).atk);
      if (targets.length > 0) {
        const t = targets[0];
        pushLog(s, `Man-Eater Bug's FLIP effect destroyed ${getCard(t.xm.passcode).name}!`);
        sendMonsterToGy(s, side, t.idx, {
          resumeOpponentTurn,
          postBattleSlot: attackerSlot,
        });
      }
    } else if (defCard.effectId === 'hane_hane') {
      const targets = me.monsters
        .map((xm, idx) => ({ xm, idx }))
        .filter((x): x is { xm: FieldMonster; idx: number } => x.xm !== null)
        .sort((a, b) => getEffectiveStats(b.xm, side, s).atk - getEffectiveStats(a.xm, side, s).atk);
      if (targets.length > 0) {
        const t = targets[0];
        const tName = getCard(t.xm.passcode).name;
        const ownerSide: DuelSide = t.xm.owner ?? side;
        me.monsters[t.idx] = null;
        cleanupLinkedCardsForMonster(s, t.xm.uid);
        if (getCard(t.xm.passcode).frame !== 'fusion') {
          s[ownerSide].hand.push({ uid: nextUid('hh'), passcode: t.xm.passcode });
        } else {
          s[ownerSide].extraDeck.push(t.xm.passcode);
        }
        pushLog(s, `Hane-Hane's FLIP effect returned ${tName} to the hand!`);
      }
    }
  } else if (wasFaceDown && defM.effectsNegated && (defCard.effectId === 'man_eater_bug' || defCard.effectId === 'hane_hane')) {
    pushLog(s, `${defCard.name}'s FLIP effect was negated by Ancient Gear Beast!`);
  }

  if (s.winner === side && !s.lastFinisherName) {
    s.lastFinisherName = atkCard.name;
    s.lastFinisherPasscode = atkCard.passcode;
  }

  s.battleStep = 'DAMAGE_AFTER';
  return s;
}

export function declareAttack(
  prev: DuelState,
  side: DuelSide,
  attackerSlot: number,
  targetSlot: number | 'direct',
  resumeOpponentTurn = false
): DuelState {
  if (!canMonsterAttack(prev, side, attackerSlot)) return prev;
  const s = cloneState(prev);
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const me = s[side];
  const opp = s[oppSide];
  const atkM = me.monsters[attackerSlot]!;
  const atkCard = getCard(atkM.passcode);

  const oppHasMonsters = countMonsters(opp) > 0;
  if (targetSlot === 'direct' && oppHasMonsters) return prev;
  if (targetSlot !== 'direct' && !opp.monsters[targetSlot]) return prev;

  s.battleStep = 'BATTLE';
  atkM.attacksMade += 1;
  recordDuelEvent(s, side, 'attack_declare', `${atkCard.name} declares an attack!`, {
    attackerSide: side,
    attackerSlot,
    targetSide: oppSide,
    targetSlot,
    passcode: atkCard.passcode,
    cardName: atkCard.name,
    attribute: atkCard.divineAttribute ? 'DIVINE' : atkCard.attribute ?? 'LIGHT',
    atk: getEffectiveStats(atkM, side, s).atk,
  });

  const pb: PendingBattleContext = {
    attackerSide: side,
    attackerSlot,
    targetSlot,
    resumeOpponentTurn,
    originalOpponentMonsterCount: countMonsters(opp),
  };

  // Ancient Gear Golem / Soldier bypass opponent Spell/Traps during attack!
  const bypassAllST = atkCard.passcode === '83104731' || atkCard.passcode === '56094445';
  const trapsNegated = isTrapNegatedOnField(s);
  const cyberBladerBlocked = isCyberBladerNegatingOpp(s, side);

  if (!bypassAllST && !cyberBladerBlocked) {
    const rawCands = getLegalChainResponses(s, oppSide, 2, 'attack_declared');
    const trapImm = isWildheartImmune(atkCard, opp, me) || trapsNegated;
    const eligible = rawCands.filter((c) => {
      if (getCard(c.passcode).category === 'trap' && trapImm) {
        if (c.passcode === '12607053' || c.passcode === '36361633' || c.passcode === '83968380' || c.passcode === '05318639' || c.passcode === '60082869') {
          return !trapsNegated;
        }
        return false;
      }
      if ((c.passcode === '56120475' || c.passcode === '83555666' || c.passcode === '94192409' || c.passcode === '14087893' || c.passcode === '55713623') && isProtectedByCyberPhoenix(s, side, atkM)) {
        return false;
      }
      return true;
    });

    if (eligible.length > 0) {
      if (oppSide === 'opponent' && !s.modifiers.pvpHumanOpponent) {
        const pick = pickBestAiAttackResponse(s, 'opponent', pb, eligible);
        if (pick) {
          s.pendingBattle = pb;
          const [zone, idxStr] = pick.id.split(':');
          const chained = activateCardToChain(s, 'opponent', {
            sourceZone: zone === 'hand' ? 'hand' : 'spellTrap',
            slot: Number(idxStr),
            targetId: `mon:${side}:${attackerSlot}`,
          });
          const top = chained.chain?.[chained.chain.length - 1];
          const minCounterSpeed: SpellSpeed = top?.spellSpeed === 3 ? 3 : 2;
          const playerCounters =
            chained.player.priorityMode !== 'off'
              ? getLegalChainResponses(chained, 'player', minCounterSpeed, 'chain_link')
              : [];
          if (playerCounters.length > 0 && top) {
            chained.responseWindow = {
              id: nextUid('rw'),
              responderSide: 'player',
              triggerEvent: 'chain_link',
              minSpellSpeed: minCounterSpeed,
              prompt: `${chained.opponent.name} activated ${top.cardName}! Chain a response?`,
              candidates: playerCounters,
              attackerSide: side,
              attackerSlot,
              targetSlot,
            };
            return chained;
          }
          return resolveChain(chained);
        }
      } else if (opp.priorityMode !== 'off') {
        s.pendingBattle = pb;
        s.responseWindow = {
          id: nextUid('rw'),
          responderSide: oppSide,
          triggerEvent: 'attack_declared',
          minSpellSpeed: 2,
          prompt: `${atkCard.name} (${getEffectiveStats(atkM, side, s).atk} ATK) declared an attack! Respond?`,
          candidates: eligible,
          attackerSide: side,
          attackerSlot,
          targetSlot,
          resumeOpponentTurn,
          resumeOpponentStage: 'battle',
        };
        return s;
      }
    }
  }

  return executeBattleDamageCalc(s, pb);
}

function finishEndPhaseTransition(s: DuelState): DuelState {
  const active = s[s.activeSide];
  const otherSide: DuelSide = s.activeSide === 'player' ? 'opponent' : 'player';
  const other = s[otherSide];

  for (const m of active.monsters) {
    if (m) {
      m.tempAtkBonusThisTurn = 0;
      m.atkHalvedThisTurn = false;
      m.piercingThisTurn = false;
      m.destroyedMonsterByBattleThisTurn = false;
      if (m.powerBondRecoil) {
        const rec = m.powerBondRecoil;
        m.powerBondRecoil = undefined;
        dealDamage(s, s.activeSide, rec, 'Power Bond recoil');
        if (s.winner) return s;
      }
    }
  }

  s.player.noBattleDamageThisTurn = false;
  s.player.noBattleDestroyThisTurn = false;
  s.player.attacksBlockedThisTurn = false;
  s.player.noEffectDamageThisTurn = false;
  s.player.restrictedNamesThisTurn = [];
  s.player.usedMonsterEffectsThisTurn = {};

  s.opponent.noBattleDamageThisTurn = false;
  s.opponent.noBattleDestroyThisTurn = false;
  s.opponent.attacksBlockedThisTurn = false;
  s.opponent.noEffectDamageThisTurn = false;
  s.opponent.restrictedNamesThisTurn = [];
  s.opponent.usedMonsterEffectsThisTurn = {};

  for (const m of other.monsters) {
    if (m) {
      m.tempAtkBonusThisTurn = 0;
      m.atkHalvedThisTurn = false;
    }
  }

  // Return monsters taken with Change of Heart / Brain Control / Enemy Controller at End Phase
  for (let i = 0; i < 5; i++) {
    const cm = active.monsters[i];
    if (cm && cm.controlledTempUntilEp) {
      active.monsters[i] = null;
      cm.controlledTempUntilEp = false;
      const ownerSide: DuelSide = cm.owner ?? otherSide;
      cm.controller = ownerSide;
      const retSlot = firstEmptyZone(s[ownerSide].monsters);
      if (retSlot !== -1) {
        s[ownerSide].monsters[retSlot] = cm;
        pushLog(s, `${getCard(cm.passcode).name} returned to ${s[ownerSide].name} at End Phase.`);
      } else {
        addCardToGy(s[ownerSide], cm.passcode);
      }
    }
  }

  // Decrement opponent's Swords of Revealing Light visibly on field
  let activeSwordsLeft = 0;
  other.spellTraps.forEach((st, idx) => {
    if (st && st.passcode === '72302403' && st.turnsRemaining !== undefined) {
      st.turnsRemaining -= 1;
      if (st.turnsRemaining <= 0) {
        other.spellTraps[idx] = null;
        addCardToGy(other, st.passcode);
        pushLog(s, `${other.name}'s Swords of Revealing Light expired.`);
      } else {
        activeSwordsLeft = Math.max(activeSwordsLeft, st.turnsRemaining);
      }
    }
  });
  other.swordsTurnsLeft = activeSwordsLeft;

  if (s.modifiers.shadowHazardLpPerTurn && s.modifiers.shadowHazardLpPerTurn > 0 && !s.winner) {
    dealDamage(
      s,
      s.activeSide,
      s.modifiers.shadowHazardLpPerTurn,
      s.modifiers.shadowHazardLabel ?? 'Shadow Duel Miasma'
    );
    if (s.winner) return s;
  }

  if (s.tagState?.enabled && s.activeSide === 'player') {
    const curIdx = s.tagState.activePartnerIdx;
    s.tagState.partnerDecks[curIdx] = [...s.player.deck];
    s.tagState.partnerExtraDecks[curIdx] = [...s.player.extraDeck];
    s.tagState.partnerHands[curIdx] = s.player.hand.map((h) => ({ ...h }));
  }

  s.turn += 1;
  s.activeSide = otherSide;
  if (s.tagState?.enabled && otherSide === 'player') {
    const nextIdx: 0 | 1 = s.tagState.activePartnerIdx === 0 ? 1 : 0;
    s.tagState.activePartnerIdx = nextIdx;
    s.player.name = s.tagState.partnerNames[nextIdx];
    s.player.deck = [...s.tagState.partnerDecks[nextIdx]];
    s.player.extraDeck = [...s.tagState.partnerExtraDecks[nextIdx]];
    s.player.hand = s.tagState.partnerHands[nextIdx].map((h) => ({ ...h }));
  }

  const nextDuelist = s[otherSide];
  nextDuelist.normalSummonedThisTurn = false;
  nextDuelist.heroCityUsedThisTurn = false;
  nextDuelist.monsters.forEach((m) => {
    if (m) {
      m.attacksMade = 0;
      m.summonedThisTurn = false;
      m.positionChangedThisTurn = false;
      m.relinquishedUsedThisTurn = false;
      m.destroyedMonsterByBattleThisTurn = false;
    }
  });
  nextDuelist.spellTraps.forEach((st) => {
    if (st) st.setThisTurn = false;
  });

  // Snatch Steal Standby Phase +1000 LP to opponent controlling the card
  for (const st of s[otherSide === 'player' ? 'opponent' : 'player'].spellTraps) {
    if (st && !st.faceDown && st.passcode === '45986603' && st.equippedToUid) {
      nextDuelist.lp += 1000;
      pushLog(s, `Snatch Steal: ${nextDuelist.name} gained 1000 LP during Standby Phase.`);
    }
  }

  drawCards(s, otherSide, 1);
  if (s.tagState?.enabled && otherSide === 'player') {
    const curIdx = s.tagState.activePartnerIdx;
    s.tagState.partnerDecks[curIdx] = [...s.player.deck];
    s.tagState.partnerExtraDecks[curIdx] = [...s.player.extraDeck];
    s.tagState.partnerHands[curIdx] = s.player.hand.map((h) => ({ ...h }));
  }
  if (s.winner) return s;

  // Armed Dragon LV3 (00980973) Standby Phase Level-Up -> Armed Dragon LV5 (46384672)
  if (!isSkillDrainActive(s)) {
    const lv3Slot = nextDuelist.monsters.findIndex(
      (m) => m && !m.faceDown && !m.effectsNegated && m.passcode === '00980973'
    );
    const hasLv5 =
      nextDuelist.hand.some((h) => h.passcode === '46384672') ||
      nextDuelist.deck.includes('46384672');
    if (lv3Slot !== -1 && hasLv5) {
      if (otherSide === 'opponent' && !s.modifiers.pvpHumanOpponent) {
        performArmedDragonLevelUp(s, 'opponent', lv3Slot, '46384672');
      } else if (!s.pendingChoice) {
        s.pendingChoice = {
          id: nextUid('choice'),
          side: otherSide,
          kind: 'field_target',
          sourcePasscode: '00980973',
          title: 'Armed Dragon LV3 — Standby Phase Level Up',
          prompt: 'Send Armed Dragon LV3 to GY to Special Summon Armed Dragon LV5 from your Hand or Deck?',
          minSelect: 1,
          maxSelect: 1,
          optional: true,
          searchable: false,
          options: [
            {
              id: `lvup:${lv3Slot}:46384672`,
              passcode: '46384672',
              sourceLabel: 'Special Summon LV5',
              zoneMeta: '2400 ATK · Send LV3 to GY',
            },
          ],
          context: { effectTag: 'armed_dragon_levelup' },
        };
      }
    }
  }

  recomputeContinuousModifiers(s);
  s.phase = 'MP1';
  s.battleStep = 'START';
  s.lastActionTimestampMs = Date.now();
  pushLog(s, `--- ${nextDuelist.name}'s Turn ${s.turn} ---`);
  return s;
}

export function advancePhase(prev: DuelState, target?: DuelPhase): DuelState {
  if (prev.winner || prev.pendingChoice || prev.responseWindow) return prev;
  const s = cloneState(prev);
  const order: DuelPhase[] = ['MP1', 'BP', 'MP2', 'EP'];
  let next: DuelPhase;
  if (target) {
    next = target;
  } else {
    const idx = order.indexOf(s.phase);
    next = order[(idx + 1) % order.length];
  }

  if (next === 'BP' && s.turn === 1) {
    next = 'EP';
  }

  if (next === 'EP') {
    const active = s[s.activeSide];
    // Armed Dragon LV5 (46384672) End Phase Level-Up -> Armed Dragon LV7 (73879377) if it destroyed a monster by battle this turn
    if (!isSkillDrainActive(s)) {
      const lv5Slot = active.monsters.findIndex(
        (m) =>
          m &&
          !m.faceDown &&
          !m.effectsNegated &&
          m.passcode === '46384672' &&
          m.destroyedMonsterByBattleThisTurn
      );
      const hasLv7 =
        active.hand.some((h) => h.passcode === '73879377') ||
        active.deck.includes('73879377');
      if (lv5Slot !== -1 && hasLv7) {
        if (s.activeSide === 'opponent' && !s.modifiers.pvpHumanOpponent) {
          performArmedDragonLevelUp(s, 'opponent', lv5Slot, '73879377');
        } else {
          s.phase = 'EP';
          s.pendingChoice = {
            id: nextUid('choice'),
            side: s.activeSide,
            kind: 'field_target',
            sourcePasscode: '46384672',
            title: 'Armed Dragon LV5 — End Phase Level Up',
            prompt: 'Armed Dragon LV5 destroyed a monster by battle! Send it to GY to Special Summon Armed Dragon LV7?',
            minSelect: 1,
            maxSelect: 1,
            optional: true,
            searchable: false,
            options: [
              {
                id: `lvup:${lv5Slot}:73879377`,
                passcode: '73879377',
                sourceLabel: 'Special Summon LV7',
                zoneMeta: '2800 ATK · Field Wipe Ignition',
              },
            ],
            context: { effectTag: 'armed_dragon_levelup', finishEndPhaseAfter: true },
          };
          return s;
        }
      }
    }
    return finishEndPhaseTransition(s);
  }

  s.phase = next;
  s.battleStep = next === 'BP' ? 'START' : s.battleStep;
  s.lastActionTimestampMs = Date.now();
  recomputeContinuousModifiers(s);
  return s;
}

function finishOpponentMainAndBattle(prev: DuelState): DuelState {
  let s = cloneState(prev);
  const diff = s.modifiers.aiDifficulty ?? 'academy';

  // Ensure Main Phase 1/2 post-summon ignitions, equips & trap sets run cleanly if resumed from Summon Response Window
  for (let slot = 0; slot < 5 && !s.winner && !s.pendingChoice && !s.responseWindow; slot++) {
    if (canActivateMonsterIgnition(s, 'opponent', slot)) {
      const m = s.opponent.monsters[slot];
      if (m?.passcode === '69015963') {
        const oppCount = countMonsters(s.player);
        const topExAtk = Math.max(0, ...s.opponent.extraDeck.map((ex) => getCard(ex).atk ?? 0));
        if (diff !== 'rookie' && s.opponent.lp >= 5500 && (oppCount === 0 || topExAtk >= 3500)) {
          s = activateMonsterIgnition(s, 'opponent', slot);
        }
      } else {
        s = activateMonsterIgnition(s, 'opponent', slot);
      }
    }
  }

  // Equip spells & H - Heated Heart
  for (let i = s.opponent.hand.length - 1; i >= 0 && !s.winner && !s.pendingChoice; i--) {
    const hc = getCard(s.opponent.hand[i].passcode);
    const key = getSpellEffectKey(hc);
    if (
      (key === 'axe_of_despair' ||
        key === 'united_we_stand' ||
        key === 'mage_power' ||
        key === 'megamorph' ||
        key === 'h_heated_heart') &&
      canActivateHandSpell(s, i, 'opponent') &&
      s.opponent.monsters.some((m) => m !== null && !m.faceDown)
    ) {
      if (key === 'h_heated_heart' && s.turn <= 1) continue;
      if (key === 'megamorph' && s.opponent.lp > s.player.lp) continue;
      s = activateSpellFromHand(s, 'opponent', i);
    }
  }

  // Set up to 2 Trap/Quick-Play cards
  let trapsSet = 0;
  for (let i = s.opponent.hand.length - 1; i >= 0 && trapsSet < 2 && !s.winner && !s.pendingChoice; i--) {
    const c = getCard(s.opponent.hand[i].passcode);
    if ((c.category === 'trap' || c.spellTrapKind === 'Quick-Play') && firstEmptyZone(s.opponent.spellTraps) !== -1) {
      s = setSpellTrap(s, 'opponent', i);
      trapsSet += 1;
    }
  }

  return continueOpponentBattlePhase(s, 0);
}

function continueOpponentBattlePhase(prev: DuelState, startSlot: number): DuelState {
  let s = cloneState(prev);
  const diff = s.modifiers.aiDifficulty ?? 'academy';

  if (s.turn > 1 && s.player.swordsTurnsLeft === 0 && !s.winner && !s.pendingChoice && !s.responseWindow) {
    if (s.phase !== 'BP') s = advancePhase(s, 'BP');
    for (let slot = startSlot; slot < 5 && !s.winner && !s.pendingChoice && !s.responseWindow; slot++) {
      let loopGuard = 0;
      while (canMonsterAttack(s, 'opponent', slot) && loopGuard < 2 && !s.winner && !s.pendingChoice && !s.responseWindow) {
        loopGuard += 1;
        const atkM = s.opponent.monsters[slot]!;
        const atkVal = getEffectiveStats(atkM, 'opponent', s).atk;
        const playerTargets = s.player.monsters
          .map((m, idx) => ({ m, idx }))
          .filter((x): x is { m: FieldMonster; idx: number } => x.m !== null);

        if (playerTargets.length === 0) {
          s = declareAttack(s, 'opponent', slot, 'direct', true);
          if (s.pendingChoice || s.responseWindow) return s;
          continue;
        }

        let chosen: number | null = null;
        let bestGain = -1;
        const hasSkyscraper =
          s.opponent.fieldSpell === '63035430' || s.player.fieldSpell === '63035430';

        for (const t of playerTargets) {
          if (t.m.faceDown) {
            if (atkVal >= (diff === 'rookie' ? 1000 : 1400) && bestGain < 100) {
              bestGain = 100;
              chosen = t.idx;
            }
          } else {
            const st = getEffectiveStats(t.m, 'player', s);
            const effAtkVal =
              hasSkyscraper && isElementalHero(getCard(atkM.passcode)) && atkVal < st.atk
                ? atkVal + 1000
                : atkVal;
            const compare = t.m.position === 'ATK' ? st.atk : st.def;
            if (effAtkVal > compare) {
              let gain = t.m.position === 'ATK' ? 500 + (effAtkVal - st.atk) : 300;
              if (atkM.passcode === '22587018') gain += 400; // Hydrogeddon pack value
              if (gain > bestGain) {
                bestGain = gain;
                chosen = t.idx;
              }
            }
          }
        }
        if (chosen !== null) {
          s = declareAttack(s, 'opponent', slot, chosen, true);
          if (s.pendingChoice || s.responseWindow) return s;
        } else {
          break;
        }
      }
    }
  }

  if (!s.winner && !s.pendingChoice && !s.responseWindow && s.activeSide === 'opponent') {
    s = advancePhase(s, 'EP');
  }
  return s;
}

/**
 * Executes ONE strategic AI turn scaled by aiDifficulty (rookie / academy / rival / boss).
 */
export function runOpponentTurn(prev: DuelState): DuelState {
  if (prev.winner || prev.activeSide !== 'opponent' || prev.pendingChoice || prev.responseWindow) return prev;
  let s = cloneState(prev);
  const diff = s.modifiers.aiDifficulty ?? 'academy';

  // 1. Cyber Kirin pre-protection if AI plans Power Bond or risky combo
  const hasPowerBond = s.opponent.hand.some((h) => h.passcode === '37630732') && getAvailableFusions(s.opponent, true).length > 0;
  if (hasPowerBond && diff !== 'rookie') {
    const kirinSlot = s.opponent.monsters.findIndex((m) => m && !m.faceDown && m.passcode === '76986005');
    if (kirinSlot !== -1 && canActivateMonsterIgnition(s, 'opponent', kirinSlot)) {
      s = activateMonsterIgnition(s, 'opponent', kirinSlot);
    }
  }

  // 2. Activate Field Spell effect (Skyscraper 2 - Hero City) if available
  if (canActivateFieldSpellEffect(s, 'opponent')) {
    s = activateFieldSpellEffect(s, 'opponent');
    if (s.responseWindow || s.pendingChoice) return s;
  }

  // 3. Evaluate & play strategic spells from hand using scoreBotAction ranking
  for (let guard = 0; guard < 10 && !s.winner && !s.pendingChoice && !s.responseWindow; guard++) {
    const opp = s.opponent;
    const candidates: Array<{ idx: number; score: number; fusionCode?: string }> = [];

    for (let i = 0; i < opp.hand.length; i++) {
      const c = getCard(opp.hand[i].passcode);
      if (c.category !== 'spell' || !canActivateHandSpell(s, i, 'opponent')) continue;
      const key = getSpellEffectKey(c);

      if (key === 'polymerization' || key === 'power_bond' || key === 'miracle_fusion') {
        const avail = getAvailableFusions(opp, key === 'power_bond', key === 'miracle_fusion');
        if (avail.length > 0) {
          avail.sort((a, b) => (getCard(b).atk ?? 0) - (getCard(a).atk ?? 0));
          const sc = scoreBotAction(s, 'opponent', { kind: 'spell', label: c.name, handIndex: i });
          if (sc > 0) candidates.push({ idx: i, score: sc, fusionCode: avail[0] });
        }
        continue;
      }

      if (key === 'axe_of_despair' || key === 'united_we_stand' || key === 'mage_power' || key === 'megamorph' || key === 'h_heated_heart') {
        continue; // Played after summoning monsters in step 6
      }

      const sc = scoreBotAction(s, 'opponent', { kind: 'spell', label: c.name, handIndex: i });
      if (sc > 150) {
        candidates.push({ idx: i, score: sc });
      }
    }

    if (candidates.length === 0) break;
    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates[0];
    const next = activateSpellFromHand(s, 'opponent', chosen.idx, chosen.fusionCode);
    if (next === s) break;
    s = next;
    if (s.responseWindow || s.pendingChoice) return s;
  }

  // 4. Special Summon Cyber Dragon / Bubbleman
  for (let i = s.opponent.hand.length - 1; i >= 0 && !s.winner && !s.responseWindow && !s.pendingChoice; i--) {
    if (canSpecialSummonFromHand(s, 'opponent', i)) {
      s = summonMonster(s, 'opponent', i, 'SPECIAL');
      if (s.responseWindow || s.pendingChoice) return s;
    }
  }

  // 5. Flip any set Call of the Haunted for tempo
  for (let i = 0; i < 5 && !s.winner && !s.responseWindow && !s.pendingChoice; i++) {
    const st = s.opponent.spellTraps[i];
    if (st && st.faceDown && !st.setThisTurn && st.passcode === '97077563') {
      s = activateSetCard(s, 'opponent', i);
      if (s.responseWindow || s.pendingChoice) return s;
    }
  }

  // 6. Normal or Tribute Summon strategically highest-value monster
  if (!s.opponent.normalSummonedThisTurn && !s.winner && !s.responseWindow && !s.pendingChoice) {
    const myCount = countMonsters(s.opponent);
    let bestIdx = -1;
    let bestScore = -1;
    let shouldSet = false;

    const strongestPlayerAtk = Math.max(
      0,
      ...s.player.monsters
        .filter((m): m is FieldMonster => m !== null && !m.faceDown)
        .map((m) => getEffectiveStats(m, 'player', s).atk)
    );

    s.opponent.hand.forEach((h, idx) => {
      const c = getCard(h.passcode);
      if (
        c.category !== 'monster' ||
        c.frame === 'ritual' ||
        c.frame === 'fusion' ||
        c.frame === 'synchro' ||
        c.frame === 'xyz' ||
        c.frame === 'link'
      ) {
        return;
      }
      const req = getRequiredTributes(c, s.opponent, s.player);
      if (req > myCount) return;
      if (req === 0 && firstEmptyZone(s.opponent.monsters) === -1) return;

      if (req > 0) {
        const myFieldAtks = s.opponent.monsters
          .filter((m): m is FieldMonster => m !== null)
          .map((m) => getEffectiveStats(m, 'opponent', s).atk);
        const myLowest = [...myFieldAtks].sort((a, b) => a - b);
        const myMaxAtk = myFieldAtks.length > 0 ? Math.max(...myFieldAtks) : 0;
        const tribLoss = myLowest.slice(0, req).reduce((sum, v) => sum + v, 0);
        const breaksThreat = strongestPlayerAtk > 0 && (c.atk ?? 0) >= strongestPlayerAtk && myMaxAtk < strongestPlayerAtk;
        if ((c.atk ?? 0) <= tribLoss && c.passcode !== '77585513' && !breaksThreat) return;
      }

      const sc = scoreBotAction(s, 'opponent', { kind: 'summon', label: c.name, handIndex: idx });
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = idx;
        shouldSet =
          c.effectId === 'man_eater_bug' ||
          c.effectId === 'hane_hane' ||
          c.effectId === 'winged_kuriboh_wall' ||
          ((c.def ?? 0) > (c.atk ?? 0) && (c.atk ?? 0) < strongestPlayerAtk);
      }
    });

    if (bestIdx !== -1) {
      s = summonMonster(s, 'opponent', bestIdx, shouldSet ? 'SET' : 'ATK');
      if (s.responseWindow || s.pendingChoice) return s;
    }
  }

  // 7. Complete Main Phase ignitions, equips, traps, and enter Battle Phase
  return finishOpponentMainAndBattle(s);
}

// =============================================================================
// CHAIN STACK, SPELL SPEEDS (1/2/3), SEGOC, MISSED TIMING, REPLAY & AI SCORING
// =============================================================================

export function checkOptionalWhenMissed(
  timing: TriggerQueueEntry['timing'],
  chainHeightAtTrigger: number
): boolean {
  if (timing !== 'when_optional') return false;
  return chainHeightAtTrigger > 1;
}

export function sortTriggerQueue(
  entries: TriggerQueueEntry[],
  turnSide: DuelSide
): TriggerQueueEntry[] {
  const rank = (e: TriggerQueueEntry): number => {
    const isTurn = e.side === turnSide ? 0 : 1;
    const isMandatory = e.timing === 'mandatory' ? 0 : 1;
    return isMandatory * 2 + isTurn;
  };
  return [...entries].sort((a, b) => rank(a) - rank(b));
}

export function setPriorityMode(
  prev: DuelState,
  side: DuelSide,
  mode: PriorityMode
): DuelState {
  const s = cloneState(prev);
  s[side].priorityMode = mode;
  return s;
}

export function getLegalChainResponses(
  state: DuelState,
  responderSide: DuelSide,
  minSpeed: SpellSpeed,
  triggerEvent: ResponseWindowState['triggerEvent'] = 'chain_link'
): ResponseWindowState['candidates'] {
  const me = state[responderSide];
  const oppSide: DuelSide = responderSide === 'player' ? 'opponent' : 'player';
  const trapsBlocked = isTrapNegatedOnField(state);
  const candidates: ResponseWindowState['candidates'] = [];
  const topLink = state.chain && state.chain.length > 0 ? state.chain[state.chain.length - 1] : undefined;

  me.spellTraps.forEach((st, idx) => {
    if (!st || !st.faceDown) return;
    const c = getCard(st.passcode);
    if (c.category === 'trap' && (st.setThisTurn || trapsBlocked)) return;
    const spd = getCardSpellSpeed(c);
    if (spd < minSpeed) return;

    if (st.passcode === '77414722') {
      if (!topLink || getCard(topLink.passcode).category !== 'spell' || me.hand.length === 0) return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 3, costDesc: 'Discard 1' });
      return;
    }
    if (st.passcode === '03819470') {
      if (!topLink || getCard(topLink.passcode).category !== 'trap' || me.lp <= 1000) return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 3, costDesc: 'Pay 1000 LP' });
      return;
    }
    if (st.passcode === '41420027') {
      if (triggerEvent !== 'chain_link' && triggerEvent !== 'monster_summoned') return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 3, costDesc: 'Pay half LP' });
      return;
    }
    if (st.passcode === '14315573') {
      if (triggerEvent !== 'attack_declared') return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 3 });
      return;
    }
    if (st.passcode === '44095762' || st.passcode === '56120475' || st.passcode === '62279055') {
      if (triggerEvent !== 'attack_declared') return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 2 });
      return;
    }
    if (st.passcode === '04206964' || st.passcode === '29401950' || st.passcode === '53582587') {
      if (triggerEvent !== 'monster_summoned') return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 2 });
      return;
    }
    if (
      st.passcode === '05318639' ||
      st.passcode === '60082869' ||
      st.passcode === '12607053' ||
      st.passcode === '36361633' ||
      st.passcode === '83968380' ||
      st.passcode === '83555666' ||
      st.passcode === '94192409' ||
      st.passcode === '51452091' ||
      st.passcode === '82732705' ||
      st.passcode === '85742772'
    ) {
      if (st.passcode === '82732705' && me.lp <= 1000) return;
      if (st.passcode === '05318639' && getAllSpellTrapOptionsOnField(state, responderSide).length === 0) return;
      if (st.passcode === '60082869' && getAllSpellTrapOptionsOnField(state, responderSide).filter((o) => o.id.includes(`:${oppSide}`)).length === 0) return;
      if ((st.passcode === '83555666' || st.passcode === '94192409') && countMonsters(state[oppSide]) === 0 && countMonsters(me) === 0) return;
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: spd, costDesc: st.passcode === '82732705' ? 'Pay 1000 LP' : undefined });
    }
    if (c.category === 'spell' && c.spellTrapKind === 'Quick-Play' && !st.setThisTurn) {
      if (c.passcode === '14087893' || c.passcode === '70046172' || c.passcode === '55713623' || c.passcode === '98045062') {
        candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 2 });
      }
    }
    if (TRAP_MONSTER_PASSCODES[st.passcode] && firstEmptyZone(me.monsters) !== -1) {
      candidates.push({ id: `st:${idx}`, passcode: st.passcode, name: c.name, spellSpeed: 2 });
    }
  });

  if (state.activeSide === responderSide) {
    me.hand.forEach((h, hIdx) => {
      const c = getCard(h.passcode);
      if (c.category === 'spell' && c.spellTrapKind === 'Quick-Play' && getCardSpellSpeed(c) >= minSpeed) {
        if (canActivateHandSpell(state, hIdx, responderSide)) {
          candidates.push({ id: `hand:${hIdx}`, passcode: h.passcode, name: c.name, spellSpeed: 2 });
        }
      }
    });
  }

  return candidates;
}

export function activateCardToChain(
  prev: DuelState,
  side: DuelSide,
  opts: {
    sourceZone: 'hand' | 'spellTrap';
    slot: number;
    targetId?: string;
    extraPayload?: Record<string, unknown>;
  }
): DuelState {
  if (prev.winner) return prev;
  const s = cloneState(prev);
  const me = s[side];
  if (!s.chain) s.chain = [];
  const topSpeed: SpellSpeed = s.chain.length > 0 ? s.chain[s.chain.length - 1].spellSpeed : 1;
  const minRequired: SpellSpeed = topSpeed === 3 ? 3 : s.chain.length > 0 ? 2 : 1;

  let passcode = '';
  if (opts.sourceZone === 'hand') {
    const h = me.hand[opts.slot];
    if (!h) return prev;
    passcode = h.passcode;
  } else {
    const st = me.spellTraps[opts.slot];
    if (!st) return prev;
    if (getCard(st.passcode).category === 'trap' && (st.setThisTurn || isTrapNegatedOnField(s))) return prev;
    passcode = st.passcode;
  }

  const card = getCard(passcode);
  const spd = getCardSpellSpeed(card);
  if (spd < minRequired) return prev;

  let costPaidDesc: string | undefined;
  if (passcode === '41420027') {
    const half = Math.floor(me.lp / 2);
    me.lp = Math.max(1, me.lp - half);
    costPaidDesc = `Paid ${half} LP`;
  } else if (passcode === '03819470' || passcode === '82732705') {
    if (me.lp <= 1000) return prev;
    me.lp -= 1000;
    costPaidDesc = 'Paid 1000 LP';
  } else if (passcode === '77414722') {
    if (me.hand.length === 0) return prev;
    const disc = me.hand.pop()!;
    addCardToGy(me, disc.passcode);
    costPaidDesc = `Discarded ${getCard(disc.passcode).name}`;
  }

  if (opts.sourceZone === 'hand') {
    me.hand.splice(opts.slot, 1);
  } else {
    const st = me.spellTraps[opts.slot]!;
    st.faceDown = false;
    st.setThisTurn = false;
  }

  const linkNumber = s.chain.length + 1;
  s.chain.push({
    id: nextUid('cl'),
    linkNumber,
    side,
    passcode,
    cardName: card.name,
    spellSpeed: spd,
    sourceZone: opts.sourceZone,
    sourceSlot: opts.slot,
    targetId: opts.targetId,
    costPaidDesc,
    negated: false,
    extraPayload: opts.extraPayload,
  });

  setFlash(s, card.category === 'trap' ? 'trap' : 'spell', `CHAIN LINK ${linkNumber}: ${card.name}`);
  recordDuelEvent(s, side, 'chain_push', `CL${linkNumber}: ${card.name}`, {
    side,
    linkNumber,
    passcode,
    cardName: card.name,
    spellSpeed: spd,
    sourceZone: opts.sourceZone,
    sourceSlot: opts.slot,
    category: card.category,
    spellTrapKind: card.spellTrapKind ?? 'Normal',
  });
  pushLog(s, `CL${linkNumber} (${me.name}): ${card.name}${costPaidDesc ? ` [${costPaidDesc}]` : ''}`);
  s.lastActionTimestampMs = Date.now();
  return s;
}

export function resolveChain(prev: DuelState): DuelState {
  if (!prev.chain || prev.chain.length === 0) return prev;
  let s = cloneState(prev);
  const stack = [...(s.chain ?? [])];
  s.chain = [];
  s.responseWindow = null;

  for (let i = stack.length - 1; i >= 0; i--) {
    const link = stack[i];
    const card = getCard(link.passcode);
    const me = s[link.side];
    const oppSide: DuelSide = link.side === 'player' ? 'opponent' : 'player';
    const opp = s[oppSide];
    const stillOnField =
      link.sourceZone === 'spellTrap' &&
      link.sourceSlot !== undefined &&
      me.spellTraps[link.sourceSlot]?.passcode === link.passcode;
    const isContinuousType =
      card.spellTrapKind === 'Continuous' ||
      card.spellTrapKind === 'Equip' ||
      card.spellTrapKind === 'Field';

    if (link.negated) {
      pushLog(s, `CL${link.linkNumber} (${link.cardName}) was negated and resolves without effect.`);
      if (stillOnField && link.sourceSlot !== undefined) {
        me.spellTraps[link.sourceSlot] = null;
        addCardToGy(me, link.passcode);
      } else if (link.sourceZone !== 'spellTrap') {
        addCardToGy(me, link.passcode);
      }
      continue;
    }

    if (isContinuousType && link.sourceZone === 'spellTrap' && !stillOnField) {
      pushLog(s, `CL${link.linkNumber} (${link.cardName}) left the field before resolving and resolves without effect.`);
      continue;
    }

    // Counter Traps negate immediately preceding link OR Summon
    if (link.passcode === '41420027' || link.passcode === '77414722' || link.passcode === '03819470') {
      if (i > 0) {
        const targetLink = stack[i - 1];
        targetLink.negated = true;
        recordDuelEvent(s, link.side, 'negate', `${link.cardName} negated ${targetLink.cardName}`, {
          side: targetLink.side,
          cardName: targetLink.cardName,
          sourceName: link.cardName,
        });
        pushLog(s, `${link.cardName} negated and destroyed ${targetLink.cardName}!`);
      } else if (link.passcode === '41420027' && s.pendingSummon) {
        const ps = s.pendingSummon;
        const sm = s[ps.side].monsters[ps.slot];
        ps.negated = true;
        if (sm) {
          const smName = getCard(sm.passcode).name;
          s[ps.side].monsters[ps.slot] = null;
          cleanupLinkedCardsForMonster(s, sm.uid);
          if (!sm.isToken) {
            addCardToGy(s[ps.side], sm.passcode, { properlySummoned: false });
          }
          setFlash(s, 'trap', 'SOLEMN JUDGMENT!');
          recordDuelEvent(s, link.side, 'negate', `Solemn Judgment negated ${smName}`, {
            side: ps.side,
            slot: ps.slot,
            cardName: smName,
            sourceName: 'Solemn Judgment',
          });
          pushLog(s, `Solemn Judgment negated the summon of ${smName} and destroyed it!`);
        }
      }
    } else if (link.passcode === '14315573') {
      if (s.pendingBattle) {
        s.pendingBattle.negated = true;
        s.pendingBattle.endedBattlePhase = true;
      }
      s.phase = 'MP2';
      s.battleStep = 'END';
      setFlash(s, 'trap', 'NEGATE ATTACK!');
      recordDuelEvent(s, link.side, 'negate', `Negate Attack ended Battle Phase`, {
        side: s.pendingBattle?.attackerSide ?? oppSide,
        slot: s.pendingBattle?.attackerSlot,
        cardName: 'Attack',
        sourceName: 'Negate Attack',
      });
      pushLog(s, `${me.name} activated Negate Attack! Battle Phase ended!`);
    } else if (link.passcode === '04206964' && s.pendingSummon) {
      const ps = s.pendingSummon;
      const sm = s[ps.side].monsters[ps.slot];
      if (sm && !sm.faceDown && getEffectiveStats(sm, ps.side, s).atk >= 1000) {
        if (!isWildheartImmune(getCard(sm.passcode), me, s[ps.side]) && !isProtectedByCyberPhoenix(s, ps.side, sm)) {
          const smName = getCard(sm.passcode).name;
          sendMonsterToGy(s, ps.side, ps.slot);
          setFlash(s, 'trap', 'TRAP HOLE!');
          pushLog(s, `Trap Hole destroyed ${smName}!`);
        }
      }
    } else if (link.passcode === '29401950' && s.pendingSummon) {
      const ps = s.pendingSummon;
      const sm = s[ps.side].monsters[ps.slot];
      if (sm && !sm.faceDown && getEffectiveStats(sm, ps.side, s).atk >= 1500) {
        if (!isWildheartImmune(getCard(sm.passcode), me, s[ps.side])) {
          const smName = getCard(sm.passcode).name;
          s[ps.side].monsters[ps.slot] = null;
          s[ps.side].banished.push(sm.passcode);
          cleanupLinkedCardsForMonster(s, sm.uid);
          if (sm.equippedStats?.passcode) {
            const absOwner = sm.equippedStats.ownerSide ?? oppSide;
            addCardToGy(s[absOwner], sm.equippedStats.passcode);
          }
          setFlash(s, 'trap', 'BOTTOMLESS TRAP HOLE!');
          pushLog(s, `Bottomless Trap Hole destroyed and banished ${smName}!`);
        }
      }
    } else if (link.passcode === '56120475' && s.pendingBattle) {
      const pb = s.pendingBattle;
      const atkM = s[pb.attackerSide].monsters[pb.attackerSlot];
      if (atkM && !isWildheartImmune(getCard(atkM.passcode), me, s[pb.attackerSide]) && !isProtectedByCyberPhoenix(s, pb.attackerSide, atkM)) {
        pb.negated = true;
        const atkName = getCard(atkM.passcode).name;
        sendMonsterToGy(s, pb.attackerSide, pb.attackerSlot, {
          resumeOpponentTurn: pb.resumeOpponentTurn,
          postBattleSlot: pb.attackerSlot,
        });
        setFlash(s, 'trap', 'SAKURETSU ARMOR!');
        pushLog(s, `${me.name} activated Sakuretsu Armor! ${atkName} was destroyed!`);
      }
    } else if (link.passcode === '62279055' && s.pendingBattle) {
      const pb = s.pendingBattle;
      const atkM = s[pb.attackerSide].monsters[pb.attackerSlot];
      if (atkM && !isWildheartImmune(getCard(atkM.passcode), me, s[pb.attackerSide])) {
        pb.negated = true;
        const atkVal = getEffectiveStats(atkM, pb.attackerSide, s).atk;
        setFlash(s, 'trap', 'MAGIC CYLINDER!');
        pushLog(s, `${me.name} activated Magic Cylinder! ${atkVal} damage reflected!`);
        dealDamage(s, pb.attackerSide, atkVal, 'Magic Cylinder');
      }
    } else if (link.passcode === '44095762') {
      if (s.pendingBattle) s.pendingBattle.negated = true;
      for (let m = 0; m < 5; m++) {
        const om = opp.monsters[m];
        if (om && !om.faceDown && om.position === 'ATK' && !isWildheartImmune(getCard(om.passcode), me, opp)) {
          sendMonsterToGy(s, oppSide, m);
        }
      }
      setFlash(s, 'trap', 'MIRROR FORCE!');
      emitSpellTrapEvent(s, link.side, card, { slot: link.sourceSlot });
      pushLog(s, `${me.name} activated Mirror Force! Attack Position monsters destroyed!`);
    } else if (link.passcode === '53582587') {
      for (let m = 0; m < 5; m++) {
        const pm = s.player.monsters[m];
        if (pm && !isWildheartImmune(getCard(pm.passcode), me, s.player)) sendMonsterToGy(s, 'player', m);
        const om = s.opponent.monsters[m];
        if (om && !isWildheartImmune(getCard(om.passcode), me, s.opponent)) sendMonsterToGy(s, 'opponent', m);
      }
      setFlash(s, 'trap', 'TORRENTIAL TRIBUTE!');
      emitSpellTrapEvent(s, link.side, card, { slot: link.sourceSlot });
      pushLog(s, `${me.name} activated Torrential Tribute! All monsters on the field destroyed!`);
    } else if (link.passcode === '05318639' || link.passcode === '60082869') {
      const opts = getAllSpellTrapOptionsOnField(s, link.side);
      const tId = link.targetId ?? opts.find((o) => o.id.includes(`:${oppSide}`))?.id ?? opts[0]?.id;
      if (tId) applySpellTrapDestroyOption(s, tId);
    } else if (link.passcode === '83968380') {
      drawCards(s, link.side, 1);
    } else if (link.passcode === '55144522') {
      drawCards(s, link.side, 2);
    } else if (link.passcode === '70368879') {
      drawCards(s, link.side, 1);
      opp.lp += 1000;
    } else if (link.passcode === '12607053') {
      me.noBattleDamageThisTurn = true;
      me.noBattleDestroyThisTurn = true;
      setFlash(s, 'trap', 'WABOKU!');
      pushLog(s, `${me.name} activated Waboku!`);
    } else if (link.passcode === '36361633') {
      opp.attacksBlockedThisTurn = true;
      if (s.pendingBattle && s.pendingBattle.attackerSide === oppSide) {
        s.pendingBattle.negated = true;
      }
      setFlash(s, 'trap', 'THREATENING ROAR!');
      pushLog(s, `${me.name} activated Threatening Roar!`);
    } else if (link.passcode === '51452091' || link.passcode === '82732705' || link.passcode === '85742772') {
      recomputeContinuousModifiers(s);
      setFlash(s, 'trap', card.name.toUpperCase());
    } else if (TRAP_MONSTER_PASSCODES[link.passcode]) {
      const mSlot = firstEmptyZone(me.monsters);
      const st = link.sourceSlot !== undefined ? me.spellTraps[link.sourceSlot] : null;
      if (mSlot !== -1 && st) {
        const mUid = nextUid('tm');
        st.faceDown = false;
        st.setThisTurn = false;
        st.linkedMonsterUid = mUid;
        me.monsters[mSlot] = {
          uid: mUid,
          passcode: link.passcode,
          position: link.passcode === '26905245' || link.passcode === '13955608' ? 'DEF' : 'ATK',
          faceDown: false,
          owner: link.side,
          controller: link.side,
          properlySummoned: true,
          atkBonus: 0,
          defBonus: 0,
          attacksMade: 0,
          summonedThisTurn: true,
          positionChangedThisTurn: true,
        };
        emitSpellTrapEvent(s, link.side, card, { slot: link.sourceSlot });
        recordDuelEvent(s, link.side, 'trap_monster', `${card.name} morphed into Monster Zone`, {
          side: link.side,
          stSlot: link.sourceSlot,
          monsterSlot: mSlot,
          passcode: card.passcode,
          cardName: card.name,
        });
        emitSummonEvent(s, link.side, mSlot, link.passcode, 'SPECIAL', false);
        setFlash(s, 'trap', card.name.toUpperCase());
        pushLog(s, `${me.name} activated ${card.name} — Trap Monster materialized!`);
      }
      continue;
    } else if (link.passcode === '83555666' && link.targetId) {
      const [, tSideStr, idxStr] = link.targetId.split(':');
      const tSide = tSideStr as DuelSide;
      const mIdx = Number(idxStr);
      const targetM = s[tSide]?.monsters[mIdx];
      if (targetM && !isWildheartImmune(getCard(targetM.passcode), me, s[tSide]) && !isProtectedByCyberPhoenix(s, tSide, targetM)) {
        const dmg = getEffectiveStats(targetM, tSide, s).atk;
        sendMonsterToGy(s, tSide, mIdx);
        dealDamage(s, link.side, dmg, 'Ring of Destruction');
        if (!s.winner) dealDamage(s, oppSide, dmg, 'Ring of Destruction');
        if (s.pendingBattle && s.pendingBattle.attackerSide === tSide && s.pendingBattle.attackerSlot === mIdx) {
          s.pendingBattle.negated = true;
        }
      }
    } else if (link.passcode === '94192409' && link.targetId) {
      const [, tSideStr, idxStr] = link.targetId.split(':');
      const tSide = tSideStr as DuelSide;
      const mIdx = Number(idxStr);
      const targetM = s[tSide]?.monsters[mIdx];
      if (targetM && !isWildheartImmune(getCard(targetM.passcode), me, s[tSide]) && !isProtectedByCyberPhoenix(s, tSide, targetM)) {
        const ownerSide: DuelSide = targetM.owner ?? tSide;
        s[tSide].monsters[mIdx] = null;
        cleanupLinkedCardsForMonster(s, targetM.uid);
        if (getCard(targetM.passcode).frame !== 'fusion') {
          s[ownerSide].hand.push({ uid: nextUid('ev'), passcode: targetM.passcode });
        } else {
          s[ownerSide].extraDeck.push(targetM.passcode);
        }
        recordDuelEvent(s, link.side, 'bounce', `${getCard(targetM.passcode).name} bounced`, { side: tSide, slot: mIdx });
        if (s.pendingBattle && s.pendingBattle.attackerSide === tSide && s.pendingBattle.attackerSlot === mIdx) {
          s.pendingBattle.negated = true;
        }
        setFlash(s, 'trap', 'COMPULSORY EVAC!');
      }
    } else if (link.passcode === '14087893' && link.targetId) {
      const [, tSideStr, idxStr] = link.targetId.split(':');
      const tSide = tSideStr as DuelSide;
      const targetM = s[tSide]?.monsters[Number(idxStr)];
      if (targetM && !isProtectedByCyberPhoenix(s, tSide, targetM)) {
        targetM.faceDown = true;
        targetM.position = 'DEF';
        if (s.pendingBattle && s.pendingBattle.attackerSide === tSide && s.pendingBattle.attackerSlot === Number(idxStr)) {
          s.pendingBattle.negated = true;
        }
      }
    } else if (link.passcode === '98045062' && link.targetId) {
      const [, tSideStr, idxStr] = link.targetId.split(':');
      const tSide = tSideStr as DuelSide;
      const targetM = s[tSide]?.monsters[Number(idxStr)];
      if (targetM && !isProtectedByCyberPhoenix(s, tSide, targetM)) {
        targetM.position = targetM.position === 'ATK' ? 'DEF' : 'ATK';
        if (s.pendingBattle && s.pendingBattle.attackerSide === tSide && s.pendingBattle.attackerSlot === Number(idxStr) && targetM.position === 'DEF') {
          s.pendingBattle.negated = true;
        }
      }
    } else if (link.passcode === '70046172' && link.targetId) {
      const [, tSideStr, idxStr] = link.targetId.split(':');
      const tSide = tSideStr as DuelSide;
      const targetM = s[tSide]?.monsters[Number(idxStr)];
      if (targetM && !isProtectedByCyberPhoenix(s, tSide, targetM)) {
        targetM.tempAtkBonusThisTurn = (targetM.tempAtkBonusThisTurn ?? 0) + 700;
      }
    } else if (link.passcode === '55713623' && link.targetId) {
      const [, tSideStr, idxStr] = link.targetId.split(':');
      const tSide = tSideStr as DuelSide;
      const targetM = s[tSide]?.monsters[Number(idxStr)];
      if (targetM && !isProtectedByCyberPhoenix(s, tSide, targetM)) {
        targetM.atkHalvedThisTurn = true;
      }
    } else if (card.category === 'spell' && link.sourceZone === 'hand') {
      me.hand.unshift({ uid: nextUid('h'), passcode: link.passcode });
      const afterSpell = activateSpellFromHand(
        s,
        link.side,
        0,
        link.extraPayload?.chosenFusionPasscode as string | undefined,
        true
      );
      if (afterSpell === s) {
        s[link.side].hand.splice(0, 1);
        addCardToGy(s[link.side], link.passcode);
        pushLog(s, `CL${link.linkNumber} (${link.cardName}) lost its legal target and resolved without effect.`);
      } else {
        s = afterSpell;
      }
      continue;
    }

    if (!isContinuousType) {
      if (stillOnField && link.sourceSlot !== undefined) {
        me.spellTraps[link.sourceSlot] = null;
        addCardToGy(me, link.passcode);
      } else if (link.sourceZone !== 'spellTrap') {
        addCardToGy(me, link.passcode);
      }
    }
  }
  recordDuelEvent(s, 'system', 'chain_resolve', `Chain resolved (${stack.length} links)`, { totalLinks: stack.length });

  const resolvedSummon = s.pendingSummon;
  s.pendingSummon = null;
  recomputeContinuousModifiers(s);
  if (
    resolvedSummon &&
    resolvedSummon.summonEffectsPending &&
    !resolvedSummon.negated &&
    !s.winner
  ) {
    runOnSummonTriggers(
      s,
      resolvedSummon.side,
      resolvedSummon.slot,
      resolvedSummon.wasNormalOrFlip,
      Boolean(resolvedSummon.isFlipEffectPending),
      resolvedSummon.passcode,
      resolvedSummon.wasFaceUp
    );
  }
  checkAlternateWinConditions(s);

  if (s.pendingBattle) {
    const pb = s.pendingBattle;
    s.pendingBattle = null;
    if (!pb.negated && !pb.endedBattlePhase && !s.winner) {
      const defSide: DuelSide = pb.attackerSide === 'player' ? 'opponent' : 'player';
      const curDefCount = countMonsters(s[defSide]);
      const targetMissing = pb.targetSlot !== 'direct' && !s[defSide].monsters[pb.targetSlot];
      const atkM = s[pb.attackerSide].monsters[pb.attackerSlot];
      if (atkM && !atkM.faceDown && atkM.position === 'ATK') {
        if ((curDefCount !== pb.originalOpponentMonsterCount || targetMissing) && pb.attackerSide === 'player') {
          s.pendingReplay = {
            attackerSlot: pb.attackerSlot,
            originalOpponentMonsterCount: curDefCount,
          };
          pushLog(s, `Battle Replay! Legal attack targets changed during the Battle Step.`);
          return s;
        }
        return executeBattleDamageCalc(s, pb);
      }
    }
  }

  return s;
}

export function respondToWindow(prev: DuelState, candidateId: string): DuelState {
  if (!prev.responseWindow || prev.winner) return prev;
  const rw = prev.responseWindow;
  const cand = rw.candidates.find((c) => c.id === candidateId);
  if (!cand) return prev;
  const [zone, slotStr] = cand.id.split(':');

  let defaultTargetId: string | undefined;
  if (rw.triggerEvent === 'chain_link') {
    const top = prev.chain?.[prev.chain.length - 1];
    if ((cand.passcode === '05318639' || cand.passcode === '60082869') && top?.sourceZone === 'spellTrap' && top.sourceSlot !== undefined) {
      defaultTargetId = `st:${top.side}:${top.sourceSlot}`;
    } else if (rw.attackerSide && rw.attackerSlot !== undefined) {
      defaultTargetId = `mon:${rw.attackerSide}:${rw.attackerSlot}`;
    } else if (rw.summonedSide && rw.summonedSlot !== undefined) {
      defaultTargetId = `mon:${rw.summonedSide}:${rw.summonedSlot}`;
    }
  } else if (rw.triggerEvent === 'attack_declared' && rw.attackerSide && rw.attackerSlot !== undefined) {
    if (cand.passcode === '70046172') {
      const myFaceUp = prev[rw.responderSide].monsters.findIndex((m) => m !== null && !m.faceDown);
      defaultTargetId =
        myFaceUp !== -1
          ? `mon:${rw.responderSide}:${myFaceUp}`
          : `mon:${rw.attackerSide}:${rw.attackerSlot}`;
    } else {
      defaultTargetId = `mon:${rw.attackerSide}:${rw.attackerSlot}`;
    }
  } else if (rw.triggerEvent === 'monster_summoned' && rw.summonedSide && rw.summonedSlot !== undefined) {
    defaultTargetId = `mon:${rw.summonedSide}:${rw.summonedSlot}`;
  }

  const chained = activateCardToChain(prev, rw.responderSide, {
    sourceZone: zone === 'hand' ? 'hand' : 'spellTrap',
    slot: Number(slotStr),
    targetId: defaultTargetId,
  });
  chained.responseWindow = null;
  const resolved = resolveChain(chained);

  if (
    !resolved.winner &&
    !resolved.pendingChoice &&
    !resolved.pendingReplay &&
    !resolved.responseWindow &&
    rw.resumeOpponentTurn &&
    resolved.activeSide === 'opponent'
  ) {
    if (rw.resumeOpponentStage === 'turn_main') return runOpponentTurn(resolved);
    return rw.resumeOpponentStage === 'main'
      ? finishOpponentMainAndBattle(resolved)
      : continueOpponentBattlePhase(resolved, rw.attackerSlot ?? 0);
  }
  return resolved;
}

export function passResponseWindow(prev: DuelState): DuelState {
  if (!prev.responseWindow) return prev;
  const rw = prev.responseWindow;
  const s = cloneState(prev);
  s.responseWindow = null;

  let next = s;
  if (next.chain && next.chain.length > 0) {
    next = resolveChain(next);
  } else {
    const ps = next.pendingSummon;
    next.pendingSummon = null;
    if (ps && ps.summonEffectsPending && !ps.negated && !next.winner) {
      runOnSummonTriggers(
        next,
        ps.side,
        ps.slot,
        ps.wasNormalOrFlip,
        Boolean(ps.isFlipEffectPending),
        ps.passcode,
        ps.wasFaceUp
      );
    }
    if (next.pendingBattle) {
      const pb = next.pendingBattle;
      next.pendingBattle = null;
      next = executeBattleDamageCalc(next, pb);
    }
  }

  if (
    !next.winner &&
    !next.pendingChoice &&
    !next.pendingReplay &&
    !next.responseWindow &&
    rw.resumeOpponentTurn &&
    next.activeSide === 'opponent'
  ) {
    if (rw.resumeOpponentStage === 'turn_main') return runOpponentTurn(next);
    return rw.resumeOpponentStage === 'main'
      ? finishOpponentMainAndBattle(next)
      : continueOpponentBattlePhase(next, rw.attackerSlot ?? 0);
  }
  return next;
}

export function flipCoinSide(): CoinSide {
  return Math.random() < 0.5 ? 'HEADS' : 'TAILS';
}

export function flipCoinForTurnOrder(): DuelSide {
  return Math.random() < 0.5 ? 'player' : 'opponent';
}

export function resolveCoinToss(
  prev: DuelState,
  callerSide: DuelSide,
  choice: CoinSide,
  forcedResult?: CoinSide
): DuelState {
  if (prev.winner || prev.turnOrder?.resolved) return prev;
  const s = cloneState(prev);
  const oppChoice: CoinSide = choice === 'HEADS' ? 'TAILS' : 'HEADS';
  const coinResult: CoinSide = forcedResult ?? flipCoinSide();
  const callerWon = choice === coinResult;
  const winnerSide: DuelSide = callerWon
    ? callerSide
    : callerSide === 'player'
      ? 'opponent'
      : 'player';

  s.activeSide = winnerSide;
  s.phase = 'MP1';
  s.battleStep = 'START';
  s.pendingChoice = null;
  s.lastActionTimestampMs = Date.now();
  s.turnOrder = {
    method: 'coin',
    winner: winnerSide,
    resolved: true,
    chosenFirst: winnerSide,
    playerChoice: callerSide === 'player' ? choice : oppChoice,
    opponentChoice: callerSide === 'player' ? oppChoice : choice,
    coinResult,
    tossLocked: true,
  };
  pushLog(
    s,
    `COIN TOSS: ${s[callerSide].name} called ${choice} -> landed ${coinResult}! ${s[winnerSide].name} wins the toss and goes first (Turn 1 skips Draw & Battle Phase).`
  );
  return s;
}

export function resolveTurnOrder(prev: DuelState, goFirstSide: DuelSide): DuelState {
  const s = cloneState(prev);
  s.activeSide = goFirstSide;
  s.pendingChoice = null;
  s.lastActionTimestampMs = Date.now();
  s.turnOrder = {
    method: s.turnOrder?.method ?? 'coin',
    winner: s.turnOrder?.winner ?? goFirstSide,
    resolved: true,
    chosenFirst: goFirstSide,
    playerChoice: s.turnOrder?.playerChoice,
    opponentChoice: s.turnOrder?.opponentChoice,
    coinResult: s.turnOrder?.coinResult,
    tossLocked: s.turnOrder?.tossLocked,
  };
  pushLog(s, `${s[goFirstSide].name} takes Turn 1 (skips Turn 1 Draw & Battle Phase).`);
  return s;
}

export function confirmAttackReplay(prev: DuelState, targetSlot: number | 'direct'): DuelState {
  if (!prev.pendingReplay) return prev;
  const s = cloneState(prev);
  const { attackerSlot } = s.pendingReplay!;
  s.pendingReplay = null;
  const m = s[s.activeSide].monsters[attackerSlot];
  if (m) m.attacksMade = Math.max(0, m.attacksMade - 1);
  return declareAttack(s, s.activeSide, attackerSlot, targetSlot);
}

export function cancelAttackReplay(prev: DuelState): DuelState {
  if (!prev.pendingReplay) return prev;
  const s = cloneState(prev);
  s.pendingReplay = null;
  s.battleStep = 'START';
  pushLog(s, `${s[s.activeSide].name} canceled the attack during Replay.`);
  return s;
}

export function concedeDuel(prev: DuelState, side: DuelSide): DuelState {
  if (prev.winner) return prev;
  const s = cloneState(prev);
  const winSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  s.winner = winSide;
  s.winReason = `${s[side].name} surrendered the duel.`;
  pushLog(s, `${s[side].name} conceded! ${s[winSide].name} wins!`);
  return s;
}

export function timeoutTurn(prev: DuelState): DuelState {
  if (prev.winner) return prev;
  const s = cloneState(prev);
  const loser = s.activeSide;
  const winSide: DuelSide = loser === 'player' ? 'opponent' : 'player';
  s.winner = winSide;
  s.winReason = `${s[loser].name} ran out of turn time.`;
  pushLog(s, `TIME OUT! ${s[winSide].name} wins!`);
  return s;
}

export function buildReplaySummary(state: DuelState): {
  turns: number;
  winner: DuelSide | null;
  winReason: string | null;
  eventCount: number;
  highlights: DuelActionEvent[];
} {
  const events = state.events ?? [];
  return {
    turns: state.turn,
    winner: state.winner,
    winReason: state.winReason,
    eventCount: events.length,
    highlights: events.slice(-24),
  };
}

export interface BotCandidateAction {
  kind: 'summon' | 'spell' | 'attack' | 'set_trap' | 'end_phase';
  label: string;
  handIndex?: number;
  slot?: number;
  targetSlot?: number | 'direct';
}

export function scoreBotAction(
  state: DuelState,
  side: DuelSide,
  action: BotCandidateAction
): number {
  const me = state[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = state[oppSide];
  const mult = getAiResponseThreshold(state.modifiers.aiDifficulty);
  const myCount = countMonsters(me);
  const oppCount = countMonsters(opp);
  const oppMaxAtk = Math.max(
    0,
    ...opp.monsters.filter((m): m is FieldMonster => m !== null && !m.faceDown).map((m) => getEffectiveStats(m, oppSide, state).atk)
  );

  if (action.kind === 'end_phase') return 1;

  if (action.kind === 'summon' && action.handIndex !== undefined) {
    const h = me.hand[action.handIndex];
    if (!h) return -100;
    const c = getCard(h.passcode);
    let sc = Math.max(c.atk ?? 0, c.def ?? 0) * 0.5;
    if (c.effectId === 'hero_stratos_search') sc += 420;
    if (c.passcode === '03370104') sc += 260;
    if (c.passcode === '83104731') sc += 320;
    if (c.passcode === '77585513' && opp.spellTraps.some((x) => x !== null)) sc += 500;
    if (c.passcode === '00980973' && me.deck.includes('46384672')) sc += 250;
    if ((c.atk ?? 0) > oppMaxAtk) sc += 220;
    return Math.round(sc * mult);
  }

  if (action.kind === 'spell' && action.handIndex !== undefined) {
    const h = me.hand[action.handIndex];
    if (!h) return -100;
    const card = getCard(h.passcode);
    const key = getSpellEffectKey(card);

    if (key === 'pot_of_greed' || key === 'graceful_charity') return 950;
    if (key === 'rota' || key === 'e_call' || key === 'terraforming' || key === 'toon_table') return 880;
    if (key === 'polymerization' || key === 'power_bond' || key === 'miracle_fusion') return 920;
    if (key === 'black_illusion_ritual' || key === 'machine_angel_ritual' || key === 'flute_of_summoning_dragon') return 820;
    if (key === 'raigeki' || key === 'lightning_vortex' || key === 'smashing_ground' || key === 'fissure') {
      return Math.round((oppCount * 380 + oppMaxAtk * 0.2) * mult);
    }
    if (key === 'dark_hole') {
      return oppCount > myCount ? Math.round((oppCount - myCount) * 420 * mult) : -200;
    }
    if (key === 'heavy_storm' || key === 'giant_trunade') {
      const oppSt = opp.spellTraps.filter(Boolean).length + (opp.fieldSpell ? 1 : 0);
      const mySt = me.spellTraps.filter(Boolean).length + (me.fieldSpell ? 1 : 0);
      return oppSt > mySt ? Math.round((oppSt - mySt) * 320 * mult) : -150;
    }
    if (key === 'change_of_heart' || key === 'brain_control' || key === 'snatch_steal') {
      return oppMaxAtk >= 1400 ? Math.round((500 + oppMaxAtk * 0.25) * mult) : 120;
    }
    if (key === 'monster_reborn' || key === 'premature_burial' || key === 'o_oversoul') return 760;
    if (key === 'nobleman_of_crossout') return opp.monsters.some((m) => m && m.faceDown) ? 620 : -100;
    if (key === 'mst') {
      return opp.spellTraps.some((x) => x !== null) || opp.fieldSpell ? 540 : -100;
    }
    if (key === 'swords_light') return oppCount > 0 && myCount === 0 ? 640 : 120;
    if (key === 'metamorphosis') return myCount > 0 ? 480 : -100;
    if (key === 'foolish_burial') return me.hand.some((x) => x.passcode === '83764718' || x.passcode === '45906428' || x.passcode === '70828912') ? 520 : 180;
    if (card.spellTrapKind === 'Field') return me.fieldSpell === card.passcode ? -100 : 720;
    if (key === 'upstart_goblin') return 420;
    if (key === 'toon_world') return 450;
    return 300;
  }

  if (action.kind === 'attack' && action.slot !== undefined) {
    const m = me.monsters[action.slot];
    if (!m) return -100;
    const atk = getEffectiveStats(m, side, state).atk;
    if (action.targetSlot === 'direct') {
      return atk >= opp.lp ? 5000 : 600 + atk * 0.4;
    }
    const defM = typeof action.targetSlot === 'number' ? opp.monsters[action.targetSlot] : null;
    if (!defM) return -100;
    const defSt = getEffectiveStats(defM, oppSide, state);
    const val = defM.faceDown ? atk - 1200 : atk - (defM.position === 'ATK' ? defSt.atk : defSt.def);
    return val > 0 ? 450 + val : -500;
  }
  return 100;
}


