import { Award, CheckCircle2, Flame, RefreshCw, Sparkles, Timer, Trophy, Users, X } from 'lucide-react';
import type { SaveData } from '../types/game';
import { CAMPAIGN_ENDINGS } from '../data/campaign';
import { computeCompletionStats } from '../data/storyCampaign';
import { getStoryCampaignSummary } from '../systems/storyMissionSystem';
import { loadStoryRunRecords } from '../systems/modeStorage';
import { formatPlayTime, formatSpeedrunClock } from '../systems/saveSystem';
import { audio } from '../audio/sfx';

interface CampaignEndingModalProps {
  save: SaveData;
  onStartNewGamePlus: () => void;
  onOpenCredits: () => void;
  onClose: () => void;
}

export function CampaignEndingModal({
  save,
  onStartNewGamePlus,
  onOpenCredits,
  onClose,
}: CampaignEndingModalProps) {
  const stats = computeCompletionStats(save);
  const summary = getStoryCampaignSummary(save);
  const earnedEnding =
    CAMPAIGN_ENDINGS.find((e) => e.id === save.story?.endingId) ?? CAMPAIGN_ENDINGS[0];
  const runRecords = loadStoryRunRecords();
  const isSpeedrun = Boolean(save.speedrun?.enabled || save.settings.speedrunMode);
  const runSec = save.speedrun?.runElapsedSeconds ?? save.playTimeSeconds;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070c17]/85 p-3">
      <div className="gba-frame w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="gba-rivet shrink-0" aria-hidden="true" />
            <Trophy className="w-5 h-5 text-[#fff0a8] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
                {earnedEnding.title.toUpperCase()}
              </h2>
              <p className="text-[11px] text-sky-100 truncate">
                {earnedEnding.subtitle} · Title Earned: {earnedEnding.rewardTitle}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.cancel();
              onClose();
            }}
            className="gba-btn gba-btn-cream px-2 py-1 text-xs shrink-0"
            aria-label="Close Victory Screen"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-3 p-4 flex-1 bg-[#f6f2e2]">
          <div className="border-2 border-[#142342] bg-[#0d1c38] text-white p-3.5 space-y-2">
            <div className="font-pixel text-[10px] text-[#38bdf8]">
              THE MERIDIAN CONSPIRACY — CAMPAIGN CLIMAX
            </div>
            <p className="text-xs text-sky-50 leading-relaxed">{earnedEnding.climaxSummary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {earnedEnding.epilogueBeats.map((beat, idx) => (
                <div
                  key={idx}
                  className="bg-[#162749] border border-[#2d4a80] p-2 text-[11px] text-slate-200 leading-snug space-y-1"
                >
                  <div className="font-bold text-[#fff0a8] text-[10px]">{beat.speaker}</div>
                  <div>{beat.text}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="gba-inset p-2.5 bg-[#fef7dd] border-[#a67a12]">
              <div className="font-pixel text-[9px] text-[#7c5308]">MAIN CAMPAIGN</div>
              <div className="text-lg font-extrabold text-[#142342]">{summary.storyPct}%</div>
              <div className="text-[10px] text-[#4b5a75]">
                {summary.missionsCompleted}/{summary.totalMissions} Missions
              </div>
            </div>
            <div className="gba-inset p-2.5 bg-[#e6f4ea] border-[#15803d]">
              <div className="font-pixel text-[9px] text-[#14532d]">EPISODES &amp; LORE</div>
              <div className="text-lg font-extrabold text-[#15803d]">
                {summary.episodesCompleted}/{summary.totalEpisodes}
              </div>
              <div className="text-[10px] text-[#1e3a2f]">
                {summary.loreFound}/{summary.totalLore} Lore · {stats.fullCompletionPct}% Total
              </div>
            </div>
            <div className="gba-inset p-2.5 bg-[#e6eef9] border-[#26568f]">
              <div className="font-pixel text-[9px] text-[#1b3b66]">
                {isSpeedrun ? 'SPEEDRUN CLEAR' : 'CAMPAIGN TIME'}
              </div>
              <div className="text-base font-extrabold text-[#142342] font-mono-num">
                {isSpeedrun ? formatSpeedrunClock(runSec) : formatPlayTime(save.playTimeSeconds)}
              </div>
              <div className="text-[10px] text-[#4b5a75]">
                {isSpeedrun ? 'Ranked Speedrun' : 'Normal Playthrough'}
              </div>
            </div>
            <div className="gba-inset p-2.5 bg-[#efe9d4]">
              <div className="font-pixel text-[9px] text-[#6b21a8]">WORLD &amp; CONTRACTS</div>
              <div className="text-base font-extrabold text-[#6b21a8]">
                {summary.postGameCompleted}/{summary.totalPostGame}
              </div>
              <div className="text-[10px] text-[#4b5a75]">
                {stats.mapsVisited}/{stats.totalMaps} Regions Visited
              </div>
            </div>
          </div>

          <div className="gba-inset p-3 bg-[#efe9d4] space-y-2">
            <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#1b3b66]">
              <Users className="w-3.5 h-3.5 text-[#26568f]" />
              <span>CAST EPILOGUE &amp; CHARACTER FATES</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {earnedEnding.characterFates.map((cf) => (
                <div
                  key={cf.character}
                  className="bg-[#f8f5e8] border border-[#96a4bd] p-2 text-[11px]"
                >
                  <div className="font-bold text-[#142342]">
                    {cf.character}{' '}
                    <span className="font-normal text-[#4b5a75]">· {cf.role}</span>
                  </div>
                  <div className="text-[#334155] leading-snug mt-0.5">{cf.outcome}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="gba-inset p-3 bg-[#efe9d4]">
              <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#1b3b66] mb-2">
                <Award className="w-3.5 h-3.5 text-[#26568f]" />
                <span>NORMAL CAMPAIGN RECORDS</span>
              </div>
              <div className="text-xs space-y-1 text-[#334155]">
                <div>Total Clears: <strong className="text-[#142342]">{runRecords.normalClears}</strong></div>
                <div>
                  Best Time:{' '}
                  <strong className="text-[#a67a12]">
                    {runRecords.normalBestTimeSeconds !== null
                      ? formatPlayTime(runRecords.normalBestTimeSeconds)
                      : '--'}
                  </strong>
                </div>
                <div>NG+ Cycles: <strong className="text-[#15803d]">{save.story?.newGamePlusCount ?? 0}</strong></div>
              </div>
            </div>

            <div className="gba-inset p-3 bg-[#efe9d4]">
              <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#a67a12] mb-2">
                <Timer className="w-3.5 h-3.5 text-[#a67a12]" />
                <span>SPEEDRUN PB &amp; SAGA SPLITS</span>
              </div>
              <div className="text-xs space-y-1 text-[#334155]">
                <div>Speedrun Clears: <strong className="text-[#142342]">{runRecords.speedrunClears}</strong></div>
                <div>
                  Personal Best:{' '}
                  <strong className="text-[#26568f]">
                    {runRecords.speedrunBestTimeSeconds !== null
                      ? formatSpeedrunClock(runRecords.speedrunBestTimeSeconds)
                      : '--'}
                  </strong>
                </div>
                {(save.speedrun?.splits?.length ?? 0) > 0 && (
                  <div className="mt-1 pt-1 border-t border-[#96a4bd] max-h-24 overflow-y-auto space-y-0.5 text-[11px]">
                    {save.speedrun!.splits.map((s) => (
                      <div key={s.id} className="flex justify-between">
                        <span>{s.label}</span>
                        <span className="font-mono text-[#1b3b66] font-bold">{formatSpeedrunClock(s.timeSeconds)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="gba-inset bg-[#e6f4ea] border-[#15803d] p-3 text-xs text-[#14532d] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
            <div>
              <strong>Post-Game: Academy Legacy ({summary.totalPostGame} Contracts) &amp; New Game+ Unlocked!</strong>{' '}
              Open your PDA &rarr; Missions &rarr; Post-Game to challenge Yugi Muto, Cael Voss Unbound, and regional masters, or launch <strong>New Game+</strong> from the Duelist Express with your full Card Collection, Wardrobe, Playmats, and Meridian Lore intact!
            </div>
          </div>
        </div>

        <div className="bg-[#ebe4cb] border-t-2 border-[#96a4bd] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            onClick={() => {
              audio.confirm();
              onOpenCredits();
            }}
            className="gba-btn gba-btn-cream px-3 py-1.5 font-pixel text-[10px] flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#a67a12]" />
            <span>VIEW CREDITS</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                audio.confirm();
                onStartNewGamePlus();
              }}
              className="gba-btn gba-btn-blue px-3 py-1.5 font-pixel text-[10px] flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>START NEW GAME+</span>
            </button>
            <button
              onClick={() => {
                audio.confirm();
                onClose();
              }}
              className="gba-btn gba-btn-emerald px-4 py-1.5 font-pixel text-[10px] flex items-center gap-1.5"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>FREE ROAM</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
