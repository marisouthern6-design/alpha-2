import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Lock,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import type { MapId, SaveData, UndergroundTab } from '../types/game';
import {
  BOUNTY_CONTRACTS,
  getRotatingBlackMarketOffers,
  SHADOW_DUELS,
  UNDERGROUND_ARENAS,
  UNDERGROUND_OPPONENTS,
  UNDERGROUND_TIERS,
  UNDERGROUND_TOURNAMENTS,
  type BlackMarketOffer,
  type BountyContractDef,
  type BountyStageDef,
  type ShadowDuelDef,
  type UndergroundOpponentDef,
  type UndergroundTournamentDef,
} from '../data/undergroundData';
import {
  claimBountyReward,
  getActiveBountyStage,
  getCurrentUndergroundTier,
  getNextUndergroundTier,
  getRotationSeedForSave,
  getUndergroundState,
  purchaseBlackMarketOffer,
} from '../systems/undergroundSystem';
import { loadPurchasedBoardItems } from '../systems/boardStorage';
import { getCard, type TcgCard } from '../data/tcgCards';
import { CardInspectModal, PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

export type UndergroundDuelLaunchRequest =
  | { kind: 'opponent'; opponent: UndergroundOpponentDef }
  | { kind: 'tournament'; tournament: UndergroundTournamentDef; roundIdx: number }
  | { kind: 'shadow'; shadow: ShadowDuelDef }
  | { kind: 'bounty'; contract: BountyContractDef; stage: BountyStageDef };

interface UndergroundModalProps {
  save: SaveData;
  initialTab?: UndergroundTab;
  serverMarketSeed?: number;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onStartDuel: (req: UndergroundDuelLaunchRequest) => void;
  onWarpToMap?: (mapId: MapId) => void;
  onNotify?: (msg: string) => void;
  onClose: () => void;
}

export function UndergroundModal({
  save,
  initialTab = 'hub',
  serverMarketSeed,
  onUpdateSave,
  onStartDuel,
  onWarpToMap,
  onNotify,
  onClose,
}: UndergroundModalProps) {
  const [tab, setTab] = useState<UndergroundTab>(initialTab);
  const [inspectedCard, setInspectedCard] = useState<TcgCard | null>(null);
  const [marketBanner, setMarketBanner] = useState<string | null>(null);

  const ug = getUndergroundState(save);
  const currentTier = getCurrentUndergroundTier(ug.reputation);
  const nextTier = getNextUndergroundTier(ug.reputation);
  const progressPct = useMemo(() => {
    if (!nextTier) return 100;
    const span = Math.max(1, nextTier.minRep - currentTier.minRep);
    return Math.max(4, Math.min(100, Math.round(((ug.reputation - currentTier.minRep) / span) * 100)));
  }, [ug.reputation, currentTier, nextTier]);

  const rotationSeed = getRotationSeedForSave(save, serverMarketSeed);
  const marketOffers = useMemo(
    () => getRotatingBlackMarketOffers(rotationSeed, ug.reputation),
    [rotationSeed, ug.reputation]
  );
  const purchasedBoardKeys = loadPurchasedBoardItems();

  const handleBuyOffer = (offer: BlackMarketOffer) => {
    const res = purchaseBlackMarketOffer(save, offer);
    if (!res.ok) {
      audio.bump();
      setMarketBanner(res.error);
      onNotify?.(res.error);
      return;
    }
    audio.reward();
    onUpdateSave(() => res.next);
    setMarketBanner(res.summary);
    onNotify?.(res.summary);
  };

  const handleTrackBounty = (contractId: string) => {
    audio.cursor();
    onUpdateSave((prev) => {
      const prevUg = getUndergroundState(prev);
      return {
        ...prev,
        underground: {
          ...prevUg,
          activeBountyId: prevUg.activeBountyId === contractId ? undefined : contractId,
        },
      };
    });
  };

  const handleClaimBounty = (contractId: string) => {
    const res = claimBountyReward(save, contractId);
    if (!res) {
      audio.bump();
      return;
    }
    audio.reward();
    onUpdateSave(() => res.next);
    setMarketBanner(res.summary);
    onNotify?.(res.summary);
  };

  const handleStartTournament = (t: UndergroundTournamentDef) => {
    if (ug.reputation < t.minRep) {
      audio.bump();
      onNotify?.(`Requires ${t.minRep} Underground Reputation.`);
      return;
    }
    if (save.player.dp < t.entryFeeDp) {
      audio.bump();
      onNotify?.(`Need ${t.entryFeeDp} DP entry fee.`);
      return;
    }
    audio.confirm();
    onUpdateSave((prev) => ({
      ...prev,
      player: { ...prev.player, dp: prev.player.dp - t.entryFeeDp },
    }));
    onStartDuel({ kind: 'tournament', tournament: t, roundIdx: 0 });
  };

  const tabs: Array<{ id: UndergroundTab; label: string; icon: typeof Skull }> = [
    { id: 'hub', label: 'Network & Rep', icon: Crown },
    { id: 'arenas', label: 'Arenas & Cups', icon: Swords },
    { id: 'shadow', label: 'Shadow Duels', icon: Flame },
    { id: 'market', label: 'Black Market', icon: ShoppingBag },
    { id: 'bounties', label: 'Bounties', icon: Crosshair },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Underground Duelist Network"
    >
      <div className="w-full max-w-5xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden border-3 border-[#4c1d95] bg-[#0b1020] text-slate-100 shadow-[0_14px_45px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#1e1035] via-[#2b1047] to-[#131b33] border-b-2 border-[#7c3aed] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Skull className="w-4 h-4 text-[#c084fc] shrink-0" />
            <span className="font-pixel text-xs sm:text-sm text-[#f3e8ff] truncate">
              UNDERGROUND DUELIST NETWORK · {currentTier.title.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono-num">
            <span className="px-2 py-1 bg-[#160f29] border border-[#6d28d9] text-[#d8b4fe] font-bold">
              UG REP: {ug.reputation}
            </span>
            <span className="px-2 py-1 bg-[#1f1910] border border-[#d97706] text-[#fde68a] font-bold flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {save.player.dp} DP
            </span>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] text-[#142342] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> CLOSE
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 py-2 bg-[#12172b] border-b border-[#312e81] flex flex-wrap gap-1.5 shrink-0">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                audio.cursor();
                setTab(id);
              }}
              className={`px-3 py-1.5 font-pixel text-[9px] border-2 flex items-center gap-1.5 transition-colors ${
                tab === id
                  ? 'bg-[#6d28d9] text-[#fef08a] border-[#c084fc]'
                  : 'bg-[#1a2038] text-slate-300 border-[#334155] hover:border-[#8b5cf6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {marketBanner && (
          <div className="px-4 py-2 bg-[#1e1b4b] border-b border-[#818cf8] text-xs font-bold text-[#e0e7ff] flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#facc15]" /> {marketBanner}
            </span>
            <button
              onClick={() => setMarketBanner(null)}
              className="text-[10px] underline text-slate-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* 1. HUB & REPUTATION */}
          {tab === 'hub' && (
            <>
              <div className="grid md:grid-cols-3 gap-3">
                <div className="md:col-span-2 border-2 border-[#4c1d95] bg-[#13182e] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-pixel text-[#c084fc]">
                        SYNDICATE CLEARANCE TIER {currentTier.tier}
                      </div>
                      <div className="font-pixel text-base text-white mt-0.5">{currentTier.title}</div>
                    </div>
                    <div className="text-right font-mono-num text-xs">
                      <div className="text-[#fde68a] font-bold">{ug.reputation} UG Rep</div>
                      <div className="text-slate-400">
                        {nextTier ? `Next: ${nextTier.title} (${nextTier.minRep})` : 'Max Network Rank'}
                      </div>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-[#090d1a] border border-[#4c1d95] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{ width: `${progressPct}%`, backgroundColor: currentTier.badgeColor }}
                    />
                  </div>
                  <div className="text-xs text-slate-300">{currentTier.unlocksSummary}</div>
                </div>

                <div className="border-2 border-[#334155] bg-[#13182e] p-4 grid grid-cols-2 gap-2 text-xs font-mono-num">
                  <div className="bg-[#0b1020] border border-[#334155] p-2">
                    <div className="text-[9px] text-slate-400">RING WINS</div>
                    <div className="text-sm font-bold text-[#38bdf8]">{ug.wins}</div>
                  </div>
                  <div className="bg-[#0b1020] border border-[#334155] p-2">
                    <div className="text-[9px] text-slate-400">SHADOW WINS</div>
                    <div className="text-sm font-bold text-[#c084fc]">{ug.shadowWins}</div>
                  </div>
                  <div className="bg-[#0b1020] border border-[#334155] p-2">
                    <div className="text-[9px] text-slate-400">ARENAS</div>
                    <div className="text-sm font-bold text-[#facc15]">
                      {ug.discoveredArenaIds.length} / {UNDERGROUND_ARENAS.length}
                    </div>
                  </div>
                  <div className="bg-[#0b1020] border border-[#334155] p-2">
                    <div className="text-[9px] text-slate-400">CUPS WON</div>
                    <div className="text-sm font-bold text-[#4ade80]">
                      {ug.wonTournaments.length} / {UNDERGROUND_TOURNAMENTS.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Underground Arenas Across the Islands */}
              <div className="space-y-2">
                <div className="font-pixel text-[11px] text-[#38bdf8]">
                  HIDDEN UNDERGROUND ARENAS ACROSS THE ISLANDS
                </div>
                <div className="grid md:grid-cols-3 gap-3">
                  {UNDERGROUND_ARENAS.map((arena) => {
                    const unlocked = ug.reputation >= arena.minRep;
                    const visited = ug.discoveredArenaIds.includes(arena.id);
                    const onThisMap = save.position.mapId === arena.mapId;
                    return (
                      <div
                        key={arena.id}
                        className="border-2 bg-[#13182e] p-3.5 flex flex-col justify-between gap-3"
                        style={{ borderColor: unlocked ? arena.accentHex : '#334155' }}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="px-1.5 py-0.5 text-[9px] font-pixel border"
                              style={{
                                borderColor: arena.accentHex,
                                color: arena.accentHex,
                              }}
                            >
                              {arena.environmentTag}
                            </span>
                            {visited && (
                              <span className="text-[10px] font-bold text-[#4ade80] flex items-center gap-0.5">
                                <Check className="w-3 h-3" /> Discovered
                              </span>
                            )}
                          </div>
                          <div className="font-pixel text-xs text-white">{arena.name}</div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">{arena.description}</p>
                        </div>

                        <div className="pt-2 border-t border-[#1e293b] flex items-center justify-between gap-2">
                          {!unlocked ? (
                            <span className="text-[10px] text-amber-300 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Requires {arena.minRep} UG Rep
                            </span>
                          ) : onThisMap ? (
                            <span className="text-[10px] font-pixel text-[#4ade80]">CURRENT ARENA</span>
                          ) : onWarpToMap ? (
                            <button
                              onClick={() => {
                                audio.confirm();
                                onClose();
                                onWarpToMap(arena.mapId);
                              }}
                              className="gba-btn gba-btn-gold w-full py-1.5 font-pixel text-[9px] text-[#142342] flex items-center justify-center gap-1"
                            >
                              <Compass className="w-3.5 h-3.5" /> ENTER ARENA MAP
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#38bdf8]">Unlocked</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reputation Roadmap */}
              <div className="border-2 border-[#334155] bg-[#13182e] p-3.5 space-y-2">
                <div className="font-pixel text-[10px] text-[#fde68a]">REPUTATION PROGRESSION TIERS</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {UNDERGROUND_TIERS.map((t) => {
                    const reached = ug.reputation >= t.minRep;
                    return (
                      <div
                        key={t.tier}
                        className={`border p-2.5 text-xs ${
                          reached
                            ? 'bg-[#191534] border-[#8b5cf6] text-white'
                            : 'bg-[#0b1020] border-[#334155] text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between font-pixel text-[10px]">
                          <span style={{ color: t.badgeColor }}>
                            T{t.tier} · {t.title}
                          </span>
                          <span>{t.minRep} Rep</span>
                        </div>
                        <div className="text-[10px] mt-1 leading-snug">{t.unlocksSummary}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* 2. RANKED OPPONENTS & TOURNAMENTS */}
          {tab === 'arenas' && (
            <>
              <div className="space-y-2">
                <div className="font-pixel text-[11px] text-[#38bdf8]">
                  RANKED UNDERGROUND CHALLENGERS &amp; HIGH-STAKES ANTE DUELS
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                  {UNDERGROUND_OPPONENTS.map((opp) => {
                    const unlocked = ug.reputation >= opp.minRep;
                    const defeated = ug.defeatedOpponents.includes(opp.id);
                    const canAffordStake = save.player.dp >= opp.stakeDp;
                    const ace = getCard(opp.deck.acePasscode);
                    return (
                      <div
                        key={opp.id}
                        className="border-2 border-[#334155] bg-[#13182e] p-3 flex gap-3 items-center justify-between"
                      >
                        <div className="shrink-0">
                          <PixelCard
                            card={ace}
                            size="sm"
                            onClick={() => setInspectedCard(ace)}
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-pixel text-xs text-white truncate">{opp.name}</span>
                            {defeated && (
                              <span className="text-[10px] font-bold text-[#4ade80]">Cleared</span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-[#38bdf8]">{opp.title}</div>
                          <div className="text-[11px] text-slate-300">
                            {opp.deck.name} · {opp.startingLp ?? 8000} LP · Stake:{' '}
                            <span className="text-[#fbbf24] font-bold">
                              {opp.stakeDp > 0 ? `${opp.stakeDp} DP` : 'Free'}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#fde68a]">
                            Win: +{opp.rewardDp} DP · +{opp.rewardRep} Rep
                            {opp.rewardPlaymat ? ' · Playmat Unlock' : ''}
                            {opp.rewardClothing ? ' · Outfit Unlock' : ''}
                          </div>
                        </div>
                        <div className="shrink-0">
                          {!unlocked ? (
                            <div className="px-2.5 py-2 border border-[#475569] bg-[#0b1020] text-[9px] font-pixel text-amber-300 text-center">
                              <Lock className="w-3.5 h-3.5 mx-auto mb-1" />
                              {opp.minRep} REP
                            </div>
                          ) : (
                            <button
                              disabled={!canAffordStake}
                              onClick={() => {
                                audio.confirm();
                                onStartDuel({ kind: 'opponent', opponent: opp });
                              }}
                              className="gba-btn gba-btn-gold px-3 py-2 font-pixel text-[9px] text-[#142342] disabled:opacity-45"
                            >
                              DUEL ▶
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#1e293b]">
                <div className="font-pixel text-[11px] text-[#facc15] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> UNDERGROUND TOURNAMENTS &amp; SECRET CHAMPIONSHIP
                </div>
                <div className="grid md:grid-cols-3 gap-3">
                  {UNDERGROUND_TOURNAMENTS.map((cup) => {
                    const unlocked = ug.reputation >= cup.minRep;
                    const won = ug.wonTournaments.includes(cup.id);
                    const hiddenLocked = cup.isSecretChampionship && !unlocked;
                    return (
                      <div
                        key={cup.id}
                        className={`border-2 p-3.5 flex flex-col justify-between gap-3 ${
                          cup.isSecretChampionship
                            ? 'border-[#a855f7] bg-[#1a1030]'
                            : 'border-[#334155] bg-[#13182e]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-pixel text-[9px] text-[#fde68a]">
                              {cup.opponentIds.length}-ROUND BRACKET
                            </span>
                            {won && (
                              <span className="text-[10px] font-bold text-[#4ade80]">CHAMPION</span>
                            )}
                          </div>
                          <div className="font-pixel text-xs text-white">
                            {hiddenLocked ? '??? Secret Championship ???' : cup.name}
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            {hiddenLocked
                              ? `Reach ${cup.minRep} Underground Reputation to unmask the Shadow Sanctum championship event.`
                              : cup.subtitle}
                          </p>
                          <div className="text-[10px] text-[#38bdf8]">
                            Entry: {cup.entryFeeDp} DP · Prize: +{cup.rewardDp} DP, +{cup.rewardRep} Rep
                          </div>
                        </div>

                        <button
                          disabled={!unlocked || save.player.dp < cup.entryFeeDp}
                          onClick={() => handleStartTournament(cup)}
                          className="gba-btn gba-btn-gold w-full py-2 font-pixel text-[9px] text-[#142342] disabled:opacity-45"
                        >
                          {unlocked ? `ENTER (${cup.entryFeeDp} DP)` : `LOCKED (${cup.minRep} REP)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* 3. SHADOW DUELS */}
          {tab === 'shadow' && (
            <div className="space-y-3">
              <div className="border-2 border-[#7e22ce] bg-[#180d2d] p-3 text-xs text-[#e9d5ff]">
                <strong>Shadow Duel Rules:</strong> Special 8000 LP encounters inside darkened Shadow Realm arenas.
                An active Shadow Curse drains Life Points from both duelists during every End Phase. Victory yields Sacred Beast cards, Gothic cosmetics, and exclusive Shadow Playmats.
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {SHADOW_DUELS.map((sh) => {
                  const unlocked = ug.reputation >= sh.minRep;
                  const won = ug.defeatedOpponents.includes(sh.id);
                  const ace = getCard(sh.deck.acePasscode);
                  return (
                    <div
                      key={sh.id}
                      className="border-2 bg-[#120b24] p-3.5 flex gap-3 items-center justify-between"
                      style={{ borderColor: unlocked ? sh.auraHex : '#334155' }}
                    >
                      <div className="shrink-0">
                        <PixelCard
                          card={ace}
                          size="sm"
                          onClick={() => setInspectedCard(ace)}
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-xs text-[#f3e8ff] truncate">{sh.name}</span>
                          {won && <span className="text-[10px] font-bold text-[#4ade80]">Defeated</span>}
                        </div>
                        <div className="text-[10px] font-bold" style={{ color: sh.auraHex }}>
                          {sh.arenaTitle}
                        </div>
                        <div className="text-[11px] font-bold text-[#fca5a5]">{sh.hazardText}</div>
                        <div className="text-[10px] text-[#fde68a]">
                          Reward: +{sh.rewardDp} DP · +{sh.rewardRep} Rep · {Object.keys(sh.rewardCards).map((p) => getCard(p).name).join(', ')}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {!unlocked ? (
                          <div className="px-2.5 py-2 border border-[#4c1d95] bg-[#0b0716] text-[9px] font-pixel text-[#d8b4fe] text-center">
                            <Lock className="w-3.5 h-3.5 mx-auto mb-1" />
                            {sh.minRep} REP
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              audio.confirm();
                              onStartDuel({ kind: 'shadow', shadow: sh });
                            }}
                            className="gba-btn gba-btn-gold px-3 py-2 font-pixel text-[9px] text-[#142342]"
                          >
                            SHADOW DUEL ▶
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. BLACK MARKET */}
          {tab === 'market' && (
            <div className="space-y-3">
              <div className="border-2 border-[#334155] bg-[#13182e] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  Rotating Smuggler Stock (Seed #{rotationSeed}) — Authentic Yu-Gi-Oh! cards, 3-card Packs, Wardrobe gear &amp; Playmats. Click any card image to inspect full art &amp; text.
                </span>
                <span className="font-mono-num text-[#fde68a] font-bold">Balance: {save.player.dp} DP</span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {marketOffers.map((offer) => {
                  const lockedRep = ug.reputation < offer.minRep;
                  const ownedCosmetic =
                    offer.category === 'cosmetic' &&
                    offer.clothingKey &&
                    save.ownedClothing?.includes(offer.clothingKey);
                  const ownedMat =
                    offer.category === 'playmat' &&
                    offer.boardThemeId &&
                    purchasedBoardKeys.includes(`theme:${offer.boardThemeId}`);
                  const alreadyOwned = Boolean(ownedCosmetic || ownedMat);
                  const cantAfford = save.player.dp < offer.priceDp;
                  const card = offer.passcode ? getCard(offer.passcode) : null;
                  const packPreview = offer.packCardPasscodes?.[0] ? getCard(offer.packCardPasscodes[0]) : null;
                  const ownedCount = offer.passcode ? save.cardCollection[offer.passcode] ?? 0 : 0;

                  return (
                    <div
                      key={offer.id}
                      className="border-2 border-[#334155] bg-[#13182e] p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex gap-2.5 items-start">
                        {card && (
                          <PixelCard
                            card={card}
                            size="sm"
                            onClick={() => setInspectedCard(card)}
                          />
                        )}
                        {!card && packPreview && (
                          <PixelCard
                            card={packPreview}
                            size="sm"
                            onClick={() => setInspectedCard(packPreview)}
                          />
                        )}
                        {!card && !packPreview && (
                          <div className="w-[74px] h-[108px] shrink-0 border-2 border-[#8b5cf6] bg-[#1e1035] flex flex-col items-center justify-center p-2 text-center">
                            <Award className="w-6 h-6 text-[#facc15] mb-1" />
                            <span className="font-pixel text-[8px] text-[#e9d5ff]">{offer.badgeText}</span>
                          </div>
                        )}

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="px-1.5 py-0.5 bg-[#0b1020] border border-[#475569] text-[9px] font-pixel text-[#38bdf8]">
                              {offer.badgeText}
                            </span>
                            {card && (
                              <span className="text-[10px] font-mono-num text-slate-300">Owned: {ownedCount}</span>
                            )}
                          </div>
                          <div className="font-pixel text-[11px] text-white leading-snug">
                            {card ? card.name : offer.name}
                          </div>
                          <p className="text-[10px] text-slate-300 leading-snug">{offer.description}</p>
                        </div>
                      </div>

                      <button
                        disabled={lockedRep || alreadyOwned || cantAfford}
                        onClick={() => handleBuyOffer(offer)}
                        className="gba-btn gba-btn-gold w-full py-1.5 font-pixel text-[9px] text-[#142342] disabled:opacity-45"
                      >
                        {alreadyOwned
                          ? 'ALREADY OWNED'
                          : lockedRep
                            ? `NEED ${offer.minRep} UG REP`
                            : `BUY · ${offer.priceDp} DP`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. MULTI-STAGE BOUNTY BOARD */}
          {tab === 'bounties' && (
            <div className="space-y-3">
              <div className="border-2 border-[#334155] bg-[#13182e] p-3 text-xs text-slate-200">
                Track a Bounty Target, follow their island district clue across Duel Academy, defeat every stage, and claim rare cards, DP, Wardrobe unlocks, and Playmats!
              </div>

              <div className="space-y-3">
                {BOUNTY_CONTRACTS.map((contract) => {
                  const unlocked = ug.reputation >= contract.minRep;
                  const prog = ug.bountiesProgress[contract.id];
                  const defeatedSet = new Set(prog?.defeatedStages ?? []);
                  const allCleared = contract.stages.every((s) => defeatedSet.has(s.stage));
                  const claimed = Boolean(prog?.claimed);
                  const activeStage = getActiveBountyStage(save, contract);
                  const isTracked = ug.activeBountyId === contract.id;

                  return (
                    <div
                      key={contract.id}
                      className={`border-2 p-3.5 space-y-2.5 ${
                        isTracked
                          ? 'border-[#facc15] bg-[#1b1a30]'
                          : 'border-[#334155] bg-[#13182e]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 bg-[#7f1d1d] border border-[#ef4444] font-pixel text-[9px] text-[#fecaca]">
                              {contract.difficulty}
                            </span>
                            <span className="font-pixel text-xs text-white">{contract.codeName}</span>
                            {isTracked && (
                              <span className="px-1.5 py-0.5 bg-[#854d0e] text-[#fef08a] font-pixel text-[8px]">
                                TRACKING
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300 mt-1">{contract.summary}</p>
                        </div>

                        <div className="text-right text-[10px] font-mono-num text-[#fde68a]">
                          <div>Final Bounty: +{contract.finalRewardDp} DP · +{contract.finalRewardRep} Rep</div>
                          <div className="text-[#38bdf8]">
                            {Object.keys(contract.finalRewardCards).map((p) => getCard(p).name).join(' + ')}
                          </div>
                        </div>
                      </div>

                      {/* Stages Strip */}
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {contract.stages.map((st) => {
                          const stageDone = defeatedSet.has(st.stage);
                          const isCurrent = activeStage?.stage.stage === st.stage;
                          const ace = getCard(st.deck.acePasscode);
                          const onTargetMap = save.position.mapId === st.mapId;
                          return (
                            <div
                              key={st.stage}
                              className={`border p-2.5 flex gap-2 items-center ${
                                stageDone
                                  ? 'border-[#16a34a] bg-[#0c1f17]'
                                  : isCurrent
                                    ? 'border-[#f59e0b] bg-[#1c1614]'
                                    : 'border-[#334155] bg-[#0b1020] opacity-70'
                              }`}
                            >
                              <PixelCard
                                card={ace}
                                size="xs"
                                onClick={() => setInspectedCard(ace)}
                              />
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="text-[10px] font-pixel text-white truncate">
                                  S{st.stage}: {st.targetName}
                                </div>
                                <div className="text-[10px] text-[#38bdf8] truncate">{st.locationLabel}</div>
                                <div className="text-[10px] text-slate-300 leading-tight">{st.clueText}</div>
                                {!stageDone && unlocked && isCurrent && (
                                  <div className="pt-1 flex flex-wrap gap-1">
                                    {onTargetMap ? (
                                      <button
                                        onClick={() => {
                                          audio.confirm();
                                          onStartDuel({ kind: 'bounty', contract, stage: st });
                                        }}
                                        className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] text-[#142342]"
                                      >
                                        INTERCEPT ▶
                                      </button>
                                    ) : onWarpToMap ? (
                                      <button
                                        onClick={() => {
                                          audio.confirm();
                                          onClose();
                                          onWarpToMap(st.mapId);
                                        }}
                                        className="gba-btn gba-btn-blue px-2 py-1 font-pixel text-[8px]"
                                      >
                                        GO TO ZONE ▶
                                      </button>
                                    ) : null}
                                  </div>
                                )}
                                {stageDone && (
                                  <div className="text-[9px] font-pixel text-[#4ade80]">ELIMINATED ✓</div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {!unlocked ? (
                          <span className="text-[10px] font-pixel text-amber-300">
                            Requires {contract.minRep} UG Rep
                          </span>
                        ) : claimed ? (
                          <span className="text-[10px] font-pixel text-[#4ade80]">CONTRACT COMPLETED &amp; CLAIMED</span>
                        ) : allCleared ? (
                          <button
                            onClick={() => handleClaimBounty(contract.id)}
                            className="gba-btn gba-btn-gold px-3.5 py-1.5 font-pixel text-[9px] text-[#142342]"
                          >
                            CLAIM FINAL REWARD (+{contract.finalRewardDp} DP)
                          </button>
                        ) : (
                          <button
                            onClick={() => handleTrackBounty(contract.id)}
                            className={`gba-btn px-3 py-1.5 font-pixel text-[9px] ${
                              isTracked ? 'gba-btn-gold text-[#142342]' : 'gba-btn-cream text-[#142342]'
                            }`}
                          >
                            {isTracked ? 'TRACKING ACTIVE' : 'TRACK CONTRACT'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {inspectedCard && (
        <CardInspectModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
      )}
    </div>
  );
}
