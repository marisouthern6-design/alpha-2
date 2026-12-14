import { useState } from 'react';
import {
  Coins,
  Compass,
  Crown,
  Flame,
  Heart,
  Layers,
  PackageOpen,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  ZoomIn,
} from 'lucide-react';
import { getCard, type TcgCard } from '../data/tcgCards';
import { classifyCardFrame } from '../systems/cardFrameTheme';
import { DuelSpriteCanvas } from './PixelCanvas';
import { CardInspectModal, PixelCard } from './PixelCard';
import {
  addCardToRunDeck,
  ENDLESS_DIFFICULTIES,
  getActMeta,
  pickNpc,
  removeCardFromRunDeck,
  ROGUELIKE_RELICS,
} from '../systems/endlessSystem';
import type {
  SavedRoguelikeRoute,
  SavedRoguelikeRun,
  SavedRoguelikeShopItem,
} from '../systems/modeStorage';
import { audio } from '../audio/sfx';

interface EndlessExpeditionViewProps {
  run: SavedRoguelikeRun;
  newlyEarnedAchievementTitles: string[];
  onEnterRoute: (route: SavedRoguelikeRoute) => void;
  onPickDraftCard: (passcode: string | null) => void;
  onBuyShopItem: (item: SavedRoguelikeShopItem, removePasscode?: string) => void;
  onLeaveShop: () => void;
  onResolveRest: (choice: 'vitality' | 'atk_tune' | 'remove_card', removePasscode?: string) => void;
  onResolveEventChoice: (choiceId: string) => void;
  onFinishEvent: () => void;
  onRetire: () => void;
  onPlayAgain: () => void;
  onReturnToHub: () => void;
}

export function EndlessExpeditionView({
  run,
  newlyEarnedAchievementTitles,
  onEnterRoute,
  onPickDraftCard,
  onBuyShopItem,
  onLeaveShop,
  onResolveRest,
  onResolveEventChoice,
  onFinishEvent,
  onRetire,
  onPlayAgain,
  onReturnToHub,
}: EndlessExpeditionViewProps) {
  const [inspectCard, setInspectCard] = useState<TcgCard | null>(null);
  const [deckInspectOpen, setDeckInspectOpen] = useState(false);
  const [removalMode, setRemovalMode] = useState<
    { source: 'shop'; item: SavedRoguelikeShopItem } | { source: 'rest' } | null
  >(null);

  const actMeta = getActMeta(run.act);
  const diffCfg = ENDLESS_DIFFICULTIES[run.difficulty];

  const groupedMainCounts = (() => {
    const counts: Record<string, number> = {};
    for (const p of run.runDeck.mainDeck) counts[p] = (counts[p] ?? 0) + 1;
    return Object.entries(counts)
      .map(([passcode, count]) => ({ card: getCard(passcode), count }))
      .sort((a, b) => a.card.name.localeCompare(b.card.name));
  })();

  const groupedExtraCounts = (() => {
    const counts: Record<string, number> = {};
    for (const p of run.runDeck.extraDeck) counts[p] = (counts[p] ?? 0) + 1;
    return Object.entries(counts)
      .map(([passcode, count]) => ({ card: getCard(passcode), count }))
      .sort((a, b) => a.card.name.localeCompare(b.card.name));
  })();

  const canAddCandidate = (passcode: string) => addCardToRunDeck(run.runDeck, passcode);

  return (
    <div className="p-4 sm:p-5 space-y-4">
      {/* Act & Expedition Header Bar */}
      <div className="bg-[#160e2c] text-white border-2 border-[#142342] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-pixel text-[10px] sm:text-xs text-[#fef08a] flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#c084fc]" />
              {actMeta.title} · WAVE {run.stage}
            </div>
            <div className="text-[11px] text-purple-200/90">
              {diffCfg.label} · {run.lpMode} LP · Base Deck: {run.baseDeckName}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audio.cursor();
                setDeckInspectOpen(true);
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[8.5px] flex items-center gap-1 whitespace-nowrap"
            >
              <Layers className="w-3 h-3" /> RUN DECK ({run.runDeck.mainDeck.length}+
              {run.runDeck.extraDeck.length})
            </button>
            {run.phase !== 'SUMMARY' && (
              <button
                type="button"
                onClick={onRetire}
                className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[8.5px] whitespace-nowrap"
              >
                RETIRE RUN
              </button>
            )}
          </div>
        </div>

        {/* Live Temporary Expedition Stats & Relics */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-purple-400/25 text-[10px] font-mono-num">
          <span className="px-2 py-0.5 bg-[#2d1c4d] border border-[#facc15]/60 text-[#fde047] font-bold flex items-center gap-1">
            <Coins className="w-3 h-3" /> {run.gold}G
          </span>
          <span className="px-2 py-0.5 bg-[#0f2e24] border border-[#34d399]/60 text-[#86efac] font-bold">
            Banked: +{run.bankableDp} DP
          </span>
          <span className="px-2 py-0.5 bg-[#1a2744] border border-sky-400/50 text-sky-200">
            Bosses: {run.bosses}
          </span>
          {run.atkBonus > 0 && (
            <span className="px-2 py-0.5 bg-[#4c0519] border border-rose-400/70 text-rose-200">
              +{run.atkBonus} ATK
            </span>
          )}
          {run.bonusCards > 0 && (
            <span className="px-2 py-0.5 bg-[#0c4a6e] border border-sky-300/70 text-sky-100">
              +{run.bonusCards} Opening Card
            </span>
          )}
          {run.bonusLp > 0 && (
            <span className="px-2 py-0.5 bg-[#064e3b] border border-emerald-300/70 text-emerald-100">
              +{run.bonusLp} Max LP
            </span>
          )}
          {run.reviveCharm && (
            <span className="px-2 py-0.5 bg-[#451a03] border border-amber-300/80 text-amber-200">
              Kuriboh Charm
            </span>
          )}
          {run.goldMultiplier > 1 && (
            <span className="px-2 py-0.5 bg-[#3f2c06] border border-yellow-400/70 text-yellow-200">
              Gold x{run.goldMultiplier.toFixed(2)}
            </span>
          )}
        </div>
      </div>

      {/* PHASE: ROUTE MAP */}
      {run.phase === 'MAP' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-pixel text-xs text-[#1b3b66]">
              CHOOSE NEXT EXPEDITION ROUTE (WAVE {run.stage})
            </div>
            <div className="text-[11px] font-bold text-[#4b5a75]">
              Next Act Boss Gate at Wave {Math.ceil(run.stage / 5) * 5}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {run.routes.map((opt) => {
              const isCombat =
                opt.kind === 'duel' ||
                opt.kind === 'elite' ||
                opt.kind === 'boss' ||
                opt.kind === 'rare' ||
                opt.kind === 'secret';
              const npc = opt.npcId ? pickNpc(opt.npcId) : null;
              const toneClass =
                opt.kind === 'boss'
                  ? 'bg-[#3b0a18] text-white sm:col-span-3 border-[#facc15]'
                  : opt.kind === 'secret' || opt.kind === 'rare'
                    ? 'bg-[#2e1065] text-white border-[#c084fc]'
                    : opt.kind === 'elite'
                      ? 'bg-[#2a1847] text-white border-[#fb923c]'
                      : opt.kind === 'shop'
                        ? 'bg-[#102e2a] text-white border-[#34d399]'
                        : opt.kind === 'rest'
                          ? 'bg-[#122b49] text-white border-[#38bdf8]'
                          : opt.kind === 'gamble'
                            ? 'bg-[#3b2508] text-white border-[#facc15]'
                            : 'bg-[#f7f3e3] text-[#142342] border-[#142342]';

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onEnterRoute(opt)}
                  className={`border-3 p-4 text-left transition-transform hover:-translate-y-1 flex flex-col justify-between gap-3 cursor-pointer ${toneClass}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-1.5 py-0.5 bg-black/35 border border-white/25 font-pixel text-[8px]">
                        {opt.kind.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="font-pixel text-[8px] opacity-90">{opt.riskLabel}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {npc && (
                        <div className="shrink-0 bg-black/25 border border-white/20 p-1">
                          <DuelSpriteCanvas appearance={npc.appearance} pose="stance" scale={1.2} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-pixel text-[10.5px] leading-snug flex items-center gap-1.5">
                          {opt.kind === 'boss' && <Crown className="w-4 h-4 text-[#facc15] shrink-0" />}
                          {opt.kind === 'elite' && <Flame className="w-4 h-4 text-[#fb923c] shrink-0" />}
                          {(opt.kind === 'rare' || opt.kind === 'secret') && (
                            <Sparkles className="w-4 h-4 text-[#e879f9] shrink-0" />
                          )}
                          {opt.kind === 'duel' && <Swords className="w-4 h-4 text-[#38bdf8] shrink-0" />}
                          {opt.kind === 'shop' && (
                            <ShoppingBag className="w-4 h-4 text-[#34d399] shrink-0" />
                          )}
                          {opt.kind === 'rest' && <Heart className="w-4 h-4 text-[#38bdf8] shrink-0" />}
                          {(opt.kind === 'booster' || opt.kind === 'card_reward') && (
                            <PackageOpen className="w-4 h-4 text-[#a855f7] shrink-0" />
                          )}
                          {opt.kind === 'gamble' && <Coins className="w-4 h-4 text-[#facc15] shrink-0" />}
                          {opt.kind === 'event' && <Sparkles className="w-4 h-4 text-[#6d28d9] shrink-0" />}
                          <span className="truncate">{opt.title}</span>
                        </div>
                        <p className="text-[11px] opacity-90 mt-1">{opt.subtitle}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-current/15 flex items-center justify-between gap-2 text-[10px] font-bold">
                    <span className={isCombat ? 'text-[#fde047]' : ''}>{opt.rewardHint}</span>
                    <span className="font-pixel text-[8.5px]">ENTER ▶</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE: DRAFT OR BOOSTER */}
      {(run.phase === 'DRAFT' || run.phase === 'BOOSTER') && (
        <div className="space-y-4 text-center">
          <div className="font-pixel text-xs text-[#15803d]">
            {run.phase === 'BOOSTER'
              ? 'GX EXPEDITION BOOSTER PACK — CHOOSE 1 CARD TO ADD'
              : '★ VICTORY! DRAFT 1 AUTHENTIC TCG CARD INTO YOUR RUN DECK'}
          </div>
          <p className="text-xs text-[#4b5a75]">
            Fusion Monsters automatically route into your Extra Deck. Cards drafted here stay strictly
            in this temporary expedition run.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {run.draftChoices.map((code, i) => {
              const c = getCard(code);
              const check = canAddCandidate(code);
              return (
                <div
                  key={`${code}_${i}`}
                  className="gba-inset p-2.5 flex flex-col items-center gap-2 w-40"
                >
                  <PixelCard card={c} size="md" />
                  <div className="font-pixel text-[9px] text-[#142342] line-clamp-2 min-h-[26px]">
                    {c.name}
                  </div>
                  <div className="text-[10px] text-[#4b5a75]">
                    {c.frame === 'fusion' ? 'Extra Deck' : 'Main Deck'} · {c.rarity}
                  </div>
                  <div className="flex gap-1.5 w-full">
                    <button
                      type="button"
                      disabled={!check.added}
                      onClick={() => onPickDraftCard(code)}
                      className="gba-btn gba-btn-gold flex-1 py-1 font-pixel text-[8.5px] disabled:opacity-45"
                    >
                      {check.added ? 'TAKE' : 'MAX'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audio.cursor();
                        setInspectCard(c);
                      }}
                      aria-label={`Inspect ${c.name}`}
                      className="gba-btn gba-btn-cream px-2 py-1"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onPickDraftCard(null)}
            className="gba-btn gba-btn-cream px-5 py-2 font-pixel text-[10px]"
          >
            SKIP DRAFT (+40 RUN GOLD)
          </button>
        </div>
      )}

      {/* PHASE: SHOP */}
      {run.phase === 'SHOP' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-pixel text-xs text-[#1b3b66]">
                EXPEDITION QUARTERMASTER SHOP
              </div>
              <div className="text-xs text-[#4b5a75]">
                Temporary Run Gold only — spent relics &amp; cards enhance this expedition run.
              </div>
            </div>
            <div className="px-3 py-1 bg-[#142342] text-[#fde047] font-mono-num text-xs font-bold border-2 border-[#facc15]">
              GOLD: {run.gold}G
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {run.shopInventory.map((item) => {
              const relicDef =
                item.kind === 'relic'
                  ? ROGUELIKE_RELICS.find((r) => r.id === item.relicId)
                  : undefined;
              const ownedCopies = item.relicId
                ? run.relicIds.filter((id) => id === item.relicId).length
                : 0;
              const maxOut = Boolean(relicDef?.maxCopies && ownedCopies >= relicDef.maxCopies);
              const cardCheck = item.passcode ? canAddCandidate(item.passcode) : null;
              const disabled =
                Boolean(item.sold) ||
                run.gold < item.cost ||
                maxOut ||
                Boolean(cardCheck && !cardCheck.added);

              return (
                <div
                  key={item.id}
                  className={`gba-inset p-3 flex items-center justify-between gap-2 ${
                    disabled ? 'opacity-55' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-pixel text-[9.5px] text-[#142342] flex items-center gap-1.5">
                      {item.kind === 'relic' && <Shield className="w-3.5 h-3.5 text-[#26568f] shrink-0" />}
                      {item.kind === 'card' && <Layers className="w-3.5 h-3.5 text-[#7c3aed] shrink-0" />}
                      {item.kind === 'remove' && <Trash2 className="w-3.5 h-3.5 text-[#dc2626] shrink-0" />}
                      <span className="truncate">{item.title}</span>
                    </div>
                    <div className="text-[11px] text-[#4b5a75] mt-0.5">{item.subtitle}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.passcode && (
                      <button
                        type="button"
                        onClick={() => setInspectCard(getCard(item.passcode!))}
                        aria-label={`Inspect ${item.title}`}
                        className="gba-btn gba-btn-cream p-1.5"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (item.kind === 'remove') {
                          audio.cursor();
                          setRemovalMode({ source: 'shop', item });
                        } else {
                          onBuyShopItem(item);
                        }
                      }}
                      className="gba-btn gba-btn-gold px-3 py-1.5 font-mono-num text-[11px] font-bold disabled:opacity-45 whitespace-nowrap"
                    >
                      {item.sold ? 'SOLD' : maxOut ? 'MAXED' : `${item.cost}G`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={onLeaveShop}
              className="gba-btn gba-btn-steel px-6 py-2 font-pixel text-xs"
            >
              LEAVE SHOP &amp; CONTINUE ▶
            </button>
          </div>
        </div>
      )}

      {/* PHASE: REST */}
      {run.phase === 'REST' && (
        <div className="space-y-4">
          <div className="text-center">
            <div className="font-pixel text-xs text-[#1b3b66]">DORM SANCTUARY CAMP</div>
            <p className="text-xs text-[#4b5a75] mt-1">
              Choose 1 tactical preparation before advancing to Wave {run.stage + 1}:
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onResolveRest('vitality')}
              className="border-3 border-[#142342] bg-[#0f2b46] text-white p-4 text-left hover:-translate-y-0.5 transition-transform space-y-2 cursor-pointer"
            >
              <div className="font-pixel text-[10px] text-[#7dd3fc] flex items-center gap-1.5">
                <Heart className="w-4 h-4" /> DORMITORY REST
              </div>
              <p className="text-xs text-sky-100/90">
                Gain +1000 starting Life Points per duel and collect +75 Run Gold.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onResolveRest('atk_tune')}
              className="border-3 border-[#142342] bg-[#361124] text-white p-4 text-left hover:-translate-y-0.5 transition-transform space-y-2 cursor-pointer"
            >
              <div className="font-pixel text-[10px] text-[#fda4af] flex items-center gap-1.5">
                <Swords className="w-4 h-4" /> SPIRIT TRAINING
              </div>
              <p className="text-xs text-rose-100/90">
                Empower all your monsters with +200 ATK for the remainder of this run.
              </p>
            </button>

            <button
              type="button"
              disabled={run.runDeck.mainDeck.length <= 20}
              onClick={() => {
                audio.cursor();
                setRemovalMode({ source: 'rest' });
              }}
              className="border-3 border-[#142342] bg-[#1b2e1e] text-white p-4 text-left hover:-translate-y-0.5 transition-transform space-y-2 disabled:opacity-45 cursor-pointer"
            >
              <div className="font-pixel text-[10px] text-[#86efac] flex items-center gap-1.5">
                <Trash2 className="w-4 h-4" /> TUNE &amp; THIN DECK
              </div>
              <p className="text-xs text-emerald-100/90">
                {run.runDeck.mainDeck.length > 20
                  ? 'Remove 1 unwanted card from your temporary Run Deck (min 20 Main).'
                  : 'Main Deck is already at minimum 20 cards.'}
              </p>
            </button>
          </div>
        </div>
      )}

      {/* PHASE: EVENT / GAMBLE */}
      {(run.phase === 'EVENT' || run.phase === 'GAMBLE') && (
        <div className="p-2 sm:p-4 space-y-4">
          <div className="text-center">
            <div className="font-pixel text-xs text-[#6b21a8]">
              {run.eventTitle ?? 'GX EXPEDITION ENCOUNTER'}
            </div>
            {run.eventPrompt && !run.eventResult && (
              <p className="gba-inset p-3.5 text-xs font-bold text-[#142342] max-w-xl mx-auto mt-2">
                {run.eventPrompt}
              </p>
            )}
          </div>

          {!run.eventResult && run.eventChoices ? (
            <div className="grid gap-2.5 max-w-xl mx-auto">
              {run.eventChoices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onResolveEventChoice(ch.id)}
                  className="gba-inset p-3 text-left hover:bg-[#ede4c6] border-2 border-[#142342] cursor-pointer"
                >
                  <div className="font-pixel text-[10px] text-[#1b3b66]">{ch.label}</div>
                  <div className="text-xs text-[#4b5a75] mt-1">{ch.summary}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center space-y-4">
              <p className="gba-inset p-4 text-xs font-bold text-[#142342] max-w-lg mx-auto">
                {run.eventResult}
              </p>
              <button
                type="button"
                onClick={onFinishEvent}
                className="gba-btn gba-btn-gold px-6 py-2 font-pixel text-xs"
              >
                CONTINUE EXPEDITION ▶
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE: SUMMARY */}
      {run.phase === 'SUMMARY' && (
        <div className="p-4 sm:p-6 text-center space-y-4">
          <Trophy className="w-10 h-10 text-[#eab308] mx-auto" />
          <div className="font-pixel text-sm text-[#1b3b66]">
            {run.outcome === 'cleared'
              ? 'EXPEDITION CONQUERED!'
              : run.outcome === 'retired'
                ? 'EXPEDITION RETIRED SAFELY'
                : 'EXPEDITION ENDED IN DEFEAT'}
          </div>
          <p className="text-xs text-[#4b5a75] max-w-lg mx-auto">
            Temporary Run Gold, relics, and drafted cards have been cleanly reset. Your permanent
            cards and Story Mode saves remain completely untouched, and your DP + Records are banked!
          </p>

          <div className="gba-inset p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num text-xs max-w-xl mx-auto">
            <div>
              <div className="text-[9px] text-[#5b667d]">WAVE REACHED</div>
              <div className="font-bold">Wave {run.stage}</div>
            </div>
            <div>
              <div className="text-[9px] text-[#5b667d]">ACT</div>
              <div className="font-bold">Act {run.act}</div>
            </div>
            <div>
              <div className="text-[9px] text-[#5b667d]">BOSSES</div>
              <div className="font-bold">{run.bosses}</div>
            </div>
            <div>
              <div className="text-[9px] text-[#5b667d]">BANKED DP</div>
              <div className="font-bold text-[#a67a12]">+{run.bankableDp}</div>
            </div>
          </div>

          {newlyEarnedAchievementTitles.length > 0 && (
            <div className="border-2 border-[#15803d] bg-[#dcfce7] px-3 py-2 text-xs text-[#14532d] max-w-xl mx-auto">
              <strong>New Achievements Unlocked:</strong> {newlyEarnedAchievementTitles.join(' · ')}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="gba-btn gba-btn-gold px-6 py-2.5 font-pixel text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" /> PLAY AGAIN
            </button>
            <button
              type="button"
              onClick={onReturnToHub}
              className="gba-btn gba-btn-cream px-5 py-2.5 font-pixel text-xs whitespace-nowrap"
            >
              RETURN TO HUB
            </button>
          </div>
        </div>
      )}

      {/* CARD REMOVAL PICKER MODAL (SHOP / REST) */}
      {removalMode && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
          <div className="gba-frame max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
            <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between shrink-0">
              <span className="font-pixel text-[10px] text-[#fff0a8]">
                SELECT 1 MAIN DECK CARD TO REMOVE ({run.runDeck.mainDeck.length} →{' '}
                {run.runDeck.mainDeck.length - 1})
              </span>
              <button
                type="button"
                onClick={() => setRemovalMode(null)}
                className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8.5px]"
              >
                CANCEL
              </button>
            </div>
            <div className="p-3 flex-1 min-h-0 overflow-y-auto overscroll-contain grid sm:grid-cols-2 gap-2">
              {groupedMainCounts.map(({ card, count }) => {
                const frameTheme = classifyCardFrame(card);
                return (
                <div
                  key={card.passcode}
                  className="gba-inset p-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-pixel text-[9px] text-[#142342] truncate">
                      {card.name} ({count}x)
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[#4b5a75]">
                      <span
                        style={{ backgroundColor: frameTheme.badgeBg, color: frameTheme.badgeText }}
                        className="px-1 py-0.2 font-bold text-[9px] border border-black/25"
                      >
                        {frameTheme.shortLabel}
                      </span>
                      {card.atk !== undefined ? <span>ATK {card.atk}</span> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectCard(card)}
                      className="gba-btn gba-btn-cream p-1"
                      aria-label={`Inspect ${card.name}`}
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const check = removeCardFromRunDeck(run.runDeck, card.passcode, 'main');
                        if (!check.removed) return;
                        if (removalMode.source === 'shop') {
                          onBuyShopItem(removalMode.item, card.passcode);
                        } else {
                          onResolveRest('remove_card', card.passcode);
                        }
                        setRemovalMode(null);
                      }}
                      className="gba-btn gba-btn-red px-2 py-1 font-pixel text-[8px]"
                    >
                      CUT
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* RUN DECK INSPECTOR MODAL */}
      {deckInspectOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
          <div className="gba-frame max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
            <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between shrink-0">
              <span className="font-pixel text-[10px] text-[#fff0a8]">
                EXPEDITION RUN DECK ({run.runDeck.mainDeck.length} MAIN ·{' '}
                {run.runDeck.extraDeck.length} EXTRA)
              </span>
              <button
                type="button"
                onClick={() => setDeckInspectOpen(false)}
                className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8.5px]"
              >
                CLOSE
              </button>
            </div>
            <div className="p-3 flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3">
              <div>
                <div className="font-pixel text-[9px] text-[#1b3b66] mb-1.5">
                  MAIN DECK ({run.runDeck.mainDeck.length})
                </div>
                <div className="grid sm:grid-cols-2 gap-1.5">
                  {groupedMainCounts.map(({ card, count }) => {
                    const frameTheme = classifyCardFrame(card);
                    return (
                    <button
                      key={card.passcode}
                      type="button"
                      onClick={() => setInspectCard(card)}
                      className="gba-inset px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-[#ede4c6]"
                    >
                      <span className="text-xs font-bold truncate">
                        {count}x {card.name}
                      </span>
                      <span
                        style={{ backgroundColor: frameTheme.badgeBg, color: frameTheme.badgeText }}
                        className="px-1 py-0.2 font-bold text-[9px] border border-black/25 shrink-0"
                      >
                        {frameTheme.shortLabel}
                      </span>
                    </button>
                    );
                  })}
                </div>
              </div>
              {groupedExtraCounts.length > 0 && (
                <div>
                  <div className="font-pixel text-[9px] text-[#6b21a8] mb-1.5">
                    EXTRA DECK ({run.runDeck.extraDeck.length})
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {groupedExtraCounts.map(({ card, count }) => {
                      const frameTheme = classifyCardFrame(card);
                      return (
                      <button
                        key={card.passcode}
                        type="button"
                        onClick={() => setInspectCard(card)}
                        className="gba-inset px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-[#ede4c6]"
                      >
                        <span className="text-xs font-bold truncate">
                          {count}x {card.name}
                        </span>
                        <span
                          style={{ backgroundColor: frameTheme.badgeBg, color: frameTheme.badgeText }}
                          className="px-1 py-0.2 font-bold text-[9px] border border-black/25 shrink-0"
                        >
                          {frameTheme.shortLabel}
                        </span>
                      </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {inspectCard && (
        <CardInspectModal card={inspectCard} onClose={() => setInspectCard(null)} />
      )}
    </div>
  );
}
