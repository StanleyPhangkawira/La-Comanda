import React, { useCallback, useMemo } from 'react';
import { ServerDirection, TableSlot } from '../../types/game';
import { getTableServiceAnchor } from '../../engine/tableProgression';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { VINYL_MAX_USES } from '../../engine/floorSimHelpers';
import { getWorldPatioDividerObstacles } from '../../engine/worldMechanics';
import { getRoomExtraObstacles } from '../floor/floorCoords';
import { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import {
  DioramaServerActorState,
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

export type { DioramaServerActorState };
export { getDioramaStationCoords };

const EMPTY_FLOATING_POPUPS: FloatingTipPopup[] = [];
const EMPTY_SMOKE_PUFFS: SmokePuffParticle[] = [];

const DioramaPerspectiveSceneSVGInner: React.FC<DioramaPerspectiveSceneSVGProps> = (props) => {
  const {
    theme,
    roomSize,
    roomLayoutRev = 0,
    slots,
    waitingQueue,
    waitingSlotY,
    server,
    showAllStations,
    hideHighFreqInScene = false,
    hide2DCharacterDragGhosts = false,
    isMobileLayout = false,
    tablePerspective = true,
    isStartingPeriod = false,
    isOldStartingPhase = false,
    showingPrevLayout = false,
    didPanelUnlock = false,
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
    cleaningSlotIndex = null,
    cleaningProgress = 0,
    dragState = null,
    hoveredHit = null,
  } = props;

  const proj = useRoomProjection();
  const isOpenAir = theme.layoutMode === 'OPEN_AIR';
  const staticGeo = useMemo(
    () => buildDioramaStaticGeo(roomSize, isOpenAir, proj.overrides),
    [roomSize, isOpenAir, roomLayoutRev, proj]
  );
  const { shiftWalkCoords } = staticGeo;

  const showCooler = props.hasDrinkCooler ?? showAllStations;
  const showPodium = props.hasPodium ?? showAllStations;
  const showDessert = props.hasDessertStand ?? showAllStations;
  const showTapas = props.hasTapasStand ?? showAllStations;
  const showVinyl = props.hasVinylPlayer ?? showAllStations;
  const showPhone = props.hasPhoneOrders ?? showAllStations;
  const showPanel = props.hasElectricityPanel ?? showAllStations;
  const isBaseGameInteractive = Boolean(props.startPartyPointerDown);

  const heldTrays = server.heldTrays ?? [];
  const hasTakeoutTray = heldTrays.some((t) => t.targetType === 'PACKAGING');
  const isDraggingToGo = dragState?.type === 'TRAY' && dragState.ticket.targetType === 'PACKAGING';
  const isSelectedToGo =
    selectedTrayId !== null &&
    passSlots.some((t) => t && t.id === selectedTrayId && t.targetType === 'PACKAGING');
  const isValidPackagingTarget = hasTakeoutTray || isDraggingToGo || isSelectedToGo;
  const isHoveredPackagingTarget = isDraggingToGo && hoveredHit?.kind === 'PACKAGING';

  const [inspectedEmptyTableIdx, setInspectedEmptyTableIdx] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (inspectedEmptyTableIdx === null) return;
    const id = window.setTimeout(() => setInspectedEmptyTableIdx(null), 2800);
    return () => window.clearTimeout(id);
  }, [inspectedEmptyTableIdx]);

  const serverRefForClick = React.useRef({ x: server.x, y: server.y });
  serverRefForClick.current = { x: server.x, y: server.y };
  const slotsRefForClick = React.useRef(slots);
  slotsRefForClick.current = slots;
  const handleClickTableEntity = useCallback(
    (slot: TableSlot) => {
      if (!slot.isLocked && slot.state === 'EMPTY' && !slot.party) {
        setInspectedEmptyTableIdx((prev) => (prev === slot.slotIndex ? null : slot.slotIndex));
      } else {
        setInspectedEmptyTableIdx(null);
      }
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
          slotsRefForClick.current,
          extraObstacles,
          roomSize,
          true
        );
        const faceDir: ServerDirection = slot.y < anchor.y ? 'up' : 'down';
        props.onSelectWalkTarget(anchor.x, anchor.y, faceDir);
      }
    },
    [props.onSelectTable, props.onSelectWalkTarget, shiftWalkCoords, showPhone, showVinyl, hasIndoorPatio, roomSize]
  );

  const hasTableClickHandler = Boolean(props.onSelectTable || props.onSelectWalkTarget);

  const depthItems = useMemo(
    () =>
      buildDioramaDepthItems({
        proj, staticGeo, roomSize, roomLayoutRev, slots, server, heldTrays,
        tablePerspective, hideHighFreqInScene, hide2DCharacterDragGhosts, isMobileLayout, isStartingPeriod, isOldStartingPhase, showingPrevLayout,
        selectedSlotIndex, inspectedEmptyTableIdx, cleaningSlotIndex, cleaningProgress, dragState, hoveredHit,
        showVinyl, showPhone, isValidPackagingTarget, isHoveredPackagingTarget,
        hasTableClickHandler, handleClickTableEntity,
        onClickVinyl: props.onClickVinyl,
        onClickPackaging: props.onClickPackaging,
        onClickPhone: props.onClickPhone,
        onSelectWalkTarget: props.onSelectWalkTarget,
      }),
    [
      proj, staticGeo, roomSize, roomLayoutRev, slots, server, heldTrays,
      tablePerspective, hideHighFreqInScene, hide2DCharacterDragGhosts, isMobileLayout, isStartingPeriod, isOldStartingPhase, showingPrevLayout,
      selectedSlotIndex, inspectedEmptyTableIdx, cleaningSlotIndex, cleaningProgress, dragState, hoveredHit,
      showVinyl, showPhone, isValidPackagingTarget, isHoveredPackagingTarget,
      hasTableClickHandler, handleClickTableEntity,
      props.onClickVinyl, props.onClickPackaging, props.onClickPhone, props.onSelectWalkTarget,
    ]
  );

  const stationHitboxProps = {
    staticGeo, roomSize, hideHighFreqInScene, isStartingPeriod, isBaseGameInteractive,
    showPodium, podiumReady, podiumCooldownProgress, podiumActiveSec, passSlots,
    selectedTrayId, dragState, electricityOutage, showCooler, coolerReady,
    coolerCooldownProgress, isDrinkArmed, showDessert, isDessertArmed, showTapas,
    isTapasArmed, showVinyl, vinylUsesRemaining, vinylActiveSec, vinylCooldownSec,
    showPhone, activePhoneCall, packagingSlot, isValidPackagingTarget, showPanel,
    didPanelUnlock, hasIndoorPatio, patioWeather, awningExtendedSec, awningCooldownSec,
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
      {!hideHighFreqInScene && (
        <DioramaFloorRingsSVG
          roomSize={roomSize}
          aiScreenshotMode={false}
          isBaseGameInteractive={isBaseGameInteractive}
          server={server}
          floorTapRing={props.floorTapRing ?? null}
        />
      )}
      <DioramaStationTopHitboxesSVG {...stationHitboxProps} />
      {depthItems.map((item) => item.node)}
      <DioramaWaitingQueueSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY}
        isStartingPeriod={isStartingPeriod}
        isBaseGameInteractive={isBaseGameInteractive}
        showAllStations={showAllStations}
        isDrinkArmed={isDrinkArmed}
        selectedWaitingPartyId={selectedWaitingPartyId}
        dragState={dragState}
        hoveredHit={hoveredHit}
        setHoveredWaitingMember={props.setHoveredWaitingMember}
        stylistAvailable={stylistAvailable}
        isStylistArmed={isStylistArmed}
        startPartyPointerDown={props.startPartyPointerDown}
        startStylistPointerDown={props.startStylistPointerDown}
        onSelectWaitingParty={props.onSelectWaitingParty}
        onSelectWalkTarget={props.onSelectWalkTarget}
        onClickStylist={props.onClickStylist}
      />
      <DioramaStationStatusHitboxesSVG {...stationHitboxProps} />
      <DioramaSceneOverlaysSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        isOpenAir={isOpenAir}
        hideHighFreqInScene={hideHighFreqInScene}
        hide2DCharacterDragGhosts={hide2DCharacterDragGhosts}
        showingPrevLayout={showingPrevLayout}
        showPhone={showPhone}
        activePhoneCall={activePhoneCall}
        slots={slots}
        waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY}
        passSlots={passSlots}
        server={server}
        actionChain={props.actionChain}
        quizComboBurst={props.quizComboBurst}
        hoverSeatSparkles={props.hoverSeatSparkles}
        wrongTableHints={props.wrongTableHints}
        dragState={dragState}
        baseFloatingPopups={props.baseFloatingPopups ?? EMPTY_FLOATING_POPUPS}
        baseSmokePuffs={props.baseSmokePuffs ?? EMPTY_SMOKE_PUFFS}
      />
    </g>
  );
};

export const DioramaPerspectiveSceneSVG = React.memo(DioramaPerspectiveSceneSVGInner);
