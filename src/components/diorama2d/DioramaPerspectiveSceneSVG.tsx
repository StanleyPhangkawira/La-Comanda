import React, { useCallback, useMemo } from 'react';
import {
  ActivePhoneCall,
  BistroColor,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  ServerDirection,
  TableSlot,
} from '../../types/game';
import {
  LevelFloorDiffSummary,
  getTableServiceAnchor,
} from '../../engine/tableProgression';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../engine/floorTopology';
import {
  BUS_CLEAN_SECONDS,
  VINYL_MAX_USES,
} from '../../engine/floorSimHelpers';
import {
  getBusCleanDurationForSlot,
  getTableVisualDims,
  getWorldPatioDividerObstacles,
} from '../../engine/worldMechanics';
import { resolveBarLeadSlotIndex } from '../../engine/counterBarLogic';
import { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  projectFloor,
  projectFloorAtHeight,
  projectQuadPoints,
} from './dioramaPerspective';
import { DioramaProjectedFloorAndCarpetsSVG } from './DioramaProjectedFloorAndCarpetsSVG';
import { DioramaAiGuidesSVG } from './DioramaAiGuidesSVG';
import { DioramaTableEditorOverlaySVG } from './DioramaTableEditorOverlaySVG';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import {
  RoomEditorTarget,
  isSameRoomEditorTarget,
} from '../../utils/customRoomLayout';
import { ExtrudedCharacterWrapperSVG } from './DioramaExtrudedEntitiesSVG';
import {
  DragState,
  DropHitTarget,
  getRoomExtraObstacles,
} from '../floor/floorCoords';
import { ServerWorkerSVG } from '../VoxelCustomerSVG';
import {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
  buildDioramaStaticGeo,
  getDioramaStationCoords,
} from './scene/dioramaStationCoords';
import { DioramaTableEntitySVG } from './scene/DioramaTableEntitySVG';
import { DioramaKitchenZoneSVG } from './scene/DioramaKitchenZoneSVG';
import {
  DioramaBreakerPanelSVG,
  DioramaDoorAndPodiumSVG,
  DioramaPackagingStationItemSVG,
  DioramaPhoneStationItemSVG,
  DioramaPlanterItemSVG,
  DioramaVinylStationItemSVG,
} from './scene/DioramaFrontStationsSVG';
import { DioramaWaitingQueueSVG } from './scene/DioramaWaitingQueueSVG';
import {
  DioramaFloorRingsSVG,
  DioramaSceneOverlaysSVG,
} from './scene/DioramaSceneOverlaysSVG';
import { Diorama3DStationStatusSVG } from './scene/Diorama3DStationStatusSVG';
import { DioramaPatioWeatherOverlaySVG } from './scene/DioramaPatioWeatherOverlaySVG';
import { HoverSeatSparkle, WrongTableHint } from '../../hooks/dragFeedbackHelpers';

export type {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
};
export { getDioramaStationCoords };

interface DioramaPerspectiveSceneSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomLayoutRev?: number;
  customizationRev?: number;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: DioramaServerActorState;
  showDemoGuests: boolean;
  showAllStations: boolean;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  tallWall?: boolean;
  blackoutBg?: boolean;
  customBgUrl?: string | null;
  hideFloorAndCarpets?: boolean;
  hide3DProps?: boolean;
  hideSvgPeople?: boolean;
  tablePerspective?: boolean;
  aiScreenshotMode?: boolean;
  aiShowZoneLabels?: boolean;
  // Playtest Whole Room Editor mode
  tableEditorMode?: boolean;
  editorSelection?: RoomEditorTarget | null;
  editorDraggingTarget?: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid?: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  // Optional per-station visibility (defaults to showAllStations for Inspect mode)
  hasMoreCustomers?: boolean;
  hasDrinkCooler?: boolean;
  hasPodium?: boolean;
  hasDessertStand?: boolean;
  hasTapasStand?: boolean;
  hasVinylPlayer?: boolean;
  hasPhoneOrders?: boolean;
  hasElectricityPanel?: boolean;
  // Starting period / upgrade highlight flags
  isStartingPeriod?: boolean;
  isOldStartingPhase?: boolean;
  showingPrevLayout?: boolean;
  floorDiff?: LevelFloorDiffSummary | null;
  didFurnitureUpgrade?: boolean;
  didDecorUpgrade?: boolean;
  didFloorUpgrade?: boolean;
  didCarpetUpgrade?: boolean;
  didPodiumUnlock?: boolean;
  didVinylUnlock?: boolean;
  didStylistUnlock?: boolean;
  didTapasUnlock?: boolean;
  didPanelUnlock?: boolean;
  didPhoneUnlock?: boolean;
  // Live gameplay state
  playtestMode?: boolean;
  chef?: ChefWorkerState;
  passSlots?: Array<CookingTicket | null>;
  activePhoneCall?: ActivePhoneCall | null;
  packagingSlot?: PackagingOrderState | null;
  electricityOutage?: boolean;
  coolerReady?: boolean;
  coolerCooldownProgress?: number;
  isDrinkArmed?: boolean;
  isDessertArmed?: boolean;
  isTapasArmed?: boolean;
  isStylistArmed?: boolean;
  stylistAvailable?: boolean;
  podiumReady?: boolean;
  podiumCooldownProgress?: number;
  podiumActiveSec?: number;
  vinylUsesRemaining?: number;
  vinylActiveSec?: number;
  vinylCooldownSec?: number;
  hasIndoorPatio?: boolean;
  patioWeather?: PatioWeatherState;
  awningExtendedSec?: number;
  awningCooldownSec?: number;
  selectedSlotIndex?: number | null;
  selectedTrayId?: string | null;
  selectedWaitingPartyId?: string | null;
  selectedWaitingPartyColor?: BistroColor | null;
  selectedPartySize?: number | null;
  cleaningSlotIndex?: number | null;
  cleaningProgress?: number;
  actionChain?: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst?: QuizComboBurst | null;
  hoverSeatSparkles?: HoverSeatSparkle[];
  wrongTableHints?: WrongTableHint[];
  floorTapRing?: FloorTapRing | null;
  // Base-game drag-and-drop & hover state
  dragState?: DragState | null;
  hoveredHit?: DropHitTarget;
  hoveredWaitingMember?: { partyId: string; memberIdx: number } | null;
  setHoveredWaitingMember?: React.Dispatch<
    React.SetStateAction<{ partyId: string; memberIdx: number } | null>
  >;
  // Base-game popups & puffs (canonical floor coords, projected inside scene)
  baseFloatingPopups?: FloatingTipPopup[];
  baseSmokePuffs?: SmokePuffParticle[];
  // Legacy Inspect popups & puffs
  floatingPopups?: DioramaFloatingPopup[];
  smokePuffs?: DioramaSmokePuff[];
  // Drag starters (base-game pointer mechanics)
  startPartyPointerDown?: (e: React.PointerEvent, party: CustomerParty) => void;
  startTrayPointerDown?: (e: React.PointerEvent, ticket: CookingTicket) => void;
  startDrinkPointerDown?: (e: React.PointerEvent) => void;
  startDessertPointerDown?: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
  startStylistPointerDown?: (e: React.PointerEvent) => void;
  // Interactive click callbacks
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onSelectTable?: (slot: TableSlot) => void;
  onSelectWaitingParty?: (party: CustomerParty) => void;
  onClickPassSlot?: (passIdx: number, ticket: CookingTicket | null) => void;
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
}

const DioramaPerspectiveSceneSVGInner: React.FC<
  DioramaPerspectiveSceneSVGProps
> = ({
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
  tablePerspective = true,
  aiScreenshotMode = false,
  aiShowZoneLabels = true,
  tableEditorMode = false,
  editorSelection = null,
  editorDraggingTarget = null,
  editorValidationBySlot,
  editorSnapGrid = true,
  onEditorTargetPointerDown,
  hasMoreCustomers,
  hasDrinkCooler,
  hasPodium,
  hasDessertStand,
  hasTapasStand,
  hasVinylPlayer,
  hasPhoneOrders,
  hasElectricityPanel,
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
  chef,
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
  actionChain,
  quizComboBurst = null,
  hoverSeatSparkles = [],
  wrongTableHints = [],
  floorTapRing = null,
  dragState = null,
  hoveredHit = null,
  hoveredWaitingMember = null,
  setHoveredWaitingMember,
  baseFloatingPopups = [],
  baseSmokePuffs = [],
  floatingPopups = [],
  smokePuffs = [],
  startPartyPointerDown,
  startTrayPointerDown,
  startDrinkPointerDown,
  startDessertPointerDown,
  startTapasPointerDown,
  startStylistPointerDown,
  onSelectWalkTarget,
  onSelectTable,
  onSelectWaitingParty,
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
}) => {
  const { worldTheme } = theme;
  const isOpenAir = theme.layoutMode === 'OPEN_AIR';
  const staticGeo = useMemo(
    () => buildDioramaStaticGeo(roomSize, isOpenAir),
    [roomSize, isOpenAir, roomLayoutRev]
  );

  const {
    coords,
    bounds,
    shiftWalkCoords,
    vinylPt,
    packagingPt,
    phonePt,
    panelPt,
    planterPts,
  } = staticGeo;

  const showCooler = hasDrinkCooler ?? showAllStations;
  const showPodium = hasPodium ?? showAllStations;
  const showDessert = hasDessertStand ?? showAllStations;
  const showTapas = hasTapasStand ?? showAllStations;
  const showVinyl = hasVinylPlayer ?? showAllStations;
  const showPhone = hasPhoneOrders ?? showAllStations;
  const showPanel = hasElectricityPanel ?? showAllStations;
  const doorOpenFlag = aiScreenshotMode
    ? false
    : (hasMoreCustomers ?? (showDemoGuests || waitingQueue.length > 0));
  const isBaseGameInteractive = Boolean(startPartyPointerDown);

  const serverElevY = hide3DProps
    ? getFloorElevationAt(server.x, server.y, buildFloorTopologyContext(roomSize))
    : 0;
  const serverPt = serverElevY !== 0
    ? projectFloorAtHeight(server.x, server.y, serverElevY, roomSize)
    : projectFloor(server.x, server.y, roomSize);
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

  // Stable table click handler so memoized DioramaTableEntitySVG doesn't re-render on server movement
  const serverRefForClick = React.useRef({ x: server.x, y: server.y });
  serverRefForClick.current = { x: server.x, y: server.y };
  const handleClickTableEntity = useCallback(
    (slot: TableSlot) => {
      if (onSelectTable) {
        onSelectTable(slot);
      } else if (onSelectWalkTarget) {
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
        onSelectWalkTarget(anchor.x, anchor.y, faceDir);
      }
    },
    [onSelectTable, onSelectWalkTarget, shiftWalkCoords, showPhone, showVinyl, hasIndoorPatio, slots, roomSize, hide3DProps]
  );

  const hasTableClickHandler = Boolean(onSelectTable || onSelectWalkTarget);

  type DepthItem = { sortY: number; key: string; node: React.ReactNode };
  const depthItems: DepthItem[] = [];

  if (!hideRoomShell && !hide3DProps) {
    planterPts.forEach(({ pid, proj: p }) => {
      depthItems.push({
        key: `planter-${pid}`,
        sortY: p.y + 34 * p.scale,
        node: (
          <DioramaPlanterItemSVG
            key={`planter-${pid}`}
            proj={p}
            worldTheme={worldTheme}
            isDecorUpgraded={isDecorUpgraded}
            didDecorUpgrade={didDecorUpgrade}
          />
        ),
      });
    });
  }

  slots.forEach((slot, idx) => {
    const isSix = slot.capacity === 6;
    const isLarge = slot.capacity >= 4;
    const isDirty = slot.state === 'DIRTY';
    const isSelectedTable = !showingPrevLayout && selectedSlotIndex === slot.slotIndex;

    const isBeingCleanedFromServer =
      !showingPrevLayout &&
      isDirty &&
      server.activeTask?.type === 'BUS' &&
      server.activeTask.slotIndex === slot.slotIndex &&
      (server.taskWaitSec ?? 0) > 0;
    const isCleaningThisTable =
      isBeingCleanedFromServer || (isDirty && cleaningSlotIndex === slot.slotIndex);
    const busDurationSec = getBusCleanDurationForSlot(slot, BUS_CLEAN_SECONDS);
    const effectiveCleanProgress = isBeingCleanedFromServer
      ? Math.max(0, Math.min(1, 1 - (server.taskWaitSec ?? 0) / busDurationSec))
      : isCleaningThisTable
      ? cleaningProgress
      : 0;

    const diffEntry =
      isStartingPeriod && !showingPrevLayout && floorDiff
        ? floorDiff.entries[slot.slotIndex]
        : undefined;
    const isHovered =
      dragState?.type === 'PARTY' && dragState.hoveredTableIdx !== null
        ? dragState.hoveredTableIdx === slot.slotIndex
        : hoveredHit?.kind === 'TABLE' &&
          resolveBarLeadSlotIndex(slots, hoveredHit.slot.slotIndex) === slot.slotIndex;
    const hasHeldTrayForThisTable = heldTrays.some(
      (t) => t.targetType !== 'PACKAGING' && t.slotIndex === slot.slotIndex
    );
    const isSelectedTrayForThisTable =
      selectedTrayId !== null &&
      passSlots.some(
        (t) =>
          t &&
          t.id === selectedTrayId &&
          t.targetType !== 'PACKAGING' &&
          t.slotIndex === slot.slotIndex
      );

    const editorStatus = tableEditorMode
      ? editorValidationBySlot?.[slot.slotIndex]
      : undefined;
    const isEditorSelected =
      tableEditorMode &&
      editorSelection?.kind === 'TABLE' &&
      editorSelection.slotIndex === slot.slotIndex;
    const isEditorDragging =
      tableEditorMode &&
      editorDraggingTarget?.kind === 'TABLE' &&
      editorDraggingTarget.slotIndex === slot.slotIndex;

    const p = projectFloor(slot.x, slot.y, roomSize);
    depthItems.push({
      key: `table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`,
      sortY: p.y + (isSix ? 64 : isLarge ? 56 : 36) * p.scale,
      node: (
        <DioramaTableEntitySVG
          key={`table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`}
          slot={slot}
          idx={idx}
          roomSize={roomSize}
          projectionRev={roomLayoutRev}
          worldTheme={worldTheme}
          tablePerspective={tablePerspective}
          isFurnitureUpgraded={isFurnitureUpgraded}
          didFurnitureUpgrade={didFurnitureUpgrade}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={isOldStartingPhase}
          showingPrevLayout={showingPrevLayout}
          diffEntry={diffEntry}
          aiScreenshotMode={aiScreenshotMode}
          hideActors={hideActors}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          hideSvgPeople={hideSvgPeople}
          isBaseGameInteractive={isBaseGameInteractive}
          playtestMode={playtestMode}
          isSelectedTable={isSelectedTable}
          isCleaningThisTable={isCleaningThisTable}
          effectiveCleanProgress={effectiveCleanProgress}
          isHovered={isHovered}
          activeDrag={dragState}
          isDrinkArmed={isDrinkArmed}
          isDessertArmed={isDessertArmed}
          isTapasArmed={isTapasArmed}
          isStylistArmed={isStylistArmed}
          serverCarryingDessert={Boolean(server.carryingDessert)}
          serverCarryingTapas={Boolean(server.carryingTapas)}
          hasHeldTrayForThisTable={hasHeldTrayForThisTable}
          isSelectedTrayForThisTable={isSelectedTrayForThisTable}
          selectedWaitingPartyColor={selectedWaitingPartyColor}
          selectedPartySize={selectedPartySize}
          tableEditorMode={tableEditorMode}
          editorStatus={editorStatus}
          isEditorSelected={isEditorSelected}
          isEditorDragging={isEditorDragging}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          hasClickHandler={hasTableClickHandler}
          onClickTableEntity={handleClickTableEntity}
        />
      ),
    });
  });

  if (!hideActors && !hideSvgPeople) {
    // When rendering 2D SVG Server over 3D WebGL tables, gently tuck ONLY her lower legs/shoes
    // behind the table's projected back-top edge when she stands strictly behind a table.
    // Clamped at waist height (+4) so her head and upper torso are NEVER cut off.
    let behindTableClipLocalY: number | null = null;
    if (hide3DProps) {
      for (const slot of slots) {
        const { tw, th } = getTableVisualDims(slot);
        const dx = Math.abs(server.x - slot.x);
        const dyBehind = slot.y - server.y;
        if (dx <= tw * 0.54 + 20 && dyBehind > 14 && dyBehind <= th * 0.5 + 78) {
          const tableBackEdge = projectFloorAtHeight(
            slot.x,
            slot.y - th * 0.5,
            DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
            roomSize
          );
          const localClipY = Math.max(
            4,
            (tableBackEdge.y - serverPt.y) / Math.max(0.1, serverPt.scale) + 4
          );
          if (behindTableClipLocalY === null || localClipY < behindTableClipLocalY) {
            behindTableClipLocalY = localClipY;
          }
        }
      }

      const frontStationTables: Array<{ x: number; y: number; tw: number; th: number }> = [];
      if (showVinyl) {
        frontStationTables.push({ x: coords.vinylX, y: coords.vinylY, tw: 104, th: 44 });
      }
      if (showPhone) {
        frontStationTables.push({ x: coords.packagingX, y: coords.packagingY, tw: 122, th: 44 });
        frontStationTables.push({ x: coords.phoneX, y: coords.phoneY, tw: 104, th: 44 });
      }
      for (const st of frontStationTables) {
        const dx = Math.abs(server.x - st.x);
        const dyBehind = st.y - server.y;
        if (dx <= st.tw * 0.54 + 14 && dyBehind > 6 && dyBehind <= st.th * 0.5 + 64) {
          const stationBackEdge = projectFloorAtHeight(
            st.x,
            st.y - st.th * 0.5,
            DIORAMA_3D_ELEVATIONS.STATION_TABLE_TOP_Y,
            roomSize
          );
          const localClipY = Math.max(
            6,
            (stationBackEdge.y - serverPt.y) / Math.max(0.1, serverPt.scale) + 2
          );
          if (behindTableClipLocalY === null || localClipY < behindTableClipLocalY) {
            behindTableClipLocalY = localClipY;
          }
        }
      }
    }

    depthItems.push({
      key: 'server-worker',
      sortY: serverPt.y + 24 * serverPt.scale,
      node: (
        <g
          key="server-worker"
          transform={`translate(${serverPt.x.toFixed(1)}, ${serverPt.y.toFixed(1)}) scale(${serverPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          {behindTableClipLocalY !== null && (
            <defs>
              <clipPath id="serverBehind3DTableClip">
                <rect
                  x="-110"
                  y="-160"
                  width="220"
                  height={Math.max(40, behindTableClipLocalY + 160)}
                />
              </clipPath>
            </defs>
          )}
          <g clipPath={behindTableClipLocalY !== null ? 'url(#serverBehind3DTableClip)' : undefined}>
            <ExtrudedCharacterWrapperSVG
              projectedX={serverPt.x}
              shadowRadiusX={28}
              shadowY={32}
              blackoutBg={hideShadows || behindTableClipLocalY !== null}
            >
              <ServerWorkerSVG
                x={0}
                y={0}
                direction={server.direction}
                isMoving={server.isMoving}
                heldTrays={heldTrays}
                carryingDrink={Boolean(server.carryingDrink)}
                carryingDessert={Boolean(server.carryingDessert)}
                carryingTapas={Boolean(server.carryingTapas)}
                isTakingPhoto={Boolean(server.isTakingPhoto)}
                isCleaning={Boolean(server.isCleaning)}
              />
            </ExtrudedCharacterWrapperSVG>
          </g>
        </g>
      ),
    });
  }

  if (showVinyl) {
    const isSel =
      tableEditorMode &&
      isSameRoomEditorTarget(editorSelection, { kind: 'STATION', stationId: 'vinyl' });
    depthItems.push({
      key: 'vinyl-station',
      sortY: vinylPt.y + 26 * vinylPt.scale,
      node: (
        <DioramaVinylStationItemSVG
          key="vinyl-station"
          vinylPt={vinylPt}
          vinylX={coords.vinylX}
          vinylY={coords.vinylY}
          vinylWalkX={shiftWalkCoords.vinylWalkX}
          vinylWalkY={shiftWalkCoords.vinylWalkY}
          worldTheme={worldTheme}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          aiScreenshotMode={aiScreenshotMode}
          isStartingPeriod={isStartingPeriod}
          tableEditorMode={tableEditorMode}
          isSelectedInEditor={isSel}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          didVinylUnlock={didVinylUnlock}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          onClickVinyl={onClickVinyl}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });
  }

  if (showPhone) {
    const isPackSel =
      tableEditorMode &&
      isSameRoomEditorTarget(editorSelection, { kind: 'STATION', stationId: 'packaging' });
    const isPhoneSel =
      tableEditorMode &&
      isSameRoomEditorTarget(editorSelection, { kind: 'STATION', stationId: 'phone' });
    depthItems.push({
      key: 'packaging-station',
      sortY: packagingPt.y + 26 * packagingPt.scale,
      node: (
        <DioramaPackagingStationItemSVG
          key="packaging-station"
          packagingPt={packagingPt}
          packagingX={coords.packagingX}
          packagingY={coords.packagingY}
          packagingWalkX={shiftWalkCoords.packagingWalkX}
          packagingWalkY={shiftWalkCoords.packagingWalkY}
          worldTheme={worldTheme}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          aiScreenshotMode={aiScreenshotMode}
          isStartingPeriod={isStartingPeriod}
          tableEditorMode={tableEditorMode}
          isSelectedInEditor={isPackSel}
          packagingSlot={packagingSlot}
          isValidPackagingTarget={isValidPackagingTarget}
          isHoveredPackagingTarget={isHoveredPackagingTarget}
          didPhoneUnlock={didPhoneUnlock}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          onClickPackaging={onClickPackaging}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });

    depthItems.push({
      key: 'phone-station',
      sortY: phonePt.y + 26 * phonePt.scale,
      node: (
        <DioramaPhoneStationItemSVG
          key="phone-station"
          phonePt={phonePt}
          phoneX={coords.phoneX}
          phoneY={coords.phoneY}
          phoneWalkX={shiftWalkCoords.phoneWalkX}
          phoneWalkY={shiftWalkCoords.phoneWalkY}
          worldTheme={worldTheme}
          hideShadows={hideShadows}
          hide3DProps={hide3DProps}
          aiScreenshotMode={aiScreenshotMode}
          isStartingPeriod={isStartingPeriod}
          tableEditorMode={tableEditorMode}
          isSelectedInEditor={isPhoneSel}
          activePhoneCall={activePhoneCall}
          didPhoneUnlock={didPhoneUnlock}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
          onClickPhone={onClickPhone}
          onSelectWalkTarget={onSelectWalkTarget}
        />
      ),
    });
  }

  depthItems.sort((a, b) => a.sortY - b.sortY);

  return (
    <g>
      {/* 1. PROJECTED UNIFIED FLOOR, PER-WORLD TILEWORK & CUSTOM CARPETS */}
      {!hideFloorAndCarpets && (
        <DioramaProjectedFloorAndCarpetsSVG
          theme={theme}
          roomSize={roomSize}
          roomLayoutRev={roomLayoutRev}
          waitingSlotY={waitingSlotY}
          isFloorUpgraded={isFloorUpgraded}
          isCarpetUpgraded={isCarpetUpgraded}
          tallWall={tallWall}
          blackoutBg={blackoutBg}
          customBgUrl={customBgUrl}
        />
      )}

      {/* 1b. PLAYTEST WHOLE ROOM EDITOR PROJECTED FLOOR BOUNDS, GRID & DRAG HANDLES */}
      {tableEditorMode && (
        <DioramaTableEditorOverlaySVG
          roomSize={roomSize}
          roomLayoutRev={roomLayoutRev}
          customizationRev={customizationRev}
          slots={slots}
          editorSelection={editorSelection}
          validationBySlot={editorValidationBySlot}
          snapGrid={editorSnapGrid}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
        />
      )}

      {/* Starting-period upgrade flash rings for floor & carpet */}
      {didFloorUpgrade && !hideRoomShell && (
        <polygon
          points={projectQuadPoints(
            [
              [bounds.canonLeftX + 18, bounds.canonTopY + 12],
              [bounds.canonRightX - 18, bounds.canonTopY + 12],
              [bounds.canonRightX - 18, bounds.canonBotY - 12],
              [bounds.canonLeftX + 18, bounds.canonBotY - 12],
            ],
            roomSize
          )}
          fill="none"
          stroke="#FDE047"
          strokeWidth="5"
          strokeOpacity="0.65"
          pointerEvents="none"
        />
      )}
      {didCarpetUpgrade && !hideRoomShell && (
        <polygon
          points={projectQuadPoints(
            [
              [coords.waitingX - 74, coords.podiumY - 18],
              [coords.waitingX + 74, coords.podiumY - 18],
              [coords.waitingX + 74, coords.doorY - 24],
              [coords.waitingX - 74, coords.doorY - 24],
            ],
            roomSize
          )}
          fill="#FDE047"
          fillOpacity="0.18"
          stroke="#FDE047"
          strokeWidth="4"
          pointerEvents="none"
        />
      )}

      <DioramaFloorRingsSVG
        roomSize={roomSize}
        aiScreenshotMode={aiScreenshotMode}
        isBaseGameInteractive={isBaseGameInteractive}
        server={server}
        floorTapRing={floorTapRing}
      />

      {/* 2. ENTRANCE DOOR & EXTRUDED HOST LECTERN */}
      <DioramaDoorAndPodiumSVG
        staticGeo={staticGeo}
        worldTheme={worldTheme}
        hideRoomShell={hideRoomShell}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        aiScreenshotMode={aiScreenshotMode}
        isStartingPeriod={isStartingPeriod}
        tableEditorMode={tableEditorMode}
        doorOpenFlag={doorOpenFlag}
        showPodium={showPodium}
        podiumReady={podiumReady}
        podiumCooldownProgress={podiumCooldownProgress}
        podiumActiveSec={podiumActiveSec}
        didPodiumUnlock={didPodiumUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
        onClickPodium={onClickPodium}
        onSelectWalkTarget={onSelectWalkTarget}
      />

      {/* 3. KITCHEN ALCOVE, STOVE, EXTRUDED PASS COUNTER & STATIONS */}
      <DioramaKitchenZoneSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        worldTheme={worldTheme}
        chef={chef}
        passSlots={passSlots}
        selectedTrayId={selectedTrayId}
        dragState={dragState}
        electricityOutage={electricityOutage}
        isStartingPeriod={isStartingPeriod}
        aiScreenshotMode={aiScreenshotMode}
        hideActors={hideActors}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        hideSvgPeople={hideSvgPeople}
        tableEditorMode={tableEditorMode}
        playtestMode={playtestMode}
        isBaseGameInteractive={isBaseGameInteractive}
        showCooler={showCooler}
        coolerReady={coolerReady}
        coolerCooldownProgress={coolerCooldownProgress}
        isDrinkArmed={isDrinkArmed}
        showDessert={showDessert}
        isDessertArmed={isDessertArmed}
        showTapas={showTapas}
        isTapasArmed={isTapasArmed}
        didTapasUnlock={didTapasUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
        startTrayPointerDown={startTrayPointerDown}
        startDrinkPointerDown={startDrinkPointerDown}
        startDessertPointerDown={startDessertPointerDown}
        startTapasPointerDown={startTapasPointerDown}
        onSelectWalkTarget={onSelectWalkTarget}
        onClickPassSlot={onClickPassSlot}
        onClickCooler={onClickCooler}
        onClickDessert={onClickDessert}
        onClickTapas={onClickTapas}
      />

      {/* 4. DEPTH-SORTED PLANTERS, TABLES, GUESTS, EXTRUDED SERVER & FRONT STATIONS */}
      {depthItems.map((item) => item.node)}

      {/* 5. PROJECTED WAITING LINE PARTIES & STYLIST NPC */}
      <DioramaWaitingQueueSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY}
        hideActors={hideActors}
        hideShadows={hideShadows}
        hideSvgPeople={hideSvgPeople}
        tableEditorMode={tableEditorMode}
        isStartingPeriod={isStartingPeriod}
        isBaseGameInteractive={isBaseGameInteractive}
        showAllStations={showAllStations}
        isDrinkArmed={isDrinkArmed}
        selectedWaitingPartyId={selectedWaitingPartyId}
        dragState={dragState}
        hoveredHit={hoveredHit}
        hoveredWaitingMember={hoveredWaitingMember}
        setHoveredWaitingMember={setHoveredWaitingMember}
        stylistAvailable={stylistAvailable}
        isStylistArmed={isStylistArmed}
        didStylistUnlock={didStylistUnlock}
        startPartyPointerDown={startPartyPointerDown}
        startStylistPointerDown={startStylistPointerDown}
        onSelectWaitingParty={onSelectWaitingParty}
        onSelectWalkTarget={onSelectWalkTarget}
        onClickStylist={onClickStylist}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
      />

      {/* 5b. 3D WORKSTATION PROGRESS BARS, READY GLOWS, TIMERS & RINGING PHONE PULSES */}
      {hide3DProps && !aiScreenshotMode && !tableEditorMode && (
        <Diorama3DStationStatusSVG
          roomSize={roomSize}
          hasDrinkCooler={showCooler}
          coolerReady={coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          isDrinkArmed={isDrinkArmed}
          hasPodium={showPodium}
          podiumReady={podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={podiumActiveSec}
          hasVinylPlayer={showVinyl}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          hasPhoneOrders={showPhone}
          activePhoneCall={activePhoneCall}
          packagingSlot={packagingSlot}
          isValidPackagingTarget={isValidPackagingTarget}
          isDraggingDrink={dragState?.type === 'DRINK'}
        />
      )}

      {/* 5c. WORLD 11 INDOOR + SIDEWALK PATIO AWNING CRANK & HARBOR WEATHER BADGE */}
      {hasIndoorPatio && (
        <DioramaPatioWeatherOverlaySVG
          roomSize={roomSize}
          hasIndoorPatio={hasIndoorPatio}
          patioWeather={patioWeather}
          awningExtendedSec={awningExtendedSec}
          awningCooldownSec={awningCooldownSec}
          isStartingPeriod={isStartingPeriod}
          aiScreenshotMode={aiScreenshotMode}
          tableEditorMode={tableEditorMode}
          onClickAwning={onClickAwning}
        />
      )}

      {/* 6 & 7. HUD OVERLAYS, DRAG GHOSTS, TIMER RINGS, PUFFS & POPUPS */}
      <DioramaSceneOverlaysSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        isOpenAir={isOpenAir}
        hide3DProps={hide3DProps}
        aiScreenshotMode={aiScreenshotMode}
        showingPrevLayout={showingPrevLayout}
        showPhone={showPhone}
        activePhoneCall={activePhoneCall}
        slots={slots}
        waitingQueue={waitingQueue}
        waitingSlotY={waitingSlotY}
        passSlots={passSlots}
        server={server}
        actionChain={actionChain}
        quizComboBurst={quizComboBurst}
        hoverSeatSparkles={hoverSeatSparkles}
        wrongTableHints={wrongTableHints}
        dragState={dragState}
        baseFloatingPopups={baseFloatingPopups}
        baseSmokePuffs={baseSmokePuffs}
        floatingPopups={floatingPopups}
        smokePuffs={smokePuffs}
      />

      {/* 8. ELECTRICITY OUTAGE TINT & BREAKER PANEL */}
      <DioramaBreakerPanelSVG
        panelPt={panelPt}
        panelX={coords.panelX}
        panelY={coords.panelY}
        showPanel={showPanel}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        aiScreenshotMode={aiScreenshotMode}
        isBaseGameInteractive={isBaseGameInteractive}
        isStartingPeriod={isStartingPeriod}
        tableEditorMode={tableEditorMode}
        electricityOutage={electricityOutage}
        didPanelUnlock={didPanelUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
        onClickBreakerPanel={onClickBreakerPanel}
      />

      {/* 9. AI-ASSIST SCREENSHOT PERSPECTIVE GUIDES */}
      {aiScreenshotMode && (
        <DioramaAiGuidesSVG
          roomSize={roomSize}
          roomLayoutRev={roomLayoutRev}
          showLabels={aiShowZoneLabels}
        />
      )}
    </g>
  );
};

export const DioramaPerspectiveSceneSVG = React.memo(DioramaPerspectiveSceneSVGInner);
