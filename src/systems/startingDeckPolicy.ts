/**
 * Starting Custom Deck Policy & Draft Persistence for Character Creation.
 *
 * Explicit 3-Tier Classification:
 * A. STARTING DECK AVAILABLE (`classification: 'starting_available'`)
 *    - Freely selectable during Character Creation across ALL rarities (Common through Secret Rare)
 *      and ALL DM + GX card types (Normal, Effect, Fusion, Ritual Monsters; Normal, Quick-Play,
 *      Continuous, Equip, Field Spells; Normal, Continuous, Counter Traps).
 *    - Copy limits follow the active format rules (`casual` = up to 3x, `competitive` = Retro Banlist).
 *    - Selecting cards grants ONLY the finalized custom deck's cards to `save.cardCollection` on enroll.
 * B. SPECIAL UNLOCK (`classification: 'special_unlock'`)
 *    - Legendary / Story / Mythic / Anime-Exclusive cards that remain visible & inspectable in the
 *      Card Bank and Deck Builder with explicit progression unlock requirements, rather than freely
 *      granted on Day 1. Does NOT restrict entire archetypes or ordinary high-rarity cards.
 * C. RESTRICTED / FORBIDDEN (`classification: 'banlist_restricted'` or Banlist Limited/Semi-Limited)
 *    - Strictly governed by the active deck-building format (`RETRO_BANLIST_OVERRIDES`), kept completely
 *      separate from Special Unlocks.
 */

import {
  CARD_BY_PASSCODE,
  CHARACTER_STARTER_DECKS,
  type DeckDefinition,
  STARTER_DECKS,
  type TcgCard,
} from '../data/tcgCards';
import {
  type CampusEventRuleId,
  type DeckFormat,
  getCardBanlistTier,
  getMaxCopiesAllowed,
  validateCampusEventRule,
  validateDeckDefinition,
} from './deckValidation';

export type StartingCardEligibility = 'starter_grant' | 'gameplay_unlock' | 'anime_showcase';
export type StartingCardClassification =
  | 'starting_available'
  | 'special_unlock'
  | 'banlist_restricted';

export interface SpecialUnlockEntry {
  category:
    | 'Forbidden One (Exodia)'
    | 'Egyptian God'
    | 'Sacred Beast'
    | 'GX Story & Mythic Relic'
    | 'Anime-Exclusive';
  unlockRequirement: string;
  reason: string;
}

/**
 * Explicitly curated Legendary & Special Progression Unlocks.
 * Zero overlap with any of the Starter Decks; ordinary high-rarity cards and full archetypes stay unlocked.
 */
export const SPECIAL_UNLOCK_REGISTRY: Record<string, SpecialUnlockEntry> = {
  // ── 1. The Five Forbidden One Pieces + Exodia Mythic Evolutions ──
  '33396948': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Obsidian Temple Sanctum Secret Quest or Underground Shadow Duels / High-Rep Black Market',
    reason: 'Instant-win Forbidden One headpiece held back as a legendary progression milestone.',
  },
  '70903634': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Obsidian Temple B1 Rune Puzzle or Underground Black Market Vault',
    reason: 'Forbidden One sealed limb — iconic DM alternate-victory progression piece.',
  },
  '07902349': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Millennium Sandstone Ruins Relic Cache or Underground Black Market Vault',
    reason: 'Forbidden One sealed limb — iconic DM alternate-victory progression piece.',
  },
  '44519536': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Spirit Cavern Crystal Reliquary or Underground Black Market Vault',
    reason: 'Forbidden One sealed limb — iconic DM alternate-victory progression piece.',
  },
  '08124921': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Harbor Lighthouse Secret Cache or Underground Black Market Vault',
    reason: 'Forbidden One sealed limb — iconic DM alternate-victory progression piece.',
  },
  '12600382': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Defeat Shadow Pharaoh Echo in Millennium Sandstone Ruins',
    reason: 'Mythic Exodia boss evolution tied to Millennium Ruins progression.',
  },
  '13893596': {
    category: 'Forbidden One (Exodia)',
    unlockRequirement: 'Defeat Queen Camula (Eclipse) or complete Midnight Colosseum Gauntlet',
    reason: 'GX Season 3 Adrian Gecko Forbidden Beast boss unlocked via late-game Shadow challenges.',
  },

  // ── 2. Three Egyptian God Cards (DIVINE) ──
  '10000020': {
    category: 'Egyptian God',
    unlockRequirement: 'Defeat Shadow Pharaoh Echo & win World Championship Battle Royale Gauntlet',
    reason: 'Divine-Beast Egyptian God card reserved as an endgame World Circuit & Ruins trophy.',
  },
  '10000000': {
    category: 'Egyptian God',
    unlockRequirement: 'Defeat High Priest Seto-Rei & win Kaiba Dome Championship Classic',
    reason: 'Divine-Beast Egyptian God card reserved as a Sanctum & Kaiba Dome milestone.',
  },
  '10000010': {
    category: 'Egyptian God',
    unlockRequirement: 'Complete Story Chapter 6 Finale & unlock Millennium Sun Seal',
    reason: 'Divine-Beast Egyptian God card reserved as an Academy Grand Championship reward.',
  },

  // ── 3. Three Sacred Beasts + Armityle ──
  '06007213': {
    category: 'Sacred Beast',
    unlockRequirement: 'Chapter 5 Volcano Ridge Crisis or defeat Shadow Sovereign Vane (Shadow Sanctum)',
    reason: 'GX Season 1 Sacred Beast sealed beneath Duel Academy — earned via Shadow Sanctum / Chapter 5.',
  },
  '32491822': {
    category: 'Sacred Beast',
    unlockRequirement: 'Chapter 5 Volcano Ridge Crisis or defeat Shadow Sovereign Vane (Shadow Sanctum)',
    reason: 'GX Season 1 Sacred Beast sealed beneath Duel Academy — earned via Shadow Sanctum / Chapter 5.',
  },
  '69890967': {
    category: 'Sacred Beast',
    unlockRequirement: 'Chapter 5 Volcano Ridge Crisis or defeat Shadow Sovereign Vane (Shadow Sanctum)',
    reason: 'GX Season 1 Sacred Beast sealed beneath Duel Academy — earned via Shadow Sanctum / Chapter 5.',
  },
  '43378048': {
    category: 'Sacred Beast',
    unlockRequirement: 'Clear Shadow Sovereign Secret Championship in Underground Shadow Caldera',
    reason: '10,000-ATK Phantasm fusion of all three Sacred Beasts unlocked after conquering Shadow Sanctum.',
  },

  // ── 4. Designated GX Story-Arc Bosses & Mythic Anime Relics ──
  '48130397': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Complete Chapter 6 Academy Finale or win Shadow Invitational Tag-Team Cup',
    reason: 'Supreme King & Yubel arc dimension-fusing relic unlocked during climax progression.',
  },
  '78371393': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Defeat Queen Camula (Eclipse) in Shadow Caldera Sanctum (1000+ Underground Rep)',
    reason: 'Spirit partner & Season 3 climax boss earned through Shadow Sanctum mastery.',
  },
  '04779091': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Defeat Queen Camula (Eclipse) or Shadow Caldera Reliquary Pack',
    reason: 'Evolved Yubel climax form tied to late-game Shadow progression.',
  },
  '31764700': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Clear World Championship Battle Royale Gauntlet (Platinum Elite+)',
    reason: 'Final Yubel nightmare ascension unlocked via elite championship circuits.',
  },
  '79856792': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Complete Bounty "Operation: Caldera Ember" or reach 500 Underground Rep',
    reason: 'Jesse Anderson Ultimate Crystal Beast dragon earned via S-Rank Bounty / Black Market.',
  },
  '79407975': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Shadow Caldera Reliquary Pack or Shadow Sovereign Vane Bounty',
    reason: 'Corrupted Dark Dimension counterpart to Rainbow Dragon earned in Shadow content.',
  },
  '05126490': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Complete Chapter 6 Grand Championship Finale vs. Kaiser Zane',
    reason: 'Jaden & Yubel union boss earned upon completing the main Duel Academy campaign.',
  },
  '31111109': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Win Grandmaster Vaelen Championship Rematch or reach King of Games Division',
    reason: 'Ultimate Neos fusion finale card unlocked at championship endgame.',
  },
  '48179391': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Uncover Abyssal Ruins & Shadow Sanctum Forbidden Vault Secrets',
    reason: 'Mythic Waking the Dragons relic kept outside Day-1 starter builds.',
  },
  '01784686': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Misty Spirit Isle Tide Altar Quest (Siren Asteria)',
    reason: 'Legendary Dragon Spell tied to secret island exploration.',
  },
  '11082056': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Abandoned Lab Prototype Vault Trial (Director Voss)',
    reason: 'Legendary Dragon Spell tied to secret lab exploration.',
  },
  '46232525': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Obsidian Temple B2 Sanctum Trial (High Priest Seto-Rei)',
    reason: 'Legendary Dragon Spell tied to Obsidian Temple exploration.',
  },
  '89397517': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Collect 3+ Secret Island Artifacts in Exploration Log',
    reason: 'Legendary Knights culmination spell awarded to master explorers.',
  },
  '60417395': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Defeat Nightshroud in Chapter 3 (Abandoned Dorm Interior)',
    reason: 'Final Darkness boss card tied directly to Shadow Rider arc defeat.',
  },
  '65192027': {
    category: 'GX Story & Mythic Relic',
    unlockRequirement: 'Defeat Shadow Sovereign Vane or Underground Black Market (700+ Rep)',
    reason: 'Apex Underground DARK Dragon ace earned through high-stakes Underground syndicate ranks.',
  },
};

export interface StartingCardPolicyInfo {
  eligibility: StartingCardEligibility;
  classification: StartingCardClassification;
  maxStartingCopies: number;
  label: string;
  reason: string;
  unlockRequirement?: string;
}

const DRAFT_STORAGE_KEY = 'duelist_unbound_cc_deck_draft_v1';

export function getSpecialUnlockInfo(card: TcgCard): SpecialUnlockEntry | null {
  if (card.source === 'Anime') {
    return {
      category: 'Anime-Exclusive',
      unlockRequirement: card.character
        ? `GX Anime Archive Showcase · Featured Duelist: ${card.character}`
        : 'GX Anime-Exclusive Showcase Archive',
      reason: 'Anime-Exclusive card preserved for inspection & story lore showcase (non-TCG deck slot).',
    };
  }
  return SPECIAL_UNLOCK_REGISTRY[card.passcode] ?? null;
}

export function getStartingCardPolicy(
  card: TcgCard,
  format: DeckFormat = 'casual'
): StartingCardPolicyInfo {
  const special = getSpecialUnlockInfo(card);
  if (special) {
    if (card.source === 'Anime') {
      return {
        eligibility: 'anime_showcase',
        classification: 'special_unlock',
        maxStartingCopies: 0,
        label: 'SPECIAL UNLOCK · ANIME',
        reason: special.reason,
        unlockRequirement: special.unlockRequirement,
      };
    }
    return {
      eligibility: 'gameplay_unlock',
      classification: 'special_unlock',
      maxStartingCopies: 0,
      label: `SPECIAL UNLOCK · ${special.category.toUpperCase()}`,
      reason: special.reason,
      unlockRequirement: special.unlockRequirement,
    };
  }

  const tier = getCardBanlistTier(card.passcode);
  const maxCopies = getMaxCopiesAllowed(card.passcode, format);

  if (maxCopies === 0) {
    return {
      eligibility: 'starter_grant',
      classification: 'banlist_restricted',
      maxStartingCopies: 0,
      label: 'FORBIDDEN (BANLIST)',
      reason:
        'Prohibited under Competitive Retro Banlist rules (0 copies). Switch to Casual format or pick another card.',
    };
  }

  const banTag =
    format === 'competitive' && tier !== 'unlimited'
      ? tier === 'limited'
        ? ' · LIMITED 1X'
        : ' · SEMI-LIMITED 2X'
      : '';

  return {
    eligibility: 'starter_grant',
    classification: 'starting_available',
    maxStartingCopies: maxCopies,
    label: `STARTING AVAILABLE (MAX ${maxCopies})${banTag}`,
    reason:
      format === 'competitive' && tier !== 'unlimited'
        ? `Available in custom starting decks up to ${maxCopies}x under Competitive Retro Banlist; granted on enrollment.`
        : `Available in custom starting decks (all rarities & card types) up to ${maxCopies}x; granted on enrollment.`,
  };
}

export function getStartingEligibilityCounts(
  cards: TcgCard[],
  format: DeckFormat = 'casual'
): {
  total: number;
  startingAvailable: number;
  specialUnlockTcg: number;
  specialUnlockAnime: number;
  banlistForbidden: number;
} {
  let startingAvailable = 0;
  let specialUnlockTcg = 0;
  let specialUnlockAnime = 0;
  let banlistForbidden = 0;
  for (const c of cards) {
    const p = getStartingCardPolicy(c, format);
    if (p.classification === 'starting_available') {
      startingAvailable += 1;
    } else if (p.classification === 'banlist_restricted') {
      banlistForbidden += 1;
    } else if (c.source === 'Anime') {
      specialUnlockAnime += 1;
    } else {
      specialUnlockTcg += 1;
    }
  }
  return {
    total: cards.length,
    startingAvailable,
    specialUnlockTcg,
    specialUnlockAnime,
    banlistForbidden,
  };
}

export interface StartingCustomDeckValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
  formatErrors: string[];
  eventErrors: string[];
  eligibilityErrors: string[];
  grantedCollection: Record<string, number>;
  grantedUniqueCount: number;
  grantedTotalCopies: number;
}

export function validateStartingCustomDeck(
  deck: Pick<DeckDefinition, 'name' | 'mainDeck' | 'extraDeck' | 'sideDeck'>,
  format: DeckFormat = 'casual',
  eventRuleId: CampusEventRuleId = 'standard'
): StartingCustomDeckValidation {
  const deckCheck = validateDeckDefinition(deck, format);
  const eventCheck = validateCampusEventRule(deck, eventRuleId);
  const eligibilityErrors: string[] = [];

  if (!deck.name.trim()) {
    eligibilityErrors.push('Please enter a name for your custom starting deck.');
  }

  const allCodes = [...deck.mainDeck, ...deck.extraDeck, ...(deck.sideDeck ?? [])];
  const counts: Record<string, number> = {};
  for (const code of allCodes) {
    counts[code] = (counts[code] ?? 0) + 1;
  }

  const grantedCollection: Record<string, number> = {};
  for (const [code, cnt] of Object.entries(counts)) {
    const card = CARD_BY_PASSCODE[code];
    if (!card) continue;
    const policy = getStartingCardPolicy(card, format);
    if (policy.classification === 'special_unlock') {
      eligibilityErrors.push(
        `Special Unlock: "${card.name}" (${policy.label}) cannot be placed in a starting deck — ${policy.unlockRequirement ?? policy.reason}`
      );
      continue;
    }
    if (policy.classification === 'banlist_restricted') {
      eligibilityErrors.push(
        `Banlist: "${card.name}" is Forbidden under the active ${format} rules.`
      );
      continue;
    }
    if (cnt > policy.maxStartingCopies) {
      eligibilityErrors.push(
        `Copy Limit: "${card.name}" allows at most ${policy.maxStartingCopies}x in ${format} format (found ${cnt}x).`
      );
      continue;
    }
    grantedCollection[code] = cnt;
  }

  const warnings = [...deckCheck.warnings];
  const hasPolymerizationOrGate = deck.mainDeck.some((code) => {
    const n = CARD_BY_PASSCODE[code]?.name ?? '';
    return (
      n === 'Polymerization' ||
      n === 'Miracle Fusion' ||
      n === 'Power Bond' ||
      n === 'Fusion Gate' ||
      n === 'Metamorphosis'
    );
  });
  if (deck.extraDeck.length > 0 && !hasPolymerizationOrGate) {
    warnings.push(
      'Tip: Your Extra Deck has Fusion Monsters — consider adding Polymerization, Miracle Fusion, or Power Bond.'
    );
  }

  const errors = [...deckCheck.errors, ...eventCheck.errors, ...eligibilityErrors];
  const grantedTotalCopies = Object.values(grantedCollection).reduce((sum, n) => sum + n, 0);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    formatErrors: deckCheck.errors,
    eventErrors: eventCheck.errors,
    eligibilityErrors,
    grantedCollection,
    grantedUniqueCount: Object.keys(grantedCollection).length,
    grantedTotalCopies,
  };
}

export function resolveCustomDeckAcePasscode(deck: Pick<DeckDefinition, 'mainDeck' | 'extraDeck' | 'acePasscode'>): string {
  const candidates = [...deck.extraDeck, ...deck.mainDeck];
  if (deck.acePasscode && candidates.includes(deck.acePasscode) && CARD_BY_PASSCODE[deck.acePasscode]) {
    return deck.acePasscode;
  }
  let bestCode = candidates[0] ?? '21844576';
  let bestScore = -1;
  for (const code of candidates) {
    const c = CARD_BY_PASSCODE[code];
    if (!c) continue;
    const score = c.category === 'monster' ? (c.atk ?? 0) + (c.level ?? 0) * 50 : 10;
    if (score > bestScore) {
      bestScore = score;
      bestCode = c.passcode;
    }
  }
  return bestCode;
}

export function createBlankCreationDraftDeck(): DeckDefinition {
  return {
    id: 'cc_custom_draft',
    name: 'My Academy Deck',
    archetype: 'Custom',
    description: 'Custom starting deck crafted at Duel Academy enrollment.',
    mainDeck: [],
    extraDeck: [],
    sideDeck: [],
    acePasscode: '21844576',
    isStarter: false,
  };
}

export function cloneStarterAsCreationDraft(starterId: string): DeckDefinition {
  const base =
    CHARACTER_STARTER_DECKS.find((d) => d.id === starterId) ??
    STARTER_DECKS.find((d) => d.id === starterId) ??
    CHARACTER_STARTER_DECKS[0];
  return {
    id: 'cc_custom_draft',
    name: `Custom ${base.name}`.slice(0, 28),
    archetype: base.archetype,
    description: `Custom starting deck adapted from ${base.starterTitle ?? base.name}.`,
    mainDeck: [...base.mainDeck],
    extraDeck: [...base.extraDeck],
    sideDeck: [...(base.sideDeck ?? [])],
    acePasscode: base.acePasscode,
    isStarter: false,
  };
}

export interface CreationDeckDraftState {
  mode: 'starter' | 'custom';
  selectedStarterDeckId: string;
  customDraftDeck: DeckDefinition;
  format: DeckFormat;
  eventRuleId: CampusEventRuleId;
}

export interface CreationDraftConfig {
  draftDeck: DeckDefinition;
  format: DeckFormat;
  eventRuleId: CampusEventRuleId;
  playerName?: string;
  onUpdateDraft: (
    nextDeck: DeckDefinition,
    format: DeckFormat,
    eventRuleId: CampusEventRuleId
  ) => void;
  onConfirmDraft: (
    confirmedDeck: DeckDefinition,
    format: DeckFormat,
    eventRuleId: CampusEventRuleId
  ) => void;
  onCancelToCreator: () => void;
}

export function loadCreationDeckDraft(): CreationDeckDraftState {
  const fallbackStarterId = CHARACTER_STARTER_DECKS[3]?.id ?? CHARACTER_STARTER_DECKS[0].id;
  const fallback: CreationDeckDraftState = {
    mode: 'starter',
    selectedStarterDeckId: fallbackStarterId,
    customDraftDeck: createBlankCreationDraftDeck(),
    format: 'casual',
    eventRuleId: 'standard',
  };
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CreationDeckDraftState>;
    const validStarterId = CHARACTER_STARTER_DECKS.some((d) => d.id === parsed.selectedStarterDeckId)
      ? (parsed.selectedStarterDeckId as string)
      : fallbackStarterId;
    const draft = parsed.customDraftDeck;
    const safeDraft: DeckDefinition = draft
      ? {
          id: 'cc_custom_draft',
          name: typeof draft.name === 'string' ? draft.name : 'My Academy Deck',
          archetype: typeof draft.archetype === 'string' ? draft.archetype : 'Custom',
          description:
            typeof draft.description === 'string'
              ? draft.description
              : 'Custom starting deck crafted at Duel Academy enrollment.',
          mainDeck: Array.isArray(draft.mainDeck)
            ? draft.mainDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p]))
            : [],
          extraDeck: Array.isArray(draft.extraDeck)
            ? draft.extraDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p]))
            : [],
          sideDeck: Array.isArray(draft.sideDeck)
            ? draft.sideDeck.filter((p) => Boolean(CARD_BY_PASSCODE[p]))
            : [],
          acePasscode:
            typeof draft.acePasscode === 'string' && CARD_BY_PASSCODE[draft.acePasscode]
              ? draft.acePasscode
              : '21844576',
          isStarter: false,
        }
      : fallback.customDraftDeck;
    return {
      mode: parsed.mode === 'custom' ? 'custom' : 'starter',
      selectedStarterDeckId: validStarterId,
      customDraftDeck: safeDraft,
      format: parsed.format === 'competitive' ? 'competitive' : 'casual',
      eventRuleId: parsed.eventRuleId ?? 'standard',
    };
  } catch {
    return fallback;
  }
}

export function saveCreationDeckDraft(state: CreationDeckDraftState): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function clearCreationDeckDraft(): void {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
