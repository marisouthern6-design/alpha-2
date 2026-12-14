/**
 * Live Championship Broadcast & Spectator Mode Modal
 * Connects to /ws & /api/online/leaderboard for real-time human PvP spectating,
 * camera focus transitions, live play-by-play commentary, online tournament brackets,
 * and championship announcements. Never fabricates fake human players.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Eye,
  FastForward,
  Megaphone,
  Pause,
  Play,
  Radio,
  RefreshCw,
  SkipForward,
  Sparkles,
  Trophy,
  Tv,
  Users,
  X,
} from 'lucide-react';
import type { ArenaVenueId, SaveData } from '../types/game';
import type { DuelState } from '../engine/duelEngine';
import { getCard, type TcgCard } from '../data/tcgCards';
import { ARENA_VENUES } from '../data/tournamentData';
import type {
  ChampionshipAnnouncement,
  LiveDuelRoomMeta,
  LiveDuelSummary,
  OnlineLeaderboardEntry,
  OnlineTournamentLobby,
  ServerWorldMessage,
} from '../systems/onlineClient';
import {
  claimSpectatorMatchReward,
  ensureLivingAcademy,
  generateLiveExhibitionMatchup,
  getCampusEventSchedule,
} from '../systems/livingAcademySystem';
import { ChampionshipVenueBackdrop } from './DuelBoardSurface';
import { CardInspectModal, PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

type SpectatorCameraAngle = 'wide_arena' | 'host_focus' | 'guest_focus' | 'center_close';

interface SpectatorModalProps {
  save: SaveData;
  onUpdateSave?: (next: SaveData) => void;
  onNotify?: (msg: string) => void;
  onClose: () => void;
}

export function SpectatorModal({ save, onUpdateSave, onNotify, onClose }: SpectatorModalProps) {
  const [tab, setTab] = useState<'campus_live' | 'live' | 'brackets' | 'rankings'>('campus_live');
  const [liveDuels, setLiveDuels] = useState<LiveDuelSummary[]>([]);
  const [tournaments, setTournaments] = useState<OnlineTournamentLobby[]>([]);
  const [announcements, setAnnouncements] = useState<ChampionshipAnnouncement[]>([]);
  const [leaderboard, setLeaderboard] = useState<OnlineLeaderboardEntry[]>([]);
  const [watchingRoom, setWatchingRoom] = useState<LiveDuelRoomMeta | null>(null);
  const [spectateState, setSpectateState] = useState<DuelState | null>(null);
  const [commentary, setCommentary] = useState<string[]>([]);
  const [spectatorCount, setSpectatorCount] = useState(0);
  const [cameraAngle, setCameraAngle] = useState<SpectatorCameraAngle>('wide_arena');
  const [wsConnected, setWsConnected] = useState(false);
  const [endedNotice, setEndedNotice] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] = useState<TcgCard | null>(null);

  const [wsRef, setWsRef] = useState<WebSocket | null>(null);

  // Campus Arena Live NPC-vs-NPC simulation controls
  const [matchupIdx, setMatchupIdx] = useState(0);
  const [turnCursor, setTurnCursor] = useState(0);
  const [simPlaying, setSimPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);

  const campusSchedule = useMemo(() => getCampusEventSchedule(save), [save]);
  const campusSim = useMemo(
    () => generateLiveExhibitionMatchup(save, matchupIdx),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [save.academic.day, matchupIdx]
  );

  useEffect(() => {
    setTurnCursor(0);
    setSimPlaying(true);
  }, [campusSim.matchId]);

  useEffect(() => {
    if (tab !== 'campus_live' || !simPlaying) return;
    if (turnCursor >= campusSim.turns.length - 1) return;
    const delayMs = simSpeed === 2 ? 950 : 1850;
    const timer = window.setTimeout(() => {
      setTurnCursor((c) => Math.min(campusSim.turns.length - 1, c + 1));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [tab, simPlaying, simSpeed, turnCursor, campusSim.turns.length]);

  const currentSnap = campusSim.turns[turnCursor] ?? campusSim.turns[campusSim.turns.length - 1];
  const simFinished = turnCursor >= Math.max(0, campusSim.turns.length - 1);
  const laState = ensureLivingAcademy(save);
  const bonusClaimedToday = laState.spectatorRewardsClaimedDay === save.academic.day;

  const fetchSnapshotHttp = async () => {
    try {
      const res = await fetch('/api/online/leaderboard');
      if (!res.ok) return;
      const data = (await res.json()) as {
        leaderboard?: OnlineLeaderboardEntry[];
        activeDuels?: LiveDuelSummary[];
        tournaments?: OnlineTournamentLobby[];
        announcements?: ChampionshipAnnouncement[];
      };
      if (data.leaderboard) setLeaderboard(data.leaderboard);
      if (data.activeDuels) setLiveDuels(data.activeDuels);
      if (data.tournaments) setTournaments(data.tournaments);
      if (data.announcements) setAnnouncements(data.announcements);
    } catch {
      // Ignore offline fetch failure
    }
  };

  useEffect(() => {
    void fetchSnapshotHttp();

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    setWsRef(ws);

    ws.onopen = () => {
      setWsConnected(true);
      ws.send(JSON.stringify({ type: 'spectate_list' }));
      ws.send(JSON.stringify({ type: 'tournament_list' }));
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerWorldMessage;
        if (msg.type === 'live_duels_list') {
          setLiveDuels(msg.duels);
          if (msg.tournaments) setTournaments(msg.tournaments);
          if (msg.announcements) setAnnouncements(msg.announcements);
        } else if (msg.type === 'online_tournaments_list') {
          setTournaments(msg.tournaments);
        } else if (msg.type === 'championship_announcement') {
          setAnnouncements((prev) => [msg.announcement, ...prev].slice(0, 15));
        } else if (msg.type === 'spectate_joined') {
          setEndedNotice(null);
          setWatchingRoom(msg.room);
          setSpectateState(msg.snapshot);
          setCommentary(msg.commentary);
          setSpectatorCount(msg.spectatorCount);
        } else if (msg.type === 'spectate_frame') {
          setWatchingRoom(msg.room);
          setSpectateState(msg.snapshot);
          setCommentary(msg.commentary);
          setSpectatorCount(msg.spectatorCount);
        } else if (msg.type === 'spectate_ended') {
          setEndedNotice(`Match Complete! ${msg.winnerName} claimed victory!`);
          setCommentary((prev) => [
            `GAME SET! ${msg.winnerName} wins the duel!`,
            ...prev,
          ]);
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    return () => {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'spectate_leave' }));
        }
        ws.close(1000, 'Closed Spectator Broadcast');
      } catch {
        // ignore
      }
    };
  }, []);

  const joinRoom = (roomId: string) => {
    audio.confirm();
    if (wsRef && wsRef.readyState === WebSocket.OPEN) {
      wsRef.send(JSON.stringify({ type: 'spectate_join', roomId }));
    }
  };

  const leaveRoom = () => {
    audio.cancel();
    if (wsRef && wsRef.readyState === WebSocket.OPEN) {
      wsRef.send(JSON.stringify({ type: 'spectate_leave' }));
    }
    setWatchingRoom(null);
    setSpectateState(null);
    setEndedNotice(null);
  };


  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="gba-frame max-w-5xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
        {/* Header */}
        <div className="gba-steel-header px-4 py-2.5 border-b-3 border-[#142342] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="gba-rivet" aria-hidden="true" />
            <Tv className="w-4 h-4 text-[#38bdf8]" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
              CHAMPIONSHIP BROADCAST &amp; SPECTATOR MODE
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 bg-[#0b1326] border border-[#26568f] font-pixel text-[8px] text-[#38bdf8] flex items-center gap-1">
              <Radio className="w-3 h-3" /> {wsConnected ? 'FEED ONLINE' : 'HTTP POLL'}
            </span>
            <button
              onClick={() => {
                audio.cursor();
                void fetchSnapshotHttp();
                if (wsRef?.readyState === WebSocket.OPEN) {
                  wsRef.send(JSON.stringify({ type: 'spectate_list' }));
                }
              }}
              className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> REFRESH
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> EXIT
            </button>
          </div>
        </div>

        {/* Live Championship Announcements Ticker */}
        {announcements.length > 0 && (
          <div className="px-4 py-1.5 bg-[#1e1b4b] border-b-2 border-[#facc15] text-white flex items-center gap-2 text-xs overflow-hidden shrink-0">
            <Megaphone className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
            <span className="font-pixel text-[9px] text-[#fde047] shrink-0">NEWS:</span>
            <span className="truncate font-bold">
              {announcements[0].title} — {announcements[0].body}
            </span>
          </div>
        )}

        {/* Sub-tabs */}
        <div className="px-3 py-2 bg-[#ebe4cb] border-b-2 border-[#142342] flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              { id: 'campus_live', label: 'Campus Arena Live', icon: Sparkles },
              { id: 'live', label: `Online PvP (${liveDuels.length})`, icon: Eye },
              { id: 'brackets', label: `Online Brackets (${tournaments.length})`, icon: Users },
              { id: 'rankings', label: 'Global Leaderboard & History', icon: Trophy },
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

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 bg-[#f6f2e2]">
          {tab === 'campus_live' && (
            <div className="space-y-3">
              {/* Broadcast Strip & Speed/Skip Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f172a] text-white p-2.5 border-2 border-[#142342]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#dc2626] font-pixel text-[8px]">MC HELIOS LIVE</span>
                    <span className="font-pixel text-xs text-[#fff0a8] truncate">
                      {campusSim.title}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#93c5fd] mt-0.5 truncate">
                    {campusSchedule.activeEventTitle} · {campusSchedule.activeEventLocation}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => {
                      audio.cursor();
                      setSimPlaying((p) => !p);
                    }}
                    disabled={simFinished}
                    className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1 disabled:opacity-50"
                  >
                    {simPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {simPlaying ? 'PAUSE' : 'PLAY'}
                  </button>
                  <button
                    onClick={() => {
                      audio.cursor();
                      setSimSpeed((s) => (s === 1 ? 2 : 1));
                    }}
                    className={`px-2 py-1 font-pixel text-[8px] border flex items-center gap-1 ${
                      simSpeed === 2
                        ? 'bg-[#facc15] text-[#111827] border-white'
                        : 'bg-[#1e293b] text-slate-200 border-slate-600'
                    }`}
                  >
                    <FastForward className="w-3 h-3" /> {simSpeed}X
                  </button>
                  <button
                    onClick={() => {
                      audio.confirm();
                      setSimPlaying(false);
                      setTurnCursor(Math.max(0, campusSim.turns.length - 1));
                    }}
                    disabled={simFinished}
                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] flex items-center gap-1 disabled:opacity-50"
                    title="Skip straight to final result (Zero penalty)"
                  >
                    <SkipForward className="w-3 h-3" /> SKIP TO END
                  </button>
                  <button
                    onClick={() => {
                      audio.cursor();
                      setMatchupIdx((i) => i + 1);
                    }}
                    className="gba-btn gba-btn-steel px-2.5 py-1 font-pixel text-[8px]"
                  >
                    NEXT MATCHUP ▶
                  </button>
                </div>
              </div>

              {/* Matchup Arena & Commentary */}
              <div className="grid lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 relative overflow-hidden rounded-sm border-2 border-[#142342] bg-[#040b18] p-3 text-white space-y-3">
                  <ChampionshipVenueBackdrop venueId="island_colosseum" />
                  <div className="relative z-10 space-y-3">
                    {/* Duelist B */}
                    <div className="p-2.5 border border-white/15 bg-black/55">
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <div>
                          <span className="font-pixel text-[10px] text-[#fca5a5]">
                            {campusSim.duelistBName}
                          </span>{' '}
                          <span className="text-[10px] text-slate-300">({campusSim.duelistBRank})</span>
                        </div>
                        <span className="font-mono-num font-bold text-[#f87171]">
                          LP {currentSnap?.p2Lp ?? campusSim.finalLpB}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 border border-slate-600 mb-2 overflow-hidden">
                        <div
                          className="h-full bg-[#ef4444] transition-all duration-300"
                          style={{
                            width: `${Math.max(0, Math.min(100, ((currentSnap?.p2Lp ?? 8000) / 8000) * 100))}%`,
                          }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 min-h-[30px]">
                        {(currentSnap?.p2FieldNames ?? []).length === 0 ? (
                          <span className="text-[10px] text-slate-400 italic">Open Monster Zone</span>
                        ) : (
                          currentSnap.p2FieldNames.map((name, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 bg-[#7f1d1d]/80 border border-[#fca5a5]/50 text-[10px] font-bold text-[#fee2e2]"
                            >
                              {name}
                            </span>
                          ))
                        )}
                        {(currentSnap?.p2SpellTrapCount ?? 0) > 0 && (
                          <span className="ml-auto text-[10px] text-[#a78bfa] font-bold">
                            S/T Set: {currentSnap.p2SpellTrapCount}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Phase Strip */}
                    <div className="text-center font-pixel text-[9px] text-[#fde047] bg-black/65 py-1.5 border-y border-white/15">
                      TURN {currentSnap?.turnNumber ?? 1} / {campusSim.turns.length} · ACTIVE:{' '}
                      {(currentSnap?.actorName ?? campusSim.duelistAName).toUpperCase()}
                    </div>

                    {/* Duelist A */}
                    <div className="p-2.5 border border-white/15 bg-black/55">
                      <div className="flex flex-wrap items-center gap-1.5 min-h-[30px] mb-2">
                        {(currentSnap?.p1FieldNames ?? []).length === 0 ? (
                          <span className="text-[10px] text-slate-400 italic">Open Monster Zone</span>
                        ) : (
                          currentSnap.p1FieldNames.map((name, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 bg-[#1e3a8a]/85 border border-[#93c5fd]/50 text-[10px] font-bold text-[#dbeafe]"
                            >
                              {name}
                            </span>
                          ))
                        )}
                        {(currentSnap?.p1SpellTrapCount ?? 0) > 0 && (
                          <span className="ml-auto text-[10px] text-[#38bdf8] font-bold">
                            S/T Set: {currentSnap.p1SpellTrapCount}
                          </span>
                        )}
                      </div>
                      <div className="w-full h-2 bg-slate-800 border border-slate-600 mb-1.5 overflow-hidden">
                        <div
                          className="h-full bg-[#22c55e] transition-all duration-300"
                          style={{
                            width: `${Math.max(0, Math.min(100, ((currentSnap?.p1Lp ?? 8000) / 8000) * 100))}%`,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-pixel text-[10px] text-[#93c5fd]">
                            {campusSim.duelistAName}
                          </span>{' '}
                          <span className="text-[10px] text-slate-300">({campusSim.duelistARank})</span>
                        </div>
                        <span className="font-mono-num font-bold text-[#4ade80]">
                          LP {currentSnap?.p1Lp ?? campusSim.finalLpA}
                        </span>
                      </div>
                    </div>

                    {simFinished && (
                      <div className="p-2.5 bg-[#fef9c3] border-2 border-[#ca8a04] text-[#92400e] flex flex-wrap items-center justify-between gap-2">
                        <div className="font-pixel text-[10px]">
                          ★ FINAL RESULT: {campusSim.winnerName} WINS ({campusSim.finalLpA} vs {campusSim.finalLpB} LP)
                        </div>
                        {onUpdateSave && (
                          <button
                            disabled={bonusClaimedToday}
                            onClick={() => {
                              const rewardRes = claimSpectatorMatchReward(save, campusSim.matchId);
                              onUpdateSave(rewardRes.next);
                              if (rewardRes.dpGranted > 0) {
                                audio.reward();
                                onNotify?.(
                                  `Claimed Daily Spectator Bonus: +${rewardRes.dpGranted} DP · +${rewardRes.repGranted} School Rep!`
                                );
                              } else {
                                audio.cursor();
                                onNotify?.('Daily Spectator Bonus already claimed today.');
                              }
                            }}
                            className={`gba-btn px-2.5 py-1 font-pixel text-[8px] ${
                              bonusClaimedToday
                                ? 'gba-btn-cream opacity-60 cursor-not-allowed'
                                : 'gba-btn-emerald'
                            }`}
                          >
                            {bonusClaimedToday
                              ? 'DAILY BONUS CLAIMED'
                              : 'CLAIM DAILY BONUS (+75 DP · +2 REP)'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* MC Helios Turn-by-Turn Desk */}
                <div className="gba-inset p-3 flex flex-col max-h-[420px]">
                  <div className="font-pixel text-[10px] text-[#1b3b66] border-b border-[#cbbd94] pb-1.5 mb-2 flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5">
                      <Megaphone className="w-3.5 h-3.5 text-[#b45309]" /> MC HELIOS PLAY-BY-PLAY
                    </span>
                    <span className="text-[9px] text-[#5b667d]">Zero Skip Penalty</span>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 text-[11px]">
                    {campusSim.turns
                      .slice(0, turnCursor + 1)
                      .slice()
                      .reverse()
                      .map((snap, idx) => (
                        <div
                          key={snap.turnNumber}
                          className={`p-2 border ${
                            idx === 0
                              ? 'bg-[#fef9c3] border-[#ca8a04] font-bold text-[#142342]'
                              : 'bg-white border-[#d8cfa8] text-[#334155]'
                          }`}
                        >
                          <div className="text-[10px] font-pixel text-[#26568f] mb-0.5">
                            Turn {snap.turnNumber} · {snap.actorName}
                          </div>
                          <div>{snap.commentary}</div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'live' && watchingRoom && (
            <div className="space-y-3">
              {/* Broadcast Control Bar & Camera Angle Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f172a] text-white p-2.5 border-2 border-[#142342]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#dc2626] font-pixel text-[8px]">LIVE</span>
                  <span className="font-pixel text-xs text-[#fff0a8]">
                    {watchingRoom.hostName} vs {watchingRoom.guestName}
                  </span>
                  <span className="text-[10px] text-[#38bdf8]">
                    · {ARENA_VENUES[(watchingRoom.venueId as ArenaVenueId) ?? 'world_summit_hall']?.name ?? 'World Summit'} · {spectatorCount} Watching
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-[#facc15]" />
                  {(
                    [
                      { id: 'wide_arena', label: 'Wide Arena' },
                      { id: 'host_focus', label: `${watchingRoom.hostName} Cam` },
                      { id: 'guest_focus', label: `${watchingRoom.guestName} Cam` },
                      { id: 'center_close', label: 'Table Zoom' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      onClick={() => {
                        audio.cursor();
                        setCameraAngle(cam.id);
                      }}
                      className={`px-2 py-1 text-[9px] font-bold border ${
                        cameraAngle === cam.id
                          ? 'bg-[#facc15] text-[#111827] border-white'
                          : 'bg-[#1e293b] text-slate-200 border-slate-600'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                  <button
                    onClick={leaveRoom}
                    className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[8px] ml-1"
                  >
                    BACK TO FEED
                  </button>
                </div>
              </div>

              {endedNotice && (
                <div className="p-2.5 bg-[#fef9c3] border-2 border-[#ca8a04] font-pixel text-xs text-[#92400e] text-center">
                  ★ {endedNotice}
                </div>
              )}

              {/* Live Broadcast Arena Visualizer */}
              <div className="grid lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 relative overflow-hidden rounded-sm border-2 border-[#142342] bg-[#040b18] p-3 text-white min-h-[340px]">
                  <ChampionshipVenueBackdrop
                    venueId={(watchingRoom.venueId as ArenaVenueId) ?? 'world_summit_hall'}
                  />
                  <div
                    className={`relative z-10 space-y-3 transition-transform duration-300 ${
                      cameraAngle === 'center_close' ? 'scale-[1.03]' : ''
                    }`}
                  >
                    {/* Guest / Opponent Row */}
                    <div
                      className={`p-2 border border-white/15 bg-black/50 transition-opacity duration-300 ${
                        cameraAngle === 'host_focus' ? 'opacity-55' : 'opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-pixel text-[10px] text-[#fca5a5]">
                          {spectateState?.opponent.name ?? watchingRoom.guestName}
                        </span>
                        <span className="font-mono-num font-bold text-[#f87171]">
                          LP {spectateState?.opponent.lp ?? watchingRoom.lpMode}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 justify-center min-h-[78px] items-center">
                        {(spectateState?.opponent.monsters ?? [null, null, null, null, null]).map(
                          (m, idx) =>
                            m ? (() => {
                              const card = getCard(m.passcode);
                              return (
                                <div key={idx} className="relative">
                                  <PixelCard
                                    card={card}
                                    size="xs"
                                    faceDown={m.faceDown}
                                    defense={m.position === 'DEF'}
                                    onClick={() => !m.faceDown && setInspectedCard(card)}
                                  />
                                </div>
                              );
                            })() : (
                              <div
                                key={idx}
                                className="w-[46px] h-[66px] border border-dashed border-white/20 bg-black/25"
                              />
                            )
                        )}
                      </div>
                    </div>

                    {/* Center Phase Strip */}
                    <div className="text-center font-pixel text-[9px] text-[#fde047] bg-black/60 py-1 border-y border-white/15">
                      TURN {spectateState?.turn ?? watchingRoom.turnNumber} ·{' '}
                      {(spectateState?.phase ?? 'MP1').toUpperCase()} PHASE · CAM:{' '}
                      {cameraAngle.replace('_', ' ').toUpperCase()}
                    </div>

                    {/* Host / Player Row */}
                    <div
                      className={`p-2 border border-white/15 bg-black/50 transition-opacity duration-300 ${
                        cameraAngle === 'guest_focus' ? 'opacity-55' : 'opacity-100'
                      }`}
                    >
                      <div className="flex flex-wrap gap-2 justify-center min-h-[78px] items-center mb-2">
                        {(spectateState?.player.monsters ?? [null, null, null, null, null]).map(
                          (m, idx) =>
                            m ? (() => {
                              const card = getCard(m.passcode);
                              return (
                                <div key={idx} className="relative">
                                  <PixelCard
                                    card={card}
                                    size="xs"
                                    faceDown={m.faceDown}
                                    defense={m.position === 'DEF'}
                                    onClick={() => !m.faceDown && setInspectedCard(card)}
                                  />
                                </div>
                              );
                            })() : (
                              <div
                                key={idx}
                                className="w-[46px] h-[66px] border border-dashed border-white/20 bg-black/25"
                              />
                            )
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-pixel text-[10px] text-[#93c5fd]">
                          {spectateState?.player.name ?? watchingRoom.hostName}
                        </span>
                        <span className="font-mono-num font-bold text-[#4ade80]">
                          LP {spectateState?.player.lp ?? watchingRoom.lpMode}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Commentary Desk */}
                <div className="gba-inset p-3 flex flex-col max-h-[420px]">
                  <div className="font-pixel text-[10px] text-[#1b3b66] border-b border-[#cbbd94] pb-1.5 mb-2 flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-[#b45309]" /> LIVE COMMENTARY DESK
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 text-[11px]">
                    {commentary.map((line, i) => (
                      <div
                        key={i}
                        className={`p-2 border ${
                          i === 0
                            ? 'bg-[#fef9c3] border-[#ca8a04] font-bold text-[#142342]'
                            : 'bg-white border-[#d8cfa8] text-[#334155]'
                        }`}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'live' && !watchingRoom && (
            <div className="space-y-3">
              {liveDuels.length === 0 ? (
                <div className="gba-inset p-6 text-center space-y-2">
                  <Tv className="w-10 h-10 text-[#26568f] mx-auto" />
                  <div className="font-pixel text-xs text-[#1b3b66]">
                    NO LIVE HUMAN PVP DUELS CURRENTLY IN PROGRESS
                  </div>
                  <p className="text-xs text-[#4b5a75] max-w-md mx-auto leading-relaxed">
                    Spectator Broadcast streams real player-vs-player matches from Online Plaza with live camera switching and play-by-play commentary. Challenge a friend in Online Hub to start a live broadcast!
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {liveDuels.map((d) => {
                    const venue = ARENA_VENUES[(d.venueId as ArenaVenueId) ?? 'world_summit_hall'];
                    return (
                      <div key={d.roomId} className="gba-inset p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-1.5 py-0.5 bg-[#dc2626] text-white font-pixel text-[8px]">
                            LIVE · T{d.turnNumber}
                          </span>
                          <span className="text-[10px] font-bold text-[#475569]">
                            {venue?.name ?? 'Championship Arena'} · {d.spectatorCount} watching
                          </span>
                        </div>
                        <div className="font-pixel text-xs text-[#1b3b66]">
                          {d.hostName} ({d.hostLp}) VS {d.guestName} ({d.guestLp})
                        </div>
                        <div className="text-[11px] text-[#334155] bg-[#ebe4cb] px-2 py-1 border border-[#cbbd94] truncate">
                          {d.latestCommentary}
                        </div>
                        <button
                          onClick={() => joinRoom(d.roomId)}
                          className="gba-btn gba-btn-blue w-full py-1.5 font-pixel text-[9px]"
                        >
                          TUNE IN &amp; SPECTATE ▶
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {announcements.length > 0 && (
                <div className="gba-inset p-3 space-y-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-[#b45309]" /> CHAMPIONSHIP ANNOUNCEMENTS
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                    {announcements.map((a) => (
                      <div key={a.id} className="bg-white border border-[#cbbd94] p-2">
                        <div className="font-bold text-[#1b3b66]">{a.title}</div>
                        <div className="text-[11px] text-[#475569]">{a.body}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'brackets' && (
            <div className="space-y-3">
              {tournaments.length === 0 ? (
                <div className="gba-inset p-6 text-center space-y-2">
                  <Users className="w-9 h-9 text-[#26568f] mx-auto" />
                  <div className="font-pixel text-xs text-[#1b3b66]">
                    NO ACTIVE ONLINE BRACKET LOBBIES
                  </div>
                  <p className="text-xs text-[#4b5a75] max-w-md mx-auto">
                    Connect in Online World Hub to create or join a live 4-player online tournament bracket, or view your local Circuit run in the Tournament Circuit menu.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-3">
                  {tournaments.map((t) => (
                    <div key={t.id} className="gba-inset p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-xs text-[#1b3b66]">{t.title}</span>
                        <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] font-pixel text-[8px]">
                          {t.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#475569]">
                        Host: {t.hostName} · Entrants: {t.participants.map((p) => p.name).join(', ')}
                      </div>
                      {t.championName && (
                        <div className="p-2 bg-[#fef9c3] border border-[#ca8a04] font-pixel text-[10px] text-[#92400e]">
                          ★ CHAMPION: {t.championName}
                        </div>
                      )}
                      {t.matches.length > 0 && (
                        <div className="space-y-1 text-[11px]">
                          {t.matches.map((m) => (
                            <div
                              key={m.id}
                              className="bg-white border border-[#cbd5e1] px-2 py-1 flex justify-between"
                            >
                              <span>
                                R{m.round}: {m.playerA} vs {m.playerB}
                              </span>
                              <span className="font-bold text-[#15803d]">
                                {m.winner ? `Winner: ${m.winner}` : m.status.toUpperCase()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'rankings' && (
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-[#b45309]" /> GLOBAL ONLINE STANDINGS
                </div>
                {leaderboard.length === 0 ? (
                  <div className="text-xs text-[#5b667d] p-4 text-center">
                    No online matches recorded yet.
                  </div>
                ) : (
                  <div className="border-2 border-[#142342] bg-white overflow-hidden">
                    {leaderboard.map((row, i) => (
                      <div
                        key={row.playerId}
                        className="px-2.5 py-2 border-b border-[#d8cfa8] last:border-b-0 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-pixel text-[10px] text-[#26568f] mr-2">#{i + 1}</span>
                          <strong>{row.name}</strong>{' '}
                          <span className="text-[10px] text-[#5b667d]">({row.rank})</span>
                        </div>
                        <div className="font-mono-num text-right text-[11px]">
                          <span className="font-bold text-[#b45309] mr-2">{row.rp ?? 0} RP</span>
                          <span className="text-[#15803d]">{row.wins}W-{row.losses}L</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-xs text-[#1b3b66]">
                  YOUR LOCAL CIRCUIT ARCHIVE
                </div>
                <div className="text-xs text-[#334155]">
                  Events Cleared: <strong>{save.competitive?.wonEventIds.length ?? 0}</strong> ·
                  Current Division: <strong>{save.competitive?.division ?? 'bronze_beginner'}</strong>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto text-[11px]">
                  {(save.competitive?.matchHistory ?? []).length === 0 ? (
                    <div className="text-[#5b667d] italic">No circuit matches logged yet.</div>
                  ) : (
                    save.competitive!.matchHistory.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white border border-[#cbd5e1] px-2 py-1 flex justify-between"
                      >
                        <span className="truncate">
                          {m.result.toUpperCase()} vs {m.opponentName} ({m.eventTitle})
                        </span>
                        <span className="font-mono-num font-bold shrink-0 ml-2">
                          {m.rpDelta >= 0 ? `+${m.rpDelta}` : m.rpDelta} RP
                        </span>
                      </div>
                    ))
                  )}
                </div>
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
