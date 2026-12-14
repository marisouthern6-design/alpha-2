/**
 * Shared Authoritative Duel Action Protocol & State Redaction (Phase 12)
 *
 * Used by both the authoritative PvP server and DuelArena client so every
 * PvP turn, phase, summon, spell/trap, chain, attack, coin toss, and choice
 * is validated and executed through the real TCG duelEngine on the server.
 */

import {
  activateFieldSpellEffect,
  activateMonsterIgnition,
  activateSetCard,
  activateSpellFromHand,
  advancePhase,
  cancelAttackReplay,
  cancelPendingChoice,
  canMonsterAttack,
  changeMonsterPosition,
  concedeDuel,
  confirmAttackReplay,
  declareAttack,
  type DuelPhase,
  type DuelSide,
  type DuelState,
  type PriorityMode,
  passResponseWindow,
  resolveChain,
  resolvePendingChoice,
  respondToWindow,
  setPriorityMode,
  setSpellTrap,
  summonMonster,
  timeoutTurn,
} from './duelEngine';

export type DuelActionCommand =
  | {
      kind: 'summon_monster';
      handIndex: number;
      mode: 'ATK' | 'SET' | 'SPECIAL';
      tributeSlots?: number[];
    }
  | { kind: 'change_position'; slot: number }
  | { kind: 'set_spell_trap'; handIndex: number }
  | { kind: 'activate_spell_hand'; handIndex: number; fusionPasscode?: string }
  | { kind: 'activate_field_effect' }
  | { kind: 'activate_monster_ignition'; slot: number }
  | { kind: 'activate_set_card'; slot: number }
  | { kind: 'declare_attack'; attackerSlot: number; targetSlot: number | 'direct' }
  | { kind: 'advance_phase'; target?: DuelPhase }
  | { kind: 'resolve_chain' }
  | { kind: 'respond_window'; candidateId: string }
  | { kind: 'pass_window' }
  | { kind: 'confirm_attack_replay'; targetSlot: number | 'direct' }
  | { kind: 'cancel_attack_replay' }
  | { kind: 'resolve_pending_choice'; selectedIds: string[] }
  | { kind: 'cancel_pending_choice' }
  | { kind: 'set_priority_mode'; mode: PriorityMode }
  | { kind: 'timeout_turn' }
  | { kind: 'concede' };

export type DuelActionValidation = { ok: true } | { ok: false; reason: string };

export function validateDuelActionAuthority(
  state: DuelState,
  side: DuelSide,
  command: DuelActionCommand,
  opts?: { allowTimeoutOverride?: boolean; tagSeat?: 0 | 1 }
): DuelActionValidation {
  if (!state || !command || typeof command.kind !== 'string') {
    return { ok: false, reason: 'Invalid duel action payload.' };
  }

  if (state.winner) {
    return { ok: false, reason: 'Duel has already ended.' };
  }

  if (command.kind === 'concede') {
    return { ok: true };
  }

  if (command.kind === 'set_priority_mode') {
    if (command.mode !== 'auto' && command.mode !== 'on' && command.mode !== 'off') {
      return { ok: false, reason: 'Invalid priority mode.' };
    }
    return { ok: true };
  }

  if (state.turnOrder && !state.turnOrder.resolved) {
    return { ok: false, reason: 'Waiting for the Gold Coin Toss result.' };
  }

  if (
    state.tagState?.enabled &&
    side === 'player' &&
    opts?.tagSeat !== undefined &&
    command.kind !== 'timeout_turn' &&
    state.activeSide === 'player' &&
    state.tagState.activePartnerIdx !== opts.tagSeat
  ) {
    return { ok: false, reason: 'Waiting for your Tag Partner to act.' };
  }

  if (command.kind === 'timeout_turn') {
    const activeResponder =
      state.pendingChoice?.side ??
      state.responseWindow?.responderSide ??
      state.activeSide;
    if (activeResponder !== side && !opts?.allowTimeoutOverride) {
      return { ok: false, reason: 'Only the active turn/window side or server timer can timeout.' };
    }
    return { ok: true };
  }

  if (state.pendingChoice) {
    if (state.pendingChoice.side !== side) {
      return { ok: false, reason: 'Waiting for opponent selection.' };
    }
    if (command.kind === 'resolve_pending_choice') {
      if (!Array.isArray(command.selectedIds)) {
        return { ok: false, reason: 'Invalid selection array.' };
      }
      const validIds = new Set(state.pendingChoice.options.map((o) => o.id));
      for (const id of command.selectedIds) {
        if (typeof id !== 'string' || !validIds.has(id)) {
          return { ok: false, reason: 'Invalid option selected.' };
        }
      }
      if (
        command.selectedIds.length < state.pendingChoice.minSelect ||
        command.selectedIds.length > state.pendingChoice.maxSelect
      ) {
        return {
          ok: false,
          reason: `Select between ${state.pendingChoice.minSelect} and ${state.pendingChoice.maxSelect} card(s).`,
        };
      }
      return { ok: true };
    }
    if (command.kind === 'cancel_pending_choice') {
      if (!state.pendingChoice.optional) {
        return { ok: false, reason: 'This selection is mandatory.' };
      }
      return { ok: true };
    }
    return { ok: false, reason: 'Resolve the pending selection first.' };
  }

  if (state.responseWindow) {
    if (state.responseWindow.responderSide !== side) {
      return { ok: false, reason: 'Waiting for opponent response window.' };
    }
    if (command.kind === 'respond_window') {
      if (!state.responseWindow.candidates.some((c) => c.id === command.candidateId)) {
        return { ok: false, reason: 'Invalid response candidate.' };
      }
      return { ok: true };
    }
    if (command.kind === 'pass_window') {
      return { ok: true };
    }
    return { ok: false, reason: 'Respond to or pass the active response window first.' };
  }

  if (state.pendingReplay) {
    if (state.activeSide !== side) {
      return { ok: false, reason: 'Waiting for attacker replay choice.' };
    }
    if (command.kind === 'confirm_attack_replay') {
      if (command.targetSlot !== 'direct') {
        if (!Number.isInteger(command.targetSlot) || command.targetSlot < 0 || command.targetSlot >= 5) {
          return { ok: false, reason: 'Invalid replay target slot.' };
        }
      }
      return { ok: true };
    }
    if (command.kind === 'cancel_attack_replay') {
      return { ok: true };
    }
    return { ok: false, reason: 'Resolve attack replay first.' };
  }

  if (command.kind === 'resolve_chain') {
    if (!state.chain || state.chain.length === 0) {
      return { ok: false, reason: 'No active chain to resolve.' };
    }
    return { ok: true };
  }

  // All remaining actions require it to be `side`'s turn
  if (state.activeSide !== side) {
    return { ok: false, reason: 'Not your turn.' };
  }

  const duelist = state[side];
  const oppSide: DuelSide = side === 'player' ? 'opponent' : 'player';
  const opp = state[oppSide];

  switch (command.kind) {
    case 'summon_monster': {
      if (state.phase !== 'MP1' && state.phase !== 'MP2') {
        return { ok: false, reason: 'Monsters can only be summoned during Main Phase.' };
      }
      if (!Number.isInteger(command.handIndex) || command.handIndex < 0 || command.handIndex >= duelist.hand.length) {
        return { ok: false, reason: 'Invalid hand index.' };
      }
      if (command.tributeSlots) {
        if (!Array.isArray(command.tributeSlots)) {
          return { ok: false, reason: 'Invalid tribute slots.' };
        }
        const seen = new Set<number>();
        for (const s of command.tributeSlots) {
          if (!Number.isInteger(s) || s < 0 || s >= 5 || !duelist.monsters[s] || seen.has(s)) {
            return { ok: false, reason: 'Invalid tribute slot.' };
          }
          seen.add(s);
        }
      }
      return { ok: true };
    }
    case 'change_position': {
      if (state.phase !== 'MP1' && state.phase !== 'MP2') {
        return { ok: false, reason: 'Positions can only change during Main Phase.' };
      }
      if (!Number.isInteger(command.slot) || command.slot < 0 || command.slot >= 5 || !duelist.monsters[command.slot]) {
        return { ok: false, reason: 'Invalid monster slot.' };
      }
      return { ok: true };
    }
    case 'set_spell_trap': {
      if (state.phase !== 'MP1' && state.phase !== 'MP2') {
        return { ok: false, reason: 'Cards can only be set during Main Phase.' };
      }
      if (!Number.isInteger(command.handIndex) || command.handIndex < 0 || command.handIndex >= duelist.hand.length) {
        return { ok: false, reason: 'Invalid hand index.' };
      }
      return { ok: true };
    }
    case 'activate_spell_hand': {
      if (state.phase !== 'MP1' && state.phase !== 'MP2' && state.phase !== 'BP') {
        return { ok: false, reason: 'Cannot activate hand spell in this phase.' };
      }
      if (!Number.isInteger(command.handIndex) || command.handIndex < 0 || command.handIndex >= duelist.hand.length) {
        return { ok: false, reason: 'Invalid hand index.' };
      }
      return { ok: true };
    }
    case 'activate_field_effect': {
      if (state.phase !== 'MP1' && state.phase !== 'MP2') {
        return { ok: false, reason: 'Field effect requires Main Phase.' };
      }
      if (!duelist.fieldSpell) {
        return { ok: false, reason: 'No active Field Spell.' };
      }
      return { ok: true };
    }
    case 'activate_monster_ignition': {
      if (state.phase !== 'MP1' && state.phase !== 'MP2') {
        return { ok: false, reason: 'Ignition effects require Main Phase.' };
      }
      if (!Number.isInteger(command.slot) || command.slot < 0 || command.slot >= 5 || !duelist.monsters[command.slot]) {
        return { ok: false, reason: 'Invalid monster slot.' };
      }
      return { ok: true };
    }
    case 'activate_set_card': {
      if (!Number.isInteger(command.slot) || command.slot < 0 || command.slot >= 5 || !duelist.spellTraps[command.slot]) {
        return { ok: false, reason: 'Invalid Spell/Trap slot.' };
      }
      return { ok: true };
    }
    case 'declare_attack': {
      if (state.phase !== 'BP') {
        return { ok: false, reason: 'Attacks require Battle Phase.' };
      }
      if (!Number.isInteger(command.attackerSlot) || command.attackerSlot < 0 || command.attackerSlot >= 5) {
        return { ok: false, reason: 'Invalid attacker slot.' };
      }
      if (!canMonsterAttack(state, side, command.attackerSlot)) {
        return { ok: false, reason: 'Selected monster cannot attack right now.' };
      }
      if (command.targetSlot !== 'direct') {
        if (
          !Number.isInteger(command.targetSlot) ||
          command.targetSlot < 0 ||
          command.targetSlot >= 5 ||
          !opp.monsters[command.targetSlot]
        ) {
          return { ok: false, reason: 'Invalid attack target.' };
        }
      }
      return { ok: true };
    }
    case 'advance_phase': {
      return { ok: true };
    }
    default:
      return { ok: false, reason: 'Unsupported duel action.' };
  }
}

export function applyDuelAction(
  prev: DuelState,
  side: DuelSide,
  command: DuelActionCommand,
  opts?: { allowTimeoutOverride?: boolean; tagSeat?: 0 | 1 }
): { ok: true; nextState: DuelState; summary: string } | { ok: false; reason: string } {
  const check = validateDuelActionAuthority(prev, side, command, opts);
  if (!check.ok) return check;

  let next = prev;
  switch (command.kind) {
    case 'summon_monster':
      next = summonMonster(prev, side, command.handIndex, command.mode, command.tributeSlots);
      break;
    case 'change_position':
      next = changeMonsterPosition(prev, side, command.slot);
      break;
    case 'set_spell_trap':
      next = setSpellTrap(prev, side, command.handIndex);
      break;
    case 'activate_spell_hand':
      next = activateSpellFromHand(prev, side, command.handIndex, command.fusionPasscode);
      break;
    case 'activate_field_effect':
      next = activateFieldSpellEffect(prev, side);
      break;
    case 'activate_monster_ignition':
      next = activateMonsterIgnition(prev, side, command.slot);
      break;
    case 'activate_set_card':
      next = activateSetCard(prev, side, command.slot);
      break;
    case 'declare_attack':
      next = declareAttack(prev, side, command.attackerSlot, command.targetSlot);
      break;
    case 'advance_phase':
      next = advancePhase(prev, command.target);
      break;
    case 'resolve_chain':
      next = resolveChain(prev);
      break;
    case 'respond_window':
      next = respondToWindow(prev, command.candidateId);
      break;
    case 'pass_window':
      next = passResponseWindow(prev);
      break;
    case 'confirm_attack_replay':
      next = confirmAttackReplay(prev, command.targetSlot);
      break;
    case 'cancel_attack_replay':
      next = cancelAttackReplay(prev);
      break;
    case 'resolve_pending_choice':
      next = resolvePendingChoice(prev, command.selectedIds);
      break;
    case 'cancel_pending_choice':
      next = cancelPendingChoice(prev);
      break;
    case 'set_priority_mode':
      next = setPriorityMode(prev, side, command.mode);
      break;
    case 'timeout_turn':
      next = timeoutTurn(prev);
      break;
    case 'concede':
      next = concedeDuel(prev, side);
      break;
  }

  if (next === prev && command.kind !== 'set_priority_mode') {
    return { ok: false, reason: 'Action is not legal in the current board state.' };
  }

  const latestLog = next.log[0] ?? command.kind;
  return { ok: true, nextState: next, summary: latestLog };
}

/**
 * Redacts hidden information (opponent's hand, deck card order, and face-down
 * field cards) before sending state to a participant or spectator.
 */
export function redactDuelStateForViewer(
  state: DuelState,
  viewer: DuelSide | 'spectator',
  viewerTagSeat?: 0 | 1
): DuelState {
  const hideSide = (duelist: DuelState['player'], side: DuelSide): DuelState['player'] => {
    const isTagPartnerMismatch =
      Boolean(state.tagState?.enabled) &&
      side === 'player' &&
      viewer === 'player' &&
      viewerTagSeat !== undefined &&
      state.tagState?.activePartnerIdx !== viewerTagSeat;
    const canSeeOwner = viewer === side && !isTagPartnerMismatch;
    return {
      ...duelist,
      // Always hide exact deck order from clients
      deck: duelist.deck.map(() => 'HIDDEN_CARD'),
      hand: canSeeOwner
        ? duelist.hand
        : duelist.hand.map((h) => ({ uid: h.uid, passcode: 'HIDDEN_CARD' })),
      extraDeck: canSeeOwner ? duelist.extraDeck : duelist.extraDeck.map(() => 'HIDDEN_CARD'),
      monsters: duelist.monsters.map((m) => {
        if (!m) return null;
        if (m.faceDown && viewer !== side) {
          return { ...m, passcode: 'HIDDEN_CARD' };
        }
        return m;
      }),
      spellTraps: duelist.spellTraps.map((st) => {
        if (!st) return null;
        if (st.faceDown && viewer !== side) {
          return { ...st, passcode: 'HIDDEN_CARD' };
        }
        return st;
      }),
    };
  };

  const redactedTagState = state.tagState
    ? {
        ...state.tagState,
        partnerDecks: [
          state.tagState.partnerDecks[0].map(() => 'HIDDEN_CARD'),
          state.tagState.partnerDecks[1].map(() => 'HIDDEN_CARD'),
        ] as [string[], string[]],
        partnerHands: [
          viewer === 'player' && (viewerTagSeat === undefined || viewerTagSeat === 0)
            ? state.tagState.partnerHands[0]
            : state.tagState.partnerHands[0].map((h) => ({ uid: h.uid, passcode: 'HIDDEN_CARD' })),
          viewer === 'player' && (viewerTagSeat === undefined || viewerTagSeat === 1)
            ? state.tagState.partnerHands[1]
            : state.tagState.partnerHands[1].map((h) => ({ uid: h.uid, passcode: 'HIDDEN_CARD' })),
        ] as [Array<{ uid: string; passcode: string }>, Array<{ uid: string; passcode: string }>],
      }
    : undefined;

  return {
    ...state,
    player: hideSide(state.player, 'player'),
    opponent: hideSide(state.opponent, 'opponent'),
    tagState: redactedTagState,
    pendingChoice:
      state.pendingChoice && viewer !== state.pendingChoice.side
        ? { ...state.pendingChoice, options: [] }
        : state.pendingChoice,
    responseWindow:
      state.responseWindow && viewer !== state.responseWindow.responderSide
        ? { ...state.responseWindow, candidates: [] }
        : state.responseWindow,
  };
}
