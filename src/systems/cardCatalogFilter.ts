import {
  CARD_BY_PASSCODE,
  QC_SAMPLE_PASSCODES,
  type CardAttribute,
  type CardEra,
  type CardSource,
  type SpellTrapKind,
  type TcgCard,
} from '../data/tcgCards';
import { type DeckFormat, getCardBanlistTier } from './deckValidation';
import { getStartingCardPolicy } from './startingDeckPolicy';

export type CardBrowserCategory =
  | 'all'
  | 'monster'
  | 'normal'
  | 'effect'
  | 'fusion'
  | 'ritual'
  | 'spell'
  | 'trap';

export type CardBrowserAttribute = 'ALL' | 'DIVINE' | CardAttribute;

export type CardBrowserSpellTrapKind = 'ALL' | SpellTrapKind;

export type CardBrowserPolicyFilter =
  | 'ALL'
  | 'starting_eligible'
  | 'special_unlock'
  | 'limited_semi'
  | 'forbidden';

export type CardBrowserOwnership = 'all' | 'owned' | 'unowned';

export type CardBrowserArtFilter = 'all' | 'custom' | 'qc_sample' | 'later_anime' | 'playable';

export type CardBrowserSort =
  | 'name_asc'
  | 'name_desc'
  | 'playable_first'
  | 'atk_desc'
  | 'def_desc'
  | 'level_desc'
  | 'level_asc'
  | 'owned_desc'
  | 'category';

export interface CardBrowserFilterState {
  search: string;
  letter: string; // 'ALL' | 'A'..'Z' | '#'
  category: CardBrowserCategory;
  spellTrapKind: CardBrowserSpellTrapKind;
  attribute: CardBrowserAttribute;
  monsterType: string; // 'ALL' or exact monsterType
  levelFilter: string; // 'ALL' | '1-4' | '5-6' | '7+' | '1'..'12'
  atkMin: string;
  atkMax: string;
  defMin: string;
  defMax: string;
  archetype: string; // 'ALL' or exact archetype
  era: 'ALL' | CardEra;
  source: 'ALL' | CardSource;
  policyFilter: CardBrowserPolicyFilter;
  ownership: CardBrowserOwnership;
  artFilter: CardBrowserArtFilter;
  sortBy: CardBrowserSort;
}

export const DEFAULT_CARD_FILTERS: CardBrowserFilterState = {
  search: '',
  letter: 'ALL',
  category: 'all',
  spellTrapKind: 'ALL',
  attribute: 'ALL',
  monsterType: 'ALL',
  levelFilter: 'ALL',
  atkMin: '',
  atkMax: '',
  defMin: '',
  defMax: '',
  archetype: 'ALL',
  era: 'ALL',
  source: 'ALL',
  policyFilter: 'ALL',
  ownership: 'all',
  artFilter: 'all',
  sortBy: 'name_asc',
};

export const BROWSER_INDEX_LETTERS: string[] = [
  'ALL',
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  '#',
];

export const CATEGORY_LABELS: Record<CardBrowserCategory, string> = {
  all: 'All',
  monster: 'Monsters',
  normal: 'Normal',
  effect: 'Effect',
  fusion: 'Fusion',
  ritual: 'Ritual',
  spell: 'Spell',
  trap: 'Trap',
};

export const SPELL_TRAP_KIND_OPTIONS: Array<{ value: CardBrowserSpellTrapKind; label: string }> = [
  { value: 'ALL', label: 'S/T Subtype: All' },
  { value: 'Normal', label: 'Normal S/T' },
  { value: 'Quick-Play', label: 'Quick-Play Spell' },
  { value: 'Continuous', label: 'Continuous S/T' },
  { value: 'Equip', label: 'Equip Spell' },
  { value: 'Field', label: 'Field Spell' },
  { value: 'Counter', label: 'Counter Trap' },
  { value: 'Ritual', label: 'Ritual Spell' },
];

export const POLICY_FILTER_LABELS: Record<CardBrowserPolicyFilter, string> = {
  ALL: 'Access / Rules: All',
  starting_eligible: 'Starting Deck Available',
  special_unlock: 'Special Unlocks & Anime',
  limited_semi: 'Banlist: Limited / Semi-Ltd',
  forbidden: 'Banlist: Forbidden (0x)',
};

export const SORT_LABELS: Record<CardBrowserSort, string> = {
  name_asc: 'Name A → Z',
  name_desc: 'Name Z → A',
  playable_first: 'Duel-Ready First',
  atk_desc: 'ATK High → Low',
  def_desc: 'DEF High → Low',
  level_desc: 'Level High → Low',
  level_asc: 'Level Low → High',
  owned_desc: 'Owned Qty High → Low',
  category: 'Card Category',
};

export const LEVEL_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: 'Star Lv: All' },
  { value: '1-4', label: 'Lv 1–4 (No Tribute)' },
  { value: '5-6', label: 'Lv 5–6 (1 Tribute)' },
  { value: '7+', label: 'Lv 7+ (2+ Tributes)' },
  ...Array.from({ length: 12 }, (_, idx) => {
    const lv = String(idx + 1);
    return { value: lv, label: `Level ${lv} ★` };
  }),
];

const CATEGORY_SORT_RANK: Record<string, number> = {
  normal: 1,
  effect: 2,
  ritual: 3,
  fusion: 4,
  synchro: 5,
  xyz: 6,
  link: 7,
  spell: 8,
  trap: 9,
};

function matchesLetter(name: string, letter: string): boolean {
  if (letter === 'ALL') return true;
  const first = (name.trim()[0] ?? '').toUpperCase();
  if (letter === '#') {
    return first.length > 0 && !/^[A-Z]$/.test(first);
  }
  return first === letter;
}

function matchesLevel(card: TcgCard, levelFilter: string): boolean {
  if (levelFilter === 'ALL') return true;
  if (card.category !== 'monster') return false;
  const lv = card.rank ?? card.level;
  if (typeof lv !== 'number') return false;
  if (levelFilter === '1-4') return lv >= 1 && lv <= 4;
  if (levelFilter === '5-6') return lv >= 5 && lv <= 6;
  if (levelFilter === '7+') return lv >= 7;
  const target = Number(levelFilter);
  return Number.isFinite(target) && lv === target;
}

function matchesCategory(card: TcgCard, category: CardBrowserCategory): boolean {
  if (category === 'all') return true;
  if (category === 'monster') return card.category === 'monster';
  if (category === 'normal') return card.frame === 'normal';
  if (category === 'effect') return card.frame === 'effect';
  if (category === 'fusion') return card.frame === 'fusion';
  if (category === 'ritual') return card.frame === 'ritual';
  if (category === 'spell') return card.category === 'spell';
  if (category === 'trap') return card.category === 'trap';
  return true;
}

function matchesAttribute(card: TcgCard, attribute: CardBrowserAttribute): boolean {
  if (attribute === 'ALL') return true;
  if (attribute === 'DIVINE') return Boolean(card.divineAttribute);
  return !card.divineAttribute && card.attribute === attribute;
}

function matchesStatRange(
  statVal: number | undefined,
  isQuestion: boolean | undefined,
  category: TcgCard['category'],
  minStr: string,
  maxStr: string
): boolean {
  const cleanMin = minStr.trim();
  const cleanMax = maxStr.trim();
  if (!cleanMin && !cleanMax) return true;
  if (category !== 'monster') return false;
  if (isQuestion || typeof statVal !== 'number') return false;
  if (cleanMin !== '') {
    const minNum = Number(cleanMin);
    if (Number.isFinite(minNum) && statVal < minNum) return false;
  }
  if (cleanMax !== '') {
    const maxNum = Number(cleanMax);
    if (Number.isFinite(maxNum) && statVal > maxNum) return false;
  }
  return true;
}

function matchesPolicyFilter(
  card: TcgCard,
  policyFilter: CardBrowserPolicyFilter,
  format: DeckFormat
): boolean {
  if (policyFilter === 'ALL') return true;
  const policy = getStartingCardPolicy(card, format);
  if (policyFilter === 'starting_eligible') {
    return policy.classification === 'starting_available';
  }
  if (policyFilter === 'special_unlock') {
    return policy.classification === 'special_unlock';
  }
  const tier = getCardBanlistTier(card.passcode);
  if (policyFilter === 'limited_semi') {
    return tier === 'limited' || tier === 'semi_limited';
  }
  if (policyFilter === 'forbidden') {
    return tier === 'forbidden';
  }
  return true;
}

export function cardMatchesSearch(card: TcgCard, rawSearch: string): boolean {
  const q = rawSearch.trim().toLowerCase();
  if (!q) return true;
  if (card.name.toLowerCase().includes(q)) return true;
  if (card.passcode.toLowerCase().includes(q)) return true;
  if (card.archetype.toLowerCase().includes(q)) return true;
  if ((card.monsterType ?? '').toLowerCase().includes(q)) return true;
  if ((card.spellTrapKind ?? '').toLowerCase().includes(q)) return true;
  if ((card.character ?? '').toLowerCase().includes(q)) return true;
  if (card.text.toLowerCase().includes(q)) return true;
  return false;
}

export function filterAndSortCards(
  cards: TcgCard[],
  filters: CardBrowserFilterState,
  ownedMap?: Record<string, number>,
  format: DeckFormat = 'casual'
): TcgCard[] {
  const baseCards: TcgCard[] =
    filters.artFilter === 'qc_sample'
      ? QC_SAMPLE_PASSCODES.map((id) => CARD_BY_PASSCODE[id]).filter((c): c is TcgCard => Boolean(c))
      : cards;

  const filtered = baseCards.filter((card) => {
    if (filters.artFilter === 'custom' && card.artStatus !== 'custom') return false;
    if (filters.artFilter === 'later_anime' && !card.laterAnimePrint) return false;
    if (filters.artFilter === 'playable' && !card.effectImplemented) return false;
    if (filters.era !== 'ALL' && card.era !== filters.era) return false;
    if (filters.source !== 'ALL' && card.source !== filters.source) return false;
    if (!matchesAttribute(card, filters.attribute)) return false;
    if (filters.monsterType !== 'ALL' && card.monsterType !== filters.monsterType) return false;
    if (!matchesLevel(card, filters.levelFilter)) return false;
    if (!matchesCategory(card, filters.category)) return false;
    if (filters.spellTrapKind !== 'ALL' && card.spellTrapKind !== filters.spellTrapKind) return false;
    if (
      !matchesStatRange(
        card.atk,
        card.questionAtk,
        card.category,
        filters.atkMin,
        filters.atkMax
      )
    ) {
      return false;
    }
    if (
      !matchesStatRange(
        card.def,
        card.questionDef,
        card.category,
        filters.defMin,
        filters.defMax
      )
    ) {
      return false;
    }
    if (!matchesPolicyFilter(card, filters.policyFilter, format)) return false;
    if (filters.archetype !== 'ALL' && card.archetype !== filters.archetype) return false;
    if (!matchesLetter(card.name, filters.letter)) return false;
    if (filters.ownership !== 'all' && ownedMap) {
      const ownedQty = ownedMap[card.passcode] ?? 0;
      if (filters.ownership === 'owned' && ownedQty <= 0) return false;
      if (filters.ownership === 'unowned' && ownedQty > 0) return false;
    }
    if (!cardMatchesSearch(card, filters.search)) return false;
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'playable_first': {
        const aPlay = a.effectImplemented ? 0 : 1;
        const bPlay = b.effectImplemented ? 0 : 1;
        if (aPlay !== bPlay) return aPlay - bPlay;
        return a.name.localeCompare(b.name);
      }
      case 'atk_desc': {
        const aIsMon = a.category === 'monster' ? 0 : 1;
        const bIsMon = b.category === 'monster' ? 0 : 1;
        if (aIsMon !== bIsMon) return aIsMon - bIsMon;
        const aAtk = a.atk ?? -1;
        const bAtk = b.atk ?? -1;
        if (bAtk !== aAtk) return bAtk - aAtk;
        return a.name.localeCompare(b.name);
      }
      case 'def_desc': {
        const aIsMon = a.category === 'monster' ? 0 : 1;
        const bIsMon = b.category === 'monster' ? 0 : 1;
        if (aIsMon !== bIsMon) return aIsMon - bIsMon;
        const aDef = a.def ?? -1;
        const bDef = b.def ?? -1;
        if (bDef !== aDef) return bDef - aDef;
        return a.name.localeCompare(b.name);
      }
      case 'level_desc': {
        const aIsMon = a.category === 'monster' ? 0 : 1;
        const bIsMon = b.category === 'monster' ? 0 : 1;
        if (aIsMon !== bIsMon) return aIsMon - bIsMon;
        const aLv = a.rank ?? a.level ?? -1;
        const bLv = b.rank ?? b.level ?? -1;
        if (bLv !== aLv) return bLv - aLv;
        return a.name.localeCompare(b.name);
      }
      case 'level_asc': {
        const aIsMon = a.category === 'monster' ? 0 : 1;
        const bIsMon = b.category === 'monster' ? 0 : 1;
        if (aIsMon !== bIsMon) return aIsMon - bIsMon;
        const aLv = a.rank ?? a.level ?? 99;
        const bLv = b.rank ?? b.level ?? 99;
        if (aLv !== bLv) return aLv - bLv;
        return a.name.localeCompare(b.name);
      }
      case 'owned_desc': {
        const aOwned = ownedMap?.[a.passcode] ?? 0;
        const bOwned = ownedMap?.[b.passcode] ?? 0;
        if (bOwned !== aOwned) return bOwned - aOwned;
        return a.name.localeCompare(b.name);
      }
      case 'category': {
        const aRank = CATEGORY_SORT_RANK[a.frame] ?? 99;
        const bRank = CATEGORY_SORT_RANK[b.frame] ?? 99;
        if (aRank !== bRank) return aRank - bRank;
        return a.name.localeCompare(b.name);
      }
      case 'name_asc':
      default:
        return a.name.localeCompare(b.name);
    }
  });

  return sorted;
}

export interface ActiveFilterDescriptor {
  key: keyof CardBrowserFilterState | 'atkRange' | 'defRange';
  label: string;
  resetPatch: Partial<CardBrowserFilterState>;
}

export function getActiveFilterDescriptors(
  filters: CardBrowserFilterState,
  defaultSort: CardBrowserSort = DEFAULT_CARD_FILTERS.sortBy
): ActiveFilterDescriptor[] {
  const chips: ActiveFilterDescriptor[] = [];

  if (filters.search.trim()) {
    chips.push({
      key: 'search',
      label: `Search: "${filters.search.trim()}"`,
      resetPatch: { search: '' },
    });
  }
  if (filters.letter !== 'ALL') {
    chips.push({
      key: 'letter',
      label: `Index: ${filters.letter === '#' ? '0-9 / Symbol' : filters.letter}`,
      resetPatch: { letter: 'ALL' },
    });
  }
  if (filters.category !== 'all') {
    chips.push({
      key: 'category',
      label: `Category: ${CATEGORY_LABELS[filters.category]}`,
      resetPatch: { category: 'all' },
    });
  }
  if (filters.spellTrapKind !== 'ALL') {
    chips.push({
      key: 'spellTrapKind',
      label: `S/T Type: ${filters.spellTrapKind}`,
      resetPatch: { spellTrapKind: 'ALL' },
    });
  }
  if (filters.era !== 'ALL') {
    chips.push({
      key: 'era',
      label: `Era: ${filters.era}`,
      resetPatch: { era: 'ALL' },
    });
  }
  if (filters.attribute !== 'ALL') {
    chips.push({
      key: 'attribute',
      label: `Attr: ${filters.attribute}`,
      resetPatch: { attribute: 'ALL' },
    });
  }
  if (filters.monsterType !== 'ALL') {
    chips.push({
      key: 'monsterType',
      label: `Type: ${filters.monsterType}`,
      resetPatch: { monsterType: 'ALL' },
    });
  }
  if (filters.levelFilter !== 'ALL') {
    const lvLabel =
      filters.levelFilter === '1-4' || filters.levelFilter === '5-6' || filters.levelFilter === '7+'
        ? `Lv ${filters.levelFilter}`
        : `Level ${filters.levelFilter}`;
    chips.push({
      key: 'levelFilter',
      label: lvLabel,
      resetPatch: { levelFilter: 'ALL' },
    });
  }
  if (filters.atkMin.trim() || filters.atkMax.trim()) {
    const minLbl = filters.atkMin.trim() || '0';
    const maxLbl = filters.atkMax.trim() || '∞';
    chips.push({
      key: 'atkRange',
      label: `ATK: ${minLbl}–${maxLbl}`,
      resetPatch: { atkMin: '', atkMax: '' },
    });
  }
  if (filters.defMin.trim() || filters.defMax.trim()) {
    const minLbl = filters.defMin.trim() || '0';
    const maxLbl = filters.defMax.trim() || '∞';
    chips.push({
      key: 'defRange',
      label: `DEF: ${minLbl}–${maxLbl}`,
      resetPatch: { defMin: '', defMax: '' },
    });
  }
  if (filters.archetype !== 'ALL') {
    chips.push({
      key: 'archetype',
      label: `Archetype: ${filters.archetype}`,
      resetPatch: { archetype: 'ALL' },
    });
  }
  if (filters.policyFilter !== 'ALL') {
    chips.push({
      key: 'policyFilter',
      label: POLICY_FILTER_LABELS[filters.policyFilter],
      resetPatch: { policyFilter: 'ALL' },
    });
  }
  if (filters.source !== 'ALL') {
    chips.push({
      key: 'source',
      label: `Release: ${filters.source === 'TCG' ? 'Official TCG' : 'Anime Only'}`,
      resetPatch: { source: 'ALL' },
    });
  }
  if (filters.ownership !== 'all') {
    chips.push({
      key: 'ownership',
      label: filters.ownership === 'owned' ? 'Owned Only' : 'Unowned Only',
      resetPatch: { ownership: 'all' },
    });
  }
  if (filters.artFilter !== 'all') {
    chips.push({
      key: 'artFilter',
      label:
        filters.artFilter === 'qc_sample'
          ? '10-Card GX Sample'
          : filters.artFilter === 'later_anime'
            ? 'Later-Printed Anime'
            : filters.artFilter === 'playable'
              ? 'Duel-Ready Cards'
              : 'Featured Signatures',
      resetPatch: { artFilter: 'all' },
    });
  }
  if (filters.sortBy !== defaultSort) {
    chips.push({
      key: 'sortBy',
      label: `Sort: ${SORT_LABELS[filters.sortBy]}`,
      resetPatch: { sortBy: defaultSort },
    });
  }

  return chips;
}

export function getPageWindow(
  currentPage: number,
  totalPages: number,
  maxVisible = 5
): Array<number | 'ellipsis'> {
  if (totalPages <= 1) return [0];
  if (totalPages <= maxVisible + 2) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  const pages: Array<number | 'ellipsis'> = [0];
  const half = Math.floor(maxVisible / 2);
  let start = Math.max(1, currentPage - half);
  let end = Math.min(totalPages - 2, currentPage + half);

  if (currentPage <= half + 1) {
    start = 1;
    end = Math.min(totalPages - 2, maxVisible);
  } else if (currentPage >= totalPages - half - 2) {
    end = totalPages - 2;
    start = Math.max(1, totalPages - 1 - maxVisible);
  }

  if (start > 1) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 2) pages.push('ellipsis');
  pages.push(totalPages - 1);

  return pages;
}
