/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  CAMPAIGN_LEVELS,
  CURRICULUM_STEPS,
  getDifficultyProfile,
} from './data/curriculum';
import { CURRICULUM_TOPICS } from './data/topics';
import {
  VOCAB_BY_ID,
  getVocabItemsForShift,
  extractVocabItemsFromText,
  expandSuppressedVocabIds,
} from './data/vocabCatalog';
import { ShiftSessionTracker } from './engine/shiftSession';
import {
  computeLevelFloorDiff,
  createSeededRng,
} from './engine/tableProgression';
import {
  PendingPartySpec,
  PODIUM_RECHARGE_SEC,
} from './engine/floorSimHelpers';
import { buildEffectiveLevelConfig } from './engine/shiftTicketHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildShiftSetup,
  buildWaitingPartyEntity,
} from './engine/shiftInitialization';
import { getGrammarShiftFeaturedVerbs } from './engine/verbShiftCards';
import { buildLevelIntroBrief } from './engine/levelIntroBriefs';
import { useShiftFloorController } from './hooks/useShiftFloorController';
import { useOrderTicketController } from './hooks/useOrderTicketController';
import {
  loadProgressState,
  resetProgressState,
  isWorldUnlocked,
  recordShiftClear,
  addBonusTips,
  addDiscoveredWords,
  getUpgradeEffects,
  purchaseUpgrade,
  setUpgradeActiveLevel,
  recordWrongQuestion,
  removeWrongQuestion,
} from './utils/progressStorage';
import {
  ActivePhoneCall,
  BistroUpgradeId,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  PracticeFilterMode,
  StarDifficulty,
  StepDefinition,
  StudyHubTab,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
} from './types/game';
import { MainMenuView } from './components/MainMenuView';
import { ServiceMapView } from './components/ServiceMapView';
import { StudyShopHubView } from './components/StudyShopHubView';
import { WorldViewerView } from './components/WorldViewerView';
import { Diorama2DViewerView } from './components/Diorama2DViewerView';
import {
  ScreenTransitionOverlay,
  ScreenTransitionPhase,
} from './components/ScreenTransitionOverlay';
import { ServerBriefingBubble } from './components/ServerBriefingBubble';
import { IsometricCafeFloor } from './components/IsometricCafeFloor';
import { DioramaCafeFloor } from './components/DioramaCafeFloor';
import { TutorialRecipeModal } from './components/TutorialRecipeModal';
import { AlmanacCaptureOverlay } from './components/AlmanacCaptureOverlay';
import { ElectricityWiringModal } from './components/ElectricityWiringModal';
import { PowerOutageOverlay } from './components/PowerOutageOverlay';
import { ShiftHudConsole } from './components/ShiftHudConsole';
import { OrderTicketDrawer } from './components/OrderTicketDrawer';
import { ShiftOverlays } from './components/ShiftOverlays';
import { useIsMobileViewport, useTransientScrollListener } from './utils/mobileViewport';
import { soundFX, OstTrackInfo } from './utils/sound';

export default function App() {
  useTransientScrollListener();
  const isMobileViewport = useIsMobileViewport();
  const isMobileViewportRef = useRef<boolean>(isMobileViewport);
  useEffect(() => {
    isMobileViewportRef.current = isMobileViewport;
  }, [isMobileViewport]);

  const [progress, setProgress] = useState<PlayerProgressState>(() => loadProgressState());

  const [screen, setScreen] = useState<GameScreen>('MAIN_MENU');
  const [studyHubTab, setStudyHubTab] = useState<StudyHubTab>('SHOP');
  const [transitionPhase, setTransitionPhase] = useState<ScreenTransitionPhase>('IDLE');
  const [transitionLabel, setTransitionLabel] = useState<string>('Heading to the bistro...');
  const [transitionShowLoader, setTransitionShowLoader] = useState<boolean>(false);
  const [unlockAllLevels, setUnlockAllLevels] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('la_comanda_debug_unlock_all') === '1';
    } catch {
      return false;
    }
  });
  const [playtestMode, setPlaytestMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('la_comanda_playtest_mode') === '1';
    } catch {
      return false;
    }
  });
  const [playtestInfPatience, setPlaytestInfPatience] = useState<boolean>(true);
  const [playtestAutoFill, setPlaytestAutoFill] = useState<boolean>(true);
  const [playtestSpeed, setPlaytestSpeed] = useState<1 | 2>(1);
  const [playtestBarOpen, setPlaytestBarOpen] = useState<boolean>(true);
  const [visualStyle, setVisualStyle] = useState<'CLASSIC' | 'DIORAMA'>(() => {
    try {
      return window.localStorage.getItem('la_comanda_visual_style') === 'DIORAMA'
        ? 'DIORAMA'
        : 'CLASSIC';
    } catch {
      return 'CLASSIC';
    }
  });
  const handleToggleVisualStyle = useCallback(() => {
    soundFX.playUiClick();
    setVisualStyle((prev) => {
      const next = prev === 'DIORAMA' ? 'CLASSIC' : 'DIORAMA';
      try {
        window.localStorage.setItem('la_comanda_visual_style', next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);
  const transitionTimersRef = useRef<number[]>([]);
  const [currentLevel, setCurrentLevel] = useState<LevelConfig>(() => {
    const idx = Math.min(CAMPAIGN_LEVELS.length - 1, Math.max(0, progress.lastShiftNumber - 1));
    return CAMPAIGN_LEVELS[idx];
  });
  const [selectedDifficulty, setSelectedDifficulty] = useState<StarDifficulty>(
    progress.preferredDifficulty
  );
  const [activeHeartIntervalSec, setActiveHeartIntervalSec] = useState<number>(18);
  const [customSession, setCustomSession] = useState<CustomPracticeSession | null>(null);

  const [shiftStatus, setShiftStatus] = useState<'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'>(
    'PLAYING'
  );
  const [showServerIntro, setShowServerIntro] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isPreShiftTutorial, setIsPreShiftTutorial] = useState<boolean>(true);

  // Almanac & Metrics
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

  const [practiceFilter] = useState<PracticeFilterMode>('MIXED');
  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(() => soundFX.isMusicMuted);
  const [isSfxMuted, setIsSfxMuted] = useState<boolean>(() => soundFX.isSfxMuted);
  const [musicVolume, setMusicVolume] = useState<number>(() => soundFX.musicVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(() => soundFX.sfxVolume);
  const [currentOst, setCurrentOst] = useState<OstTrackInfo | null>(null);

  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(101));
  const prevAngryCountRef = useRef<number>(0);
  const discoveredIdsRef = useRef<string[]>(progress.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progress.wrongQuestions);
  const captureTimeoutRef = useRef<number | null>(null);
  const shiftTrackerRef = useRef<ShiftSessionTracker | null>(null);
  const victoryRecordedRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const tipsEarnedRef = useRef<number>(0);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    tipsEarnedRef.current = shiftTipsEarned;
  }, [shiftTipsEarned]);

  useEffect(() => {
    soundFX.preloadCoreSfx();
    return () => {
      for (const tid of transitionTimersRef.current) {
        window.clearTimeout(tid);
      }
      transitionTimersRef.current = [];
      soundFX.setCookingLoopActive(false);
      soundFX.setElectricOutageLoopActive(false);
    };
  }, []);

  const runBlackTransition = useCallback(
    (label: string, onMidpoint: () => void, showLoader = false) => {
      for (const tid of transitionTimersRef.current) {
        window.clearTimeout(tid);
      }
      transitionTimersRef.current = [];
      setTransitionLabel(label);
      setTransitionShowLoader(showLoader);
      setTransitionPhase('FADING_IN');

      const t1 = window.setTimeout(() => {
        setTransitionPhase('HOLDING');
        onMidpoint();
        const t2 = window.setTimeout(() => {
          setTransitionPhase('FADING_OUT');
          const t3 = window.setTimeout(() => {
            setTransitionPhase('IDLE');
          }, 210);
          transitionTimersRef.current.push(t3);
        }, showLoader ? 150 : 75);
        transitionTimersRef.current.push(t2);
      }, 210);
      transitionTimersRef.current.push(t1);
    },
    []
  );

  const navigateWithTransition = useCallback(
    (
      targetScreen: GameScreen,
      options?: { studyTab?: StudyHubTab; label?: string; showLoader?: boolean }
    ) => {
      const defaultLabel =
        targetScreen === 'SERVICE_MAP'
          ? 'Opening Service Map...'
          : targetScreen === 'STUDY_HUB'
          ? options?.studyTab === 'SHOP'
            ? 'Opening Bistro Shop...'
            : 'Opening Study Hub...'
          : 'Returning to Main Menu...';
      // Loading screen (walking server + text) is shown only when entering or exiting levels;
      // menu-to-menu switches use a clean black fade.
      const shouldShowLoader = options?.showLoader ?? screen === 'PLAYING';
      soundFX.playUiClick();
      runBlackTransition(
        options?.label || defaultLabel,
        () => {
          if (options?.studyTab) {
            setStudyHubTab(options.studyTab);
          }
          setShowServerIntro(false);
          setIsTutorialOpen(false);
          setScreen(targetScreen);
        },
        shouldShowLoader
      );
    },
    [runBlackTransition, screen]
  );

  useEffect(() => {
    if (screen !== 'PLAYING') {
      const track = soundFX.playMenuOst();
      setCurrentOst(track);
    }
  }, [screen]);

  useEffect(() => {
    if (screen === 'PLAYING' && shiftStatus !== 'VICTORY' && shiftStatus !== 'GAME_OVER') {
      soundFX.setMusicPaused(shiftStatus !== 'PLAYING');
    }
  }, [screen, shiftStatus]);

  useEffect(() => {
    discoveredIdsRef.current = progress.discoveredWordIds;
  }, [progress.discoveredWordIds]);
  useEffect(() => {
    wrongQuestionsRef.current = progress.wrongQuestions;
  }, [progress.wrongQuestions]);

  const upgradeEffects = useMemo(
    () => getUpgradeEffects(progress.activeUpgrades),
    [progress.activeUpgrades]
  );

  const effectiveLevelConfig: LevelConfig = useMemo(
    () => buildEffectiveLevelConfig(currentLevel, customSession),
    [currentLevel, customSession]
  );

  const shiftProfile = useMemo(() => {
    const base = getDifficultyProfile(effectiveLevelConfig, selectedDifficulty);
    if (!customSession) return base;
    const customOrders = effectiveLevelConfig.targetOrders;
    return {
      ...base,
      targetOrders: customOrders,
      targetWeight: customOrders * 3,
      estimatedMinGuests: customOrders,
      estimatedMaxGuests: customOrders,
      goalScore: Math.floor(Math.round(customOrders * 260) / 6),
      expertScore: Math.floor(Math.round(customOrders * 430) / 6),
    };
  }, [effectiveLevelConfig, selectedDifficulty, customSession]);

  const hasDrinkCooler =
    upgradeEffects.coolerUnlockedFromStart || (!customSession && currentLevel.levelNumber >= 11);
  const currentFloorDiff = useMemo(
    () => (customSession ? null : computeLevelFloorDiff(currentLevel.levelNumber)),
    [customSession, currentLevel.levelNumber]
  );
  const hasElectricityPanel = !customSession && currentLevel.levelNumber >= 5;
  const hasPhoneOrders = !customSession && currentLevel.levelNumber >= 7;
  const hasPodium = !customSession && currentLevel.levelNumber >= 26;
  const hasVinylPlayer = !customSession && currentLevel.levelNumber >= 34;
  const hasDessertStand = !customSession && currentLevel.levelNumber >= 41;
  const hasTapasStand = !customSession && currentLevel.levelNumber >= 55;

  const partyFactoryCtx = useMemo<PartyFactoryContext>(
    () => ({
      nextPartyNumber: () => {
        const n = partyCounterRef.current;
        partyCounterRef.current += 1;
        return n;
      },
      practiceFilter,
      getDiscoveredWordIds: () => discoveredIdsRef.current,
      getWrongQuestions: () => wrongQuestionsRef.current,
      getShiftTracker: () => shiftTrackerRef.current,
    }),
    [practiceFilter]
  );

  const createWaitingParty = useCallback(
    (
      spec: PendingPartySpec,
      levelToUse: LevelConfig,
      sessionToUse: CustomPracticeSession | null,
      heartIntervalSec: number,
      rng: () => number
    ): CustomerParty =>
      buildWaitingPartyEntity(
        partyFactoryCtx,
        spec,
        levelToUse,
        sessionToUse,
        heartIntervalSec,
        rng
      ),
    [partyFactoryCtx]
  );

  const createIncomingPhoneCall = useCallback(
    (levelToUse: LevelConfig, heartIntervalSec: number, rng: () => number): ActivePhoneCall =>
      buildIncomingPhoneCallEntity(partyFactoryCtx, levelToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const handleAddScore = useCallback((delta: number) => setScore((s) => s + delta), []);
  const handleAddTips = useCallback((delta: number) => setShiftTipsEarned((t) => t + delta), []);
  const handleAddServed = useCallback((delta: number) => setCustomersServed((c) => c + delta), []);
  const handleSubtractDailyParties = useCallback(
    (delta: number) => setDailyTotalParties((d) => Math.max(0, d - delta)),
    []
  );

  // Refs bridging auto-fill order/outage handlers between floor controller & ticket controller
  const autoFillSlotHandlerRef = useRef<(slotIndex: number) => void>(() => {});
  const autoFillPhoneHandlerRef = useRef<() => void>(() => {});
  const autoResolveOutageHandlerRef = useRef<() => void>(() => {});

  const handleAutoFillOrderSlot = useCallback((slotIndex: number) => {
    autoFillSlotHandlerRef.current(slotIndex);
  }, []);
  const handleAutoFillPhoneOrder = useCallback(() => {
    autoFillPhoneHandlerRef.current();
  }, []);
  const handleAutoResolveOutage = useCallback(() => {
    autoResolveOutageHandlerRef.current();
  }, []);

  const {
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    selectedTrayId,
    isDrinkArmed,
    setIsDrinkArmed,
    isDessertArmed,
    setIsDessertArmed,
    isTapasArmed,
    setIsTapasArmed,
    isStylistArmed,
    setIsStylistArmed,
    isWiringModalOpen,
    setIsWiringModalOpen,
    panelAnchor,
    setPanelAnchor,
    activeSlot,
    activeParty,
    activeMenuSource,
    activeTicketQuestion,
    isMenuOpen,
    resetFloorSelectionForNewShift,
    handleSeatPartyImmediate,
    handleGiveDrink,
    handleUsePodium,
    handleUseVinyl,
    handleGiveDessert,
    handleGiveTapas,
    handleAssignStylist,
    handleClickElectricityPanel,
    handleDragServeTray,
    handleDragServePackaging,
    handleClickPhone,
    handleClickPackagingTable,
    handleSelectReadyTray,
    handleClickPassSlot,
    handleClickCoolerStation,
    handleClickDessertStation,
    handleClickTapasStation,
    handleClickTable,
    handleClickFloor,
  } = useShiftFloorController({
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs: shiftProfile.spawnIntervalMs,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore: handleAddScore,
    onAddTips: handleAddTips,
    onAddServed: handleAddServed,
    onSubtractDailyParties: handleSubtractDailyParties,
    infinitePatience: playtestMode && playtestInfPatience,
    simSpeedMultiplier: playtestMode ? playtestSpeed : 1,
    autoFillOrders: playtestMode && playtestAutoFill,
    onAutoFillOrderSlot: handleAutoFillOrderSlot,
    onAutoFillPhoneOrder: handleAutoFillPhoneOrder,
    onAutoResolveOutage: handleAutoResolveOutage,
  });

  const tutorialStep: StepDefinition | null = customSession
    ? customSession.kind === 'RECIPE'
      ? customSession.step
      : null
    : currentLevel.primaryStep
    ? CURRICULUM_STEPS.find((s) => s.stepNumber === currentLevel.primaryStep) || null
    : null;

  const tutorialTopic: TopicDefinition | null =
    customSession?.kind === 'TOPIC' ? customSession.topic : null;

  const tutorialVocabItems: VocabItem[] = useMemo(() => {
    if (customSession?.kind === 'TOPIC') {
      return customSession.topic.vocabIds
        .map((id) => VOCAB_BY_ID[id])
        .filter((v): v is VocabItem => Boolean(v));
    }
    if (customSession?.kind === 'ALMANAC') {
      return customSession.wordIds
        .slice(0, 24)
        .map((id) => VOCAB_BY_ID[id])
        .filter((v): v is VocabItem => Boolean(v));
    }
    const baseItems =
      !customSession && currentLevel.vocabFocusShift
        ? getVocabItemsForShift(currentLevel.vocabFocusShift)
        : [];
    const featuredVerbs = tutorialStep ? getGrammarShiftFeaturedVerbs(tutorialStep) : [];
    if (featuredVerbs.length === 0) return baseItems;
    const seen = new Set(baseItems.map((item) => item.id));
    return [...baseItems, ...featuredVerbs.filter((v) => !seen.has(v.id))];
  }, [customSession, currentLevel.vocabFocusShift, tutorialStep]);

  const currentShiftNewWordIds: string[] = useMemo(() => {
    if (customSession?.kind === 'ALMANAC') return [];
    const ids = new Set<string>();
    if (!customSession) {
      const shiftNum = effectiveLevelConfig.vocabFocusShift ?? effectiveLevelConfig.levelNumber;
      for (const item of getVocabItemsForShift(shiftNum)) {
        ids.add(item.id);
      }
      if (effectiveLevelConfig.levelNumber !== shiftNum) {
        for (const item of getVocabItemsForShift(effectiveLevelConfig.levelNumber)) {
          ids.add(item.id);
        }
      }
    }
    for (const item of tutorialVocabItems) {
      ids.add(item.id);
    }
    return Array.from(ids);
  }, [customSession, effectiveLevelConfig, tutorialVocabItems]);

  const shiftHasNewMaterial =
    customSession?.kind !== 'ALMANAC' &&
    Boolean(
      tutorialStep ||
        tutorialTopic ||
        tutorialVocabItems.length > 0 ||
        (!customSession && effectiveLevelConfig.legacySteps.length > 0)
    );

  const handleWordsCaptured = useCallback((newIds: string[], newlyFound: VocabItem[]) => {
    setProgress((prev) => addDiscoveredWords(prev, newIds));
    setSessionNewWordsCount((prev) => prev + newlyFound.length);
    setCapturedAlmanacItems(newlyFound);

    if (captureTimeoutRef.current) {
      window.clearTimeout(captureTimeoutRef.current);
    }
    captureTimeoutRef.current = window.setTimeout(() => {
      setCapturedAlmanacItems([]);
    }, 2200);
  }, []);

  const handleRecordWrong = useCallback((question: TicketQuestion) => {
    setProgress((prevProg) => recordWrongQuestion(prevProg, question));
  }, []);

  const handleRemoveWrong = useCallback((questionId: string) => {
    setProgress((prevProg) => removeWrongQuestion(prevProg, questionId));
  }, []);

  const {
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
    resetTicketInputState,
    handleRevealWrongAnswer,
    handleAnswerSubmit,
    handleInsertAccent,
    finalizePartyOrder,
    finalizePhoneOrder,
  } = useOrderTicketController({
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
    cookDurationSec: upgradeEffects.cookDurationSec,
    floorStateRef,
    commitFloorState,
    activeMenuSource,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    activeSlot,
    activeParty,
    activePhoneCall: floorState.activePhoneCall,
    activeTicketQuestion,
    isMenuOpen,
    discoveredIdsRef,
    onAddDiscoveredWords: handleWordsCaptured,
    onRecordWrongQuestion: handleRecordWrong,
    onRemoveWrongQuestion: handleRemoveWrong,
  });

  // Wire Playtest auto-fill handlers directly to finalizePartyOrder / finalizePhoneOrder / outage restore
  autoFillSlotHandlerRef.current = (slotIndex: number) => {
    const slot = floorStateRef.current.slots[slotIndex];
    if (
      slot?.state === 'OCCUPIED' &&
      slot.party &&
      slot.party.phase === 'READY_TO_ORDER' &&
      slot.party.orderStatus === 'WAITING_ORDER' &&
      slot.party.question
    ) {
      setCorrectAnswersCount((c) => c + 1);
      finalizePartyOrder(slot.party.question, slotIndex, slot.party);
    }
  };
  autoFillPhoneHandlerRef.current = () => {
    const call = floorStateRef.current.activePhoneCall;
    if (call && call.stage === 'ANSWERED' && call.question) {
      setCorrectAnswersCount((c) => c + 1);
      finalizePhoneOrder(call.question, call);
    }
  };
  autoResolveOutageHandlerRef.current = () => {
    const prev = floorStateRef.current;
    if (!prev.electricityOutage) return;
    soundFX.playPowerRestore();
    commitFloorState({ ...prev, electricityOutage: false });
    setScore((s) => s + Math.floor(75 / 6));
    setShiftTipsEarned((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
    setIsWiringModalOpen(false);
  };

  // Start or Restart a Shift (Campaign or Exclusive Custom Practice)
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
        resetTicketInputState();
        setShiftStatus('PLAYING');
        setScreen('PLAYING');

        const pickedOst = soundFX.playRandomShiftOst();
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
          // Skip starting countdown immediately in playtest mode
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
      if (!stillValid) {
        setSelectedSlotIndex(null);
      }
    }

    if (isPhoneMenuOpen && floorState.activePhoneCall?.stage !== 'ANSWERED') {
      setIsPhoneMenuOpen(false);
    }

    const anyOccupied = floorState.slots.some((s) => s.state === 'OCCUPIED');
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
      const achievedExpert = finalScore >= shiftProfile.expertScore;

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
    shiftProfile.expertScore,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
  ]);

  const levelIntroBrief = useMemo(
    () =>
      buildLevelIntroBrief({
        level: effectiveLevelConfig,
        customSession,
        shiftVocabItems: tutorialVocabItems,
        hasTutorialGuide: shiftHasNewMaterial,
      }),
    [effectiveLevelConfig, customSession, tutorialVocabItems, shiftHasNewMaterial]
  );

  const toggleMusicMute = () => {
    const next = !isMusicMuted;
    soundFX.setMusicMuted(next);
    setIsMusicMuted(soundFX.isMusicMuted);
    setMusicVolume(soundFX.musicVolume);
  };

  const toggleSfxMute = () => {
    const next = !isSfxMuted;
    soundFX.setSfxMuted(next);
    setIsSfxMuted(soundFX.isSfxMuted);
    setSfxVolume(soundFX.sfxVolume);
  };

  const handleChangeMusicVolume = (volume: number) => {
    soundFX.setMusicVolume(volume);
    setMusicVolume(soundFX.musicVolume);
    setIsMusicMuted(soundFX.isMusicMuted);
  };

  const handleChangeSfxVolume = (volume: number) => {
    soundFX.setSfxVolume(volume);
    setSfxVolume(soundFX.sfxVolume);
    setIsSfxMuted(soundFX.isSfxMuted);
  };

  const handlePurchaseUpgrade = (upgradeId: BistroUpgradeId) => {
    setProgress((prev) => purchaseUpgrade(prev, upgradeId));
  };

  const handleSetActiveUpgradeLevel = (upgradeId: BistroUpgradeId, level: number) => {
    setProgress((prev) => setUpgradeActiveLevel(prev, upgradeId, level));
  };

  const isShiftSimulating =
    screen === 'PLAYING' &&
    shiftStatus === 'PLAYING' &&
    !showServerIntro &&
    !isTutorialOpen;

  const hasActiveStylistDecorating = floorState.slots.some(
    (slot) => (slot.decorSetupTimerSec ?? 0) > 0
  );

  useEffect(() => {
    soundFX.setCookingLoopActive(
      isShiftSimulating &&
        floorState.chef.state === 'COOKING' &&
        !floorState.electricityOutage
    );
    soundFX.setElectricOutageLoopActive(
      isShiftSimulating && floorState.electricityOutage
    );
    soundFX.setStylistDecorateLoopActive(
      isShiftSimulating && !floorState.electricityOutage && hasActiveStylistDecorating
    );
  }, [
    isShiftSimulating,
    floorState.chef.state,
    floorState.electricityOutage,
    hasActiveStylistDecorating,
  ]);

  const coolerCooldownProgress = hasDrinkCooler
    ? floorState.coolerReady
      ? 100
      : Math.max(
          0,
          Math.min(
            100,
            ((upgradeEffects.drinkCooldownSec - floorState.coolerCooldownSec) /
              upgradeEffects.drinkCooldownSec) *
              100
          )
        )
    : 0;

  const podiumCooldownProgress = hasPodium
    ? floorState.podiumReady
      ? 100
      : Math.max(
          0,
          Math.min(
            100,
            ((PODIUM_RECHARGE_SEC - floorState.podiumCooldownSec) / PODIUM_RECHARGE_SEC) * 100
          )
        )
    : 0;

  const isAlmanacDrill = customSession?.kind === 'ALMANAC';
  const disableInlineHints = isAlmanacDrill;
  const isMetaEnglishPrompt = Boolean(
    activeTicketQuestion &&
      /^(?:Build |Choose |What does this |Type the English|Type the Spanish article|About\s+")/i.test(
        activeTicketQuestion.englishPrompt.trim()
      )
  );
  const disableEnglishPromptHints = disableInlineHints || isMetaEnglishPrompt;
  const hideNounGenderHints = Boolean(
    activeTicketQuestion && [1, 2, 17, 33].includes(activeTicketQuestion.stepId)
  );

  const suppressedHintWordIds: string[] = useMemo(() => {
    if (!activeTicketQuestion) return [];
    const ids = new Set<string>();
    for (const item of extractVocabItemsFromText(activeTicketQuestion.correctAnswer)) {
      ids.add(item.id);
    }
    if (activeTicketQuestion.messageBlanks) {
      for (const blank of activeTicketQuestion.messageBlanks) {
        for (const item of extractVocabItemsFromText(blank.correctAnswer)) {
          ids.add(item.id);
        }
      }
    }
    if (activeTicketQuestion.hideHintsOnChoices && activeTicketQuestion.choices) {
      for (const choice of activeTicketQuestion.choices) {
        for (const item of extractVocabItemsFromText(choice)) {
          ids.add(item.id);
        }
      }
    }
    return expandSuppressedVocabIds(ids);
  }, [activeTicketQuestion]);

  const isExpertAchieved = score >= shiftProfile.expertScore;
  const expertProgressPct = Math.min(
    100,
    Math.round((score / Math.max(1, shiftProfile.expertScore)) * 100)
  );
  const customReturnTab: StudyHubTab =
    customSession?.kind === 'TOPIC'
      ? 'STEPS'
      : customSession?.kind === 'RECIPE'
      ? 'CODEX'
      : 'ALMANAC';
  const customReturnLabel =
    customSession?.kind === 'TOPIC'
      ? `${CURRICULUM_TOPICS.length} Topics`
      : customSession?.kind === 'RECIPE'
      ? 'Recipes'
      : customSession?.kind === 'ALMANAC'
      ? 'Almanac'
      : 'Service Map';

  let activeScreenView: React.ReactNode = null;

  if (screen === 'MAIN_MENU') {
    const isNextWorldLocked =
      !unlockAllLevels && !isWorldUnlocked(currentLevel.sector, progress.starsByShift);
    const playableLevel = isNextWorldLocked ? CAMPAIGN_LEVELS[0] : currentLevel;

    activeScreenView = (
      <MainMenuView
        progress={progress}
        playableLevel={playableLevel}
        selectedDifficulty={selectedDifficulty}
        onSelectDifficulty={setSelectedDifficulty}
        onStartPlayableShift={() => {
          setCustomSession(null);
          setCurrentLevel(playableLevel);
          startNewShift(playableLevel, null, selectedDifficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Shift ${playableLevel.levelNumber}...`,
          });
        }}
        onOpenServiceMap={() =>
          navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...', showLoader: false })
        }
        onOpenStudyHub={(tab) =>
          navigateWithTransition('STUDY_HUB', {
            studyTab: tab,
            label: tab === 'SHOP' ? 'Opening Bistro Shop...' : 'Opening Study & Shop...',
            showLoader: false,
          })
        }
        onResetProgress={() => {
          const fresh = resetProgressState();
          setProgress(fresh);
          setCurrentLevel(CAMPAIGN_LEVELS[0]);
          setSelectedDifficulty(1);
        }}
        onImportProgress={(imported) => {
          setProgress(imported);
          const targetIdx = Math.max(
            0,
            Math.min(CAMPAIGN_LEVELS.length - 1, imported.lastShiftNumber - 1)
          );
          setCurrentLevel(CAMPAIGN_LEVELS[targetIdx]);
          setSelectedDifficulty(imported.preferredDifficulty);
        }}
        isMusicMuted={isMusicMuted}
        isSfxMuted={isSfxMuted}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMusicMute={toggleMusicMute}
        onToggleSfxMute={toggleSfxMute}
        onChangeMusicVolume={handleChangeMusicVolume}
        onChangeSfxVolume={handleChangeSfxVolume}
        unlockAllLevels={unlockAllLevels}
        onToggleUnlockAll={() => {
          setUnlockAllLevels((prev) => {
            const next = !prev;
            try {
              window.localStorage.setItem('la_comanda_debug_unlock_all', next ? '1' : '0');
            } catch {
              // ignore storage failures
            }
            return next;
          });
        }}
        playtestMode={playtestMode}
        onTogglePlaytestMode={() => {
          setPlaytestMode((prev) => {
            const next = !prev;
            try {
              window.localStorage.setItem('la_comanda_playtest_mode', next ? '1' : '0');
            } catch {
              // ignore storage failures
            }
            return next;
          });
        }}
        onLaunchPlaytestShift={() => {
          setPlaytestMode(true);
          try {
            window.localStorage.setItem('la_comanda_playtest_mode', '1');
          } catch {
            // ignore storage failures
          }
          setCustomSession(null);
          setCurrentLevel(playableLevel);
          startNewShift(playableLevel, null, selectedDifficulty, {
            showEntryIntro: false,
            withTransition: true,
            transitionLabel: `Playtesting Shift ${playableLevel.levelNumber}...`,
          });
        }}
        onOpenWorldViewer={() =>
          navigateWithTransition('WORLD_VIEWER', { showLoader: false })
        }
        onOpenDioramaViewer={() =>
          navigateWithTransition('DIORAMA_VIEWER', { showLoader: false })
        }
      />
    );
  } else if (screen === 'WORLD_VIEWER') {
    activeScreenView = (
      <WorldViewerView
        onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
      />
    );
  } else if (screen === 'DIORAMA_VIEWER') {
    activeScreenView = (
      <Diorama2DViewerView
        onBack={() => navigateWithTransition('MAIN_MENU', { showLoader: false })}
      />
    );
  } else if (screen === 'SERVICE_MAP') {
    activeScreenView = (
      <ServiceMapView
        starsByShift={progress.starsByShift}
        tips={progress.tips}
        bestScoresByShift={progress.bestScoresByShift}
        expertShifts={progress.expertShifts}
        currentLevelNumber={currentLevel.levelNumber}
        preferredDifficulty={selectedDifficulty}
        unlockAllLevels={unlockAllLevels}
        onBack={() =>
          navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...', showLoader: false })
        }
        onSelectLevel={(lvl, difficulty) => {
          setCustomSession(null);
          setCurrentLevel(lvl);
          startNewShift(lvl, null, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Shift ${lvl.levelNumber}...`,
          });
        }}
      />
    );
  } else if (screen === 'STUDY_HUB') {
    activeScreenView = (
      <StudyShopHubView
        progress={progress}
        currentLevelNumber={currentLevel.levelNumber}
        activeTab={studyHubTab}
        setActiveTab={setStudyHubTab}
        onPurchaseUpgrade={handlePurchaseUpgrade}
        onSetActiveUpgradeLevel={handleSetActiveUpgradeLevel}
        onBack={() =>
          navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
        }
        onSelectTopicDrill={(topic, difficulty, inputMode) => {
          const nextSession: CustomPracticeSession = {
            kind: 'TOPIC',
            topic,
            difficulty,
            inputMode,
          };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Topic ${topic.topicNumber}...`,
          });
        }}
        onSelectStepDrill={(step, difficulty, inputMode) => {
          const nextSession: CustomPracticeSession = {
            kind: 'RECIPE',
            step,
            difficulty,
            inputMode,
          };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: `Opening Recipe #${step.stepNumber}...`,
          });
        }}
        onStartAlmanacDrill={(wordIds, inputMode, difficulty, title, subtitle) => {
          const nextSession: CustomPracticeSession = {
            kind: 'ALMANAC',
            title,
            subtitle,
            wordIds,
            inputMode,
            difficulty,
          };
          setCustomSession(nextSession);
          startNewShift(currentLevel, nextSession, difficulty, {
            showEntryIntro: true,
            withTransition: true,
            transitionLabel: 'Starting Almanac Drill...',
          });
        }}
      />
    );
  } else {
    activeScreenView = (
      <div
        className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#3D2432] text-[#2A1824] select-none"
        style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
      >
        {showServerIntro && shiftStatus === 'PLAYING' && (
          <ServerBriefingBubble
            brief={levelIntroBrief}
            onAdvance={() => {
              setShowServerIntro(false);
              if (shiftHasNewMaterial) {
                setIsPreShiftTutorial(true);
                setIsTutorialOpen(true);
              }
            }}
          />
        )}

        {isTutorialOpen && (
          <TutorialRecipeModal
            step={tutorialStep}
            topic={tutorialTopic}
            level={customSession ? null : effectiveLevelConfig}
            vocabItems={tutorialVocabItems}
            almanacTitle={customSession?.kind === 'ALMANAC' ? customSession.title : null}
            shiftTitle={
              customSession
                ? customSession.kind === 'TOPIC'
                  ? `Topic ${customSession.topic.topicNumber}`
                  : customSession.kind === 'RECIPE'
                  ? `Recipe #${customSession.step.stepNumber}`
                  : 'Almanac Practice'
                : `Shift ${currentLevel.levelNumber}`
            }
            isPreShift={isPreShiftTutorial}
            onCloseAndStart={() => setIsTutorialOpen(false)}
          />
        )}

        {isWiringModalOpen && floorState.electricityOutage && shiftStatus === 'PLAYING' && (
          <ElectricityWiringModal
            levelNumber={effectiveLevelConfig.levelNumber}
            discoveredWordIds={progress.discoveredWordIds}
            onSolved={() => {
              soundFX.playPowerRestore();
              const prev = floorStateRef.current;
              commitFloorState({ ...prev, electricityOutage: false });
              setScore((s) => s + Math.floor(75 / 6));
              setShiftTipsEarned((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
              setIsWiringModalOpen(false);
            }}
            onClose={() => setIsWiringModalOpen(false)}
          />
        )}

        <AlmanacCaptureOverlay
          capturedItems={capturedAlmanacItems}
          totalCollected={progress.discoveredWordIds.length}
        />

        <PowerOutageOverlay
          active={
            floorState.electricityOutage &&
            shiftStatus === 'PLAYING' &&
            !isTutorialOpen &&
            !showServerIntro
          }
          wiringModalOpen={isWiringModalOpen}
          panelAnchor={panelAnchor}
        />

        <main
          className="w-full h-full flex items-center justify-center relative touch-none select-none"
          style={{
            touchAction: 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none',
          }}
        >
          {(() => {
            const FloorComponent =
              visualStyle === 'DIORAMA' ? DioramaCafeFloor : IsometricCafeFloor;
            return (
              <FloorComponent
                worldNumber={effectiveLevelConfig.sector}
                levelNumber={effectiveLevelConfig.levelNumber}
                hasMoreCustomers={
                  floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
                }
                slots={floorState.slots}
                waitingQueue={floorState.waitingQueue}
                selectedSlotIndex={selectedSlotIndex}
                selectedTrayId={selectedTrayId}
                isDrinkArmed={isDrinkArmed}
                server={floorState.server}
                chef={floorState.chef}
                passSlots={floorState.passSlots}
                actionChain={floorState.actionChain}
                onSelectReadyTray={handleSelectReadyTray}
                onClickPassSlot={handleClickPassSlot}
                onToggleDrinkArmed={() => {
                  soundFX.playUiClick();
                  setIsDrinkArmed((prev) => !prev);
                }}
                onClickCoolerStation={handleClickCoolerStation}
                onSeatPartyImmediate={handleSeatPartyImmediate}
                onClickTable={handleClickTable}
                onClickFloor={handleClickFloor}
                onDragServeTray={handleDragServeTray}
                hasDrinkCooler={hasDrinkCooler}
                coolerReady={floorState.coolerReady}
                coolerCooldownProgress={coolerCooldownProgress}
                onGiveDrink={handleGiveDrink}
                hasPodium={hasPodium}
                podiumReady={floorState.podiumReady}
                podiumCooldownProgress={podiumCooldownProgress}
                podiumActiveSec={floorState.podiumActiveSec}
                onUsePodium={handleUsePodium}
                hasDessertStand={hasDessertStand}
                isDessertArmed={isDessertArmed}
                onToggleDessertArmed={() => {
                  soundFX.playUiClick();
                  setIsDessertArmed((prev) => !prev);
                }}
                onClickDessertStation={handleClickDessertStation}
                onGiveDessert={handleGiveDessert}
                hasTapasStand={hasTapasStand}
                isTapasArmed={isTapasArmed}
                onToggleTapasArmed={() => {
                  soundFX.playUiClick();
                  setIsTapasArmed((prev) => !prev);
                }}
                onClickTapasStation={handleClickTapasStation}
                onGiveTapas={handleGiveTapas}
                hasVinylPlayer={hasVinylPlayer}
                vinylUsesRemaining={floorState.vinylUsesRemaining}
                vinylActiveSec={floorState.vinylActiveSec}
                vinylCooldownSec={floorState.vinylCooldownSec}
                onUseVinyl={handleUseVinyl}
                stylistAvailable={floorState.stylistAvailable}
                isStylistArmed={isStylistArmed}
                onToggleStylistArmed={() => {
                  soundFX.playUiClick();
                  setIsStylistArmed((prev) => !prev);
                }}
                onAssignStylist={handleAssignStylist}
                hasElectricityPanel={hasElectricityPanel}
                electricityOutage={floorState.electricityOutage}
                onClickElectricityPanel={handleClickElectricityPanel}
                onPanelAnchorChange={setPanelAnchor}
                hasPhoneOrders={hasPhoneOrders}
                activePhoneCall={floorState.activePhoneCall}
                packagingSlot={floorState.packagingSlot}
                floatingPopups={floorState.floatingPopups}
                smokePuffs={floorState.smokePuffs}
                floorTapRing={floorState.floorTapRing}
                onClickPhone={handleClickPhone}
                onClickPackagingTable={handleClickPackagingTable}
                onDragServePackaging={handleDragServePackaging}
                startingPeriodSec={floorState.startingPeriodSec}
                floorDiff={currentFloorDiff}
                onSkipStartingPeriod={() => {
                  const prev = floorStateRef.current;
                  if (prev.startingPeriodSec <= 0) return;
                  soundFX.playUiClick();
                  commitFloorState({ ...prev, startingPeriodSec: 0.001 });
                }}
                isMobileLayout={isMobileViewport}
              />
            );
          })()}
        </main>

        <ShiftHudConsole
          hasIncomingCustomers={
            floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0
          }
          customersServed={customersServed}
          dailyTotalParties={dailyTotalParties}
          angryDepartures={floorState.angryDepartures}
          score={score}
          shiftTipsEarned={shiftTipsEarned}
          combo={combo}
          expertScore={shiftProfile.expertScore}
          isExpertAchieved={isExpertAchieved}
          expertProgressPct={expertProgressPct}
          shiftStatus={shiftStatus}
          customSession={customSession}
          currentLevelNumber={currentLevel.levelNumber}
          selectedDifficulty={selectedDifficulty}
          visualStyle={visualStyle}
          onToggleVisualStyle={handleToggleVisualStyle}
          onTogglePause={() =>
            setShiftStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'))
          }
        />

        {/* Floating Collapsible Playtest Debug Toolbar */}
        {playtestMode && shiftStatus === 'PLAYING' && (
          <div className="fixed bottom-2.5 left-2.5 z-40 flex items-center gap-1.5 max-w-[calc(100vw-20px)]">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPlaytestBarOpen((v) => !v);
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-[#1E1118]/92 backdrop-blur-md text-[#FDE68A] border border-[#5E3E4D] font-mono font-bold text-[11px] shadow-lg cursor-pointer whitespace-nowrap"
            >
              {playtestBarOpen ? 'Playtest ▾' : 'Playtest ▸'}
            </button>

            {playtestBarOpen && (
              <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none px-2 py-1 rounded-xl bg-[#1E1118]/92 backdrop-blur-md border border-[#5E3E4D] shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPlaytestInfPatience((v) => !v);
                  }}
                  className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
                    playtestInfPatience
                      ? 'bg-[#2E856E] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  ∞ Patience
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPlaytestAutoFill((v) => !v);
                  }}
                  className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
                    playtestAutoFill
                      ? 'bg-[#2E856E] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  Auto-Fill
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPlaytestSpeed((s) => (s === 1 ? 2 : 1));
                  }}
                  className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
                    playtestSpeed === 2
                      ? 'bg-[#F59E0B] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB]'
                  }`}
                >
                  {playtestSpeed}x
                </button>
                <button
                  type="button"
                  onClick={() => {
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
                  }}
                  className="min-h-[30px] px-2 rounded-lg bg-[#38BDF8] text-[#0F172A] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
                >
                  +Guest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prev = floorStateRef.current;
                    const nextChef = {
                      ...prev.chef,
                      activeOrder: prev.chef.activeOrder
                        ? { ...prev.chef.activeOrder, remainingCookSec: 0.01 }
                        : null,
                      orderQueue: prev.chef.orderQueue.map((t) => ({
                        ...t,
                        remainingCookSec: 0.01,
                      })),
                    };
                    soundFX.playKitchenReady();
                    commitFloorState({ ...prev, chef: nextChef });
                  }}
                  className="min-h-[30px] px-2 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
                >
                  Fast Cook
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prev = floorStateRef.current;
                    const nextSlots = prev.slots.map((s) =>
                      s.state === 'DIRTY' ? { ...s, state: 'EMPTY' as const } : s
                    );
                    soundFX.playTableWipe();
                    commitFloorState({ ...prev, slots: nextSlots });
                  }}
                  className="min-h-[30px] px-2 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#BCECE3] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
                >
                  Bus All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prev = floorStateRef.current;
                    if (prev.electricityOutage) {
                      soundFX.playPowerRestore();
                      commitFloorState({ ...prev, electricityOutage: false });
                    } else {
                      soundFX.playPowerOutage();
                      commitFloorState({ ...prev, electricityOutage: true, electricityTriggered: true });
                    }
                  }}
                  className="min-h-[30px] px-2 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDBA74] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
                >
                  {floorState.electricityOutage ? 'Fix Power' : 'Outage'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playChaChing();
                    setScore((s) => s + Math.max(200, shiftProfile.expertScore));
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
                  }}
                  className="min-h-[30px] px-2 rounded-lg bg-[#F7BA55] text-[#2A1824] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
                >
                  Win Shift
                </button>
              </div>
            )}
          </div>
        )}

        <OrderTicketDrawer
          isMenuOpen={isMenuOpen}
          isPenaltyLocked={isPenaltyLocked}
          activeTicketQuestion={activeTicketQuestion}
          activeMenuSource={activeMenuSource}
          activeParty={activeParty}
          selectedSlotIndex={selectedSlotIndex}
          activePhoneCall={floorState.activePhoneCall}
          feedbackBanner={feedbackBanner}
          score={score}
          discoveredWordIds={progress.discoveredWordIds}
          currentShiftNewWordIds={currentShiftNewWordIds}
          suppressedHintWordIds={suppressedHintWordIds}
          disableInlineHints={disableInlineHints}
          disableEnglishPromptHints={disableEnglishPromptHints}
          isAlmanacDrill={isAlmanacDrill}
          hideNounGenderHints={hideNounGenderHints}
          shiftHasNewMaterial={shiftHasNewMaterial}
          clozeInput={clozeInput}
          setClozeInput={setClozeInput}
          clozeInputRef={clozeInputRef}
          selectedScrambleIndices={selectedScrambleIndices}
          setSelectedScrambleIndices={setSelectedScrambleIndices}
          activeBlankIdx={activeBlankIdx}
          filledBlanks={filledBlanks}
          pressedChoiceIdx={pressedChoiceIdx}
          onCloseMenu={() => {
            soundFX.playMenuClose();
            setSelectedSlotIndex(null);
            setIsPhoneMenuOpen(false);
          }}
          onRevealWrongAnswer={handleRevealWrongAnswer}
          onAnswerSubmit={handleAnswerSubmit}
          onInsertAccent={handleInsertAccent}
          onPlayTileTap={() => soundFX.playUiClick()}
          onOpenShiftGuide={() => {
            soundFX.playMenuOpen();
            setIsPreShiftTutorial(false);
            setIsTutorialOpen(true);
          }}
        />

        <ShiftOverlays
          shiftStatus={shiftStatus}
          customSession={customSession}
          currentLevel={currentLevel}
          selectedDifficulty={selectedDifficulty}
          progress={progress}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          isMusicMuted={isMusicMuted}
          isSfxMuted={isSfxMuted}
          currentOst={currentOst}
          score={score}
          shiftTipsEarned={shiftTipsEarned}
          maxCombo={maxCombo}
          sessionNewWordsCount={sessionNewWordsCount}
          correctAnswersCount={correctAnswersCount}
          wrongAnswersCount={wrongAnswersCount}
          goalScore={shiftProfile.goalScore}
          expertScore={shiftProfile.expertScore}
          isExpertAchieved={isExpertAchieved}
          customReturnTab={customReturnTab}
          customReturnLabel={customReturnLabel}
          onToggleMusicMute={toggleMusicMute}
          onToggleSfxMute={toggleSfxMute}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onOpenShiftGuide={() => {
            soundFX.playMenuOpen();
            setIsPreShiftTutorial(false);
            setIsTutorialOpen(true);
          }}
          onResumeService={() => {
            soundFX.playUiClick();
            setShiftStatus('PLAYING');
          }}
          onRestartShift={() =>
            startNewShift(currentLevel, customSession, selectedDifficulty, {
              showEntryIntro: false,
              withTransition: false,
            })
          }
          onStartNextLevel={(nextLvl) => {
            setCustomSession(null);
            setCurrentLevel(nextLvl);
            startNewShift(nextLvl, null, selectedDifficulty, {
              showEntryIntro: true,
              withTransition: true,
              transitionLabel: `Opening Shift ${nextLvl.levelNumber}...`,
            });
          }}
          onNavigateToServiceMap={() =>
            navigateWithTransition('SERVICE_MAP', { label: 'Opening Service Map...' })
          }
          onNavigateToStudyHub={(tab, label) =>
            navigateWithTransition('STUDY_HUB', { studyTab: tab, label })
          }
          onNavigateToMainMenu={() =>
            navigateWithTransition('MAIN_MENU', { label: 'Returning to Main Menu...' })
          }
        />
      </div>
    );
  }

  return (
    <>
      {activeScreenView}
      <ScreenTransitionOverlay
        phase={transitionPhase}
        label={transitionLabel}
        showLoader={transitionShowLoader}
      />
    </>
  );
}
