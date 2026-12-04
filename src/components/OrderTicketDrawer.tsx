import React from 'react';
import { getActiveCourseMeta } from '../courses/activeCourse';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Delete,
  Eye,
  HelpCircle,
  Phone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getSpecialCharsForActiveCourse,
  PASTEL_BUTTON_STYLES,
  REVEAL_ANSWER_COST,
} from '../engine/shiftTicketHelpers';
import { ARCHETYPE_RULES } from '../engine/tableProgression';
import {
  ActivePhoneCall,
  CustomerParty,
  TicketQuestion,
} from '../types/game';
import { HighlightableSpanishText } from './HighlightableSpanishText';
import { BistroSuitEmblemSVG } from './floor/FloorSharedWidgetsSVGs';
import { VoxelCustomerSVG } from './VoxelCustomerSVG';

export interface FeedbackBannerState {
  type: 'SUCCESS' | 'ERROR' | 'SOFT_ACCENT';
  message: string;
  ruleExplanation?: string;
  revealAnswerText?: string;
  revealed?: boolean;
  isFreeReveal?: boolean;
}

interface OrderTicketDrawerProps {
  isMenuOpen: boolean;
  isPenaltyLocked: boolean;
  activeTicketQuestion: TicketQuestion | null;
  activeMenuSource: 'TABLE' | 'PHONE' | null;
  activeParty: CustomerParty | null;
  selectedSlotIndex: number | null;
  activePhoneCall: ActivePhoneCall | null;
  feedbackBanner: FeedbackBannerState | null;
  score: number;
  tipsBalance?: number;
  showCluelessConfirm?: boolean;
  setShowCluelessConfirm?: React.Dispatch<React.SetStateAction<boolean>>;
  discoveredWordIds: string[];
  currentShiftNewWordIds: string[];
  suppressedHintWordIds: string[];
  disableInlineHints: boolean;
  disableEnglishPromptHints: boolean;
  isAlmanacDrill: boolean;
  hideNounGenderHints: boolean;
  shiftHasNewMaterial: boolean;
  clozeInput: string;
  setClozeInput: React.Dispatch<React.SetStateAction<string>>;
  clozeInputRef: React.RefObject<HTMLInputElement | null>;
  selectedScrambleIndices: number[];
  setSelectedScrambleIndices: React.Dispatch<React.SetStateAction<number[]>>;
  activeBlankIdx: number;
  filledBlanks: string[];
  pressedChoiceIdx: number | null;
  onCloseMenu: () => void;
  onRevealWrongAnswer: () => void;
  onConfirmCluelessReveal?: () => void;
  onAnswerSubmit: (submittedAnswer: string, choiceIdx?: number) => void;
  onInsertAccent: (char: string) => void;
  onPlayTileTap: () => void;
  onOpenShiftGuide: () => void;
}

export const OrderTicketDrawer: React.FC<OrderTicketDrawerProps> = ({
  isMenuOpen,
  isPenaltyLocked,
  activeTicketQuestion,
  activeMenuSource,
  activeParty,
  selectedSlotIndex,
  activePhoneCall,
  feedbackBanner,
  score,
  tipsBalance = 0,
  showCluelessConfirm = false,
  setShowCluelessConfirm,
  discoveredWordIds,
  currentShiftNewWordIds,
  suppressedHintWordIds,
  disableInlineHints,
  disableEnglishPromptHints,
  isAlmanacDrill,
  hideNounGenderHints,
  shiftHasNewMaterial,
  clozeInput,
  setClozeInput,
  clozeInputRef,
  selectedScrambleIndices,
  setSelectedScrambleIndices,
  activeBlankIdx,
  filledBlanks,
  pressedChoiceIdx,
  onCloseMenu,
  onRevealWrongAnswer,
  onConfirmCluelessReveal,
  onAnswerSubmit,
  onInsertAccent,
  onPlayTileTap,
  onOpenShiftGuide,
}) => {
  const leadCustomer = activeParty?.customers[0];
  const activeArchetypeSpec = activeParty ? ARCHETYPE_RULES[activeParty.archetype] : null;
  const currentChoices =
    activeTicketQuestion?.inputMode === 'MESSAGE_CLOZE'
      ? activeTicketQuestion.messageBlanks?.[activeBlankIdx]?.choices || []
      : activeTicketQuestion?.choices || [];
  const canPayWithScore = score >= REVEAL_ANSWER_COST;
  const canPayWithTips = !canPayWithScore && tipsBalance >= REVEAL_ANSWER_COST;
  const canAffordReveal = canPayWithScore || canPayWithTips;
  const revealPriceLabel = canPayWithTips
    ? `${REVEAL_ANSWER_COST} Tips`
    : `$${REVEAL_ANSWER_COST.toLocaleString()}`;

  const renderSpanishSentence = (sentence: string) => {
    const isWordToSpanishChoice = Boolean(
      activeTicketQuestion?.isWordTranslation &&
        /^Choose the (?:Spanish|German|Japanese)\b/i.test(activeTicketQuestion.englishPrompt.trim())
    );
    const isFullSpanishTypingPrompt = Boolean(
      activeTicketQuestion?.inputMode === 'CLOZE' &&
        !sentence.includes('___') &&
        activeTicketQuestion.answerLanguage !== 'en' &&
        /^Type the full (?:Spanish|German|Japanese)\b/i.test(activeTicketQuestion.englishPrompt.trim())
    );
    const promptLang =
      activeTicketQuestion?.inputMode === 'SCRAMBLE' ||
      isWordToSpanishChoice ||
      isFullSpanishTypingPrompt
        ? 'en'
        : 'es';
    if (!sentence.includes('___')) {
      return (
        <HighlightableSpanishText
          text={sentence}
          language={promptLang}
          discoveredWordIds={discoveredWordIds}
          shiftNewWordIds={currentShiftNewWordIds}
          suppressWordIds={suppressedHintWordIds}
          disableHints={disableInlineHints}
          allowNewWordSpoilers={!isAlmanacDrill}
          hideGenderHint={hideNounGenderHints}
        />
      );
    }
    const parts = sentence.split('___');
    return (
      <>
        <HighlightableSpanishText
          text={parts[0]}
          language={promptLang}
          discoveredWordIds={discoveredWordIds}
          shiftNewWordIds={currentShiftNewWordIds}
          suppressWordIds={suppressedHintWordIds}
          disableHints={disableInlineHints}
          allowNewWordSpoilers={!isAlmanacDrill}
          hideGenderHint={hideNounGenderHints}
        />
        <span className="inline-block min-w-[88px] px-3 py-0.5 mx-1 rounded-xl bg-[#F7BA55]/30 border-b-4 border-[#C97544] text-[#2A1824] font-mono text-center">
          {activeTicketQuestion?.inputMode === 'CLOZE' && clozeInput ? clozeInput : '____'}
        </span>
        <HighlightableSpanishText
          text={parts.slice(1).join('___')}
          language={promptLang}
          discoveredWordIds={discoveredWordIds}
          shiftNewWordIds={currentShiftNewWordIds}
          suppressWordIds={suppressedHintWordIds}
          disableHints={disableInlineHints}
          allowNewWordSpoilers={!isAlmanacDrill}
          hideGenderHint={hideNounGenderHints}
        />
      </>
    );
  };

  const renderMessageClozeNote = (question: TicketQuestion) => {
    if (!question.messageSegments || !question.messageBlanks) return null;
    return (
      <div className="text-left text-lg sm:text-xl font-bold text-[#2A1824] leading-relaxed">
        {question.messageSegments.map((segment, idx) => {
          const blank = question.messageBlanks![idx];
          const isFilled = idx < filledBlanks.length;
          const isCurrent = idx === activeBlankIdx;

          return (
            <React.Fragment key={idx}>
              <HighlightableSpanishText
                text={segment}
                language="es"
                discoveredWordIds={discoveredWordIds}
                shiftNewWordIds={currentShiftNewWordIds}
                suppressWordIds={suppressedHintWordIds}
                disableHints={disableInlineHints}
                allowNewWordSpoilers={!isAlmanacDrill}
                hideGenderHint={hideNounGenderHints}
              />
              {blank && (
                <span
                  className={`inline-block min-w-[78px] px-2.5 py-0.5 mx-1 rounded-xl border-b-4 font-mono text-base sm:text-lg text-center transition-all ${
                    isFilled
                      ? 'bg-[#E2F3EE] border-[#2E856E] text-[#143D33]'
                      : isCurrent
                      ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E] ring-2 ring-[#F7BA55]'
                      : 'bg-[#EFE6D5] border-[#C8B28E] text-[#8C6275]'
                  }`}
                >
                  {isFilled ? filledBlanks[idx] : `[${idx + 1}]`}
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <aside
      aria-label="Table Order Menu Book"
      className={`fixed bottom-2 left-2 right-2 top-auto mx-auto w-[calc(100vw-16px)] max-w-[380px] max-h-[68dvh] flex flex-col mobile-landscape:top-2 mobile-landscape:right-2 mobile-landscape:bottom-2 mobile-landscape:left-auto mobile-landscape:mx-0 mobile-landscape:w-[325px] mobile-landscape:max-w-[325px] mobile-landscape:max-h-none desktop:top-3 desktop:right-3 desktop:bottom-3 desktop:left-auto desktop:mx-0 desktop:w-[460px] desktop:max-w-none desktop:max-h-none desktop:block z-30 transition-transform duration-300 ease-out ${
        isMenuOpen
          ? 'translate-y-0 translate-x-0'
          : 'translate-y-[120%] mobile-landscape:translate-y-0 mobile-landscape:translate-x-[120%] desktop:translate-y-0 desktop:translate-x-[120%] pointer-events-none'
      }`}
    >
      <div
        className={`h-full min-h-0 cozy-slab-plum rounded-[20px] desktop:rounded-[30px] p-1.5 desktop:p-3 flex flex-col ${
          isPenaltyLocked ? 'animate-shake-penalty' : ''
        }`}
      >
        <div className="flex-1 min-h-0 cozy-slab-cream rounded-[15px] desktop:rounded-[22px] p-2.5 desktop:p-5 flex flex-col justify-between overflow-y-auto bistro-scroll-transient">
          {activeTicketQuestion &&
            ((activeMenuSource === 'TABLE' &&
              activeParty &&
              selectedSlotIndex !== null &&
              leadCustomer) ||
              (activeMenuSource === 'PHONE' && activePhoneCall)) && (
              <>
                <div className="flex items-center justify-between gap-2 pb-2 desktop:pb-3 border-b-2 border-dashed border-[#DFCEB2]">
                  {activeMenuSource === 'TABLE' &&
                  activeParty &&
                  selectedSlotIndex !== null &&
                  leadCustomer ? (
                    <div className="flex items-center gap-2 desktop:gap-2.5 min-w-0">
                      <div className="w-10 h-10 desktop:w-14 desktop:h-14 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.1)] flex items-center justify-center shrink-0 overflow-hidden">
                        <svg viewBox="-22 -36 44 50" className="w-9 h-9 desktop:w-12 desktop:h-12">
                          <VoxelCustomerSVG
                            x={0}
                            y={8}
                            variant={leadCustomer.avatarVariant}
                            archetype={activeParty.archetype}
                            facing="front"
                            served={false}
                            isCurrentTarget={true}
                            seatIndex={0}
                            size="normal"
                            scaleMult={1.08}
                            isAngry={activeParty.hearts <= 1}
                            colorId={activeParty.colorId}
                          />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-none">
                            Table {selectedSlotIndex + 1} · {activeParty.size}p
                          </span>
                          <svg viewBox="-12 -12 24 24" className="w-4 h-4 desktop:w-5 desktop:h-5 shrink-0">
                            <BistroSuitEmblemSVG colorId={activeParty.colorId} size={0.95} />
                          </svg>
                        </div>
                        <div className="font-display font-bold text-[11px] desktop:text-xs text-[#694656] mt-0.5 desktop:mt-1 truncate">
                          {activeArchetypeSpec?.label} · {activeTicketQuestion.dishName}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 desktop:gap-2.5 min-w-0">
                      <div className="w-8 h-8 desktop:w-11 desktop:h-11 rounded-xl desktop:rounded-2xl bg-[#E7F8F3] shadow-[inset_0_2px_4px_rgba(20,61,51,0.14)] flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 desktop:w-5 desktop:h-5 text-[#143D33]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-none">
                            Phone Takeout
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#14B8A6] text-white font-mono text-[9px] desktop:text-[10px] font-extrabold">
                            TO-GO
                          </span>
                        </div>
                        <div className="font-display font-bold text-[11px] desktop:text-xs text-[#694656] mt-0.5 desktop:mt-1 truncate">
                          {activePhoneCall?.callerName} · {activeTicketQuestion.dishName}
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={onCloseMenu}
                    className="w-7 h-7 desktop:w-9 desktop:h-9 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] flex items-center justify-center cursor-pointer transition-all shrink-0"
                    title="Close Menu Book"
                    aria-label="Close Menu Book"
                  >
                    <X className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
                  </button>
                </div>

                {activeMenuSource === 'TABLE' && activeParty?.isCritic ? (
                  <div className="mt-1.5 desktop:mt-2 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#FACC15] shadow-[0_2px_0_#A16207] desktop:shadow-[0_3px_0_#A16207] text-[11px] desktop:text-xs font-display font-bold text-[#422006] text-center">
                    Food Critic · 2× Tips · {activeParty.criticSourceWrongId ? 'Past Mistake Review' : 'Review Test'}
                  </div>
                ) : activeMenuSource === 'TABLE' && activeArchetypeSpec?.wrongAnswerCostsHeart ? (
                  <div className="mt-1.5 desktop:mt-2 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_2px_0_#D8A656] desktop:shadow-[0_3px_0_#D8A656] text-[11px] desktop:text-xs font-display font-bold text-amber-950 text-center">
                    Businessman: +25% Tips · Wrong answer costs 1 ♥
                  </div>
                ) : null}

                {feedbackBanner && (
                  <div
                    className={`mt-2 desktop:mt-3 rounded-xl desktop:rounded-2xl px-2.5 desktop:px-4 py-1.5 desktop:py-2.5 flex flex-col gap-1 desktop:gap-1.5 text-xs desktop:text-sm ${
                      feedbackBanner.type === 'SUCCESS'
                        ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#78C8BE]'
                        : feedbackBanner.type === 'SOFT_ACCENT'
                        ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-amber-950 shadow-[0_3px_0_#D8A656]'
                        : 'bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] text-rose-950 shadow-[0_3px_0_#CF8A97]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 desktop:gap-2 font-display font-bold">
                        {feedbackBanner.type === 'SUCCESS' ? (
                          <Check className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#2E856E] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-rose-600 shrink-0" />
                        )}
                        <span>{feedbackBanner.message}</span>
                      </div>

                      {feedbackBanner.type === 'ERROR' && !feedbackBanner.revealed && (
                        <button
                          type="button"
                          onClick={onRevealWrongAnswer}
                          disabled={!feedbackBanner.isFreeReveal && !canAffordReveal}
                          className={`px-2 desktop:px-2.5 py-0.5 desktop:py-1 rounded-lg desktop:rounded-xl font-display font-extrabold text-[11px] desktop:text-xs inline-flex items-center gap-1 shrink-0 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[1px] ${
                            feedbackBanner.isFreeReveal
                              ? 'bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white shadow-[0_2px_0_#154236]'
                              : 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                          }`}
                        >
                          <Eye className="w-3 h-3 desktop:w-3.5 desktop:h-3.5" />
                          <span>
                            {feedbackBanner.isFreeReveal
                              ? 'Reveal · FREE'
                              : `Reveal · ${revealPriceLabel}`}
                          </span>
                        </button>
                      )}
                    </div>

                    {(feedbackBanner.type !== 'ERROR' || feedbackBanner.revealed) && (
                      <div className="pl-5 desktop:pl-6 space-y-0.5">
                        {feedbackBanner.revealAnswerText && (
                          <div className="text-[11px] desktop:text-xs font-display font-extrabold text-[#2A1824]">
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
                )}

                {showCluelessConfirm && !feedbackBanner?.revealed && onConfirmCluelessReveal && (
                  <div className="mt-2 desktop:mt-3 rounded-xl desktop:rounded-2xl px-2.5 desktop:px-3.5 py-2 desktop:py-2.5 bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] shadow-[0_3px_0_#D8A656] flex flex-col gap-1.5 text-xs desktop:text-sm text-[#422006]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-display font-bold">
                        <HelpCircle className="w-3.5 h-3.5 desktop:w-4 desktop:h-4 text-[#B45309] shrink-0" />
                        <span>Reveal answer for {revealPriceLabel}?</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] desktop:text-[11px] font-semibold text-[#78350F]">
                        Saved to Weak · Next Inspector priority
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowCluelessConfirm?.(false)}
                          className="px-2 py-0.5 desktop:px-2.5 desktop:py-1 rounded-lg bg-[#FFFDF7] hover:bg-[#F7EFE2] text-[#3D2432] font-display font-bold text-[11px] desktop:text-xs shadow-[0_2px_0_#BEA986] active:translate-y-[1px] cursor-pointer transition-all"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={onConfirmCluelessReveal}
                          disabled={!canAffordReveal}
                          className="px-2 py-0.5 desktop:px-2.5 desktop:py-1 rounded-lg bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white font-display font-extrabold text-[11px] desktop:text-xs shadow-[0_2px_0_#92400E] active:translate-y-[1px] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-all inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>{canAffordReveal ? 'Pay & Reveal' : `Need ${revealPriceLabel}`}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="my-auto py-2 desktop:py-4 space-y-2.5 desktop:space-y-4">
                  <div className="space-y-1.5 desktop:space-y-3 text-center">
                    <p className="text-sm desktop:text-lg font-bold text-[#4B303D] leading-snug">
                      <HighlightableSpanishText
                        text={activeTicketQuestion.englishPrompt}
                        language="en"
                        discoveredWordIds={discoveredWordIds}
                        shiftNewWordIds={currentShiftNewWordIds}
                        suppressWordIds={suppressedHintWordIds}
                        disableHints={disableEnglishPromptHints}
                        allowNewWordSpoilers={!isAlmanacDrill}
                        hideGenderHint={hideNounGenderHints}
                      />
                    </p>

                    <div className="py-2 px-3 desktop:py-4 desktop:px-4 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_5px_rgba(42,24,36,0.1)] text-lg desktop:text-[26px] font-extrabold text-[#2A1824] tracking-tight leading-snug">
                      {activeTicketQuestion.inputMode === 'MESSAGE_CLOZE'
                        ? renderMessageClozeNote(activeTicketQuestion)
                        : renderSpanishSentence(activeTicketQuestion.spanishPrompt)}
                    </div>
                  </div>

                  {activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
                    activeTicketQuestion.messageBlanks && (
                      <div className="flex items-center justify-center text-[11px] desktop:text-xs font-display font-bold text-[#694656] px-1">
                        <span>
                          Blank [{activeBlankIdx + 1}] of{' '}
                          {activeTicketQuestion.messageBlanks.length}
                        </span>
                      </div>
                    )}

                  <div className="space-y-2 desktop:space-y-3">
                    {activeTicketQuestion.inputMode === 'CLOZE' &&
                      activeTicketQuestion.answerLanguage !== 'en' && (
                        <div className="flex flex-wrap items-center justify-center gap-1 desktop:gap-1.5 bg-[#F2E7D4] px-2 desktop:px-3 py-1.5 desktop:py-2 rounded-xl desktop:rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
                          {getSpecialCharsForActiveCourse().map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => onInsertAccent(ch)}
                              className="min-w-[28px] desktop:min-w-[34px] h-7 desktop:h-8 px-1.5 desktop:px-2 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:from-[#FDE68A] hover:to-[#F7BA55] text-[#2A1824] font-mono text-xs desktop:text-sm font-bold shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] active:shadow-[0_1px_0_#BEA986] transition-all cursor-pointer"
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      )}

                    {(activeTicketQuestion.inputMode === 'BINARY_TOGGLE' ||
                      activeTicketQuestion.inputMode === 'FOUR_CHOICE' ||
                      activeTicketQuestion.inputMode === 'MESSAGE_CLOZE') &&
                      currentChoices.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 desktop:gap-3">
                          {currentChoices.map((choice, idx) => {
                            const hotkeyLetter = ['A', 'B', 'C', 'D'][idx];
                            const styleSpec =
                              PASTEL_BUTTON_STYLES[idx % PASTEL_BUTTON_STYLES.length];
                            const isDepressed = pressedChoiceIdx === idx;

                            return (
                              <button
                                key={`${choice}-${idx}`}
                                disabled={isPenaltyLocked}
                                onClick={() => onAnswerSubmit(choice, idx)}
                                className={`w-full group flex items-center justify-between gap-1.5 desktop:gap-2 px-2.5 py-2 desktop:px-4 desktop:py-3.5 rounded-xl desktop:rounded-2xl transition-all duration-75 cursor-pointer disabled:opacity-50 ${
                                  styleSpec.base
                                } ${
                                  isDepressed
                                    ? 'translate-y-[3px] !shadow-none'
                                    : 'active:translate-y-[3px]'
                                }`}
                              >
                                <span className="min-w-0 flex-1 break-words text-xs desktop:text-lg font-display font-bold text-left leading-tight">
                                  {choice}
                                </span>

                                <span
                                  className={`text-[10px] desktop:text-xs font-mono font-extrabold px-1.5 desktop:px-2 py-0.5 rounded-md desktop:rounded-lg shrink-0 ${styleSpec.badge}`}
                                >
                                  {hotkeyLetter}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                    {activeTicketQuestion.inputMode === 'SCRAMBLE' &&
                      activeTicketQuestion.scrambleTokens && (
                        <div className="space-y-2 desktop:space-y-3">
                          <div className="min-h-[42px] desktop:min-h-[54px] p-2 desktop:p-3 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.1)] flex flex-wrap items-center justify-between gap-1.5 desktop:gap-2">
                            <div className="flex flex-wrap items-center gap-1 desktop:gap-1.5">
                              {selectedScrambleIndices.length === 0 ? (
                                <span className="text-[11px] desktop:text-xs font-semibold text-[#694656]">
                                  Tap word tiles below in order...
                                </span>
                              ) : (
                                selectedScrambleIndices.map((tokenIdx, orderPos) => {
                                  const word = activeTicketQuestion.scrambleTokens![tokenIdx];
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
                            {activeTicketQuestion.scrambleTokens.map((token, idx) => {
                              const isUsed = selectedScrambleIndices.includes(idx);
                              const styleSpec =
                                PASTEL_BUTTON_STYLES[idx % PASTEL_BUTTON_STYLES.length];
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
                                .map((i) => activeTicketQuestion.scrambleTokens![i])
                                .join(getActiveCourseMeta().scrambleJoiner);
                              onAnswerSubmit(phrase);
                            }}
                            className="w-full py-2.5 desktop:py-3.5 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 shadow-[0_4px_0_#17473B] desktop:shadow-[0_6px_0_#17473B,inset_0_2px_0_rgba(255,255,255,0.35)] active:translate-y-[4px] active:shadow-[0_2px_0_#17473B] disabled:opacity-40 text-white text-sm desktop:text-base font-display font-bold transition-all cursor-pointer"
                          >
                            Send Order to Chef
                          </button>
                        </div>
                      )}

                    {activeTicketQuestion.inputMode === 'CLOZE' && (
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
                          disabled={isPenaltyLocked}
                          value={clozeInput}
                          onChange={(e) => setClozeInput(e.target.value)}
                          placeholder={
                            activeTicketQuestion.answerLanguage === 'en'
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
                    )}
                  </div>
                </div>

                <div className="pt-2 desktop:pt-3 border-t-2 border-dashed border-[#DFCEB2] flex items-center justify-between gap-2 text-[11px] desktop:text-xs font-display font-bold text-[#694656]">
                  <span className="truncate">{activeTicketQuestion.stepTitle}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onConfirmCluelessReveal && !feedbackBanner?.revealed && (
                      <button
                        type="button"
                        onClick={() => {
                          onPlayTileTap();
                          setShowCluelessConfirm?.((prev) => !prev);
                        }}
                        className={`shrink-0 inline-flex items-center gap-1 px-2 desktop:px-2.5 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs transition-all cursor-pointer active:translate-y-[2px] ${
                          showCluelessConfirm
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-[0_2px_0_#92400E]'
                            : 'bg-gradient-to-b from-[#FCE8EC] to-[#F7CCD5] hover:brightness-105 text-[#881337] shadow-[0_2px_0_#CF8A97]'
                        }`}
                        title="Pay to reveal the answer and prioritize it for the next Inspector"
                      >
                        <HelpCircle className="w-3 h-3 desktop:w-3.5 desktop:h-3.5" />
                        <span>I don&apos;t know</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenShiftGuide}
                      className={`relative shrink-0 inline-flex items-center gap-1 desktop:gap-1.5 px-2.5 desktop:px-3 py-1 desktop:py-1.5 rounded-lg desktop:rounded-xl font-display font-bold text-[11px] desktop:text-xs transition-all cursor-pointer active:translate-y-[2px] ${
                        shiftHasNewMaterial
                          ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-105 text-[#4A2B0A] shadow-[0_2px_0_#C9832B] desktop:shadow-[0_3px_0_#C9832B,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#C9832B]'
                          : 'bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.85)] active:shadow-[0_1px_0_#BEA986]'
                      }`}
                    >
                      <BookOpen
                        className={`w-3 h-3 desktop:w-3.5 desktop:h-3.5 ${
                          shiftHasNewMaterial ? 'text-[#9A571A]' : 'text-[#5C3A21]'
                        }`}
                      />
                      <span>Shift Guide</span>
                      {shiftHasNewMaterial && (
                        <span
                          className="ml-0.5 inline-flex items-center gap-0.5 px-1 desktop:px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white text-[9px] desktop:text-[10px] font-mono font-extrabold tracking-wide shadow-[0_1.5px_0_#154236]"
                          title={`New ${getActiveCourseMeta().label} vocabulary or grammar rule in this shift`}
                        >
                          <Sparkles className="w-2.5 h-2.5" />
                          NEW
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
        </div>
      </div>
    </aside>
  );
};
