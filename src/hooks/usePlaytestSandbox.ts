import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng } from '../engine/tableProgression';
import { PendingPartySpec } from '../engine/floorSimHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
} from '../engine/shiftInitialization';
import { ShiftSessionTracker } from '../engine/shiftSession';
import { getUpgradeEffects, loadProgressState } from '../utils/progressStorage';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import type { RoomEditorStore } from '../state/editor/roomEditorStore';
import { useShiftFloorController } from './useShiftFloorController';
import { useOrderTicketController } from './useOrderTicketController';
import { usePlaytestDebugActions } from './usePlaytestDebugActions';
import {
  buildPlaytestHintText,
  computePlaytestProgressMetrics,
  derivePlaytestSandboxFlags,
  executePlaytestSandboxReset,
} from './playtestSandboxResetHelper';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import { StudioRenderer } from '../components/diorama2d/viewer/dioramaViewerFixtures';
import {
  CustomerParty,
  CustomPracticeSession,
  LevelConfig,
  TicketQuestion,
} from '../types/game';

const NOOP = () => {};

interface UsePlaytestSandboxParams {
  renderer: StudioRenderer;
  effectiveRoomSize: DioramaRoomSize;
  customLayoutRef?: React.MutableRefObject<CustomRoomLayout | null>;
  customizationExtraRef?: React.MutableRefObject<RoomCustomizationExtra | null>;
  editorStore?: RoomEditorStore;
  worldNumber: number;
  levelNumber: number;
  stageInWorld: number;
  isExperimental: boolean;
  showAllStations: boolean;
  infPatience: boolean;
  autoFillOrders: boolean;
  simSpeed: 1 | 2;
  allowOrbitInspect: boolean;
  isPausedExternally: boolean;
  isMobileViewportRef: React.MutableRefObject<boolean>;
  onResetRoomLayout: (size: DioramaRoomSize) => void;
  onResetCustomization?: () => void;
  skipNextAutoResetRef?: React.MutableRefObject<boolean>;
}

export function usePlaytestSandbox({
  renderer,
  effectiveRoomSize,
  customLayoutRef,
  customizationExtraRef,
  editorStore,
  worldNumber,
  levelNumber,
  stageInWorld,
  isExperimental,
  showAllStations,
  infPatience,
  autoFillOrders,
  simSpeed,
  allowOrbitInspect,
  isPausedExternally,
  isMobileViewportRef,
  onResetRoomLayout,
  onResetCustomization,
  skipNextAutoResetRef,
}: UsePlaytestSandboxParams) {
  const onResetRoomLayoutRef = useRef(onResetRoomLayout);
  onResetRoomLayoutRef.current = onResetRoomLayout;
  const onResetCustomizationRef = useRef(onResetCustomization);
  onResetCustomizationRef.current = onResetCustomization;

  const progressSnapshot = useMemo(() => loadProgressState(), []);
  const upgradeEffects = useMemo(
    () => getUpgradeEffects(progressSnapshot.activeUpgrades),
    [progressSnapshot.activeUpgrades]
  );

  const flags = useMemo(
    () => derivePlaytestSandboxFlags({ levelNumber, showAllStations, upgradeEffects }),
    [levelNumber, showAllStations, upgradeEffects]
  );
  const {
    selectedDifficulty,
    playtestLevelConfig,
    difficultyProfile,
    activeHeartIntervalSec,
    hasElectricityPanel,
    hasPhoneOrders,
    hasDrinkCooler,
    hasPodium,
    hasVinylPlayer,
    hasDessertStand,
    hasTapasStand,
  } = flags;

  const [ptScore, setPtScore] = useState<number>(0);
  const [ptTips, setPtTips] = useState<number>(0);
  const [ptServed, setPtServed] = useState<number>(0);
  const [dailyTotalParties, setDailyTotalParties] = useState<number>(30);
  const [ptCombo, setPtCombo] = useState<number>(1);
  const [, setPtMaxCombo] = useState<number>(1);
  const [, setPtCorrect] = useState<number>(0);
  const [, setPtWrong] = useState<number>(0);
  const [ptShiftStatus, setPtShiftStatus] = useState<
    'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER'
  >('PLAYING');
  const [ptShowServerIntro, setPtShowServerIntro] = useState<boolean>(false);
  const [ptIsTutorialOpen, setPtIsTutorialOpen] = useState<boolean>(false);
  const [ptIsPreShiftTutorial, setPtIsPreShiftTutorial] = useState<boolean>(false);

  const scoreRef = useRef<number>(0);
  scoreRef.current = ptScore;
  const partyCounterRef = useRef<number>(1);
  const rngRef = useRef<() => number>(createSeededRng(404));
  const discoveredIdsRef = useRef<string[]>(progressSnapshot.discoveredWordIds);
  const wrongQuestionsRef = useRef<TicketQuestion[]>(progressSnapshot.wrongQuestions);
  const shiftTrackerRef = useRef<ShiftSessionTracker | null>(null);

  const partyFactoryCtx = useMemo<PartyFactoryContext>(
    () => ({
      nextPartyNumber: () => {
        const n = partyCounterRef.current;
        partyCounterRef.current += 1;
        return n;
      },
      practiceFilter: 'MIXED',
      getDiscoveredWordIds: () => discoveredIdsRef.current,
      getWrongQuestions: () => wrongQuestionsRef.current,
      getShiftTracker: () => shiftTrackerRef.current,
    }),
    []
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
    (levelToUse: LevelConfig, heartIntervalSec: number, rng: () => number) =>
      buildIncomingPhoneCallEntity(partyFactoryCtx, levelToUse, heartIntervalSec, rng),
    [partyFactoryCtx]
  );

  const finalizePartyOrderRef = useRef<(slotIdx: number) => void>(() => {});
  const finalizePhoneOrderRef = useRef<() => void>(() => {});

  const handleAddScore = useCallback((delta: number) => {
    setPtScore((prev) => Math.max(0, prev + delta));
  }, []);
  const handleAddTips = useCallback((delta: number) => {
    setPtTips((prev) => Math.max(0, prev + delta));
  }, []);
  const handleAddServed = useCallback((delta: number) => {
    setPtServed((prev) => prev + delta);
  }, []);
  const handleSubtractDaily = useCallback((delta: number) => {
    setDailyTotalParties((n) => Math.max(1, n - delta));
  }, []);
  const handleAutoFillOrderSlot = useCallback((slotIdx: number) => {
    finalizePartyOrderRef.current(slotIdx);
  }, []);
  const handleAutoFillPhoneOrder = useCallback(() => {
    finalizePhoneOrderRef.current();
  }, []);

  const floorController = useShiftFloorController({
    roomSize: effectiveRoomSize,
    customLayoutRef,
    customizationExtraRef,
    screen: 'PLAYING',
    shiftStatus: isPausedExternally ? 'PAUSED' : ptShiftStatus,
    isTutorialOpen: ptIsTutorialOpen,
    showServerIntro: ptShowServerIntro,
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
    effectiveLevelConfig: playtestLevelConfig,
    customSession: null,
    selectedDifficulty,
    spawnIntervalMs: 7600,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore: handleAddScore,
    onAddTips: handleAddTips,
    onAddServed: handleAddServed,
    onSubtractDailyParties: handleSubtractDaily,
    infinitePatience: infPatience,
    simSpeedMultiplier: simSpeed,
    autoFillOrders,
    onAutoFillOrderSlot: handleAutoFillOrderSlot,
    onAutoFillPhoneOrder: handleAutoFillPhoneOrder,
    compactTableFront: renderer === 'THREE_D',
  });

  const {
    floorState, floorStateRef, commitFloorState, selectedSlotIndex, setSelectedSlotIndex,
    isPhoneMenuOpen, setIsPhoneMenuOpen, isDrinkArmed, isDessertArmed, isTapasArmed,
    isStylistArmed, setIsWiringModalOpen, activeSlot, activeParty, activeMenuSource,
    activeTicketQuestion, isMenuOpen, resetFloorSelectionForNewShift,
  } = floorController;

  const ticketController = useOrderTicketController({
    roomSize: effectiveRoomSize, customLayoutRef, screen: 'PLAYING', shiftStatus: ptShiftStatus,
    setShiftStatus: setPtShiftStatus, showServerIntro: ptShowServerIntro,
    setShowServerIntro: setPtShowServerIntro, isTutorialOpen: ptIsTutorialOpen,
    setIsTutorialOpen: setPtIsTutorialOpen, isPreShiftTutorial: ptIsPreShiftTutorial,
    setIsPreShiftTutorial: setPtIsPreShiftTutorial, shiftHasNewMaterial: false,
    combo: ptCombo, setCombo: setPtCombo, setMaxCombo: setPtMaxCombo, setScore: setPtScore,
    scoreRef, setCorrectAnswersCount: setPtCorrect, setWrongAnswersCount: setPtWrong,
    cookDurationSec: upgradeEffects.cookDurationSec, floorStateRef, commitFloorState,
    activeMenuSource, selectedSlotIndex, setSelectedSlotIndex, isPhoneMenuOpen,
    setIsPhoneMenuOpen, activeSlot, activeParty, activePhoneCall: floorState.activePhoneCall,
    activeTicketQuestion, isMenuOpen, discoveredIdsRef,
    onAddDiscoveredWords: NOOP, onRecordWrongQuestion: NOOP, onRemoveWrongQuestion: NOOP,
  });

  finalizePartyOrderRef.current = (slotIdx: number) => {
    const slot = floorStateRef.current.slots[slotIdx];
    if (
      slot?.state === 'OCCUPIED' &&
      slot.party &&
      slot.party.phase === 'READY_TO_ORDER' &&
      slot.party.orderStatus === 'WAITING_ORDER' &&
      slot.party.question
    ) {
      setPtCorrect((c) => c + 1);
      ticketController.finalizePartyOrder(slot.party.question, slotIdx, slot.party);
    }
  };
  finalizePhoneOrderRef.current = () => {
    const call = floorStateRef.current.activePhoneCall;
    if (call && call.stage === 'ANSWERED' && call.question) {
      setPtCorrect((c) => c + 1);
      ticketController.finalizePhoneOrder(call.question, call);
    }
  };

  const resetPlaytestFloor = useCallback(() => {
    partyCounterRef.current = 1;
    const { freshState, rng, tracker } = executePlaytestSandboxReset({
      effectiveRoomSize,
      customLayoutRef,
      customizationExtraRef,
      editorStore,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      playtestLevelConfig,
      difficultyTargetWeight: difficultyProfile.targetWeight,
      activeHeartIntervalSec,
      createWaitingParty,
      onResetRoomLayout: (sz) => onResetRoomLayoutRef.current(sz),
      onResetCustomization: () => onResetCustomizationRef.current?.(),
    });
    rngRef.current = rng;
    shiftTrackerRef.current = tracker;

    resetFloorSelectionForNewShift();
    ticketController.resetTicketInputState();
    commitFloorState(freshState);
    setDailyTotalParties(freshState.totalTableParties);
    setPtScore(0);
    setPtTips(0);
    setPtServed(0);
    setPtCombo(1);
    setPtMaxCombo(1);
    setPtCorrect(0);
    setPtWrong(0);
    setPtShiftStatus('PLAYING');
  }, [
    effectiveRoomSize,
    customLayoutRef,
    customizationExtraRef,
    editorStore,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    playtestLevelConfig,
    difficultyProfile.targetWeight,
    activeHeartIntervalSec,
    createWaitingParty,
    resetFloorSelectionForNewShift,
    ticketController.resetTicketInputState,
    commitFloorState,
  ]);

  useEffect(() => {
    if (skipNextAutoResetRef?.current) {
      skipNextAutoResetRef.current = false;
      return;
    }
    resetPlaytestFloor();
  }, [resetPlaytestFloor, skipNextAutoResetRef]);

  const debugActions = usePlaytestDebugActions({
    floorStateRef,
    commitFloorState,
    rngRef,
    playtestLevelConfig,
    activeHeartIntervalSec,
    createWaitingParty,
    createIncomingPhoneCall,
    setIsWiringModalOpen,
  });

  const metrics = computePlaytestProgressMetrics({
    floorState,
    drinkCooldownSec: upgradeEffects.drinkCooldownSec,
    ptScore,
    expertScore: difficultyProfile.expertScore,
  });

  const playtestHintText = useMemo(
    () =>
      buildPlaytestHintText({
        renderer,
        allowOrbitInspect,
        floorState,
        isStylistArmed,
        isDrinkArmed,
        isDessertArmed,
        isTapasArmed,
      }),
    [
      renderer,
      allowOrbitInspect,
      floorState,
      isStylistArmed,
      isDrinkArmed,
      isDessertArmed,
      isTapasArmed,
    ]
  );

  return {
    progressSnapshot,
    upgradeEffects,
    playtestLevelConfig,
    selectedDifficulty,
    floorController,
    ticketController,
    ptScore,
    setPtScore,
    ptTips,
    setPtTips,
    ptServed,
    dailyTotalParties,
    ptCombo,
    ptShiftStatus,
    setPtShiftStatus,
    ...metrics,
    hasElectricityPanel,
    hasPhoneOrders,
    hasDrinkCooler,
    hasPodium,
    hasVinylPlayer,
    hasDessertStand,
    hasTapasStand,
    playtestHintText,
    resetPlaytestFloor,
    ...debugActions,
  };
}
