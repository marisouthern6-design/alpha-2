import { useEffect } from 'react';
import { Award, X } from 'lucide-react';
import type { CampaignEndingId } from '../types/game';
import { CAMPAIGN_ENDINGS } from '../data/campaign';
import { audio } from '../audio/sfx';

interface CreditsModalProps {
  endingId?: CampaignEndingId | null;
  onClose: () => void;
}

export function CreditsModal({ endingId, onClose }: CreditsModalProps) {
  const earnedEnding = endingId
    ? CAMPAIGN_ENDINGS.find((e) => e.id === endingId)
    : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audio.cancel();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Duelist Unbound Credits"
    >
      <div className="gba-frame w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-[#142342]">
        <div className="gba-steel-header px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="gba-rivet" aria-hidden="true" />
            <Award className="w-4 h-4 text-[#fff0a8]" />
            <span className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
              YU-GI-OH! GX: DUELIST UNBOUND · CREDITS
            </span>
          </div>
          <button
            onClick={() => {
              audio.cancel();
              onClose();
            }}
            className="gba-btn gba-btn-red px-2.5 py-1 font-pixel text-[9px] flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> BACK
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#f6f2e2]">
          <div className="border-2 border-[#142342] bg-[#0d1c38] text-white p-4 text-center space-y-1">
            <div className="font-pixel text-[10px] text-[#38bdf8]">ORIGINAL PROJECT CREATOR</div>
            <div className="font-pixel text-xl text-[#fff0a8]">XYZ</div>
            <div className="text-xs text-sky-100">
              Yu-Gi-Oh! GX: Duelist Unbound — The Meridian Conspiracy
            </div>
            {earnedEnding ? (
              <div
                className="mt-2 border-2 bg-[#081226] p-2.5 text-left space-y-1"
                style={{ borderColor: earnedEnding.themeColor }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-[#fff0a8]">
                    {earnedEnding.title}
                  </span>
                  <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#15803d] text-white border border-[#86efac]">
                    TITLE: &ldquo;{earnedEnding.rewardTitle}&rdquo;
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-sky-200">
                  {earnedEnding.subtitle}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">
                  {earnedEnding.climaxSummary}
                </p>
                <p className="text-[10px] text-amber-200 italic">
                  World Impact: {earnedEnding.worldStateImpact}
                </p>
                <p className="text-[10px] text-[#38bdf8]">
                  &ldquo;{earnedEnding.creditsTagline}&rdquo;
                </p>
              </div>
            ) : (
              <div className="pt-1 text-[10px] text-slate-300">
                Complete Saga 10 to inscribe your chosen ending branch into the Academy Chronicle.
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="gba-inset p-3 space-y-1">
              <div className="font-pixel text-[10px] text-[#1b3b66]">THE MERIDIAN CONSPIRACY</div>
              <p className="text-xs text-[#334155] leading-relaxed">
                80-mission Story Campaign from the Duelist Express through 10 Sagas, 30 Character Episodes, 14 Meridian Lore Archives, 3 Endings, and 16 Post-Game Legacy Contracts.
              </p>
            </div>
            <div className="gba-inset p-3 space-y-1">
              <div className="font-pixel text-[10px] text-[#1b3b66]">GAME SYSTEMS</div>
              <p className="text-xs text-[#334155] leading-relaxed">
                49-zone GBA pixel-art world, Create-A-Character Studio, Social Affinity &amp; Tag Partners, multi-slot persistent saves, and Endless Survival / Roguelike modes.
              </p>
            </div>
            <div className="gba-inset p-3 space-y-1">
              <div className="font-pixel text-[10px] text-[#1b3b66]">GX CARD ENGINE &amp; BOARDS</div>
              <p className="text-xs text-[#334155] leading-relaxed">
                3,239 DM &amp; GX database cards, GBA pixel card sprites, 5-zone Duel Engine with live hover previews &amp; Chain feedback, and customizable Duel Boards.
              </p>
            </div>
            <div className="gba-inset p-3 space-y-1">
              <div className="font-pixel text-[10px] text-[#1b3b66]">FRANCHISE SOUNDTRACK</div>
              <p className="text-xs text-[#334155] leading-relaxed">
                Multi-channel Web Audio synth engine with GX-inspired original compositions, franchise series themes, custom playlists, and user-provided audio file slots.
              </p>
            </div>
          </div>

          <div className="gba-inset p-3 space-y-1">
            <div className="font-pixel text-[10px] text-[#1b3b66]">ATTRIBUTIONS</div>
            <p className="text-xs text-[#334155] leading-relaxed">
              Yu-Gi-Oh! and Yu-Gi-Oh! GX are properties of Kazuki Takahashi / Studio Dice / Shueisha / TV Tokyo / Konami. Card metadata sourced from YGOPRODeck.
            </p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              onClick={() => {
                audio.confirm();
                onClose();
              }}
              className="gba-btn gba-btn-gold px-5 py-2 font-pixel text-[10px]"
            >
              RETURN TO MENU
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
