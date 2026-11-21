import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CAMPAIGN_LEVELS, WORLDS, getDifficultyProfile } from '../data/curriculum';
import {
  buildInitialTableSlots,
  createInitialSeatedSlots,
  createSeededRng,
} from '../engine/tableProgression';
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
import { useShiftFloorController } from '../hooks/useShiftFloorController';
import { useOrderTicketController } from '../hooks/useOrderTicketController';
import { useIsMobileViewport } from '../utils/mobileViewport';
import {
  CustomerParty,
  CustomPracticeSession,
  LevelConfig,
  TicketQuestion,
} from '../types/game';
import { DioramaCafeFloor } from './DioramaCafeFloor';
import { OrderTicketDrawer } from './OrderTicketDrawer';
import { ElectricityWiringModal } from './ElectricityWiringModal';
import { PowerOutageOverlay } from './PowerOutageOverlay';
import { Diorama2DThemeSpec } from './diorama2d/diorama2dThemes';
import { DioramaRoomSize } from './diorama2d/dioramaPerspective';
import { soundFX } from '../utils/sound';
import { exportDioramaSvgToPng } from '../utils/dioramaScreenshotExport';
import { DioramaTableEditorBar } from './diorama2d/DioramaTableEditorBar';
import {
  ALL_DIORAMA_THEMES,
  CameraMode,
  FrameGuideMode,
  ViewerMode,
  getPlaytestCapacities,
} from './diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from './diorama2d/viewer/useDioramaRoomEditor';
import { DioramaInspectStage } from './diorama2d/viewer/DioramaInspectStage';
import { DioramaViewerTopBars } from './diorama2d/viewer/DioramaViewerTopBars';
import { DioramaViewerBottomDock } from './diorama2d/viewer/DioramaViewerBottomDock';

interface Diorama2DViewerViewProps {
  onBack: () => void;
}

export const Diorama2DViewerView: React.FC<Diorama2DViewerViewProps> = ({ onBack }) => {
  const isMobileViewport = useIsMobileViewport();
  const isMobileViewportRef = useRef<boolean>(isMobileViewport);
  useEffect(() => {
    isMobileViewportRef.current = isMobileViewport;
  }, [isMobileViewport]);

  const [viewerMode, setViewerMode] = useState<ViewerMode>('PLAYTEST');
  const [themeIdx, setThemeIdx] = useState<number>(WORLDS.length); // Start on Streetside preview
  const [stageInWorld, setStageInWorld] = useState<number>(7);
  const [roomSize, setRoomSize] = useState<DioramaRoomSize>('STANDARD');
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);

  // Playtest optional debug toggles — FULL BASE RULES BY DEFAULT!
  const [infPatience, setInfPatience] = useState<boolean>(false);
  const [autoFillOrders, setAutoFillOrders] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);

  // Playtest AI-Assist Screenshot mode (max zoomout + #000000 backdrop + perspective zone guides)
  const [aiScreenshotMode, setAiScreenshotMode] = useState<boolean>(false);
  const [aiShowLabels, setAiShowLabels] = useState<boolean>(true);
  const [aiExportStatus, setAiExportStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const playtestSvgElRef = useRef<SVGSVGElement | null>(null);
  const handlePlaytestSvgRef = useCallback((el: SVGSVGElement | null) => {
    playtestSvgElRef.current = el;
  }, []);

  // Inspect & shared showcase settings
  const [cameraMode, setCameraMode] = useState<CameraMode>('OVERVIEW');
  const [autoPatrol, setAutoPatrol] = useState<boolean>(true);
  const [exteriorBorder, setExteriorBorder] = useState<boolean>(true);
  const [blackoutBg, setBlackoutBg] = useState<boolean>(false);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const customBgInputRef = useRef<HTMLInputElement | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  customBgUrlRef.current = customBgUrl;
  const [tablePerspective, setTablePerspective] = useState<boolean>(true);
  const [showDemoGuests, setShowDemoGuests] = useState<boolean>(true);
  const [showAllStations, setShowAllStations] = useState<boolean>(true);
  const [stylistDecorated, setStylistDecorated] = useState<boolean>(false);
  const [animateMotion, setAnimateMotion] = useState<boolean>(true);
  const [frameGuide, setFrameGuide] = useState<FrameGuideMode>('OFF');
  const [hasInspectPanOrZoom, setHasInspectPanOrZoom] = useState<boolean>(false);
  const [inspectRecenterSignal, setInspectRecenterSignal] = useState<number>(0);

  // Auto-exit AI-Assist Screenshot when switching away from Playtest
  useEffect(() => {
    if (viewerMode !== 'PLAYTEST' && aiScreenshotMode) {
      setAiScreenshotMode(false);
    }
  }, [viewerMode, aiScreenshotMode]);

  // Escape key exits AI-Assist Screenshot mode cleanly
  useEffect(() => {
    if (!aiScreenshotMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFX.playUiClick();
        setAiScreenshotMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiScreenshotMode]);

  useEffect(() => {
    return () => {
      if (customBgUrlRef.current) {
        URL.revokeObjectURL(customBgUrlRef.current);
      }
    };
  }, []);

  const handleCustomBgFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  }, []);

  const handleClearCustomBg = useCallback(() => {
    soundFX.playUiClick();
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const currentTheme: Diorama2DThemeSpec =
    ALL_DIORAMA_THEMES[themeIdx] || ALL_DIORAMA_THEMES[0];
  const isExperimental = currentTheme.kind === 'EXPERIMENTAL';
  const worldNumber = currentTheme.kind === 'WORLD' ? (currentTheme.worldNumber ?? 1) : 1;
  const levelNumber =
    currentTheme.kind === 'WORLD'
      ? (worldNumber - 1) * 10 + stageInWorld
      : 60 + stageInWorld;

  // ============================================================================
  // REAL BASE-GAME ENGINE FOR PLAYTEST MODE (100% MECHANICAL PARITY)
  // ============================================================================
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
    () => getDifficultyProfile(playtestLevelConfig, 2),
    [playtestLevelConfig]
  );
  const activeHeartIntervalSec = useMemo(
    () => Math.max(5, difficultyProfile.heartLossSeconds + upgradeEffects.extraHeartIntervalSec),
    [difficultyProfile.heartLossSeconds, upgradeEffects.extraHeartIntervalSec]
  );

  const [ptScore, setPtScore] = useState<number>(0);
  const [ptTips, setPtTips] = useState<number>(0);
  const [ptServed, setPtServed] = useState<number>(0);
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
  const handleNoopSubtractDaily = useCallback(() => {}, []);

  const handleAutoFillOrderSlot = useCallback((slotIdx: number) => {
    finalizePartyOrderRef.current(slotIdx);
  }, []);
  const handleAutoFillPhoneOrder = useCallback(() => {
    finalizePhoneOrderRef.current();
  }, []);

  const isAiCaptureActive = viewerMode === 'PLAYTEST' && aiScreenshotMode;
  const [tableEditorPaused, setTableEditorPaused] = useState<boolean>(false);

  const floorController = useShiftFloorController({
    roomSize,
    screen: viewerMode === 'PLAYTEST' ? 'PLAYING' : 'MAIN_MENU',
    shiftStatus: isAiCaptureActive || tableEditorPaused ? 'PAUSED' : ptShiftStatus,
    isTutorialOpen: ptIsTutorialOpen,
    showServerIntro: ptShowServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler: true,
    hasPodium: true,
    hasDessertStand: true,
    hasTapasStand: true,
    hasVinylPlayer: true,
    hasElectricityPanel: true,
    hasPhoneOrders: true,
    upgradeEffects,
    effectiveLevelConfig: playtestLevelConfig,
    customSession: null,
    selectedDifficulty: 2,
    spawnIntervalMs: 7600,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore: handleAddScore,
    onAddTips: handleAddTips,
    onAddServed: handleAddServed,
    onSubtractDailyParties: handleNoopSubtractDaily,
    infinitePatience: infPatience,
    simSpeedMultiplier: simSpeed,
    autoFillOrders,
    onAutoFillOrderSlot: handleAutoFillOrderSlot,
    onAutoFillPhoneOrder: handleAutoFillPhoneOrder,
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
  } = floorController;

  const roomEditor = useDioramaRoomEditor({
    viewerMode,
    roomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    aiScreenshotMode,
    setAiScreenshotMode,
    isMobileViewportRef,
    floorStateSlots: floorState.slots,
    floorStateRef,
    commitFloorState,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
  });

  useEffect(() => {
    setTableEditorPaused(roomEditor.isTableEditorActive);
  }, [roomEditor.isTableEditorActive]);

  const handleToggleDrinkArmed = useCallback(() => {
    soundFX.playUiClick();
    setIsDrinkArmed((prev) => !prev);
  }, [setIsDrinkArmed]);
  const handleToggleDessertArmed = useCallback(() => {
    soundFX.playUiClick();
    setIsDessertArmed((prev) => !prev);
  }, [setIsDessertArmed]);
  const handleToggleTapasArmed = useCallback(() => {
    soundFX.playUiClick();
    setIsTapasArmed((prev) => !prev);
  }, [setIsTapasArmed]);
  const handleToggleStylistArmed = useCallback(() => {
    soundFX.playUiClick();
    setIsStylistArmed((prev) => !prev);
  }, [setIsStylistArmed]);

  const handleDownloadAiScreenshot = useCallback(async () => {
    const svgEl = playtestSvgElRef.current;
    if (!svgEl || aiExportStatus === 'saving') return;
    soundFX.playUiClick();
    setAiExportStatus('saving');
    try {
      const slug = currentTheme.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const sizeTag = roomSize === 'EXPANDED' ? 'expanded' : 'standard';
      const filename = `diorama-ai-guide-${slug || 'room'}-${sizeTag}.png`;
      await exportDioramaSvgToPng(svgEl, roomSize, filename, 1920);
      setAiExportStatus('saved');
      window.setTimeout(() => setAiExportStatus('idle'), 1800);
    } catch {
      setAiExportStatus('idle');
    }
  }, [aiExportStatus, currentTheme.name, roomSize]);

  const ticketController = useOrderTicketController({
    roomSize,
    screen: viewerMode === 'PLAYTEST' ? 'PLAYING' : 'MAIN_MENU',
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
    onAddDiscoveredWords: () => {},
    onRecordWrongQuestion: () => {},
    onRemoveWrongQuestion: () => {},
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
    roomEditor.resetRoomLayoutToDefault(roomSize);

    const seed = 700 + levelNumber * 17 + (roomSize === 'EXPANDED' ? 99 : 0);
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
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental
    );
    const baseSlots = buildInitialTableSlots(capacities, {
      levelNumber,
      roomSize,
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
      idx === 0
        ? { ...slot, state: 'OCCUPIED' as const, party: starterParty }
        : slot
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

    const sizePool = maxCap >= 6 ? [1, 2, 2, 3, 4, 4, 6] : maxCap >= 4 ? [1, 2, 2, 3, 4] : [1, 2];
    const pendingParties: PendingPartySpec[] = Array.from({ length: 28 }, (_, i) => ({
      size: sizePool[(i + Math.floor(rng() * sizePool.length)) % sizePool.length],
      weightTier: i % 5 === 0 ? 5 : 3,
      isCritic: i % 9 === 4,
    }));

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
      server: createInitialServer(roomSize),
      chef: createInitialChef(roomSize),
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
    };

    resetFloorSelectionForNewShift();
    ticketController.resetTicketInputState();
    commitFloorState(freshState);
    setPtScore(0);
    setPtTips(0);
    setPtServed(0);
    setPtCombo(1);
    setPtMaxCombo(1);
    setPtCorrect(0);
    setPtWrong(0);
    setPtShiftStatus('PLAYING');
  }, [
    roomEditor.resetRoomLayoutToDefault,
    roomSize,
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
      const sizePool = maxCap >= 6 ? [1, 2, 2, 3, 4, 4, 6] : maxCap >= 4 ? [1, 2, 2, 3, 4] : [1, 2];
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
  }, [floorStateRef, createIncomingPhoneCall, playtestLevelConfig, activeHeartIntervalSec, commitFloorState]);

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

  const handleEnterAiScreenshot = useCallback(() => {
    soundFX.playUiClick();
    roomEditor.setTableEditorMode(false);
    setAiScreenshotMode(true);
  }, [roomEditor]);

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

  const playtestHintText = useMemo(() => {
    if (viewerMode !== 'PLAYTEST') return null;
    if (floorState.electricityOutage) {
      return 'Power Outage — Click the Breaker Panel on the right wall to solve the wiring puzzle';
    }
    if (isStylistArmed) return 'Stylist Armed — Click or drag onto any empty table to decorate';
    if (isDrinkArmed || floorState.server.carryingDrink) {
      return 'Drink Armed — Click or drag onto any guest or waiting party to chill';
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
    return 'Drag waiting guests to tables (scroll wheel rotates seats) · Click ready tables to take Spanish orders · Drag or click pass trays';
  }, [
    viewerMode,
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

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden select-none"
      style={{
        backgroundColor:
          isAiCaptureActive || blackoutBg || customBgUrl
            ? '#000000'
            : currentTheme.exterior.backdropTop,
      }}
    >
      <input
        ref={customBgInputRef}
        type="file"
        accept="image/*"
        onChange={handleCustomBgFileChange}
        className="hidden"
      />

      {viewerMode === 'PLAYTEST' ? (
        <main className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none">
          <DioramaCafeFloor
            worldNumber={worldNumber}
            overrideDioramaTheme={currentTheme}
            levelNumber={levelNumber}
            stageInWorldOverride={stageInWorld}
            roomSize={roomSize}
            roomLayoutRev={roomEditor.roomLayoutRev}
            blackoutBg={blackoutBg}
            customBgUrl={customBgUrl}
            tablePerspective={tablePerspective}
            exteriorBorder={exteriorBorder}
            animateMotion={animateMotion}
            aiScreenshotMode={isAiCaptureActive}
            aiShowZoneLabels={aiShowLabels}
            onSvgElementRef={handlePlaytestSvgRef}
            tableEditorMode={roomEditor.isTableEditorActive}
            editorSelection={roomEditor.editorSelection}
            editorValidationBySlot={roomEditor.editorValidation?.bySlotIndex}
            editorSnapGrid={roomEditor.editorSnapGrid}
            onEditorSelectTarget={roomEditor.setEditorSelection}
            onEditorMoveTarget={roomEditor.handleEditorMoveTarget}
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
            onToggleDrinkArmed={handleToggleDrinkArmed}
            onClickCoolerStation={handleClickCoolerStation}
            onSeatPartyImmediate={handleSeatPartyImmediate}
            onClickTable={handleClickTable}
            onClickFloor={handleClickFloor}
            onDragServeTray={handleDragServeTray}
            hasDrinkCooler={true}
            coolerReady={floorState.coolerReady}
            coolerCooldownProgress={coolerCooldownProgress}
            onGiveDrink={handleGiveDrink}
            hasPodium={true}
            podiumReady={floorState.podiumReady}
            podiumCooldownProgress={podiumCooldownProgress}
            podiumActiveSec={floorState.podiumActiveSec}
            onUsePodium={handleUsePodium}
            hasDessertStand={true}
            isDessertArmed={isDessertArmed}
            onToggleDessertArmed={handleToggleDessertArmed}
            onClickDessertStation={handleClickDessertStation}
            onGiveDessert={handleGiveDessert}
            hasTapasStand={true}
            isTapasArmed={isTapasArmed}
            onToggleTapasArmed={handleToggleTapasArmed}
            onClickTapasStation={handleClickTapasStation}
            onGiveTapas={handleGiveTapas}
            hasVinylPlayer={true}
            vinylUsesRemaining={floorState.vinylUsesRemaining}
            vinylActiveSec={floorState.vinylActiveSec}
            vinylCooldownSec={floorState.vinylCooldownSec}
            onUseVinyl={handleUseVinyl}
            stylistAvailable={floorState.stylistAvailable}
            isStylistArmed={isStylistArmed}
            onToggleStylistArmed={handleToggleStylistArmed}
            onAssignStylist={handleAssignStylist}
            hasElectricityPanel={true}
            electricityOutage={floorState.electricityOutage}
            onClickElectricityPanel={handleClickElectricityPanel}
            onPanelAnchorChange={setPanelAnchor}
            hasPhoneOrders={true}
            activePhoneCall={floorState.activePhoneCall}
            packagingSlot={floorState.packagingSlot}
            floatingPopups={floorState.floatingPopups}
            smokePuffs={floorState.smokePuffs}
            floorTapRing={floorState.floorTapRing}
            onClickPhone={handleClickPhone}
            onClickPackagingTable={handleClickPackagingTable}
            onDragServePackaging={handleDragServePackaging}
            startingPeriodSec={0}
            floorDiff={null}
            isMobileLayout={isMobileViewport}
          />

          {!isAiCaptureActive && !roomEditor.isTableEditorActive && (
            <PowerOutageOverlay
              active={floorState.electricityOutage}
              wiringModalOpen={isWiringModalOpen}
              panelAnchor={panelAnchor}
            />
          )}

          {!isAiCaptureActive &&
            !roomEditor.isTableEditorActive &&
            isWiringModalOpen &&
            floorState.electricityOutage && (
              <ElectricityWiringModal
                levelNumber={playtestLevelConfig.levelNumber}
                discoveredWordIds={progressSnapshot.discoveredWordIds}
                onSolved={() => {
                  soundFX.playPowerRestore();
                  const prev = floorStateRef.current;
                  commitFloorState({ ...prev, electricityOutage: false });
                  setPtScore((s) => s + Math.floor(75 / 6));
                  setPtTips((t) => t + Math.floor((12 * upgradeEffects.tipMultiplier) / 6));
                  setIsWiringModalOpen(false);
                }}
                onClose={() => setIsWiringModalOpen(false)}
              />
            )}

          {!isAiCaptureActive && !roomEditor.isTableEditorActive && (
            <OrderTicketDrawer
              isMenuOpen={isMenuOpen}
              isPenaltyLocked={ticketController.isPenaltyLocked}
              activeTicketQuestion={activeTicketQuestion}
              activeMenuSource={activeMenuSource}
              activeParty={activeParty}
              selectedSlotIndex={selectedSlotIndex}
              activePhoneCall={floorState.activePhoneCall}
              feedbackBanner={ticketController.feedbackBanner}
              score={ptScore}
              tipsBalance={ptTips}
              showCluelessConfirm={ticketController.showCluelessConfirm}
              setShowCluelessConfirm={ticketController.setShowCluelessConfirm}
              discoveredWordIds={progressSnapshot.discoveredWordIds}
              currentShiftNewWordIds={[]}
              suppressedHintWordIds={[]}
              disableInlineHints={false}
              disableEnglishPromptHints={false}
              isAlmanacDrill={false}
              hideNounGenderHints={false}
              shiftHasNewMaterial={false}
              clozeInput={ticketController.clozeInput}
              setClozeInput={ticketController.setClozeInput}
              clozeInputRef={ticketController.clozeInputRef}
              selectedScrambleIndices={ticketController.selectedScrambleIndices}
              setSelectedScrambleIndices={ticketController.setSelectedScrambleIndices}
              activeBlankIdx={ticketController.activeBlankIdx}
              filledBlanks={ticketController.filledBlanks}
              pressedChoiceIdx={ticketController.pressedChoiceIdx}
              onCloseMenu={() => {
                soundFX.playMenuClose();
                setSelectedSlotIndex(null);
                setIsPhoneMenuOpen(false);
              }}
              onOpenShiftGuide={() => {}}
              onRevealWrongAnswer={ticketController.handleRevealWrongAnswer}
              onConfirmCluelessReveal={ticketController.handleCluelessReveal}
              onAnswerSubmit={ticketController.handleAnswerSubmit}
              onInsertAccent={ticketController.handleInsertAccent}
              onPlayTileTap={() => soundFX.playUiClick()}
            />
          )}
        </main>
      ) : (
        <DioramaInspectStage
          currentTheme={currentTheme}
          roomSize={roomSize}
          stageInWorld={stageInWorld}
          worldNumber={worldNumber}
          isExperimental={isExperimental}
          levelNumber={levelNumber}
          cameraMode={cameraMode}
          autoPatrol={autoPatrol}
          exteriorBorder={exteriorBorder}
          blackoutBg={blackoutBg}
          customBgUrl={customBgUrl}
          tablePerspective={tablePerspective}
          showDemoGuests={showDemoGuests}
          showAllStations={showAllStations}
          stylistDecorated={stylistDecorated}
          animateMotion={animateMotion}
          frameGuide={frameGuide}
          isMobileViewportRef={isMobileViewportRef}
          recenterSignal={inspectRecenterSignal}
          onHasPanOrZoomChange={setHasInspectPanOrZoom}
        />
      )}

      {/* TOP BARS: AI-Assist Screenshot Bar, Header Bar, Action Hint Ribbon */}
      <DioramaViewerTopBars
        viewerMode={viewerMode}
        onChangeViewerMode={setViewerMode}
        onBack={onBack}
        currentTheme={currentTheme}
        isExperimental={isExperimental}
        worldNumber={worldNumber}
        levelNumber={levelNumber}
        stageInWorld={stageInWorld}
        ptServed={ptServed}
        ptScore={ptScore}
        ptTips={ptTips}
        angryDepartures={floorState.angryDepartures}
        isAiCaptureActive={isAiCaptureActive}
        isTableEditorActive={roomEditor.isTableEditorActive}
        isMenuOpen={isMenuOpen}
        aiShowLabels={aiShowLabels}
        aiExportStatus={aiExportStatus}
        onToggleAiShowLabels={() => setAiShowLabels((v) => !v)}
        onDownloadAiScreenshot={handleDownloadAiScreenshot}
        onExitAiScreenshot={() => setAiScreenshotMode(false)}
        onEnterAiScreenshot={handleEnterAiScreenshot}
        onOpenTableEditor={roomEditor.handleOpenTableEditor}
        hasInspectPanOrZoom={hasInspectPanOrZoom}
        onRecenterInspectCamera={() => setInspectRecenterSignal((n) => n + 1)}
        controlsCollapsed={controlsCollapsed}
        onToggleControlsCollapsed={() => setControlsCollapsed((v) => !v)}
        playtestHintText={playtestHintText}
      />

      {/* PLAYTEST WHOLE ROOM EDITOR FLOATING BAR & CONTEXTUAL INSPECTOR */}
      {roomEditor.isTableEditorActive && roomEditor.editorValidation && (
        <DioramaTableEditorBar
          roomSize={roomSize}
          customRoomLayout={roomEditor.customRoomLayout}
          slots={floorState.slots}
          selection={roomEditor.editorSelection}
          validation={roomEditor.editorValidation}
          snapGrid={roomEditor.editorSnapGrid}
          onToggleSnapGrid={() => {
            soundFX.playUiClick();
            roomEditor.setEditorSnapGrid((v) => !v);
          }}
          onResizeRoom={roomEditor.handleEditorResizeRoom}
          onApplyRoomTemplate={roomEditor.handleEditorApplyRoomTemplate}
          onFlipKitchenPassSide={roomEditor.handleEditorFlipKitchenPassSide}
          onSetWaitingSpacing={roomEditor.handleEditorSetWaitingSpacing}
          onResetTargetPosition={roomEditor.handleEditorResetTargetPosition}
          onAddTable={roomEditor.handleEditorAddTable}
          onAutoArrange={roomEditor.handleEditorAutoArrange}
          onApplyPreset={roomEditor.handleEditorApplyPreset}
          onUpdateCapacity={roomEditor.handleEditorUpdateCapacity}
          onToggleDecorated={roomEditor.handleEditorToggleDecorated}
          onSetSeatColor={roomEditor.handleEditorSetSeatColor}
          onDuplicateTable={roomEditor.handleEditorDuplicateTable}
          onDeleteTable={roomEditor.handleEditorDeleteTable}
          onImportJson={roomEditor.handleEditorImportJson}
          onDone={roomEditor.handleCloseTableEditor}
        />
      )}

      {/* FLOATING COLLAPSIBLE BOTTOM DOCK */}
      {!controlsCollapsed &&
        !isMenuOpen &&
        !isAiCaptureActive &&
        !roomEditor.isTableEditorActive && (
          <DioramaViewerBottomDock
            viewerMode={viewerMode}
            themeIdx={themeIdx}
            onSelectThemeIdx={setThemeIdx}
            stageInWorld={stageInWorld}
            onSelectStageInWorld={setStageInWorld}
            roomSize={roomSize}
            onToggleRoomSize={() =>
              setRoomSize((s) => (s === 'STANDARD' ? 'EXPANDED' : 'STANDARD'))
            }
            tablePerspective={tablePerspective}
            onToggleTablePerspective={() => setTablePerspective((v) => !v)}
            blackoutBg={blackoutBg}
            onToggleBlackoutBg={() => setBlackoutBg((v) => !v)}
            customBgUrl={customBgUrl}
            onClickUploadBg={() => customBgInputRef.current?.click()}
            onClearCustomBg={handleClearCustomBg}
            infPatience={infPatience}
            onToggleInfPatience={() => setInfPatience((v) => !v)}
            autoFillOrders={autoFillOrders}
            onToggleAutoFillOrders={() => setAutoFillOrders((v) => !v)}
            simSpeed={simSpeed}
            onToggleSimSpeed={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
            hasActivePhoneCall={Boolean(floorState.activePhoneCall)}
            electricityOutage={floorState.electricityOutage}
            onSpawnGuest={handleSpawnGuest}
            onFastCook={handleFastCook}
            onTriggerPhone={handleTriggerPhone}
            onToggleOutage={handleToggleOutage}
            onBusAll={handleBusAll}
            onResetPlaytest={resetPlaytestFloor}
            onOpenTableEditor={roomEditor.handleOpenTableEditor}
            onEnterAiScreenshot={handleEnterAiScreenshot}
            cameraMode={cameraMode}
            onToggleCameraMode={() =>
              setCameraMode((m) => (m === 'FOLLOW' ? 'OVERVIEW' : 'FOLLOW'))
            }
            autoPatrol={autoPatrol}
            onToggleAutoPatrol={() => setAutoPatrol((v) => !v)}
            exteriorBorder={exteriorBorder}
            onToggleExteriorBorder={() => setExteriorBorder((v) => !v)}
            stylistDecorated={stylistDecorated}
            onToggleStylistDecorated={() => setStylistDecorated((v) => !v)}
            showDemoGuests={showDemoGuests}
            onToggleShowDemoGuests={() => setShowDemoGuests((v) => !v)}
            showAllStations={showAllStations}
            onToggleShowAllStations={() => setShowAllStations((v) => !v)}
            animateMotion={animateMotion}
            onToggleAnimateMotion={() => setAnimateMotion((v) => !v)}
            frameGuide={frameGuide}
            onToggleFrameGuide={(target) =>
              setFrameGuide((m) => (m === target ? 'OFF' : target))
            }
          />
        )}
    </div>
  );
};
