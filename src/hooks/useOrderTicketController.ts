import React, { useCallback, useEffect, useRef, useState } from 'react';
import { validateSpanishAnswer } from '../engine/questionGenerator';
import { ARCHETYPE_RULES } from '../engine/tableProgression';
import { FloorSimState } from '../engine/floorSimHelpers';
import { checkQuestionHasUncollectedWord } from '../engine/shiftTicketHelpers';
import {
  ActivePhoneCall,
  CustomerParty,
  GameScreen,
  ShiftMistakeRecord,
  ShiftQuestEventDelta,
  TableSlot,
  TicketQuestion,
  VocabItem,
} from '../types/game';
import { FloorRoomSize } from '../components/floor/floorCoords';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import { FeedbackBannerState } from '../components/OrderTicketDrawer';
import { soundFX } from '../utils/sound';
import { applyTableHeartPenaltyOnWrongAnswer } from './orderTicketPenaltyHelper';
import { useOrderTicketFinalize } from './useOrderTicketFinalize';
import { useOrderTicketReveal } from './useOrderTicketReveal';
import { useOrderTicketKeyboard } from './useOrderTicketKeyboard';

export interface UseOrderTicketControllerArgs {
  roomSize?: FloorRoomSize;
  customLayoutRef?: React.RefObject<CustomRoomLayout | null>;
  screen: GameScreen;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  showServerIntro: boolean;
  setShowServerIntro: React.Dispatch<React.SetStateAction<boolean>>;
  isTutorialOpen: boolean;
  setIsTutorialOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isPreShiftTutorial: boolean;
  setIsPreShiftTutorial: React.Dispatch<React.SetStateAction<boolean>>;
  shiftHasNewMaterial: boolean;
  combo: number;
  setCombo: React.Dispatch<React.SetStateAction<number>>;
  setMaxCombo: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  scoreRef: React.MutableRefObject<number>;
  setCorrectAnswersCount: React.Dispatch<React.SetStateAction<number>>;
  setWrongAnswersCount: React.Dispatch<React.SetStateAction<number>>;
  cookDurationSec: number;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState, forceDiscrete?: boolean) => void;
  activeMenuSource: 'TABLE' | 'PHONE' | null;
  selectedSlotIndex: number | null;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  isPhoneMenuOpen: boolean;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeSlot: TableSlot | null;
  activeParty: CustomerParty | null;
  activePhoneCall: ActivePhoneCall | null;
  activeTicketQuestion: TicketQuestion | null;
  isMenuOpen: boolean;
  discoveredIdsRef: React.MutableRefObject<string[]>;
  tipsBalance?: number;
  onSpendTips?: (amount: number) => void;
  revealTokens?: number;
  onSpendRevealToken?: () => boolean;
  isPracticeMode?: boolean;
  onAddDiscoveredWords: (newIds: string[], newlyFound: VocabItem[]) => void;
  onRecordWrongQuestion: (question: TicketQuestion) => void;
  onRecordInspectorPriorityQuestion?: (question: TicketQuestion) => void;
  onRemoveWrongQuestion: (questionId: string) => void;
  onRecordShiftMistake?: (mistake: ShiftMistakeRecord) => void;
  onTriggerComboBurst?: (comboCount: number) => void;
  currentShiftNumber?: number;
  onRecordWordSrs?: (
    wordIds: string[],
    currentShift: number,
    wasCorrectWithoutReveal: boolean
  ) => void;
  onEmitQuestEvents?: (delta: ShiftQuestEventDelta) => void;
  onObjectiveAnswerOutcome?: (isCorrect: boolean) => void;
}

export function useOrderTicketController(args: UseOrderTicketControllerArgs) {
  const {
    roomSize = 'STANDARD',
    customLayoutRef,
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    shiftHasNewMaterial,
    combo,
    setCombo,
    setMaxCombo,
    setScore,
    scoreRef,
    setCorrectAnswersCount,
    setWrongAnswersCount,
    cookDurationSec,
    floorStateRef,
    commitFloorState,
    activeMenuSource,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    activeSlot,
    activeParty,
    activePhoneCall,
    activeTicketQuestion,
    isMenuOpen,
    discoveredIdsRef,
    tipsBalance = 0,
    onSpendTips,
    revealTokens = 0,
    onSpendRevealToken,
    isPracticeMode = false,
    onAddDiscoveredWords,
    onRecordWrongQuestion,
    onRecordInspectorPriorityQuestion,
    onRemoveWrongQuestion,
    onRecordShiftMistake,
    onTriggerComboBurst,
    currentShiftNumber,
    onRecordWordSrs,
    onEmitQuestEvents,
    onObjectiveAnswerOutcome,
  } = args;

  const [clozeInput, setClozeInput] = useState<string>('');
  const [selectedScrambleIndices, setSelectedScrambleIndices] = useState<number[]>([]);
  const [activeBlankIdx, setActiveBlankIdx] = useState<number>(0);
  const [filledBlanks, setFilledBlanks] = useState<string[]>([]);
  const [isPenaltyLocked, setIsPenaltyLocked] = useState<boolean>(false);
  const [pressedChoiceIdx, setPressedChoiceIdx] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<FeedbackBannerState | null>(null);
  const [showCluelessConfirm, setShowCluelessConfirm] = useState<boolean>(false);
  const clozeInputRef = useRef<HTMLInputElement | null>(null);
  const pendingTimeoutsRef = useRef<Set<number>>(new Set());

  const clearPendingTimeouts = useCallback(() => {
    for (const id of pendingTimeoutsRef.current) {
      window.clearTimeout(id);
    }
    pendingTimeoutsRef.current.clear();
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      pendingTimeoutsRef.current.delete(id);
      fn();
    }, ms);
    pendingTimeoutsRef.current.add(id);
  }, []);

  useEffect(() => () => clearPendingTimeouts(), [clearPendingTimeouts]);

  const resetTicketInputState = useCallback(() => {
    clearPendingTimeouts();
    setClozeInput('');
    setSelectedScrambleIndices([]);
    setActiveBlankIdx(0);
    setFilledBlanks([]);
    setIsPenaltyLocked(false);
    setPressedChoiceIdx(null);
    setFeedbackBanner(null);
    setShowCluelessConfirm(false);
  }, [clearPendingTimeouts]);

  useEffect(() => {
    clearPendingTimeouts();
    setClozeInput('');
    setSelectedScrambleIndices([]);
    setActiveBlankIdx(0);
    setFilledBlanks([]);
    setIsPenaltyLocked(false);
    setPressedChoiceIdx(null);
    setFeedbackBanner(null);
    setShowCluelessConfirm(false);
    if (activeTicketQuestion?.inputMode === 'CLOZE' && isMenuOpen && !isTutorialOpen) {
      scheduleTimeout(() => clozeInputRef.current?.focus(), 60);
    }
  }, [
    selectedSlotIndex,
    isPhoneMenuOpen,
    activeTicketQuestion?.inputMode,
    isMenuOpen,
    isTutorialOpen,
    clearPendingTimeouts,
    scheduleTimeout,
  ]);

  const {
    finalizePartyOrder,
    finalizePhoneOrder,
    captureWordsFromQuestion,
    recordQuestionSrsOutcome,
  } = useOrderTicketFinalize({
    roomSize,
    customLayoutRef,
    combo,
    setCombo,
    setMaxCombo,
    setScore,
    cookDurationSec,
    floorStateRef,
    commitFloorState,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    discoveredIdsRef,
    onAddDiscoveredWords,
    onRemoveWrongQuestion,
    onTriggerComboBurst,
    currentShiftNumber,
    onRecordWordSrs,
    onEmitQuestEvents,
  });

  const { handleRevealWrongAnswer, handleCluelessReveal } = useOrderTicketReveal({
    feedbackBanner,
    setFeedbackBanner,
    setShowCluelessConfirm,
    activeTicketQuestion,
    activeBlankIdx,
    activeMenuSource,
    selectedSlotIndex,
    activeParty,
    scoreRef,
    setScore,
    tipsBalance,
    onSpendTips,
    revealTokens,
    onSpendRevealToken,
    isPracticeMode,
    setCombo,
    setWrongAnswersCount,
    onRecordShiftMistake,
    onRecordInspectorPriorityQuestion,
    onRecordWrongQuestion,
    floorStateRef,
    commitFloorState,
  });

  const handleAnswerSubmit = useCallback(
    (submittedAnswer: string, choiceIdx?: number) => {
      if (isPenaltyLocked || shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro) {
        return;
      }

      const isTableSource =
        activeMenuSource === 'TABLE' && selectedSlotIndex !== null && activeSlot && activeParty;
      const isPhoneSource =
        activeMenuSource === 'PHONE' && activePhoneCall?.stage === 'ANSWERED';
      if (!isTableSource && !isPhoneSource) return;

      if (typeof choiceIdx === 'number') {
        setPressedChoiceIdx(choiceIdx);
        scheduleTimeout(() => setPressedChoiceIdx(null), 150);
      }

      const question = isTableSource ? activeParty!.question : activePhoneCall!.question;
      const arch = isTableSource ? ARCHETYPE_RULES[activeParty!.archetype] : null;
      const isFreeReveal =
        isPracticeMode ||
        checkQuestionHasUncollectedWord(question, discoveredIdsRef.current);

      const applyWrongAnswerPenalty = (
        shortMsg: string,
        revealAnswerText: string,
        rule: string,
        correctAnswerStr: string
      ) => {
        soundFX.playWrongPenalty();
        setWrongAnswersCount((c) => c + 1);
        onObjectiveAnswerOutcome?.(false);
        setIsPenaltyLocked(true);
        setCombo(1);
        onRecordWrongQuestion(question);
        onRecordShiftMistake?.({
          id: `mst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          spanishPrompt: question.spanishPrompt,
          englishPrompt: question.englishPrompt,
          submittedAnswer: submittedAnswer.trim() || '—',
          correctAnswer: correctAnswerStr,
          explanation: rule,
          stepTitle: question.stepTitle,
        });

        if (isTableSource && arch?.wrongAnswerCostsHeart) {
          const departed = applyTableHeartPenaltyOnWrongAnswer(
            floorStateRef.current,
            selectedSlotIndex!,
            commitFloorState
          );
          if (departed) {
            setIsPenaltyLocked(false);
            setSelectedSlotIndex(null);
            return;
          }
        }

        setFeedbackBanner({
          type: 'ERROR',
          message:
            isTableSource && arch?.wrongAnswerCostsHeart
              ? `${shortMsg} (-1 ♥ ${arch.label})`
              : shortMsg,
          ruleExplanation: rule,
          revealAnswerText,
          revealed: false,
          isFreeReveal,
        });
        scheduleTimeout(() => {
          setIsPenaltyLocked(false);
          if (question.inputMode === 'CLOZE') {
            scheduleTimeout(() => {
              clozeInputRef.current?.focus();
              clozeInputRef.current?.select();
            }, 20);
          }
        }, 1000);
      };

      const advanceOrFinalizeTableOrder = () => {
        if (
          isTableSource &&
          selectedSlotIndex !== null &&
          activeParty?.questionQueue &&
          activeParty.questionQueue.length > 0
        ) {
          const [nextQuestion, ...restQueue] = activeParty.questionQueue;
          captureWordsFromQuestion(question);
          recordQuestionSrsOutcome(question, !activeParty.hadWrongAnswer);

          const prev = floorStateRef.current;
          const nextSlots = prev.slots.map((s, idx) =>
            (s.slotIndex === selectedSlotIndex || idx === selectedSlotIndex) && s.party
              ? {
                  ...s,
                  party: {
                    ...s.party,
                    question: nextQuestion,
                    questionQueue: restQueue,
                    questionStepIndex: (s.party.questionStepIndex ?? 0) + 1,
                  },
                }
              : s
          );
          commitFloorState({ ...prev, slots: nextSlots }, true);
          soundFX.playTicketSpawn();
          setClozeInput('');
          setSelectedScrambleIndices([]);
          setActiveBlankIdx(0);
          setFilledBlanks([]);
          setFeedbackBanner(null);
          setShowCluelessConfirm(false);
          if (nextQuestion.inputMode === 'CLOZE') {
            scheduleTimeout(() => {
              clozeInputRef.current?.focus();
            }, 30);
          }
          return;
        }

        if (isTableSource) {
          finalizePartyOrder(question, selectedSlotIndex!, activeParty!);
        } else if (activePhoneCall) {
          finalizePhoneOrder(question, activePhoneCall);
        }
      };

      if (question.inputMode === 'MESSAGE_CLOZE' && question.messageBlanks) {
        const currentBlank = question.messageBlanks[activeBlankIdx];
        if (!currentBlank) return;

        const isCorrectBlank =
          submittedAnswer.trim().toLowerCase() ===
          currentBlank.correctAnswer.trim().toLowerCase();

        if (isCorrectBlank) {
          setCorrectAnswersCount((c) => c + 1);
          onObjectiveAnswerOutcome?.(true);
          onEmitQuestEvents?.({ correctAnswers: 1 });
          const nextFilled = [...filledBlanks, currentBlank.correctAnswer];
          setFilledBlanks(nextFilled);
          setFeedbackBanner(null);

          if (activeBlankIdx + 1 < question.messageBlanks.length) {
            soundFX.playTicketSpawn();
            setActiveBlankIdx((prev) => prev + 1);
          } else {
            advanceOrFinalizeTableOrder();
          }
        } else {
          applyWrongAnswerPenalty(
            `Blank [${activeBlankIdx + 1}] incorrect`,
            `Blank [${activeBlankIdx + 1}]: "${currentBlank.correctAnswer}"`,
            currentBlank.explanation,
            currentBlank.correctAnswer
          );
        }
        return;
      }

      const validation = validateSpanishAnswer(submittedAnswer, question);
      if (validation.isCorrect) {
        setCorrectAnswersCount((c) => c + 1);
        onObjectiveAnswerOutcome?.(true);
        onEmitQuestEvents?.({ correctAnswers: 1 });
        advanceOrFinalizeTableOrder();
      } else {
        const accentNote = validation.strictAccentError ? 'Watch the accent mark! ' : '';
        applyWrongAnswerPenalty(
          accentNote ? 'Watch the accent mark!' : 'Not quite right!',
          `Answer: "${question.correctAnswer}"`,
          question.explanation,
          question.correctAnswer
        );
      }
    },
    [
      isPenaltyLocked,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      activeMenuSource,
      selectedSlotIndex,
      activeSlot,
      activeParty,
      activePhoneCall,
      activeBlankIdx,
      filledBlanks,
      finalizePartyOrder,
      finalizePhoneOrder,
      captureWordsFromQuestion,
      recordQuestionSrsOutcome,
      scheduleTimeout,
      floorStateRef,
      commitFloorState,
      setSelectedSlotIndex,
      discoveredIdsRef,
      isPracticeMode,
      onRecordWrongQuestion,
      onRecordShiftMistake,
      setWrongAnswersCount,
      setCombo,
      setCorrectAnswersCount,
      onEmitQuestEvents,
      onObjectiveAnswerOutcome,
    ]
  );

  const { handleInsertAccent } = useOrderTicketKeyboard({
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    shiftHasNewMaterial,
    isMenuOpen,
    activeTicketQuestion,
    activeBlankIdx,
    isPenaltyLocked,
    clozeInput,
    setClozeInput,
    clozeInputRef,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    handleAnswerSubmit,
  });

  return {
    clozeInput,
    setClozeInput,
    clozeInputRef,
    selectedScrambleIndices,
    setSelectedScrambleIndices,
    activeBlankIdx,
    filledBlanks,
    isPenaltyLocked,
    pressedChoiceIdx,
    feedbackBanner,
    showCluelessConfirm,
    setShowCluelessConfirm,
    resetTicketInputState,
    handleRevealWrongAnswer,
    handleCluelessReveal,
    handleAnswerSubmit,
    handleInsertAccent,
    finalizePartyOrder,
    finalizePhoneOrder,
  };
}
