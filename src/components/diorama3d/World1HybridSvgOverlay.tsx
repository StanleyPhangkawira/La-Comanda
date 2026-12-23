import React from 'react';
import type { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { DioramaPerspectiveSceneSVG } from '../diorama2d/DioramaPerspectiveSceneSVG';
import { DioramaTableEditorOverlaySVG } from '../diorama2d/DioramaTableEditorOverlaySVG';
import { DioramaHighFreqOverlaySVG } from './DioramaHighFreqOverlaySVG';
import type { World1HybridSvgOverlayProps } from './World1HybridSvgOverlayProps';
import { useEditorHideOsCursor } from '../../state/roomEditorInteractionStore';

export type { World1HybridSvgOverlayProps };

const EMPTY_POPUPS: FloatingTipPopup[] = [];
const EMPTY_PUFFS: SmokePuffParticle[] = [];
const IDLE_ACTION_CHAIN = { type: null, count: 0, visibleSec: 0 };

export const World1HybridSvgOverlay: React.FC<World1HybridSvgOverlayProps> = React.memo(({
  floorSimStore,
  drinkCooldownSec = 18,
  levelNumber = 1,
  isCustomSession = false,
  forceAllInLevelUpgrades = false,
  onPurchaseInLevelUpgrade,
  svgRef,
  viewBox,
  allowOrbitInspect,
  tableEditorMode,
  use3DCharacters = false,
  isMobileLayout = false,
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
  editorToolMode = 'MOVE',
  editorInteractionStore,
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
      className={`absolute ${
        allowOrbitInspect
          ? 'inset-0 w-full h-full'
          : '-left-[14%] -top-[14%] w-[128%] h-[128%] will-change-transform'
      } touch-none select-none ${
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
        variant="DIORAMA_3D"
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
        showAllStations={showAllStations}
        hideHighFreqInScene={Boolean(floorSimStore)}
        hide2DCharacterDragGhosts={use3DCharacters}
        isMobileLayout={isMobileLayout}
        tablePerspective={true}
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
        passSlots={passSlots}
        activePhoneCall={activePhoneCall}
        packagingSlot={packagingSlot}
        electricityOutage={electricityOutage}
        coolerReady={coolerReady}
        coolerCooldownProgress={floorSimStore ? 100 : coolerCooldownProgress}
        isDrinkArmed={isDrinkArmed}
        isDessertArmed={isDessertArmed}
        isTapasArmed={isTapasArmed}
        isStylistArmed={isStylistArmed}
        stylistAvailable={showAllStations || upgradeFlags.effectiveStylistAvailable}
        podiumReady={podiumReady}
        podiumCooldownProgress={floorSimStore ? 100 : podiumCooldownProgress}
        podiumActiveSec={floorSimStore ? 0 : podiumActiveSec}
        vinylUsesRemaining={vinylUsesRemaining}
        vinylActiveSec={floorSimStore ? 0 : vinylActiveSec}
        vinylCooldownSec={floorSimStore ? 0 : vinylCooldownSec}
        hasIndoorPatio={hasIndoorPatio}
        patioWeather={patioWeather}
        awningExtendedSec={floorSimStore ? 0 : awningExtendedSec}
        awningCooldownSec={floorSimStore ? 0 : awningCooldownSec}
        selectedSlotIndex={selectedSlotIndex}
        selectedTrayId={selectedTrayId}
        actionChain={floorSimStore ? IDLE_ACTION_CHAIN : actionChain}
        quizComboBurst={floorSimStore ? null : quizComboBurst}
        hoverSeatSparkles={hoverSeatSparkles}
        wrongTableHints={wrongTableHints}
        floorTapRing={floorSimStore ? null : floorTapRing}
        dragState={dragState}
        hoveredHit={hoveredHit}
        setHoveredWaitingMember={setHoveredWaitingMember}
        baseFloatingPopups={floorSimStore ? EMPTY_POPUPS : floatingPopups}
        baseSmokePuffs={floorSimStore ? EMPTY_PUFFS : smokePuffs}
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
          levelNumber={levelNumber}
          isCustomSession={isCustomSession}
          forceAllUpgrades={forceAllInLevelUpgrades}
          onPurchaseInLevelUpgrade={onPurchaseInLevelUpgrade}
          onSelectTable={onSelectTable}
          aiScreenshotMode={false}
          tableEditorMode={tableEditorMode}
          use3DCharacters={use3DCharacters}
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
        />
      )}
    </svg>
  );
});
