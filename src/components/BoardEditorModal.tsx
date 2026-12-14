import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Coins,
  Eye,
  Globe,
  Lock,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ANIMATION_STYLE_OPTIONS,
  BOARD_COLLECTION_GROUPS,
  BOARD_THEME_MAP,
  BOARD_THEMES,
  type BoardCollectionId,
  type BoardConfig,
  type BoardThemeDef,
  BORDER_OPTIONS,
  buildConfigFromTheme,
  CARD_OUTLINE_OPTIONS,
  DECORATION_OPTIONS,
  EMBLEM_OPTIONS,
  GLOW_PALETTES,
  type GlowPaletteId,
  PATTERN_OPTIONS,
  validateBoardOwnership,
  ZONE_STYLE_OPTIONS,
} from '../data/duelBoards';
import {
  buildUnlockContext,
  countUnlockedThemes,
  deleteBoardPreset,
  loadActiveBoardConfig,
  loadBoardPresets,
  loadPurchasedBoardItems,
  saveActiveBoardConfig,
  saveBoardPreset,
  savePurchasedBoardItems,
} from '../systems/boardStorage';
import {
  loadEndlessRecords,
  loadOnlineAvatar,
  saveEndlessRecords,
  saveOnlineAvatarBoard,
} from '../systems/modeStorage';
import { AUTO_SLOT, saveToSlot } from '../systems/saveSystem';
import type { SaveData } from '../types/game';
import { getCard } from '../data/tcgCards';
import { PixelCard } from './PixelCard';
import {
  DuelPlaymatBackdrop,
  DuelZoneSlot,
  type GuidanceState,
} from './DuelBoardSurface';
import { audio } from '../audio/sfx';

interface BoardEditorModalProps {
  save: SaveData | null;
  onSaveChange?: (next: SaveData) => void;
  onClose: () => void;
  onBoardEquipped?: (config: BoardConfig) => void;
}

type EditorTab = 'themes' | 'parts' | 'lighting' | 'presets';

export function BoardEditorModal({
  save,
  onSaveChange,
  onClose,
  onBoardEquipped,
}: BoardEditorModalProps) {
  const [purchasedIds, setPurchasedIds] = useState<string[]>(() => loadPurchasedBoardItems());
  const [endlessRec, setEndlessRec] = useState(() => loadEndlessRecords());
  const [onlineAvatar, setOnlineAvatar] = useState(() => loadOnlineAvatar());
  const [presets, setPresets] = useState(() => loadBoardPresets());

  const [draft, setDraft] = useState<BoardConfig>(() => loadActiveBoardConfig());
  const [tab, setTab] = useState<EditorTab>('themes');
  const [collectionFilter, setCollectionFilter] = useState<'All' | BoardCollectionId | 'Other Anime'>('All');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'owned' | 'locked'>('all');
  const [presetName, setPresetName] = useState('');
  const [previewGuidance, setPreviewGuidance] = useState(true);
  const [previewOppResponse, setPreviewOppResponse] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const unlockCtx = useMemo(
    () => ({
      ...buildUnlockContext(save, endlessRec),
      purchasedIds,
    }),
    [save, endlessRec, purchasedIds]
  );

  const unlockedCount = useMemo(() => countUnlockedThemes(unlockCtx), [unlockCtx]);
  const ownershipCheck = useMemo(
    () => validateBoardOwnership(draft, unlockCtx),
    [draft, unlockCtx]
  );

  const availableDp = (save?.player.dp ?? 0) + endlessRec.bankedDp;

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleSelectTheme = (t: BoardThemeDef) => {
    const isOpen = t.isUnlocked(unlockCtx);
    if (!isOpen) {
      audio.cancel();
      flash(`Locked: ${t.unlockLabel}`);
      return;
    }
    audio.cursor();
    setDraft((prev) => ({
      ...buildConfigFromTheme(t.id, prev.name || t.name),
      animationsEnabled: prev.animationsEnabled,
      particlesEnabled: prev.particlesEnabled,
      glowIntensity: prev.glowIntensity,
    }));
  };

  const handleBuyTheme = (t: BoardThemeDef) => {
    const cost = t.shopCost ?? 0;
    if (cost <= 0) return;
    if (availableDp < cost) {
      audio.cancel();
      flash(`Need ${cost} DP (You have ${availableDp} DP).`);
      return;
    }

    // Deduct from Story Save DP first, then Endless banked DP
    let remaining = cost;
    if (save && save.player.dp > 0) {
      const take = Math.min(save.player.dp, remaining);
      remaining -= take;
      const nextSave: SaveData = {
        ...save,
        player: { ...save.player, dp: save.player.dp - take },
      };
      saveToSlot(save.slotId || AUTO_SLOT, nextSave);
      onSaveChange?.(nextSave);
    }
    if (remaining > 0) {
      const nextEndless = { ...endlessRec, bankedDp: Math.max(0, endlessRec.bankedDp - remaining) };
      saveEndlessRecords(nextEndless);
      setEndlessRec(nextEndless);
    }

    const nextBought = [...purchasedIds, `theme:${t.id}`];
    savePurchasedBoardItems(nextBought);
    setPurchasedIds(nextBought);
    audio.reward();
    setDraft(buildConfigFromTheme(t.id, t.name));
    flash(`Unlocked & previewing ${t.name}!`);
  };

  const handleEquipBoard = () => {
    if (!ownershipCheck.valid) {
      audio.cancel();
      flash(`Unlock ${ownershipCheck.lockedReasons[0]} first!`);
      return;
    }
    audio.reward();
    saveActiveBoardConfig(ownershipCheck.sanitized);
    const updatedOnline = saveOnlineAvatarBoard(ownershipCheck.sanitized);
    if (updatedOnline) setOnlineAvatar(updatedOnline);
    onBoardEquipped?.(ownershipCheck.sanitized);
    flash(`Equipped "${ownershipCheck.sanitized.name}" across all modes!`);
  };

  const handleEquipOnline = () => {
    if (!onlineAvatar) {
      audio.cancel();
      flash('Create your Duelist Character first!');
      return;
    }
    if (!ownershipCheck.valid) {
      audio.cancel();
      flash('Server validation blocked: unlock this board theme first.');
      return;
    }
    saveActiveBoardConfig(ownershipCheck.sanitized);
    const updated = saveOnlineAvatarBoard(ownershipCheck.sanitized);
    setOnlineAvatar(updated);
    onBoardEquipped?.(ownershipCheck.sanitized);
    audio.reward();
    flash(`Synced "${ownershipCheck.sanitized.name}" to your Duelist Profile!`);
  };

  const handleSavePreset = () => {
    const name = presetName.trim() || `${BOARD_THEME_MAP[draft.themeId]?.name ?? 'Custom'} Mix`;
    saveBoardPreset(name, draft);
    setPresets(loadBoardPresets());
    setPresetName('');
    audio.confirm();
    flash(`Saved preset "${name}"`);
  };

  const sampleCards = useMemo(
    () => ({
      oppAce: getCard('70095154'), // Cyber Dragon
      playerAce: getCard('35809262'), // Elemental HERO Flame Wingman
      playerHero: getCard('89943723'), // Elemental HERO Neos
      field: getCard('63035430'), // Skyscraper
      spell: getCard('24094653'), // Polymerization
    }),
    []
  );

  const activeThemeDef = BOARD_THEME_MAP[draft.themeId] ?? BOARD_THEMES[0];

  const PRIMARY_COLLECTIONS = new Set<string>([
    'Yu-Gi-Oh!',
    'Dragon Ball',
    'Soul Eater',
    'Yu Yu Hakusho',
    'One Piece',
    'Naruto',
  ]);

  const filteredThemes = useMemo(() => {
    return BOARD_THEMES.filter((t) => {
      if (collectionFilter === 'Other Anime') {
        if (PRIMARY_COLLECTIONS.has(t.collection)) return false;
      } else if (collectionFilter !== 'All' && t.collection !== collectionFilter) {
        return false;
      }
      const unlocked = t.isUnlocked(unlockCtx);
      if (ownershipFilter === 'owned' && !unlocked) return false;
      if (ownershipFilter === 'locked' && unlocked) return false;
      return true;
    });
  }, [collectionFilter, ownershipFilter, unlockCtx]);

  return (
    <div className="fixed inset-0 z-50 bg-[#050c1b]/95 flex flex-col p-2 sm:p-4 overflow-hidden">
      <div className="gba-frame flex-1 min-h-0 flex flex-col overflow-hidden max-w-[1440px] w-full mx-auto text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-3 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet shrink-0" aria-hidden="true" />
            <Palette className="w-4 h-4 text-[#fff0a8] shrink-0" />
            <span className="font-pixel text-[11px] sm:text-sm text-[#fff0a8] truncate">
              DUEL BOARD &amp; PLAYMAT STUDIO
            </span>
            <span className="hidden md:inline text-xs text-sky-200 whitespace-nowrap">
              · {unlockedCount}/{BOARD_THEMES.length} Themes Unlocked
            </span>
          </div>

          <div className="flex items-center gap-2">
            {toast && (
              <span className="hidden sm:inline font-pixel text-[9px] text-[#fef08a] bg-[#0f1d38] px-2.5 py-1 border border-[#e8b931]">
                {toast}
              </span>
            )}
            <div className="bg-[#0e1b36] border border-[#e8b931] px-2.5 py-1 text-[10px] font-mono-num font-bold text-[#fef08a] flex items-center gap-1 whitespace-nowrap">
              <Coins className="w-3.5 h-3.5" />
              {availableDp} DP
            </div>
            <button
              onClick={handleEquipBoard}
              className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" /> EQUIP BOARD
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" /> CLOSE
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="bg-[#e8e0c5] border-b-2 border-[#142342] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['themes', `Themes & Shop (${BOARD_THEMES.length})`],
                ['parts', 'Playmat & Zones'],
                ['lighting', 'Lighting & FX'],
                ['presets', `Presets & Online (${presets.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  audio.cursor();
                  setTab(id);
                }}
                className={`px-3 py-1 font-pixel text-[9px] border-2 whitespace-nowrap ${
                  tab === id
                    ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                    : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[10px] font-bold">
            <button
              onClick={() => setPreviewGuidance((v) => !v)}
              className={`px-2 py-0.5 border border-[#142342] font-pixel text-[8px] whitespace-nowrap ${
                previewGuidance ? 'bg-emerald-700 text-white' : 'bg-[#f7f3e3] text-[#142342]'
              }`}
            >
              <Eye className="w-3 h-3 inline mr-1" />
              GUIDANCE GLOW: {previewGuidance ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => setPreviewOppResponse((v) => !v)}
              className={`px-2 py-0.5 border border-[#142342] font-pixel text-[8px] whitespace-nowrap ${
                previewOppResponse ? 'bg-rose-700 text-white' : 'bg-[#f7f3e3] text-[#142342]'
              }`}
            >
              CHAIN RESPONSE: {previewOppResponse ? 'SHOWN' : 'HIDDEN'}
            </button>
          </div>
        </div>

        {/* Workspace Split */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT: Component & Theme Controls */}
          <aside className="w-full lg:w-[430px] shrink-0 bg-[#f6f2e2] border-r-2 border-[#142342] p-3 flex flex-col gap-3 overflow-y-auto">
            {tab === 'themes' && (
              <div className="space-y-2.5">
                <div className="text-[11px] text-[#4b5a75] font-semibold">
                  Collect original Yu-Gi-Oh! &amp; anime-inspired playmats via Story, Tournaments, Endless Mode, or DP:
                </div>

                {/* Franchise / Collection Filter */}
                <div className="flex flex-wrap gap-1">
                  {BOARD_COLLECTION_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        audio.cursor();
                        setCollectionFilter(g.id);
                      }}
                      className={`px-2 py-1 font-pixel text-[8px] border whitespace-nowrap ${
                        collectionFilter === g.id
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-white text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                {/* Ownership Filter */}
                <div className="flex items-center justify-between gap-1 bg-[#e8e0c5] border border-[#96a4bd] px-2 py-1">
                  <span className="font-pixel text-[8px] text-[#1b3b66]">
                    SHOWING {filteredThemes.length} PLAYMATS
                  </span>
                  <div className="flex gap-1">
                    {(['all', 'owned', 'locked'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setOwnershipFilter(f)}
                        className={`px-1.5 py-0.5 font-pixel text-[7px] border uppercase ${
                          ownershipFilter === f
                            ? 'bg-[#142342] text-[#fff0a8] border-[#142342]'
                            : 'bg-white text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {filteredThemes.map((t) => {
                    const unlocked = t.isUnlocked(unlockCtx);
                    const isSelected = draft.themeId === t.id;
                    return (
                      <div
                        key={t.id}
                        className={`border-2 p-2.5 transition-colors ${
                          isSelected
                            ? 'bg-[#dbeafe] border-[#1d4ed8]'
                            : unlocked
                              ? 'bg-[#fffdf6] border-[#96a4bd]'
                              : 'bg-[#e5dec8] border-[#a89f82]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                style={{ backgroundColor: t.palette.bgMid, borderColor: t.palette.borderInner }}
                                className="w-4 h-4 border-2 inline-block shrink-0"
                              />
                              <span className="font-pixel text-[10px] text-[#142342] truncate">
                                {t.name}
                              </span>
                            </div>
                            <div className="text-[9px] font-bold text-[#64748b] mt-0.5">
                              {t.collection}
                            </div>
                            <div className="text-[10px] text-[#475569] mt-0.5 leading-snug">
                              {t.subtitle}
                            </div>
                            <div className="text-[10px] font-bold text-[#1e3a8a] mt-1">
                              {t.unlockSource} · {unlocked ? 'Unlocked' : t.unlockLabel}
                              {t.prestigious ? ' · Prestige' : ''}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {unlocked ? (
                              <button
                                onClick={() => handleSelectTheme(t)}
                                className={`gba-btn px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap ${
                                  isSelected ? 'gba-btn-gold' : 'gba-btn-blue'
                                }`}
                              >
                                {isSelected ? 'PREVIEWING' : 'SELECT'}
                              </button>
                            ) : (
                              <>
                                <span className="font-pixel text-[8px] text-[#64748b] flex items-center gap-1">
                                  <Lock className="w-3 h-3" /> LOCKED
                                </span>
                                {t.shopCost && (
                                  <button
                                    onClick={() => handleBuyTheme(t)}
                                    className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] whitespace-nowrap"
                                  >
                                    BUY {t.shopCost} DP
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'parts' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    PLAYMAT SURFACE PATTERN
                  </label>
                  <select
                    value={draft.patternId}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({ ...p, patternId: e.target.value as BoardConfig['patternId'] }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {PATTERN_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    BORDER FRAME
                  </label>
                  <select
                    value={draft.borderId}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({ ...p, borderId: e.target.value as BoardConfig['borderId'] }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {BORDER_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    CENTERPIECE EMBLEM
                  </label>
                  <select
                    value={draft.emblemId}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({ ...p, emblemId: e.target.value as BoardConfig['emblemId'] }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {EMBLEM_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    MASTER ZONE STYLE (APPLY ALL)
                  </label>
                  <select
                    value={draft.zoneStyle}
                    onChange={(e) => {
                      const z = e.target.value as BoardConfig['zoneStyle'];
                      audio.cursor();
                      setDraft((p) => ({
                        ...p,
                        zoneStyle: z,
                        monsterZoneStyle: z,
                        spellTrapZoneStyle: z,
                        fieldZoneStyle: z,
                        gyBanishZoneStyle: z,
                        deckZoneStyle: z,
                      }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {ZONE_STYLE_OPTIONS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label} — {z.desc}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Individual Zone Mixing across Collections */}
                <div className="bg-white border-2 border-[#96a4bd] p-2.5 space-y-2">
                  <div className="font-pixel text-[8px] text-[#1b3b66]">
                    INDIVIDUAL ZONE CUSTOMIZATION
                  </div>
                  {(
                    [
                      ['monsterZoneStyle', 'Monster Zones'],
                      ['spellTrapZoneStyle', 'Spell / Trap Zones'],
                      ['fieldZoneStyle', 'Field Spell Zone'],
                      ['gyBanishZoneStyle', 'Graveyard & Banished'],
                      ['deckZoneStyle', 'Main & Extra Deck'],
                    ] as const
                  ).map(([fieldKey, label]) => (
                    <div key={fieldKey} className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[10px] text-[#142342]">{label}</span>
                      <select
                        value={draft[fieldKey] ?? draft.zoneStyle}
                        onChange={(e) => {
                          audio.cursor();
                          setDraft((p) => ({
                            ...p,
                            [fieldKey]: e.target.value as BoardConfig['zoneStyle'],
                          }));
                        }}
                        className="w-[190px] bg-[#f8fafc] border border-[#142342] px-1.5 py-1 text-[10px] font-bold text-[#142342]"
                      >
                        {ZONE_STYLE_OPTIONS.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    CARD PLACEMENT OUTLINES
                  </label>
                  <select
                    value={draft.cardOutlineStyle ?? 'crisp_bevel'}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({
                        ...p,
                        cardOutlineStyle: e.target.value as BoardConfig['cardOutlineStyle'],
                      }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {CARD_OUTLINE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    CORNER &amp; DUEL DISK DECORATIONS
                  </label>
                  <select
                    value={draft.decorationId}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({
                        ...p,
                        decorationId: e.target.value as BoardConfig['decorationId'],
                      }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {DECORATION_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.desc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {tab === 'lighting' && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    AMBIENT ANIMATION STYLE
                  </label>
                  <select
                    value={draft.animationStyle ?? 'auto'}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({
                        ...p,
                        animationStyle: e.target.value as BoardConfig['animationStyle'],
                      }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {ANIMATION_STYLE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.desc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="font-pixel text-[9px] text-[#1b3b66] mb-1.5">
                    AMBIENT GLOW &amp; LIGHTING PALETTE
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(GLOW_PALETTES) as GlowPaletteId[]).map((gid) => {
                      const g = GLOW_PALETTES[gid];
                      const active = draft.glowPalette === gid;
                      return (
                        <button
                          key={gid}
                          onClick={() => {
                            audio.cursor();
                            setDraft((p) => ({ ...p, glowPalette: gid }));
                          }}
                          className={`px-2.5 py-2 border-2 flex items-center gap-2 text-left ${
                            active
                              ? 'bg-[#142342] text-[#fff0a8] border-[#e8b931]'
                              : 'bg-white text-[#142342] border-[#96a4bd]'
                          }`}
                        >
                          <span
                            style={{ backgroundColor: g.primary }}
                            className="w-3.5 h-3.5 border border-black shrink-0"
                          />
                          <span className="font-bold text-[10px] truncate">{g.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-pixel text-[9px] text-[#1b3b66] mb-1">
                    ACTIVATION &amp; SPECIAL SUMMON GLOW
                  </label>
                  <select
                    value={draft.summonGlowPalette ?? draft.glowPalette}
                    onChange={(e) => {
                      audio.cursor();
                      setDraft((p) => ({ ...p, summonGlowPalette: e.target.value as GlowPaletteId }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-2 py-1.5 font-bold text-[#142342]"
                  >
                    {(Object.keys(GLOW_PALETTES) as GlowPaletteId[]).map((gid) => (
                      <option key={gid} value={gid}>
                        {GLOW_PALETTES[gid].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-white border-2 border-[#96a4bd] p-3 space-y-2">
                  <div className="flex justify-between font-pixel text-[9px] text-[#1b3b66]">
                    <span>GLOW INTENSITY</span>
                    <span className="font-mono-num">{Math.round(draft.glowIntensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={140}
                    step={10}
                    value={Math.round(draft.glowIntensity * 100)}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, glowIntensity: Number(e.target.value) / 100 }))
                    }
                    className="w-full accent-[#26568f]"
                  />
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setDraft((p) => ({ ...p, animationsEnabled: !p.animationsEnabled }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-3 py-2 flex items-center justify-between font-bold"
                  >
                    <span>Animated Energy Effects</span>
                    <span className="font-pixel text-[9px] text-[#26568f]">
                      {draft.animationsEnabled ? 'ENABLED' : 'OFF'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      audio.cursor();
                      setDraft((p) => ({ ...p, particlesEnabled: !p.particlesEnabled }));
                    }}
                    className="w-full bg-white border-2 border-[#142342] px-3 py-2 flex items-center justify-between font-bold"
                  >
                    <span>Pixel Ambient Particles</span>
                    <span className="font-pixel text-[9px] text-[#26568f]">
                      {draft.particlesEnabled ? 'ENABLED' : 'OFF'}
                    </span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    audio.cursor();
                    setDraft(buildConfigFromTheme(draft.themeId, activeThemeDef.name));
                  }}
                  className="gba-btn gba-btn-cream w-full py-2 font-pixel text-[9px] flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> RESET TO THEME DEFAULTS
                </button>
              </div>
            )}

            {tab === 'presets' && (
              <div className="space-y-3 text-xs">
                <div className="bg-white border-2 border-[#142342] p-3 space-y-2">
                  <div className="font-pixel text-[9px] text-[#1b3b66] flex items-center gap-1">
                    <Bookmark className="w-3.5 h-3.5" /> SAVE CURRENT CONFIGURATION
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      maxLength={26}
                      placeholder="Preset name (e.g. Cyber Stadium)"
                      className="flex-1 bg-[#f8fafc] border-2 border-[#142342] px-2 py-1 text-xs"
                    />
                    <button
                      onClick={handleSavePreset}
                      className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[9px] flex items-center gap-1 shrink-0"
                    >
                      <Save className="w-3 h-3" /> SAVE
                    </button>
                  </div>
                </div>

                {/* Online Cosmetic Sync & Server Validation Preview */}
                <div className="bg-[#dbeafe] border-2 border-[#1d4ed8] p-3 space-y-2 text-[#1e3a8a]">
                  <div className="font-pixel text-[9px] flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> ONLINE MULTIPLAYER COSMETIC SYNC
                  </div>
                  <p className="text-[11px] leading-snug">
                    {onlineAvatar
                      ? `Online Avatar "${onlineAvatar.name}" currently uses: ${
                          onlineAvatar.equippedBoard?.name ?? 'Default GX Academy'
                        }. Boards remain purely visual and never alter opponent duel rules.`
                      : 'Create an Online Avatar in Online World to bind a synchronized tournament board.'}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold bg-white/80 px-2 py-1 border border-[#93c5fd]">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Ownership Check: {ownershipCheck.valid ? 'VERIFIED OWNED' : 'LOCKED'}
                    </span>
                    <button
                      onClick={handleEquipOnline}
                      className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap"
                    >
                      SYNC TO ONLINE AVATAR
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-pixel text-[9px] text-[#1b3b66]">SAVED BOARD PRESETS</div>
                  {presets.length === 0 ? (
                    <div className="text-[11px] text-[#64748b] italic py-3">
                      No custom presets saved yet. Save a mix above to switch instantly.
                    </div>
                  ) : (
                    presets.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white border-2 border-[#96a4bd] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-pixel text-[9px] text-[#142342] truncate">{p.name}</div>
                          <div className="text-[10px] text-[#64748b]">
                            {BOARD_THEME_MAP[p.config.themeId]?.name} · {p.config.zoneStyle.replace('_', ' ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => {
                              audio.cursor();
                              setDraft({ ...p.config });
                              flash(`Loaded preset "${p.name}"`);
                            }}
                            className="gba-btn gba-btn-blue px-2 py-1 font-pixel text-[8px]"
                          >
                            LOAD
                          </button>
                          <button
                            onClick={() => {
                              deleteBoardPreset(p.id);
                              setPresets(loadBoardPresets());
                              audio.cancel();
                            }}
                            className="gba-btn gba-btn-red p-1"
                            aria-label="Delete preset"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* RIGHT: Live Interactive Duel Board Preview */}
          <main className="flex-1 min-w-0 bg-[#050d1e] p-3 sm:p-5 flex flex-col justify-between gap-3 overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <div>
                <span className="font-pixel text-[11px] text-[#fff0a8]">{activeThemeDef.name}</span>
                <span className="ml-2 text-slate-400">
                  Pattern: {draft.patternId.replace(/_/g, ' ')} · Zones: {draft.zoneStyle.replace(/_/g, ' ')}
                </span>
              </div>
              {!ownershipCheck.valid && (
                <span className="font-pixel text-[9px] text-amber-300">
                  PREVIEWING LOCKED THEME
                </span>
              )}
            </div>

            {/* Live Playmat Stage */}
            <div className="relative flex-1 min-h-[400px] border-3 border-[#142342] flex flex-col justify-center gap-2 p-3 sm:p-5 overflow-hidden">
              <DuelPlaymatBackdrop config={draft} className="absolute inset-0 z-0" />

              {/* Opponent Response Notification Preview */}
              {previewOppResponse && (
                <div className="relative z-20 mx-auto bg-[#450a0a]/95 border-2 border-[#f87171] px-4 py-1 flex items-center gap-2 text-[10px] font-pixel text-[#fecaca]">
                  <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
                  OPPONENT RESPONSE: MIRROR FORCE TRIGGERED!
                </div>
              )}

              {/* Opponent Field (7x2 Uniform Grid: EX + S/T1..5 + DECK, FIELD + M1..5 + GY) */}
              <div className="relative z-10 w-full max-w-[660px] mx-auto flex flex-col gap-1.5">
                <div className="grid grid-cols-7 gap-1 sm:gap-2.5 justify-items-center">
                  <DuelZoneSlot zoneCategory="extra" boardConfig={draft} emptyLabel="EX" />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <DuelZoneSlot
                      key={`po_st_${i}`}
                      zoneCategory="spell_trap"
                      boardConfig={draft}
                      occupied={i === 2}
                      emptyLabel="S/T"
                      guidance={previewOppResponse && i === 2 ? 'attack_target' : 'none'}
                    >
                      {i === 2 ? <PixelCard card={sampleCards.spell} size="xs" faceDown className="!w-full !h-full" /> : undefined}
                    </DuelZoneSlot>
                  ))}
                  <DuelZoneSlot zoneCategory="deck" boardConfig={draft} emptyLabel="DECK" />
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-2.5 justify-items-center">
                  <DuelZoneSlot zoneCategory="field" boardConfig={draft} emptyLabel="FIELD" />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <DuelZoneSlot
                      key={`po_m_${i}`}
                      zoneCategory="monster"
                      boardConfig={draft}
                      occupied={i === 2}
                      emptyLabel={`M${i + 1}`}
                      guidance={previewGuidance && i === 2 ? 'attack_target' : 'none'}
                    >
                      {i === 2 ? <PixelCard card={sampleCards.oppAce} size="sm" highlight={previewGuidance ? 'red' : 'none'} className="!w-full !h-full" /> : undefined}
                    </DuelZoneSlot>
                  ))}
                  <DuelZoneSlot zoneCategory="graveyard" boardConfig={draft} emptyLabel="GY" />
                </div>
              </div>

              {/* Center Playmat Horizon */}
              <div className="relative z-10 flex items-center justify-center py-1">
                <div className="bg-[#060f24]/82 border border-[#e8b931]/65 px-3 py-0.5 font-pixel text-[8px] text-[#fff0a8]">
                  INTELLIGENT DUEL GUIDANCE READY
                </div>
              </div>

              {/* Player Field (7x2 Uniform Grid: FIELD + M1..5 + GY, EX + S/T1..5 + DECK) */}
              <div className="relative z-10 w-full max-w-[660px] mx-auto flex flex-col gap-1.5">
                <div className="grid grid-cols-7 gap-1 sm:gap-2.5 justify-items-center">
                  <DuelZoneSlot
                    zoneCategory="field"
                    boardConfig={draft}
                    occupied
                    guidance={previewGuidance ? 'effect_active' : 'none'}
                  >
                    <PixelCard card={sampleCards.field} size="xs" highlight={previewGuidance ? 'gold' : 'none'} className="!w-full !h-full" />
                  </DuelZoneSlot>
                  {([0, 1, 2, 3, 4] as const).map((i) => {
                    const guidance: GuidanceState = !previewGuidance
                      ? 'none'
                      : i === 0
                        ? 'legal_place'
                        : i === 1
                          ? 'attack_ready'
                          : i === 2
                            ? 'special_summon'
                            : 'none';
                    return (
                      <DuelZoneSlot
                        key={`pp_m_${i}`}
                        zoneCategory="monster"
                        boardConfig={draft}
                        occupied={i === 1 || i === 2}
                        emptyLabel={`M${i + 1}`}
                        guidance={guidance}
                      >
                        {i === 1 ? (
                          <PixelCard card={sampleCards.playerAce} size="sm" highlight={previewGuidance ? 'green' : 'none'} className="!w-full !h-full" />
                        ) : i === 2 ? (
                          <PixelCard card={sampleCards.playerHero} size="sm" highlight={previewGuidance ? 'cyan' : 'none'} className="!w-full !h-full" />
                        ) : undefined}
                      </DuelZoneSlot>
                    );
                  })}
                  <DuelZoneSlot zoneCategory="graveyard" boardConfig={draft} emptyLabel="GY" />
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-2.5 justify-items-center">
                  <DuelZoneSlot zoneCategory="extra" boardConfig={draft} emptyLabel="EX" />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <DuelZoneSlot
                      key={`pp_st_${i}`}
                      zoneCategory="spell_trap"
                      boardConfig={draft}
                      occupied={i === 1}
                      emptyLabel="S/T"
                      guidance={previewGuidance && i === 1 ? 'activatable' : previewGuidance && i === 3 ? 'legal_place' : 'none'}
                    >
                      {i === 1 ? (
                        <PixelCard card={sampleCards.spell} size="xs" highlight={previewGuidance ? 'cyan' : 'none'} className="!w-full !h-full" />
                      ) : undefined}
                    </DuelZoneSlot>
                  ))}
                  <DuelZoneSlot zoneCategory="deck" boardConfig={draft} emptyLabel="DECK" />
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
