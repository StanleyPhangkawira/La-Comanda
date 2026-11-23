import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WORLDS } from '../data/curriculum';
import { useIsMobileViewport } from '../utils/mobileViewport';
import {
  dispatchCombinedEditorMoveTarget,
  snapshotPlaytestTables,
} from './playtest/buildPlaytestFloorProps';
import { PlaytestStudioStageArea } from './playtest/PlaytestStudioStageArea';
import { PlaytestStudioHudAndModals } from './playtest/PlaytestStudioHudAndModals';
import { PlaytestStudioEditorAndDock } from './playtest/PlaytestStudioEditorAndDock';
import { Diorama2DThemeId, Diorama2DThemeSpec } from './diorama2d/diorama2dThemes';
import { DioramaRoomSize } from './diorama2d/dioramaPerspective';
import { usePlaytestCaptureAndBg } from '../hooks/usePlaytestCaptureAndBg';
import { ALL_DIORAMA_THEMES, StudioRenderer } from './diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from './diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from './diorama2d/viewer/useRoomCustomizationState';
import { useRoomEditorSession } from './diorama3d/editor/useRoomEditorSession';
import { usePlaytestSandbox } from '../hooks/usePlaytestSandbox';
import { getCampaignRoomSizeForLevel } from '../engine/worldMechanics';
import {
  CustomRoomLayout,
  RoomEditorTarget,
  SerializedCustomLevelTable,
} from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';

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

  const effectiveRoomSize: DioramaRoomSize = renderer === 'CLASSIC_2D' ? 'STANDARD' : roomSize;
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

  const closeRoomEditorRef = useRef<() => void>(NOOP);
  const handleCloseRoomEditorStable = useCallback(() => closeRoomEditorRef.current(), []);
  const handleCloseShiftHudStable = useCallback(() => setShowShiftHud(false), []);
  const capture = usePlaytestCaptureAndBg({
    renderer,
    effectiveRoomSize,
    themeName: currentTheme.name,
    closeRoomEditor: handleCloseRoomEditorStable,
    closeShiftHud: handleCloseShiftHudStable,
  });
  const {
    blackoutBg,
    setBlackoutBg,
    customBgUrl,
    customBgInputRef,
    aiScreenshotMode,
    setAiScreenshotMode,
    aiShowLabels,
    setAiShowLabels,
    aiExportStatus,
    handlePlaytestSvgRef,
    handleCustomBgFileChange,
    handleClearCustomBg,
    handleDownloadAiScreenshot,
    handleEnterAiScreenshot,
  } = capture;

  useEffect(() => {
    if (renderer === 'CLASSIC_2D') return;
    setRoomSize(getCampaignRoomSizeForLevel(levelNumber, isExperimental));
  }, [levelNumber, isExperimental, renderer]);

  const isAiCaptureActive = renderer === 'DIORAMA_2D' && aiScreenshotMode;
  const [tableEditorPaused, setTableEditorPaused] = useState<boolean>(false);
  const resetRoomLayoutRef = useRef<(size: DioramaRoomSize) => void>(NOOP);
  const sandboxCustomLayoutRef = useRef<CustomRoomLayout | null>(null);
  const sandboxCustomizationRef = useRef<RoomCustomizationExtra | null>(null);
  const handleResetRoomLayoutStable = useCallback((sz: DioramaRoomSize) => {
    resetRoomLayoutRef.current(sz);
  }, []);

  const sandbox = usePlaytestSandbox({
    renderer,
    effectiveRoomSize,
    customLayoutRef: sandboxCustomLayoutRef,
    customizationExtraRef: sandboxCustomizationRef,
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
    ptScore,
    setPtScore,
    ptTips,
    setPtTips,
    ptServed,
    dailyTotalParties,
    ptCombo,
    ptShiftStatus,
    setPtShiftStatus,
    selectedDifficulty,
    expertScore,
    isExpertAchieved,
    expertProgressPct,
    hasIncomingCustomers,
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
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    isMenuOpen,
  } = floorController;

  const deleteCustomPropRef = useRef<((propId: string) => void) | null>(null);
  const deleteElevationZoneRef = useRef<((zoneId: string) => void) | null>(null);
  const restoreCustomizationRef = useRef<((extra: RoomCustomizationExtra) => void) | null>(null);
  const pushUndoSnapshotRef = useRef<((coalesce?: boolean) => void) | null>(null);
  const handleRestoreCustomizationExtraStable = useCallback(
    (nextExtra: RoomCustomizationExtra) => restoreCustomizationRef.current?.(nextExtra),
    []
  );
  const handleDeleteCustomPropStable = useCallback(
    (propId: string) => deleteCustomPropRef.current?.(propId),
    []
  );
  const handleDeleteElevationZoneStable = useCallback(
    (zoneId: string) => deleteElevationZoneRef.current?.(zoneId),
    []
  );
  const handleBeforeMutateStable = useCallback(
    (coalesce?: boolean) => pushUndoSnapshotRef.current?.(coalesce),
    []
  );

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
    customizationExtraRef: sandboxCustomizationRef,
    onRestoreCustomizationExtra: handleRestoreCustomizationExtraStable,
    commitFloorState,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    onDeleteCustomProp: handleDeleteCustomPropStable,
    onDeleteElevationZone: handleDeleteElevationZoneStable,
  });
  pushUndoSnapshotRef.current = roomEditor.pushUndoSnapshot;
  resetRoomLayoutRef.current = roomEditor.resetRoomLayoutToDefault;
  closeRoomEditorRef.current = () => roomEditor.setTableEditorMode(false);

  const getCurrentTablesSnapshot = useCallback(
    (): SerializedCustomLevelTable[] => snapshotPlaytestTables(floorStateRef.current.slots),
    [floorStateRef]
  );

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
    onBeforeMutate: handleBeforeMutateStable,
  });
  sandboxCustomLayoutRef.current = renderer !== 'CLASSIC_2D' ? roomEditor.customRoomLayout : null;
  sandboxCustomizationRef.current = renderer !== 'CLASSIC_2D' ? roomCustomization.extra : null;
  deleteCustomPropRef.current = roomCustomization.handleDeleteCustomProp;
  deleteElevationZoneRef.current = roomCustomization.handleDeleteElevationZone;
  restoreCustomizationRef.current = roomCustomization.handleRestoreExtraSnapshot;

  const handleCombinedEditorMoveTarget = useCallback(
    (
      target: RoomEditorTarget,
      rawCanonX: number,
      rawCanonY: number,
      opts?: { freeform?: boolean; isInitialDrag?: boolean }
    ) =>
      dispatchCombinedEditorMoveTarget(
        target,
        rawCanonX,
        rawCanonY,
        roomEditor,
        roomCustomization,
        opts
      ),
    [roomEditor, roomCustomization]
  );

  const isTableEditorActive = renderer !== 'CLASSIC_2D' && roomEditor.isTableEditorActive;
  const editorSession = useRoomEditorSession({
    isActive: isTableEditorActive,
    roomSize: effectiveRoomSize,
    slots: floorState.slots,
    roomEditor,
    roomCustomization,
  });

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

  const handleOpenRoomEditor = useCallback(() => {
    if (renderer === 'CLASSIC_2D') return;
    if (renderer === 'THREE_D') setAllowOrbitInspect(false);
    setShowShiftHud(false);
    roomEditor.handleOpenTableEditor();
  }, [renderer, roomEditor]);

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

      <PlaytestStudioStageArea
        renderer={renderer}
        floorBuildArgs={{
          worldNumber,
          levelNumber,
          effectiveRoomSize,
          bonusThemeId,
          forceStylizedTables,
          allowOrbitInspect,
          resetCamSignal,
          showAllStations,
          peopleMode,
          isTableEditorActive,
          isMobileViewport,
          sandbox,
          roomEditor,
          roomCustomization,
          editorSession,
          handleCombinedEditorMoveTarget,
        }}
        currentTheme={currentTheme}
        stageInWorld={stageInWorld}
        isExperimental={isExperimental}
        blackoutBg={blackoutBg}
        customBgUrl={customBgUrl}
        isAiCaptureActive={isAiCaptureActive}
        isTableEditorActive={isTableEditorActive}
        aiShowLabels={aiShowLabels}
        ptShiftStatus={ptShiftStatus}
        ptScore={ptScore}
        ptTips={ptTips}
        setPtScore={setPtScore}
        setPtTips={setPtTips}
        sandbox={sandbox}
        onSvgElementRef={handlePlaytestSvgRef}
      />

      <PlaytestStudioHudAndModals
        renderer={renderer}
        onChangeRenderer={handleChangeRenderer}
        onCycleRenderer={handleCycleRenderer}
        onBack={onBack}
        currentTheme={currentTheme}
        isExperimental={isExperimental}
        worldNumber={worldNumber}
        levelNumber={levelNumber}
        stageInWorld={stageInWorld}
        themeIdx={themeIdx}
        setThemeIdx={setThemeIdx}
        setStageInWorld={setStageInWorld}
        effectiveRoomSize={effectiveRoomSize}
        onToggleRoomSize={() =>
          setRoomSize((s) => (s === 'STANDARD' ? 'EXPANDED' : 'STANDARD'))
        }
        worldPickerOpen={worldPickerOpen}
        setWorldPickerOpen={setWorldPickerOpen}
        isShiftHudVisible={isShiftHudVisible}
        showShiftHud={showShiftHud}
        setShowShiftHud={setShowShiftHud}
        controlsCollapsed={controlsCollapsed}
        setControlsCollapsed={setControlsCollapsed}
        onToggleShiftHud={handleToggleShiftHud}
        onToggleControlsCollapsed={handleToggleControlsCollapsed}
        isAiCaptureActive={isAiCaptureActive}
        isTableEditorActive={isTableEditorActive}
        isMenuOpen={isMenuOpen}
        aiShowLabels={aiShowLabels}
        aiExportStatus={aiExportStatus}
        onToggleAiShowLabels={() => setAiShowLabels((v) => !v)}
        onDownloadAiScreenshot={handleDownloadAiScreenshot}
        onExitAiScreenshot={() => setAiScreenshotMode(false)}
        onOpenTableEditor={handleOpenRoomEditor}
        allowOrbitInspect={allowOrbitInspect}
        onToggleAllowOrbitInspect={() => setAllowOrbitInspect((v) => !v)}
        onReset3DCamera={() => setResetCamSignal((n) => n + 1)}
        playtestHintText={playtestHintText}
        ptShiftStatus={ptShiftStatus}
        setPtShiftStatus={setPtShiftStatus}
        resetPlaytestFloor={resetPlaytestFloor}
        hasIncomingCustomers={hasIncomingCustomers}
        ptServed={ptServed}
        dailyTotalParties={dailyTotalParties}
        angryDepartures={floorState.angryDepartures}
        ptScore={ptScore}
        ptTips={ptTips}
        ptCombo={ptCombo}
        expertScore={expertScore}
        isExpertAchieved={isExpertAchieved}
        expertProgressPct={expertProgressPct}
        selectedDifficulty={selectedDifficulty}
      />

      <PlaytestStudioEditorAndDock
        renderer={renderer}
        effectiveRoomSize={effectiveRoomSize}
        slots={floorState.slots}
        roomEditor={roomEditor}
        roomCustomization={roomCustomization}
        editorSession={editorSession}
        allowOrbitInspect={allowOrbitInspect}
        setAllowOrbitInspect={setAllowOrbitInspect}
        setResetCamSignal={setResetCamSignal}
        controlsCollapsed={controlsCollapsed}
        isMenuOpen={isMenuOpen}
        isAiCaptureActive={isAiCaptureActive}
        isTableEditorActive={isTableEditorActive}
        isShiftHudVisible={isShiftHudVisible}
        ptShiftStatus={ptShiftStatus}
        setPtShiftStatus={setPtShiftStatus}
        simSpeed={simSpeed}
        setSimSpeed={setSimSpeed}
        infPatience={infPatience}
        setInfPatience={setInfPatience}
        autoFillOrders={autoFillOrders}
        setAutoFillOrders={setAutoFillOrders}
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
        setShowAllStations={setShowAllStations}
        peopleMode={peopleMode}
        setPeopleMode={setPeopleMode}
        forceStylizedTables={forceStylizedTables}
        setForceStylizedTables={setForceStylizedTables}
        blackoutBg={blackoutBg}
        setBlackoutBg={setBlackoutBg}
        customBgUrl={customBgUrl}
        onClickUploadBg={() => customBgInputRef.current?.click()}
        onClearCustomBg={handleClearCustomBg}
        onEnterAiScreenshot={handleEnterAiScreenshot}
      />
    </div>
  );
};
