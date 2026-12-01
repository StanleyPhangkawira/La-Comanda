import React from 'react';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { DioramaPerspectiveSceneSVG } from '../diorama2d/DioramaPerspectiveSceneSVG';
import { DioramaTableEditorOverlaySVG } from '../diorama2d/DioramaTableEditorOverlaySVG';
import { DioramaHighFreqOverlaySVG } from './DioramaHighFreqOverlaySVG';
import type { World1HybridSvgOverlayProps } from './World1HybridSvgOverlayProps';
import { useEditorHideOsCursor } from '../../state/roomEditorInteractionStore';

export type { World1HybridSvgOverlayProps };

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
  handleDeckEdgeStart,
  handleDeckHeightStart,
  editorToolMode = 'MOVE',
  activeBuildBrush = 'ADD_ROOM',
  editorInteractionStore,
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
  raycastGameplaySurfaceAtClient,
  editorSelection,
  editorValidationBySlot,
  editorSnapGrid,
  onEditorSelectTarget,
  consumeEditorHandledClick,
  onStepRoomEdge,
}) => {
  const worldTheme = dioramaTheme.worldTheme;
  const hideOsCursor = useEditorHideOsCursor(tableEditorMode ? editorInteractionStore : null);

  // In Room Editor mode, left-click/drag is always routed to 3D raycast picking & handles
  // while right-drag, middle-drag, and wheel bubble naturally to OrbitControls on stageRef.
  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      preserveAspectRatio="none"
      onContextMenu={(e) => {
        if (tableEditorMode) e.preventDefault();
      }}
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
          if (consumeEditorHandledClick?.()) return;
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
          const surfaceHit = raycastGameplaySurfaceAtClient?.(e.clientX, e.clientY);
          if (surfaceHit) {
            onClickFloor(surfaceHit.canonX, surfaceHit.canonY, surfaceHit.elevationY);
          } else {
            const coords = clientToCanonCoords(e.clientX, e.clientY);
            onClickFloor(coords.x, coords.y, 0);
          }
        }
      }}
      className={`absolute inset-0 w-full h-full touch-none select-none ${
        allowOrbitInspect && !tableEditorMode
          ? 'pointer-events-none'
          : 'pointer-events-auto'
      } ${
        tableEditorMode && hideOsCursor
          ? 'cursor-none'
          : dragState || isDraggingEditorTarget
          ? 'cursor-grabbing'
          : tableEditorMode && (editorToolMode === 'TABLES' || editorToolMode === 'PROPS' || editorToolMode === 'BUILD')
          ? 'cursor-crosshair'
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
      {!tableEditorMode && (
      <g>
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
      </g>
      )}
      {!tableEditorMode && floorSimStore && (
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
          editorInteractionStore={editorInteractionStore}
          hoveredTargetKey={hoveredTargetKey}
          onStepRoomEdge={onStepRoomEdge}
          onEditorHoverTarget={onEditorHoverTarget}
          onEditorTargetPointerDown={handleEditorTargetPointerDown}
          onEditorStretchTableStart={handleEditorStretchTableStart}
          onDeckEdgeStart={handleDeckEdgeStart}
          onDeckHeightStart={handleDeckHeightStart}
        />
      )}
    </svg>
  );
};
