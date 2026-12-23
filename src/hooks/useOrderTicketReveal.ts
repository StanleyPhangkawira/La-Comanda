import React, { useCallback } from 'react';
import { FloorSimState } from '../engine/floorSimHelpers';
import { REVEAL_ANSWER_COST } from '../engine/shiftTicketHelpers';
import {
  CustomerParty,
  ShiftMistakeRecord,
  TicketQuestion,
} from '../types/game';
import { FeedbackBannerState } from '../components/OrderTicketDrawer';
import { soundFX } from '../utils/sound';

export interface UseOrderTicketRevealParams {
  feedbackBanner: FeedbackBannerState | null;
  setFeedbackBanner: React.Dispatch<React.SetStateAction<FeedbackBannerState | null>>;
  setShowCluelessConfirm?: React.Dispatch<React.SetStateAction<boolean>>;
  activeTicketQuestion: TicketQuestion | null;
  activeBlankIdx: number;
  activeMenuSource: 'TABLE' | 'PHONE' | null;
  selectedSlotIndex: number | null;
  activeParty: CustomerParty | null;
  scoreRef: React.MutableRefObject<number>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  tipsBalance: number;
  onSpendTips?: (amount: number) => void;
  revealTokens?: number;
  onSpendRevealToken?: () => boolean;
  isPracticeMode?: boolean;
  setCombo: React.Dispatch<React.SetStateAction<number>>;
  setWrongAnswersCount: React.Dispatch<React.SetStateAction<number>>;
  onRecordShiftMistake?: (mistake: ShiftMistakeRecord) => void;
  onRecordInspectorPriorityQuestion?: (question: TicketQuestion) => void;
  onRecordWrongQuestion: (question: TicketQuestion) => void;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
}

/**
 * Handles wrong-answer and "No Idea / Clueless" hint-reveal purchases inside the order ticket.
 */
export function useOrderTicketReveal({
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
  revealTokens = 0,
  onSpendRevealToken,
  isPracticeMode = false,
  setCombo,
  setWrongAnswersCount,
  onRecordShiftMistake,
  onRecordInspectorPriorityQuestion,
  onRecordWrongQuestion,
  floorStateRef,
  commitFloorState,
}: UseOrderTicketRevealParams) {
  const handleRevealWrongAnswer = useCallback((mode: 'CASH' | 'TOKEN' = 'CASH') => {
    if (!feedbackBanner || feedbackBanner.type !== 'ERROR' || feedbackBanner.revealed) return;
    if (!isPracticeMode && !feedbackBanner.isFreeReveal) {
      if (mode === 'TOKEN') {
        if (revealTokens <= 0 || !onSpendRevealToken?.()) return;
      } else {
        if (scoreRef.current < REVEAL_ANSWER_COST) return;
        scoreRef.current = Math.max(0, scoreRef.current - REVEAL_ANSWER_COST);
        setScore(scoreRef.current);
      }
    }
    soundFX.playRevealAnswer();
    setShowCluelessConfirm?.(false);
    setFeedbackBanner((prev) => (prev ? { ...prev, revealed: true } : prev));
  }, [
    feedbackBanner,
    isPracticeMode,
    setFeedbackBanner,
    setShowCluelessConfirm,
    scoreRef,
    setScore,
    revealTokens,
    onSpendRevealToken,
  ]);

  const handleCluelessReveal = useCallback((mode: 'CASH' | 'TOKEN' = 'CASH') => {
    if (!activeTicketQuestion || feedbackBanner?.revealed) return;
    if (!isPracticeMode) {
      if (mode === 'TOKEN') {
        if (revealTokens <= 0 || !onSpendRevealToken?.()) {
          setShowCluelessConfirm?.(false);
          return;
        }
      } else {
        if (scoreRef.current < REVEAL_ANSWER_COST) {
          setShowCluelessConfirm?.(false);
          return;
        }
        scoreRef.current = Math.max(0, scoreRef.current - REVEAL_ANSWER_COST);
        setScore(scoreRef.current);
      }
    }

    let revealAnswerText = `Answer: "${activeTicketQuestion.correctAnswer}"`;
    let ruleExplanation = activeTicketQuestion.explanation;
    let mistakeCorrectAnswer = activeTicketQuestion.correctAnswer;
    if (
      activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
      activeTicketQuestion.messageBlanks?.[activeBlankIdx]
    ) {
      const currentBlank = activeTicketQuestion.messageBlanks[activeBlankIdx];
      revealAnswerText = `Blank [${activeBlankIdx + 1}]: "${currentBlank.correctAnswer}"`;
      ruleExplanation = currentBlank.explanation;
      mistakeCorrectAnswer = currentBlank.correctAnswer;
    }

    soundFX.playRevealAnswer();
    setCombo(1);
    setWrongAnswersCount((c) => c + 1);
    onRecordShiftMistake?.({
      id: `mst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      spanishPrompt: activeTicketQuestion.spanishPrompt,
      englishPrompt: activeTicketQuestion.englishPrompt,
      submittedAnswer: 'Revealed',
      correctAnswer: mistakeCorrectAnswer,
      explanation: ruleExplanation,
      stepTitle: activeTicketQuestion.stepTitle,
      wasRevealed: true,
    });
    if (onRecordInspectorPriorityQuestion) {
      onRecordInspectorPriorityQuestion(activeTicketQuestion);
    } else {
      onRecordWrongQuestion(activeTicketQuestion);
    }

    if (activeMenuSource === 'TABLE' && selectedSlotIndex !== null && activeParty) {
      const prev = floorStateRef.current;
      const nextSlots = prev.slots.map((s) =>
        s.slotIndex === selectedSlotIndex && s.party
          ? {
              ...s,
              party: {
                ...s.party,
                hadWrongAnswer: true,
              },
            }
          : s
      );
      commitFloorState({ ...prev, slots: nextSlots });
    }

    setShowCluelessConfirm?.(false);
    setFeedbackBanner({
      type: 'ERROR',
      message: isPracticeMode
        ? 'Revealed · Practice Mode (FREE)'
        : 'Revealed · Weak + Next Inspector',
      ruleExplanation,
      revealAnswerText,
      revealed: true,
      isFreeReveal: isPracticeMode,
    });
  }, [
    activeTicketQuestion,
    feedbackBanner?.revealed,
    isPracticeMode,
    scoreRef,
    setScore,
    tipsBalance,
    onSpendTips,
    revealTokens,
    onSpendRevealToken,
    activeBlankIdx,
    setCombo,
    setWrongAnswersCount,
    onRecordShiftMistake,
    onRecordInspectorPriorityQuestion,
    onRecordWrongQuestion,
    activeMenuSource,
    selectedSlotIndex,
    activeParty,
    floorStateRef,
    commitFloorState,
    setShowCluelessConfirm,
    setFeedbackBanner,
  ]);

  return { handleRevealWrongAnswer, handleCluelessReveal };
}
