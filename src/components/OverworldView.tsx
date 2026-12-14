import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bike,
  CloudRain,
  Layers,
  Menu,
  Navigation,
  Palette,
  Save,
  Skull,
  Sun,
  Swords,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  DialogueChoice,
  DialogueNode,
  Direction,
  GameSettings,
  GameMap,
  MapId,
  MapStructure,
  MapWarp,
  NpcDefinition,
  ParallaxThemeId,
  SaveData,
  TimeOfDay,
  UndergroundTab,
  WeatherId,
} from '../types/game';
import { getMap } from '../data/maps';
import { getBuildingLocationMeta, getElevatorBuilding } from '../data/buildingRegistry';
import { getNpcsForMap, getStructureDialogue, NPCS, WORLD_INTERACTABLES } from '../data/npcs';
import { type DeckDefinition, getDeckForNpc } from '../data/tcgCards';
import { getActiveDeck, recordStoryCampaignClear } from '../systems/modeStorage';
import { buildConfigFromTheme, type BoardConfig, type BoardThemeId } from '../data/duelBoards';
import { getNpcBoardConfig, getValidatedActiveBoard } from '../systems/boardStorage';
import { DuelArena, type ShadowDuelPresentation } from './DuelArena';
import { COSMETIC_UNLOCKS, isCosmeticUnlocked } from '../data/appearance';
import {
  getBuildingCanvas,
  getPropCanvas,
  getTileCanvas,
  getTileSurface,
  isTileSolid,
  TILE_SIZE,
} from '../engine/tilesetRenderer';
import { getOverworldSprite } from '../engine/characterRenderer';
import { applyDialogueEffect, evaluateCondition, type DialogueAction } from '../systems/dialogueSystem';
import {
  advanceClockMinutes,
  formatGameClock,
  formatSeasonDate,
  formatTimePhaseLabel,
  formatWeatherLabel,
  getScheduledSlot,
  isRainyWeather,
  minuteToTimeOfDay,
  timeOfDayToMinute,
} from '../systems/academicSystem';
import { advanceStoryOnBossVictory, OPTIONAL_TOURNAMENTS } from '../data/storyCampaign';
import {
  ALL_MAIN_MISSIONS,
  EPISODE_BY_ID,
  MISSION_BY_ID,
  POSTGAME_BY_ID,
} from '../data/campaign';
import {
  completePostGameContract,
  getCurrentMission,
  getSagaById,
  resetStoryForNewGamePlus,
  resolveStoryDuelVictory,
  startCharacterEpisode,
  startMissionReplay,
} from '../systems/storyMissionSystem';
import {
  getMissionDialogueById,
  resolveNpcDialogueWithCampaign,
} from '../systems/campaignRuntime';
import { AUTO_SLOT, formatSpeedrunClock, saveToSlot } from '../systems/saveSystem';
import { DialogueBox } from './DialogueBox';
import { PdaMenu, type PdaTab } from './PdaMenu';
import { SaveLoadModal } from './SaveLoadModal';
import { DuelShowcaseModal } from './DuelShowcaseModal';
import { ClothingShopModal } from './ClothingShopModal';
import { DormBedModal } from './DormBedModal';
import { FastTravelModal } from './FastTravelModal';
import { CardShopModal } from './CardShopModal';
import { AcademyModal, type AcademyModalRequest } from './AcademyModal';
import { getActiveSchoolEvent } from '../data/academyData';
import { bumpDailyMetric } from '../systems/questSystem';
import { DORM_LAMPS, DORM_POSTERS, DORM_THEMES, getDormState } from '../systems/dormSystem';
import { CampaignEndingModal } from './CampaignEndingModal';
import { CreditsModal } from './CreditsModal';
import { UndergroundModal, type UndergroundDuelLaunchRequest } from './UndergroundModal';
import {
  BOUNTY_CONTRACTS,
  UNDERGROUND_OPPONENTS,
} from '../data/undergroundData';
import {
  applyBountyStageResult,
  applyShadowDuelResult,
  applyUndergroundOpponentResult,
  applyUndergroundTournamentVictory,
  getBountyTargetsForMap,
  getUndergroundState,
  recordArenaVisit,
} from '../systems/undergroundSystem';
import { audio } from '../audio/sfx';
import { getDuelTrackForContext, getOverworldTrackForLocation } from '../audio/soundtrack';
import { loadAudioPreferences, saveAudioPreferences } from '../systems/audioPreferences';
import { getLegendaryDuelist } from '../data/explorationData';
import { applyLegendaryDuelResult } from '../systems/explorationSystem';
import { ARENA_VENUES } from '../data/tournamentData';
import {
  applyTournamentMatchOutcome,
  buildMatchLaunchConfig,
} from '../systems/tournamentSystem';
import {
  TournamentModal,
  type CircuitMatchLaunchRequest,
} from './TournamentModal';
import { SpectatorModal } from './SpectatorModal';
import {
  RANK_LADDER_RIVALS,
  adjustSchoolReputation,
  canPlayerChallengeNpc,
  getCampusEventSchedule,
  getCurfewPatrolDefsForMap,
  isCurfewActive,
  isCurfewExempt,
  isPlayerPersonalSuite,
  maybeGenerateNpcRankChallenge,
  resolveCurfewEncounter,
  resolveSchoolRankChallengeResult,
  type CurfewPatrolConfig,
  type CurfewResolutionChoice,
} from '../systems/livingAcademySystem';

interface OverworldViewProps {
  save: SaveData;
  onSaveChange: (next: SaveData) => void;
  onOpenMirror: () => void;
  onOpenDeckBuilder?: () => void;
  onOpenBoardEditor?: () => void;
  playerBoardConfig?: BoardConfig;
  onReturnToTitle: () => void;
}

interface RuntimeNpc {
  def: NpcDefinition;
  x: number;
  y: number;
  px: number;
  py: number;
  facing: Direction;
  moving: boolean;
  moveT: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  homeX: number;
  homeY: number;
  wanderStepsLeft: number;
  wanderDir: Direction;
  patrolIdx: number;
  patrolStepCount: number;
  waitMs: number;
  walkFrame: number;
  stepPhase: number;
  isStoryAnchored?: boolean;
}

const STATIONARY_NPC_IDS = new Set<string>([
  'officer',
  'crowler',
  'sheppard',
  'banner',
  'fontaine',
  'sartyr',
  'dorothy',
  'celeste',
  'cafeteria_chef',
  'infirmary_intern',
  'lobby_receptionist',
  'librarian_aria',
  'arena_attendant',
  'domino_burger_clerk',
  'domino_mart_clerk',
  'domino_ramen_master',
  'domino_proctor',
  'train_conductor',
  'train_applicant',
  'train_jaden',
  'yugi_passenger',
  'ug_fixer_harbor',
  'black_market_broker',
  'bounty_handler',
  'ringmaster_kuro_npc',
  'shadow_arbiter',
  'tournament_director',
  'spectator_announcer',
  'camula',
  'nightshroud',
  'kagemaru',
  'cael_voss',
  'cael_voss_final',
  'cael_voss_unbound',
  'kieran_operative',
  'sable_operative',
  'sanctuary_steward',
  'legend_mist_siren',
  'legend_priest_seto',
  'legend_dr_kronos',
  'legend_pharaoh_echo',
  'legend_apex_champion',
  'sadie',
  'tom',
  'kaibacorp_clerk',
  'harbor_captain',
  'harbor_crew_boss',
  'slifer_warden',
  'ra_prefect',
  'obelisk_butler',
]);

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface TrafficCar {
  x: number;
  y: number;
  dir: 'left' | 'right';
  speed: number;
  color: string;
  trim: string;
  kind: 'sedan' | 'taxi' | 'coupe';
}

const TRYHARD_STAPLE_IDS = new Set([
  '44095762', // Mirror Force
  '53129443', // Dark Hole
  '12580477', // Raigeki
  '83764718', // Monster Reborn
  '55144522', // Pot of Greed
  '53582587', // Torrential Tribute
  '08429064', // Call of the Haunted
  '24094653', // Polymerization
  '79571449', // Graceful Charity
  '33508719', // Morphing Jar
  '14087893', // Book of Moon
  '05318639', // Mystical Space Typhoon
]);

function isTryhardLockBurnDeck(cards: string[]): boolean {
  let stapleCount = 0;
  for (const id of cards) {
    if (TRYHARD_STAPLE_IDS.has(id)) stapleCount++;
  }
  return stapleCount >= 7;
}

const DIR_VEC: Record<Direction, [number, number]> = {
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

const OPPOSITE_DIR: Record<Direction, Direction> = {
  down: 'up',
  up: 'down',
  left: 'right',
  right: 'left',
};

const TIME_OVERLAY: Record<TimeOfDay, string | null> = {
  early_morning: 'rgba(255, 224, 195, 0.12)',
  morning: 'rgba(255, 250, 232, 0.04)',
  midday: null,
  afternoon: 'rgba(255, 215, 130, 0.08)',
  sunset: 'rgba(217, 92, 42, 0.25)',
  evening: 'rgba(28, 36, 84, 0.34)',
  night: 'rgba(8, 18, 48, 0.48)',
};

function getTrackForLocation(mapId: MapId, isInterior: boolean, time: TimeOfDay) {
  return getOverworldTrackForLocation(mapId, isInterior, time);
}

function findSafeArrivalTile(mapId: MapId): { x: number; y: number; facing: Direction } {
  const map = getMap(mapId);
  const blocked = (tx: number, ty: number) => {
    if (tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return true;
    if (isTileSolid(map.tiles[ty][tx])) return true;
    for (const s of map.structures) {
      for (const r of s.solidRects) {
        if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return true;
      }
    }
    for (const pr of map.props) {
      if (pr.solid && pr.x === tx && pr.y === ty) return true;
    }
    if (map.warps.some((w) => w.triggerOnStep && w.x === tx && w.y === ty)) return true;
    return false;
  };

  if (mapId === 'academy_harbor' && !blocked(15, 15)) {
    return { x: 15, y: 15, facing: 'up' };
  }
  const firstWarp = map.warps[0];
  if (firstWarp) {
    const candidates: Array<[number, number, Direction]> = [
      [firstWarp.x, firstWarp.y - 1, 'up'],
      [firstWarp.x, firstWarp.y + 1, 'down'],
      [firstWarp.x + 1, firstWarp.y, 'right'],
      [firstWarp.x - 1, firstWarp.y, 'left'],
    ];
    for (const [cx, cy, f] of candidates) {
      if (!blocked(cx, cy)) return { x: cx, y: cy, facing: f };
    }
  }
  const cx = Math.floor(map.width / 2);
  const cy = Math.floor(map.height / 2);
  for (let rad = 0; rad < Math.max(map.width, map.height); rad++) {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (!blocked(cx + dx, cy + dy)) {
          return { x: cx + dx, y: cy + dy, facing: 'down' };
        }
      }
    }
  }
  return { x: Math.max(1, cx), y: Math.max(1, cy), facing: 'down' };
}

function sanitizePositionOnMap(
  mapId: MapId,
  x: number,
  y: number,
  facing: Direction
): { x: number; y: number; facing: Direction } {
  const map = getMap(mapId);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) {
    return findSafeArrivalTile(mapId);
  }
  if (isTileSolid(map.tiles[y][x])) {
    return findSafeArrivalTile(mapId);
  }
  for (const s of map.structures) {
    for (const r of s.solidRects) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        return findSafeArrivalTile(mapId);
      }
    }
  }
  for (const pr of map.props) {
    if (pr.solid && pr.x === x && pr.y === y) {
      return findSafeArrivalTile(mapId);
    }
  }
  return { x, y, facing };
}

function findFacingStructure(
  map: GameMap,
  ftx: number,
  fty: number
): MapStructure | undefined {
  for (const s of map.structures) {
    for (const r of s.solidRects) {
      if (ftx >= r.x && ftx < r.x + r.w && fty >= r.y && fty < r.y + r.h) {
        return s;
      }
    }
    if (ftx >= s.x && ftx < s.x + s.w && fty >= s.y && fty < s.y + s.h) {
      return s;
    }
  }
  return undefined;
}

function isGrassLike(t: string): boolean {
  return (
    t === 'grass' ||
    t === 'grass_flower' ||
    t === 'grass_clover' ||
    t === 'grass_tall' ||
    t === 'grass_moss' ||
    t === 'grass_autumn' ||
    t === 'cliff_top'
  );
}

function checkWarpCondition(
  warp: MapWarp,
  curSave: SaveData
): { allowed: boolean; reason?: string; consumeKey?: string } {
  const cond = warp.condition;
  if (!cond) return { allowed: true };

  if (cond.minChapter !== undefined && (curSave.story?.chapter ?? curSave.storyChapter) < cond.minChapter) {
    return {
      allowed: false,
      reason: cond.lockedMessage ?? `Sealed until Story Chapter ${cond.minChapter}.`,
    };
  }
  if (cond.requiredFlag && !curSave.flags[cond.requiredFlag]) {
    return {
      allowed: false,
      reason: cond.lockedMessage ?? 'A sealed mechanism blocks this passage.',
    };
  }
  if (cond.requiredKey) {
    const count = curSave.exploration?.keys?.[cond.requiredKey] ?? 0;
    if (count <= 0) {
      return {
        allowed: false,
        reason: cond.lockedMessage ?? `Locked! Requires ${cond.requiredKey.replace(/_/g, ' ')}.`,
      };
    }
  }
  const curWeather: WeatherId = curSave.academic?.weather ?? curSave.settings.weather ?? 'breeze';
  if (cond.allowedWeather && cond.allowedWeather.length > 0 && !cond.allowedWeather.includes(curWeather)) {
    const compassCount = curSave.exploration?.keys?.spirit_compass ?? 0;
    if (compassCount <= 0) {
      return {
        allowed: false,
        reason:
          cond.lockedMessage ??
          `Blocked by current weather (${formatWeatherLabel(curWeather)}).`,
      };
    }
  }
  if (cond.allowedTimes && cond.allowedTimes.length > 0 && !cond.allowedTimes.includes(curSave.settings.timeOfDay)) {
    const sealCount = curSave.exploration?.keys?.millennium_seal ?? 0;
    const compassBypass =
      warp.targetMap === 'misty_spirit_isle' && (curSave.exploration?.keys?.spirit_compass ?? 0) > 0;
    if (sealCount <= 0 && !compassBypass) {
      return {
        allowed: false,
        reason:
          cond.lockedMessage ??
          `Sealed at this hour. Return during ${cond.allowedTimes.map(formatTimePhaseLabel).join(' / ')}.`,
      };
    }
  }

  return {
    allowed: true,
    consumeKey: cond.consumeKey ? cond.requiredKey : undefined,
  };
}

/**
 * Layer 0: Prodigy-style atmospheric 2D parallax backdrop behind world edges & open skies.
 */
function drawParallaxBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  map: GameMap,
  camX: number,
  camY: number,
  tod: TimeOfDay,
  now: number
): void {
  const theme: ParallaxThemeId =
    map.parallaxTheme ??
    (map.id === 'moving_train_car' || map.id === 'moving_train_lounge'
      ? 'train_countryside'
      : map.id === 'meridian_hq_f1' || map.id === 'meridian_hq_core'
        ? 'meridian_fortress'
        : map.id === 'academy_harbor'
          ? 'harbor_sea'
          : map.id === 'forest_lake'
            ? 'forest_canopy'
            : map.id === 'volcano_ridge'
              ? 'volcanic_peak'
              : map.id === 'spirit_cavern'
                ? 'cavern_depths'
                : map.id === 'shadow_sanctum' || map.id.startsWith('underground_')
                  ? 'shadow_void'
                  : map.isInterior
                    ? 'interior_warm'
                    : 'island_sky');

  const isNight = tod === 'night' || tod === 'evening';
  const isSunset = tod === 'sunset';

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (theme === 'train_countryside') {
    if (isNight) {
      grad.addColorStop(0, '#070f24');
      grad.addColorStop(0.55, '#13254b');
      grad.addColorStop(1, '#1e3a5f');
    } else if (isSunset) {
      grad.addColorStop(0, '#4c1d4b');
      grad.addColorStop(0.5, '#c2592c');
      grad.addColorStop(1, '#f59e0b');
    } else {
      grad.addColorStop(0, '#145388');
      grad.addColorStop(0.55, '#2579b8');
      grad.addColorStop(1, '#58b4e3');
    }
  } else if (theme === 'meridian_fortress') {
    grad.addColorStop(0, '#050814');
    grad.addColorStop(0.5, '#0b132b');
    grad.addColorStop(1, '#1c1236');
  } else if (theme === 'cavern_depths' || theme === 'shadow_void') {
    grad.addColorStop(0, '#070512');
    grad.addColorStop(0.55, '#130b24');
    grad.addColorStop(1, '#1e1038');
  } else if (theme === 'cyber_lab') {
    grad.addColorStop(0, '#050b18');
    grad.addColorStop(0.5, '#0b1830');
    grad.addColorStop(1, '#102447');
  } else if (theme === 'volcanic_peak') {
    grad.addColorStop(0, isNight ? '#16090a' : '#3b1512');
    grad.addColorStop(0.6, '#6e2318');
    grad.addColorStop(1, '#29100e');
  } else if (theme === 'stadium_lights') {
    grad.addColorStop(0, '#071126');
    grad.addColorStop(0.5, '#102552');
    grad.addColorStop(1, '#173775');
  } else if (theme === 'interior_warm') {
    grad.addColorStop(0, '#070c1a');
    grad.addColorStop(1, '#101a30');
  } else if (isNight) {
    grad.addColorStop(0, '#050b1d');
    grad.addColorStop(0.55, '#0e1d42');
    grad.addColorStop(1, '#133159');
  } else if (isSunset) {
    grad.addColorStop(0, '#4c1d4b');
    grad.addColorStop(0.45, '#b4532a');
    grad.addColorStop(1, '#f59e0b');
  } else {
    grad.addColorStop(0, '#134e7a');
    grad.addColorStop(0.55, '#1c6ea3');
    grad.addColorStop(1, '#2689ba');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const pxOff = -(camX * 0.14) % 320;
  const pyOff = -(camY * 0.08);

  if (theme === 'island_sky' || theme === 'harbor_sea' || theme === 'ancient_ruins' || theme === 'forest_canopy') {
    if (isNight) {
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197 + pxOff * 0.5) % (width + 60) + width + 60) % (width + 60) - 30;
        const sy = (i * 83) % Math.max(120, Math.floor(height * 0.68));
        const a = 0.25 + 0.6 * Math.abs(Math.sin(now / 700 + i));
        ctx.fillStyle = `rgba(248, 250, 252, ${a.toFixed(2)})`;
        ctx.fillRect(Math.floor(sx), Math.floor(sy), i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
      }
    } else {
      // Multi-tone billowing Prodigy-style pixel clouds
      for (let i = 0; i < 6; i++) {
        const cx = Math.floor(((i * 260 + now * 0.012 + pxOff) % (width + 240)) - 120);
        const cy = Math.floor(24 + (i % 3) * 34 + pyOff * 0.22);
        ctx.fillStyle = isSunset ? 'rgba(254, 215, 170, 0.2)' : 'rgba(224, 242, 254, 0.2)';
        ctx.fillRect(cx, cy, 94, 12);
        ctx.fillRect(cx + 16, cy - 8, 56, 8);
        ctx.fillStyle = isSunset ? 'rgba(251, 146, 60, 0.12)' : 'rgba(186, 230, 253, 0.14)';
        ctx.fillRect(cx + 6, cy + 10, 82, 4);
      }
    }

    // Far mist mountain plane + closer island ridge silhouettes
    ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.48)' : 'rgba(17, 56, 86, 0.26)';
    for (let i = -1; i < Math.ceil(width / 240) + 2; i++) {
      const mx = Math.floor(i * 240 + pxOff * 0.45);
      const mh = 66 + ((i * 41) & 31);
      ctx.beginPath();
      ctx.moveTo(mx, height);
      ctx.lineTo(mx + 90, height - mh);
      ctx.lineTo(mx + 150, height - mh + 18);
      ctx.lineTo(mx + 240, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = isNight ? 'rgba(10, 18, 36, 0.62)' : 'rgba(15, 48, 74, 0.36)';
    for (let i = -1; i < Math.ceil(width / 210) + 2; i++) {
      const mx = Math.floor(i * 210 + pxOff * 0.72);
      const mh = 42 + ((i * 37) & 31);
      ctx.beginPath();
      ctx.moveTo(mx, height);
      ctx.lineTo(mx + 105, height - mh);
      ctx.lineTo(mx + 210, height);
      ctx.closePath();
      ctx.fill();
    }
    // Distant landmark silhouette: Millennium obelisk in ancient_ruins, GX volcano caldera on island_sky, or horizon glint on harbor_sea
    if (theme === 'ancient_ruins') {
      const ox = Math.floor(width * 0.72 + pxOff * 0.35);
      ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
      ctx.beginPath();
      ctx.moveTo(ox, height - 24);
      ctx.lineTo(ox + 26, height - 96);
      ctx.lineTo(ox + 52, height - 24);
      ctx.closePath();
      ctx.fill();
    } else {
      if (theme === 'island_sky' || theme === 'harbor_sea') {
        // Iconic GX Duel Academy smoking volcano cone behind the northern campus ridge
        const vx = Math.floor(width * 0.62 + pxOff * 0.28);
        const vBaseY = height - 18;
        const vPeakY = Math.max(28, height - 118);
        ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.56)' : 'rgba(22, 48, 72, 0.34)';
        ctx.beginPath();
        ctx.moveTo(vx - 88, vBaseY);
        ctx.lineTo(vx - 18, vPeakY);
        ctx.lineTo(vx + 18, vPeakY);
        ctx.lineTo(vx + 88, vBaseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = isSunset ? 'rgba(251, 146, 60, 0.26)' : 'rgba(234, 88, 12, 0.14)';
        ctx.fillRect(vx - 12, vPeakY - 2, 24, 3);
        const puffT = (now / 1000) % 6;
        for (let sp = 0; sp < 3; sp++) {
          const rise = ((puffT + sp * 2) % 6) * 7;
          const drift = Math.sin(now / 1100 + sp) * 8;
          ctx.fillStyle = isNight ? 'rgba(148, 163, 184, 0.14)' : 'rgba(241, 245, 249, 0.2)';
          ctx.fillRect(Math.floor(vx - 10 + sp * 4 + drift), Math.floor(vPeakY - 10 - rise), 20 + sp * 4, 6);
        }
      }
      if (theme === 'harbor_sea') {
        const hy = Math.floor(height * 0.72);
        ctx.fillStyle = isNight ? 'rgba(56, 189, 248, 0.12)' : 'rgba(224, 242, 254, 0.18)';
        for (let x = 0; x < width; x += 48) {
          const wOff = Math.floor((now * 0.02 + x) % 24);
          ctx.fillRect(x + wOff, hy + ((x / 48) % 2) * 8, 18, 2);
        }
      }
    }
  } else if (theme === 'volcanic_peak') {
    ctx.fillStyle = 'rgba(41, 15, 12, 0.58)';
    for (let i = -1; i < Math.ceil(width / 200) + 2; i++) {
      const mx = Math.floor(i * 200 + pxOff * 0.65);
      const mh = 54 + ((i * 29) & 31);
      ctx.beginPath();
      ctx.moveTo(mx, height);
      ctx.lineTo(mx + 78, height - mh);
      ctx.lineTo(mx + 122, height - mh + 6);
      ctx.lineTo(mx + 200, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(234, 88, 12, 0.18)';
    ctx.fillRect(0, height - 48, width, 48);
  } else if (theme === 'cavern_depths' || theme === 'shadow_void') {
    ctx.fillStyle = 'rgba(88, 28, 135, 0.24)';
    for (let i = -1; i < Math.ceil(width / 90) + 2; i++) {
      const sx = Math.floor(i * 90 + pxOff * 0.6);
      const sh = 26 + ((i * 29) & 31);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 45, sh);
      ctx.lineTo(sx + 90, 0);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 24; i++) {
      const rx = ((i * 151 + pxOff) % width + width) % width;
      const ry = (i * 97 + Math.sin(now / 900 + i) * 10) % height;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.36)' : 'rgba(56, 189, 248, 0.32)';
      ctx.fillRect(Math.floor(rx), Math.floor(ry), 3, 3);
    }
  } else if (theme === 'cyber_lab') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    const step = 40;
    const gx0 = Math.floor(pxOff % step);
    for (let x = gx0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (theme === 'train_countryside') {
    // High-speed moving train vista: drifting clouds, coastal ridge, and fast-scrolling utility poles/trees
    const tSec = now / 1000;
    for (let i = 0; i < 6; i++) {
      const cx = Math.floor(((i * 250 - tSec * 28) % (width + 220) + width + 220) % (width + 220) - 110);
      const cy = 22 + (i % 3) * 30;
      ctx.fillStyle = isSunset ? 'rgba(254, 215, 170, 0.24)' : 'rgba(224, 242, 254, 0.24)';
      ctx.fillRect(cx, cy, 88, 10);
      ctx.fillRect(cx + 14, cy - 7, 52, 7);
    }
    ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.56)' : 'rgba(20, 62, 76, 0.34)';
    const ridgeSpan = 260;
    const ridgeShift = (tSec * 42) % ridgeSpan;
    for (let i = -1; i < Math.ceil(width / ridgeSpan) + 2; i++) {
      const rx = Math.floor(i * ridgeSpan - ridgeShift);
      const rh = 64 + ((i * 29) & 31);
      ctx.beginPath();
      ctx.moveTo(rx, height);
      ctx.lineTo(rx + 115, height - rh);
      ctx.lineTo(rx + ridgeSpan, height);
      ctx.closePath();
      ctx.fill();
    }
    // Coastal sea gleam & rail embankment strip
    ctx.fillStyle = isNight ? 'rgba(14, 116, 144, 0.24)' : 'rgba(56, 189, 248, 0.26)';
    ctx.fillRect(0, Math.floor(height * 0.68), width, Math.floor(height * 0.14));
    ctx.fillStyle = isNight ? 'rgba(20, 40, 28, 0.72)' : 'rgba(34, 84, 52, 0.45)';
    ctx.fillRect(0, Math.floor(height * 0.8), width, Math.ceil(height * 0.2));
    // Speed-scrolling pine silhouettes & catenary utility poles
    const poleSpan = 220;
    const poleShift = (tSec * 360) % poleSpan;
    for (let i = -1; i < Math.ceil(width / poleSpan) + 2; i++) {
      const px = Math.floor(i * poleSpan - poleShift);
      ctx.fillStyle = isNight ? 'rgba(30, 41, 59, 0.72)' : 'rgba(15, 23, 42, 0.42)';
      ctx.fillRect(px, Math.floor(height * 0.18), 5, Math.ceil(height * 0.82));
      ctx.fillRect(px - 10, Math.floor(height * 0.22), 25, 3);
      // Pine rush
      ctx.fillStyle = isNight ? 'rgba(14, 34, 24, 0.7)' : 'rgba(22, 68, 42, 0.5)';
      ctx.fillRect(px + 96, Math.floor(height * 0.72), 28, 36);
      ctx.fillRect(px + 102, Math.floor(height * 0.66), 16, 12);
    }
  } else if (theme === 'meridian_fortress') {
    // Deep citadel steel columns + pulsing telemetry nodes
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    const step = 48;
    const gx0 = Math.floor(pxOff % step);
    for (let x = gx0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let i = -1; i < Math.ceil(width / 180) + 2; i++) {
      const tx = Math.floor(i * 180 + pxOff * 0.45);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(tx + 24, 0, 56, height);
      ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
      ctx.fillRect(tx + 50, 0, 3, height);
    }
    for (let i = 0; i < 18; i++) {
      const nx = ((i * 139 + pxOff * 0.7) % width + width) % width;
      const ny = (i * 79 + Math.sin(now / 700 + i) * 14) % height;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(248, 113, 113, 0.45)' : 'rgba(56, 189, 248, 0.45)';
      ctx.fillRect(Math.floor(nx), Math.floor(ny), 3, 3);
    }
  } else if (theme === 'stadium_lights') {
    // Distant stadium bowl silhouette along bottom edge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(0, height - 48, width, 48);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(0, height - 50, width, 2);
    for (let i = 0; i < 4; i++) {
      const sx = ((i + 0.5) / 4) * width;
      const sweep = Math.sin(now / 1200 + i * 1.3) * 75;
      const beam = ctx.createLinearGradient(sx, 0, sx + sweep, height * 0.84);
      beam.addColorStop(0, 'rgba(125, 211, 252, 0.2)');
      beam.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(sx - 18, 0);
      ctx.lineTo(sx + 18, 0);
      ctx.lineTo(sx + sweep + 95, height * 0.84);
      ctx.lineTo(sx + sweep - 95, height * 0.84);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/**
 * Pokémon Unbound-style automatic edge curbs, turf overhangs, and elevation shadows
 * so every path, cliff, pier, and interior wall sits convincingly inside the world.
 */
function drawAutoTileBorders(
  ctx: CanvasRenderingContext2D,
  tiles: string[][],
  mapW: number,
  mapH: number,
  x: number,
  y: number,
  ts: number,
  scale: number
): void {
  const t = tiles[y][x];
  const at = (cx: number, cy: number) =>
    cx >= 0 && cy >= 0 && cx < mapW && cy < mapH ? tiles[cy][cx] : t;
  const n = at(x, y - 1);
  const s = at(x, y + 1);
  const w = at(x - 1, y);
  const e = at(x + 1, y);
  const nw = at(x - 1, y - 1);
  const ne = at(x + 1, y - 1);
  const sw = at(x - 1, y + 1);
  const se = at(x + 1, y + 1);
  const pxX = x * ts;
  const pxY = y * ts;
  const curb = Math.max(2, scale * 2);
  const rim = Math.max(1, scale);
  const corner = Math.max(3, scale * 3);

  // 1. Beveled stone curb border + curved corner bevels around cobblestone, marble, sandstone, obsidian & city plazas
  if (
    t === 'path_cobble' ||
    t === 'plaza_marble' ||
    t === 'path_sandstone' ||
    t === 'path_obsidian' ||
    t === 'plaza_paver'
  ) {
    const isSoft = (nb: string) =>
      isGrassLike(nb) ||
      nb === 'sand' ||
      nb === 'sand_shell' ||
      nb === 'path_dirt' ||
      nb === 'cliff_path_step' ||
      nb === 'ash_ground';
    const baseDark =
      t === 'plaza_marble'
        ? '#7b879c'
        : t === 'path_sandstone'
          ? '#8c5e32'
          : t === 'path_obsidian'
            ? '#161224'
            : t === 'plaza_paver'
              ? '#5b6778'
              : '#5c697a';
    const baseHi =
      t === 'plaza_marble'
        ? '#f8fafc'
        : t === 'path_sandstone'
          ? '#f5e4bc'
          : t === 'path_obsidian'
            ? '#64748b'
            : t === 'plaza_paver'
              ? '#e2e8f0'
              : '#eef3f9';
    const baseMid =
      t === 'plaza_marble'
        ? '#cbd5e1'
        : t === 'path_sandstone'
          ? '#d4aa6d'
          : t === 'path_obsidian'
            ? '#332b4d'
            : t === 'plaza_paver'
              ? '#94a3b8'
              : '#9aa6b8';
    if (isSoft(n)) {
      ctx.fillStyle = baseDark;
      ctx.fillRect(pxX, pxY, ts, rim);
      ctx.fillStyle = baseHi;
      ctx.fillRect(pxX, pxY + rim, ts, curb);
      ctx.fillStyle = baseMid;
      ctx.fillRect(pxX, pxY + rim + curb, ts, rim);
    }
    if (isSoft(s)) {
      ctx.fillStyle = baseMid;
      ctx.fillRect(pxX, pxY + ts - curb - rim, ts, curb);
      ctx.fillStyle = baseDark;
      ctx.fillRect(pxX, pxY + ts - rim, ts, rim);
    }
    if (isSoft(w)) {
      ctx.fillStyle = baseDark;
      ctx.fillRect(pxX, pxY, rim, ts);
      ctx.fillStyle = baseHi;
      ctx.fillRect(pxX + rim, pxY, curb, ts);
      ctx.fillStyle = baseMid;
      ctx.fillRect(pxX + rim + curb, pxY, rim, ts);
    }
    if (isSoft(e)) {
      ctx.fillStyle = baseMid;
      ctx.fillRect(pxX + ts - curb - rim, pxY, curb, ts);
      ctx.fillStyle = baseDark;
      ctx.fillRect(pxX + ts - rim, pxY, rim, ts);
    }
    // Outer chamfered grass/sand rounding on convex stone corners
    if (isSoft(n) && isSoft(w)) {
      ctx.fillStyle = t === 'path_obsidian' ? '#334155' : '#46a168';
      ctx.fillRect(pxX, pxY, corner, corner);
      ctx.fillStyle = baseHi;
      ctx.fillRect(pxX + corner, pxY + rim, rim, rim);
    }
    if (isSoft(n) && isSoft(e)) {
      ctx.fillStyle = t === 'path_obsidian' ? '#334155' : '#46a168';
      ctx.fillRect(pxX + ts - corner, pxY, corner, corner);
    }
    if (isSoft(s) && isSoft(w)) {
      ctx.fillStyle = t === 'path_obsidian' ? '#1e293b' : '#347d4e';
      ctx.fillRect(pxX, pxY + ts - corner, corner, corner);
    }
    if (isSoft(s) && isSoft(e)) {
      ctx.fillStyle = t === 'path_obsidian' ? '#1e293b' : '#347d4e';
      ctx.fillRect(pxX + ts - corner, pxY + ts - corner, corner, corner);
    }
    // Inner diagonal bevel where two orthogonal edges are stone but diagonal corner is soft
    if (!isSoft(n) && !isSoft(w) && isSoft(nw)) {
      ctx.fillStyle = baseMid;
      ctx.fillRect(pxX, pxY, curb, curb);
    }
    if (!isSoft(n) && !isSoft(e) && isSoft(ne)) {
      ctx.fillStyle = baseMid;
      ctx.fillRect(pxX + ts - curb, pxY, curb, curb);
    }
  }

  // 2. Soft grass/moss lip overhang + organic corner rounding onto sand, dirt, cliff steps & ash paths
  if (
    t === 'sand' ||
    t === 'sand_shell' ||
    t === 'path_dirt' ||
    t === 'cliff_path_step' ||
    t === 'ash_ground'
  ) {
    const lipDark = t === 'ash_ground' ? '#475569' : '#347d4e';
    const lipLight = t === 'ash_ground' ? '#64748b' : '#46a168';
    if (isGrassLike(n)) {
      ctx.fillStyle = lipDark;
      ctx.fillRect(pxX, pxY, ts, rim * 2);
      ctx.fillStyle = 'rgba(20, 38, 22, 0.22)';
      ctx.fillRect(pxX, pxY + rim * 2, ts, rim * 2);
    }
    if (isGrassLike(s)) {
      ctx.fillStyle = lipLight;
      ctx.fillRect(pxX, pxY + ts - rim, ts, rim);
    }
    if (isGrassLike(w)) {
      ctx.fillStyle = lipLight;
      ctx.fillRect(pxX, pxY, rim, ts);
    }
    if (isGrassLike(e)) {
      ctx.fillStyle = lipDark;
      ctx.fillRect(pxX + ts - rim, pxY, rim, ts);
    }
    if (isGrassLike(n) && isGrassLike(w)) {
      ctx.fillStyle = lipDark;
      ctx.fillRect(pxX, pxY, corner, corner);
    }
    if (isGrassLike(n) && isGrassLike(e)) {
      ctx.fillStyle = lipDark;
      ctx.fillRect(pxX + ts - corner, pxY, corner, corner);
    }
    if (isGrassLike(s) && isGrassLike(w)) {
      ctx.fillStyle = lipLight;
      ctx.fillRect(pxX, pxY + ts - corner, corner, corner);
    }
    if (isGrassLike(s) && isGrassLike(e)) {
      ctx.fillStyle = lipLight;
      ctx.fillRect(pxX + ts - corner, pxY + ts - corner, corner, corner);
    }
  }

  // 3. Elevation cast shadow beneath cliffs, ledges, waterfalls, hedges & all interior walls/partitions
  if (n === 'cliff_wall' || n === 'cliff_ledge' || n === 'hedge') {
    ctx.fillStyle = 'rgba(12, 20, 18, 0.28)';
    ctx.fillRect(pxX, pxY, ts, scale * 4);
    ctx.fillStyle = 'rgba(12, 20, 18, 0.12)';
    ctx.fillRect(pxX, pxY + scale * 4, ts, scale * 3);
  }
  if (n === 'waterfall_cliff' && (t.startsWith('water_') || t === 'river_water')) {
    ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
    ctx.fillRect(pxX, pxY, ts, scale * 4);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.fillRect(pxX + scale * 2, pxY + scale * 4, ts - scale * 4, scale * 3);
  }
  const isWallTile = (nb: string) =>
    nb === 'wall_interior' ||
    nb === 'window_interior' ||
    nb === 'wall_castle' ||
    nb === 'wall_cavern' ||
    nb === 'wall_volcano' ||
    nb === 'wall_underground' ||
    nb === 'meridian_wall' ||
    nb === 'wall_partition' ||
    nb === 'wall_wood_panel' ||
    nb === 'pyramid_wall' ||
    nb === 'train_wall';
  if (!isWallTile(t) && isWallTile(n)) {
    ctx.fillStyle = 'rgba(10, 16, 36, 0.26)';
    ctx.fillRect(pxX, pxY, ts, scale * 4);
    ctx.fillStyle = 'rgba(10, 16, 36, 0.1)';
    ctx.fillRect(pxX, pxY + scale * 4, ts, scale * 2);
  }
  // Subtle interior threshold trim around distinct specialized floor zones (kitchen, bath, tatami, locker)
  if (
    t === 'floor_kitchen' ||
    t === 'floor_bath_tile' ||
    t === 'floor_tatami' ||
    t === 'floor_locker'
  ) {
    const trim =
      t === 'floor_tatami'
        ? '#5b4328'
        : t === 'floor_bath_tile'
          ? '#7fb3d5'
          : t === 'floor_locker'
            ? '#475569'
            : '#8c6b48';
    if (n !== t && !isWallTile(n)) {
      ctx.fillStyle = trim;
      ctx.fillRect(pxX, pxY, ts, rim);
    }
    if (s !== t && !isWallTile(s)) {
      ctx.fillStyle = trim;
      ctx.fillRect(pxX, pxY + ts - rim, ts, rim);
    }
    if (w !== t && !isWallTile(w)) {
      ctx.fillStyle = trim;
      ctx.fillRect(pxX, pxY, rim, ts);
    }
    if (e !== t && !isWallTile(e)) {
      ctx.fillStyle = trim;
      ctx.fillRect(pxX + ts - rim, pxY, rim, ts);
    }
  }

  // 4. Water drop shadow & soft shoreline edge alongside piers, bridges, boardwalks & curved sands
  if (t.startsWith('water_') || t === 'river_water') {
    const isDeck = (nb: string) =>
      nb === 'pier_wood' || nb === 'pier_edge' || nb === 'bridge_wood' || nb === 'bridge_stone' || nb === 'bridge_cable' || nb === 'beach_boardwalk';
    const isShore = (nb: string) =>
      isGrassLike(nb) || nb === 'cliff_wall' || nb === 'cliff_ledge' || nb === 'sand' || nb === 'sand_shell';
    if (isDeck(w)) {
      ctx.fillStyle = 'rgba(8, 24, 48, 0.28)';
      ctx.fillRect(pxX, pxY, scale * 4, ts);
    }
    if (isDeck(e)) {
      ctx.fillStyle = 'rgba(8, 24, 48, 0.2)';
      ctx.fillRect(pxX + ts - scale * 3, pxY, scale * 3, ts);
    }
    if (isDeck(n)) {
      ctx.fillStyle = 'rgba(8, 24, 48, 0.34)';
      ctx.fillRect(pxX, pxY, ts, scale * 4);
    }
    if (isShore(n)) {
      ctx.fillStyle = 'rgba(224, 247, 250, 0.42)';
      ctx.fillRect(pxX, pxY, ts, rim * 2);
    }
    if (isShore(w)) {
      ctx.fillStyle = 'rgba(224, 247, 250, 0.3)';
      ctx.fillRect(pxX, pxY, rim * 2, ts);
    }
    if (isShore(e)) {
      ctx.fillStyle = 'rgba(224, 247, 250, 0.3)';
      ctx.fillRect(pxX + ts - rim * 2, pxY, rim * 2, ts);
    }
    if (isShore(s)) {
      ctx.fillStyle = 'rgba(224, 247, 250, 0.24)';
      ctx.fillRect(pxX, pxY + ts - rim * 2, ts, rim * 2);
    }
    if (isShore(n) && isShore(w)) {
      ctx.fillStyle = '#e5cc8d';
      ctx.fillRect(pxX, pxY, corner, corner);
    }
    if (isShore(n) && isShore(e)) {
      ctx.fillStyle = '#e5cc8d';
      ctx.fillRect(pxX + ts - corner, pxY, corner, corner);
    }
    if (isShore(s) && isShore(w) && (sw === 'sand' || sw === 'sand_shell')) {
      ctx.fillStyle = '#e5cc8d';
      ctx.fillRect(pxX, pxY + ts - corner, corner, corner);
    }
    if (isShore(s) && isShore(e) && (se === 'sand' || se === 'sand_shell')) {
      ctx.fillStyle = '#e5cc8d';
      ctx.fillRect(pxX + ts - corner, pxY + ts - corner, corner, corner);
    }
  }
}

/** Draw a crisp GBA-style pixel speech/exclamation bubble with pointer tail */
function drawPixelBubble(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  scale: number,
  text: string,
  fill: string,
  ink: string
): void {
  const bw = (text.length > 1 ? 15 : 11) * scale;
  const bh = 10 * scale;
  const bx = Math.round(centerX - bw / 2);
  const by = Math.round(topY);
  const lw = Math.max(1, Math.round(scale * 0.75));

  ctx.fillStyle = fill;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#142342';
  ctx.lineWidth = lw;
  ctx.strokeRect(bx, by, bw, bh);
  // Crisp inner highlight line
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(bx + lw, by + lw, bw - lw * 2, Math.max(1, Math.floor(scale * 0.6)));
  // Pointer tail triangle
  const tx = Math.round(centerX - 2 * scale);
  ctx.fillStyle = '#142342';
  ctx.fillRect(tx - lw, by + bh, 4 * scale + lw * 2, 2 * scale);
  ctx.fillStyle = fill;
  ctx.fillRect(tx, by + bh - lw, 4 * scale, 2 * scale);

  ctx.fillStyle = ink;
  ctx.font = `bold ${6 * scale}px Silkscreen, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, centerX, by + bh / 2 + 1);
}

export function OverworldView({
  save,
  onSaveChange,
  onOpenMirror,
  onOpenDeckBuilder,
  onOpenBoardEditor,
  playerBoardConfig,
  onReturnToTitle,
}: OverworldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const [activeDialogue, setActiveDialogue] = useState<{
    map: Record<string, DialogueNode>;
    nodeId: string;
    npcId?: string;
  } | null>(null);
  const [pdaOpen, setPdaOpen] = useState(false);
  const [pdaInitialTab, setPdaInitialTab] = useState<PdaTab>('id');
  const [pdaFocusNpcId, setPdaFocusNpcId] = useState<string>('jaden');
  const [saveModalMode, setSaveModalMode] = useState<'save' | 'load' | null>(null);
  const [showcaseState, setShowcaseState] = useState<{
    tab: 'vs' | 'cards';
    opponentId?: string;
  } | null>(null);
  const [duelPickerOpen, setDuelPickerOpen] = useState(false);
  const [activeDuelNpcId, setActiveDuelNpcId] = useState<string | null>(null);
  const [boutiqueOpen, setBoutiqueOpen] = useState(false);
  const [cardShopOpen, setCardShopOpen] = useState(false);
  const [dormBedOpen, setDormBedOpen] = useState(false);
  const [fastTravelOpen, setFastTravelOpen] = useState(false);
  const [academyRequest, setAcademyRequest] = useState<AcademyModalRequest | null>(null);
  const [undergroundTab, setUndergroundTab] = useState<UndergroundTab | null>(null);
  const [activeUndergroundDuel, setActiveUndergroundDuel] =
    useState<UndergroundDuelLaunchRequest | null>(null);
  const [tournamentOpen, setTournamentOpen] = useState(false);
  const [spectatorOpen, setSpectatorOpen] = useState(false);
  const [activeCircuitMatch, setActiveCircuitMatch] =
    useState<CircuitMatchLaunchRequest | null>(null);
  const [endingModalOpen, setEndingModalOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [curfewEncounter, setCurfewEncounter] = useState<{
    cfg: CurfewPatrolConfig;
    outcomeText?: string;
    escaped?: boolean;
    detained?: boolean;
    warpTarget?: { mapId: MapId; x: number; y: number; facing: Direction };
  } | null>(null);
  const [escorting, setEscorting] = useState(false);
  const [escortCaption, setEscortCaption] = useState<string | null>(null);
  const [speedrunTenths, setSpeedrunTenths] = useState(0);

  const escortRef = useRef<{
    active: boolean;
    phase: 'lobby_walk' | 'fade_to_class' | 'class_walk';
    elapsed: number;
    stepAcc: number;
    startPx: number;
    startPy: number;
  }>({
    active: false,
    phase: 'lobby_walk',
    elapsed: 0,
    stepAcc: 0,
    startPx: 12,
    startPy: 6,
  });

  const pendingPracticalRef = useRef<{
    label: string;
    onWinReward: (prev: SaveData) => SaveData;
  } | null>(null);
  const pendingPostGameContractRef = useRef<string | null>(null);
  const pendingRankChallengeRef = useRef<string | null>(null);
  const lastCurfewGraceAtRef = useRef<number>(0);

  const [banner, setBanner] = useState<{ name: string; subtitle: string; key: number }>({
    name: getMap(save.position.mapId).name,
    subtitle: getMap(save.position.mapId).subtitle,
    key: 1,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [elevatorState, setElevatorState] = useState<{ buildingId: string; returnDir: Direction } | null>(null);

  const isOverlayOpen = Boolean(
    activeDialogue ||
      elevatorState ||
      pdaOpen ||
      saveModalMode ||
      showcaseState ||
      duelPickerOpen ||
      activeDuelNpcId ||
      boutiqueOpen ||
      cardShopOpen ||
      dormBedOpen ||
      fastTravelOpen ||
      academyRequest ||
      undergroundTab ||
      activeUndergroundDuel ||
      tournamentOpen ||
      spectatorOpen ||
      activeCircuitMatch ||
      endingModalOpen ||
      creditsOpen ||
      curfewEncounter ||
      escorting
  );
  const overlayOpenRef = useRef(isOverlayOpen);
  overlayOpenRef.current = isOverlayOpen;

  // Track unlocked cosmetics count to celebrate newly unlocked items
  const unlockedIdsRef = useRef<Set<string>>(
    new Set(COSMETIC_UNLOCKS.filter((u) => isCosmeticUnlocked(u.id, save)).map((u) => u.id))
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const checkNewUnlocks = useCallback(
    (nextSave: SaveData) => {
      for (const u of COSMETIC_UNLOCKS) {
        if (!unlockedIdsRef.current.has(u.id) && isCosmeticUnlocked(u.id, nextSave)) {
          unlockedIdsRef.current.add(u.id);
          audio.saveChime();
          showToast(`Unlocked CAC item: ${u.label}!`);
        }
      }
    },
    [showToast]
  );

  const initialPos = sanitizePositionOnMap(
    save.position.mapId as MapId,
    save.position.x,
    save.position.y,
    save.position.facing as Direction
  );

  const playerRef = useRef({
    mapId: save.position.mapId as MapId,
    tileX: initialPos.x,
    tileY: initialPos.y,
    px: initialPos.x,
    py: initialPos.y,
    startX: initialPos.x,
    startY: initialPos.y,
    targetX: initialPos.x,
    targetY: initialPos.y,
    facing: initialPos.facing,
    moving: false,
    running: false,
    moveT: 0,
    walkFrame: 0,
    stepPhase: 0,
    turnTimer: 0,
    bumpCooldown: 0,
    warping: false,
  });

  const npcsRef = useRef<RuntimeNpc[]>([]);
  const particlesRef = useRef<DustParticle[]>([]);
  const keysRef = useRef<Set<string>>(new Set());
  const touchDirRef = useRef<Direction | null>(null);
  const touchRunRef = useRef(false);
  const cameraRef = useRef({ x: 0, y: 0, ready: false });
  const carsRef = useRef<TrafficCar[]>([
    { x: 32, y: 8.4, dir: 'left', speed: 4.1, color: '#facc15', trim: '#1e293b', kind: 'taxi' },
    { x: 14, y: 8.4, dir: 'left', speed: 3.6, color: '#2563eb', trim: '#cbd5e1', kind: 'sedan' },
    { x: 6, y: 11.4, dir: 'right', speed: 4.4, color: '#dc2626', trim: '#fef08a', kind: 'coupe' },
    { x: 20, y: 11.4, dir: 'right', speed: 3.7, color: '#facc15', trim: '#1e293b', kind: 'taxi' },
    { x: 31, y: 11.4, dir: 'right', speed: 3.9, color: '#475569', trim: '#e2e8f0', kind: 'sedan' },
  ]);

  const initNpcsForMap = useCallback((mapId: MapId, overrideSave?: SaveData) => {
    const s = overrideSave ?? saveRef.current;
    const w = s.academic?.weather ?? s.settings.weather;
    const ch = s.story?.chapter ?? s.storyChapter;
    const baseNpcs = getNpcsForMap(mapId, s.academic, w, ch, s);
    const map = getMap(mapId);

    const taken = new Set<string>();
    for (const n of baseNpcs) taken.add(`${n.x},${n.y}`);
    taken.add(`${s.position.x},${s.position.y}`);

    const bountyTargets = getBountyTargetsForMap(s, mapId);
    const bountyDefs: NpcDefinition[] = [];
    for (let idx = 0; idx < bountyTargets.length; idx++) {
      const { contract, stage } = bountyTargets[idx];
      let spot: { x: number; y: number } | null = null;
      const seedX = Math.max(2, Math.min(map.width - 3, Math.floor(map.width * (0.35 + idx * 0.25))));
      const seedY = Math.max(2, Math.min(map.height - 3, Math.floor(map.height * 0.55)));
      outer: for (let r = 0; r < Math.max(map.width, map.height); r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const tx = seedX + dx;
            const ty = seedY + dy;
            if (tx < 2 || ty < 2 || tx >= map.width - 2 || ty >= map.height - 2) continue;
            if (taken.has(`${tx},${ty}`)) continue;
            if (isTileSolid(map.tiles[ty][tx])) continue;
            if (map.warps.some((wr) => Math.abs(wr.x - tx) + Math.abs(wr.y - ty) <= 1)) continue;
            if (map.props.some((pr) => pr.solid && pr.x === tx && pr.y === ty)) continue;
            let inStruct = false;
            for (const st of map.structures) {
              for (const rect of st.solidRects) {
                if (tx >= rect.x && tx < rect.x + rect.w && ty >= rect.y && ty < rect.y + rect.h) {
                  inStruct = true;
                  break;
                }
              }
              if (inStruct) break;
            }
            if (inStruct) continue;
            spot = { x: tx, y: ty };
            break outer;
          }
        }
      }
      if (!spot) continue;
      taken.add(`${spot.x},${spot.y}`);
      const npcId = `bounty_target:${contract.id}:${stage.stage}`;
      bountyDefs.push({
        id: npcId,
        name: stage.targetName,
        title: `${contract.difficulty} Bounty · ${stage.targetTitle}`,
        role: 'system',
        mapId,
        x: spot.x,
        y: spot.y,
        facing: 'down',
        appearance: {
          gender: idx % 2 === 0 ? 'male' : 'female',
          frontHair: idx % 2 === 0 ? 'swept_rival' : 'side_sweep',
          backHair: idx % 2 === 0 ? 'cropped' : 'long_straight',
          hairColor: idx % 2 === 0 ? '#1e293b' : '#7f1d1d',
          skinTone: '#f1c29b',
          eyeColor: '#dc2626',
          topStyle: 'street_jacket',
          jacketStyle: 'leather_biker',
          jacketColor: '#3b0764',
          bottomStyle: 'cargo_pants',
          shoeStyle: 'combat_boots',
          accessories: {
            eyewear: 'opera_mask',
            neck: 'none',
            headgear: 'none',
            wrist: 'chaos_disk',
            ear: 'none',
            back: 'none',
          },
        },
        hasQuestMark: () => true,
        getEntryNode: () => 'confront',
        dialogue: {
          confront: {
            id: 'confront',
            speaker: `${stage.targetName} (WANTED · ${contract.difficulty})`,
            speakerRole: 'system',
            portraitId: 'none',
            expression: 'annoyed',
            text: `So the Underground Syndicate actually sent a bounty hunter here to ${stage.locationLabel}? Ready your ${stage.startingLp} LP deck!`,
            choices: [
              { label: `Duel ${stage.targetName} Now ▶`, nextId: 'engage' },
              { label: 'Step Back', nextId: null },
            ],
          },
          engage: {
            id: 'engage',
            speaker: stage.targetName,
            speakerRole: 'system',
            portraitId: 'none',
            expression: 'determined',
            text: `No escaping ${stage.deck.name}! Show me what you’ve got!`,
            openShowcaseOpponent: npcId,
            nextId: null,
          },
        },
      });
    }

    const curMission = getCurrentMission(s);
    const activeEp = s.story?.activeCharacterEpisodeId
      ? EPISODE_BY_ID[s.story.activeCharacterEpisodeId]
      : null;

    // 10 PM Curfew Night Patrol NPCs across every occupied dorm floor & Main Academy 1F-5F
    const patrolEntries = getCurfewPatrolDefsForMap(mapId, s);
    const patrolDefs: NpcDefinition[] = patrolEntries
      .filter((entry) => !baseNpcs.some((bn) => bn.id === entry.npcDef.id))
      .map((entry) => entry.npcDef);

    // Dynamic Campus Event crowd & MC Helios announcer during active campus events
    const eventCrowds: NpcDefinition[] = [];
    if (s.academic.enrolled) {
      const sched = getCampusEventSchedule(s);
      if (mapId === sched.crowdMapId && !isCurfewActive(s)) {
        const announcerBase = NPCS.find((n) => n.id === 'spectator_announcer');
        if (announcerBase && !baseNpcs.some((bn) => bn.id === 'spectator_announcer')) {
          const ax = mapId === 'duel_arena_interior' ? 14 : 18;
          const ay = mapId === 'duel_arena_interior' ? 8 : 11;
          if (!taken.has(`${ax},${ay}`) && !isTileSolid(map.tiles[ay]?.[ax] ?? 'wall')) {
            taken.add(`${ax},${ay}`);
            eventCrowds.push({ ...announcerBase, mapId, x: ax, y: ay, facing: 'down' });
          }
        }
      }
    }

    npcsRef.current = [...baseNpcs, ...bountyDefs, ...patrolDefs, ...eventCrowds].map((def, idx) => {
      const isNightPatrol = def.id.startsWith('patrol_');
      const storyAnchored =
        !isNightPatrol &&
        (STATIONARY_NPC_IDS.has(def.id) ||
          def.role === 'faculty' ||
          def.id.startsWith('bounty_target:') ||
          Boolean(curMission && (curMission.keyNpcId === def.id || curMission.opponentId === def.id)) ||
          Boolean(activeEp && activeEp.characterId === def.id));
      return {
        def,
        x: def.x,
        y: def.y,
        px: def.x,
        py: def.y,
        facing: def.facing,
        moving: false,
        moveT: 0,
        startX: def.x,
        startY: def.y,
        targetX: def.x,
        targetY: def.y,
        homeX: def.x,
        homeY: def.y,
        wanderStepsLeft: 0,
        wanderDir: def.facing,
        patrolIdx: 0,
        patrolStepCount: 0,
        waitMs: isNightPatrol ? 500 : 1200 + Math.random() * 1400,
        walkFrame: 0,
        stepPhase: idx % 2,
        isStoryAnchored: storyAnchored,
      };
    });
  }, []);

  useEffect(() => {
    const p = playerRef.current;
    if (p.mapId !== save.position.mapId && !p.warping) {
      const safe = sanitizePositionOnMap(
        save.position.mapId,
        save.position.x,
        save.position.y,
        save.position.facing
      );
      p.mapId = save.position.mapId;
      p.tileX = safe.x;
      p.tileY = safe.y;
      p.px = safe.x;
      p.py = safe.y;
      p.facing = safe.facing;
      p.moving = false;
      initNpcsForMap(save.position.mapId, save);
      const m = getMap(save.position.mapId);
      setBanner({ name: m.name, subtitle: m.subtitle, key: Date.now() });
    }
  }, [save.slotId, save.position.mapId, save.position.x, save.position.y, save.position.facing, initNpcsForMap, save]);

  useEffect(() => {
    initNpcsForMap(save.position.mapId, save);
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const m = getMap(save.position.mapId);
    audio.startBgm(getTrackForLocation(save.position.mapId, m.isInterior, save.settings.timeOfDay));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const curfewActiveNow = isCurfewActive(save);

  // Re-evaluate scheduled NPC positions when period, weekday, day, weather, curfew, enrollment, or story mission changes
  useEffect(() => {
    initNpcsForMap(playerRef.current.mapId);
  }, [
    save.academic.period,
    save.academic.weekday,
    save.academic.day,
    save.academic.weather,
    save.academic.enrolled,
    curfewActiveNow,
    save.settings.weather,
    save.story?.chapter,
    save.story?.currentMissionId,
    save.story?.activeCharacterEpisodeId,
    save.story?.completedMissionIds?.length,
    initNpcsForMap,
  ]);

  // Track play time, continuous day-night clock, daily NPC rank challenges, and speedrun run elapsed seconds
  useEffect(() => {
    let subTick = 0;
    const id = window.setInterval(() => {
      const cur = saveRef.current;
      subTick++;
      const speedrunActive = Boolean(cur.speedrun?.enabled || cur.settings.speedrunMode);
      let nextSave: SaveData = {
        ...cur,
        playTimeSeconds: cur.playTimeSeconds + 1,
        speedrun: cur.speedrun
          ? {
              ...cur.speedrun,
              enabled: speedrunActive,
              runElapsedSeconds: cur.speedrun.runElapsedSeconds + 1,
            }
          : {
              enabled: speedrunActive,
              runElapsedSeconds: cur.playTimeSeconds + 1,
              splits: [],
            },
      };
      if (!overlayOpenRef.current && subTick % 2 === 0) {
        const clockRes = advanceClockMinutes(nextSave, 1);
        nextSave = clockRes.next;
        if (nextSave.academic.day !== cur.academic.day) {
          nextSave = maybeGenerateNpcRankChallenge(nextSave);
        }
        if (clockRes.note) {
          showToast(clockRes.note);
        }
      }
      onSaveChange(nextSave);
    }, 1000);
    return () => window.clearInterval(id);
  }, [onSaveChange, showToast]);

  // Smooth 0.1s tenths ticker for Speedrun Mode HUD
  useEffect(() => {
    if (!save.settings.speedrunMode && !save.speedrun?.enabled) return;
    const id = window.setInterval(() => {
      setSpeedrunTenths((t) => (t + 1) % 10);
    }, 100);
    return () => window.clearInterval(id);
  }, [save.settings.speedrunMode, save.speedrun?.enabled]);

  const isBlocked = useCallback((mapId: MapId, tx: number, ty: number, ignoreNpcId?: string): boolean => {
    const map = getMap(mapId);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    if (isTileSolid(map.tiles[ty][tx])) return true;

    for (const s of map.structures) {
      for (const r of s.solidRects) {
        if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return true;
      }
    }
    for (const pr of map.props) {
      if (pr.solid && pr.x === tx && pr.y === ty) return true;
    }
    for (const n of npcsRef.current) {
      if (n.def.id === ignoreNpcId) continue;
      if (n.x === tx && n.y === ty) return true;
      if (n.moving && n.targetX === tx && n.targetY === ty) return true;
    }
    return false;
  }, []);

  const tryInteract = useCallback(() => {
    if (overlayOpenRef.current) return;
    const p = playerRef.current;
    if (p.moving || p.warping) return;
    const [dx, dy] = DIR_VEC[p.facing];
    const tx = p.tileX + dx;
    const ty = p.tileY + dy;

    const map = getMap(p.mapId);
    let hitNpc = npcsRef.current.find((n) => n.x === tx && n.y === ty);
    if (
      !hitNpc &&
      tx >= 0 &&
      ty >= 0 &&
      tx < map.width &&
      ty < map.height &&
      map.tiles[ty][tx] === 'desk_wood'
    ) {
      hitNpc = npcsRef.current.find((n) => n.x === tx + dx && n.y === ty + dy);
    }

    if (hitNpc) {
      audio.confirm();
      hitNpc.facing = OPPOSITE_DIR[p.facing];
      const curSave = saveRef.current;
      const entryId = hitNpc.def.getEntryNode({
        flags: curSave.flags,
        talkedToNpcs: curSave.talkedToNpcs,
        player: curSave.player,
        academic: curSave.academic,
        story: curSave.story,
        npcDuels: curSave.npcDuels,
        npcBonds: curSave.npcBonds,
      });
      const resolvedDialogue = resolveNpcDialogueWithCampaign(
        hitNpc.def,
        entryId,
        p.mapId,
        curSave,
        (id) => NPCS.find((n) => n.id === id)
      );
      const talked = curSave.talkedToNpcs.includes(hitNpc.def.id)
        ? curSave.talkedToNpcs
        : [...curSave.talkedToNpcs, hitNpc.def.id];
      if (talked !== curSave.talkedToNpcs) {
        const nextSave = { ...curSave, talkedToNpcs: talked };
        onSaveChange(nextSave);
        checkNewUnlocks(nextSave);
      }
      setActiveDialogue({
        map: resolvedDialogue.map,
        nodeId: resolvedDialogue.entryNodeId,
        npcId: hitNpc.def.id,
      });
      return;
    }

    const prop = map.props.find((pr) => pr.interactId && pr.x === tx && pr.y === ty);
    if (prop && prop.interactId) {
      const obj = WORLD_INTERACTABLES[prop.interactId];
      if (obj) {
        audio.cursor();
        setActiveDialogue({
          map: obj.dialogue,
          nodeId: obj.entryNodeId,
        });
        return;
      }
    }

    const trapOrWarp = map.warps.find((wr) => wr.x === tx && wr.y === ty);
    if (trapOrWarp) {
      if (trapOrWarp.elevatorBuildingId) {
        audio.confirm();
        setElevatorState({ buildingId: trapOrWarp.elevatorBuildingId, returnDir: trapOrWarp.targetFacing });
        return;
      }
      const check = checkWarpCondition(trapOrWarp, saveRef.current);
      if (!check.allowed) {
        audio.bump();
        showToast(check.reason ?? 'Passage locked.');
        return;
      }
      triggerWarp(
        trapOrWarp.targetMap,
        trapOrWarp.targetX,
        trapOrWarp.targetY,
        trapOrWarp.targetFacing,
        check.consumeKey
      );
      return;
    }

    const facingStructure = findFacingStructure(map, tx, ty);
    if (facingStructure) {
      const structObj = getStructureDialogue(map.id, facingStructure, saveRef.current);
      audio.cursor();
      setActiveDialogue({
        map: structObj.dialogue,
        nodeId: structObj.entryNodeId,
      });
    }
  }, [onSaveChange, checkNewUnlocks]);

  const toggleBike = useCallback(() => {
    const curSave = saveRef.current;
    if (!curSave.bikeOwned) {
      audio.bump();
      showToast("Buy a Duel Bike at Dorothy's Card Shop (Gear & Bike tab)!");
      return;
    }
    const mapNow = getMap(playerRef.current.mapId);
    if (mapNow.isInterior) {
      audio.bump();
      showToast('Duel Bikes cannot be ridden indoors!');
      return;
    }
    const nextEquipped = !curSave.bikeEquipped;
    const nextSave: SaveData = { ...curSave, bikeEquipped: nextEquipped };
    saveRef.current = nextSave;
    onSaveChange(nextSave);
    saveToSlot(AUTO_SLOT, nextSave);
    if (nextEquipped) {
      audio.confirm();
      showToast(
        curSave.bikeOwned === 'turbo_bike'
          ? 'Mounted Turbo Mach Duel Bike! (11.6 tiles/s)'
          : 'Mounted Academy Duel Bike! (9.8 tiles/s)'
      );
    } else {
      audio.cursor();
      showToast('Dismounted Duel Bike.');
    }
  }, [onSaveChange, showToast]);

  // Classic GBA stepped vertical shutter wipe on map warp + auto-save + secret discovery
  const triggerWarp = useCallback(
    (
      targetMap: MapId,
      targetX: number,
      targetY: number,
      targetFacing: Direction,
      consumeKeyId?: string
    ) => {
      const p = playerRef.current;
      if (p.warping) return;
      p.warping = true;
      p.moving = false;
      audio.warp();
      setWipeOpen(true);

      window.setTimeout(() => {
        p.mapId = targetMap;
        p.tileX = targetX;
        p.tileY = targetY;
        p.px = targetX;
        p.py = targetY;
        p.facing = targetFacing;
        cameraRef.current.ready = false;

        const m = getMap(targetMap);
        audio.startBgm(
          getTrackForLocation(targetMap, m.isInterior, saveRef.current.settings.timeOfDay)
        );

        const cur = saveRef.current;
        const visited = cur.visitedMaps.includes(targetMap)
          ? cur.visitedMaps
          : [...cur.visitedMaps, targetMap];

        const curExp = cur.exploration ?? {
          discoveredLocations: [],
          keys: {},
          artifacts: [],
          solvedPuzzles: [],
          openedSecrets: [],
          defeatedLegendaries: [],
          legendaryWins: {},
          discoveredHints: [],
        };
        let nextKeys = curExp.keys;
        if (consumeKeyId && (nextKeys[consumeKeyId] ?? 0) > 0) {
          nextKeys = { ...nextKeys, [consumeKeyId]: Math.max(0, (nextKeys[consumeKeyId] ?? 1) - 1) };
        }
        const newlyDiscovered = Boolean(m.isSecret && !curExp.discoveredLocations.includes(targetMap));
        const nextDiscovered = newlyDiscovered
          ? [...curExp.discoveredLocations, targetMap]
          : curExp.discoveredLocations;

        const autoDismount = Boolean(m.isInterior && cur.bikeEquipped);
        let updated: SaveData = {
          ...cur,
          ...(autoDismount ? { bikeEquipped: false } : {}),
          position: { mapId: targetMap, x: targetX, y: targetY, facing: targetFacing },
          visitedMaps: visited,
          exploration: {
            ...curExp,
            keys: nextKeys,
            discoveredLocations: nextDiscovered,
          },
        };
        updated = recordArenaVisit(updated, targetMap);
        if (targetMap !== cur.position.mapId) {
          updated = bumpDailyMetric(updated, 'maps_today', 1);
        }
        initNpcsForMap(targetMap, updated);
        saveToSlot(AUTO_SLOT, updated);
        onSaveChange(updated);
        checkNewUnlocks(updated);

        setBanner({ name: m.name, subtitle: m.subtitle, key: Date.now() });
        if (newlyDiscovered) {
          audio.reward();
          showToast(`Discovered Secret Location: ${m.name}!`);
        } else if (autoDismount) {
          showToast('Dismounted Duel Bike indoors.');
        }
        setWipeOpen(false);

        window.setTimeout(() => {
          p.warping = false;
        }, 140);
      }, 220);
    },
    [initNpcsForMap, onSaveChange, checkNewUnlocks, showToast]
  );

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      audio.unlock();
      const k = e.key.toLowerCase();

      if (k === 'escape' || k === 'm' || k === 'tab') {
        if (activeDialogue) return;
        e.preventDefault();
        if (elevatorState) {
          audio.cancel();
          setElevatorState(null);
        } else if (showcaseState) {
          audio.cancel();
          setShowcaseState(null);
        } else if (saveModalMode) {
          audio.cancel();
          setSaveModalMode(null);
        } else {
          audio.cursor();
          setPdaOpen((o) => {
            if (!o) setPdaInitialTab('id');
            return !o;
          });
        }
        return;
      }

      if (overlayOpenRef.current) return;

      if (k === 'b') {
        e.preventDefault();
        toggleBike();
        return;
      }

      if (k === ' ' || k === 'enter' || k === 'e' || k === 'z') {
        e.preventDefault();
        tryInteract();
        return;
      }

      if (
        k === 'w' ||
        k === 'a' ||
        k === 's' ||
        k === 'd' ||
        k === 'arrowup' ||
        k === 'arrowdown' ||
        k === 'arrowleft' ||
        k === 'arrowright' ||
        k === 'shift'
      ) {
        keysRef.current.add(k);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
      touchDirRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [activeDialogue, elevatorState, saveModalMode, showcaseState, tryInteract, toggleBike]);

  // Main 60fps Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    // Subtle drifting island sakura petals / breeze motes
    const motes = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 113) % 1400,
      y: (i * 67) % 900,
      vx: 14 + (i % 3) * 8,
      vy: 10 + (i % 4) * 5,
      color: i % 3 === 0 ? '#ffd1e0' : i % 3 === 1 ? '#fef08a' : '#e0f2fe',
    }));

    let raf = 0;
    let lastTime = performance.now();

    const readMoveDir = (): Direction | null => {
      if (touchDirRef.current) return touchDirRef.current;
      const ks = keysRef.current;
      if (ks.has('w') || ks.has('arrowup')) return 'up';
      if (ks.has('s') || ks.has('arrowdown')) return 'down';
      if (ks.has('a') || ks.has('arrowleft')) return 'left';
      if (ks.has('d') || ks.has('arrowright')) return 'right';
      return null;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const p = playerRef.current;
      const curSave = saveRef.current;
      const map = getMap(p.mapId);
      const animFrame = Math.floor(now / 300) % 4;
      const idleBreath = Math.floor(now / 620) % 2 === 1;

      if (p.bumpCooldown > 0) p.bumpCooldown -= dt;

      const isBiking = Boolean(curSave.bikeEquipped && curSave.bikeOwned && !map.isInterior);

      // 1. Update Player movement
      if (!overlayOpenRef.current && !p.warping) {
        if (p.moving) {
          const speed = isBiking
            ? curSave.bikeOwned === 'turbo_bike'
              ? 11.6
              : 9.8
            : p.running
              ? 6.6
              : 4.2;
          p.moveT += dt * speed;
          if (p.moveT >= 1) {
            p.tileX = p.targetX;
            p.tileY = p.targetY;
            p.px = p.tileX;
            p.py = p.tileY;
            p.moving = false;
            p.moveT = 0;
            p.stepPhase = (p.stepPhase + 1) % 2;

            curSave.position = {
              mapId: p.mapId,
              x: p.tileX,
              y: p.tileY,
              facing: p.facing,
            };

            const warp = map.warps.find(
              (w) => w.triggerOnStep && w.x === p.tileX && w.y === p.tileY
            );
            if (warp) {
              if (warp.elevatorBuildingId) {
                audio.confirm();
                setElevatorState({ buildingId: warp.elevatorBuildingId, returnDir: warp.targetFacing });
              } else {
                const check = checkWarpCondition(warp, curSave);
                if (!check.allowed) {
                  audio.bump();
                  showToast(check.reason ?? 'Passage locked.');
                } else {
                  triggerWarp(
                    warp.targetMap,
                    warp.targetX,
                    warp.targetY,
                    warp.targetFacing,
                    check.consumeKey
                  );
                }
              }
            }
          } else {
            p.px = p.startX + (p.targetX - p.startX) * p.moveT;
            p.py = p.startY + (p.targetY - p.startY) * p.moveT;
            p.walkFrame =
              p.moveT < 0.2 ? 0 : p.moveT < 0.72 ? (p.stepPhase === 0 ? 1 : 3) : 2;
          }
        }

        if (p.turnTimer > 0) {
          p.turnTimer -= dt;
          p.walkFrame = p.stepPhase === 0 ? 1 : 3;
        }

        if (!p.moving && !p.warping && p.turnTimer <= 0) {
          const dir = readMoveDir();
          if (dir) {
            // Classic GBA Pokémon turn-in-place step frame when rotating facing direction
            if (p.facing !== dir && !p.running) {
              p.facing = dir;
              p.turnTimer = 0.065;
              p.stepPhase = (p.stepPhase + 1) % 2;
              p.walkFrame = p.stepPhase === 0 ? 1 : 3;
            } else {
              p.facing = dir;
              p.running = keysRef.current.has('shift') || touchRunRef.current;
              const [dx, dy] = DIR_VEC[dir];
              const nx = p.tileX + dx;
              const ny = p.tileY + dy;

              if (!isBlocked(p.mapId, nx, ny)) {
                p.startX = p.tileX;
                p.startY = p.tileY;
                p.targetX = nx;
                p.targetY = ny;
                p.moving = true;
                p.moveT = 0;
                const surf = getTileSurface(map.tiles[ny][nx]);
                audio.step(surf);
                if (isBiking || p.running || surf === 'sand') {
                  particlesRef.current.push({
                    x: (p.tileX + 0.5) * TILE_SIZE,
                    y: (p.tileY + 0.85) * TILE_SIZE,
                    vx: -dx * (isBiking ? 16 : 10) + (Math.random() - 0.5) * 8,
                    vy: -dy * 6 - 4,
                    life: 0,
                    maxLife: isBiking ? 0.36 : 0.32,
                    color: isBiking
                      ? curSave.bikeOwned === 'turbo_bike'
                        ? '#38bdf8'
                        : '#f8fafc'
                      : surf === 'sand'
                        ? '#f7e5b7'
                        : surf === 'grass'
                          ? '#85d468'
                          : '#e2e8f0',
                  });
                }
              } else {
                p.walkFrame = 0;
                if (p.bumpCooldown <= 0) {
                  audio.bump();
                  p.bumpCooldown = 0.35;
                }
              }
            }
          } else {
            p.walkFrame = 0;
            p.running = false;
          }
        }
      } else {
        p.walkFrame = 0;
      }

      // 1B. Scripted Dr. Crowler Entrance Exam Escort Coroutine
      if (escortRef.current.active) {
        const esc = escortRef.current;
        esc.elapsed += dt;
        esc.stepAcc += dt;
        const crowlerNpc = npcsRef.current.find((n) => n.def.id === 'crowler');
        const walkFrame = Math.floor(esc.elapsed * 7) % 4 === 1 ? 1 : Math.floor(esc.elapsed * 7) % 4 === 3 ? 3 : 0;

        if (esc.stepAcc >= 0.34 && esc.phase !== 'fade_to_class') {
          esc.stepAcc = 0;
          audio.step('stone');
        }

        const samplePath = (
          pts: Array<[number, number]>,
          tRaw: number
        ): { x: number; y: number; dir: Direction } => {
          const t = Math.max(0, Math.min(1, tRaw));
          const segs = pts.length - 1;
          const scaled = t * segs;
          const idx = Math.min(segs - 1, Math.floor(scaled));
          const local = scaled - idx;
          const [ax, ay] = pts[idx];
          const [bx, by] = pts[idx + 1];
          const dx = bx - ax;
          const dy = by - ay;
          const dir: Direction =
            Math.abs(dx) >= Math.abs(dy)
              ? dx >= 0
                ? 'right'
                : 'left'
              : dy >= 0
                ? 'down'
                : 'up';
          return { x: ax + dx * local, y: ay + dy * local, dir };
        };

        if (esc.phase === 'lobby_walk') {
          const dur = 2.4;
          const t = esc.elapsed / dur;
          const pSample = samplePath(
            [
              [esc.startPx, esc.startPy],
              [15, 6],
              [15, 4],
              [19, 4],
              [19, 3],
            ],
            t
          );
          p.px = pSample.x;
          p.py = pSample.y;
          p.tileX = Math.round(pSample.x);
          p.tileY = Math.round(pSample.y);
          p.facing = pSample.dir;
          p.walkFrame = walkFrame;

          if (crowlerNpc) {
            const cSample = samplePath(
              [
                [12, 4],
                [15, 4],
                [19, 4],
                [19, 3],
              ],
              Math.min(1, t * 1.15)
            );
            crowlerNpc.px = cSample.x;
            crowlerNpc.py = cSample.y;
            crowlerNpc.x = Math.round(cSample.x);
            crowlerNpc.y = Math.round(cSample.y);
            crowlerNpc.facing = cSample.dir;
            crowlerNpc.walkFrame = t * 1.15 < 1 ? walkFrame : 0;
          }

          if (t >= 1) {
            esc.phase = 'fade_to_class';
            esc.elapsed = 0;
            audio.warp();
            setWipeOpen(true);
            window.setTimeout(() => {
              p.mapId = 'academy_classroom';
              p.tileX = 11;
              p.tileY = 14;
              p.px = 11;
              p.py = 14;
              p.facing = 'up';
              cameraRef.current.ready = false;
              initNpcsForMap('academy_classroom');
              const crowlerDef = NPCS.find((n) => n.id === 'crowler');
              if (crowlerDef) {
                const existing = npcsRef.current.filter((n) => n.def.id !== 'crowler');
                npcsRef.current = [
                  {
                    def: crowlerDef,
                    x: 11,
                    y: 12,
                    px: 11,
                    py: 12,
                    facing: 'up',
                    moving: false,
                    moveT: 0,
                    startX: 11,
                    startY: 12,
                    targetX: 11,
                    targetY: 12,
                    homeX: 11,
                    homeY: 12,
                    wanderStepsLeft: 0,
                    wanderDir: 'up',
                    patrolIdx: 0,
                    patrolStepCount: 0,
                    waitMs: 9999,
                    walkFrame: 0,
                    stepPhase: 0,
                  },
                  ...existing,
                ];
              }
              const m = getMap('academy_classroom');
              audio.startBgm(getTrackForLocation('academy_classroom', true, saveRef.current.settings.timeOfDay));
              setBanner({ name: m.name, subtitle: m.subtitle, key: Date.now() });
              const cur = saveRef.current;
              const visited: MapId[] = cur.visitedMaps.includes('academy_classroom')
                ? cur.visitedMaps
                : [...cur.visitedMaps, 'academy_classroom'];
              onSaveChange({
                ...cur,
                position: { mapId: 'academy_classroom', x: 11, y: 14, facing: 'up' },
                visitedMaps: visited,
              });
              setEscortCaption('DR. CROWLER: Step up to the Examination Podium cleanly!');
              esc.phase = 'class_walk';
              esc.elapsed = 0;
              setWipeOpen(false);
            }, 240);
          }
        } else if (esc.phase === 'class_walk') {
          const dur = 1.9;
          const t = esc.elapsed / dur;
          const pSample = samplePath(
            [
              [11, 14],
              [11, 7],
            ],
            t
          );
          p.px = pSample.x;
          p.py = pSample.y;
          p.tileX = Math.round(pSample.x);
          p.tileY = Math.round(pSample.y);
          p.facing = 'up';
          p.walkFrame = walkFrame;

          if (crowlerNpc) {
            const cSample = samplePath(
              [
                [11, 12],
                [11, 4],
              ],
              Math.min(1, t * 1.12)
            );
            crowlerNpc.px = cSample.x;
            crowlerNpc.py = cSample.y;
            crowlerNpc.x = Math.round(cSample.x);
            crowlerNpc.y = Math.round(cSample.y);
            crowlerNpc.facing = t * 1.12 >= 1 ? 'down' : 'up';
            crowlerNpc.walkFrame = t * 1.12 < 1 ? walkFrame : 0;
          }

          if (t >= 1) {
            esc.active = false;
            p.walkFrame = 0;
            setEscorting(false);
            setEscortCaption(null);
            audio.confirm();
            const cur = saveRef.current;
            onSaveChange({
              ...cur,
              position: { mapId: 'academy_classroom', x: 11, y: 7, facing: 'up' },
            });
            setAcademyRequest({ kind: 'entrance_exam' });
          }
        }
      }

      // 2. Update NPC patrols & natural autonomous local wandering
      if (!overlayOpenRef.current) {
        const wanderDirs: Direction[] = ['up', 'down', 'left', 'right'];
        for (const n of npcsRef.current) {
          if (n.isStoryAnchored) {
            continue;
          }
          const pat = n.def.patrol;
          if (pat && pat.length > 0) {
            if (n.moving) {
              n.moveT += dt * 2.2;
              if (n.moveT >= 1) {
                n.x = n.targetX;
                n.y = n.targetY;
                n.px = n.x;
                n.py = n.y;
                n.moving = false;
                n.moveT = 0;
                n.walkFrame = 0;
                n.stepPhase = (n.stepPhase + 1) % 2;
                n.patrolStepCount++;
                const curPat = pat[n.patrolIdx];
                if (n.patrolStepCount >= curPat.steps) {
                  n.patrolStepCount = 0;
                  n.waitMs = curPat.pauseMs;
                  n.patrolIdx = (n.patrolIdx + 1) % pat.length;
                }
              } else {
                n.px = n.startX + (n.targetX - n.startX) * n.moveT;
                n.py = n.startY + (n.targetY - n.startY) * n.moveT;
                n.walkFrame =
                  n.moveT < 0.2 ? 0 : n.moveT < 0.72 ? (n.stepPhase === 0 ? 1 : 3) : 2;
              }
            } else {
              n.waitMs -= dt * 1000;
              if (n.waitMs <= 0) {
                const curPat = pat[n.patrolIdx];
                n.facing = curPat.dir;
                const [dx, dy] = DIR_VEC[curPat.dir];
                const nx = n.x + dx;
                const ny = n.y + dy;
                const hitPlayer =
                  (nx === p.tileX && ny === p.tileY) ||
                  (p.moving && nx === p.targetX && ny === p.targetY);
                if (!hitPlayer && !isBlocked(p.mapId, nx, ny, n.def.id)) {
                  n.startX = n.x;
                  n.startY = n.y;
                  n.targetX = nx;
                  n.targetY = ny;
                  n.moving = true;
                  n.moveT = 0;
                } else {
                  n.waitMs = 700;
                }
              }
            }
            continue;
          }

          if (STATIONARY_NPC_IDS.has(n.def.id) || n.def.id.startsWith('bounty_target:')) {
            continue;
          }

          if (n.moving) {
            n.moveT += dt * 1.65;
            if (n.moveT >= 1) {
              n.x = n.targetX;
              n.y = n.targetY;
              n.px = n.x;
              n.py = n.y;
              n.moving = false;
              n.moveT = 0;
              n.walkFrame = 0;
              n.stepPhase = (n.stepPhase + 1) % 2;
              if (n.wanderStepsLeft > 0) {
                n.wanderStepsLeft--;
              }
              n.waitMs = n.wanderStepsLeft > 0 ? 220 + Math.random() * 260 : 2200 + Math.random() * 2600;
            } else {
              n.px = n.startX + (n.targetX - n.startX) * n.moveT;
              n.py = n.startY + (n.targetY - n.startY) * n.moveT;
              n.walkFrame =
                n.moveT < 0.2 ? 0 : n.moveT < 0.72 ? (n.stepPhase === 0 ? 1 : 3) : 2;
            }
          } else {
            n.waitMs -= dt * 1000;
            if (n.waitMs <= 0) {
              const canStep = (dir: Direction): [boolean, number, number] => {
                const [dx, dy] = DIR_VEC[dir];
                const nx = n.x + dx;
                const ny = n.y + dy;
                if (Math.abs(nx - n.homeX) > 3 || Math.abs(ny - n.homeY) > 3) return [false, nx, ny];
                const hitPlayer =
                  (nx === p.tileX && ny === p.tileY) ||
                  (p.moving && nx === p.targetX && ny === p.targetY);
                if (hitPlayer) return [false, nx, ny];
                if (map.warps.some((wr) => Math.abs(wr.x - nx) + Math.abs(wr.y - ny) <= 1)) {
                  return [false, nx, ny];
                }
                if (isBlocked(p.mapId, nx, ny, n.def.id)) return [false, nx, ny];
                return [true, nx, ny];
              };

              if (n.wanderStepsLeft > 0) {
                const [ok, nx, ny] = canStep(n.wanderDir);
                if (ok) {
                  n.facing = n.wanderDir;
                  n.startX = n.x;
                  n.startY = n.y;
                  n.targetX = nx;
                  n.targetY = ny;
                  n.moving = true;
                  n.moveT = 0;
                } else {
                  n.wanderStepsLeft = 0;
                  n.waitMs = 1800 + Math.random() * 1400;
                }
              } else {
                const valid = wanderDirs.filter((d) => canStep(d)[0]);
                if (valid.length > 0 && Math.random() < 0.72) {
                  const chosen = valid[Math.floor(Math.random() * valid.length)];
                  const [, nx, ny] = canStep(chosen);
                  n.wanderDir = chosen;
                  n.wanderStepsLeft = Math.random() < 0.45 ? 1 : 0;
                  n.facing = chosen;
                  n.startX = n.x;
                  n.startY = n.y;
                  n.targetX = nx;
                  n.targetY = ny;
                  n.moving = true;
                  n.moveT = 0;
                } else {
                  n.facing = wanderDirs[Math.floor(Math.random() * wanderDirs.length)];
                  n.waitMs = 1800 + Math.random() * 2000;
                }
              }
            }
          }
        }
      }

      // 2b. 10 PM Curfew Night Patrol interception check on occupied dorm floors & Main Academy 1F-5F
      if (
        !overlayOpenRef.current &&
        !p.warping &&
        isCurfewActive(curSave) &&
        Date.now() - lastCurfewGraceAtRef.current > 4500 &&
        !isCurfewExempt(curSave, p.mapId).exempt
      ) {
        const patrolList = getCurfewPatrolDefsForMap(p.mapId, curSave);
        if (patrolList.length > 0) {
          const hitPatrol = npcsRef.current.find((n) => {
            if (!n.def.id.startsWith('patrol_')) return false;
            const dist = Math.abs(n.x - p.tileX) + Math.abs(n.y - p.tileY);
            if (dist <= 2) return true;
            const [fdx, fdy] = DIR_VEC[n.facing];
            for (let step = 1; step <= 3; step++) {
              if (n.x + fdx * step === p.tileX && n.y + fdy * step === p.tileY) {
                return true;
              }
            }
            return false;
          });
          if (hitPatrol) {
            const matched = patrolList.find((e) => e.npcDef.id === hitPatrol.def.id);
            if (matched) {
              p.moving = false;
              audio.bump();
              setCurfewEncounter({ cfg: matched.cfg });
            }
          }
        }
      }

      // 3. Dust particles & Domino City Boulevard traffic simulation
      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        return pt.life < pt.maxLife;
      });

      if (p.mapId === 'domino_city' && !overlayOpenRef.current) {
        for (let ci = 0; ci < carsRef.current.length; ci++) {
          const car = carsRef.current[ci];
          const nearPlayer =
            Math.abs(p.px - car.x) < 2.25 && Math.abs(p.py - car.y) < 1.35;
          const blockedAhead = carsRef.current.some((other, oi) => {
            if (oi === ci || other.dir !== car.dir) return false;
            const gap = car.dir === 'right' ? other.x - car.x : car.x - other.x;
            return gap > 0 && gap < 3.4;
          });
          if (!nearPlayer && !blockedAhead) {
            car.x += (car.dir === 'right' ? car.speed : -car.speed) * dt;
            if (car.x > 38.5) car.x = 0.5;
            if (car.x < 0.5) car.x = 38.5;
          }
        }
      }

      // 4. Camera calculation (crisp integer scaling!)
      const scale = canvas.width >= 900 ? 3 : 2;
      const ts = TILE_SIZE * scale;
      const worldW = map.width * ts;
      const worldH = map.height * ts;

      let targetCamX = (p.px + 0.5) * ts - canvas.width / 2;
      let targetCamY = (p.py + 0.5) * ts - canvas.height / 2;

      if (worldW <= canvas.width) {
        targetCamX = -(canvas.width - worldW) / 2;
      } else {
        targetCamX = Math.max(0, Math.min(worldW - canvas.width, targetCamX));
      }
      if (worldH <= canvas.height) {
        targetCamY = -(canvas.height - worldH) / 2;
      } else {
        targetCamY = Math.max(0, Math.min(worldH - canvas.height, targetCamY));
      }

      if (!cameraRef.current.ready) {
        cameraRef.current.x = targetCamX;
        cameraRef.current.y = targetCamY;
        cameraRef.current.ready = true;
      } else {
        cameraRef.current.x += (targetCamX - cameraRef.current.x) * Math.min(1, dt * 12);
        cameraRef.current.y += (targetCamY - cameraRef.current.y) * Math.min(1, dt * 12);
      }

      const camX = Math.round(cameraRef.current.x);
      const camY = Math.round(cameraRef.current.y);

      // 5. Render Frame (Layer 0 Parallax Backdrop -> Layer 1 Ground & Caustics -> Layer 2 Y-Sorted World -> Layer 3 Foreground Overlap & Lighting)
      ctx.imageSmoothingEnabled = false;
      const tod = curSave.settings.timeOfDay;
      const weather: WeatherId = curSave.academic?.weather ?? curSave.settings.weather ?? 'breeze';
      const rainyNow = isRainyWeather(weather);
      drawParallaxBackdrop(ctx, canvas.width, canvas.height, map, camX, camY, tod, now);

      const trainSwayY =
        map.id === 'moving_train_car' || map.id === 'moving_train_lounge'
          ? Math.round(Math.sin(now / 190) * 1.1)
          : 0;
      ctx.save();
      ctx.translate(-camX, -camY + trainSwayY);

      const x0 = Math.max(0, Math.floor(camX / ts) - 1);
      const x1 = Math.min(map.width - 1, Math.ceil((camX + canvas.width) / ts) + 1);
      const y0 = Math.max(0, Math.floor(camY / ts) - 1);
      const y1 = Math.min(map.height - 1, Math.ceil((camY + canvas.height) / ts) + 1);

      const isLitNight = tod === 'night' || tod === 'evening' || tod === 'sunset';

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const tileType = map.tiles[y][x];
          const tile = getTileCanvas(
            tileType,
            (x * 7 + y * 13) & 3,
            animFrame,
            tod === 'night' || tod === 'evening'
          );
          ctx.drawImage(tile, x * ts, y * ts, ts, ts);
          drawAutoTileBorders(ctx, map.tiles, map.width, map.height, x, y, ts, scale);
          // Subtle animated water caustic glint on water tiles
          if (
            (tileType === 'water_shallow' || tileType === 'river_water' || tileType === 'hot_spring') &&
            (x + y + animFrame) % 5 === 0
          ) {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
            ctx.fillRect(x * ts + 4 * scale, y * ts + 8 * scale, 6 * scale, scale);
          }
          // Rain puddle shimmer across stone/asphalt surfaces
          if (
            rainyNow &&
            !map.isInterior &&
            (tileType === 'path_cobble' ||
              tileType === 'plaza_marble' ||
              tileType === 'path_sandstone' ||
              tileType === 'path_obsidian' ||
              tileType === 'plaza_paver' ||
              tileType === 'road_asphalt' ||
              tileType === 'road_lane_h' ||
              tileType === 'sidewalk_city') &&
            ((x * 11 + y * 17) % 7 === 0)
          ) {
            const sheen = 0.16 + 0.08 * Math.sin(now / 360 + x + y);
            ctx.fillStyle = `rgba(186, 230, 253, ${sheen.toFixed(2)})`;
            ctx.fillRect(x * ts + 3 * scale, y * ts + 9 * scale, 8 * scale, 3 * scale);
            ctx.fillStyle = `rgba(224, 242, 254, ${(sheen * 1.3).toFixed(2)})`;
            ctx.fillRect(x * ts + 5 * scale, y * ts + 10 * scale, 4 * scale, scale);
          }
        }
      }

      // Interior dynamic window shafts across upper wall rows + warm floor glow + scoped Academy Lobby medallion
      if (map.isInterior) {
        const shaftColor =
          curSave.settings.timeOfDay === 'night'
            ? 'rgba(147, 197, 253, 0.08)'
            : curSave.settings.timeOfDay === 'sunset'
              ? 'rgba(251, 146, 60, 0.14)'
              : 'rgba(255, 248, 214, 0.15)';
        ctx.fillStyle = shaftColor;
        for (let wy = 1; wy <= Math.min(4, map.height - 2); wy++) {
          const winRow = map.tiles[wy];
          if (!winRow) continue;
          for (let wx = 0; wx < map.width; wx++) {
            if (winRow[wx] !== 'window_interior') continue;
            ctx.beginPath();
            ctx.moveTo(wx * ts, (wy + 1) * ts);
            ctx.lineTo((wx + 1) * ts, (wy + 1) * ts);
            ctx.lineTo((wx + 1.35) * ts, (wy + 5.4) * ts);
            ctx.lineTo((wx - 0.15) * ts, (wy + 5.4) * ts);
            ctx.closePath();
            ctx.fill();
          }
        }
        if (map.id === 'academy_lobby') {
          const mx = 12 * ts;
          const my = 11 * ts;
          ctx.strokeStyle = 'rgba(232, 185, 49, 0.55)';
          ctx.lineWidth = Math.max(2, scale);
          ctx.beginPath();
          ctx.arc(mx, my, ts * 1.15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(232, 185, 49, 0.2)';
          ctx.beginPath();
          ctx.arc(mx, my, ts * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (map.id === 'academy_cafeteria' || map.id === 'slifer_dorm_interior') {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
          ctx.fillRect(0, 0, map.width * ts, map.height * ts);
        } else if (isPlayerPersonalSuite(curSave, map.id)) {
          const dorm = getDormState(curSave);
          const themeDef = DORM_THEMES.find((t) => t.id === dorm.roomTheme) ?? DORM_THEMES[0];
          const lampDef = DORM_LAMPS.find((l) => l.id === dorm.lamp) ?? DORM_LAMPS[0];
          const posterDef = DORM_POSTERS.find((p) => p.id === dorm.poster) ?? DORM_POSTERS[0];

          // Custom room rug & gold/theme trim overlay across tiles (5..10, 6..9)
          ctx.fillStyle = themeDef.rugHex;
          ctx.fillRect(5 * ts, 6 * ts, 6 * ts, 4 * ts);
          ctx.strokeStyle = themeDef.trimHex;
          ctx.lineWidth = Math.max(2, scale);
          ctx.strokeRect(5 * ts + scale, 6 * ts + scale, 6 * ts - scale * 2, 4 * ts - scale * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(6 * ts, 7 * ts, 4 * ts, 2 * ts);

          // Wall Poster on back wall at x=5..7, y=1.3..2.6
          ctx.fillStyle = posterDef.frameHex;
          ctx.fillRect(Math.round(5.4 * ts), Math.round(1.35 * ts), Math.round(1.6 * ts), Math.round(1.15 * ts));
          ctx.fillStyle = posterDef.artHex;
          ctx.fillRect(Math.round(5.55 * ts), Math.round(1.5 * ts), Math.round(1.3 * ts), Math.round(0.85 * ts));
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(Math.round(5.9 * ts), Math.round(1.7 * ts), Math.round(0.6 * ts), Math.round(0.42 * ts));

          // Desk Lamp ambient radial glow at (12.5, 4.3)
          const gx = 12.5 * ts;
          const gy = 4.3 * ts;
          const grad = ctx.createRadialGradient(gx, gy, ts * 0.25, gx, gy, ts * 3.8);
          grad.addColorStop(0, lampDef.glowHex);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(8 * ts, 1 * ts, 7 * ts, 7 * ts);

          // Trophy case glint when trophies are earned
          if (dorm.unlockedTrophies.length > 0) {
            const sparkle = 0.35 + 0.35 * Math.sin(now / 280);
            ctx.fillStyle = `rgba(250, 204, 21, ${sparkle.toFixed(2)})`;
            ctx.fillRect(Math.round(13.25 * ts), Math.round(8.6 * ts), scale * 3, scale * 3);
          }
        } else if (map.id === 'abandoned_dorm_interior') {
          ctx.fillStyle = 'rgba(88, 28, 135, 0.12)';
          ctx.fillRect(0, 0, map.width * ts, map.height * ts);
        }
      }

      // Festive School Event pennants & glints on Academy Grounds / Arenas
      const activeEvent =
        curSave.academic.enrolled
          ? getActiveSchoolEvent(curSave.academic.day, curSave.academic.weekday)
          : null;
      if (
        activeEvent &&
        (map.id === 'academy_plaza' ||
          map.id === 'academy_lobby' ||
          map.id === 'duel_arena_interior' ||
          map.id === 'championship_stadium')
      ) {
        const colors = ['#e8b931', '#38bdf8', '#f87171', '#facc15'];
        for (let b = 0; b < 8; b++) {
          const bx = ((b * 4 + 3) % Math.max(8, map.width - 2)) * ts;
          const by = ((b * 3 + 2) % Math.max(6, map.height - 3)) * ts + Math.sin(now / 320 + b) * scale * 2;
          ctx.fillStyle = colors[b % colors.length];
          ctx.globalAlpha = 0.55 + 0.3 * Math.sin(now / 260 + b * 0.9);
          ctx.fillRect(Math.round(bx), Math.round(by), scale * 3, scale * 2);
        }
        ctx.globalAlpha = 1;
      }

      // Stepped GBA warp doorway shimmer & directional chevrons
      const bobArrow = Math.floor(Math.sin(now / 260) * 2) * scale;
      const doorwayPulse = (Math.floor(now / 420) % 2) === 0 ? 0.22 : 0.11;
      for (const w of map.warps) {
        if (w.triggerOnStep) {
          ctx.fillStyle = `rgba(56, 189, 248, ${doorwayPulse})`;
          ctx.fillRect(w.x * ts + scale, w.y * ts + scale, ts - scale * 2, ts - scale * 2);
        }
        if (w.id.endsWith('_2') || w.id.endsWith('_1')) {
          ctx.fillStyle = '#e8b931';
          ctx.fillRect(
            w.x * ts + Math.floor(ts * 0.32),
            w.y * ts + Math.floor(ts * 0.42) + (w.y === 0 ? -bobArrow : bobArrow),
            Math.floor(ts * 0.36),
            Math.floor(ts * 0.14)
          );
          ctx.fillStyle = '#142342';
          ctx.fillRect(
            w.x * ts + Math.floor(ts * 0.32),
            w.y * ts + Math.floor(ts * 0.56) + (w.y === 0 ? -bobArrow : bobArrow),
            Math.floor(ts * 0.36),
            Math.max(1, Math.floor(scale * 0.6))
          );
        }
      }

      // Dust particles
      for (const pt of particlesRef.current) {
        const a = 1 - pt.life / pt.maxLife;
        ctx.globalAlpha = a * 0.78;
        ctx.fillStyle = pt.color;
        const sz = Math.max(2, Math.round(3 * scale * a));
        ctx.fillRect(Math.round(pt.x * scale - sz / 2), Math.round(pt.y * scale - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      // 2D+3D Oblique Time-of-Day Cast Shadows & Ground Cloud Drift (outdoors)
      if (!map.isInterior) {
        const sunTilt =
          tod === 'early_morning' || tod === 'morning'
            ? 0.48
            : tod === 'midday'
              ? 0.14
              : tod === 'afternoon' || tod === 'sunset'
                ? -0.45
                : -0.25;
        const shadowAlpha = rainyNow
          ? 0.12
          : tod === 'night'
            ? 0.28
            : tod === 'sunset'
              ? 0.25
              : 0.2;
        ctx.fillStyle = `rgba(9, 14, 28, ${shadowAlpha})`;
        for (const s of map.structures) {
          if (s.kind === 'fountain') continue;
          const bx = s.x * ts;
          const by = (s.y + s.h) * ts;
          const sh = Math.round(ts * (s.kind === 'city_tower' ? 0.95 : 0.65));
          const tiltPx = Math.round(sh * sunTilt);
          ctx.beginPath();
          ctx.moveTo(bx, by - scale * 2);
          ctx.lineTo(bx + s.w * ts, by - scale * 2);
          ctx.lineTo(bx + s.w * ts + tiltPx, by + sh);
          ctx.lineTo(bx + tiltPx, by + sh);
          ctx.closePath();
          ctx.fill();
        }
        for (const pr of map.props) {
          if (
            pr.kind === 'tree_oak' ||
            pr.kind === 'tree_sakura' ||
            pr.kind === 'tree_palm' ||
            pr.kind === 'tree_pine' ||
            pr.kind === 'lighthouse' ||
            pr.kind === 'billboard_kaiba'
          ) {
            ctx.beginPath();
            ctx.ellipse(
              (pr.x + 0.5 + sunTilt * 0.45) * ts,
              (pr.y + 1.05) * ts,
              ts * 0.72,
              ts * 0.28,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
        if (weather === 'cloudy' || weather === 'overcast' || weather === 'breeze' || weather === 'wind') {
          const driftX = (now / 42) % (map.width * ts + 220);
          ctx.fillStyle =
            weather === 'overcast' ? 'rgba(15, 23, 42, 0.10)' : 'rgba(15, 23, 42, 0.06)';
          for (let cl = 0; cl < 3; cl++) {
            const cx = ((driftX + cl * ts * 14) % (map.width * ts + ts * 10)) - ts * 5;
            const cy = ((cl * 7 + 4) % Math.max(8, map.height - 4)) * ts;
            ctx.beginPath();
            ctx.ellipse(cx, cy, ts * 4.5, ts * 1.9, 0.18, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Y-Sorted Entities
      const drawables: Array<{ sortY: number; draw: () => void }> = [];

      if (p.mapId === 'domino_city') {
        for (const car of carsRef.current) {
          drawables.push({
            sortY: (car.y + 0.85) * ts,
            draw: () => {
              const cw = Math.round(ts * 2.2);
              const ch = Math.round(ts * 1.15);
              const cx = Math.round(car.x * ts - cw / 2);
              const cy = Math.round(car.y * ts - ch * 0.7);
              // Ground contact shadow
              ctx.fillStyle = 'rgba(10, 15, 28, 0.42)';
              ctx.fillRect(cx + scale, cy + ch - scale * 2, cw - scale * 2, scale * 4);
              // Chassis body
              ctx.fillStyle = car.color;
              ctx.fillRect(cx, cy + Math.round(ch * 0.34), cw, Math.round(ch * 0.56));
              // Highlight top & cabin
              const cabX = cx + Math.round(cw * (car.dir === 'right' ? 0.18 : 0.24));
              const cabW = Math.round(cw * 0.58);
              ctx.fillStyle = car.color;
              ctx.fillRect(cabX, cy, cabW, Math.round(ch * 0.42));
              ctx.fillStyle = '#bae6fd';
              ctx.fillRect(cabX + scale * 2, cy + scale * 2, cabW - scale * 4, Math.round(ch * 0.25));
              // Taxi sign or racing stripe
              ctx.fillStyle = car.trim;
              ctx.fillRect(cx + scale, cy + Math.round(ch * 0.62), cw - scale * 2, scale * 2);
              if (car.kind === 'taxi') {
                ctx.fillStyle = '#fef9c3';
                ctx.fillRect(cx + Math.round(cw * 0.42), cy - scale * 2, scale * 4, scale * 2);
              }
              // Wheels
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(cx + Math.round(cw * 0.14), cy + ch - scale * 3, scale * 5, scale * 4);
              ctx.fillRect(cx + Math.round(cw * 0.68), cy + ch - scale * 3, scale * 5, scale * 4);
              ctx.fillStyle = '#94a3b8';
              ctx.fillRect(cx + Math.round(cw * 0.18), cy + ch - scale * 2, scale * 2, scale * 2);
              ctx.fillRect(cx + Math.round(cw * 0.72), cy + ch - scale * 2, scale * 2, scale * 2);
              // Headlight beam & taillights in dusk/night/rain
              const frontX = car.dir === 'right' ? cx + cw : cx;
              const rearX = car.dir === 'right' ? cx - scale : cx + cw - scale;
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(car.dir === 'right' ? cx + cw - scale * 2 : cx, cy + Math.round(ch * 0.48), scale * 2, scale * 3);
              ctx.fillStyle = '#ef4444';
              ctx.fillRect(rearX, cy + Math.round(ch * 0.48), scale * 2, scale * 3);
              if (isLitNight || rainyNow) {
                const beamLen = ts * 2.2;
                const beamX = car.dir === 'right' ? frontX : frontX - beamLen;
                const grad = ctx.createLinearGradient(
                  frontX,
                  cy + ch * 0.55,
                  car.dir === 'right' ? frontX + beamLen : frontX - beamLen,
                  cy + ch * 0.55
                );
                grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
                grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
                ctx.fillStyle = grad;
                ctx.fillRect(beamX, cy + Math.round(ch * 0.28), beamLen, Math.round(ch * 0.65));
              }
            },
          });
        }
      }

      for (const s of map.structures) {
        const sortY = s.kind === 'ferry_boat' ? (s.y + s.h) * ts : (s.y + s.h - 0.15) * ts;
        const playerBehindStructure =
          s.kind !== 'fountain' &&
          s.kind !== 'ferry_boat' &&
          p.py < s.y + s.h - 0.15 &&
          p.py >= s.y - 0.5 &&
          p.px >= s.x - 0.5 &&
          p.px <= s.x + s.w - 0.5;
        drawables.push({
          sortY,
          draw: () => {
            const bc = getBuildingCanvas(s.kind, s.w, s.h, animFrame, isLitNight);
            if (playerBehindStructure) ctx.globalAlpha = 0.78;
            ctx.drawImage(bc, s.x * ts, s.y * ts, s.w * ts, s.h * ts);
            if (playerBehindStructure) ctx.globalAlpha = 1;
          },
        });
      }

      const foregroundProps: typeof map.props = [];
      for (const pr of map.props) {
        if (pr.foreground) {
          foregroundProps.push(pr);
          continue;
        }
        const isTallCanopy =
          pr.kind === 'tree_oak' ||
          pr.kind === 'tree_sakura' ||
          pr.kind === 'tree_palm' ||
          pr.kind === 'tree_pine';
        const playerBehindTree =
          isTallCanopy && p.py < pr.y && p.py >= pr.y - 2 && Math.abs(p.px - pr.x) <= 1.1;
        drawables.push({
          sortY: (pr.y + 0.9) * ts,
          draw: () => {
            const pc = getPropCanvas(pr.kind, animFrame);
            const dx = Math.round((pr.x + 0.5) * ts - pc.anchorX * scale);
            const dy = Math.round((pr.y + 1) * ts - pc.anchorY * scale);
            if (playerBehindTree) ctx.globalAlpha = 0.78;
            ctx.drawImage(pc.canvas, dx, dy, pc.canvas.width * scale, pc.canvas.height * scale);
            if (playerBehindTree) ctx.globalAlpha = 1;
          },
        });
      }

      const [fdx, fdy] = DIR_VEC[p.facing];
      const ftx = p.tileX + fdx;
      const fty = p.tileY + fdy;

      const spriteIntScale = scale === 3 ? 2 : 1;
      const spriteW = 36 * spriteIntScale;
      const spriteH = 48 * spriteIntScale;
      const spriteOffX = Math.round((ts - spriteW) / 2);

      for (let i = 0; i < npcsRef.current.length; i++) {
        const n = npcsRef.current[i];
        const npcBreath = !n.moving && Math.floor((now + i * 240) / 680) % 2 === 1;
        drawables.push({
          sortY: (n.py + 0.95) * ts,
          draw: () => {
            const sprite = getOverworldSprite(
              n.def.appearance,
              n.facing,
              n.walkFrame,
              false,
              npcBreath
            );
            const sx = Math.round(n.px * ts);
            const sy = Math.round((n.py + 1) * ts - spriteH);
            ctx.fillStyle = 'rgba(10, 15, 28, 0.34)';
            ctx.beginPath();
            ctx.ellipse(
              sx + Math.round(ts / 2),
              Math.round((n.py + 0.92) * ts),
              8 * scale,
              3 * scale,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.drawImage(sprite, sx + spriteOffX, sy, spriteW, spriteH);

            const hasQuest = n.def.hasQuestMark?.(
              curSave.flags,
              curSave.story?.chapter ?? curSave.storyChapter
            );
            const isFacing =
              !overlayOpenRef.current &&
              ((n.x === ftx && n.y === fty) ||
                (ftx >= 0 &&
                  fty >= 0 &&
                  ftx < map.width &&
                  fty < map.height &&
                  map.tiles[fty][ftx] === 'desk_wood' &&
                  n.x === ftx + fdx &&
                  n.y === fty + fdy));

            const hasDuelDialogue = Object.values(n.def.dialogue).some((d) =>
              Boolean(d.openShowcaseOpponent)
            );
            const canDuelNear = hasDuelDialogue && Math.hypot(n.x - p.tileX, n.y - p.tileY) <= 3;
            if (isFacing || hasQuest || canDuelNear) {
              const floatY = sy - 12 * scale + Math.round(Math.sin(now / 240) * 1.6) * scale;
              drawPixelBubble(
                ctx,
                sx + Math.round(ts / 2),
                floatY,
                scale,
                isFacing ? 'E' : hasQuest ? '!' : '★',
                isFacing ? '#f6f2e2' : hasQuest ? '#c9232c' : '#1b3b66',
                isFacing ? '#142342' : hasQuest ? '#ffffff' : '#fff0a8'
              );
            }
          },
        });
      }

      // Player sprite (with subtle idle breathing + Duel Bike riding!)
      drawables.push({
        sortY: (p.py + 0.96) * ts,
        draw: () => {
          const sprite = getOverworldSprite(
            curSave.player.appearance,
            p.facing,
            p.walkFrame,
            p.running || isBiking,
            !p.moving && !isBiking && idleBreath
          );
          const sx = Math.round(p.px * ts);
          const bikeBob = isBiking && p.moving && p.walkFrame % 2 === 1 ? -scale : 0;
          const sy = Math.round((p.py + 1) * ts - spriteH) - (isBiking ? 3 * scale : 0) + bikeBob;
          ctx.fillStyle = 'rgba(10, 15, 28, 0.38)';
          ctx.beginPath();
          ctx.ellipse(
            sx + Math.round(ts / 2),
            Math.round((p.py + 0.92) * ts),
            (isBiking ? 10 : 8) * scale,
            (isBiking ? 3.5 : 3) * scale,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          if (isBiking) {
            const turbo = curSave.bikeOwned === 'turbo_bike';
            const frameMain = turbo ? '#0284c7' : '#dc2626';
            const frameHi = turbo ? '#38bdf8' : '#f87171';
            const tireBase = Math.round((p.py + 0.9) * ts) + bikeBob;
            const cx = sx + Math.round(ts / 2);

            if (p.facing === 'left' || p.facing === 'right') {
              const dirSign = p.facing === 'right' ? 1 : -1;
              // Rear & front wheels
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(cx - 8 * scale, tireBase - 5 * scale, 5 * scale, 5 * scale);
              ctx.fillRect(cx + 3 * scale, tireBase - 5 * scale, 5 * scale, 5 * scale);
              ctx.fillStyle = turbo ? '#38bdf8' : '#cbd5e1';
              ctx.fillRect(cx - 7 * scale, tireBase - 4 * scale, 3 * scale, 3 * scale);
              ctx.fillRect(cx + 4 * scale, tireBase - 4 * scale, 3 * scale, 3 * scale);
              // Frame & fork
              ctx.fillStyle = frameMain;
              ctx.fillRect(cx - 6 * scale, tireBase - 7 * scale, 12 * scale, 2 * scale);
              ctx.fillRect(cx + dirSign * 4 * scale, tireBase - 10 * scale, 2 * scale, 5 * scale);
              ctx.fillStyle = frameHi;
              ctx.fillRect(cx - 5 * scale, tireBase - 7 * scale, 10 * scale, scale);
              // Handlebars & headlight
              ctx.fillStyle = '#1e293b';
              ctx.fillRect(cx + dirSign * 3 * scale, tireBase - 11 * scale, 4 * scale, scale);
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(cx + dirSign * 6 * scale, tireBase - 10 * scale, 2 * scale, 2 * scale);
            } else {
              // Front / back tire & wide handlebars
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(cx - 2 * scale, tireBase - 6 * scale, 4 * scale, 6 * scale);
              ctx.fillStyle = turbo ? '#38bdf8' : '#94a3b8';
              ctx.fillRect(cx - scale, tireBase - 5 * scale, 2 * scale, 4 * scale);
              ctx.fillStyle = frameMain;
              ctx.fillRect(cx - 3 * scale, tireBase - 9 * scale, 6 * scale, 3 * scale);
              ctx.fillStyle = '#1e293b';
              ctx.fillRect(cx - 6 * scale, tireBase - 11 * scale, 12 * scale, 2 * scale);
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(cx - scale, tireBase - 10 * scale, 2 * scale, 2 * scale);
            }
          }

          ctx.drawImage(sprite, sx + spriteOffX, sy, spriteW, spriteH);
        },
      });

      drawables.sort((a, b) => a.sortY - b.sortY);
      for (const d of drawables) d.draw();

      // Layer 3: Foreground overhang props (vines, arches, canopy arches drawn OVER player & NPCs)
      for (const pr of foregroundProps) {
        const pc = getPropCanvas(pr.kind, animFrame);
        const dx = Math.round((pr.x + 0.5) * ts - pc.anchorX * scale);
        const dy = Math.round((pr.y + 1) * ts - pc.anchorY * scale);
        ctx.drawImage(pc.canvas, dx, dy, pc.canvas.width * scale, pc.canvas.height * scale);
      }

      // Facing prop or building/structure [E] prompt bubble
      if (!overlayOpenRef.current) {
        const hitNpcFacing = npcsRef.current.some((n) => n.x === ftx && n.y === fty);
        if (!hitNpcFacing) {
          const hitProp = map.props.find((pr) => pr.interactId && pr.x === ftx && pr.y === fty);
          if (hitProp) {
            const pxCenter = (hitProp.x + 0.5) * ts;
            const pyTop = hitProp.y * ts - 13 * scale + Math.round(Math.sin(now / 240) * 1.6) * scale;
            drawPixelBubble(ctx, pxCenter, pyTop, scale, 'E', '#f6f2e2', '#142342');
          } else if (findFacingStructure(map, ftx, fty)) {
            const pxCenter = (ftx + 0.5) * ts;
            const pyTop = fty * ts - 13 * scale + Math.round(Math.sin(now / 240) * 1.6) * scale;
            drawPixelBubble(ctx, pxCenter, pyTop, scale, 'E', '#fef08a', '#142342');
          }
        }
      }

      // Animated Dungeon, Temple, Lab, Stadium & Underground ambient glow halos
      {
        const pulse = 0.24 + 0.14 * Math.sin(now / 380);
        for (const pr of map.props) {
          if (
            pr.kind !== 'shadow_altar' &&
            pr.kind !== 'underground_ring' &&
            pr.kind !== 'black_market_stall' &&
            pr.kind !== 'trapdoor_stairs' &&
            pr.kind !== 'rune_pedestal' &&
            pr.kind !== 'lab_console' &&
            pr.kind !== 'holo_projector' &&
            pr.kind !== 'stadium_spotlight'
          ) {
            continue;
          }
          const gx = (pr.x + 0.5) * ts;
          const gy = (pr.y + 0.38) * ts;
          const rad =
            (pr.kind === 'underground_ring' || pr.kind === 'stadium_spotlight' ? 56 : 40) * scale;
          const g = ctx.createRadialGradient(gx, gy, 2 * scale, gx, gy, rad);
          if (pr.kind === 'shadow_altar' || pr.kind === 'rune_pedestal') {
            g.addColorStop(0, `rgba(168, 85, 247, ${pulse + 0.14})`);
            g.addColorStop(1, 'rgba(168, 85, 247, 0)');
          } else if (pr.kind === 'underground_ring') {
            g.addColorStop(0, `rgba(239, 68, 68, ${pulse})`);
            g.addColorStop(1, 'rgba(239, 68, 68, 0)');
          } else if (pr.kind === 'stadium_spotlight') {
            g.addColorStop(0, `rgba(253, 224, 71, ${pulse + 0.1})`);
            g.addColorStop(1, 'rgba(253, 224, 71, 0)');
          } else {
            g.addColorStop(0, `rgba(56, 189, 248, ${pulse + 0.08})`);
            g.addColorStop(1, 'rgba(56, 189, 248, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(gx, gy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sunset / Evening / Night warm lamp-post, campfire, torch, crystal halos & rotating lighthouse beacon
      const isDuskOrNight =
        curSave.settings.timeOfDay === 'sunset' ||
        curSave.settings.timeOfDay === 'evening' ||
        curSave.settings.timeOfDay === 'night';
      if (!map.isInterior && isDuskOrNight) {
        const alpha =
          curSave.settings.timeOfDay === 'night'
            ? 0.36
            : curSave.settings.timeOfDay === 'evening'
              ? 0.28
              : 0.17;
        for (const pr of map.props) {
          if (
            pr.kind === 'lamp_post' ||
            pr.kind === 'streetlamp_glow' ||
            pr.kind === 'campfire' ||
            pr.kind === 'torch_stand'
          ) {
            const lx = (pr.x + 0.5) * ts;
            const ly =
              pr.kind === 'campfire'
                ? (pr.y + 0.45) * ts
                : (pr.y + 0.1) * ts - 22 * scale;
            const rad = (pr.kind === 'campfire' ? 52 : 46) * scale;
            const g = ctx.createRadialGradient(lx, ly, 2 * scale, lx, ly, rad);
            g.addColorStop(0, pr.kind === 'campfire' ? `rgba(251, 146, 60, ${alpha})` : `rgba(254, 240, 138, ${alpha})`);
            g.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(lx, ly, rad, 0, Math.PI * 2);
            ctx.fill();
          } else if (pr.kind === 'crystal_cluster' || pr.kind === 'portal_stone') {
            const cx = (pr.x + 0.5) * ts;
            const cy = (pr.y + 0.4) * ts;
            const rad = 40 * scale;
            const g = ctx.createRadialGradient(cx, cy, 2 * scale, cx, cy, rad);
            g.addColorStop(0, `rgba(192, 132, 252, ${alpha})`);
            g.addColorStop(1, 'rgba(192, 132, 252, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, rad, 0, Math.PI * 2);
            ctx.fill();
          } else if (pr.kind === 'lighthouse') {
            // Rotating warm beacon cone sweeping over the harbor
            const bx = (pr.x + 1.0) * ts;
            const by = (pr.y + 1.0) * ts - 48 * scale;
            const angle = (now / 2600) % (Math.PI * 2);
            const spread = 0.24;
            const len = 148 * scale;
            const beamAlpha = curSave.settings.timeOfDay === 'night' ? 0.34 : 0.18;

            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(angle);
            const coneGrad = ctx.createLinearGradient(0, 0, len, 0);
            coneGrad.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha})`);
            coneGrad.addColorStop(0.65, `rgba(253, 224, 71, ${beamAlpha * 0.42})`);
            coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, len, -spread, spread);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            // Soft lantern halo
            const haloRad = 34 * scale;
            const hg = ctx.createRadialGradient(bx, by, 2 * scale, bx, by, haloRad);
            hg.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha * 1.4})`);
            hg.addColorStop(1, 'rgba(254, 249, 195, 0)');
            ctx.fillStyle = hg;
            ctx.beginPath();
            ctx.arc(bx, by, haloRad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Soft screen glow halos for vending machines & info kiosks (interior always, exterior dusk/night)
      if (map.isInterior || isDuskOrNight) {
        const glowAlpha = map.isInterior
          ? 0.16
          : curSave.settings.timeOfDay === 'night'
            ? 0.28
            : 0.14;
        for (const pr of map.props) {
          if (pr.kind !== 'vending_machine' && pr.kind !== 'info_kiosk') continue;
          const gx = (pr.x + 0.5) * ts;
          const gy = (pr.y + 0.35) * ts - (pr.kind === 'vending_machine' ? 10 : 8) * scale;
          const rad = (pr.kind === 'vending_machine' ? 30 : 28) * scale;
          const g = ctx.createRadialGradient(gx, gy, 2 * scale, gx, gy, rad);
          if (pr.kind === 'info_kiosk') {
            g.addColorStop(0, `rgba(56, 189, 248, ${glowAlpha})`);
            g.addColorStop(1, 'rgba(56, 189, 248, 0)');
          } else {
            g.addColorStop(0, `rgba(253, 224, 71, ${glowAlpha})`);
            g.addColorStop(0.5, `rgba(96, 165, 250, ${glowAlpha * 0.5})`);
            g.addColorStop(1, 'rgba(96, 165, 250, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(gx, gy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      // Golden Morning / Sunset Sunlit Diagonal Shafts (outdoors in clear/breeze/wind)
      if (
        !map.isInterior &&
        !rainyNow &&
        weather !== 'overcast' &&
        weather !== 'fog' &&
        (tod === 'early_morning' || tod === 'morning' || tod === 'afternoon' || tod === 'sunset')
      ) {
        const rayColor =
          tod === 'sunset' ? 'rgba(251, 146, 60, 0.08)' : 'rgba(254, 249, 195, 0.07)';
        ctx.fillStyle = rayColor;
        for (let r = 0; r < 3; r++) {
          const rx = ((r * 290 + Math.sin(now / 3000 + r) * 35) % Math.max(400, canvas.width));
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 95, 0);
          ctx.lineTo(rx + 255, canvas.height);
          ctx.lineTo(rx + 125, canvas.height);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Drifting coastal seagulls gliding over Academy Harbor in non-rainy daytime
      if (
        !map.isInterior &&
        map.id === 'academy_harbor' &&
        !rainyNow &&
        weather !== 'fog' &&
        curSave.settings.timeOfDay !== 'night'
      ) {
        const birdCount = 4;
        for (let b = 0; b < birdCount; b++) {
          const speed = 22 + (b % 3) * 8;
          const spanW = canvas.width + 120;
          const bx = (((now / 1000) * speed + b * 270) % spanW) - 60;
          const by =
            ((b * 117 + 72) % Math.max(160, Math.floor(canvas.height * 0.62))) +
            Math.sin(now / 650 + b * 2.1) * 10;
          const flap = Math.floor(now / 260 + b * 1.4) % 2 === 0;
          const s = Math.max(2, Math.floor(scale * 0.9));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
          ctx.fillRect(Math.floor(bx) + s * 2, Math.floor(by) + s * 10, s * 4, s);
          ctx.fillStyle = curSave.settings.timeOfDay === 'sunset' ? '#fef3c7' : '#f8fafc';
          if (flap) {
            ctx.fillRect(Math.floor(bx), Math.floor(by) - s, s * 2, s);
            ctx.fillRect(Math.floor(bx) + s * 2, Math.floor(by), s * 2, s);
            ctx.fillRect(Math.floor(bx) + s * 4, Math.floor(by) - s, s * 2, s);
          } else {
            ctx.fillRect(Math.floor(bx), Math.floor(by) + s, s * 2, s);
            ctx.fillRect(Math.floor(bx) + s * 2, Math.floor(by), s * 2, s);
            ctx.fillRect(Math.floor(bx) + s * 4, Math.floor(by) + s, s * 2, s);
          }
        }
      }

      // Atmospheric outdoor weather particles (all 9 weather types)
      if (!map.isInterior) {
        const isNightNow = curSave.settings.timeOfDay === 'night' || curSave.settings.timeOfDay === 'evening';
        if (rainyNow) {
          const dropCount = weather === 'rain' ? 78 : 132;
          const windX = weather === 'storm' ? -185 : -115;
          const fallY = weather === 'rain' ? 430 : 540;
          const tSec = now / 1000;
          const w = canvas.width + 80;
          const h = canvas.height + 60;
          ctx.fillStyle = isNightNow ? 'rgba(147, 197, 253, 0.45)' : 'rgba(224, 242, 254, 0.58)';
          for (let i = 0; i < dropCount; i++) {
            const seedX = (i * 197.3) % w;
            const seedY = (i * 131.7) % h;
            const rx = (((seedX + tSec * windX * (0.85 + (i % 3) * 0.14)) % w) + w) % w - 40;
            const ry = (((seedY + tSec * fallY * (0.85 + (i % 4) * 0.1)) % h) + h) % h - 30;
            const sx = Math.floor(rx);
            const sy = Math.floor(ry);
            ctx.fillRect(sx + 2, sy, 2, 5);
            ctx.fillRect(sx, sy + 5, 2, 5);
            ctx.fillRect(sx - 2, sy + 10, 2, 4);
          }
          ctx.fillStyle = isNightNow ? 'rgba(186, 230, 253, 0.35)' : 'rgba(240, 249, 255, 0.52)';
          for (let r = 0; r < 16; r++) {
            const cycle = (now / 400 + r * 0.37) % 1;
            if (cycle > 0.45) continue;
            const bucket = Math.floor(now / 400 + r * 0.37);
            const spx = Math.floor((bucket * 173 + r * 293) % Math.max(1, canvas.width));
            const spy = Math.floor((bucket * 97 + r * 211) % Math.max(1, canvas.height));
            const rad = cycle < 0.22 ? 3 : 6;
            ctx.fillRect(spx - rad, spy, rad * 2, 2);
            ctx.fillRect(spx - rad + 2, spy - 2, 2, 2);
            ctx.fillRect(spx + rad - 4, spy - 2, 2, 2);
          }
          // Periodic soft lightning flash during thunderstorms
          if (weather === 'storm') {
            const flashPhase = (now % 5400);
            if (flashPhase < 90 || (flashPhase > 150 && flashPhase < 210)) {
              ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
          }
        } else if (weather === 'wind') {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
          const tSec = now / 1000;
          for (let i = 0; i < 24; i++) {
            const wx = (((i * 193 + tSec * (260 + (i % 3) * 60)) % (canvas.width + 120))) - 60;
            const wy = ((i * 89 + Math.sin(tSec * 2 + i) * 18) % Math.max(1, canvas.height));
            ctx.fillRect(Math.floor(wx), Math.floor(wy), 14 + (i % 3) * 6, 2);
          }
        } else if (weather === 'fog') {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
          const drift = Math.sin(now / 3200) * 40;
          for (let f = 0; f < 5; f++) {
            const fy = Math.floor(((f + 0.5) / 5) * canvas.height);
            ctx.fillRect(Math.floor(drift - 60), fy - 24, canvas.width + 120, 44);
          }
        } else if (weather === 'breeze' || weather === 'clear' || weather === 'cloudy' || isNightNow) {
          const moteLimit = weather === 'breeze' || isNightNow ? motes.length : 10;
          for (let i = 0; i < moteLimit; i++) {
            const mt = motes[i];
            mt.x = (mt.x + mt.vx * (isNightNow ? 0.45 : 1) * dt) % canvas.width;
            mt.y = (mt.y + (isNightNow ? Math.sin(now / 700 + i) * 14 : mt.vy) * dt + canvas.height) % canvas.height;
            if (isNightNow) {
              const pulse = 0.25 + 0.65 * Math.abs(Math.sin(now / 520 + i * 1.7));
              ctx.globalAlpha = pulse;
              ctx.fillStyle = '#fde68a';
              ctx.fillRect(Math.floor(mt.x), Math.floor(mt.y), scale + 1, scale + 1);
              ctx.globalAlpha = pulse * 0.3;
              ctx.fillRect(Math.floor(mt.x) - scale, Math.floor(mt.y) - scale, (scale + 1) * 2, (scale + 1) * 2);
            } else {
              ctx.globalAlpha = 0.58;
              ctx.fillStyle = mt.color;
              ctx.fillRect(Math.floor(mt.x), Math.floor(mt.y), scale + 1, scale);
            }
          }
          ctx.globalAlpha = 1;
        }
      }

      // Biome-specific ambient atmospheric particles (embers, spirit wisps, holo motes, indoor window dust)
      if (map.id === 'volcano_ridge') {
        const tSec = now / 1000;
        for (let i = 0; i < 20; i++) {
          const ex = ((i * 193 + Math.sin(tSec * 1.4 + i) * 24) % Math.max(1, canvas.width) + canvas.width) % Math.max(1, canvas.width);
          const ey = (((canvas.height - ((tSec * (32 + (i % 4) * 10) + i * 73) % Math.max(1, canvas.height))) + canvas.height) % Math.max(1, canvas.height));
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(253, 224, 71, 0.68)';
          ctx.fillRect(Math.floor(ex), Math.floor(ey), scale, scale);
        }
      } else if (
        map.id === 'spirit_cavern' ||
        map.id === 'misty_spirit_isle' ||
        map.id === 'shadow_sanctum' ||
        map.id === 'obsidian_temple_b1' ||
        map.id === 'obsidian_temple_sanctum'
      ) {
        const tSec = now / 1000;
        for (let i = 0; i < 16; i++) {
          const wx = ((i * 157 + tSec * (10 + (i % 3) * 6)) % Math.max(1, canvas.width));
          const wy = ((i * 113 + Math.sin(tSec * 1.1 + i) * 18) % Math.max(1, canvas.height) + canvas.height) % Math.max(1, canvas.height);
          const pulse = 0.28 + 0.45 * Math.abs(Math.sin(tSec * 2 + i));
          ctx.fillStyle = i % 2 === 0 ? `rgba(192, 132, 252, ${pulse.toFixed(2)})` : `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
          ctx.fillRect(Math.floor(wx), Math.floor(wy), scale + 1, scale + 1);
        }
      } else if (map.id === 'abandoned_lab_f1' || map.id === 'abandoned_lab_vault') {
        const tSec = now / 1000;
        for (let i = 0; i < 14; i++) {
          const lx = ((i * 179) % Math.max(1, canvas.width));
          const ly = (((canvas.height - ((tSec * 24 + i * 89) % Math.max(1, canvas.height))) + canvas.height) % Math.max(1, canvas.height));
          ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
          ctx.fillRect(Math.floor(lx), Math.floor(ly), scale, scale * 2);
        }
      } else if (map.isInterior) {
        const tSec = now / 1000;
        for (let i = 0; i < 12; i++) {
          const dx = ((i * 149 + Math.sin(tSec * 0.6 + i) * 16) % Math.max(1, canvas.width) + canvas.width) % Math.max(1, canvas.width);
          const dy = ((i * 97 + tSec * 7) % Math.max(1, canvas.height));
          ctx.fillStyle = 'rgba(254, 249, 195, 0.25)';
          ctx.fillRect(Math.floor(dx), Math.floor(dy), Math.max(2, scale - 1), Math.max(2, scale - 1));
        }
      }

      // Weather slate tint (cloudy / overcast / fog / rain / heavy_rain / storm)
      if (!map.isInterior) {
        if (weather === 'storm' || weather === 'heavy_rain') {
          ctx.fillStyle = 'rgba(12, 24, 52, 0.28)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (weather === 'rain') {
          ctx.fillStyle = 'rgba(15, 32, 62, 0.22)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (weather === 'overcast') {
          ctx.fillStyle = 'rgba(71, 85, 105, 0.16)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (weather === 'cloudy') {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.08)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (weather === 'fog') {
          ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }

      const tint = !map.isInterior ? TIME_OVERLAY[curSave.settings.timeOfDay] : null;
      if (tint) {
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      if (
        map.id === 'underground_vault' ||
        map.id === 'underground_colosseum' ||
        map.id === 'shadow_sanctum' ||
        map.id === 'obsidian_temple_b1' ||
        map.id === 'obsidian_temple_sanctum' ||
        map.id === 'abandoned_lab_f1' ||
        map.id === 'abandoned_lab_vault'
      ) {
        const vGrad = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          Math.min(canvas.width, canvas.height) * 0.25,
          canvas.width / 2,
          canvas.height / 2,
          Math.max(canvas.width, canvas.height) * 0.72
        );
        vGrad.addColorStop(0, 'rgba(15, 10, 32, 0)');
        vGrad.addColorStop(
          1,
          map.id === 'shadow_sanctum' || map.id === 'obsidian_temple_sanctum'
            ? 'rgba(46, 10, 74, 0.54)'
            : 'rgba(6, 10, 24, 0.45)'
        );
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [isBlocked, triggerWarp, showToast]);

  const dispatchDialogueAction = (action?: DialogueAction) => {
    if (!action) return false;
    setActiveDialogue(null);
    if (action.openBoutique) {
      setBoutiqueOpen(true);
      return true;
    }
    if (action.openCardShop) {
      setCardShopOpen(true);
      return true;
    }
    if (action.openDormBed) {
      setDormBedOpen(true);
      return true;
    }
    if (action.openDormDesk) {
      setAcademyRequest({ kind: 'dorm_desk' });
      return true;
    }
    if (action.openEntranceExam) {
      setAcademyRequest({ kind: 'entrance_exam' });
      return true;
    }
    if (action.startCrowlerEscort) {
      const cur = saveRef.current;
      if (cur.settings.autoSkipCutscenes || cur.settings.speedrunMode) {
        const p = playerRef.current;
        p.mapId = 'academy_classroom';
        p.tileX = 11;
        p.tileY = 7;
        p.px = 11;
        p.py = 7;
        p.facing = 'up';
        cameraRef.current.ready = false;
        initNpcsForMap('academy_classroom');
        const visited: MapId[] = cur.visitedMaps.includes('academy_classroom')
          ? cur.visitedMaps
          : [...cur.visitedMaps, 'academy_classroom'];
        onSaveChange({
          ...cur,
          position: { mapId: 'academy_classroom', x: 11, y: 7, facing: 'up' },
          visitedMaps: visited,
        });
        setAcademyRequest({ kind: 'entrance_exam' });
        return true;
      }
      const p = playerRef.current;
      escortRef.current = {
        active: true,
        phase: 'lobby_walk',
        elapsed: 0,
        stepAcc: 0,
        startPx: p.tileX,
        startPy: p.tileY,
      };
      setEscorting(true);
      setEscortCaption('DR. CROWLER: Follow me to Lecture Hall 101 for your Entrance Exam!');
      return true;
    }
    if (action.openClassroom) {
      setAcademyRequest({
        kind: 'classroom',
        subjectId: action.openClassroom.subjectId,
        mode: action.openClassroom.mode,
        examId: action.openClassroom.examId,
      });
      return true;
    }
    if (action.openFastTravel) {
      setFastTravelOpen(true);
      return true;
    }
    if (action.openUnderground) {
      setUndergroundTab(action.openUnderground);
      return true;
    }
    if (action.openTournamentCircuit) {
      setTournamentOpen(true);
      return true;
    }
    if (action.openSpectatorMode) {
      setSpectatorOpen(true);
      return true;
    }
    if (action.openGiftDrawer) {
      setPdaInitialTab('social');
      setPdaFocusNpcId(action.openGiftDrawer);
      setPdaOpen(true);
      return true;
    }
    if (action.warpTo) {
      const wp = action.warpTo;
      triggerWarp(wp.mapId, wp.x, wp.y, wp.facing ?? 'down');
      return true;
    }
    if (action.launchStoryDuel) {
      pendingPostGameContractRef.current = null;
      setActiveDuelNpcId(action.launchStoryDuel);
      return true;
    }
    if (action.endingTriggered) {
      const cur = saveRef.current;
      const isSpeedrun = Boolean(cur.speedrun?.enabled || cur.settings.speedrunMode);
      const earnedTitle =
        cur.competitive?.equippedTitle ??
        (action.endingTriggered === 'synthesis_reconciled'
          ? 'Architect of Honest Play'
          : action.endingTriggered === 'bastion_covenant'
            ? 'Warden of the Unbound Covenant'
            : 'Duelist Unbound');
      recordStoryCampaignClear(
        isSpeedrun,
        cur.speedrun?.runElapsedSeconds ?? cur.playTimeSeconds,
        cur.speedrun?.splits ?? [],
        earnedTitle
      );
      setEndingModalOpen(true);
      return true;
    }
    return false;
  };

  const handleDialogueAdvance = (
    nextId: string | null | undefined,
    choice?: DialogueChoice
  ) => {
    if (!activeDialogue) return;
    let cur = saveRef.current;
    const node = activeDialogue.map[activeDialogue.nodeId];
    let pendingAction: DialogueAction | undefined;

    if (node?.effect) {
      const res = applyDialogueEffect(node.effect, cur);
      cur = res.next;
      if (res.action) pendingAction = { ...pendingAction, ...res.action };
      if (res.toast) {
        audio.reward();
        showToast(res.toast);
      }
    }
    if (choice?.effect) {
      const res = applyDialogueEffect(choice.effect, cur);
      cur = res.next;
      if (res.action) pendingAction = { ...pendingAction, ...res.action };
      if (res.toast) {
        audio.reward();
        showToast(res.toast);
      }
    }
    if (cur !== saveRef.current) {
      saveRef.current = cur;
      onSaveChange(cur);
      saveToSlot(AUTO_SLOT, cur);
      checkNewUnlocks(cur);
    }

    if (dispatchDialogueAction(pendingAction)) return;

    if (nextId && activeDialogue.map[nextId]) {
      setActiveDialogue({ ...activeDialogue, nodeId: nextId });
    } else {
      setActiveDialogue(null);
      if (node?.openShowcaseOpponent) {
        if (node.openShowcaseOpponent.startsWith('bounty_target:')) {
          const [, contractId, stageStr] = node.openShowcaseOpponent.split(':');
          const contract = BOUNTY_CONTRACTS.find((c) => c.id === contractId);
          const stage = contract?.stages.find((st) => st.stage === Number(stageStr));
          if (contract && stage) {
            setActiveUndergroundDuel({ kind: 'bounty', contract, stage });
          }
        } else {
          setActiveDuelNpcId(node.openShowcaseOpponent);
        }
      }
    }
  };

  const handleSkipCutscene = () => {
    if (!activeDialogue) return;
    let cur = saveRef.current;
    let cursorId: string | null | undefined = activeDialogue.nodeId;
    let pendingAction: DialogueAction | undefined;

    for (let steps = 0; steps < 32 && cursorId; steps++) {
      const curNode: DialogueNode | undefined = activeDialogue.map[cursorId];
      if (!curNode) break;
      if (curNode.effect) {
        const res = applyDialogueEffect(curNode.effect, cur);
        cur = res.next;
        if (res.action) pendingAction = { ...pendingAction, ...res.action };
      }
      if (pendingAction) break;
      const nextKey: string | null | undefined = curNode.nextId;
      if (!nextKey || !activeDialogue.map[nextKey]) {
        cursorId = null;
        break;
      }
      const nextNode: DialogueNode = activeDialogue.map[nextKey];
      const nextChoices = (nextNode.choices ?? []).filter((c) => evaluateCondition(c.condition, cur));
      if (nextChoices.length > 0 || nextNode.openShowcaseOpponent || !nextNode.nextId) {
        cursorId = nextKey;
        break;
      }
      cursorId = nextKey;
    }

    if (cur !== saveRef.current) {
      onSaveChange(cur);
      checkNewUnlocks(cur);
    }
    if (dispatchDialogueAction(pendingAction)) return;

    if (cursorId && activeDialogue.map[cursorId]) {
      setActiveDialogue({ ...activeDialogue, nodeId: cursorId });
    } else {
      setActiveDialogue(null);
    }
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    const nextSettings = { ...save.settings, ...patch };
    audio.configure(nextSettings);
    const prefs = loadAudioPreferences();
    saveAudioPreferences({
      ...prefs,
      bgmEnabled: nextSettings.bgmEnabled,
      sfxEnabled: nextSettings.sfxEnabled,
      bgmVolume: nextSettings.bgmVolume,
      sfxVolume: nextSettings.sfxVolume,
      textSpeed: nextSettings.textSpeed,
      showTouchControls: nextSettings.showTouchControls,
      lcdScanlines: Boolean(nextSettings.lcdScanlines),
      speedrunMode: Boolean(nextSettings.speedrunMode),
      autoSkipCutscenes: Boolean(nextSettings.autoSkipCutscenes),
    });

    let nextAcademic = save.academic;
    if (patch.timeOfDay !== undefined) {
      const m = getMap(save.position.mapId);
      audio.startBgm(getTrackForLocation(save.position.mapId, m.isInterior, patch.timeOfDay));
      nextAcademic = {
        ...nextAcademic,
        minuteOfDay: timeOfDayToMinute(patch.timeOfDay),
      };
    }
    if (patch.weather !== undefined) {
      nextAcademic = {
        ...nextAcademic,
        weather: patch.weather,
      };
    }
    const nextSpeedrun =
      patch.speedrunMode !== undefined
        ? {
            ...(save.speedrun ?? { enabled: false, runElapsedSeconds: 0, splits: [] }),
            enabled: patch.speedrunMode,
          }
        : save.speedrun;

    onSaveChange({
      ...save,
      academic: nextAcademic,
      speedrun: nextSpeedrun,
      settings: nextSettings,
    });
  };

  const cycleTimeOfDay = () => {
    const order: TimeOfDay[] = [
      'early_morning',
      'morning',
      'midday',
      'afternoon',
      'sunset',
      'evening',
      'night',
    ];
    const idx = order.indexOf(save.settings.timeOfDay);
    const next = order[(idx + 1) % order.length];
    audio.cursor();
    handleUpdateSettings({ timeOfDay: next });
    showToast(`Time: ${formatTimePhaseLabel(next)} (${formatGameClock(timeOfDayToMinute(next))})`);
  };

  const cycleWeather = () => {
    const order: WeatherId[] = [
      'clear',
      'breeze',
      'cloudy',
      'overcast',
      'fog',
      'wind',
      'rain',
      'heavy_rain',
      'storm',
    ];
    const cur = save.academic?.weather ?? save.settings.weather ?? 'breeze';
    const idx = order.indexOf(cur);
    const next = order[(idx + 1) % order.length];
    audio.cursor();
    handleUpdateSettings({ weather: next });
    showToast(`Weather: ${formatWeatherLabel(next)}`);
  };

  const showPad =
    save.settings.showTouchControls === 'always' ||
    (save.settings.showTouchControls === 'auto' && isTouchDevice);

  const curMap = getMap(save.position.mapId);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1326]">
      <canvas ref={canvasRef} className="block w-full h-full pixelated" />

      {/* Optional subtle GBA LCD scanlines overlay */}
      {save.settings.lcdScanlines && (
        <div className="fixed inset-0 z-10 gba-lcd-overlay" />
      )}

      {/* Retro GBA Stepped Horizontal Shutter Map Warp Transition */}
      <div
        className="fixed inset-x-0 top-0 z-30 bg-[#070c17] pointer-events-none transition-transform duration-200"
        style={{
          height: '51%',
          transform: wipeOpen ? 'translateY(0%)' : 'translateY(-102%)',
        }}
      />
      <div
        className="fixed inset-x-0 bottom-0 z-30 bg-[#070c17] pointer-events-none transition-transform duration-200"
        style={{
          height: '51%',
          transform: wipeOpen ? 'translateY(0%)' : 'translateY(102%)',
        }}
      />

      {/* FireRed/Emerald-style Area Entry Plaque */}
      <div
        key={banner.key}
        className="fixed top-16 left-3 z-20 pointer-events-none animate-area-banner"
      >
        <div className="gba-hud-frame overflow-hidden">
          <div className="bg-[#26568f] px-3.5 py-1 border-b-2 border-[#142342] flex items-center gap-2">
            <span className="gba-rivet" aria-hidden="true" />
            <span className="font-pixel text-[11px] sm:text-xs text-[#fff0a8]">
              {banner.name}
            </span>
          </div>
          <div className="px-3.5 py-1 text-[10px] font-bold text-[#334155]">
            {banner.subtitle}
          </div>
        </div>
      </div>

      {/* Reward / Unlock Toast */}
      {toast && (
        <div className="fixed top-16 right-3 z-30 pointer-events-none">
          <div className="gba-hud-frame px-3.5 py-2 text-xs font-pixel text-[#15803d]">
            ★ {toast}
          </div>
        </div>
      )}

      {/* Dr. Crowler Escort Cutscene Banner */}
      {escorting && escortCaption && (
        <div className="fixed bottom-6 inset-x-0 z-30 flex justify-center px-4">
          <div className="gba-frame px-4 py-2.5 flex items-center gap-3 max-w-xl w-full justify-between">
            <span className="font-pixel text-[10px] sm:text-xs text-[#1b3b66]">
              {escortCaption}
            </span>
            <button
              onClick={() => {
                escortRef.current.active = false;
                const p = playerRef.current;
                p.mapId = 'academy_classroom';
                p.tileX = 11;
                p.tileY = 7;
                p.px = 11;
                p.py = 7;
                p.facing = 'up';
                p.walkFrame = 0;
                cameraRef.current.ready = false;
                initNpcsForMap('academy_classroom');
                const cur = saveRef.current;
                const visited: MapId[] = cur.visitedMaps.includes('academy_classroom')
                  ? cur.visitedMaps
                  : [...cur.visitedMaps, 'academy_classroom'];
                onSaveChange({
                  ...cur,
                  position: { mapId: 'academy_classroom', x: 11, y: 7, facing: 'up' },
                  visitedMaps: visited,
                });
                setEscorting(false);
                setEscortCaption(null);
                setWipeOpen(false);
                setAcademyRequest({ kind: 'entrance_exam' });
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] shrink-0"
            >
              SKIP
            </button>
          </div>
        </div>
      )}

      {/* Unobtrusive Hybrid Tag-Force × GBA Top HUD */}
      <div className="fixed top-2.5 inset-x-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
        {/* Left: Tag-Force Location Plaque + Duelist Stats */}
        <div className="pointer-events-auto gba-hud-frame overflow-hidden">
          <div className="bg-[#26568f] border-b-2 border-[#142342] px-2.5 py-0.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="gba-rivet hidden sm:inline-block" aria-hidden="true" />
              <span className="font-pixel text-[10px] sm:text-[11px] text-[#fff0a8] truncate max-w-[190px]">
                {curMap.name}
              </span>
            </div>
            {(() => {
              const bMeta = getBuildingLocationMeta(curMap.id);
              const badgeText = bMeta
                ? bMeta.floor.shortLabel
                : curMap.dungeonFloor ?? (curMap.floorNumber !== undefined ? `${curMap.floorNumber}F` : null);
              if (!badgeText) return null;
              return (
                <span className="px-1.5 py-0.5 bg-[#142342] text-[#fde047] font-pixel text-[8px] border border-[#96a4bd]/60 shrink-0">
                  {badgeText}
                </span>
              );
            })()}
          </div>
          <div className="px-2.5 py-1 flex items-center gap-2 text-[11px]">
            <span className="font-pixel text-[10px] text-[#142342] whitespace-nowrap">
              {save.player.name}
            </span>
            <span className="text-[#96a4bd]" aria-hidden="true">·</span>
            <span className="font-mono-num font-bold text-[#26568f] whitespace-nowrap">
              {save.player.reputation} REP
            </span>
            <span className="text-[#96a4bd] hidden sm:inline" aria-hidden="true">·</span>
            <span className="font-mono-num font-bold text-[#a67a12] hidden sm:inline whitespace-nowrap">
              {save.player.dp} DP
            </span>
            {(save.settings.speedrunMode || save.speedrun?.enabled) && (
              <>
                <span className="text-[#96a4bd]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#c9232c] whitespace-nowrap">
                  <Timer className="w-3 h-3" />
                  {formatSpeedrunClock((save.speedrun?.runElapsedSeconds ?? 0) + speedrunTenths / 10)}
                </span>
              </>
            )}
          </div>
          {(() => {
            const curMission = getCurrentMission(save);
            const curSaga = getSagaById(curMission.sagaId);
            const activeEp = save.story?.activeCharacterEpisodeId
              ? EPISODE_BY_ID[save.story.activeCharacterEpisodeId]
              : undefined;
            const doneCount = save.story?.completedMissionIds?.length ?? 0;
            return (
              <div className="border-t border-[#96a4bd]/60 bg-[#efe9d4] px-2.5 py-1 flex items-center justify-between gap-2 text-[10px]">
                <button
                  onClick={() => {
                    audio.cursor();
                    setPdaInitialTab('missions');
                    setPdaOpen(true);
                  }}
                  className="text-left min-w-0 hover:underline flex items-center gap-1.5"
                  title={`${curMission.title}: ${curMission.objective}`}
                >
                  <span className="font-pixel text-[8px] px-1 py-0.5 bg-[#26568f] text-[#fff0a8] shrink-0">
                    {activeEp ? 'EP' : `${doneCount}/${ALL_MAIN_MISSIONS.length}`}
                  </span>
                  <span className="font-bold text-[#142342] truncate max-w-[185px] sm:max-w-[260px]">
                    {activeEp
                      ? `${activeEp.characterName}: ${activeEp.title}`
                      : `${curSaga?.label ?? 'Story'}: ${curMission.title}`}
                  </span>
                </button>
                {(!save.story?.epilogueCleared || Boolean(save.story?.replayingMissionId)) && (
                  <button
                    onClick={() => {
                      if (save.position.mapId !== curMission.locationMapId) {
                        const pt = findSafeArrivalTile(curMission.locationMapId);
                        triggerWarp(curMission.locationMapId, pt.x, pt.y, pt.facing);
                        return;
                      }
                      const dlg = getMissionDialogueById(
                        curMission.id,
                        saveRef.current,
                        (id) => NPCS.find((n) => n.id === id)
                      );
                      if (dlg) {
                        audio.confirm();
                        setActiveDialogue({
                          map: dlg.map,
                          nodeId: dlg.entryNodeId,
                          npcId: dlg.npcId,
                        });
                      }
                    }}
                    className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#15803d] text-white border border-[#142342] shrink-0"
                    title="Jump to location or launch current story briefing"
                  >
                    {save.position.mapId === curMission.locationMapId ? 'SCENE' : 'GO'}
                  </button>
                )}
              </div>
            );
          })()}
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            {/* Compact Tag-Force Analog Clock + Academic Calendar Badge */}
            {(() => {
              const slotNow = getScheduledSlot(save.academic.weekday, save.academic.period);
              const mins = save.academic.minuteOfDay ?? 495;
              const hourDeg = ((mins % 720) / 720) * 360;
              const minDeg = ((mins % 60) / 60) * 360;
              return (
                <div
                  className="hidden lg:flex gba-hud-frame px-2.5 py-1 items-center gap-2 text-[10px]"
                  title={`${slotNow.title} · ${formatWeatherLabel(save.academic.weather ?? 'breeze')}`}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 pixelated">
                    <circle cx="12" cy="12" r="10.5" fill="#f6f2e2" stroke="#142342" strokeWidth="2" />
                    <circle cx="12" cy="4" r="1" fill="#1b3b66" />
                    <circle cx="20" cy="12" r="1" fill="#1b3b66" />
                    <circle cx="12" cy="20" r="1" fill="#1b3b66" />
                    <circle cx="4" cy="12" r="1" fill="#1b3b66" />
                    <line
                      x1="12"
                      y1="12"
                      x2={12 + Math.sin((hourDeg * Math.PI) / 180) * 5.2}
                      y2={12 - Math.cos((hourDeg * Math.PI) / 180) * 5.2}
                      stroke="#142342"
                      strokeWidth="2"
                    />
                    <line
                      x1="12"
                      y1="12"
                      x2={12 + Math.sin((minDeg * Math.PI) / 180) * 7.5}
                      y2={12 - Math.cos((minDeg * Math.PI) / 180) * 7.5}
                      stroke="#c9232c"
                      strokeWidth="1.5"
                    />
                    <circle cx="12" cy="12" r="1.4" fill="#a67a12" />
                  </svg>
                  <div className="leading-tight">
                    <div className="font-pixel text-[9px] text-[#1b3b66] whitespace-nowrap">
                      {formatSeasonDate(save.academic)} · {save.academic.weekday.slice(0, 3).toUpperCase()} {formatGameClock(mins)}
                    </div>
                    <div className="text-[9.5px] font-bold text-[#4b5a75] truncate max-w-[175px]">
                      {(() => {
                        const ev = save.academic.enrolled
                          ? getActiveSchoolEvent(save.academic.day, save.academic.weekday)
                          : null;
                        return ev ? `★ ${ev.title}` : slotNow.title;
                      })()}
                    </div>
                  </div>
                </div>
              );
            })()}
          <button
            onClick={() => {
              audio.cursor();
              setFastTravelOpen(true);
            }}
            className="gba-btn gba-btn-cream p-2 text-[#26568f]"
            title="Fast Travel to Visited Locations"
            aria-label="Open Fast Travel"
          >
            <Navigation className="w-4 h-4" />
          </button>
          {save.bikeOwned && (
            <button
              onClick={toggleBike}
              className={`gba-btn p-2 flex items-center gap-1 font-pixel text-[10px] ${
                curMap.isInterior
                  ? 'gba-btn-cream opacity-55 text-slate-500'
                  : save.bikeEquipped
                    ? 'gba-btn-gold text-[#142342] font-bold'
                    : 'gba-btn-cream text-[#26568f]'
              }`}
              title={
                curMap.isInterior
                  ? 'Duel Bike unavailable indoors'
                  : save.bikeEquipped
                    ? 'Dismount Duel Bike [B]'
                    : 'Mount Duel Bike [B]'
              }
              aria-label="Toggle Duel Bike"
            >
              <Bike className="w-4 h-4" />
              <span className="hidden xl:inline">{save.bikeEquipped && !curMap.isInterior ? 'BIKE ON' : 'BIKE'}</span>
            </button>
          )}
          {!curMap.isInterior && (
            <>
              <button
                onClick={cycleTimeOfDay}
                className="gba-btn gba-btn-cream p-2 text-[#a67a12]"
                title={`Time: ${formatTimePhaseLabel(save.settings.timeOfDay)} (click to cycle)`}
                aria-label="Cycle time of day lighting"
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                onClick={cycleWeather}
                className={`gba-btn gba-btn-cream p-2 ${
                  isRainyWeather(save.academic?.weather ?? save.settings.weather)
                    ? 'text-[#1d4ed8]'
                    : 'text-[#26568f]'
                }`}
                title={`Weather: ${formatWeatherLabel(save.academic?.weather ?? save.settings.weather)} (click to cycle)`}
                aria-label="Cycle island weather"
              >
                <CloudRain className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            onClick={() => {
              audio.unlock();
              handleUpdateSettings({ bgmEnabled: !save.settings.bgmEnabled });
            }}
            className="gba-btn gba-btn-cream p-2"
            title={save.settings.bgmEnabled ? 'Mute music' : 'Unmute music'}
            aria-label="Toggle music"
          >
            {save.settings.bgmEnabled ? (
              <Volume2 className="w-4 h-4 text-[#26568f]" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          {onOpenBoardEditor && (
            <button
              onClick={() => {
                audio.cursor();
                onOpenBoardEditor();
              }}
              className="gba-btn gba-btn-cream hidden md:flex items-center gap-1 px-2.5 py-2 font-pixel text-[10px] whitespace-nowrap"
              title="Customize Duel Board & Playmats"
            >
              <Palette className="w-3.5 h-3.5 text-[#0f766e]" />
              <span>BOARDS</span>
            </button>
          )}
          {onOpenDeckBuilder && (
            <button
              onClick={() => {
                audio.cursor();
                onOpenDeckBuilder();
              }}
              className="gba-btn gba-btn-cream hidden sm:flex items-center gap-1 px-2.5 py-2 font-pixel text-[10px] whitespace-nowrap"
              title="Open Deck Manager & TCG Database"
            >
              <Layers className="w-3.5 h-3.5 text-[#a67a12]" />
              <span>DECKS</span>
            </button>
          )}
          {((getUndergroundState(save).reputation > 0) ||
            (getUndergroundState(save).discoveredArenaIds.length > 0) ||
            save.visitedMaps.includes('harbor_warehouse_interior')) && (
            <button
              onClick={() => {
                audio.confirm();
                setUndergroundTab('hub');
              }}
              className="gba-btn gba-btn-cream flex items-center gap-1 px-2.5 py-2 font-pixel text-[10px] whitespace-nowrap text-[#581c87]"
              title="Open Underground Duelist Network"
            >
              <Skull className="w-3.5 h-3.5 text-[#7e22ce]" />
              <span className="hidden lg:inline">UNDERGROUND</span>
            </button>
          )}
          <button
            onClick={() => {
              audio.confirm();
              setDuelPickerOpen(true);
            }}
            className="gba-btn gba-btn-gold flex items-center gap-1 px-2.5 py-2 font-pixel text-[10px] whitespace-nowrap"
            title="Challenge a Duel Academy opponent!"
          >
            <Swords className="w-3.5 h-3.5 text-[#7f1d1d]" />
            <span>DUEL</span>
          </button>
          <button
            onClick={() => {
              audio.cursor();
              setSaveModalMode('save');
            }}
            className="gba-btn gba-btn-steel flex items-center gap-1.5 px-2.5 py-2 font-pixel text-[10px] whitespace-nowrap"
            title="Save Game"
          >
            <Save className="w-3.5 h-3.5 text-[#fff0a8]" />
            <span className="hidden sm:inline">SAVE</span>
          </button>
          <button
            onClick={() => {
              audio.cursor();
              setPdaInitialTab('id');
              setPdaOpen(true);
            }}
            className="gba-btn gba-btn-gold flex items-center gap-1.5 px-3 py-2 font-pixel text-[10px] font-bold whitespace-nowrap"
            title="Open Student PDA (Esc / M)"
          >
            <Menu className="w-3.5 h-3.5" />
            <span>PDA</span>
          </button>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Controls Hint */}
      {!activeDialogue && !showPad && (
        <div className="fixed bottom-3 left-3 z-20 pointer-events-none hidden sm:block">
          <div className="gba-hud-frame px-3 py-1 text-[10px] font-pixel text-[#1b3b66]">
            WASD/ARROWS MOVE · SHIFT RUN{save.bikeOwned ? ' · B BIKE' : ''} · E/SPACE TALK · ESC PDA
          </div>
        </div>
      )}

      {/* Responsive On-Screen GBA Touch D-Pad + A/B Controls */}
      {showPad && !isOverlayOpen && (
        <div className="fixed bottom-5 inset-x-5 z-20 flex items-end justify-between pointer-events-none">
          <div className="grid grid-cols-3 grid-rows-3 gap-1 w-36 h-36 pointer-events-auto">
            <div />
            <button
              onPointerDown={() => (touchDirRef.current = 'up')}
              onPointerUp={() => (touchDirRef.current = null)}
              onPointerLeave={() => (touchDirRef.current = null)}
              className="gba-btn gba-btn-cream font-pixel text-sm active:bg-[#e8b931]"
              aria-label="Move Up"
            >
              ▲
            </button>
            <div />
            <button
              onPointerDown={() => (touchDirRef.current = 'left')}
              onPointerUp={() => (touchDirRef.current = null)}
              onPointerLeave={() => (touchDirRef.current = null)}
              className="gba-btn gba-btn-cream font-pixel text-sm active:bg-[#e8b931]"
              aria-label="Move Left"
            >
              ◀
            </button>
            <div className="bg-[#142342]/75 border border-[#26568f]" />
            <button
              onPointerDown={() => (touchDirRef.current = 'right')}
              onPointerUp={() => (touchDirRef.current = null)}
              onPointerLeave={() => (touchDirRef.current = null)}
              className="gba-btn gba-btn-cream font-pixel text-sm active:bg-[#e8b931]"
              aria-label="Move Right"
            >
              ▶
            </button>
            <div />
            <button
              onPointerDown={() => (touchDirRef.current = 'down')}
              onPointerUp={() => (touchDirRef.current = null)}
              onPointerLeave={() => (touchDirRef.current = null)}
              className="gba-btn gba-btn-cream font-pixel text-sm active:bg-[#e8b931]"
              aria-label="Move Down"
            >
              ▼
            </button>
            <div />
          </div>

          <div className="flex items-center gap-3 pointer-events-auto pb-2">
            <button
              onPointerDown={() => (touchRunRef.current = true)}
              onPointerUp={() => (touchRunRef.current = false)}
              onPointerLeave={() => (touchRunRef.current = false)}
              className="w-14 h-14 rounded-sm bg-[#26568f] border-3 border-[#142342] text-white font-pixel text-[10px] shadow-[0_4px_0_#070c17] active:translate-y-0.5"
              aria-label="Hold to Run"
            >
              B·RUN
            </button>
            <button
              onClick={tryInteract}
              className="w-16 h-16 rounded-sm bg-[#e8b931] border-3 border-[#142342] text-[#0b1326] font-pixel text-sm font-bold shadow-[0_4px_0_#070c17] active:translate-y-0.5"
              aria-label="Interact"
            >
              A
            </button>
          </div>
        </div>
      )}

      {/* Branching GBA Dialogue Box */}
      {activeDialogue && activeDialogue.map[activeDialogue.nodeId] && (
        <DialogueBox
          node={activeDialogue.map[activeDialogue.nodeId]}
          save={save}
          npcId={activeDialogue.npcId}
          textSpeed={save.settings.textSpeed}
          autoSkipCutscenes={save.settings.autoSkipCutscenes}
          onAdvance={handleDialogueAdvance}
          onSkipCutscene={handleSkipCutscene}
          onQuickSocial={(npcId) => {
            setActiveDialogue(null);
            setPdaInitialTab('social');
            setPdaFocusNpcId(npcId);
            setPdaOpen(true);
          }}
          onOpenCardShowcase={() => {
            setActiveDialogue(null);
            setShowcaseState({ tab: 'cards' });
          }}
        />
      )}

      {/* Student PDA Pause Menu */}
      {pdaOpen && (
        <PdaMenu
          save={save}
          initialTab={pdaInitialTab}
          initialFocusNpcId={pdaFocusNpcId}
          onClose={() => setPdaOpen(false)}
          onOpenSave={() => {
            setPdaOpen(false);
            setSaveModalMode('save');
          }}
          onOpenLoad={() => {
            setPdaOpen(false);
            setSaveModalMode('load');
          }}
          onOpenMirror={() => {
            setPdaOpen(false);
            onOpenMirror();
          }}
          onOpenBoardEditor={
            onOpenBoardEditor
              ? () => {
                  setPdaOpen(false);
                  onOpenBoardEditor();
                }
              : undefined
          }
          onOpenBoutique={() => {
            setPdaOpen(false);
            setBoutiqueOpen(true);
          }}
          onOpenCardShop={() => {
            setPdaOpen(false);
            setCardShopOpen(true);
          }}
          onOpenStudyDesk={() => {
            setPdaOpen(false);
            setAcademyRequest({ kind: 'dorm_desk' });
          }}
          onOpenFastTravel={() => {
            setPdaOpen(false);
            setFastTravelOpen(true);
          }}
          onWarpToMap={(destMapId) => {
            setPdaOpen(false);
            const pt = findSafeArrivalTile(destMapId);
            triggerWarp(destMapId, pt.x, pt.y, pt.facing);
          }}
          onOpenDeckBuilder={
            onOpenDeckBuilder
              ? () => {
                  setPdaOpen(false);
                  onOpenDeckBuilder();
                }
              : undefined
          }
          onOpenUnderground={(t = 'hub') => {
            setPdaOpen(false);
            setUndergroundTab(t);
          }}
          onOpenTournamentCircuit={() => {
            setPdaOpen(false);
            setTournamentOpen(true);
          }}
          onOpenSpectatorMode={() => {
            setPdaOpen(false);
            setSpectatorOpen(true);
          }}
          onUpdateSave={(next) => {
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
            checkNewUnlocks(next);
          }}
          onOpenDuelShowcase={(tab, opponentId) => {
            setPdaOpen(false);
            setShowcaseState({ tab, opponentId });
          }}
          onLaunchStoryMission={(missionId, mode) => {
            const m = MISSION_BY_ID[missionId];
            if (!m) return;
            setPdaOpen(false);
            let cur = saveRef.current;
            if (mode === 'replay') {
              cur = startMissionReplay(cur, missionId);
              saveRef.current = cur;
              onSaveChange(cur);
              saveToSlot(AUTO_SLOT, cur);
            }
            if (cur.position.mapId !== m.locationMapId) {
              const pt = findSafeArrivalTile(m.locationMapId);
              triggerWarp(m.locationMapId, pt.x, pt.y, pt.facing);
              showToast(`En route to ${m.locationLabel} (${m.title})`);
              return;
            }
            const dlg = getMissionDialogueById(missionId, cur, (id) =>
              NPCS.find((n) => n.id === id)
            );
            if (dlg) {
              setActiveDialogue({
                map: dlg.map,
                nodeId: dlg.entryNodeId,
                npcId: dlg.npcId,
              });
            }
          }}
          onLaunchCharacterEpisode={(episodeId) => {
            const ep = EPISODE_BY_ID[episodeId];
            if (!ep) return;
            setPdaOpen(false);
            const nextSave = startCharacterEpisode(saveRef.current, episodeId);
            saveRef.current = nextSave;
            onSaveChange(nextSave);
            saveToSlot(AUTO_SLOT, nextSave);
            if (nextSave.position.mapId !== ep.locationMapId) {
              const pt = findSafeArrivalTile(ep.locationMapId);
              triggerWarp(ep.locationMapId, pt.x, pt.y, pt.facing);
              showToast(`Talk to ${ep.characterName} at ${getMap(ep.locationMapId).name}`);
            } else {
              const epNpc = NPCS.find((n) => n.id === ep.characterId);
              if (epNpc) {
                const resolved = resolveNpcDialogueWithCampaign(
                  epNpc,
                  'intro',
                  nextSave.position.mapId,
                  nextSave,
                  (id) => NPCS.find((n) => n.id === id)
                );
                setActiveDialogue({
                  map: resolved.map,
                  nodeId: resolved.entryNodeId,
                  npcId: epNpc.id,
                });
              }
            }
          }}
          onLaunchPostGameContract={(contractId) => {
            const contract = POSTGAME_BY_ID[contractId];
            if (!contract) return;
            setPdaOpen(false);
            pendingPostGameContractRef.current = contract.id;
            setActiveDuelNpcId(contract.opponentId);
          }}
          onLaunchRankDuel={(npcId, label) => {
            setPdaOpen(false);
            pendingRankChallengeRef.current = npcId;
            showToast(`Initiated ${label}!`);
            setActiveDuelNpcId(npcId);
          }}
          onOpenDormStandingExam={() => {
            setPdaOpen(false);
            setAcademyRequest({ kind: 'classroom', mode: 'exam', examId: 'dorm_standing' });
          }}
          onOpenEndingModal={() => {
            setPdaOpen(false);
            setEndingModalOpen(true);
          }}
          onUpdateSettings={handleUpdateSettings}
          onReturnToTitle={() => {
            saveToSlot(AUTO_SLOT, saveRef.current);
            setPdaOpen(false);
            onReturnToTitle();
          }}
        />
      )}

      {/* Save / Load Modal */}
      {saveModalMode && (
        <SaveLoadModal
          mode={saveModalMode}
          currentSave={save}
          onClose={() => setSaveModalMode(null)}
          onSaved={(slotId) => {
            showToast(`Saved to ${slotId.replace('slot_', 'Slot ')}`);
          }}
          onLoad={(loaded) => {
            setSaveModalMode(null);
            audio.configure(loaded.settings);
            unlockedIdsRef.current = new Set(
              COSMETIC_UNLOCKS.filter((u) => isCosmeticUnlocked(u.id, loaded)).map((u) => u.id)
            );
            const p = playerRef.current;
            p.mapId = loaded.position.mapId;
            p.tileX = loaded.position.x;
            p.tileY = loaded.position.y;
            p.px = loaded.position.x;
            p.py = loaded.position.y;
            p.facing = loaded.position.facing;
            p.moving = false;
            cameraRef.current.ready = false;
            initNpcsForMap(loaded.position.mapId);
            const m = getMap(loaded.position.mapId);
            audio.startBgm(
              getTrackForLocation(loaded.position.mapId, m.isInterior, loaded.settings.timeOfDay)
            );
            setBanner({ name: m.name, subtitle: m.subtitle, key: Date.now() });
            onSaveChange(loaded);
            showToast(`Loaded ${loaded.player.name}`);
          }}
        />
      )}

      {/* Animated GBA Duel Intro & Card Viewer */}
      {showcaseState && (
        <DuelShowcaseModal
          playerName={save.player.name}
          playerAppearance={save.player.appearance}
          initialTab={showcaseState.tab}
          initialOpponentId={showcaseState.opponentId}
          onClose={() => setShowcaseState(null)}
        />
      )}

      {/* Academy Duel Challenge Opponent Picker */}
      {duelPickerOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
          <div className="gba-frame max-w-md w-full overflow-hidden text-[#142342]">
            <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between">
              <span className="font-pixel text-xs text-[#fff0a8]">CHALLENGE A DUELIST</span>
              <button
                onClick={() => setDuelPickerOpen(false)}
                className="text-white hover:text-[#fff0a8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 space-y-2">
              <div className="text-[11px] font-bold text-[#4b5a75]">
                Active Deck: <span className="text-[#1b3b66]">{getActiveDeck().name}</span>
              </div>
              {([
                'syrus',
                'alexis',
                'kaito',
                'jaden',
                'zane',
                ...(save.story?.epilogueCleared
                  ? (['renji', 'soraia', 'darius', 'yugi_passenger', 'cael_voss_final'] as const)
                  : []),
              ] as const).map((id) => {
                const npc = NPCS.find((n) => n.id === id);
                if (!npc) return null;
                const d = getDeckForNpc(id);
                return (
                  <button
                    key={id}
                    onClick={() => {
                      audio.confirm();
                      setDuelPickerOpen(false);
                      setActiveDuelNpcId(id);
                    }}
                    className="gba-inset w-full p-2.5 text-left flex items-center justify-between hover:bg-[#ede4c6]"
                  >
                    <div>
                      <div className="font-pixel text-xs text-[#1b3b66]">{npc.name}</div>
                      <div className="text-[10px] text-[#4b5a75]">
                        {d.name} ({d.archetype})
                      </div>
                    </div>
                    <span className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px]">
                      DUEL ▶
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Real Playable Story Mode, Post-Game & Legendary Duel Arena */}
      {activeDuelNpcId && (() => {
        const opp = NPCS.find((n) => n.id === activeDuelNpcId) ?? NPCS[0];
        const legDef = getLegendaryDuelist(activeDuelNpcId);
        const pendingPgContract = pendingPostGameContractRef.current
          ? POSTGAME_BY_ID[pendingPostGameContractRef.current]
          : undefined;
        const pendingTournamentId = save.flags.pending_tournament_id;
        const isTournament = typeof pendingTournamentId === 'string';
        const isCaelBoss =
          activeDuelNpcId === 'cael_voss' ||
          activeDuelNpcId === 'cael_voss_final' ||
          activeDuelNpcId === 'cael_voss_unbound' ||
          activeDuelNpcId === 'cael_vanguard';
        const isBoss =
          Boolean(legDef?.difficulty === 'boss') ||
          pendingPgContract?.difficulty === 'boss' ||
          isCaelBoss ||
          activeDuelNpcId === 'kagemaru' ||
          activeDuelNpcId === 'camula' ||
          activeDuelNpcId === 'nightshroud';
        const isRival =
          Boolean(legDef) ||
          pendingPgContract?.difficulty === 'rival' ||
          activeDuelNpcId === 'zane' ||
          activeDuelNpcId === 'jaden' ||
          activeDuelNpcId === 'kaito' ||
          activeDuelNpcId === 'chazz' ||
          activeDuelNpcId === 'renji' ||
          activeDuelNpcId === 'darius' ||
          activeDuelNpcId === 'soraia' ||
          activeDuelNpcId === 'yugi_passenger';
        const isShadowCast =
          activeDuelNpcId === 'camula' ||
          activeDuelNpcId === 'nightshroud' ||
          activeDuelNpcId === 'kagemaru' ||
          activeDuelNpcId === 'legend_priest_seto' ||
          activeDuelNpcId === 'legend_pharaoh_echo' ||
          activeDuelNpcId === 'cael_voss_final' ||
          activeDuelNpcId === 'cael_voss_unbound' ||
          activeDuelNpcId === 'sanctuary_steward';
        const track = getDuelTrackForContext({
          npcId: activeDuelNpcId,
          isBoss,
          isRival,
          isShadowDuel: isShadowCast,
          isTournament,
          isTournamentFinal: pendingTournamentId === 'gx_championship',
          isClassMatch:
            Boolean(pendingPracticalRef.current) ||
            activeDuelNpcId === 'crowler' ||
            activeDuelNpcId === 'banner',
        });
        const diff = pendingPgContract
          ? pendingPgContract.difficulty
          : legDef
            ? legDef.difficulty
            : activeDuelNpcId === 'zane' ||
                activeDuelNpcId === 'kagemaru' ||
                activeDuelNpcId === 'camula' ||
                isCaelBoss
              ? 'boss'
              : activeDuelNpcId === 'jaden' ||
                  activeDuelNpcId === 'kaito' ||
                  activeDuelNpcId === 'chazz' ||
                  activeDuelNpcId === 'nightshroud' ||
                  activeDuelNpcId === 'renji' ||
                  activeDuelNpcId === 'darius' ||
                  activeDuelNpcId === 'soraia' ||
                  activeDuelNpcId === 'yugi_passenger' ||
                  activeDuelNpcId === 'kieran_operative' ||
                  activeDuelNpcId === 'sable_operative'
                ? 'rival'
                : 'academy';
        const legDeck: DeckDefinition | null = legDef
          ? {
              ...legDef.deck,
              id: legDef.id,
              description: `${legDef.title} — ${legDef.strategyLabel}`,
            }
          : null;
        const activeDeckDef = getActiveDeck();
        const tryhardActive = isTryhardLockBurnDeck(activeDeckDef.mainDeck);
        const oppDeckBase = legDeck ?? getDeckForNpc(opp.id);
        const finalOppDeck =
          opp.id === 'trade_student' &&
          save.lentCardToNpc?.npcId === 'trade_student' &&
          save.lentCardToNpc.passcode
            ? {
                ...oppDeckBase,
                mainDeck: [...oppDeckBase.mainDeck.slice(0, -1), save.lentCardToNpc.passcode],
              }
            : oppDeckBase;
        const isExamMatch =
          Boolean(pendingPracticalRef.current) ||
          opp.id === 'domino_proctor' ||
          (opp.id === 'crowler' && !save.flags.entrance_exam_passed);
        const shadowDuel: ShadowDuelPresentation | undefined = isShadowCast
          ? {
              arenaTitle:
                activeDuelNpcId === 'cael_voss_final' || activeDuelNpcId === 'cael_voss_unbound'
                  ? 'CROWN OF NULL OVERRIDE'
                  : 'SHADOW REALM DUEL',
              introQuote:
                activeDuelNpcId === 'cael_voss_final' || activeDuelNpcId === 'cael_voss_unbound'
                  ? 'The override key lies in this duel—defeat Cael Voss to reclaim every duelist’s free will!'
                  : 'Darkness gathers around the Duel Disks!',
              auraHex:
                activeDuelNpcId === 'cael_voss_final' || activeDuelNpcId === 'cael_voss_unbound'
                  ? '#38bdf8'
                  : '#a855f7',
              hazardText:
                activeDuelNpcId === 'cael_voss_final'
                  ? 'Final Fate of Duelists Worldwide'
                  : 'High-Stakes Clash',
            }
          : undefined;

        return (
          <DuelArena
            playerName={save.player.name}
            playerAppearance={save.player.appearance}
            playerDeck={activeDeckDef}
            opponentName={legDef ? legDef.name : opp.name}
            opponentTitle={
              pendingPgContract
                ? pendingPgContract.title
                : legDef
                  ? legDef.title
                  : opp.role
            }
            opponentAppearance={opp.appearance}
            opponentDeck={finalOppDeck}
            boardConfig={playerBoardConfig ?? getValidatedActiveBoard(save)}
            opponentBoardConfig={
              legDef
                ? buildConfigFromTheme(legDef.boardThemeId, legDef.title)
                : getNpcBoardConfig(opp.id)
            }
            onOpenBoardEditor={onOpenBoardEditor}
            bgmTrack={track}
            hologramStyle={save.competitive?.equippedHologram ?? 'solid_vision_cyan'}
            initialHologramsEnabled={save.competitive?.hologramsEnabled ?? true}
            shadowDuel={shadowDuel}
            isExamMatch={isExamMatch}
            finisherCounts={save.finisherCounts}
            venueId={
              legDef?.id === 'legend_apex_champion' || save.position.mapId === 'championship_stadium'
                ? 'world_summit_hall'
                : isTournament
                  ? 'academy_stadium'
                  : undefined
            }
            venueName={
              legDef?.id === 'legend_apex_champion'
                ? 'GLOBAL CHAMPIONSHIP STAGE'
                : isTournament
                  ? 'DUEL ACADEMY STADIUM'
                  : undefined
            }
            modeBadge={
              pendingPgContract
                ? `POST-GAME LEGACY · ${pendingPgContract.title.toUpperCase()}`
                : legDef
                  ? `LEGENDARY DUEL · ${legDef.locationLabel.toUpperCase()}`
                  : pendingPracticalRef.current?.label ??
                    (isExamMatch ? 'EXAMINATION DUEL · QUIET EVALUATION' : 'STORY MODE DUEL')
            }
            modifiers={{
              startingLp: pendingPgContract
                ? pendingPgContract.startingLp
                : legDef
                  ? legDef.startingLp
                  : isCaelBoss
                    ? 10000
                    : 8000,
              aiDifficulty: diff,
            }}
            onComplete={(res) => {
              const practical = pendingPracticalRef.current;
              const pgContractId = pendingPostGameContractRef.current;
              pendingPracticalRef.current = null;
              pendingPostGameContractRef.current = null;
              setActiveDuelNpcId(null);
              const m = getMap(saveRef.current.position.mapId);
              audio.startBgm(
                getTrackForLocation(
                  saveRef.current.position.mapId,
                  m.isInterior,
                  saveRef.current.settings.timeOfDay
                )
              );

              const prevDuelMem = saveRef.current.npcDuels?.[opp.id] ?? { wins: 0, losses: 0 };
              const duelStyle: 'burn' | 'stall' | 'otk_swing' | 'standard' =
                (res.burnDamageDealt ?? 0) >= 2000
                  ? 'burn'
                  : res.turns >= 12
                    ? 'stall'
                    : res.turns <= 4
                      ? 'otk_swing'
                      : 'standard';

              if (legDef) {
                if (!res.won && res.surrendered) return;
                const legOut = applyLegendaryDuelResult(saveRef.current, legDef, res.won);
                const updatedLeg: SaveData = {
                  ...legOut.next,
                  flags: {
                    ...legOut.next.flags,
                    meta_tryhard_deck: tryhardActive,
                    ...(res.won
                      ? { [`defeated_${legDef.id}`]: true }
                      : { [`lost_to_${opp.id}`]: true, last_loss_rumor: legDef.name }),
                  },
                  npcDuels: {
                    ...(legOut.next.npcDuels ?? {}),
                    [opp.id]: {
                      wins: prevDuelMem.wins + (res.won ? 1 : 0),
                      losses: prevDuelMem.losses + (res.won ? 0 : 1),
                      lastStyle: res.won ? duelStyle : prevDuelMem.lastStyle,
                      lastFinisher: res.finisherName ?? prevDuelMem.lastFinisher,
                    },
                  },
                };
                let finalLeg = res.won
                  ? bumpDailyMetric(updatedLeg, 'duel_wins_today', 1)
                  : updatedLeg;
                let legToast = legOut.summary;
                if (res.won) {
                  if (pgContractId) {
                    const pgOut = completePostGameContract(finalLeg, pgContractId);
                    finalLeg = pgOut.next;
                    if (pgOut.toast) {
                      legToast = pgOut.toast;
                    }
                  } else {
                    const p6LegRes = resolveStoryDuelVictory(finalLeg, activeDuelNpcId);
                    finalLeg = p6LegRes.next;
                    if (p6LegRes.toast) {
                      legToast = p6LegRes.toast;
                    }
                  }
                }
                onSaveChange(finalLeg);
                saveToSlot(AUTO_SLOT, finalLeg);
                checkNewUnlocks(finalLeg);
                showToast(legToast);
                return;
              }

              if (res.won) {
                const nextFinisherCounts = { ...(saveRef.current.finisherCounts ?? {}) };
                if (res.finisherName) {
                  nextFinisherCounts[res.finisherName] =
                    (nextFinisherCounts[res.finisherName] ?? 0) + 1;
                }
                let updated: SaveData = {
                  ...saveRef.current,
                  flags: {
                    ...saveRef.current.flags,
                    meta_tryhard_deck: tryhardActive,
                  },
                  npcDuels: {
                    ...(saveRef.current.npcDuels ?? {}),
                    [opp.id]: {
                      wins: prevDuelMem.wins + 1,
                      losses: prevDuelMem.losses,
                      lastStyle: duelStyle,
                      lastFinisher: res.finisherName ?? prevDuelMem.lastFinisher,
                    },
                  },
                  finisherCounts: nextFinisherCounts,
                  player: {
                    ...saveRef.current.player,
                    dp: saveRef.current.player.dp + 150,
                    reputation: saveRef.current.player.reputation + 25,
                    wins: (saveRef.current.player.wins ?? 0) + 1,
                  },
                };

                updated = bumpDailyMetric(updated, 'duel_wins_today', 1);

                const rankChallenger = pendingRankChallengeRef.current;
                pendingRankChallengeRef.current = null;
                const isRankRival = RANK_LADDER_RIVALS.some((r) => r.npcId === opp.id);
                if (
                  rankChallenger === opp.id ||
                  (isRankRival && canPlayerChallengeNpc(updated, opp.id).eligible)
                ) {
                  const rankRes = resolveSchoolRankChallengeResult(updated, opp.id, true, opp.name);
                  updated = rankRes.next;
                  if (rankRes.promotedTier) {
                    showToast(`School Rank Promoted: ${rankRes.promotedTier.title}! (+${rankRes.pointsDelta} pts)`);
                  }
                } else {
                  updated = adjustSchoolReputation(updated, 2, `Won campus duel vs ${opp.name}`);
                }

                if (practical) {
                  updated = practical.onWinReward(updated);
                  showToast(`${practical.label} Cleared!`);
                }

                if (pgContractId) {
                  const pgOut = completePostGameContract(updated, pgContractId);
                  updated = pgOut.next;
                  onSaveChange(updated);
                  saveToSlot(AUTO_SLOT, updated);
                  checkNewUnlocks(updated);
                  if (pgOut.toast) showToast(pgOut.toast);
                  return;
                }

                const pendingCupId = updated.flags.pending_tournament_id;
                if (typeof pendingCupId === 'string') {
                  const cup = OPTIONAL_TOURNAMENTS.find((c) => c.id === pendingCupId);
                  const nextFlags = { ...updated.flags };
                  delete nextFlags.pending_tournament_id;
                  updated = { ...updated, flags: nextFlags };
                  if (cup) {
                    const prevTournaments = updated.story?.wonTournaments ?? [];
                    const wonTournaments = prevTournaments.includes(cup.id)
                      ? prevTournaments
                      : [...prevTournaments, cup.id];
                    updated = {
                      ...updated,
                      player: {
                        ...updated.player,
                        dp: updated.player.dp + cup.rewardDp,
                        reputation: updated.player.reputation + cup.rewardRep,
                      },
                      story: updated.story
                        ? { ...updated.story, wonTournaments }
                        : updated.story,
                    };
                    showToast(`Won ${cup.name}! +${cup.rewardDp} DP · +${cup.rewardRep} Rep`);
                  }
                }

                const p6Res = resolveStoryDuelVictory(updated, opp.id);
                updated = p6Res.next;
                if (p6Res.completedMission) {
                  const mSaga = getSagaById(p6Res.completedMission.sagaId);
                  const elapsed = updated.speedrun?.runElapsedSeconds ?? 0;
                  const prevSplits = updated.speedrun?.splits ?? [];
                  const splitId = `saga_${mSaga?.order ?? 1}`;
                  const nextSplits =
                    mSaga && !prevSplits.some((sp) => sp.id === splitId)
                      ? [
                          ...prevSplits,
                          {
                            id: splitId,
                            label: mSaga.label,
                            timeSeconds: elapsed,
                          },
                        ]
                      : prevSplits;
                  updated = {
                    ...updated,
                    speedrun: updated.speedrun
                      ? { ...updated.speedrun, splits: nextSplits }
                      : {
                          enabled: Boolean(updated.settings.speedrunMode),
                          runElapsedSeconds: elapsed,
                          splits: nextSplits,
                        },
                  };
                  if (p6Res.toast) showToast(p6Res.toast);
                  if (p6Res.unlockedEnding) {
                    const isSpeedrun = Boolean(
                      updated.speedrun?.enabled || updated.settings.speedrunMode
                    );
                    recordStoryCampaignClear(
                      isSpeedrun,
                      updated.speedrun?.runElapsedSeconds ?? updated.playTimeSeconds,
                      updated.speedrun?.splits ?? [],
                      p6Res.unlockedEnding.rewardTitle
                    );
                    setEndingModalOpen(true);
                  }
                } else if (p6Res.completedEpisode) {
                  if (p6Res.toast) showToast(p6Res.toast);
                } else {
                  const storyRes = advanceStoryOnBossVictory(updated, opp.id);
                  updated = storyRes.next;
                  if (!practical && !storyRes.completedChapter) {
                    showToast(`Defeated ${opp.name}! +150 DP · +25 Rep`);
                  } else if (storyRes.completedChapter) {
                    const ch = storyRes.completedChapter;
                    showToast(`${ch.title} Cleared! +${ch.rewardDp} DP · +${ch.rewardRep} Rep`);
                  }
                }

                onSaveChange(updated);
                saveToSlot(AUTO_SLOT, updated);
                checkNewUnlocks(updated);
              } else {
                const rankChallenger = pendingRankChallengeRef.current;
                pendingRankChallengeRef.current = null;
                const nextFlags: Record<string, boolean | string | number> = {
                  ...saveRef.current.flags,
                  meta_tryhard_deck: tryhardActive,
                };
                delete nextFlags.pending_tournament_id;
                if (!res.surrendered) {
                  nextFlags[`lost_to_${opp.id}`] = true;
                  nextFlags.last_loss_rumor = opp.name;
                  let updated: SaveData = {
                    ...saveRef.current,
                    flags: nextFlags,
                    npcDuels: {
                      ...(saveRef.current.npcDuels ?? {}),
                      [opp.id]: {
                        wins: prevDuelMem.wins,
                        losses: prevDuelMem.losses + 1,
                        lastStyle: prevDuelMem.lastStyle,
                        lastFinisher: prevDuelMem.lastFinisher,
                      },
                    },
                    player: {
                      ...saveRef.current.player,
                      losses: (saveRef.current.player.losses ?? 0) + 1,
                    },
                  };
                  if (rankChallenger === opp.id) {
                    updated = resolveSchoolRankChallengeResult(updated, opp.id, false, opp.name).next;
                  }
                  onSaveChange(updated);
                  saveToSlot(AUTO_SLOT, updated);
                  showToast(`${opp.name} noted your strategy — plaza chatter is spreading!`);
                } else {
                  onSaveChange({ ...saveRef.current, flags: nextFlags });
                }
              }
            }}
          />
        );
      })()}

      {/* Fashion Boutique Modal */}
      {boutiqueOpen && (
        <ClothingShopModal
          save={save}
          onUpdateSave={(updater) => {
            let next = updater(saveRef.current);
            if (next.player.dp < saveRef.current.player.dp) {
              next = bumpDailyMetric(next, 'shop_or_card_today', 1);
            }
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
            checkNewUnlocks(next);
          }}
          onClose={() => setBoutiqueOpen(false)}
        />
      )}

      {/* Dorothy's Card Shop Modal */}
      {cardShopOpen && (
        <CardShopModal
          save={save}
          onUpdateSave={(updater) => {
            let next = updater(saveRef.current);
            if (next.player.dp < saveRef.current.player.dp) {
              next = bumpDailyMetric(next, 'shop_or_card_today', 1);
            }
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
          }}
          onNotify={showToast}
          onClose={() => setCardShopOpen(false)}
        />
      )}

      {/* Voluntary Dorm Bed Sleep & Rest Modal */}
      {dormBedOpen && (
        <DormBedModal
          save={save}
          onUpdateSave={(next) => {
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
            const m = getMap(next.position.mapId);
            audio.startBgm(getTrackForLocation(next.position.mapId, m.isInterior, next.settings.timeOfDay));
          }}
          onOpenStudyDesk={() => {
            setDormBedOpen(false);
            setAcademyRequest({ kind: 'dorm_desk' });
          }}
          onNotify={showToast}
          onClose={() => setDormBedOpen(false)}
        />
      )}

      {/* Fast Travel Modal */}
      {fastTravelOpen && (
        <FastTravelModal
          save={save}
          onSelectDestination={(destMapId) => {
            setFastTravelOpen(false);
            const pt = findSafeArrivalTile(destMapId);
            triggerWarp(destMapId, pt.x, pt.y, pt.facing);
          }}
          onClose={() => setFastTravelOpen(false)}
        />
      )}

      {/* Multi-Floor Elevator Selector Modal */}
      {elevatorState && (() => {
        const building = getElevatorBuilding(elevatorState.buildingId);
        if (!building) return null;
        const elevFloors = [...building.floors]
          .filter((fl) => Boolean(fl.elevatorStop))
          .sort((a, b) => b.floorNumber - a.floorNumber);
        return (
          <div className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-4">
            <div className="gba-frame w-full max-w-md overflow-hidden shadow-2xl">
              <div className="bg-[#26568f] border-b-2 border-[#142342] px-4 py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-pixel text-xs text-[#fff0a8]">
                    {building.name}
                  </div>
                  <div className="text-[11px] text-[#cbd5e1]">
                    Select destination floor · Elevator Lift
                  </div>
                </div>
                <button
                  onClick={() => {
                    audio.cancel();
                    setElevatorState(null);
                  }}
                  className="gba-btn gba-btn-cream p-1"
                  aria-label="Close elevator menu"
                >
                  <X className="w-4 h-4 text-[#142342]" />
                </button>
              </div>
              <div className="p-3 space-y-2 bg-[#f6f2e2]">
                {elevFloors.map((fl) => {
                  const isCurrent = fl.mapId === curMap.id;
                  let lockedReason: string | null = null;
                  if (fl.mapId === 'abandoned_lab_vault' && (save.exploration?.keys?.lab_keycard ?? 0) <= 0) {
                    lockedReason = 'Requires Lab Keycard';
                  } else if (fl.mapId === 'meridian_hq_f2' && !save.flags.meridian_f1_cleared) {
                    lockedReason = 'Unlock via Sector 1 Override Console';
                  } else if (fl.mapId === 'meridian_hq_core' && !save.flags.meridian_f2_cleared) {
                    lockedReason = 'Unlock via Sector 2 Airlock Console';
                  }
                  const stop = fl.elevatorStop ?? findSafeArrivalTile(fl.mapId);
                  return (
                    <button
                      key={fl.floorId}
                      disabled={isCurrent || Boolean(lockedReason)}
                      onClick={() => {
                        setElevatorState(null);
                        triggerWarp(fl.mapId, stop.x, stop.y, stop.facing);
                      }}
                      className={`w-full text-left px-3 py-2.5 border-2 flex items-center justify-between gap-3 transition-colors ${
                        isCurrent
                          ? 'bg-[#dbeafe] border-[#26568f] text-[#142342]'
                          : lockedReason
                            ? 'bg-slate-200 border-slate-400 text-slate-500 cursor-not-allowed'
                            : 'bg-white hover:bg-[#fef9c3] border-[#142342] text-[#142342]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-pixel text-[11px] flex items-center gap-2">
                          <span className="px-1.5 py-0.5 bg-[#142342] text-[#fde047] text-[9px]">
                            {fl.shortLabel}
                          </span>
                          <span className="truncate">{fl.floorName}</span>
                        </div>
                        {lockedReason && (
                          <div className="text-[10px] font-bold text-[#b91c1c] mt-0.5">
                            LOCKED: {lockedReason}
                          </div>
                        )}
                      </div>
                      <span className="font-pixel text-[9px] shrink-0 text-[#26568f]">
                        {isCurrent ? 'HERE' : lockedReason ? 'LOCKED' : 'GO ▶'}
                      </span>
                    </button>
                  );
                })}
                <button
                  onClick={() => {
                    audio.cancel();
                    setElevatorState(null);
                  }}
                  className="w-full gba-btn gba-btn-cream py-2 font-pixel text-[10px]"
                >
                  STEP BACK
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Academy Classes, Exams & Dorm Study Desk Modal */}
      {academyRequest && (
        <AcademyModal
          save={save}
          request={academyRequest}
          onUpdateSave={(next) => {
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
            checkNewUnlocks(next);
          }}
          onLaunchPracticalDuel={(oppId, label, onWinReward) => {
            pendingPracticalRef.current = { label, onWinReward };
            setActiveDuelNpcId(oppId);
          }}
          onNotify={showToast}
          onClose={() => setAcademyRequest(null)}
        />
      )}

      {/* The Meridian Conspiracy Ending & New Game+ Modal */}
      {endingModalOpen && (
        <CampaignEndingModal
          save={save}
          onStartNewGamePlus={() => {
            setEndingModalOpen(false);
            const cur = saveRef.current;
            const ngPlusSave: SaveData = {
              ...resetStoryForNewGamePlus(cur),
              speedrun: {
                enabled: Boolean(cur.settings.speedrunMode),
                runElapsedSeconds: 0,
                splits: [],
                startedAtIso: new Date().toISOString(),
              },
            };
            saveRef.current = ngPlusSave;
            onSaveChange(ngPlusSave);
            saveToSlot(AUTO_SLOT, ngPlusSave);
            triggerWarp('moving_train_car', 4, 5, 'right');
            showToast(`New Game+ #${ngPlusSave.story?.newGamePlusCount ?? 1} Started aboard the Duelist Express!`);
          }}
          onOpenCredits={() => {
            setEndingModalOpen(false);
            setCreditsOpen(true);
          }}
          onClose={() => setEndingModalOpen(false)}
        />
      )}

      {/* Underground Duelist Network Modal */}
      {undergroundTab && (
        <UndergroundModal
          save={save}
          initialTab={undergroundTab}
          onUpdateSave={(updater) => {
            const next = updater(saveRef.current);
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
            checkNewUnlocks(next);
            initNpcsForMap(playerRef.current.mapId, next);
          }}
          onStartDuel={(req) => {
            setUndergroundTab(null);
            setActiveUndergroundDuel(req);
          }}
          onWarpToMap={(destMapId) => {
            setUndergroundTab(null);
            const pt = findSafeArrivalTile(destMapId);
            triggerWarp(destMapId, pt.x, pt.y, pt.facing);
          }}
          onNotify={showToast}
          onClose={() => setUndergroundTab(null)}
        />
      )}

      {/* Active Underground / Shadow / Tournament / Bounty Duel Arena */}
      {activeUndergroundDuel && (() => {
        const req = activeUndergroundDuel;
        let oppName = '';
        let oppTitle = '';
        let oppBoardThemeId: BoardThemeId = 'cybernetic';
        let oppDeckDef: DeckDefinition;
        let startingLp = 8000;
        let aiDiff: 'academy' | 'rival' | 'boss' = 'rival';
        let badge = 'UNDERGROUND DUEL';
        let shadowPres: ShadowDuelPresentation | undefined;
        let shadowBurnLp = 0;
        let shadowBurnLabel: string | undefined;
        let isShadow = false;
        let isTournament = false;
        let isFinal = false;

        if (req.kind === 'opponent') {
          const o = req.opponent;
          oppName = o.name;
          oppTitle = o.title;
          oppBoardThemeId = o.arenaId === 'arena_colosseum' ? 'red_eyes' : o.arenaId === 'arena_shadow_sanctum' ? 'shadow_realm' : 'cybernetic';
          oppDeckDef = { id: o.id, description: `${o.title} — ${o.deck.name}`, ...o.deck };
          startingLp = o.startingLp ?? 8000;
          aiDiff = o.aiTier >= 4 ? 'boss' : 'rival';
          badge = o.stakeDp > 0 ? `UNDERGROUND ANTE (${o.stakeDp} DP)` : 'UNDERGROUND RANKED';
        } else if (req.kind === 'tournament') {
          const cup = req.tournament;
          const oppId = cup.opponentIds[req.roundIdx] ?? cup.opponentIds[0];
          const o = UNDERGROUND_OPPONENTS.find((u) => u.id === oppId) ?? UNDERGROUND_OPPONENTS[0];
          isTournament = true;
          isFinal = req.roundIdx === cup.opponentIds.length - 1;
          oppName = o.name;
          oppTitle = `${cup.name} · Round ${req.roundIdx + 1}/${cup.opponentIds.length}`;
          oppBoardThemeId = cup.isSecretChampionship ? 'shadow_realm' : cup.arenaId === 'arena_colosseum' ? 'red_eyes' : 'cybernetic';
          oppDeckDef = { id: o.id, description: `${cup.name} — ${o.deck.name}`, ...o.deck };
          startingLp = 8000;
          aiDiff = isFinal || o.aiTier >= 4 ? 'boss' : 'rival';
          badge = `${cup.name} · R${req.roundIdx + 1}`;
          if (cup.isSecretChampionship) {
            isShadow = true;
            shadowBurnLp = 150;
            shadowBurnLabel = 'Secret Shadow Championship Burn';
            shadowPres = {
              arenaTitle: 'SHADOW SOVEREIGN CHAMPIONSHIP',
              introQuote: o.introLine,
              hazardText: 'Shadow Burn: -150 LP / End Phase',
              auraHex: '#a855f7',
            };
          }
        } else if (req.kind === 'shadow') {
          const sh = req.shadow;
          isShadow = true;
          oppName = sh.name;
          oppTitle = sh.title;
          oppBoardThemeId = sh.boardThemeId;
          oppDeckDef = { id: sh.id, description: `${sh.title} — ${sh.deck.name}`, ...sh.deck };
          startingLp = sh.startingLp;
          aiDiff = sh.aiTier >= 4 ? 'boss' : 'rival';
          badge = 'SHADOW DUEL';
          shadowBurnLp = sh.hazardLpPerTurn;
          shadowBurnLabel = sh.hazardText;
          shadowPres = {
            arenaTitle: sh.arenaTitle,
            introQuote: sh.introQuote.replaceAll('{player}', save.player.name),
            hazardText: sh.hazardText,
            auraHex: sh.auraHex,
          };
        } else {
          const st = req.stage;
          oppName = st.targetName;
          oppTitle = `${req.contract.difficulty} Bounty · Stage ${st.stage}/${req.contract.stages.length}`;
          oppDeckDef = { id: `${req.contract.id}_s${st.stage}`, description: `${req.contract.codeName} — ${st.deck.name}`, ...st.deck };
          startingLp = st.startingLp;
          aiDiff = st.aiTier >= 4 ? 'boss' : st.aiTier >= 3 ? 'rival' : 'academy';
          badge = `BOUNTY · ${req.contract.difficulty}`;
        }

        const track = getDuelTrackForContext({
          isShadowDuel: isShadow,
          isBoss: aiDiff === 'boss',
          isRival: aiDiff === 'rival',
          isTournament,
          isTournamentFinal: isFinal,
        });

        const oppBoard = buildConfigFromTheme(oppBoardThemeId, oppTitle);

        return (
          <DuelArena
            playerName={save.player.name}
            playerAppearance={save.player.appearance}
            playerDeck={getActiveDeck()}
            opponentName={oppName}
            opponentTitle={oppTitle}
            opponentAppearance={{
              gender: 'male',
              frontHair: 'swept_rival',
              backHair: 'cropped',
              hairColor: '#1e293b',
              skinTone: '#f1c29b',
              eyeColor: isShadow ? '#c084fc' : '#ef4444',
              topStyle: 'street_jacket',
              jacketStyle: 'gothic_tailcoat',
              jacketColor: isShadow ? '#3b0764' : '#1e293b',
              bottomStyle: 'cargo_pants',
              shoeStyle: 'combat_boots',
            }}
            opponentDeck={oppDeckDef}
            boardConfig={playerBoardConfig ?? getValidatedActiveBoard(save)}
            opponentBoardConfig={oppBoard}
            onOpenBoardEditor={onOpenBoardEditor}
            bgmTrack={track}
            hologramStyle={save.competitive?.equippedHologram ?? 'solid_vision_cyan'}
            initialHologramsEnabled={save.competitive?.hologramsEnabled ?? true}
            venueId={isShadow ? 'shadow_arena' : isTournament ? 'island_colosseum' : undefined}
            modeBadge={badge}
            shadowDuel={shadowPres}
            modifiers={{
              startingLp,
              aiDifficulty: aiDiff,
              shadowHazardLpPerTurn: shadowBurnLp || undefined,
              shadowHazardLabel: shadowBurnLabel,
            }}
            onComplete={(res) => {
              const cur = saveRef.current;
              const restoreAmbient = () => {
                const m = getMap(cur.position.mapId);
                audio.startBgm(getTrackForLocation(cur.position.mapId, m.isInterior, cur.settings.timeOfDay));
              };

              if (req.kind === 'tournament' && res.won) {
                const nextRound = req.roundIdx + 1;
                if (nextRound < req.tournament.opponentIds.length) {
                  showToast(`Round ${nextRound} Cleared! Advancing to next Underground challenger...`);
                  setActiveUndergroundDuel({
                    kind: 'tournament',
                    tournament: req.tournament,
                    roundIdx: nextRound,
                  });
                  return;
                }
                const out = applyUndergroundTournamentVictory(cur, req.tournament.id);
                const nextU = bumpDailyMetric(out.next, 'duel_wins_today', 1);
                onSaveChange(nextU);
                saveToSlot(AUTO_SLOT, nextU);
                checkNewUnlocks(nextU);
                showToast(out.summary);
                setActiveUndergroundDuel(null);
                restoreAmbient();
                return;
              }

              if (req.kind === 'tournament' && !res.won) {
                showToast(`Eliminated from ${req.tournament.name} in Round ${req.roundIdx + 1}.`);
                setActiveUndergroundDuel(null);
                restoreAmbient();
                return;
              }

              setActiveUndergroundDuel(null);
              restoreAmbient();

              if (req.kind === 'opponent') {
                const out = applyUndergroundOpponentResult(cur, req.opponent.id, res.won);
                const nextU = res.won ? bumpDailyMetric(out.next, 'duel_wins_today', 1) : out.next;
                onSaveChange(nextU);
                saveToSlot(AUTO_SLOT, nextU);
                checkNewUnlocks(nextU);
                showToast(out.summary);
              } else if (req.kind === 'shadow') {
                const out = applyShadowDuelResult(cur, req.shadow, res.won);
                const nextU = res.won ? bumpDailyMetric(out.next, 'duel_wins_today', 1) : out.next;
                onSaveChange(nextU);
                saveToSlot(AUTO_SLOT, nextU);
                checkNewUnlocks(nextU);
                showToast(out.summary);
              } else if (req.kind === 'bounty') {
                const out = applyBountyStageResult(cur, req.contract.id, req.stage.stage, res.won);
                const nextU = res.won ? bumpDailyMetric(out.next, 'duel_wins_today', 1) : out.next;
                onSaveChange(nextU);
                saveToSlot(AUTO_SLOT, nextU);
                checkNewUnlocks(nextU);
                initNpcsForMap(playerRef.current.mapId, nextU);
                showToast(out.summary);
              }
            }}
          />
        );
      })()}

      {/* Global Tournament Circuit & Ranking Modal */}
      {tournamentOpen && (
        <TournamentModal
          save={save}
          onUpdateSave={(next) => {
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
            checkNewUnlocks(next);
          }}
          onLaunchMatch={(req) => {
            setTournamentOpen(false);
            setActiveCircuitMatch(req);
          }}
          onOpenSpectator={() => {
            setTournamentOpen(false);
            setSpectatorOpen(true);
          }}
          onNotify={showToast}
          onClose={() => setTournamentOpen(false)}
        />
      )}

      {/* Live Championship Broadcast & Spectator Modal */}
      {spectatorOpen && (
        <SpectatorModal
          save={save}
          onUpdateSave={(next) => {
            saveRef.current = next;
            onSaveChange(next);
            saveToSlot(AUTO_SLOT, next);
          }}
          onNotify={showToast}
          onClose={() => setSpectatorOpen(false)}
        />
      )}

      {/* 10 PM Curfew Supervising Patrol Interception Modal */}
      {curfewEncounter && (() => {
        const hasPass =
          Boolean(save.flags.curfew_night_pass) ||
          Boolean(save.flags.authorized_night_mission);
        const handleCurfewChoice = (choice: CurfewResolutionChoice) => {
          const res = resolveCurfewEncounter(saveRef.current, curfewEncounter.cfg.facultyId, choice);
          saveRef.current = res.next;
          onSaveChange(res.next);
          saveToSlot(AUTO_SLOT, res.next);
          setCurfewEncounter({
            cfg: curfewEncounter.cfg,
            outcomeText: res.message,
            escaped: res.escaped,
            detained: res.detained,
            warpTarget: res.warpTarget,
          });
          if (res.escaped) {
            audio.confirm();
          } else {
            audio.cancel();
          }
        };
        const dismissOutcome = () => {
          const enc = curfewEncounter;
          setCurfewEncounter(null);
          lastCurfewGraceAtRef.current = Date.now();
          if (enc.detained && enc.warpTarget) {
            triggerWarp(
              enc.warpTarget.mapId,
              enc.warpTarget.x,
              enc.warpTarget.y,
              enc.warpTarget.facing
            );
          }
        };
        return (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="gba-frame max-w-md w-full overflow-hidden text-[#142342]">
              <div className="bg-[#7f1d1d] border-b-2 border-[#142342] px-4 py-2.5 flex items-center justify-between">
                <div className="font-pixel text-xs text-[#fef08a]">
                  10 PM CURFEW NIGHT PATROL!
                </div>
                <span className="font-pixel text-[8px] px-2 py-0.5 bg-[#0b1326] text-[#fca5a5] border border-[#f87171]">
                  {formatGameClock(save.academic.minuteOfDay ?? 1320)}
                </span>
              </div>
              <div className="p-4 space-y-3 bg-[#f6f2e2] text-xs">
                <div className="gba-inset p-3 bg-[#fffdf4]">
                  <div className="font-bold text-[#1b3b66]">
                    {curfewEncounter.cfg.name} · {curfewEncounter.cfg.title}
                  </div>
                  <p className="mt-1.5 text-[#334155] leading-relaxed">
                    {curfewEncounter.outcomeText ??
                      '"Halt! It is past 10:00 PM curfew—students must return to their assigned dormitory quarters unless carrying an authorized Night Pass."'}
                  </p>
                </div>

                {!curfewEncounter.outcomeText ? (
                  <div className="space-y-1.5">
                    <button
                      onClick={() => handleCurfewChoice('cooperate')}
                      className="gba-btn gba-btn-cream w-full py-2 px-3 text-left font-pixel text-[9px]"
                    >
                      1. COOPERATE &amp; RETURN TO DORM (-1 Approval, Safe Escort)
                    </button>
                    <button
                      onClick={() => handleCurfewChoice('explain')}
                      className="gba-btn gba-btn-gold w-full py-2 px-3 text-left font-pixel text-[9px]"
                    >
                      2. EXPLAIN &amp; REQUEST LENIENCY (Capped Faculty Grace Roll)
                    </button>
                    {hasPass && (
                      <button
                        onClick={() => handleCurfewChoice('show_pass')}
                        className="gba-btn gba-btn-emerald w-full py-2 px-3 text-left font-pixel text-[9px]"
                      >
                        3. PRESENT NIGHT RESEARCH PASS (Safe Clearance)
                      </button>
                    )}
                    <button
                      onClick={() => handleCurfewChoice('evade')}
                      className="gba-btn gba-btn-red w-full py-2 px-3 text-left font-pixel text-[9px]"
                    >
                      {hasPass ? '4.' : '3.'} TRY TO SLIP PAST (Risk Detention + Rep Penalty)
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={dismissOutcome}
                    className="gba-btn gba-btn-blue w-full py-2 font-pixel text-[9px]"
                  >
                    {curfewEncounter.detained ? 'RETURN TO ASSIGNED QUARTERS ▶' : 'SLIP AWAY CAREFULLY ▶'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Active Global Circuit Tournament Duel Arena */}
      {activeCircuitMatch && (() => {
        const cfg = buildMatchLaunchConfig(
          save,
          activeCircuitMatch.opponentName,
          activeCircuitMatch.event
        );
        const venueMeta = ARENA_VENUES[activeCircuitMatch.event.venueId];
        const track = getDuelTrackForContext({
          isTournament: true,
          isTournamentFinal:
            activeCircuitMatch.event.category === 'world_championship' ||
            activeCircuitMatch.event.category === 'monthly',
          isShadowDuel: activeCircuitMatch.event.venueId === 'shadow_arena',
          isBoss: cfg.profile.aiDifficulty === 'boss',
          isRival: cfg.profile.aiDifficulty === 'rival',
        });
        return (
          <DuelArena
            playerName={cfg.playerTagLabel}
            playerAppearance={save.player.appearance}
            playerDeck={getActiveDeck()}
            opponentName={cfg.profile.name}
            opponentTitle={`${activeCircuitMatch.event.title} · ${activeCircuitMatch.roundSummary}`}
            opponentAppearance={cfg.profile.appearance}
            opponentDeck={cfg.deck}
            boardConfig={playerBoardConfig ?? getValidatedActiveBoard(save)}
            opponentBoardConfig={buildConfigFromTheme(
              venueMeta.boardThemeId,
              venueMeta.name
            )}
            onOpenBoardEditor={onOpenBoardEditor}
            bgmTrack={track}
            hologramStyle={save.competitive?.equippedHologram ?? 'solid_vision_cyan'}
            initialHologramsEnabled={save.competitive?.hologramsEnabled ?? true}
            venueId={activeCircuitMatch.event.venueId}
            venueName={venueMeta.name.toUpperCase()}
            modeBadge={`${activeCircuitMatch.event.title.toUpperCase()} · ${activeCircuitMatch.roundSummary.toUpperCase()}`}
            modifiers={{
              startingLp: activeCircuitMatch.event.startingLp,
              aiDifficulty: cfg.profile.aiDifficulty,
            }}
            onComplete={(res) => {
              const cur = saveRef.current;
              const m = getMap(cur.position.mapId);
              audio.startBgm(
                getTrackForLocation(cur.position.mapId, m.isInterior, cur.settings.timeOfDay)
              );

              const out = applyTournamentMatchOutcome(
                cur,
                activeCircuitMatch.event,
                res.won,
                activeCircuitMatch.opponentName
              );
              const nextSave = res.won ? bumpDailyMetric(out.next, 'duel_wins_today', 1) : out.next;
              onSaveChange(nextSave);
              saveToSlot(AUTO_SLOT, nextSave);
              checkNewUnlocks(nextSave);
              setActiveCircuitMatch(null);
              showToast(out.summary);
              setTournamentOpen(true);
            }}
          />
        );
      })()}

      {/* Credits Modal */}
      {creditsOpen && <CreditsModal endingId={save.story?.endingId} onClose={() => setCreditsOpen(false)} />}
    </div>
  );
}
