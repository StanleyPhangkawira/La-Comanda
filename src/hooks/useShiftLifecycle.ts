import React, { useCallback } from 'react';
import { getActiveCourseId } from '../courses/activeCourse';
import {
  getCourseCampaignLevels,
  hasPendingCourseSwitch,
  isCourseLoaded,
  waitForActiveCourseReady,
} from '../courses/courseRegistry';
import { createBadgeFloatingPopup } from '../engine/floatingPopups';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import { PartyFactoryContext, buildShiftSetup } from '../engine/shiftInitialization';
import {
  createInitialShiftObjectiveState,
  getShiftObjectiveForLevel,
} from '../engine/shiftObjectives';
import { ShiftSessionTracker } from '../engine/shiftSession';
import { buildEffectiveLevelConfig } from '../engine/shiftTicketHelpers';
import {
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  QuizComboBurst,
  ShiftMistakeRecord,
  ShiftObjectiveState,
  StarDifficulty,
  VocabItem,
} from '../types/game';
import {
  consumeOpeningCapital,
  getUpgradeEffects,
  loadProgressState,
} from '../utils/progressStorage';
import { OstTrackInfo, soundFX } from '../utils/sound';
import { preloadTableBubbleArt } from '../utils/customGameAssets';
import { useShiftOutcomeMonitor } from './useShiftOutcomeMonitor';
import { useShiftPlaytestActions } from './useShiftPlaytestActions';

interface UseShiftLifecycleParams {
  screen: GameScreen;
  setScreen: React.Dispatch<React.SetStateAction<GameScreen>>;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  setShiftStatus: React.Dispatch<
    React.SetStateAction<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>
  >;
  currentLevel: LevelConfig;
  effectiveLevelConfig: LevelConfig;
  customSession: CustomPracticeSession | null;
  selectedDifficulty: StarDifficulty;
  setSelectedDifficulty: React.Dispatch<React.SetStateAction<StarDifficulty>>;
  activeHeartIntervalSec: number;
  setActiveHeartIntervalSec: React.Dispatch<React.SetStateAction<number>>;
  progress: PlayerProgressState;
  setProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  playtestMode: boolean;
  expertScore: number;
  floorState: FloorSimState;
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  selectedSlotIndex: number | null;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  isPhoneMenuOpen: boolean;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  resetFloorSelectionForNewShift: () => void;
  resetTicketInputState: () => void;
  partyFactoryCtx: PartyFactoryContext;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: CustomPracticeSession | null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
  partyCounterRef: React.MutableRefObject<number>;
  prevAngryCountRef: React.MutableRefObject<number>;
  victoryRecordedRef: React.MutableRefObject<boolean>;
  rngRef: React.MutableRefObject<() => number>;
  shiftTrackerRef: React.MutableRefObject<ShiftSessionTracker | null>;
  scoreRef: React.MutableRefObject<number>;
  tipsEarnedRef: React.MutableRefObject<number>;
  setCapturedAlmanacItems: React.Dispatch<React.SetStateAction<VocabItem[]>>;
  setSessionNewWordsCount: React.Dispatch<React.SetStateAction<number>>;
  setCustomersServed: React.Dispatch<React.SetStateAction<number>>;
  setDailyTotalParties: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setShiftTipsEarned: React.Dispatch<React.SetStateAction<number>>;
  setCombo: React.Dispatch<React.SetStateAction<number>>;
  setMaxCombo: React.Dispatch<React.SetStateAction<number>>;
  setCorrectAnswersCount: React.Dispatch<React.SetStateAction<number>>;
  setWrongAnswersCount: React.Dispatch<React.SetStateAction<number>>;
  setShowServerIntro: React.Dispatch<React.SetStateAction<boolean>>;
  setIsPreShiftTutorial: React.Dispatch<React.SetStateAction<boolean>>;
  setIsTutorialOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setHasViewedShiftGuide: React.Dispatch<React.SetStateAction<boolean>>;
  setShiftMistakes: React.Dispatch<React.SetStateAction<ShiftMistakeRecord[]>>;
  setQuizComboBurst: React.Dispatch<React.SetStateAction<QuizComboBurst | null>>;
  setCurrentOst: React.Dispatch<React.SetStateAction<OstTrackInfo | null>>;
  wrongAnswersCount: number;
  shiftObjective: ShiftObjectiveState | null;
  setShiftObjective: React.Dispatch<React.SetStateAction<ShiftObjectiveState | null>>;
  setGameOverReason: React.Dispatch<React.SetStateAction<'ANGRY_GUESTS' | 'OBJECTIVE_FAILED'>>;
  setCalmBellUsedThisShift: React.Dispatch<React.SetStateAction<boolean>>;
  isPracticeMode: boolean;
  setIsPracticeMode: React.Dispatch<React.SetStateAction<boolean>>;
  runBlackTransition: (
    label: string,
    onMidpoint: () => void,
    showLoader?: boolean,
    waitForSceneReady?: boolean
  ) => void;
}

export function useShiftLifecycle(params: UseShiftLifecycleParams) {
  const {
    screen,
    setScreen,
    shiftStatus,
    setShiftStatus,
    currentLevel,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    setSelectedDifficulty,
    activeHeartIntervalSec,
    setActiveHeartIntervalSec,
    progress,
    setProgress,
    playtestMode,
    expertScore,
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    resetFloorSelectionForNewShift,
    resetTicketInputState,
    partyFactoryCtx,
    createWaitingParty,
    partyCounterRef,
    prevAngryCountRef,
    victoryRecordedRef,
    rngRef,
    shiftTrackerRef,
    scoreRef,
    tipsEarnedRef,
    setCapturedAlmanacItems,
    setSessionNewWordsCount,
    setCustomersServed,
    setDailyTotalParties,
    setScore,
    setShiftTipsEarned,
    setCombo,
    setMaxCombo,
    setCorrectAnswersCount,
    setWrongAnswersCount,
    setShowServerIntro,
    setIsPreShiftTutorial,
    setIsTutorialOpen,
    setHasViewedShiftGuide,
    setShiftMistakes,
    setQuizComboBurst,
    setCurrentOst,
    wrongAnswersCount,
    shiftObjective,
    setShiftObjective,
    setGameOverReason,
    setCalmBellUsedThisShift,
    isPracticeMode,
    setIsPracticeMode,
    runBlackTransition,
  } = params;

  const startNewShift = useCallback(
    (
      levelToRun: LevelConfig = currentLevel,
      sessionToRun: CustomPracticeSession | null = customSession,
      difficulty: StarDifficulty = selectedDifficulty,
      options?: {
        showEntryIntro?: boolean;
        withTransition?: boolean;
        transitionLabel?: string;
      }
    ) => {
      const showEntryIntro = options?.showEntryIntro ?? true;
      const withTransition = options?.withTransition ?? showEntryIntro;
      const courseAtCall = getActiveCourseId();

      const executeStartWithResolvedCourse = (
        resolvedLevel: LevelConfig,
        resolvedProgress: PlayerProgressState
      ) => {
        const effects = getUpgradeEffects(resolvedProgress.activeUpgrades);
        const effConfig = buildEffectiveLevelConfig(resolvedLevel, sessionToRun);

        partyCounterRef.current = 1;
        prevAngryCountRef.current = 0;
        victoryRecordedRef.current = false;

        const setup = buildShiftSetup({
          levelToRun: resolvedLevel,
          effConfig,
          sessionToRun,
          difficulty,
          effects,
          partyFactoryCtx,
          onAssignTracker: (tracker) => {
            shiftTrackerRef.current = tracker;
          },
        });

        const objDef = playtestMode
          ? null
          : getShiftObjectiveForLevel(effConfig, difficulty, sessionToRun);
        const useOpeningCapital =
          !playtestMode &&
          resolvedProgress.activeOpeningCapital &&
          (resolvedProgress.boosters.opening_capital || 0) > 0;
        const startingCash = useOpeningCapital ? 250 : 0;

        if (useOpeningCapital) {
          setProgress((prev) => consumeOpeningCapital(prev));
        }

        const initialFloor = useOpeningCapital
          ? {
              ...setup.initialFloorState,
              shiftCash: startingCash,
              floatingPopups: [
                ...setup.initialFloorState.floatingPopups,
                createBadgeFloatingPopup(
                  setup.initialFloorState.server.x,
                  setup.initialFloorState.server.y - 46,
                  'none',
                  '+$250',
                  'gold'
                ),
              ],
            }
          : setup.initialFloorState;

        rngRef.current = setup.rng;
        setSelectedDifficulty(difficulty);
        setActiveHeartIntervalSec(setup.heartInterval);
        commitFloorState(initialFloor);

        resetFloorSelectionForNewShift();
        setCapturedAlmanacItems([]);
        setSessionNewWordsCount(0);
        setCustomersServed(0);
        setDailyTotalParties(setup.totalDailyParties);
        setScore(startingCash);
        setShiftTipsEarned(0);
        scoreRef.current = startingCash;
        tipsEarnedRef.current = 0;
        setCombo(1);
        setMaxCombo(1);
        setCorrectAnswersCount(0);
        setWrongAnswersCount(0);
        setShiftMistakes([]);
        setHasViewedShiftGuide(false);
        setQuizComboBurst(null);
        setShiftObjective(createInitialShiftObjectiveState(objDef));
        setGameOverReason('ANGRY_GUESTS');
        setCalmBellUsedThisShift(false);
        setIsPracticeMode(false);
        resetTicketInputState();
        setShiftStatus('PLAYING');
        setScreen('PLAYING');

        const pickedOst = soundFX.playShiftOstForLevel(
          objDef ? { ...effConfig, type: 'Review' } : effConfig
        );
        setCurrentOst(pickedOst);

        if (showEntryIntro && !playtestMode) {
          soundFX.playRestaurantOpenBell();
          setShowServerIntro(true);
          setIsPreShiftTutorial(false);
          setIsTutorialOpen(false);
        } else if (playtestMode) {
          soundFX.playRestaurantOpenBell();
          setShowServerIntro(false);
          setIsPreShiftTutorial(false);
          setIsTutorialOpen(false);
          commitFloorState({ ...setup.initialFloorState, startingPeriodSec: 0.001 });
        } else {
          setShowServerIntro(false);
          setIsPreShiftTutorial(true);
          setIsTutorialOpen(setup.hasNewConcept);
        }
      };

      const launchPreparedShift = (
        resolvedLevel: LevelConfig,
        resolvedProgress: PlayerProgressState
      ) => {
        preloadTableBubbleArt();
        const runStart = () => executeStartWithResolvedCourse(resolvedLevel, resolvedProgress);
        if (withTransition) {
          const label =
            options?.transitionLabel ||
            (sessionToRun
              ? sessionToRun.kind === 'TOPIC'
                ? `Opening Topic ${sessionToRun.topic.topicNumber}...`
                : sessionToRun.kind === 'RECIPE'
                ? `Opening Recipe #${sessionToRun.step.stepNumber}...`
                : 'Starting Almanac Drill...'
              : `Opening Shift ${resolvedLevel.levelNumber}...`);
          runBlackTransition(label, runStart, true, true);
        } else {
          runStart();
        }
      };

      if (hasPendingCourseSwitch() || !isCourseLoaded(courseAtCall)) {
        void waitForActiveCourseReady().then((readyCourse) => {
          const nextLevels = getCourseCampaignLevels(readyCourse);
          const resolvedProgress =
            readyCourse !== courseAtCall ? loadProgressState(readyCourse) : progress;
          const resolvedLevel =
            readyCourse !== courseAtCall
              ? nextLevels.find((l) => l.levelNumber === resolvedProgress.lastShiftNumber) ||
                nextLevels[0] ||
                levelToRun
              : nextLevels.find((l) => l.levelNumber === levelToRun.levelNumber) || levelToRun;
          launchPreparedShift(resolvedLevel, resolvedProgress);
        });
        return;
      }

      launchPreparedShift(levelToRun, progress);
    },
    [
      currentLevel,
      customSession,
      selectedDifficulty,
      progress.activeUpgrades,
      progress.activeOpeningCapital,
      progress.boosters.opening_capital,
      setProgress,
      partyFactoryCtx,
      commitFloorState,
      resetFloorSelectionForNewShift,
      resetTicketInputState,
      runBlackTransition,
      playtestMode,
      setCurrentOst,
      setSelectedDifficulty,
      setActiveHeartIntervalSec,
      setCapturedAlmanacItems,
      setSessionNewWordsCount,
      setCustomersServed,
      setDailyTotalParties,
      setScore,
      setShiftTipsEarned,
      setCombo,
      setMaxCombo,
      setCorrectAnswersCount,
      setWrongAnswersCount,
      setShiftStatus,
      setScreen,
      setShowServerIntro,
      setIsPreShiftTutorial,
      setIsTutorialOpen,
      setHasViewedShiftGuide,
      setShiftMistakes,
      setQuizComboBurst,
      setShiftObjective,
      setGameOverReason,
      setCalmBellUsedThisShift,
      setIsPracticeMode,
      partyCounterRef,
      prevAngryCountRef,
      victoryRecordedRef,
      rngRef,
      shiftTrackerRef,
      scoreRef,
      tipsEarnedRef,
    ]
  );

  useShiftOutcomeMonitor({
    screen,
    shiftStatus,
    setShiftStatus,
    floorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    customSession,
    currentLevel,
    selectedDifficulty,
    expertScore,
    wrongAnswersCount,
    isPracticeMode,
    shiftObjective,
    setShiftObjective,
    setGameOverReason,
    prevAngryCountRef,
    victoryRecordedRef,
    scoreRef,
    tipsEarnedRef,
    setCombo,
    setProgress,
  });

  const playtestActions = useShiftPlaytestActions({
    floorStateRef,
    commitFloorState,
    createWaitingParty,
    effectiveLevelConfig,
    customSession,
    activeHeartIntervalSec,
    rngRef,
    expertScore,
    setDailyTotalParties,
    setScore,
    setShiftTipsEarned,
  });

  return {
    startNewShift,
    ...playtestActions,
  };
}
