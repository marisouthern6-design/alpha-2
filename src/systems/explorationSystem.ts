/**
 * Pure state helpers for Secret Locations, Keys, Collectible Artifacts,
 * Multi-Floor Dungeon Puzzles, and Legendary Duelist Progression.
 */

import type { ExplorationState, HologramStyleId, MapId, SaveData } from '../types/game';
import {
  COLLECTIBLE_ARTIFACTS,
  LEGENDARY_DUELISTS,
  SECRET_LOCATIONS,
  type LegendaryDuelistDef,
} from '../data/explorationData';
import { createInitialCompetitiveProfile, createInitialExplorationState } from './saveSystem';

export function getExplorationState(save: SaveData): ExplorationState {
  return save.exploration ?? createInitialExplorationState();
}

export function grantKeyItems(save: SaveData, keys: Record<string, number>): SaveData {
  const cur = getExplorationState(save);
  const nextKeys = { ...cur.keys };
  for (const [k, qty] of Object.entries(keys)) {
    nextKeys[k] = Math.max(0, (nextKeys[k] ?? 0) + qty);
  }
  return {
    ...save,
    exploration: {
      ...cur,
      keys: nextKeys,
    },
  };
}

export function grantArtifacts(save: SaveData, artifactIds: string[]): SaveData {
  const cur = getExplorationState(save);
  const next = new Set(cur.artifacts);
  for (const id of artifactIds) {
    if (id) next.add(id);
  }
  return {
    ...save,
    exploration: {
      ...cur,
      artifacts: Array.from(next),
    },
  };
}

export function recordSecretLocation(save: SaveData, mapId: MapId | string): SaveData {
  const cur = getExplorationState(save);
  if (cur.discoveredLocations.includes(mapId)) return save;
  return {
    ...save,
    exploration: {
      ...cur,
      discoveredLocations: [...cur.discoveredLocations, mapId],
    },
  };
}

export function markPuzzleSolved(save: SaveData, puzzleId: string): SaveData {
  const cur = getExplorationState(save);
  if (cur.solvedPuzzles.includes(puzzleId)) return save;
  return {
    ...save,
    exploration: {
      ...cur,
      solvedPuzzles: [...cur.solvedPuzzles, puzzleId],
    },
  };
}

export function grantHologramStyle(save: SaveData, styleId: HologramStyleId): SaveData {
  const comp = save.competitive ?? createInitialCompetitiveProfile();
  if (comp.unlockedHolograms.includes(styleId)) return save;
  return {
    ...save,
    competitive: {
      ...comp,
      unlockedHolograms: [...comp.unlockedHolograms, styleId],
      equippedHologram: styleId,
    },
  };
}

export function grantCompetitiveTitle(save: SaveData, title: string): SaveData {
  const comp = save.competitive ?? createInitialCompetitiveProfile();
  if (comp.titles.includes(title)) return save;
  return {
    ...save,
    competitive: {
      ...comp,
      titles: [...comp.titles, title],
      equippedTitle: title,
    },
  };
}

export function applyLegendaryDuelResult(
  save: SaveData,
  def: LegendaryDuelistDef,
  won: boolean
): { next: SaveData; summary: string } {
  if (!won) {
    return {
      next: {
        ...save,
        player: {
          ...save.player,
          losses: (save.player.losses ?? 0) + 1,
        },
      },
      summary: `${def.name} held firm! Refine your deck and challenge them again anytime.`,
    };
  }

  let cur = save;
  const exp = getExplorationState(cur);
  const firstClear = !exp.defeatedLegendaries.includes(def.id);
  const earnedDp = firstClear ? def.rewardDp : def.rematchBonusDp;
  const earnedRep = firstClear ? def.rewardRep : Math.max(10, Math.round(def.rewardRep * 0.25));

  const nextCards = { ...cur.cardCollection };
  if (firstClear) {
    for (const [code, qty] of Object.entries(def.rewardCards)) {
      nextCards[code] = (nextCards[code] ?? 0) + qty;
    }
  }
  const nextClothing = new Set(cur.ownedClothing ?? []);
  if (firstClear && def.rewardClothing) {
    for (const c of def.rewardClothing) nextClothing.add(c);
  }

  cur = {
    ...cur,
    player: {
      ...cur.player,
      dp: cur.player.dp + earnedDp,
      reputation: cur.player.reputation + earnedRep,
      wins: cur.player.wins + 1,
    },
    cardCollection: nextCards,
    ownedClothing: Array.from(nextClothing),
    exploration: {
      ...exp,
      defeatedLegendaries: firstClear
        ? [...exp.defeatedLegendaries, def.id]
        : exp.defeatedLegendaries,
      legendaryWins: {
        ...exp.legendaryWins,
        [def.id]: (exp.legendaryWins[def.id] ?? 0) + 1,
      },
    },
  };

  if (firstClear && def.rewardArtifactId) {
    cur = grantArtifacts(cur, [def.rewardArtifactId]);
  }
  if (firstClear && def.rewardHologramId) {
    cur = grantHologramStyle(cur, def.rewardHologramId);
  }
  if (firstClear && def.rewardTitle) {
    cur = grantCompetitiveTitle(cur, def.rewardTitle);
  }

  const summary = firstClear
    ? `Defeated Legendary Duelist ${def.name}! +${earnedDp} DP · +${earnedRep} Rep · Unlocked ${def.rewardTitle}!`
    : `Rematch Victory vs ${def.name}! +${earnedDp} DP · +${earnedRep} Rep`;

  return { next: cur, summary };
}

export function computeExplorationSummary(save: SaveData) {
  const exp = getExplorationState(save);
  return {
    secretsDiscovered: exp.discoveredLocations.length,
    totalSecrets: SECRET_LOCATIONS.length,
    artifactsFound: exp.artifacts.length,
    totalArtifacts: COLLECTIBLE_ARTIFACTS.length,
    legendariesCleared: exp.defeatedLegendaries.length,
    totalLegendaries: LEGENDARY_DUELISTS.length,
    puzzlesSolved: exp.solvedPuzzles.length,
  };
}
