import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCourseCampaignLevels } from '../courses/courseRegistry';
import { PendingPartySpec } from '../engine/floorSimHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
} from '../engine/shiftInitialization';
import { ShiftSessionTracker } from '../engine/shiftSession';
import { registerActiveWordSrsLookup } from '../engine/srsSelector';
import { createSeededRng } from '../engine/tableProgression';
import { getCampaignRoomSizeForLevel } from '../engine/worldMechanics';
import { buildWorld2CourtyardLoftExtra } from '../engine/world2CourtyardLoft';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import {
  ActivePhoneCall,
  BistroUpgradeId,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  PlayerProgressState,
  ShiftQuestEventDelta,
  StarDifficulty,
  StudyHubTab,
} from '../types/game';
import {
  purchaseUpgrade,
  setUpgradeActiveLevel,
} from '../utils/progressStorage';
import { soundFX } from '../utils/sound';
import { buildShiftContextValueFromController } from '../state/shift/ShiftProvider';
import {
  buildCampaignPartyFactoryContext,
  buildCampaignStageProps,
  useStableCampaignStageCallbacks,
  wireCampaignAutoFillCallbacks,
} from './campaignStagePropsBuilder';
import { useCampaignMetrics } from './useCampaignMetrics';
import { useOrderTicketController } from './useOrderTicketController';
import { usePlaytestShiftSettings } from './usePlaytestShiftSettings';
import { useShiftAudioLoops } from './useShiftAudioLoops';
import { useShiftCurriculumMeta, useShiftLiveMeta } from './useShiftCurriculumMeta';
import { useShiftFloorController } from './useShiftFloorController';
import { useShiftLifecycle } from './useShiftLifecycle';
import { useShiftMetaController } from './useShiftMetaController';

export interface UseCampaignShiftControllerArgs {
  progress: PlayerProgressState;
  setProgress: React.Dispatch<React.SetStateAction<PlayerProgressState>>;
  screen: GameScreen;
  setScreen: React.Dispatch<React.SetStateAction<GameScreen>>;
  playtest: ReturnType<typeof usePlaytestShiftSettings>;
  isMobileViewport: boolean;
  isMobileViewportRef: React.RefObject<boolean>;
  beforeNavigateRef: React.RefObject<() => void>;
  runBlackTransition: (
    label: string,
    onMidpoint: () => void,
    showLoader?: boolean,
    waitForSceneReady?: boolean
  ) => void;
  navigateWithTransition: (
    targetScreen: GameScreen,
    options?: { studyTab?: StudyHubTab; label?: string; showLoader?: boolean }
  ) => void;
}

/**
 * Encapsulates Campaign & Practice shift simulation, audio loops, ticket quizzes,
 * lifecycle transitions, and `ShiftContext` state so `App.tsx` stays a slim router shell.
 */
export function useCampaignShiftController({
  progress,
  setProgress,
  screen,
  setScreen,
  playtest,
  isMobileViewport,
  isMobileViewportRef,
  beforeNavigateRef,
  runBlackTransition,
  navigateWithTransition,
}: UseCampaignShiftControllerArgs) {
  const [currentLevel, setCurrentLevel] = useState<LevelConfig>(() => {
    const idx = Math.min(getCourseCampaignLevels().length - 1, Math.max(0, progress.lastShiftNumber - 1));
    return getCourseCampaignLevels()[idx];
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
  const [hasViewedShiftGuide, setHasViewedShiftGuide] = useState<boolean>(false);
  const [isPracticeMode, setIsPracticeMode] = useState<boolean>(false);
  const isPracticeModeRef = useRef<boolean>(false);
  isPracticeModeRef.current = isPracticeMode;

  const handleEnablePracticeMode = useCallback(() => {
    soundFX.playUiClick();
    setIsPracticeMode(true);
  }, []);

  const metrics = useCampaignMetrics(progress, setProgress);
  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(101));
  const prevAngryCountRef = useRef<number>(0);
  const shiftTrackerRef = useRef<ShiftSessionTracker | null>(null);
  const victoryRecordedRef = useRef<boolean>(false);

  useEffect(() => {
    registerActiveWordSrsLookup(() => metrics.wordSrsByIdRef.current);
    return () => registerActiveWordSrsLookup(null);
  }, [metrics.wordSrsByIdRef]);

  beforeNavigateRef.current = () => {
    setShowServerIntro(false);
    setIsTutorialOpen(false);
  };

  useEffect(() => { if (isTutorialOpen) setHasViewedShiftGuide(true); }, [isTutorialOpen]);

  const partyFactoryCtx = useMemo<PartyFactoryContext>(
    () =>
      buildCampaignPartyFactoryContext({
        partyCounterRef,
        practiceFilter: 'MIXED',
        discoveredIdsRef: metrics.discoveredIdsRef,
        wrongQuestionsRef: metrics.wrongQuestionsRef,
        inspectorPriorityWrongIdsRef: metrics.inspectorPriorityWrongIdsRef,
        onConsumeInspectorPriorityWrongId: metrics.handleConsumeInspectorPriorityWrongId,
        shiftTrackerRef,
      }),
    [metrics.handleConsumeInspectorPriorityWrongId, metrics.discoveredIdsRef, metrics.wrongQuestionsRef, metrics.inspectorPriorityWrongIdsRef]
  );

  const createWaitingParty = useCallback(
    (
      spec: PendingPartySpec,
      levelToUse: LevelConfig,
      sessionToUse: CustomPracticeSession | null,
      heartIntervalSec: number,
      rng: () => number
    ): CustomerParty =>
      buildWaitingPartyEntity(partyFactoryCtx, spec, levelToUse, sessionToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const createIncomingPhoneCall = useCallback(
    (levelToUse: LevelConfig, heartIntervalSec: number, rng: () => number): ActivePhoneCall =>
      buildIncomingPhoneCallEntity(partyFactoryCtx, levelToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const autoFillSlotHandlerRef = useRef<(slotIndex: number) => void>(() => {});
  const autoFillPhoneHandlerRef = useRef<() => void>(() => {});
  const autoResolveOutageHandlerRef = useRef<() => void>(() => {});
  const handleAutoFillOrderSlot = useCallback((slotIndex: number) => autoFillSlotHandlerRef.current(slotIndex), []);
  const handleAutoFillPhoneOrder = useCallback(() => autoFillPhoneHandlerRef.current(), []);
  const handleAutoResolveOutage = useCallback(() => autoResolveOutageHandlerRef.current(), []);

  const shiftMeta = useShiftCurriculumMeta({
    progress,
    currentLevel,
    customSession,
    selectedDifficulty,
    hasViewedShiftGuide,
    score: metrics.score,
  });

  const campaignRoomSize = getCampaignRoomSizeForLevel(
    shiftMeta.effectiveLevelConfig.levelNumber,
    Boolean(customSession)
  );
  const campaignCustomizationExtra = useMemo<RoomCustomizationExtra | null>(
    () =>
      buildWorld2CourtyardLoftExtra(
        shiftMeta.effectiveLevelConfig.levelNumber,
        Boolean(customSession)
      ),
    [shiftMeta.effectiveLevelConfig.levelNumber, customSession]
  );
  const campaignCustomizationExtraRef = useRef<RoomCustomizationExtra | null>(
    campaignCustomizationExtra
  );
  campaignCustomizationExtraRef.current = campaignCustomizationExtra;

  const emitQuestEventsRef = useRef<(delta: ShiftQuestEventDelta) => void>(() => {});
  const stableOnEmitQuestEvents = useCallback((delta: ShiftQuestEventDelta) => {
    if (isPracticeModeRef.current) return;
    emitQuestEventsRef.current(delta);
  }, []);

  const floorCtrl = useShiftFloorController({
    roomSize: campaignRoomSize,
    customizationExtraRef: campaignCustomizationExtraRef,
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler: shiftMeta.hasDrinkCooler,
    hasPodium: shiftMeta.hasPodium,
    hasDessertStand: shiftMeta.hasDessertStand,
    hasTapasStand: shiftMeta.hasTapasStand,
    hasVinylPlayer: shiftMeta.hasVinylPlayer,
    hasElectricityPanel: shiftMeta.hasElectricityPanel,
    hasPhoneOrders: shiftMeta.hasPhoneOrders,
    upgradeEffects: shiftMeta.upgradeEffects,
    effectiveLevelConfig: shiftMeta.effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs: shiftMeta.shiftProfile.spawnIntervalMs,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore: metrics.handleAddScore,
    onAddTips: metrics.handleAddTips,
    onAddServed: metrics.handleAddServed,
    onSubtractDailyParties: metrics.handleSubtractDailyParties,
    infinitePatience: playtest.playtestMode && playtest.playtestInfPatience,
    simSpeedMultiplier: playtest.playtestMode ? playtest.playtestSpeed : 1,
    autoFillOrders: playtest.playtestMode && playtest.playtestAutoFill,
    onAutoFillOrderSlot: handleAutoFillOrderSlot,
    onAutoFillPhoneOrder: handleAutoFillPhoneOrder,
    onAutoResolveOutage: handleAutoResolveOutage,
    onEmitQuestEvents: stableOnEmitQuestEvents,
    compactTableFront: playtest.visualStyle === 'THREE_D',
  });

  const { floorState, floorStateRef, commitFloorState } = floorCtrl;

  const {
    shiftObjective,
    setShiftObjective,
    gameOverReason,
    setGameOverReason,
    calmBellUsedThisShift,
    setCalmBellUsedThisShift,
    handleEmitQuestEvents,
    handleObjectiveAnswerOutcome,
    handleSpendRevealToken,
    handleUseCalmBell,
  } = useShiftMetaController({
    progress,
    setProgress,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    floorState,
    floorStateRef,
    commitFloorState,
    onAddScore: metrics.handleAddScore,
    onAddTips: metrics.handleAddTips,
  });
  emitQuestEventsRef.current = handleEmitQuestEvents;

  const liveMeta = useShiftLiveMeta({
    customSession,
    hasDrinkCooler: shiftMeta.hasDrinkCooler,
    drinkCooldownSec: shiftMeta.upgradeEffects.drinkCooldownSec,
    coolerReady: floorState.coolerReady,
    coolerCooldownSec: floorState.coolerCooldownSec,
    hasPodium: shiftMeta.hasPodium,
    podiumReady: floorState.podiumReady,
    podiumCooldownSec: floorState.podiumCooldownSec,
    activeTicketQuestion: floorCtrl.activeTicketQuestion,
  });

  const audio = useShiftAudioLoops({
    screen,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isChefCooking: floorState.chef.state === 'COOKING',
    electricityOutage: floorState.electricityOutage,
    hasActiveStylistDecorating: floorState.slots.some((slot) => (slot.decorSetupTimerSec ?? 0) > 0),
  });

  const ticketCtrl = useOrderTicketController({
    roomSize: campaignRoomSize,
    screen,
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    shiftHasNewMaterial: shiftMeta.shiftHasNewMaterial,
    combo: metrics.combo,
    setCombo: metrics.setCombo,
    setMaxCombo: metrics.setMaxCombo,
    setScore: metrics.setScore,
    scoreRef: metrics.scoreRef,
    setCorrectAnswersCount: metrics.setCorrectAnswersCount,
    setWrongAnswersCount: metrics.setWrongAnswersCount,
    cookDurationSec: shiftMeta.upgradeEffects.cookDurationSec,
    floorStateRef,
    commitFloorState,
    activeMenuSource: floorCtrl.activeMenuSource,
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    setSelectedSlotIndex: floorCtrl.setSelectedSlotIndex,
    isPhoneMenuOpen: floorCtrl.isPhoneMenuOpen,
    setIsPhoneMenuOpen: floorCtrl.setIsPhoneMenuOpen,
    activeSlot: floorCtrl.activeSlot,
    activeParty: floorCtrl.activeParty,
    activePhoneCall: floorState.activePhoneCall,
    activeTicketQuestion: floorCtrl.activeTicketQuestion,
    isMenuOpen: floorCtrl.isMenuOpen,
    discoveredIdsRef: metrics.discoveredIdsRef,
    tipsBalance: progress.tips,
    onSpendTips: metrics.handleSpendTips,
    revealTokens: progress.revealTokens,
    onSpendRevealToken: handleSpendRevealToken,
    isPracticeMode,
    onAddDiscoveredWords: metrics.handleWordsCaptured,
    onRecordWrongQuestion: metrics.handleRecordWrong,
    onRecordInspectorPriorityQuestion: metrics.handleRecordInspectorPriorityWrong,
    onRemoveWrongQuestion: metrics.handleRemoveWrong,
    onRecordShiftMistake: metrics.handleRecordShiftMistake,
    onTriggerComboBurst: metrics.handleTriggerComboBurst,
    currentShiftNumber: shiftMeta.effectiveLevelConfig.levelNumber,
    onRecordWordSrs: metrics.handleRecordWordSrs,
    onEmitQuestEvents: stableOnEmitQuestEvents,
    onObjectiveAnswerOutcome: handleObjectiveAnswerOutcome,
  });

  const autoFillHandlers = wireCampaignAutoFillCallbacks({
    floorStateRef,
    commitFloorState,
    setCorrectAnswersCount: metrics.setCorrectAnswersCount,
    setScore: metrics.setScore,
    setShiftTipsEarned: metrics.setShiftTipsEarned,
    setIsWiringModalOpen: floorCtrl.setIsWiringModalOpen,
    tipMultiplier: shiftMeta.upgradeEffects.tipMultiplier,
    finalizePartyOrder: ticketCtrl.finalizePartyOrder,
    finalizePhoneOrder: ticketCtrl.finalizePhoneOrder,
  });
  autoFillSlotHandlerRef.current = autoFillHandlers.autoFillSlot;
  autoFillPhoneHandlerRef.current = autoFillHandlers.autoFillPhone;
  autoResolveOutageHandlerRef.current = autoFillHandlers.autoResolveOutage;

  const lifecycle = useShiftLifecycle({
    screen,
    setScreen,
    shiftStatus,
    setShiftStatus,
    currentLevel,
    effectiveLevelConfig: shiftMeta.effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    setSelectedDifficulty,
    activeHeartIntervalSec,
    setActiveHeartIntervalSec,
    progress,
    setProgress,
    playtestMode: playtest.playtestMode,
    expertScore: shiftMeta.shiftProfile.expertScore,
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex: floorCtrl.selectedSlotIndex,
    setSelectedSlotIndex: floorCtrl.setSelectedSlotIndex,
    isPhoneMenuOpen: floorCtrl.isPhoneMenuOpen,
    setIsPhoneMenuOpen: floorCtrl.setIsPhoneMenuOpen,
    resetFloorSelectionForNewShift: floorCtrl.resetFloorSelectionForNewShift,
    resetTicketInputState: ticketCtrl.resetTicketInputState,
    partyFactoryCtx,
    createWaitingParty,
    partyCounterRef,
    prevAngryCountRef,
    victoryRecordedRef,
    rngRef,
    shiftTrackerRef,
    scoreRef: metrics.scoreRef,
    tipsEarnedRef: metrics.tipsEarnedRef,
    setCapturedAlmanacItems: metrics.setCapturedAlmanacItems,
    setSessionNewWordsCount: metrics.setSessionNewWordsCount,
    setCustomersServed: metrics.setCustomersServed,
    setDailyTotalParties: metrics.setDailyTotalParties,
    setScore: metrics.setScore,
    setShiftTipsEarned: metrics.setShiftTipsEarned,
    setCombo: metrics.setCombo,
    setMaxCombo: metrics.setMaxCombo,
    setCorrectAnswersCount: metrics.setCorrectAnswersCount,
    setWrongAnswersCount: metrics.setWrongAnswersCount,
    setShowServerIntro,
    setIsPreShiftTutorial,
    setIsTutorialOpen,
    setHasViewedShiftGuide,
    setShiftMistakes: metrics.setShiftMistakes,
    setQuizComboBurst: metrics.setQuizComboBurst,
    setCurrentOst: audio.setCurrentOst,
    wrongAnswersCount: metrics.wrongAnswersCount,
    shiftObjective,
    setShiftObjective,
    setGameOverReason,
    setCalmBellUsedThisShift,
    isPracticeMode,
    setIsPracticeMode,
    runBlackTransition,
  });

  const handlePurchaseUpgrade = useCallback(
    (upgradeId: BistroUpgradeId) => setProgress((prev) => purchaseUpgrade(prev, upgradeId)),
    [setProgress]
  );
  const handleSetActiveUpgradeLevel = useCallback(
    (upgradeId: BistroUpgradeId, level: number) =>
      setProgress((prev) => setUpgradeActiveLevel(prev, upgradeId, level)),
    [setProgress]
  );

  const handleSkipStartingPeriod = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.startingPeriodSec <= 0) return;
    soundFX.playUiClick();
    commitFloorState({ ...prev, startingPeriodSec: 0.001 });
  }, [floorStateRef, commitFloorState]);

  const shiftContextValue = buildShiftContextValueFromController(
    floorCtrl,
    shiftMeta.upgradeEffects.drinkCooldownSec,
    handleSkipStartingPeriod
  );

  const stagePropsArgs = {
    shiftStatus,
    setShiftStatus,
    showServerIntro,
    setShowServerIntro,
    isTutorialOpen,
    setIsTutorialOpen,
    isPreShiftTutorial,
    setIsPreShiftTutorial,
    quizComboBurst: metrics.quizComboBurst,
    shiftMistakes: metrics.shiftMistakes,
    customSession,
    setCustomSession,
    currentLevel,
    setCurrentLevel,
    selectedDifficulty,
    progress,
    campaignRoomSize,
    campaignCustomizationExtra,
    isMobileViewport,
    playtest,
    shiftMeta,
    liveMeta,
    floorCtrl,
    ticketCtrl,
    audio,
    lifecycle,
    capturedAlmanacItems: metrics.capturedAlmanacItems,
    customersServed: metrics.customersServed,
    dailyTotalParties: metrics.dailyTotalParties,
    score: metrics.score,
    setScore: metrics.setScore,
    shiftTipsEarned: metrics.shiftTipsEarned,
    setShiftTipsEarned: metrics.setShiftTipsEarned,
    combo: metrics.combo,
    maxCombo: metrics.maxCombo,
    sessionNewWordsCount: metrics.sessionNewWordsCount,
    correctAnswersCount: metrics.correctAnswersCount,
    wrongAnswersCount: metrics.wrongAnswersCount,
    setProgress,
    shiftObjective,
    gameOverReason,
    calmBellCount: progress.boosters.calm_bell || 0,
    calmBellUsedThisShift,
    onUseCalmBell: handleUseCalmBell,
    isPracticeMode,
    onEnablePracticeMode: handleEnablePracticeMode,
    navigateWithTransition,
  };
  const stableStageCallbacks = useStableCampaignStageCallbacks(stagePropsArgs);
  const playingStageProps = buildCampaignStageProps(stagePropsArgs, stableStageCallbacks);

  return {
    currentLevel,
    setCurrentLevel,
    selectedDifficulty,
    setSelectedDifficulty,
    setCustomSession,
    audio,
    startNewShift: lifecycle.startNewShift,
    handlePurchaseUpgrade,
    handleSetActiveUpgradeLevel,
    shiftContextValue,
    playingStageProps,
  };
}
