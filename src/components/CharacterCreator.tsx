import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Edit3,
  Eye,
  Lock,
  RotateCcw,
  RotateCw,
  Save,
  Shuffle,
  Swords,
  Trash2,
} from 'lucide-react';
import type {
  BattlePose,
  CharacterAppearance,
  Direction,
  Expression,
  MaterialFinishId,
  MultiAccessories,
  PieceColorPalette,
  SaveData,
  SavedCharacterPreset,
  SavedColorPalette,
} from '../types/game';
import {
  ARM_ACCESSORIES,
  BACK_HAIRSTYLES,
  BACK_OPTIONS,
  BELT_STYLES,
  BUILD_OPTIONS,
  CLOTHING_SWATCHES,
  COSMETIC_UNLOCKS,
  isCosmeticUnlocked,
  DEFAULT_APPEARANCE,
  EAR_OPTIONS,
  EXPRESSIONS,
  EYE_COLORS,
  EYE_STYLES,
  EYEBROW_STYLES,
  EYEWEAR_OPTIONS,
  FACE_DETAILS,
  FACE_SHAPES,
  FRONT_HAIRSTYLES,
  getOptionDefaultMaterial,
  getOptionRarity,
  getPresetCategory,
  GLOVE_STYLES,
  HAIR_COLORS,
  HEADGEAR_OPTIONS,
  HEIGHT_OPTIONS,
  HIGHLIGHT_PATTERNS,
  isClothingAvailable,
  JACKET_STYLES,
  LEG_ACCESSORIES,
  MATERIAL_FINISHES,
  NECK_OPTIONS,
  normalizeAppearance,
  type OutfitCategoryTag,
  PANTS_STYLES,
  SHOE_STYLES,
  SHORTS_STYLES,
  SKIN_TONES,
  SKIRT_STYLES,
  STARTER_PRESETS,
  type StyleOption,
  type SwatchOption,
  TOP_STYLES,
  UNDERSHIRT_STYLES,
  UNIFORM_PRESETS,
  WRIST_OPTIONS,
} from '../data/appearance';
import {
  applyColorPalette,
  BUILTIN_COLOR_PALETTES,
  deleteCharacterPreset,
  deleteColorPalette,
  listCharacterPresets,
  listSavedPalettes,
  renameCharacterPreset,
  saveCharacterPreset,
  saveColorPalette,
} from '../systems/cacStorage';
import {
  DuelSpriteCanvas,
  OverworldSpriteCanvas,
  PortraitCanvas,
  TachieCanvas,
} from './PixelCanvas';
import { PixelCard } from './PixelCard';
import { DeckBuilder } from './DeckBuilder';
import { DuelShowcaseModal } from './DuelShowcaseModal';
import { CARD_DB_STATS, CHARACTER_STARTER_DECKS, type DeckDefinition, getCard, TCG_CARDS } from '../data/tcgCards';
import type { CampusEventRuleId, DeckFormat } from '../systems/deckValidation';
import {
  clearCreationDeckDraft,
  cloneStarterAsCreationDraft,
  createBlankCreationDraftDeck,
  getStartingEligibilityCounts,
  loadCreationDeckDraft,
  resolveCustomDeckAcePasscode,
  saveCreationDeckDraft,
  validateStartingCustomDeck,
} from '../systems/startingDeckPolicy';
import { audio } from '../audio/sfx';
import { ensureCanonicalFromExisting } from '../systems/canonicalCharacter';

interface CharacterCreatorProps {
  initialName?: string;
  initialAppearance?: Partial<CharacterAppearance>;
  activeSaveForUnlocks?: SaveData | null;
  isEditingExisting?: boolean;
  onCancel: () => void;
  onConfirm: (
    name: string,
    appearance: CharacterAppearance,
    starterDeckId?: string,
    customStartingDeck?: DeckDefinition | null
  ) => void;
}

type TopTab = 'equip' | 'body' | 'colors' | 'uniforms' | 'starter' | 'locker';

type SlotId =
  | 'frontHair'
  | 'backHair'
  | 'hairHighlightPattern'
  | 'undershirtStyle'
  | 'topStyle'
  | 'jacketStyle'
  | 'pantsStyle'
  | 'shortsStyle'
  | 'skirtStyle'
  | 'shoeStyle'
  | 'gloveStyle'
  | 'arm'
  | 'leg'
  | 'beltStyle'
  | 'wrist'
  | 'eyewear'
  | 'headgear'
  | 'neck'
  | 'ear'
  | 'back'
  | 'gender'
  | 'height'
  | 'build'
  | 'skinTone'
  | 'faceShape'
  | 'eyeStyle'
  | 'eyeColor'
  | 'eyebrowStyle'
  | 'faceDetail'
  | 'defaultExpression';

type PieceChannelSlot =
  | 'top'
  | 'jacket'
  | 'undershirt'
  | 'bottom'
  | 'shoes'
  | 'gloves'
  | 'arm'
  | 'leg'
  | 'belt'
  | 'headgear'
  | 'eyewear'
  | 'neck'
  | 'back'
  | 'wrist';

const PIECE_COLOR_SLOTS: Array<{ id: PieceChannelSlot; label: string }> = [
  { id: 'top', label: 'Top / Shirt' },
  { id: 'jacket', label: 'Jacket / Coat' },
  { id: 'undershirt', label: 'Undershirt' },
  { id: 'bottom', label: 'Bottoms' },
  { id: 'shoes', label: 'Footwear' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'arm', label: 'Arm Gear' },
  { id: 'leg', label: 'Leg Gear' },
  { id: 'belt', label: 'Belt' },
  { id: 'headgear', label: 'Headwear' },
  { id: 'eyewear', label: 'Eyewear' },
  { id: 'neck', label: 'Neckwear' },
  { id: 'back', label: 'Back Gear' },
  { id: 'wrist', label: 'Duel Disk / Wrist' },
];

type ShowcaseView = 'all' | 'battle' | 'overworld' | 'portrait';

const DIRS: Direction[] = ['down', 'right', 'up', 'left'];
const POSES: BattlePose[] = ['stance', 'idle', 'victory', 'defeat'];
const TURFS = [
  { id: 'plaza', label: 'Grass', bg: '#4f9442', border: '#2d6126' },
  { id: 'harbor', label: 'Sand', bg: '#ebd396', border: '#b58d53' },
  { id: 'hall', label: 'Marble', bg: '#cbd5e1', border: '#64748b' },
] as const;

interface SlotEntry {
  id: SlotId;
  tab: 'equip' | 'body';
  label: string;
  equippedText: string;
  swatchHex?: string;
  previewKind?: 'portrait' | 'overworld' | 'duel';
  previewDir?: Direction;
}

export function CharacterCreator({
  initialName = 'Ren',
  initialAppearance,
  activeSaveForUnlocks = null,
  isEditingExisting = false,
  onCancel,
  onConfirm,
}: CharacterCreatorProps) {
  const [name, setName] = useState(initialName);
  const [appearance, setAppearance] = useState<CharacterAppearance>(() =>
    normalizeAppearance(initialAppearance ?? DEFAULT_APPEARANCE)
  );
  const [tab, setTab] = useState<TopTab>('equip');
  const [focusedSlotIdx, setFocusedSlotIdx] = useState(0);
  const [activeSlot, setActiveSlot] = useState<SlotId | null>(null);

  // Stage preview controls
  const [viewMode, setViewMode] = useState<ShowcaseView>('all');
  const [dirIdx, setDirIdx] = useState(0);
  const [moveMode, setMoveMode] = useState<'idle' | 'walk' | 'run'>('walk');
  const [frame, setFrame] = useState(0);
  const [breath, setBreath] = useState(false);
  const [previewExpr, setPreviewExpr] = useState<Expression>(appearance.defaultExpression);
  const [pose, setPose] = useState<BattlePose>('stance');
  const [turfIdx, setTurfIdx] = useState(0);
  const [showDuelPreview, setShowDuelPreview] = useState(false);

  // Locker & saved color palettes
  const [locker, setLocker] = useState<SavedCharacterPreset[]>(() => listCharacterPresets('all'));
  const canonicalCosmetics = useMemo(
    () => ensureCanonicalFromExisting()?.unlockedCosmetics ?? [],
    []
  );
  const [palettes, setPalettes] = useState<SavedColorPalette[]>(() => listSavedPalettes());
  const [paletteName, setPaletteName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [compareLook, setCompareLook] = useState<CharacterAppearance>(() =>
    normalizeAppearance(initialAppearance ?? DEFAULT_APPEARANCE)
  );
  const [showCompare, setShowCompare] = useState(false);
  const [initialDraft] = useState(() => loadCreationDeckDraft());
  const [deckMode, setDeckMode] = useState<'starter' | 'custom'>(initialDraft.mode);
  const [selectedStarterDeckId, setSelectedStarterDeckId] = useState<string>(
    initialDraft.selectedStarterDeckId
  );
  const [customDraftDeck, setCustomDraftDeck] = useState<DeckDefinition>(
    initialDraft.customDraftDeck
  );
  const [customDeckFormat, setCustomDeckFormat] = useState<DeckFormat>(initialDraft.format);
  const [customDeckRuleId, setCustomDeckRuleId] = useState<CampusEventRuleId>(
    initialDraft.eventRuleId
  );
  const [showCustomDeckBuilder, setShowCustomDeckBuilder] = useState(false);
  const [selectedColorSlot, setSelectedColorSlot] = useState<PieceChannelSlot>('top');
  const [uniformCategory, setUniformCategory] = useState<'All' | OutfitCategoryTag>('All');

  const customDeckValidation = useMemo(
    () => validateStartingCustomDeck(customDraftDeck, customDeckFormat, customDeckRuleId),
    [customDraftDeck, customDeckFormat, customDeckRuleId]
  );

  const creationPoolStats = useMemo(
    () => getStartingEligibilityCounts(TCG_CARDS, customDeckFormat),
    [customDeckFormat]
  );

  useEffect(() => {
    if (isEditingExisting) return;
    saveCreationDeckDraft({
      mode: deckMode,
      selectedStarterDeckId,
      customDraftDeck,
      format: customDeckFormat,
      eventRuleId: customDeckRuleId,
    });
  }, [
    isEditingExisting,
    deckMode,
    selectedStarterDeckId,
    customDraftDeck,
    customDeckFormat,
    customDeckRuleId,
  ]);

  const flashNote = (msg: string) => {
    setStatusNote(msg);
    window.setTimeout(() => setStatusNote((c) => (c === msg ? null : c)), 2200);
  };

  useEffect(() => {
    audio.startBgm('anime_skys_the_limit');
  }, []);

  useEffect(() => {
    if (moveMode === 'idle') {
      setFrame(0);
      const id = window.setInterval(() => setBreath((b) => !b), 520);
      return () => window.clearInterval(id);
    }
    setBreath(false);
    const id = window.setInterval(
      () => setFrame((f) => (f + 1) % 4),
      moveMode === 'run' ? 115 : 195
    );
    return () => window.clearInterval(id);
  }, [moveMode]);

  const unlockedCount = COSMETIC_UNLOCKS.filter((u) =>
    isCosmeticUnlocked(u.id, activeSaveForUnlocks, canonicalCosmetics)
  ).length;

  const update = <K extends keyof CharacterAppearance>(
    key: K,
    val: CharacterAppearance[K]
  ) => {
    audio.cursor();
    setAppearance((prev) => ({
      ...prev,
      [key]: val,
      ...(key === 'undershirtColor' ? { shirtColor: val as string } : {}),
      ...(key === 'shirtColor' ? { undershirtColor: val as string } : {}),
    }));
  };

  const updateAcc = <K extends keyof MultiAccessories>(
    key: K,
    val: MultiAccessories[K]
  ) => {
    audio.cursor();
    setAppearance((prev) => ({
      ...prev,
      accessories: { ...prev.accessories, [key]: val },
    }));
  };

  const setPieceChannel = (
    slot: PieceChannelSlot,
    channel: keyof PieceColorPalette,
    hex: string
  ) => {
    audio.cursor();
    setAppearance((prev) => {
      const nextPieces = { ...(prev.pieceColors ?? {}) };
      nextPieces[slot] = { ...(nextPieces[slot] ?? {}), [channel]: hex };
      const customSwatches = Array.from(
        new Set([hex, ...(prev.customSwatches ?? [])])
      ).slice(0, 10);
      return {
        ...prev,
        pieceColors: nextPieces,
        customSwatches,
      };
    });
  };

  const setPieceMaterial = (slot: PieceChannelSlot, mat: MaterialFinishId) => {
    audio.cursor();
    setAppearance((prev) => ({
      ...prev,
      pieceMaterials: { ...(prev.pieceMaterials ?? {}), [slot]: mat },
    }));
  };

  const clearPieceCustom = (slot: PieceChannelSlot) => {
    audio.cancel();
    setAppearance((prev) => {
      const nextPieces = { ...(prev.pieceColors ?? {}) };
      const nextMats = { ...(prev.pieceMaterials ?? {}) };
      delete nextPieces[slot];
      delete nextMats[slot];
      return { ...prev, pieceColors: nextPieces, pieceMaterials: nextMats };
    });
    flashNote(`Reset ${slot} custom dye & material.`);
  };

  const findLabel = <T extends string>(opts: StyleOption<T>[], id: T) =>
    opts.find((o) => o.id === id)?.label ?? id;

  const equipSlots: SlotEntry[] = useMemo(
    () => [
      {
        id: 'frontHair',
        tab: 'equip',
        label: 'Front Hair',
        equippedText: findLabel(FRONT_HAIRSTYLES, appearance.frontHair),
        previewKind: 'portrait',
      },
      {
        id: 'backHair',
        tab: 'equip',
        label: 'Back Hair',
        equippedText: findLabel(BACK_HAIRSTYLES, appearance.backHair),
        previewKind: 'overworld',
        previewDir: 'up',
      },
      {
        id: 'hairHighlightPattern',
        tab: 'equip',
        label: 'Hair Highlights',
        equippedText: findLabel(HIGHLIGHT_PATTERNS, appearance.hairHighlightPattern),
        previewKind: 'portrait',
      },
      {
        id: 'undershirtStyle',
        tab: 'equip',
        label: 'Undershirts',
        equippedText: findLabel(UNDERSHIRT_STYLES, appearance.undershirtStyle ?? 'crew_tee'),
        previewKind: 'overworld',
      },
      {
        id: 'topStyle',
        tab: 'equip',
        label: 'Shirts & Tops',
        equippedText: findLabel(TOP_STYLES, appearance.topStyle),
        previewKind: 'overworld',
      },
      {
        id: 'jacketStyle',
        tab: 'equip',
        label: 'Jackets & Coats',
        equippedText: findLabel(JACKET_STYLES, appearance.jacketStyle),
        previewKind: 'overworld',
      },
      {
        id: 'pantsStyle',
        tab: 'equip',
        label: 'Bottoms · Pants',
        equippedText:
          PANTS_STYLES.find((p) => p.id === appearance.bottomStyle)?.label ?? 'Select Pants',
        previewKind: 'overworld',
      },
      {
        id: 'shortsStyle',
        tab: 'equip',
        label: 'Bottoms · Shorts',
        equippedText:
          SHORTS_STYLES.find((p) => p.id === appearance.bottomStyle)?.label ?? 'Select Shorts',
        previewKind: 'overworld',
      },
      {
        id: 'skirtStyle',
        tab: 'equip',
        label: 'Bottoms · Skirts',
        equippedText:
          SKIRT_STYLES.find((p) => p.id === appearance.bottomStyle)?.label ?? 'Select Skirt',
        previewKind: 'overworld',
      },
      {
        id: 'shoeStyle',
        tab: 'equip',
        label: 'Footwear',
        equippedText: findLabel(SHOE_STYLES, appearance.shoeStyle),
        previewKind: 'overworld',
      },
      {
        id: 'gloveStyle',
        tab: 'equip',
        label: 'Hands / Gloves',
        equippedText: findLabel(GLOVE_STYLES, appearance.gloveStyle),
        previewKind: 'overworld',
      },
      {
        id: 'arm',
        tab: 'equip',
        label: 'Arm Accessories',
        equippedText: findLabel(ARM_ACCESSORIES, appearance.accessories.arm ?? 'none'),
        previewKind: 'overworld',
      },
      {
        id: 'leg',
        tab: 'equip',
        label: 'Leg Accessories',
        equippedText: findLabel(LEG_ACCESSORIES, appearance.accessories.leg ?? 'none'),
        previewKind: 'overworld',
      },
      {
        id: 'beltStyle',
        tab: 'equip',
        label: 'Belts & Holsters',
        equippedText: findLabel(BELT_STYLES, appearance.beltStyle),
        previewKind: 'overworld',
      },
      {
        id: 'wrist',
        tab: 'equip',
        label: 'Watches & Duel Disk',
        equippedText: findLabel(WRIST_OPTIONS, appearance.accessories.wrist),
        previewKind: 'overworld',
      },
      {
        id: 'eyewear',
        tab: 'equip',
        label: 'Glasses & Eyewear',
        equippedText: findLabel(EYEWEAR_OPTIONS, appearance.accessories.eyewear),
        previewKind: 'portrait',
      },
      {
        id: 'headgear',
        tab: 'equip',
        label: 'Hats & Headwear',
        equippedText: findLabel(HEADGEAR_OPTIONS, appearance.accessories.headgear),
        previewKind: 'portrait',
      },
      {
        id: 'neck',
        tab: 'equip',
        label: 'Neckwear & Scarves',
        equippedText: findLabel(NECK_OPTIONS, appearance.accessories.neck),
        previewKind: 'portrait',
      },
      {
        id: 'ear',
        tab: 'equip',
        label: 'Ear & Hair Pins',
        equippedText: findLabel(EAR_OPTIONS, appearance.accessories.ear),
        previewKind: 'portrait',
      },
      {
        id: 'back',
        tab: 'equip',
        label: 'Back Accessories',
        equippedText: findLabel(BACK_OPTIONS, appearance.accessories.back),
        previewKind: 'overworld',
        previewDir: 'up',
      },
    ],
    [appearance]
  );

  const bodySlots: SlotEntry[] = useMemo(
    () => [
      {
        id: 'gender',
        tab: 'body',
        label: 'Silhouette',
        equippedText: appearance.gender === 'female' ? 'Female' : 'Male',
        previewKind: 'duel',
      },
      {
        id: 'height',
        tab: 'body',
        label: 'Height',
        equippedText: findLabel(HEIGHT_OPTIONS, appearance.height),
        previewKind: 'duel',
      },
      {
        id: 'build',
        tab: 'body',
        label: 'Build',
        equippedText: findLabel(BUILD_OPTIONS, appearance.build),
        previewKind: 'duel',
      },
      {
        id: 'skinTone',
        tab: 'body',
        label: 'Skin Tone',
        equippedText:
          SKIN_TONES.find((s) => s.hex.toLowerCase() === appearance.skinTone.toLowerCase())?.label ??
          appearance.skinTone.toUpperCase(),
        swatchHex: appearance.skinTone,
      },
      {
        id: 'faceShape',
        tab: 'body',
        label: 'Face Shape',
        equippedText: findLabel(FACE_SHAPES, appearance.faceShape),
        previewKind: 'portrait',
      },
      {
        id: 'eyeStyle',
        tab: 'body',
        label: 'Eye Style',
        equippedText: findLabel(EYE_STYLES, appearance.eyeStyle),
        previewKind: 'portrait',
      },
      {
        id: 'eyeColor',
        tab: 'body',
        label: 'Eye Color',
        equippedText:
          EYE_COLORS.find((s) => s.hex.toLowerCase() === appearance.eyeColor.toLowerCase())?.label ??
          appearance.eyeColor.toUpperCase(),
        swatchHex: appearance.eyeColor,
      },
      {
        id: 'eyebrowStyle',
        tab: 'body',
        label: 'Eyebrows',
        equippedText: findLabel(EYEBROW_STYLES, appearance.eyebrowStyle),
        previewKind: 'portrait',
      },
      {
        id: 'faceDetail',
        tab: 'body',
        label: 'Face Markings',
        equippedText: findLabel(FACE_DETAILS, appearance.faceDetail),
        previewKind: 'portrait',
      },
      {
        id: 'defaultExpression',
        tab: 'body',
        label: 'Resting Expression',
        equippedText: findLabel(EXPRESSIONS, appearance.defaultExpression),
        previewKind: 'portrait',
      },
    ],
    [appearance]
  );

  const visibleSlots = tab === 'equip' ? equipSlots : tab === 'body' ? bodySlots : [];
  const activeSlotEntry =
    equipSlots.find((s) => s.id === activeSlot) ??
    bodySlots.find((s) => s.id === activeSlot) ??
    null;

  const tabs: Array<{ id: TopTab; label: string }> = [
    { id: 'equip', label: 'Equip' },
    { id: 'body', label: 'Body & Face' },
    { id: 'colors', label: 'Colors' },
    { id: 'uniforms', label: 'Uniforms' },
    ...(!isEditingExisting ? [{ id: 'starter' as TopTab, label: 'Starter Deck' }] : []),
    { id: 'locker', label: `Locker (${locker.length})` },
  ];

  const switchTab = (nextTab: TopTab) => {
    audio.cursor();
    setTab(nextTab);
    setActiveSlot(null);
    setFocusedSlotIdx(0);
  };

  const randomize = () => {
    audio.confirm();
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const pickUnlocked = <T extends string>(cat: string, arr: StyleOption<T>[]) => {
      const avail = arr.filter((o) =>
        isClothingAvailable(cat, o, activeSaveForUnlocks, canonicalCosmetics)
      );
      return pick(avail.length > 0 ? avail : arr).id;
    };

    const availUniforms = UNIFORM_PRESETS.filter((u) =>
      isClothingAvailable('set', u, activeSaveForUnlocks, canonicalCosmetics)
    );
    const uniform = pick(availUniforms.length > 0 ? availUniforms : UNIFORM_PRESETS);
    const next: CharacterAppearance = normalizeAppearance({
      ...appearance,
      ...uniform.patch,
      gender: Math.random() < 0.5 ? 'male' : 'female',
      height: pick(HEIGHT_OPTIONS).id,
      build: pick(BUILD_OPTIONS).id,
      skinTone: pick(SKIN_TONES).hex,
      faceShape: pick(FACE_SHAPES).id,
      eyeStyle: pick(EYE_STYLES).id,
      eyeColor: pick(EYE_COLORS).hex,
      eyebrowStyle: pick(EYEBROW_STYLES).id,
      faceDetail: Math.random() < 0.55 ? 'none' : pickUnlocked('faceDetail', FACE_DETAILS),
      frontHair: pickUnlocked('frontHair', FRONT_HAIRSTYLES),
      backHair: pickUnlocked('backHair', BACK_HAIRSTYLES),
      hairColor: pick(HAIR_COLORS).hex,
      hairHighlightColor: pick(HAIR_COLORS).hex,
      hairHighlightPattern: pick(HIGHLIGHT_PATTERNS).id,
      undershirtStyle: pickUnlocked('undershirtStyle', UNDERSHIRT_STYLES),
      undershirtColor: pick(CLOTHING_SWATCHES).hex,
      jacketStyle: Math.random() < 0.55 ? 'none' : pickUnlocked('jacketStyle', JACKET_STYLES),
      jacketColor: pick(CLOTHING_SWATCHES).hex,
      gloveStyle: Math.random() < 0.6 ? 'none' : pickUnlocked('gloveStyle', GLOVE_STYLES),
      accessories: {
        eyewear: Math.random() < 0.7 ? 'none' : pickUnlocked('eyewear', EYEWEAR_OPTIONS),
        headgear: Math.random() < 0.65 ? 'none' : pickUnlocked('headgear', HEADGEAR_OPTIONS),
        neck: Math.random() < 0.6 ? 'none' : pickUnlocked('neck', NECK_OPTIONS),
        wrist: pickUnlocked('wrist', WRIST_OPTIONS),
        ear: Math.random() < 0.7 ? 'none' : pickUnlocked('ear', EAR_OPTIONS),
        back: Math.random() < 0.7 ? 'none' : pickUnlocked('back', BACK_OPTIONS),
        arm: Math.random() < 0.65 ? 'none' : pickUnlocked('arm', ARM_ACCESSORIES),
        leg: Math.random() < 0.65 ? 'none' : pickUnlocked('leg', LEG_ACCESSORIES),
      },
      pieceColors: {},
      pieceMaterials: {},
    });
    setAppearance(next);
    flashNote('Randomized duelist!');
  };

  const resetDefault = () => {
    audio.cancel();
    setAppearance(normalizeAppearance(DEFAULT_APPEARANCE));
    setPreviewExpr('neutral');
    flashNote('Reset to default look.');
  };

  const handleSubmit = () => {
    if (!isEditingExisting && deckMode === 'custom') {
      const check = validateStartingCustomDeck(
        customDraftDeck,
        customDeckFormat,
        customDeckRuleId
      );
      if (!check.valid) {
        audio.cancel();
        setTab('starter');
        setActiveSlot(null);
        flashNote(check.errors[0] || 'Finish your custom deck before enrolling!');
        return;
      }
      const finalizedCustom: DeckDefinition = {
        ...customDraftDeck,
        id: `custom_starter_${Date.now()}`,
        name: customDraftDeck.name.trim() || 'My Academy Deck',
        acePasscode: resolveCustomDeckAcePasscode(customDraftDeck),
        isStarter: false,
      };
      clearCreationDeckDraft();
      audio.saveChime();
      onConfirm(name.trim() || 'Ren', appearance, finalizedCustom.id, finalizedCustom);
      return;
    }

    if (!isEditingExisting) {
      clearCreationDeckDraft();
    }
    audio.saveChime();
    onConfirm(
      name.trim() || 'Ren',
      appearance,
      !isEditingExisting ? selectedStarterDeckId : undefined,
      null
    );
  };

  // Keyboard support for Xenoverse / Shinobi navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (showDuelPreview || showCustomDeckBuilder) return;

      if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        const i = tabs.findIndex((t) => t.id === tab);
        switchTab(tabs[(i - 1 + tabs.length) % tabs.length].id);
        return;
      }
      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        const i = tabs.findIndex((t) => t.id === tab);
        switchTab(tabs[(i + 1) % tabs.length].id);
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        audio.cursor();
        setDirIdx((i) => (i + 1) % 4);
        return;
      }
      if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        audio.cursor();
        const idx = POSES.indexOf(pose);
        setPose(POSES[(idx + 1) % POSES.length]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeSlot) {
          audio.cancel();
          setActiveSlot(null);
        }
        return;
      }
      if (!activeSlot && visibleSlots.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          audio.cursor();
          setFocusedSlotIdx((i) => (i + 1) % visibleSlots.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          audio.cursor();
          setFocusedSlotIdx((i) => (i - 1 + visibleSlots.length) % visibleSlots.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = visibleSlots[focusedSlotIdx];
          if (chosen) {
            audio.confirm();
            setActiveSlot(chosen.id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, activeSlot, visibleSlots, focusedSlotIdx, pose, showDuelPreview, showCustomDeckBuilder]);

  // Helper to render Shinobi Striker horizontal scrolling cream/gold parts bars
  const renderShinobiPartsList = <T extends string>(
    slotTitle: string,
    options: StyleOption<T>[],
    selectedId: T,
    onSelect: (id: T) => void,
    thumb?: {
      kind: 'portrait' | 'overworld' | 'duel';
      buildAppearance: (id: T) => CharacterAppearance;
      direction?: Direction;
    },
    categoryKey = 'general'
  ) => {
    const unlockedItems = options.filter((o) =>
      isClothingAvailable(categoryKey, o, activeSaveForUnlocks, canonicalCosmetics)
    ).length;

    return (
      <div className="flex flex-col flex-1 min-h-0">
        {/* Shinobi Striker "Change Parts" dark header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0a162c]/95 border-b-2 border-[#3f7de0]/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => {
                audio.cancel();
                setActiveSlot(null);
              }}
              className="px-2 py-1 bg-[#172b52] hover:bg-[#23437e] border border-[#6ea8ff]/70 text-[#e2efff] font-pixel text-[9px] flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-3 h-3" /> BACK
            </button>
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-wider text-[#64d2ff]">
                Change Parts
              </div>
              <div className="font-pixel text-[11px] text-[#fff0a8] truncate">
                {slotTitle}
              </div>
            </div>
          </div>
          <span className="font-mono-num text-[10px] font-bold text-[#9bc5ef] shrink-0">
            {unlockedItems}/{options.length}
          </span>
        </div>

        {/* Scrollable vertical cream bars with bright gold active highlight + orange-gold scrollbar */}
        <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll p-2.5 space-y-1.5 bg-[#081226]/75">
          {options.map((opt, idx) => {
            const unlocked = isClothingAvailable(
              categoryKey,
              opt,
              activeSaveForUnlocks,
              canonicalCosmetics
            );
            const unlockDef = opt.unlockId
              ? COSMETIC_UNLOCKS.find((u) => u.id === opt.unlockId)
              : undefined;
            const lockHint = unlockDef?.requirementText ?? (opt.shopCost ? `Boutique Shop · ${opt.shopCost} DP` : 'Locked');
            const active = selectedId === opt.id;
            const previewApp = thumb ? thumb.buildAppearance(opt.id) : null;

            return (
              <button
                key={opt.id}
                disabled={!unlocked}
                onClick={() => unlocked && onSelect(opt.id)}
                title={unlocked ? opt.note : `Locked: ${lockHint}`}
                className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 text-left rounded-[3px] border-2 transition-colors ${
                  !unlocked
                    ? 'bg-[#2a3040]/90 border-[#1b2232] text-[#8d96ab] cursor-not-allowed'
                    : active
                      ? 'bg-gradient-to-b from-[#fde047] via-[#f5ca22] to-[#eab308] border-[#fff7ad] text-[#111827] shadow-[0_2px_0_rgba(0,0,0,0.45)]'
                      : 'bg-gradient-to-b from-[#faf8f0] to-[#ece6d6] border-[#1b263d] text-[#142342] hover:border-[#60a5fa]'
                }`}
              >
                {previewApp && thumb ? (
                  <div
                    className={`w-9 h-9 shrink-0 border-2 flex items-center justify-center overflow-hidden ${
                      active
                        ? 'bg-[#0b1830] border-[#111827]'
                        : 'bg-[#10203e] border-[#24365a]'
                    } ${!unlocked ? 'opacity-45 grayscale' : ''}`}
                  >
                    {thumb.kind === 'portrait' ? (
                      <PortraitCanvas
                        appearance={previewApp}
                        expression={previewExpr}
                        size={36}
                      />
                    ) : thumb.kind === 'duel' ? (
                      <DuelSpriteCanvas
                        appearance={previewApp}
                        pose="idle"
                        scale={0.62}
                      />
                    ) : (
                      <OverworldSpriteCanvas
                        appearance={previewApp}
                        direction={thumb.direction ?? 'down'}
                        frame={0}
                        scale={1}
                      />
                    )}
                  </div>
                ) : (
                  <span
                    className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono-num text-[10px] font-bold border ${
                      active
                        ? 'bg-[#111827] text-[#fde047] border-[#111827]'
                        : 'bg-[#1e2d4d] text-[#f8fafc] border-[#142342]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-extrabold truncate">{opt.label}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {active && (
                        <span className="text-[9px] font-pixel px-1 bg-[#142342] text-[#fde047]">
                          EQUIPPED
                        </span>
                      )}
                      {!unlocked && <Lock className="w-3 h-3 shrink-0 text-[#9ca3af]" />}
                    </div>
                  </div>
                  <div
                    className={`text-[10px] truncate ${
                      !unlocked
                        ? 'text-[#94a3b8]'
                        : active
                          ? 'text-[#3f2c00] font-semibold'
                          : 'text-[#51607c]'
                    }`}
                  >
                    {unlocked
                      ? `${opt.note} · ${getOptionRarity(opt)} · ${getOptionDefaultMaterial(opt)}`
                      : lockHint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSwatchDrillDown = (
    slotTitle: string,
    value: string,
    swatches: SwatchOption[],
    onChange: (hex: string) => void
  ) => (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0a162c]/95 border-b-2 border-[#3f7de0]/60 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => {
              audio.cancel();
              setActiveSlot(null);
            }}
            className="px-2 py-1 bg-[#172b52] hover:bg-[#23437e] border border-[#6ea8ff]/70 text-[#e2efff] font-pixel text-[9px] flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3 h-3" /> BACK
          </button>
          <div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#64d2ff]">
              Change Parts
            </div>
            <div className="font-pixel text-[11px] text-[#fff0a8]">{slotTitle}</div>
          </div>
        </div>
        <label className="flex items-center gap-1.5 text-[10px] font-mono-num font-bold text-[#fff0a8] cursor-pointer">
          <span>{value.toUpperCase()}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-6 h-6 border border-[#72b8ff] bg-transparent cursor-pointer"
          />
        </label>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll p-2.5 space-y-1.5 bg-[#081226]/75">
        {swatches.map((sw) => {
          const active = value.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.id}
              onClick={() => onChange(sw.hex)}
              className={`w-full flex items-center gap-3 px-3 py-2 text-left rounded-[3px] border-2 ${
                active
                  ? 'bg-gradient-to-b from-[#fde047] to-[#eab308] border-[#fff7ad] text-[#111827]'
                  : 'bg-[#f4f1e6] border-[#1b263d] text-[#142342] hover:border-[#60a5fa]'
              }`}
            >
              <span
                className="w-7 h-7 border-2 border-[#111827] shrink-0"
                style={{ backgroundColor: sw.hex }}
              />
              <span className="text-xs font-extrabold flex-1">{sw.label}</span>
              <span className="font-mono-num text-[10px] opacity-75">{sw.hex.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderActiveSlotSelector = () => {
    if (!activeSlot || !activeSlotEntry) return null;
    switch (activeSlot) {
      case 'frontHair':
        return renderShinobiPartsList(
          'Front Hair',
          FRONT_HAIRSTYLES,
          appearance.frontHair,
          (v) => update('frontHair', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({ ...appearance, frontHair: id }),
          },
          'frontHair'
        );
      case 'backHair':
        return renderShinobiPartsList(
          'Back Hair',
          BACK_HAIRSTYLES,
          appearance.backHair,
          (v) => update('backHair', v),
          {
            kind: 'overworld',
            direction: 'up',
            buildAppearance: (id) => ({ ...appearance, backHair: id }),
          },
          'backHair'
        );
      case 'hairHighlightPattern':
        return renderShinobiPartsList(
          'Hair Highlights',
          HIGHLIGHT_PATTERNS,
          appearance.hairHighlightPattern,
          (v) => update('hairHighlightPattern', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({ ...appearance, hairHighlightPattern: id }),
          }
        );
      case 'undershirtStyle':
        return renderShinobiPartsList(
          'Undershirts',
          UNDERSHIRT_STYLES,
          appearance.undershirtStyle ?? 'crew_tee',
          (v) => update('undershirtStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, undershirtStyle: id }),
          },
          'undershirtStyle'
        );
      case 'topStyle':
        return renderShinobiPartsList(
          'Shirts & Tops',
          TOP_STYLES,
          appearance.topStyle,
          (v) => update('topStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, topStyle: id }),
          },
          'topStyle'
        );
      case 'jacketStyle':
        return renderShinobiPartsList(
          'Jackets & Coats',
          JACKET_STYLES,
          appearance.jacketStyle,
          (v) => update('jacketStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, jacketStyle: id }),
          },
          'jacketStyle'
        );
      case 'pantsStyle':
        return renderShinobiPartsList(
          'Bottoms · Pants',
          PANTS_STYLES,
          appearance.bottomStyle,
          (v) => update('bottomStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, bottomStyle: id }),
          },
          'bottomStyle'
        );
      case 'shortsStyle':
        return renderShinobiPartsList(
          'Bottoms · Shorts',
          SHORTS_STYLES,
          appearance.bottomStyle,
          (v) => update('bottomStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, bottomStyle: id }),
          },
          'bottomStyle'
        );
      case 'skirtStyle':
        return renderShinobiPartsList(
          'Bottoms · Skirts',
          SKIRT_STYLES,
          appearance.bottomStyle,
          (v) => update('bottomStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, bottomStyle: id }),
          },
          'bottomStyle'
        );
      case 'gloveStyle':
        return renderShinobiPartsList(
          'Hands / Gloves',
          GLOVE_STYLES,
          appearance.gloveStyle,
          (v) => update('gloveStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, gloveStyle: id }),
          },
          'gloveStyle'
        );
      case 'arm':
        return renderShinobiPartsList(
          'Arm Accessories',
          ARM_ACCESSORIES,
          appearance.accessories.arm ?? 'none',
          (v) => updateAcc('arm', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, arm: id },
            }),
          },
          'arm'
        );
      case 'leg':
        return renderShinobiPartsList(
          'Leg Accessories',
          LEG_ACCESSORIES,
          appearance.accessories.leg ?? 'none',
          (v) => updateAcc('leg', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, leg: id },
            }),
          },
          'leg'
        );
      case 'shoeStyle':
        return renderShinobiPartsList(
          'Footwear',
          SHOE_STYLES,
          appearance.shoeStyle,
          (v) => update('shoeStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, shoeStyle: id }),
          },
          'shoeStyle'
        );
      case 'beltStyle':
        return renderShinobiPartsList(
          'Belts & Holsters',
          BELT_STYLES,
          appearance.beltStyle,
          (v) => update('beltStyle', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({ ...appearance, beltStyle: id }),
          },
          'beltStyle'
        );
      case 'wrist':
        return renderShinobiPartsList(
          'Watches & Duel Disk',
          WRIST_OPTIONS,
          appearance.accessories.wrist,
          (v) => updateAcc('wrist', v),
          {
            kind: 'overworld',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, wrist: id },
            }),
          },
          'wrist'
        );
      case 'eyewear':
        return renderShinobiPartsList(
          'Glasses & Eyewear',
          EYEWEAR_OPTIONS,
          appearance.accessories.eyewear,
          (v) => updateAcc('eyewear', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, eyewear: id },
            }),
          },
          'eyewear'
        );
      case 'headgear':
        return renderShinobiPartsList(
          'Hats & Headwear',
          HEADGEAR_OPTIONS,
          appearance.accessories.headgear,
          (v) => updateAcc('headgear', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, headgear: id },
            }),
          },
          'headgear'
        );
      case 'neck':
        return renderShinobiPartsList(
          'Neckwear & Scarves',
          NECK_OPTIONS,
          appearance.accessories.neck,
          (v) => updateAcc('neck', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, neck: id },
            }),
          },
          'neck'
        );
      case 'ear':
        return renderShinobiPartsList(
          'Ear & Hair Pins',
          EAR_OPTIONS,
          appearance.accessories.ear,
          (v) => updateAcc('ear', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, ear: id },
            }),
          },
          'ear'
        );
      case 'back':
        return renderShinobiPartsList(
          'Back Accessories',
          BACK_OPTIONS,
          appearance.accessories.back,
          (v) => updateAcc('back', v),
          {
            kind: 'overworld',
            direction: 'up',
            buildAppearance: (id) => ({
              ...appearance,
              accessories: { ...appearance.accessories, back: id },
            }),
          },
          'back'
        );
      case 'gender':
        return renderShinobiPartsList(
          'Silhouette',
          [
            { id: 'male', label: 'Male Frame', note: 'Standard Duel Academy male build' },
            { id: 'female', label: 'Female Frame', note: 'Sleek Duel Academy female build' },
          ],
          appearance.gender,
          (v) => update('gender', v),
          {
            kind: 'duel',
            buildAppearance: (id) => ({ ...appearance, gender: id }),
          }
        );
      case 'height':
        return renderShinobiPartsList('Height', HEIGHT_OPTIONS, appearance.height, (v) =>
          update('height', v)
        );
      case 'build':
        return renderShinobiPartsList('Build', BUILD_OPTIONS, appearance.build, (v) =>
          update('build', v)
        );
      case 'skinTone':
        return renderSwatchDrillDown('Skin Tone', appearance.skinTone, SKIN_TONES, (hex) =>
          update('skinTone', hex)
        );
      case 'faceShape':
        return renderShinobiPartsList(
          'Face Shape',
          FACE_SHAPES,
          appearance.faceShape,
          (v) => update('faceShape', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({ ...appearance, faceShape: id }),
          }
        );
      case 'eyeStyle':
        return renderShinobiPartsList(
          'Eye Style',
          EYE_STYLES,
          appearance.eyeStyle,
          (v) => update('eyeStyle', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({ ...appearance, eyeStyle: id }),
          }
        );
      case 'eyeColor':
        return renderSwatchDrillDown('Eye Color', appearance.eyeColor, EYE_COLORS, (hex) =>
          update('eyeColor', hex)
        );
      case 'eyebrowStyle':
        return renderShinobiPartsList(
          'Eyebrows',
          EYEBROW_STYLES,
          appearance.eyebrowStyle,
          (v) => update('eyebrowStyle', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({ ...appearance, eyebrowStyle: id }),
          }
        );
      case 'faceDetail':
        return renderShinobiPartsList(
          'Face Markings',
          FACE_DETAILS,
          appearance.faceDetail,
          (v) => update('faceDetail', v),
          {
            kind: 'portrait',
            buildAppearance: (id) => ({ ...appearance, faceDetail: id }),
          }
        );
      case 'defaultExpression':
        return renderShinobiPartsList(
          'Resting Expression',
          EXPRESSIONS,
          appearance.defaultExpression,
          (v) => {
            update('defaultExpression', v);
            setPreviewExpr(v);
          }
        );
    }
  };

  const renderColorRow = (
    label: string,
    value: string,
    swatches: SwatchOption[],
    onChange: (hex: string) => void
  ) => (
    <div className="bg-[#0d2252]/85 border border-[#4f8df2]/50 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-pixel text-[10px] text-[#fff0a8]">{label}</span>
        <label className="flex items-center gap-1.5 text-[10px] font-mono-num font-bold text-[#d4e7ff] cursor-pointer">
          <span>{value.toUpperCase()}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-5 h-5 border border-[#72b8ff] cursor-pointer p-0 bg-transparent"
            aria-label={`Custom hex color for ${label}`}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {swatches.map((sw) => {
          const active = value.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.id}
              onClick={() => onChange(sw.hex)}
              title={sw.label}
              aria-label={sw.label}
              className={`w-6 h-6 border-2 transition-transform ${
                active
                  ? 'border-[#fde047] ring-2 ring-white scale-110 z-10'
                  : 'border-[#081226] hover:scale-105'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          );
        })}
      </div>
    </div>
  );

  const turf = TURFS[turfIdx];
  const activeTabLabel = tabs.find((t) => t.id === tab)?.label ?? 'Equip';

  return (
    <div
      className="w-full h-full flex flex-col overflow-hidden text-white relative select-none"
      style={{
        background:
          'radial-gradient(circle at 72% 45%, #2b7be4 0%, #174aa3 45%, #0a1f52 100%)',
      }}
    >
      {/* Subtle Xenoverse-style horizon grid & ambient star dots */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148, 210, 255, 0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 210, 255, 0.25) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />

      {/* TOP XENOVERSE HEADER BAR */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-3 pb-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => {
              audio.cancel();
              onCancel();
            }}
            className="px-3 py-1.5 bg-[#0c1f4d]/90 hover:bg-[#193b85] border-2 border-[#75b7ff]/80 font-pixel text-[10px] text-[#e6f2ff] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isEditingExisting ? 'CAMPUS' : 'TITLE'}</span>
          </button>

          <div className="min-w-0">
            <div className="font-pixel text-base sm:text-xl tracking-wide bg-gradient-to-b from-[#fff5b8] via-[#f5cb3f] to-[#c78b14] bg-clip-text text-transparent drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]">
              Customize
            </div>
            <div className="text-[11px] font-bold text-[#cfe6ff] -mt-0.5 flex items-center gap-2">
              <span>{activeSlotEntry ? `Change Parts · ${activeSlotEntry.label}` : activeTabLabel}</span>
              <span className="text-[#88b7f5] hidden sm:inline">
                · {unlockedCount}/{COSMETIC_UNLOCKS.length} Rare Unlocks
              </span>
            </div>
          </div>
        </div>

        {/* Name Input + Confirm CTA */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-[#0a1a42]/90 border-2 border-[#60a5fa]/70 px-2.5 py-1">
            <span className="font-pixel text-[9px] text-[#9bc5ef] whitespace-nowrap">NAME</span>
            <input
              id="duelist-name"
              type="text"
              maxLength={14}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Duelist Name"
              className="w-24 sm:w-32 bg-transparent text-[#fff0a8] font-pixel text-xs outline-none"
            />
          </div>

          <button
            onClick={handleSubmit}
            className="gba-btn gba-btn-gold flex items-center gap-1.5 px-4 py-1.5 font-pixel text-[10px] sm:text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>{isEditingExisting ? 'SAVE LOOK' : 'ENROLL'}</span>
          </button>
        </div>
      </header>

      {/* MAIN XENOVERSE 2 DUAL-PANE WORKSPACE */}
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 px-3 sm:px-6 pb-3 gap-4 overflow-hidden">
        {/* LEFT PANE: XENOVERSE COBALT CUSTOMIZE FRAME + SHINOBI STRIKER SCROLL LIST */}
        <section className="lg:col-span-5 flex flex-col min-h-0 rounded-md border-2 border-[#75b9ff]/85 bg-[#0a2159]/90 shadow-[0_8px_32px_rgba(4,12,38,0.72),inset_0_0_0_1px_rgba(180,225,255,0.28)] overflow-hidden">
          {/* Xenoverse [LB] ... Tabs ... [RB] Bar */}
          <div className="bg-[#0e2a6d]/95 border-b-2 border-[#5fa3ff]/70 px-2 pt-2 pb-1.5 flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                const i = tabs.findIndex((t) => t.id === tab);
                switchTab(tabs[(i - 1 + tabs.length) % tabs.length].id);
              }}
              className="px-2 py-1 bg-[#141c2f] border border-[#6ea8ff]/60 text-[#e2efff] font-pixel text-[9px] rounded-sm hover:bg-[#233a6b] shrink-0"
              title="Previous Tab (Q / LB)"
            >
              LB
            </button>
            <div className="flex-1 flex items-center gap-1 overflow-x-auto">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => switchTab(t.id)}
                    className={`px-2.5 py-1 text-[10px] font-pixel whitespace-nowrap shrink-0 rounded-t-md border transition-colors ${
                      active
                        ? 'bg-gradient-to-b from-[#ffffff] to-[#d9e5f7] text-[#0c1d45] border-[#b8d4ff] font-bold shadow-sm'
                        : 'bg-[#102b6e]/70 text-[#b8d5ff] border-[#3c73c7]/50 hover:bg-[#1a4199]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => {
                const i = tabs.findIndex((t) => t.id === tab);
                switchTab(tabs[(i + 1) % tabs.length].id);
              }}
              className="px-2 py-1 bg-[#141c2f] border border-[#6ea8ff]/60 text-[#e2efff] font-pixel text-[9px] rounded-sm hover:bg-[#233a6b] shrink-0"
              title="Next Tab (E / RB)"
            >
              RB
            </button>
          </div>

          {/* PANEL BODY */}
          {(tab === 'equip' || tab === 'body') && activeSlot === null && (
            /* XENOVERSE 2 STRUCTURED EQUIP SLOT LIST */
            <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll py-1.5 px-2">
              {visibleSlots.map((slot, idx) => {
                const selected = focusedSlotIdx === idx;
                const slotApp: CharacterAppearance =
                  slot.id === 'backHair'
                    ? { ...appearance }
                    : appearance;
                return (
                  <button
                    key={slot.id}
                    onMouseEnter={() => setFocusedSlotIdx(idx)}
                    onClick={() => {
                      audio.confirm();
                      setFocusedSlotIdx(idx);
                      setActiveSlot(slot.id);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left border-b transition-colors ${
                      selected
                        ? 'bg-gradient-to-r from-[#f8e678] via-[#edd04c] to-[#dfb42d] border-[#fff6b3] text-[#0f1c38] font-bold rounded-[2px]'
                        : 'border-[#4a85d8]/35 text-[#e8f2ff] hover:bg-[#173d8e]/65'
                    }`}
                  >
                    <span className="text-xs sm:text-[13px] font-bold tracking-wide truncate w-[42%]">
                      {slot.label}
                    </span>
                    <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                      {slot.swatchHex ? (
                        <span
                          className="w-5 h-5 border border-[#0b1326] shrink-0"
                          style={{ backgroundColor: slot.swatchHex }}
                        />
                      ) : slot.previewKind ? (
                        <div
                          className={`w-6 h-6 shrink-0 border flex items-center justify-center overflow-hidden ${
                            selected
                              ? 'bg-[#0b1830] border-[#101c38]'
                              : 'bg-[#0e2046] border-[#5f9bff]/60'
                          }`}
                        >
                          {slot.previewKind === 'portrait' ? (
                            <PortraitCanvas
                              appearance={slotApp}
                              expression={previewExpr}
                              size={24}
                            />
                          ) : slot.previewKind === 'duel' ? (
                            <DuelSpriteCanvas
                              appearance={slotApp}
                              pose="idle"
                              scale={0.38}
                            />
                          ) : (
                            <OverworldSpriteCanvas
                              appearance={slotApp}
                              direction={slot.previewDir ?? 'down'}
                              frame={0}
                              scale={0.7}
                            />
                          )}
                        </div>
                      ) : null}
                      <span
                        className={`text-xs truncate ${
                          selected ? 'text-[#111c36]' : 'text-[#dbeafe]'
                        }`}
                      >
                        {slot.equippedText}
                      </span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[#111c36]' : 'text-[#75b9ff]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {(tab === 'equip' || tab === 'body') && activeSlot !== null && renderActiveSlotSelector()}

          {tab === 'colors' && (
            <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll p-3 space-y-3">
              {/* Xenoverse 2 Per-Piece Multi-Channel Color & Material Studio */}
              <div className="bg-[#0b1e49]/95 border-2 border-[#60a5fa]/70 p-2.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-[#fff0a8]">
                    PIECE COLOR &amp; MATERIAL STUDIO
                  </span>
                  <button
                    onClick={() => clearPieceCustom(selectedColorSlot)}
                    className="px-2 py-0.5 bg-[#172b52] hover:bg-[#23437e] border border-[#6ea8ff]/60 font-pixel text-[8px] text-[#cfe4ff] whitespace-nowrap"
                  >
                    RESET PIECE
                  </button>
                </div>

                {/* Slot selector pills */}
                <div className="flex flex-wrap gap-1">
                  {PIECE_COLOR_SLOTS.map((slot) => {
                    const active = selectedColorSlot === slot.id;
                    const hasCustom =
                      Boolean(appearance.pieceColors?.[slot.id]) ||
                      Boolean(appearance.pieceMaterials?.[slot.id]);
                    return (
                      <button
                        key={slot.id}
                        onClick={() => {
                          audio.cursor();
                          setSelectedColorSlot(slot.id);
                        }}
                        className={`px-2 py-0.5 text-[10px] font-bold border whitespace-nowrap ${
                          active
                            ? 'bg-[#fde047] text-[#111827] border-[#fff7ad]'
                            : hasCustom
                              ? 'bg-[#1a3c7c] text-[#fff0a8] border-[#60a5fa]'
                              : 'bg-[#08132e] text-[#cfe4ff] border-[#3c73c7]/60 hover:border-[#60a5fa]'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>

                {/* 3 Color Channels: Primary / Secondary / Accent */}
                {(() => {
                  const slotColors = appearance.pieceColors?.[selectedColorSlot] ?? {};
                  const fallbacks: Record<PieceChannelSlot, [string, string, string]> = {
                    top: [appearance.topColor, appearance.topTrimColor, '#facc15'],
                    jacket: [appearance.jacketColor, appearance.topTrimColor, '#facc15'],
                    undershirt: [
                      appearance.undershirtColor ?? appearance.shirtColor,
                      appearance.topTrimColor,
                      '#e2e8f0',
                    ],
                    bottom: [appearance.bottomColor, appearance.topTrimColor, '#94a3b8'],
                    shoes: [appearance.shoeColor, '#f1f5f9', appearance.topTrimColor],
                    gloves: [appearance.gloveColor, appearance.topTrimColor, '#facc15'],
                    arm: [appearance.topTrimColor, appearance.topColor, '#facc15'],
                    leg: [appearance.beltColor, appearance.bottomColor, appearance.diskAccentColor],
                    belt: [appearance.beltColor, '#facc15', '#cbd5e1'],
                    headgear: [appearance.topColor, appearance.topTrimColor, '#facc15'],
                    eyewear: ['#1e293b', appearance.diskAccentColor, '#e2e8f0'],
                    neck: [appearance.topTrimColor, appearance.topColor, '#facc15'],
                    back: [appearance.jacketColor, appearance.topTrimColor, '#facc15'],
                    wrist: [appearance.diskAccentColor, '#1e293b', '#facc15'],
                  };
                  const [fb1, fb2, fb3] = fallbacks[selectedColorSlot];
                  const channels: Array<{
                    key: keyof PieceColorPalette;
                    label: string;
                    val: string;
                  }> = [
                    { key: 'primary', label: 'Primary', val: slotColors.primary ?? fb1 },
                    { key: 'secondary', label: 'Secondary', val: slotColors.secondary ?? fb2 },
                    { key: 'accent', label: 'Accent', val: slotColors.accent ?? fb3 },
                  ];
                  const activeMat = appearance.pieceMaterials?.[selectedColorSlot] ?? 'matte';

                  return (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-2">
                        {channels.map((ch) => (
                          <label
                            key={ch.key}
                            className="bg-[#08132e] border border-[#4f8df2]/60 p-1.5 flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="font-pixel text-[8px] text-[#9bc5ef]">
                                {ch.label.toUpperCase()}
                              </div>
                              <div className="font-mono-num text-[9px] text-[#fff0a8] truncate">
                                {ch.val.toUpperCase()}
                              </div>
                            </div>
                            <input
                              type="color"
                              value={ch.val}
                              onChange={(e) =>
                                setPieceChannel(selectedColorSlot, ch.key, e.target.value)
                              }
                              className="w-6 h-6 border border-[#72b8ff] bg-transparent cursor-pointer shrink-0 p-0"
                            />
                          </label>
                        ))}
                      </div>

                      {/* Quick Swatches for Primary Channel */}
                      <div className="space-y-1">
                        <div className="text-[9px] font-bold text-[#9bc5ef]">
                          Quick Primary Dye ({PIECE_COLOR_SLOTS.find((s) => s.id === selectedColorSlot)?.label})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {CLOTHING_SWATCHES.map((sw) => {
                            const active = channels[0].val.toLowerCase() === sw.hex.toLowerCase();
                            return (
                              <button
                                key={sw.id}
                                title={sw.label}
                                onClick={() =>
                                  setPieceChannel(selectedColorSlot, 'primary', sw.hex)
                                }
                                className={`w-5 h-5 border ${
                                  active
                                    ? 'border-[#fde047] ring-1 ring-white scale-110'
                                    : 'border-[#081226]'
                                }`}
                                style={{ backgroundColor: sw.hex }}
                              />
                            );
                          })}
                          {(appearance.customSwatches ?? []).map((hex) => (
                            <button
                              key={`custom_${hex}`}
                              title={`Custom ${hex}`}
                              onClick={() =>
                                setPieceChannel(selectedColorSlot, 'primary', hex)
                              }
                              className="w-5 h-5 border border-[#7dd3fc]"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Material Finish Selector */}
                      <div className="space-y-1 pt-1 border-t border-[#4f8df2]/35">
                        <div className="font-pixel text-[8px] text-[#fff0a8]">
                          FABRIC / SURFACE MATERIAL ({MATERIAL_FINISHES.find((m) => m.id === activeMat)?.label.toUpperCase()})
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                          {MATERIAL_FINISHES.map((m) => {
                            const active = activeMat === m.id;
                            return (
                              <button
                                key={m.id}
                                title={m.note}
                                onClick={() => setPieceMaterial(selectedColorSlot, m.id)}
                                className={`flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold border text-left ${
                                  active
                                    ? 'bg-[#fde047] text-[#111827] border-[#fff7ad]'
                                    : 'bg-[#08132e] text-[#dbeafe] border-[#3c73c7]/60 hover:border-[#60a5fa]'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 border border-black/50 shrink-0"
                                  style={{ backgroundColor: m.sampleBg }}
                                />
                                <span className="truncate">{m.label.split(' ').pop()}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Saved Color Palettes */}
              <div className="bg-[#0d2252]/85 border border-[#4f8df2]/50 p-2.5 space-y-2.5">
                <div className="font-pixel text-[10px] text-[#fff0a8]">SAVED COLOR PALETTES</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={18}
                    value={paletteName}
                    onChange={(e) => setPaletteName(e.target.value)}
                    placeholder="Name current palette..."
                    className="flex-1 px-2.5 py-1 bg-[#08132e] border border-[#60a5fa]/70 text-xs text-white outline-none"
                  />
                  <button
                    onClick={() => {
                      const updated = saveColorPalette(paletteName, appearance);
                      setPalettes(updated);
                      setPaletteName('');
                      audio.saveChime();
                      flashNote('Color palette saved!');
                    }}
                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] whitespace-nowrap"
                  >
                    SAVE
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {[...palettes, ...BUILTIN_COLOR_PALETTES].map((pal) => {
                    const isCustom = !pal.id.startsWith('builtin_');
                    return (
                      <div
                        key={pal.id}
                        className="flex items-center justify-between gap-1.5 p-1.5 bg-[#f4f1e6] text-[#142342] border border-[#1b2b4a] rounded-[2px]"
                      >
                        <button
                          onClick={() => {
                            audio.confirm();
                            setAppearance((prev) => applyColorPalette(prev, pal));
                            flashNote(`Applied "${pal.name}" palette!`);
                          }}
                          className="flex items-center gap-2 text-left flex-1 min-w-0"
                        >
                          <div className="flex shrink-0 border border-[#142342]">
                            {[pal.topColor, pal.topTrimColor, pal.bottomColor, pal.hairColor].map(
                              (c, i) => (
                                <span
                                  key={i}
                                  className="w-2.5 h-4"
                                  style={{ backgroundColor: c }}
                                />
                              )
                            )}
                          </div>
                          <span className="text-[11px] font-bold truncate">{pal.name}</span>
                        </button>
                        {isCustom && (
                          <button
                            onClick={() => {
                              audio.cancel();
                              setPalettes(deleteColorPalette(pal.id));
                            }}
                            className="p-1 text-[#b91c1c] hover:bg-red-100"
                            aria-label="Delete palette"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {renderColorRow('PRIMARY HAIR COLOR', appearance.hairColor, HAIR_COLORS, (h) =>
                update('hairColor', h)
              )}
              {renderColorRow(
                'HIGHLIGHT HAIR COLOR',
                appearance.hairHighlightColor,
                HAIR_COLORS,
                (h) => update('hairHighlightColor', h)
              )}
              {renderColorRow('EYE COLOR', appearance.eyeColor, EYE_COLORS, (h) =>
                update('eyeColor', h)
              )}
              {renderColorRow('SHIRT / TOP', appearance.topColor, CLOTHING_SWATCHES, (h) =>
                update('topColor', h)
              )}
              {renderColorRow('OUTER JACKET', appearance.jacketColor, CLOTHING_SWATCHES, (h) =>
                update('jacketColor', h)
              )}
              {renderColorRow('LAPEL / TRIM', appearance.topTrimColor, CLOTHING_SWATCHES, (h) =>
                update('topTrimColor', h)
              )}
              {renderColorRow(
                'UNDERSHIRT',
                appearance.undershirtColor ?? appearance.shirtColor,
                CLOTHING_SWATCHES,
                (h) => update('undershirtColor', h)
              )}
              {renderColorRow('BOTTOMS', appearance.bottomColor, CLOTHING_SWATCHES, (h) =>
                update('bottomColor', h)
              )}
              {renderColorRow('SHOES / BOOTS', appearance.shoeColor, CLOTHING_SWATCHES, (h) =>
                update('shoeColor', h)
              )}
              {renderColorRow(
                'DUEL DISK ACCENT',
                appearance.diskAccentColor,
                CLOTHING_SWATCHES,
                (h) => update('diskAccentColor', h)
              )}
              {renderColorRow('GLOVES', appearance.gloveColor, CLOTHING_SWATCHES, (h) =>
                update('gloveColor', h)
              )}
              {renderColorRow('BELT', appearance.beltColor, CLOTHING_SWATCHES, (h) =>
                update('beltColor', h)
              )}
            </div>
          )}

          {tab === 'uniforms' && (
            <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll p-3 space-y-3">
              {/* Category Filter Strip: Academy / Casual / Duelist / Full */}
              <div className="flex flex-wrap gap-1 pb-1 border-b border-[#4f8df2]/40">
                {(['All', 'Academy', 'Casual', 'Duelist', 'Full'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      audio.cursor();
                      setUniformCategory(cat);
                    }}
                    className={`px-2.5 py-1 font-pixel text-[8px] border whitespace-nowrap ${
                      uniformCategory === cat
                        ? 'bg-[#fde047] text-[#111827] border-[#fff7ad]'
                        : 'bg-[#08132e] text-[#cfe4ff] border-[#3c73c7]/70 hover:border-[#60a5fa]'
                    }`}
                  >
                    {cat === 'All' ? `All (${UNIFORM_PRESETS.length})` : cat}
                  </button>
                ))}
              </div>

              {(['Slifer Red', 'Ra Yellow', 'Obelisk Blue', 'Special'] as const).map((group) => {
                const items = UNIFORM_PRESETS.filter(
                  (u) =>
                    u.dorm === group &&
                    (uniformCategory === 'All' || getPresetCategory(u) === uniformCategory)
                );
                if (items.length === 0) return null;
                return (
                  <div key={group} className="space-y-1.5">
                    <div className="font-pixel text-[10px] text-[#fff0a8] px-1">
                      {group.toUpperCase()} ({items.length})
                    </div>
                    {items.map((u) => {
                      const unlocked = isClothingAvailable(
                        'set',
                        u,
                        activeSaveForUnlocks,
                        canonicalCosmetics
                      );
                      const uDef = u.unlockId
                        ? COSMETIC_UNLOCKS.find((x) => x.id === u.unlockId)
                        : undefined;
                      const lockHint = uDef?.requirementText ?? (u.shopCost ? `Boutique Shop · ${u.shopCost} DP` : 'Locked');
                      const sw = u.patch.jacketColor || u.patch.topColor || '#26568f';
                      const tr = u.patch.topTrimColor ?? '#e8b931';
                      const active = appearance.topStyle === u.patch.topStyle && appearance.topColor === u.patch.topColor;
                      return (
                        <button
                          key={u.id}
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            audio.confirm();
                            setAppearance((prev) =>
                              normalizeAppearance({
                                ...prev,
                                ...u.patch,
                                undershirtColor:
                                  u.patch.undershirtColor ?? u.patch.shirtColor ?? prev.undershirtColor,
                              })
                            );
                            flashNote(`Applied ${u.label}!`);
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-left rounded-[3px] border-2 ${
                            !unlocked
                              ? 'bg-[#2a3040]/90 border-[#1b2232] text-[#8d96ab] cursor-not-allowed'
                              : active
                                ? 'bg-gradient-to-b from-[#fde047] to-[#eab308] border-[#fff7ad] text-[#111827]'
                                : 'bg-[#f4f1e6] border-[#1b263d] text-[#142342] hover:border-[#60a5fa]'
                          }`}
                        >
                          <div
                            className="w-8 h-8 shrink-0 border-2 border-[#142342] flex items-end justify-end p-0.5"
                            style={{ backgroundColor: sw }}
                          >
                            <span
                              className="w-3 h-3 border border-[#142342]"
                              style={{ backgroundColor: tr }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold truncate">{u.label}</span>
                              {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                            </div>
                            <div className="text-[10px] opacity-80 truncate">
                              {unlocked
                                ? `${u.note} · ${getPresetCategory(u)} · ${getOptionRarity(u)}`
                                : lockHint}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'starter' && !isEditingExisting && (
            <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll p-3 space-y-2.5">
              {/* Two Clear Starting Options: A. Choose a Starter Deck vs B. Create Your Own Deck */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audio.cursor();
                    setDeckMode('starter');
                  }}
                  className={`p-2 text-left border-2 transition-colors ${
                    deckMode === 'starter'
                      ? 'bg-gradient-to-b from-[#fde047] to-[#eab308] border-[#fff7ad] text-[#111827]'
                      : 'bg-[#0d2252]/90 border-[#5fa3ff]/60 text-[#dbeafe] hover:border-[#93c5fd]'
                  }`}
                >
                  <div className="font-pixel text-[9px] font-bold">
                    A. CHOOSE A STARTER DECK
                  </div>
                  <div className={`text-[10px] mt-0.5 ${deckMode === 'starter' ? 'text-[#1e293b]' : 'text-[#9bc5ef]'}`}>
                    5 Iconic Presets · Ready for Duel 1
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.cursor();
                    setDeckMode('custom');
                  }}
                  className={`p-2 text-left border-2 transition-colors ${
                    deckMode === 'custom'
                      ? 'bg-gradient-to-b from-[#fde047] to-[#eab308] border-[#fff7ad] text-[#111827]'
                      : 'bg-[#0d2252]/90 border-[#5fa3ff]/60 text-[#dbeafe] hover:border-[#93c5fd]'
                  }`}
                >
                  <div className="font-pixel text-[9px] font-bold">
                    B. CREATE YOUR OWN DECK
                  </div>
                  <div className={`text-[10px] mt-0.5 ${deckMode === 'custom' ? 'text-[#1e293b]' : 'text-[#9bc5ef]'}`}>
                    Custom Builder · {CARD_DB_STATS.totalAll} DM+GX Cards
                  </div>
                </button>
              </div>

              {deckMode === 'starter' ? (
                <>
                  <div className="bg-[#0d2252]/90 border border-[#5fa3ff]/60 p-2.5 space-y-1">
                    <div className="font-pixel text-[10px] text-[#fff0a8]">
                      SELECT STARTER DECK (5 ARCHETYPES)
                    </div>
                    <p className="text-[11px] text-[#dbeafe] leading-snug">
                      Pick your opening Duel Academy deck. Every starter deck can still be cloned, edited, or rebuilt from scratch in the Deck Builder as you win &amp; buy new cards!
                    </p>
                  </div>

                  <div className="space-y-2">
                    {CHARACTER_STARTER_DECKS.map((deck) => {
                      const active = selectedStarterDeckId === deck.id;
                      const ace = getCard(deck.acePasscode);
                      const previewCodes = Array.from(new Set([...deck.extraDeck.slice(0, 1), ...deck.mainDeck])).slice(0, 4);
                      return (
                        <button
                          key={deck.id}
                          onClick={() => {
                            audio.confirm();
                            setSelectedStarterDeckId(deck.id);
                            flashNote(`Selected ${deck.starterTitle ?? deck.name}!`);
                          }}
                          className={`w-full flex items-start gap-2.5 p-2.5 text-left rounded-[3px] border-2 transition-colors ${
                            active
                              ? 'bg-gradient-to-b from-[#fde047] via-[#f5ca22] to-[#eab308] border-[#fff7ad] text-[#111827] shadow-[0_2px_0_rgba(0,0,0,0.45)]'
                              : 'bg-[#f4f1e6] border-[#1b263d] text-[#142342] hover:border-[#60a5fa]'
                          }`}
                        >
                          <div className="shrink-0">
                            <PixelCard card={ace} size="xs" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-pixel text-[10px] font-bold truncate">
                                {deck.starterTitle ?? deck.name}
                              </span>
                              <span
                                className={`font-mono-num text-[9px] font-bold px-1.5 py-0.5 border shrink-0 ${
                                  active
                                    ? 'bg-[#111827] text-[#fde047] border-[#111827]'
                                    : 'bg-[#0e2a6d] text-[#e2efff] border-[#142342]'
                                }`}
                              >
                                {deck.mainDeck.length}M{deck.extraDeck.length > 0 ? `+${deck.extraDeck.length}E` : ''}
                              </span>
                            </div>
                            <div className={`text-[10px] font-bold ${active ? 'text-[#1e293b]' : 'text-[#334155]'}`}>
                              {deck.name} · Ace: {ace.name}
                            </div>
                            <p className={`text-[10px] leading-snug ${active ? 'text-[#1f2937]' : 'text-[#475569]'}`}>
                              {deck.description}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {previewCodes.map((code) => (
                                <span
                                  key={code}
                                  className={`text-[9px] font-bold px-1.5 py-0.5 border ${
                                    active
                                      ? 'bg-white/70 border-[#92400e] text-[#111827]'
                                      : 'bg-[#e2e8f0] border-[#94a3b8] text-[#1e293b]'
                                  }`}
                                >
                                  {getCard(code).name}
                                </span>
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="bg-[#0d2252]/90 border border-[#5fa3ff]/60 p-2.5 space-y-1.5">
                    <div className="font-pixel text-[10px] text-[#fff0a8]">
                      CREATE YOUR OWN STARTING DECK
                    </div>
                    <p className="text-[11px] text-[#dbeafe] leading-snug">
                      Browse {CARD_DB_STATS.totalAll} DM + GX cards across all rarities and card types ({creationPoolStats.startingAvailable} starting-eligible in {customDeckFormat} format). Only designated Special Unlocks (Exodia, Egyptian Gods, Sacred Beasts, Story/Mythic &amp; Anime cards) require in-game unlocks; your finalized deck&apos;s copies are granted on enrollment.
                    </p>
                  </div>

                  {/* Active Draft Deck Summary Card */}
                  <div className="bg-[#f4f1e6] text-[#142342] border-2 border-[#1b263d] p-3 space-y-2.5 rounded-[3px]">
                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0">
                        <PixelCard
                          card={getCard(resolveCustomDeckAcePasscode(customDraftDeck))}
                          size="xs"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-[10px] font-bold truncate">
                            {customDraftDeck.name || 'My Academy Deck'}
                          </span>
                          <span
                            className={`font-pixel text-[8px] px-1.5 py-0.5 border shrink-0 ${
                              customDeckValidation.valid
                                ? 'bg-[#064e3b] text-[#d1fae5] border-[#064e3b]'
                                : 'bg-[#991b1b] text-[#fee2e2] border-[#7f1d1d]'
                            }`}
                          >
                            {customDeckValidation.valid ? 'LEGAL' : 'INCOMPLETE'}
                          </span>
                        </div>
                        <div className="font-mono-num text-[10px] font-bold text-[#334155]">
                          Main: {customDraftDeck.mainDeck.length}/{customDeckFormat === 'competitive' ? '40–60' : '20–60'} · Extra: {customDraftDeck.extraDeck.length}/15 · Side: {(customDraftDeck.sideDeck ?? []).length}/15
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#475569]">
                          <span>
                            Granted on Enroll: <strong className="font-mono-num">{customDeckValidation.grantedUniqueCount}</strong> unique ({customDeckValidation.grantedTotalCopies} copies)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              audio.cursor();
                              setCustomDeckFormat((prev) => (prev === 'casual' ? 'competitive' : 'casual'));
                            }}
                            className={`px-1.5 py-0.5 font-pixel text-[7.5px] border ${
                              customDeckFormat === 'competitive'
                                ? 'bg-[#7c2d12] text-[#fef08a] border-[#142342]'
                                : 'bg-[#e2e8f0] text-[#142342] border-[#64748b]'
                            }`}
                          >
                            FORMAT: {customDeckFormat === 'competitive' ? 'RETRO BANLIST' : 'CASUAL'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {!customDeckValidation.valid && customDeckValidation.errors.length > 0 && (
                      <div className="bg-[#fee2e2] border border-[#b91c1c] px-2 py-1.5 text-[10px] text-[#7f1d1d] font-semibold space-y-0.5">
                        {customDeckValidation.errors.slice(0, 2).map((err, i) => (
                          <div key={i}>! {err}</div>
                        ))}
                      </div>
                    )}

                    {customDeckValidation.warnings[0] && (
                      <div className="bg-[#fef3c7] border border-[#d97706] px-2 py-1 text-[10px] text-[#92400e] font-semibold">
                        {customDeckValidation.warnings[0]}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          audio.confirm();
                          setShowCustomDeckBuilder(true);
                        }}
                        className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px] flex-1 whitespace-nowrap"
                      >
                        {customDraftDeck.mainDeck.length > 0
                          ? 'OPEN CUSTOM DECK BUILDER'
                          : 'BUILD CUSTOM DECK'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audio.confirm();
                          const seeded = cloneStarterAsCreationDraft(selectedStarterDeckId);
                          setCustomDraftDeck(seeded);
                          setShowCustomDeckBuilder(true);
                        }}
                        className="gba-btn gba-btn-cream px-2.5 py-1.5 font-pixel text-[8px] whitespace-nowrap"
                        title="Seed custom draft from your selected Starter Deck and customize it"
                      >
                        ADAPT STARTER
                      </button>
                      {customDraftDeck.mainDeck.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            audio.cancel();
                            setCustomDraftDeck(createBlankCreationDraftDeck());
                            flashNote('Reset custom deck draft.');
                          }}
                          className="gba-btn gba-btn-red px-2 py-1.5 font-pixel text-[8px]"
                          title="Reset custom deck draft"
                        >
                          CLEAR
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'locker' && (
            <div className="flex-1 min-h-0 overflow-y-auto shinobi-scroll p-3 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-pixel text-[9px] text-[#fff0a8]">
                      UNIFIED DUELIST OUTFIT LOCKER
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      const updated = saveCharacterPreset(name.trim() || 'Duelist', appearance, 'shared');
                      setLocker(updated);
                      audio.saveChime();
                      flashNote(`Saved "${name.trim() || 'Duelist'}" to Wardrobe Locker!`);
                    }}
                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px]"
                  >
                    + SAVE OUTFIT
                  </button>
                </div>

                {locker.length === 0 ? (
                  <div className="bg-[#0d2252]/80 border border-[#4f8df2]/50 p-4 text-center text-xs text-[#c7ddff]">
                    No saved outfits yet. Click <strong>+ SAVE OUTFIT</strong> to store looks shared across Story, Online, and Endless!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {locker.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#f4f1e6] text-[#142342] border-2 border-[#1b263d] p-2 flex items-center gap-2.5 rounded-[3px]"
                      >
                        <div className="w-10 h-10 shrink-0 border-2 border-[#142342] bg-[#0e1e38] overflow-hidden">
                          <PortraitCanvas appearance={item.appearance} size={40} />
                        </div>
                        <div className="flex-1 min-w-0">
                          {renamingId === item.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                maxLength={14}
                                value={renameText}
                                onChange={(e) => setRenameText(e.target.value)}
                                className="px-1.5 py-0.5 bg-white border border-[#142342] text-xs font-bold w-28"
                              />
                              <button
                                onClick={() => {
                                  setLocker(renameCharacterPreset(item.id, renameText));
                                  setRenamingId(null);
                                  audio.confirm();
                                }}
                                className="gba-btn gba-btn-steel px-2 py-0.5 text-[9px] font-pixel"
                              >
                                OK
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="font-pixel text-[10px] truncate">{item.name}</div>
                              <div className="text-[10px] text-[#51607c]">
                                {new Date(item.createdAt).toLocaleDateString()}
                              </div>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => {
                              audio.confirm();
                              setName(item.name);
                              setAppearance(normalizeAppearance(item.appearance));
                              flashNote(`Loaded "${item.name}"!`);
                            }}
                            className="gba-btn gba-btn-steel px-2 py-1 font-pixel text-[9px]"
                          >
                            LOAD
                          </button>
                          <button
                            onClick={() => {
                              setRenamingId(item.id);
                              setRenameText(item.name);
                            }}
                            className="gba-btn gba-btn-cream p-1"
                            aria-label="Rename preset"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => {
                              audio.cancel();
                              setLocker(deleteCharacterPreset(item.id));
                            }}
                            className="gba-btn gba-btn-cream p-1 text-[#b91c1c]"
                            aria-label="Delete preset"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="font-pixel text-[10px] text-[#fff0a8] mb-1.5">
                  ACADEMY STARTER TEMPLATES
                </div>
                <div className="space-y-1.5">
                  {STARTER_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => {
                        audio.confirm();
                        if (!isEditingExisting) setName(p.name);
                        setAppearance(normalizeAppearance(p.appearance));
                        flashNote(`Loaded preset: ${p.label}`);
                      }}
                      className="w-full flex items-center gap-2.5 p-2 text-left bg-[#f4f1e6] text-[#142342] border-2 border-[#1b263d] hover:border-[#60a5fa] rounded-[3px]"
                    >
                      <div className="w-10 h-10 shrink-0 border-2 border-[#142342] bg-[#0e1e38] overflow-hidden">
                        <PortraitCanvas appearance={p.appearance} size={40} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">{p.label}</div>
                        <div className="text-[10px] text-[#51607c]">Template · {p.name}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANE: BIG ATMOSPHERIC SHOWCASE STAGE */}
        <section className="lg:col-span-7 flex flex-col justify-between min-h-0 gap-2.5">
          {/* Quick Showcase Tools Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-[#0a1a42]/85 border border-[#60a5fa]/60 p-1 rounded-sm">
              {(
                [
                  ['all', 'All 3'],
                  ['battle', 'Battle'],
                  ['overworld', 'Overworld'],
                  ['portrait', 'Portrait'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => {
                    audio.cursor();
                    setViewMode(m);
                  }}
                  className={`px-2 py-1 font-pixel text-[9px] rounded-[2px] ${
                    viewMode === m
                      ? 'bg-[#facc15] text-[#111827] font-bold'
                      : 'text-[#cde2ff] hover:bg-[#1a3e8a]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => {
                  audio.cursor();
                  setShowCompare((v) => !v);
                }}
                className={`px-2.5 py-1 border font-pixel text-[9px] flex items-center gap-1 ${
                  showCompare
                    ? 'bg-[#facc15] text-[#111827] border-[#fff7ad]'
                    : 'bg-[#0b2054]/85 text-[#e2efff] border-[#60a5fa]/70 hover:bg-[#163a8c]'
                }`}
              >
                <Eye className="w-3 h-3" /> COMPARE
              </button>
              <button
                onClick={randomize}
                className="px-2.5 py-1 bg-[#0b2054]/85 hover:bg-[#163a8c] border border-[#60a5fa]/70 text-[#e2efff] font-pixel text-[9px] flex items-center gap-1"
              >
                <Shuffle className="w-3 h-3 text-[#fde047]" /> RANDOM
              </button>
              <button
                onClick={resetDefault}
                className="px-2.5 py-1 bg-[#0b2054]/85 hover:bg-[#163a8c] border border-[#60a5fa]/70 text-[#e2efff] font-pixel text-[9px] flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3 text-[#fca5a5]" /> RESET
              </button>
              <button
                onClick={() => {
                  audio.reward();
                  setShowDuelPreview(true);
                }}
                className="px-2.5 py-1 bg-[#143787] hover:bg-[#1e4ab0] border border-[#facc15]/80 text-[#fff0a8] font-pixel text-[9px] flex items-center gap-1"
              >
                <Swords className="w-3 h-3" /> DUEL INTRO
              </button>
              <button
                onClick={() => {
                  const updated = saveCharacterPreset(name.trim() || 'Duelist', appearance);
                  setLocker(updated);
                  audio.saveChime();
                  flashNote(`Saved "${name.trim() || 'Duelist'}" to Locker!`);
                }}
                className="px-2.5 py-1 bg-[#0b2054]/85 hover:bg-[#163a8c] border border-[#60a5fa]/70 text-[#e2efff] font-pixel text-[9px] flex items-center gap-1"
              >
                <Save className="w-3 h-3 text-[#93c5fd]" /> LOCKER
              </button>
            </div>
          </div>

          {statusNote && (
            <div className="px-3 py-1 bg-[#dcfce7] border-2 border-[#15803d] text-[#14532d] text-xs font-bold text-center shadow">
              {statusNote}
            </div>
          )}

          {showCompare && (
            <div className="bg-[#08173c]/92 border-2 border-[#75b9ff]/75 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[9px] text-[#fff0a8]">
                  BEFORE / AFTER COMPARISON
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setCompareLook({
                        ...appearance,
                        accessories: { ...appearance.accessories },
                      });
                      flashNote('Updated comparison snapshot!');
                    }}
                    className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px]"
                  >
                    SNAP CURRENT
                  </button>
                  <button
                    onClick={() => {
                      audio.confirm();
                      const prev = { ...appearance, accessories: { ...appearance.accessories } };
                      setAppearance({ ...compareLook, accessories: { ...compareLook.accessories } });
                      setCompareLook(prev);
                      flashNote('Swapped comparison looks!');
                    }}
                    className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px]"
                  >
                    SWAP
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#0d1e42] border border-[#4e86dc] p-2 flex flex-col items-center">
                  <span className="font-pixel text-[8px] text-[#9bc5ef] mb-1">SNAPSHOT</span>
                  <div className="flex items-end gap-2">
                    <PortraitCanvas appearance={compareLook} expression={previewExpr} size={48} />
                    <OverworldSpriteCanvas
                      appearance={compareLook}
                      direction={DIRS[dirIdx]}
                      frame={0}
                      scale={1}
                    />
                  </div>
                </div>
                <div className="bg-[#0d1e42] border border-[#facc15] p-2 flex flex-col items-center">
                  <span className="font-pixel text-[8px] text-[#fff0a8] mb-1">CURRENT</span>
                  <div className="flex items-end gap-2">
                    <PortraitCanvas appearance={appearance} expression={previewExpr} size={48} />
                    <OverworldSpriteCanvas
                      appearance={appearance}
                      direction={DIRS[dirIdx]}
                      frame={0}
                      scale={1}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MAIN FLOATING HERO PEDESTAL */}
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center relative py-2">
            {/* Soft Pedestal Aura Ring */}
            <div
              className="pointer-events-none absolute bottom-10 w-64 h-10 rounded-full bg-[#60a5fa]/25 border border-[#93c5fd]/40 blur-[1px]"
              aria-hidden="true"
            />

            {viewMode === 'all' && (
              <div className="relative z-10 flex flex-wrap items-end justify-center gap-6 sm:gap-9">
                {/* Primary Duel Pose */}
                <div className="flex flex-col items-center gap-2">
                  <DuelSpriteCanvas appearance={appearance} pose={pose} scale={2.8} />
                  <span className="font-pixel text-[9px] text-[#cde2ff] bg-[#0a1b44]/80 px-2 py-0.5 border border-[#5fa3ff]/50 uppercase">
                    Battle ({pose})
                  </span>
                </div>

                {/* Companion Overworld & Live2D Portrait Stack */}
                <div className="flex flex-col items-center gap-4">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="border-2 border-[#facc15] bg-[#0c1d44] shadow-[0_6px_0_rgba(0,0,0,0.45)] overflow-hidden">
                      <PortraitCanvas
                        appearance={appearance}
                        expression={previewExpr}
                        size={104}
                        rigged
                      />
                    </div>
                    <span className="font-pixel text-[9px] text-[#fff0a8] bg-[#0a1b44]/80 px-2 py-0.5 border border-[#facc15]/50 uppercase">
                      Live2D Bust ({previewExpr})
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <div className="relative flex items-center justify-center px-4 pt-2 pb-3">
                      <div
                        className="absolute bottom-1 w-16 h-4 border-2"
                        style={{ backgroundColor: turf.bg, borderColor: turf.border }}
                        aria-hidden="true"
                      />
                      <OverworldSpriteCanvas
                        appearance={appearance}
                        direction={DIRS[dirIdx]}
                        frame={frame}
                        running={moveMode === 'run'}
                        idleBreath={breath}
                        scale={2}
                        className="relative z-10"
                      />
                    </div>
                    <span className="font-pixel text-[9px] text-[#cde2ff] bg-[#0a1b44]/80 px-2 py-0.5 border border-[#5fa3ff]/50 uppercase">
                      Field ({DIRS[dirIdx]} · {moveMode})
                    </span>
                  </div>
                </div>
              </div>
            )}

            {viewMode === 'battle' && (
              <div className="relative z-10 flex flex-col items-center gap-2">
                <DuelSpriteCanvas appearance={appearance} pose={pose} scale={3.6} />
                <span className="font-pixel text-[10px] text-[#fff0a8] bg-[#0a1b44]/85 px-3 py-1 border border-[#75b9ff]/60 uppercase">
                  Battle Pose · {pose}
                </span>
              </div>
            )}

            {viewMode === 'overworld' && (
              <div className="relative z-10 flex flex-col items-center gap-3">
                <div className="relative flex items-center justify-center px-8 py-4">
                  <div
                    className="absolute bottom-2 w-24 h-6 border-2"
                    style={{ backgroundColor: turf.bg, borderColor: turf.border }}
                    aria-hidden="true"
                  />
                  <OverworldSpriteCanvas
                    appearance={appearance}
                    direction={DIRS[dirIdx]}
                    frame={frame}
                    running={moveMode === 'run'}
                    idleBreath={breath}
                    scale={3}
                    className="relative z-10"
                  />
                </div>
                <span className="font-pixel text-[10px] text-[#fff0a8] bg-[#0a1b44]/85 px-3 py-1 border border-[#75b9ff]/60 uppercase">
                  Overworld · {DIRS[dirIdx]} · {moveMode}
                </span>
              </div>
            )}

            {viewMode === 'portrait' && (
              <div className="relative z-10 flex flex-col items-center gap-3">
                <div className="flex items-end justify-center gap-5">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="border-3 border-[#facc15] bg-[#0c1d44] shadow-[0_8px_0_rgba(0,0,0,0.5)] overflow-hidden">
                      <PortraitCanvas
                        appearance={appearance}
                        expression={previewExpr}
                        size={144}
                        rigged
                        speaking
                      />
                    </div>
                    <span className="font-pixel text-[8px] text-[#fff0a8] bg-[#0a1b44]/85 px-2 py-0.5 border border-[#facc15]/60 uppercase">
                      Bust · Live2D
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="drop-shadow-[0_6px_0_rgba(0,0,0,0.55)]">
                      <TachieCanvas
                        appearance={appearance}
                        expression={previewExpr}
                        scale={3}
                        rigged
                        speaking
                      />
                    </div>
                    <span className="font-pixel text-[8px] text-[#cde2ff] bg-[#0a1b44]/85 px-2 py-0.5 border border-[#5fa3ff]/60 uppercase">
                      Tachie · Standing
                    </span>
                  </div>
                </div>
                {/* 6-Variant Expression Sheet Strip */}
                <div className="bg-[#0a1b44]/90 border border-[#5fa3ff]/60 p-2 flex flex-col items-center gap-1.5">
                  <span className="font-pixel text-[8px] text-[#9bc5ef] tracking-wider">
                    EXPRESSION SHEET · {previewExpr.toUpperCase()}
                  </span>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {EXPRESSIONS.map((ex) => {
                      const active = previewExpr === ex.id;
                      return (
                        <button
                          key={ex.id}
                          onClick={() => {
                            audio.cursor();
                            setPreviewExpr(ex.id);
                          }}
                          className={`flex flex-col items-center p-1 border transition-transform ${
                            active
                              ? 'border-[#facc15] bg-[#1b3b66] scale-105'
                              : 'border-[#4a85d8]/45 bg-[#0e2046] hover:border-[#93c5fd]'
                          }`}
                          title={ex.label}
                        >
                          <PortraitCanvas appearance={appearance} expression={ex.id} size={36} />
                          <span className="font-pixel text-[7px] text-[#e2efff] mt-0.5 uppercase">
                            {ex.id.slice(0, 5)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Stage Quick Controls Strip */}
            <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <button
                onClick={() => {
                  audio.cursor();
                  setDirIdx((i) => (i + 1) % 4);
                }}
                className="px-2.5 py-1 bg-[#0a1d4a]/90 hover:bg-[#193d91] border border-[#6ea8ff]/70 text-[10px] font-bold flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3 text-[#93c5fd]" /> Rotate ({DIRS[dirIdx]})
              </button>
              <button
                onClick={() => {
                  audio.cursor();
                  setMoveMode((m) => (m === 'idle' ? 'walk' : m === 'walk' ? 'run' : 'idle'));
                }}
                className="px-2.5 py-1 bg-[#0a1d4a]/90 hover:bg-[#193d91] border border-[#6ea8ff]/70 text-[10px] font-bold uppercase"
              >
                Gait: {moveMode}
              </button>
              <button
                onClick={() => {
                  audio.cursor();
                  setTurfIdx((i) => (i + 1) % TURFS.length);
                }}
                className="px-2.5 py-1 bg-[#0a1d4a]/90 hover:bg-[#193d91] border border-[#6ea8ff]/70 text-[10px] font-bold"
              >
                Pad: {turf.label}
              </button>
              <button
                onClick={() => {
                  audio.cursor();
                  const idx = POSES.indexOf(pose);
                  setPose(POSES[(idx + 1) % POSES.length]);
                }}
                className="px-2.5 py-1 bg-[#0a1d4a]/90 hover:bg-[#193d91] border border-[#6ea8ff]/70 text-[10px] font-bold uppercase text-[#fff0a8]"
              >
                Pose: {pose}
              </button>
              <button
                onClick={() => {
                  audio.cursor();
                  const idx = EXPRESSIONS.findIndex((e) => e.id === previewExpr);
                  setPreviewExpr(EXPRESSIONS[(idx + 1) % EXPRESSIONS.length].id);
                }}
                className="px-2.5 py-1 bg-[#0a1d4a]/90 hover:bg-[#193d91] border border-[#6ea8ff]/70 text-[10px] font-bold uppercase text-[#fff0a8]"
              >
                Expr: {previewExpr}
              </button>
            </div>
          </div>

          {/* XENOVERSE-STYLE BOTTOM CONTROL LEGEND + GBA DIALOGUE PREVIEW */}
          <div className="space-y-2 shrink-0">
            <div className="bg-[#f6f2e2] text-[#142342] border-2 border-[#142342] px-3 py-2 flex items-center justify-between gap-3 shadow-[0_3px_0_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 shrink-0 border-2 border-[#142342] bg-[#0e1e38] overflow-hidden">
                  <PortraitCanvas appearance={appearance} expression={previewExpr} size={44} rigged speaking />
                </div>
                <div className="min-w-0">
                  <div className="font-pixel text-[10px] text-[#c9232c] truncate">
                    {name.trim() || 'Ren'}
                  </div>
                  <p className="text-[11px] text-[#182238] leading-snug font-semibold truncate">
                    {!isEditingExisting
                      ? deckMode === 'custom'
                        ? `Custom Deck: ${customDraftDeck.name || 'My Academy Deck'} (${customDraftDeck.mainDeck.length}M${
                            customDraftDeck.extraDeck.length > 0
                              ? `+${customDraftDeck.extraDeck.length}E`
                              : ''
                          }) · ${
                            customDeckValidation.valid
                              ? 'Legal & Ready!'
                              : 'Incomplete — Open Deck Builder'
                          }`
                        : `Starter Deck: ${
                            CHARACTER_STARTER_DECKS.find((d) => d.id === selectedStarterDeckId)
                              ?.starterTitle ?? 'Starter Deck: Jaden'
                          } — Ready for Duel Academy!`
                      : '“My deck is built and my Duel Disk is locked. Ready for Duel Academy!”'}
                  </p>
                </div>
              </div>
              {!isEditingExisting && (
                <button
                  onClick={() => switchTab('starter')}
                  className="gba-btn gba-btn-steel px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0"
                >
                  DECKS
                </button>
              )}
            </div>

            <div className="bg-[#050d24]/90 border-2 border-[#4985d8]/75 px-4 py-1.5 flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-1 text-[10px] font-bold text-[#e2efff]">
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 border border-[#7dd3fc] bg-[#38bdf8] text-[#081226] font-pixel text-[8px]">
                  Y
                </span>
                Cycle Pose
              </span>
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 border border-[#94a3b8] bg-[#475569] text-white font-pixel text-[8px]">
                  R
                </span>
                Rotate
              </span>
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 border border-[#86efac] bg-[#22c55e] text-[#052e16] font-pixel text-[8px]">
                  A
                </span>
                {activeSlot ? 'Equip Part' : 'Open Parts'}
              </span>
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 border border-[#fca5a5] bg-[#ef4444] text-white font-pixel text-[8px]">
                  B
                </span>
                Return
              </span>
            </div>
          </div>
        </section>
      </div>

      {showDuelPreview && (
        <DuelShowcaseModal
          playerName={name.trim() || 'Ren'}
          playerAppearance={appearance}
          initialTab="vs"
          onClose={() => setShowDuelPreview(false)}
        />
      )}

      {showCustomDeckBuilder && !isEditingExisting && (
        <DeckBuilder
          creationDraft={{
            draftDeck: customDraftDeck,
            format: customDeckFormat,
            eventRuleId: customDeckRuleId,
            playerName: name.trim() || 'Ren',
            onUpdateDraft: (nextDeck, nextFmt, nextRule) => {
              setDeckMode('custom');
              setCustomDraftDeck(nextDeck);
              setCustomDeckFormat(nextFmt);
              setCustomDeckRuleId(nextRule);
            },
            onConfirmDraft: (confirmedDeck, nextFmt, nextRule) => {
              setDeckMode('custom');
              setCustomDraftDeck(confirmedDeck);
              setCustomDeckFormat(nextFmt);
              setCustomDeckRuleId(nextRule);
              setShowCustomDeckBuilder(false);
              flashNote(`Custom Deck "${confirmedDeck.name}" ready for Duel Academy!`);
            },
            onCancelToCreator: () => {
              setShowCustomDeckBuilder(false);
            },
          }}
          onClose={() => setShowCustomDeckBuilder(false)}
        />
      )}
    </div>
  );
}
