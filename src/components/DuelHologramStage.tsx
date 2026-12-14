import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getCard, type TcgCard } from '../data/tcgCards';
import type { DuelSide, DuelState, FieldMonster, FieldSpellTrap } from '../engine/duelEngine';
import {
  ATTRIBUTE_HOLO_PALETTE,
  buildMonsterHologramGroup,
  buildSpellTrapHologramGroup,
  clearHoloTextureCache,
  disposeThreeObject,
  type HologramAttributeKey,
  isWebGLAvailable,
  updateMonsterHologramAnimation,
  updateSpellTrapHologramAnimation,
} from '../engine/hologramModels';
import {
  buildFieldEnvironmentGroup,
  updateFieldEnvironmentAnimation,
} from '../engine/solidVisionEnvironments';
import {
  markCardVisuallyVerifiedInDuel,
  resolveFieldEnvironmentId,
  type FieldEnvironmentId,
  type SolidVisionDestructionPresentation,
} from '../engine/solidVisionRegistry';
import type {
  HoloSummonSpeed,
  HologramQualityPreset,
  HologramStyleId,
} from '../types/game';

interface MonsterSlotSpec {
  kind: 'monster';
  key: string;
  side: DuelSide;
  slot: number;
  monster: FieldMonster;
  opponentSide: boolean;
  equips: TcgCard[];
}

interface SpellTrapSlotSpec {
  kind: 'st';
  key: string;
  side: DuelSide;
  slot: number;
  st: FieldSpellTrap;
  opponentSide: boolean;
}

interface FieldCardSlotSpec {
  kind: 'field';
  key: string;
  side: DuelSide;
  passcode: string;
  opponentSide: boolean;
}

type StageSlotSpec = MonsterSlotSpec | SpellTrapSlotSpec | FieldCardSlotSpec;

interface TransientHoloEntry {
  id: string;
  zoneSelector: string;
  card: TcgCard;
  opponentSide: boolean;
  startMs: number;
  durationMs: number;
  group: THREE.Group | null;
}

interface DepartingHoloEntry {
  zoneKey: string;
  kind: 'monster' | 'st';
  group: THREE.Group;
  startMs: number;
  durationMs: number;
  wasDefense?: boolean;
  wasFaceDown?: boolean;
  opponentSide?: boolean;
  dissolveKind?: SolidVisionDestructionPresentation;
}

interface SlotRectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface EquipTetherLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

interface CachedSlotEntry {
  kind: 'monster' | 'st' | 'field';
  signature: string;
  group: THREE.Group;
  spawnStartMs: number;
  flipStartMs: number;
  wasFaceDown: boolean;
  summonType: string;
  defense: boolean;
  opponentSide: boolean;
}

export interface DuelHologramStageProps {
  duel: DuelState;
  mySide: DuelSide;
  oppSide: DuelSide;
  stageRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  styleId: HologramStyleId;
  holoQuality: HologramQualityPreset;
  holoReducedEffects: boolean;
  holoSummonSpeed: HoloSummonSpeed;
  fastForward: boolean;
}

const SUMMON_RING_COLORS: Record<string, number> = {
  NORMAL: 0x38bdf8,
  SPECIAL: 0xc084fc,
  FLIP: 0xfacc15,
  FUSION: 0xe879f9,
  RITUAL: 0x60a5fa,
  TRAP_MONSTER: 0xf472b6,
};

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '').toLowerCase();
    return /swiftshader|llvmpipe|softpipe|mesa offscreen|microsoft basic/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function DuelHologramStage({
  duel,
  mySide,
  oppSide,
  stageRef,
  enabled,
  styleId,
  holoQuality,
  holoReducedEffects,
  holoSummonSpeed,
  fastForward,
}: DuelHologramStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState<boolean>(() => isWebGLAvailable());
  const [fallbackRects, setFallbackRects] = useState<Record<string, SlotRectBox>>({});
  const [tetherLines, setTetherLines] = useState<EquipTetherLine[]>([]);

  const specsRef = useRef<StageSlotSpec[]>([]);
  const activeFieldEnvRef = useRef<FieldEnvironmentId | null>(null);
  const pendingTransientsRef = useRef<
    Array<{
      id: string;
      zoneSelector: string;
      card: TcgCard;
      opponentSide: boolean;
      durationMs: number;
    }>
  >([]);

  const configRef = useRef({
    enabled,
    styleId,
    holoQuality,
    holoReducedEffects,
    holoSummonSpeed,
    fastForward,
  });
  configRef.current = {
    enabled,
    styleId,
    holoQuality,
    holoReducedEffects,
    holoSummonSpeed,
    fastForward,
  };

  const summonMetaRef = useRef<Map<string, { summonType: string; startMs: number }>>(new Map());
  const attackStatesRef = useRef<Map<string, { startMs: number; durationMs: number }>>(new Map());
  const hitStatesRef = useRef<Map<string, { startMs: number; durationMs: number }>>(new Map());
  const dissolveKindByZoneRef = useRef<Map<string, SolidVisionDestructionPresentation>>(new Map());
  const lastSeenEventSeqRef = useRef<number>((duel.events ?? [])[(duel.events ?? []).length - 1]?.seq ?? 0);

  // Resolve active Field Spell environment across player (priority) or opponent
  const activeFieldPasscode = duel[mySide]?.fieldSpell ?? duel[oppSide]?.fieldSpell ?? null;
  activeFieldEnvRef.current = useMemo(() => {
    if (!activeFieldPasscode || activeFieldPasscode === '__hidden__') return null;
    return resolveFieldEnvironmentId(getCard(activeFieldPasscode));
  }, [activeFieldPasscode]);

  // Consume DuelActionEvents for Summon type, Combat lunge/recoil, Dissolution mode & Transient Spell/Trap bursts
  useEffect(() => {
    const events = duel.events ?? [];
    const now = performance.now();
    for (const ev of events) {
      if (ev.seq <= lastSeenEventSeqRef.current) continue;
      lastSeenEventSeqRef.current = ev.seq;
      const p = ev.payload ?? {};

      if (ev.kind === 'summon') {
        const sSide = p.side as DuelSide;
        const sSlot = Number(p.slot);
        const mon = duel[sSide]?.monsters?.[sSlot];
        if (mon) {
          summonMetaRef.current.set(mon.uid, {
            summonType: String(p.summonType ?? 'NORMAL'),
            startMs: now,
          });
        }
      } else if (ev.kind === 'trap_monster') {
        const sSide = p.side as DuelSide;
        const mSlot = Number(p.monsterSlot);
        const mon = duel[sSide]?.monsters?.[mSlot];
        if (mon) {
          summonMetaRef.current.set(mon.uid, {
            summonType: 'TRAP_MONSTER',
            startMs: now,
          });
        }
      } else if (ev.kind === 'attack_declare') {
        const aSide = p.attackerSide as DuelSide;
        const aSlot = Number(p.attackerSlot);
        const dur = configRef.current.holoSummonSpeed === 'fast' ? 380 : 650;
        if (aSide && Number.isFinite(aSlot)) {
          attackStatesRef.current.set(`mon_${aSide}_${aSlot}`, { startMs: now, durationMs: dur });
        }
        const tSide = p.targetSide as DuelSide | undefined;
        const tSlot = p.targetSlot;
        if (tSide && tSlot !== 'direct' && tSlot !== undefined) {
          hitStatesRef.current.set(`mon_${tSide}_${Number(tSlot)}`, {
            startMs: now + Math.round(dur * 0.3),
            durationMs: configRef.current.holoSummonSpeed === 'fast' ? 280 : 420,
          });
        }
      } else if (ev.kind === 'destroy') {
        const key = `mon_${String(p.side)}_${Number(p.slot)}`;
        dissolveKindByZoneRef.current.set(key, 'polygon_shatter');
        hitStatesRef.current.set(key, { startMs: now, durationMs: 360 });
      } else if (ev.kind === 'banish') {
        dissolveKindByZoneRef.current.set(`mon_${String(p.side)}_${Number(p.slot)}`, 'banish_vortex');
      } else if (ev.kind === 'bounce' && p.slot !== undefined) {
        dissolveKindByZoneRef.current.set(`mon_${String(p.side)}_${Number(p.slot)}`, 'bounce_recall');
      } else if (ev.kind === 'tribute' && p.slot !== undefined) {
        dissolveKindByZoneRef.current.set(`mon_${String(p.side)}_${Number(p.slot)}`, 'tribute_ascension');
      } else if (ev.kind === 'destroy_st' && p.slot !== undefined) {
        dissolveKindByZoneRef.current.set(`st_${String(p.side)}_${Number(p.slot)}`, 'trap_snap_dissolve');
      } else if (ev.kind === 'negate' && p.slot !== undefined) {
        hitStatesRef.current.set(`mon_${String(p.side)}_${Number(p.slot)}`, { startMs: now, durationMs: 380 });
      } else if (
        (ev.kind === 'spell_activate' || ev.kind === 'trap_activate' || ev.kind === 'chain_push') &&
        !configRef.current.fastForward &&
        configRef.current.holoSummonSpeed !== 'instant'
      ) {
        const passcode = String(p.passcode ?? '');
        const evSide = (p.side as DuelSide) ?? mySide;
        const slot = typeof p.slot === 'number' ? p.slot : 2;
        if (passcode && passcode !== '__hidden__') {
          const card = getCard(passcode);
          // Continuous / Equip / Field cards persist in their real zone; transient vertical projections handle instant/hand Spells & Traps
          const isPersistent =
            card.spellTrapKind === 'Continuous' ||
            card.spellTrapKind === 'Equip' ||
            card.spellTrapKind === 'Field';
          if (!isPersistent || ev.kind === 'chain_push') {
            pendingTransientsRef.current.push({
              id: `${ev.seq}_${passcode}`,
              zoneSelector: `[data-duel-zone="st_${evSide}_${slot}"]`,
              card,
              opponentSide: evSide === oppSide,
              durationMs: configRef.current.holoSummonSpeed === 'fast' ? 560 : 950,
            });
          }
        }
      }
    }
  }, [duel, mySide, oppSide]);

  // Build unified visual spec list for all Monsters (with attached Equips), S/T Zones, and Field Podiums
  const activeSpecs = useMemo<StageSlotSpec[]>(() => {
    const out: StageSlotSpec[] = [];

    // Collect all face-up Equip Spells on either side keyed by target monster uid
    const equipsByUid = new Map<string, TcgCard[]>();
    for (const side of [oppSide, mySide] as const) {
      const sts = duel[side]?.spellTraps ?? [];
      for (const st of sts) {
        if (st && !st.faceDown && st.equippedToUid) {
          const list = equipsByUid.get(st.equippedToUid) ?? [];
          list.push(getCard(st.passcode));
          equipsByUid.set(st.equippedToUid, list);
        }
      }
    }

    for (const side of [oppSide, mySide] as const) {
      const isOpp = side === oppSide;
      const d = duel[side];
      if (!d) continue;

      for (let i = 0; i < 5; i++) {
        const mon = d.monsters[i];
        if (mon) {
          out.push({
            kind: 'monster',
            key: `mon_${side}_${i}`,
            side,
            slot: i,
            monster: mon,
            opponentSide: isOpp,
            equips: equipsByUid.get(mon.uid) ?? [],
          });
        }
        const st = d.spellTraps[i];
        if (st) {
          out.push({
            kind: 'st',
            key: `st_${side}_${i}`,
            side,
            slot: i,
            st,
            opponentSide: isOpp,
          });
        }
      }

      if (d.fieldSpell) {
        out.push({
          kind: 'field',
          key: `field_${side}`,
          side,
          passcode: d.fieldSpell,
          opponentSide: isOpp,
        });
      }
    }
    return out;
  }, [duel, mySide, oppSide]);
  specsRef.current = activeSpecs;

  const use2DFallback = !enabled || holoQuality === 'low' || !webglReady;

  const equipTetherSpecs = useMemo(() => {
    const monKeyByUid = new Map<string, string>();
    for (const spec of activeSpecs) {
      if (spec.kind === 'monster') {
        monKeyByUid.set(spec.monster.uid, spec.key);
      }
    }
    const pairs: Array<{ id: string; stKey: string; monKey: string; color: string }> = [];
    for (const spec of activeSpecs) {
      if (spec.kind === 'st' && !spec.st.faceDown && spec.st.equippedToUid) {
        const monKey = monKeyByUid.get(spec.st.equippedToUid);
        if (!monKey) continue;
        const card = getCard(spec.st.passcode);
        pairs.push({
          id: `${spec.key}->${monKey}:${spec.st.uid}`,
          stKey: spec.key,
          monKey,
          color: card.category === 'trap' ? '#f472b6' : '#38bdf8',
        });
      }
    }
    return pairs;
  }, [activeSpecs]);

  // Measure DOM endpoints for persistent Equip Energy Tethers
  useEffect(() => {
    if (!enabled || equipTetherSpecs.length === 0) {
      setTetherLines([]);
      return;
    }
    const container = stageRef.current;
    if (!container) return;

    const measureTethers = () => {
      const cRect = container.getBoundingClientRect();
      const lines: EquipTetherLine[] = [];
      for (const pair of equipTetherSpecs) {
        const stEl = container.querySelector<HTMLElement>(`[data-duel-zone="${pair.stKey}"]`);
        const monEl = container.querySelector<HTMLElement>(`[data-duel-zone="${pair.monKey}"]`);
        if (!stEl || !monEl) continue;
        const r1 = stEl.getBoundingClientRect();
        const r2 = monEl.getBoundingClientRect();
        lines.push({
          id: pair.id,
          x1: r1.left - cRect.left + r1.width / 2,
          y1: r1.top - cRect.top + r1.height / 2,
          x2: r2.left - cRect.left + r2.width / 2,
          y2: r2.top - cRect.top + r2.height / 2,
          color: pair.color,
        });
      }
      setTetherLines(lines);
    };

    measureTethers();
    const ro = new ResizeObserver(measureTethers);
    ro.observe(container);
    window.addEventListener('resize', measureTethers);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureTethers);
    };
  }, [enabled, stageRef, equipTetherSpecs]);

  // Measure DOM slot rects for 2D low-quality / software fallback
  useEffect(() => {
    if (!enabled || !use2DFallback) return;
    const container = stageRef.current;
    if (!container) return;

    const measure = () => {
      const cRect = container.getBoundingClientRect();
      const next: Record<string, SlotRectBox> = {};
      for (const spec of specsRef.current) {
        const el = container.querySelector<HTMLElement>(`[data-duel-zone="${spec.key}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        next[spec.key] = {
          left: r.left - cRect.left,
          top: r.top - cRect.top,
          width: r.width,
          height: r.height,
        };
      }
      setFallbackRects(next);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [enabled, use2DFallback, stageRef, activeSpecs]);

  // Unified Three.js Solid Vision WebGL Stage
  useEffect(() => {
    if (!enabled || holoQuality === 'low') return;
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !webglReady) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: holoQuality === 'high' || holoQuality === 'ultra',
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const glCtx = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(glCtx);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    renderer.setScissorTest(true);
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    let pmremGen: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      try {
        pmremGen = new THREE.PMREMGenerator(renderer);
        envTarget = pmremGen.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envTarget.texture;
      } catch {
        // Safe skip if PMREM unsupported
      }
    }

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(1.8, 3.6, 2.5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-1.9, 1.8, -2.2);
    scene.add(hemi, keyLight, rimLight);

    const slotCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    slotCamera.position.set(0, 1.08, 2.25);
    slotCamera.lookAt(0, 0.42, 0);

    const envCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    envCamera.position.set(0, 2.1, 5.2);
    envCamera.lookAt(0, 0.75, -2.8);

    const slotCache = new Map<string, CachedSlotEntry>();
    const departingList: DepartingHoloEntry[] = [];
    const activeTransients: TransientHoloEntry[] = [];

    let currentEnvId: FieldEnvironmentId | null = null;
    let currentEnvGroup: THREE.Group | null = null;
    let currentEnvStartMs = 0;
    let outgoingEnvGroup: THREE.Group | null = null;
    let outgoingEnvStartMs = 0;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const pr = isSoftwareGl
        ? 1
        : holoQuality === 'high' || holoQuality === 'ultra'
          ? Math.min(2, window.devicePixelRatio || 1)
          : Math.min(1.25, window.devicePixelRatio || 1);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);
    window.addEventListener('resize', syncSize);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    const t0 = performance.now();

    const scheduleNext = (cb: (now: number) => void) => {
      if (disposed) return;
      if (isSoftwareGl && typeof (glCtx as WebGL2RenderingContext).fenceSync === 'function') {
        const gl2 = glCtx as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              timerId = window.setTimeout(poll, 16);
              return;
            }
            gl2.deleteSync(sync);
            timerId = window.setTimeout(() => cb(performance.now()), 80);
          };
          timerId = window.setTimeout(poll, 16);
          return;
        }
      }
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => cb(performance.now()), 80);
      } else {
        rafId = window.requestAnimationFrame(cb);
      }
    };

    const renderFrame = (now: number) => {
      if (disposed) return;
      const cfg = configRef.current;
      if (!cfg.enabled || cfg.holoQuality === 'low') {
        scheduleNext(renderFrame);
        return;
      }

      const cRect = container.getBoundingClientRect();
      const stageW = cRect.width;
      const stageH = cRect.height;
      if (stageW <= 0 || stageH <= 0) {
        scheduleNext(renderFrame);
        return;
      }

      // Immediate Spacebar fast-forward flush of transient/departing FX
      if (cfg.fastForward || cfg.holoSummonSpeed === 'instant') {
        pendingTransientsRef.current = [];
        for (const t of activeTransients) {
          if (t.group) {
            scene.remove(t.group);
            disposeThreeObject(t.group);
          }
        }
        activeTransients.length = 0;
        for (const dep of departingList) {
          scene.remove(dep.group);
          disposeThreeObject(dep.group);
        }
        departingList.length = 0;
      }

      // Sync newly queued transient Spell/Trap activation bursts
      while (pendingTransientsRef.current.length > 0) {
        const q = pendingTransientsRef.current.shift()!;
        const built = buildSpellTrapHologramGroup(q.card, {
          styleId: cfg.styleId,
          faceDown: false,
          opponentSide: q.opponentSide,
        });
        built.visible = false;
        scene.add(built);
        markCardVisuallyVerifiedInDuel(q.card.passcode);
        activeTransients.push({
          ...q,
          startMs: now,
          group: built,
        });
      }

      const specs = specsRef.current;
      const activeKeys = new Set(specs.map((s) => s.key));

      // Move removed slots into departing dissolution queue (or dispose if fastForward/reduced)
      for (const [key, entry] of slotCache.entries()) {
        if (!activeKeys.has(key)) {
          const dk =
            dissolveKindByZoneRef.current.get(key) ??
            (entry.kind === 'monster' ? 'polygon_shatter' : 'upward_dissolve');
          dissolveKindByZoneRef.current.delete(key);
          if (
            !cfg.fastForward &&
            !cfg.holoReducedEffects &&
            cfg.holoSummonSpeed !== 'instant' &&
            (entry.kind === 'monster' || entry.kind === 'st')
          ) {
            departingList.push({
              zoneKey: key,
              kind: entry.kind,
              group: entry.group,
              startMs: now,
              durationMs: cfg.holoSummonSpeed === 'fast' ? 380 : 620,
              wasDefense: entry.defense,
              wasFaceDown: entry.wasFaceDown,
              opponentSide: entry.opponentSide,
              dissolveKind: dk,
            });
          } else {
            scene.remove(entry.group);
            disposeThreeObject(entry.group);
          }
          slotCache.delete(key);
        }
      }

      // Purge finished departing objects
      for (let i = departingList.length - 1; i >= 0; i--) {
        if (now - departingList[i].startMs >= departingList[i].durationMs) {
          scene.remove(departingList[i].group);
          disposeThreeObject(departingList[i].group);
          departingList.splice(i, 1);
        }
      }

      // Purge finished transient Spell/Trap bursts
      for (let i = activeTransients.length - 1; i >= 0; i--) {
        if (now - activeTransients[i].startMs >= activeTransients[i].durationMs) {
          if (activeTransients[i].group) {
            scene.remove(activeTransients[i].group!);
            disposeThreeObject(activeTransients[i].group!);
          }
          activeTransients.splice(i, 1);
        }
      }

      // Sync Field Spell 3D Environment with true 1.5s crossfade
      const nextEnvId = activeFieldEnvRef.current;
      if (nextEnvId !== currentEnvId) {
        if (outgoingEnvGroup) {
          scene.remove(outgoingEnvGroup);
          disposeThreeObject(outgoingEnvGroup);
          outgoingEnvGroup = null;
        }
        if (currentEnvGroup) {
          if (cfg.fastForward || cfg.holoReducedEffects || cfg.holoSummonSpeed === 'instant') {
            scene.remove(currentEnvGroup);
            disposeThreeObject(currentEnvGroup);
          } else {
            outgoingEnvGroup = currentEnvGroup;
            outgoingEnvGroup.visible = false;
            outgoingEnvStartMs = now;
          }
          currentEnvGroup = null;
        }
        currentEnvId = nextEnvId;
        if (nextEnvId) {
          const builtEnv = buildFieldEnvironmentGroup(nextEnvId);
          currentEnvGroup = builtEnv.group;
          currentEnvGroup.visible = false;
          currentEnvStartMs = now;
          scene.add(currentEnvGroup);
        }
      }

      if (outgoingEnvGroup) {
        const outAge = now - outgoingEnvStartMs;
        if (outAge >= 1500 || cfg.fastForward || cfg.holoSummonSpeed === 'instant') {
          scene.remove(outgoingEnvGroup);
          disposeThreeObject(outgoingEnvGroup);
          outgoingEnvGroup = null;
        }
      }

      const summonDurationMs =
        cfg.fastForward || cfg.holoSummonSpeed === 'instant'
          ? 0
          : cfg.holoSummonSpeed === 'fast'
            ? 280
            : 540;

      renderer.setScissor(0, 0, stageW, stageH);
      renderer.setViewport(0, 0, stageW, stageH);
      renderer.clear();

      const elapsedSec = (now - t0) / 1000;

      // 1) Render 3D Field Spell Environment backdrop (crossfading outgoing & incoming smoothly over 1.5s)
      if (outgoingEnvGroup || currentEnvGroup) {
        for (const other of slotCache.values()) other.group.visible = false;
        for (const dep of departingList) dep.group.visible = false;
        for (const tr of activeTransients) {
          if (tr.group) tr.group.visible = false;
        }

        if (outgoingEnvGroup) {
          const outOpacity = Math.max(0, 1 - (now - outgoingEnvStartMs) / 1500);
          outgoingEnvGroup.visible = true;
          updateFieldEnvironmentAnimation(outgoingEnvGroup, elapsedSec, outOpacity, cfg.holoReducedEffects);
        }

        if (currentEnvGroup) {
          const fadeOpacity =
            cfg.fastForward || cfg.holoSummonSpeed === 'instant'
              ? 1
              : Math.min(1, (now - currentEnvStartMs) / 1500);
          currentEnvGroup.visible = true;
          updateFieldEnvironmentAnimation(currentEnvGroup, elapsedSec, fadeOpacity, cfg.holoReducedEffects);
        }

        envCamera.aspect = stageW / stageH;
        envCamera.updateProjectionMatrix();
        renderer.render(scene, envCamera);

        if (outgoingEnvGroup) outgoingEnvGroup.visible = false;
        if (currentEnvGroup) currentEnvGroup.visible = false;
      }

      // 2) Render Active Monster, Spell/Trap, and Field Podium Slots
      for (const spec of specs) {
        const el = container.querySelector<HTMLElement>(`[data-duel-zone="${spec.key}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;

        let sig = '';
        if (spec.kind === 'monster') {
          const eqSig = spec.equips.map((e) => e.passcode).join(',');
          sig = `mon:${spec.monster.uid}:${spec.monster.passcode}:${spec.monster.faceDown}:${spec.monster.position}:${eqSig}:${cfg.styleId}:${spec.opponentSide}`;
        } else if (spec.kind === 'st') {
          sig = `st:${spec.st.uid}:${spec.st.passcode}:${spec.st.faceDown}:${cfg.styleId}:${spec.opponentSide}`;
        } else {
          sig = `fld:${spec.passcode}:${cfg.styleId}:${spec.opponentSide}`;
        }

        let entry = slotCache.get(spec.key);
        if (!entry || entry.signature !== sig) {
          const wasFaceDown = entry ? entry.wasFaceDown : false;
          const prevFlipStart =
            entry && wasFaceDown && spec.kind === 'st' && !spec.st.faceDown ? now : entry?.flipStartMs ?? 0;

          if (entry) {
            scene.remove(entry.group);
            disposeThreeObject(entry.group);
          }

          if (spec.kind === 'monster') {
            const card = getCard(spec.monster.passcode);
            const sMeta = summonMetaRef.current.get(spec.monster.uid);
            const summonType = sMeta?.summonType ?? 'NORMAL';
            const built = buildMonsterHologramGroup(card, {
              styleId: cfg.styleId,
              faceDown: spec.monster.faceDown,
              defense: spec.monster.position === 'DEF',
              opponentSide: spec.opponentSide,
              summonType,
              equips: spec.equips,
            });
            if (!spec.monster.faceDown && spec.monster.passcode !== '__hidden__') {
              markCardVisuallyVerifiedInDuel(card.passcode);
              for (const eq of spec.equips) {
                markCardVisuallyVerifiedInDuel(eq.passcode);
              }
            }
            const summonRing = new THREE.Mesh(
              new THREE.RingGeometry(0.42, 0.52, 24),
              new THREE.MeshBasicMaterial({
                color: SUMMON_RING_COLORS[summonType] ?? 0x38bdf8,
                transparent: true,
                opacity: 0,
                side: THREE.DoubleSide,
              })
            );
            summonRing.rotation.x = -Math.PI / 2;
            summonRing.position.y = 0.04;
            summonRing.name = 'summonPulseRing';
            built.group.add(summonRing);
            scene.add(built.group);

            entry = {
              kind: 'monster',
              signature: sig,
              group: built.group,
              spawnStartMs: sMeta?.startMs ?? now,
              flipStartMs: prevFlipStart,
              wasFaceDown: spec.monster.faceDown,
              summonType,
              defense: spec.monster.position === 'DEF',
              opponentSide: spec.opponentSide,
            };
          } else if (spec.kind === 'st') {
            const card = getCard(spec.st.passcode);
            const group = buildSpellTrapHologramGroup(card, {
              styleId: cfg.styleId,
              faceDown: spec.st.faceDown,
              categoryHint: card.category === 'trap' ? 'trap' : 'spell',
              opponentSide: spec.opponentSide,
            });
            if (!spec.st.faceDown && spec.st.passcode !== '__hidden__') {
              markCardVisuallyVerifiedInDuel(card.passcode);
            }
            scene.add(group);
            entry = {
              kind: 'st',
              signature: sig,
              group,
              spawnStartMs: entry ? entry.spawnStartMs : now,
              flipStartMs: prevFlipStart,
              wasFaceDown: spec.st.faceDown,
              summonType: 'ST',
              defense: false,
              opponentSide: spec.opponentSide,
            };
          } else {
            const card = getCard(spec.passcode);
            const group = buildSpellTrapHologramGroup(card, {
              styleId: cfg.styleId,
              faceDown: false,
              categoryHint: 'spell',
              opponentSide: spec.opponentSide,
            });
            if (spec.passcode !== '__hidden__') {
              markCardVisuallyVerifiedInDuel(card.passcode);
            }
            scene.add(group);
            entry = {
              kind: 'field',
              signature: sig,
              group,
              spawnStartMs: now,
              flipStartMs: 0,
              wasFaceDown: false,
              summonType: 'FIELD',
              defense: false,
              opponentSide: spec.opponentSide,
            };
          }
          slotCache.set(spec.key, entry);
        }

        for (const other of slotCache.values()) other.group.visible = other === entry;
        for (const dep of departingList) dep.group.visible = false;
        for (const tr of activeTransients) {
          if (tr.group) tr.group.visible = false;
        }

        const spawnProgress =
          summonDurationMs <= 0 ? 1 : Math.min(1, (now - entry.spawnStartMs) / summonDurationMs);

        if (entry.kind === 'monster') {
          let attackProgress = 0;
          const atkMeta = attackStatesRef.current.get(spec.key);
          if (atkMeta) {
            const pAtk = (now - atkMeta.startMs) / atkMeta.durationMs;
            if (pAtk >= 1) {
              attackStatesRef.current.delete(spec.key);
            } else if (pAtk > 0) {
              attackProgress = pAtk;
            }
          }
          let hitProgress = 0;
          const hitMeta = hitStatesRef.current.get(spec.key);
          if (hitMeta) {
            const pHit = (now - hitMeta.startMs) / hitMeta.durationMs;
            if (pHit >= 1) {
              hitStatesRef.current.delete(spec.key);
            } else if (pHit > 0) {
              hitProgress = pHit;
            }
          }

          updateMonsterHologramAnimation(entry.group, elapsedSec, {
            reducedEffects: cfg.holoReducedEffects,
            defense: entry.defense,
            summonProgress: spawnProgress,
            attackProgress,
            hitProgress,
            basePosition: { x: 0, z: 0 },
            opponentSide: entry.opponentSide,
          });
          const ringObj = entry.group.getObjectByName('summonPulseRing') as THREE.Mesh | undefined;
          if (ringObj) {
            const mat = ringObj.material as THREE.MeshBasicMaterial;
            if (spawnProgress < 1 && !cfg.holoReducedEffects) {
              mat.opacity = (1 - spawnProgress) * 0.85;
              ringObj.scale.setScalar(0.7 + spawnProgress * 0.9);
            } else {
              mat.opacity = 0;
            }
          }
        } else {
          const flipProgress =
            entry.flipStartMs > 0 ? Math.min(1, (now - entry.flipStartMs) / 420) : 1;
          updateSpellTrapHologramAnimation(entry.group, elapsedSec, {
            reducedEffects: cfg.holoReducedEffects,
            faceDown: entry.wasFaceDown,
            flipProgress,
            spawnProgress,
          });
        }

        const padX = Math.max(10, r.width * 0.22);
        const vpW = r.width + padX * 2;
        const vpH = r.height * 1.48;
        const vpX = Math.max(0, r.left - cRect.left - padX);
        const vpTop = r.top - cRect.top - r.height * 0.36;
        const vpY = Math.max(0, stageH - (vpTop + vpH));
        const clampedW = Math.min(vpW, stageW - vpX);
        const clampedH = Math.min(vpH, stageH - vpY);
        if (clampedW <= 4 || clampedH <= 4) continue;

        slotCamera.aspect = clampedW / clampedH;
        slotCamera.updateProjectionMatrix();
        renderer.setViewport(vpX, vpY, clampedW, clampedH);
        renderer.setScissor(vpX, vpY, clampedW, clampedH);
        renderer.clearDepth();
        renderer.render(scene, slotCamera);
      }

      // 3) Render Departing Dissolutions (destroyed/banished/tributed/bounced holograms fading out smoothly)
      for (const dep of departingList) {
        const el = container.querySelector<HTMLElement>(`[data-duel-zone="${dep.zoneKey}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;

        for (const other of slotCache.values()) other.group.visible = false;
        for (const otherDep of departingList) otherDep.group.visible = otherDep === dep;
        for (const tr of activeTransients) {
          if (tr.group) tr.group.visible = false;
        }

        const dissolveProgress = Math.min(1, (now - dep.startMs) / dep.durationMs);
        if (dep.kind === 'monster') {
          updateMonsterHologramAnimation(dep.group, elapsedSec, {
            reducedEffects: cfg.holoReducedEffects,
            defense: dep.wasDefense,
            summonProgress: 1,
            dissolveProgress,
            dissolveKind: dep.dissolveKind,
            basePosition: { x: 0, z: 0 },
            opponentSide: dep.opponentSide,
          });
        } else {
          updateSpellTrapHologramAnimation(dep.group, elapsedSec, {
            reducedEffects: cfg.holoReducedEffects,
            faceDown: Boolean(dep.wasFaceDown),
            spawnProgress: 1,
            dissolveProgress,
          });
        }

        const padX = Math.max(10, r.width * 0.22);
        const vpW = r.width + padX * 2;
        const vpH = r.height * 1.48;
        const vpX = Math.max(0, r.left - cRect.left - padX);
        const vpTop = r.top - cRect.top - r.height * 0.36;
        const vpY = Math.max(0, stageH - (vpTop + vpH));
        const clampedW = Math.min(vpW, stageW - vpX);
        const clampedH = Math.min(vpH, stageH - vpY);
        if (clampedW <= 4 || clampedH <= 4) continue;

        slotCamera.aspect = clampedW / clampedH;
        slotCamera.updateProjectionMatrix();
        renderer.setViewport(vpX, vpY, clampedW, clampedH);
        renderer.setScissor(vpX, vpY, clampedW, clampedH);
        renderer.clearDepth();
        renderer.render(scene, slotCamera);
      }

      // 4) Render Transient Normal/Quick-Play/Ritual/Chain Spell & Trap Card Bursts
      for (const tr of activeTransients) {
        if (!tr.group) continue;
        const el = container.querySelector<HTMLElement>(tr.zoneSelector);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;

        for (const other of slotCache.values()) other.group.visible = false;
        for (const dep of departingList) dep.group.visible = false;
        for (const otherTr of activeTransients) {
          if (otherTr.group) otherTr.group.visible = otherTr === tr;
        }

        const age = now - tr.startMs;
        const life = age / tr.durationMs;
        const spawnProgress = Math.min(1, life / 0.28);
        const dissolveProgress = life > 0.68 ? Math.min(1, (life - 0.68) / 0.32) : 0;

        updateSpellTrapHologramAnimation(tr.group, elapsedSec, {
          reducedEffects: cfg.holoReducedEffects,
          faceDown: false,
          spawnProgress,
          dissolveProgress,
        });

        const padX = Math.max(12, r.width * 0.3);
        const vpW = r.width + padX * 2;
        const vpH = r.height * 1.65;
        const vpX = Math.max(0, r.left - cRect.left - padX);
        const vpTop = r.top - cRect.top - r.height * 0.45;
        const vpY = Math.max(0, stageH - (vpTop + vpH));
        const clampedW = Math.min(vpW, stageW - vpX);
        const clampedH = Math.min(vpH, stageH - vpY);
        if (clampedW <= 4 || clampedH <= 4) continue;

        slotCamera.aspect = clampedW / clampedH;
        slotCamera.updateProjectionMatrix();
        renderer.setViewport(vpX, vpY, clampedW, clampedH);
        renderer.setScissor(vpX, vpY, clampedW, clampedH);
        renderer.clearDepth();
        renderer.render(scene, slotCamera);
      }

      scheduleNext(renderFrame);
    };

    scheduleNext(renderFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
      if (outgoingEnvGroup) {
        scene.remove(outgoingEnvGroup);
        disposeThreeObject(outgoingEnvGroup);
      }
      if (currentEnvGroup) {
        scene.remove(currentEnvGroup);
        disposeThreeObject(currentEnvGroup);
      }
      for (const entry of slotCache.values()) {
        scene.remove(entry.group);
        disposeThreeObject(entry.group);
      }
      slotCache.clear();
      for (const dep of departingList) {
        scene.remove(dep.group);
        disposeThreeObject(dep.group);
      }
      departingList.length = 0;
      for (const tr of activeTransients) {
        if (tr.group) {
          scene.remove(tr.group);
          disposeThreeObject(tr.group);
        }
      }
      activeTransients.length = 0;
      envTarget?.dispose();
      pmremGen?.dispose();
      clearHoloTextureCache();
      renderer.dispose();
    };
  }, [enabled, holoQuality, webglReady, stageRef]);

  if (!enabled) return null;

  const tetherSvg =
    tetherLines.length > 0 ? (
      <svg
        className="pointer-events-none absolute inset-0 z-[19] w-full h-full overflow-visible"
        data-holo-equip-tethers="true"
        aria-hidden="true"
      >
        {tetherLines.map((line) => (
          <g key={line.id}>
            <line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.color}
              strokeOpacity={0.35}
              strokeWidth={5}
            />
            <line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.color}
              strokeOpacity={0.9}
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <circle cx={line.x2} cy={line.y2} r={5} fill={line.color} fillOpacity={0.75} />
          </g>
        ))}
      </svg>
    ) : null;

  if (use2DFallback) {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-0 z-[18] overflow-hidden"
          data-holo-mode="2d-fallback"
        >
          {activeSpecs.map((spec) => {
            const box = fallbackRects[spec.key];
            if (!box) return null;

            if (spec.kind === 'monster') {
              const card = getCard(spec.monster.passcode);
              const attr = (card.divineAttribute ? 'DIVINE' : card.attribute ?? 'LIGHT') as HologramAttributeKey;
              const pal = ATTRIBUTE_HOLO_PALETTE[attr] ?? ATTRIBUTE_HOLO_PALETTE.LIGHT;
              const isDef = spec.monster.position === 'DEF';
              return (
                <div
                  key={spec.key}
                  style={{ left: box.left, top: Math.max(0, box.top - 18), width: box.width }}
                  className="absolute flex flex-col items-center pointer-events-none"
                >
                  <div
                    style={{
                      borderColor: spec.monster.faceDown ? '#64748b' : pal.rimHex,
                      boxShadow: `0 0 8px ${pal.particleCss}55`,
                    }}
                    className="px-1.5 py-[2px] bg-[#081226]/90 border text-center max-w-full"
                  >
                    <div className="font-pixel text-[6px] text-[#f8fafc] truncate leading-tight">
                      {spec.monster.faceDown ? 'CONCEALED' : card.name}
                    </div>
                    {!spec.monster.faceDown && (
                      <div className="font-mono-num text-[6px] text-[#7dd3fc] leading-none">
                        {isDef ? 'DEF SHIELD' : `ATK ${card.atk ?? 0}`}
                        {spec.equips.length > 0 ? ` +${spec.equips.length}EQ` : ''}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (spec.kind === 'st') {
              const card = getCard(spec.st.passcode);
              const isTrap = card.category === 'trap';
              const borderCol = spec.st.faceDown ? '#94a3b8' : isTrap ? '#f472b6' : '#34d399';
              return (
                <div
                  key={spec.key}
                  style={{ left: box.left, top: Math.max(0, box.top - 14), width: box.width }}
                  className="absolute flex flex-col items-center pointer-events-none"
                >
                  <div
                    style={{ borderColor: borderCol }}
                    className="px-1 py-[1px] bg-[#081226]/90 border text-center max-w-full"
                  >
                    <div className="font-pixel text-[5px] text-[#f8fafc] truncate leading-tight">
                      {spec.st.faceDown ? 'SET CARD' : card.name}
                    </div>
                  </div>
                </div>
              );
            }

            const fCard = getCard(spec.passcode);
            return (
              <div
                key={spec.key}
                style={{ left: box.left, top: Math.max(0, box.top - 14), width: box.width }}
                className="absolute flex flex-col items-center pointer-events-none"
              >
                <div className="px-1 py-[1px] bg-[#081226]/90 border border-[#facc15] text-center max-w-full">
                  <div className="font-pixel text-[5px] text-[#fef08a] truncate leading-tight">
                    {fCard.name}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {tetherSvg}
      </>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-[18] w-full h-full block"
        data-holo-mode="webgl-3d"
        aria-hidden="true"
      />
      {tetherSvg}
    </>
  );
}
