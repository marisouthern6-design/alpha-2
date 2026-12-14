import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  GitCompare,
  Layers,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import type { SaveData } from '../types/game';
import {
  CARD_DB_STATS,
  type DeckDefinition,
  getCard,
  STARTER_DECKS,
  TCG_CARDS,
  type TcgCard,
} from '../data/tcgCards';
import {
  getActiveDeckId,
  loadCustomDecks,
  saveCustomDecks,
  setActiveDeckId,
} from '../systems/modeStorage';
import { ensureCanonicalFromExisting, seedStarterCardCollection } from '../systems/canonicalCharacter';
import {
  CardInspectModal,
  formatCardStatValue,
  getCardRankOrLevelText,
  PixelCard,
} from './PixelCard';
import {
  CAMPUS_EVENT_RULES,
  type CampusEventRuleId,
  checkDeckOwnership,
  computeDeckDiff,
  type DeckFormat,
  getCardBanlistTier,
  getMaxCopiesAllowed,
  validateCampusEventRule,
  validateDeckDefinition,
} from '../systems/deckValidation';
import {
  type CardBrowserFilterState,
  DEFAULT_CARD_FILTERS,
  filterAndSortCards,
} from '../systems/cardCatalogFilter';
import { CardFilterToolbar, CardPaginationBar } from './CardFilterToolbar';
import {
  type CreationDraftConfig,
  type StartingCardPolicyInfo,
  createBlankCreationDraftDeck,
  cloneStarterAsCreationDraft,
  getSpecialUnlockInfo,
  getStartingCardPolicy,
  getStartingEligibilityCounts,
  resolveCustomDeckAcePasscode,
  validateStartingCustomDeck,
} from '../systems/startingDeckPolicy';
import { CHARACTER_STARTER_DECKS } from '../data/tcgCards';
import { isExtraDeckCard } from '../systems/cardFrameTheme';
import { audio } from '../audio/sfx';

export type { CreationDraftConfig };

interface DeckBuilderProps {
  save?: SaveData | null;
  initialView?: 'deck' | 'album';
  creationDraft?: CreationDraftConfig;
  onClose: () => void;
  onActiveDeckChanged?: (deck: DeckDefinition) => void;
  onOpenBoardEditor?: () => void;
}

const DECK_CATALOG_PAGE_SIZE = 30;
const ALBUM_PAGE_SIZE = 32;

export function DeckBuilder({
  save,
  initialView = 'deck',
  creationDraft,
  onClose,
  onActiveDeckChanged,
  onOpenBoardEditor,
}: DeckBuilderProps) {
  const isCreationMode = Boolean(creationDraft);
  const [viewMode, setViewMode] = useState<'deck' | 'album'>(initialView);
  const [customDecks, setCustomDecks] = useState<DeckDefinition[]>(() => loadCustomDecks());
  const [activeId, setActiveId] = useState<string>(() => getActiveDeckId());
  const allDecks = useMemo(
    () => (creationDraft ? [creationDraft.draftDeck] : [...STARTER_DECKS, ...customDecks]),
    [creationDraft, customDecks]
  );

  const [selectedId, setSelectedId] = useState<string>(
    creationDraft ? creationDraft.draftDeck.id : activeId
  );
  const currentDeck = creationDraft
    ? creationDraft.draftDeck
    : allDecks.find((d) => d.id === selectedId) ?? allDecks[0];
  const currentSideDeck = useMemo(() => currentDeck.sideDeck ?? [], [currentDeck.sideDeck]);
  const isStarter = Boolean(currentDeck.isStarter) && !isCreationMode;
  const baselineDeckRef = useRef<{
    id: string;
    main: string[];
    extra: string[];
    side: string[];
  }>({
    id: currentDeck.id,
    main: [...currentDeck.mainDeck],
    extra: [...currentDeck.extraDeck],
    side: [...(currentDeck.sideDeck ?? [])],
  });

  // Unified Dual-Navigation Card Browser State (shared across Card Bank & Deck Builder)
  const [filters, setFilters] = useState<CardBrowserFilterState>(() => ({ ...DEFAULT_CARD_FILTERS }));
  const [page, setPage] = useState(0);
  const preSearchPageRef = useRef<number | null>(null);

  const [addTarget, setAddTarget] = useState<'main_extra' | 'side'>('main_extra');
  const [inspected, setInspected] = useState<TcgCard>(() =>
    getCard(
      creationDraft?.draftDeck.mainDeck[0] ??
        creationDraft?.draftDeck.acePasscode ??
        currentDeck.acePasscode
    )
  );
  const [zoomCard, setZoomCard] = useState<TcgCard | null>(null);
  const [deckFormat, setDeckFormat] = useState<DeckFormat>(creationDraft?.format ?? 'casual');
  const [eventRuleId, setEventRuleId] = useState<CampusEventRuleId>(
    creationDraft?.eventRuleId ?? 'standard'
  );
  const [showDiffDrawer, setShowDiffDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (baselineDeckRef.current.id !== currentDeck.id) {
      baselineDeckRef.current = {
        id: currentDeck.id,
        main: [...currentDeck.mainDeck],
        extra: [...currentDeck.extraDeck],
        side: [...(currentDeck.sideDeck ?? [])],
      };
    }
  }, [currentDeck.id, currentDeck.mainDeck, currentDeck.extraDeck, currentDeck.sideDeck]);

  useEffect(() => {
    if (isCreationMode) return;
    const prev = audio.getCurrentTrack();
    audio.startBgm('anime_cheerful');
    return () => {
      if (prev) audio.startBgm(prev);
    };
  }, [isCreationMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomCard) {
          audio.cancel();
          setZoomCard(null);
          return;
        }
        audio.cancel();
        if (creationDraft) {
          creationDraft.onCancelToCreator();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomCard, creationDraft, onClose]);

  const archetypes = useMemo(() => {
    const s = new Set(TCG_CARDS.map((c) => c.archetype).filter(Boolean));
    return ['ALL', ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, []);

  const monsterTypes = useMemo(() => {
    const s = new Set(
      TCG_CARDS.map((c) => c.monsterType).filter((x): x is string => Boolean(x))
    );
    return ['ALL', ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, []);

  const canonicalChar = useMemo(() => ensureCanonicalFromExisting(), []);
  const ownedMap = useMemo(
    () => save?.cardCollection ?? canonicalChar?.cardCollection ?? seedStarterCardCollection(),
    [save, canonicalChar]
  );

  const albumStats = useMemo(() => {
    const ownedUnique = TCG_CARDS.filter((c) => (ownedMap[c.passcode] ?? 0) > 0).length;
    const ownedCopies = Object.values(ownedMap).reduce((sum, n) => sum + Math.max(0, n), 0);
    return { ownedUnique, ownedCopies, total: TCG_CARDS.length };
  }, [ownedMap]);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const persistCustom = (next: DeckDefinition[]) => {
    setCustomDecks(next);
    saveCustomDecks(next);
  };

  const applyCreationDeckUpdate = (
    nextDeck: DeckDefinition,
    nextFmt: DeckFormat = deckFormat,
    nextRule: CampusEventRuleId = eventRuleId
  ) => {
    if (!creationDraft) return;
    creationDraft.onUpdateDraft(nextDeck, nextFmt, nextRule);
  };

  const updateDeckRecord = (updated: DeckDefinition) => {
    if (creationDraft) {
      applyCreationDeckUpdate({
        ...updated,
        acePasscode: resolveCustomDeckAcePasscode(updated),
      });
    } else {
      persistCustom(customDecks.map((d) => (d.id === currentDeck.id ? updated : d)));
    }
  };

  const updateFilters = (patch: Partial<CardBrowserFilterState>) => {
    preSearchPageRef.current = null;
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(0);
  };

  const handleSearchChange = (nextSearch: string) => {
    const hadSearch = filters.search.trim().length > 0;
    const hasSearch = nextSearch.trim().length > 0;

    if (!hadSearch && hasSearch) {
      preSearchPageRef.current = page;
      setPage(0);
    } else if (hadSearch && !hasSearch) {
      const restored = preSearchPageRef.current ?? 0;
      preSearchPageRef.current = null;
      setPage(restored);
    } else if (hasSearch) {
      setPage(0);
    }

    setFilters((prev) => ({ ...prev, search: nextSearch }));
  };

  const resetFilters = () => {
    audio.cursor();
    preSearchPageRef.current = null;
    setFilters({ ...DEFAULT_CARD_FILTERS });
    setPage(0);
  };

  const hasCollectionOwnership = !isCreationMode;
  const filteredCatalog = useMemo(
    () =>
      filterAndSortCards(
        TCG_CARDS,
        filters,
        hasCollectionOwnership ? ownedMap : undefined,
        deckFormat
      ),
    [filters, hasCollectionOwnership, ownedMap, deckFormat]
  );

  const creationPoolCounts = useMemo(
    () => getStartingEligibilityCounts(TCG_CARDS, deckFormat),
    [deckFormat]
  );

  const pageSize = viewMode === 'album' ? ALBUM_PAGE_SIZE : DECK_CATALOG_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageCards = useMemo(
    () => filteredCatalog.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [filteredCatalog, safePage, pageSize]
  );

  const handleDuplicate = (source: DeckDefinition) => {
    audio.confirm();
    const copy: DeckDefinition = {
      ...source,
      id: `custom_${Date.now()}`,
      name: `${source.name} (Copy)`,
      mainDeck: [...source.mainDeck],
      extraDeck: [...source.extraDeck],
      sideDeck: [...(source.sideDeck ?? [])],
      isStarter: false,
    };
    const next = [...customDecks, copy];
    persistCustom(next);
    setSelectedId(copy.id);
    flash(`Cloned "${source.name}" for editing!`);
  };

  const handleNewBlank = () => {
    audio.confirm();
    const fresh: DeckDefinition = {
      id: `custom_${Date.now()}`,
      name: `Custom Deck ${customDecks.length + 1}`,
      archetype: 'Custom',
      description: 'Player-built Duel Academy deck.',
      mainDeck: [],
      extraDeck: [],
      sideDeck: [],
      acePasscode: '46986414',
      isStarter: false,
    };
    persistCustom([...customDecks, fresh]);
    setSelectedId(fresh.id);
    flash('Created new blank deck!');
  };

  const handleDelete = (id: string) => {
    audio.cancel();
    const next = customDecks.filter((d) => d.id !== id);
    persistCustom(next);
    if (activeId === id) {
      setActiveId(STARTER_DECKS[0].id);
      setActiveDeckId(STARTER_DECKS[0].id);
      onActiveDeckChanged?.(STARTER_DECKS[0]);
    }
    setSelectedId(STARTER_DECKS[0].id);
    flash('Deleted custom deck.');
  };

  const handleRename = (name: string) => {
    if (isStarter) return;
    updateDeckRecord({ ...currentDeck, name });
  };

  const countInZone = (passcode: string) => ({
    main: currentDeck.mainDeck.filter((p) => p === passcode).length,
    extra: currentDeck.extraDeck.filter((p) => p === passcode).length,
    side: currentSideDeck.filter((p) => p === passcode).length,
  });

  const countInDeck = (passcode: string) => {
    const z = countInZone(passcode);
    return z.main + z.extra + z.side;
  };

  const handleAddCard = (card: TcgCard, explicitTarget?: 'main_extra' | 'side') => {
    if (isStarter) {
      flash('Clone this starter deck to customize it!');
      audio.cancel();
      return;
    }

    const totalUsed = countInDeck(card.passcode);
    if (isCreationMode) {
      const policy = getStartingCardPolicy(card, deckFormat);
      if (policy.classification === 'special_unlock') {
        flash(
          `Special Unlock (${policy.label}): ${card.name} — ${policy.unlockRequirement ?? policy.reason}`
        );
        audio.cancel();
        return;
      }
      if (policy.classification === 'banlist_restricted') {
        flash(
          `${card.name} is Forbidden under Competitive Retro Banlist (switch to Casual to include).`
        );
        audio.cancel();
        return;
      }
      if (totalUsed >= policy.maxStartingCopies) {
        flash(
          `Max ${policy.maxStartingCopies} cop${policy.maxStartingCopies === 1 ? 'y' : 'ies'} allowed for ${card.name} in ${deckFormat} format!`
        );
        audio.cancel();
        return;
      }
    } else {
      if (card.source === 'Anime') {
        flash('Anime-Exclusive cards are Special Showcase entries in Collection!');
        audio.cancel();
        return;
      }
      if (hasCollectionOwnership) {
        const ownedQty = Math.max(0, ownedMap[card.passcode] ?? 0);
        if (totalUsed >= ownedQty) {
          flash(
            ownedQty === 0
              ? `Not owned: ${card.name} is not in your collection yet!`
              : `Owned limit reached: you have ${ownedQty}x ${card.name}.`
          );
          audio.cancel();
          return;
        }
      }
      const maxCopies = getMaxCopiesAllowed(card.passcode, deckFormat);
      if (maxCopies === 0) {
        flash(`${card.name} is Forbidden in Competitive Banlist!`);
        audio.cancel();
        return;
      }
      if (totalUsed >= maxCopies) {
        flash(`Max ${maxCopies} cop${maxCopies === 1 ? 'y' : 'ies'} allowed in ${deckFormat} format!`);
        audio.cancel();
        return;
      }
    }

    const target = explicitTarget ?? addTarget;
    if (target === 'side') {
      if (currentSideDeck.length >= 15) {
        flash('Side Deck limit (15) reached!');
        audio.cancel();
        return;
      }
      audio.cardSnap();
      updateDeckRecord({
        ...currentDeck,
        sideDeck: [...currentSideDeck, card.passcode],
      });
      return;
    }

    const isExtra = isExtraDeckCard(card);
    if (isExtra && currentDeck.extraDeck.length >= 15) {
      flash('Extra Deck limit (15) reached!');
      audio.cancel();
      return;
    }
    if (!isExtra && currentDeck.mainDeck.length >= 60) {
      flash('Main Deck limit (60) reached!');
      audio.cancel();
      return;
    }

    audio.cardSnap();
    const updated: DeckDefinition = isExtra
      ? { ...currentDeck, extraDeck: [...currentDeck.extraDeck, card.passcode] }
      : { ...currentDeck, mainDeck: [...currentDeck.mainDeck, card.passcode] };
    updateDeckRecord(updated);
  };

  const handleRemoveCard = (passcode: string, zone: 'main' | 'extra' | 'side') => {
    if (isStarter) return;
    audio.cardSnap();
    const list =
      zone === 'extra'
        ? [...currentDeck.extraDeck]
        : zone === 'side'
          ? [...currentSideDeck]
          : [...currentDeck.mainDeck];
    const idx = list.indexOf(passcode);
    if (idx === -1) return;
    list.splice(idx, 1);
    const updated: DeckDefinition =
      zone === 'extra'
        ? { ...currentDeck, extraDeck: list }
        : zone === 'side'
          ? { ...currentDeck, sideDeck: list }
          : { ...currentDeck, mainDeck: list };
    updateDeckRecord(updated);
  };

  const creationPolicyValidation = useMemo(
    () =>
      isCreationMode
        ? validateStartingCustomDeck(currentDeck, deckFormat, eventRuleId)
        : null,
    [isCreationMode, currentDeck, deckFormat, eventRuleId]
  );

  const validation = useMemo(
    () => validateDeckDefinition(currentDeck, deckFormat),
    [currentDeck, deckFormat]
  );

  const eventRuleValidation = useMemo(
    () => validateCampusEventRule(currentDeck, eventRuleId),
    [currentDeck, eventRuleId]
  );

  const ownershipValidation = useMemo(() => {
    if (isCreationMode || isStarter) {
      return { valid: true, shortages: [], errors: [] as string[] };
    }
    return checkDeckOwnership(currentDeck, ownedMap);
  }, [isCreationMode, isStarter, currentDeck, ownedMap]);

  const deckDiff = useMemo(
    () =>
      computeDeckDiff(
        baselineDeckRef.current.main,
        baselineDeckRef.current.extra,
        currentDeck.mainDeck,
        currentDeck.extraDeck,
        baselineDeckRef.current.side,
        currentSideDeck
      ),
    [currentDeck.mainDeck, currentDeck.extraDeck, currentSideDeck]
  );

  const combinedErrors = useMemo(
    () =>
      creationPolicyValidation
        ? creationPolicyValidation.errors
        : [...validation.errors, ...eventRuleValidation.errors, ...ownershipValidation.errors],
    [
      creationPolicyValidation,
      validation.errors,
      eventRuleValidation.errors,
      ownershipValidation.errors,
    ]
  );

  const deckStats = useMemo(() => {
    let monsters = 0;
    let spells = 0;
    let traps = 0;
    for (const p of currentDeck.mainDeck) {
      const c = getCard(p);
      if (c.category === 'monster') monsters += 1;
      else if (c.category === 'spell') spells += 1;
      else traps += 1;
    }
    return { monsters, spells, traps, isLegal: combinedErrors.length === 0 };
  }, [currentDeck.mainDeck, combinedErrors.length]);

  const handleSetActive = () => {
    if (creationDraft) {
      if (combinedErrors.length > 0) {
        flash(combinedErrors[0] || 'Custom starting deck is incomplete or invalid!');
        audio.cancel();
        return;
      }
      audio.reward();
      const confirmed: DeckDefinition = {
        ...currentDeck,
        name: currentDeck.name.trim() || 'My Academy Deck',
        acePasscode: resolveCustomDeckAcePasscode(currentDeck),
        isStarter: false,
      };
      creationDraft.onConfirmDraft(confirmed, deckFormat, eventRuleId);
      return;
    }
    if (combinedErrors.length > 0) {
      flash(combinedErrors[0] || 'Deck failed validation!');
      audio.cancel();
      return;
    }
    audio.reward();
    setActiveId(currentDeck.id);
    setActiveDeckId(currentDeck.id);
    onActiveDeckChanged?.(currentDeck);
    flash(`Active Deck set: ${currentDeck.name}`);
  };

  const inspectedOwned = !isCreationMode ? Math.max(0, ownedMap[inspected.passcode] ?? 0) : null;
  const inspectedCreationPolicy: StartingCardPolicyInfo | null = isCreationMode
    ? getStartingCardPolicy(inspected, deckFormat)
    : null;
  const inspectedSpecialUnlock = getSpecialUnlockInfo(inspected);
  const inspectedDeckZones = countInZone(inspected.passcode);
  const inspectedDeckTotal =
    inspectedDeckZones.main + inspectedDeckZones.extra + inspectedDeckZones.side;

  return (
    <div className="fixed inset-0 z-50 bg-[#071022]/95 flex flex-col p-2 sm:p-4 overflow-hidden">
      <div className="gba-frame flex-1 min-h-0 flex flex-col overflow-hidden max-w-[1440px] w-full mx-auto">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-3 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet shrink-0" aria-hidden="true" />
            <span className="font-pixel text-[11px] sm:text-sm text-[#fff0a8] truncate">
              {isCreationMode
                ? `STARTING DECK BUILDER · ${creationDraft?.playerName || 'DUELIST'} · ${CARD_DB_STATS.totalAll} DM+GX CARDS`
                : viewMode === 'album'
                  ? `CARD BANK & ALBUM · ${albumStats.ownedUnique}/${albumStats.total} COLLECTED`
                  : `GX-ERA DECK MANAGER · ${CARD_DB_STATS.totalTcg} TCG + ${CARD_DB_STATS.totalAnime} ANIME`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {toast && (
              <span className="hidden md:inline font-pixel text-[10px] text-[#fef08a] bg-[#0f1d38] px-2.5 py-0.5 border border-[#e8b931]">
                ★ {toast}
              </span>
            )}
            <div className="flex items-center border-2 border-[#070c17] bg-[#0b1830] p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => {
                  audio.cursor();
                  setViewMode('deck');
                }}
                className={`px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap ${
                  viewMode === 'deck' ? 'bg-[#e8b931] text-[#142342]' : 'text-sky-100 hover:text-white'
                }`}
              >
                <Layers className="w-3 h-3" /> DECK EDITOR
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.pageFlip();
                  setViewMode('album');
                }}
                className={`px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap ${
                  viewMode === 'album' ? 'bg-[#e8b931] text-[#142342]' : 'text-sky-100 hover:text-white'
                }`}
              >
                <BookOpen className="w-3 h-3" /> CARD BANK
              </button>
            </div>
            {onOpenBoardEditor && !isCreationMode && (
              <button
                type="button"
                onClick={() => {
                  audio.cursor();
                  onOpenBoardEditor();
                }}
                className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
                title="Customize Duel Board & Playmats"
              >
                <Palette className="w-3 h-3 text-[#26568f]" /> BOARD STUDIO
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                audio.confirm();
                updateFilters({
                  artFilter: filters.artFilter === 'qc_sample' ? 'all' : 'qc_sample',
                });
              }}
              className={`gba-btn px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap ${
                filters.artFilter === 'qc_sample' ? 'gba-btn-gold' : 'gba-btn-cream'
              }`}
              title="Inspect Iconic GX Signature Cards"
            >
              <Sparkles className="w-3 h-3 text-[#b45309]" /> 10-CARD GX SAMPLE
            </button>
            <button
              type="button"
              onClick={() => {
                audio.cancel();
                if (creationDraft) {
                  creationDraft.onCancelToCreator();
                } else {
                  onClose();
                }
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[10px] flex items-center gap-1 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" /> {isCreationMode ? 'BACK TO CREATOR' : 'CLOSE'}
            </button>
          </div>
        </div>

        {/* Deck Selector Strip (Deck Editor Mode) */}
        {viewMode === 'deck' && !isCreationMode && (
          <div className="bg-[#e8e0c5] border-b-2 border-[#142342] px-3 py-1.5 flex flex-wrap items-center gap-1.5 shrink-0">
            {allDecks.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  audio.cursor();
                  setSelectedId(d.id);
                  setInspected(getCard(d.acePasscode));
                }}
                className={`px-2.5 py-1 font-pixel text-[9px] border-2 flex items-center gap-1 whitespace-nowrap ${
                  selectedId === d.id
                    ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                    : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd]'
                }`}
              >
                {activeId === d.id && <Check className="w-3 h-3 text-[#4ade80]" />}
                <span>{d.name}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={handleNewBlank}
              className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1 ml-auto whitespace-nowrap"
            >
              <Plus className="w-3 h-3" /> NEW DECK
            </button>
          </div>
        )}

        {/* Creation Mode Quick-Seed & Fair Policy Strip */}
        {viewMode === 'deck' && creationDraft && (
          <div className="bg-[#e8e0c5] border-b-2 border-[#142342] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-pixel text-[8px] text-[#1b3b66]">TEMPLATE:</span>
              {CHARACTER_STARTER_DECKS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    audio.confirm();
                    const seeded = cloneStarterAsCreationDraft(st.id);
                    applyCreationDeckUpdate(seeded);
                    setInspected(getCard(seeded.acePasscode));
                    flash(`Loaded template from ${st.starterTitle ?? st.name}`);
                  }}
                  className="px-2 py-0.5 bg-[#f7f3e3] hover:bg-[#dfe8f7] text-[#142342] border border-[#142342] font-pixel text-[7.5px] whitespace-nowrap"
                >
                  {st.starterTitle?.replace('Starter Deck: ', '') ?? st.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  audio.cancel();
                  applyCreationDeckUpdate(createBlankCreationDraftDeck());
                  flash('Cleared custom deck draft.');
                }}
                className="px-2 py-0.5 bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border border-[#991b1b] font-pixel text-[7.5px] whitespace-nowrap"
              >
                CLEAR DRAFT
              </button>
            </div>
            <div className="font-mono-num text-[10px] font-bold text-[#142342]">
              Starting Grant: {creationPolicyValidation?.grantedUniqueCount ?? 0} unique ·{' '}
              {creationPolicyValidation?.grantedTotalCopies ?? 0} copies
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT: Authentic GBA Card Inspector */}
          <aside className="hidden lg:flex w-[228px] shrink-0 bg-[#101c34] text-white border-r-2 border-[#142342] p-2.5 flex-col gap-2 overflow-y-auto">
            <div className="flex flex-col items-center gap-1.5">
              <PixelCard
                card={inspected}
                size="lg"
                onClick={() => {
                  audio.cursor();
                  setZoomCard(inspected);
                }}
              />
              <button
                type="button"
                onClick={() => {
                  audio.cursor();
                  setZoomCard(inspected);
                }}
                className="gba-btn gba-btn-cream px-2.5 py-0.5 font-pixel text-[8px] flex items-center gap-1"
              >
                <ZoomIn className="w-3 h-3" /> INSPECT DETAILS
              </button>
            </div>

            <div className="space-y-1 text-[10px] bg-[#0a1326] border border-[#2d4a7a] p-2">
              <div className="font-bold text-[#fff0a8] text-[11px] leading-tight">
                {inspected.name}
              </div>
              <div className="text-[9.5px] text-sky-300 font-semibold">
                {inspected.category === 'monster'
                  ? `${getCardRankOrLevelText(inspected)} · ${inspected.monsterType ?? 'Monster'} · ATK ${formatCardStatValue(inspected.atk, inspected.questionAtk)}${
                      inspected.frame === 'link'
                        ? ''
                        : ` / DEF ${formatCardStatValue(inspected.def, inspected.questionDef)}`
                    }`
                  : `${inspected.spellTrapKind ?? 'Normal'} ${inspected.category === 'spell' ? 'Spell' : 'Trap'}`}
              </div>

              <div className="border-t border-[#1e3561] pt-1 space-y-0.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Card ID</span>
                  <span className="font-mono-num text-[#fef08a]">{inspected.passcode}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Era · Release</span>
                  <span className="font-bold text-white">
                    {inspected.era ?? 'GX'} · {inspected.source ?? 'TCG'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Attribute</span>
                  <span className="font-bold">
                    {inspected.divineAttribute ? 'DIVINE' : inspected.attribute}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Archetype</span>
                  <span className="font-bold text-sky-200 truncate max-w-[115px] text-right">
                    {inspected.archetype}
                  </span>
                </div>
                {inspectedOwned !== null && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Owned Qty</span>
                    <span
                      className={`font-mono-num font-bold ${
                        inspectedOwned > 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      x{inspectedOwned}
                    </span>
                  </div>
                )}
                {inspectedCreationPolicy && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Starting Access</span>
                    <span
                      className={`font-bold text-right ${
                        inspectedCreationPolicy.classification === 'starting_available'
                          ? 'text-emerald-400'
                          : inspectedCreationPolicy.classification === 'banlist_restricted'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {inspectedCreationPolicy.label}
                    </span>
                  </div>
                )}
                {viewMode === 'deck' && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">In Deck</span>
                    <span className="font-mono-num font-bold text-[#fef08a]">
                      {inspectedDeckTotal} (M:{inspectedDeckZones.main} E:{inspectedDeckZones.extra} S:
                      {inspectedDeckZones.side})
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Duel Engine</span>
                  <span
                    className={
                      inspected.effectImplemented ? 'text-emerald-400 font-bold' : 'text-sky-300'
                    }
                  >
                    {inspected.effectImplemented ? 'PLAYABLE' : 'COLLECTION'}
                  </span>
                </div>
              </div>
            </div>

            {inspectedSpecialUnlock && (
              <div className="text-[9.5px] leading-snug bg-[#2b1a09] border border-[#d97706] text-[#fde68a] p-2">
                <div className="font-bold text-[#fbbf24]">
                  SPECIAL UNLOCK · {inspectedSpecialUnlock.category.toUpperCase()}
                </div>
                <div className="mt-0.5">{inspectedSpecialUnlock.unlockRequirement}</div>
              </div>
            )}

            <div className="text-[10px] text-slate-200 leading-snug bg-[#0a1326] border border-[#22395f] p-2 max-h-28 overflow-y-auto">
              {inspected.text}
            </div>

            {viewMode === 'album' && !isStarter && inspected.source !== 'Anime' && (
              <button
                type="button"
                onClick={() => handleAddCard(inspected, 'main_extra')}
                className="gba-btn gba-btn-gold w-full py-1.5 font-pixel text-[8.5px] flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" /> ADD TO {currentDeck.name.slice(0, 14).toUpperCase()}
              </button>
            )}
          </aside>

          {/* MOBILE / TABLET INSPECT BAR */}
          <div className="lg:hidden bg-[#101c34] text-white border-b-2 border-[#142342] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] font-bold truncate text-[#fff0a8]">
              {inspected.name}{' '}
              <span className="text-sky-300 font-normal">
                (
                {inspected.category === 'monster'
                  ? `Lv${inspected.level ?? '?'} A:${inspected.atk ?? '?'} D:${inspected.def ?? '?'}`
                  : inspected.spellTrapKind}
                {inspectedOwned !== null ? ` · Owned x${inspectedOwned}` : ''})
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                audio.cursor();
                setZoomCard(inspected);
              }}
              className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] flex items-center gap-1 shrink-0"
            >
              <ZoomIn className="w-3 h-3" /> INSPECT
            </button>
          </div>

          {/* MODE 1: MANUAL CARD BANK / ALBUM LIBRARY */}
          {viewMode === 'album' ? (
            <section className="flex-1 min-w-0 bg-[#f6f2e2] p-3 flex flex-col gap-2 overflow-hidden">
              {/* Top Collection Summary Bar */}
              <div className="gba-inset px-2.5 py-1.5 bg-[#efe9d4] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-pixel text-[9.5px] text-[#142342] bg-[#fef7dd] border-2 border-[#a67a12] px-2.5 py-1">
                    {`COLLECTION: ${albumStats.ownedUnique}/${albumStats.total} UNIQUE · ${albumStats.ownedCopies} COPIES`}
                  </span>
                  <span className="text-[10.5px] font-bold text-[#334155]">
                    Browse manually by page, A–Z index, category, attribute, star level, or search above.
                  </span>
                </div>
                {toast && (
                  <span className="md:hidden font-pixel text-[9px] text-[#92400e] bg-[#fef3c7] px-2 py-0.5 border border-[#d97706]">
                    ★ {toast}
                  </span>
                )}
              </div>

              {/* Unified Dual-Navigation Filter & Optional Search Toolbar */}
              <CardFilterToolbar
                filters={filters}
                defaultSort={DEFAULT_CARD_FILTERS.sortBy}
                archetypes={archetypes}
                monsterTypes={monsterTypes}
                hasSave={hasCollectionOwnership}
                totalMatched={filteredCatalog.length}
                currentPage={safePage}
                totalPages={totalPages}
                onUpdateFilters={updateFilters}
                onSearchChange={handleSearchChange}
                onResetFilters={resetFilters}
              />

              {/* Scrollable Card Bank Grid */}
              <div className="flex-1 min-h-0 overflow-y-auto gba-tech-stage p-3">
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-8 gap-2.5 content-start">
                  {pageCards.map((c) => {
                    const ownedCount = ownedMap[c.passcode] ?? 0;
                    const unowned = ownedCount <= 0;
                    const isSelected = inspected.passcode === c.passcode;
                    return (
                      <div
                        key={c.passcode}
                        onClick={() => {
                          audio.cursor();
                          setInspected(c);
                        }}
                        className={`group relative flex flex-col items-center gap-1 p-1.5 cursor-pointer transition-colors border ${
                          isSelected
                            ? 'bg-[#172c54] border-[#e8b931] ring-2 ring-[#e8b931]/60'
                            : 'bg-[#0a1428]/90 border-[#2d4a7a] hover:border-[#e8b931]'
                        }`}
                      >
                        <div className={unowned ? 'opacity-45 grayscale' : ''}>
                          <PixelCard
                            card={c}
                            size="sm"
                            onMouseEnter={() => setInspected(c)}
                            onClick={() => {
                              audio.cursor();
                              setInspected(c);
                            }}
                          />
                        </div>

                        <div className="w-full text-center text-[9.5px] font-semibold text-slate-100 truncate">
                          {c.name}
                        </div>

                        <div className="w-full flex items-center justify-between text-[8px] font-mono-num text-sky-300 px-0.5">
                          <span>{c.era ?? 'GX'}</span>
                          <span>
                            {c.category === 'monster' ? `★${c.level ?? '?'}` : c.spellTrapKind}
                          </span>
                        </div>

                        {/* Zoom / Open Full Details button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            audio.cursor();
                            setInspected(c);
                            setZoomCard(c);
                          }}
                          title="Open Full Card Details"
                          aria-label={`Inspect ${c.name}`}
                          className="opacity-80 group-hover:opacity-100 absolute top-1 left-1 bg-[#26568f] text-white border border-[#142342] p-0.5 hover:bg-[#3b82f6]"
                        >
                          <ZoomIn className="w-3 h-3" />
                        </button>

                        <span
                          className={`absolute top-1 right-1 font-pixel text-[8px] px-1 border ${
                            ownedCount > 0
                              ? 'bg-[#142342] text-[#fff0a8] border-[#e8b931]'
                              : 'bg-slate-800 text-slate-400 border-slate-600'
                          }`}
                          title={ownedCount > 0 ? `Owned: ${ownedCount}` : 'Unowned'}
                        >
                          {ownedCount > 0 ? `x${ownedCount}` : '0'}
                        </span>
                      </div>
                    );
                  })}
                  {pageCards.length === 0 && (
                    <div className="col-span-full text-center text-xs text-sky-200 py-10">
                      No cards match your current filters. Clear a filter above to keep browsing.
                    </div>
                  )}
                </div>
              </div>

              {/* Numbered Page Footer */}
              <CardPaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredCatalog.length}
                labelPrefix="Bank"
                onPageChange={setPage}
              />
            </section>
          ) : (
            <>
              {/* MODE 2: CUSTOM DECK BUILDER — CENTER ACTIVE DECK */}
              <section className="flex-1 min-w-0 bg-[#f6f2e2] border-r-2 border-[#142342] p-3 flex flex-col gap-2 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#d8cfa8] pb-2 shrink-0">
                  <div className="flex-1 min-w-[180px]">
                    {isStarter ? (
                      <div className="font-pixel text-xs text-[#1b3b66]">
                        {currentDeck.name}{' '}
                        <span className="text-[9px] text-[#64748b]">(STARTER · READ-ONLY)</span>
                      </div>
                    ) : (
                      <input
                        value={currentDeck.name}
                        onChange={(e) => handleRename(e.target.value)}
                        maxLength={28}
                        aria-label="Custom Deck Name"
                        className="bg-white border-2 border-[#142342] px-2 py-0.5 font-pixel text-xs text-[#142342] w-full max-w-[240px]"
                      />
                    )}
                    <div className="text-[10px] font-mono-num font-bold text-[#334155] mt-1 flex flex-wrap items-center gap-1.5">
                      <span>
                        Main: {currentDeck.mainDeck.length}/
                        {deckFormat === 'competitive' ? '40–60' : '20–60'} · Extra:{' '}
                        {currentDeck.extraDeck.length}/15 · Side: {currentSideDeck.length}/15 · M:
                        {deckStats.monsters} S:{deckStats.spells} T:{deckStats.traps}
                      </span>
                      <span
                        className={
                          combinedErrors.length === 0 ? 'text-emerald-700' : 'text-rose-700'
                        }
                        title={combinedErrors.join(' ')}
                      >
                        [
                        {combinedErrors.length === 0
                          ? 'LEGAL'
                          : `${combinedErrors.length} ISSUE${combinedErrors.length > 1 ? 'S' : ''}`}
                        ]
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          audio.cursor();
                          const nextFmt: DeckFormat =
                            deckFormat === 'casual' ? 'competitive' : 'casual';
                          setDeckFormat(nextFmt);
                          if (creationDraft) {
                            applyCreationDeckUpdate(currentDeck, nextFmt, eventRuleId);
                          }
                        }}
                        className={`px-1.5 py-0.5 font-pixel text-[7px] border ${
                          deckFormat === 'competitive'
                            ? 'bg-[#7c2d12] text-[#fef08a] border-[#142342]'
                            : 'bg-[#e2e8f0] text-[#142342] border-[#64748b]'
                        }`}
                        title="Toggle Casual (20-60) vs Competitive Retro Banlist (40-60)"
                      >
                        {deckFormat === 'competitive' ? 'FORMAT: RETRO BANLIST' : 'FORMAT: CASUAL'}
                      </button>
                      <select
                        value={eventRuleId}
                        onChange={(e) => {
                          audio.cursor();
                          const nextRule = e.target.value as CampusEventRuleId;
                          setEventRuleId(nextRule);
                          if (creationDraft) {
                            applyCreationDeckUpdate(currentDeck, deckFormat, nextRule);
                          }
                        }}
                        aria-label="Campus Event Format Rule"
                        className="px-1.5 py-0.5 font-pixel text-[7px] border border-[#142342] bg-[#fffdf4] text-[#142342]"
                        title="Test deck against Campus Event Format Rules"
                      >
                        {CAMPUS_EVENT_RULES.map((rule) => (
                          <option key={rule.id} value={rule.id}>
                            RULE: {rule.label.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                    {combinedErrors[0] && (
                      <div
                        className="text-[9.5px] font-bold text-rose-700 mt-0.5 truncate"
                        title={combinedErrors.join(' | ')}
                      >
                        ! {combinedErrors[0]}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        audio.pageFlip();
                        setShowDiffDrawer((v) => !v);
                      }}
                      className={`gba-btn px-2 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap ${
                        showDiffDrawer ? 'gba-btn-gold' : 'gba-btn-cream'
                      }`}
                      title="Inspect cards added/removed across Main, Extra & Side Deck"
                    >
                      <GitCompare className="w-3 h-3" /> DIFF ({deckDiff.length})
                    </button>
                    {!isCreationMode && (
                      <button
                        type="button"
                        onClick={() => handleDuplicate(currentDeck)}
                        className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap"
                        title="Clone deck to edit"
                      >
                        <Copy className="w-3 h-3" /> CLONE
                      </button>
                    )}
                    {!isStarter && !isCreationMode && (
                      <button
                        type="button"
                        onClick={() => handleDelete(currentDeck.id)}
                        aria-label="Delete custom deck"
                        className="gba-btn gba-btn-red px-2 py-1 font-pixel text-[9px] flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSetActive}
                      className={`gba-btn px-2.5 py-1 font-pixel text-[9px] whitespace-nowrap ${
                        isCreationMode
                          ? combinedErrors.length === 0
                            ? 'gba-btn-gold'
                            : 'gba-btn-cream opacity-80'
                          : activeId === currentDeck.id
                            ? 'gba-btn-steel text-[#fff0a8]'
                            : 'gba-btn-gold'
                      }`}
                    >
                      {isCreationMode
                        ? 'CONFIRM STARTING DECK'
                        : activeId === currentDeck.id
                          ? '★ ACTIVE'
                          : 'SET ACTIVE'}
                    </button>
                  </div>
                </div>

                {showDiffDrawer && (
                  <div className="bg-[#fffdf4] border-2 border-[#142342] p-2.5 space-y-1.5 shrink-0">
                    <div className="flex items-center justify-between">
                      <span className="font-pixel text-[8.5px] text-[#1b3b66]">
                        SESSION DECK DIFF (
                        {CAMPUS_EVENT_RULES.find((r) => r.id === eventRuleId)?.summary})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          baselineDeckRef.current = {
                            id: currentDeck.id,
                            main: [...currentDeck.mainDeck],
                            extra: [...currentDeck.extraDeck],
                            side: [...currentSideDeck],
                          };
                          setShowDiffDrawer(false);
                          flash('Snapshot updated to current deck!');
                        }}
                        className="underline text-[10px] font-bold text-[#26568f]"
                      >
                        Reset Snapshot
                      </button>
                    </div>
                    {deckDiff.length === 0 ? (
                      <div className="text-[11px] text-[#4b5a75]">
                        No changes yet since opening this deck.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                        {deckDiff.map((d) => (
                          <span
                            key={`${d.zone}_${d.passcode}`}
                            className={`px-1.5 py-0.5 border text-[10px] font-bold ${
                              d.delta > 0
                                ? 'bg-emerald-100 border-emerald-700 text-emerald-900'
                                : 'bg-rose-100 border-rose-700 text-rose-900'
                            }`}
                          >
                            {d.delta > 0 ? `+${d.delta}` : d.delta} {d.name} ({d.zone})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
                  {/* MAIN DECK */}
                  <div>
                    <div className="font-pixel text-[9px] text-[#1b3b66] mb-1">
                      MAIN DECK ({currentDeck.mainDeck.length}/
                      {deckFormat === 'competitive' ? '40–60' : '20–60'}){' '}
                      {!isStarter && '· CLICK TO REMOVE'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {currentDeck.mainDeck.map((code, idx) => {
                        const c = getCard(code);
                        return (
                          <PixelCard
                            key={`m_${idx}_${code}`}
                            card={c}
                            size="xs"
                            onMouseEnter={() => setInspected(c)}
                            onClick={() => handleRemoveCard(code, 'main')}
                          />
                        );
                      })}
                      {currentDeck.mainDeck.length === 0 && (
                        <div className="text-xs text-[#64748b] italic py-3">
                          Browse or search the Card Bank on the right and click cards to add them.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* EXTRA DECK */}
                  <div>
                    <div className="font-pixel text-[9px] text-[#581c87] mb-1">
                      EXTRA DECK — FUSION ({currentDeck.extraDeck.length}/15){' '}
                      {!isStarter && '· CLICK TO REMOVE'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {currentDeck.extraDeck.map((code, idx) => {
                        const c = getCard(code);
                        return (
                          <PixelCard
                            key={`e_${idx}_${code}`}
                            card={c}
                            size="xs"
                            onMouseEnter={() => setInspected(c)}
                            onClick={() => handleRemoveCard(code, 'extra')}
                          />
                        );
                      })}
                      {currentDeck.extraDeck.length === 0 && (
                        <div className="text-[11px] text-[#64748b] italic">No Fusion Monsters.</div>
                      )}
                    </div>
                  </div>

                  {/* SIDE DECK */}
                  <div className="pt-1 border-t border-[#d8cfa8]">
                    <div className="font-pixel text-[9px] text-[#0f5132] mb-1">
                      SIDE DECK ({currentSideDeck.length}/15){' '}
                      {!isStarter && '· CLICK TO REMOVE'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {currentSideDeck.map((code, idx) => {
                        const c = getCard(code);
                        return (
                          <div key={`s_${idx}_${code}`} className="relative">
                            <PixelCard
                              card={c}
                              size="xs"
                              onMouseEnter={() => setInspected(c)}
                              onClick={() => handleRemoveCard(code, 'side')}
                            />
                            {c.frame === 'fusion' && (
                              <span className="absolute -bottom-0.5 left-0 bg-[#581c87] text-white font-pixel text-[6px] px-0.5 border border-black">
                                EXT
                              </span>
                            )}
                          </div>
                        );
                      })}
                      {currentSideDeck.length === 0 && (
                        <div className="text-[11px] text-[#64748b] italic">
                          No Side Deck cards. Switch Target to Side Deck or click +S on any card.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* RIGHT: Dual-Navigation Card Bank Catalog */}
              <section className="w-full lg:w-[500px] xl:w-[550px] shrink-0 bg-[#ebe4cb] p-3 flex flex-col gap-2 overflow-hidden">
                {/* Target Zone & Collection Validation Strip */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[#dfd5b3] border border-[#142342] px-2 py-1 shrink-0">
                  <div className="flex items-center gap-1">
                    <span className="font-pixel text-[8px] text-[#142342]">ADD TO:</span>
                    <button
                      type="button"
                      onClick={() => {
                        audio.cursor();
                        setAddTarget('main_extra');
                      }}
                      className={`px-2 py-0.5 font-pixel text-[8px] border whitespace-nowrap ${
                        addTarget === 'main_extra'
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      MAIN / EXTRA
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audio.cursor();
                        setAddTarget('side');
                      }}
                      className={`px-2 py-0.5 font-pixel text-[8px] border whitespace-nowrap ${
                        addTarget === 'side'
                          ? 'bg-[#0f5132] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      SIDE DECK ({currentSideDeck.length}/15)
                    </button>
                  </div>
                  <span className="font-mono-num text-[9.5px] font-bold text-[#334155]">
                    {isCreationMode
                      ? `Full Pool: ${creationPoolCounts.startingAvailable}/${creationPoolCounts.total} Eligible`
                      : 'Shared Collection Enforced'}
                  </span>
                </div>

                {/* Unified Dual-Navigation Filter & Optional Search Toolbar */}
                <CardFilterToolbar
                  filters={filters}
                  defaultSort={DEFAULT_CARD_FILTERS.sortBy}
                  archetypes={archetypes}
                  monsterTypes={monsterTypes}
                  hasSave={!isCreationMode}
                  totalMatched={filteredCatalog.length}
                  currentPage={safePage}
                  totalPages={totalPages}
                  compact
                  onUpdateFilters={updateFilters}
                  onSearchChange={handleSearchChange}
                  onResetFilters={resetFilters}
                />

                {/* Paginated Scrollable Catalog Grid */}
                <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-5 gap-1.5 content-start pr-1">
                  {pageCards.map((c) => {
                    const used = countInDeck(c.passcode);
                    const policy = isCreationMode ? getStartingCardPolicy(c, deckFormat) : null;
                    const ownedQty =
                      !isCreationMode ? Math.max(0, ownedMap[c.passcode] ?? 0) : null;
                    const lockedOrUnowned =
                      (ownedQty !== null && ownedQty <= 0) ||
                      (policy !== null && policy.classification !== 'starting_available');
                    const tier = getCardBanlistTier(c.passcode);

                    return (
                      <div key={c.passcode} className="group relative flex flex-col items-center">
                        <div className={lockedOrUnowned ? 'opacity-45 grayscale' : ''}>
                          <PixelCard
                            card={c}
                            size="xs"
                            onMouseEnter={() => setInspected(c)}
                            onClick={() => {
                              setInspected(c);
                              handleAddCard(c);
                            }}
                          />
                        </div>

                        {/* Hover Inspect Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            audio.cursor();
                            setInspected(c);
                            setZoomCard(c);
                          }}
                          title="Inspect Card Details"
                          aria-label={`Inspect ${c.name}`}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute -top-1 -left-1 bg-[#26568f] text-white border border-[#142342] p-0.5 z-10"
                        >
                          <ZoomIn className="w-2.5 h-2.5" />
                        </button>

                        {/* Hover Quick-Add to Side Deck */}
                        {!isStarter &&
                          c.source !== 'Anime' &&
                          (!policy || policy.classification === 'starting_available') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspected(c);
                                handleAddCard(c, 'side');
                              }}
                              title="Quick-add copy to Side Deck"
                              aria-label={`Add ${c.name} to Side Deck`}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute top-4 -left-1 bg-[#0f5132] text-[#fff0a8] border border-[#142342] px-1 font-pixel text-[6px] z-10"
                            >
                              +S
                            </button>
                          )}

                        {/* Quantity / Ownership / Starting-Grant Badge */}
                        {(used > 0 || ownedQty !== null || policy !== null) && (
                          <span
                            className={`absolute -top-1 -right-1 font-mono-num text-[8px] font-bold px-1 border ${
                              used > 0
                                ? 'bg-[#142342] text-[#fef08a] border-[#e8b931]'
                                : policy?.classification === 'banlist_restricted'
                                  ? 'bg-[#7f1d1d] text-[#fecaca] border-[#ef4444]'
                                  : lockedOrUnowned
                                    ? 'bg-slate-800 text-amber-300 border-slate-600'
                                    : 'bg-[#064e3b] text-[#d1fae5] border-[#34d399]'
                            }`}
                            title={
                              policy
                                ? `${policy.label}: ${policy.unlockRequirement ?? policy.reason}`
                                : ownedQty !== null
                                  ? `In deck: ${used} / Owned: ${ownedQty}`
                                  : `In deck: ${used}`
                            }
                          >
                            {policy
                              ? policy.classification === 'starting_available'
                                ? used > 0
                                  ? `${used}/${policy.maxStartingCopies}`
                                  : `≤${policy.maxStartingCopies}`
                                : policy.classification === 'banlist_restricted'
                                  ? 'BAN'
                                  : 'UNLOCK'
                              : ownedQty !== null
                                ? used > 0
                                  ? `${used}/${ownedQty}`
                                  : `x${ownedQty}`
                                : `x${used}`}
                          </span>
                        )}

                        {tier !== 'unlimited' && (
                          <span
                            className={`absolute -bottom-0.5 right-0 font-pixel text-[6px] px-0.5 border border-black ${
                              tier === 'forbidden'
                                ? 'bg-[#dc2626] text-white'
                                : tier === 'limited'
                                  ? 'bg-[#d97706] text-black'
                                  : 'bg-[#0284c7] text-white'
                            }`}
                            title={`Retro Banlist: ${tier.replace('_', ' ').toUpperCase()}`}
                          >
                            {tier === 'forbidden' ? '0' : tier === 'limited' ? '1' : '2'}
                          </span>
                        )}
                        {c.source === 'Anime' && (
                          <span className="absolute -bottom-0.5 left-0 bg-[#6b21a8] text-white font-pixel text-[6px] px-0.5 border border-black">
                            ANM
                          </span>
                        )}
                      </div>
                    );
                  })}
                  {pageCards.length === 0 && (
                    <div className="col-span-full text-center text-xs text-[#64748b] py-8">
                      No cards match these filters.
                    </div>
                  )}
                </div>

                {/* Numbered Pagination Footer */}
                <CardPaginationBar
                  currentPage={safePage}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  totalItems={filteredCatalog.length}
                  labelPrefix="Showing"
                  onPageChange={setPage}
                />
              </section>
            </>
          )}
        </div>
      </div>

      {zoomCard && (
        <CardInspectModal
          card={zoomCard}
          save={save ?? undefined}
          format={deckFormat}
          onClose={() => {
            audio.cancel();
            setZoomCard(null);
          }}
        />
      )}
    </div>
  );
}
