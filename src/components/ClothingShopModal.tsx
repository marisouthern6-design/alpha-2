import { useEffect, useMemo, useState } from 'react';
import { Check, Lock, RotateCw, ShoppingBag, Sparkles, X } from 'lucide-react';
import type {
  BattlePose,
  CharacterAppearance,
  Direction,
  EquipmentRarity,
  MaterialFinishId,
  SaveData,
} from '../types/game';
import {
  ARM_ACCESSORIES,
  BACK_HAIRSTYLES,
  BACK_OPTIONS,
  BELT_STYLES,
  CLOTHING_SWATCHES,
  COSMETIC_UNLOCKS,
  EAR_OPTIONS,
  EYEWEAR_OPTIONS,
  FRONT_HAIRSTYLES,
  getOptionDefaultMaterial,
  getOptionRarity,
  getPresetCategory,
  GLOVE_STYLES,
  HEADGEAR_OPTIONS,
  JACKET_STYLES,
  LEG_ACCESSORIES,
  MATERIAL_FINISHES,
  NECK_OPTIONS,
  PANTS_STYLES,
  SHOE_STYLES,
  SHORTS_STYLES,
  SKIRT_STYLES,
  TOP_STYLES,
  UNDERSHIRT_STYLES,
  UNIFORM_PRESETS,
  WRIST_OPTIONS,
  clothingItemKey,
  isClothingAvailable,
  isCosmeticUnlocked,
  normalizeAppearance,
  type StyleOption,
  type UniformPreset,
} from '../data/appearance';
import {
  DuelSpriteCanvas,
  OverworldSpriteCanvas,
  PortraitCanvas,
} from './PixelCanvas';
import { getFacultyShopDiscount } from '../systems/livingAcademySystem';
import {
  createOrUpdateCanonicalCharacter,
  ensureCanonicalFromExisting,
  recordCanonicalMerchantTx,
  unlockCanonicalCosmetics,
} from '../systems/canonicalCharacter';
import { audio } from '../audio/sfx';

type BoutiqueCategory =
  | 'sets'
  | 'jackets'
  | 'tops'
  | 'undershirts'
  | 'pants'
  | 'shorts'
  | 'skirts'
  | 'shoes'
  | 'gloves'
  | 'arm'
  | 'leg'
  | 'headgear'
  | 'eyewear'
  | 'neck'
  | 'back'
  | 'wrist'
  | 'belt'
  | 'ear'
  | 'frontHair'
  | 'backHair';

const CATEGORY_TABS: Array<{ id: BoutiqueCategory; label: string }> = [
  { id: 'sets', label: 'Outfit Sets' },
  { id: 'jackets', label: 'Jackets & Coats' },
  { id: 'tops', label: 'Shirts & Tops' },
  { id: 'undershirts', label: 'Undershirts' },
  { id: 'pants', label: 'Pants' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'skirts', label: 'Skirts' },
  { id: 'shoes', label: 'Footwear' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'arm', label: 'Arm Gear' },
  { id: 'leg', label: 'Leg Gear' },
  { id: 'headgear', label: 'Headwear' },
  { id: 'eyewear', label: 'Eyewear' },
  { id: 'neck', label: 'Neckwear' },
  { id: 'back', label: 'Back Gear' },
  { id: 'wrist', label: 'Watches & Disks' },
  { id: 'belt', label: 'Belts' },
  { id: 'ear', label: 'Ear & Pins' },
  { id: 'frontHair', label: 'Front Hair' },
  { id: 'backHair', label: 'Back Hair' },
];

const STYLE_TAGS = ['All', 'Academy', 'Street', 'Formal', 'Athletic', 'Island', 'Gothic', 'Special'] as const;
const RARITY_FILTERS = ['All', 'Common', 'Uncommon', 'Rare', 'Super Rare', 'Ultra Rare'] as const;
const RARITY_ORDER: Record<EquipmentRarity, number> = {
  Common: 0,
  Uncommon: 1,
  Rare: 2,
  'Super Rare': 3,
  'Ultra Rare': 4,
};
const DIRS: Direction[] = ['down', 'right', 'up', 'left'];
const POSES: BattlePose[] = ['stance', 'idle', 'victory', 'defeat'];

interface ClothingShopModalProps {
  save: SaveData;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onClose: () => void;
}

export function ClothingShopModal({ save, onUpdateSave, onClose }: ClothingShopModalProps) {
  const canonicalCosmetics = useMemo(
    () => ensureCanonicalFromExisting()?.unlockedCosmetics ?? [],
    [save.ownedClothing]
  );
  const [category, setCategory] = useState<BoutiqueCategory>('jackets');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'owned' | 'shop'>('all');
  const [styleFilter, setStyleFilter] = useState<(typeof STYLE_TAGS)[number]>('All');
  const [rarityFilter, setRarityFilter] = useState<(typeof RARITY_FILTERS)[number]>('All');
  const [setCategoryFilter, setSetCategoryFilter] = useState<'All' | 'Academy' | 'Casual' | 'Duelist' | 'Full'>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'priceAsc' | 'priceDesc' | 'rarity' | 'name'>('featured');
  const [dirIdx, setDirIdx] = useState(0);
  const [poseIdx, setPoseIdx] = useState(0);
  const [draftAppearance, setDraftAppearance] = useState<CharacterAppearance>(() =>
    normalizeAppearance(save.player.appearance)
  );
  const [selectedColor, setSelectedColor] = useState<string>(save.player.appearance.jacketColor || '#2452a8');
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialFinishId>('matte');
  const [confirmItem, setConfirmItem] = useState<{
    key: string;
    label: string;
    cost: number;
    apply: (base: CharacterAppearance) => CharacterAppearance;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const facultyDiscount = getFacultyShopDiscount(save);
  const discountPct = Math.round(facultyDiscount * 100);
  const effectiveCost = (base: number) => Math.max(1, Math.round(base * (1 - facultyDiscount)));

  useEffect(() => {
    const prev = audio.getCurrentTrack();
    audio.startBgm('anime_cheerful');
    return () => {
      if (prev) audio.startBgm(prev);
    };
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const getCategoryOptions = (cat: Exclude<BoutiqueCategory, 'sets'>): {
    keyPrefix: string;
    pieceSlot?: string;
    options: StyleOption<string>[];
    getEquipped: (a: CharacterAppearance) => string;
    applyItem: (a: CharacterAppearance, id: string, colorHex: string, mat?: MaterialFinishId) => CharacterAppearance;
    supportsColor: boolean;
  } => {
    const withPieceMat = (a: CharacterAppearance, slot: string, mat?: MaterialFinishId) =>
      mat ? { ...(a.pieceMaterials ?? {}), [slot]: mat } : { ...(a.pieceMaterials ?? {}) };

    switch (cat) {
      case 'jackets':
        return {
          keyPrefix: 'jacketStyle',
          pieceSlot: 'jacket',
          options: JACKET_STYLES,
          getEquipped: (a) => a.jacketStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            jacketStyle: id as CharacterAppearance['jacketStyle'],
            jacketColor: col || a.jacketColor,
            pieceMaterials: withPieceMat(a, 'jacket', mat),
          }),
          supportsColor: true,
        };
      case 'tops':
        return {
          keyPrefix: 'topStyle',
          pieceSlot: 'top',
          options: TOP_STYLES,
          getEquipped: (a) => a.topStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            topStyle: id as CharacterAppearance['topStyle'],
            topColor: col || a.topColor,
            pieceMaterials: withPieceMat(a, 'top', mat),
          }),
          supportsColor: true,
        };
      case 'undershirts':
        return {
          keyPrefix: 'undershirtStyle',
          pieceSlot: 'undershirt',
          options: UNDERSHIRT_STYLES,
          getEquipped: (a) => a.undershirtStyle ?? 'crew_tee',
          applyItem: (a, id, col, mat) => ({
            ...a,
            undershirtStyle: id as CharacterAppearance['undershirtStyle'],
            undershirtColor: col || a.undershirtColor || a.shirtColor,
            shirtColor: col || a.shirtColor,
            pieceMaterials: withPieceMat(a, 'undershirt', mat),
          }),
          supportsColor: true,
        };
      case 'pants':
        return {
          keyPrefix: 'bottomStyle',
          pieceSlot: 'bottom',
          options: PANTS_STYLES,
          getEquipped: (a) => a.bottomStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            bottomStyle: id as CharacterAppearance['bottomStyle'],
            bottomColor: col || a.bottomColor,
            pieceMaterials: withPieceMat(a, 'bottom', mat),
          }),
          supportsColor: true,
        };
      case 'shorts':
        return {
          keyPrefix: 'bottomStyle',
          pieceSlot: 'bottom',
          options: SHORTS_STYLES,
          getEquipped: (a) => a.bottomStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            bottomStyle: id as CharacterAppearance['bottomStyle'],
            bottomColor: col || a.bottomColor,
            pieceMaterials: withPieceMat(a, 'bottom', mat),
          }),
          supportsColor: true,
        };
      case 'skirts':
        return {
          keyPrefix: 'bottomStyle',
          pieceSlot: 'bottom',
          options: SKIRT_STYLES,
          getEquipped: (a) => a.bottomStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            bottomStyle: id as CharacterAppearance['bottomStyle'],
            bottomColor: col || a.bottomColor,
            pieceMaterials: withPieceMat(a, 'bottom', mat),
          }),
          supportsColor: true,
        };
      case 'shoes':
        return {
          keyPrefix: 'shoeStyle',
          pieceSlot: 'shoes',
          options: SHOE_STYLES,
          getEquipped: (a) => a.shoeStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            shoeStyle: id as CharacterAppearance['shoeStyle'],
            shoeColor: col || a.shoeColor,
            pieceMaterials: withPieceMat(a, 'shoes', mat),
          }),
          supportsColor: true,
        };
      case 'gloves':
        return {
          keyPrefix: 'gloveStyle',
          pieceSlot: 'gloves',
          options: GLOVE_STYLES,
          getEquipped: (a) => a.gloveStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            gloveStyle: id as CharacterAppearance['gloveStyle'],
            gloveColor: col || a.gloveColor,
            pieceMaterials: withPieceMat(a, 'gloves', mat),
          }),
          supportsColor: true,
        };
      case 'arm':
        return {
          keyPrefix: 'arm',
          pieceSlot: 'arm',
          options: ARM_ACCESSORIES,
          getEquipped: (a) => a.accessories.arm ?? 'none',
          applyItem: (a, id, col, mat) => ({
            ...a,
            accessories: { ...a.accessories, arm: id as CharacterAppearance['accessories']['arm'] },
            pieceColors: col
              ? { ...(a.pieceColors ?? {}), arm: { ...(a.pieceColors?.arm ?? {}), primary: col } }
              : a.pieceColors,
            pieceMaterials: withPieceMat(a, 'arm', mat),
          }),
          supportsColor: true,
        };
      case 'leg':
        return {
          keyPrefix: 'leg',
          pieceSlot: 'leg',
          options: LEG_ACCESSORIES,
          getEquipped: (a) => a.accessories.leg ?? 'none',
          applyItem: (a, id, col, mat) => ({
            ...a,
            accessories: { ...a.accessories, leg: id as CharacterAppearance['accessories']['leg'] },
            pieceColors: col
              ? { ...(a.pieceColors ?? {}), leg: { ...(a.pieceColors?.leg ?? {}), primary: col } }
              : a.pieceColors,
            pieceMaterials: withPieceMat(a, 'leg', mat),
          }),
          supportsColor: true,
        };
      case 'belt':
        return {
          keyPrefix: 'beltStyle',
          pieceSlot: 'belt',
          options: BELT_STYLES,
          getEquipped: (a) => a.beltStyle,
          applyItem: (a, id, col, mat) => ({
            ...a,
            beltStyle: id as CharacterAppearance['beltStyle'],
            beltColor: col || a.beltColor,
            pieceMaterials: withPieceMat(a, 'belt', mat),
          }),
          supportsColor: true,
        };
      case 'eyewear':
        return {
          keyPrefix: 'eyewear',
          pieceSlot: 'eyewear',
          options: EYEWEAR_OPTIONS,
          getEquipped: (a) => a.accessories.eyewear,
          applyItem: (a, id) => ({ ...a, accessories: { ...a.accessories, eyewear: id as CharacterAppearance['accessories']['eyewear'] } }),
          supportsColor: false,
        };
      case 'headgear':
        return {
          keyPrefix: 'headgear',
          pieceSlot: 'headgear',
          options: HEADGEAR_OPTIONS,
          getEquipped: (a) => a.accessories.headgear,
          applyItem: (a, id, col) => ({
            ...a,
            accessories: { ...a.accessories, headgear: id as CharacterAppearance['accessories']['headgear'] },
            pieceColors: col
              ? { ...(a.pieceColors ?? {}), headgear: { ...(a.pieceColors?.headgear ?? {}), primary: col } }
              : a.pieceColors,
          }),
          supportsColor: true,
        };
      case 'neck':
        return {
          keyPrefix: 'neck',
          pieceSlot: 'neck',
          options: NECK_OPTIONS,
          getEquipped: (a) => a.accessories.neck,
          applyItem: (a, id, col) => ({
            ...a,
            accessories: { ...a.accessories, neck: id as CharacterAppearance['accessories']['neck'] },
            pieceColors: col
              ? { ...(a.pieceColors ?? {}), neck: { ...(a.pieceColors?.neck ?? {}), primary: col } }
              : a.pieceColors,
          }),
          supportsColor: true,
        };
      case 'back':
        return {
          keyPrefix: 'back',
          pieceSlot: 'back',
          options: BACK_OPTIONS,
          getEquipped: (a) => a.accessories.back,
          applyItem: (a, id, col) => ({
            ...a,
            accessories: { ...a.accessories, back: id as CharacterAppearance['accessories']['back'] },
            pieceColors: col
              ? { ...(a.pieceColors ?? {}), back: { ...(a.pieceColors?.back ?? {}), primary: col } }
              : a.pieceColors,
          }),
          supportsColor: true,
        };
      case 'wrist':
        return {
          keyPrefix: 'wrist',
          pieceSlot: 'wrist',
          options: WRIST_OPTIONS,
          getEquipped: (a) => a.accessories.wrist,
          applyItem: (a, id) => ({ ...a, accessories: { ...a.accessories, wrist: id as CharacterAppearance['accessories']['wrist'] } }),
          supportsColor: false,
        };
      case 'ear':
        return {
          keyPrefix: 'ear',
          options: EAR_OPTIONS,
          getEquipped: (a) => a.accessories.ear,
          applyItem: (a, id) => ({ ...a, accessories: { ...a.accessories, ear: id as CharacterAppearance['accessories']['ear'] } }),
          supportsColor: false,
        };
      case 'frontHair':
        return {
          keyPrefix: 'frontHair',
          options: FRONT_HAIRSTYLES,
          getEquipped: (a) => a.frontHair,
          applyItem: (a, id) => ({ ...a, frontHair: id as CharacterAppearance['frontHair'] }),
          supportsColor: false,
        };
      case 'backHair':
        return {
          keyPrefix: 'backHair',
          options: BACK_HAIRSTYLES,
          getEquipped: (a) => a.backHair,
          applyItem: (a, id) => ({ ...a, backHair: id as CharacterAppearance['backHair'] }),
          supportsColor: false,
        };
    }
  };

  const catSpec = category === 'sets' ? null : getCategoryOptions(category);

  useEffect(() => {
    if (!catSpec) return;
    const base = draftAppearance;
    let nextCol = base.jacketColor;
    switch (category) {
      case 'jackets':
        nextCol = base.jacketColor;
        break;
      case 'tops':
        nextCol = base.topColor;
        break;
      case 'undershirts':
        nextCol = base.undershirtColor ?? base.shirtColor;
        break;
      case 'pants':
      case 'shorts':
      case 'skirts':
        nextCol = base.bottomColor;
        break;
      case 'shoes':
        nextCol = base.shoeColor;
        break;
      case 'gloves':
        nextCol = base.gloveColor;
        break;
      case 'belt':
        nextCol = base.beltColor;
        break;
      case 'arm':
        nextCol = base.pieceColors?.arm?.primary ?? base.jacketColor;
        break;
      case 'leg':
        nextCol = base.pieceColors?.leg?.primary ?? base.bottomColor;
        break;
      case 'headgear':
        nextCol = base.pieceColors?.headgear?.primary ?? base.topColor;
        break;
      case 'neck':
        nextCol = base.pieceColors?.neck?.primary ?? base.topTrimColor;
        break;
      case 'back':
        nextCol = base.pieceColors?.back?.primary ?? base.jacketColor;
        break;
    }
    if (nextCol) setSelectedColor(nextCol);
    const slotMat = catSpec.pieceSlot ? base.pieceMaterials?.[catSpec.pieceSlot] : undefined;
    setSelectedMaterial(slotMat ?? 'matte');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const filteredItems = useMemo(() => {
    if (!catSpec) return [];
    const list = catSpec.options.filter((opt) => {
      if (styleFilter !== 'All' && opt.styleTag && opt.styleTag !== styleFilter) return false;
      if (rarityFilter !== 'All' && getOptionRarity(opt) !== rarityFilter) return false;
      const owned = isClothingAvailable(catSpec.keyPrefix, opt, save, canonicalCosmetics);
      if (ownershipFilter === 'owned' && !owned) return false;
      if (ownershipFilter === 'shop' && (owned || !opt.shopCost)) return false;
      return true;
    });
    if (sortBy === 'featured') return list;
    return [...list].sort((a, b) => {
      if (sortBy === 'priceAsc') return (a.shopCost ?? 0) - (b.shopCost ?? 0);
      if (sortBy === 'priceDesc') return (b.shopCost ?? 0) - (a.shopCost ?? 0);
      if (sortBy === 'rarity') return RARITY_ORDER[getOptionRarity(b)] - RARITY_ORDER[getOptionRarity(a)];
      return a.label.localeCompare(b.label);
    });
  }, [catSpec, ownershipFilter, styleFilter, rarityFilter, sortBy, save, canonicalCosmetics]);

  const filteredSets = useMemo(() => {
    const list = UNIFORM_PRESETS.filter((u) => {
      if (setCategoryFilter !== 'All' && getPresetCategory(u) !== setCategoryFilter) return false;
      if (rarityFilter !== 'All' && getOptionRarity(u) !== rarityFilter) return false;
      const owned = isClothingAvailable('set', u, save, canonicalCosmetics);
      if (ownershipFilter === 'owned' && !owned) return false;
      if (ownershipFilter === 'shop' && (owned || !u.shopCost)) return false;
      return true;
    });
    if (sortBy === 'featured') return list;
    return [...list].sort((a, b) => {
      if (sortBy === 'priceAsc') return (a.shopCost ?? 0) - (b.shopCost ?? 0);
      if (sortBy === 'priceDesc') return (b.shopCost ?? 0) - (a.shopCost ?? 0);
      if (sortBy === 'rarity') return RARITY_ORDER[getOptionRarity(b)] - RARITY_ORDER[getOptionRarity(a)];
      return a.label.localeCompare(b.label);
    });
  }, [ownershipFilter, setCategoryFilter, rarityFilter, sortBy, save, canonicalCosmetics]);

  const equipToPlayer = (nextApp: CharacterAppearance, msg: string) => {
    const clean = normalizeAppearance(nextApp);
    setDraftAppearance(clean);
    createOrUpdateCanonicalCharacter(save.player.name, clean);
    onUpdateSave((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        appearance: clean,
      },
    }));
    audio.confirm();
    flash(msg);
  };

  const handleBuyConfirm = () => {
    if (!confirmItem) return;
    if (save.player.dp < confirmItem.cost) {
      audio.cancel();
      flash('Not enough DP!');
      setConfirmItem(null);
      return;
    }
    const nextApp = normalizeAppearance(confirmItem.apply(draftAppearance));
    setDraftAppearance(nextApp);
    unlockCanonicalCosmetics([confirmItem.key]);
    createOrUpdateCanonicalCharacter(save.player.name, nextApp, {
      unlockedCosmetics: [confirmItem.key],
    });
    recordCanonicalMerchantTx({ shopTxCount: 1, shopDpSpent: confirmItem.cost });
    onUpdateSave((prev) => {
      const ownedSet = new Set(prev.ownedClothing ?? []);
      ownedSet.add(confirmItem.key);
      return {
        ...prev,
        player: {
          ...prev.player,
          dp: prev.player.dp - confirmItem.cost,
          appearance: nextApp,
        },
        ownedClothing: Array.from(ownedSet),
        merchantStats: {
          shopTxCount: (prev.merchantStats?.shopTxCount ?? 0) + 1,
          shopDpSpent: (prev.merchantStats?.shopDpSpent ?? 0) + confirmItem.cost,
          foilStampsApplied: prev.merchantStats?.foilStampsApplied ?? (prev.foilStampedCards?.length ?? 0),
          draftPacksOpened: prev.merchantStats?.draftPacksOpened ?? 0,
          blackMarketTxCount: prev.merchantStats?.blackMarketTxCount ?? 0,
        },
      };
    });
    audio.reward();
    flash(`Purchased & equipped ${confirmItem.label}!`);
    setConfirmItem(null);
  };

  const buySet = (preset: UniformPreset) => {
    const key = clothingItemKey('set', preset.id);
    const owned = isClothingAvailable('set', preset, save, canonicalCosmetics);
    const unlockOk = isCosmeticUnlocked(preset.unlockId, save, canonicalCosmetics);
    if (!unlockOk) {
      audio.cancel();
      const req = COSMETIC_UNLOCKS.find((u) => u.id === preset.unlockId)?.requirementText ?? 'Locked';
      flash(`Locked: ${req}`);
      return;
    }
    if (owned || !preset.shopCost) {
      equipToPlayer(
        {
          ...draftAppearance,
          ...preset.patch,
          undershirtColor:
            preset.patch.undershirtColor ?? preset.patch.shirtColor ?? draftAppearance.undershirtColor,
        },
        `Equipped ${preset.label}!`
      );
      return;
    }
    setDraftAppearance(
      normalizeAppearance({
        ...draftAppearance,
        ...preset.patch,
        undershirtColor:
          preset.patch.undershirtColor ?? preset.patch.shirtColor ?? draftAppearance.undershirtColor,
      })
    );
    setConfirmItem({
      key,
      label: preset.label,
      cost: effectiveCost(preset.shopCost),
      apply: (base) => ({
        ...base,
        ...preset.patch,
        undershirtColor:
          preset.patch.undershirtColor ?? preset.patch.shirtColor ?? base.undershirtColor,
      }),
    });
  };

  const sanitizeOwnedPreview = (draft: CharacterAppearance): { sanitized: CharacterAppearance; skipped: number } => {
    const cur = normalizeAppearance(save.player.appearance);
    const out: CharacterAppearance = normalizeAppearance(draft);
    let skipped = 0;
    const isOptOwned = (cat: string, opts: StyleOption<string>[], val: string) => {
      const opt = opts.find((o) => o.id === val);
      return !opt || isClothingAvailable(cat, opt, save, canonicalCosmetics);
    };

    if (!isOptOwned('jacketStyle', JACKET_STYLES, out.jacketStyle)) {
      out.jacketStyle = cur.jacketStyle;
      out.jacketColor = cur.jacketColor;
      skipped++;
    }
    if (!isOptOwned('topStyle', TOP_STYLES, out.topStyle)) {
      out.topStyle = cur.topStyle;
      out.topColor = cur.topColor;
      skipped++;
    }
    if (!isOptOwned('undershirtStyle', UNDERSHIRT_STYLES, out.undershirtStyle ?? 'crew_tee')) {
      out.undershirtStyle = cur.undershirtStyle;
      out.undershirtColor = cur.undershirtColor;
      out.shirtColor = cur.shirtColor;
      skipped++;
    }
    const allBottoms = [...PANTS_STYLES, ...SHORTS_STYLES, ...SKIRT_STYLES];
    if (!isOptOwned('bottomStyle', allBottoms, out.bottomStyle)) {
      out.bottomStyle = cur.bottomStyle;
      out.bottomColor = cur.bottomColor;
      skipped++;
    }
    if (!isOptOwned('shoeStyle', SHOE_STYLES, out.shoeStyle)) {
      out.shoeStyle = cur.shoeStyle;
      out.shoeColor = cur.shoeColor;
      skipped++;
    }
    if (!isOptOwned('gloveStyle', GLOVE_STYLES, out.gloveStyle)) {
      out.gloveStyle = cur.gloveStyle;
      out.gloveColor = cur.gloveColor;
      skipped++;
    }
    if (!isOptOwned('beltStyle', BELT_STYLES, out.beltStyle)) {
      out.beltStyle = cur.beltStyle;
      out.beltColor = cur.beltColor;
      skipped++;
    }
    if (!isOptOwned('frontHair', FRONT_HAIRSTYLES, out.frontHair)) {
      out.frontHair = cur.frontHair;
      skipped++;
    }
    if (!isOptOwned('backHair', BACK_HAIRSTYLES, out.backHair)) {
      out.backHair = cur.backHair;
      skipped++;
    }
    if (!isOptOwned('eyewear', EYEWEAR_OPTIONS, out.accessories.eyewear)) {
      out.accessories.eyewear = cur.accessories.eyewear;
      skipped++;
    }
    if (!isOptOwned('headgear', HEADGEAR_OPTIONS, out.accessories.headgear)) {
      out.accessories.headgear = cur.accessories.headgear;
      skipped++;
    }
    if (!isOptOwned('neck', NECK_OPTIONS, out.accessories.neck)) {
      out.accessories.neck = cur.accessories.neck;
      skipped++;
    }
    if (!isOptOwned('back', BACK_OPTIONS, out.accessories.back)) {
      out.accessories.back = cur.accessories.back;
      skipped++;
    }
    if (!isOptOwned('wrist', WRIST_OPTIONS, out.accessories.wrist)) {
      out.accessories.wrist = cur.accessories.wrist;
      skipped++;
    }
    if (!isOptOwned('ear', EAR_OPTIONS, out.accessories.ear)) {
      out.accessories.ear = cur.accessories.ear;
      skipped++;
    }
    if (!isOptOwned('arm', ARM_ACCESSORIES, out.accessories.arm ?? 'none')) {
      out.accessories.arm = cur.accessories.arm;
      skipped++;
    }
    if (!isOptOwned('leg', LEG_ACCESSORIES, out.accessories.leg ?? 'none')) {
      out.accessories.leg = cur.accessories.leg;
      skipped++;
    }
    return { sanitized: normalizeAppearance(out), skipped };
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl h-[92vh] gba-frame flex flex-col overflow-hidden bg-[#f4f1e6] text-[#142342]">
        {/* TOP HEADER */}
        <header className="gba-steel-header px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-5 h-5 text-[#fde047] shrink-0" />
            <div className="min-w-0">
              <div className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
                DUEL ACADEMY BOUTIQUE & TAILOR
              </div>
              <div className="text-[11px] text-[#cfe4ff] truncate">
                Preview styles live on your mannequin · Purchase with Duelist Points
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {discountPct > 0 && (
              <div className="bg-[#14532d] border border-[#22c55e] px-2 py-1 font-pixel text-[9px] text-[#bbf7d0]">
                FACULTY -{discountPct}%
              </div>
            )}
            <div className="bg-[#0e1b36] border border-[#60a5fa] px-2.5 py-1 font-mono-num text-xs font-bold text-[#fde047]">
              {save.player.dp.toLocaleString()} DP
            </div>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[10px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> EXIT
            </button>
          </div>
        </header>

        {/* CATEGORY STRIP */}
        <div className="bg-[#1b2b4a] border-b-2 border-[#0f172a] px-2 py-1.5 flex items-center gap-1 overflow-x-auto shrink-0">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                audio.cursor();
                setCategory(t.id);
              }}
              className={`px-2.5 py-1 font-pixel text-[9px] whitespace-nowrap shrink-0 border transition-colors ${
                category === t.id
                  ? 'bg-[#fde047] text-[#111827] border-[#fff7ad] font-bold'
                  : 'bg-[#0e1b36] text-[#cfe4ff] border-[#3b6ab8] hover:bg-[#223d73]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* FILTER STRIP */}
        <div className="bg-[#e8e2d0] border-b-2 border-[#1b2b4a]/30 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Items'],
                ['owned', 'Owned / Unlocked'],
                ['shop', 'Available to Buy'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => {
                  audio.cursor();
                  setOwnershipFilter(k);
                }}
                className={`px-2 py-0.5 text-[10px] font-bold border whitespace-nowrap shrink-0 ${
                  ownershipFilter === k
                    ? 'bg-[#1b2b4a] text-[#fff0a8] border-[#0f172a]'
                    : 'bg-white text-[#1b2b4a] border-[#94a3b8]'
                }`}
              >
                {lbl}
              </button>
            ))}

            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as (typeof RARITY_FILTERS)[number])}
              className="px-2 py-0.5 text-[10px] font-bold bg-white text-[#1b2b4a] border border-[#94a3b8]"
              aria-label="Filter by rarity"
            >
              {RARITY_FILTERS.map((rf) => (
                <option key={rf} value={rf}>
                  Rarity: {rf}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-2 py-0.5 text-[10px] font-bold bg-white text-[#1b2b4a] border border-[#94a3b8]"
              aria-label="Sort items"
            >
              <option value="featured">Sort: Featured</option>
              <option value="priceAsc">Sort: Price Low → High</option>
              <option value="priceDesc">Sort: Price High → Low</option>
              <option value="rarity">Sort: Rarity</option>
              <option value="name">Sort: Name</option>
            </select>
          </div>

          {category === 'sets' ? (
            <div className="flex items-center gap-1 flex-wrap">
              {(['All', 'Academy', 'Casual', 'Duelist', 'Full'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    audio.cursor();
                    setSetCategoryFilter(cat);
                  }}
                  className={`px-2 py-0.5 text-[10px] font-bold border whitespace-nowrap ${
                    setCategoryFilter === cat
                      ? 'bg-[#2452a8] text-white border-[#142342]'
                      : 'bg-[#f8f5ec] text-[#334155] border-[#cbd5e1]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-1 flex-wrap">
              {STYLE_TAGS.map((tag) => (
                <button
                  key={tag}
                  onClick={() => {
                    audio.cursor();
                    setStyleFilter(tag);
                  }}
                  className={`px-2 py-0.5 text-[10px] font-bold border whitespace-nowrap ${
                    styleFilter === tag
                      ? 'bg-[#2452a8] text-white border-[#142342]'
                      : 'bg-[#f8f5ec] text-[#334155] border-[#cbd5e1]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* MAIN WORKSPACE */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT CATALOG GRID */}
          <div className="lg:col-span-8 min-h-0 overflow-y-auto p-3 space-y-2 bg-[#ece7d8]">
            {toast && (
              <div className="bg-[#dcfce7] border-2 border-[#15803d] text-[#14532d] px-3 py-1.5 text-xs font-bold">
                {toast}
              </div>
            )}

            {category === 'sets' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredSets.map((preset) => {
                  const owned = isClothingAvailable('set', preset, save, canonicalCosmetics);
                  const unlockOk = isCosmeticUnlocked(preset.unlockId, save, canonicalCosmetics);
                  const req = preset.unlockId
                    ? COSMETIC_UNLOCKS.find((u) => u.id === preset.unlockId)?.requirementText
                    : undefined;
                  return (
                    <div
                      key={preset.id}
                      className="bg-[#fbf9f2] border-2 border-[#1b2b4a] p-2.5 flex items-center gap-2.5"
                    >
                      <div
                        className="w-10 h-10 shrink-0 border-2 border-[#1b2b4a] flex items-end justify-end p-0.5"
                        style={{ backgroundColor: preset.patch.jacketColor || preset.patch.topColor || '#2452a8' }}
                      >
                        <span
                          className="w-3.5 h-3.5 border border-[#142342]"
                          style={{ backgroundColor: preset.patch.topTrimColor || '#facc15' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold truncate">{preset.label}</div>
                        <div className="text-[10px] text-[#475569] truncate">
                          {unlockOk
                            ? `${preset.note} · ${getPresetCategory(preset)} · ${getOptionRarity(preset)}`
                            : req}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              audio.cursor();
                              setDraftAppearance(
                                normalizeAppearance({
                                  ...draftAppearance,
                                  ...preset.patch,
                                  undershirtColor:
                                    preset.patch.undershirtColor ??
                                    preset.patch.shirtColor ??
                                    draftAppearance.undershirtColor,
                                })
                              );
                            }}
                            className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0"
                          >
                            TRY ON
                          </button>
                          {!unlockOk ? (
                            <span className="text-[9px] font-bold text-[#94a3b8] flex items-center gap-1">
                              <Lock className="w-3 h-3" /> STORY LOCKED
                            </span>
                          ) : owned || !preset.shopCost ? (
                            <button
                              onClick={() => buySet(preset)}
                              className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0"
                            >
                              EQUIP
                            </button>
                          ) : (
                            <button
                              onClick={() => buySet(preset)}
                              className="gba-btn gba-btn-steel px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0"
                            >
                              BUY {effectiveCost(preset.shopCost)} DP
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : catSpec ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredItems.map((opt) => {
                  const owned = isClothingAvailable(catSpec.keyPrefix, opt, save, canonicalCosmetics);
                  const unlockOk = isCosmeticUnlocked(opt.unlockId, save, canonicalCosmetics);
                  const equipped = catSpec.getEquipped(save.player.appearance) === opt.id;
                  const previewing = catSpec.getEquipped(draftAppearance) === opt.id;
                  const req = opt.unlockId
                    ? COSMETIC_UNLOCKS.find((u) => u.id === opt.unlockId)?.requirementText
                    : undefined;
                  const defaultMat = getOptionDefaultMaterial(opt);

                  return (
                    <div
                      key={opt.id}
                      className={`border-2 p-2 flex items-center gap-2.5 ${
                        equipped
                          ? 'bg-[#fef9c3] border-[#ca8a04]'
                          : previewing
                            ? 'bg-[#dbeafe] border-[#2563eb]'
                            : 'bg-[#fbf9f2] border-[#1b2b4a]'
                      }`}
                    >
                      <div className="w-11 h-12 shrink-0 border border-[#1b2b4a] bg-[#0e1b36] flex items-center justify-center overflow-hidden">
                        <OverworldSpriteCanvas
                          appearance={catSpec.applyItem(draftAppearance, opt.id, selectedColor, selectedMaterial)}
                          direction={DIRS[dirIdx]}
                          frame={0}
                          scale={1}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold truncate">{opt.label}</div>
                        <div className="text-[10px] text-[#475569] truncate">
                          {unlockOk
                            ? `${opt.note} · ${getOptionRarity(opt)} · ${defaultMat}`
                            : req ?? 'Locked'}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              audio.cursor();
                              setDraftAppearance((prev) =>
                                normalizeAppearance(catSpec.applyItem(prev, opt.id, selectedColor, selectedMaterial))
                              );
                            }}
                            className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0"
                          >
                            PREVIEW
                          </button>
                          {!unlockOk ? (
                            <span className="text-[9px] font-bold text-[#64748b] flex items-center gap-1">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          ) : owned || !opt.shopCost ? (
                            <button
                              onClick={() =>
                                equipToPlayer(
                                  catSpec.applyItem(save.player.appearance, opt.id, selectedColor, selectedMaterial),
                                  `Equipped ${opt.label}!`
                                )
                              }
                              className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              {equipped && <Check className="w-2.5 h-2.5" />}
                              {equipped ? 'EQUIPPED' : 'EQUIP'}
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                const previewNext = normalizeAppearance(
                                  catSpec.applyItem(draftAppearance, opt.id, selectedColor, selectedMaterial)
                                );
                                setDraftAppearance(previewNext);
                                setConfirmItem({
                                  key: clothingItemKey(catSpec.keyPrefix, opt.id),
                                  label: opt.label,
                                  cost: effectiveCost(opt.shopCost!),
                                  apply: (base) => catSpec.applyItem(base, opt.id, selectedColor, selectedMaterial),
                                });
                              }}
                              className="gba-btn gba-btn-steel px-2 py-0.5 font-pixel text-[8px] whitespace-nowrap shrink-0"
                            >
                              BUY {effectiveCost(opt.shopCost)} DP
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* RIGHT FITTING ROOM MANNEQUIN */}
          <aside className="lg:col-span-4 border-t-2 lg:border-t-0 lg:border-l-2 border-[#1b2b4a] bg-[#0d1f47] text-white p-3 flex flex-col justify-between gap-3 overflow-y-auto">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-1">
                <span className="font-pixel text-[10px] text-[#fff0a8] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#fde047]" /> FITTING ROOM
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setPoseIdx((i) => (i + 1) % POSES.length);
                    }}
                    className="px-2 py-0.5 bg-[#1b356e] border border-[#60a5fa] font-pixel text-[8px] whitespace-nowrap"
                  >
                    {POSES[poseIdx].toUpperCase()}
                  </button>
                  <button
                    onClick={() => {
                      audio.cursor();
                      setDirIdx((i) => (i + 1) % 4);
                    }}
                    className="px-2 py-0.5 bg-[#1b356e] border border-[#60a5fa] font-pixel text-[8px] flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCw className="w-3 h-3" /> {DIRS[dirIdx].toUpperCase()}
                  </button>
                </div>
              </div>

              <div className="bg-[#08132b] border-2 border-[#5fa3ff] p-3 flex items-end justify-center gap-4">
                <DuelSpriteCanvas appearance={draftAppearance} pose={POSES[poseIdx]} scale={2.2} />
                <div className="flex flex-col items-center gap-2">
                  <div className="border-2 border-[#facc15] bg-[#0e1b36]">
                    <PortraitCanvas appearance={draftAppearance} size={64} />
                  </div>
                  <OverworldSpriteCanvas
                    appearance={draftAppearance}
                    direction={DIRS[dirIdx]}
                    frame={0}
                    scale={2}
                  />
                </div>
              </div>

              {catSpec?.supportsColor && (
                <div className="bg-[#0a1736] border border-[#4f8df2]/60 p-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-[8px] text-[#cfe4ff]">FABRIC DYE COLOR</span>
                    <label className="flex items-center gap-1 font-mono-num text-[9px] text-[#fff0a8] cursor-pointer">
                      <span>{selectedColor.toUpperCase()}</span>
                      <input
                        type="color"
                        value={selectedColor}
                        onChange={(e) => setSelectedColor(e.target.value)}
                        className="w-5 h-5 border border-[#60a5fa] bg-transparent cursor-pointer p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {CLOTHING_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        title={sw.label}
                        onClick={() => {
                          audio.cursor();
                          setSelectedColor(sw.hex);
                        }}
                        className={`w-5 h-5 border ${
                          selectedColor.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-[#fde047] ring-1 ring-white scale-110'
                            : 'border-[#0b1326]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                  {catSpec.pieceSlot && (
                    <div className="pt-1 border-t border-[#4f8df2]/35 space-y-1">
                      <div className="font-pixel text-[8px] text-[#cfe4ff]">MATERIAL FINISH</div>
                      <div className="flex flex-wrap gap-1">
                        {MATERIAL_FINISHES.map((mat) => (
                          <button
                            key={mat.id}
                            onClick={() => {
                              audio.cursor();
                              setSelectedMaterial(mat.id);
                              setDraftAppearance((prev) => ({
                                ...prev,
                                pieceMaterials: {
                                  ...(prev.pieceMaterials ?? {}),
                                  [catSpec.pieceSlot!]: mat.id,
                                },
                              }));
                            }}
                            className={`px-1.5 py-0.5 text-[9px] font-bold border ${
                              selectedMaterial === mat.id
                                ? 'bg-[#fde047] text-[#111827] border-[#fff7ad]'
                                : 'bg-[#08132b] text-[#cfe4ff] border-[#3b6ab8]'
                            }`}
                          >
                            {mat.label.split(' ').pop()}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {confirmItem && (
                <div className="bg-[#fef3c7] text-[#142342] border-2 border-[#ca8a04] p-2.5 space-y-2">
                  <div className="font-pixel text-[9px] text-[#92400e]">CONFIRM PURCHASE</div>
                  <div className="text-xs font-extrabold">{confirmItem.label}</div>
                  <div className="text-[11px]">
                    Price: <strong>{confirmItem.cost} DP</strong> · Your DP: <strong>{save.player.dp} DP</strong>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleBuyConfirm}
                      disabled={save.player.dp < confirmItem.cost}
                      className="gba-btn gba-btn-gold flex-1 py-1 font-pixel text-[9px] disabled:opacity-50"
                    >
                      CONFIRM BUY
                    </button>
                    <button
                      onClick={() => {
                        audio.cancel();
                        setConfirmItem(null);
                      }}
                      className="gba-btn gba-btn-cream px-3 py-1 font-pixel text-[9px]"
                    >
                      CANCEL
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5 pt-2 border-t border-[#3b6ab8]/50">
              <button
                onClick={() => {
                  const { sanitized, skipped } = sanitizeOwnedPreview(draftAppearance);
                  equipToPlayer(
                    sanitized,
                    skipped > 0
                      ? `Equipped owned preview parts (${skipped} unowned slot${skipped > 1 ? 's' : ''} kept as current).`
                      : 'Saved preview look to your Duelist!'
                  );
                }}
                className="gba-btn gba-btn-gold w-full py-2 font-pixel text-[9px]"
              >
                WEAR OWNED PREVIEW PARTS
              </button>
              <button
                onClick={() => {
                  audio.cancel();
                  setDraftAppearance(normalizeAppearance(save.player.appearance));
                  flash('Reset mannequin to current worn outfit.');
                }}
                className="gba-btn gba-btn-cream w-full py-1.5 font-pixel text-[9px]"
              >
                RESET MANNEQUIN
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
