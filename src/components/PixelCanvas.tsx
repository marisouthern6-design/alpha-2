import { useEffect, useRef, useState } from 'react';
import type {
  BattlePose,
  CharacterAppearance,
  Direction,
  Expression,
} from '../types/game';
import {
  getDialoguePortrait,
  getDuelSprite,
  getOverworldSprite,
  getTachieSprite,
} from '../engine/characterRenderer';

function useLive2dFrames(rigged: boolean, speaking: boolean) {
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  useEffect(() => {
    if (!rigged) {
      setBlink(false);
      return;
    }
    let blinkOffTimer: number | null = null;
    const blinkLoop = window.setInterval(() => {
      setBlink(true);
      blinkOffTimer = window.setTimeout(() => setBlink(false), 140);
    }, 3100);
    return () => {
      window.clearInterval(blinkLoop);
      if (blinkOffTimer !== null) window.clearTimeout(blinkOffTimer);
    };
  }, [rigged]);

  useEffect(() => {
    if (!rigged || !speaking) {
      setMouthOpen(false);
      return;
    }
    setMouthOpen(true);
    const talkLoop = window.setInterval(() => {
      setMouthOpen((prev) => !prev);
    }, 125);
    return () => window.clearInterval(talkLoop);
  }, [rigged, speaking]);

  return { blink, mouthOpen };
}

interface OverworldPreviewProps {
  appearance: Partial<CharacterAppearance>;
  direction: Direction;
  frame: number;
  running?: boolean;
  idleBreath?: boolean;
  scale?: number;
  className?: string;
}

export function OverworldSpriteCanvas({
  appearance,
  direction,
  frame,
  running = false,
  idleBreath = false,
  scale = 4,
  className = '',
}: OverworldPreviewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const sprite = getOverworldSprite(appearance, direction, frame, running, idleBreath);
    ctx.drawImage(sprite, 0, 0, c.width, c.height);
  }, [appearance, direction, frame, running, idleBreath, scale]);

  return (
    <canvas
      ref={ref}
      width={Math.round(36 * scale)}
      height={Math.round(48 * scale)}
      className={`pixelated block ${className}`}
    />
  );
}

interface PortraitProps {
  appearance: Partial<CharacterAppearance>;
  expression?: Expression;
  size?: number;
  rigged?: boolean;
  speaking?: boolean;
  className?: string;
}

export function PortraitCanvas({
  appearance,
  expression,
  size = 128,
  rigged = false,
  speaking = false,
  className = '',
}: PortraitProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { blink, mouthOpen } = useLive2dFrames(rigged, speaking);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const portrait = getDialoguePortrait(
      appearance,
      expression,
      rigged ? { blink, mouthOpen } : undefined
    );
    ctx.drawImage(portrait, 0, 0, c.width, c.height);
  }, [appearance, expression, size, rigged, blink, mouthOpen]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className={`pixelated block ${rigged ? 'animate-live2d' : ''} ${className}`}
    />
  );
}

interface TachieProps {
  appearance: Partial<CharacterAppearance>;
  expression?: Expression;
  scale?: number;
  rigged?: boolean;
  speaking?: boolean;
  className?: string;
}

export function TachieCanvas({
  appearance,
  expression,
  scale = 2.5,
  rigged = true,
  speaking = false,
  className = '',
}: TachieProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { blink, mouthOpen } = useLive2dFrames(rigged, speaking);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const sprite = getTachieSprite(
      appearance,
      expression,
      rigged ? { blink, mouthOpen } : undefined
    );
    ctx.drawImage(sprite, 0, 0, c.width, c.height);
  }, [appearance, expression, scale, rigged, blink, mouthOpen]);

  return (
    <canvas
      ref={ref}
      width={Math.round(48 * scale)}
      height={Math.round(48 * scale)}
      className={`pixelated block ${rigged ? 'animate-live2d' : ''} ${className}`}
    />
  );
}

interface DuelSpriteProps {
  appearance: Partial<CharacterAppearance>;
  pose?: BattlePose;
  scale?: number;
  className?: string;
}

export function DuelSpriteCanvas({
  appearance,
  pose = 'stance',
  scale = 3,
  className = '',
}: DuelSpriteProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const sprite = getDuelSprite(appearance, pose);
    ctx.drawImage(sprite, 0, 0, c.width, c.height);
  }, [appearance, pose, scale]);

  return (
    <canvas
      ref={ref}
      width={48 * scale}
      height={64 * scale}
      className={`pixelated block ${className}`}
    />
  );
}
