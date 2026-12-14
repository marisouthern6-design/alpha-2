import { CARD_BY_PASSCODE, type DeckDefinition } from '../data/tcgCards';
import { RETRO_BANLIST_OVERRIDES } from '../engine/cardScriptRuntime';
import { isExtraDeckCard } from './cardFrameTheme';

export type DeckFormat = 'casual' | 'competitive';
export type BanlistTier = 'forbidden' | 'limited' | 'semi_limited' | 'unlimited';

export interface DeckValidationResult {
  valid: boolean;
  format: DeckFormat;
  errors: string[];
  warnings: string[];
  mainCount: number;
  extraCount: number;
  sideCount: number;
  counts: Record<string, number>;
}

export function getCardBanlistTier(passcode: string): BanlistTier {
  const override = RETRO_BANLIST_OVERRIDES[passcode];
  if (override === 'Forbidden') return 'forbidden';
  if (override === 'Limited') return 'limited';
  if (override === 'Semi-Limited') return 'semi_limited';
  const card = CARD_BY_PASSCODE[passcode];
  if (card?.banlist === 'Forbidden') return 'forbidden';
  if (card?.banlist === 'Limited') return 'limited';
  if (card?.banlist === 'Semi-Limited') return 'semi_limited';
  return 'unlimited';
}

export function getMaxCopiesAllowed(passcode: string, format: DeckFormat): number {
  if (format === 'casual') return 3;
  const tier = getCardBanlistTier(passcode);
  if (tier === 'forbidden') return 0;
  if (tier === 'limited') return 1;
  if (tier === 'semi_limited') return 2;
  return 3;
}

export function validateDeckDefinition(
  deck: Pick<DeckDefinition, 'mainDeck' | 'extraDeck' | 'sideDeck'>,
  format: DeckFormat = 'casual'
): DeckValidationResult {
  const main = Array.isArray(deck.mainDeck) ? deck.mainDeck : [];
  const extra = Array.isArray(deck.extraDeck) ? deck.extraDeck : [];
  const side = Array.isArray(deck.sideDeck) ? deck.sideDeck : [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const counts: Record<string, number> = {};

  const minMain = format === 'competitive' ? 40 : 20;
  const maxMain = 60;
  const maxExtra = 15;
  const maxSide = 15;

  if (main.length < minMain) {
    errors.push(`Main Deck needs at least ${minMain} cards for ${format} play (currently ${main.length}).`);
  }
  if (main.length > maxMain) {
    errors.push(`Main Deck exceeds maximum of ${maxMain} cards (currently ${main.length}).`);
  }
  if (extra.length > maxExtra) {
    errors.push(`Extra Deck exceeds maximum of ${maxExtra} cards (currently ${extra.length}).`);
  }
  if (side.length > maxSide) {
    errors.push(`Side Deck exceeds maximum of ${maxSide} cards (currently ${side.length}).`);
  }

  for (const passcode of main) {
    const card = CARD_BY_PASSCODE[passcode];
    if (!card) {
      errors.push(`Unknown card passcode "${passcode}" in Main Deck.`);
      continue;
    }
    if (isExtraDeckCard(card)) {
      errors.push(`${card.name} is an Extra Deck Monster (${card.frame.toUpperCase()}) and must be in the Extra Deck.`);
    }
    if (card.source === 'Anime') {
      errors.push(`${card.name} is an Anime-only showcase card and cannot be placed in a playable deck.`);
    }
    counts[passcode] = (counts[passcode] ?? 0) + 1;
  }

  for (const passcode of extra) {
    const card = CARD_BY_PASSCODE[passcode];
    if (!card) {
      errors.push(`Unknown card passcode "${passcode}" in Extra Deck.`);
      continue;
    }
    if (!isExtraDeckCard(card)) {
      errors.push(`${card.name} cannot be placed in the Extra Deck.`);
    }
    if (card.source === 'Anime') {
      errors.push(`${card.name} is an Anime-only showcase card and cannot be placed in a playable deck.`);
    }
    counts[passcode] = (counts[passcode] ?? 0) + 1;
  }

  for (const passcode of side) {
    const card = CARD_BY_PASSCODE[passcode];
    if (!card) {
      errors.push(`Unknown card passcode "${passcode}" in Side Deck.`);
      continue;
    }
    if (card.source === 'Anime') {
      errors.push(`${card.name} is an Anime-only showcase card and cannot be placed in a Side Deck.`);
    }
    counts[passcode] = (counts[passcode] ?? 0) + 1;
  }

  for (const [passcode, count] of Object.entries(counts)) {
    const card = CARD_BY_PASSCODE[passcode];
    const label = card?.name ?? passcode;
    if (count > 3) {
      errors.push(`${label} exceeds the 3-copy deck limit (${count}x across Main/Extra/Side).`);
    }
    if (format === 'competitive') {
      const maxAllowed = getMaxCopiesAllowed(passcode, 'competitive');
      if (count > maxAllowed) {
        const tierLabel =
          maxAllowed === 0 ? 'Forbidden' : maxAllowed === 1 ? 'Limited (1x)' : 'Semi-Limited (2x)';
        errors.push(`${label} violates Retro Banlist: ${tierLabel}, found ${count}x.`);
      }
    } else {
      const maxComp = getMaxCopiesAllowed(passcode, 'competitive');
      if (count > maxComp) {
        warnings.push(`${label} (${count}x) exceeds Competitive Retro limit (${maxComp}x).`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    format,
    errors,
    warnings,
    mainCount: main.length,
    extraCount: extra.length,
    sideCount: side.length,
    counts,
  };
}

export interface OwnershipShortage {
  passcode: string;
  name: string;
  needed: number;
  owned: number;
}

export function checkDeckOwnership(
  deck: Pick<DeckDefinition, 'mainDeck' | 'extraDeck' | 'sideDeck'>,
  cardCollection: Record<string, number>
): { valid: boolean; shortages: OwnershipShortage[]; errors: string[] } {
  const neededCounts: Record<string, number> = {};
  for (const code of [...deck.mainDeck, ...deck.extraDeck, ...(deck.sideDeck ?? [])]) {
    neededCounts[code] = (neededCounts[code] ?? 0) + 1;
  }
  const shortages: OwnershipShortage[] = [];
  const errors: string[] = [];

  for (const [passcode, needed] of Object.entries(neededCounts)) {
    const owned = Math.max(0, cardCollection[passcode] ?? 0);
    if (needed > owned) {
      const name = CARD_BY_PASSCODE[passcode]?.name ?? passcode;
      shortages.push({ passcode, name, needed, owned });
      errors.push(
        owned === 0
          ? `Ownership: ${name} is not owned in your collection (${needed}x in deck).`
          : `Ownership: ${name} uses ${needed}x, but only ${owned}x owned.`
      );
    }
  }

  return { valid: shortages.length === 0, shortages, errors };
}

export type CampusEventRuleId =
  | 'standard'
  | 'singleton'
  | 'low_level_cap'
  | 'mono_attribute';

export const CAMPUS_EVENT_RULES: Array<{
  id: CampusEventRuleId;
  label: string;
  summary: string;
}> = [
  { id: 'standard', label: 'Standard', summary: 'Normal format legality only.' },
  {
    id: 'singleton',
    label: 'Campus Singleton',
    summary: 'Max 1 copy of every card across Main, Extra & Side Deck.',
  },
  {
    id: 'low_level_cap',
    label: 'Rookie Lv<=4 Cap',
    summary: 'All Main Deck Monsters must be Level 4 or lower.',
  },
  {
    id: 'mono_attribute',
    label: 'Mono-Attribute Cup',
    summary: 'All Monsters in Main Deck must share a single Attribute.',
  },
];

export function validateCampusEventRule(
  deck: Pick<DeckDefinition, 'mainDeck' | 'extraDeck' | 'sideDeck'>,
  ruleId: CampusEventRuleId
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (ruleId === 'standard') return { valid: true, errors };

  if (ruleId === 'singleton') {
    const counts: Record<string, number> = {};
    for (const p of [...deck.mainDeck, ...deck.extraDeck, ...(deck.sideDeck ?? [])]) {
      counts[p] = (counts[p] ?? 0) + 1;
    }
    for (const [p, cnt] of Object.entries(counts)) {
      if (cnt > 1) {
        const name = CARD_BY_PASSCODE[p]?.name ?? p;
        errors.push(`Singleton rule: ${name} has ${cnt} copies (max 1).`);
      }
    }
  } else if (ruleId === 'low_level_cap') {
    for (const p of deck.mainDeck) {
      const card = CARD_BY_PASSCODE[p];
      if (card?.category === 'monster' && (card.level ?? 4) > 4) {
        errors.push(`Lv<=4 Cap: ${card.name} is Level ${card.level}.`);
      }
    }
  } else if (ruleId === 'mono_attribute') {
    const attrs = new Set<string>();
    for (const p of deck.mainDeck) {
      const card = CARD_BY_PASSCODE[p];
      if (card?.category === 'monster' && card.attribute) {
        attrs.add(card.attribute);
      }
    }
    if (attrs.size > 1) {
      errors.push(`Mono-Attribute Cup: Found ${Array.from(attrs).join(', ')} — pick 1 attribute.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export interface DeckDiffEntry {
  passcode: string;
  name: string;
  delta: number;
  zone: 'main' | 'extra' | 'side';
}

export function computeDeckDiff(
  baseMain: string[],
  baseExtra: string[],
  curMain: string[],
  curExtra: string[],
  baseSide: string[] = [],
  curSide: string[] = []
): DeckDiffEntry[] {
  const diffs: DeckDiffEntry[] = [];
  const tally = (list: string[]) => {
    const map: Record<string, number> = {};
    for (const c of list) map[c] = (map[c] ?? 0) + 1;
    return map;
  };
  const mBase = tally(baseMain);
  const mCur = tally(curMain);
  for (const code of new Set([...Object.keys(mBase), ...Object.keys(mCur)])) {
    const delta = (mCur[code] ?? 0) - (mBase[code] ?? 0);
    if (delta !== 0) {
      diffs.push({
        passcode: code,
        name: CARD_BY_PASSCODE[code]?.name ?? code,
        delta,
        zone: 'main',
      });
    }
  }
  const eBase = tally(baseExtra);
  const eCur = tally(curExtra);
  for (const code of new Set([...Object.keys(eBase), ...Object.keys(eCur)])) {
    const delta = (eCur[code] ?? 0) - (eBase[code] ?? 0);
    if (delta !== 0) {
      diffs.push({
        passcode: code,
        name: CARD_BY_PASSCODE[code]?.name ?? code,
        delta,
        zone: 'extra',
      });
    }
  }
  const sBase = tally(baseSide);
  const sCur = tally(curSide);
  for (const code of new Set([...Object.keys(sBase), ...Object.keys(sCur)])) {
    const delta = (sCur[code] ?? 0) - (sBase[code] ?? 0);
    if (delta !== 0) {
      diffs.push({
        passcode: code,
        name: CARD_BY_PASSCODE[code]?.name ?? code,
        delta,
        zone: 'side',
      });
    }
  }
  return diffs;
}
