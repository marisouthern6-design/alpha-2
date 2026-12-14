import { useEffect, useMemo, useState } from 'react';
import { Bike, Gift, Package, ShoppingBag, Sparkles, X } from 'lucide-react';
import type { SaveData } from '../types/game';
import { CARD_BY_PASSCODE, TCG_CARDS, type TcgCard } from '../data/tcgCards';
import { BOOSTER_PACKS, type BoosterPackDef, FEATURED_SINGLES } from '../systems/economyCatalog';
import { getCardBanlistTier } from '../systems/deckValidation';
import { stampCardHistory } from '../systems/saveSystem';
import { formatWeatherLabel } from '../systems/academicSystem';
import { getFacultyShopDiscount } from '../systems/livingAcademySystem';
import { recordCanonicalMerchantTx } from '../systems/canonicalCharacter';
import { CardInspectModal, PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

interface CardShopModalProps {
  save: SaveData;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const DAILY_PROMO_POOL = [
  '57116033', // Winged Kuriboh
  '40044918', // Elemental HERO Stratos
  '70095154', // Cyber Dragon
  '24094653', // Polymerization
  '45906428', // Miracle Fusion
  '37630732', // Power Bond
  '63035430', // Skyscraper
  '44095762', // Mirror Force
  '83764718', // Monster Reborn
  '22020907', // Hero Signal
];

const DRAFT_PACK_COST = 750;
const FOIL_STAMP_COST = 1200;

interface BikeCatalogItem {
  id: 'academy_bike' | 'turbo_bike';
  name: string;
  cost: number;
  speedLabel: string;
  desc: string;
  accentHex: string;
}

const DUEL_BIKES: BikeCatalogItem[] = [
  {
    id: 'academy_bike',
    name: 'Academy Duel Bike',
    cost: 1200,
    speedLabel: '9.8 tiles/s (+133% vs Walk)',
    desc: 'KaibaCorp crimson aluminum commuter cycle. Faster than sprinting across Duel Academy, Harbor, Oasis, and Domino City!',
    accentHex: '#dc2626',
  },
  {
    id: 'turbo_bike',
    name: 'Turbo Mach Duel Bike',
    cost: 2600,
    speedLabel: '11.6 tiles/s (+176% vs Walk)',
    desc: 'High-output sapphire Duel Runner frame with hyper-glide tires for maximum overworld exploration speed.',
    accentHex: '#0284c7',
  },
];

export function CardShopModal({
  save,
  onUpdateSave,
  onNotify,
  onClose,
}: CardShopModalProps) {
  const [tab, setTab] = useState<'packs' | 'singles' | 'sinks' | 'bike'>('packs');
  const [pulledCards, setPulledCards] = useState<TcgCard[]>([]);
  const [inspectCard, setInspectCard] = useState<TcgCard | null>(null);
  const [openingPack, setOpeningPack] = useState(false);
  const [foilQuery, setFoilQuery] = useState('');

  useEffect(() => {
    const prev = audio.getCurrentTrack();
    audio.startBgm('anime_cheerful');
    return () => {
      if (prev) audio.startBgm(prev);
    };
  }, []);

  const singles = useMemo(
    () =>
      FEATURED_SINGLES.map((item) => ({
        ...item,
        banlist: getCardBanlistTier(item.passcode),
        card: CARD_BY_PASSCODE[item.passcode] ?? TCG_CARDS[0],
      })),
    []
  );

  const ownedStampCandidates = useMemo(() => {
    const q = foilQuery.trim().toLowerCase();
    return Object.entries(save.cardCollection)
      .filter(([, count]) => count > 0)
      .map(([code]) => CARD_BY_PASSCODE[code])
      .filter((c): c is TcgCard => {
        if (!c || save.foilStampedCards?.includes(c.passcode)) return false;
        if (!q) return true;
        return c.name.toLowerCase().includes(q) || c.passcode.includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [save.cardCollection, save.foilStampedCards, foilQuery]);

  const weatherNow = save.academic?.weather ?? save.settings?.weather ?? 'breeze';
  const weatherLabel = formatWeatherLabel(weatherNow);
  const promoAvailable = save.dailyPromoClaimedDay !== save.academic.day;
  const facultyDiscount = getFacultyShopDiscount(save);
  const discountPct = Math.round(facultyDiscount * 100);
  const effectiveCost = (base: number) => Math.max(1, Math.round(base * (1 - facultyDiscount)));

  const claimDailyPromo = () => {
    if (!promoAvailable) {
      audio.cancel();
      onNotify("Today's Campus Promo Pack has already been claimed. Come back tomorrow!");
      return;
    }
    const pulls: TcgCard[] = [];
    for (let i = 0; i < 3; i++) {
      const code = DAILY_PROMO_POOL[Math.floor(Math.random() * DAILY_PROMO_POOL.length)];
      pulls.push(CARD_BY_PASSCODE[code] ?? TCG_CARDS[0]);
    }
    onUpdateSave((prev) => {
      const nextCol = { ...prev.cardCollection };
      let nextHistory = prev.cardHistory ?? {};
      for (const c of pulls) {
        nextCol[c.passcode] = (nextCol[c.passcode] ?? 0) + 1;
        nextHistory = stampCardHistory(
          { ...prev, cardHistory: nextHistory },
          c.passcode,
          `Daily No-Buy Campus Promo Pack (${weatherLabel})`
        );
      }
      return {
        ...prev,
        dailyPromoClaimedDay: prev.academic.day,
        cardCollection: nextCol,
        cardHistory: nextHistory,
      };
    });
    setPulledCards(pulls);
    audio.reward();
    onNotify('Claimed your free Daily Campus Promo Pack!');
  };

  const buyPack = async (pack: BoosterPackDef) => {
    if (openingPack) return;
    const finalCost = effectiveCost(pack.cost);
    if (save.player.dp < finalCost) {
      audio.cancel();
      onNotify(`Need ${finalCost} DP for ${pack.name}.`);
      return;
    }
    setOpeningPack(true);
    let passcodes: string[] = [];
    try {
      const res = await fetch('/api/economy/open-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId: pack.id, currentDp: save.player.dp }),
      });
      if (res.ok) {
        const data = (await res.json()) as { pulledPasscodes?: string[] };
        if (Array.isArray(data.pulledPasscodes) && data.pulledPasscodes.length > 0) {
          passcodes = data.pulledPasscodes;
        }
      }
    } catch {
      // Fallback gracefully when running offline
    }
    if (passcodes.length === 0) {
      for (let i = 0; i < 3; i++) {
        passcodes.push(pack.poolPasscodes[Math.floor(Math.random() * pack.poolPasscodes.length)]);
      }
    }
    const pulls: TcgCard[] = passcodes.map((code) => CARD_BY_PASSCODE[code] ?? TCG_CARDS[0]);
    recordCanonicalMerchantTx({ shopTxCount: 1, shopDpSpent: finalCost });
    onUpdateSave((prev) => {
      const nextCol = { ...prev.cardCollection };
      let nextHistory = prev.cardHistory ?? {};
      for (const c of pulls) {
        nextCol[c.passcode] = (nextCol[c.passcode] ?? 0) + 1;
        nextHistory = stampCardHistory(
          { ...prev, cardHistory: nextHistory },
          c.passcode,
          `Pulled from ${pack.name} in ${weatherLabel} at Dorothy's Shop`
        );
      }
      return {
        ...prev,
        player: { ...prev.player, dp: prev.player.dp - finalCost },
        cardCollection: nextCol,
        cardHistory: nextHistory,
        merchantStats: {
          shopTxCount: (prev.merchantStats?.shopTxCount ?? 0) + 1,
          shopDpSpent: (prev.merchantStats?.shopDpSpent ?? 0) + finalCost,
          foilStampsApplied: prev.merchantStats?.foilStampsApplied ?? (prev.foilStampedCards?.length ?? 0),
          draftPacksOpened: prev.merchantStats?.draftPacksOpened ?? 0,
          blackMarketTxCount: prev.merchantStats?.blackMarketTxCount ?? 0,
        },
      };
    });
    setPulledCards(pulls);
    setOpeningPack(false);
    audio.reward();
    onNotify(`Opened ${pack.name}!`);
  };

  const buyDraftPack = () => {
    const finalCost = effectiveCost(DRAFT_PACK_COST);
    if (save.player.dp < finalCost) {
      audio.cancel();
      onNotify(`Need ${finalCost} DP for the Sealed Arena Draft Pack.`);
      return;
    }
    const draftPool = [
      ...FEATURED_SINGLES.map((s) => s.passcode),
      ...BOOSTER_PACKS.flatMap((p) => p.poolPasscodes),
    ];
    const pulls: TcgCard[] = [];
    for (let i = 0; i < 6; i++) {
      const code = draftPool[Math.floor(Math.random() * draftPool.length)];
      pulls.push(CARD_BY_PASSCODE[code] ?? TCG_CARDS[0]);
    }
    recordCanonicalMerchantTx({ shopTxCount: 1, shopDpSpent: finalCost, draftPacksOpened: 1 });
    onUpdateSave((prev) => {
      const nextCol = { ...prev.cardCollection };
      let nextHistory = prev.cardHistory ?? {};
      for (const c of pulls) {
        nextCol[c.passcode] = (nextCol[c.passcode] ?? 0) + 1;
        nextHistory = stampCardHistory(
          { ...prev, cardHistory: nextHistory },
          c.passcode,
          `Drafted in Sealed Arena Pack (${weatherLabel})`
        );
      }
      return {
        ...prev,
        player: { ...prev.player, dp: prev.player.dp - finalCost },
        cardCollection: nextCol,
        cardHistory: nextHistory,
        merchantStats: {
          shopTxCount: (prev.merchantStats?.shopTxCount ?? 0) + 1,
          shopDpSpent: (prev.merchantStats?.shopDpSpent ?? 0) + finalCost,
          foilStampsApplied: prev.merchantStats?.foilStampsApplied ?? (prev.foilStampedCards?.length ?? 0),
          draftPacksOpened: (prev.merchantStats?.draftPacksOpened ?? 0) + 1,
          blackMarketTxCount: prev.merchantStats?.blackMarketTxCount ?? 0,
        },
      };
    });
    setPulledCards(pulls);
    setTab('packs');
    audio.reward();
    onNotify('Opened 6-Card Sealed Arena Draft Pack!');
  };

  const stampFoilCard = (card: TcgCard) => {
    const finalCost = effectiveCost(FOIL_STAMP_COST);
    if (save.player.dp < finalCost) {
      audio.cancel();
      onNotify(`Need ${finalCost} DP for a Prismatic Foil Stamp.`);
      return;
    }
    recordCanonicalMerchantTx({ shopTxCount: 1, shopDpSpent: finalCost, foilStampsApplied: 1 });
    onUpdateSave((prev) => {
      const nextFoil = Array.from(new Set([...(prev.foilStampedCards ?? []), card.passcode]));
      return {
        ...prev,
        player: { ...prev.player, dp: prev.player.dp - finalCost },
        foilStampedCards: nextFoil,
        cardHistory: stampCardHistory(
          prev,
          card.passcode,
          `Applied Dorothy's Prismatic Foil Stamp`
        ),
        merchantStats: {
          shopTxCount: (prev.merchantStats?.shopTxCount ?? 0) + 1,
          shopDpSpent: (prev.merchantStats?.shopDpSpent ?? 0) + finalCost,
          foilStampsApplied: nextFoil.length,
          draftPacksOpened: prev.merchantStats?.draftPacksOpened ?? 0,
          blackMarketTxCount: prev.merchantStats?.blackMarketTxCount ?? 0,
        },
      };
    });
    audio.reward();
    onNotify(`Prismatic Foil Stamped ${card.name}!`);
  };

  const buySingle = (passcode: string, cost: number, name: string) => {
    const finalCost = effectiveCost(cost);
    if (save.player.dp < finalCost) {
      audio.cancel();
      onNotify(`Need ${finalCost} DP for ${name}.`);
      return;
    }
    recordCanonicalMerchantTx({ shopTxCount: 1, shopDpSpent: finalCost });
    onUpdateSave((prev) => ({
      ...prev,
      player: { ...prev.player, dp: prev.player.dp - finalCost },
      cardCollection: {
        ...prev.cardCollection,
        [passcode]: (prev.cardCollection[passcode] ?? 0) + 1,
      },
      cardHistory: stampCardHistory(
        prev,
        passcode,
        `Picked up single at Dorothy's Shop (${weatherLabel})`
      ),
      merchantStats: {
        shopTxCount: (prev.merchantStats?.shopTxCount ?? 0) + 1,
        shopDpSpent: (prev.merchantStats?.shopDpSpent ?? 0) + finalCost,
        foilStampsApplied: prev.merchantStats?.foilStampsApplied ?? (prev.foilStampedCards?.length ?? 0),
        draftPacksOpened: prev.merchantStats?.draftPacksOpened ?? 0,
        blackMarketTxCount: prev.merchantStats?.blackMarketTxCount ?? 0,
      },
    }));
    audio.reward();
    onNotify(`Purchased ${name}!`);
  };

  const buyBike = (bike: BikeCatalogItem) => {
    if (save.bikeOwned === bike.id) {
      onUpdateSave((prev) => ({ ...prev, bikeEquipped: !prev.bikeEquipped }));
      audio.cursor();
      onNotify(save.bikeEquipped ? `Dismounted ${bike.name}.` : `Equipped ${bike.name}! Press [B] outdoors to ride.`);
      return;
    }
    const finalCost = effectiveCost(bike.cost);
    if (save.player.dp < finalCost) {
      audio.cancel();
      onNotify(`Need ${finalCost} DP for ${bike.name}.`);
      return;
    }
    recordCanonicalMerchantTx({ shopTxCount: 1, shopDpSpent: finalCost });
    onUpdateSave((prev) => ({
      ...prev,
      player: { ...prev.player, dp: prev.player.dp - finalCost },
      bikeOwned: bike.id,
      bikeEquipped: true,
      merchantStats: {
        shopTxCount: (prev.merchantStats?.shopTxCount ?? 0) + 1,
        shopDpSpent: (prev.merchantStats?.shopDpSpent ?? 0) + finalCost,
        foilStampsApplied: prev.merchantStats?.foilStampsApplied ?? (prev.foilStampedCards?.length ?? 0),
        draftPacksOpened: prev.merchantStats?.draftPacksOpened ?? 0,
        blackMarketTxCount: prev.merchantStats?.blackMarketTxCount ?? 0,
      },
    }));
    audio.reward();
    onNotify(`Purchased ${bike.name}! Press [B] anytime outdoors to mount or dismount.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070c17]/80 p-3">
      <div className="gba-frame w-full max-w-3xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
        <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="gba-rivet" aria-hidden="true" />
            <ShoppingBag className="w-4 h-4 text-[#fff0a8]" />
            <h2 className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
              DOROTHY’S ACADEMY CARD SHOP
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            {discountPct > 0 && (
              <span className="font-pixel text-[9px] text-[#bbf7d0] bg-[#14532d] border border-[#22c55e] px-2 py-0.5">
                FACULTY -{discountPct}%
              </span>
            )}
            <span className="font-pixel text-[11px] text-[#fff0a8] bg-[#0b1326] border-2 border-[#e8b931] px-2.5 py-0.5">
              {save.player.dp} DP
            </span>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2 py-1 text-xs"
              aria-label="Close Card Shop"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-[#ebe4cb] border-b-2 border-[#96a4bd] px-4 py-2 flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => {
              audio.cursor();
              setTab('packs');
            }}
            className={`gba-btn px-3 py-1.5 font-pixel text-[10px] ${
              tab === 'packs' ? 'gba-btn-gold font-bold' : 'gba-btn-cream'
            }`}
          >
            BOOSTER PACKS
          </button>
          <button
            onClick={() => {
              audio.cursor();
              setTab('singles');
            }}
            className={`gba-btn px-3 py-1.5 font-pixel text-[10px] ${
              tab === 'singles' ? 'gba-btn-gold font-bold' : 'gba-btn-cream'
            }`}
          >
            CURATED SINGLES
          </button>
          <button
            onClick={() => {
              audio.cursor();
              setTab('sinks');
            }}
            className={`gba-btn px-3 py-1.5 font-pixel text-[10px] ${
              tab === 'sinks' ? 'gba-btn-gold font-bold' : 'gba-btn-cream'
            }`}
          >
            DRAFT &amp; FOIL STUDIO
          </button>
          <button
            onClick={() => {
              audio.cursor();
              setTab('bike');
            }}
            className={`gba-btn px-3 py-1.5 font-pixel text-[10px] flex items-center gap-1 ${
              tab === 'bike' ? 'gba-btn-gold font-bold' : 'gba-btn-cream'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>GEAR &amp; BIKE</span>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 space-y-3 p-4 bg-[#f6f2e2]">
          {tab === 'packs' && (
            <>
              {/* Daily No-Buy Campus Promo Pack */}
              <div className="gba-inset border-2 border-[#15803d] bg-[#e6f4ea] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Gift className="w-5 h-5 text-[#15803d] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#14532d]">
                      Daily Campus Promo Pack (Not Sold for DP!)
                    </div>
                    <p className="text-[11px] text-[#1e3a2f]">
                      One complimentary 3-card academy prize pack per day. Cannot be bought with DP.
                    </p>
                  </div>
                </div>
                <button
                  disabled={!promoAvailable}
                  onClick={claimDailyPromo}
                  className={`gba-btn px-3 py-1.5 font-pixel text-[10px] font-bold shrink-0 ${
                    promoAvailable
                      ? 'gba-btn-emerald'
                      : 'gba-btn-cream opacity-50 cursor-not-allowed'
                  }`}
                >
                  {promoAvailable ? 'CLAIM FREE PROMO ▶' : `CLAIMED TODAY (DAY ${save.academic.day})`}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {BOOSTER_PACKS.map((pack) => (
                  <div
                    key={pack.id}
                    className="gba-inset p-3 flex flex-col justify-between gap-2.5 bg-[#efe9d4]"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#142342]">
                        <Package className="w-4 h-4 text-[#a67a12] shrink-0" />
                        <span>{pack.name}</span>
                      </div>
                      <p className="text-[11px] text-[#334155] mt-1 leading-snug">{pack.desc}</p>
                    </div>
                    <button
                      onClick={() => buyPack(pack)}
                      className="gba-btn gba-btn-steel w-full py-1.5 font-pixel text-[10px]"
                    >
                      BUY PACK · {effectiveCost(pack.cost)} DP
                    </button>
                  </div>
                ))}
              </div>

              {pulledCards.length > 0 && (
                <div className="gba-tech-stage p-3">
                  <div className="flex items-center gap-1.5 font-pixel text-[11px] text-[#fff0a8] mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#e8b931]" />
                    <span>LATEST BOOSTER PULLS</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {pulledCards.map((c, idx) => (
                      <div key={`${c.passcode}_${idx}`} className="flex flex-col items-center text-center gap-1">
                        <PixelCard
                          card={c}
                          size="sm"
                          onClick={() => {
                            audio.cursor();
                            setInspectCard(c);
                          }}
                        />
                        <div className="text-[10px] font-semibold text-slate-100 leading-tight">{c.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'singles' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {singles.map(({ passcode, cost, card, banlist }) => {
                const owned = save.cardCollection[passcode] ?? 0;
                return (
                  <div
                    key={passcode}
                    className="gba-inset p-2.5 flex items-center gap-2.5 bg-[#efe9d4]"
                  >
                    <PixelCard
                      card={card}
                      size="sm"
                      onClick={() => {
                        audio.cursor();
                        setInspectCard(card);
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#142342] truncate flex items-center gap-1.5">
                        <span className="truncate">{card.name}</span>
                        {banlist !== 'unlimited' && (
                          <span className="px-1 py-[1px] bg-[#e8b931] border border-[#142342] text-[#142342] font-pixel text-[7px] shrink-0">
                            {banlist === 'limited' ? 'LIM 1' : banlist === 'semi_limited' ? 'SEMI 2' : 'BAN'}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#4b5a75] font-medium">
                        Owned: <strong className="text-[#1b3b66]">{owned}</strong> · {card.archetype ?? card.category}
                      </div>
                      <button
                        onClick={() => buySingle(passcode, cost, card.name)}
                        className="gba-btn gba-btn-gold mt-1.5 px-2.5 py-1 font-pixel text-[9px] font-bold"
                      >
                        BUY · {effectiveCost(cost)} DP
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'sinks' && (
            <div className="space-y-3">
              <div className="gba-inset p-3 bg-[#e6eef9] border-[#26568f] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#142342]">
                    Sealed Arena Draft Pack (6 High-Impact Cards)
                  </div>
                  <p className="text-[11px] text-[#334155]">
                    High-stakes DP sink pulling 6 cards from featured singles &amp; GX booster pools.
                  </p>
                </div>
                <button
                  onClick={buyDraftPack}
                  className="gba-btn gba-btn-blue px-3 py-1.5 font-pixel text-[10px]"
                >
                  ENTER SEALED DRAFT · {effectiveCost(DRAFT_PACK_COST)} DP
                </button>
              </div>

              <div className="gba-inset p-3 bg-[#efe9d4] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#7c5308]">
                      Prismatic Foil Stamp Service · {effectiveCost(FOIL_STAMP_COST)} DP
                    </div>
                    <p className="text-[11px] text-[#334155]">
                      Apply Dorothy&apos;s collector foil provenance badge to any owned card (cosmetic prestige, zero balance inflation).
                    </p>
                  </div>
                  <input
                    type="text"
                    value={foilQuery}
                    onChange={(e) => setFoilQuery(e.target.value)}
                    placeholder="Filter owned cards..."
                    aria-label="Filter owned cards for foil stamp"
                    className="border-2 border-[#96a4bd] bg-white px-2 py-1 text-xs text-[#142342] w-full sm:w-52"
                  />
                </div>
                {ownedStampCandidates.length === 0 ? (
                  <p className="text-[11px] text-[#4b5a75] italic">
                    {foilQuery.trim()
                      ? `No un-stamped owned cards match "${foilQuery.trim()}".`
                      : 'All your currently owned cards are already foil stamped!'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                    {ownedStampCandidates.map((c) => (
                      <div
                        key={c.passcode}
                        className="border-2 border-[#96a4bd] bg-[#f6f2e2] p-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#142342] truncate">{c.name}</div>
                          <div className="text-[10px] text-[#4b5a75]">
                            Owned: {save.cardCollection[c.passcode] ?? 0}
                          </div>
                        </div>
                        <button
                          onClick={() => stampFoilCard(c)}
                          className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[9px] font-bold shrink-0"
                        >
                          FOIL · {effectiveCost(FOIL_STAMP_COST)} DP
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'bike' && (
            <div className="space-y-3">
              <div className="gba-inset p-3 bg-[#e6eef9] border-[#26568f]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#142342]">
                  <Bike className="w-4 h-4 text-[#26568f]" />
                  <span>KaibaCorp Campus Cycling &amp; Duel Bikes</span>
                </div>
                <p className="text-[11px] text-[#334155] mt-1">
                  Walking is 4.2 tiles/s and running is 6.6 tiles/s. Riding an Academy or Turbo Mach Duel Bike accelerates outdoor travel up to <strong>11.6 tiles/s</strong>! Press <strong>[B]</strong> or tap the top HUD Bike button outdoors anytime.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DUEL_BIKES.map((bike) => {
                  const owned = save.bikeOwned === bike.id;
                  const equipped = owned && Boolean(save.bikeEquipped);
                  const cost = effectiveCost(bike.cost);
                  const upgradedAlready = save.bikeOwned === 'turbo_bike' && bike.id === 'academy_bike';
                  return (
                    <div
                      key={bike.id}
                      className="gba-inset p-3 bg-[#efe9d4] flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#142342]">{bike.name}</span>
                          <span
                            className="px-1.5 py-0.5 font-pixel text-[8px] text-white border border-[#142342]"
                            style={{ backgroundColor: bike.accentHex }}
                          >
                            {bike.speedLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#334155] leading-snug">{bike.desc}</p>
                      </div>
                      <button
                        disabled={upgradedAlready}
                        onClick={() => buyBike(bike)}
                        className={`gba-btn w-full py-1.5 font-pixel text-[10px] font-bold ${
                          upgradedAlready
                            ? 'gba-btn-cream opacity-55 cursor-not-allowed'
                            : owned
                              ? equipped
                                ? 'gba-btn-emerald'
                                : 'gba-btn-blue'
                              : 'gba-btn-gold'
                        }`}
                      >
                        {upgradedAlready
                          ? 'OWNED SUPERIOR MODEL (TURBO)'
                          : owned
                            ? equipped
                              ? 'EQUIPPED (CLICK TO DISMOUNT)'
                              : 'OWNED (CLICK TO MOUNT)'
                            : `BUY ${bike.name.toUpperCase()} · ${cost} DP`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {inspectCard && (
        <CardInspectModal
          card={inspectCard}
          save={save}
          onClose={() => {
            audio.cancel();
            setInspectCard(null);
          }}
        />
      )}
    </div>
  );
}

