import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIsMobileViewport } from '../utils/mobileViewport';
import { createRoomEditorStore } from '../state/editor/roomEditorStore';
import { snapshotPlaytestTables } from './playtest/buildPlaytestFloorProps';
import { usePlaytestStudioHandlers } from './playtest/usePlaytestStudioHandlers';
import { PlaytestStudioStageArea } from './playtest/PlaytestStudioStageArea';
import { PlaytestStudioHudAndModals } from './playtest/PlaytestStudioHudAndModals';
import { PlaytestStudioEditorAndDock } from './playtest/PlaytestStudioEditorAndDock';
import { Diorama2DThemeId, Diorama2DThemeSpec } from './diorama2d/diorama2dThemes';
import { DioramaRoomSize } from './diorama2d/dioramaPerspective';
import { ALL_DIORAMA_THEMES, StudioRenderer } from './diorama2d/viewer/dioramaViewerFixtures';
import { useDioramaRoomEditor } from './diorama2d/viewer/useDioramaRoomEditor';
import { useRoomCustomizationState } from './diorama2d/viewer/useRoomCustomizationState';
import { useRoomEditorSession } from './diorama3d/editor/useRoomEditorSession';
import { usePlaytestSandbox } from '../hooks/usePlaytestSandbox';
import { LEVELS_PER_WORLD, getShiftNumber } from '../data/curriculum/worldScale';
import { getCampaignRoomSizeForLevel } from '../engine/worldMechanics';
import { CustomRoomLayout, SerializedCustomLevelTable } from '../utils/customRoomLayout';
import { serializeRoomPresetV2 } from '../utils/editor/roomPresetV2';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';

interface PlaytestStudioViewProps {
  onBack: () => void;
  onOpenRoomLookLab?: () => void;
}

const NOOP = () => {};

/**
 * Maps Playtest Studio's upgrade stage selector (legacy x1..x10 presets or direct 1..32 level)
 * onto the 32-level-per-world progression scale (Carpet x6, Furniture x11, Decor/Seats x17, Floor x23, Full x32).
 */
const LEGACY_STAGE_TO_LEVEL_IN_WORLD: Record<number, number> = {
  1: 1,
  2: 4,
  3: 6,
  4: 11,
  5: 17,
  6: 17,
  7: 23,
  8: 26,
  9: 29,
  10: LEVELS_PER_WORLD,
};

function mapStudioStageToLevelInWorld(stageInWorld: number): number {
  const rounded = Math.max(1, Math.floor(stageInWorld));
  if (rounded <= 10) {
    return LEGACY_STAGE_TO_LEVEL_IN_WORLD[rounded] ?? 1;
  }
  return Math.min(LEVELS_PER_WORLD, rounded);
}

export const PlaytestStudioView: React.FC<PlaytestStudioViewProps> = ({
  onBack,
  onOpenRoomLookLab,
}) => {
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
  const levelInWorld = mapStudioStageToLevelInWorld(stageInWorld);
  const levelNumber =
    currentTheme.kind === 'WORLD'
      ? getShiftNumber(worldNumber, levelInWorld)
      : getShiftNumber(7, levelInWorld);

  const closeRoomEditorRef = useRef<() => void>(NOOP);

  useEffect(() => {
    setRoomSize(getCampaignRoomSizeForLevel(levelNumber, isExperimental));
  }, [levelNumber, isExperimental]);

  const isAiCaptureActive = false;
  const blackoutBg = false;
  const customBgUrl: string | null = null;
  const aiShowLabels = false;
  const aiExportStatus = 'idle' as const;
  const [tableEditorPaused, setTableEditorPaused] = useState<boolean>(false);
  const editorStore = useMemo(() => createRoomEditorStore('STANDARD'), []);
  const resetRoomLayoutRef = useRef<(size: DioramaRoomSize) => void>(NOOP);
  const resetCustomizationRef = useRef<() => void>(NOOP);
  const skipNextAutoResetRef = useRef<boolean>(false);
  const sandboxCustomLayoutRef = useRef<CustomRoomLayout | null>(null);
  const sandboxCustomizationRef = useRef<RoomCustomizationExtra | null>(null);
  const handleResetRoomLayoutStable = useCallback((sz: DioramaRoomSize) => {
    resetRoomLayoutRef.current(sz);
  }, []);
  const handleResetCustomizationStable = useCallback(() => {
    resetCustomizationRef.current();
  }, []);

  const sandbox = usePlaytestSandbox({
    renderer,
    effectiveRoomSize,
    customLayoutRef: sandboxCustomLayoutRef,
    customizationExtraRef: sandboxCustomizationRef,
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
    isPausedExternally: isAiCaptureActive || tableEditorPaused,
    isMobileViewportRef,
    onResetRoomLayout: handleResetRoomLayoutStable,
    onResetCustomization: handleResetCustomizationStable,
    skipNextAutoResetRef,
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

  const roomEditor = useDioramaRoomEditor({
    editorStore,
    enabled: renderer !== 'CLASSIC_2D',
    roomSize: effectiveRoomSize,
    stageInWorld,
    worldNumber,
    isExperimental,
    levelNumber,
    aiScreenshotMode: false,
    setAiScreenshotMode: NOOP,
    isMobileViewportRef,
    floorStateSlots: floorState.slots,
    floorStateRef,
    commitFloorState,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
  });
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
      tables: SerializedCustomLevelTable[],
      extra?: RoomCustomizationExtra
    ) => {
      if (nextRoomSize !== roomSize) {
        skipNextAutoResetRef.current = true;
        setRoomSize(nextRoomSize);
      }
      const payload = serializeRoomPresetV2({
        roomSize: nextRoomSize,
        room,
        tables,
        extra,
      });
      roomEditor.handleEditorImportJson(JSON.stringify(payload), {
        roomSizeOverride: nextRoomSize,
        skipUndo: true,
      });
    },
    [roomSize, roomEditor]
  );

  const roomCustomization = useRoomCustomizationState({
    editorStore,
    isPlaytestMode: true,
    roomSize: effectiveRoomSize,
    customRoomLayout: roomEditor.customRoomLayout,
    getCurrentTablesSnapshot,
    onApplyPresetRoomAndTables: handleApplyPresetRoomAndTables,
  });
  resetCustomizationRef.current = () => roomCustomization.handleResetExtra(true);
  sandboxCustomLayoutRef.current = renderer !== 'CLASSIC_2D' ? roomEditor.customRoomLayout : null;
  sandboxCustomizationRef.current = renderer !== 'CLASSIC_2D' ? roomCustomization.extra : null;

  const {
    handleCombinedEditorMoveTarget,
    handleChangeRenderer,
    handleCycleRenderer,
    handleToggleShiftHud,
    handleToggleControlsCollapsed,
    handleOpenRoomEditor,
  } = usePlaytestStudioHandlers({
    renderer,
    setRenderer,
    roomSize,
    setRoomSize,
    themeIdx,
    setThemeIdx,
    setAiScreenshotMode: NOOP,
    setAllowOrbitInspect,
    setShowShiftHud,
    setControlsCollapsed,
    setPtShiftStatus,
    roomEditor,
    roomCustomization,
  });

  const isTableEditorActive = renderer !== 'CLASSIC_2D' && roomEditor.isTableEditorActive;
  const editorSession = useRoomEditorSession({
    isActive: isTableEditorActive,
    roomSize: effectiveRoomSize,
    worldNumber,
    bonusThemeId,
    slots: floorState.slots,
    roomEditor,
    roomCustomization,
  });

  useEffect(() => {
    setTableEditorPaused(isTableEditorActive);
  }, [isTableEditorActive]);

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
      <PlaytestStudioStageArea
        renderer={renderer}
        floorBuildArgs={{
          worldNumber,
          levelNumber,
          effectiveRoomSize,
          bonusThemeId,
          forceStylizedTables,
          allowOrbitInspect,
          onRequestEnableOrbit: () => setAllowOrbitInspect(true),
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
        onSvgElementRef={NOOP}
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
        onToggleAiShowLabels={NOOP}
        onDownloadAiScreenshot={NOOP}
        onExitAiScreenshot={NOOP}
        onOpenTableEditor={handleOpenRoomEditor}
        onOpenRoomLookLab={onOpenRoomLookLab}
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
        setBlackoutBg={NOOP}
        customBgUrl={customBgUrl}
        onClickUploadBg={NOOP}
        onClearCustomBg={NOOP}
        onEnterAiScreenshot={NOOP}
      />
    </div>
  );
};
