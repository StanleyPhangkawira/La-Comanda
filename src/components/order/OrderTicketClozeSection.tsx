import React from 'react';
import { Send, X } from 'lucide-react';
import { getActiveCourseMeta } from '../../courses/activeCourse';
import { getSpecialCharsForActiveCourse } from '../../engine/shiftTicketHelpers';
import { TicketQuestion } from '../../types/game';
import { FeedbackBannerState } from '../OrderTicketDrawer';
import { OrderTicketFeedbackBanner } from '../OrderTicketFeedbackBanner';

interface OrderTicketClozeInputProps {
  question: TicketQuestion;
  clozeInput: string;
  setClozeInput: React.Dispatch<React.SetStateAction<string>>;
  clozeInputRef: React.RefObject<HTMLInputElement | null>;
  isPenaltyLocked: boolean;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
  onAnswerSubmit: (submittedAnswer: string) => void;
  onInsertAccent: (char: string) => void;
}

/**
 * Standard Cloze accent bar + text input form used when full vertical drawer space is available.
 */
export const OrderTicketClozeInput: React.FC<OrderTicketClozeInputProps> = ({
  question,
  clozeInput,
  setClozeInput,
  clozeInputRef,
  isPenaltyLocked,
  handleInputFocus,
  onAnswerSubmit,
  onInsertAccent,
}) => {
  return (
    <>
      {question.answerLanguage !== 'en' && (
        <div className="flex flex-wrap items-center justify-center gap-1 desktop:gap-1.5 bg-[#F2E7D4] px-2 desktop:px-3 py-1.5 desktop:py-2 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
          {getSpecialCharsForActiveCourse().map((ch) => (
            <button
              key={ch}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsertAccent(ch)}
              className="min-w-[28px] desktop:min-w-[34px] h-7 desktop:h-8 px-1.5 desktop:px-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:from-[#FDE68A] hover:to-[#F7BA55] text-[#2A1824] font-mono text-xs desktop:text-sm font-bold shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] active:shadow-[0_1px_0_#BEA986] transition-all cursor-pointer"
            >
              {ch}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (clozeInput.trim()) {
            onAnswerSubmit(clozeInput);
          }
        }}
        className="flex flex-col gap-2 desktop:gap-2.5"
      >
        <input
          ref={clozeInputRef}
          type="text"
          enterKeyHint="send"
          disabled={isPenaltyLocked}
          value={clozeInput}
          onFocus={handleInputFocus}
          onChange={(e) => setClozeInput(e.target.value)}
          placeholder={
            question.answerLanguage === 'en'
              ? 'Type English translation...'
              : getActiveCourseMeta().inputHint
          }
          className="w-full px-3 py-2 desktop:px-4 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-[#FDF2D8] shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_2px_0_#E4B45E] desktop:shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_3px_0_#E4B45E] text-sm desktop:text-lg font-display font-bold text-[#2A1824] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
        />
        <button
          type="submit"
          disabled={!clozeInput.trim() || isPenaltyLocked}
          className="w-full py-2.5 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 shadow-[0_4px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:translate-y-[4px] active:shadow-[0_2px_0_#17473B] disabled:opacity-40 text-white text-sm desktop:text-base font-display font-bold transition-all cursor-pointer"
        >
          Send Order to Chef
        </button>
      </form>
    </>
  );
};

interface OrderTicketCompactKeyboardViewProps extends OrderTicketClozeInputProps {
  headerLabel: string;
  stepBadge: string | null;
  promptNode: React.ReactNode;
  sentenceNode: React.ReactNode;
  showSentenceStrip: boolean;
  feedbackBanner: FeedbackBannerState | null;
  canAffordReveal: boolean;
  revealPriceLabel: string;
  revealTokens: number;
  isPracticeMode?: boolean;
  onRevealWrongAnswer: (mode?: 'CASH' | 'TOKEN') => void;
  onCloseMenu: () => void;
}

/**
 * Ultra-compact wide horizontal typing layout used on small landscape phones while the
 * on-screen keyboard occupies the lower ~55-65% of the viewport, keeping the prompt,
 * live input, Submit button, and 1-row accent strip 100% visible above the keyboard.
 */
export const OrderTicketCompactKeyboardView: React.FC<OrderTicketCompactKeyboardViewProps> = ({
  question,
  headerLabel,
  stepBadge,
  promptNode,
  sentenceNode,
  showSentenceStrip,
  feedbackBanner,
  canAffordReveal,
  revealPriceLabel,
  revealTokens,
  isPracticeMode = false,
  onRevealWrongAnswer,
  onCloseMenu,
  clozeInput,
  setClozeInput,
  clozeInputRef,
  isPenaltyLocked,
  handleInputFocus,
  onAnswerSubmit,
  onInsertAccent,
}) => {
  return (
    <div className="flex flex-col gap-1.5 min-h-0">
      {/* Row 1: Table pill + inline prompt + close button */}
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-dashed border-[#DFCEB2]">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span className="px-2 py-0.5 rounded-lg bg-[#2A1824] text-[#FDE68A] font-display font-bold text-[10px] shrink-0">
            {headerLabel}
          </span>
          {stepBadge && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#F4EBD9] border border-[#DFCEB2] font-mono font-extrabold text-[10px] text-[#694656] shrink-0">
              {stepBadge}
            </span>
          )}
          <div className="text-xs font-bold text-[#3D2432] leading-tight truncate">
            {promptNode}
          </div>
          {showSentenceStrip && (
            <div className="px-2 py-0.5 rounded-lg bg-[#F4EBD9] text-xs font-extrabold text-[#2A1824] leading-tight truncate max-w-[46%] shrink-0">
              {sentenceNode}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onCloseMenu}
          className="w-6 h-6 rounded-lg bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] text-[#3D2432] shadow-[0_2px_0_#BEA986] active:translate-y-[1px] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Close Menu Book"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {feedbackBanner && (
        <OrderTicketFeedbackBanner
          feedbackBanner={feedbackBanner}
          canAffordReveal={canAffordReveal}
          revealPriceLabel={revealPriceLabel}
          revealTokens={revealTokens}
          isPracticeMode={isPracticeMode}
          onRevealWrongAnswer={onRevealWrongAnswer}
        />
      )}

      {/* Row 2: Live typing input + inline tactile Send button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (clozeInput.trim()) {
            onAnswerSubmit(clozeInput);
          }
        }}
        className="flex items-center gap-1.5"
      >
        <input
          ref={clozeInputRef}
          type="text"
          enterKeyHint="send"
          disabled={isPenaltyLocked}
          value={clozeInput}
          onFocus={handleInputFocus}
          onChange={(e) => setClozeInput(e.target.value)}
          placeholder={
            question.answerLanguage === 'en'
              ? 'Type English translation...'
              : getActiveCourseMeta().inputHint
          }
          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#FDF2D8] shadow-[inset_0_2px_4px_rgba(141,75,40,0.18),0_2px_0_#E4B45E] text-sm font-display font-bold text-[#2A1824] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]"
        />
        <button
          type="submit"
          disabled={!clozeInput.trim() || isPenaltyLocked}
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] shadow-[0_3px_0_#17473B] active:translate-y-[2px] disabled:opacity-40 text-white text-xs font-display font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>

      {/* Row 3: Single-line horizontal scrollable special character bar */}
      {question.answerLanguage !== 'en' && (
        <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none bg-[#F2E7D4] px-1.5 py-1 rounded-xl shadow-[inset_0_1px_3px_rgba(42,24,36,0.08)]">
          {getSpecialCharsForActiveCourse().map((ch) => (
            <button
              key={ch}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsertAccent(ch)}
              className="min-w-[28px] h-6 px-1.5 rounded-lg bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] active:from-[#FDE68A] active:to-[#F7BA55] text-[#2A1824] font-mono text-xs font-bold shadow-[0_2px_0_#BEA986] active:translate-y-[1px] shrink-0 cursor-pointer"
            >
              {ch}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
