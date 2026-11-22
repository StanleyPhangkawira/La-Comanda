import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  VOCAB_BY_ID,
  extractVocabItemsFromText,
} from '../data/vocabCatalog';
import { validateSpanishAnswer } from '../engine/questionGenerator';
import {
  ARCHETYPE_RULES,
  createInitialSeatedSlots,
} from '../engine/tableProgression';
import {
  createBadgeFloatingPopup,
  createSmokePuff,
} from '../engine/floatingPopups';
import {
  FloorSimState,
  SERVICE_BONUS_SECONDS,
} from '../engine/floorSimHelpers';
import {
  REVEAL_ANSWER_COST,
  checkQuestionHasUncollectedWord,
  getTableBadgeCoords,
} from '../engine/shiftTicketHelpers';
import {
  ActivePhoneCall,
  CookingTicket,
  CustomerParty,
  GameScreen,
  ShiftMistakeRecord,
  TableSlot,
  TicketQuestion,
  VocabItem,
} from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import { getSeatOffsetsForTableSlot } from '../engine/worldMechanics';
import { transitionBarGroupState } from '../engine/counterBarLogic';
import { FeedbackBannerState } from '../components/OrderTicketDrawer';
import { soundFX } from '../utils/sound';

export interface UseOrderTicketControllerArgs {
  roomSize?: FloorRoomSize;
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

  const resetTicketInputState = useCallback(() => {
    setClozeInput('');
    setSelectedScrambleIndices([]);
    setActiveBlankIdx(0);
    setFilledBlanks([]);
    setIsPenaltyLocked(false);
    setPressedChoiceIdx(null);
    setFeedbackBanner(null);
    setShowCluelessConfirm(false);
  }, []);

  useEffect(() => {
    setClozeInput('');
    setSelectedScrambleIndices([]);
    setActiveBlankIdx(0);
    setFilledBlanks([]);
    setPressedChoiceIdx(null);
    setFeedbackBanner(null);
    setShowCluelessConfirm(false);
    if (activeTicketQuestion?.inputMode === 'CLOZE' && isMenuOpen && !isTutorialOpen) {
      setTimeout(() => clozeInputRef.current?.focus(), 60);
    }
  }, [
    selectedSlotIndex,
    isPhoneMenuOpen,
    activeTicketQuestion?.inputMode,
    isMenuOpen,
    isTutorialOpen,
  ]);

  const captureWordsFromQuestion = useCallback(
    (question: TicketQuestion) => {
      const candidateMap = new Map<string, VocabItem>();
      for (const id of question.featuredWordIds || []) {
        const item = VOCAB_BY_ID[id];
        if (item) candidateMap.set(item.id, item);
      }
      const textSources = [
        question.spanishPrompt,
        question.correctAnswer,
        ...(question.messageSegments || []),
      ];
      for (const src of textSources) {
        if (!src) continue;
        for (const item of extractVocabItemsFromText(src)) {
          candidateMap.set(item.id, item);
        }
      }

      const currentSet = new Set(discoveredIdsRef.current);
      const newlyFound = Array.from(candidateMap.values()).filter(
        (item) => !currentSet.has(item.id)
      );
      if (newlyFound.length === 0) return;

      const newIds = newlyFound.map((i) => i.id);
      soundFX.playWordCapture();
      onAddDiscoveredWords(newIds, newlyFound);
    },
    [discoveredIdsRef, onAddDiscoveredWords]
  );

  const finalizePartyOrder = useCallback(
    (question: TicketQuestion, targetSlotIdx: number, party: CustomerParty) => {
      soundFX.playOrderBell(combo);

      const prev = floorStateRef.current;
      const nextChainCount =
        prev.actionChain.type === 'ORDER' ? prev.actionChain.count + 1 : 1;
      const weightBonus = party.weightTier === 5 ? 1.65 : party.weightTier === 1 ? 0.85 : 1.0;
      const orderPoints = Math.floor(
        (110 * combo * weightBonus + (nextChainCount >= 2 ? 25 * nextChainCount : 0)) / 6
      );
      const dishPoints = Math.floor((130 * weightBonus) / 6);
      const baseDishTips = party.weightTier === 5 ? 36 : party.weightTier === 1 ? 18 : 26;

      if (nextChainCount >= 2) {
        soundFX.playActionChain(nextChainCount);
      }

      const nextCombo = Math.min(4, combo + 1);
      setScore((s) => s + orderPoints);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (nextCombo >= 2) {
        onTriggerComboBurst?.(nextCombo);
      }
      captureWordsFromQuestion(question);

      if (party.isCritic && party.criticSourceWrongId && !party.hadWrongAnswer) {
        onRemoveWrongQuestion(party.criticSourceWrongId);
      }

      const ticket: CookingTicket = {
        id: `tkt_${party.id}_${Date.now().toString(36)}`,
        slotIndex: targetSlotIdx,
        tableNumber: targetSlotIdx + 1,
        partyId: party.id,
        partyNumber: party.partyNumber,
        dishName: question.dishName,
        colorId: party.colorId,
        archetype: party.archetype,
        dishSeed: party.partyNumber,
        remainingCookSec: cookDurationSec,
        totalCookSec: cookDurationSec,
        ready: false,
        pointsValue: dishPoints,
        tipsValue: baseDishTips,
      };

      const nextSlots = prev.slots.map((s) => {
        if (s.slotIndex !== targetSlotIdx || !s.party) return s;
        return {
          ...s,
          party: {
            ...s.party,
            orderStatus: 'COOKING' as const,
            secondsUntilHeartLoss: s.party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
          },
        };
      });

      const targetSlot = prev.slots.find((s) => s.slotIndex === targetSlotIdx);
      const badgePt = targetSlot ? getTableBadgeCoords(targetSlot) : { x: 720, y: 360 };
      const orderPopup = createBadgeFloatingPopup(
        badgePt.x,
        badgePt.y,
        'star',
        `+${orderPoints}`,
        'green'
      );

      commitFloorState({
        ...prev,
        slots: nextSlots,
        floatingPopups: [...prev.floatingPopups, orderPopup],
        chef: {
          ...prev.chef,
          orderQueue: [...prev.chef.orderQueue, ticket],
        },
        actionChain: {
          type: 'ORDER',
          count: nextChainCount,
          visibleSec: nextChainCount >= 2 ? 1.85 : 0,
        },
      });

      setSelectedSlotIndex(null);
    },
    [
      combo,
      cookDurationSec,
      captureWordsFromQuestion,
      floorStateRef,
      commitFloorState,
      setSelectedSlotIndex,
      setScore,
      setCombo,
      setMaxCombo,
      onRemoveWrongQuestion,
      onTriggerComboBurst,
    ]
  );

  const finalizePhoneOrder = useCallback(
    (question: TicketQuestion, call: ActivePhoneCall) => {
      soundFX.playOrderBell(combo);

      const prev = floorStateRef.current;
      const nextChainCount =
        prev.actionChain.type === 'ORDER' ? prev.actionChain.count + 1 : 1;
      const weightBonus = call.weightTier === 5 ? 1.65 : 1.0;
      const orderPoints = Math.floor(
        (120 * combo * weightBonus + (nextChainCount >= 2 ? 25 * nextChainCount : 0)) / 6
      );
      const dishPoints = Math.floor((150 * weightBonus) / 6);
      const baseDishTips = call.weightTier === 5 ? 40 : 28;

      if (nextChainCount >= 2) {
        soundFX.playActionChain(nextChainCount);
      }

      const nextCombo = Math.min(4, combo + 1);
      setScore((s) => s + orderPoints);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (nextCombo >= 2) {
        onTriggerComboBurst?.(nextCombo);
      }
      captureWordsFromQuestion(question);

      const ticket: CookingTicket = {
        id: `tkt_phone_${call.id}_${Date.now().toString(36)}`,
        slotIndex: -1,
        tableNumber: 0,
        targetType: 'PACKAGING',
        phoneOrderId: call.id,
        partyId: call.id,
        partyNumber: 0,
        dishName: question.dishName,
        colorId: call.colorId,
        archetype: 'REGULAR',
        dishSeed: 7,
        remainingCookSec: cookDurationSec,
        totalCookSec: cookDurationSec,
        ready: false,
        pointsValue: dishPoints,
        tipsValue: baseDishTips,
      };

      const roomCoords = getFloorRoomLayoutCoords(roomSize);
      commitFloorState({
        ...prev,
        floatingPopups: [
          ...prev.floatingPopups,
          createBadgeFloatingPopup(
            roomCoords.phoneX,
            roomCoords.phoneY - 50,
            'star',
            `+${orderPoints}`,
            'green'
          ),
        ],
        activePhoneCall:
          prev.activePhoneCall && prev.activePhoneCall.id === call.id
            ? {
                ...prev.activePhoneCall,
                stage: 'COOKING',
                secondsUntilHeartLoss:
                  prev.activePhoneCall.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
              }
            : prev.activePhoneCall,
        chef: {
          ...prev.chef,
          orderQueue: [...prev.chef.orderQueue, ticket],
        },
        actionChain: {
          type: 'ORDER',
          count: nextChainCount,
          visibleSec: nextChainCount >= 2 ? 1.85 : 0,
        },
      });

      setIsPhoneMenuOpen(false);
    },
    [
      roomSize,
      combo,
      cookDurationSec,
      captureWordsFromQuestion,
      floorStateRef,
      commitFloorState,
      setIsPhoneMenuOpen,
      setScore,
      setCombo,
      setMaxCombo,
      onTriggerComboBurst,
    ]
  );

  const handleRevealWrongAnswer = useCallback(() => {
    if (!feedbackBanner || feedbackBanner.type !== 'ERROR' || feedbackBanner.revealed) return;
    if (!feedbackBanner.isFreeReveal) {
      if (scoreRef.current >= REVEAL_ANSWER_COST) {
        scoreRef.current = Math.max(0, scoreRef.current - REVEAL_ANSWER_COST);
        setScore(scoreRef.current);
      } else if (tipsBalance >= REVEAL_ANSWER_COST && onSpendTips) {
        onSpendTips(REVEAL_ANSWER_COST);
      } else {
        return;
      }
    }
    soundFX.playRevealAnswer();
    setShowCluelessConfirm(false);
    setFeedbackBanner((prev) => (prev ? { ...prev, revealed: true } : prev));
  }, [feedbackBanner, scoreRef, setScore, tipsBalance, onSpendTips]);

  const handleCluelessReveal = useCallback(() => {
    if (!activeTicketQuestion || feedbackBanner?.revealed) return;
    if (scoreRef.current >= REVEAL_ANSWER_COST) {
      scoreRef.current = Math.max(0, scoreRef.current - REVEAL_ANSWER_COST);
      setScore(scoreRef.current);
    } else if (tipsBalance >= REVEAL_ANSWER_COST && onSpendTips) {
      onSpendTips(REVEAL_ANSWER_COST);
    } else {
      return;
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

    setShowCluelessConfirm(false);
    setFeedbackBanner({
      type: 'ERROR',
      message: 'Revealed · Weak + Next Inspector',
      ruleExplanation,
      revealAnswerText,
      revealed: true,
      isFreeReveal: false,
    });
  }, [
    activeTicketQuestion,
    feedbackBanner?.revealed,
    scoreRef,
    setScore,
    tipsBalance,
    onSpendTips,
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
  ]);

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
        setTimeout(() => setPressedChoiceIdx(null), 150);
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
        setTimeout(() => {
          setIsPenaltyLocked(false);
          if (question.inputMode === 'CLOZE') {
            setTimeout(() => {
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

  const handleInsertAccent = useCallback(
    (char: string) => {
      if (activeTicketQuestion?.inputMode !== 'CLOZE') {
        setClozeInput((prev) => prev + char);
        clozeInputRef.current?.focus();
        return;
      }
      const inputEl = clozeInputRef.current;
      if (!inputEl) {
        setClozeInput((prev) => prev + char);
        return;
      }
      const start = inputEl.selectionStart ?? clozeInput.length;
      const end = inputEl.selectionEnd ?? clozeInput.length;
      const nextVal = clozeInput.slice(0, start) + char + clozeInput.slice(end);
      setClozeInput(nextVal);
      setTimeout(() => {
        inputEl.focus();
        inputEl.setSelectionRange(start + char.length, start + char.length);
      }, 10);
    },
    [activeTicketQuestion?.inputMode, clozeInput]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING') return;

      if (showServerIntro) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundFX.playUiClick();
          setShowServerIntro(false);
          if (shiftHasNewMaterial) {
            setIsPreShiftTutorial(true);
            setIsTutorialOpen(true);
          }
        }
        return;
      }

      if (isTutorialOpen) {
        if (e.key === 'Escape' || (e.key === 'Enter' && isPreShiftTutorial)) {
          e.preventDefault();
          setIsTutorialOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (isMenuOpen) {
          e.preventDefault();
          soundFX.playMenuClose();
          setSelectedSlotIndex(null);
          setIsPhoneMenuOpen(false);
          return;
        }
        if (shiftStatus === 'PLAYING' || shiftStatus === 'PAUSED') {
          e.preventDefault();
          setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
          return;
        }
      }

      if (shiftStatus !== 'PLAYING' || !activeTicketQuestion || isPenaltyLocked || !isMenuOpen) {
        return;
      }

      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const keyUpper = e.key.toUpperCase();
      const choiceIdx =
        ['A', 'B', 'C', 'D'].indexOf(keyUpper) !== -1
          ? ['A', 'B', 'C', 'D'].indexOf(keyUpper)
          : ['1', '2', '3', '4'].indexOf(e.key);

      if (
        activeTicketQuestion.inputMode === 'BINARY_TOGGLE' ||
        activeTicketQuestion.inputMode === 'FOUR_CHOICE'
      ) {
        if (
          choiceIdx !== -1 &&
          activeTicketQuestion.choices &&
          activeTicketQuestion.choices[choiceIdx]
        ) {
          e.preventDefault();
          handleAnswerSubmit(activeTicketQuestion.choices[choiceIdx], choiceIdx);
        }
      } else if (
        activeTicketQuestion.inputMode === 'MESSAGE_CLOZE' &&
        activeTicketQuestion.messageBlanks?.[activeBlankIdx]
      ) {
        const blankChoices = activeTicketQuestion.messageBlanks[activeBlankIdx].choices;
        if (choiceIdx !== -1 && blankChoices[choiceIdx]) {
          e.preventDefault();
          handleAnswerSubmit(blankChoices[choiceIdx], choiceIdx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    shiftHasNewMaterial,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    isMenuOpen,
    activeTicketQuestion,
    activeBlankIdx,
    isPenaltyLocked,
    handleAnswerSubmit,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
  ]);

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
