/**
 * Global Tournament Circuit & Competitive Division Modal
 * Weekly, Monthly, School, Island, Invitational, Seasonal & World Championships
 * across Single Elim, Double Elim, Round Robin, Best-of-Three, Tag-Team & Battle Royale.
 */

import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { SaveData, TournamentCategoryId } from '../types/game';
import {
  ARENA_VENUES,
  CATEGORY_LABELS,
  CIRCUIT_EVENTS,
  type CircuitEventDef,
  COMPETITIVE_DIVISIONS,
  FORMAT_LABELS,
  HOLOGRAM_CATALOG,
} from '../data/tournamentData';
import {
  abandonTournamentRun,
  computeAcademyRankingsLeaderboard,
  computeDormStandingsLeaderboard,
  getCompetitiveProfile,
  getCurrentTournamentMatch,
  getDivisionForRp,
  getNextDivisionForRp,
  getOpponentScoutingReport,
  isDivisionEligible,
  startTournamentRun,
} from '../systems/tournamentSystem';
import { getCard, type TcgCard } from '../data/tcgCards';
import { CardInspectModal, PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

export interface CircuitMatchLaunchRequest {
  event: CircuitEventDef;
  opponentName: string;
  roundSummary: string;
}

interface TournamentModalProps {
  save: SaveData;
  onUpdateSave: (next: SaveData) => void;
  onLaunchMatch: (req: CircuitMatchLaunchRequest) => void;
  onOpenSpectator: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function TournamentModal({
  save,
  onUpdateSave,
  onLaunchMatch,
  onOpenSpectator,
  onNotify,
  onClose,
}: TournamentModalProps) {
  const comp = getCompetitiveProfile(save);
  const currentDiv = getDivisionForRp(comp.rp);
  const nextDiv = getNextDivisionForRp(comp.rp);
  const activeMatchInfo = getCurrentTournamentMatch(save);

  const [tab, setTab] = useState<'circuit' | 'bracket' | 'rankings' | 'loadout'>(() =>
    comp.activeRun ? 'bracket' : 'circuit'
  );
  const [catFilter, setCatFilter] = useState<TournamentCategoryId | 'all'>('all');
  const [inspectedCard, setInspectedCard] = useState<TcgCard | null>(null);
  const academyLeaderboard = useMemo(() => computeAcademyRankingsLeaderboard(save), [save]);
  const dormStandings = useMemo(() => computeDormStandingsLeaderboard(save), [save]);
  const opponentScout = useMemo(
    () =>
      activeMatchInfo
        ? getOpponentScoutingReport(activeMatchInfo.opponentName, save)
        : null,
    [activeMatchInfo, save]
  );

  const filteredEvents = useMemo(
    () =>
      catFilter === 'all'
        ? CIRCUIT_EVENTS
        : CIRCUIT_EVENTS.filter((e) => e.category === catFilter),
    [catFilter]
  );

  const rpProgressPct = useMemo(() => {
    if (!nextDiv) return 100;
    const span = Math.max(1, nextDiv.minRp - currentDiv.minRp);
    return Math.min(100, Math.max(4, Math.round(((comp.rp - currentDiv.minRp) / span) * 100)));
  }, [comp.rp, currentDiv.minRp, nextDiv]);

  const handleEnterEvent = (event: CircuitEventDef) => {
    if (!isDivisionEligible(currentDiv.id, event.minDivision)) {
      const reqDiv = COMPETITIVE_DIVISIONS.find((d) => d.id === event.minDivision);
      audio.bump();
      onNotify(`Requires ${reqDiv?.name ?? 'higher'} Division (${reqDiv?.minRp ?? 0} RP).`);
      return;
    }
    audio.confirm();
    const updated = startTournamentRun(save, event);
    onUpdateSave(updated);
    setTab('bracket');
    onNotify(`Entered ${event.title} at ${ARENA_VENUES[event.venueId].name}!`);
  };

  const handlePlayNextMatch = () => {
    if (!activeMatchInfo) return;
    audio.confirm();
    onLaunchMatch({
      event: activeMatchInfo.event,
      opponentName: activeMatchInfo.opponentName,
      roundSummary: activeMatchInfo.roundSummary,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4">
      <div className="gba-frame max-w-5xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-3 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="gba-rivet" aria-hidden="true" />
            <Trophy className="w-4 h-4 text-[#facc15] shrink-0" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
              GLOBAL TOURNAMENT CIRCUIT · PRO RANKINGS
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                audio.cursor();
                onOpenSpectator();
              }}
              className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
            >
              SPECTATE LIVE
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> CLOSE
            </button>
          </div>
        </div>

        {/* Competitive Rank Banner */}
        <div
          className="px-4 py-2.5 border-b-2 border-[#142342] text-white flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{ background: currentDiv.bgHex }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 border-2 border-[#f8fafc] flex items-center justify-center font-pixel text-[9px] text-[#111827] shadow"
              style={{ background: currentDiv.badgeHex }}
            >
              {currentDiv.shortLabel}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-xs text-[#fff0a8]">{currentDiv.name}</span>
                <span className="px-1.5 py-0.5 bg-black/40 border border-white/25 text-[10px] font-bold">
                  {comp.equippedTitle}
                </span>
              </div>
              <div className="text-[11px] text-slate-200">{currentDiv.perkSummary}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num">
            <div>
              <div className="text-[10px] text-slate-300">RATING POINTS</div>
              <div className="font-bold text-[#fde047]">
                {comp.rp} RP {nextDiv ? ` / ${nextDiv.minRp} (${nextDiv.shortLabel})` : '(MAX TIER)'}
              </div>
              <div className="w-40 h-1.5 bg-black/50 border border-white/20 mt-0.5 overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{ width: `${rpProgressPct}%`, background: currentDiv.badgeHex }}
                />
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold">
                {comp.wins}W - {comp.losses}L
              </div>
              <div className="text-[10px] text-[#38bdf8]">
                {comp.tournamentsWon} Championships Won
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-3 py-2 bg-[#ebe4cb] border-b-2 border-[#142342] flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              { id: 'circuit', label: `Circuit Events (${CIRCUIT_EVENTS.length})`, icon: Trophy },
              {
                id: 'bracket',
                label: comp.activeRun ? 'Active Bracket (Live)' : 'Active Bracket',
                icon: Swords,
              },
              { id: 'rankings', label: 'Academy Rankings & Dorm Cup', icon: BarChart3 },
              { id: 'loadout', label: 'Rank Ladder, Titles & Holograms', icon: Sparkles },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                audio.cursor();
                setTab(id);
              }}
              className={`px-3 py-1.5 font-pixel text-[9px] border-2 flex items-center gap-1.5 ${
                tab === id
                  ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                  : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* Main Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 bg-[#f6f2e2]">
          {tab === 'circuit' && (
            <div className="space-y-3">
              {/* Category filters */}
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setCatFilter('all')}
                  className={`px-2 py-1 text-[10px] font-bold border ${
                    catFilter === 'all'
                      ? 'bg-[#142342] text-[#fff0a8] border-[#142342]'
                      : 'bg-white text-[#142342] border-[#96a4bd]'
                  }`}
                >
                  All Events
                </button>
                {(Object.keys(CATEGORY_LABELS) as TournamentCategoryId[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCatFilter(cat)}
                    className={`px-2 py-1 text-[10px] font-bold border ${
                      catFilter === cat
                        ? 'bg-[#142342] text-[#fff0a8] border-[#142342]'
                        : 'bg-white text-[#142342] border-[#96a4bd]'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                {filteredEvents.map((ev) => {
                  const venue = ARENA_VENUES[ev.venueId];
                  const eligible = isDivisionEligible(currentDiv.id, ev.minDivision);
                  const minDivMeta = COMPETITIVE_DIVISIONS.find((d) => d.id === ev.minDivision);
                  const alreadyWon = comp.wonEventIds.includes(ev.id);
                  const isActiveHere = comp.activeRun?.eventId === ev.id;
                  const firstRewardCode = Object.keys(ev.rewardCards)[0];
                  const previewCard = firstRewardCode ? getCard(firstRewardCode) : null;

                  return (
                    <div
                      key={ev.id}
                      className={`gba-inset p-3 flex flex-col justify-between gap-2.5 border-2 ${
                        isActiveHere ? 'border-[#ca8a04] bg-[#fef9c3]/45' : ''
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] font-pixel text-[8px]">
                                {CATEGORY_LABELS[ev.category].toUpperCase()}
                              </span>
                              <span className="px-1.5 py-0.5 bg-[#e0f2fe] text-[#0369a1] border border-[#7dd3fc] text-[9px] font-bold">
                                {FORMAT_LABELS[ev.format]}
                              </span>
                              {alreadyWon && (
                                <span className="px-1.5 py-0.5 bg-[#dcfce7] text-[#15803d] border border-[#86efac] text-[9px] font-bold">
                                  CLEARED ★
                                </span>
                              )}
                            </div>
                            <h3 className="font-pixel text-xs text-[#1b3b66] mt-1">{ev.title}</h3>
                          </div>
                          {previewCard && (
                            <div className="shrink-0">
                              <PixelCard
                                card={previewCard}
                                size="xs"
                                onClick={() => setInspectedCard(previewCard)}
                              />
                            </div>
                          )}
                        </div>

                        <p className="text-[11px] text-[#334155] leading-snug">{ev.description}</p>

                        <div className="text-[10px] font-bold text-[#475569] flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>Venue: {venue.name}</span>
                          <span>{ev.startingLp} LP</span>
                          <span style={{ color: minDivMeta?.badgeHex }}>
                            Min Rank: {minDivMeta?.shortLabel}
                          </span>
                        </div>

                        <div className="bg-[#ebe4cb] border border-[#cbbd94] px-2 py-1.5 text-[10px] space-y-0.5">
                          <div className="font-bold text-[#92400e]">
                            Rewards: +{ev.rewardDp} DP · +{ev.rewardRp} RP · Title &ldquo;{ev.rewardTitle}&rdquo;
                          </div>
                          <div className="text-[#475569]">
                            Prizes:{' '}
                            {Object.keys(ev.rewardCards)
                              .map((p) => getCard(p).name)
                              .join(', ')}
                            {ev.rewardHologramId ? ` · Hologram FX` : ''}
                            {ev.rewardBoardThemeId ? ` · Arena Playmat` : ''}
                            {ev.rewardClothing?.length ? ` · Exclusive Outfit` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        {isActiveHere ? (
                          <button
                            onClick={() => setTab('bracket')}
                            className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[9px]"
                          >
                            VIEW ACTIVE BRACKET ▶
                          </button>
                        ) : (
                          <button
                            disabled={!eligible || Boolean(comp.activeRun)}
                            onClick={() => handleEnterEvent(ev)}
                            className="gba-btn gba-btn-blue px-3 py-1.5 font-pixel text-[9px] disabled:opacity-45"
                          >
                            {!eligible
                              ? `LOCKED (${minDivMeta?.shortLabel})`
                              : comp.activeRun
                                ? 'FINISH ACTIVE CUP FIRST'
                                : 'ENTER TOURNAMENT ▶'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'bracket' && (
            <div className="space-y-4">
              {!comp.activeRun || !activeMatchInfo ? (
                <div className="gba-inset p-6 text-center space-y-3">
                  <Trophy className="w-10 h-10 text-[#b45309] mx-auto" />
                  <div className="font-pixel text-xs text-[#1b3b66]">
                    NO ACTIVE TOURNAMENT RUN
                  </div>
                  <p className="text-xs text-[#4b5a75] max-w-md mx-auto">
                    Select any eligible Weekly, School, Island, Monthly, Invitational, Seasonal, or World Championship tournament to generate your bracket and step onto the stage!
                  </p>
                  <button
                    onClick={() => setTab('circuit')}
                    className="gba-btn gba-btn-gold px-4 py-2 font-pixel text-[10px]"
                  >
                    BROWSE CIRCUIT EVENTS ▶
                  </button>
                </div>
              ) : (
                <>
                  {/* Active Venue & Match Spotlight */}
                  {(() => {
                    const venue = ARENA_VENUES[activeMatchInfo.event.venueId];
                    return (
                      <div className="gba-inset p-3.5 bg-[#0f172a] text-white border-2 border-[#142342] flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 bg-[#facc15] text-[#111827] font-pixel text-[8px]">
                              {FORMAT_LABELS[comp.activeRun.format].toUpperCase()}
                            </span>
                            <span className="px-2 py-0.5 bg-[#1e293b] border border-[#38bdf8] text-[#38bdf8] text-[10px] font-bold">
                              {venue.name}
                            </span>
                          </div>
                          <div className="font-pixel text-sm text-[#fff0a8]">
                            {comp.activeRun.title}
                          </div>
                          <div className="text-xs text-slate-300">
                            {activeMatchInfo.roundSummary} · Next Opponent:{' '}
                            <strong className="text-white">{activeMatchInfo.opponentName}</strong>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Crowd: {venue.crowdLabel} · {venue.lightingDesc}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={handlePlayNextMatch}
                            className="gba-btn gba-btn-gold px-4 py-2 font-pixel text-[10px] flex items-center gap-1.5 text-[#142342]"
                          >
                            <Swords className="w-4 h-4" /> PLAY NEXT MATCH ▶
                          </button>
                          <button
                            onClick={() => {
                              audio.cancel();
                              onUpdateSave(abandonTournamentRun(save));
                              onNotify('Forfeited current tournament run.');
                            }}
                            className="gba-btn gba-btn-red px-3 py-2 font-pixel text-[9px]"
                          >
                            FORFEIT
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Opponent Scouting Report */}
                  {opponentScout && (() => {
                    const aceCard = getCard(opponentScout.acePasscode);
                    return (
                      <div className="gba-inset p-3 flex flex-wrap sm:flex-nowrap items-center gap-3 bg-[#fffdf4]">
                        <div className="shrink-0">
                          <PixelCard
                            card={aceCard}
                            size="xs"
                            onClick={() => setInspectedCard(aceCard)}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-pixel text-[9px] text-[#26568f]">
                              OPPONENT SCOUTING DOSSIER
                            </span>
                            <span className="text-[10px] font-bold text-[#92400e]">
                              · Head-to-Head: {opponentScout.headToHead.wins}W-{opponentScout.headToHead.losses}L
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#142342]">
                            {opponentScout.profile.name} — {opponentScout.profile.title}
                          </div>
                          <div className="text-[11px] text-[#334155]">
                            Signature Ace: <strong>{opponentScout.aceName}</strong> ({opponentScout.aceStats}) ·{' '}
                            {opponentScout.deckSize}-Card Deck · Tier: {opponentScout.profile.aiDifficulty.toUpperCase()}
                          </div>
                          <div className="text-[10px] font-bold text-[#4b5a75]">
                            Tactical Profile: {opponentScout.strategyLabel} · Click card art to inspect effects
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Bracket Grid */}
                  <div className="space-y-2">
                    <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> TOURNAMENT BRACKET &amp; STANDINGS
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {comp.activeRun.matches.map((m) => (
                        <div
                          key={m.id}
                          className={`p-2.5 border-2 text-xs ${
                            m.status === 'active'
                              ? 'bg-[#fef9c3] border-[#ca8a04] shadow'
                              : m.status === 'done'
                                ? 'bg-[#ecfdf5] border-[#16a34a]'
                                : 'bg-white border-[#96a4bd]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[9px] font-pixel mb-1.5">
                            <span className="text-[#475569]">
                              R{m.round} · {m.bracketSide.toUpperCase()}
                            </span>
                            <span
                              className={
                                m.status === 'active'
                                  ? 'text-[#b45309]'
                                  : m.status === 'done'
                                    ? 'text-[#15803d]'
                                    : 'text-[#64748b]'
                              }
                            >
                              {m.status === 'active'
                                ? 'NOW'
                                : m.status === 'done'
                                  ? 'DONE'
                                  : 'NEXT'}
                            </span>
                          </div>
                          <div className="space-y-1 font-bold">
                            <div
                              className={`flex justify-between px-1.5 py-1 border ${
                                m.winner === m.playerA
                                  ? 'bg-[#dcfce7] border-[#16a34a]'
                                  : 'bg-[#f8fafc] border-[#cbd5e1]'
                              }`}
                            >
                              <span className="truncate">{m.playerA}</span>
                              <span className="font-mono-num">{m.scoreA}</span>
                            </div>
                            <div
                              className={`flex justify-between px-1.5 py-1 border ${
                                m.winner === m.playerB
                                  ? 'bg-[#dcfce7] border-[#16a34a]'
                                  : 'bg-[#f8fafc] border-[#cbd5e1]'
                              }`}
                            >
                              <span className="truncate">{m.playerB}</span>
                              <span className="font-mono-num">{m.scoreB}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'rankings' && (
            <div className="space-y-4">
              <div className="grid lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 gba-inset p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-[#26568f]" /> ACADEMY DUELIST RANKINGS
                    </span>
                    <span className="text-[10px] font-bold text-[#4b5a75]">
                      Updated Live from Pro Circuit &amp; Campus RP
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {academyLeaderboard.map((row) => (
                      <div
                        key={row.id}
                        className={`px-3 py-2 border-2 flex items-center justify-between gap-2 text-xs ${
                          row.isPlayer
                            ? 'bg-[#fef9c3] border-[#ca8a04] font-bold'
                            : 'bg-white border-[#cbd5e1]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-pixel text-[10px] w-6 text-[#1b3b66] shrink-0">
                            #{row.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[#142342] truncate">
                              {row.name} {row.isPlayer ? '(YOU)' : ''} ·{' '}
                              <span className="text-[#26568f] font-normal">{row.dormLabel}</span>
                            </div>
                            <div className="text-[10px] text-[#5b667d] truncate">{row.title}</div>
                          </div>
                        </div>
                        <div className="text-right font-mono-num shrink-0">
                          <div className="font-bold text-[#92400e]">{row.rp} RP</div>
                          <div className="text-[10px] text-[#4b5a75]">
                            {row.wins}W-{row.losses}L
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="gba-inset p-3 space-y-2.5">
                    <div className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-[#b45309]" /> INTER-DORM CUP STANDINGS
                    </div>
                    <p className="text-[11px] text-[#4b5a75] leading-snug">
                      Earn Dorm Points for your house by arriving on time to class, completing Practical Labs, Daily Activities, and Dorm Training.
                    </p>
                    <div className="space-y-2">
                      {dormStandings.map((d) => (
                        <div
                          key={d.id}
                          className={`p-2.5 border-2 ${
                            d.isPlayerDorm
                              ? 'bg-[#fef9c3] border-[#ca8a04]'
                              : 'bg-white border-[#cbd5e1]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 border border-[#142342] shrink-0"
                                style={{ background: d.accentHex }}
                              />
                              <span className="font-bold text-xs text-[#142342]">
                                #{d.rank} {d.name} {d.isPlayerDorm ? '(YOUR DORM)' : ''}
                              </span>
                            </div>
                            <span className="font-mono-num font-bold text-xs text-[#1b3b66]">
                              {d.points} pts
                            </span>
                          </div>
                          <div className="text-[10px] text-[#4b5a75] mt-1">{d.leaderPerk}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'loadout' && (
            <div className="grid lg:grid-cols-2 gap-4">
              {/* Division Ladder */}
              <div className="gba-inset p-3 space-y-2.5">
                <div className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[#b45309]" /> COMPETITIVE DIVISION LADDER
                </div>
                <div className="space-y-1.5">
                  {COMPETITIVE_DIVISIONS.map((div) => {
                    const reached = comp.rp >= div.minRp;
                    const isCurrent = currentDiv.id === div.id;
                    return (
                      <div
                        key={div.id}
                        className={`p-2 border-2 flex items-center justify-between gap-2 text-xs ${
                          isCurrent
                            ? 'bg-[#fef9c3] border-[#ca8a04]'
                            : reached
                              ? 'bg-[#ecfdf5] border-[#16a34a]'
                              : 'bg-white/70 border-[#cbd5e1] opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="px-1.5 py-0.5 font-pixel text-[8px] text-[#111827] border border-[#142342]"
                            style={{ background: div.badgeHex }}
                          >
                            {div.shortLabel}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold truncate">{div.name}</div>
                            <div className="text-[10px] text-[#475569] truncate">{div.perkSummary}</div>
                          </div>
                        </div>
                        <span className="font-mono-num font-bold text-[11px] shrink-0">
                          {div.minRp} RP
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hologram Emitter & Titles + Recent History */}
              <div className="space-y-3">
                <div className="gba-inset p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#0284c7]" /> SOLID VISION HOLOGRAMS
                    </span>
                    <button
                      onClick={() => {
                        audio.cursor();
                        onUpdateSave({
                          ...save,
                          competitive: {
                            ...comp,
                            hologramsEnabled: !comp.hologramsEnabled,
                          },
                        });
                      }}
                      className={`px-2 py-1 border font-pixel text-[8px] ${
                        comp.hologramsEnabled
                          ? 'bg-[#16a34a] text-white border-[#142342]'
                          : 'bg-white text-[#475569] border-[#94a3b8]'
                      }`}
                    >
                      {comp.hologramsEnabled ? 'HOLO: ON' : 'HOLO: OFF'}
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {HOLOGRAM_CATALOG.map((holo) => {
                      const unlocked = comp.unlockedHolograms.includes(holo.id);
                      const equipped = comp.equippedHologram === holo.id;
                      return (
                        <button
                          key={holo.id}
                          disabled={!unlocked}
                          onClick={() => {
                            audio.confirm();
                            onUpdateSave({
                              ...save,
                              competitive: {
                                ...comp,
                                equippedHologram: holo.id,
                                hologramsEnabled: true,
                              },
                            });
                            onNotify(`Equipped ${holo.name}!`);
                          }}
                          className={`p-2 border text-left text-[10px] ${
                            equipped
                              ? 'bg-[#e0f2fe] border-[#0284c7] ring-1 ring-[#0284c7]'
                              : unlocked
                                ? 'bg-white border-[#96a4bd] hover:border-[#26568f]'
                                : 'bg-slate-200/70 border-slate-300 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-bold">
                            <span style={{ color: unlocked ? '#142342' : '#64748b' }}>
                              {holo.name}
                            </span>
                            <span
                              className="w-2.5 h-2.5 inline-block border border-[#142342]"
                              style={{ background: holo.badgeHex }}
                            />
                          </div>
                          <div className="text-[9px] text-[#475569] mt-0.5">
                            {unlocked ? (equipped ? 'EQUIPPED' : holo.description) : `Unlock: ${holo.unlockHint}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#7c3aed]" /> CHAMPIONSHIP TITLES ({comp.titles.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {comp.titles.map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          audio.cursor();
                          onUpdateSave({
                            ...save,
                            competitive: { ...comp, equippedTitle: t },
                          });
                        }}
                        className={`px-2 py-1 border text-[10px] font-bold ${
                          comp.equippedTitle === t
                            ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                            : 'bg-white text-[#142342] border-[#96a4bd]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {comp.matchHistory.length > 0 && (
                  <div className="gba-inset p-3 space-y-1.5">
                    <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" /> RECENT CIRCUIT RESULTS
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1 text-[10px]">
                      {comp.matchHistory.slice(0, 8).map((rec) => (
                        <div
                          key={rec.id}
                          className="flex items-center justify-between px-2 py-1 bg-white border border-[#cbd5e1]"
                        >
                          <span className="truncate">
                            <strong
                              className={rec.result === 'win' ? 'text-[#15803d]' : 'text-[#dc2626]'}
                            >
                              {rec.result === 'win' ? 'W' : 'L'}
                            </strong>{' '}
                            vs {rec.opponentName} · {rec.eventTitle}
                          </span>
                          <span className="font-mono-num font-bold shrink-0 ml-2">
                            {rec.rpDelta >= 0 ? `+${rec.rpDelta}` : rec.rpDelta} RP
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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

export { Flame };
