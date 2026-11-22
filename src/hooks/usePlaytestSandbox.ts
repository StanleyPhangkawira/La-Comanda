import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAMPAIGN_LEVELS, getDifficultyProfile } from '../data/curriculum';
import {
  buildInitialTableSlots,
  createInitialSeatedSlots,
  createSeededRng,
} from '../engine/tableProgression';
import { hasIndoorPatioForLevel } from '../engine/worldMechanics';
import {
  FloorSimState,
  PendingPartySpec,
  PODIUM_RECHARGE_SEC,
  VINYL_MAX_USES_PER_SHIFT,
  createInitialChef,
  createInitialPassSlots,
  createInitialServer,
} from '../engine/floorSimHelpers';
import {
  PartyFactoryContext,
  buildIncomingPhoneCallEntity,
  buildWaitingPartyEntity,
} from '../engine/shiftInitialization';
import { ShiftSessionTracker, createShiftSessionTracker } from '../engine/shiftSession';
import { getUpgradeEffects, loadProgressState } from '../utils/progressStorage';
import { useShiftFloorController } from './useShiftFloorController';
import { useOrderTicketController } from './useOrderTicketController';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import { getPlaytestCapacities, StudioRenderer } from '../components/diorama2d/viewer/dioramaViewerFixtures';
import { soundFX } from '../utils/sound';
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
}

export function usePlaytestSandbox({
  renderer,
  effectiveRoomSize,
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

    const capacities = getPlaytestCapacities(
      effectiveRoomSize,
      stageInWorld,
      worldNumber,
      isExperimental
    );
    const baseSlots = buildInitialTableSlots(capacities, {
      levelNumber,
      roomSize: effectiveRoomSize,
      isCustomSession: isExperimental,
    });
    const maxCap = Math.max(...capacities, 2);

    const starterCap = baseSlots[0]?.capacity ?? 2;
    const starterParty = createWaitingParty(
      { size: Math.min(2, starterCap), weightTier: 3 },
      playtestLevelConfig,
      null,
      activeHeartIntervalSec,
      rng
    );
    starterParty.phase = 'READY_TO_ORDER';
    starterParty.orderStatus = 'WAITING_ORDER';
    starterParty.seatedSlots = createInitialSeatedSlots(starterParty.customers, starterCap);

    const seededSlots = baseSlots.map((slot, idx) =>
      idx === 0 ? { ...slot, state: 'OCCUPIED' as const, party: starterParty } : slot
    );

    const w1 = createWaitingParty(
      { size: Math.min(2, maxCap), weightTier: 3 },
      playtestLevelConfig,
      null,
      activeHeartIntervalSec,
      rng
    );
    const w2 = createWaitingParty(
      { size: Math.min(4, maxCap), weightTier: 3 },
      playtestLevelConfig,
      null,
      activeHeartIntervalSec,
      rng
    );

    const sizePool =
      maxCap >= 6 ? [1, 2, 2, 3, 4, 4, 6] : maxCap >= 4 ? [1, 2, 2, 3, 4] : [1, 2];
    const pendingParties: PendingPartySpec[] = Array.from({ length: 28 }, (_, i) => ({
      size: sizePool[(i + Math.floor(rng() * sizePool.length)) % sizePool.length],
      weightTier: i % 5 === 0 ? 5 : 3,
      isCritic: i % 9 === 4,
    }));

    const enablePatio =
      effectiveRoomSize === 'EXPANDED' && hasIndoorPatioForLevel(levelNumber, isExperimental);

    const freshState: FloorSimState = {
      slots: seededSlots,
      waitingQueue: [w1, w2],
      pendingParties,
      spawnTimerSec: 4.5,
      startingPeriodSec: 0,
      angryDepartures: 0,
      coolerReady: true,
      coolerCooldownSec: 0,
      podiumReady: true,
      podiumCooldownSec: 0,
      podiumActiveSec: 0,
      vinylUsesRemaining: VINYL_MAX_USES_PER_SHIFT,
      vinylActiveSec: 0,
      vinylCooldownSec: 0,
      stylistAvailable: true,
      stylistUsedCount: 0,
      stylistMaxPerShift: seededSlots.length,
      stylistRespawnSec: 0,
      stylistTargetFinishSec: 180,
      elapsedShiftSec: 0,
      server: createInitialServer(effectiveRoomSize),
      chef: createInitialChef(effectiveRoomSize),
      passSlots: createInitialPassSlots(),
      actionChain: { type: null, count: 0, visibleSec: 0 },
      lastSeatColor: null,
      colorChainCount: 0,
      floatingPopups: [],
      smokePuffs: [],
      floorTapRing: null,
      electricityOutage: false,
      electricityTriggered: true,
      electricityTriggerParty: 99,
      electricityTriggerDelaySec: 999,
      totalTableParties: pendingParties.length + 3,
      activePhoneCall: null,
      packagingSlot: null,
      pendingPhoneCalls: 0,
      phoneTriggerMilestones: [],
      hasIndoorPatio: enablePatio,
      patioWeather: 'CLEAR',
      patioWeatherTimerSec: enablePatio ? 9 : 0,
      awningExtendedSec: 0,
      awningCooldownSec: 0,
    };

    resetFloorSelectionForNewShift();
    ticketController.resetTicketInputState();
    commitFloorState(freshState);
    setDailyTotalParties(pendingParties.length + 3);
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
    resetPlaytestFloor();
  }, [resetPlaytestFloor]);

  const handleSpawnGuest = useCallback(
    (count = 1) => {
      const prev = floorStateRef.current;
      const maxCap = Math.max(...prev.slots.map((s) => s.capacity), 2);
      const freeSlots = Math.max(0, 6 - prev.waitingQueue.length);
      const toAdd = Math.min(count, freeSlots);
      if (toAdd <= 0) return;

      soundFX.playGuestArrive();
      const sizePool =
        maxCap >= 6 ? [1, 2, 2, 3, 4, 4, 6] : maxCap >= 4 ? [1, 2, 2, 3, 4] : [1, 2];
      const added: CustomerParty[] = [];
      for (let i = 0; i < toAdd; i++) {
        const size = sizePool[Math.floor(rngRef.current() * sizePool.length)];
        added.push(
          createWaitingParty(
            { size, weightTier: 3 },
            playtestLevelConfig,
            null,
            activeHeartIntervalSec,
            rngRef.current
          )
        );
      }
      commitFloorState({
        ...prev,
        waitingQueue: [...prev.waitingQueue, ...added],
      });
    },
    [floorStateRef, createWaitingParty, playtestLevelConfig, activeHeartIntervalSec, commitFloorState]
  );

  const handlePopulateDemoGuests = useCallback(() => {
    const prev = floorStateRef.current;
    let filledAny = false;
    const nextSlots = prev.slots.map((slot, idx) => {
      if (slot.state !== 'EMPTY') return slot;
      filledAny = true;
      const party = createWaitingParty(
        { size: Math.min(slot.capacity, idx % 2 === 0 ? slot.capacity : 2), weightTier: 3 },
        playtestLevelConfig,
        null,
        activeHeartIntervalSec,
        rngRef.current
      );
      party.phase = idx % 2 === 0 ? 'EATING' : 'READY_TO_ORDER';
      party.orderStatus = idx % 2 === 0 ? 'SERVED' : 'WAITING_ORDER';
      party.phaseTimerSec = 5.5;
      party.phaseTotalSec = 6.75;
      party.seatedSlots = createInitialSeatedSlots(party.customers, slot.capacity);
      return { ...slot, state: 'OCCUPIED' as const, party };
    });
    if (filledAny) {
      soundFX.playGuestArrive();
      commitFloorState({ ...prev, slots: nextSlots });
    }
  }, [floorStateRef, createWaitingParty, playtestLevelConfig, activeHeartIntervalSec, commitFloorState]);

  const handleFastCook = useCallback(() => {
    const prev = floorStateRef.current;
    soundFX.playKitchenReady();
    commitFloorState({
      ...prev,
      chef: {
        ...prev.chef,
        activeOrder: prev.chef.activeOrder
          ? { ...prev.chef.activeOrder, remainingCookSec: 0.01 }
          : null,
        orderQueue: prev.chef.orderQueue.map((t) => ({
          ...t,
          remainingCookSec: 0.01,
        })),
      },
    });
  }, [floorStateRef, commitFloorState]);

  const handleTriggerPhone = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.activePhoneCall) return;
    soundFX.playPhoneRing();
    const call = createIncomingPhoneCall(
      playtestLevelConfig,
      activeHeartIntervalSec,
      rngRef.current
    );
    commitFloorState({ ...prev, activePhoneCall: call });
  }, [
    floorStateRef,
    createIncomingPhoneCall,
    playtestLevelConfig,
    activeHeartIntervalSec,
    commitFloorState,
  ]);

  const handleToggleOutage = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.electricityOutage) {
      soundFX.playPowerRestore();
      setIsWiringModalOpen(false);
      commitFloorState({ ...prev, electricityOutage: false });
    } else {
      soundFX.playPowerOutage();
      commitFloorState({ ...prev, electricityOutage: true, electricityTriggered: true });
    }
  }, [floorStateRef, commitFloorState, setIsWiringModalOpen]);

  const handleBusAll = useCallback(() => {
    const prev = floorStateRef.current;
    if (!prev.slots.some((s) => s.state === 'DIRTY')) return;
    soundFX.playTableWipe();
    commitFloorState({
      ...prev,
      slots: prev.slots.map((s) =>
        s.state === 'DIRTY' ? { ...s, state: 'EMPTY' as const, party: null } : s
      ),
    });
  }, [floorStateRef, commitFloorState]);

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
