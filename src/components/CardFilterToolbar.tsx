import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCcw, Search, X } from 'lucide-react';
import { CARD_DB_STATS } from '../data/tcgCards';
import {
  BROWSER_INDEX_LETTERS,
  type CardBrowserArtFilter,
  type CardBrowserAttribute,
  type CardBrowserCategory,
  type CardBrowserFilterState,
  type CardBrowserOwnership,
  type CardBrowserPolicyFilter,
  type CardBrowserSort,
  type CardBrowserSpellTrapKind,
  CATEGORY_LABELS,
  getActiveFilterDescriptors,
  getPageWindow,
  LEVEL_FILTER_OPTIONS,
  POLICY_FILTER_LABELS,
  SORT_LABELS,
  SPELL_TRAP_KIND_OPTIONS,
} from '../systems/cardCatalogFilter';
import { audio } from '../audio/sfx';

interface CardFilterToolbarProps {
  filters: CardBrowserFilterState;
  defaultSort: CardBrowserSort;
  archetypes: string[];
  monsterTypes: string[];
  hasSave: boolean;
  totalMatched: number;
  currentPage: number;
  totalPages: number;
  compact?: boolean;
  onUpdateFilters: (patch: Partial<CardBrowserFilterState>) => void;
  onSearchChange: (value: string) => void;
  onResetFilters: () => void;
}

const CATEGORIES: CardBrowserCategory[] = [
  'all',
  'monster',
  'normal',
  'effect',
  'fusion',
  'ritual',
  'spell',
  'trap',
];

const ATTRIBUTES: CardBrowserAttribute[] = [
  'ALL',
  'LIGHT',
  'DARK',
  'FIRE',
  'WATER',
  'EARTH',
  'WIND',
  'DIVINE',
  'SPELL',
  'TRAP',
];

export function CardFilterToolbar({
  filters,
  defaultSort,
  archetypes,
  monsterTypes,
  hasSave,
  totalMatched,
  currentPage,
  totalPages,
  compact = false,
  onUpdateFilters,
  onSearchChange,
  onResetFilters,
}: CardFilterToolbarProps) {
  const activeChips = getActiveFilterDescriptors(filters, defaultSort);

  return (
    <div className="flex flex-col gap-1.5 shrink-0">
      {/* Row 1: Optional Search Shortcut + Ownership + Sort */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex-1 min-w-[200px] flex items-center gap-1.5 bg-white border-2 border-[#142342] px-2 py-1">
          <Search className="w-3.5 h-3.5 text-[#4b5a75] shrink-0" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Optional search: card name, keyword, archetype, monster type, ID..."
            aria-label="Search card library"
            className="flex-1 min-w-0 text-xs text-[#142342] outline-none bg-transparent placeholder:text-[#64748b]"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => {
                audio.cursor();
                onSearchChange('');
              }}
              aria-label="Clear search"
              title="Clear search and return to manual browsing page"
              className="text-[#4b5a75] hover:text-[#142342] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {hasSave && (
          <div className="flex items-center border-2 border-[#142342] bg-[#f7f3e3] shrink-0">
            {(
              [
                { id: 'all', label: 'ALL' },
                { id: 'owned', label: 'OWNED' },
                { id: 'unowned', label: 'UNOWNED' },
              ] as Array<{ id: CardBrowserOwnership; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  audio.cursor();
                  onUpdateFilters({ ownership: opt.id });
                }}
                className={`px-2 py-1 font-pixel text-[8px] whitespace-nowrap ${
                  filters.ownership === opt.id
                    ? 'bg-[#26568f] text-[#fff0a8]'
                    : 'text-[#142342] hover:bg-[#e5dec3]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <select
          value={filters.sortBy}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ sortBy: e.target.value as CardBrowserSort });
          }}
          aria-label="Sort cards"
          className="font-bold text-[10px] bg-[#f7f3e3] text-[#142342] border-2 border-[#142342] px-1.5 py-1 shrink-0"
        >
          {(Object.keys(SORT_LABELS) as CardBrowserSort[]).map((key) => (
            <option key={key} value={key}>
              Sort: {SORT_LABELS[key]}
            </option>
          ))}
        </select>
      </div>

      {/* Row 2: Card Category Tabs */}
      <div className="flex flex-wrap items-center gap-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              audio.cursor();
              onUpdateFilters({ category: cat });
            }}
            className={`px-2 py-0.5 font-pixel text-[8px] uppercase border whitespace-nowrap ${
              filters.category === cat
                ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd] hover:bg-[#e8e1c8]'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Row 3: Era, Attribute, Monster Type, Star Level, Archetype, Release/Set */}
      <div
        className={`grid gap-1 text-[10px] ${
          compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        }`}
      >
        <select
          value={filters.era}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ era: e.target.value as CardBrowserFilterState['era'] });
          }}
          aria-label="Filter by Era"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          <option value="ALL">Era: DM + GX ({CARD_DB_STATS.totalAll})</option>
          <option value="DM">DM Era ({CARD_DB_STATS.dmCount})</option>
          <option value="GX">GX Era ({CARD_DB_STATS.gxCount})</option>
        </select>

        <select
          value={filters.attribute}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ attribute: e.target.value as CardBrowserAttribute });
          }}
          aria-label="Filter by Attribute"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          {ATTRIBUTES.map((attr) => (
            <option key={attr} value={attr}>
              {attr === 'ALL' ? 'Attr: All' : attr}
            </option>
          ))}
        </select>

        <select
          value={filters.monsterType}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ monsterType: e.target.value });
          }}
          aria-label="Filter by Monster Type"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          {monsterTypes.map((t) => (
            <option key={t} value={t}>
              {t === 'ALL' ? 'Type: All' : t}
            </option>
          ))}
        </select>

        <select
          value={filters.levelFilter}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ levelFilter: e.target.value });
          }}
          aria-label="Filter by Star Level"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          {LEVEL_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={filters.archetype}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ archetype: e.target.value });
          }}
          aria-label="Filter by Archetype"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          {archetypes.map((a) => (
            <option key={a} value={a}>
              {a === 'ALL' ? 'Arch: All' : a}
            </option>
          ))}
        </select>

        <select
          value={
            filters.artFilter !== 'all'
              ? `art:${filters.artFilter}`
              : filters.source !== 'ALL'
                ? `src:${filters.source}`
                : 'ALL'
          }
          onChange={(e) => {
            audio.cursor();
            const val = e.target.value;
            if (val === 'ALL') {
              onUpdateFilters({ source: 'ALL', artFilter: 'all' });
            } else if (val.startsWith('src:')) {
              onUpdateFilters({
                source: val.slice(4) as CardBrowserFilterState['source'],
                artFilter: 'all',
              });
            } else if (val.startsWith('art:')) {
              onUpdateFilters({
                artFilter: val.slice(4) as CardBrowserArtFilter,
                source: 'ALL',
              });
            }
          }}
          aria-label="Filter by Release or Subset"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          <option value="ALL">Set: All ({CARD_DB_STATS.totalAll})</option>
          <option value="src:TCG">Official TCG/OCG ({CARD_DB_STATS.totalTcg})</option>
          <option value="src:Anime">Anime Only ({CARD_DB_STATS.totalAnime})</option>
          <option value="art:later_anime">Later Anime Prints ({CARD_DB_STATS.laterAnimePrintCount})</option>
          <option value="art:playable">Duel-Ready ({CARD_DB_STATS.playableCount})</option>
          <option value="art:custom">Signatures ({CARD_DB_STATS.customArtCount})</option>
          <option value="art:qc_sample">10-Card GX Sample</option>
        </select>
      </div>

      {/* Row 3b: Spell/Trap Subtype, Access/Banlist Policy, ATK Min/Max, DEF Min/Max */}
      <div
        className={`grid gap-1 text-[10px] ${
          compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        <select
          value={filters.spellTrapKind}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ spellTrapKind: e.target.value as CardBrowserSpellTrapKind });
          }}
          aria-label="Filter by Spell or Trap Subtype"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          {SPELL_TRAP_KIND_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={filters.policyFilter}
          onChange={(e) => {
            audio.cursor();
            onUpdateFilters({ policyFilter: e.target.value as CardBrowserPolicyFilter });
          }}
          aria-label="Filter by Starting Access or Banlist Rules"
          className="font-bold bg-[#f7f3e3] text-[#142342] border border-[#142342] px-1.5 py-0.5"
        >
          {(Object.keys(POLICY_FILTER_LABELS) as CardBrowserPolicyFilter[]).map((key) => (
            <option key={key} value={key}>
              {POLICY_FILTER_LABELS[key]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 bg-[#f7f3e3] border border-[#142342] px-1.5 py-0.5">
          <span className="font-bold text-[#1b3b66] shrink-0">ATK</span>
          <input
            type="number"
            min={0}
            step={100}
            value={filters.atkMin}
            onChange={(e) => onUpdateFilters({ atkMin: e.target.value })}
            placeholder="Min"
            aria-label="Minimum ATK"
            className="w-full min-w-0 bg-white border border-[#96a4bd] px-1 py-0 text-[10px] font-mono-num text-[#142342]"
          />
          <span className="text-[#4b5a75]">–</span>
          <input
            type="number"
            min={0}
            step={100}
            value={filters.atkMax}
            onChange={(e) => onUpdateFilters({ atkMax: e.target.value })}
            placeholder="Max"
            aria-label="Maximum ATK"
            className="w-full min-w-0 bg-white border border-[#96a4bd] px-1 py-0 text-[10px] font-mono-num text-[#142342]"
          />
        </div>

        <div className="flex items-center gap-1 bg-[#f7f3e3] border border-[#142342] px-1.5 py-0.5">
          <span className="font-bold text-[#1b3b66] shrink-0">DEF</span>
          <input
            type="number"
            min={0}
            step={100}
            value={filters.defMin}
            onChange={(e) => onUpdateFilters({ defMin: e.target.value })}
            placeholder="Min"
            aria-label="Minimum DEF"
            className="w-full min-w-0 bg-white border border-[#96a4bd] px-1 py-0 text-[10px] font-mono-num text-[#142342]"
          />
          <span className="text-[#4b5a75]">–</span>
          <input
            type="number"
            min={0}
            step={100}
            value={filters.defMax}
            onChange={(e) => onUpdateFilters({ defMax: e.target.value })}
            placeholder="Max"
            aria-label="Maximum DEF"
            className="w-full min-w-0 bg-white border border-[#96a4bd] px-1 py-0 text-[10px] font-mono-num text-[#142342]"
          />
        </div>
      </div>

      {/* Row 4: Alphabetical Quick-Jump Index Strip */}
      <div className="gba-inset bg-[#f9f6ea] px-2 py-1">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className="font-pixel text-[8px] text-[#1b3b66]">
            A–Z MANUAL INDEX
          </span>
          <span className="font-mono-num text-[10px] font-bold text-[#334155]">
            {totalMatched} cards · Page {currentPage + 1}/{totalPages}
          </span>
        </div>
        <div className="flex flex-wrap gap-0.5">
          {BROWSER_INDEX_LETTERS.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => {
                audio.pageFlip();
                onUpdateFilters({ letter: ch });
              }}
              className={`px-1.5 py-0.5 font-pixel text-[8px] border whitespace-nowrap ${
                filters.letter === ch
                  ? 'bg-[#e8b931] text-[#142342] border-[#142342] font-bold shadow-[0_1px_0_#070c17]'
                  : 'bg-[#ebe4cb] text-[#1b3b66] border-[#96a4bd] hover:bg-[#dfe7f5]'
              }`}
            >
              {ch === 'ALL' ? '★ ALL' : ch}
            </button>
          ))}
        </div>
      </div>

      {/* Row 5: Visible, Individually Removable Active Filters */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 bg-[#e5ddc0] border border-[#96a4bd] px-2 py-1">
          <span className="font-pixel text-[7.5px] text-[#1b3b66] mr-1">ACTIVE FILTERS:</span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                audio.cursor();
                if (chip.key === 'search') {
                  onSearchChange('');
                } else {
                  onUpdateFilters(chip.resetPatch);
                }
              }}
              title={`Remove filter: ${chip.label}`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] border border-[#e8b931] text-[9.5px] font-bold hover:bg-[#1e3561]"
            >
              <span>{chip.label}</span>
              <X className="w-2.5 h-2.5 text-[#f87171]" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              audio.cursor();
              onResetFilters();
            }}
            className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#f7f3e3] text-[#142342] border border-[#142342] font-pixel text-[7.5px] hover:bg-[#fef08a]"
          >
            <RotateCcw className="w-2.5 h-2.5" /> CLEAR ALL
          </button>
        </div>
      )}
    </div>
  );
}

interface CardPaginationBarProps {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  labelPrefix?: string;
  onPageChange: (page: number) => void;
}

export function CardPaginationBar({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  labelPrefix = 'Showing',
  onPageChange,
}: CardPaginationBarProps) {
  const pageWindow = getPageWindow(currentPage, totalPages, 5);
  const startIdx = totalItems === 0 ? 0 : currentPage * pageSize + 1;
  const endIdx = Math.min((currentPage + 1) * pageSize, totalItems);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#cbbd94] shrink-0">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage === 0}
          onClick={() => {
            audio.pageFlip();
            onPageChange(0);
          }}
          title="First page"
          aria-label="First page"
          className="gba-btn gba-btn-cream px-1.5 py-1 font-pixel text-[9px] flex items-center disabled:opacity-40"
        >
          <ChevronsLeft className="w-3 h-3" />
        </button>
        <button
          type="button"
          disabled={currentPage === 0}
          onClick={() => {
            audio.pageFlip();
            onPageChange(Math.max(0, currentPage - 1));
          }}
          className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8.5px] flex items-center gap-0.5 disabled:opacity-40 whitespace-nowrap"
        >
          <ChevronLeft className="w-3 h-3" /> PREV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1">
        {pageWindow.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`el_${idx}`} className="px-1 font-mono-num text-[10px] text-[#4b5a75]">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => {
                audio.pageFlip();
                onPageChange(entry);
              }}
              className={`min-w-[24px] px-1.5 py-0.5 font-mono-num text-[10px] font-bold border ${
                entry === currentPage
                  ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                  : 'bg-[#f7f3e3] text-[#142342] border-[#96a4bd] hover:bg-[#e5dec3]'
              }`}
            >
              {entry + 1}
            </button>
          )
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden sm:inline font-mono-num text-[10px] font-bold text-[#334155]">
          {labelPrefix} {startIdx}–{endIdx} / {totalItems}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage >= totalPages - 1}
            onClick={() => {
              audio.pageFlip();
              onPageChange(Math.min(totalPages - 1, currentPage + 1));
            }}
            className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8.5px] flex items-center gap-0.5 disabled:opacity-40 whitespace-nowrap"
          >
            NEXT <ChevronRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages - 1}
            onClick={() => {
              audio.pageFlip();
              onPageChange(Math.max(0, totalPages - 1));
            }}
            title="Last page"
            aria-label="Last page"
            className="gba-btn gba-btn-cream px-1.5 py-1 font-pixel text-[9px] flex items-center disabled:opacity-40"
          >
            <ChevronsRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
