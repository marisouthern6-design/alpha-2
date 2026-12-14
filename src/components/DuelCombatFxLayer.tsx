import { useEffect, useRef, type RefObject } from 'react';
import { getCard } from '../data/tcgCards';
import type { DuelSide, DuelState } from '../engine/duelEngine';
import type { HoloCombatSpeed } from '../types/game';

const ATTRIBUTE_FX_PALETTE: Record<string, { rimHex: string; particleCss: string }> = {
  LIGHT: { rimHex: '#fde047', particleCss: '#fef9c3' },
  DARK: { rimHex: '#a855f7', particleCss: '#e9d5ff' },
  FIRE: { rimHex: '#f97316', particleCss: '#fed7aa' },
  WATER: { rimHex: '#38bdf8', particleCss: '#bae6fd' },
  EARTH: { rimHex: '#d97706', particleCss: '#fde68a' },
  WIND: { rimHex: '#34d399', particleCss: '#a7f3d0' },
  DIVINE: { rimHex: '#facc15', particleCss: '#fef08a' },
};

const FIELD_WAVE_PALETTE: Record<string, { accent: string; secondary: string }> = {
  skyscraper_city: { accent: '#38bdf8', secondary: '#fde047' },
  umi_ocean: { accent: '#0ea5e9', secondary: '#a5f3fc' },
  yami_darkness: { accent: '#9333ea', secondary: '#f472b6' },
  wasteland_canyon: { accent: '#d97706', secondary: '#fde68a' },
  forest_glade: { accent: '#22c55e', secondary: '#bbf7d0' },
  fusion_gate_void: { accent: '#e879f9', secondary: '#60a5fa' },
};

interface Point2D {
  x: number;
  y: number;
}

type FxKind =
  | 'projectile'
  | 'damage'
  | 'heal'
  | 'destroy'
  | 'negate'
  | 'summon'
  | 'spell_activate'
  | 'trap_activate'
  | 'equip_tether'
  | 'field_wave'
  | 'fusion_converge'
  | 'chain_link'
  | 'banish'
  | 'tribute';

interface ActiveCombatFx {
  id: number;
  kind: FxKind;
  color: string;
  secondary: string;
  startMs: number;
  durationMs: number;
  from: Point2D;
  to: Point2D;
  label?: string;
}

export interface DuelCombatFxLayerProps {
  duel: DuelState;
  containerRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  holoReducedEffects: boolean;
  holoCombatSpeed: HoloCombatSpeed;
  fastForward: boolean;
}

const HARD_MAX_FX_MS = 1100;

function centerOfSelector(root: HTMLElement, selector: string): Point2D | null {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const rRoot = root.getBoundingClientRect();
  const rEl = el.getBoundingClientRect();
  return {
    x: rEl.left - rRoot.left + rEl.width / 2,
    y: rEl.top - rRoot.top + rEl.height / 2,
  };
}

export function DuelCombatFxLayer({
  duel,
  containerRef,
  enabled,
  holoReducedEffects,
  holoCombatSpeed,
  fastForward,
}: DuelCombatFxLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxQueueRef = useRef<ActiveCombatFx[]>([]);
  const lastSeqRef = useRef<number>((duel.events ?? [])[(duel.events ?? []).length - 1]?.seq ?? 0);
  const fxIdRef = useRef<number>(1);
  const cfgRef = useRef({ enabled, holoReducedEffects, holoCombatSpeed, fastForward });
  cfgRef.current = { enabled, holoReducedEffects, holoCombatSpeed, fastForward };

  // Instant Spacebar / fast-forward interrupt clears active effects cleanly
  useEffect(() => {
    if (fastForward || holoCombatSpeed === 'skip' || !enabled) {
      fxQueueRef.current = [];
    }
  }, [fastForward, holoCombatSpeed, enabled]);

  // Consume monotonic DuelActionEvents from duelEngine without blocking
  useEffect(() => {
    const events = duel.events ?? [];
    const root = containerRef.current;
    const cfg = cfgRef.current;
    if (!root || !cfg.enabled || cfg.fastForward || cfg.holoCombatSpeed === 'skip') {
      if (events.length > 0) {
        lastSeqRef.current = events[events.length - 1].seq;
      }
      return;
    }

    const durScale = cfg.holoCombatSpeed === 'fast' ? 0.55 : 1;
    const now = performance.now();
    const centerPt = { x: root.clientWidth / 2, y: root.clientHeight / 2 };

    for (const ev of events) {
      if (ev.seq <= lastSeqRef.current) continue;
      lastSeqRef.current = ev.seq;
      const p = ev.payload ?? {};

      const cardFromPayload =
        typeof p.passcode === 'string' && p.passcode && p.passcode !== '__hidden__'
          ? getCard(p.passcode)
          : null;
      const attrKey = String(
        p.attribute ??
          (cardFromPayload?.divineAttribute ? 'DIVINE' : cardFromPayload?.attribute ?? 'LIGHT')
      ).toUpperCase();
      const pal = ATTRIBUTE_FX_PALETTE[attrKey] ?? ATTRIBUTE_FX_PALETTE.LIGHT;

      if (ev.kind === 'attack_declare') {
        const atkSide = (p.attackerSide as DuelSide) ?? 'player';
        const atkSlot = Number(p.attackerSlot ?? 0);
        const tgtSide = (p.targetSide as DuelSide) ?? (atkSide === 'player' ? 'opponent' : 'player');
        const tgtSlot = p.targetSlot;
        const from =
          centerOfSelector(root, `[data-duel-zone="mon_${atkSide}_${atkSlot}"]`) ?? {
            x: root.clientWidth / 2,
            y: root.clientHeight * 0.65,
          };
        const to =
          tgtSlot === 'direct' || tgtSlot === undefined
            ? centerOfSelector(root, `[data-duel-lp="${tgtSide}"]`) ?? {
                x: root.clientWidth / 2,
                y: root.clientHeight * 0.14,
              }
            : centerOfSelector(root, `[data-duel-zone="mon_${tgtSide}_${tgtSlot}"]`) ?? {
                x: root.clientWidth / 2,
                y: root.clientHeight * 0.28,
              };

        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'projectile',
          color: pal.rimHex,
          secondary: pal.particleCss,
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(520 * durScale)),
          from,
          to,
        });
      } else if (ev.kind === 'damage') {
        const tgtSide = (p.targetSide as DuelSide) ?? 'opponent';
        const amt = Number(p.amount ?? 0);
        const pos = centerOfSelector(root, `[data-duel-lp="${tgtSide}"]`);
        if (pos && amt > 0) {
          fxQueueRef.current.push({
            id: fxIdRef.current++,
            kind: 'damage',
            color: '#ef4444',
            secondary: '#fef08a',
            startMs: now,
            durationMs: Math.min(HARD_MAX_FX_MS, Math.round(720 * durScale)),
            from: pos,
            to: pos,
            label: `-${amt}`,
          });
        }
      } else if (ev.kind === 'heal') {
        const side = (p.side as DuelSide) ?? 'player';
        const amt = Number(p.amount ?? 0);
        const pos = centerOfSelector(root, `[data-duel-lp="${side}"]`);
        if (pos && amt > 0) {
          fxQueueRef.current.push({
            id: fxIdRef.current++,
            kind: 'heal',
            color: '#22c55e',
            secondary: '#bbf7d0',
            startMs: now,
            durationMs: Math.min(HARD_MAX_FX_MS, Math.round(680 * durScale)),
            from: pos,
            to: pos,
            label: `+${amt}`,
          });
        }
      } else if (ev.kind === 'destroy' || ev.kind === 'destroy_st') {
        const side = (p.side as DuelSide) ?? 'opponent';
        const slot = Number(p.slot ?? 0);
        const sel =
          ev.kind === 'destroy_st'
            ? `[data-duel-zone="st_${side}_${slot}"]`
            : `[data-duel-zone="mon_${side}_${slot}"]`;
        const pos = centerOfSelector(root, sel) ?? centerPt;
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'destroy',
          color: cardFromPayload ? pal.rimHex : '#f97316',
          secondary: cardFromPayload ? pal.particleCss : '#fde047',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(540 * durScale)),
          from: pos,
          to: pos,
        });
      } else if (ev.kind === 'negate') {
        const side = (p.side as DuelSide) ?? 'opponent';
        const slot = p.slot !== undefined ? Number(p.slot) : null;
        const pos =
          slot !== null
            ? centerOfSelector(root, `[data-duel-zone="mon_${side}_${slot}"]`) ??
              centerOfSelector(root, `[data-duel-zone="st_${side}_${slot}"]`)
            : centerOfSelector(root, `[data-duel-lp="${side}"]`);
        if (pos) {
          fxQueueRef.current.push({
            id: fxIdRef.current++,
            kind: 'negate',
            color: '#38bdf8',
            secondary: '#f472b6',
            startMs: now,
            durationMs: Math.min(HARD_MAX_FX_MS, Math.round(580 * durScale)),
            from: pos,
            to: pos,
            label: 'NEGATED',
          });
        }
      } else if (ev.kind === 'summon' && !p.faceDown) {
        const sType = String(p.summonType ?? 'NORMAL');
        if (sType === 'FUSION' || sType === 'RITUAL' || sType === 'SPECIAL') {
          const side = (p.side as DuelSide) ?? 'player';
          const slot = Number(p.slot ?? 0);
          const pos = centerOfSelector(root, `[data-duel-zone="mon_${side}_${slot}"]`);
          if (pos) {
            fxQueueRef.current.push({
              id: fxIdRef.current++,
              kind: 'summon',
              color: sType === 'FUSION' ? '#e879f9' : sType === 'RITUAL' ? '#60a5fa' : pal.rimHex,
              secondary: '#fef08a',
              startMs: now,
              durationMs: Math.min(HARD_MAX_FX_MS, Math.round(500 * durScale)),
              from: pos,
              to: pos,
              label: sType,
            });
          }
        }
      } else if (ev.kind === 'spell_activate' || ev.kind === 'trap_activate' || ev.kind === 'trap_monster') {
        const side = (p.side as DuelSide) ?? 'player';
        const stSlot = typeof p.slot === 'number' ? p.slot : typeof p.stSlot === 'number' ? p.stSlot : 2;
        const from = centerOfSelector(root, `[data-duel-zone="st_${side}_${stSlot}"]`) ?? centerPt;
        const monSlot = typeof p.monsterSlot === 'number' ? p.monsterSlot : null;
        const to =
          ev.kind === 'trap_monster' && monSlot !== null
            ? centerOfSelector(root, `[data-duel-zone="mon_${side}_${monSlot}"]`) ?? from
            : from;
        const isTrap = ev.kind === 'trap_activate' || ev.kind === 'trap_monster';
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: isTrap ? 'trap_activate' : 'spell_activate',
          color: ev.kind === 'trap_monster' ? '#e879f9' : isTrap ? '#f472b6' : '#34d399',
          secondary: isTrap ? '#fbcfe8' : '#a7f3d0',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(ev.kind === 'trap_monster' ? 760 : 620 * durScale)),
          from,
          to,
          label: ev.kind === 'trap_monster' ? 'TRAP MONSTER' : undefined,
        });
      } else if (ev.kind === 'equip_attach' || ev.kind === 'equip_detach') {
        const side = (p.side as DuelSide) ?? 'player';
        const stSlot = Number(p.slot ?? 0);
        const tgtSide = (p.targetSide as DuelSide) ?? side;
        const tgtSlot = Number(p.targetSlot ?? 0);
        const from = centerOfSelector(root, `[data-duel-zone="st_${side}_${stSlot}"]`) ?? centerPt;
        const to = centerOfSelector(root, `[data-duel-zone="mon_${tgtSide}_${tgtSlot}"]`) ?? centerPt;
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'equip_tether',
          color: ev.kind === 'equip_attach' ? '#38bdf8' : '#fb923c',
          secondary: '#fef08a',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(640 * durScale)),
          from,
          to,
        });
      } else if (ev.kind === 'field_spell') {
        const side = (p.side as DuelSide) ?? 'player';
        const envId = String(p.fieldEnvironmentId ?? 'skyscraper_city');
        const spec = FIELD_WAVE_PALETTE[envId];
        const from = centerOfSelector(root, `[data-duel-zone="field_${side}"]`) ?? centerPt;
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'field_wave',
          color: spec ? spec.accent : '#facc15',
          secondary: spec ? spec.secondary : '#38bdf8',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(920 * durScale)),
          from,
          to: centerPt,
          label: envId.replace(/_/g, ' ').toUpperCase(),
        });
      } else if (ev.kind === 'fusion_converge' || ev.kind === 'ritual_summon') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = Number(p.slot ?? 2);
        const to = centerOfSelector(root, `[data-duel-zone="mon_${side}_${slot}"]`) ?? centerPt;
        const isRitual = ev.kind === 'ritual_summon';
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'fusion_converge',
          color: isRitual ? '#60a5fa' : '#e879f9',
          secondary: '#fef08a',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(780 * durScale)),
          from: { x: to.x, y: to.y - 40 },
          to,
        });
      } else if (ev.kind === 'chain_push' || ev.kind === 'chain_resolve') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = typeof p.sourceSlot === 'number' ? p.sourceSlot : 2;
        const zone = String(p.sourceZone ?? 'spellTrap');
        const sel =
          zone === 'monster'
            ? `[data-duel-zone="mon_${side}_${slot}"]`
            : zone === 'field'
              ? `[data-duel-zone="field_${side}"]`
              : `[data-duel-zone="st_${side}_${slot}"]`;
        const pos = centerOfSelector(root, sel) ?? centerPt;
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'chain_link',
          color: ev.kind === 'chain_push' ? '#facc15' : '#38bdf8',
          secondary: '#ffffff',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(520 * durScale)),
          from: pos,
          to: pos,
          label: p.linkNumber ? `CL${p.linkNumber}` : undefined,
        });
      } else if (ev.kind === 'banish' || ev.kind === 'bounce') {
        const side = (p.side as DuelSide) ?? 'opponent';
        const slot = Number(p.slot ?? 0);
        const pos = centerOfSelector(root, `[data-duel-zone="mon_${side}_${slot}"]`) ?? centerPt;
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'banish',
          color: ev.kind === 'banish' ? '#c084fc' : '#22d3ee',
          secondary: '#f5f3ff',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(580 * durScale)),
          from: pos,
          to: pos,
          label: ev.kind === 'banish' ? 'BANISH' : 'RECALL',
        });
      } else if (ev.kind === 'tribute') {
        const side = (p.side as DuelSide) ?? 'player';
        const slot = Number(p.slot ?? 0);
        const pos = centerOfSelector(root, `[data-duel-zone="mon_${side}_${slot}"]`) ?? centerPt;
        fxQueueRef.current.push({
          id: fxIdRef.current++,
          kind: 'tribute',
          color: cardFromPayload ? pal.rimHex : '#fbbf24',
          secondary: '#fef3c7',
          startMs: now,
          durationMs: Math.min(HARD_MAX_FX_MS, Math.round(520 * durScale)),
          from: pos,
          to: pos,
        });
      }
    }
  }, [duel, containerRef]);

  // Lightweight 2D Canvas FX draw loop
  useEffect(() => {
    const root = containerRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas || !enabled) return;

    const resize = () => {
      canvas.width = Math.max(1, root.clientWidth);
      canvas.height = Math.max(1, root.clientHeight);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(root);

    let raf = 0;
    const draw = (now: number) => {
      raf = window.requestAnimationFrame(draw);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Hard failsafe purge for any overdue FX
      fxQueueRef.current = fxQueueRef.current.filter(
        (fx) => now - fx.startMs < Math.min(HARD_MAX_FX_MS, fx.durationMs)
      );

      const reduced = cfgRef.current.holoReducedEffects;
      for (const fx of fxQueueRef.current) {
        const t = Math.min(1, Math.max(0, (now - fx.startMs) / Math.max(1, fx.durationMs)));
        const alpha = 1 - t * t;
        ctx.save();
        ctx.globalAlpha = alpha;

        if (fx.kind === 'projectile' || fx.kind === 'equip_tether') {
          const px = fx.from.x + (fx.to.x - fx.from.x) * t;
          const py = fx.from.y + (fx.to.y - fx.from.y) * t;
          if (!reduced) {
            ctx.strokeStyle = fx.color;
            ctx.lineWidth = fx.kind === 'equip_tether' ? 2.5 : 4;
            ctx.beginPath();
            ctx.moveTo(
              fx.from.x + (fx.to.x - fx.from.x) * Math.max(0, t - 0.3),
              fx.from.y + (fx.to.y - fx.from.y) * Math.max(0, t - 0.3)
            );
            ctx.lineTo(px, py);
            ctx.stroke();
          }
          ctx.fillStyle = fx.secondary;
          ctx.beginPath();
          ctx.arc(px, py, reduced ? 5 : 8, 0, Math.PI * 2);
          ctx.fill();

          if (t > 0.72) {
            const burst = (t - 0.72) / 0.28;
            ctx.strokeStyle = fx.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(fx.to.x, fx.to.y, 12 + burst * 26, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (fx.kind === 'destroy') {
          const rad = 10 + t * (reduced ? 22 : 38);
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(fx.from.x, fx.from.y, rad, 0, Math.PI * 2);
          ctx.stroke();
          if (!reduced) {
            ctx.fillStyle = fx.secondary;
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2 + t * 2.2;
              const sx = fx.from.x + Math.cos(a) * rad * 0.9;
              const sy = fx.from.y + Math.sin(a) * rad * 0.9;
              ctx.fillRect(sx - 2, sy - 2, 4, 4);
            }
          }
        } else if (fx.kind === 'negate' || fx.kind === 'chain_link') {
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          const sides = fx.kind === 'chain_link' ? 8 : 6;
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2 + (fx.kind === 'chain_link' ? t * 1.4 : 0);
            const r = 14 + t * 22;
            const hx = fx.from.x + Math.cos(a) * r;
            const hy = fx.from.y + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();
          if (fx.label) {
            ctx.font = 'bold 10px monospace';
            ctx.fillStyle = fx.secondary;
            ctx.fillText(fx.label, fx.from.x - 10, fx.from.y - 18 - t * 8);
          }
        } else if (fx.kind === 'summon' || fx.kind === 'tribute') {
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(fx.from.x, fx.from.y, 12 + t * 28, 0, Math.PI * 2);
          ctx.stroke();
          if (fx.kind === 'tribute' && !reduced) {
            ctx.strokeStyle = fx.secondary;
            ctx.beginPath();
            ctx.moveTo(fx.from.x, fx.from.y);
            ctx.lineTo(fx.from.x, fx.from.y - 42 * t);
            ctx.stroke();
          }
        } else if (fx.kind === 'spell_activate' || fx.kind === 'trap_activate') {
          const rad = 10 + t * 32;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.5;
          if (fx.kind === 'trap_activate') {
            ctx.beginPath();
            ctx.moveTo(fx.from.x, fx.from.y - rad);
            ctx.lineTo(fx.from.x + rad, fx.from.y);
            ctx.lineTo(fx.from.x, fx.from.y + rad);
            ctx.lineTo(fx.from.x - rad, fx.from.y);
            ctx.closePath();
            ctx.stroke();
            if (Math.hypot(fx.to.x - fx.from.x, fx.to.y - fx.from.y) > 8 && !reduced) {
              ctx.strokeStyle = fx.secondary;
              ctx.beginPath();
              ctx.moveTo(fx.from.x, fx.from.y);
              ctx.lineTo(
                fx.from.x + (fx.to.x - fx.from.x) * t,
                fx.from.y + (fx.to.y - fx.from.y) * t
              );
              ctx.stroke();
            }
          } else {
            ctx.beginPath();
            ctx.arc(fx.from.x, fx.from.y, rad, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (fx.kind === 'fusion_converge') {
          const count = reduced ? 2 : 4;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + t * 3.1;
            const r = (1 - t) * 56;
            const sx = fx.to.x + Math.cos(ang) * r;
            const sy = fx.to.y + Math.sin(ang) * r;
            ctx.fillStyle = i % 2 === 0 ? fx.color : fx.secondary;
            ctx.beginPath();
            ctx.arc(sx, sy, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(fx.to.x, fx.to.y, 10 + t * 34, 0, Math.PI * 2);
          ctx.stroke();
        } else if (fx.kind === 'field_wave') {
          const maxR = Math.max(canvas.width, canvas.height) * 0.72;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(fx.from.x, fx.from.y, 14 + t * maxR, 0, Math.PI * 2);
          ctx.stroke();
          if (!reduced) {
            ctx.strokeStyle = fx.secondary;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(fx.from.x, fx.from.y, 8 + t * maxR * 0.8, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (fx.kind === 'banish') {
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2;
          for (let i = 0; i < 2; i++) {
            const r = Math.max(3, (1 - t) * (24 - i * 8));
            ctx.beginPath();
            ctx.arc(fx.from.x, fx.from.y, r, t * 4 + i, t * 4 + i + Math.PI * 1.4);
            ctx.stroke();
          }
        } else if (fx.kind === 'damage' || fx.kind === 'heal') {
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(fx.to.x, fx.to.y, 14 + t * 24, 0, Math.PI * 2);
          ctx.stroke();
          if (fx.label) {
            ctx.font = 'bold 14px monospace';
            ctx.fillStyle = fx.kind === 'heal' ? '#bbf7d0' : '#fef08a';
            ctx.strokeStyle = fx.kind === 'heal' ? '#14532d' : '#7f1d1d';
            ctx.lineWidth = 3;
            const ty = fx.to.y - 12 - t * 22;
            ctx.strokeText(fx.label, fx.to.x - 22, ty);
            ctx.fillText(fx.label, fx.to.x - 22, ty);
          }
        }

        ctx.restore();
      }
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [containerRef, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[35] w-full h-full block"
      aria-hidden="true"
    />
  );
}
