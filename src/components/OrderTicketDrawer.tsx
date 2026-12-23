import React, { useMemo } from 'react';
import {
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
import { OrderTicketFeedbackBanner } from './OrderTicketFeedbackBanner';
import {
  OrderTicketCluelessConfirmBanner,
  OrderTicketFooterBar,
} from './OrderTicketRevealFooter';
import { useMobileKeyboardInset } from '../hooks/useMobileKeyboardInset';
import { useOrderTicketDraftState } from '../hooks/useOrderTicketDraftState';
import { useIsMobileViewport } from '../utils/mobileViewport';
import {
  MobileTopClozeProxyInput,
  OrderTicketClozeInput,
} from './order/OrderTicketClozeSection';
import { OrderTicketHeader } from './order/OrderTicketHeader';
import { OrderTicketScrambleSection } from './order/OrderTicketScrambleSection';
import {
  renderTicketMessageClozeNote,
  renderTicketSpanishSentence,
  renderTicketWordTranslationInstruction,
  TicketPromptRenderContext,
} from './order/OrderTicketPromptRenderers';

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
  revealTokens?: number;
  isPracticeMode?: boolean;
  discoveredWordIds: string[];
  currentShiftNewWordIds: string[];
  suppressedHintWordIds: string[];
  disableInlineHints: boolean;
  disableEnglishPromptHints: boolean;
  isAlmanacDrill: boolean;
  hideNounGenderHints: boolean;
  shiftHasNewMaterial: boolean;
  activeBlankIdx: number;
  filledBlanks: string[];
  draftResetNonce?: number;
  clozeRefocusNonce?: number;
  onCloseMenu: () => void;
  onRevealWrongAnswer: (mode?: 'CASH' | 'TOKEN') => void;
  onConfirmCluelessReveal?: (mode?: 'CASH' | 'TOKEN') => void;
  onAnswerSubmit: (submittedAnswer: string, choiceIdx?: number) => void;
  onPlayTileTap: () => void;
  onOpenShiftGuide: () => void;
}

export const OrderTicketDrawer: React.FC<OrderTicketDrawerProps> = React.memo(({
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
  revealTokens = 0,
  isPracticeMode = false,
  discoveredWordIds,
  currentShiftNewWordIds,
  suppressedHintWordIds,
  disableInlineHints,
  disableEnglishPromptHints,
  isAlmanacDrill,
  hideNounGenderHints,
  shiftHasNewMaterial,
  activeBlankIdx,
  filledBlanks,
  draftResetNonce = 0,
  clozeRefocusNonce = 0,
  onCloseMenu,
  onRevealWrongAnswer,
  onConfirmCluelessReveal,
  onAnswerSubmit,
  onPlayTileTap,
  onOpenShiftGuide,
}) => {
  const {
    clozeInput,
    setClozeInput,
    clozeInputRef,
    selectedScrambleIndices,
    setSelectedScrambleIndices,
    pressedChoiceIdx,
    showCluelessConfirm,
    setShowCluelessConfirm,
    handleInsertAccent,
  } = useOrderTicketDraftState({
    isMenuOpen,
    isPenaltyLocked,
    activeTicketQuestion,
    selectedSlotIndex,
    activeMenuSource,
    draftResetNonce,
    clozeRefocusNonce,
    isRevealed: Boolean(feedbackBanner?.revealed),
  });

  const discoveredWordSet = useMemo(() => new Set(discoveredWordIds), [discoveredWordIds]);
  const currentShiftNewWordSet = useMemo(
    () => new Set(currentShiftNewWordIds),
    [currentShiftNewWordIds]
  );
  const suppressedHintWordSet = useMemo(
    () => new Set(suppressedHintWordIds),
    [suppressedHintWordIds]
  );

  const isMobileViewport = useIsMobileViewport();
  const isTouchPointer =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  const useMobileProxyInput =
    (isMobileViewport || isTouchPointer) &&
    isMenuOpen &&
    activeTicketQuestion?.inputMode === 'CLOZE';
  const partyStepTotal = activeParty?.questionStepTotal ?? 1;
  const {
    bookAsideRef,
    bookScrollRef,
    promptBlockRef,
    answerBoxRef,
    drawerKeyboardStyle,
    isKeyboardLifted,
    handleInputFocus,
    handleInputBlur,
    handleInputActivity,
  } = useMobileKeyboardInset(
    isMenuOpen && activeTicketQuestion?.inputMode === 'CLOZE',
    {
      isMenuOpen,
      questionKey: activeTicketQuestion
        ? `${activeTicketQuestion.id}:${activeTicketQuestion.englishPrompt}:${activeTicketQuestion.spanishPrompt}`
        : null,
    }
  );
  const partyStepIndex = activeParty?.questionStepIndex ?? 0;
  const leadCustomer = activeParty?.customers[0];
  const activeArchetypeSpec = activeParty ? ARCHETYPE_RULES[activeParty.archetype] : null;
  const currentChoices =
    activeTicketQuestion?.inputMode === 'MESSAGE_CLOZE'
      ? activeTicketQuestion.messageBlanks?.[activeBlankIdx]?.choices || []
      : activeTicketQuestion?.choices || [];
  const canAffordReveal = isPracticeMode || score >= REVEAL_ANSWER_COST;
  const canRevealAny = isPracticeMode || canAffordReveal || revealTokens > 0;
  const revealPriceLabel = isPracticeMode ? 'FREE' : `$${REVEAL_ANSWER_COST.toLocaleString()}`;

  const promptRenderCtx: TicketPromptRenderContext = {
    activeTicketQuestion,
    clozeInput,
    activeBlankIdx,
    filledBlanks,
    discoveredWordIds,
    discoveredWordSet,
    currentShiftNewWordIds,
    currentShiftNewWordSet,
    suppressedHintWordIds,
    suppressedHintWordSet,
    disableInlineHints,
    disableEnglishPromptHints,
    isAlmanacDrill,
    hideNounGenderHints,
  };
  const renderSpanishSentence = (sentence: string) =>
    renderTicketSpanishSentence(sentence, promptRenderCtx);
  const renderWordTranslationInstruction = (prompt: string) =>
    renderTicketWordTranslationInstruction(prompt, promptRenderCtx);
  const renderMessageClozeNote = (question: TicketQuestion) =>
    renderTicketMessageClozeNote(question, promptRenderCtx);

  return (
    <>
      {activeTicketQuestion && (
        <MobileTopClozeProxyInput
          enabled={useMobileProxyInput}
          question={activeTicketQuestion}
          clozeInput={clozeInput}
          setClozeInput={setClozeInput}
          clozeInputRef={clozeInputRef}
          isPenaltyLocked={isPenaltyLocked}
          handleInputFocus={handleInputFocus}
          handleInputBlur={handleInputBlur}
          handleInputActivity={handleInputActivity}
          onAnswerSubmit={onAnswerSubmit}
        />
      )}
    <aside
      ref={bookAsideRef}
      aria-label="Table Order Menu Book"
      style={drawerKeyboardStyle}
      className={`fixed bottom-2 left-2 right-2 top-auto mx-auto w-[calc(100vw-16px)] max-w-[380px] max-h-[68dvh] flex flex-col mobile-landscape:top-2 mobile-landscape:right-2 mobile-landscape:bottom-2 mobile-landscape:left-auto mobile-landscape:mx-0 mobile-landscape:w-[325px] mobile-landscape:max-w-[325px] mobile-landscape:max-h-none desktop:top-3 desktop:right-3 desktop:bottom-3 desktop:left-auto desktop:mx-0 desktop:w-[460px] desktop:max-w-none desktop:max-h-none desktop:block z-30 touch-none overscroll-none transition-transform duration-300 ease-out ${
        isMenuOpen
          ? 'translate-y-0 translate-x-0'
          : 'translate-y-[120%] mobile-landscape:translate-y-0 mobile-landscape:translate-x-[120%] desktop:translate-y-0 desktop:translate-x-[120%] pointer-events-none'
      }`}
    >
      <div
        className={`h-full min-h-0 cozy-slab-plum rounded-[20px] desktop:rounded-[30px] p-1.5 desktop:p-3 flex flex-col ${isPenaltyLocked ? 'animate-shake-penalty' : ''}`}
      >
        <div
          ref={bookScrollRef}
          className="flex-1 min-h-0 cozy-slab-cream rounded-[15px] desktop:rounded-[22px] p-2.5 desktop:p-5 flex flex-col justify-between overflow-y-auto overscroll-contain bistro-scroll-transient"
        >
          {activeTicketQuestion &&
            ((activeMenuSource === 'TABLE' &&
              activeParty &&
              selectedSlotIndex !== null &&
              leadCustomer) ||
              (activeMenuSource === 'PHONE' && activePhoneCall)) && (
              <>
                <OrderTicketHeader
                  activeMenuSource={activeMenuSource}
                  activeParty={activeParty}
                  selectedSlotIndex={selectedSlotIndex}
                  activePhoneCall={activePhoneCall}
                  activeTicketQuestion={activeTicketQuestion}
                  archetypeLabel={activeArchetypeSpec?.label}
                  onCloseMenu={onCloseMenu}
                />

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
                  <OrderTicketFeedbackBanner
                    feedbackBanner={feedbackBanner}
                    canAffordReveal={canAffordReveal}
                    revealPriceLabel={revealPriceLabel}
                    revealTokens={revealTokens}
                    isPracticeMode={isPracticeMode}
                    onRevealWrongAnswer={onRevealWrongAnswer}
                  />
                )}

                {showCluelessConfirm && !feedbackBanner?.revealed && onConfirmCluelessReveal && (
                  <OrderTicketCluelessConfirmBanner
                    canAffordReveal={canAffordReveal}
                    revealPriceLabel={revealPriceLabel}
                    revealTokens={revealTokens}
                    isPracticeMode={isPracticeMode}
                    onCancel={() => setShowCluelessConfirm?.(false)}
                    onConfirmCluelessReveal={onConfirmCluelessReveal}
                  />
                )}

                <div
                  className={`my-auto ${
                    isKeyboardLifted ? 'py-1 space-y-1.5' : 'py-2 space-y-2.5'
                  } desktop:py-4 desktop:space-y-4`}
                >
                  <div
                    ref={promptBlockRef}
                    className={`${
                      isKeyboardLifted ? 'space-y-1' : 'space-y-1.5'
                    } desktop:space-y-3 text-center`}
                  >
                    {partyStepTotal > 1 && (
                      <div className="flex items-center justify-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F4EBD9] border border-[#DFCEB2] font-mono font-extrabold text-[11px] desktop:text-xs text-[#694656] tabular-nums shadow-[0_1.5px_0_#DFCEB2]">
                          {partyStepIndex + 1}/{partyStepTotal}
                        </span>
                      </div>
                    )}

                    <p className="text-sm desktop:text-lg font-bold text-[#4B303D] leading-snug">
                      {activeTicketQuestion.isWordTranslation ? (
                        renderWordTranslationInstruction(activeTicketQuestion.englishPrompt)
                      ) : (
                        <HighlightableSpanishText
                          text={activeTicketQuestion.englishPrompt}
                          language="en"
                          discoveredWordIds={discoveredWordIds}
                          discoveredWordSet={discoveredWordSet}
                          shiftNewWordIds={currentShiftNewWordIds}
                          shiftNewWordSet={currentShiftNewWordSet}
                          suppressWordIds={suppressedHintWordIds}
                          suppressWordSet={suppressedHintWordSet}
                          disableHints={disableEnglishPromptHints}
                          allowNewWordSpoilers={!isAlmanacDrill}
                          hideGenderHint={hideNounGenderHints}
                        />
                      )}
                    </p>

                    <div
                      ref={answerBoxRef}
                      onClick={(e) => {
                        if (
                          useMobileProxyInput &&
                          !isPenaltyLocked &&
                          !(e.target as HTMLElement | null)?.closest('button')
                        ) {
                          clozeInputRef.current?.focus({ preventScroll: true });
                        }
                      }}
                      className={`${
                        isKeyboardLifted ? 'py-1.5' : 'py-2'
                      } px-3 desktop:py-4 desktop:px-4 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_5px_rgba(42,24,36,0.1)] text-lg desktop:text-[26px] font-extrabold text-[#2A1824] tracking-tight leading-snug`}
                    >
                      {activeTicketQuestion.inputMode === 'MESSAGE_CLOZE'
                        ? renderMessageClozeNote(activeTicketQuestion)
                        : renderSpanishSentence(activeTicketQuestion.spanishPrompt)}
                    </div>
                  </div>

                  {activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
                    activeTicketQuestion.messageBlanks &&
                    !activeTicketQuestion.isWordTranslation && (
                      <div className="flex items-center justify-center text-[11px] desktop:text-xs font-display font-bold text-[#694656] px-1">
                        <span>
                          Blank [{activeBlankIdx + 1}] of{' '}
                          {activeTicketQuestion.messageBlanks.length}
                        </span>
                      </div>
                    )}

                  <div className="space-y-2 desktop:space-y-3">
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
                        <OrderTicketScrambleSection
                          scrambleTokens={activeTicketQuestion.scrambleTokens}
                          selectedScrambleIndices={selectedScrambleIndices}
                          setSelectedScrambleIndices={setSelectedScrambleIndices}
                          isPenaltyLocked={isPenaltyLocked}
                          onPlayTileTap={onPlayTileTap}
                          onAnswerSubmit={onAnswerSubmit}
                        />
                      )}

                    {activeTicketQuestion.inputMode === 'CLOZE' && (
                      <OrderTicketClozeInput
                        question={activeTicketQuestion}
                        clozeInput={clozeInput}
                        setClozeInput={setClozeInput}
                        clozeInputRef={clozeInputRef}
                        useMobileProxyInput={useMobileProxyInput}
                        isPenaltyLocked={isPenaltyLocked}
                        handleInputFocus={handleInputFocus}
                        handleInputBlur={handleInputBlur}
                        handleInputActivity={handleInputActivity}
                        isKeyboardLifted={isKeyboardLifted}
                        onAnswerSubmit={onAnswerSubmit}
                        onInsertAccent={handleInsertAccent}
                      />
                    )}
                  </div>
                </div>

                <OrderTicketFooterBar
                  stepTitle={activeTicketQuestion.stepTitle}
                  canRevealAny={canRevealAny}
                  canAffordReveal={canAffordReveal}
                  revealTokens={revealTokens}
                  revealPriceLabel={revealPriceLabel}
                  isPracticeMode={isPracticeMode}
                  showCluelessConfirm={showCluelessConfirm}
                  revealed={Boolean(feedbackBanner?.revealed)}
                  hasCluelessHandler={Boolean(onConfirmCluelessReveal)}
                  shiftHasNewMaterial={shiftHasNewMaterial}
                  onToggleClueless={() => {
                    if (!canRevealAny) return;
                    onPlayTileTap();
                    setShowCluelessConfirm?.((prev) => !prev);
                  }}
                  onOpenShiftGuide={onOpenShiftGuide}
                />
              </>
            )}
        </div>
      </div>
    </aside>
    </>
  );
});
