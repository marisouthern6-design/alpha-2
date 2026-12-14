import { useState } from 'react';
import {
  Bell,
  Calendar,
  Compass,
  Crown,
  MapPin,
  Megaphone,
  Shield,
  Smartphone,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { MapId } from '../types/game';
import {
  computeOnlineLevelFromXp,
  ONLINE_DORMS,
  ONLINE_PLACEMENT_MATCHES,
  ONLINE_RANK_TIERS,
  ONLINE_TRAVEL_ZONES,
  type OnlineDormId,
  type OnlineWorldEventInstance,
  type ServerAcademicClock,
} from '../data/onlineWorldData';
import type {
  ChampionshipAnnouncement,
  FriendStatusEntry,
  OnlineActivitiesPayload,
  OnlineClubInfo,
  OnlineTournamentLobby,
  PartyStateInfo,
  WorldDirectoryEntry,
  WorldShardSummary,
} from '../systems/onlineClient';
import type { OnlineNotificationPreferences, OnlineProfileRecord } from '../systems/canonicalCharacter';

interface OnlinePdaModalProps {
  open: boolean;
  onClose: () => void;
  playerName: string;
  currentMapId: MapId;
  currentInstanceIndex: number;
  onlineProfile: OnlineProfileRecord;
  academicClock: ServerAcademicClock;
  worldShards: WorldShardSummary[];
  worldDirectory: WorldDirectoryEntry[];
  friends: FriendStatusEntry[];
  partyState: PartyStateInfo | null;
  clubs: OnlineClubInfo[];
  worldEvents: OnlineWorldEventInstance[];
  activities: OnlineActivitiesPayload | null;
  tournaments: OnlineTournamentLobby[];
  announcements: ChampionshipAnnouncement[];
  onWarpToMap: (mapId: MapId) => void;
  onSwitchShard: (worldId: number) => void;
  onUpdateNotifications: (prefs: OnlineNotificationPreferences) => void;
  onJumpTab: (tab: 'plaza' | 'players' | 'clubs' | 'events' | 'brackets') => void;
  onSend?: (payload: Record<string, unknown>) => boolean | undefined;
  onOpenTitleVault?: () => void;
}

export function OnlinePdaModal({
  open,
  onClose,
  playerName,
  currentMapId,
  currentInstanceIndex,
  onlineProfile,
  academicClock,
  worldShards,
  worldDirectory,
  friends,
  partyState,
  clubs,
  worldEvents,
  activities,
  tournaments,
  announcements,
  onWarpToMap,
  onSwitchShard,
  onUpdateNotifications,
  onJumpTab,
  onSend,
  onOpenTitleVault,
}: OnlinePdaModalProps) {
  const [pdaTab, setPdaTab] = useState<'radar' | 'social' | 'schedule' | 'ranked' | 'alerts'>('radar');
  if (!open) return null;

  const xpInfo = computeOnlineLevelFromXp(onlineProfile.onlineXp);
  const claimableTasks = (activities?.items ?? []).filter((a) => !a.claimed && a.progress >= a.target).length;
  const dormId = (
    onlineProfile.dormAffiliation === 'ra' || onlineProfile.dormAffiliation === 'obelisk'
      ? onlineProfile.dormAffiliation
      : 'slifer'
  ) as OnlineDormId;
  const dormMeta = ONLINE_DORMS[dormId];
  const myClub = clubs.find(
    (c) => c.id === onlineProfile.clubId || c.members.some((m) => m.playerId === onlineProfile.characterId)
  );

  const countsByMap = new Map<string, number>();
  for (const w of worldDirectory) {
    countsByMap.set(w.mapId, (countsByMap.get(w.mapId) ?? 0) + 1);
  }
  const regions = ['Campus Core', 'Dorms', 'Academy Hall', 'Special Venues', 'Island Wilds'] as const;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div className="gba-frame max-w-3xl w-full max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden text-[#142342]">
        <div className="gba-steel-header px-4 py-2.5 border-b-2 border-[#142342] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#38bdf8]" />
            <span className="font-pixel text-xs text-[#fff0a8]">
              DUEL ACADEMY ONLINE PDA · {playerName.toUpperCase()} (LV.{xpInfo.level})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenTitleVault && (
              <button
                onClick={() => {
                  onClose();
                  onOpenTitleVault();
                }}
                className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8.5px] whitespace-nowrap"
              >
                TITLE VAULT
              </button>
            )}
            <button onClick={onClose} className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[9px]">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="px-4 py-2 bg-[#ebe4cb] border-b border-[#cbbd94] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="px-2 py-0.5 font-pixel text-[8px] text-white"
              style={{ backgroundColor: dormMeta.badgeBg }}
            >
              {dormMeta.name.toUpperCase()}
            </span>
            <span className="font-bold">
              {onlineProfile.rank} ({onlineProfile.mmr} MMR) · {onlineProfile.onlineDp} DP
            </span>
            {myClub && (
              <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] font-pixel text-[8px]">
                {myClub.emblem} [{myClub.tag}] {myClub.name}
              </span>
            )}
          </div>
          <div className="text-[#4b5a75] font-bold">
            {academicClock.dateLabel} · {academicClock.clockLabel} · {academicClock.weatherLabel} · World #{currentInstanceIndex}
          </div>
        </div>

        {/* PDA Tabs */}
        <div className="px-4 py-2 bg-[#d9d0b4] border-b border-[#cbbd94] flex flex-wrap gap-1.5">
          {(
            [
              { id: 'radar', label: 'Campus Radar', icon: Compass },
              { id: 'social', label: 'Friends, Party & Club', icon: Users },
              { id: 'schedule', label: claimableTasks > 0 ? `Events & Tasks (${claimableTasks})` : 'Events & Tasks', icon: Calendar },
              { id: 'ranked', label: 'Ranked & Tiers', icon: Trophy },
              { id: 'alerts', label: 'News & Preferences', icon: Bell },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPdaTab(id)}
              className={`px-2.5 py-1 font-pixel text-[8.5px] border-2 flex items-center gap-1 ${
                pdaTab === id
                  ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                  : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#f6f2e2] space-y-4 text-xs">
          {pdaTab === 'radar' && (
            <>
              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-[9.5px] text-[#1b3b66]">
                  WORLD SHARDS (100 PLAYERS / WORLD INSTANCE)
                </div>
                <div className="flex flex-wrap gap-2">
                  {(worldShards.length > 0
                    ? worldShards
                    : [{ worldId: 1, playerCount: worldDirectory.length, capacity: 100, statusLabel: 'OPEN' }]
                  ).map((sh) => (
                    <button
                      key={sh.worldId}
                      onClick={() => onSwitchShard(sh.worldId)}
                      className={`px-2.5 py-1.5 border-2 font-pixel text-[8.5px] ${
                        sh.worldId === currentInstanceIndex
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-white text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      WORLD #{sh.worldId} · {sh.playerCount}/{sh.capacity} ({sh.statusLabel})
                    </button>
                  ))}
                </div>
              </div>

              {regions.map((region) => (
                <div key={region} className="space-y-1.5">
                  <div className="font-pixel text-[9px] text-[#1b3b66]">{region.toUpperCase()}</div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {ONLINE_TRAVEL_ZONES.filter((z) => z.region === region).map((zone) => {
                      const count = countsByMap.get(zone.mapId) ?? 0;
                      const isHere = zone.mapId === currentMapId;
                      return (
                        <button
                          key={zone.mapId}
                          onClick={() => {
                            onWarpToMap(zone.mapId);
                            onClose();
                          }}
                          className={`px-2.5 py-2 border text-left flex items-center justify-between gap-2 ${
                            isHere
                              ? 'bg-[#dbeafe] border-[#2563eb] font-bold'
                              : 'bg-white border-[#cbbd94] hover:border-[#26568f]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#26568f] shrink-0" />
                            <span className="truncate">{zone.label}</span>
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] font-mono-num text-[10px] shrink-0">
                            {count} online
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          )}

          {pdaTab === 'social' && (
            <div className="space-y-3">
              <div className="gba-inset p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[9.5px] text-[#1b3b66] flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-[#ca8a04]" /> ACTIVE PARTY
                  </span>
                  <button
                    onClick={() => {
                      onJumpTab('players');
                      onClose();
                    }}
                    className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px]"
                  >
                    MANAGE PARTY
                  </button>
                </div>
                {!partyState ? (
                  <div className="text-[#5b667d]">Not currently in a Party squad.</div>
                ) : (
                  <div className="space-y-1">
                    {partyState.members.map((m) => (
                      <div key={m.playerId} className="bg-white border border-[#cbbd94] px-2 py-1 flex justify-between">
                        <span>
                          {m.playerId === partyState.leaderId ? '★ ' : ''}
                          <strong>{m.name}</strong> ({m.rank})
                        </span>
                        <span className="text-[#4b5a75]">World #{m.instanceIndex}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="gba-inset p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[9.5px] text-[#1b3b66]">
                    ACADEMY CLUB ({myClub ? myClub.name : 'Unjoined'})
                  </span>
                  <button
                    onClick={() => {
                      onJumpTab('clubs');
                      onClose();
                    }}
                    className="gba-btn gba-btn-blue px-2 py-0.5 font-pixel text-[8px]"
                  >
                    OPEN CLUBS
                  </button>
                </div>
                {myClub ? (
                  <div className="text-[#142342]">
                    {myClub.emblem} <strong>[{myClub.tag}] {myClub.name}</strong> · {myClub.members.length} members ·{' '}
                    {myClub.clubPoints} Club Pts
                  </div>
                ) : (
                  <div className="text-[#5b667d]">Join or found an Academy Club to rally with teammates.</div>
                )}
              </div>

              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-[9.5px] text-[#1b3b66]">FRIENDS ({friends.length})</div>
                {friends.length === 0 ? (
                  <div className="text-[#5b667d]">No friends added yet.</div>
                ) : (
                  <div className="space-y-1">
                    {friends.map((f) => (
                      <div key={f.playerId} className="bg-white border border-[#cbbd94] px-2 py-1 flex justify-between">
                        <span>
                          {f.online ? '🟢' : '⚪'} <strong>{f.name}</strong> ({f.rank})
                        </span>
                        {f.online && (
                          <button
                            onClick={() => {
                              onWarpToMap(f.mapId as MapId);
                              onClose();
                            }}
                            className="font-bold text-[#2563eb]"
                          >
                            Warp to Friend
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {pdaTab === 'schedule' && (
            <div className="space-y-3">
              <div className="gba-inset p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[9.5px] text-[#1b3b66]">LIVE WORLD EVENTS</span>
                  <button
                    onClick={() => {
                      onJumpTab('events');
                      onClose();
                    }}
                    className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px]"
                  >
                    FULL CALENDAR
                  </button>
                </div>
                {worldEvents
                  .filter((e) => e.status === 'live')
                  .map((ev) => (
                    <div key={ev.id} className="bg-white border border-[#cbbd94] px-2.5 py-2 flex justify-between items-center gap-2">
                      <div>
                        <div className="font-bold text-[#1b3b66]">{ev.title}</div>
                        <div className="text-[10px] text-[#5b667d]">{ev.locationLabel} · {ev.rewardSummary}</div>
                      </div>
                      <button
                        onClick={() => {
                          onWarpToMap(ev.mapId);
                          onClose();
                        }}
                        className="gba-btn gba-btn-blue px-2 py-1 font-pixel text-[8px]"
                      >
                        GO
                      </button>
                    </div>
                  ))}
              </div>

              {activities && (
                <div className="gba-inset p-3 space-y-1.5">
                  <div className="font-pixel text-[9.5px] text-[#1b3b66]">ACTIVE TASKS</div>
                  {activities.items.map((act) => (
                    <div key={act.id} className="bg-white border border-[#cbbd94] px-2 py-1 flex justify-between">
                      <span>{act.title}</span>
                      <span className="font-mono-num font-bold text-[#15803d]">
                        {act.claimed ? 'CLAIMED ✓' : `${act.progress}/${act.target}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="gba-inset p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[9.5px] text-[#1b3b66] flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-[#ca8a04]" /> LIVE TOURNAMENTS ({tournaments.length})
                  </span>
                  <button
                    onClick={() => {
                      onJumpTab('brackets');
                      onClose();
                    }}
                    className="gba-btn gba-btn-cream px-2 py-0.5 font-pixel text-[8px]"
                  >
                    OPEN BRACKETS
                  </button>
                </div>
                {tournaments.length === 0 ? (
                  <div className="text-[#5b667d]">No tournament brackets active right now.</div>
                ) : (
                  tournaments.map((t) => (
                    <div key={t.id} className="bg-white border border-[#cbbd94] px-2 py-1 flex justify-between">
                      <span>{t.title}</span>
                      <span>{t.status.toUpperCase()} ({t.participants.length} players)</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {pdaTab === 'ranked' && (
            <div className="space-y-3">
              <div className="gba-inset p-3 grid sm:grid-cols-3 gap-2">
                <div className="bg-white border border-[#cbbd94] p-2">
                  <div className="text-[10px] text-[#5b667d]">RANKED PLACEMENT</div>
                  <div className="font-pixel text-xs text-[#1b3b66]">
                    {Math.min(ONLINE_PLACEMENT_MATCHES, onlineProfile.placementPlayed ?? 0)}/{ONLINE_PLACEMENT_MATCHES} MATCHES
                  </div>
                  <div className="text-[10px] text-[#0f766e]">
                    {(onlineProfile.placementPlayed ?? 0) >= ONLINE_PLACEMENT_MATCHES ? 'Calibrated (+110 RP Earned)' : 'Finish 5 Ranked duels for +110 RP'}
                  </div>
                </div>
                <div className="bg-white border border-[#cbbd94] p-2">
                  <div className="text-[10px] text-[#5b667d]">WIN STREAKS</div>
                  <div className="font-pixel text-xs text-[#1b3b66]">
                    NOW {onlineProfile.currentWinStreak ?? 0} · BEST {onlineProfile.bestWinStreak ?? 0}
                  </div>
                  <div className="text-[10px] text-[#4b5a75]">
                    {onlineProfile.rankedWins}W-{onlineProfile.rankedLosses}L Ranked
                  </div>
                </div>
                <div className="bg-white border border-[#cbbd94] p-2">
                  <div className="text-[10px] text-[#5b667d]">CURRENT STANDING</div>
                  <div className="font-pixel text-xs text-[#a67a12]">
                    {onlineProfile.rank} ({onlineProfile.rp} RP)
                  </div>
                  <div className="text-[10px] text-[#4b5a75]">{onlineProfile.mmr} MMR · {onlineProfile.tournamentsWon} Cups</div>
                </div>
              </div>

              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-[9.5px] text-[#1b3b66]">SEASON RANK TIER REWARDS</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {ONLINE_RANK_TIERS.map((tier) => {
                    const reached = onlineProfile.rp >= tier.minRp;
                    const claimed = (onlineProfile.seasonTierClaims ?? []).includes(tier.divisionId);
                    return (
                      <div key={tier.divisionId} className="bg-white border border-[#cbbd94] p-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#1b3b66]">{tier.tierLabel} ({tier.minRp}+ RP)</div>
                          <div className="text-[10px] text-[#4b5a75]">
                            +{tier.rewardDp} DP · Title "{tier.rewardTitle}"
                            {tier.rewardCosmetic ? ' · +Cosmetic' : ''}
                          </div>
                        </div>
                        <button
                          disabled={!reached || claimed || !onSend}
                          onClick={() => onSend?.({ type: 'season_claim_tier', divisionId: tier.divisionId })}
                          className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] shrink-0 disabled:opacity-45"
                        >
                          {claimed ? 'CLAIMED ✓' : reached ? 'CLAIM' : `${tier.minRp} RP`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="gba-inset p-3 space-y-1.5">
                <div className="font-pixel text-[9.5px] text-[#1b3b66]">RECENT MATCH HISTORY</div>
                {onlineProfile.matchHistory.length === 0 ? (
                  <div className="text-[#5b667d]">No PvP matches recorded yet.</div>
                ) : (
                  onlineProfile.matchHistory.slice(0, 6).map((m) => (
                    <div key={m.id} className="bg-white border border-[#cbbd94] px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <span>
                        <strong className={m.result === 'win' ? 'text-[#15803d]' : 'text-[#b91c1c]'}>
                          {m.result.toUpperCase()}
                        </strong>{' '}
                        vs {m.opponentName} ({m.rulesetId ?? m.mode}{m.seriesScore ? ` · ${m.seriesScore}` : ''})
                      </span>
                      <span className="font-mono-num text-[10px] text-[#4b5a75]">
                        {m.rpDelta >= 0 ? `+${m.rpDelta}` : m.rpDelta} RP · +{m.dpDelta} DP
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {pdaTab === 'alerts' && (
            <div className="space-y-3">
              <div className="gba-inset p-3 space-y-2">
                <div className="font-pixel text-[9.5px] text-[#1b3b66] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> ONLINE NOTIFICATION PREFERENCES
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {(
                    [
                      ['challenges', 'Duel Challenges'],
                      ['trades', 'Card Trade Requests'],
                      ['clubChat', 'Club Chat & Notices'],
                      ['events', 'World Event & Tourney Alerts'],
                      ['party', 'Party Invites & Travel'],
                      ['exhibitions', 'Live Exhibition Cheers'],
                    ] as Array<[keyof OnlineNotificationPreferences, string]>
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 bg-white border border-[#cbbd94] px-2.5 py-1.5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={onlineProfile.notificationPrefs[key]}
                        onChange={(e) =>
                          onUpdateNotifications({
                            ...onlineProfile.notificationPrefs,
                            [key]: e.target.checked,
                          })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="gba-inset p-3 space-y-1.5">
                <div className="font-pixel text-[9.5px] text-[#1b3b66] flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-[#ca8a04]" /> RECENT ISLAND BROADCASTS
                </div>
                {announcements.length === 0 ? (
                  <div className="text-[#5b667d]">No recent broadcasts.</div>
                ) : (
                  announcements.slice(0, 8).map((a) => (
                    <div key={a.id} className="bg-white border border-[#cbbd94] px-2.5 py-1.5">
                      <div className="font-bold text-[#1b3b66]">{a.title}</div>
                      <div className="text-[10.5px] text-[#4b5a75]">{a.body}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
