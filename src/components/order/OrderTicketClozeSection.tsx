import React from 'react';
import { getActiveCourseMeta } from '../../courses/activeCourse';
import { getSpecialCharsForActiveCourse } from '../../engine/shiftTicketHelpers';
import { TicketQuestion } from '../../types/game';

interface MobileTopClozeProxyInputProps {
  enabled: boolean;
  question: TicketQuestion;
  clozeInput: string;
  setClozeInput: React.Dispatch<React.SetStateAction<string>>;
  clozeInputRef: React.RefObject<HTMLInputElement | null>;
  isPenaltyLocked: boolean;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
  handleInputBlur?: () => void;
  handleInputActivity?: () => void;
  onAnswerSubmit: (submittedAnswer: string) => void;
}

/**
 * Top-pinned invisible IME proxy input for mobile touch viewports.
 * Rendered outside the transformed `<aside>` at `fixed top-2 right-4` (y=8..40px)
 * so Android WebView / Chromium's native `ScrollFocusedEditableElementIntoView`
 * always sees the focused caret at the very top of the viewport (well above any
 * soft keyboard) and NEVER pans the 3D restaurant or HUD upward when typing.
 */
export const MobileTopClozeProxyInput: React.FC<MobileTopClozeProxyInputProps> = ({
  enabled,
  question,
  clozeInput,
  setClozeInput,
  clozeInputRef,
  isPenaltyLocked,
  handleInputFocus,
  handleInputBlur,
  handleInputActivity,
  onAnswerSubmit,
}) => {
  if (!enabled) return null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (clozeInput.trim() && !isPenaltyLocked) {
          onAnswerSubmit(clozeInput);
        }
      }}
      aria-hidden="true"
      className="fixed top-2 right-4 w-[140px] h-8 pointer-events-none z-0 overflow-hidden"
    >
      <input
        ref={clozeInputRef}
        type="text"
        enterKeyHint="send"
        autoCapitalize="none"
        disabled={isPenaltyLocked}
        value={clozeInput}
        onFocus={handleInputFocus}
        onBlur={handleInputBlur}
        onChange={(e) => {
          handleInputActivity?.();
          setClozeInput(e.target.value);
        }}
        placeholder={
          question.answerLanguage === 'en'
            ? 'Type English translation...'
            : getActiveCourseMeta().inputHint
        }
        className="w-full h-full opacity-[0.001] bg-transparent text-transparent caret-transparent border-0 outline-none select-none"
        style={{ fontSize: '16px' }}
      />
    </form>
  );
};

interface OrderTicketClozeInputProps {
  question: TicketQuestion;
  clozeInput: string;
  setClozeInput: React.Dispatch<React.SetStateAction<string>>;
  clozeInputRef: React.RefObject<HTMLInputElement | null>;
  useMobileProxyInput?: boolean;
  isPenaltyLocked: boolean;
  handleInputFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
  handleInputBlur?: () => void;
  handleInputActivity?: () => void;
  isKeyboardLifted?: boolean;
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
  useMobileProxyInput = false,
  isPenaltyLocked,
  handleInputFocus,
  handleInputBlur,
  handleInputActivity,
  isKeyboardLifted = false,
  onAnswerSubmit,
  onInsertAccent,
}) => {
  const placeholderText =
    question.answerLanguage === 'en'
      ? 'Type English translation...'
      : getActiveCourseMeta().inputHint;

  return (
    <>
      {question.answerLanguage !== 'en' && (
        <div
          className={`flex flex-wrap items-center justify-center gap-1 desktop:gap-1.5 bg-[#F2E7D4] px-2 desktop:px-3 ${
            isKeyboardLifted ? 'py-1' : 'py-1.5'
          } desktop:py-2 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]`}
        >
          {getSpecialCharsForActiveCourse().map((ch) => (
            <button
              key={ch}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onPointerDown={(e) => e.preventDefault()}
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
        {useMobileProxyInput ? (
          <div
            role="textbox"
            tabIndex={-1}
            aria-label={placeholderText}
            onClick={() => {
              if (!isPenaltyLocked) {
                clozeInputRef.current?.focus({ preventScroll: true });
              }
            }}
            className={`w-full px-3 ${
              isKeyboardLifted ? 'py-1.5' : 'py-2'
            } desktop:px-4 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-[#FDF2D8] shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_2px_0_#E4B45E] text-sm desktop:text-lg font-display font-bold min-h-[38px] flex items-center cursor-text ${
              clozeInput ? 'text-[#2A1824]' : 'text-[#8C6E58]'
            }`}
          >
            <span className="truncate">{clozeInput || placeholderText}</span>
          </div>
        ) : (
          <input
            ref={clozeInputRef}
            type="text"
            enterKeyHint="send"
            disabled={isPenaltyLocked}
            value={clozeInput}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onChange={(e) => {
              handleInputActivity?.();
              setClozeInput(e.target.value);
            }}
            placeholder={placeholderText}
            className={`w-full px-3 ${
              isKeyboardLifted ? 'py-1.5' : 'py-2'
            } desktop:px-4 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-[#FDF2D8] shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_2px_0_#E4B45E] desktop:shadow-[inset_0_2px_5px_rgba(141,75,40,0.18),0_3px_0_#E4B45E] text-sm desktop:text-lg font-display font-bold text-[#2A1824] focus:outline-none focus:ring-2 focus:ring-[#F7BA55]`}
          />
        )}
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
