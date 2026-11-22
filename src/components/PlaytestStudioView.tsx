import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gauge, Play, RotateCcw } from 'lucide-react';
import { WORLDS } from '../data/curriculum';
import { useIsMobileViewport } from '../utils/mobileViewport';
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
import { ALL_DIORAMA_THEMES, StudioRenderer } from './diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from './diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from './diorama2d/viewer/useRoomCustomizationState';
import { PlaytestStudioTopBars } from './diorama2d/viewer/PlaytestStudioTopBars';
import { PlaytestStudioBottomDock } from './diorama2d/viewer/PlaytestStudioBottomDock';
import { StudioWorldStageModal } from './diorama2d/viewer/StudioWorldStageModal';
import { usePlaytestSandbox } from '../hooks/usePlaytestSandbox';
import { getCampaignRoomSizeForLevel } from '../engine/worldMechanics';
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

  // Unified 3D Sandbox Studio State (no Inspect split)
  const [renderer, setRenderer] = useState<StudioRenderer>('THREE_D');
  const [themeIdx, setThemeIdx] = useState<number>(0);
  const [stageInWorld, setStageInWorld] = useState<number>(7);
  const [roomSize, setRoomSize] = useState<DioramaRoomSize>('STANDARD');
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [showShiftHud, setShowShiftHud] = useState<boolean>(false);
  const [worldPickerOpen, setWorldPickerOpen] = useState<boolean>(false);

  // 3D Diorama specific toggles
  const [allowOrbitInspect, setAllowOrbitInspect] = useState<boolean>(false);
  const [resetCamSignal, setResetCamSignal] = useState<number>(0);
  const [peopleMode, setPeopleMode] = useState<'2D' | '3D'>('2D');
  const [forceStylizedTables, setForceStylizedTables] = useState<boolean>(false);

  // Sandbox simulation toggles
  const [infPatience, setInfPatience] = useState<boolean>(false);
  const [autoFillOrders, setAutoFillOrders] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);
  const [showAllStations, setShowAllStations] = useState<boolean>(true);

  // 2D Diorama background & capture state
  const [blackoutBg, setBlackoutBg] = useState<boolean>(false);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const customBgInputRef = useRef<HTMLInputElement | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  customBgUrlRef.current = customBgUrl;
  const [aiScreenshotMode, setAiScreenshotMode] = useState<boolean>(false);
  const [aiShowLabels, setAiShowLabels] = useState<boolean>(true);
  const [aiExportStatus, setAiExportStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const playtestSvgElRef = useRef<SVGSVGElement | null>(null);
  const handlePlaytestSvgRef = useCallback((el: SVGSVGElement | null) => {
    playtestSvgElRef.current = el;
  }, []);

  const effectiveRoomSize: DioramaRoomSize = renderer === 'CLASSIC_2D' ? 'STANDARD' : roomSize;

  useEffect(() => {
    if (renderer !== 'DIORAMA_2D' && aiScreenshotMode) {
      setAiScreenshotMode(false);
    }
  }, [renderer, aiScreenshotMode]);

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
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current);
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

  useEffect(() => {
    if (renderer === 'CLASSIC_2D') return;
    setRoomSize(getCampaignRoomSizeForLevel(levelNumber, isExperimental));
  }, [levelNumber, isExperimental, renderer]);

  const isAiCaptureActive = renderer === 'DIORAMA_2D' && aiScreenshotMode;
  const [tableEditorPaused, setTableEditorPaused] = useState<boolean>(false);
  const resetRoomLayoutRef = useRef<(size: DioramaRoomSize) => void>(NOOP);
  const handleResetRoomLayoutStable = useCallback((sz: DioramaRoomSize) => {
    resetRoomLayoutRef.current(sz);
  }, []);

  const sandbox = usePlaytestSandbox({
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
    isPausedExternally: isAiCaptureActive || tableEditorPaused,
    isMobileViewportRef,
    onResetRoomLayout: handleResetRoomLayoutStable,
  });

  const {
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
    upgradeEffects,
    progressSnapshot,
    playtestLevelConfig,
    selectedDifficulty,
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
  } = sandbox;

  const {
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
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
    activeParty,
    activeMenuSource,
    activeTicketQuestion,
    isMenuOpen,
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
    handleUseAwning,
  } = floorController;

  const deleteCustomPropRef = useRef<((propId: string) => void) | null>(null);
  const deleteElevationZoneRef = useRef<((zoneId: string) => void) | null>(null);

  const roomEditor = useDioramaRoomEditor({
    enabled: renderer !== 'CLASSIC_2D',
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
    onDeleteCustomProp: (propId) => deleteCustomPropRef.current?.(propId),
    onDeleteElevationZone: (zoneId) => deleteElevationZoneRef.current?.(zoneId),
  });
  resetRoomLayoutRef.current = roomEditor.resetRoomLayoutToDefault;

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
      if (nextRoomSize !== roomSize) setRoomSize(nextRoomSize);
      roomEditor.handleEditorImportJson(JSON.stringify({ version: 1, room, tables }));
    },
    [roomSize, roomEditor]
  );

  const roomCustomization = useRoomCustomizationState({
    isPlaytestMode: true,
    roomSize: effectiveRoomSize,
    customRoomLayout: roomEditor.customRoomLayout,
    getCurrentTablesSnapshot,
    onApplyPresetRoomAndTables: handleApplyPresetRoomAndTables,
  });
  deleteCustomPropRef.current = roomCustomization.handleDeleteCustomProp;
  deleteElevationZoneRef.current = roomCustomization.handleDeleteElevationZone;

  const handleCombinedEditorMoveTarget = useCallback(
    (target: RoomEditorTarget, rawCanonX: number, rawCanonY: number) => {
      const snap = roomEditor.editorSnapGrid ? 16 : 1;
      if (target.kind === 'PROP') {
        roomCustomization.handleUpdateCustomProp(target.propId, {
          x: Math.round(rawCanonX / snap) * snap,
          y: Math.round(rawCanonY / snap) * snap,
        });
        return;
      }
      if (target.kind === 'ELEVATION') {
        roomCustomization.handleUpdateElevationZone(target.zoneId, {
          x: Math.round(rawCanonX / snap) * snap,
          y: Math.round(rawCanonY / snap) * snap,
        });
        return;
      }
      roomEditor.handleEditorMoveTarget(target, rawCanonX, rawCanonY);
    },
    [roomEditor, roomCustomization]
  );

  const isTableEditorActive = renderer !== 'CLASSIC_2D' && roomEditor.isTableEditorActive;
  useEffect(() => {
    setTableEditorPaused(isTableEditorActive);
  }, [isTableEditorActive]);

  const handleChangeRenderer = useCallback(
    (next: StudioRenderer) => {
      if (next !== 'DIORAMA_2D') setAiScreenshotMode(false);
      if (next === 'CLASSIC_2D') {
        roomEditor.setTableEditorMode(false);
        if (roomSize === 'EXPANDED') setRoomSize('STANDARD');
      }
      if (next !== 'THREE_D' && themeIdx >= WORLDS.length) setThemeIdx(0);
      if (next !== 'THREE_D') setAllowOrbitInspect(false);
      setRenderer(next);
    },
    [roomEditor, roomSize, themeIdx]
  );

  const handleCycleRenderer = useCallback(() => {
    const idx = RENDERER_CYCLE.indexOf(renderer);
    handleChangeRenderer(RENDERER_CYCLE[(idx + 1) % RENDERER_CYCLE.length]);
  }, [renderer, handleChangeRenderer]);

  const handleToggleShiftHud = useCallback(() => {
    setShowShiftHud((prev) => {
      const next = !prev;
      setControlsCollapsed(next);
      if (!next) setPtShiftStatus('PLAYING');
      return next;
    });
  }, [setPtShiftStatus]);

  const handleToggleControlsCollapsed = useCallback(() => {
    setControlsCollapsed((prev) => {
      const next = !prev;
      if (!next) {
        setShowShiftHud(false);
        setPtShiftStatus('PLAYING');
      }
      return next;
    });
  }, [setPtShiftStatus]);

  const handleDownloadAiScreenshot = useCallback(async () => {
    const svgEl = playtestSvgElRef.current;
    if (!svgEl || aiExportStatus === 'saving') return;
    soundFX.playUiClick();
    setAiExportStatus('saving');
    try {
      const slug = currentTheme.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const filename = `diorama-ai-guide-${slug || 'room'}-${effectiveRoomSize.toLowerCase()}.png`;
      await exportDioramaSvgToPng(svgEl, effectiveRoomSize, filename, 1920);
      setAiExportStatus('saved');
      window.setTimeout(() => setAiExportStatus('idle'), 1800);
    } catch {
      setAiExportStatus('idle');
    }
  }, [aiExportStatus, currentTheme.name, effectiveRoomSize]);

  const handleEnterAiScreenshot = useCallback(() => {
    if (renderer !== 'DIORAMA_2D') return;
    soundFX.playUiClick();
    roomEditor.setTableEditorMode(false);
    setShowShiftHud(false);
    setAiScreenshotMode(true);
  }, [renderer, roomEditor]);

  const handleOpenRoomEditor = useCallback(() => {
    if (renderer === 'CLASSIC_2D') return;
    if (renderer === 'THREE_D') setAllowOrbitInspect(false);
    setShowShiftHud(false);
    roomEditor.handleOpenTableEditor();
  }, [renderer, roomEditor]);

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
    onToggleDrinkArmed: () => { soundFX.playUiClick(); setIsDrinkArmed((p) => !p); },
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
    onToggleDessertArmed: () => { soundFX.playUiClick(); setIsDessertArmed((p) => !p); },
    onClickDessertStation: handleClickDessertStation,
    onGiveDessert: handleGiveDessert,
    hasTapasStand,
    isTapasArmed,
    onToggleTapasArmed: () => { soundFX.playUiClick(); setIsTapasArmed((p) => !p); },
    onClickTapasStation: handleClickTapasStation,
    onGiveTapas: handleGiveTapas,
    hasVinylPlayer,
    vinylUsesRemaining: floorState.vinylUsesRemaining,
    vinylActiveSec: floorState.vinylActiveSec,
    vinylCooldownSec: floorState.vinylCooldownSec,
    onUseVinyl: handleUseVinyl,
    stylistAvailable: floorState.stylistAvailable || showAllStations,
    isStylistArmed,
    onToggleStylistArmed: () => { soundFX.playUiClick(); setIsStylistArmed((p) => !p); },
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
    hasIndoorPatio: floorState.hasIndoorPatio,
    patioWeather: floorState.patioWeather,
    awningExtendedSec: floorState.awningExtendedSec,
    awningCooldownSec: floorState.awningCooldownSec,
    onUseAwning: handleUseAwning,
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

  const isShiftHudVisible = showShiftHud && !isAiCaptureActive && !isTableEditorActive;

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
            allowOrbitInspect={allowOrbitInspect || isTableEditorActive}
            resetCameraSignal={resetCamSignal}
            showAllStations={showAllStations}
            peopleMode={peopleMode}
            tableEditorMode={isTableEditorActive}
            editorSelection={roomEditor.editorSelection}
            editorValidationBySlot={roomEditor.editorValidation?.bySlotIndex}
            editorSnapGrid={roomEditor.editorSnapGrid}
            onEditorSelectTarget={roomEditor.setEditorSelection}
            onEditorMoveTarget={handleCombinedEditorMoveTarget}
            onStepRoomEdge={roomEditor.handleEditorStepEdge}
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
            tablePerspective={true}
            exteriorBorder={true}
            animateMotion={true}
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
            renderer === 'THREE_D' ? 'THREE_D' : renderer === 'DIORAMA_2D' ? 'DIORAMA' : 'CLASSIC'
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

      {ptShiftStatus === 'PAUSED' && !isTableEditorActive && !isAiCaptureActive && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55">
          <div className="cozy-slab-plum rounded-3xl p-6 w-[300px] flex flex-col gap-3 items-center text-center">
            <h2 className="font-display font-extrabold text-xl text-[#FFFDF7]">
              Shift {levelNumber} Paused
            </h2>
            <button
              type="button"
              onClick={() => { soundFX.playUiClick(); setPtShiftStatus('PLAYING'); }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={() => { soundFX.playUiClick(); resetPlaytestFloor(); }}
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
              onClick={() => { soundFX.playUiBack(); onBack(); }}
              className="w-full py-2 rounded-xl bg-[#2a1223] hover:bg-[#3b1c32] text-[#e8d8c0] font-display font-bold text-xs cursor-pointer"
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      )}

      <PlaytestStudioTopBars
        renderer={renderer}
        onBack={onBack}
        currentTheme={currentTheme}
        isExperimental={isExperimental}
        worldNumber={worldNumber}
        levelNumber={levelNumber}
        stageInWorld={stageInWorld}
        onOpenWorldPicker={() => setWorldPickerOpen(true)}
        ptServed={ptServed}
        ptScore={ptScore}
        ptTips={ptTips}
        angryDepartures={floorState.angryDepartures}
        allowOrbitInspect={allowOrbitInspect}
        onToggleAllowOrbitInspect={() => setAllowOrbitInspect((v) => !v)}
        onReset3DCamera={() => setResetCamSignal((n) => n + 1)}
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
        onOpenTableEditor={handleOpenRoomEditor}
        controlsCollapsed={controlsCollapsed}
        onToggleControlsCollapsed={handleToggleControlsCollapsed}
        playtestHintText={playtestHintText}
      />

      <StudioWorldStageModal
        open={worldPickerOpen}
        onClose={() => setWorldPickerOpen(false)}
        renderer={renderer}
        onChangeRenderer={handleChangeRenderer}
        themeIdx={themeIdx}
        onSelectThemeIdx={setThemeIdx}
        stageInWorld={stageInWorld}
        onSelectStageInWorld={setStageInWorld}
        roomSize={effectiveRoomSize}
        onToggleRoomSize={() =>
          setRoomSize((s) => (s === 'STANDARD' ? 'EXPANDED' : 'STANDARD'))
        }
      />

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
          allowOrbitInspect={renderer === 'THREE_D' ? allowOrbitInspect : undefined}
          onToggleAllowOrbitInspect={
            renderer === 'THREE_D'
              ? () => {
                  soundFX.playUiClick();
                  setAllowOrbitInspect((v) => !v);
                }
              : undefined
          }
          onReset3DCamera={
            renderer === 'THREE_D'
              ? () => {
                  soundFX.playUiClick();
                  setResetCamSignal((n) => n + 1);
                }
              : undefined
          }
          onResizeRoom={roomEditor.handleEditorResizeRoom}
          onApplyRoomTemplate={(tpl) => {
            roomEditor.handleEditorApplyRoomTemplate(tpl);
            if (tpl === 'DEFAULT') roomCustomization.handleResetExtra();
          }}
          onFlipKitchenPassSide={roomEditor.handleEditorFlipKitchenPassSide}
          onSetWaitingSpacing={roomEditor.handleEditorSetWaitingSpacing}
          onResetTargetPosition={roomEditor.handleEditorResetTargetPosition}
          onHideWallItem={roomEditor.handleEditorHideWallItem}
          onExpandCounterBar={roomEditor.handleEditorExpandCounterBar}
          onUndo={roomEditor.handleEditorUndo}
          onRedo={roomEditor.handleEditorRedo}
          onResetRoom={() => {
            roomEditor.handleEditorApplyRoomTemplate('DEFAULT');
            roomCustomization.handleResetExtra();
          }}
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
          onAddElevationZone={(kind) => {
            const zone = roomCustomization.handleAddElevationZone(kind);
            roomEditor.setEditorSelection({ kind: 'ELEVATION', zoneId: zone.id });
          }}
          onUpdateElevationZone={roomCustomization.handleUpdateElevationZone}
          onCycleElevationMaterial={roomCustomization.handleCycleElevationMaterial}
          onDeleteElevationZone={(zoneId) => {
            roomCustomization.handleDeleteElevationZone(zoneId);
            if (
              roomEditor.editorSelection?.kind === 'ELEVATION' &&
              roomEditor.editorSelection.zoneId === zoneId
            ) {
              roomEditor.setEditorSelection(null);
            }
          }}
          onAddCustomProp={(kind: PlaceablePropKind) => {
            const prop = roomCustomization.handleAddCustomProp(kind);
            roomEditor.setEditorSelection({ kind: 'PROP', propId: prop.id });
          }}
          onUpdateCustomProp={roomCustomization.handleUpdateCustomProp}
          onDeleteCustomProp={(propId) => {
            roomCustomization.handleDeleteCustomProp(propId);
            if (
              roomEditor.editorSelection?.kind === 'PROP' &&
              roomEditor.editorSelection.propId === propId
            ) {
              roomEditor.setEditorSelection(null);
            }
          }}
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

      {!controlsCollapsed &&
        !isMenuOpen &&
        !isAiCaptureActive &&
        !isTableEditorActive &&
        !isShiftHudVisible && (
          <PlaytestStudioBottomDock
            renderer={renderer}
            isPaused={ptShiftStatus === 'PAUSED'}
            onTogglePause={() =>
              setPtShiftStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))
            }
            simSpeed={simSpeed}
            onToggleSimSpeed={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
            infPatience={infPatience}
            onToggleInfPatience={() => setInfPatience((v) => !v)}
            autoFillOrders={autoFillOrders}
            onToggleAutoFillOrders={() => setAutoFillOrders((v) => !v)}
            hasActivePhoneCall={Boolean(floorState.activePhoneCall)}
            electricityOutage={floorState.electricityOutage}
            onSpawnGuest={handleSpawnGuest}
            onPopulateDemoGuests={handlePopulateDemoGuests}
            onFastCook={handleFastCook}
            onTriggerPhone={handleTriggerPhone}
            onToggleOutage={handleToggleOutage}
            onBusAll={handleBusAll}
            onResetPlaytest={resetPlaytestFloor}
            showAllStations={showAllStations}
            onToggleShowAllStations={() => setShowAllStations((v) => !v)}
            peopleMode={peopleMode}
            onTogglePeopleMode={() => setPeopleMode((m) => (m === '2D' ? '3D' : '2D'))}
            forceStylizedTables={forceStylizedTables}
            onToggleForceStylizedTables={() => setForceStylizedTables((v) => !v)}
            blackoutBg={blackoutBg}
            onToggleBlackoutBg={() => setBlackoutBg((v) => !v)}
            customBgUrl={customBgUrl}
            onClickUploadBg={() => customBgInputRef.current?.click()}
            onClearCustomBg={handleClearCustomBg}
            onEnterAiScreenshot={handleEnterAiScreenshot}
          />
        )}
    </div>
  );
};
