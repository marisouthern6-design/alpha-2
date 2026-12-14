import { useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Compass,
  Crown,
  Flame,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  Shield,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import type { DormId, MapId } from '../types/game';
import {
  CLUB_CATEGORIES,
  CLUB_EMBLEMS,
  computeClubLevelFromXp,
  computeOnlineLevelFromXp,
  ONLINE_CLUB_CHALLENGES,
  ONLINE_CLUB_PERKS,
  ONLINE_DORMS,
  ONLINE_EXPLORATION_SPOTS,
  ONLINE_SCAVENGE_CACHES,
  type ClubCategory,
  type ClubRole,
  type OnlineDormId,
  type OnlineWorldEventInstance,
  type ServerAcademicClock,
} from '../data/onlineWorldData';
import type {
  DormCompetitionPayload,
  OnlineActivitiesPayload,
  OnlineClubInfo,
  WorldDirectoryEntry,
} from '../systems/onlineClient';
import type { OnlineProfileRecord } from '../systems/canonicalCharacter';
import { audio } from '../audio/sfx';

interface OnlineClubsPanelProps {
  playerId: string;
  clubs: OnlineClubInfo[];
  myClubId?: string;
  worldDirectory: WorldDirectoryEntry[];
  onSend: (payload: Record<string, unknown>) => boolean | undefined;
  onOpenClubChat: () => void;
  onCreateClubTournament?: (clubName: string) => void;
}

export function OnlineClubsPanel({
  playerId,
  clubs,
  myClubId,
  worldDirectory,
  onSend,
  onOpenClubChat,
  onCreateClubTournament,
}: OnlineClubsPanelProps) {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [emblem, setEmblem] = useState<string>(CLUB_EMBLEMS[0]);
  const [category, setCategory] = useState<ClubCategory>('Deck-Building');
  const [description, setDescription] = useState('');
  const [inviteTargetId, setInviteTargetId] = useState('');
  const [announcementDraft, setAnnouncementDraft] = useState('');

  const myClub = myClubId ? clubs.find((c) => c.id === myClubId) : clubs.find((c) =>
    c.members.some((m) => m.playerId === playerId)
  );
  const myMember = myClub?.members.find((m) => m.playerId === playerId);
  const myRole: ClubRole | undefined = myMember?.role;
  const canManage = myRole === 'leader' || myRole === 'officer';
  const myClubXpInfo = myClub ? computeClubLevelFromXp(myClub.clubXp ?? myClub.clubPoints ?? 0) : null;

  const invitablePlayers = worldDirectory.filter(
    (w) =>
      w.playerId !== playerId &&
      !myClub?.members.some((m) => m.playerId === w.playerId)
  );

  return (
    <div className="p-4 space-y-4 text-xs">
      {myClub ? (
        <div className="gba-inset p-3.5 space-y-3 border-2 border-[#26568f]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-pixel text-xs text-[#1b3b66] flex items-center gap-1.5 flex-wrap">
                <span>{myClub.emblem}</span>
                <span>[{myClub.tag}] {myClub.name}</span>
                <span className="px-1.5 py-0.5 bg-[#142342] text-[#fff0a8] text-[8px]">
                  {myClub.category.toUpperCase()}
                </span>
                {myClubXpInfo && (
                  <span className="px-1.5 py-0.5 bg-[#15803d] text-white text-[8px]">
                    CLUB LV.{myClubXpInfo.level}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#4b5a75] mt-1">{myClub.description}</p>
              <div className="text-[10.5px] font-bold text-[#a67a12] mt-1">
                Leader: {myClub.leaderName} · Role: {(myRole ?? 'member').toUpperCase()} ·{' '}
                {myClub.members.length}/100 Members · {myClub.clubPoints} Club Pts
                {myClubXpInfo ? ` · ${myClubXpInfo.xpIntoLevel}/${myClubXpInfo.xpForNext} XP` : ''}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {onCreateClubTournament && (
                <button
                  onClick={() => {
                    audio.confirm();
                    onCreateClubTournament(myClub.name);
                  }}
                  className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] flex items-center gap-1"
                >
                  <Trophy className="w-3 h-3" /> CLUB TOURNEY
                </button>
              )}
              <button
                onClick={() => {
                  audio.cursor();
                  onOpenClubChat();
                }}
                className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px] flex items-center gap-1"
              >
                <MessageSquare className="w-3 h-3" /> CLUB CHAT
              </button>
              <button
                onClick={() => {
                  audio.cancel();
                  onSend({ type: 'club_leave' });
                }}
                className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[8px]"
              >
                LEAVE CLUB
              </button>
            </div>
          </div>

          {myClub.announcement && (
            <div className="bg-[#fef9c3] border border-[#ca8a04] px-3 py-2 flex items-start gap-2">
              <Megaphone className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#92400e]">
                  Club Announcement ({myClub.announcement.authorName}):
                </div>
                <div className="text-[#451a03]">{myClub.announcement.text}</div>
              </div>
            </div>
          )}

          {canManage && (
            <div className="grid sm:grid-cols-2 gap-2 pt-1 border-t border-[#cbbd94]">
              <div className="flex gap-1.5">
                <input
                  value={announcementDraft}
                  onChange={(e) => setAnnouncementDraft(e.target.value)}
                  placeholder="Post club announcement..."
                  maxLength={140}
                  className="flex-1 min-w-0 bg-white border border-[#142342] px-2 py-1"
                />
                <button
                  onClick={() => {
                    if (!announcementDraft.trim()) return;
                    onSend({ type: 'club_announce', text: announcementDraft.trim() });
                    setAnnouncementDraft('');
                  }}
                  className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px]"
                >
                  ANNOUNCE
                </button>
              </div>
              <div className="flex gap-1.5">
                <select
                  value={inviteTargetId}
                  onChange={(e) => setInviteTargetId(e.target.value)}
                  className="flex-1 min-w-0 bg-white border border-[#142342] px-2 py-1"
                >
                  <option value="">Invite online duelist...</option>
                  {invitablePlayers.map((w) => (
                    <option key={w.playerId} value={w.playerId}>
                      {w.name} ({w.rank})
                    </option>
                  ))}
                </select>
                <button
                  disabled={!inviteTargetId}
                  onClick={() => {
                    if (!inviteTargetId) return;
                    onSend({ type: 'club_invite', targetId: inviteTargetId });
                    setInviteTargetId('');
                  }}
                  className="gba-btn gba-btn-cream px-2.5 py-1 font-pixel text-[8px] flex items-center gap-1 disabled:opacity-45"
                >
                  <UserPlus className="w-3 h-3" /> INVITE
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <div className="font-pixel text-[9px] text-[#1b3b66]">
              CLUB ROSTER ({myClub.members.length})
            </div>
            <div className="max-h-40 overflow-y-auto grid sm:grid-cols-2 gap-1.5">
              {myClub.members.map((m) => {
                const isSelf = m.playerId === playerId;
                const canKick =
                  !isSelf &&
                  (myRole === 'leader' || (myRole === 'officer' && m.role === 'member'));
                return (
                  <div
                    key={m.playerId}
                    className="bg-white border border-[#cbbd94] px-2 py-1 flex items-center justify-between gap-1"
                  >
                    <span className="truncate">
                      {m.role === 'leader' ? '👑 ' : m.role === 'officer' ? '⭐ ' : ''}
                      <strong>{m.name}</strong>{' '}
                      <span className="text-[10px] text-[#5b667d]">({m.role})</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {myRole === 'leader' && !isSelf && (
                        <button
                          onClick={() =>
                            onSend({
                              type: 'club_set_role',
                              targetId: m.playerId,
                              role: m.role === 'officer' ? 'member' : 'officer',
                            })
                          }
                          className="px-1.5 py-0.5 bg-[#eff6ff] border border-[#2563eb] text-[9px] font-bold text-[#1e40af]"
                        >
                          {m.role === 'officer' ? 'Demote' : 'Promote'}
                        </button>
                      )}
                      {canKick && (
                        <button
                          onClick={() =>
                            onSend({ type: 'club_kick', targetId: m.playerId })
                          }
                          className="px-1.5 py-0.5 bg-[#fee2e2] border border-[#dc2626] text-[9px] font-bold text-[#991b1b]"
                        >
                          Kick
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Club Perks & Weekly Challenges */}
          <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#cbbd94]">
            <div className="space-y-1.5">
              <div className="font-pixel text-[9px] text-[#1b3b66] flex items-center gap-1">
                <Shield className="w-3 h-3 text-[#26568f]" /> CLUB PERKS
              </div>
              <div className="space-y-1">
                {ONLINE_CLUB_PERKS.map((perk) => {
                  const unlocked = (myClubXpInfo?.level ?? 1) >= perk.level;
                  return (
                    <div
                      key={perk.level}
                      className={`px-2 py-1 border text-[10px] ${
                        unlocked ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]' : 'bg-white border-[#cbbd94] text-[#64748b]'
                      }`}
                    >
                      <strong>Lv.{perk.level} {perk.title}:</strong> {perk.perkDesc}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-pixel text-[9px] text-[#1b3b66] flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#ea580c]" /> WEEKLY CLUB CHALLENGES
              </div>
              <div className="space-y-1">
                {(myClub.challenges ?? ONLINE_CLUB_CHALLENGES.map((d) => ({ ...d, progress: 0, claimed: false }))).map((ch) => {
                  const done = ch.progress >= ch.target;
                  return (
                    <div key={ch.id} className="bg-white border border-[#cbbd94] px-2 py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[#1b3b66] truncate">{ch.title}</div>
                        <div className="text-[10px] text-[#4b5a75]">
                          {ch.progress}/{ch.target} · +{ch.rewardClubPts} Club Pts · +{ch.rewardMemberDp} DP
                        </div>
                      </div>
                      <button
                        disabled={!done || ch.claimed}
                        onClick={() => onSend({ type: 'club_claim_challenge', challengeId: ch.id })}
                        className="gba-btn gba-btn-gold px-2 py-0.5 font-pixel text-[8px] shrink-0 disabled:opacity-45"
                      >
                        {ch.claimed ? '✓' : done ? 'CLAIM' : `${ch.progress}/${ch.target}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {myClub.activityLog && myClub.activityLog.length > 0 && (
            <div className="pt-2 border-t border-[#cbbd94] space-y-1">
              <div className="font-pixel text-[8.5px] text-[#1b3b66]">RECENT CLUB LOG</div>
              <div className="max-h-20 overflow-y-auto space-y-0.5">
                {myClub.activityLog.slice(0, 6).map((entry) => (
                  <div key={entry.id} className="text-[10px] text-[#4b5a75]">
                    • {entry.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="gba-inset p-3.5 space-y-2.5">
          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-[#26568f]" /> FOUND AN ACADEMY DUEL CLUB
          </div>
          <div className="grid sm:grid-cols-3 gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Club Name (3+ chars)"
              maxLength={32}
              className="bg-white border border-[#142342] px-2 py-1.5"
            />
            <input
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="Tag (2-5 letters)"
              maxLength={5}
              className="bg-white border border-[#142342] px-2 py-1.5 uppercase"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ClubCategory)}
              className="bg-white border border-[#142342] px-2 py-1.5"
            >
              {CLUB_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              {CLUB_EMBLEMS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmblem(em)}
                  className={`w-7 h-7 border text-sm ${
                    emblem === em ? 'bg-[#26568f] border-[#142342]' : 'bg-white border-[#cbbd94]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Club motto / recruitment note..."
              maxLength={120}
              className="flex-1 min-w-[180px] bg-white border border-[#142342] px-2 py-1.5"
            />
            <button
              onClick={() => {
                audio.confirm();
                onSend({
                  type: 'club_create',
                  name: name.trim(),
                  tag: tag.trim(),
                  emblem,
                  category,
                  description: description.trim(),
                });
              }}
              className="gba-btn gba-btn-gold px-3 py-1.5 font-pixel text-[8.5px]"
            >
              CREATE CLUB
            </button>
          </div>
        </div>
      )}

      {/* Club Directory */}
      <div className="space-y-2">
        <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" /> ACADEMY CLUB DIRECTORY ({clubs.length})
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {clubs.map((club) => {
            const isMember = club.members.some((m) => m.playerId === playerId);
            return (
              <div key={club.id} className="gba-inset p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-pixel text-[10px] text-[#1b3b66] truncate">
                    {club.emblem} [{club.tag}] {club.name}
                  </div>
                  <span className="text-[10px] font-mono-num font-bold text-[#a67a12]">
                    Lv.{club.clubLevel ?? 1} · {club.clubPoints} Pts
                  </span>
                </div>
                <div className="text-[11px] text-[#4b5a75]">{club.description}</div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-[#5b667d]">
                    {club.category} · {(club.memberCount ?? club.members.length)}/100 members · Leader:{' '}
                    {club.leaderName}
                  </span>
                  {!myClub && !isMember && (
                    <button
                      onClick={() => {
                        audio.confirm();
                        onSend({ type: 'club_join', clubId: club.id });
                      }}
                      className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px]"
                    >
                      JOIN
                    </button>
                  )}
                  {isMember && (
                    <span className="px-2 py-0.5 bg-[#dcfce7] border border-[#16a34a] text-[9px] font-bold text-[#14532d]">
                      YOUR CLUB
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

interface OnlineEventsAndDormsPanelProps {
  currentMapId: MapId;
  onlineProfile: OnlineProfileRecord;
  academicClock: ServerAcademicClock;
  worldEvents: OnlineWorldEventInstance[];
  activities: OnlineActivitiesPayload | null;
  dormCompetition: DormCompetitionPayload | null;
  onWarpToMap: (mapId: MapId) => void;
  onSend: (payload: Record<string, unknown>) => boolean | undefined;
}

function formatLocalWindow(isoStart: string, isoEnd: string): string {
  try {
    const fmt = new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${fmt.format(new Date(isoStart))} – ${fmt.format(new Date(isoEnd))}`;
  } catch {
    return `${isoStart.slice(11, 16)} – ${isoEnd.slice(11, 16)}`;
  }
}

export function OnlineEventsAndDormsPanel({
  currentMapId,
  onlineProfile,
  academicClock,
  worldEvents,
  activities,
  dormCompetition,
  onWarpToMap,
  onSend,
}: OnlineEventsAndDormsPanelProps) {
  const [eventFilter, setEventFilter] = useState<'all' | 'live' | 'Weekly' | 'Special' | 'Exhibition' | 'Tournament'>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const xpInfo = computeOnlineLevelFromXp(onlineProfile.onlineXp);
  const discovered = new Set(onlineProfile.discoveredSpots);
  const scavenged = new Set(onlineProfile.scavengedCaches ?? []);
  const claimedMilestones = new Set(dormCompetition?.claimedMilestones ?? []);
  const myDormId = (dormCompetition?.myDorm ?? onlineProfile.dormAffiliation ?? 'slifer') as OnlineDormId;
  const myDormStanding = dormCompetition?.standings.find((s) => s.id === myDormId);
  const personalContrib = dormCompetition?.personalContributionPts ?? onlineProfile.dormContributionPts ?? 0;

  const filteredEvents = worldEvents.filter((ev) => {
    if (eventFilter === 'all') return true;
    if (eventFilter === 'live') return ev.status === 'live';
    return ev.category === eventFilter;
  });
  const districts = ['all', 'Campus Core', 'Academy Hall', 'Dorms', 'Special Venues', 'Island Wilds'];
  const filteredSpots = ONLINE_EXPLORATION_SPOTS.filter(
    (spot) => districtFilter === 'all' || spot.district === districtFilter
  );
  const filteredCaches = ONLINE_SCAVENGE_CACHES.filter(
    (cache) => districtFilter === 'all' || cache.district === districtFilter
  );

  return (
    <div className="p-4 space-y-4 text-xs">
      {/* Live Academy Clock & Online Level */}
      <div className="gba-inset p-3 flex flex-wrap items-center justify-between gap-2 bg-[#fffdf4]">
        <div>
          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#26568f]" />
            ACADEMY ISLAND CLOCK · {academicClock.dateLabel} · {academicClock.clockLabel}
          </div>
          <div className="text-[11px] text-[#4b5a75]">
            Phase: <strong>{academicClock.phaseLabel}</strong> · Period:{' '}
            <strong>{academicClock.period}</strong> · Weather:{' '}
            <strong>{academicClock.weatherLabel}</strong>
          </div>
        </div>
        <div className="text-right">
          <div className="font-pixel text-[10px] text-[#92400e]">
            ONLINE LV.{xpInfo.level}
          </div>
          <div className="text-[10px] font-mono-num text-[#4b5a75]">
            {xpInfo.xpIntoLevel}/{xpInfo.xpForNext} XP to Lv.{Math.min(99, xpInfo.level + 1)}
          </div>
        </div>
      </div>

      {/* Dorm Competition */}
      {dormCompetition && (
        <div className="gba-inset p-3 space-y-2.5 border-2 border-[#ca8a04]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-[#ca8a04]" /> INTER-DORM SUPREMACY STANDINGS
            </span>
            <div className="flex items-center gap-1">
              {(['slifer', 'ra', 'obelisk'] as OnlineDormId[]).map((dId) => (
                <button
                  key={dId}
                  onClick={() => {
                    audio.confirm();
                    onSend({ type: 'dorm_select', dormId: dId });
                  }}
                  className={`px-2 py-0.5 font-pixel text-[8px] border ${
                    myDormId === dId
                      ? 'bg-[#142342] text-[#fff0a8] border-[#facc15]'
                      : 'bg-white text-[#142342] border-[#96a4bd]'
                  }`}
                >
                  {myDormId === dId ? `★ ${ONLINE_DORMS[dId].shortName}` : ONLINE_DORMS[dId].shortName}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-2">
            {dormCompetition.standings.map((st, idx) => (
              <div
                key={st.id}
                className={`bg-white border-2 p-2.5 space-y-1 ${
                  st.id === myDormId ? 'border-[#142342]' : 'border-[#cbbd94]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[9.5px]" style={{ color: st.badgeColor }}>
                    #{idx + 1} {st.name}
                  </span>
                  <span className="font-mono-num font-bold text-[#142342]">{st.points} Pts</span>
                </div>
                <div className="text-[10px] text-[#5b667d]">
                  {st.wins} Duel Wins · {st.events} Events
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(
              [
                { id: 'dorm_200', threshold: 200, label: '200 Pts (+120 DP / +50 XP)' },
                { id: 'dorm_500', threshold: 500, label: '500 Pts (+250 DP / +100 XP)' },
                { id: 'dorm_1000', threshold: 1000, label: '1000 Pts (+400 DP / +180 XP)' },
              ] as const
            ).map((ms) => {
              const claimed = claimedMilestones.has(ms.id);
              const unlocked = (myDormStanding?.points ?? 0) >= ms.threshold;
              return (
                <button
                  key={ms.id}
                  disabled={claimed || !unlocked}
                  onClick={() => onSend({ type: 'dorm_claim_milestone', milestoneId: ms.id })}
                  className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] disabled:opacity-45"
                >
                  {claimed ? `✓ ${ms.threshold} PTS` : ms.label}
                </button>
              );
            })}
          </div>

          {/* Personal Dorm Weekly Objectives */}
          {dormCompetition.weeklyObjectives && dormCompetition.weeklyObjectives.length > 0 && (
            <div className="pt-2 border-t border-[#cbbd94] space-y-1.5">
              <div className="text-[10px] font-pixel text-[#1b3b66]">
                PERSONAL DORM CONTRIBUTION: {personalContrib} PTS
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {dormCompetition.weeklyObjectives.map((obj) => {
                  const unlocked = personalContrib >= obj.requiredContrib;
                  return (
                    <div key={obj.id} className="bg-white border border-[#cbbd94] p-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#1b3b66]">{obj.title}</div>
                        <div className="text-[10px] text-[#4b5a75]">
                          {Math.min(personalContrib, obj.requiredContrib)}/{obj.requiredContrib} Contrib · +{obj.rewardDp} DP · +{obj.rewardXp} XP
                        </div>
                      </div>
                      <button
                        disabled={obj.claimed || !unlocked}
                        onClick={() => onSend({ type: 'dorm_weekly_claim', objectiveId: obj.id })}
                        className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] shrink-0 disabled:opacity-45"
                      >
                        {obj.claimed ? 'CLAIMED ✓' : unlocked ? 'CLAIM' : `${obj.requiredContrib} PTS`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* World Event Calendar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#ca8a04]" /> LIVE WORLD EVENT CALENDAR (LOCAL TIMEZONE)
          </div>
          <div className="flex flex-wrap gap-1">
            {(['all', 'live', 'Weekly', 'Special', 'Exhibition', 'Tournament'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setEventFilter(cat)}
                className={`px-2 py-0.5 font-pixel text-[8px] border ${
                  eventFilter === cat ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]' : 'bg-white text-[#142342] border-[#96a4bd]'
                }`}
              >
                {cat.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {filteredEvents.map((ev) => (
            <div key={ev.id} className="gba-inset p-3 space-y-2 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-[#1b3b66]">{ev.title}</span>
                  <span
                    className={`px-1.5 py-0.5 font-pixel text-[8px] border ${
                      ev.status === 'live'
                        ? 'bg-[#dcfce7] text-[#14532d] border-[#16a34a]'
                        : ev.status === 'upcoming'
                          ? 'bg-[#dbeafe] text-[#1e3a8a] border-[#2563eb]'
                          : 'bg-[#e2e8f0] text-[#475569] border-[#94a3b8]'
                    }`}
                  >
                    {ev.status.toUpperCase()}
                  </span>
                </div>
                <div className="text-[10px] text-[#5b667d]">
                  {ev.category} · {ev.locationLabel} · {formatLocalWindow(ev.startsAt, ev.endsAt)}
                </div>
                <div className="text-[11px] text-[#142342]">{ev.description}</div>
                <div className="text-[10px] font-bold text-[#a67a12]">
                  {ev.rewardSummary} · 👥 {ev.participantCount} Joined · 📣 {ev.cheerCount} Cheers
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => onWarpToMap(ev.mapId)}
                  className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px] flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3" /> VENUE
                </button>
                <button
                  disabled={ev.userRegistered}
                  onClick={() => onSend({ type: 'event_register', eventId: ev.id })}
                  className="gba-btn gba-btn-blue px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
                >
                  {ev.userRegistered ? 'JOINED ✓' : 'REGISTER'}
                </button>
                <button
                  onClick={() => onSend({ type: 'event_cheer', eventId: ev.id })}
                  className="gba-btn gba-btn-cream px-2 py-1 font-pixel text-[8px]"
                >
                  📣 CHEER
                </button>
                <button
                  disabled={ev.userClaimed || (!ev.userRegistered && ev.cheerCount === 0)}
                  onClick={() => onSend({ type: 'event_claim', eventId: ev.id })}
                  className="gba-btn gba-btn-gold px-2 py-1 font-pixel text-[8px] disabled:opacity-45"
                >
                  {ev.userClaimed ? 'CLAIMED ✓' : 'CLAIM'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Daily & Weekly Academy Activities */}
      {activities && (
        <div className="space-y-2">
          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#ea580c]" /> DAILY & WEEKLY ACTIVITIES ({activities.dailyKey} / {activities.weeklyKey})
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {activities.items.map((act) => {
              const done = act.progress >= act.target;
              return (
                <div
                  key={act.id}
                  className="bg-white border border-[#cbbd94] p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#1b3b66] flex items-center gap-1.5">
                      <span className="px-1 py-0.5 bg-[#142342] text-[#fff0a8] text-[8px] font-pixel">
                        {act.cadence.toUpperCase()}
                      </span>
                      <span className="truncate">{act.title}</span>
                    </div>
                    <div className="text-[10.5px] text-[#4b5a75]">{act.desc}</div>
                    <div className="text-[10px] font-bold text-[#a67a12]">
                      +{act.rewardDp} DP · +{act.rewardXp} XP · +{act.rewardDormPts} Dorm Pts ({act.progress}/{act.target})
                    </div>
                  </div>
                  <button
                    disabled={!done || act.claimed}
                    onClick={() => onSend({ type: 'activity_claim', activityId: act.id })}
                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] shrink-0 disabled:opacity-45"
                  >
                    {act.claimed ? 'CLAIMED ✓' : done ? 'CLAIM' : `${act.progress}/${act.target}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Online Island Exploration Landmarks */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#0f766e]" /> ISLAND EXPLORATION LANDMARKS ({discovered.size}/{ONLINE_EXPLORATION_SPOTS.length})
          </div>
          <div className="flex flex-wrap gap-1">
            {districts.map((dist) => (
              <button
                key={dist}
                onClick={() => setDistrictFilter(dist)}
                className={`px-2 py-0.5 font-pixel text-[8px] border ${
                  districtFilter === dist ? 'bg-[#0f766e] text-white border-[#142342]' : 'bg-white text-[#142342] border-[#96a4bd]'
                }`}
              >
                {dist.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {filteredSpots.map((spot) => {
            const isFound = discovered.has(spot.id);
            const isHere = currentMapId === spot.mapId;
            return (
              <div
                key={spot.id}
                className="bg-white border border-[#cbbd94] p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#1b3b66] flex items-center gap-1 flex-wrap">
                    {isFound ? <Check className="w-3.5 h-3.5 text-[#16a34a]" /> : <Award className="w-3.5 h-3.5 text-[#ca8a04]" />}
                    <span className="truncate">{spot.title}</span>
                    <span className={`px-1 py-0.5 text-[7.5px] font-pixel border ${
                      spot.rarity === 'Mythic'
                        ? 'bg-[#f3e8ff] text-[#6b21a8] border-[#9333ea]'
                        : spot.rarity === 'Rare'
                          ? 'bg-[#fef3c7] text-[#92400e] border-[#d97706]'
                          : 'bg-[#f1f5f9] text-[#475569] border-[#94a3b8]'
                    }`}>
                      {spot.rarity.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-[#4b5a75]">{spot.district} · {spot.hint}</div>
                  <div className="text-[10px] font-bold text-[#0f766e]">
                    +{spot.rewardDp} DP (+{spot.partyBonusDp} Co-op) · +{spot.rewardXp} XP
                    {spot.rewardTitle ? ` · Title: "${spot.rewardTitle}"` : ''}
                    {spot.rewardCosmetic ? ' · +Cosmetic' : ''}
                  </div>
                </div>
                {isFound ? (
                  <span className="px-2 py-0.5 bg-[#dcfce7] border border-[#16a34a] text-[9px] font-bold text-[#14532d] shrink-0">
                    FOUND
                  </span>
                ) : isHere ? (
                  <button
                    onClick={() => onSend({ type: 'explore_claim', spotId: spot.id })}
                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] shrink-0"
                  >
                    CLAIM HERE
                  </button>
                ) : (
                  <button
                    onClick={() => onWarpToMap(spot.mapId)}
                    className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px] shrink-0"
                  >
                    TRAVEL
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Online Scavenge Caches */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#0284c7]" /> ISLAND SCAVENGE CACHES ({scavenged.size}/{ONLINE_SCAVENGE_CACHES.length})
          </div>
          <span className="text-[10px] font-bold text-[#4b5a75]">
            Single-claim caches synced to your server ledger
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {filteredCaches.map((cache) => {
            const isClaimed = scavenged.has(cache.id);
            const isHere = currentMapId === cache.mapId;
            return (
              <div
                key={cache.id}
                className="bg-white border border-[#cbbd94] p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#1b3b66] flex items-center gap-1.5 flex-wrap">
                    {isClaimed ? (
                      <Check className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#0284c7] shrink-0" />
                    )}
                    <span className="truncate">{cache.name}</span>
                    <span
                      className={`px-1 py-0.5 text-[7.5px] font-pixel border ${
                        cache.rarity === 'Relic'
                          ? 'bg-[#fef3c7] text-[#92400e] border-[#d97706]'
                          : cache.rarity === 'Rare'
                            ? 'bg-[#dbeafe] text-[#1e3a8a] border-[#2563eb]'
                            : 'bg-[#f1f5f9] text-[#475569] border-[#94a3b8]'
                      }`}
                    >
                      {cache.rarity.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-[#4b5a75]">
                    {cache.district} · {cache.hint}
                  </div>
                  <div className="text-[10px] font-bold text-[#0284c7]">
                    +{cache.rewardDp} DP · +{cache.rewardXp} XP
                  </div>
                </div>
                {isClaimed ? (
                  <span className="px-2 py-0.5 bg-[#dcfce7] border border-[#16a34a] text-[9px] font-bold text-[#14532d] shrink-0">
                    CLAIMED
                  </span>
                ) : isHere ? (
                  <button
                    onClick={() => onSend({ type: 'scavenge_claim', cacheId: cache.id })}
                    className="gba-btn gba-btn-gold px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0"
                  >
                    SCAVENGE
                  </button>
                ) : (
                  <button
                    onClick={() => onWarpToMap(cache.mapId)}
                    className="gba-btn gba-btn-blue px-2.5 py-1 font-pixel text-[8px] whitespace-nowrap shrink-0"
                  >
                    TRAVEL
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
