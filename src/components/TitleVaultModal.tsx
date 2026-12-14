import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Crown,
  EyeOff,
  Layers,
  Lock,
  Search,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { CharacterAppearance, SaveData } from '../types/game';
import { BOARD_THEMES } from '../data/duelBoards';
import {
  type AcquiredTitleRecord,
  CARD_SLEEVES,
  DECK_BOXES,
  PROFILE_FRAMES,
  SHOWCASE_POSES,
  TITLE_BY_ID,
  TITLE_BY_NAME,
  TITLE_CATALOG,
  TITLE_TRACK_COLLECTIONS,
  TITLE_TREATMENTS,
  type TitleCategory,
  type TitleDefinition,
  type TitleRarity,
  type TitleRewardItem,
  type TitleScope,
  computeTitleProgress,
} from '../data/titleCatalog';
import {
  type OnlineProfileRecord,
  loadCanonicalCharacter,
  setCanonicalTitleLoadout,
} from '../systems/canonicalCharacter';
import {
  buildClientTitleSnapshot,
  evaluateAndGrantLocalTitles,
  formatRewardKindLabel,
} from '../systems/titleSystem';
import { UNIFORM_PRESETS } from '../data/appearance';
import { ONLINE_EMOTES } from '../data/onlineWorldData';
import { loadPurchasedBoardItems } from '../systems/boardStorage';
import { CardBackArtwork } from './CardBackArtwork';
import { DuelSpriteCanvas, PortraitCanvas } from './PixelCanvas';
import { audio } from '../audio/sfx';

export interface TitleVaultEquipPayload {
  title?: string;
  titleFx?: string;
  profileFrame?: string;
  cardSleeve?: string;
  deckBox?: string;
  showcasePose?: string;
}

interface TitleVaultModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'online' | 'story';
  playerName: string;
  appearance: CharacterAppearance;
  save?: SaveData | null;
  onlineProfile?: OnlineProfileRecord | null;
  equippedTitleOverride?: string;
  onUpdateSave?: (next: SaveData) => void;
  onEquipOnline?: (payload: TitleVaultEquipPayload) => void;
  initialTab?: 'catalog' | 'tracks' | 'loadout';
}

const CATEGORY_LABELS: Record<'all' | TitleCategory, string> = {
  all: 'All Categories',
  merchant: 'Merchant',
  scavenger: 'Scavenger',
  exploration: 'Exploration',
  duelist: 'Duelist',
  tournament: 'Tournament',
  collection: 'Collection',
  academy: 'Academy & Dorms',
  social: 'Social & Clubs',
  story_underground: 'Story & Underground',
  endless: 'Endless',
  secret_seasonal: 'Secret & Seasonal',
};

const RARITY_COLOR: Record<TitleRarity, { bg: string; border: string; text: string }> = {
  Common: { bg: '#f1f5f9', border: '#64748b', text: '#1e293b' },
  Uncommon: { bg: '#dcfce7', border: '#16a34a', text: '#14532d' },
  Rare: { bg: '#dbeafe', border: '#2563eb', text: '#1e3a8a' },
  Epic: { bg: '#f3e8ff', border: '#7e22ce', text: '#581c87' },
  Legendary: { bg: '#fef3c7', border: '#b45309', text: '#78350f' },
};

const SCOPE_LABELS: Record<'all' | TitleScope, string> = {
  all: 'All Modes',
  online: 'Online World',
  story: 'Story Mode',
  endless: 'Endless Mode',
  shared: 'Cross-Mode',
};

function formatAcquiredDate(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

export function TitleVaultModal({
  open,
  onClose,
  mode,
  playerName,
  appearance,
  save,
  onlineProfile,
  equippedTitleOverride,
  onUpdateSave,
  onEquipOnline,
  initialTab = 'catalog',
}: TitleVaultModalProps) {
  const [vaultTab, setVaultTab] = useState<'catalog' | 'tracks' | 'loadout'>(initialTab);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | TitleCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'earned' | 'in_progress' | 'hidden' | 'seasonal'>('all');
  const [rarityFilter, setRarityFilter] = useState<'All' | TitleRarity>('All');
  const [scopeFilter, setScopeFilter] = useState<'all' | TitleScope>('all');
  const [selectedTitleId, setSelectedTitleId] = useState<string>(TITLE_CATALOG[0]?.id ?? '');
  const [localBanner, setLocalBanner] = useState<string | null>(null);
  const [canonicalVersion, setCanonicalVersion] = useState(0);

  // Sync local story/endless/shared achievements cleanly when opened in Story/Local mode
  useEffect(() => {
    if (!open || mode !== 'story') return;
    const res = evaluateAndGrantLocalTitles(save ?? null);
    if (res.newlyUnlocked.length > 0 || res.newlyUnlockedTracks.length > 0) {
      if (res.nextSave && onUpdateSave) {
        onUpdateSave(res.nextSave);
      }
      const parts: string[] = [];
      if (res.newlyUnlocked.length > 0) {
        parts.push(`Unlocked ${res.newlyUnlocked.length} title${res.newlyUnlocked.length === 1 ? '' : 's'}`);
      }
      if (res.newlyUnlockedTracks.length > 0) {
        parts.push(`Completed ${res.newlyUnlockedTracks.length} track bundle${res.newlyUnlockedTracks.length === 1 ? '' : 's'}`);
      }
      setLocalBanner(parts.join(' · '));
      setCanonicalVersion((v) => v + 1);
    }
  }, [open, mode, save, onUpdateSave]);

  useEffect(() => {
    if (open) setVaultTab(initialTab);
  }, [open, initialTab]);

  const canonical = useMemo(() => {
    void canonicalVersion;
    return loadCanonicalCharacter();
  }, [canonicalVersion, open, save, onlineProfile]);

  const snapshot = useMemo(
    () =>
      buildClientTitleSnapshot({
        save: save ?? null,
        canonical,
        onlineProfile: onlineProfile ?? null,
      }),
    [save, canonical, onlineProfile]
  );

  const acquiredMap = useMemo<Record<string, AcquiredTitleRecord>>(() => {
    const merged: Record<string, AcquiredTitleRecord> = {
      ...(canonical?.acquiredTitles ?? {}),
      ...(save?.competitive?.acquiredTitles ?? {}),
      ...(onlineProfile?.acquiredTitles ?? {}),
    };
    return merged;
  }, [canonical, save, onlineProfile]);

  const unlockedTracks = useMemo(() => {
    return Array.from(
      new Set([
        ...(canonical?.unlockedTitleTracks ?? []),
        ...(save?.competitive?.unlockedTitleTracks ?? []),
        ...(onlineProfile?.unlockedTitleTracks ?? []),
      ])
    );
  }, [canonical, save, onlineProfile]);

  const unlockedCosmeticsSet = useMemo(() => {
    const all = [
      ...(canonical?.unlockedCosmetics ?? []),
      ...(save?.ownedClothing ?? []),
      ...(onlineProfile?.unlockedCosmetics ?? []),
    ];
    return new Set(all);
  }, [canonical, save, onlineProfile]);

  const purchasedBoardIds = useMemo(() => new Set(loadPurchasedBoardItems()), [open, canonicalVersion]);

  const earnedTitlesList = useMemo(() => {
    const names = new Set<string>(['Academy Challenger']);
    for (const id of Object.keys(acquiredMap)) {
      const def = TITLE_BY_ID[id];
      if (def) names.add(def.name);
    }
    for (const n of save?.competitive?.titles ?? []) names.add(n);
    for (const n of onlineProfile?.titles ?? []) names.add(n);
    return Array.from(names);
  }, [acquiredMap, save, onlineProfile]);

  const equippedTitle =
    equippedTitleOverride ??
    canonical?.equippedTitle ??
    save?.competitive?.equippedTitle ??
    'Academy Challenger';
  const equippedTitleFx =
    (mode === 'online' ? onlineProfile?.equippedTitleFx : undefined) ??
    canonical?.equippedTitleFx ??
    save?.competitive?.equippedTitleFx ??
    'none';
  const equippedProfileFrame =
    (mode === 'online' ? onlineProfile?.equippedProfileFrame : undefined) ??
    canonical?.equippedProfileFrame ??
    save?.competitive?.equippedProfileFrame ??
    'standard_steel';
  const equippedCardSleeve =
    (mode === 'online' ? onlineProfile?.equippedCardSleeve : undefined) ??
    canonical?.equippedCardSleeve ??
    save?.competitive?.equippedCardSleeve ??
    'classic_walnut';
  const equippedDeckBox =
    (mode === 'online' ? onlineProfile?.equippedDeckBox : undefined) ??
    canonical?.equippedDeckBox ??
    save?.competitive?.equippedDeckBox ??
    'academy_standard';
  const equippedShowcasePose =
    (mode === 'online' ? onlineProfile?.equippedShowcasePose : undefined) ??
    canonical?.equippedShowcasePose ??
    save?.competitive?.equippedShowcasePose ??
    'academy_salute';

  const activeFx = TITLE_TREATMENTS[equippedTitleFx] ?? TITLE_TREATMENTS.none;
  const activeFrame = PROFILE_FRAMES[equippedProfileFrame] ?? PROFILE_FRAMES.standard_steel;
  const activeSleeve = CARD_SLEEVES[equippedCardSleeve] ?? CARD_SLEEVES.classic_walnut;
  const activeDeckBox = DECK_BOXES[equippedDeckBox] ?? DECK_BOXES.academy_standard;
  const activePose = SHOWCASE_POSES[equippedShowcasePose] ?? SHOWCASE_POSES.academy_salute;

  const isTitleEarned = (def: TitleDefinition): boolean => {
    if (acquiredMap[def.id]) return true;
    if (mode === 'online' && onlineProfile?.titles.includes(def.name)) return true;
    if (save?.competitive?.titles.includes(def.name)) return true;
    return false;
  };

  const isLoadoutRewardUnlocked = (
    kind: 'title_fx' | 'profile_frame' | 'card_sleeve' | 'deck_box' | 'pose',
    id: string,
    defaultId: string
  ): boolean => {
    if (id === defaultId) return true;
    return unlockedCosmeticsSet.has(`${kind}:${id}`);
  };

  const applyEquip = (payload: TitleVaultEquipPayload, message: string) => {
    audio.confirm();
    if (mode === 'online' && onEquipOnline) {
      onEquipOnline(payload);
      setLocalBanner(message);
      return;
    }
    setCanonicalTitleLoadout({
      ...(payload.title !== undefined ? { equippedTitle: payload.title } : {}),
      ...(payload.titleFx !== undefined ? { equippedTitleFx: payload.titleFx } : {}),
      ...(payload.profileFrame !== undefined ? { equippedProfileFrame: payload.profileFrame } : {}),
      ...(payload.cardSleeve !== undefined ? { equippedCardSleeve: payload.cardSleeve } : {}),
      ...(payload.deckBox !== undefined ? { equippedDeckBox: payload.deckBox } : {}),
      ...(payload.showcasePose !== undefined ? { equippedShowcasePose: payload.showcasePose } : {}),
    });
    if (save && onUpdateSave && save.competitive) {
      onUpdateSave({
        ...save,
        competitive: {
          ...save.competitive,
          ...(payload.title !== undefined ? { equippedTitle: payload.title } : {}),
          ...(payload.titleFx !== undefined ? { equippedTitleFx: payload.titleFx } : {}),
          ...(payload.profileFrame !== undefined ? { equippedProfileFrame: payload.profileFrame } : {}),
          ...(payload.cardSleeve !== undefined ? { equippedCardSleeve: payload.cardSleeve } : {}),
          ...(payload.deckBox !== undefined ? { equippedDeckBox: payload.deckBox } : {}),
          ...(payload.showcasePose !== undefined ? { equippedShowcasePose: payload.showcasePose } : {}),
        },
      });
    }
    setCanonicalVersion((v) => v + 1);
    setLocalBanner(message);
  };

  const totalEarnedCount = useMemo(
    () => TITLE_CATALOG.filter((t) => isTitleEarned(t)).length,
    [acquiredMap, onlineProfile, save]
  );

  const filteredTitles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TITLE_CATALOG.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (rarityFilter !== 'All' && t.rarity !== rarityFilter) return false;
      if (scopeFilter !== 'all' && t.scope !== scopeFilter) return false;
      const earned = isTitleEarned(t);
      if (statusFilter === 'earned' && !earned) return false;
      if (statusFilter === 'in_progress' && earned) return false;
      if (statusFilter === 'hidden' && !t.hidden) return false;
      if (statusFilter === 'seasonal' && !t.seasonal) return false;
      if (q) {
        const hay = earned || !t.hidden
          ? `${t.name} ${t.description} ${t.requirementText} ${t.category} ${t.rewards.map((r) => r.label).join(' ')}`.toLowerCase()
          : `${t.name} ${t.category} secret`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, category, statusFilter, rarityFilter, scopeFilter, acquiredMap, onlineProfile, save]);

  const selectedTitle = useMemo(
    () => TITLE_BY_ID[selectedTitleId] ?? filteredTitles[0] ?? TITLE_CATALOG[0],
    [selectedTitleId, filteredTitles]
  );

  const findUnlockSourceLabel = (kind: string, key: string): string => {
    for (const t of TITLE_CATALOG) {
      if (t.rewards.some((r) => r.kind === kind && r.key === key)) {
        return t.hidden && !isTitleEarned(t) ? 'Secret Title Milestone' : `Title: ${t.name}`;
      }
    }
    for (const tr of TITLE_TRACK_COLLECTIONS) {
      if (tr.bundleRewards.some((r) => r.kind === kind && r.key === key)) {
        return `Track: ${tr.name}`;
      }
    }
    return 'Milestone Unlock';
  };

  const buildCosmeticPreviewAppearance = (key: string): { previewApp: CharacterAppearance; isFullBody: boolean } => {
    const [slot, itemId] = key.split(':');
    if (!slot || !itemId) return { previewApp: appearance, isFullBody: false };
    if (slot === 'set') {
      const preset = UNIFORM_PRESETS.find((u) => u.id === itemId);
      return {
        previewApp: preset ? { ...appearance, ...preset.patch } : appearance,
        isFullBody: true,
      };
    }
    const isHeadSlot =
      slot === 'frontHair' ||
      slot === 'backHair' ||
      slot === 'faceDetail' ||
      slot === 'eyewear' ||
      slot === 'headgear' ||
      slot === 'ear' ||
      slot === 'neck';
    return {
      previewApp: { ...appearance, [slot]: itemId } as CharacterAppearance,
      isFullBody: !isHeadSlot,
    };
  };

  const HOLOGRAM_PREVIEW_STYLE: Record<string, { bg: string; border: string; label: string }> = {
    solid_vision_cyan: { bg: '#082f49', border: '#38bdf8', label: 'CYAN' },
    obelisk_gold: { bg: '#422006', border: '#facc15', label: 'GOLD' },
    crimson_flare: { bg: '#450a0a', border: '#f87171', label: 'FLARE' },
    cyber_neon: { bg: '#083344', border: '#22d3ee', label: 'CYBER' },
    millennium_prism: { bg: '#312e81', border: '#f9a8d4', label: 'PRISM' },
    shadow_obsidian: { bg: '#2e1065', border: '#c084fc', label: 'SHADOW' },
  };

  const renderRewardPreviewCard = (r: TitleRewardItem, idx: number, allowQuickEquip: boolean) => {
    const rarityStyle = RARITY_COLOR[r.rarity];
    let visual: React.ReactNode = (
      <div className="w-11 h-11 border border-[#142342] bg-[#1b3b66] text-[#fff0a8] flex items-center justify-center font-pixel text-[8px] text-center p-1 shrink-0">
        {r.kind === 'dp' ? 'DP' : r.kind === 'hologram' ? 'HOLO' : r.kind === 'emote' ? 'EMOTE' : 'GEAR'}
      </div>
    );

    if (r.kind === 'cosmetic') {
      const { previewApp, isFullBody } = buildCosmeticPreviewAppearance(r.key);
      visual = (
        <div className="w-11 h-11 border-2 border-[#142342] bg-[#0e1e38] flex items-center justify-center overflow-hidden shrink-0">
          {isFullBody ? (
            <DuelSpriteCanvas appearance={previewApp} pose="stance" scale={1} />
          ) : (
            <PortraitCanvas appearance={previewApp} size={44} />
          )}
        </div>
      );
    } else if (r.kind === 'hologram') {
      const holoStyle = HOLOGRAM_PREVIEW_STYLE[r.key] ?? { bg: '#082f49', border: '#38bdf8', label: 'HOLO' };
      visual = (
        <div
          className="w-11 h-11 border-2 shrink-0 flex flex-col items-center justify-center font-pixel text-[7px]"
          style={{ backgroundColor: holoStyle.bg, borderColor: holoStyle.border, color: '#ffffff' }}
        >
          <span>✦</span>
          <span>{holoStyle.label}</span>
        </div>
      );
    } else if (r.kind === 'emote') {
      const emote = ONLINE_EMOTES.find((e) => e.id === r.key);
      visual = (
        <div className="w-11 h-11 border-2 border-[#142342] bg-[#fef9c3] flex items-center justify-center text-lg shrink-0">
          {emote?.badge ?? '💬'}
        </div>
      );
    } else if (r.kind === 'dp') {
      visual = (
        <div className="w-11 h-11 border-2 border-[#a67a12] bg-[#fef3c7] text-[#78350f] flex flex-col items-center justify-center font-pixel text-[8px] shrink-0">
          <span>★</span>
          <span>DP</span>
        </div>
      );
    }

    let equipButton: React.ReactNode = null;

    if (r.kind === 'card_sleeve') {
      const sleeve = CARD_SLEEVES[r.key];
      visual = (
        <div className="w-9 h-[52px] border border-[#142342] shrink-0 overflow-hidden bg-[#0b1326]">
          <CardBackArtwork sleeveId={sleeve?.id ?? 'classic_walnut'} />
        </div>
      );
      const unlocked = isLoadoutRewardUnlocked('card_sleeve', r.key, 'classic_walnut');
      if (allowQuickEquip && unlocked) {
        const isEq = equippedCardSleeve === r.key;
        equipButton = (
          <button
            disabled={isEq}
            onClick={() => applyEquip({ cardSleeve: r.key }, `Equipped Card Sleeve: ${r.label}`)}
            className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isEq ? 'EQUIPPED' : 'EQUIP SLEEVE'}
          </button>
        );
      }
    } else if (r.kind === 'board_theme') {
      const theme = BOARD_THEMES.find((b) => b.id === r.key);
      visual = (
        <div
          className="w-11 h-11 border-2 shrink-0 flex items-center justify-center font-pixel text-[7px]"
          style={{
            background: theme
              ? `linear-gradient(135deg, ${theme.palette.bgDark}, ${theme.palette.bgLight})`
              : '#0f172a',
            borderColor: theme?.palette.accent ?? '#38bdf8',
            color: theme?.palette.textAccent ?? '#fff0a8',
          }}
        >
          BOARD
        </div>
      );
      if (purchasedBoardIds.has(`theme:${r.key}`)) {
        equipButton = (
          <span className="font-pixel text-[7.5px] text-[#15803d] whitespace-nowrap shrink-0">
            IN BOARD EDITOR
          </span>
        );
      }
    } else if (r.kind === 'profile_frame') {
      const frame = PROFILE_FRAMES[r.key];
      visual = (
        <div
          className="w-11 h-11 border-2 shrink-0 flex items-center justify-center font-pixel text-[7px]"
          style={{
            background: frame?.bgGradient ?? '#1e293b',
            borderColor: frame?.borderColor ?? '#64748b',
            color: frame?.badgeTextColor ?? '#fff',
          }}
        >
          FRAME
        </div>
      );
      const unlocked = isLoadoutRewardUnlocked('profile_frame', r.key, 'standard_steel');
      if (allowQuickEquip && unlocked) {
        const isEq = equippedProfileFrame === r.key;
        equipButton = (
          <button
            disabled={isEq}
            onClick={() => applyEquip({ profileFrame: r.key }, `Equipped Profile Frame: ${r.label}`)}
            className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isEq ? 'EQUIPPED' : 'EQUIP FRAME'}
          </button>
        );
      }
    } else if (r.kind === 'title_fx') {
      const fx = TITLE_TREATMENTS[r.key];
      visual = (
        <div
          className="w-11 h-11 border-2 shrink-0 flex items-center justify-center font-pixel text-xs"
          style={{
            background: fx?.bg ?? '#142342',
            borderColor: fx?.border ?? '#60a5fa',
            color: fx?.text ?? '#fff0a8',
          }}
        >
          {fx?.prefixIcon ?? '◆'}
        </div>
      );
      const unlocked = isLoadoutRewardUnlocked('title_fx', r.key, 'none');
      if (allowQuickEquip && unlocked) {
        const isEq = equippedTitleFx === r.key;
        equipButton = (
          <button
            disabled={isEq}
            onClick={() => applyEquip({ titleFx: r.key }, `Equipped Nameplate FX: ${r.label}`)}
            className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isEq ? 'EQUIPPED' : 'EQUIP FX'}
          </button>
        );
      }
    } else if (r.kind === 'deck_box') {
      const box = DECK_BOXES[r.key];
      visual = (
        <div
          className="w-11 h-11 border-2 shrink-0 flex items-center justify-center font-pixel text-[7px]"
          style={{
            backgroundColor: box?.primaryHex ?? '#1e3a8a',
            borderColor: box?.trimHex ?? '#93c5fd',
            color: '#fff',
          }}
        >
          {box?.emblem ?? 'BOX'}
        </div>
      );
      const unlocked = isLoadoutRewardUnlocked('deck_box', r.key, 'academy_standard');
      if (allowQuickEquip && unlocked) {
        const isEq = equippedDeckBox === r.key;
        equipButton = (
          <button
            disabled={isEq}
            onClick={() => applyEquip({ deckBox: r.key }, `Equipped Deck Box: ${r.label}`)}
            className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isEq ? 'EQUIPPED' : 'EQUIP BOX'}
          </button>
        );
      }
    } else if (r.kind === 'pose') {
      const pose = SHOWCASE_POSES[r.key];
      visual = (
        <div
          className="w-11 h-11 border-2 shrink-0 flex items-center justify-center bg-[#0b1326] overflow-hidden"
          style={{ borderColor: pose?.auraHex ?? '#60a5fa' }}
        >
          <DuelSpriteCanvas appearance={appearance} pose={pose?.spritePose ?? 'stance'} scale={1} />
        </div>
      );
      const unlocked = isLoadoutRewardUnlocked('pose', r.key, 'academy_salute');
      if (allowQuickEquip && unlocked) {
        const isEq = equippedShowcasePose === r.key;
        equipButton = (
          <button
            disabled={isEq}
            onClick={() => applyEquip({ showcasePose: r.key }, `Equipped Showcase Pose: ${r.label}`)}
            className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isEq ? 'EQUIPPED' : 'EQUIP POSE'}
          </button>
        );
      }
    }

    return (
      <div
        key={`${r.kind}_${r.key}_${idx}`}
        className="border border-[#cbbd94] bg-white p-2 flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {visual}
          <div className="min-w-0">
            <div className="text-[9.5px] font-bold uppercase tracking-wide" style={{ color: rarityStyle.text }}>
              {formatRewardKindLabel(r.kind)} · {r.rarity}
            </div>
            <div className="text-xs font-bold text-[#142342] truncate">{r.label}</div>
            <div className="text-[10px] text-[#4b5a75] truncate">{r.previewSummary}</div>
          </div>
        </div>
        {equipButton}
      </div>
    );
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Duelist Title Vault and Prestige Rewards"
    >
      <div className="gba-frame max-w-5xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
        {/* Steel Top Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet" aria-hidden="true" />
            <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
              TITLE VAULT &amp; PRESTIGE REWARDS
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline font-mono-num text-[11px] font-bold text-[#e0f2fe] whitespace-nowrap">
              {totalEarnedCount} / {TITLE_CATALOG.length} Titles · {unlockedTracks.length} /{' '}
              {TITLE_TRACK_COLLECTIONS.length} Tracks
            </span>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[9px] whitespace-nowrap shrink-0"
              aria-label="Close Title Vault"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Equipped Loadout Banner */}
        <div className="px-4 py-2.5 bg-[#ebe4cb] border-b-2 border-[#cbbd94] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="p-1 border-2 shrink-0"
              style={{
                background: activeFrame.bgGradient,
                borderColor: activeFrame.borderColor,
              }}
              title={activeFrame.name}
            >
              <PortraitCanvas appearance={appearance} size={44} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel text-xs text-[#142342]">{playerName}</span>
                <span
                  className="px-2 py-0.5 border font-pixel text-[8.5px] whitespace-nowrap"
                  style={{
                    background: activeFx.bg,
                    borderColor: activeFx.border,
                    color: activeFx.text,
                  }}
                >
                  {activeFx.prefixIcon} {equippedTitle}
                </span>
              </div>
              <div className="text-[10.5px] text-[#4b5a75] font-medium truncate">
                Frame: <strong>{activeFrame.name}</strong> · Sleeve: <strong>{activeSleeve.name}</strong> ·
                Box: <strong>{activeDeckBox.name}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-10 border border-[#142342] bg-[#0b1326] overflow-hidden shrink-0" title={activeSleeve.name}>
              <CardBackArtwork sleeveId={activeSleeve.id} />
            </div>
            <div
              className="w-10 h-10 border-2 bg-[#0b1326] flex items-center justify-center overflow-hidden shrink-0"
              style={{ borderColor: activePose.auraHex }}
              title={activePose.name}
            >
              <DuelSpriteCanvas appearance={appearance} pose={activePose.spritePose} scale={1} />
            </div>
          </div>
        </div>

        {localBanner && (
          <div className="px-4 py-1.5 bg-[#ecfdf5] border-b border-[#16a34a] text-xs font-bold text-[#14532d] flex items-center justify-between gap-2 shrink-0">
            <span>★ {localBanner}</span>
            <button onClick={() => setLocalBanner(null)} className="text-[10px] font-pixel text-[#15803d]">
              OK
            </button>
          </div>
        )}

        {/* Primary Tabs */}
        <div className="px-4 py-2 bg-[#d9d0b4] border-b-2 border-[#142342] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'catalog', label: `Catalog (${TITLE_CATALOG.length})`, icon: Award },
                { id: 'tracks', label: `Progression Tracks (${TITLE_TRACK_COLLECTIONS.length})`, icon: Layers },
                { id: 'loadout', label: 'Equipped Loadout', icon: Sparkles },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  audio.cursor();
                  setVaultTab(id);
                }}
                className={`px-3 py-1.5 font-pixel text-[9px] border-2 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  vaultTab === id
                    ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                    : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
          <span className="text-[10px] font-bold text-[#334155] whitespace-nowrap shrink-0">
            {mode === 'online'
              ? 'Online Titles: Server-Authoritative'
              : 'Local & Shared Titles Auto-Sync'}
          </span>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-[#f6f2e2] p-3 sm:p-4">
          {vaultTab === 'catalog' && (
            <div className="space-y-3 h-full flex flex-col">
              {/* Filter Bar */}
              <div className="gba-inset p-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 shrink-0">
                <div className="relative lg:col-span-2">
                  <Search className="w-3.5 h-3.5 text-[#4b5a75] absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search 278 titles, paths, or rewards..."
                    className="w-full pl-7 pr-2 py-1 bg-white border border-[#142342] text-xs"
                  />
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as 'all' | TitleCategory)}
                  className="bg-white border border-[#142342] px-2 py-1 text-xs font-bold"
                  aria-label="Filter by category"
                >
                  {(Object.keys(CATEGORY_LABELS) as Array<'all' | TitleCategory>).map((catKey) => (
                    <option key={catKey} value={catKey}>
                      {CATEGORY_LABELS[catKey]}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as 'all' | 'earned' | 'in_progress' | 'hidden' | 'seasonal'
                    )
                  }
                  className="bg-white border border-[#142342] px-2 py-1 text-xs font-bold"
                  aria-label="Filter by status"
                >
                  <option value="all">All Statuses</option>
                  <option value="earned">Earned ({totalEarnedCount})</option>
                  <option value="in_progress">In Progress ({TITLE_CATALOG.length - totalEarnedCount})</option>
                  <option value="hidden">Secret / Hidden</option>
                  <option value="seasonal">Seasonal Events</option>
                </select>
                <div className="flex gap-1.5">
                  <select
                    value={rarityFilter}
                    onChange={(e) => setRarityFilter(e.target.value as 'All' | TitleRarity)}
                    className="flex-1 bg-white border border-[#142342] px-1.5 py-1 text-xs font-bold"
                    aria-label="Filter by rarity"
                  >
                    <option value="All">Rarity: All</option>
                    <option value="Common">Common</option>
                    <option value="Uncommon">Uncommon</option>
                    <option value="Rare">Rare</option>
                    <option value="Epic">Epic</option>
                    <option value="Legendary">Legendary</option>
                  </select>
                  <select
                    value={scopeFilter}
                    onChange={(e) => setScopeFilter(e.target.value as 'all' | TitleScope)}
                    className="flex-1 bg-white border border-[#142342] px-1.5 py-1 text-xs font-bold"
                    aria-label="Filter by game mode"
                  >
                    {(Object.keys(SCOPE_LABELS) as Array<'all' | TitleScope>).map((sk) => (
                      <option key={sk} value={sk}>
                        {SCOPE_LABELS[sk]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Split Catalog & Detail Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-[340px]">
                <div className="lg:col-span-7 border-2 border-[#142342] bg-[#fffdf4] overflow-y-auto max-h-[440px] divide-y divide-[#d8cfa8]">
                  <div className="px-3 py-1.5 bg-[#ebe4cb] border-b border-[#cbbd94] text-[10px] font-bold text-[#334155] flex justify-between font-mono-num sticky top-0 z-10">
                    <span>Showing {filteredTitles.length} titles</span>
                    <span>Earned {totalEarnedCount}/{TITLE_CATALOG.length}</span>
                  </div>
                  {filteredTitles.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#5b667d]">
                      No titles match the active search or filters.
                    </div>
                  ) : (
                    filteredTitles.map((t) => {
                      const earned = isTitleEarned(t);
                      const isMasked = t.hidden && !earned;
                      const prog = computeTitleProgress(t, snapshot);
                      const isSelected = selectedTitle?.id === t.id;
                      const isEq = equippedTitle === t.name;
                      const rCol = RARITY_COLOR[t.rarity];

                      return (
                        <button
                          key={t.id}
                          onClick={() => {
                            audio.cursor();
                            setSelectedTitleId(t.id);
                          }}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                            isSelected ? 'bg-[#dbeafe]' : earned ? 'bg-[#f0fdf4]' : 'hover:bg-[#f6f2e2]'
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {earned ? (
                                <Check className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                              ) : isMasked ? (
                                <EyeOff className="w-3.5 h-3.5 text-[#7e22ce] shrink-0" />
                              ) : (
                                <Lock className="w-3 h-3 text-[#64748b] shrink-0" />
                              )}
                              <span className="font-bold text-xs text-[#142342] truncate">
                                {t.name}
                              </span>
                              {isEq && (
                                <span className="px-1 py-0.5 bg-[#142342] text-[#fff0a8] font-pixel text-[7px] shrink-0">
                                  EQUIPPED
                                </span>
                              )}
                              {t.seasonal && (
                                <span className="px-1 py-0.5 bg-[#fffbeb] border border-[#d97706] text-[#92400e] font-pixel text-[7px] shrink-0">
                                  SEASONAL
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-[#4b5a75] truncate">
                              {isMasked ? 'Hidden achievement — exact requirements veiled until earned.' : t.requirementText}
                            </div>
                          </div>

                          <div className="text-right shrink-0 space-y-0.5">
                            <div
                              className="text-[9px] font-bold uppercase px-1.5 py-0.5 border inline-block"
                              style={{
                                backgroundColor: rCol.bg,
                                borderColor: rCol.border,
                                color: rCol.text,
                              }}
                            >
                              {t.rarity}
                            </div>
                            <div className="text-[10px] font-mono-num font-bold text-[#26568f]">
                              {isMasked ? '?? / ??' : `${Math.min(prog.current, prog.target)}/${prog.target}`}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Detail Inspector */}
                {selectedTitle && (() => {
                  const earned = isTitleEarned(selectedTitle);
                  const isMasked = selectedTitle.hidden && !earned;
                  const prog = computeTitleProgress(selectedTitle, snapshot);
                  const acq = acquiredMap[selectedTitle.id];
                  const canEquipTitle = earned || selectedTitle.name === 'Academy Challenger';
                  const isEq = equippedTitle === selectedTitle.name;
                  const track = selectedTitle.trackId
                    ? TITLE_TRACK_COLLECTIONS.find((tr) => tr.id === selectedTitle.trackId)
                    : null;
                  const rCol = RARITY_COLOR[selectedTitle.rarity];

                  return (
                    <div className="lg:col-span-5 border-2 border-[#142342] bg-[#fffdf4] p-3.5 space-y-3 max-h-[440px] overflow-y-auto">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-[#26568f] uppercase">
                            {CATEGORY_LABELS[selectedTitle.category]} · {SCOPE_LABELS[selectedTitle.scope]} ·{' '}
                            {selectedTitle.seasonal ? 'Seasonal' : 'Permanent'}
                          </div>
                          <h3 className="font-pixel text-sm text-[#142342] mt-0.5">
                            {selectedTitle.name}
                          </h3>
                        </div>
                        <span
                          className="px-2 py-0.5 border font-pixel text-[8px] shrink-0"
                          style={{
                            backgroundColor: rCol.bg,
                            borderColor: rCol.border,
                            color: rCol.text,
                          }}
                        >
                          {selectedTitle.rarity.toUpperCase()}
                        </span>
                      </div>

                      <p className="text-xs text-[#334155] leading-relaxed">
                        {isMasked
                          ? 'Rumors speak of an undisclosed Academy feat. Complete hidden exploration, duel, or world milestones to reveal this honor.'
                          : selectedTitle.description}
                      </p>

                      {/* Requirement & Progress */}
                      <div className="gba-inset p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#1b3b66]">
                            {isMasked ? 'Requirement Hidden' : 'Unlock Requirement'}
                          </span>
                          <span className="font-mono-num text-[#142342]">
                            {isMasked ? '?? / ??' : `${prog.current} / ${prog.target} (${prog.pct}%)`}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#142342]">
                          {isMasked ? 'Unlock condition masked until discovered and earned.' : selectedTitle.requirementText}
                        </div>
                        <div className="h-2 bg-[#d8cfa8] border border-[#142342]">
                          <div
                            className={`h-full ${earned ? 'bg-[#16a34a]' : 'bg-[#26568f]'}`}
                            style={{ width: `${isMasked ? 0 : prog.pct}%` }}
                          />
                        </div>
                        {earned && acq?.acquiredAt && (
                          <div className="text-[10px] font-bold text-[#15803d]">
                            Earned on {formatAcquiredDate(acq.acquiredAt)}
                            {acq.rewardsGranted ? ' · Rewards Claimed' : ''}
                          </div>
                        )}
                      </div>

                      {track && (
                        <div className="border border-[#cbbd94] bg-[#efe9d4] px-2.5 py-1.5 text-[10.5px]">
                          <strong>Progression Track:</strong> {track.name}
                        </div>
                      )}

                      {/* Associated Rewards */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-pixel text-[9px] text-[#1b3b66]">ASSOCIATED REWARDS</span>
                          {!isMasked && selectedTitle.rewardDp > 0 && (
                            <span className="font-mono-num text-[11px] font-bold text-[#a67a12]">
                              +{selectedTitle.rewardDp} DP
                            </span>
                          )}
                        </div>
                        {isMasked ? (
                          <div className="border border-[#96a4bd] bg-[#ece6cf] p-2.5 text-[11px] text-[#4b5a75]">
                            Secret Reward — Contents veiled until this hidden title is earned.
                          </div>
                        ) : (
                          <>
                            <div className="space-y-1.5">
                              {selectedTitle.rewards.map((r, i) => renderRewardPreviewCard(r, i, earned))}
                            </div>
                            <div className="text-[10px] text-[#4b5a75]">
                              <strong>Grant Rule:</strong> {selectedTitle.rewardGrantCondition}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Action Footer */}
                      <div className="pt-2 border-t border-[#d8cfa8] flex items-center justify-between gap-2">
                        {mode === 'online' && selectedTitle.scope === 'online' && !earned ? (
                          <span className="text-[10px] font-bold text-[#26568f]">
                            Tracked live by authoritative world server.
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#5b667d]">
                            Cosmetic &amp; prestige rewards only
                          </span>
                        )}
                        <button
                          disabled={!canEquipTitle || isEq}
                          onClick={() =>
                            applyEquip(
                              { title: selectedTitle.name },
                              `Equipped Title: ${selectedTitle.name}`
                            )
                          }
                          className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] whitespace-nowrap shrink-0 disabled:opacity-45"
                        >
                          {isEq ? 'EQUIPPED ✓' : canEquipTitle ? 'EQUIP TITLE' : 'LOCKED'}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {vaultTab === 'tracks' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {TITLE_TRACK_COLLECTIONS.map((track) => {
                const completedCount = track.requiredTitleIds.filter((tid) => {
                  const def = TITLE_BY_ID[tid];
                  return def ? isTitleEarned(def) : Boolean(acquiredMap[tid]);
                }).length;
                const totalReq = track.requiredTitleIds.length;
                const trackDone =
                  unlockedTracks.includes(track.id) || (totalReq > 0 && completedCount >= totalReq);
                const pct = totalReq > 0 ? Math.round((completedCount / totalReq) * 100) : 0;

                return (
                  <div
                    key={track.id}
                    className={`border-2 p-3 space-y-2.5 ${
                      trackDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffdf4] border-[#142342]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-bold text-[#26568f] uppercase">
                          {CATEGORY_LABELS[track.category]} Track
                        </div>
                        <div className="font-pixel text-xs text-[#142342] mt-0.5">{track.name}</div>
                        <div className="text-[11px] text-[#4b5a75] mt-0.5">{track.subtitle}</div>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-bold px-2 py-0.5 border shrink-0 ${
                          trackDone
                            ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                            : 'bg-[#ebe4cb] border-[#96a4bd] text-[#142342]'
                        }`}
                      >
                        {completedCount}/{totalReq} ({pct}%)
                      </span>
                    </div>

                    <div className="h-2 bg-[#d8cfa8] border border-[#142342]">
                      <div
                        className={`h-full ${trackDone ? 'bg-[#16a34a]' : 'bg-[#26568f]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Required Milestones */}
                    <div className="space-y-1">
                      {track.requiredTitleIds.map((tid) => {
                        const def = TITLE_BY_ID[tid];
                        const done = def ? isTitleEarned(def) : Boolean(acquiredMap[tid]);
                        const masked = def?.hidden && !done;
                        return (
                          <button
                            key={tid}
                            onClick={() => {
                              if (!def) return;
                              audio.cursor();
                              setSelectedTitleId(def.id);
                              setVaultTab('catalog');
                            }}
                            className={`w-full text-left px-2 py-1 border text-[11px] flex items-center justify-between gap-2 ${
                              done
                                ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                                : 'bg-white border-[#cbbd94] text-[#142342] hover:border-[#26568f]'
                            }`}
                          >
                            <span className="truncate font-bold">
                              {done ? '✓ ' : '• '}
                              {def?.name ?? tid}
                            </span>
                            <span className="text-[10px] text-[#4b5a75] shrink-0">
                              {done ? 'Earned' : masked ? 'Hidden' : 'Inspect ▶'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Track Completion Bundle */}
                    <div className="pt-2 border-t border-[#d8cfa8] space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-bold">
                        <span className="text-[#92400e]">
                          BUNDLE: {track.bundleName.toUpperCase()}
                        </span>
                        <span className="font-mono-num text-[#a67a12]">+{track.bonusDp} Bonus DP</span>
                      </div>
                      <div className="space-y-1">
                        {track.bundleRewards.map((r, i) => renderRewardPreviewCard(r, i, trackDone))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {vaultTab === 'loadout' && (
            <div className="space-y-4">
              {/* Earned Title Selector */}
              <div className="gba-inset p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-[#ca8a04]" /> EQUIPPED DUELIST TITLE ({earnedTitlesList.length} EARNED)
                  </div>
                  <select
                    value={equippedTitle}
                    onChange={(e) => applyEquip({ title: e.target.value }, `Equipped Title: ${e.target.value}`)}
                    className="bg-white border-2 border-[#142342] px-2.5 py-1 text-xs font-bold min-w-[220px]"
                    aria-label="Select Equipped Title"
                  >
                    {earnedTitlesList.map((tName) => {
                      const def = TITLE_BY_NAME[tName];
                      return (
                        <option key={tName} value={tName}>
                          {tName} {def ? `(${def.rarity})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Card Sleeves Visual Grid */}
              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-[10px] text-[#1b3b66]">
                  CARD BACK SLEEVES ({Object.keys(CARD_SLEEVES).length})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {Object.values(CARD_SLEEVES).map((sleeve) => {
                    const unlocked = isLoadoutRewardUnlocked('card_sleeve', sleeve.id, 'classic_walnut');
                    const isEq = equippedCardSleeve === sleeve.id;
                    return (
                      <div
                        key={sleeve.id}
                        className={`border-2 p-2 flex flex-col justify-between gap-2 ${
                          isEq
                            ? 'bg-[#dbeafe] border-[#1d4ed8]'
                            : unlocked
                              ? 'bg-white border-[#142342]'
                              : 'bg-[#ece6cf] border-[#96a4bd] opacity-80'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <div className="w-10 h-[58px] border border-[#142342] bg-[#0b1326] shrink-0 overflow-hidden">
                            <CardBackArtwork sleeveId={sleeve.id} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#142342] leading-tight">
                              {sleeve.name}
                            </div>
                            <div className="text-[9.5px] text-[#4b5a75] mt-0.5 leading-snug">
                              {unlocked
                                ? sleeve.note
                                : `Locked · ${findUnlockSourceLabel('card_sleeve', sleeve.id)}`}
                            </div>
                          </div>
                        </div>
                        <button
                          disabled={!unlocked || isEq}
                          onClick={() =>
                            applyEquip({ cardSleeve: sleeve.id }, `Equipped Sleeve: ${sleeve.name}`)
                          }
                          className="gba-btn gba-btn-gold w-full py-1 font-pixel text-[8px] whitespace-nowrap disabled:opacity-45"
                        >
                          {isEq ? 'EQUIPPED ✓' : unlocked ? 'EQUIP' : 'LOCKED'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Profile Frames & Title Treatments */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66]">
                    PROFILE FRAMES ({Object.keys(PROFILE_FRAMES).length})
                  </div>
                  <div className="space-y-1.5">
                    {Object.values(PROFILE_FRAMES).map((frame) => {
                      const unlocked = isLoadoutRewardUnlocked('profile_frame', frame.id, 'standard_steel');
                      const isEq = equippedProfileFrame === frame.id;
                      return (
                        <div
                          key={frame.id}
                          className={`border p-2 flex items-center justify-between gap-2 ${
                            isEq ? 'bg-[#dbeafe] border-[#1d4ed8]' : 'bg-white border-[#cbbd94]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className="w-8 h-8 border-2 shrink-0"
                              style={{
                                background: frame.bgGradient,
                                borderColor: frame.borderColor,
                              }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#142342] truncate">{frame.name}</div>
                              <div className="text-[10px] text-[#4b5a75] truncate">
                                {unlocked ? frame.note : findUnlockSourceLabel('profile_frame', frame.id)}
                              </div>
                            </div>
                          </div>
                          <button
                            disabled={!unlocked || isEq}
                            onClick={() =>
                              applyEquip({ profileFrame: frame.id }, `Equipped Frame: ${frame.name}`)
                            }
                            className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-45"
                          >
                            {isEq ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'LOCKED'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66]">
                    TITLE PLATE TREATMENTS ({Object.keys(TITLE_TREATMENTS).length})
                  </div>
                  <div className="space-y-1.5">
                    {Object.values(TITLE_TREATMENTS).map((fx) => {
                      const unlocked = isLoadoutRewardUnlocked('title_fx', fx.id, 'none');
                      const isEq = equippedTitleFx === fx.id;
                      return (
                        <div
                          key={fx.id}
                          className={`border p-2 flex items-center justify-between gap-2 ${
                            isEq ? 'bg-[#dbeafe] border-[#1d4ed8]' : 'bg-white border-[#cbbd94]'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <span
                              className="inline-block px-2 py-0.5 border font-pixel text-[8px]"
                              style={{
                                background: fx.bg,
                                borderColor: fx.border,
                                color: fx.text,
                              }}
                            >
                              {fx.prefixIcon} {fx.name}
                            </span>
                            <div className="text-[10px] text-[#4b5a75] truncate">
                              {unlocked ? fx.note : findUnlockSourceLabel('title_fx', fx.id)}
                            </div>
                          </div>
                          <button
                            disabled={!unlocked || isEq}
                            onClick={() =>
                              applyEquip({ titleFx: fx.id }, `Equipped Title FX: ${fx.name}`)
                            }
                            className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-45"
                          >
                            {isEq ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'LOCKED'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Deck Boxes & Showcase Poses */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#26568f]" /> DECK BOXES ({Object.keys(DECK_BOXES).length})
                  </div>
                  <div className="space-y-1.5">
                    {Object.values(DECK_BOXES).map((box) => {
                      const unlocked = isLoadoutRewardUnlocked('deck_box', box.id, 'academy_standard');
                      const isEq = equippedDeckBox === box.id;
                      return (
                        <div
                          key={box.id}
                          className={`border p-2 flex items-center justify-between gap-2 ${
                            isEq ? 'bg-[#dbeafe] border-[#1d4ed8]' : 'bg-white border-[#cbbd94]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className="w-9 h-9 border-2 shrink-0 flex items-center justify-center font-pixel text-[7px] text-white"
                              style={{ backgroundColor: box.primaryHex, borderColor: box.trimHex }}
                            >
                              {box.emblem}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#142342] truncate">{box.name}</div>
                              <div className="text-[10px] text-[#4b5a75] truncate">
                                {unlocked ? box.note : findUnlockSourceLabel('deck_box', box.id)}
                              </div>
                            </div>
                          </div>
                          <button
                            disabled={!unlocked || isEq}
                            onClick={() =>
                              applyEquip({ deckBox: box.id }, `Equipped Deck Box: ${box.name}`)
                            }
                            className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-45"
                          >
                            {isEq ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'LOCKED'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66]">
                    SHOWCASE DUEL POSES ({Object.keys(SHOWCASE_POSES).length})
                  </div>
                  <div className="space-y-1.5">
                    {Object.values(SHOWCASE_POSES).map((pose) => {
                      const unlocked = isLoadoutRewardUnlocked('pose', pose.id, 'academy_salute');
                      const isEq = equippedShowcasePose === pose.id;
                      return (
                        <div
                          key={pose.id}
                          className={`border p-2 flex items-center justify-between gap-2 ${
                            isEq ? 'bg-[#dbeafe] border-[#1d4ed8]' : 'bg-white border-[#cbbd94]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className="w-10 h-10 border-2 bg-[#0b1326] flex items-center justify-center overflow-hidden shrink-0"
                              style={{ borderColor: pose.auraHex }}
                            >
                              <DuelSpriteCanvas appearance={appearance} pose={pose.spritePose} scale={1} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#142342] truncate">{pose.name}</div>
                              <div className="text-[10px] text-[#4b5a75] truncate">
                                {unlocked ? pose.note : findUnlockSourceLabel('pose', pose.id)}
                              </div>
                            </div>
                          </div>
                          <button
                            disabled={!unlocked || isEq}
                            onClick={() =>
                              applyEquip({ showcasePose: pose.id }, `Equipped Pose: ${pose.name}`)
                            }
                            className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0 disabled:opacity-45"
                          >
                            {isEq ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'LOCKED'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
