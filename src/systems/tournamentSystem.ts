/**
 * Pure Competitive Circuit & Tournament State Engine
 * Supports Single Elimination, Double Elimination, Round Robin, Best-of-Three,
 * Tag-Team, and Battle Royale Gauntlets + RP / Division rank progression.
 */

import type {
  ActiveTournamentState,
  CompetitiveDivisionId,
  CompetitiveMatchRecord,
  CompetitiveProfile,
  SaveData,
  TournamentBracketMatch,
} from '../types/game';
import {
  ARENA_VENUES,
  CIRCUIT_EVENTS,
  COMPETITIVE_DIVISIONS,
  type CircuitEventDef,
  type DivisionMeta,
  resolveOpponentProfile,
} from '../data/tournamentData';
import type { DuelState } from '../engine/duelEngine';
import { CARD_BY_PASSCODE, getCard } from '../data/tcgCards';
import { unlockBoardThemeInStorage } from './undergroundSystem';
import { createInitialCompetitiveProfile } from './saveSystem';
import { grantCompetitiveTitle, grantHologramStyle } from './explorationSystem';

export function getCompetitiveProfile(save: SaveData): CompetitiveProfile {
  return save.competitive ?? createInitialCompetitiveProfile();
}

export function getDivisionForRp(rp: number): DivisionMeta {
  let active = COMPETITIVE_DIVISIONS[0];
  for (const div of COMPETITIVE_DIVISIONS) {
    if (rp >= div.minRp) active = div;
  }
  return active;
}

export function getDivisionIndex(id: CompetitiveDivisionId): number {
  return Math.max(
    0,
    COMPETITIVE_DIVISIONS.findIndex((d) => d.id === id)
  );
}

export function getNextDivisionForRp(rp: number): DivisionMeta | null {
  for (const div of COMPETITIVE_DIVISIONS) {
    if (div.minRp > rp) return div;
  }
  return null;
}

export function isDivisionEligible(
  playerDiv: CompetitiveDivisionId,
  requiredDiv: CompetitiveDivisionId
): boolean {
  return getDivisionIndex(playerDiv) >= getDivisionIndex(requiredDiv);
}

function buildSingleEliminationMatches(playerLabel: string, contenders: string[]): {
  matches: TournamentBracketMatch[];
  totalRounds: number;
  participants: string[];
} {
  const pool = [playerLabel, ...contenders.slice(0, 7)];
  while (pool.length < 4) pool.push('Academy Duelist');
  const useEight = pool.length >= 8;
  const participants = useEight ? pool.slice(0, 8) : pool.slice(0, 4);

  if (!useEight) {
    return {
      participants,
      totalRounds: 2,
      matches: [
        {
          id: 'r1_m1',
          round: 1,
          bracketSide: 'winners',
          playerA: participants[0],
          playerB: participants[1],
          scoreA: 0,
          scoreB: 0,
          status: 'active',
        },
        {
          id: 'r1_m2',
          round: 1,
          bracketSide: 'winners',
          playerA: participants[2],
          playerB: participants[3],
          scoreA: 0,
          scoreB: 0,
          status: 'pending',
        },
        {
          id: 'r2_finals',
          round: 2,
          bracketSide: 'finals',
          playerA: 'TBD (Semi 1)',
          playerB: 'TBD (Semi 2)',
          scoreA: 0,
          scoreB: 0,
          status: 'pending',
        },
      ],
    };
  }

  return {
    participants,
    totalRounds: 3,
    matches: [
      { id: 'r1_m1', round: 1, bracketSide: 'winners', playerA: participants[0], playerB: participants[1], scoreA: 0, scoreB: 0, status: 'active' },
      { id: 'r1_m2', round: 1, bracketSide: 'winners', playerA: participants[2], playerB: participants[3], scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'r1_m3', round: 1, bracketSide: 'winners', playerA: participants[4], playerB: participants[5], scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'r1_m4', round: 1, bracketSide: 'winners', playerA: participants[6], playerB: participants[7], scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'r2_m1', round: 2, bracketSide: 'winners', playerA: 'TBD (QF 1)', playerB: 'TBD (QF 2)', scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'r2_m2', round: 2, bracketSide: 'winners', playerA: 'TBD (QF 3)', playerB: 'TBD (QF 4)', scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'r3_finals', round: 3, bracketSide: 'finals', playerA: 'TBD (SF 1)', playerB: 'TBD (SF 2)', scoreA: 0, scoreB: 0, status: 'pending' },
    ],
  };
}

function buildDoubleEliminationMatches(playerLabel: string, contenders: string[]): {
  matches: TournamentBracketMatch[];
  totalRounds: number;
  participants: string[];
} {
  const participants = [playerLabel, ...contenders.slice(0, 3)];
  return {
    participants,
    totalRounds: 3,
    matches: [
      { id: 'wb_r1_m1', round: 1, bracketSide: 'winners', playerA: participants[0], playerB: participants[1], scoreA: 0, scoreB: 0, status: 'active' },
      { id: 'wb_r1_m2', round: 1, bracketSide: 'winners', playerA: participants[2], playerB: participants[3], scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'wb_finals', round: 2, bracketSide: 'winners', playerA: 'TBD', playerB: 'TBD', scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'lb_r1', round: 2, bracketSide: 'losers', playerA: 'TBD (Loser 1)', playerB: 'TBD (Loser 2)', scoreA: 0, scoreB: 0, status: 'pending' },
      { id: 'grand_finals', round: 3, bracketSide: 'finals', playerA: 'TBD (WB Champ)', playerB: 'TBD (LB Champ)', scoreA: 0, scoreB: 0, status: 'pending' },
    ],
  };
}

function buildRoundRobinMatches(playerLabel: string, contenders: string[]): {
  matches: TournamentBracketMatch[];
  totalRounds: number;
  participants: string[];
} {
  const opp = contenders.slice(0, 3);
  const participants = [playerLabel, ...opp];
  const matches: TournamentBracketMatch[] = opp.map((name, idx) => ({
    id: `rr_m${idx + 1}`,
    round: idx + 1,
    bracketSide: 'robin',
    playerA: playerLabel,
    playerB: name,
    scoreA: 0,
    scoreB: 0,
    status: idx === 0 ? 'active' : 'pending',
  }));
  return { participants, totalRounds: opp.length, matches };
}

function buildGauntletMatches(playerLabel: string, contenders: string[]): {
  matches: TournamentBracketMatch[];
  totalRounds: number;
  participants: string[];
} {
  const matches: TournamentBracketMatch[] = contenders.map((name, idx) => ({
    id: `gauntlet_s${idx + 1}`,
    round: idx + 1,
    bracketSide: 'gauntlet',
    playerA: playerLabel,
    playerB: name,
    scoreA: 0,
    scoreB: 0,
    status: idx === 0 ? 'active' : 'pending',
  }));
  return {
    participants: [playerLabel, ...contenders],
    totalRounds: contenders.length,
    matches,
  };
}

export function startTournamentRun(save: SaveData, event: CircuitEventDef): SaveData {
  const comp = getCompetitiveProfile(save);
  const playerLabel = event.tagPartnerName
    ? `${save.player.name} & ${event.tagPartnerName}`
    : save.player.name;

  let built: {
    matches: TournamentBracketMatch[];
    totalRounds: number;
    participants: string[];
  };

  if (event.format === 'double_elimination') {
    built = buildDoubleEliminationMatches(playerLabel, event.contenders);
  } else if (event.format === 'round_robin') {
    built = buildRoundRobinMatches(playerLabel, event.contenders);
  } else if (event.format === 'battle_royale') {
    built = buildGauntletMatches(playerLabel, event.contenders);
  } else {
    built = buildSingleEliminationMatches(playerLabel, event.contenders);
  }

  const activeRun: ActiveTournamentState = {
    eventId: event.id,
    title: event.title,
    category: event.category,
    format: event.format,
    venueId: event.venueId,
    currentRound: 1,
    totalRounds: built.totalRounds,
    playerLives: event.format === 'double_elimination' ? 2 : 1,
    playerSeriesWins: 0,
    playerSeriesLosses: 0,
    roundRobinWins: 0,
    roundRobinPlayed: 0,
    gauntletStreak: 0,
    participants: built.participants,
    matches: built.matches,
    eliminated: false,
    completed: false,
  };

  return {
    ...save,
    competitive: {
      ...comp,
      activeRun,
    },
  };
}

export function abandonTournamentRun(save: SaveData): SaveData {
  const comp = getCompetitiveProfile(save);
  return {
    ...save,
    competitive: {
      ...comp,
      activeRun: null,
    },
  };
}

export function getActiveTournamentEvent(save: SaveData): CircuitEventDef | null {
  const run = getCompetitiveProfile(save).activeRun;
  if (!run) return null;
  return CIRCUIT_EVENTS.find((e) => e.id === run.eventId) ?? null;
}

export function getCurrentTournamentMatch(save: SaveData): {
  run: ActiveTournamentState;
  event: CircuitEventDef;
  match: TournamentBracketMatch;
  opponentName: string;
  roundSummary: string;
} | null {
  const comp = getCompetitiveProfile(save);
  const run = comp.activeRun;
  if (!run || run.eliminated || run.completed) return null;
  const event = CIRCUIT_EVENTS.find((e) => e.id === run.eventId);
  if (!event) return null;
  const match = run.matches.find((m) => m.status === 'active');
  if (!match) return null;

  const isPlayerA = match.playerA.startsWith(save.player.name);
  const opponentName = isPlayerA ? match.playerB : match.playerA;

  let roundSummary = `Round ${run.currentRound}/${run.totalRounds}`;
  if (run.format === 'best_of_three') {
    roundSummary = `Round ${run.currentRound}/${run.totalRounds} · Bo3 (${run.playerSeriesWins}-${run.playerSeriesLosses})`;
  } else if (run.format === 'double_elimination') {
    roundSummary = `${match.bracketSide === 'losers' ? 'Losers Bracket' : match.bracketSide === 'finals' ? 'Grand Finals' : 'Winners Bracket'} · Lives: ${run.playerLives}`;
  } else if (run.format === 'round_robin') {
    roundSummary = `League Match ${run.roundRobinPlayed + 1}/${run.totalRounds}`;
  } else if (run.format === 'battle_royale') {
    roundSummary = `Gauntlet Stage ${run.gauntletStreak + 1}/${run.totalRounds}`;
  } else if (run.format === 'tag_team') {
    roundSummary = `Tag Match ${run.currentRound}/${run.totalRounds}`;
  }

  return { run, event, match, opponentName, roundSummary };
}

function resolveSimulatedMatch(a: string, b: string): { winner: string; loser: string } {
  const hash = (a.length * 17 + b.length * 31 + a.charCodeAt(0) + b.charCodeAt(0)) % 2;
  return hash === 0 ? { winner: a, loser: b } : { winner: b, loser: a };
}

export function applyTournamentMatchOutcome(
  save: SaveData,
  event: CircuitEventDef,
  won: boolean,
  opponentName: string
): {
  next: SaveData;
  summary: string;
  tournamentWon: boolean;
  tournamentEliminated: boolean;
  promotedTo?: DivisionMeta;
} {
  const comp = getCompetitiveProfile(save);
  const run = comp.activeRun;
  if (!run) {
    return {
      next: save,
      summary: 'No active tournament run.',
      tournamentWon: false,
      tournamentEliminated: false,
    };
  }

  const playerLabel = event.tagPartnerName
    ? `${save.player.name} & ${event.tagPartnerName}`
    : save.player.name;

  const prevDiv = getDivisionForRp(comp.rp);
  const matchRpDelta = won
    ? Math.max(25, Math.round(event.rewardRp * 0.28))
    : -12;
  let newRp = Math.max(0, comp.rp + matchRpDelta);

  const nextMatches = run.matches.map((m) => ({ ...m }));
  const activeIdx = nextMatches.findIndex((m) => m.status === 'active');
  const activeMatch = activeIdx >= 0 ? nextMatches[activeIdx] : undefined;

  let nextSeriesW = run.playerSeriesWins;
  let nextSeriesL = run.playerSeriesLosses;
  let nextLives = run.playerLives;
  let nextRobinW = run.roundRobinWins;
  let nextRobinP = run.roundRobinPlayed;
  let nextGauntlet = run.gauntletStreak;
  let nextRound = run.currentRound;
  let eliminated = false;
  let completed = false;
  let summary = '';

  const isPlayerA = activeMatch ? activeMatch.playerA === playerLabel : true;

  if (activeMatch) {
    if (run.format === 'best_of_three') {
      if (won) {
        nextSeriesW += 1;
        if (isPlayerA) activeMatch.scoreA += 1;
        else activeMatch.scoreB += 1;
      } else {
        nextSeriesL += 1;
        if (isPlayerA) activeMatch.scoreB += 1;
        else activeMatch.scoreA += 1;
      }

      if (nextSeriesW < 2 && nextSeriesL < 2) {
        summary = `${won ? 'Game Won' : 'Game Lost'} in ${event.title} (${nextSeriesW}-${nextSeriesL})! Play next game to decide the Best-of-Three.`;
        const midRun: ActiveTournamentState = {
          ...run,
          playerSeriesWins: nextSeriesW,
          playerSeriesLosses: nextSeriesL,
          matches: nextMatches,
        };
        const updatedMid = recordCompetitiveMatchStats(save, {
          newRp,
          won,
          event,
          opponentName,
          tournamentWon: false,
          activeRun: midRun,
        });
        const promotedTo = checkPromotion(prevDiv.id, updatedMid.divAfter.id);
        return {
          next: updatedMid.next,
          summary,
          tournamentWon: false,
          tournamentEliminated: false,
          promotedTo,
        };
      }

      const seriesWon = nextSeriesW >= 2;
      activeMatch.winner = seriesWon ? playerLabel : opponentName;
      activeMatch.status = 'done';
      nextSeriesW = 0;
      nextSeriesL = 0;

      if (!seriesWon) {
        eliminated = true;
        summary = `Eliminated in ${event.title} Best-of-Three against ${opponentName}.`;
      } else {
        advanceSingleElimMatches(nextMatches, playerLabel, nextRound, run.totalRounds);
        if (nextRound >= run.totalRounds) {
          completed = true;
        } else {
          nextRound += 1;
        }
      }
    } else if (run.format === 'double_elimination') {
      activeMatch.scoreA = isPlayerA ? (won ? 1 : 0) : won ? 0 : 1;
      activeMatch.scoreB = isPlayerA ? (won ? 0 : 1) : won ? 1 : 0;
      activeMatch.winner = won ? playerLabel : opponentName;
      activeMatch.status = 'done';

      const wbSemi2 = nextMatches.find((m) => m.id === 'wb_r1_m2');
      if (wbSemi2 && wbSemi2.status === 'pending') {
        const sim = resolveSimulatedMatch(wbSemi2.playerA, wbSemi2.playerB);
        wbSemi2.winner = sim.winner;
        wbSemi2.scoreA = sim.winner === wbSemi2.playerA ? 1 : 0;
        wbSemi2.scoreB = sim.winner === wbSemi2.playerB ? 1 : 0;
        wbSemi2.status = 'done';
      }

      const wbSemi1 = nextMatches.find((m) => m.id === 'wb_r1_m1');
      const wbFinals = nextMatches.find((m) => m.id === 'wb_finals');
      const lbR1 = nextMatches.find((m) => m.id === 'lb_r1');
      const grandFinals = nextMatches.find((m) => m.id === 'grand_finals');

      if (activeMatch.id === 'wb_r1_m1' && wbFinals && lbR1 && wbSemi2) {
        const w1 = wbSemi1?.winner ?? playerLabel;
        const l1 = w1 === wbSemi1?.playerA ? wbSemi1.playerB : (wbSemi1?.playerA ?? opponentName);
        const w2 = wbSemi2.winner ?? wbSemi2.playerA;
        const l2 = w2 === wbSemi2.playerA ? wbSemi2.playerB : wbSemi2.playerA;
        wbFinals.playerA = w1;
        wbFinals.playerB = w2;
        lbR1.playerA = l1;
        lbR1.playerB = l2;
        if (won) {
          wbFinals.status = 'active';
          // Resolve losers r1 silently
          const lSim = resolveSimulatedMatch(l1, l2);
          lbR1.winner = lSim.winner;
          lbR1.scoreA = lSim.winner === l1 ? 1 : 0;
          lbR1.scoreB = lSim.winner === l2 ? 1 : 0;
          lbR1.status = 'done';
          nextRound = 2;
        } else {
          nextLives = 1;
          // Resolve WB Finals silently, put player into Losers Bracket
          const wSim = resolveSimulatedMatch(w1, w2);
          wbFinals.winner = wSim.winner;
          wbFinals.scoreA = wSim.winner === w1 ? 1 : 0;
          wbFinals.scoreB = wSim.winner === w2 ? 1 : 0;
          wbFinals.status = 'done';
          lbR1.status = 'active';
          nextRound = 2;
        }
      } else if (activeMatch.id === 'wb_finals' && grandFinals && lbR1) {
        if (won) {
          grandFinals.playerA = playerLabel;
          grandFinals.playerB = lbR1.winner ?? lbR1.playerA;
          grandFinals.status = 'active';
          nextRound = 3;
        } else {
          nextLives = 1;
          // Drop into Grand Finals challenger side from losers if still holding 1 life
          grandFinals.playerA = opponentName;
          grandFinals.playerB = playerLabel;
          grandFinals.status = 'active';
          nextRound = 3;
        }
      } else if (activeMatch.id === 'lb_r1' && grandFinals && wbFinals) {
        if (won) {
          grandFinals.playerA = wbFinals.winner ?? wbFinals.playerA;
          grandFinals.playerB = playerLabel;
          grandFinals.status = 'active';
          nextRound = 3;
        } else {
          nextLives = 0;
          eliminated = true;
        }
      } else if (activeMatch.id === 'grand_finals') {
        if (won) {
          completed = true;
        } else {
          nextLives = 0;
          eliminated = true;
        }
      }
    } else if (run.format === 'round_robin') {
      activeMatch.scoreA = won ? 1 : 0;
      activeMatch.scoreB = won ? 0 : 1;
      activeMatch.winner = won ? playerLabel : opponentName;
      activeMatch.status = 'done';
      nextRobinP += 1;
      if (won) nextRobinW += 1;

      const nextPending = nextMatches.find((m) => m.status === 'pending');
      if (nextPending) {
        nextPending.status = 'active';
        nextRound += 1;
      } else {
        // League finished: need at least 2 of 3 wins to top the group
        if (nextRobinW >= 2) {
          completed = true;
        } else {
          eliminated = true;
        }
      }
    } else if (run.format === 'battle_royale') {
      activeMatch.scoreA = won ? 1 : 0;
      activeMatch.scoreB = won ? 0 : 1;
      activeMatch.winner = won ? playerLabel : opponentName;
      activeMatch.status = 'done';
      if (!won) {
        eliminated = true;
      } else {
        nextGauntlet += 1;
        const nextPending = nextMatches.find((m) => m.status === 'pending');
        if (nextPending) {
          nextPending.status = 'active';
          nextRound += 1;
        } else {
          completed = true;
        }
      }
    } else {
      // single_elimination & tag_team
      activeMatch.scoreA = isPlayerA ? (won ? 1 : 0) : won ? 0 : 1;
      activeMatch.scoreB = isPlayerA ? (won ? 0 : 1) : won ? 1 : 0;
      activeMatch.winner = won ? playerLabel : opponentName;
      activeMatch.status = 'done';
      if (!won) {
        eliminated = true;
      } else {
        advanceSingleElimMatches(nextMatches, playerLabel, nextRound, run.totalRounds);
        if (nextRound >= run.totalRounds) {
          completed = true;
        } else {
          nextRound += 1;
        }
      }
    }
  }

  let nextSave = save;
  if (completed) {
    newRp += event.rewardRp;
  }

  const nextRunState: ActiveTournamentState | null =
    completed || eliminated
      ? null
      : {
          ...run,
          currentRound: nextRound,
          playerLives: nextLives,
          playerSeriesWins: nextSeriesW,
          playerSeriesLosses: nextSeriesL,
          roundRobinWins: nextRobinW,
          roundRobinPlayed: nextRobinP,
          gauntletStreak: nextGauntlet,
          matches: nextMatches,
          eliminated,
          completed,
        };

  const statOut = recordCompetitiveMatchStats(nextSave, {
    newRp,
    won,
    event,
    opponentName,
    tournamentWon: completed,
    activeRun: nextRunState,
  });
  nextSave = statOut.next;

  if (completed) {
    const dpMult = comp.division === 'diamond_master' || comp.division === 'king_of_games' ? 1.25 : 1;
    const bonusDp = Math.round(event.rewardDp * dpMult);
    const nextCards = { ...nextSave.cardCollection };
    for (const [code, qty] of Object.entries(event.rewardCards)) {
      nextCards[code] = (nextCards[code] ?? 0) + qty;
    }
    const nextClothing = new Set(nextSave.ownedClothing ?? []);
    if (event.rewardClothing) {
      for (const c of event.rewardClothing) nextClothing.add(c);
    }
    if (event.rewardBoardThemeId) {
      unlockBoardThemeInStorage(event.rewardBoardThemeId);
    }

    const updatedComp = getCompetitiveProfile(nextSave);
    const wonEventIds = updatedComp.wonEventIds.includes(event.id)
      ? updatedComp.wonEventIds
      : [...updatedComp.wonEventIds, event.id];

    nextSave = {
      ...nextSave,
      player: {
        ...nextSave.player,
        dp: nextSave.player.dp + bonusDp,
        reputation: nextSave.player.reputation + event.rewardRep,
      },
      cardCollection: nextCards,
      ownedClothing: Array.from(nextClothing),
      story: nextSave.story
        ? {
            ...nextSave.story,
            wonTournaments: nextSave.story.wonTournaments.includes(event.id)
              ? nextSave.story.wonTournaments
              : [...nextSave.story.wonTournaments, event.id],
          }
        : nextSave.story,
      competitive: {
        ...updatedComp,
        tournamentsWon: updatedComp.tournamentsWon + 1,
        wonEventIds,
      },
    };

    if (event.rewardTitle) {
      nextSave = grantCompetitiveTitle(nextSave, event.rewardTitle);
    }
    if (event.rewardHologramId) {
      nextSave = grantHologramStyle(nextSave, event.rewardHologramId);
    }

    summary = `CHAMPION of ${event.title}! +${bonusDp} DP · +${event.rewardRp} RP · Unlocked "${event.rewardTitle}"!`;
  } else if (eliminated) {
    summary = `Eliminated from ${event.title} by ${opponentName}. (${matchRpDelta} RP)`;
  } else if (!summary) {
    summary = `Advanced to Round ${nextRound} of ${event.title}! (+${matchRpDelta} RP)`;
  }

  const promotedTo = checkPromotion(prevDiv.id, statOut.divAfter.id);
  if (promotedTo) {
    nextSave = grantCompetitiveTitle(nextSave, promotedTo.unlockTitle);
    summary += ` ★ PROMOTED TO ${promotedTo.name.toUpperCase()}!`;
  }

  return {
    next: nextSave,
    summary,
    tournamentWon: completed,
    tournamentEliminated: eliminated,
    promotedTo,
  };
}

function advanceSingleElimMatches(
  matches: TournamentBracketMatch[],
  playerLabel: string,
  completedRound: number,
  totalRounds: number
): void {
  const roundMatches = matches.filter((m) => m.round === completedRound);
  for (const m of roundMatches) {
    if (m.status === 'pending') {
      const sim = resolveSimulatedMatch(m.playerA, m.playerB);
      m.winner = sim.winner;
      m.scoreA = sim.winner === m.playerA ? 1 : 0;
      m.scoreB = sim.winner === m.playerB ? 1 : 0;
      m.status = 'done';
    }
  }
  if (completedRound >= totalRounds) return;
  const nextMatches = matches.filter((m) => m.round === completedRound + 1);
  for (let i = 0; i < nextMatches.length; i++) {
    const mA = roundMatches[i * 2];
    const mB = roundMatches[i * 2 + 1];
    if (mA?.winner) nextMatches[i].playerA = mA.winner;
    if (mB?.winner) nextMatches[i].playerB = mB.winner;
    if (
      nextMatches[i].playerA === playerLabel ||
      nextMatches[i].playerB === playerLabel
    ) {
      nextMatches[i].status = 'active';
    }
  }
}

function checkPromotion(prevId: CompetitiveDivisionId, nextId: CompetitiveDivisionId): DivisionMeta | undefined {
  if (getDivisionIndex(nextId) > getDivisionIndex(prevId)) {
    return COMPETITIVE_DIVISIONS.find((d) => d.id === nextId);
  }
  return undefined;
}

function recordCompetitiveMatchStats(
  save: SaveData,
  opts: {
    newRp: number;
    won: boolean;
    event: CircuitEventDef;
    opponentName: string;
    tournamentWon: boolean;
    activeRun: ActiveTournamentState | null;
  }
): { next: SaveData; divAfter: DivisionMeta } {
  const comp = getCompetitiveProfile(save);
  const divAfter = getDivisionForRp(opts.newRp);
  const bestDiv =
    getDivisionIndex(divAfter.id) > getDivisionIndex(comp.bestDivision)
      ? divAfter.id
      : comp.bestDivision;

  const rec: CompetitiveMatchRecord = {
    id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dateIso: new Date().toISOString(),
    eventTitle: opts.event.title,
    opponentName: opts.opponentName,
    format: opts.event.format,
    result: opts.won ? 'win' : 'loss',
    rpDelta: opts.newRp - comp.rp,
    divisionAfter: divAfter.id,
    venueId: opts.event.venueId,
  };

  return {
    divAfter,
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + (opts.won ? 120 : 35),
        wins: opts.won ? save.player.wins + 1 : save.player.wins,
        losses: opts.won ? save.player.losses : save.player.losses + 1,
      },
      competitive: {
        ...comp,
        rp: opts.newRp,
        division: divAfter.id,
        bestDivision: bestDiv,
        wins: opts.won ? comp.wins + 1 : comp.wins,
        losses: opts.won ? comp.losses : comp.losses + 1,
        matchHistory: [rec, ...comp.matchHistory].slice(0, 30),
        activeRun: opts.activeRun,
      },
    },
  };
}

export function buildMatchLaunchConfig(
  save: SaveData,
  opponentName: string,
  event: CircuitEventDef
) {
  const profile = resolveOpponentProfile(opponentName);
  const venue = ARENA_VENUES[event.venueId];
  return {
    profile,
    venue,
    deck: {
      ...profile.deck,
      description: `${event.title} — ${profile.title}`,
    },
    playerTagLabel: event.tagPartnerName
      ? `${save.player.name} & ${event.tagPartnerName}`
      : save.player.name,
  };
}

/**
 * Generates crisp live play-by-play commentary lines from a DuelState snapshot transition.
 */
export function buildCommentaryFromSnapshot(
  prev: DuelState | null,
  curr: DuelState
): string[] {
  const lines: string[] = [];
  if (!prev) {
    lines.push(
      `Turn ${curr.turn}: ${curr.player.name} (${curr.player.lp} LP) vs ${curr.opponent.name} (${curr.opponent.lp} LP) begins!`
    );
    return lines;
  }
  if (curr.turn !== prev.turn) {
    const turnOwner = curr.activeSide === 'player' ? curr.player.name : curr.opponent.name;
    lines.push(`Turn ${curr.turn}: ${turnOwner} takes the initiative in ${curr.phase} Phase.`);
  }
  const pLpDiff = curr.player.lp - prev.player.lp;
  if (pLpDiff < 0) {
    lines.push(`${curr.player.name} takes ${Math.abs(pLpDiff)} damage! (${curr.player.lp} LP remaining)`);
  }
  const oLpDiff = curr.opponent.lp - prev.opponent.lp;
  if (oLpDiff < 0) {
    lines.push(`${curr.opponent.name} takes ${Math.abs(oLpDiff)} damage! (${curr.opponent.lp} LP remaining)`);
  }

  for (let i = 0; i < 5; i++) {
    const pm = curr.player.monsters[i];
    const oldPm = prev.player.monsters[i];
    if (pm && !oldPm && !pm.faceDown) {
      const card = getCard(pm.passcode);
      lines.push(`${curr.player.name} summons ${card.name} (${card.atk ?? 0} ATK)!`);
    }
    const om = curr.opponent.monsters[i];
    const oldOm = prev.opponent.monsters[i];
    if (om && !oldOm && !om.faceDown) {
      const card = getCard(om.passcode);
      lines.push(`${curr.opponent.name} deploys ${card.name} (${card.atk ?? 0} ATK)!`);
    }
  }

  if (curr.winner && !prev.winner) {
    const champ = curr.winner === 'player' ? curr.player.name : curr.opponent.name;
    lines.push(`GAME SET! ${champ} claims victory in Turn ${curr.turn}!`);
  }
  return lines;
}

export interface AcademyRankingEntry {
  rank: number;
  id: string;
  name: string;
  dormLabel: string;
  title: string;
  rp: number;
  wins: number;
  losses: number;
  isPlayer: boolean;
}

export interface DormStandingEntry {
  rank: number;
  id: 'slifer_red' | 'ra_yellow' | 'obelisk_blue';
  name: string;
  points: number;
  accentHex: string;
  isPlayerDorm: boolean;
  leaderPerk: string;
}

export interface OpponentScoutingReport {
  profile: ReturnType<typeof resolveOpponentProfile>;
  acePasscode: string;
  aceName: string;
  aceStats: string;
  deckSize: number;
  strategyLabel: string;
  headToHead: { wins: number; losses: number };
}

export function computeAcademyRankingsLeaderboard(save: SaveData): AcademyRankingEntry[] {
  const comp = getCompetitiveProfile(save);
  const playerDormLabel =
    save.player.dorm === 'obelisk'
      ? 'Obelisk Blue'
      : save.player.dorm === 'ra'
        ? 'Ra Yellow'
        : save.player.dorm === 'slifer'
          ? 'Slifer Red'
          : 'Applicant';

  const roster: Array<Omit<AcademyRankingEntry, 'rank'>> = [
    {
      id: 'player',
      name: save.player.name,
      dormLabel: playerDormLabel,
      title: comp.equippedTitle,
      rp: comp.rp,
      wins: save.player.wins,
      losses: save.player.losses,
      isPlayer: true,
    },
    {
      id: 'zane',
      name: 'Zane Truesdale',
      dormLabel: 'Obelisk Blue',
      title: 'Kaiser of Obelisk',
      rp: 1840,
      wins: 48,
      losses: 3,
      isPlayer: false,
    },
    {
      id: 'alexis',
      name: 'Alexis Rhodes',
      dormLabel: 'Obelisk Blue',
      title: 'Cyber Angel Sovereign',
      rp: 1420,
      wins: 37,
      losses: 6,
      isPlayer: false,
    },
    {
      id: 'chazz',
      name: 'Chazz Princeton',
      dormLabel: 'Obelisk Blue',
      title: 'The Chazz',
      rp: 1210 + (save.npcDuels?.chazz?.losses ?? 0) * 15,
      wins: 34,
      losses: 9,
      isPlayer: false,
    },
    {
      id: 'bastion',
      name: 'Bastion Misawa',
      dormLabel: 'Ra Yellow',
      title: 'Six-Deck Strategist',
      rp: 1140,
      wins: 31,
      losses: 8,
      isPlayer: false,
    },
    {
      id: 'kaito',
      name: 'Kaito Vance',
      dormLabel: 'Ra Yellow',
      title: 'Volcanic Rival',
      rp: 980,
      wins: 26,
      losses: 9,
      isPlayer: false,
    },
    {
      id: 'jaden',
      name: 'Jaden Yuki',
      dormLabel: 'Slifer Red',
      title: 'Fusion Wildcard',
      rp: 920 + comp.tournamentsWon * 45,
      wins: 29,
      losses: 7,
      isPlayer: false,
    },
    {
      id: 'syrus',
      name: 'Syrus Truesdale',
      dormLabel: 'Slifer Red',
      title: 'Vehicroid Pilot',
      rp: 460 + (save.npcBonds?.syrus?.friendship ?? 0) * 2,
      wins: 14,
      losses: 11,
      isPlayer: false,
    },
    {
      id: 'chumley',
      name: 'Chumley Huffington',
      dormLabel: 'Slifer Red',
      title: 'Grilled Cheese Tactician',
      rp: 310,
      wins: 9,
      losses: 12,
      isPlayer: false,
    },
  ];

  return roster
    .sort((a, b) => b.rp - a.rp || b.wins - a.wins)
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
}

export function computeDormStandingsLeaderboard(save: SaveData): DormStandingEntry[] {
  const pts = save.dormState?.dormPoints ?? {
    slifer: 120,
    ra: 185,
    obelisk: 240,
  };
  const entries: Array<Omit<DormStandingEntry, 'rank'>> = [
    {
      id: 'obelisk_blue',
      name: 'Obelisk Blue',
      points: pts.obelisk ?? 240,
      accentHex: '#2563eb',
      isPlayerDorm: save.player.dorm === 'obelisk',
      leaderPerk: 'Elite Arena Spotlight & Boutique Prestige',
    },
    {
      id: 'ra_yellow',
      name: 'Ra Yellow',
      points: pts.ra ?? 185,
      accentHex: '#eab308',
      isPlayerDorm: save.player.dorm === 'ra',
      leaderPerk: 'Honor Seminar Bonus & Academic Citations',
    },
    {
      id: 'slifer_red',
      name: 'Slifer Red',
      points: pts.slifer ?? 120,
      accentHex: '#dc2626',
      isPlayerDorm: save.player.dorm === 'slifer',
      leaderPerk: 'Underdog Spirit & Cafeteria Bonus DP',
    },
  ];
  return entries
    .sort((a, b) => b.points - a.points)
    .map((e, i) => ({
      ...e,
      rank: i + 1,
    }));
}

export function getOpponentScoutingReport(
  displayName: string,
  save: SaveData
): OpponentScoutingReport {
  const profile = resolveOpponentProfile(displayName);
  const deckCards = [...(profile.deck.extraDeck ?? []), ...(profile.deck.mainDeck ?? [])];
  let bestMonsterPasscode = deckCards[0] ?? '89943723';
  let bestAtk = -1;
  for (const code of deckCards) {
    const card = CARD_BY_PASSCODE[code];
    if (card && card.category === 'monster' && (card.atk ?? 0) > bestAtk) {
      bestAtk = card.atk ?? 0;
      bestMonsterPasscode = code;
    }
  }
  const aceCard = getCard(bestMonsterPasscode);
  const rec = save.npcDuels?.[profile.id];
  const strategyLabel =
    profile.aiDifficulty === 'boss'
      ? 'Boss Tempo & High-Value Chains'
      : profile.aiDifficulty === 'rival'
        ? 'Rival Pressure & Backrow Control'
        : 'Balanced Academy Fundamentals';

  return {
    profile,
    acePasscode: aceCard.passcode,
    aceName: aceCard.name,
    aceStats:
      aceCard.category === 'monster'
        ? `LV${aceCard.level ?? 4} · ${aceCard.atk ?? 0}/${aceCard.def ?? 0}`
        : `${aceCard.spellTrapKind ?? aceCard.category}`.toUpperCase(),
    deckSize: profile.deck.mainDeck?.length ?? deckCards.length,
    strategyLabel,
    headToHead: {
      wins: rec?.wins ?? 0,
      losses: rec?.losses ?? 0,
    },
  };
}
