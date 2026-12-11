import React from 'react';
import { LevelIntroBrief } from '../engine/levelIntroBriefs';
import { Sparkles, Users, BookOpen, LayoutGrid, ChevronRight } from 'lucide-react';
import { soundFX } from '../utils/sound';
import { CUSTOM_PORTRAIT_ART, CustomPortraitKey } from '../utils/customGameAssets';

interface ServerBriefingBubbleProps {
  brief: LevelIntroBrief;
  onAdvance: () => void;
}

function resolveBriefPortraitKey(brief: LevelIntroBrief): CustomPortraitKey {
  const hay = `${brief.badge} ${brief.headline} ${brief.speech}`.toLowerCase();
  if (hay.includes('stylist') || hay.includes('makeover') || hay.includes('candle')) return 'stylist';
  if (hay.includes('critic') || hay.includes('rosette')) return 'critic';
  if (hay.includes('chef') || hay.includes('kitchen') || hay.includes('skillet')) return 'chef';
  return 'server';
}

export const ServerBriefingBubble: React.FC<ServerBriefingBubbleProps> = ({
  brief,
  onAdvance,
}) => {
  const handleAdvance = () => {
    soundFX.playUiClick();
    onAdvance();
  };
  const portraitKey = resolveBriefPortraitKey(brief);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Server Opening Brief"
      onClick={handleAdvance}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 desktop:p-6 cursor-pointer select-none"
    >
      <div className="max-w-lg w-full flex flex-col sm:flex-row items-center sm:items-end gap-3 desktop:gap-4 animate-customer-pop">
        {/* Hand-Painted Bistro Character Portrait */}
        <div className="shrink-0 flex flex-col items-center">
          <div className="w-24 h-24 desktop:w-32 desktop:h-32 rounded-3xl bg-gradient-to-b from-[#FDE68A] via-[#D99B4E] to-[#6B3A26] p-1 shadow-[0_6px_0_#1A0D14,0_14px_24px_rgba(0,0,0,0.45)]">
            <div className="w-full h-full rounded-[20px] overflow-hidden bg-[#2E1A26] ring-2 ring-[#2A1824]">
              <img
                src={CUSTOM_PORTRAIT_ART[portraitKey]}
                alt="Bistro staff portrait"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover select-none"
              />
            </div>
          </div>
        </div>

        {/* Speech Bubble Card */}
        <div className="relative flex-1 min-w-0 w-full cozy-slab-plum rounded-[22px] desktop:rounded-[28px] p-1.5 desktop:p-2.5">
          {/* Speech Bubble Pointer Tail on Desktop/Tablet */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -left-2.5 bottom-7 w-5 h-5 rotate-45 bg-[#3D2432] rounded-sm -z-10"
          />

          <div className="cozy-slab-cream rounded-[16px] desktop:rounded-[22px] p-3.5 desktop:p-5 text-[#2A1824] space-y-2.5 desktop:space-y-3">
            <div className="flex items-center justify-between gap-2 border-b-2 border-dashed border-[#DFCEB2] pb-2">
              <div className="min-w-0">
                <div className="text-[10px] desktop:text-xs font-mono font-extrabold uppercase tracking-wider text-[#9A571A] truncate">
                  {brief.badge}
                </div>
                <h2 className="text-base desktop:text-xl font-display font-bold text-[#2A1824] leading-tight truncate">
                  {brief.headline}
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#E7F8F3] text-[#143D33] font-display font-bold text-[10px] desktop:text-xs shrink-0 shadow-[0_2px_0_#78C8BE]">
                Opening Brief
              </span>
            </div>

            <p className="text-xs desktop:text-base font-bold text-[#3D2432] leading-snug desktop:leading-relaxed">
              “{brief.speech}”
            </p>

            {brief.chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {brief.chips.map((chip, idx) => {
                  const Icon =
                    chip.kind === 'CHARACTER'
                      ? Users
                      : chip.kind === 'LESSON'
                      ? BookOpen
                      : chip.kind === 'FLOOR'
                      ? LayoutGrid
                      : Sparkles;
                  const tone =
                    chip.kind === 'CHARACTER'
                      ? 'bg-[#FCE8EC] text-[#7D1D32] border-[#E8B4BF]'
                      : chip.kind === 'LESSON'
                      ? 'bg-[#E7F8F3] text-[#143D33] border-[#9CD9CE]'
                      : chip.kind === 'FLOOR'
                      ? 'bg-[#EFE4D1] text-[#5C3A21] border-[#D4C09E]'
                      : 'bg-[#FEF3C7] text-[#78350F] border-[#E7C675]';
                  return (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] desktop:text-xs font-display font-bold ${tone}`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{chip.label}</span>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="pt-1 flex items-center justify-end">
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white font-display font-bold text-xs desktop:text-sm shadow-[0_3px_0_#17473B]">
                <span>{brief.proceedLabel}</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
