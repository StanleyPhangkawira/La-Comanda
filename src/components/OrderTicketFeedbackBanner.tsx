import React from 'react';
import { AlertTriangle, Check, Eye, Sparkles } from 'lucide-react';
import type { FeedbackBannerState } from './OrderTicketDrawer';

interface OrderTicketFeedbackBannerProps {
  feedbackBanner: FeedbackBannerState;
  canAffordReveal: boolean;
  revealPriceLabel: string;
  revealTokens?: number;
  isPracticeMode?: boolean;
  onRevealWrongAnswer: (mode?: 'CASH' | 'TOKEN') => void;
}

export const OrderTicketFeedbackBanner: React.FC<OrderTicketFeedbackBannerProps> = ({
  feedbackBanner,
  canAffordReveal,
  revealPriceLabel,
  revealTokens = 0,
  isPracticeMode = false,
  onRevealWrongAnswer,
}) => {
  const isFree = Boolean(isPracticeMode || feedbackBanner.isFreeReveal);
  return (
  <div
    className={`mt-2 desktop:mt-3 rounded-xl desktop:rounded-2xl px-2.5 desktop:px-4 py-1.5 desktop:py-2.5 flex flex-col gap-1 desktop:gap-1.5 text-xs desktop:text-sm ${
      feedbackBanner.type === 'SUCCESS'
        ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#78C8BE]'
        : feedbackBanner.type === 'SOFT_ACCENT'
        ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-amber-950 shadow-[0_3px_0_#D8A656]'
        : 'bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] text-rose-950 shadow-[0_3px_0_#CF8A97]'
    }`}
  >
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-1.5 desktop:gap-2 font-display font-bold">
        {feedbackBanner.type === 'SUCCESS' ? (
          <Check className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#2E856E] shrink-0" />
        ) : (
          <AlertTriangle className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-rose-600 shrink-0" />
        )}
        <span>{feedbackBanner.message}</span>
      </div>

      {feedbackBanner.type === 'ERROR' && !feedbackBanner.revealed && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onRevealWrongAnswer('CASH')}
            disabled={!isFree && !canAffordReveal}
            className={`px-2 desktop:px-2.5 py-0.5 desktop:py-1 rounded-lg desktop:rounded-xl font-display font-extrabold text-[11px] desktop:text-xs inline-flex items-center gap-1 shrink-0 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[1px] ${
              isFree
                ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white shadow-[0_2px_0_#154236]'
                : 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
            }`}
          >
            <Eye className="w-3 h-3 desktop:w-3.5 desktop:h-3.5" />
            <span>
              {isFree ? 'Reveal · FREE' : `Reveal · ${revealPriceLabel}`}
            </span>
          </button>

          {!isFree && revealTokens > 0 && (
            <button
              type="button"
              onClick={() => onRevealWrongAnswer('TOKEN')}
              className="px-2 desktop:px-2.5 py-0.5 desktop:py-1 rounded-lg desktop:rounded-xl font-display font-extrabold text-[11px] desktop:text-xs inline-flex items-center gap-1 shrink-0 transition-all cursor-pointer active:translate-y-[1px] bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_2px_0_#075985]"
              title={`Use 1 Reveal Token (${revealTokens} left)`}
            >
              <Sparkles className="w-3 h-3" />
              <span>1 Token ({revealTokens})</span>
            </button>
          )}
        </div>
      )}
    </div>

    {(feedbackBanner.type !== 'ERROR' || feedbackBanner.revealed) && (
      <div className="pl-5 desktop:pl-6 space-y-0.5">
        {feedbackBanner.revealAnswerText && (
          <div className="text-[11px] desktop:text-xs font-sans font-bold text-[#2A1824]">
            {feedbackBanner.revealAnswerText}
          </div>
        )}
        {feedbackBanner.ruleExplanation && (
          <div className="text-[11px] desktop:text-xs font-semibold text-[#4B303D]">
            {feedbackBanner.ruleExplanation}
          </div>
        )}
      </div>
    )}
  </div>
  );
};
