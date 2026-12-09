import React, { useCallback, useEffect } from 'react';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import { PartyFactoryContext, buildShiftSetup } from '../engine/shiftInitialization';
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
  StarDifficulty,
  VocabItem,
} from '../types/game';
import {
  addBonusTips,
  getUpgradeEffects,
  recordShiftClear,
} from '../utils/progressStorage';
import { OstTrackInfo, soundFX } from '../utils/sound';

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
  runBlackTransition: (label: string, onMidpoint: () => void, showLoader?: boolean) => void;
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

      const executeStart = () => {
        const effects = getUpgradeEffects(progress.activeUpgrades);
        const effConfig = buildEffectiveLevelConfig(levelToRun, sessionToRun);

        partyCounterRef.current = 1;
        prevAngryCountRef.current = 0;
        victoryRecordedRef.current = false;

        const setup = buildShiftSetup({
          levelToRun,
          effConfig,
          sessionToRun,
          difficulty,
          effects,
          partyFactoryCtx,
          onAssignTracker: (tracker) => {
            shiftTrackerRef.current = tracker;
          },
        });

        rngRef.current = setup.rng;
        setSelectedDifficulty(difficulty);
        setActiveHeartIntervalSec(setup.heartInterval);
        commitFloorState(setup.initialFloorState);

        resetFloorSelectionForNewShift();
        setCapturedAlmanacItems([]);
        setSessionNewWordsCount(0);
        setCustomersServed(0);
        setDailyTotalParties(setup.totalDailyParties);
        setScore(0);
        setShiftTipsEarned(0);
        scoreRef.current = 0;
        tipsEarnedRef.current = 0;
        setCombo(1);
        setMaxCombo(1);
        setCorrectAnswersCount(0);
        setWrongAnswersCount(0);
        setShiftMistakes([]);
        setHasViewedShiftGuide(false);
        setQuizComboBurst(null);
        resetTicketInputState();
        setShiftStatus('PLAYING');
        setScreen('PLAYING');

        const pickedOst = soundFX.playShiftOstForLevel(effConfig);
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

      if (withTransition) {
        const label =
          options?.transitionLabel ||
          (sessionToRun
            ? sessionToRun.kind === 'TOPIC'
              ? `Opening Topic ${sessionToRun.topic.topicNumber}...`
              : sessionToRun.kind === 'RECIPE'
              ? `Opening Recipe #${sessionToRun.step.stepNumber}...`
              : 'Starting Almanac Drill...'
            : `Opening Shift ${levelToRun.levelNumber}...`);
        runBlackTransition(label, executeStart, true);
      } else {
        executeStart();
      }
    },
    [
      currentLevel,
      customSession,
      selectedDifficulty,
      progress.activeUpgrades,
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
      partyCounterRef,
      prevAngryCountRef,
      victoryRecordedRef,
      rngRef,
      shiftTrackerRef,
      scoreRef,
      tipsEarnedRef,
    ]
  );

  // Monitor angry departures, game over (3 angry sets), victory, and stale Menu Book
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING') return;

    if (floorState.angryDepartures > prevAngryCountRef.current) {
      prevAngryCountRef.current = floorState.angryDepartures;
      soundFX.playCustomerPoof();
      soundFX.playBacklogStrike();
      setCombo(1);
    }

    if (floorState.angryDepartures >= 3) {
      soundFX.playShiftDefeat();
      setSelectedSlotIndex(null);
      setIsPhoneMenuOpen(false);
      setShiftStatus('GAME_OVER');
      return;
    }

    if (selectedSlotIndex !== null) {
      const slot = floorState.slots[selectedSlotIndex];
      const stillValid =
        slot?.state === 'OCCUPIED' &&
        slot.party?.phase === 'READY_TO_ORDER' &&
        slot.party.orderStatus === 'WAITING_ORDER';
      if (!stillValid) setSelectedSlotIndex(null);
    }

    if (isPhoneMenuOpen && floorState.activePhoneCall?.stage !== 'ANSWERED') {
      setIsPhoneMenuOpen(false);
    }

    const anyOccupied = floorState.slots.some((s) => s.state === 'OCCUPIED');
    const anyDirty = floorState.slots.some((s) => s.state === 'DIRTY');
    const allPassSlotsEmpty = floorState.passSlots.every((t) => t === null);
    const chefClear =
      !floorState.chef.activeOrder &&
      !floorState.chef.carryingOrder &&
      floorState.chef.orderQueue.length === 0;
    const phoneClear =
      floorState.pendingPhoneCalls === 0 &&
      !floorState.activePhoneCall &&
      !floorState.packagingSlot;

    if (
      !floorState.electricityOutage &&
      floorState.pendingParties.length === 0 &&
      floorState.waitingQueue.length === 0 &&
      !anyOccupied &&
      !anyDirty &&
      allPassSlotsEmpty &&
      chefClear &&
      phoneClear &&
      floorState.server.heldTrays.length === 0 &&
      floorState.angryDepartures < 3 &&
      !victoryRecordedRef.current
    ) {
      victoryRecordedRef.current = true;
      soundFX.playShiftVictory();
      setSelectedSlotIndex(null);
      setIsPhoneMenuOpen(false);
      setShiftStatus('VICTORY');

      const finalScore = scoreRef.current;
      const finalTips = tipsEarnedRef.current;
      const achievedExpert = finalScore >= expertScore;

      if (!customSession) {
        setProgress((prev) =>
          recordShiftClear(
            prev,
            currentLevel.levelNumber,
            selectedDifficulty,
            [],
            finalScore,
            finalTips,
            achievedExpert
          )
        );
      } else if (finalTips > 0) {
        setProgress((prev) => addBonusTips(prev, finalTips));
      }
    }
  }, [
    screen,
    shiftStatus,
    floorState,
    selectedSlotIndex,
    isPhoneMenuOpen,
    customSession,
    currentLevel.levelNumber,
    selectedDifficulty,
    expertScore,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    setCombo,
    setShiftStatus,
    setProgress,
    prevAngryCountRef,
    victoryRecordedRef,
    scoreRef,
    tipsEarnedRef,
  ]);

  // Auto-pause active shifts when switching browser tabs or mobile apps
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING') return;

    const pauseIfActive = () => {
      setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev));
    };

    const handleVisibilityChange = () => {
      if (document.hidden) pauseIfActive();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', pauseIfActive);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', pauseIfActive);
    };
  }, [screen, shiftStatus, setShiftStatus]);

  // Global Esc / P pause shortcut during active shifts
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    if (shiftStatus !== 'PLAYING' && shiftStatus !== 'PAUSED') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      const isEsc = e.key === 'Escape';
      const isP = e.key === 'p' || e.key === 'P';
      if (!isEsc && !isP) return;

      // Let an open Order Ticket handle Escape first before toggling pause
      if (shiftStatus === 'PLAYING' && (selectedSlotIndex !== null || isPhoneMenuOpen)) {
        return;
      }

      e.preventDefault();
      soundFX.playUiClick();
      setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, shiftStatus, selectedSlotIndex, isPhoneMenuOpen, setShiftStatus]);

  const handlePlaytestSpawnGuest = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.waitingQueue.length >= 6) return;
    soundFX.playGuestArrive();
    if (prev.pendingParties.length > 0) {
      const [first, ...rest] = prev.pendingParties;
      const spawned = createWaitingParty(
        first,
        effectiveLevelConfig,
        customSession,
        activeHeartIntervalSec,
        rngRef.current
      );
      commitFloorState({
        ...prev,
        pendingParties: rest,
        waitingQueue: [...prev.waitingQueue, spawned],
      });
    } else {
      const extra = createWaitingParty(
        { size: 2, weightTier: 3 },
        effectiveLevelConfig,
        customSession,
        activeHeartIntervalSec,
        rngRef.current
      );
      setDailyTotalParties((d) => d + 1);
      commitFloorState({
        ...prev,
        waitingQueue: [...prev.waitingQueue, extra],
      });
    }
  }, [
    floorStateRef,
    createWaitingParty,
    effectiveLevelConfig,
    customSession,
    activeHeartIntervalSec,
    rngRef,
    commitFloorState,
    setDailyTotalParties,
  ]);

  const handlePlaytestFastCook = useCallback(() => {
    const prev = floorStateRef.current;
    const nextChef = {
      ...prev.chef,
      activeOrder: prev.chef.activeOrder
        ? { ...prev.chef.activeOrder, remainingCookSec: 0.01 }
        : null,
      orderQueue: prev.chef.orderQueue.map((t) => ({ ...t, remainingCookSec: 0.01 })),
    };
    soundFX.playKitchenReady();
    commitFloorState({ ...prev, chef: nextChef });
  }, [floorStateRef, commitFloorState]);

  const handlePlaytestBusAll = useCallback(() => {
    const prev = floorStateRef.current;
    const nextSlots = prev.slots.map((s) =>
      s.state === 'DIRTY' ? { ...s, state: 'EMPTY' as const } : s
    );
    soundFX.playTableWipe();
    commitFloorState({ ...prev, slots: nextSlots });
  }, [floorStateRef, commitFloorState]);

  const handlePlaytestToggleOutage = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.electricityOutage) {
      soundFX.playPowerRestore();
      commitFloorState({ ...prev, electricityOutage: false });
    } else {
      soundFX.playPowerOutage();
      commitFloorState({ ...prev, electricityOutage: true, electricityTriggered: true });
    }
  }, [floorStateRef, commitFloorState]);

  const handlePlaytestWinShift = useCallback(() => {
    soundFX.playChaChing();
    setScore((s) => s + Math.max(200, expertScore));
    setShiftTipsEarned((t) => t + 100);
    commitFloorState({
      ...floorStateRef.current,
      electricityOutage: false,
      pendingParties: [],
      waitingQueue: [],
      pendingPhoneCalls: 0,
      activePhoneCall: null,
      packagingSlot: null,
      passSlots: [null, null, null, null],
      slots: floorStateRef.current.slots.map((s) => ({
        ...s,
        state: 'EMPTY',
        party: null,
      })),
      chef: {
        ...floorStateRef.current.chef,
        activeOrder: null,
        carryingOrder: null,
        orderQueue: [],
        state: 'IDLE',
      },
      server: {
        ...floorStateRef.current.server,
        heldTrays: [],
      },
    });
  }, [floorStateRef, expertScore, setScore, setShiftTipsEarned, commitFloorState]);

  return {
    startNewShift,
    handlePlaytestSpawnGuest,
    handlePlaytestFastCook,
    handlePlaytestBusAll,
    handlePlaytestToggleOutage,
    handlePlaytestWinShift,
  };
}
