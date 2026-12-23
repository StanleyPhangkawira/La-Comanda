import React from 'react';
import { TicketQuestion } from '../../types/game';
import { HighlightableSpanishText } from '../HighlightableSpanishText';

export interface TicketPromptRenderContext {
  activeTicketQuestion: TicketQuestion | null;
  clozeInput: string;
  activeBlankIdx: number;
  filledBlanks: string[];
  discoveredWordIds: string[];
  discoveredWordSet?: ReadonlySet<string>;
  currentShiftNewWordIds: string[];
  currentShiftNewWordSet?: ReadonlySet<string>;
  suppressedHintWordIds: string[];
  suppressedHintWordSet?: ReadonlySet<string>;
  disableInlineHints: boolean;
  disableEnglishPromptHints: boolean;
  isAlmanacDrill: boolean;
  hideNounGenderHints: boolean;
}

export function renderTicketSpanishSentence(
  sentence: string,
  ctx: TicketPromptRenderContext
): React.ReactNode {
  const {
    activeTicketQuestion,
    clozeInput,
    discoveredWordIds,
    discoveredWordSet,
    currentShiftNewWordIds,
    currentShiftNewWordSet,
    suppressedHintWordIds,
    suppressedHintWordSet,
    disableInlineHints,
    isAlmanacDrill,
    hideNounGenderHints,
  } = ctx;

  const isWordToSpanishChoice = Boolean(
    activeTicketQuestion?.isWordTranslation &&
      /^Choose the (?:Spanish|German|Japanese)\b/i.test(
        activeTicketQuestion.englishPrompt.trim()
      )
  );
  const isFullSpanishTypingPrompt = Boolean(
    activeTicketQuestion?.inputMode === 'CLOZE' &&
      !sentence.includes('___') &&
      activeTicketQuestion.answerLanguage !== 'en' &&
      /^Type the full (?:Spanish|German|Japanese)\b/i.test(
        activeTicketQuestion.englishPrompt.trim()
      )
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
        discoveredWordSet={discoveredWordSet}
        shiftNewWordIds={currentShiftNewWordIds}
        shiftNewWordSet={currentShiftNewWordSet}
        suppressWordIds={suppressedHintWordIds}
        suppressWordSet={suppressedHintWordSet}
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
        discoveredWordSet={discoveredWordSet}
        shiftNewWordIds={currentShiftNewWordIds}
        shiftNewWordSet={currentShiftNewWordSet}
        suppressWordIds={suppressedHintWordIds}
        suppressWordSet={suppressedHintWordSet}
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
        discoveredWordSet={discoveredWordSet}
        shiftNewWordIds={currentShiftNewWordIds}
        shiftNewWordSet={currentShiftNewWordSet}
        suppressWordIds={suppressedHintWordIds}
        suppressWordSet={suppressedHintWordSet}
        disableHints={disableInlineHints}
        allowNewWordSpoilers={!isAlmanacDrill}
        hideGenderHint={hideNounGenderHints}
      />
    </>
  );
}

export function renderTicketWordTranslationInstruction(
  prompt: string,
  ctx: TicketPromptRenderContext
): React.ReactNode {
  const {
    discoveredWordIds,
    discoveredWordSet,
    currentShiftNewWordIds,
    currentShiftNewWordSet,
    suppressedHintWordIds,
    suppressedHintWordSet,
    disableEnglishPromptHints,
    isAlmanacDrill,
    hideNounGenderHints,
  } = ctx;
  const parts = prompt.split(/("[^"]+")/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('"') && part.endsWith('"') && part.length >= 3) {
          const inner = part.slice(1, -1);
          return (
            <React.Fragment key={idx}>
              &ldquo;
              <HighlightableSpanishText
                text={inner}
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
              &rdquo;
            </React.Fragment>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

export function renderTicketMessageClozeNote(
  question: TicketQuestion,
  ctx: TicketPromptRenderContext
): React.ReactNode {
  if (!question.messageSegments || !question.messageBlanks) return null;
  const {
    activeBlankIdx,
    filledBlanks,
    discoveredWordIds,
    discoveredWordSet,
    currentShiftNewWordIds,
    currentShiftNewWordSet,
    suppressedHintWordIds,
    suppressedHintWordSet,
    disableInlineHints,
    isAlmanacDrill,
    hideNounGenderHints,
  } = ctx;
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
              discoveredWordSet={discoveredWordSet}
              shiftNewWordIds={currentShiftNewWordIds}
              shiftNewWordSet={currentShiftNewWordSet}
              suppressWordIds={suppressedHintWordIds}
              suppressWordSet={suppressedHintWordSet}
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
}
