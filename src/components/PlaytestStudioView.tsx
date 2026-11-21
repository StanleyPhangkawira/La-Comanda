import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gauge, Play, RotateCcw } from 'lucide-react';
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
  StarDifficulty,
  TicketQuestion,
} from '../types/game';
import { DioramaCafeFloor } from './DioramaCafeFloor';
import { IsometricCafeFloor } from './IsometricCafeFloor';
import { World1Hybrid3DFloor } from './diorama3d/World1Hybrid3DFloor';
import { ShiftHudConsole } from './ShiftHudConsole';
import { OrderTicketDrawer } from './OrderTicketDrawer';
import { ElectricityWiringModal } from './ElectricityWiringModal';
import { PowerOutageOverlay } from './PowerOutageOverlay';
import { Diorama2DThemeId, Diorama2DThemeSpec } from './diorama2d/diorama2dThemes';
import { DioramaRoomSize } from './diorama2d/dioramaPerspective';
import { soundFX } from '../utils/sound';
import { exportDioramaSvgToPng } from '../utils/dioramaScreenshotExport';
import { DioramaTableEditorBar } from './diorama2d/DioramaTableEditorBar';
import {
  ALL_DIORAMA_THEMES,
  CameraMode,
  FrameGuideMode,
  StudioRenderer,
  ViewerMode,
  buildInspectDemoSceneData,
  getPlaytestCapacities,
} from './diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from './diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from './diorama2d/viewer/useRoomCustomizationState';
import { DioramaInspectStage } from './diorama2d/viewer/DioramaInspectStage';
import { PlaytestStudioTopBars } from './diorama2d/viewer/PlaytestStudioTopBars';
import { PlaytestStudioBottomDock } from './diorama2d/viewer/PlaytestStudioBottomDock';
import {
  CustomRoomLayout,
  RoomEditorTarget,
  SerializedCustomLevelTable,
} from '../utils/customRoomLayout';
import { PlaceablePropKind } from '../utils/roomCustomizationTypes';

interface PlaytestStudioViewProps {
  onBack: () => void;
}

const NOOP = () => {};
const RENDERER_CYCLE: StudioRenderer[] = ['THREE_D', 'DIORAMA_2D', 'CLASSIC_2D'];

export const PlaytestStudioView: React.FC<PlaytestStudioViewProps> = ({ onBack }) => {
  const isMobileViewport = useIsMobileViewport();
  const isMobileViewportRef = useRef<boolean>(isMobileViewport);
  useEffect(() => {
    isMobileViewportRef.current = isMobileViewport;
  }, [isMobileViewport]);

  // Core studio navigation: 3D Diorama default, Playtest default, World 1 Stage 7
  const [renderer, setRenderer] = useState<StudioRenderer>('THREE_D');
  const [viewerMode, setViewerMode] = useState<ViewerMode>('PLAYTEST');
  const [themeIdx, setThemeIdx] = useState<number>(0);
  const [stageInWorld, setStageInWorld] = useState<number>(7);
  const [roomSize, setRoomSize] = useState<DioramaRoomSize>('STANDARD');
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [showShiftHud, setShowShiftHud] = useState<boolean>(false);

  // 3D Diorama specific toggles
  const [allowOrbitInspect, setAllowOrbitInspect] = useState<boolean>(false);
  const [resetCamSignal, setResetCamSignal] = useState<number>(0);
  const [peopleMode, setPeopleMode] = useState<'2D' | '3D'>('2D');
  const [forceStylizedTables, setForceStylizedTables] = useState<boolean>(false);

  // Playtest optional debug toggles — full base rules by default
  const [infPatience, setInfPatience] = useState<boolean>(false);
  const [autoFillOrders, setAutoFillOrders] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);

  // 2D Diorama AI-Assist Screenshot capture
  const [aiScreenshotMode, setAiScreenshotMode] = useState<boolean>(false);
  const [aiShowLabels, setAiShowLabels] = useState<boolean>(true);
  const [aiExportStatus, setAiExportStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const playtestSvgElRef = useRef<SVGSVGElement | null>(null);
  const handlePlaytestSvgRef = useCallback((el: SVGSVGElement | null) => {
    playtestSvgElRef.current = el;
  }, []);

  // Inspect & shared visual settings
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

  const effectiveRoomSize: DioramaRoomSize = renderer === 'CLASSIC_2D' ? 'STANDARD' : roomSize;

  // Auto-exit AI Screenshot if leaving 2D Diorama Playtest
  useEffect(() => {
    if ((viewerMode !== 'PLAYTEST' || renderer !== 'DIORAMA_2D') && aiScreenshotMode) {
      setAiScreenshotMode(false);
    }
  }, [viewerMode, renderer, aiScreenshotMode]);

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
  const bonusThemeId: Diorama2DThemeId | null = isExperimental
    ? (currentTheme.id as Diorama2DThemeId)
    : null;
  const worldNumber = currentTheme.kind === 'WORLD' ? (currentTheme.worldNumber ?? 1) : 1;
  const levelNumber =
    currentTheme.kind === 'WORLD'
      ? (worldNumber - 1) * 10 + stageInWorld
      : 60 + stageInWorld;

  // ============================================================================
  // SHARED REAL BASE-GAME ENGINE FOR PLAYTEST MODE (ALL 3 RENDERERS)
  // ============================================================================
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

  // Station unlocks: All Stations toggle vs authentic shift-level progression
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

  const isAiCaptureActive =
    viewerMode === 'PLAYTEST' && renderer === 'DIORAMA_2D' && aiScreenshotMode;
  const [tableEditorPaused, setTableEditorPaused] = useState<boolean>(false);

  const floorController = useShiftFloorController({
    roomSize: effectiveRoomSize,
    screen: viewerMode === 'PLAYTEST' ? 'PLAYING' : 'MAIN_MENU',
    shiftStatus: isAiCaptureActive || tableEditorPaused ? 'PAUSED' : ptShiftStatus,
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
    viewerMode: renderer === 'CLASSIC_2D' ? 'INSPECT' : viewerMode,
    roomSize: effectiveRoomSize,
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

  const getCurrentTablesSnapshot = useCallback((): SerializedCustomLevelTable[] => {
    return floorStateRef.current.slots.map((s) => ({
      capacity: s.capacity,
      x: Math.round(s.x),
      y: Math.round(s.y),
      isDecorated: s.isDecorated,
      seatColors: s.seatColors ? [...s.seatColors] : undefined,
    }));
  }, [floorStateRef]);

  const handleApplyPresetRoomAndTables = useCallback(
    (
      nextRoomSize: DioramaRoomSize,
      room: CustomRoomLayout,
      tables: SerializedCustomLevelTable[]
    ) => {
      if (nextRoomSize !== roomSize) {
        setRoomSize(nextRoomSize);
      }
      roomEditor.handleEditorImportJson(JSON.stringify({ version: 1, room, tables }));
    },
    [roomSize, roomEditor]
  );

  const roomCustomization = useRoomCustomizationState({
    isPlaytestMode: viewerMode === 'PLAYTEST',
    roomSize: effectiveRoomSize,
    customRoomLayout: roomEditor.customRoomLayout,
    getCurrentTablesSnapshot,
    onApplyPresetRoomAndTables: handleApplyPresetRoomAndTables,
  });

  const handleCombinedEditorMoveTarget = useCallback(
    (target: RoomEditorTarget, rawCanonX: number, rawCanonY: number) => {
      if (target.kind === 'PROP') {
        const snap = roomEditor.editorSnapGrid ? 16 : 1;
        const x = Math.round(rawCanonX / snap) * snap;
        const y = Math.round(rawCanonY / snap) * snap;
        roomCustomization.handleUpdateCustomProp(target.propId, { x, y });
        return;
      }
      if (target.kind === 'ELEVATION') {
        const snap = roomEditor.editorSnapGrid ? 16 : 1;
        const x = Math.round(rawCanonX / snap) * snap;
        const y = Math.round(rawCanonY / snap) * snap;
        roomCustomization.handleUpdateElevationZone(target.zoneId, { x, y });
        return;
      }
      roomEditor.handleEditorMoveTarget(target, rawCanonX, rawCanonY);
    },
    [roomEditor, roomCustomization]
  );

  const handleAddElevationZoneAndSelect = useCallback(
    (kind: 'RAISED' | 'SUNKEN') => {
      const zone = roomCustomization.handleAddElevationZone(kind);
      roomEditor.setEditorSelection({ kind: 'ELEVATION', zoneId: zone.id });
    },
    [roomCustomization, roomEditor]
  );

  const handleAddCustomPropAndSelect = useCallback(
    (kind: PlaceablePropKind) => {
      const prop = roomCustomization.handleAddCustomProp(kind);
      roomEditor.setEditorSelection({ kind: 'PROP', propId: prop.id });
    },
    [roomCustomization, roomEditor]
  );

  const handleDeleteElevationZoneAndClear = useCallback(
    (zoneId: string) => {
      roomCustomization.handleDeleteElevationZone(zoneId);
      if (
        roomEditor.editorSelection?.kind === 'ELEVATION' &&
        roomEditor.editorSelection.zoneId === zoneId
      ) {
        roomEditor.setEditorSelection(null);
      }
    },
    [roomCustomization, roomEditor]
  );

  const handleDeleteCustomPropAndClear = useCallback(
    (propId: string) => {
      roomCustomization.handleDeleteCustomProp(propId);
      if (
        roomEditor.editorSelection?.kind === 'PROP' &&
        roomEditor.editorSelection.propId === propId
      ) {
        roomEditor.setEditorSelection(null);
      }
    },
    [roomCustomization, roomEditor]
  );

  const isTableEditorActive =
    renderer !== 'CLASSIC_2D' && viewerMode === 'PLAYTEST' && roomEditor.isTableEditorActive;

  useEffect(() => {
    setTableEditorPaused(isTableEditorActive);
  }, [isTableEditorActive]);

  const handleChangeRenderer = useCallback(
    (next: StudioRenderer) => {
      if (next !== 'DIORAMA_2D') {
        setAiScreenshotMode(false);
      }
      if (next === 'CLASSIC_2D') {
        roomEditor.setTableEditorMode(false);
        if (roomSize === 'EXPANDED') {
          setRoomSize('STANDARD');
        }
      }
      // Experimental 3D worlds are strictly 3D-only; snap back to World 1 when leaving 3D
      if (next !== 'THREE_D' && themeIdx >= WORLDS.length) {
        setThemeIdx(0);
      }
      if (next === 'THREE_D') {
        setAllowOrbitInspect(viewerMode === 'INSPECT' && !roomEditor.isTableEditorActive);
      }
      setRenderer(next);
    },
    [roomEditor, roomSize, viewerMode, themeIdx]
  );

  const handleCycleRenderer = useCallback(() => {
    const idx = RENDERER_CYCLE.indexOf(renderer);
    const next = RENDERER_CYCLE[(idx + 1) % RENDERER_CYCLE.length];
    handleChangeRenderer(next);
  }, [renderer, handleChangeRenderer]);

  const handleChangeViewerMode = useCallback(
    (next: ViewerMode) => {
      if (next === 'INSPECT') {
        setAiScreenshotMode(false);
        roomEditor.setTableEditorMode(false);
        setShowShiftHud(false);
        setSelectedSlotIndex(null);
        setIsPhoneMenuOpen(false);
        setPtShiftStatus('PLAYING');
        if (renderer === 'THREE_D') {
          setAllowOrbitInspect(true);
        }
      } else {
        if (renderer === 'THREE_D') {
          setAllowOrbitInspect(false);
        }
      }
      setViewerMode(next);
    },
    [renderer, roomEditor, setSelectedSlotIndex, setIsPhoneMenuOpen]
  );

  const handleToggleShiftHud = useCallback(() => {
    setShowShiftHud((prev) => {
      const next = !prev;
      if (next) {
        setControlsCollapsed(true);
      } else {
        setControlsCollapsed(false);
        setPtShiftStatus('PLAYING');
      }
      return next;
    });
  }, []);

  const handleToggleControlsCollapsed = useCallback(() => {
    setControlsCollapsed((prev) => {
      const next = !prev;
      if (!next) {
        setShowShiftHud(false);
        setPtShiftStatus('PLAYING');
      }
      return next;
    });
  }, []);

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
      const sizeTag = effectiveRoomSize === 'EXPANDED' ? 'expanded' : 'standard';
      const filename = `diorama-ai-guide-${slug || 'room'}-${sizeTag}.png`;
      await exportDioramaSvgToPng(svgEl, effectiveRoomSize, filename, 1920);
      setAiExportStatus('saved');
      window.setTimeout(() => setAiExportStatus('idle'), 1800);
    } catch {
      setAiExportStatus('idle');
    }
  }, [aiExportStatus, currentTheme.name, effectiveRoomSize]);

  const ticketController = useOrderTicketController({
    roomSize: effectiveRoomSize,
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
    roomEditor.resetRoomLayoutToDefault(effectiveRoomSize);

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
    roomEditor.resetRoomLayoutToDefault,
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

  const handleEnterAiScreenshot = useCallback(() => {
    if (renderer !== 'DIORAMA_2D') return;
    soundFX.playUiClick();
    roomEditor.setTableEditorMode(false);
    setShowShiftHud(false);
    setAiScreenshotMode(true);
  }, [renderer, roomEditor]);

  const handleOpenRoomEditor = useCallback(() => {
    if (renderer === 'CLASSIC_2D') return;
    if (renderer === 'THREE_D') {
      setAllowOrbitInspect(false);
    }
    setShowShiftHud(false);
    roomEditor.handleOpenTableEditor();
  }, [renderer, roomEditor]);

  // Deterministic Inspect showcase data for 3D Diorama and Classic 2D Inspect modes
  const inspectDemoData = useMemo(
    () =>
      buildInspectDemoSceneData(
        renderer === 'THREE_D' ? effectiveRoomSize : 'STANDARD',
        stageInWorld,
        worldNumber,
        isExperimental,
        levelNumber,
        showDemoGuests,
        stylistDecorated
      ),
    [
      renderer,
      effectiveRoomSize,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      showDemoGuests,
      stylistDecorated,
    ]
  );

  const inspectIdleServer = useMemo(
    () => createInitialServer(renderer === 'THREE_D' ? effectiveRoomSize : 'STANDARD'),
    [renderer, effectiveRoomSize]
  );
  const inspectIdleChef = useMemo(
    () => createInitialChef(renderer === 'THREE_D' ? effectiveRoomSize : 'STANDARD'),
    [renderer, effectiveRoomSize]
  );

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
    if (viewerMode !== 'PLAYTEST') return null;
    if (renderer === 'THREE_D' && allowOrbitInspect) {
      return '3D Orbit Camera Active — Drag to rotate, scroll to zoom, or switch to Cam: 1:1 to interact with the floor';
    }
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
    return 'Drag waiting guests to tables (scroll rotates seats) · Click ready tables for orders · Switch 3D, 2D & Classic live';
  }, [
    viewerMode,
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

  const commonPlaytestFloorProps = {
    worldNumber,
    levelNumber,
    hasMoreCustomers: hasIncomingCustomers,
    slots: floorState.slots,
    waitingQueue: floorState.waitingQueue,
    selectedSlotIndex,
    selectedTrayId,
    isDrinkArmed,
    server: floorState.server,
    chef: floorState.chef,
    passSlots: floorState.passSlots,
    actionChain: floorState.actionChain,
    onSelectReadyTray: handleSelectReadyTray,
    onClickPassSlot: handleClickPassSlot,
    onToggleDrinkArmed: handleToggleDrinkArmed,
    onClickCoolerStation: handleClickCoolerStation,
    onSeatPartyImmediate: handleSeatPartyImmediate,
    onClickTable: handleClickTable,
    onClickFloor: handleClickFloor,
    onDragServeTray: handleDragServeTray,
    hasDrinkCooler,
    coolerReady: floorState.coolerReady,
    coolerCooldownProgress,
    onGiveDrink: handleGiveDrink,
    hasPodium,
    podiumReady: floorState.podiumReady,
    podiumCooldownProgress,
    podiumActiveSec: floorState.podiumActiveSec,
    onUsePodium: handleUsePodium,
    hasDessertStand,
    isDessertArmed,
    onToggleDessertArmed: handleToggleDessertArmed,
    onClickDessertStation: handleClickDessertStation,
    onGiveDessert: handleGiveDessert,
    hasTapasStand,
    isTapasArmed,
    onToggleTapasArmed: handleToggleTapasArmed,
    onClickTapasStation: handleClickTapasStation,
    onGiveTapas: handleGiveTapas,
    hasVinylPlayer,
    vinylUsesRemaining: floorState.vinylUsesRemaining,
    vinylActiveSec: floorState.vinylActiveSec,
    vinylCooldownSec: floorState.vinylCooldownSec,
    onUseVinyl: handleUseVinyl,
    stylistAvailable: floorState.stylistAvailable || showAllStations,
    isStylistArmed,
    onToggleStylistArmed: handleToggleStylistArmed,
    onAssignStylist: handleAssignStylist,
    hasElectricityPanel,
    electricityOutage: floorState.electricityOutage,
    onClickElectricityPanel: handleClickElectricityPanel,
    onPanelAnchorChange: setPanelAnchor,
    hasPhoneOrders,
    activePhoneCall: floorState.activePhoneCall,
    packagingSlot: floorState.packagingSlot,
    floatingPopups: floorState.floatingPopups,
    smokePuffs: floorState.smokePuffs,
    floorTapRing: floorState.floorTapRing,
    onClickPhone: handleClickPhone,
    onClickPackagingTable: handleClickPackagingTable,
    onDragServePackaging: handleDragServePackaging,
    startingPeriodSec: 0,
    floorDiff: null,
    isMobileLayout: isMobileViewport,
  };

  const stageBgColor =
    renderer === 'CLASSIC_2D'
      ? currentTheme.worldTheme.stageBg
      : isAiCaptureActive || (renderer === 'DIORAMA_2D' && (blackoutBg || customBgUrl))
      ? '#000000'
      : currentTheme.exterior.backdropTop;

  const isShiftHudVisible =
    viewerMode === 'PLAYTEST' && showShiftHud && !isAiCaptureActive && !isTableEditorActive;

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden select-none"
      style={{ backgroundColor: stageBgColor }}
    >
      <input
        ref={customBgInputRef}
        type="file"
        accept="image/*"
        onChange={handleCustomBgFileChange}
        className="hidden"
      />

      {/* STAGE LAYER: PLAYTEST (ALL 3 RENDERERS) vs INSPECT (ALL 3 RENDERERS) */}
      {viewerMode === 'PLAYTEST' ? (
        <main className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none flex items-center justify-center">
          {renderer === 'THREE_D' ? (
            <World1Hybrid3DFloor
              {...commonPlaytestFloorProps}
              roomSize={effectiveRoomSize}
              roomLayoutRev={roomEditor.roomLayoutRev}
              customizationExtra={roomCustomization.extra}
              customizationRev={roomCustomization.customizationRev}
              bonusThemeId={bonusThemeId}
              forceStylizedTables={forceStylizedTables}
              allowOrbitInspect={allowOrbitInspect && !isTableEditorActive}
              resetCameraSignal={resetCamSignal}
              showAllStations={showAllStations}
              peopleMode={peopleMode}
              tableEditorMode={isTableEditorActive}
              editorSelection={roomEditor.editorSelection}
              editorValidationBySlot={roomEditor.editorValidation?.bySlotIndex}
              editorSnapGrid={roomEditor.editorSnapGrid}
              onEditorSelectTarget={roomEditor.setEditorSelection}
              onEditorMoveTarget={handleCombinedEditorMoveTarget}
            />
          ) : renderer === 'DIORAMA_2D' ? (
            <DioramaCafeFloor
              {...commonPlaytestFloorProps}
              overrideDioramaTheme={currentTheme}
              stageInWorldOverride={stageInWorld}
              roomSize={effectiveRoomSize}
              roomLayoutRev={roomEditor.roomLayoutRev}
              customizationExtra={roomCustomization.extra}
              customizationRev={roomCustomization.customizationRev}
              blackoutBg={blackoutBg}
              customBgUrl={customBgUrl}
              tablePerspective={tablePerspective}
              exteriorBorder={exteriorBorder}
              animateMotion={animateMotion}
              aiScreenshotMode={isAiCaptureActive}
              aiShowZoneLabels={aiShowLabels}
              onSvgElementRef={handlePlaytestSvgRef}
              tableEditorMode={isTableEditorActive}
              editorSelection={roomEditor.editorSelection}
              editorValidationBySlot={roomEditor.editorValidation?.bySlotIndex}
              editorSnapGrid={roomEditor.editorSnapGrid}
              onEditorSelectTarget={roomEditor.setEditorSelection}
              onEditorMoveTarget={handleCombinedEditorMoveTarget}
            />
          ) : (
            <IsometricCafeFloor
              {...commonPlaytestFloorProps}
              overrideWorldTheme={isExperimental ? currentTheme.worldTheme : undefined}
            />
          )}

          {!isAiCaptureActive && !isTableEditorActive && (
            <PowerOutageOverlay
              active={floorState.electricityOutage && ptShiftStatus === 'PLAYING'}
              wiringModalOpen={isWiringModalOpen}
              panelAnchor={panelAnchor}
            />
          )}

          {!isAiCaptureActive &&
            !isTableEditorActive &&
            isWiringModalOpen &&
            floorState.electricityOutage &&
            ptShiftStatus === 'PLAYING' && (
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

          {!isAiCaptureActive && !isTableEditorActive && (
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
              onOpenShiftGuide={NOOP}
              onRevealWrongAnswer={ticketController.handleRevealWrongAnswer}
              onConfirmCluelessReveal={ticketController.handleCluelessReveal}
              onAnswerSubmit={ticketController.handleAnswerSubmit}
              onInsertAccent={ticketController.handleInsertAccent}
              onPlayTileTap={() => soundFX.playUiClick()}
            />
          )}
        </main>
      ) : renderer === 'DIORAMA_2D' ? (
        <DioramaInspectStage
          currentTheme={currentTheme}
          roomSize={effectiveRoomSize}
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
      ) : renderer === 'THREE_D' ? (
        <main className="fixed inset-0 w-full h-[100dvh] overflow-hidden touch-none">
          <World1Hybrid3DFloor
            worldNumber={worldNumber}
            levelNumber={levelNumber}
            hasMoreCustomers={showDemoGuests}
            slots={inspectDemoData.slots}
            waitingQueue={inspectDemoData.waitingQueue}
            selectedSlotIndex={null}
            selectedTrayId={null}
            isDrinkArmed={false}
            server={inspectIdleServer}
            chef={inspectIdleChef}
            passSlots={[null, null, null, null]}
            actionChain={{ type: null, count: 0, visibleSec: 0 }}
            onSelectReadyTray={NOOP}
            onToggleDrinkArmed={NOOP}
            onSeatPartyImmediate={NOOP}
            onClickTable={NOOP}
            onDragServeTray={NOOP}
            hasDrinkCooler={hasDrinkCooler}
            coolerReady={true}
            coolerCooldownProgress={100}
            onGiveDrink={NOOP}
            hasPodium={hasPodium}
            podiumReady={true}
            podiumCooldownProgress={100}
            hasDessertStand={hasDessertStand}
            hasTapasStand={hasTapasStand}
            hasVinylPlayer={hasVinylPlayer}
            vinylUsesRemaining={2}
            stylistAvailable={showAllStations}
            hasElectricityPanel={hasElectricityPanel}
            electricityOutage={false}
            hasPhoneOrders={hasPhoneOrders}
            activePhoneCall={null}
            packagingSlot={null}
            floatingPopups={[]}
            smokePuffs={[]}
            floorTapRing={null}
            isMobileLayout={isMobileViewport}
            roomSize={effectiveRoomSize}
            roomLayoutRev={roomEditor.roomLayoutRev}
            customizationExtra={roomCustomization.extra}
            customizationRev={roomCustomization.customizationRev}
            bonusThemeId={bonusThemeId}
            forceStylizedTables={forceStylizedTables}
            allowOrbitInspect={allowOrbitInspect}
            resetCameraSignal={resetCamSignal}
            showAllStations={showAllStations}
            peopleMode={peopleMode}
          />
        </main>
      ) : (
        <main className="fixed inset-0 w-full h-[100dvh] flex items-center justify-center overflow-hidden">
          <IsometricCafeFloor
            worldNumber={isExperimental ? 0 : worldNumber}
            overrideWorldTheme={isExperimental ? currentTheme.worldTheme : undefined}
            levelNumber={levelNumber}
            hasMoreCustomers={showDemoGuests}
            slots={inspectDemoData.slots}
            waitingQueue={inspectDemoData.waitingQueue}
            selectedSlotIndex={null}
            selectedTrayId={null}
            isDrinkArmed={false}
            server={inspectIdleServer}
            chef={inspectIdleChef}
            passSlots={[null, null, null, null]}
            actionChain={{ type: null, count: 0, visibleSec: 0 }}
            onSelectReadyTray={NOOP}
            onToggleDrinkArmed={NOOP}
            onSeatPartyImmediate={NOOP}
            onClickTable={NOOP}
            onDragServeTray={NOOP}
            hasDrinkCooler={hasDrinkCooler}
            coolerReady={true}
            coolerCooldownProgress={100}
            onGiveDrink={NOOP}
            hasPodium={hasPodium}
            podiumReady={true}
            podiumCooldownProgress={100}
            hasDessertStand={hasDessertStand}
            hasTapasStand={hasTapasStand}
            hasVinylPlayer={hasVinylPlayer}
            vinylUsesRemaining={2}
            stylistAvailable={showAllStations}
            hasElectricityPanel={hasElectricityPanel}
            electricityOutage={false}
            hasPhoneOrders={hasPhoneOrders}
            activePhoneCall={null}
            packagingSlot={null}
            floatingPopups={[]}
            smokePuffs={[]}
            floorTapRing={null}
          />
        </main>
      )}

      {/* OPTIONAL LIVE IN-GAME SHIFT HUD CONSOLE */}
      {isShiftHudVisible && (
        <ShiftHudConsole
          hasIncomingCustomers={hasIncomingCustomers}
          customersServed={ptServed}
          dailyTotalParties={dailyTotalParties}
          angryDepartures={floorState.angryDepartures}
          score={ptScore}
          shiftTipsEarned={ptTips}
          combo={ptCombo}
          expertScore={expertScore}
          isExpertAchieved={isExpertAchieved}
          expertProgressPct={expertProgressPct}
          shiftStatus={ptShiftStatus}
          customSession={null}
          currentLevelNumber={levelNumber}
          selectedDifficulty={selectedDifficulty}
          visualStyle={
            renderer === 'THREE_D'
              ? 'THREE_D'
              : renderer === 'DIORAMA_2D'
              ? 'DIORAMA'
              : 'CLASSIC'
          }
          onToggleVisualStyle={() => {
            soundFX.playUiClick();
            handleCycleRenderer();
          }}
          onTogglePause={() => {
            soundFX.playUiClick();
            setPtShiftStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
          }}
        />
      )}

      {/* PAUSE OVERLAY (When paused via Shift HUD) */}
      {viewerMode === 'PLAYTEST' && ptShiftStatus === 'PAUSED' && !isTableEditorActive && !isAiCaptureActive && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55">
          <div className="cozy-slab-plum rounded-3xl p-6 w-[300px] flex flex-col gap-3 items-center text-center">
            <h2 className="font-display font-extrabold text-xl text-[#FFFDF7]">
              Shift {levelNumber} Paused
            </h2>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPtShiftStatus('PLAYING');
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                resetPlaytestFloor();
              }}
              className="w-full py-2.5 rounded-xl bg-[#4e2642] hover:bg-[#5e2f50] text-[#FFFDF7] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Floor</span>
            </button>
            {showShiftHud && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setShowShiftHud(false);
                  setControlsCollapsed(false);
                  setPtShiftStatus('PLAYING');
                }}
                className="w-full py-2 rounded-xl bg-[#3b1c32] hover:bg-[#4e2642] text-[#FDE68A] font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>Hide Shift HUD &amp; Show Dock</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onBack();
              }}
              className="w-full py-2 rounded-xl bg-[#2a1223] hover:bg-[#3b1c32] text-[#e8d8c0] font-display font-bold text-xs cursor-pointer"
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      )}

      {/* TOP STUDIO BAR & AI SCREENSHOT BAR */}
      <PlaytestStudioTopBars
        renderer={renderer}
        onChangeRenderer={handleChangeRenderer}
        viewerMode={viewerMode}
        onChangeViewerMode={handleChangeViewerMode}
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
        showShiftHud={showShiftHud}
        onToggleShiftHud={handleToggleShiftHud}
        isAiCaptureActive={isAiCaptureActive}
        isTableEditorActive={isTableEditorActive}
        isMenuOpen={isMenuOpen}
        aiShowLabels={aiShowLabels}
        aiExportStatus={aiExportStatus}
        onToggleAiShowLabels={() => setAiShowLabels((v) => !v)}
        onDownloadAiScreenshot={handleDownloadAiScreenshot}
        onExitAiScreenshot={() => setAiScreenshotMode(false)}
        onEnterAiScreenshot={handleEnterAiScreenshot}
        onOpenTableEditor={handleOpenRoomEditor}
        hasInspectPanOrZoom={hasInspectPanOrZoom}
        onRecenterInspectCamera={() => setInspectRecenterSignal((n) => n + 1)}
        controlsCollapsed={controlsCollapsed}
        onToggleControlsCollapsed={handleToggleControlsCollapsed}
        playtestHintText={playtestHintText}
      />

      {/* UPGRADED WHOLE ROOM EDITOR BAR (3D DIORAMA & 2D DIORAMA) */}
      {isTableEditorActive && roomEditor.editorValidation && (
        <DioramaTableEditorBar
          roomSize={effectiveRoomSize}
          customRoomLayout={roomEditor.customRoomLayout}
          customizationExtra={roomCustomization.extra}
          savedPresets={roomCustomization.presets}
          activePresetId={roomCustomization.activePresetId}
          slots={floorState.slots}
          selection={roomEditor.editorSelection}
          validation={roomEditor.editorValidation}
          snapGrid={roomEditor.editorSnapGrid}
          onToggleSnapGrid={() => {
            soundFX.playUiClick();
            roomEditor.setEditorSnapGrid((v) => !v);
          }}
          onResizeRoom={roomEditor.handleEditorResizeRoom}
          onApplyRoomTemplate={(tpl) => {
            roomEditor.handleEditorApplyRoomTemplate(tpl);
            if (tpl === 'DEFAULT') {
              roomCustomization.handleResetExtra();
            }
          }}
          onFlipKitchenPassSide={roomEditor.handleEditorFlipKitchenPassSide}
          onSetWaitingSpacing={roomEditor.handleEditorSetWaitingSpacing}
          onResetTargetPosition={roomEditor.handleEditorResetTargetPosition}
          onAddTable={roomEditor.handleEditorAddTable}
          onAutoArrange={roomEditor.handleEditorAutoArrange}
          onApplyPreset={roomEditor.handleEditorApplyPreset}
          onUpdateCapacity={roomEditor.handleEditorUpdateCapacity}
          onSetTableSeatingStyle={roomCustomization.handleSetTableSeatingStyle}
          onToggleDecorated={roomEditor.handleEditorToggleDecorated}
          onSetSeatColor={roomEditor.handleEditorSetSeatColor}
          onDuplicateTable={roomEditor.handleEditorDuplicateTable}
          onDeleteTable={roomEditor.handleEditorDeleteTable}
          onSetRoomShape={roomCustomization.handleSetRoomShape}
          onAddElevationZone={handleAddElevationZoneAndSelect}
          onUpdateElevationZone={roomCustomization.handleUpdateElevationZone}
          onCycleElevationMaterial={roomCustomization.handleCycleElevationMaterial}
          onDeleteElevationZone={handleDeleteElevationZoneAndClear}
          onAddCustomProp={handleAddCustomPropAndSelect}
          onUpdateCustomProp={roomCustomization.handleUpdateCustomProp}
          onDeleteCustomProp={handleDeleteCustomPropAndClear}
          onClearPropsAndZones={roomCustomization.handleClearCustomPropsAndZones}
          onSetLightingPreset={roomCustomization.handleSetLightingPreset}
          onUpdateLighting={roomCustomization.handleUpdateLighting}
          onSaveNamedPreset={roomCustomization.handleSavePreset}
          onLoadNamedPreset={roomCustomization.handleLoadPreset}
          onDuplicateNamedPreset={roomCustomization.handleDuplicatePreset}
          onDeleteNamedPreset={roomCustomization.handleDeletePreset}
          onImportJson={roomEditor.handleEditorImportJson}
          onDone={roomEditor.handleCloseTableEditor}
        />
      )}

      {/* COLLAPSIBLE BOTTOM STUDIO DOCK */}
      {!controlsCollapsed &&
        !isMenuOpen &&
        !isAiCaptureActive &&
        !isTableEditorActive &&
        !isShiftHudVisible && (
          <PlaytestStudioBottomDock
            renderer={renderer}
            viewerMode={viewerMode}
            themeIdx={themeIdx}
            onSelectThemeIdx={setThemeIdx}
            stageInWorld={stageInWorld}
            onSelectStageInWorld={setStageInWorld}
            showAllStations={showAllStations}
            onToggleShowAllStations={() => setShowAllStations((v) => !v)}
            allowOrbitInspect={allowOrbitInspect}
            onToggleAllowOrbitInspect={() => setAllowOrbitInspect((v) => !v)}
            onReset3DCamera={() => setResetCamSignal((n) => n + 1)}
            peopleMode={peopleMode}
            onTogglePeopleMode={() => setPeopleMode((m) => (m === '2D' ? '3D' : '2D'))}
            forceStylizedTables={forceStylizedTables}
            onToggleForceStylizedTables={() => setForceStylizedTables((v) => !v)}
            roomSize={effectiveRoomSize}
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
            onOpenTableEditor={handleOpenRoomEditor}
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
