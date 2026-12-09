import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PlayerProgressState,
  QuizComboBurst,
  ShiftMistakeRecord,
  TicketQuestion,
  VocabItem,
  WordSrsRecord,
} from '../types/game';
import {
  addDiscoveredWords,
  consumeInspectorPriorityWrongId,
  recordInspectorPriorityWrongQuestion,
  recordWordSrsOutcome,
  recordWrongQuestion,
  removeWrongQuestion,
  spendTips,
} from '../utils/progressStorage';

/**
 * Manages live shift scoring, vocab captures, combo burst timers, and progress ref sync
 * cleanly outside `useCampaignShiftController.ts`.
 */
export function useCampaignMetrics(
  progress: PlayerProgressState,
  setProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>
) {
  const [capturedAlmanacItems, setCapturedAlmanacItems] = useState<VocabItem[]>([]);
  const [sessionNewWordsCount, setSessionNewWordsCount] = useState<number>(0);
  const [customersServed, setCustomersServed] = useState<number>(0);
  const [dailyTotalParties, setDailyTotalParties] = useState<number>(8);
  const [score, setScore] = useState<number>(0);
  const [shiftTipsEarned, setShiftTipsEarned] = useState<number>(0);
  const [combo, setCombo] = useState<number>(1);
  const [maxCombo, setMaxCombo] = useState<number>(1);
  const [correctAnswersCount, setCorrectAnswersCount] = useState<number>(0);
  const [wrongAnswersCount, setWrongAnswersCount] = useState<number>(0);
  const [shiftMistakes, setShiftMistakes] = useState<ShiftMistakeRecord[]>([]);
  const [quizComboBurst, setQuizComboBurst] = useState<QuizComboBurst | null>(null);

  const discoveredIdsRef = useRef<string[]>(progress.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progress.wrongQuestions);
  const inspectorPriorityWrongIdsRef = useRef<string[]>(progress.inspectorPriorityWrongIds || []);
  const wordSrsByIdRef = useRef<Record<string, WordSrsRecord> | undefined>(progress.wordSrsById);
  const captureTimeoutRef = useRef<number | null>(null);
  const comboBurstTimerRef = useRef<number | null>(null);
  const comboBurstSeqRef = useRef<number>(1);
  const scoreRef = useRef<number>(0);
  const tipsEarnedRef = useRef<number>(0);

  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { tipsEarnedRef.current = shiftTipsEarned; }, [shiftTipsEarned]);
  useEffect(() => { discoveredIdsRef.current = progress.discoveredWordIds; }, [progress.discoveredWordIds]);
  useEffect(() => { wrongQuestionsRef.current = progress.wrongQuestions; }, [progress.wrongQuestions]);
  useEffect(() => {
    inspectorPriorityWrongIdsRef.current = progress.inspectorPriorityWrongIds || [];
  }, [progress.inspectorPriorityWrongIds]);
  useEffect(() => {
    wordSrsByIdRef.current = progress.wordSrsById;
  }, [progress.wordSrsById]);
  useEffect(() => () => {
    if (comboBurstTimerRef.current) window.clearTimeout(comboBurstTimerRef.current);
  }, []);

  const handleConsumeInspectorPriorityWrongId = useCallback((questionId: string) => {
    inspectorPriorityWrongIdsRef.current = inspectorPriorityWrongIdsRef.current.filter(
      (id) => id !== questionId
    );
    setProgress((prevProg) => consumeInspectorPriorityWrongId(prevProg, questionId));
  }, [setProgress]);

  const handleAddScore = useCallback((delta: number) => {
    setScore((s) => {
      const next = Math.max(0, s + delta);
      scoreRef.current = next;
      return next;
    });
  }, []);
  const handleAddTips = useCallback((delta: number) => setShiftTipsEarned((t) => t + delta), []);
  const handleAddServed = useCallback((delta: number) => setCustomersServed((c) => c + delta), []);
  const handleSubtractDailyParties = useCallback(
    (delta: number) => setDailyTotalParties((d) => Math.max(0, d - delta)),
    []
  );

  const handleWordsCaptured = useCallback((newIds: string[], newlyFound: VocabItem[]) => {
    setProgress((prev) => addDiscoveredWords(prev, newIds));
    setSessionNewWordsCount((prev) => prev + newlyFound.length);
    setCapturedAlmanacItems(newlyFound);
    if (captureTimeoutRef.current) window.clearTimeout(captureTimeoutRef.current);
    captureTimeoutRef.current = window.setTimeout(() => setCapturedAlmanacItems([]), 2200);
  }, [setProgress]);

  const handleRecordWrong = useCallback(
    (q: TicketQuestion) => setProgress((p) => recordWrongQuestion(p, q)),
    [setProgress]
  );
  const handleRecordInspectorPriorityWrong = useCallback(
    (q: TicketQuestion) => setProgress((p) => recordInspectorPriorityWrongQuestion(p, q)),
    [setProgress]
  );
  const handleSpendTips = useCallback((amt: number) => setProgress((p) => spendTips(p, amt)), [setProgress]);
  const handleRemoveWrong = useCallback(
    (id: string) => setProgress((p) => removeWrongQuestion(p, id)),
    [setProgress]
  );
  const handleRecordWordSrs = useCallback(
    (wordIds: string[], currentShift: number, wasCorrectWithoutReveal: boolean) => {
      setProgress((prev) =>
        recordWordSrsOutcome(prev, wordIds, currentShift, wasCorrectWithoutReveal)
      );
    },
    [setProgress]
  );
  const handleRecordShiftMistake = useCallback(
    (mistake: ShiftMistakeRecord) => setShiftMistakes((prev) => [...prev, mistake]),
    []
  );
  const handleTriggerComboBurst = useCallback((comboCount: number) => {
    comboBurstSeqRef.current += 1;
    const burstId = comboBurstSeqRef.current;
    setQuizComboBurst({ id: burstId, count: comboCount, active: true });
    if (comboBurstTimerRef.current) window.clearTimeout(comboBurstTimerRef.current);
    comboBurstTimerRef.current = window.setTimeout(() => {
      setQuizComboBurst((prev) => (prev && prev.id === burstId ? null : prev));
    }, 1850);
  }, []);

  return {
    capturedAlmanacItems,
    setCapturedAlmanacItems,
    sessionNewWordsCount,
    setSessionNewWordsCount,
    customersServed,
    setCustomersServed,
    dailyTotalParties,
    setDailyTotalParties,
    score,
    setScore,
    shiftTipsEarned,
    setShiftTipsEarned,
    combo,
    setCombo,
    maxCombo,
    setMaxCombo,
    correctAnswersCount,
    setCorrectAnswersCount,
    wrongAnswersCount,
    setWrongAnswersCount,
    shiftMistakes,
    setShiftMistakes,
    quizComboBurst,
    setQuizComboBurst,
    discoveredIdsRef,
    wrongQuestionsRef,
    inspectorPriorityWrongIdsRef,
    wordSrsByIdRef,
    scoreRef,
    tipsEarnedRef,
    handleConsumeInspectorPriorityWrongId,
    handleAddScore,
    handleAddTips,
    handleAddServed,
    handleSubtractDailyParties,
    handleWordsCaptured,
    handleRecordWrong,
    handleRecordInspectorPriorityWrong,
    handleSpendTips,
    handleRemoveWrong,
    handleRecordWordSrs,
    handleRecordShiftMistake,
    handleTriggerComboBurst,
  };
}
