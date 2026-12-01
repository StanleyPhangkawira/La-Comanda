import React, { useCallback, useEffect, useRef, useState } from 'react';
import { validateSpanishAnswer } from '../engine/questionGenerator';
import {
  ARCHETYPE_RULES,
  createInitialSeatedSlots,
} from '../engine/tableProgression';
import { createBadgeFloatingPopup, createSmokePuff } from '../engine/floatingPopups';
import { FloorSimState } from '../engine/floorSimHelpers';
import {
  checkQuestionHasUncollectedWord,
  getTableBadgeCoords,
} from '../engine/shiftTicketHelpers';
import {
  ActivePhoneCall,
  CustomerParty,
  GameScreen,
  ShiftMistakeRecord,
  TableSlot,
  TicketQuestion,
  VocabItem,
} from '../types/game';
import { FloorRoomSize } from '../components/floor/floorCoords';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import { getSeatOffsetsForTableSlot } from '../engine/worldMechanics';
import { transitionBarGroupState } from '../engine/counterBarLogic';
import { FeedbackBannerState } from '../components/OrderTicketDrawer';
import { soundFX } from '../utils/sound';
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
  commitFloorState: (next: FloorSimState) => void;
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
  onAddDiscoveredWords: (newIds: string[], newlyFound: VocabItem[]) => void;
  onRecordWrongQuestion: (question: TicketQuestion) => void;
  onRecordInspectorPriorityQuestion?: (question: TicketQuestion) => void;
  onRemoveWrongQuestion: (questionId: string) => void;
  onRecordShiftMistake?: (mistake: ShiftMistakeRecord) => void;
  onTriggerComboBurst?: (comboCount: number) => void;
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
    onAddDiscoveredWords,
    onRecordWrongQuestion,
    onRecordInspectorPriorityQuestion,
    onRemoveWrongQuestion,
    onRecordShiftMistake,
    onTriggerComboBurst,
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

  const { finalizePartyOrder, finalizePhoneOrder } = useOrderTicketFinalize({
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
      const isFreeReveal = checkQuestionHasUncollectedWord(
        question,
        discoveredIdsRef.current
      );

      const applyWrongAnswerPenalty = (
        shortMsg: string,
        revealAnswerText: string,
        rule: string,
        correctAnswerStr: string
      ) => {
        soundFX.playWrongPenalty();
        setWrongAnswersCount((c) => c + 1);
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
          const prev = floorStateRef.current;
          const slot = prev.slots[selectedSlotIndex!];
          if (slot?.state === 'OCCUPIED' && slot.party) {
            const newHearts = slot.party.hearts - 1;
            if (newHearts <= 0) {
              const seats = getSeatOffsetsForTableSlot(slot);
              const seatedList =
                slot.party.seatedSlots ??
                createInitialSeatedSlots(slot.party.customers, slot.capacity);
              const extraPuffs = seats
                .map((seat, sIdx) =>
                  seatedList[sIdx]
                    ? createSmokePuff(slot.x + seat.x, slot.y + seat.y - 22, 1.0)
                    : null
                )
                .filter((p): p is NonNullable<typeof p> => p !== null);
              const nextSlots = transitionBarGroupState(prev.slots, selectedSlotIndex!, 'EMPTY');
              commitFloorState({
                ...prev,
                slots: nextSlots,
                smokePuffs: [...prev.smokePuffs, ...extraPuffs],
                angryDepartures: prev.angryDepartures + 1,
              });
              setIsPenaltyLocked(false);
              setSelectedSlotIndex(null);
              return;
            } else {
              const nextSlots = prev.slots.map((s) =>
                s.slotIndex === selectedSlotIndex && s.party
                  ? {
                      ...s,
                      party: {
                        ...s.party,
                        hearts: newHearts,
                        hadWrongAnswer: true,
                      },
                    }
                  : s
              );
              const badgePt = getTableBadgeCoords(slot);
              commitFloorState({
                ...prev,
                slots: nextSlots,
                floatingPopups: [
                  ...prev.floatingPopups,
                  createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '-1', 'heart'),
                ],
              });
            }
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

      if (question.inputMode === 'MESSAGE_CLOZE' && question.messageBlanks) {
        const currentBlank = question.messageBlanks[activeBlankIdx];
        if (!currentBlank) return;

        const isCorrectBlank =
          submittedAnswer.trim().toLowerCase() ===
          currentBlank.correctAnswer.trim().toLowerCase();

        if (isCorrectBlank) {
          setCorrectAnswersCount((c) => c + 1);
          const nextFilled = [...filledBlanks, currentBlank.correctAnswer];
          setFilledBlanks(nextFilled);
          setFeedbackBanner(null);

          if (activeBlankIdx + 1 < question.messageBlanks.length) {
            soundFX.playTicketSpawn();
            setActiveBlankIdx((prev) => prev + 1);
          } else if (isTableSource) {
            finalizePartyOrder(question, selectedSlotIndex!, activeParty!);
          } else if (activePhoneCall) {
            finalizePhoneOrder(question, activePhoneCall);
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
        if (isTableSource) {
          finalizePartyOrder(question, selectedSlotIndex!, activeParty!);
        } else if (activePhoneCall) {
          finalizePhoneOrder(question, activePhoneCall);
        }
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
      floorStateRef,
      commitFloorState,
      setSelectedSlotIndex,
      discoveredIdsRef,
      onRecordWrongQuestion,
      onRecordShiftMistake,
      setWrongAnswersCount,
      setCombo,
      setCorrectAnswersCount,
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
