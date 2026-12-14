import { useMemo, useState } from 'react';
import { Check, Search, Sparkles, X } from 'lucide-react';
import type { PendingDuelChoice } from '../engine/duelEngine';
import { getCard } from '../data/tcgCards';
import { PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

interface CardSelectionModalProps {
  choice: PendingDuelChoice;
  onConfirm: (selectedIds: string[]) => void;
  onCancel?: () => void;
}

export function CardSelectionModal({ choice, onConfirm, onCancel }: CardSelectionModalProps) {
  const [query, setQuery] = useState('');
  const [attrFilter, setAttrFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const enriched = useMemo(
    () =>
      choice.options.map((opt) => ({
        opt,
        card: getCard(opt.passcode),
      })),
    [choice.options]
  );

  const availableAttrs = useMemo(() => {
    const attrs = new Set<string>();
    for (const item of enriched) {
      attrs.add(item.card.attribute);
    }
    return ['ALL', ...Array.from(attrs)];
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(({ opt, card }) => {
      if (attrFilter !== 'ALL' && card.attribute !== attrFilter) return false;
      if (!q) return true;
      return (
        card.name.toLowerCase().includes(q) ||
        card.attribute.toLowerCase().includes(q) ||
        (card.monsterType ?? '').toLowerCase().includes(q) ||
        (card.archetype ?? '').toLowerCase().includes(q) ||
        opt.sourceLabel.toLowerCase().includes(q) ||
        (opt.zoneMeta ?? '').toLowerCase().includes(q) ||
        card.text.toLowerCase().includes(q)
      );
    });
  }, [enriched, query, attrFilter]);

  const sourceCard = getCard(choice.sourcePasscode);
  const canConfirm =
    selectedIds.length >= choice.minSelect && selectedIds.length <= choice.maxSelect;

  const toggleSelect = (id: string) => {
    audio.cursor();
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (choice.maxSelect === 1) {
        return [id];
      }
      if (prev.length >= choice.maxSelect) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const selectedPreview = useMemo(() => {
    if (selectedIds.length === 0) return null;
    const lastId = selectedIds[selectedIds.length - 1];
    const found = enriched.find((x) => x.opt.id === lastId);
    return found ?? null;
  }, [selectedIds, enriched]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={choice.title}
    >
      <div className="gba-frame w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-3 border-[#142342] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#facc15] shrink-0" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
              {choice.title}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num text-xs font-bold text-sky-200">
              {selectedIds.length}/{choice.maxSelect} SELECTED
            </span>
            {choice.optional && onCancel && (
              <button
                onClick={() => {
                  audio.cancel();
                  onCancel();
                }}
                className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
              >
                <X className="w-3 h-3" /> DECLINE
              </button>
            )}
          </div>
        </div>

        {/* Rule Prompt + Search Controls */}
        <div className="bg-[#ebe4cb] border-b-2 border-[#142342] px-4 py-2.5 flex flex-col gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <div className="hidden sm:block shrink-0">
              <PixelCard card={sourceCard} size="xs" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#142342] leading-snug">{choice.prompt}</p>
              <p className="text-[11px] text-[#4b5a75] mt-0.5">
                {choice.options.length} eligible target{choice.options.length === 1 ? '' : 's'} ·
                Select {choice.minSelect === choice.maxSelect ? choice.minSelect : `${choice.minSelect}–${choice.maxSelect}`} and press Confirm Selection.
              </p>
            </div>
          </div>

          {(choice.searchable || choice.options.length > 4) && (
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#4b5a75] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by card name, attribute, type, or zone..."
                  className="w-full bg-[#f6f2e2] border-2 border-[#142342] pl-8 pr-3 py-1.5 text-xs font-semibold text-[#142342] placeholder:text-[#64748b] focus:outline-none focus:border-[#26568f]"
                />
              </div>
              {availableAttrs.length > 2 && (
                <div className="flex flex-wrap gap-1">
                  {availableAttrs.map((attr) => (
                    <button
                      key={attr}
                      onClick={() => {
                        audio.cursor();
                        setAttrFilter(attr);
                      }}
                      className={`px-2 py-1 font-pixel text-[8px] border-2 whitespace-nowrap ${
                        attrFilter === attr
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {attr}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Eligible Card List + Detail Inspector */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-[#f6f2e2]">
          <div className="flex-1 min-h-0 overflow-y-auto p-3">
            {filtered.length === 0 ? (
              <div className="gba-inset p-6 text-center text-xs font-bold text-[#4b5a75]">
                No eligible cards match your search filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filtered.map(({ opt, card }) => {
                  const isSelected = selectedIds.includes(opt.id);
                  const isMonster = card.category === 'monster';
                  const displayName = opt.zoneMeta && opt.zoneMeta.startsWith('Set Face-Down')
                    ? opt.zoneMeta
                    : card.name;
                  const isHiddenSet = Boolean(opt.zoneMeta?.startsWith('Set Face-Down'));
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleSelect(opt.id)}
                      className={`p-2.5 border-2 text-left flex items-center gap-3 transition-colors ${
                        isSelected
                          ? 'bg-[#dbeafe] border-[#26568f] ring-2 ring-[#e8b931]'
                          : 'bg-[#fdfbf4] border-[#96a4bd] hover:border-[#26568f]'
                      }`}
                    >
                      <div className="shrink-0">
                        <PixelCard
                          card={card}
                          size="sm"
                          faceDown={isHiddenSet}
                          selected={isSelected}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-xs text-[#142342] leading-tight">
                            {displayName}
                          </div>
                          {isSelected && (
                            <span className="shrink-0 w-5 h-5 bg-[#26568f] text-[#fff0a8] border border-[#142342] flex items-center justify-center">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-bold text-[#26568f]">
                          {opt.sourceLabel}
                          {opt.zoneMeta && !isHiddenSet ? ` · ${opt.zoneMeta}` : ''}
                        </div>
                        {!isHiddenSet && (
                          isMonster ? (
                            <div className="grid grid-cols-2 gap-x-2 text-[10px] font-mono-num font-bold text-[#334155]">
                              <span>ATTR: {card.attribute}</span>
                              <span>LV: {card.level ?? '-'}★</span>
                              <span>ATK: {card.atk ?? 0}</span>
                              <span>DEF: {card.def ?? 0}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] font-bold text-[#475569]">
                              {card.attribute} · {card.spellTrapKind} {card.category.toUpperCase()}
                            </div>
                          )
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Selected Card Preview */}
          <aside className="hidden lg:flex w-64 shrink-0 border-l-2 border-[#142342] bg-[#ebe4cb] p-3 flex-col items-center gap-2.5 overflow-y-auto">
            {selectedPreview ? (
              <>
                <PixelCard
                  card={selectedPreview.card}
                  size="md"
                  faceDown={Boolean(selectedPreview.opt.zoneMeta?.startsWith('Set Face-Down'))}
                />
                <div className="w-full gba-inset p-2.5 text-[11px] space-y-1">
                  <div className="font-bold text-[#142342]">
                    {selectedPreview.opt.zoneMeta?.startsWith('Set Face-Down')
                      ? 'Set Face-Down Card'
                      : selectedPreview.card.name}
                  </div>
                  <div className="text-[10px] font-bold text-[#26568f]">
                    {selectedPreview.opt.sourceLabel}
                  </div>
                  {!selectedPreview.opt.zoneMeta?.startsWith('Set Face-Down') && (
                    <>
                      {selectedPreview.card.category === 'monster' && (
                        <div className="font-mono-num text-[10px] font-bold text-[#334155]">
                          {selectedPreview.card.attribute} · LV {selectedPreview.card.level} · ATK{' '}
                          {selectedPreview.card.atk} / DEF {selectedPreview.card.def}
                        </div>
                      )}
                      <p className="text-[10px] text-[#334155] leading-snug">
                        {selectedPreview.card.text}
                      </p>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="gba-inset p-4 text-center text-xs text-[#4b5a75] my-auto">
                Click an eligible card on the left to inspect its stats and stage it for confirmation.
              </div>
            )}
          </aside>
        </div>

        {/* Footer Confirm Bar */}
        <div className="bg-[#ebe4cb] border-t-2 border-[#142342] px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-bold text-[#334155] truncate">
            {selectedPreview
              ? `Selected: ${
                  selectedPreview.opt.zoneMeta?.startsWith('Set Face-Down')
                    ? selectedPreview.opt.zoneMeta
                    : selectedPreview.card.name
                }${selectedIds.length > 1 ? ` (+${selectedIds.length - 1} more)` : ''}`
              : 'Choose eligible card(s) to continue'}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {choice.optional && onCancel && (
              <button
                onClick={() => {
                  audio.cancel();
                  onCancel();
                }}
                className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[10px]"
              >
                DECLINE
              </button>
            )}
            <button
              disabled={!canConfirm}
              onClick={() => {
                if (!canConfirm) return;
                audio.confirm();
                onConfirm(selectedIds);
              }}
              className={`gba-btn px-4 py-1.5 font-pixel text-[10px] flex items-center gap-1.5 ${
                canConfirm ? 'gba-btn-gold' : 'gba-btn-cream opacity-45 cursor-not-allowed'
              }`}
            >
              <Check className="w-3.5 h-3.5" /> CONFIRM SELECTION
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
