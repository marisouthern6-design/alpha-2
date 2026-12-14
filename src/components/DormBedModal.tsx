import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  Home,
  Moon,
  Palette,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trophy,
  X,
} from 'lucide-react';
import type { SaveData } from '../types/game';
import {
  formatGameClock,
  formatSeasonDate,
  formatWeatherLabel,
  getScheduledSlot,
  sleepToTargetTime,
} from '../systems/academicSystem';
import {
  computeEarnedDormTrophies,
  DORM_ACTIVITIES,
  DORM_DESK_SETUPS,
  DORM_LAMPS,
  DORM_POSTERS,
  DORM_THEMES,
  getDormState,
  performDormActivity,
  setDormDeskOrLamp,
  unlockOrEquipDormPoster,
  unlockOrEquipDormTheme,
} from '../systems/dormSystem';
import { computeDormStandingsLeaderboard } from '../systems/tournamentSystem';
import { getPlayerDormBedroom } from '../systems/livingAcademySystem';
import { audio } from '../audio/sfx';

interface DormBedModalProps {
  save: SaveData;
  onUpdateSave: (next: SaveData) => void;
  onOpenStudyDesk: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const SLEEP_TARGETS: Array<{
  id: 'morning' | 'afternoon' | 'evening' | 'night' | 'short_rest';
  label: string;
  clock: string;
  desc: string;
  Icon: typeof Sun;
}> = [
  {
    id: 'morning',
    label: 'Sleep Until Morning',
    clock: '07:30 AM',
    desc: 'Wake refreshed for homeroom & morning classes',
    Icon: Sunrise,
  },
  {
    id: 'afternoon',
    label: 'Rest Until Afternoon',
    clock: '01:30 PM',
    desc: 'Catch afternoon practicals & sunlit island roaming',
    Icon: Sun,
  },
  {
    id: 'evening',
    label: 'Rest Until Evening',
    clock: '07:00 PM',
    desc: 'Golden-hour lamps, dorm lounges & evening talks',
    Icon: Sunset,
  },
  {
    id: 'night',
    label: 'Rest Until Night',
    clock: '10:00 PM',
    desc: 'Wake inside your quarters as 10 PM curfew patrols begin',
    Icon: Moon,
  },
  {
    id: 'short_rest',
    label: 'Power Nap (+2 Hours)',
    clock: '+2:00',
    desc: 'Advance the continuous clock smoothly by 2 hours',
    Icon: Clock,
  },
];

export function DormBedModal({
  save,
  onUpdateSave,
  onOpenStudyDesk,
  onNotify,
  onClose,
}: DormBedModalProps) {
  const [tab, setTab] = useState<'rest' | 'custom' | 'activities'>('rest');
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  const curMin = save.academic.minuteOfDay ?? 495;
  const curSlot = getScheduledSlot(save.academic.weekday, save.academic.period);
  const unmadeUpCount = save.academic.missedLessons.filter((m) => !m.madeUp).length;
  const dorm = getDormState(save);
  const bedroom = useMemo(() => getPlayerDormBedroom(save), [save]);
  const earnedTrophies = useMemo(() => computeEarnedDormTrophies(save), [save]);
  const dormStandings = useMemo(() => computeDormStandingsLeaderboard(save), [save]);
  const activityDoneToday = dorm.lastDormActivityDay === save.academic.day;

  const handleSleep = (target: 'morning' | 'afternoon' | 'evening' | 'night' | 'short_rest') => {
    const res = sleepToTargetTime(save, target);
    audio.reward();
    onUpdateSave(res.next);
    onNotify(res.summary);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070c17]/80 p-3">
      <div className="gba-frame w-full max-w-2xl overflow-hidden flex flex-col">
        <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="gba-rivet" aria-hidden="true" />
            <Sparkles className="w-4 h-4 text-[#fff0a8]" />
            <h2 className="font-pixel text-xs sm:text-sm text-[#fff0a8] tracking-wide">
              {bedroom.label.toUpperCase()} · QUARTERS &amp; DORM LIFE
            </h2>
          </div>
          <button
            onClick={() => {
              audio.cancel();
              onClose();
            }}
            className="gba-btn gba-btn-cream px-2 py-1 text-xs"
            aria-label="Close Dorm Rest Menu"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Navigation Strip */}
        <div className="px-3 py-2 bg-[#ebe4cb] border-b-2 border-[#142342] flex flex-wrap gap-1.5">
          {(
            [
              { id: 'rest', label: 'Rest & Schedule', Icon: Moon },
              { id: 'custom', label: 'Room Customization & Trophies', Icon: Palette },
              { id: 'activities', label: 'Dorm Activities & Cup', Icon: Trophy },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
                audio.cursor();
                setTab(id);
              }}
              className={`px-2.5 py-1.5 font-pixel text-[9px] border-2 flex items-center gap-1.5 ${
                tab === id
                  ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                  : 'bg-[#f6f2e2] text-[#142342] border-[#96a4bd]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="p-4 bg-[#f6f2e2] space-y-3 overflow-y-auto max-h-[78vh]">
          {localMsg && (
            <div className="border-2 border-[#142342] bg-[#fef9c3] px-3 py-2 text-xs font-bold text-[#142342] flex items-center justify-between">
              <span>{localMsg}</span>
              <button
                onClick={() => setLocalMsg(null)}
                className="font-pixel text-[9px] text-[#92400e]"
              >
                OK
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 gba-inset p-2.5 text-xs bg-[#efe9d4]">
            <div>
              <div className="text-[9px] text-[#4b5a75] uppercase font-pixel">CURRENT CLOCK</div>
              <div className="text-[#142342] font-bold">
                {save.academic.weekday} · {formatGameClock(curMin)}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-[#4b5a75] uppercase font-pixel">SEASON &amp; WEATHER</div>
              <div className="text-[#1b3b66] font-semibold">
                {formatSeasonDate(save.academic)} · {formatWeatherLabel(save.academic.weather ?? 'breeze')}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[9px] text-[#4b5a75] uppercase font-pixel">CURRENT PERIOD</div>
              <div className="text-[#15803d] font-semibold truncate">{curSlot.title}</div>
            </div>
          </div>

          {tab === 'rest' && (
            <>
              <p className="text-xs text-[#334155] leading-relaxed">
                Rest inside {bedroom.label} to advance to your preferred time of day. After 10:00 PM curfew, supervising teachers patrol dorm corridors and Main Academy 1F–5F unless you are in your quarters or holding a Night Pass.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SLEEP_TARGETS.map(({ id, label, clock, desc, Icon }) => (
                  <button
                    key={id}
                    onClick={() => handleSleep(id)}
                    className="gba-btn gba-btn-cream text-left p-2.5 flex items-start gap-2.5 bg-[#efe9d4] hover:bg-[#e5dec2]"
                  >
                    <Icon className="w-4 h-4 text-[#26568f] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-[#142342]">{label}</span>
                        <span className="font-pixel text-[9px] text-[#fff0a8] bg-[#142342] px-1.5 py-0.5 border border-[#070c17]">
                          {clock}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#4b5a75] mt-0.5">{desc}</div>
                    </div>
                  </button>
                ))}

                <button
                  onClick={() => {
                    audio.confirm();
                    onClose();
                    onOpenStudyDesk();
                  }}
                  className="gba-btn text-left p-2.5 flex items-start gap-2.5 bg-[#e6f4ea] hover:bg-[#d6ebd9] border-[#15803d]"
                >
                  <BookOpen className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#14532d]">Study Desk &amp; Make-Up</span>
                      <span className="font-pixel text-[9px] text-[#fff0a8] bg-[#15803d] px-1.5 py-0.5 border border-[#070c17]">
                        {unmadeUpCount} MISSED
                      </span>
                    </div>
                    <div className="text-[11px] text-[#1e3a2f] mt-0.5">
                      Review any class or make up missed sessions cleanly
                    </div>
                  </div>
                </button>
              </div>
            </>
          )}

          {tab === 'custom' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-pixel text-[10px] text-[#1b3b66] flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5" /> ROOM THEMES ({save.player.dp} DP AVAILABLE)
                </span>
                <span className="text-[10px] text-[#4b5a75]">Visible live in Private Dorm Room</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DORM_THEMES.map((th) => {
                  const owned = dorm.unlockedThemes.includes(th.id);
                  const active = dorm.roomTheme === th.id;
                  return (
                    <button
                      key={th.id}
                      onClick={() => {
                        const res = unlockOrEquipDormTheme(save, th.id);
                        if (res.ok) {
                          audio.confirm();
                          onUpdateSave(res.next);
                        } else audio.bump();
                        setLocalMsg(res.message);
                      }}
                      className={`p-2.5 border-2 text-left flex items-start gap-2.5 ${
                        active
                          ? 'bg-[#fef9c3] border-[#ca8a04]'
                          : 'bg-[#fffdf4] border-[#96a4bd] hover:border-[#26568f]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 border border-[#142342] shrink-0 mt-0.5"
                        style={{ background: th.rugHex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#142342]">
                          <span className="truncate">{th.name}</span>
                          <span className="font-pixel text-[8px] text-[#26568f] shrink-0">
                            {active ? 'ACTIVE' : owned ? 'EQUIP' : `${th.costDp} DP`}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#4b5a75] mt-0.5">{th.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <div className="font-pixel text-[10px] text-[#1b3b66] mb-1.5">WALL POSTERS &amp; PRINTS</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {DORM_POSTERS.map((p) => {
                    const owned = dorm.unlockedPosters.includes(p.id);
                    const active = dorm.poster === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          const res = unlockOrEquipDormPoster(save, p.id);
                          if (res.ok) {
                            audio.confirm();
                            onUpdateSave(res.next);
                          } else audio.bump();
                          setLocalMsg(res.message);
                        }}
                        className={`p-2 border-2 text-left flex items-center justify-between gap-2 text-[11px] ${
                          active
                            ? 'bg-[#e0f2fe] border-[#0284c7]'
                            : 'bg-[#fffdf4] border-[#96a4bd] hover:border-[#26568f]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#142342] truncate">{p.name}</div>
                          <div className="text-[10px] text-[#5b667d] truncate">{p.desc}</div>
                        </div>
                        <span className="font-pixel text-[8px] text-[#1b3b66] shrink-0">
                          {active ? 'HUNG' : owned ? 'HANG' : `${p.costDp} DP`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="gba-inset p-2.5 space-y-1.5">
                  <div className="font-pixel text-[9px] text-[#1b3b66]">DESK WORKSTATION</div>
                  {DORM_DESK_SETUPS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        audio.cursor();
                        onUpdateSave(setDormDeskOrLamp(save, { deskSetup: d.id }));
                        setLocalMsg(`Desk setup changed to ${d.name}.`);
                      }}
                      className={`w-full px-2 py-1 border text-left text-[10px] font-bold ${
                        dorm.deskSetup === d.id
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-white text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>

                <div className="gba-inset p-2.5 space-y-1.5">
                  <div className="font-pixel text-[9px] text-[#1b3b66]">AMBIENT LAMP</div>
                  {DORM_LAMPS.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => {
                        audio.cursor();
                        onUpdateSave(setDormDeskOrLamp(save, { lamp: l.id }));
                        setLocalMsg(`Ambient lamp set to ${l.name}.`);
                      }}
                      className={`w-full px-2 py-1 border text-left text-[10px] font-bold flex items-center justify-between ${
                        dorm.lamp === l.id
                          ? 'bg-[#26568f] text-[#fff0a8] border-[#142342]'
                          : 'bg-white text-[#142342] border-[#96a4bd]'
                      }`}
                    >
                      <span>{l.name}</span>
                      <span
                        className="w-2.5 h-2.5 border border-[#142342]"
                        style={{ background: l.glowHex }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="gba-inset p-2.5 space-y-1">
                <div className="font-pixel text-[9px] text-[#b45309] flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" /> DISPLAY CASE TROPHIES ({earnedTrophies.length})
                </div>
                {earnedTrophies.length === 0 ? (
                  <div className="text-[11px] text-[#4b5a75]">
                    Earn credits, win a tournament, recover 2 artifacts, or reach Bond Lv.55 to display trophies in your quarters.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {earnedTrophies.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 bg-[#fef3c7] border border-[#d97706] text-[10px] font-bold text-[#92400e]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'activities' && (
            <div className="space-y-3.5">
              <div className="gba-inset p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[10px] text-[#1b3b66]">INTER-DORM CUP STANDINGS</span>
                  <span className="text-[10px] font-bold text-[#4b5a75]">
                    Dorm Activities Completed: {dorm.dormActivitiesCompleted}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {dormStandings.map((d) => (
                    <div
                      key={d.id}
                      className={`p-2 border-2 text-xs ${
                        d.isPlayerDorm ? 'bg-[#fef9c3] border-[#ca8a04]' : 'bg-white border-[#cbd5e1]'
                      }`}
                    >
                      <div className="font-bold text-[#142342] truncate">
                        #{d.rank} {d.name}
                      </div>
                      <div className="font-mono-num font-bold text-[#26568f]">{d.points} pts</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[10px] text-[#1b3b66]">
                    DAILY DORM LOUNGE ROUTINES
                  </span>
                  <span className="text-[10px] font-bold text-[#92400e]">
                    {activityDoneToday ? 'Done for Day ' + save.academic.day : '1 Activity Available Today'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DORM_ACTIVITIES.map((act) => (
                    <div key={act.id} className="gba-inset p-2.5 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#142342]">{act.title}</div>
                        <div className="text-[10px] font-bold text-[#15803d] mt-0.5">{act.rewardSummary}</div>
                        <p className="text-[11px] text-[#4b5a75] mt-1">{act.desc}</p>
                      </div>
                      <button
                        disabled={activityDoneToday}
                        onClick={() => {
                          const res = performDormActivity(save, act.id);
                          if (res.ok) {
                            audio.reward();
                            onUpdateSave(res.next);
                          } else audio.bump();
                          setLocalMsg(res.message);
                        }}
                        className="gba-btn gba-btn-gold px-2.5 py-1.5 font-pixel text-[8px] disabled:opacity-45"
                      >
                        {activityDoneToday ? 'COMPLETED TODAY' : 'PERFORM ROUTINE ▶'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="gba-btn gba-btn-steel px-4 py-1.5 font-pixel text-[10px]"
            >
              CLOSE QUARTERS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
