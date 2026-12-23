import React from 'react';
import { Delete } from 'lucide-react';
import { getActiveCourseMeta } from '../../courses/activeCourse';
import { PASTEL_BUTTON_STYLES } from '../../engine/shiftTicketHelpers';

interface OrderTicketScrambleSectionProps {
  scrambleTokens: string[];
  selectedScrambleIndices: number[];
  setSelectedScrambleIndices: React.Dispatch<React.SetStateAction<number[]>>;
  isPenaltyLocked: boolean;
  onPlayTileTap: () => void;
  onAnswerSubmit: (submittedAnswer: string) => void;
}

export const OrderTicketScrambleSection: React.FC<OrderTicketScrambleSectionProps> = ({
  scrambleTokens,
  selectedScrambleIndices,
  setSelectedScrambleIndices,
  isPenaltyLocked,
  onPlayTileTap,
  onAnswerSubmit,
}) => (
  <div className="space-y-2 desktop:space-y-3">
    <div className="min-h-[42px] desktop:min-h-[54px] p-2 desktop:p-3 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.1)] flex flex-wrap items-center justify-between gap-1.5 desktop:gap-2">
      <div className="flex flex-wrap items-center gap-1 desktop:gap-1.5">
        {selectedScrambleIndices.length === 0 ? (
          <span className="text-[11px] desktop:text-xs font-semibold text-[#694656]">
            Tap word tiles below in order...
          </span>
        ) : (
          selectedScrambleIndices.map((tokenIdx, orderPos) => {
            const word = scrambleTokens[tokenIdx];
            return (
              <button
                key={`${tokenIdx}-${orderPos}`}
                type="button"
                onClick={() =>
                  setSelectedScrambleIndices((prev) =>
                    prev.filter((_, i) => i !== orderPos)
                  )
                }
                className="px-2.5 py-1 desktop:px-3.5 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D] desktop:shadow-[0_3px_0_#24131D] text-xs desktop:text-sm font-display font-bold hover:from-rose-600 hover:to-rose-700 hover:text-white transition-all cursor-pointer"
              >
                {word}
              </button>
            );
          })
        )}
      </div>

      {selectedScrambleIndices.length > 0 && (
        <button
          type="button"
          onClick={() => setSelectedScrambleIndices([])}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#694656] hover:text-[#2A1824] px-1.5 py-0.5 cursor-pointer"
        >
          <Delete className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
        </button>
      )}
    </div>

    <div className="flex flex-wrap items-center gap-1.5 desktop:gap-2.5">
      {scrambleTokens.map((token, idx) => {
        const isUsed = selectedScrambleIndices.includes(idx);
        const styleSpec = PASTEL_BUTTON_STYLES[idx % PASTEL_BUTTON_STYLES.length];
        return (
          <button
            key={`${token}-${idx}`}
            type="button"
            disabled={isUsed || isPenaltyLocked}
            onClick={() => {
              onPlayTileTap();
              setSelectedScrambleIndices((prev) => [...prev, idx]);
            }}
            className={`px-2.5 py-1.5 desktop:px-4 desktop:py-2.5 rounded-xl desktop:rounded-2xl text-xs desktop:text-base font-display font-bold transition-all cursor-pointer ${
              isUsed
                ? 'bg-[#E5DCCB] text-[#B8A88E] shadow-none cursor-not-allowed translate-y-[3px]'
                : `${styleSpec.base} active:translate-y-[3px]`
            }`}
          >
            {token}
          </button>
        );
      })}
    </div>

    <button
      type="button"
      disabled={selectedScrambleIndices.length === 0 || isPenaltyLocked}
      onClick={() => {
        const phrase = selectedScrambleIndices
          .map((i) => scrambleTokens[i])
          .join(getActiveCourseMeta().scrambleJoiner);
        onAnswerSubmit(phrase);
      }}
      className="w-full py-2.5 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 shadow-[0_4px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:translate-y-[4px] active:shadow-[0_2px_0_#17473B] disabled:opacity-40 text-white text-sm desktop:text-base font-display font-bold transition-all cursor-pointer"
    >
      Send Order to Chef
    </button>
  </div>
);
