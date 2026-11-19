import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Contrast,
  Eraser,
  Expand,
  FastForward,
  Flame,
  Frame,
  Gamepad2,
  Heart,
  Monitor,
  Navigation,
  PhoneCall,
  Play,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  UserPlus,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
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
  BistroColor,
  CustomerParty,
  CustomPracticeSession,
  LevelConfig,
  SeatedCustomer,
  ServerDirection,
  ServerWaypoint,
  TableCapacity,
  TableSlot,
  TicketQuestion,
} from '../types/game';
import { DioramaCafeFloor } from './DioramaCafeFloor';
import { OrderTicketDrawer } from './OrderTicketDrawer';
import { ElectricityWiringModal } from './ElectricityWiringModal';
import { PowerOutageOverlay } from './PowerOutageOverlay';
import {
  Diorama2DThemeSpec,
  EXPERIMENTAL_2D_THEMES,
  getDioramaThemeForWorld,
} from './diorama2d/diorama2dThemes';
import {
  clamp,
  DioramaRoomSize,
  projectFloor,
  unprojectFloor,
} from './diorama2d/dioramaPerspective';
import {
  computeDioramaServerPath,
  resolveDioramaFloorPoint,
} from './diorama2d/dioramaPathfinding';
import {
  DioramaExteriorAndBackWallSVG,
  DioramaForegroundBorderSVG,
} from './diorama2d/DioramaBackWallAndBorderSVG';
import {
  DioramaPerspectiveSceneSVG,
  DioramaServerActorState,
  getDioramaStationCoords,
} from './diorama2d/DioramaPerspectiveSceneSVG';
import { soundFX } from '../utils/sound';

interface Diorama2DViewerViewProps {
  onBack: () => void;
}

type FrameGuideMode = 'OFF' | 'DESKTOP' | 'MOBILE';
type CameraMode = 'FOLLOW' | 'OVERVIEW';
type ViewerMode = 'PLAYTEST' | 'INSPECT';

const ALL_DIORAMA_THEMES: Diorama2DThemeSpec[] = [
  ...WORLDS.map((w) => getDioramaThemeForWorld(w.worldNumber, w.title)),
  ...EXPERIMENTAL_2D_THEMES,
];

const UPGRADE_STAGES = [
  { id: 1, label: 'x1 Base', desc: 'Starting world furniture & floor' },
  { id: 3, label: 'x3 Rugs', desc: 'Waiting carpet upgraded' },
  { id: 4, label: 'x4 Chairs', desc: 'World tables & unique chair silhouettes' },
  { id: 5, label: 'x5 Walls', desc: 'Framed windows & botanical plants' },
  { id: 6, label: 'x6 Seats', desc: 'Pre-colored seating booths' },
  { id: 7, label: 'x7 Floor', desc: 'Custom flooring & centerpiece rug' },
  { id: 10, label: 'x10 Full', desc: 'Full world + all counter stations' },
] as const;

function makeInspectDemoQuestion(id: string): TicketQuestion {
  return {
    id,
    stepId: 1,
    stepTitle: 'Inspect Preview',
    inputMode: 'FOUR_CHOICE',
    tableLabel: 'Table',
    dishName: 'Paella Valenciana',
    englishPrompt: 'Two coffees with milk',
    spanishPrompt: 'Dos cafés con leche',
    choices: ['Dos cafés con leche'],
    correctAnswer: 'Dos cafés con leche',
    explanation: 'Preview order',
  };
}

function makeInspectSeatedCustomers(
  partyId: string,
  count: number,
  colorId: BistroColor,
  seedOffset: number
): SeatedCustomer[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${partyId}-c-${idx}`,
    name: `Guest ${idx + 1}`,
    avatarVariant: (seedOffset + idx) % 5,
    archetype: 'REGULAR',
    colorId,
  }));
}

function getPlaytestCapacities(
  roomSize: DioramaRoomSize,
  stageInWorld: number,
  worldNumber: number,
  isExperimental: boolean
): TableCapacity[] {
  if (roomSize === 'EXPANDED') {
    if (stageInWorld >= 7) return [2, 4, 2, 4, 6, 4, 4, 6, 6];
    if (stageInWorld >= 4) return [2, 4, 2, 4, 4, 4, 2, 4, 4];
    return [2, 2, 4, 4, 4, 4, 2, 4, 4];
  }
  if (stageInWorld >= 7 || worldNumber >= 6 || isExperimental) {
    return [2, 4, 2, 6, 4, 6];
  }
  if (stageInWorld >= 4) {
    return [2, 4, 2, 4, 2, 4];
  }
  return [2, 2, 4, 4];
}

function computeInspectCameraFrame(
  stageSize: { width: number; height: number },
  cameraMode: CameraMode,
  roomSize: DioramaRoomSize,
  frameGuide: FrameGuideMode
) {
  const aspect = stageSize.width / Math.max(1, stageSize.height);
  const isPortrait = aspect < 0.92 || frameGuide === 'MOBILE';
  let vbH: number;
  if (cameraMode === 'FOLLOW') {
    vbH = isPortrait ? 880 : 980;
  } else {
    const fullW = roomSize === 'EXPANDED' ? 1960 : 1720;
    const fullH = roomSize === 'EXPANDED' ? 1140 : 1060;
    vbH = Math.max(fullH, fullW / Math.max(0.45, aspect));
  }
  const vbW = vbH * aspect;
  return {
    vbW,
    vbH,
    baseCenterX: 720,
    baseCenterY: roomSize === 'EXPANDED' ? 402 : 395,
  };
}

export const Diorama2DViewerView: React.FC<Diorama2DViewerViewProps> = ({
  onBack,
}) => {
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

  // Inspect-mode showcase settings
  const [cameraMode, setCameraMode] = useState<CameraMode>('OVERVIEW');
  const [autoPatrol, setAutoPatrol] = useState<boolean>(true);
  const [exteriorBorder, setExteriorBorder] = useState<boolean>(true);
  const [blackoutBg, setBlackoutBg] = useState<boolean>(false);
  const [showDemoGuests, setShowDemoGuests] = useState<boolean>(true);
  const [showAllStations, setShowAllStations] = useState<boolean>(true);
  const [stylistDecorated, setStylistDecorated] = useState<boolean>(false);
  const [animateMotion, setAnimateMotion] = useState<boolean>(true);
  const [frameGuide, setFrameGuide] = useState<FrameGuideMode>('OFF');

  const currentTheme: Diorama2DThemeSpec =
    ALL_DIORAMA_THEMES[themeIdx] || ALL_DIORAMA_THEMES[0];
  const worldTheme = currentTheme.worldTheme;
  const isExperimental = currentTheme.kind === 'EXPERIMENTAL';
  const worldNumber = currentTheme.kind === 'WORLD' ? (currentTheme.worldNumber ?? 1) : 1;
  const levelNumber =
    currentTheme.kind === 'WORLD'
      ? (worldNumber - 1) * 10 + stageInWorld
      : 60 + stageInWorld;

  const isCarpetUpgraded = stageInWorld >= 3;
  const isFurnitureUpgraded = stageInWorld >= 4;
  const isDecorUpgraded = stageInWorld >= 5;
  const isFloorUpgraded = stageInWorld >= 7;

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

  const floorController = useShiftFloorController({
    roomSize,
    screen: viewerMode === 'PLAYTEST' ? 'PLAYING' : 'MAIN_MENU',
    shiftStatus: ptShiftStatus,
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
    onAutoFillOrderSlot: (slotIdx) => finalizePartyOrderRef.current(slotIdx),
    onAutoFillPhoneOrder: () => finalizePhoneOrderRef.current(),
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

    // Seed table 0 with a seated party ready to order immediately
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

    // Continuous queue of 28 incoming parties so playtest never dries up quickly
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
      electricityTriggered: true, // Manual via Outage debug button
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

  // Initialize / re-initialize Playtest floor when roomSize, world, or stage changes
  useEffect(() => {
    resetPlaytestFloor();
  }, [resetPlaytestFloor]);

  // Playtest Debug Action Handlers (mutating the REAL floorState!)
  const handleSpawnGuest = useCallback(
    (count = 1) => {
      const prev = floorStateRef.current;
      const roomSlots = prev.slots;
      const maxCap = Math.max(...roomSlots.map((s) => s.capacity), 2);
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
    [
      floorStateRef,
      createWaitingParty,
      playtestLevelConfig,
      activeHeartIntervalSec,
      commitFloorState,
    ]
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
    commitFloorState({
      ...prev,
      activePhoneCall: call,
    });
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

  // ============================================================================
  // INSPECT SHOWCASE MODE (Manual Drag-Pan, Wheel Zoom, Patrol, Safe-Frame)
  // ============================================================================
  const inspectStageRef = useRef<HTMLDivElement | null>(null);
  const inspectSvgRef = useRef<SVGSVGElement | null>(null);
  const [inspectStageSize, setInspectStageSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const inspectStageSizeRef = useRef(inspectStageSize);
  inspectStageSizeRef.current = inspectStageSize;

  useEffect(() => {
    const el = inspectStageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setInspectStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewerMode]);

  const [zoomTarget, setZoomTarget] = useState<number>(1);
  const zoomTargetRef = useRef(zoomTarget);
  zoomTargetRef.current = zoomTarget;
  const [zoomSmooth, setZoomSmooth] = useState<number>(1);
  const zoomSmoothRef = useRef(1);
  const zoomVelRef = useRef(0);

  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panOffsetRef = useRef(panOffset);
  panOffsetRef.current = panOffset;

  const [inspectCamCenter, setInspectCamCenter] = useState<{ x: number; y: number }>({
    x: 720,
    y: 395,
  });
  const inspectCamCenterRef = useRef(inspectCamCenter);
  inspectCamCenterRef.current = inspectCamCenter;
  const inspectCamVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const frameGuideRef = useRef(frameGuide);
  frameGuideRef.current = frameGuide;

  const [inspectServer, setInspectServer] = useState<DioramaServerActorState>({
    x: 615,
    y: 575,
    direction: 'down',
    isMoving: false,
    targetX: null,
    targetY: null,
    waypoints: [],
  });
  const inspectServerRef = useRef(inspectServer);
  inspectServerRef.current = inspectServer;
  const inspectWaypointsRef = useRef<ServerWaypoint[]>([]);
  const inspectLegDistStartRef = useRef<number>(0);
  const patrolIdxRef = useRef(0);
  const pauseTimerRef = useRef(0.9);
  const isUserCommandRef = useRef(false);

  const inspectDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);

  const stationCoords = useMemo(() => getDioramaStationCoords(roomSize), [roomSize]);

  const inspectData = useMemo(() => {
    const capacities = getPlaytestCapacities(
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental
    );
    const finalBaseSlots = buildInitialTableSlots(capacities, {
      levelNumber,
      roomSize,
    });

    const demoParties: Array<{ colorId: BistroColor; size: number; eating: boolean }> = [
      { colorId: 'CORAL', size: 2, eating: false },
      { colorId: 'TEAL', size: 4, eating: true },
      { colorId: 'GOLD', size: 2, eating: false },
      { colorId: 'GREEN', size: 4, eating: true },
      { colorId: 'PLUM', size: 4, eating: false },
      { colorId: 'TEAL', size: 6, eating: true },
      { colorId: 'CORAL', size: 4, eating: true },
      { colorId: 'GOLD', size: 6, eating: false },
      { colorId: 'GREEN', size: 6, eating: true },
    ];

    const populatedSlots: TableSlot[] = finalBaseSlots.map((slot, idx) => {
      const cap = slot.capacity;
      if (!showDemoGuests) {
        return { ...slot, isDecorated: stylistDecorated };
      }
      const demo = demoParties[idx % demoParties.length];
      const count = Math.min(cap, demo.size);
      const partyId = `diorama-party-${idx}`;
      const customers = makeInspectSeatedCustomers(partyId, count, demo.colorId, idx * 2);
      const seatedSlots: Array<SeatedCustomer | null> = Array.from(
        { length: cap },
        (_, sIdx) => (sIdx < customers.length ? customers[sIdx] : null)
      );

      const party: CustomerParty = {
        id: partyId,
        partyNumber: idx + 1,
        size: count,
        archetype: 'REGULAR',
        colorId: demo.colorId,
        weightTier: 1,
        question: makeInspectDemoQuestion(`d-q-${idx}`),
        orderStatus: demo.eating ? 'SERVED' : 'WAITING_ORDER',
        photoPending: false,
        photoCompleted: false,
        photoCooldownSec: 0,
        hadWrongAnswer: false,
        wantsDessert: idx === 1 || idx === 7,
        dessertServed: false,
        wantsTapas: idx === 3 || idx === 8,
        tapasServed: false,
        phase: demo.eating ? 'EATING' : 'READY_TO_ORDER',
        phaseTimerSec: demo.eating ? 4.2 : 0,
        phaseTotalSec: 7,
        hearts: 4,
        maxHearts: 4,
        secondsUntilHeartLoss: 99,
        customers,
        seatedSlots,
      };
      return {
        ...slot,
        state: 'OCCUPIED',
        party,
        isDecorated: stylistDecorated,
      };
    });

    const demoQueue: CustomerParty[] = showDemoGuests
      ? [
          {
            id: 'diorama-q-1',
            partyNumber: 91,
            size: 2,
            archetype: 'REGULAR',
            colorId: 'GOLD',
            weightTier: 1,
            question: makeInspectDemoQuestion('d-q-wait-1'),
            orderStatus: 'WAITING_ORDER',
            photoPending: false,
            photoCompleted: false,
            photoCooldownSec: 0,
            hadWrongAnswer: false,
            phase: 'WAITING_IN_LINE',
            phaseTimerSec: 0,
            hearts: 4,
            maxHearts: 4,
            secondsUntilHeartLoss: 99,
            customers: makeInspectSeatedCustomers('diorama-q-1', 2, 'GOLD', 1),
          },
          {
            id: 'diorama-q-2',
            partyNumber: 92,
            size: 4,
            archetype: 'REGULAR',
            colorId: 'GREEN',
            weightTier: 3,
            question: makeInspectDemoQuestion('d-q-wait-2'),
            orderStatus: 'WAITING_ORDER',
            photoPending: false,
            photoCompleted: false,
            photoCooldownSec: 0,
            hadWrongAnswer: false,
            phase: 'WAITING_IN_LINE',
            phaseTimerSec: 0,
            hearts: 3,
            maxHearts: 4,
            secondsUntilHeartLoss: 99,
            customers: makeInspectSeatedCustomers('diorama-q-2', 4, 'GREEN', 3),
          },
        ]
      : [];

    return { slots: populatedSlots, waitingQueue: demoQueue };
  }, [
    roomSize,
    showDemoGuests,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    stylistDecorated,
  ]);

  const inspectSlotsRef = useRef(inspectData.slots);
  inspectSlotsRef.current = inspectData.slots;

  const patrolWaypoints = useMemo(() => {
    if (roomSize === 'EXPANDED') {
      return [
        { x: 445, y: 260 },
        { x: 835, y: 260 },
        { x: 1220, y: 390 },
        { x: 835, y: 500 },
        { x: 445, y: 500 },
        { x: 112, y: 350 },
      ];
    }
    return [
      { x: 504, y: 352 },
      { x: 812, y: 352 },
      { x: 1124, y: 390 },
      { x: 812, y: 618 },
      { x: 504, y: 618 },
      { x: 204, y: 376 },
    ];
  }, [roomSize]);

  const startInspectWalk = useCallback(
    (destX: number, destY: number) => {
      const cur = inspectServerRef.current;
      const target = resolveDioramaFloorPoint(
        destX,
        destY,
        inspectSlotsRef.current,
        roomSize
      );
      if (!target) return;
      const pts = computeDioramaServerPath(
        cur.x,
        cur.y,
        target.x,
        target.y,
        inspectSlotsRef.current,
        roomSize
      );
      inspectWaypointsRef.current = pts;
      inspectLegDistStartRef.current =
        pts.length > 0 ? Math.hypot(pts[0].x - cur.x, pts[0].y - cur.y) : 0;
      const updated: DioramaServerActorState = {
        ...cur,
        isMoving: pts.length > 0,
        targetX: pts.length > 0 ? target.x : null,
        targetY: pts.length > 0 ? target.y : null,
        waypoints: pts,
      };
      inspectServerRef.current = updated;
      setInspectServer(updated);
    },
    [roomSize]
  );

  // Inspect-only RAF loop (only active when viewerMode === 'INSPECT')
  useEffect(() => {
    if (viewerMode !== 'INSPECT') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const cur = inspectServerRef.current;
      let nextServer = cur;
      const activeWaypoints = inspectWaypointsRef.current;

      if (activeWaypoints.length > 0) {
        const nextWp = activeWaypoints[0];
        const dx = nextWp.x - cur.x;
        const dy = nextWp.y - cur.y;
        const dist = Math.hypot(dx, dy);
        const speed = roomSize === 'EXPANDED' ? 310 : 280;
        const step = speed * dt;

        let dir: ServerDirection = cur.direction;
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (Math.abs(dx) > 0.25) dir = dx >= 0 ? 'right' : 'left';
        } else if (Math.abs(dy) > 0.25) {
          dir = dy >= 0 ? 'down' : 'up';
        }

        if (dist <= step + 1.5) {
          const remaining = activeWaypoints.slice(1);
          inspectWaypointsRef.current = remaining;
          if (remaining.length === 0) {
            nextServer = {
              ...cur,
              x: nextWp.x,
              y: nextWp.y,
              direction: dir,
              isMoving: false,
              targetX: null,
              targetY: null,
              waypoints: [],
            };
            isUserCommandRef.current = false;
            pauseTimerRef.current = 1.25;
          } else {
            nextServer = {
              ...cur,
              x: nextWp.x,
              y: nextWp.y,
              direction: dir,
              isMoving: true,
              waypoints: remaining,
            };
          }
        } else {
          nextServer = {
            ...cur,
            x: cur.x + (dx / dist) * step,
            y: cur.y + (dy / dist) * step,
            direction: dir,
            isMoving: true,
          };
        }
        inspectServerRef.current = nextServer;
        setInspectServer(nextServer);
      } else if (autoPatrol && !isUserCommandRef.current) {
        pauseTimerRef.current -= dt;
        if (pauseTimerRef.current <= 0) {
          patrolIdxRef.current = (patrolIdxRef.current + 1) % patrolWaypoints.length;
          const wp = patrolWaypoints[patrolIdxRef.current];
          startInspectWalk(wp.x, wp.y);
          pauseTimerRef.current = 0.8;
        }
      }

      // Smooth zoom spring
      const zCur = zoomSmoothRef.current;
      const zTarget = zoomTargetRef.current;
      const zOmega = 12;
      const zForce = (zTarget - zCur) * zOmega * zOmega - 2 * zOmega * zoomVelRef.current;
      zoomVelRef.current += zForce * dt;
      const zNext = clamp(zCur + zoomVelRef.current * dt, 0.55, 2.4);
      if (Math.abs(zNext - zCur) > 0.0005) {
        zoomSmoothRef.current = zNext;
        setZoomSmooth(zNext);
      }

      // Smooth camera center spring
      const frame = computeInspectCameraFrame(
        inspectStageSizeRef.current,
        cameraMode,
        roomSize,
        frameGuideRef.current
      );
      let targetCamX = frame.baseCenterX + panOffsetRef.current.x;
      let targetCamY = frame.baseCenterY + panOffsetRef.current.y;
      if (cameraMode === 'FOLLOW') {
        const sp = projectFloor(nextServer.x, nextServer.y, roomSize);
        targetCamX = sp.x + panOffsetRef.current.x;
        targetCamY = sp.y + panOffsetRef.current.y;
      }

      const cCur = inspectCamCenterRef.current;
      const cVel = inspectCamVelRef.current;
      const cOmega = 7.2;
      cVel.x += ((targetCamX - cCur.x) * cOmega * cOmega - 2 * cOmega * cVel.x) * dt;
      cVel.y += ((targetCamY - cCur.y) * cOmega * cOmega - 2 * cOmega * cVel.y) * dt;
      const cNextX = cCur.x + cVel.x * dt;
      const cNextY = cCur.y + cVel.y * dt;
      if (Math.abs(cNextX - cCur.x) > 0.1 || Math.abs(cNextY - cCur.y) > 0.1) {
        const nextC = { x: cNextX, y: cNextY };
        inspectCamCenterRef.current = nextC;
        setInspectCamCenter(nextC);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewerMode, autoPatrol, cameraMode, patrolWaypoints, roomSize, startInspectWalk]);

  const inspectViewBox = useMemo(() => {
    const frame = computeInspectCameraFrame(
      inspectStageSize,
      cameraMode,
      roomSize,
      frameGuide
    );
    const z = Math.max(0.5, zoomSmooth);
    const vbW = frame.vbW / z;
    const vbH = frame.vbH / z;
    const vx = inspectCamCenter.x - vbW * 0.5;
    const vy = inspectCamCenter.y - vbH * 0.5;
    return `${vx.toFixed(1)} ${vy.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
  }, [inspectStageSize, cameraMode, roomSize, frameGuide, zoomSmooth, inspectCamCenter]);

  const handleInspectPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    inspectDragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: panOffsetRef.current.x,
      origPanY: panOffsetRef.current.y,
      moved: false,
    };
  };

  const handleInspectPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = inspectDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
    }
    if (!drag.moved) return;
    const frame = computeInspectCameraFrame(
      inspectStageSizeRef.current,
      cameraMode,
      roomSize,
      frameGuideRef.current
    );
    const vbW = frame.vbW / Math.max(0.5, zoomSmoothRef.current);
    const unitsPerPx = vbW / Math.max(1, inspectStageSizeRef.current.width);
    const maxPan = roomSize === 'EXPANDED' ? 760 : 580;
    setPanOffset({
      x: clamp(drag.origPanX - dx * unitsPerPx, -maxPan, maxPan),
      y: clamp(drag.origPanY - dy * unitsPerPx, -maxPan * 0.75, maxPan * 0.75),
    });
  };

  const handleInspectPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const drag = inspectDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    inspectDragRef.current = null;
    if (!drag.moved) {
      const svg = inspectSvgRef.current;
      if (!svg) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      const canon = unprojectFloor(svgPt.x, svgPt.y, roomSize);
      isUserCommandRef.current = true;
      startInspectWalk(canon.x, canon.y);
    }
  };

  const handleInspectWheel = (e: React.WheelEvent<HTMLElement>) => {
    const factor = e.deltaY < 0 ? 1.09 : 1 / 1.09;
    setZoomTarget((z) => clamp(z * factor, 0.65, 2.25));
  };

  const recenterInspectCamera = () => {
    setPanOffset({ x: 0, y: 0 });
    setZoomTarget(1);
  };

  const hasInspectPanOrZoom =
    viewerMode === 'INSPECT' &&
    (Math.abs(panOffset.x) > 4 ||
      Math.abs(panOffset.y) > 4 ||
      Math.abs(zoomTarget - 1) > 0.03);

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
        backgroundColor: blackoutBg ? '#000000' : currentTheme.exterior.backdropTop,
      }}
    >
      {/* ====================================================================
          STAGE: PLAYTEST (EXACT BASE ENGINE + DIORAMACAFEFLOOR) vs INSPECT
          ==================================================================== */}
      {viewerMode === 'PLAYTEST' ? (
        <main className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none">
          <DioramaCafeFloor
            worldNumber={worldNumber}
            overrideDioramaTheme={currentTheme}
            levelNumber={levelNumber}
            stageInWorldOverride={stageInWorld}
            roomSize={roomSize}
            blackoutBg={blackoutBg}
            exteriorBorder={exteriorBorder}
            animateMotion={animateMotion}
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
            onToggleDessertArmed={() => {
              soundFX.playUiClick();
              setIsDessertArmed((prev) => !prev);
            }}
            onClickDessertStation={handleClickDessertStation}
            onGiveDessert={handleGiveDessert}
            hasTapasStand={true}
            isTapasArmed={isTapasArmed}
            onToggleTapasArmed={() => {
              soundFX.playUiClick();
              setIsTapasArmed((prev) => !prev);
            }}
            onClickTapasStation={handleClickTapasStation}
            onGiveTapas={handleGiveTapas}
            hasVinylPlayer={true}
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

          {/* Real Power Outage Flashlight Overlay & Wiring Puzzle Modal */}
          <PowerOutageOverlay
            active={floorState.electricityOutage}
            wiringModalOpen={isWiringModalOpen}
            panelAnchor={panelAnchor}
          />

          {isWiringModalOpen && floorState.electricityOutage && (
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

          {/* Real Order Ticket Drawer (Spanish questions!) */}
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
            onAnswerSubmit={ticketController.handleAnswerSubmit}
            onInsertAccent={ticketController.handleInsertAccent}
            onPlayTileTap={() => soundFX.playUiClick()}
          />
        </main>
      ) : (
        <main
          ref={inspectStageRef}
          onPointerDown={handleInspectPointerDown}
          onPointerMove={handleInspectPointerMove}
          onPointerUp={handleInspectPointerUp}
          onPointerCancel={handleInspectPointerUp}
          onWheel={handleInspectWheel}
          className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none cursor-grab active:cursor-grabbing"
        >
          <svg
            ref={inspectSvgRef}
            viewBox={inspectViewBox}
            preserveAspectRatio="xMidYMid slice"
            className={`w-full h-full select-none ${animateMotion ? '' : 'diorama-motion-paused'}`}
            data-motion={animateMotion ? 'on' : 'off'}
          >
            <defs>
              <linearGradient id="amberCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3B1506" stopOpacity="0.30" />
                <stop offset="52%" stopColor="#4A1C08" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#5E2808" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="tealCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#082F2E" stopOpacity="0.30" />
                <stop offset="55%" stopColor="#0F4A47" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#0F4A47" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="softFloorEllipseShadow" cx="42%" cy="42%" r="60%">
                <stop offset="0%" stopColor="#2B1106" stopOpacity="0.32" />
                <stop offset="65%" stopColor="#3B1708" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#3B1708" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="wallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#3B1606" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="wallLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B1606" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
                <stop offset="0%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0.28" />
                <stop offset="50%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0.1" />
                <stop offset="100%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0" />
              </linearGradient>
              <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor={currentTheme.exterior.accentGlow} stopOpacity="0.1" />
                <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.02" />
                <stop offset="100%" stopColor="#1E0D17" stopOpacity="0.14" />
              </linearGradient>
              <radialGradient id="sconceWarmHalo" cx="50%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="stationGoldenGlowGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.82" />
                <stop offset="42%" stopColor="#FACC15" stopOpacity="0.54" />
                <stop offset="74%" stopColor="#F59E0B" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="stationGoldenOuterGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FDE047" stopOpacity="0.62" />
                <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="windowSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={worldTheme.skyTop} />
                <stop offset="100%" stopColor={worldTheme.skyBottom} />
              </linearGradient>
            </defs>

            <DioramaExteriorAndBackWallSVG
              theme={currentTheme}
              roomSize={roomSize}
              tallWall={true}
              exteriorBorder={exteriorBorder}
              animateMotion={animateMotion}
              isDecorUpgraded={isDecorUpgraded}
              blackoutBg={blackoutBg}
            />

            <DioramaPerspectiveSceneSVG
              theme={currentTheme}
              roomSize={roomSize}
              slots={inspectData.slots}
              waitingQueue={inspectData.waitingQueue}
              waitingSlotY={stationCoords.waitingSlotY}
              server={inspectServer}
              showDemoGuests={showDemoGuests}
              showAllStations={showAllStations}
              isFurnitureUpgraded={isFurnitureUpgraded}
              isDecorUpgraded={isDecorUpgraded}
              isFloorUpgraded={isFloorUpgraded}
              isCarpetUpgraded={isCarpetUpgraded}
              tallWall={true}
              blackoutBg={blackoutBg}
              playtestMode={false}
              onSelectWalkTarget={(cx, cy) => {
                isUserCommandRef.current = true;
                startInspectWalk(cx, cy);
              }}
            />

            <DioramaForegroundBorderSVG
              theme={currentTheme}
              roomSize={roomSize}
              tallWall={true}
              exteriorBorder={exteriorBorder}
              animateMotion={animateMotion}
              blackoutBg={blackoutBg}
            />
          </svg>

          {frameGuide !== 'OFF' && (
            <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
              <div
                className={`border-2 border-dashed border-[#FDE047]/85 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-start justify-end p-2 ${
                  frameGuide === 'MOBILE'
                    ? 'aspect-[9/16] h-[88dvh]'
                    : 'aspect-video w-[86vw] max-h-[82dvh]'
                }`}
              >
                <span className="px-2 py-0.5 rounded bg-[#1E1118] text-[#FDE047] font-mono text-[10px] font-bold">
                  {frameGuide === 'MOBILE' ? 'MOBILE 9:16 GUIDE' : 'DESKTOP 16:9 GUIDE'}
                </span>
              </div>
            </div>
          )}
        </main>
      )}

      {/* FLOATING TRANSLUCENT TOP OVERLAY BAR */}
      <header className="fixed top-2.5 left-2.5 right-2.5 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiBack();
              onBack();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FDE68A] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] active:translate-y-[1px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Menu</span>
          </button>

          {/* Mode Toggle: Playtest vs Inspect */}
          <div className="min-h-[44px] p-1 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setViewerMode('PLAYTEST');
              }}
              className={`min-h-[34px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                viewerMode === 'PLAYTEST'
                  ? 'bg-[#2E856E] text-white shadow-sm'
                  : 'text-[#D7C4AB] hover:bg-[#311B29]'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Playtest</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setViewerMode('INSPECT');
              }}
              className={`min-h-[34px] px-2.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                viewerMode === 'INSPECT'
                  ? 'bg-[#38BDF8] text-[#0F172A] shadow-sm'
                  : 'text-[#D7C4AB] hover:bg-[#311B29]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Inspect</span>
            </button>
          </div>

          <div className="min-h-[44px] px-3 py-1 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
              style={{ backgroundColor: worldTheme.floorBase }}
            />
            <div className="leading-tight">
              <div className="text-[10px] font-mono font-bold text-[#F7BA55] flex items-center gap-1.5">
                <span>
                  {isExperimental
                    ? `BONUS · Stage ${stageInWorld}`
                    : `W${worldNumber} · Lv.${levelNumber}`}
                </span>
                <span className="hidden md:inline text-[#D7C4AB]">
                  · {currentTheme.layoutMode === 'OPEN_AIR' ? 'OPEN-AIR' : 'INDOOR'}
                </span>
              </div>
              <div className="text-xs font-display font-bold text-[#FFFDF7] truncate max-w-[140px] sm:max-w-[240px]">
                {currentTheme.name}
              </div>
            </div>
          </div>
        </div>

        {/* Live Playtest Metrics + Controls Toggle */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {viewerMode === 'PLAYTEST' && (
            <div className="min-h-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-lg flex items-center gap-3 font-mono text-xs font-bold">
              <span className="text-[#34D399] whitespace-nowrap">
                Served {ptServed}
              </span>
              <span className="text-[#FDE047] whitespace-nowrap">
                ${ptScore}
              </span>
              <span className="hidden sm:inline text-[#38BDF8] whitespace-nowrap">
                +${ptTips}
              </span>
              {floorState.angryDepartures > 0 && (
                <span className="text-rose-400 whitespace-nowrap">
                  Angry {floorState.angryDepartures}
                </span>
              )}
            </div>
          )}

          {hasInspectPanOrZoom && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                recenterInspectCamera();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-[#0284C7]/90 backdrop-blur-md text-white border border-[#7DD3FC]/50 font-display font-bold text-xs shadow-lg hover:bg-[#0369A1] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Recenter</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setControlsCollapsed((v) => !v);
            }}
            aria-label="Toggle controls"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E1118]/88 backdrop-blur-md text-[#FFFDF7] border border-[#5E3E4D] font-display font-bold text-xs shadow-lg hover:bg-[#2F1B26] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-4 h-4 text-[#F7BA55]" />
            <span>{controlsCollapsed ? 'Controls' : 'Hide'}</span>
          </button>
        </div>
      </header>

      {/* Playtest Action Hint Ribbon */}
      {viewerMode === 'PLAYTEST' && playtestHintText && !isMenuOpen && (
        <div className="pointer-events-none fixed top-[58px] left-1/2 -translate-x-1/2 z-20 hidden sm:flex">
          <div className="px-3.5 py-1 rounded-full bg-[#1E1118]/82 backdrop-blur-md border border-[#5E3E4D]/80 text-[#FDE68A] font-display font-bold text-[11px] shadow-md whitespace-nowrap">
            {playtestHintText}
          </div>
        </div>
      )}

      {/* FLOATING COLLAPSIBLE BOTTOM DOCK */}
      {!controlsCollapsed && !isMenuOpen && (
        <footer className="fixed bottom-2.5 left-2.5 right-2.5 z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto max-w-[1140px] w-full rounded-2xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-2xl p-2 sm:p-2.5 space-y-1.5 text-[#FFFDF7]">
            {/* World W1-W12 + 5 Bonus Theme Picker */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setThemeIdx((idx) =>
                    idx <= 0 ? ALL_DIORAMA_THEMES.length - 1 : idx - 1
                  );
                }}
                aria-label="Previous theme"
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex-1 flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
                {WORLDS.map((w, idx) => {
                  const t = ALL_DIORAMA_THEMES[idx];
                  const active = idx === themeIdx;
                  return (
                    <button
                      key={`w-${w.worldNumber}`}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        setThemeIdx(idx);
                      }}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg font-mono font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                          : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: t.worldTheme.floorBase }}
                      />
                      <span>W{w.worldNumber}</span>
                    </button>
                  );
                })}

                <div className="w-px h-5 bg-[#5E3E4D] mx-1 shrink-0" />

                {EXPERIMENTAL_2D_THEMES.map((exp, expIdx) => {
                  const targetIdx = WORLDS.length + expIdx;
                  const active = targetIdx === themeIdx;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        soundFX.playUiNode();
                        setThemeIdx(targetIdx);
                      }}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#38BDF8] text-[#0F172A] shadow-[0_2px_0_#0284C7]'
                          : 'bg-[#2B1933] text-[#E0F2FE] hover:bg-[#3F254A]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: exp.worldTheme.floorBase }}
                      />
                      <span>{exp.name}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setThemeIdx((idx) =>
                    idx >= ALL_DIORAMA_THEMES.length - 1 ? 0 : idx + 1
                  );
                }}
                aria-label="Next theme"
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Upgrade Stage Selector (x1–x10) */}
            <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
              {UPGRADE_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  title={st.desc}
                  onClick={() => {
                    soundFX.playUiClick();
                    setStageInWorld(st.id);
                  }}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                    stageInWorld === st.id
                      ? 'bg-[#2E856E] text-white shadow-[0_2px_0_#1D5B4A]'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* PLAYTEST DEBUG ACTION ROW vs INSPECT CAMERA/SCENE ROW */}
            {viewerMode === 'PLAYTEST' ? (
              <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none py-0.5">
                <button
                  type="button"
                  onClick={() => handleSpawnGuest(1)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+Guest</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSpawnGuest(3)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Rush +3</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setInfPatience((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    infPatience
                      ? 'bg-[#EC4899] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>{infPatience ? '∞ Patience: ON' : '∞ Patience'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setAutoFillOrders((v) => !v);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    autoFillOrders
                      ? 'bg-[#A855F7] text-white'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{autoFillOrders ? 'Auto-Fill: ON' : 'Auto-Fill'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setSimSpeed((s) => (s === 1 ? 2 : 1));
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    simSpeed === 2
                      ? 'bg-[#F59E0B] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                  }`}
                >
                  {simSpeed === 2 ? (
                    <FastForward className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{simSpeed}x</span>
                </button>

                <button
                  type="button"
                  onClick={handleFastCook}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Fast Cook</span>
                </button>

                <button
                  type="button"
                  onClick={handleTriggerPhone}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    floorState.activePhoneCall
                      ? 'bg-[#38BDF8] text-[#0F172A]'
                      : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{floorState.activePhoneCall ? 'Call Active' : 'Phone'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleOutage}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    floorState.electricityOutage
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{floorState.electricityOutage ? 'Fix Power' : 'Outage'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleBusAll}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#BAE6FD] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Bus All</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    resetPlaytestFloor();
                  }}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <div className="w-px h-5 bg-[#5E3E4D] mx-0.5 shrink-0" />

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setRoomSize((s) => (s === 'STANDARD' ? 'EXPANDED' : 'STANDARD'));
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    roomSize === 'EXPANDED'
                      ? 'bg-[#F59E0B] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                  }`}
                >
                  <Expand className="w-3.5 h-3.5" />
                  <span>{roomSize === 'EXPANDED' ? 'Expanded 9' : 'Std 6'}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none w-full md:w-auto pb-0.5 md:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setCameraMode((m) => (m === 'FOLLOW' ? 'OVERVIEW' : 'FOLLOW'));
                      setPanOffset({ x: 0, y: 0 });
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      cameraMode === 'FOLLOW'
                        ? 'bg-[#38BDF8] text-[#0F172A]'
                        : 'bg-[#311B29] text-[#FDE68A] hover:bg-[#422638]'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{cameraMode === 'FOLLOW' ? 'Cam: Follow' : 'Cam: Overview'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setRoomSize((s) => (s === 'STANDARD' ? 'EXPANDED' : 'STANDARD'));
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      roomSize === 'EXPANDED'
                        ? 'bg-[#F59E0B] text-[#2A1824]'
                        : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                    }`}
                  >
                    <Expand className="w-3.5 h-3.5" />
                    <span>{roomSize === 'EXPANDED' ? 'Room: Expanded 9' : 'Room: Std 6'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setAutoPatrol((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      autoPatrol
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Navigation className="w-3 h-3" />
                    <span>{autoPatrol ? 'Patrol On' : 'Tap Walk'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setBlackoutBg((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      blackoutBg
                        ? 'bg-[#09090B] text-[#FDE047] ring-1 ring-[#FDE047]/70'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Contrast className="w-3 h-3" />
                    <span>Black BG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setExteriorBorder((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      exteriorBorder
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Frame className="w-3 h-3" />
                    <span>Ext. Props</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setStylistDecorated((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      stylistDecorated
                        ? 'bg-[#D946EF] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Stylist</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setShowDemoGuests((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      showDemoGuests
                        ? 'bg-[#38BDF8] text-[#0F172A]'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Users className="w-3 h-3" />
                    <span>Guests</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setShowAllStations((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 cursor-pointer whitespace-nowrap ${
                      showAllStations
                        ? 'bg-[#F7BA55] text-[#2A1824]'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    Stations
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setAnimateMotion((v) => !v);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      animateMotion
                        ? 'bg-[#A855F7] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Motion</span>
                  </button>
                </div>

                <div className="hidden md:flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setFrameGuide((m) => (m === 'DESKTOP' ? 'OFF' : 'DESKTOP'));
                    }}
                    className={`min-h-[34px] px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                      frameGuide === 'DESKTOP'
                        ? 'bg-[#FDE047] text-[#2A1824]'
                        : 'bg-[#311B29] text-[#D7C4AB]'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>16:9</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setFrameGuide((m) => (m === 'MOBILE' ? 'OFF' : 'MOBILE'));
                    }}
                    className={`min-h-[34px] px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                      frameGuide === 'MOBILE'
                        ? 'bg-[#FDE047] text-[#2A1824]'
                        : 'bg-[#311B29] text-[#D7C4AB]'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>9:16</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
};
