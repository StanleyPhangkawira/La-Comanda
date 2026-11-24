import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAMPAIGN_LEVELS, getDifficultyProfile } from '../data/curriculum';
import { createSeededRng } from '../engine/tableProgression';
import {
  FloorSimState,
  PODIUM_RECHARGE_SEC,
  PendingPartySpec,
} from '../engine/floorSimHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
} from '../engine/shiftInitialization';
import { ShiftSessionTracker, createShiftSessionTracker } from '../engine/shiftSession';
import { getUpgradeEffects, loadProgressState } from '../utils/progressStorage';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import { useShiftFloorController } from './useShiftFloorController';
import { useOrderTicketController } from './useOrderTicketController';
import { usePlaytestDebugActions } from './usePlaytestDebugActions';
import { buildPlaytestResetState } from './playtestResetBuilder';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import { StudioRenderer } from '../components/diorama2d/viewer/dioramaViewerFixtures';
import {
  CustomerParty,
  CustomPracticeSession,
  LevelConfig,
  StarDifficulty,
  TicketQuestion,
} from '../types/game';

const NOOP = () => {};

interface UsePlaytestSandboxParams {
  renderer: StudioRenderer;
  effectiveRoomSize: DioramaRoomSize;
  customLayoutRef?: React.RefObject<CustomRoomLayout | null>;
  customizationExtraRef?: React.RefObject<RoomCustomizationExtra | null>;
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
  skipNextAutoResetRef?: React.MutableRefObject<boolean>;
}

export function usePlaytestSandbox({
  renderer,
  effectiveRoomSize,
  customLayoutRef,
  customizationExtraRef,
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
  skipNextAutoResetRef,
}: UsePlaytestSandboxParams) {
  const onResetRoomLayoutRef = useRef(onResetRoomLayout);
  onResetRoomLayoutRef.current = onResetRoomLayout;

  const selectedDifficulty: StarDifficulty = 2;
  const progressSnapshot = useMemo(() => loadProgressState(), []);
  const upgradeEffects = useMemo(
    () => getUpgradeEffects(progressSnapshot.activeUpgrades),
    [progressSnapshot.activeUpgrades]
  );

  const playtestLevelConfig: LevelConfig = useMemo(() => {
    const idx = Math.min(CAMPAIGN_LEVELS.length - 1, Math.max(0, levelNumber - 1));
    return CAMPAIGN_LEVELS[idx] ?? CAMPAIGN_LEVELS[0];
  }, [levelNumber]);

  const difficultyProfile = useMemo(
    () => getDifficultyProfile(playtestLevelConfig, selectedDifficulty),
    [playtestLevelConfig, selectedDifficulty]
  );
  const activeHeartIntervalSec = useMemo(
    () => Math.max(5, difficultyProfile.heartLossSeconds + upgradeEffects.extraHeartIntervalSec),
    [difficultyProfile.heartLossSeconds, upgradeEffects.extraHeartIntervalSec]
  );

  const hasElectricityPanel = showAllStations || levelNumber >= 5;
  const hasPhoneOrders = showAllStations || levelNumber >= 7;
  const hasDrinkCooler =
    showAllStations || upgradeEffects.coolerUnlockedFromStart || levelNumber >= 11;
  const hasPodium = showAllStations || levelNumber >= 26;
  const hasVinylPlayer = showAllStations || levelNumber >= 34;
  const hasDessertStand = showAllStations || levelNumber >= 41;
  const hasTapasStand = showAllStations || levelNumber >= 55;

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
  } = floorController;

  const ticketController = useOrderTicketController({
    roomSize: effectiveRoomSize,
    customLayoutRef,
    screen: 'PLAYING',
    shiftStatus: ptShiftStatus,
    setShiftStatus: setPtShiftStatus,
    showServerIntro: ptShowServerIntro,
    setShowServerIntro: setPtShowServerIntro,
    isTutorialOpen: ptIsTutorialOpen,
    setIsTutorialOpen: setPtIsTutorialOpen,
    isPreShiftTutorial: ptIsPreShiftTutorial,
    setIsPreShiftTutorial: setPtIsPreShiftTutorial,
    shiftHasNewMaterial: false,
    combo: ptCombo,
    setCombo: setPtCombo,
    setMaxCombo: setPtMaxCombo,
    setScore: setPtScore,
    scoreRef,
    setCorrectAnswersCount: setPtCorrect,
    setWrongAnswersCount: setPtWrong,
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
    onAddDiscoveredWords: NOOP,
    onRecordWrongQuestion: NOOP,
    onRemoveWrongQuestion: NOOP,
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
    onResetRoomLayoutRef.current(effectiveRoomSize);

    const seed = 700 + levelNumber * 17 + (effectiveRoomSize === 'EXPANDED' ? 99 : 0);
    const rng = createSeededRng(seed);
    rngRef.current = rng;
    partyCounterRef.current = 1;

    shiftTrackerRef.current = createShiftSessionTracker(
      playtestLevelConfig,
      28,
      null,
      difficultyProfile.targetWeight,
      null
    );

    const freshState = buildPlaytestResetState({
      effectiveRoomSize,
      customLayout: customLayoutRef?.current ?? null,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      playtestLevelConfig,
      activeHeartIntervalSec,
      rng,
      createWaitingParty,
    });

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

  const {
    handleSpawnGuest,
    handlePopulateDemoGuests,
    handleFastCook,
    handleTriggerPhone,
    handleToggleOutage,
    handleBusAll,
  } = usePlaytestDebugActions({
    floorStateRef,
    commitFloorState,
    rngRef,
    playtestLevelConfig,
    activeHeartIntervalSec,
    createWaitingParty,
    createIncomingPhoneCall,
    setIsWiringModalOpen,
  });

  const coolerCooldownProgress = floorState.coolerReady
    ? 100
    : Math.max(
        0,
        Math.min(
          100,
          ((upgradeEffects.drinkCooldownSec - floorState.coolerCooldownSec) /
            Math.max(0.5, upgradeEffects.drinkCooldownSec)) *
            100
        )
      );
  const podiumCooldownProgress = floorState.podiumReady
    ? 100
    : Math.max(
        0,
        Math.min(
          100,
          ((PODIUM_RECHARGE_SEC - floorState.podiumCooldownSec) / PODIUM_RECHARGE_SEC) * 100
        )
      );

  const expertScore = difficultyProfile.expertScore;
  const isExpertAchieved = ptScore >= expertScore;
  const expertProgressPct = Math.min(100, Math.round((ptScore / Math.max(1, expertScore)) * 100));
  const hasIncomingCustomers =
    floorState.pendingParties.length > 0 || floorState.pendingPhoneCalls > 0;

  const playtestHintText = useMemo(() => {
    if (renderer === 'THREE_D' && allowOrbitInspect) {
      return '3D Orbit Active — Drag to rotate, scroll to zoom, or toggle Cam: Locked to interact';
    }
    if (floorState.electricityOutage) {
      return 'Power Outage — Click the Breaker Panel to restore power';
    }
    if (isStylistArmed) return 'Stylist Armed — Click or drag onto any empty table to decorate';
    if (isDrinkArmed || floorState.server.carryingDrink) {
      return 'Drink Armed — Click or drag onto any guest or waiting party';
    }
    if (isDessertArmed || floorState.server.carryingDessert) {
      return 'Dessert Armed — Click or drag onto a table craving dessert';
    }
    if (isTapasArmed || floorState.server.carryingTapas) {
      return 'Tapas Armed — Click or drag onto a table craving tapas';
    }
    if (floorState.server.heldTrays.some((t) => t.targetType === 'PACKAGING')) {
      return 'Takeout Tray Held — Click the Packaging Table to wrap & collect';
    }
    if (floorState.server.heldTrays.length > 0) {
      return `Holding ${floorState.server.heldTrays.map((t) => `T${t.tableNumber}`).join(', ')} — Click matching table to serve`;
    }
    return null;
  }, [
    renderer,
    allowOrbitInspect,
    floorState.electricityOutage,
    floorState.server.carryingDrink,
    floorState.server.carryingDessert,
    floorState.server.carryingTapas,
    floorState.server.heldTrays,
    isStylistArmed,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
  ]);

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
    coolerCooldownProgress,
    podiumCooldownProgress,
    expertScore,
    isExpertAchieved,
    expertProgressPct,
    hasIncomingCustomers,
    hasElectricityPanel,
    hasPhoneOrders,
    hasDrinkCooler,
    hasPodium,
    hasVinylPlayer,
    hasDessertStand,
    hasTapasStand,
    playtestHintText,
    resetPlaytestFloor,
    handleSpawnGuest,
    handlePopulateDemoGuests,
    handleFastCook,
    handleTriggerPhone,
    handleToggleOutage,
    handleBusAll,
  };
}
