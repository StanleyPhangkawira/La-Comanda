import React from 'react';
import {
  ActivePhoneCall,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  TableSlot,
} from '../../types/game';
import type { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import type { LevelFloorDiffSummary } from '../../engine/tableProgression';
import type { FloorUpgradeVisualFlags } from '../floor/floorUpgradeVisualFlags';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import type { TableSlotValidation } from '../../utils/tableEditorLayout';
import type { DioramaPerspectiveSceneSVGProps } from '../diorama2d/scene/DioramaSceneProps';
import { DioramaPerspectiveSceneSVG } from '../diorama2d/DioramaPerspectiveSceneSVG';
import { DioramaTableEditorOverlaySVG } from '../diorama2d/DioramaTableEditorOverlaySVG';
import { DioramaHighFreqOverlaySVG } from './DioramaHighFreqOverlaySVG';
import type { FloorSimStore } from '../../state/floorSimStore';
import type { DragState } from '../floor/floorCoords';
import type {
  BuildBrushKind,
  RoomEditorToolMode,
} from '../diorama2d/viewer/editor/editorToolTypes';

export interface World1HybridSvgOverlayProps {
  floorSimStore?: FloorSimStore;
  drinkCooldownSec?: number;
  svgRef: React.RefObject<SVGSVGElement | null>;
  viewBox: string;
  allowOrbitInspect: boolean;
  tableEditorMode: boolean;
  isStartingPeriod: boolean;
  dioramaTheme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  projectionRev: number;
  roomLayoutRev: number;
  customizationRev: number;
  customShape: CustomRoomShape | null;
  hasMoreCustomers: boolean;
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  dioramaServerActor: DioramaPerspectiveSceneSVGProps['server'];
  showAllStations: boolean;
  upgradeFlags: FloorUpgradeVisualFlags;
  floorDiff?: LevelFloorDiffSummary | null;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  hasDessertStand: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  awningExtendedSec: number;
  awningCooldownSec: number;
  electricityOutage: boolean;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst: QuizComboBurst | null;
  hoverSeatSparkles: DioramaPerspectiveSceneSVGProps['hoverSeatSparkles'];
  wrongTableHints: DioramaPerspectiveSceneSVGProps['wrongTableHints'];
  floorTapRing: FloorTapRing | null;
  dragState: DragState | null;
  dragStateRef: React.RefObject<DragState | null>;
  pendingDragRef: React.RefObject<unknown>;
  suppressNextSvgClickRef: React.RefObject<boolean>;
  hoveredHit: DioramaPerspectiveSceneSVGProps['hoveredHit'];
  hoveredWaitingMember: { partyId: string; memberIdx: number } | null;
  setHoveredWaitingMember: NonNullable<DioramaPerspectiveSceneSVGProps['setHoveredWaitingMember']>;
  floatingPopups: FloatingTipPopup[];
  smokePuffs: SmokePuffParticle[];
  isDraggingEditorTarget: boolean;
  handleEditorPointerMove: (e: React.PointerEvent) => boolean;
  handleEditorPointerEnd: (e: React.PointerEvent) => boolean;
  handleEditorPointerLeave?: () => void;
  handleEditorFloorPointerDown?: (e: React.PointerEvent) => boolean;
  handleEditorTargetPointerDown: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  handleEditorStretchTableStart?: (
    e: React.PointerEvent,
    slotIndex: number,
    originX: number,
    originY: number,
    currentCapacity: number
  ) => void;
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  hoveredTargetKey?: string | null;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  handleDragMove: (pointerId: number, clientX: number, clientY: number) => void;
  handleDragEnd: (pointerId: number, clientX: number, clientY: number, cancelled: boolean) => void;
  startPartyPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startPartyPointerDown']>;
  startTrayPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startTrayPointerDown']>;
  startDrinkPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startDrinkPointerDown']>;
  startDessertPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startDessertPointerDown']>;
  startTapasPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startTapasPointerDown']>;
  startStylistPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startStylistPointerDown']>;
  onSelectTable: (slot: TableSlot) => void;
  onClickPassSlot: (passIdx: number) => void;
  onClickCooler?: () => void;
  onClickDessert?: () => void;
  onClickTapas?: () => void;
  onClickVinyl?: () => void;
  onClickAwning?: () => void;
  onClickPodium?: () => void;
  onClickPhone?: () => void;
  onClickPackaging?: () => void;
  onClickStylist?: () => void;
  onClickBreakerPanel?: () => void;
  onClickFloor?: (svgX: number, svgY: number) => void;
  onSkipStartingPeriod?: () => void;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  editorSelection: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid: boolean;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
}

export const World1HybridSvgOverlay: React.FC<World1HybridSvgOverlayProps> = ({
  floorSimStore,
  drinkCooldownSec = 18,
  svgRef,
  viewBox,
  allowOrbitInspect,
  tableEditorMode,
  isStartingPeriod,
  dioramaTheme,
  roomSize,
  projectionRev,
  roomLayoutRev,
  customizationRev,
  customShape,
  hasMoreCustomers,
  waitingQueue,
  waitingSlotY,
  dioramaServerActor,
  showAllStations,
  upgradeFlags,
  floorDiff,
  chef,
  passSlots,
  activePhoneCall,
  packagingSlot,
  hasDrinkCooler,
  coolerReady,
  coolerCooldownProgress,
  hasDessertStand,
  isDrinkArmed,
  isDessertArmed,
  isTapasArmed,
  isStylistArmed,
  podiumReady,
  podiumCooldownProgress,
  podiumActiveSec,
  vinylUsesRemaining,
  vinylActiveSec,
  vinylCooldownSec,
  hasIndoorPatio,
  patioWeather,
  awningExtendedSec,
  awningCooldownSec,
  electricityOutage,
  selectedSlotIndex,
  selectedTrayId,
  actionChain,
  quizComboBurst,
  hoverSeatSparkles,
  wrongTableHints,
  floorTapRing,
  dragState,
  dragStateRef,
  pendingDragRef,
  suppressNextSvgClickRef,
  hoveredHit,
  hoveredWaitingMember,
  setHoveredWaitingMember,
  floatingPopups,
  smokePuffs,
  isDraggingEditorTarget,
  handleEditorPointerMove,
  handleEditorPointerEnd,
  handleEditorPointerLeave,
  handleEditorFloorPointerDown,
  handleEditorTargetPointerDown,
  handleEditorStretchTableStart,
  editorToolMode = 'MOVE',
  activeBuildBrush = 'WALL_PULL',
  hoveredTargetKey = null,
  onEditorHoverTarget,
  handleDragMove,
  handleDragEnd,
  startPartyPointerDown,
  startTrayPointerDown,
  startDrinkPointerDown,
  startDessertPointerDown,
  startTapasPointerDown,
  startStylistPointerDown,
  onSelectTable,
  onClickPassSlot,
  onClickCooler,
  onClickDessert,
  onClickTapas,
  onClickVinyl,
  onClickAwning,
  onClickPodium,
  onClickPhone,
  onClickPackaging,
  onClickStylist,
  onClickBreakerPanel,
  onClickFloor,
  onSkipStartingPeriod,
  clientToCanonCoords,
  editorSelection,
  editorValidationBySlot,
  editorSnapGrid,
  onEditorSelectTarget,
  onStepRoomEdge,
}) => {
  const worldTheme = dioramaTheme.worldTheme;

  // In Free Orbit + Move/Wall-Pull mode, empty space passes through to OrbitControls while
  // interactive editor targets remain directly grabbable.
  const orbitPassthroughEditor =
    allowOrbitInspect &&
    tableEditorMode &&
    !isDraggingEditorTarget &&
    (editorToolMode === 'MOVE' ||
      (editorToolMode === 'BUILD' && activeBuildBrush === 'WALL_PULL'));

  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      preserveAspectRatio="none"
      onPointerDown={(e) => {
        if (tableEditorMode && handleEditorFloorPointerDown?.(e)) return;
      }}
      onPointerMove={(e) => {
        if (handleEditorPointerMove(e)) return;
        if (allowOrbitInspect || tableEditorMode || (!pendingDragRef.current && !dragStateRef.current)) return;
        handleDragMove(e.pointerId, e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (handleEditorPointerEnd(e)) return;
        if (allowOrbitInspect || tableEditorMode || (!pendingDragRef.current && !dragStateRef.current)) return;
        handleDragEnd(e.pointerId, e.clientX, e.clientY, false);
      }}
      onPointerCancel={(e) => {
        if (handleEditorPointerEnd(e)) return;
        if (allowOrbitInspect || tableEditorMode || (!pendingDragRef.current && !dragStateRef.current)) return;
        handleDragEnd(e.pointerId, e.clientX, e.clientY, true);
      }}
      onPointerLeave={() => {
        handleEditorPointerLeave?.();
      }}
      onClick={(e) => {
        if (allowOrbitInspect && !tableEditorMode) return;
        if (tableEditorMode) {
          onEditorSelectTarget?.(null);
          return;
        }
        if (suppressNextSvgClickRef.current) {
          suppressNextSvgClickRef.current = false;
          return;
        }
        if (isStartingPeriod) {
          onSkipStartingPeriod?.();
          return;
        }
        if (onClickFloor) {
          const coords = clientToCanonCoords(e.clientX, e.clientY);
          onClickFloor(coords.x, coords.y);
        }
      }}
      className={`absolute inset-0 w-full h-full touch-none select-none ${
        allowOrbitInspect && !tableEditorMode
          ? 'pointer-events-none'
          : orbitPassthroughEditor
          ? 'pointer-events-none [&_[data-diorama-interactive=true]]:pointer-events-auto'
          : 'pointer-events-auto'
      } ${
        dragState || isDraggingEditorTarget
          ? 'cursor-grabbing'
          : tableEditorMode && (editorToolMode === 'TABLES' || editorToolMode === 'PROPS' || editorToolMode === 'BUILD')
          ? 'cursor-crosshair'
          : allowOrbitInspect && tableEditorMode
          ? 'cursor-grab'
          : isStartingPeriod
          ? 'cursor-pointer'
          : ''
      }`}
    >
      <FloorSharedSvgDefs
        variant="DIORAMA"
        skyTop={worldTheme.skyTop}
        skyBottom={worldTheme.skyBottom}
        accentGlow={dioramaTheme.exterior.accentGlow}
      />
      <DioramaPerspectiveSceneSVG
        theme={dioramaTheme}
        roomSize={roomSize}
        roomLayoutRev={projectionRev + roomLayoutRev * 1000}
        slots={upgradeFlags.displaySlots}
        waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY}
        server={dioramaServerActor}
        showDemoGuests={false}
        showAllStations={showAllStations}
        isFurnitureUpgraded={upgradeFlags.isFurnitureUpgraded}
        isDecorUpgraded={upgradeFlags.isDecorUpgraded}
        isFloorUpgraded={upgradeFlags.isFloorUpgraded}
        isCarpetUpgraded={upgradeFlags.isCarpetUpgraded}
        tallWall={true}
        hideFloorAndCarpets={true}
        hide3DProps={true}
        hideSvgPeople={true}
        hideHighFreqInScene={Boolean(floorSimStore)}
        tablePerspective={true}
        hasMoreCustomers={hasMoreCustomers}
        hasDrinkCooler={showAllStations || hasDrinkCooler}
        hasPodium={showAllStations || upgradeFlags.displayedHasPodium}
        hasDessertStand={showAllStations || hasDessertStand}
        hasTapasStand={showAllStations || upgradeFlags.displayedHasTapasStand}
        hasVinylPlayer={showAllStations || upgradeFlags.displayedHasVinylPlayer}
        hasPhoneOrders={showAllStations || upgradeFlags.displayedHasPhoneOrders}
        hasElectricityPanel={showAllStations || upgradeFlags.displayedHasElectricityPanel}
        isStartingPeriod={isStartingPeriod}
        isOldStartingPhase={upgradeFlags.isOldStartingPhase}
        showingPrevLayout={upgradeFlags.showingPrevLayout}
        floorDiff={floorDiff}
        playtestMode={false}
        chef={chef}
        passSlots={passSlots}
        activePhoneCall={activePhoneCall}
        packagingSlot={packagingSlot}
        electricityOutage={electricityOutage}
        coolerReady={coolerReady}
        coolerCooldownProgress={coolerCooldownProgress}
        isDrinkArmed={isDrinkArmed}
        isDessertArmed={isDessertArmed}
        isTapasArmed={isTapasArmed}
        isStylistArmed={isStylistArmed}
        stylistAvailable={showAllStations || upgradeFlags.effectiveStylistAvailable}
        podiumReady={podiumReady}
        podiumCooldownProgress={podiumCooldownProgress}
        podiumActiveSec={podiumActiveSec}
        vinylUsesRemaining={vinylUsesRemaining}
        vinylActiveSec={vinylActiveSec}
        vinylCooldownSec={vinylCooldownSec}
        hasIndoorPatio={hasIndoorPatio}
        patioWeather={patioWeather}
        awningExtendedSec={awningExtendedSec}
        awningCooldownSec={awningCooldownSec}
        selectedSlotIndex={selectedSlotIndex}
        selectedTrayId={selectedTrayId}
        actionChain={actionChain}
        quizComboBurst={quizComboBurst}
        hoverSeatSparkles={hoverSeatSparkles}
        wrongTableHints={wrongTableHints}
        floorTapRing={floorTapRing}
        dragState={dragState}
        hoveredHit={hoveredHit}
        hoveredWaitingMember={hoveredWaitingMember}
        setHoveredWaitingMember={setHoveredWaitingMember}
        baseFloatingPopups={floatingPopups}
        baseSmokePuffs={smokePuffs}
        startPartyPointerDown={startPartyPointerDown}
        startTrayPointerDown={startTrayPointerDown}
        startDrinkPointerDown={startDrinkPointerDown}
        startDessertPointerDown={startDessertPointerDown}
        startTapasPointerDown={startTapasPointerDown}
        startStylistPointerDown={startStylistPointerDown}
        onSelectTable={onSelectTable}
        onClickPassSlot={onClickPassSlot}
        onClickCooler={onClickCooler}
        onClickDessert={onClickDessert}
        onClickTapas={onClickTapas}
        onClickVinyl={onClickVinyl}
        onClickAwning={onClickAwning}
        onClickPodium={onClickPodium}
        onClickPhone={onClickPhone}
        onClickPackaging={onClickPackaging}
        onClickStylist={onClickStylist}
        onClickBreakerPanel={onClickBreakerPanel}
      />
      {floorSimStore && (
        <DioramaHighFreqOverlaySVG
          floorSimStore={floorSimStore}
          roomSize={roomSize}
          drinkCooldownSec={drinkCooldownSec}
          aiScreenshotMode={false}
          tableEditorMode={tableEditorMode}
          isBaseGameInteractive={true}
          showingPrevLayout={upgradeFlags.showingPrevLayout}
          isStartingPeriod={isStartingPeriod}
          hasDrinkCooler={showAllStations || hasDrinkCooler}
          hasPodium={showAllStations || upgradeFlags.displayedHasPodium}
          hasVinylPlayer={showAllStations || upgradeFlags.displayedHasVinylPlayer}
          hasPhoneOrders={showAllStations || upgradeFlags.displayedHasPhoneOrders}
          isDrinkArmed={isDrinkArmed}
          selectedTrayId={selectedTrayId}
          dragState={dragState}
          quizComboBurst={quizComboBurst}
          onClickAwning={onClickAwning}
        />
      )}
      {tableEditorMode && (
        <DioramaTableEditorOverlaySVG
          theme={dioramaTheme}
          roomSize={roomSize}
          customShape={customShape}
          isFloorUpgraded={upgradeFlags.isFloorUpgraded}
          isDecorUpgraded={upgradeFlags.isDecorUpgraded}
          isExperimental={dioramaTheme.kind === 'EXPERIMENTAL'}
          roomLayoutRev={projectionRev + roomLayoutRev * 1000}
          customizationRev={customizationRev}
          slots={upgradeFlags.displaySlots}
          editorSelection={editorSelection}
          validationBySlot={editorValidationBySlot}
          snapGrid={editorSnapGrid}
          editorToolMode={editorToolMode}
          activeBuildBrush={activeBuildBrush}
          hoveredTargetKey={hoveredTargetKey}
          onStepRoomEdge={onStepRoomEdge}
          onEditorHoverTarget={onEditorHoverTarget}
          onEditorTargetPointerDown={handleEditorTargetPointerDown}
          onEditorStretchTableStart={handleEditorStretchTableStart}
        />
      )}
    </svg>
  );
};
