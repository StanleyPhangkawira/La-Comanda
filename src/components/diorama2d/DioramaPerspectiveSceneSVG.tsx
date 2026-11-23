import React, { useCallback, useMemo } from 'react';
import { ServerDirection, TableSlot } from '../../types/game';
import { getTableServiceAnchor } from '../../engine/tableProgression';
import { getFloorElevationAt } from '../../engine/floorTopology';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { VINYL_MAX_USES } from '../../engine/floorSimHelpers';
import { getWorldPatioDividerObstacles } from '../../engine/worldMechanics';
import { DioramaProjectedFloorAndCarpetsSVG } from './DioramaProjectedFloorAndCarpetsSVG';
import { DioramaAiGuidesSVG } from './DioramaAiGuidesSVG';
import { DioramaTableEditorOverlaySVG } from './DioramaTableEditorOverlaySVG';
import { getRoomExtraObstacles } from '../floor/floorCoords';
import { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
  buildDioramaStaticGeo,
  getDioramaStationCoords,
} from './scene/dioramaStationCoords';
import { DioramaWaitingQueueSVG } from './scene/DioramaWaitingQueueSVG';
import {
  DioramaFloorRingsSVG,
  DioramaSceneOverlaysSVG,
} from './scene/DioramaSceneOverlaysSVG';
import { DioramaPerspectiveSceneSVGProps } from './scene/DioramaSceneProps';
import { buildDioramaDepthItems } from './scene/buildDioramaDepthItems';
import {
  DioramaStationStatusHitboxesSVG,
  DioramaStationTopHitboxesSVG,
} from './scene/DioramaStationHitboxesSVG';

export type {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
};
export { getDioramaStationCoords };

const EMPTY_FLOATING_POPUPS: FloatingTipPopup[] = [];
const EMPTY_SMOKE_PUFFS: SmokePuffParticle[] = [];
const EMPTY_DIORAMA_POPUPS: DioramaFloatingPopup[] = [];
const EMPTY_DIORAMA_PUFFS: DioramaSmokePuff[] = [];

const DioramaPerspectiveSceneSVGInner: React.FC<
  DioramaPerspectiveSceneSVGProps
> = (props) => {
  const {
    theme,
    roomSize,
    roomLayoutRev = 0,
    customizationRev = 0,
    slots,
    waitingQueue,
    waitingSlotY,
    server,
    showDemoGuests,
    showAllStations,
    isFurnitureUpgraded,
    isDecorUpgraded,
    isFloorUpgraded,
    isCarpetUpgraded,
    tallWall = true,
    blackoutBg = false,
    customBgUrl = null,
    hideFloorAndCarpets = false,
    hide3DProps = false,
    hideSvgPeople = false,
    hideHighFreqInScene = false,
    tablePerspective = true,
    aiScreenshotMode = false,
    aiShowZoneLabels = true,
    tableEditorMode = false,
    editorSelection = null,
    editorDraggingTarget = null,
    editorValidationBySlot,
    editorSnapGrid = true,
    onEditorTargetPointerDown,
    isStartingPeriod = false,
    isOldStartingPhase = false,
    showingPrevLayout = false,
    floorDiff = null,
    didFurnitureUpgrade = false,
    didDecorUpgrade = false,
    didFloorUpgrade = false,
    didCarpetUpgrade = false,
    didPodiumUnlock = false,
    didVinylUnlock = false,
    didStylistUnlock = false,
    didTapasUnlock = false,
    didPanelUnlock = false,
    didPhoneUnlock = false,
    playtestMode = false,
    passSlots = [null, null, null, null],
    activePhoneCall = null,
    packagingSlot = null,
    electricityOutage = false,
    coolerReady = true,
    coolerCooldownProgress = 100,
    isDrinkArmed = false,
    isDessertArmed = false,
    isTapasArmed = false,
    isStylistArmed = false,
    stylistAvailable = true,
    podiumReady = true,
    podiumCooldownProgress = 100,
    podiumActiveSec = 0,
    vinylUsesRemaining = VINYL_MAX_USES,
    vinylActiveSec = 0,
    vinylCooldownSec = 0,
    hasIndoorPatio = false,
    patioWeather = 'CLEAR',
    awningExtendedSec = 0,
    awningCooldownSec = 0,
    selectedSlotIndex = null,
    selectedTrayId = null,
    selectedWaitingPartyId = null,
    selectedWaitingPartyColor = null,
    selectedPartySize = null,
    cleaningSlotIndex = null,
    cleaningProgress = 0,
    dragState = null,
    hoveredHit = null,
    hoveredWaitingMember = null,
  } = props;

  const { worldTheme } = theme;
  const proj = useRoomProjection();
  const isOpenAir = theme.layoutMode === 'OPEN_AIR';
  const staticGeo = useMemo(
    () => buildDioramaStaticGeo(roomSize, isOpenAir, proj.overrides),
    [roomSize, isOpenAir, roomLayoutRev, proj]
  );
  const { coords, bounds, shiftWalkCoords } = staticGeo;

  const showCooler = props.hasDrinkCooler ?? showAllStations;
  const showPodium = props.hasPodium ?? showAllStations;
  const showDessert = props.hasDessertStand ?? showAllStations;
  const showTapas = props.hasTapasStand ?? showAllStations;
  const showVinyl = props.hasVinylPlayer ?? showAllStations;
  const showPhone = props.hasPhoneOrders ?? showAllStations;
  const showPanel = props.hasElectricityPanel ?? showAllStations;
  const doorOpenFlag = aiScreenshotMode
    ? false
    : (props.hasMoreCustomers ?? (showDemoGuests || waitingQueue.length > 0));
  const isBaseGameInteractive = Boolean(props.startPartyPointerDown);

  const serverElevY = hide3DProps
    ? typeof server.elevationY === 'number' && Number.isFinite(server.elevationY)
      ? server.elevationY
      : getFloorElevationAt(server.x, server.y, proj.buildTopologyContext(roomSize))
    : 0;
  const serverPt =
    serverElevY !== 0
      ? proj.projectFloorAtHeight(server.x, server.y, serverElevY, roomSize)
      : proj.projectFloor(server.x, server.y, roomSize);
  const heldTrays = server.heldTrays ?? [];
  const hasTakeoutTray = heldTrays.some((t) => t.targetType === 'PACKAGING');
  const isDraggingToGo =
    dragState?.type === 'TRAY' && dragState.ticket.targetType === 'PACKAGING';
  const isSelectedToGo =
    selectedTrayId !== null &&
    passSlots.some((t) => t && t.id === selectedTrayId && t.targetType === 'PACKAGING');
  const isValidPackagingTarget = !aiScreenshotMode && (hasTakeoutTray || isDraggingToGo || isSelectedToGo);
  const isHoveredPackagingTarget = !aiScreenshotMode && isDraggingToGo && hoveredHit?.kind === 'PACKAGING';

  const hideRoomShell = blackoutBg || Boolean(customBgUrl);
  const hideShadows = blackoutBg && !customBgUrl;
  const hideActors = aiScreenshotMode || tableEditorMode;

  const serverRefForClick = React.useRef({ x: server.x, y: server.y });
  serverRefForClick.current = { x: server.x, y: server.y };
  const handleClickTableEntity = useCallback(
    (slot: TableSlot) => {
      if (props.onSelectTable) {
        props.onSelectTable(slot);
      } else if (props.onSelectWalkTarget) {
        const extraObstacles = [
          ...getRoomExtraObstacles(shiftWalkCoords, showPhone, showVinyl),
          ...getWorldPatioDividerObstacles(hasIndoorPatio),
        ];
        const anchor = getTableServiceAnchor(
          serverRefForClick.current.x,
          serverRefForClick.current.y,
          slot,
          slots,
          extraObstacles,
          roomSize,
          hide3DProps
        );
        const faceDir: ServerDirection = slot.y < anchor.y ? 'up' : 'down';
        props.onSelectWalkTarget(anchor.x, anchor.y, faceDir);
      }
    },
    [props.onSelectTable, props.onSelectWalkTarget, shiftWalkCoords, showPhone, showVinyl, hasIndoorPatio, slots, roomSize, hide3DProps]
  );

  const hasTableClickHandler = Boolean(props.onSelectTable || props.onSelectWalkTarget);

  const depthItems = buildDioramaDepthItems({
    proj, staticGeo, roomSize, roomLayoutRev, worldTheme, slots, server, serverPt, heldTrays,
    passSlots, activePhoneCall, packagingSlot, tablePerspective, isFurnitureUpgraded,
    isDecorUpgraded, didFurnitureUpgrade, didDecorUpgrade, didVinylUnlock, didPhoneUnlock,
    isStartingPeriod, isOldStartingPhase, showingPrevLayout, floorDiff, aiScreenshotMode,
    hideRoomShell, hideActors, hideShadows, hide3DProps, hideSvgPeople, isBaseGameInteractive,
    playtestMode, selectedSlotIndex, selectedTrayId, selectedWaitingPartyColor, selectedPartySize,
    cleaningSlotIndex, cleaningProgress, dragState, hoveredHit, isDrinkArmed, isDessertArmed,
    isTapasArmed, isStylistArmed, showVinyl, showPhone, vinylUsesRemaining, vinylActiveSec,
    vinylCooldownSec, isValidPackagingTarget, isHoveredPackagingTarget, tableEditorMode,
    editorSelection, editorDraggingTarget, editorValidationBySlot, onEditorTargetPointerDown,
    hasTableClickHandler, handleClickTableEntity,
    onClickVinyl: props.onClickVinyl,
    onClickPackaging: props.onClickPackaging,
    onClickPhone: props.onClickPhone,
    onSelectWalkTarget: props.onSelectWalkTarget,
  });

  const stationHitboxProps = {
    staticGeo, roomSize, worldTheme, hideRoomShell, hideShadows, hide3DProps, hideActors,
    hideSvgPeople, hideHighFreqInScene, aiScreenshotMode, isStartingPeriod, tableEditorMode, playtestMode,
    isBaseGameInteractive, doorOpenFlag, showPodium, podiumReady, podiumCooldownProgress,
    podiumActiveSec, didPodiumUnlock, chef: props.chef, passSlots, selectedTrayId, dragState,
    electricityOutage, showCooler, coolerReady, coolerCooldownProgress, isDrinkArmed,
    showDessert, isDessertArmed, showTapas, isTapasArmed, didTapasUnlock, showVinyl,
    vinylUsesRemaining, vinylActiveSec, vinylCooldownSec, showPhone, activePhoneCall,
    packagingSlot, isValidPackagingTarget, showPanel, didPanelUnlock, hasIndoorPatio,
    patioWeather, awningExtendedSec, awningCooldownSec, onEditorTargetPointerDown,
    startTrayPointerDown: props.startTrayPointerDown,
    startDrinkPointerDown: props.startDrinkPointerDown,
    startDessertPointerDown: props.startDessertPointerDown,
    startTapasPointerDown: props.startTapasPointerDown,
    onSelectWalkTarget: props.onSelectWalkTarget,
    onClickPodium: props.onClickPodium,
    onClickPassSlot: props.onClickPassSlot,
    onClickCooler: props.onClickCooler,
    onClickDessert: props.onClickDessert,
    onClickTapas: props.onClickTapas,
    onClickAwning: props.onClickAwning,
    onClickBreakerPanel: props.onClickBreakerPanel,
  };

  return (
    <g>
      {!hideFloorAndCarpets && (
        <DioramaProjectedFloorAndCarpetsSVG
          theme={theme} roomSize={roomSize} roomLayoutRev={roomLayoutRev}
          waitingSlotY={waitingSlotY} isFloorUpgraded={isFloorUpgraded}
          isCarpetUpgraded={isCarpetUpgraded} tallWall={tallWall}
          blackoutBg={blackoutBg} customBgUrl={customBgUrl}
        />
      )}
      {tableEditorMode && (
        <DioramaTableEditorOverlaySVG
          roomSize={roomSize} roomLayoutRev={roomLayoutRev} customizationRev={customizationRev}
          slots={slots} editorSelection={editorSelection}
          validationBySlot={editorValidationBySlot} snapGrid={editorSnapGrid}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
        />
      )}
      {didFloorUpgrade && !hideRoomShell && (
        <polygon
          points={proj.projectQuadPoints([
            [bounds.canonLeftX + 18, bounds.canonTopY + 12],
            [bounds.canonRightX - 18, bounds.canonTopY + 12],
            [bounds.canonRightX - 18, bounds.canonBotY - 12],
            [bounds.canonLeftX + 18, bounds.canonBotY - 12],
          ], roomSize)}
          fill="none" stroke="#FDE047" strokeWidth="5" strokeOpacity="0.65" pointerEvents="none"
        />
      )}
      {didCarpetUpgrade && !hideRoomShell && (
        <polygon
          points={proj.projectQuadPoints([
            [coords.waitingX - 74, coords.podiumY - 18],
            [coords.waitingX + 74, coords.podiumY - 18],
            [coords.waitingX + 74, coords.doorY - 24],
            [coords.waitingX - 74, coords.doorY - 24],
          ], roomSize)}
          fill="#FDE047" fillOpacity="0.18" stroke="#FDE047" strokeWidth="4" pointerEvents="none"
        />
      )}
      {!hideHighFreqInScene && (
        <DioramaFloorRingsSVG
          roomSize={roomSize} aiScreenshotMode={aiScreenshotMode}
          isBaseGameInteractive={isBaseGameInteractive} server={server} floorTapRing={props.floorTapRing ?? null}
        />
      )}
      <DioramaStationTopHitboxesSVG {...stationHitboxProps} />
      {depthItems.map((item) => item.node)}
      <DioramaWaitingQueueSVG
        staticGeo={staticGeo} roomSize={roomSize} waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY} hideActors={hideActors} hideShadows={hideShadows}
        hideSvgPeople={hideSvgPeople} tableEditorMode={tableEditorMode}
        isStartingPeriod={isStartingPeriod} isBaseGameInteractive={isBaseGameInteractive}
        showAllStations={showAllStations} isDrinkArmed={isDrinkArmed}
        selectedWaitingPartyId={selectedWaitingPartyId} dragState={dragState}
        hoveredHit={hoveredHit} hoveredWaitingMember={hoveredWaitingMember}
        setHoveredWaitingMember={props.setHoveredWaitingMember}
        stylistAvailable={stylistAvailable} isStylistArmed={isStylistArmed}
        didStylistUnlock={didStylistUnlock}
        startPartyPointerDown={props.startPartyPointerDown}
        startStylistPointerDown={props.startStylistPointerDown}
        onSelectWaitingParty={props.onSelectWaitingParty}
        onSelectWalkTarget={props.onSelectWalkTarget}
        onClickStylist={props.onClickStylist}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
      />
      <DioramaStationStatusHitboxesSVG {...stationHitboxProps} />
      <DioramaSceneOverlaysSVG
        staticGeo={staticGeo} roomSize={roomSize} isOpenAir={isOpenAir}
        hide3DProps={hide3DProps} hideHighFreqInScene={hideHighFreqInScene} aiScreenshotMode={aiScreenshotMode}
        showingPrevLayout={showingPrevLayout} showPhone={showPhone}
        activePhoneCall={activePhoneCall} slots={slots} waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY} passSlots={passSlots} server={server}
        actionChain={props.actionChain} quizComboBurst={props.quizComboBurst}
        hoverSeatSparkles={props.hoverSeatSparkles} wrongTableHints={props.wrongTableHints}
        dragState={dragState} baseFloatingPopups={props.baseFloatingPopups ?? EMPTY_FLOATING_POPUPS}
        baseSmokePuffs={props.baseSmokePuffs ?? EMPTY_SMOKE_PUFFS} floatingPopups={props.floatingPopups ?? EMPTY_DIORAMA_POPUPS}
        smokePuffs={props.smokePuffs ?? EMPTY_DIORAMA_PUFFS}
      />
      {aiScreenshotMode && (
        <DioramaAiGuidesSVG
          roomSize={roomSize} roomLayoutRev={roomLayoutRev} showLabels={aiShowZoneLabels}
        />
      )}
    </g>
  );
};

export const DioramaPerspectiveSceneSVG = React.memo(DioramaPerspectiveSceneSVGInner);
