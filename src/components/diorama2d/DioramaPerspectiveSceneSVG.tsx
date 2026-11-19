import React from 'react';
import {
  ActivePhoneCall,
  BistroColor,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  SeatedCustomer,
  ServerDirection,
  ServerTask,
  TableSlot,
} from '../../types/game';
import {
  ARCHETYPE_RULES,
  BISTRO_COLOR_THEMES,
  LevelFloorDiffSummary,
  createInitialSeatedSlots,
} from '../../engine/tableProgression';
import {
  BUS_CLEAN_SECONDS,
  STYLIST_SETUP_SEC,
  VINYL_COOLDOWN_SEC,
  VINYL_MAX_USES,
} from '../../engine/floorSimHelpers';
import { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import { FloatingTipPopupLayerSVG, SmokePuffLayerSVG } from '../FloatingTipPopupSVG';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  DioramaRoomSize,
  getRoomBounds,
  projectFloor,
  projectQuadPoints,
} from './dioramaPerspective';
import { DioramaProjectedFloorAndCarpetsSVG } from './DioramaProjectedFloorAndCarpetsSVG';
import {
  ExtrudedCharacterWrapperSVG,
  ExtrudedDioramaTableSVG,
  ExtrudedStationPlinthSVG,
} from './DioramaExtrudedEntitiesSVG';
import {
  DragState,
  DropHitTarget,
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
} from '../floor/floorCoords';
import {
  AngryParticlesGroup,
  BoothChairSVG,
  DirtyTableClutterSVG,
  PatienceHeartsBarSVG,
  ServedDishSVG,
  WaitingPartyFrontClusterSVG,
} from '../floor/FloorSharedWidgetsSVGs';
import {
  BistroStylistSVG,
  ChefWorkerSVG,
  ServerWorkerSVG,
  VoxelCustomerSVG,
} from '../VoxelCustomerSVG';
import {
  AcousticVinylStationSVG,
  BistroEntranceDoorSVG,
  ChilledDrinkSVG,
  CriticRosetteSVG,
  DessertPlateSVG,
  HostLecternSVG,
  PackagingTableSVG,
  PhoneStationSVG,
  TableCandleDecorSVG,
  TapasPlateSVG,
  TapasStandSVG,
  WorldPlanterArtSVG,
} from '../WorldDecorSVGs';

export interface DioramaServerActorState {
  x: number;
  y: number;
  direction: ServerDirection;
  isMoving: boolean;
  targetX: number | null;
  targetY: number | null;
  waypoints?: Array<{ x: number; y: number }>;
  heldTrays?: CookingTicket[];
  carryingDrink?: boolean;
  carryingDessert?: boolean;
  carryingTapas?: boolean;
  isCleaning?: boolean;
  isTakingPhoto?: boolean;
  activeTask?: ServerTask | null;
  taskQueue?: ServerTask[];
  taskWaitSec?: number;
}

export interface DioramaFloatingPopup {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  ageSec: number;
  durationSec: number;
}

export interface DioramaSmokePuff {
  id: string;
  x: number;
  y: number;
  ageSec: number;
  durationSec: number;
}

interface DioramaPerspectiveSceneSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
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
  selectedSlotIndex?: number | null;
  selectedTrayId?: string | null;
  selectedWaitingPartyId?: string | null;
  selectedWaitingPartyColor?: BistroColor | null;
  selectedPartySize?: number | null;
  cleaningSlotIndex?: number | null;
  cleaningProgress?: number;
  actionChain?: { type: ChainActionType | null; count: number; visibleSec: number };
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
  onSelectWalkTarget?: (canonX: number, canonY: number) => void;
  onSelectTable?: (slot: TableSlot) => void;
  onSelectWaitingParty?: (party: CustomerParty) => void;
  onClickPassSlot?: (passIdx: number, ticket: CookingTicket | null) => void;
  onClickCooler?: () => void;
  onClickDessert?: () => void;
  onClickTapas?: () => void;
  onClickVinyl?: () => void;
  onClickPodium?: () => void;
  onClickPhone?: () => void;
  onClickPackaging?: () => void;
  onClickStylist?: () => void;
  onClickBreakerPanel?: () => void;
}

export function getDioramaStationCoords(roomSize: DioramaRoomSize) {
  if (roomSize === 'EXPANDED') {
    return {
      waitingX: -24,
      waitingSlotY: [146, 248, 350, 452, 554, 656] as readonly number[],
      doorX: -24,
      doorY: 822,
      podiumX: -24,
      podiumY: 66,
      alcoveX: 1420,
      alcoveY: 96,
      stoveX: 1496,
      stoveY: 134,
      chefX: 1446,
      chefY: 178,
      bellX: 1346,
      bellY: 186,
      passLeftX: 1294,
      passRightX: 1398,
      passTopY: 204,
      passBotY: 616,
      passSlotCenterX: 1346,
      passSlotYs: [256, 336, 416, 496] as readonly number[],
      coolerX: 1344,
      coolerY: 668,
      dessertX: 1328,
      dessertY: 796,
      tapasX: 1444,
      tapasY: 796,
      panelX: 1540,
      panelY: 720,
      vinylX: 390,
      vinylY: 768,
      packagingX: 620,
      packagingY: 768,
      phoneX: 850,
      phoneY: 768,
      stylistX: 210,
      stylistY: 812,
      planters: [
        { pid: 'tl', x: 96, y: 54 },
        { pid: 'bl', x: 96, y: 806 },
        { pid: 'tr', x: 1218, y: 66 },
        { pid: 'br', x: 1222, y: 806 },
      ],
    };
  }

  return {
    waitingX: 114,
    waitingSlotY: [184, 280, 376, 472, 568, 664] as readonly number[],
    doorX: 106,
    doorY: 774,
    podiumX: 114,
    podiumY: 112,
    alcoveX: 1274,
    alcoveY: 128,
    stoveX: 1352,
    stoveY: 162,
    chefX: 1280,
    chefY: 196,
    bellX: 1204,
    bellY: 212,
    passLeftX: 1154,
    passRightX: 1254,
    passTopY: 228,
    passBotY: 554,
    passSlotCenterX: 1204,
    passSlotYs: [290, 358, 426, 494] as readonly number[],
    coolerX: 1204,
    coolerY: 612,
    dessertX: 1188,
    dessertY: 742,
    tapasX: 1292,
    tapasY: 742,
    panelX: 1394,
    panelY: 682,
    vinylX: 438,
    vinylY: 674,
    packagingX: 605,
    packagingY: 674,
    phoneX: 775,
    phoneY: 674,
    stylistX: 302,
    stylistY: 756,
    planters: [
      { pid: 'tl', x: 232, y: 108 },
      { pid: 'bl', x: 232, y: 756 },
      { pid: 'tr', x: 1082, y: 120 },
      { pid: 'br', x: 1090, y: 756 },
    ],
  };
}

export const DioramaPerspectiveSceneSVG: React.FC<
  DioramaPerspectiveSceneSVGProps
> = ({
  theme,
  roomSize,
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
  selectedSlotIndex = null,
  selectedTrayId = null,
  selectedWaitingPartyId = null,
  selectedWaitingPartyColor = null,
  selectedPartySize = null,
  cleaningSlotIndex = null,
  cleaningProgress = 0,
  actionChain,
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
  onClickPodium,
  onClickPhone,
  onClickPackaging,
  onClickStylist,
  onClickBreakerPanel,
}) => {
  const { worldTheme } = theme;
  const coords = getDioramaStationCoords(roomSize);
  const bounds = getRoomBounds(roomSize);

  const showCooler = hasDrinkCooler ?? showAllStations;
  const showPodium = hasPodium ?? showAllStations;
  const showDessert = hasDessertStand ?? showAllStations;
  const showTapas = hasTapasStand ?? showAllStations;
  const showVinyl = hasVinylPlayer ?? showAllStations;
  const showPhone = hasPhoneOrders ?? showAllStations;
  const showPanel = hasElectricityPanel ?? showAllStations;
  const doorOpenFlag = hasMoreCustomers ?? (showDemoGuests || waitingQueue.length > 0);
  const isBaseGameInteractive = Boolean(startPartyPointerDown);

  const doorPt = projectFloor(coords.doorX, coords.doorY, roomSize);
  const podiumPt = projectFloor(coords.podiumX, coords.podiumY, roomSize);
  const alcovePt = projectFloor(coords.alcoveX, coords.alcoveY, roomSize);
  const stovePt = projectFloor(coords.stoveX, coords.stoveY, roomSize);
  const liveChefX = chef ? chef.x : coords.chefX;
  const liveChefY = chef ? chef.y : coords.chefY;
  const chefPt = projectFloor(liveChefX, liveChefY, roomSize);
  const bellPt = projectFloor(coords.bellX, coords.bellY, roomSize);
  const coolerPt = projectFloor(coords.coolerX, coords.coolerY, roomSize);
  const dessertPt = projectFloor(coords.dessertX, coords.dessertY, roomSize);
  const tapasPt = projectFloor(coords.tapasX, coords.tapasY, roomSize);
  const serverPt = projectFloor(server.x, server.y, roomSize);
  const vinylPt = projectFloor(coords.vinylX, coords.vinylY, roomSize);
  const packagingPt = projectFloor(coords.packagingX, coords.packagingY, roomSize);
  const phonePt = projectFloor(coords.phoneX, coords.phoneY, roomSize);
  const stylistPt = projectFloor(coords.stylistX, coords.stylistY, roomSize);
  const panelPt = projectFloor(coords.panelX, coords.panelY, roomSize);

  const serverWalkTargetPt =
    !isBaseGameInteractive && server.isMoving && server.targetX !== null && server.targetY !== null
      ? projectFloor(server.targetX, server.targetY, roomSize)
      : null;

  const heldTrays = server.heldTrays ?? [];
  const hasTakeoutTray = heldTrays.some((t) => t.targetType === 'PACKAGING');
  const isDraggingToGo =
    dragState?.type === 'TRAY' && dragState.ticket.targetType === 'PACKAGING';
  const isSelectedToGo =
    selectedTrayId !== null &&
    passSlots.some((t) => t && t.id === selectedTrayId && t.targetType === 'PACKAGING');
  const isValidPackagingTarget = hasTakeoutTray || isDraggingToGo || isSelectedToGo;
  const isHoveredPackagingTarget = isDraggingToGo && hoveredHit?.kind === 'PACKAGING';

  const isChefCooking = chef?.state === 'COOKING' && !electricityOutage;
  const chefCookProgress =
    isChefCooking && chef?.activeOrder
      ? Math.min(
          1,
          Math.max(
            0,
            1 -
              chef.activeOrder.remainingCookSec /
                Math.max(0.1, chef.activeOrder.totalCookSec)
          )
        )
      : 0;

  // Queued server task checkmarks (matches base game DiningTablesLayerSVG)
  const allQueuedTasks: ServerTask[] = [
    ...(server.activeTask ? [server.activeTask] : []),
    ...(server.taskQueue ?? []),
  ].filter((t) => t.type !== 'MOVE_TO' && t.type !== 'WALK_STATION');

  const getTaskTickCoord = (t: ServerTask): { x: number; y: number } => {
    if (
      t.type === 'ORDER' ||
      t.type === 'PHOTO' ||
      t.type === 'SERVE_TRAY' ||
      t.type === 'BUS' ||
      t.type === 'DRINK_TABLE' ||
      t.type === 'SERVE_DESSERT' ||
      t.type === 'SERVE_TAPAS'
    ) {
      const sl = slots[t.slotIndex];
      return sl
        ? { x: sl.x, y: sl.y - (sl.capacity === 6 ? 80 : sl.capacity === 4 ? 72 : 52) }
        : { x: server.x, y: server.y };
    }
    if (t.type === 'PICKUP_TRAY') {
      const actualIdx = passSlots.findIndex((s) => s && s.id === t.ticketId);
      const slotY = coords.passSlotYs[actualIdx >= 0 ? actualIdx : t.passSlotIndex] ?? 390;
      return { x: coords.passLeftX - 18, y: slotY + 12 };
    }
    if (t.type === 'USE_PODIUM') {
      return { x: coords.podiumX, y: coords.podiumY - 22 };
    }
    if (t.type === 'USE_VINYL') {
      return { x: coords.vinylX, y: coords.vinylY - 26 };
    }
    if (t.type === 'FIX_ELECTRICITY') {
      return { x: coords.panelX - 18, y: coords.panelY - 34 };
    }
    if (t.type === 'ANSWER_PHONE') {
      return { x: coords.phoneX, y: coords.phoneY - 32 };
    }
    if (t.type === 'SERVE_PACKAGING') {
      return { x: coords.packagingX, y: coords.packagingY - 32 };
    }
    if (t.type === 'MOVE_TO') {
      return { x: t.x, y: t.y };
    }
    if (t.type === 'WALK_STATION') {
      return { x: server.x, y: server.y };
    }
    const qIdx = waitingQueue.findIndex((p) => p.id === t.partyId);
    return {
      x: coords.waitingX + 46,
      y: waitingSlotY[qIdx >= 0 ? qIdx : 0] ?? coords.waitingSlotY[0],
    };
  };

  // Project base FloatingTipPopups & SmokePuffs onto 2.5D stage coordinates
  const projectedBasePopups: FloatingTipPopup[] = baseFloatingPopups.map((pop) => {
    const pp = projectFloor(pop.x, pop.y, roomSize);
    return { ...pop, x: pp.x, y: pp.y };
  });
  const projectedBasePuffs: SmokePuffParticle[] = baseSmokePuffs.map((puff) => {
    const pp = projectFloor(puff.x, puff.y, roomSize);
    return { ...puff, x: pp.x, y: pp.y, scale: puff.scale * pp.scale };
  });

  type DepthItem = { sortY: number; key: string; node: React.ReactNode };
  const depthItems: DepthItem[] = [];

  // Corner Planters projected on floor with 2.5D shadow rim (hidden in blackoutBg mode)
  if (!blackoutBg) {
    coords.planters.forEach((pt) => {
      const p = projectFloor(pt.x, pt.y, roomSize);
      depthItems.push({
        key: `planter-${pt.pid}`,
        sortY: p.y + 34 * p.scale,
        node: (
          <g
            key={`planter-${pt.pid}`}
            transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${p.scale.toFixed(3)})`}
          >
            <ellipse cx="3" cy="24" rx="28" ry="10" fill="url(#softFloorEllipseShadow)" />
            <WorldPlanterArtSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              isDecorUpgraded={isDecorUpgraded}
              highlightUpgrade={didDecorUpgrade}
            />
          </g>
        ),
      });
    });
  }

  // Dining Tables + Extruded Chairs + Extruded Seated Customers
  slots.forEach((slot, idx) => {
    const party = slot.party;
    const isSix = slot.capacity === 6;
    const isLarge = slot.capacity >= 4;
    const tw = isSix ? 152 : isLarge ? 148 : 130;
    const th = isSix ? 136 : isLarge ? 116 : 76;
    const frontDepth = 20;
    const seats = getSeatOffsetsForCapacity(slot.capacity);
    const isEmpty = slot.state === 'EMPTY';
    const isDirty = slot.state === 'DIRTY';
    const isSelectedTable = !showingPrevLayout && selectedSlotIndex === slot.slotIndex;
    const isCelebratingPayment = party?.phase === 'CELEBRATING_PAYMENT';
    const isCookingOrReady =
      party?.phase === 'READY_TO_ORDER' &&
      (party.orderStatus === 'COOKING' || party.orderStatus === 'READY_ON_PASS');

    const isBeingCleanedFromServer =
      !showingPrevLayout &&
      isDirty &&
      server.activeTask?.type === 'BUS' &&
      server.activeTask.slotIndex === slot.slotIndex &&
      (server.taskWaitSec ?? 0) > 0;
    const isCleaningThisTable =
      isBeingCleanedFromServer || (isDirty && cleaningSlotIndex === slot.slotIndex);
    const effectiveCleanProgress = isBeingCleanedFromServer
      ? Math.max(0, Math.min(1, 1 - (server.taskWaitSec ?? 0) / BUS_CLEAN_SECONDS))
      : isCleaningThisTable
      ? cleaningProgress
      : 0;

    const diffEntry =
      isStartingPeriod && !showingPrevLayout && floorDiff
        ? floorDiff.entries[slot.slotIndex]
        : undefined;
    const isDiffChanged = Boolean(diffEntry && diffEntry.status !== 'SAME');

    const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
    const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);
    const isHovered = hoveredHit?.kind === 'TABLE' && hoveredHit.slot.slotIndex === idx;

    const isValidPartyDrop =
      !isStartingPeriod &&
      dragState?.type === 'PARTY' &&
      dragState.party.size <= slot.capacity &&
      isEmpty &&
      !isSettingUpDecor &&
      !isFinishingDecor;

    const isValidStylistDrop =
      !isStartingPeriod &&
      (dragState?.type === 'STYLIST' || isStylistArmed) &&
      isEmpty &&
      !slot.isDecorated &&
      !isSettingUpDecor &&
      !isFinishingDecor;

    const isPreviewingDragHere =
      isHovered &&
      dragState?.type === 'PARTY' &&
      dragState.hoveredTableIdx === idx &&
      dragState.previewSlots !== null &&
      isEmpty &&
      !isSettingUpDecor;

    const previewSlotsForMatch = isPreviewingDragHere ? dragState.previewSlots : null;
    const previewArchSpec =
      dragState?.type === 'PARTY' ? ARCHETYPE_RULES[dragState.party.archetype] : null;

    let previewMatchCount = 0;
    const seatPreviewMatches = seats.map((_, sIdx) => {
      if (!isValidPartyDrop || !previewSlotsForMatch) return false;
      const seatColor = slot.seatColors[sIdx];
      const cust = previewSlotsForMatch[sIdx];
      const matched = cust
        ? previewArchSpec?.prefersDifferentChairColor
          ? !seatColor || seatColor !== cust.colorId
          : Boolean(seatColor && seatColor === cust.colorId)
        : false;
      if (matched) previewMatchCount++;
      return matched;
    });

    const isInvalidHoverDrop =
      (dragState?.type === 'PARTY' &&
        isHovered &&
        (!isEmpty || isSettingUpDecor || slot.capacity < dragState.party.size)) ||
      (dragState?.type === 'STYLIST' &&
        isHovered &&
        (!isEmpty || slot.isDecorated || isSettingUpDecor));

    const isValidDrinkTarget =
      (dragState?.type === 'DRINK' || isDrinkArmed) &&
      slot.state === 'OCCUPIED' &&
      party !== null &&
      party.phase !== 'CELEBRATING_PAYMENT';

    const isValidDessertTarget =
      (dragState?.type === 'DESSERT' || isDessertArmed || Boolean(server.carryingDessert)) &&
      slot.state === 'OCCUPIED' &&
      party?.phase === 'WAITING_DESSERT';

    const needsPreMealTapas = Boolean(
      party &&
        party.wantsTapas &&
        !party.tapasServed &&
        (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
        party.orderStatus !== 'SERVED'
    );
    const isValidTapasTarget =
      (dragState?.type === 'TAPAS' || isTapasArmed || Boolean(server.carryingTapas)) &&
      slot.state === 'OCCUPIED' &&
      needsPreMealTapas;

    const hasHeldTrayForThisTable = heldTrays.some(
      (t) => t.targetType !== 'PACKAGING' && t.slotIndex === slot.slotIndex
    );
    const isValidTrayDrop =
      hasHeldTrayForThisTable ||
      (dragState?.type === 'TRAY' &&
        dragState.ticket.targetType !== 'PACKAGING' &&
        dragState.ticket.slotIndex === slot.slotIndex) ||
      (selectedTrayId !== null &&
        passSlots.some(
          (t) =>
            t &&
            t.id === selectedTrayId &&
            t.targetType !== 'PACKAGING' &&
            t.slotIndex === slot.slotIndex
        ));

    // Legacy click-to-seat highlight (Inspect / non-drag fallback)
    const isLegacySeatTarget =
      !isBaseGameInteractive &&
      playtestMode &&
      isEmpty &&
      selectedPartySize !== null &&
      slot.capacity >= selectedPartySize;

    // Bistro Stylist 12s teleport orbit around table
    const decorElapsed = isSettingUpDecor
      ? Math.max(0, STYLIST_SETUP_SEC - (slot.decorSetupTimerSec ?? 0))
      : 0;
    const stylistHopIdx = isSettingUpDecor ? Math.floor(decorElapsed / 1.5) % 4 : 0;
    const stylistHopPos: {
      x: number;
      y: number;
      facing: 'down' | 'up' | 'left' | 'right';
      behindTable: boolean;
    } =
      stylistHopIdx === 0
        ? { x: -tw / 2 - 20, y: 2, facing: 'right', behindTable: false }
        : stylistHopIdx === 1
        ? { x: 0, y: -th / 2 - 14, facing: 'down', behindTable: true }
        : stylistHopIdx === 2
        ? { x: tw / 2 + 20, y: 2, facing: 'left', behindTable: false }
        : { x: 0, y: th / 2 + frontDepth + 12, facing: 'up', behindTable: false };

    const isAngry = party !== null && party.hearts <= 1;
    const seatedList: Array<SeatedCustomer | null> = party
      ? party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity)
      : [];

    const animatedPreviewEntries: Array<{
      cust: SeatedCustomer;
      seatX: number;
      seatY: number;
      facing: 'left' | 'right';
    }> = [];
    let leadSnapSeatIdx = -1;
    if (isPreviewingDragHere && dragState?.previewSlots) {
      const leadId = dragState.party.customers[0]?.id;
      dragState.previewSlots.forEach((cust, sIdx) => {
        const seat = seats[sIdx];
        if (cust && seat) {
          if (cust.id === leadId) leadSnapSeatIdx = sIdx;
          animatedPreviewEntries.push({
            cust,
            seatX: seat.x + (seat.side === 'left' ? 2 : -2),
            seatY: seat.y - 8,
            facing: seat.facing,
          });
        }
      });
    }

    const eatProgress =
      party?.phase === 'EATING' || party?.phase === 'EATING_DESSERT'
        ? Math.min(
            1,
            Math.max(
              0,
              1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75)
            )
          )
        : 0;

    const tapasEatProgress =
      party?.tapasEatTimerSec && party.tapasEatTimerSec > 0
        ? Math.min(
            1,
            Math.max(
              0,
              1 - party.tapasEatTimerSec / Math.max(0.1, party.tapasEatTotalSec ?? 2.2)
            )
          )
        : 0;

    const showAura =
      isValidPartyDrop ||
      isValidStylistDrop ||
      isInvalidHoverDrop ||
      isValidDrinkTarget ||
      isValidDessertTarget ||
      isValidTapasTarget ||
      isValidTrayDrop ||
      isSelectedTable ||
      isLegacySeatTarget;

    const p = projectFloor(slot.x, slot.y, roomSize);
    depthItems.push({
      key: `table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`,
      sortY: p.y + (isSix ? 64 : isLarge ? 56 : 36) * p.scale,
      node: (
        <g
          key={`table-${showingPrevLayout ? 'prev' : 'curr'}-${slot.slotIndex}`}
          transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${p.scale.toFixed(3)})`}
          opacity={isOldStartingPhase && !showingPrevLayout ? 0.48 : 1}
          className={
            !isStartingPeriod && (onSelectTable || onSelectWalkTarget)
              ? 'cursor-pointer'
              : undefined
          }
          onClick={(e) => {
            if (!onSelectTable && !onSelectWalkTarget) return;
            e.stopPropagation();
            if (isStartingPeriod) return;
            if (onSelectTable) {
              onSelectTable(slot);
            } else if (onSelectWalkTarget) {
              const aisleX = slot.x > bounds.centerX ? slot.x - 135 : slot.x + 135;
              onSelectWalkTarget(aisleX, slot.y + 18);
            }
          }}
        >
          {/* Starting Period Diff / x4 Furniture Upgrade Highlight Aura */}
          {!isOldStartingPhase && ((isDiffChanged && diffEntry) || didFurnitureUpgrade) && (
            <rect
              x={-tw / 2 - 62}
              y={-th / 2 - 26}
              width={tw + 124}
              height={th + 54}
              rx="34"
              fill={
                diffEntry && diffEntry.status !== 'SAME'
                  ? diffEntry.status === 'ADDED'
                    ? '#34D399'
                    : diffEntry.status === 'UPGRADED'
                    ? '#F7BA55'
                    : '#38BDF8'
                  : '#F7BA55'
              }
              fillOpacity="0.28"
              stroke={
                diffEntry && diffEntry.status !== 'SAME'
                  ? diffEntry.status === 'ADDED'
                    ? '#34D399'
                    : diffEntry.status === 'UPGRADED'
                    ? '#FDE68A'
                    : '#7DD3FC'
                  : '#FDE68A'
              }
              strokeWidth="4.5"
              pointerEvents="none"
            />
          )}

          {/* Drop / Click Highlight Aura */}
          {showAura && (
            <rect
              x={-tw / 2 - 58}
              y={-th / 2 - 22}
              width={tw + 116}
              height={th + frontDepth + 28}
              rx="32"
              fill={
                isInvalidHoverDrop
                  ? '#F43F5E'
                  : isValidDessertTarget
                  ? '#F472B6'
                  : isValidTapasTarget
                  ? '#FB923C'
                  : isValidStylistDrop
                  ? '#FBBF24'
                  : isValidDrinkTarget
                  ? '#38BDF8'
                  : previewMatchCount > 0 || isValidTrayDrop || isSelectedTable
                  ? '#F7BA55'
                  : '#34D399'
              }
              fillOpacity={isHovered || isSelectedTable ? 0.32 : 0.16}
              stroke={
                isInvalidHoverDrop
                  ? '#F43F5E'
                  : isValidDessertTarget
                  ? '#F9A8D4'
                  : isValidTapasTarget
                  ? '#FDBA74'
                  : isValidStylistDrop
                  ? '#FDE68A'
                  : isValidDrinkTarget
                  ? '#7AD0E3'
                  : previewMatchCount > 0 || isValidTrayDrop || isSelectedTable
                  ? '#FDE68A'
                  : '#34D399'
              }
              strokeWidth={isHovered || previewMatchCount > 0 ? 4 : 2.8}
              strokeDasharray={isHovered || isSelectedTable ? 'none' : '9 6'}
              pointerEvents="none"
            />
          )}

          {seats.map((seat, sIdx) => {
            const customer = seatedList[sIdx];
            const seatColor = slot.seatColors[sIdx] ?? null;
            const matchPopup = party?.seatMatchPopups?.[sIdx] ?? null;
            const isSeatMatchHappy = Boolean(matchPopup && matchPopup.timerSec > 0);
            const isHappy =
              isSeatMatchHappy ||
              isCelebratingPayment ||
              Boolean(party && (party.happyTimerSec ?? 0) > 0);
            const previewMatch =
              (isHovered && seatPreviewMatches[sIdx]) ||
              (isLegacySeatTarget &&
                selectedWaitingPartyColor !== null &&
                seatColor === selectedWaitingPartyColor);
            const isLeadSnap =
              (isPreviewingDragHere && leadSnapSeatIdx === sIdx) ||
              (isLegacySeatTarget && !previewMatch);

            return (
              <g key={`seat-${sIdx}`}>
                {!blackoutBg && (
                  <ellipse
                    cx={seat.x + (seat.side === 'left' ? -2 : 2)}
                    cy={seat.y + 16}
                    rx="24"
                    ry="9"
                    fill="url(#softFloorEllipseShadow)"
                  />
                )}
                <BoothChairSVG
                  x={seat.x}
                  y={seat.y}
                  side={seat.side}
                  seatColor={seatColor}
                  seatStreak={slot.seatStreaks?.[sIdx] ?? 0}
                  previewMatch={previewMatch}
                  isLeadSnap={isLeadSnap}
                  worldTheme={worldTheme}
                  isFurnitureUpgraded={isFurnitureUpgraded}
                />
                {customer && party && (
                  <ExtrudedCharacterWrapperSVG
                    projectedX={p.x + seat.x * p.scale}
                    shadowRadiusX={18}
                    shadowY={seat.y + 12}
                    blackoutBg={blackoutBg}
                  >
                    <VoxelCustomerSVG
                      x={seat.x + (seat.side === 'left' ? 2 : -2)}
                      y={seat.y - 8}
                      variant={customer.avatarVariant}
                      archetype={party.archetype}
                      genderHint={customer.genderHint}
                      facing={seat.facing}
                      served={
                        party.orderStatus === 'SERVED' ||
                        party.phase === 'EATING' ||
                        party.phase === 'EATING_DESSERT' ||
                        Boolean(party.tapasEatTimerSec && party.tapasEatTimerSec > 0)
                      }
                      isCurrentTarget={isSelectedTable || hasHeldTrayForThisTable}
                      seatIndex={sIdx + idx * 6}
                      scaleMult={isSix ? 1.14 : 1.22}
                      isAngry={isAngry}
                      isAnnoyed={Boolean(party.annoyedTimerSec && party.annoyedTimerSec > 0)}
                      isHappy={isHappy}
                      colorId={customer.colorId}
                      phase={party.phase}
                    />
                  </ExtrudedCharacterWrapperSVG>
                )}
              </g>
            );
          })}

          {/* Animated Cursor-Snap Preview Ghosts while Dragging a Party */}
          {animatedPreviewEntries.map(({ cust, seatX, seatY, facing }) => (
            <g
              key={cust.id}
              style={{
                transform: `translate(${seatX}px, ${seatY}px)`,
                transition: 'transform 135ms cubic-bezier(0.16, 1, 0.3, 1)',
                opacity: 0.95,
              }}
              pointerEvents="none"
            >
              <VoxelCustomerSVG
                x={0}
                y={0}
                variant={cust.avatarVariant}
                archetype={dragState?.type === 'PARTY' ? dragState.party.archetype : 'REGULAR'}
                genderHint={cust.genderHint}
                facing={facing}
                served={false}
                isCurrentTarget={false}
                seatIndex={0}
                scaleMult={isSix ? 1.14 : 1.22}
                isAngry={false}
                colorId={cust.colorId}
              />
            </g>
          ))}

          {/* Bistro Stylist Standing Behind Table During 12s Orbit */}
          {isSettingUpDecor && stylistHopPos.behindTable && (
            <BistroStylistSVG
              x={stylistHopPos.x}
              y={stylistHopPos.y}
              scale={1.12}
              facing={stylistHopPos.facing}
              isWorking
            />
          )}

          <ExtrudedDioramaTableSVG
            worldTheme={worldTheme}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            projectedX={p.x}
            isFurnitureUpgraded={isFurnitureUpgraded}
            blackoutBg={blackoutBg}
          />

          {isDirty && (
            <rect
              x={-tw / 2 + 2}
              y={-th / 2 + 2}
              width={tw - 4}
              height={th - 4}
              rx={16}
              fill="#F43F5E"
              fillOpacity="0.22"
              pointerEvents="none"
            />
          )}

          {isEmpty && !slot.isDecorated && (
            <g opacity="0.95">
              <rect
                x="-11"
                y={-th / 2 + 14}
                width="22"
                height={th - 28}
                rx="4"
                fill={worldTheme.runnerColor}
                opacity="0.72"
              />
              <circle cx="0" cy="2" r="7.5" fill={worldTheme.potDark} />
              <circle cx="0" cy="0" r="7.5" fill={worldTheme.potRim} />
              <circle cx="-3" cy="-3" r="3.4" fill={worldTheme.berryA} />
              <circle cx="3" cy="0.5" r="2.8" fill={worldTheme.berryB} />
              <circle cx="-1" cy="2.5" r="2.2" fill="#FFFDF7" />
            </g>
          )}

          <TableCandleDecorSVG
            x={0}
            y={0}
            tw={tw}
            th={th}
            frontDepth={frontDepth}
            isDirty={isDirty}
            isDecorated={Boolean(slot.isDecorated)}
            setupTimerSec={slot.decorSetupTimerSec ?? 0}
            worldNumber={worldTheme.worldNumber}
            isFurnitureUpgraded={isFurnitureUpgraded}
          />

          {/* Bistro Stylist Orbiting Front/Sides or Celebrating */}
          {isSettingUpDecor && !stylistHopPos.behindTable && (
            <BistroStylistSVG
              x={stylistHopPos.x}
              y={stylistHopPos.y}
              scale={1.12}
              facing={stylistHopPos.facing}
              isWorking
            />
          )}
          {isFinishingDecor && (
            <BistroStylistSVG
              x={0}
              y={th / 2 + frontDepth + 14}
              scale={1.18}
              facing="down"
              isCelebrating
            />
          )}

          {/* Dirty Table Clutter & Scrubbing Progress */}
          {isDirty && (
            <DirtyTableClutterSVG
              isLarge={isLarge}
              isCleaning={isCleaningThisTable}
              cleanProgress={effectiveCleanProgress}
            />
          )}

          {/* Served Dishes while Eating */}
          {party?.phase === 'EATING' &&
            seatedList.map((cust, sIdx) => {
              const seat = seats[sIdx];
              if (!cust || !seat) return null;
              return (
                <ServedDishSVG
                  key={cust.id}
                  x={seat.dishX}
                  y={seat.dishY}
                  dishSeed={cust.avatarVariant + sIdx}
                  eatProgress={eatProgress}
                />
              );
            })}

          {/* Served Dessert Plates while Eating Dessert */}
          {party?.phase === 'EATING_DESSERT' &&
            seatedList.map((cust, sIdx) => {
              const seat = seats[sIdx];
              if (!cust || !seat) return null;
              return (
                <DessertPlateSVG
                  key={`des-${cust.id}`}
                  x={seat.dishX}
                  y={seat.dishY}
                  scale={1.08}
                  eatProgress={eatProgress}
                />
              );
            })}

          {/* Pre-Meal Savory Tapas Appetizer Plates */}
          {party?.tapasEatTimerSec &&
            party.tapasEatTimerSec > 0 &&
            seatedList.map((cust, sIdx) => {
              const seat = seats[sIdx];
              if (!cust || !seat) return null;
              return (
                <TapasPlateSVG
                  key={`tapas-${cust.id}`}
                  x={seat.dishX}
                  y={seat.dishY}
                  scale={1.06}
                  eatProgress={tapasEatProgress}
                />
              );
            })}

          {/* Reading Menu Bubble */}
          {party?.phase === 'READING_MENU' && (
            <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -10)`} pointerEvents="none">
              <rect x="-20" y="-12" width="40" height="24" rx="10" fill="#B49B7A" />
              <rect x="-20" y="-14" width="40" height="24" rx="10" fill="#FFFDF7" />
              <rect x="-11" y="-8" width="10" height="12" rx="2" fill="#92400E" />
              <rect x="1" y="-8" width="10" height="12" rx="2" fill="#B45309" />
              <line x1="0" y1="-8" x2="0" y2="4" stroke="#FEF3C7" strokeWidth="1.5" />
            </g>
          )}

          {/* Ready to Order Bubble */}
          {party?.phase === 'READY_TO_ORDER' &&
            party.orderStatus === 'WAITING_ORDER' && (
              <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`}>
                <g className="animate-float-bubble">
                  <rect
                    x="-26"
                    y="-14"
                    width="52"
                    height="32"
                    rx="14"
                    fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
                  />
                  <path
                    d="M -6 16 L 0 23 L 6 16 Z"
                    fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
                  />
                  <rect
                    x="-26"
                    y="-17"
                    width="52"
                    height="32"
                    rx="14"
                    fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
                  />
                  <path
                    d="M -6 14 L 0 21 L 6 14 Z"
                    fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
                  />
                  <path
                    d="M -9 2 A 9 7.5 0 0 1 9 2 Z"
                    fill={isSelectedTable ? '#2A1824' : '#2E856E'}
                  />
                  <circle cx="0" cy="-7" r="2.2" fill={isSelectedTable ? '#2A1824' : '#2E856E'} />
                  <rect
                    x="-11"
                    y="3"
                    width="22"
                    height="2.6"
                    rx="1.3"
                    fill={isSelectedTable ? '#2A1824' : '#2E856E'}
                  />
                </g>
              </g>
            )}

          {/* Cooking Status Indicator (Pot + Table Number) */}
          {isCookingOrReady && party.orderStatus === 'COOKING' && (
            <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -4)`} pointerEvents="none">
              <rect x="-29" y="-12" width="58" height="30" rx="15" fill="#26141F" />
              <rect x="-29" y="-15" width="58" height="29" rx="15" fill="#4B303D" />
              <g transform="translate(-11, 2)">
                <rect x="-7" y="-5" width="14" height="9" rx="3" fill="#F7BA55" />
                <rect x="-9" y="-4" width="18" height="2" rx="1" fill="#FDE68A" />
                <path
                  d="M -3 -8 Q -4 -11 -2 -13"
                  fill="none"
                  stroke="#FFFDF7"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 3 -8 Q 4 -11 2 -13"
                  fill="none"
                  stroke="#FFFDF7"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="13" cy="0" r="10.5" fill="#F7BA55" />
              <circle cx="13" cy="-0.5" r="9.5" fill="#2A1824" />
              <text
                x="13"
                y="4"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="12.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {slot.tableNumber}
              </text>
            </g>
          )}

          {/* Ready on Pass Indicator (Green Cloche + Table Number) */}
          {isCookingOrReady && party.orderStatus === 'READY_ON_PASS' && (
            <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`} pointerEvents="none">
              <g className="animate-float-bubble">
                <rect x="-31" y="-13" width="62" height="32" rx="16" fill="#166534" />
                <rect x="-31" y="-16" width="62" height="32" rx="16" fill="#34D399" />
                <g transform="translate(-12, 2)">
                  <path d="M -9 3 A 9 7.5 0 0 1 9 3 Z" fill="#064E3B" />
                  <circle cx="0" cy="-6" r="2" fill="#064E3B" />
                  <rect x="-11" y="4" width="22" height="2.4" rx="1.2" fill="#064E3B" />
                </g>
                <circle cx="14" cy="0" r="11" fill="#FFFDF7" />
                <text
                  x="14"
                  y="4.2"
                  textAnchor="middle"
                  fill="#064E3B"
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {slot.tableNumber}
                </text>
              </g>
            </g>
          )}

          {/* Dessert Craving Bubble */}
          {party?.phase === 'WAITING_DESSERT' && (
            <g transform="translate(0, -6)">
              <g className="animate-float-bubble">
                <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#BE185D" />
                <path d="M -6 16 L 0 23 L 6 16 Z" fill="#BE185D" />
                <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FDF2F8" />
                <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FDF2F8" />
                <path d="M -9 4 L -7 -4 L 7 -4 L 9 4 Z" fill="#F59E0B" />
                <ellipse cx="0" cy="-4" rx="7" ry="2.6" fill="#FDE68A" />
                <circle cx="0" cy="-6.5" r="2.8" fill="#E11D48" />
              </g>
            </g>
          )}

          {/* Pre-Meal Tapas Craving Bubble */}
          {needsPreMealTapas && (
            <g transform={`translate(${party?.phase === 'READY_TO_ORDER' ? 29 : 0}, -6)`}>
              <g className="animate-float-bubble">
                <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#9A3412" />
                <path d="M -6 16 L 0 23 L 6 16 Z" fill="#9A3412" />
                <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFF7ED" />
                <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFF7ED" />
                <TapasPlateSVG x={0} y={-2} scale={0.95} />
              </g>
            </g>
          )}

          {/* Tourist Photo Request Camera Bubble */}
          {party?.photoPending && (
            <g transform="translate(0, -38)">
              <g className="animate-float-bubble">
                <rect x="-18" y="-12" width="36" height="28" rx="14" fill="#0F766E" />
                <rect x="-18" y="-15" width="36" height="28" rx="14" fill="#14B8A6" />
                <rect x="-10" y="-6" width="20" height="13" rx="3.5" fill="#FFFDF7" />
                <rect x="-5" y="-9" width="8" height="3.5" rx="1.5" fill="#FFFDF7" />
                <circle cx="0" cy="0.5" r="4" fill="#0F766E" />
                <circle cx="6.5" cy="-3" r="1.3" fill="#FACC15" />
              </g>
            </g>
          )}

          {/* Food Critic Rosette Seal */}
          {party?.isCritic && !isCelebratingPayment && (
            <CriticRosetteSVG x={0} y={-44} scale={1.04} />
          )}

          {/* Held Tray Delivery Arrow Indicator */}
          {hasHeldTrayForThisTable && (
            <g transform={`translate(0, ${-th / 2 - 22})`} pointerEvents="none">
              <g className="animate-float-bubble">
                <ellipse cx="0" cy="4" rx="16" ry="7" fill="#B45309" />
                <ellipse cx="0" cy="1" rx="16" ry="7" fill="#FDE68A" />
                <path d="M -8 1 L 0 9 L 8 1 Z" fill="#F59E0B" />
              </g>
            </g>
          )}

          {/* Angry Particles */}
          {isAngry && !isCelebratingPayment && (
            <AngryParticlesGroup x={0} y={-th / 2 - 8} />
          )}

          {/* Patience Hearts Bar */}
          {party && !isCelebratingPayment && (
            <PatienceHeartsBarSVG
              x={0}
              y={th / 2 + frontDepth + 16}
              hearts={party.hearts}
              calmFreezeSec={party.calmFreezeSec ?? 0}
            />
          )}
        </g>
      ),
    });
  });

  // Server Worker (2.5D extruded & depth-sorted with tables)
  depthItems.push({
    key: 'server-worker',
    sortY: serverPt.y + 24 * serverPt.scale,
    node: (
      <g
        key="server-worker"
        transform={`translate(${serverPt.x.toFixed(1)}, ${serverPt.y.toFixed(1)}) scale(${serverPt.scale.toFixed(3)})`}
        pointerEvents="none"
      >
        <ExtrudedCharacterWrapperSVG
          projectedX={serverPt.x}
          shadowRadiusX={28}
          shadowY={32}
          blackoutBg={blackoutBg}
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
    ),
  });

  // Front Floor Stations with 2.5D Extruded Plinths (Vinyl, Packaging, Phone)
  if (showVinyl) {
    depthItems.push({
      key: 'vinyl-station',
      sortY: vinylPt.y + 26 * vinylPt.scale,
      node: (
        <g
          key="vinyl-station"
          transform={`translate(${vinylPt.x.toFixed(1)}, ${vinylPt.y.toFixed(1)}) scale(${vinylPt.scale.toFixed(3)})`}
          className={
            !isStartingPeriod && (onClickVinyl || onSelectWalkTarget)
              ? 'cursor-pointer'
              : undefined
          }
          onClick={(e) => {
            e.stopPropagation();
            if (isStartingPeriod) return;
            if (onClickVinyl) {
              onClickVinyl();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(coords.vinylX, coords.vinylY - 56);
            }
          }}
        >
          <ExtrudedStationPlinthSVG
            width={68}
            height={52}
            rx={14}
            projectedX={vinylPt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={blackoutBg}
          >
            <AcousticVinylStationSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              usesRemaining={vinylUsesRemaining}
              maxUses={VINYL_MAX_USES}
              activeSec={vinylActiveSec}
              cooldownSec={vinylCooldownSec}
              cooldownTotalSec={VINYL_COOLDOWN_SEC}
              highlightUnlock={didVinylUnlock}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      ),
    });
  }

  if (showPhone) {
    depthItems.push({
      key: 'packaging-station',
      sortY: packagingPt.y + 26 * packagingPt.scale,
      node: (
        <g
          key="packaging-station"
          transform={`translate(${packagingPt.x.toFixed(1)}, ${packagingPt.y.toFixed(1)}) scale(${packagingPt.scale.toFixed(3)})`}
          className={
            !isStartingPeriod && (onClickPackaging || onSelectWalkTarget)
              ? 'cursor-pointer'
              : undefined
          }
          onClick={(e) => {
            e.stopPropagation();
            if (isStartingPeriod) return;
            if (onClickPackaging) {
              onClickPackaging();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(coords.packagingX, coords.packagingY - 56);
            }
          }}
        >
          <ExtrudedStationPlinthSVG
            width={78}
            height={52}
            rx={14}
            projectedX={packagingPt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={blackoutBg}
          >
            <PackagingTableSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              packagingSlot={packagingSlot}
              isValidTarget={isValidPackagingTarget}
              isHoveredTarget={isHoveredPackagingTarget}
              highlightUnlock={didPhoneUnlock}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      ),
    });

    depthItems.push({
      key: 'phone-station',
      sortY: phonePt.y + 26 * phonePt.scale,
      node: (
        <g
          key="phone-station"
          transform={`translate(${phonePt.x.toFixed(1)}, ${phonePt.y.toFixed(1)}) scale(${phonePt.scale.toFixed(3)})`}
          className={
            !isStartingPeriod && (onClickPhone || onSelectWalkTarget)
              ? 'cursor-pointer'
              : undefined
          }
          onClick={(e) => {
            e.stopPropagation();
            if (isStartingPeriod) return;
            if (onClickPhone) {
              onClickPhone();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(coords.phoneX, coords.phoneY - 56);
            }
          }}
        >
          <ExtrudedStationPlinthSVG
            width={68}
            height={52}
            rx={14}
            projectedX={phonePt.x}
            sideColor={worldTheme.tableSide}
            offsetY={8}
            blackoutBg={blackoutBg}
          >
            <PhoneStationSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              stage={activePhoneCall?.stage ?? null}
              highlightUnlock={didPhoneUnlock}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      ),
    });
  }

  depthItems.sort((a, b) => a.sortY - b.sortY);

  const phoneHeartsPt = projectFloor(coords.phoneX, coords.phoneY + 36, roomSize);
  const chainBadgePt = projectFloor(260, 108, roomSize);
  const dragGhostPt = dragState ? projectFloor(dragState.svgX, dragState.svgY, roomSize) : null;

  return (
    <g>
      {/* 1. PROJECTED UNIFIED FLOOR, PER-WORLD TILEWORK & CUSTOM CARPETS */}
      <DioramaProjectedFloorAndCarpetsSVG
        theme={theme}
        roomSize={roomSize}
        waitingSlotY={waitingSlotY}
        isFloorUpgraded={isFloorUpgraded}
        isCarpetUpgraded={isCarpetUpgraded}
        tallWall={tallWall}
        blackoutBg={blackoutBg}
      />

      {/* Optional upgrade flash rings for floor & carpet during starting period */}
      {didFloorUpgrade && !blackoutBg && (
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
      {didCarpetUpgrade && !blackoutBg && (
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

      {/* Inspect-mode Server Tap-to-Walk Floor Indicator Ring */}
      {serverWalkTargetPt && (
        <g
          transform={`translate(${serverWalkTargetPt.x.toFixed(1)}, ${serverWalkTargetPt.y.toFixed(1)}) scale(${serverWalkTargetPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <ellipse
            cx="0"
            cy="8"
            rx="24"
            ry="11"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <circle cx="0" cy="8" r="5" fill="#38BDF8" fillOpacity="0.65" />
        </g>
      )}

      {/* Base-Game Expanding Ground Ring When Clicking Walkable Floor */}
      {floorTapRing &&
        floorTapRing.elapsedSec < floorTapRing.durationSec &&
        (() => {
          const prog = Math.min(
            1,
            Math.max(0, floorTapRing.elapsedSec / Math.max(0.05, floorTapRing.durationSec))
          );
          const ease = 1 - Math.pow(1 - prog, 2);
          const outerRx = 12 + ease * 26;
          const outerRy = 7 + ease * 14;
          const outerOpacity = Math.max(0, (1 - prog) * 0.72);
          const innerOpacity = Math.max(0, (1 - prog) * 0.45);
          const ringPt = projectFloor(floorTapRing.x, floorTapRing.y + 24, roomSize);
          return (
            <g
              transform={`translate(${ringPt.x.toFixed(1)}, ${ringPt.y.toFixed(1)}) scale(${ringPt.scale.toFixed(3)})`}
              pointerEvents="none"
            >
              <ellipse
                cx="0"
                cy="0"
                rx={10 + ease * 8}
                ry={5.5 + ease * 4}
                fill="#78C8BE"
                fillOpacity={innerOpacity}
              />
              <ellipse
                cx="0"
                cy="0"
                rx={outerRx}
                ry={outerRy}
                fill="none"
                stroke="#FFFDF7"
                strokeWidth={Math.max(1.2, 3 * (1 - prog))}
                strokeOpacity={outerOpacity}
              />
            </g>
          );
        })()}

      {/* 2. ENTRANCE DOOR & EXTRUDED HOST LECTERN */}
      {!blackoutBg && (
        <g
          transform={`translate(${doorPt.x.toFixed(1)}, ${doorPt.y.toFixed(1)}) scale(${doorPt.scale.toFixed(3)}) translate(-106, -774)`}
        >
          <BistroEntranceDoorSVG worldTheme={worldTheme} hasMoreCustomers={doorOpenFlag} />
        </g>
      )}

      {showPodium && (
        <g
          transform={`translate(${podiumPt.x.toFixed(1)}, ${podiumPt.y.toFixed(1)}) scale(${podiumPt.scale.toFixed(3)})`}
          className={
            !isStartingPeriod && (onClickPodium || onSelectWalkTarget)
              ? 'cursor-pointer'
              : undefined
          }
          onClick={(e) => {
            e.stopPropagation();
            if (isStartingPeriod) return;
            if (onClickPodium) {
              onClickPodium();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(coords.podiumX + 95, coords.podiumY + 12);
            }
          }}
        >
          <ExtrudedStationPlinthSVG
            width={58}
            height={44}
            rx={12}
            projectedX={podiumPt.x}
            sideColor={worldTheme.chairLeg}
            offsetY={7}
            blackoutBg={blackoutBg}
          >
            <HostLecternSVG
              x={0}
              y={0}
              worldTheme={worldTheme}
              hasPodium={true}
              podiumReady={podiumReady}
              podiumCooldownProgress={podiumCooldownProgress}
              podiumActiveSec={podiumActiveSec}
              highlightUnlock={didPodiumUnlock}
            />
          </ExtrudedStationPlinthSVG>
        </g>
      )}

      {/* 3. KITCHEN ALCOVE, STOVE, EXTRUDED PASS COUNTER & STATIONS */}
      <g>
        <g
          transform={`translate(${alcovePt.x.toFixed(1)}, ${alcovePt.y.toFixed(1)}) scale(${alcovePt.scale.toFixed(3)})`}
        >
          {!blackoutBg && (
            <rect x="-106" y="-36" width="212" height="86" rx="16" fill="url(#tealCastShadowGrad)" />
          )}
          <rect x="-112" y="-44" width="224" height="86" rx="16" fill={worldTheme.alcoveOuter} />
          <rect x="-104" y="-36" width="208" height="66" rx="12" fill={worldTheme.alcoveInner} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={-100 + i * 33}
              y="-36"
              width="33"
              height="14"
              rx="4"
              fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
            />
          ))}
        </g>

        <g
          transform={`translate(${stovePt.x.toFixed(1)}, ${stovePt.y.toFixed(1)}) scale(${stovePt.scale.toFixed(3)})`}
        >
          {!blackoutBg && (
            <rect x="-32" y="-24" width="64" height="58" rx="12" fill="url(#tealCastShadowGrad)" />
          )}
          <rect x="-32" y="-24" width="62" height="54" rx="12" fill="#1E141C" />
          <rect x="-32" y="-30" width="62" height="46" rx="12" fill="#33202D" />
          <circle cx="0" cy="-8" r="20" fill="#1E141C" />
          <circle
            cx="0"
            cy="-8"
            r="14.5"
            fill="none"
            stroke={isChefCooking ? '#F97316' : '#4B3646'}
            strokeWidth={isChefCooking ? '3.5' : '2'}
          />
          <rect x="-25" y="-10.2" width="13" height="4.4" rx="2" fill="#9E512B" />
          <circle cx="0" cy="-6" r="13" fill="#1E293B" />
          <circle cx="0" cy="-8.5" r="13" fill="#475569" />
          <circle
            cx="0"
            cy="-8.5"
            r="9.6"
            fill={isChefCooking ? '#F59E0B' : '#334155'}
          />
          {isChefCooking && (
            <g>
              <circle
                cx="0"
                cy="-8.5"
                r="17"
                fill="none"
                stroke="#FDE047"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 17}
                strokeDashoffset={2 * Math.PI * 17 * (1 - chefCookProgress)}
                transform="rotate(-90 0 -8.5)"
              />
              <g className="animate-steam-rise">
                <path
                  d="M -5 -18 Q -8 -26 -3 -32"
                  fill="none"
                  stroke="#FFFDF7"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 4 -19 Q 7 -27 2 -33"
                  fill="none"
                  stroke="#FEF08A"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>
            </g>
          )}
        </g>

        {/* Extruded 2.5D Trapezoidal Pass Counter */}
        <g
          className={onSelectWalkTarget && !playtestMode && !isBaseGameInteractive ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (playtestMode || isBaseGameInteractive || !onSelectWalkTarget) return;
            e.stopPropagation();
            onSelectWalkTarget(
              coords.passLeftX - 42,
              (coords.passTopY + coords.passBotY) * 0.5
            );
          }}
        >
          {!blackoutBg && (
            <polygon
              points={projectQuadPoints(
                [
                  [coords.passLeftX + 10, coords.passTopY + 12],
                  [coords.passRightX + 14, coords.passTopY + 12],
                  [coords.passRightX + 14, coords.passBotY + 24],
                  [coords.passLeftX + 10, coords.passBotY + 24],
                ],
                roomSize
              )}
              fill="url(#tealCastShadowGrad)"
            />
          )}
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX - 6, coords.passTopY + 8],
                [coords.passRightX, coords.passTopY + 8],
                [coords.passRightX, coords.passBotY + 18],
                [coords.passLeftX - 6, coords.passBotY + 18],
              ],
              roomSize
            )}
            fill={worldTheme.passShadow}
          />
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX, coords.passTopY],
                [coords.passRightX, coords.passTopY],
                [coords.passRightX, coords.passBotY],
                [coords.passLeftX, coords.passBotY],
              ],
              roomSize
            )}
            fill={worldTheme.passOuter}
          />
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX + 6, coords.passTopY + 8],
                [coords.passRightX - 6, coords.passTopY + 8],
                [coords.passRightX - 6, coords.passBotY - 8],
                [coords.passLeftX + 6, coords.passBotY - 8],
              ],
              roomSize
            )}
            fill={worldTheme.passInner}
          />
          <polygon
            points={projectQuadPoints(
              [
                [coords.passLeftX + 14, coords.passTopY + 14],
                [coords.passRightX - 14, coords.passTopY + 14],
                [coords.passRightX - 14, coords.passTopY + 22],
                [coords.passLeftX + 14, coords.passTopY + 22],
              ],
              roomSize
            )}
            fill={worldTheme.passAccent}
          />
        </g>

        <g
          transform={`translate(${bellPt.x.toFixed(1)}, ${bellPt.y.toFixed(1)}) scale(${(bellPt.scale * 1.12).toFixed(3)})`}
        >
          {(chef?.bellGlowSec ?? 0) > 0 && (
            <circle cx="0" cy="-2" r="22" fill="#FDE047" fillOpacity="0.45" />
          )}
          <ellipse cx="0" cy="4" rx="14" ry="5.5" fill="#8D4B28" />
          <path d="M -11 2 C -11 -9 11 -9 11 2 Z" fill="#F7BA55" />
          <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
        </g>

        {/* Pass Slots + Interactive Draggable Ready Trays */}
        {coords.passSlotYs.map((slotY, sIdx) => {
          const sp = projectFloor(coords.passSlotCenterX, slotY, roomSize);
          const ticket = passSlots[sIdx] ?? null;
          const isTakeout = ticket?.targetType === 'PACKAGING' || ticket?.tableNumber === 0;
          const isBeingDragged =
            ticket !== null && dragState?.type === 'TRAY' && dragState.ticket.id === ticket.id;
          const isSelected = ticket !== null && selectedTrayId === ticket.id;

          return (
            <g
              key={`d-pass-${sIdx}`}
              transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}) scale(${(sp.scale * 0.92).toFixed(3)})`}
              className={
                !isStartingPeriod && (ticket || onClickPassSlot)
                  ? ticket && startTrayPointerDown
                    ? 'cursor-grab active:cursor-grabbing'
                    : 'cursor-pointer'
                  : undefined
              }
              onPointerDown={(e) => {
                if (ticket && startTrayPointerDown) {
                  startTrayPointerDown(e, ticket);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (isStartingPeriod) return;
                if (onClickPassSlot) {
                  onClickPassSlot(sIdx, ticket);
                }
              }}
            >
              <rect x="-46" y="-26" width="92" height="59" rx="12" fill={worldTheme.passShadow} />
              <rect x="-46" y="-30" width="92" height="57" rx="12" fill={worldTheme.passOuter} />
              <rect
                x="-38"
                y="-17"
                width="76"
                height="34"
                rx="8"
                fill={ticket && !isBeingDragged ? '#FEF3C7' : worldTheme.passShadow}
                fillOpacity={ticket && !isBeingDragged ? 0.3 : 0.45}
              />
              {isSelected && !isBeingDragged && (
                <rect
                  x="-49"
                  y="-33"
                  width="98"
                  height="63"
                  rx="14"
                  fill="none"
                  stroke="#FDE047"
                  strokeWidth="4"
                />
              )}
              {ticket && !isBeingDragged && (
                <g className="animate-drink-pulse">
                  <ellipse cx="0" cy="2" rx="34" ry="20" fill="#FDE047" fillOpacity="0.28" />
                  <ellipse cx="0" cy="4" rx="28" ry="15" fill="#94A3B8" />
                  <ellipse cx="0" cy="1" rx="27" ry="14" fill="#F8FAFC" />
                  <path d="M -18 1 C -18 -14 18 -14 18 1 Z" fill="#CBD5E1" />
                  <path d="M -15 -1 C -15 -11 15 -11 15 -1 Z" fill="#E2E8F0" />
                  <circle cx="0" cy="-12" r="3.4" fill="#F59E0B" />
                  <rect
                    x="-19"
                    y="-28"
                    width="38"
                    height="16"
                    rx="8"
                    fill={
                      isTakeout
                        ? '#0F766E'
                        : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E'
                    }
                  />
                  <text
                    x="0"
                    y="-16.5"
                    textAnchor="middle"
                    fill="#FFFDF7"
                    fontSize="10.5"
                    fontWeight="900"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {isTakeout ? 'TO' : `T${ticket.tableNumber}`}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Chef Worker */}
        <g
          transform={`translate(${chefPt.x.toFixed(1)}, ${chefPt.y.toFixed(1)}) scale(${chefPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <ExtrudedCharacterWrapperSVG
            projectedX={chefPt.x}
            shadowRadiusX={24}
            shadowY={28}
            blackoutBg={blackoutBg}
          >
            <ChefWorkerSVG
              x={0}
              y={0}
              direction={chef?.direction ?? 'left'}
              isCooking={isChefCooking}
              isWalking={
                chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE'
              }
              carryingOrder={chef?.carryingOrder ?? null}
            />
          </ExtrudedCharacterWrapperSVG>
        </g>

        {/* Extruded Drink Cooler */}
        {showCooler && (
          <g
            transform={`translate(${coolerPt.x.toFixed(1)}, ${coolerPt.y.toFixed(1)}) scale(${coolerPt.scale.toFixed(3)})`}
            className={
              !isStartingPeriod && (startDrinkPointerDown || onClickCooler || onSelectWalkTarget)
                ? startDrinkPointerDown && coolerReady
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (startDrinkPointerDown) {
                startDrinkPointerDown(e);
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (isStartingPeriod) return;
              // When startDrinkPointerDown is wired, tap-release handles toggle+station walk cleanly;
              // keep fallback onClick for non-drag Inspect/legacy usage.
              if (startDrinkPointerDown) return;
              if (onClickCooler) {
                onClickCooler();
              } else if (onSelectWalkTarget) {
                onSelectWalkTarget(coords.coolerX - 75, coords.coolerY);
              }
            }}
          >
            <ExtrudedStationPlinthSVG
              width={96}
              height={94}
              rx={18}
              projectedX={coolerPt.x}
              sideColor={worldTheme.passShadow}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={7}
              blackoutBg={blackoutBg}
            >
              {(coolerReady || isDrinkArmed) && (
                <g pointerEvents="none" className="animate-station-ready">
                  <ellipse cx="0" cy="4" rx="64" ry="56" fill="url(#stationGoldenOuterGrad)" />
                  <ellipse cx="0" cy="2" rx="52" ry="44" fill="url(#stationGoldenGlowGrad)" />
                </g>
              )}
              {isDrinkArmed && (
                <rect
                  x="-54"
                  y="-53"
                  width="108"
                  height="108"
                  rx="22"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="4.5"
                />
              )}
              <rect x="-48" y="-42" width="96" height="96" rx="18" fill={worldTheme.passShadow} />
              <rect x="-48" y="-47" width="96" height="94" rx="18" fill={worldTheme.passOuter} />
              <rect x="-40" y="-44" width="80" height="5" rx="2.5" fill="#FFFDF7" fillOpacity="0.3" />
              <rect x="-40" y="-42" width="80" height="12" rx="6" fill="#FFFDF7" />
              <rect
                x="-32"
                y="-39"
                width="64"
                height="6"
                rx="3"
                fill={worldTheme.passAccent}
                fillOpacity="0.55"
              />
              <rect x="-40" y="-26" width="80" height="44" rx="10" fill={worldTheme.alcoveOuter} />
              <rect x="-36" y="-22" width="72" height="36" rx="7" fill="#173842" />
              {[
                { bx: -24, color: '#FB7185', neck: '#FFE4E6' },
                { bx: -8, color: '#F59E0B', neck: '#FEF3C7' },
                { bx: 8, color: '#34D399', neck: '#D1FAE5' },
                { bx: 24, color: '#38BDF8', neck: '#E0F2FE' },
              ].map((b, bi) => (
                <g key={bi} transform={`translate(${b.bx}, -11)`}>
                  <rect x="-5.2" y="-5" width="10.4" height="15" rx="3.4" fill={b.color} />
                  <rect x="-2.4" y="-9.5" width="4.8" height="5" rx="1.5" fill={b.neck} />
                  <rect x="-3" y="-11" width="6" height="2" rx="1" fill="#F7BA55" />
                </g>
              ))}
              <rect x="37" y="-14" width="4" height="18" rx="2" fill="#FDE68A" />
              <rect x="-36" y="23" width="72" height="7" rx="3.5" fill="#8C6248" fillOpacity="0.65" />
              <rect
                x="-34.5"
                y="24.4"
                width={Math.max(4, (Math.min(100, Math.max(0, coolerCooldownProgress)) / 100) * 69)}
                height="4.2"
                rx="2.1"
                fill={coolerReady ? '#34D399' : '#38BDF8'}
              />
              {coolerReady && (
                <g className="animate-drink-pulse">
                  <ChilledDrinkSVG x={0} y={42} scale={1.06} />
                </g>
              )}
            </ExtrudedStationPlinthSVG>
          </g>
        )}

        {/* Extruded Dessert Stand */}
        {showDessert && (
          <g
            transform={`translate(${dessertPt.x.toFixed(1)}, ${dessertPt.y.toFixed(1)}) scale(${dessertPt.scale.toFixed(3)})`}
            className={
              !isStartingPeriod && (startDessertPointerDown || onClickDessert || onSelectWalkTarget)
                ? startDessertPointerDown
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (startDessertPointerDown) {
                startDessertPointerDown(e);
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (isStartingPeriod || startDessertPointerDown) return;
              if (onClickDessert) {
                onClickDessert();
              } else if (onSelectWalkTarget) {
                onSelectWalkTarget(coords.dessertX - 72, coords.dessertY);
              }
            }}
          >
            <ExtrudedStationPlinthSVG
              width={64}
              height={26}
              rx={10}
              projectedX={dessertPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={14}
              blackoutBg={blackoutBg}
            >
              {isDessertArmed && (
                <ellipse
                  cx="0"
                  cy="-2"
                  rx="42"
                  ry="26"
                  fill="#F472B6"
                  fillOpacity="0.3"
                  stroke="#F472B6"
                  strokeWidth="3.5"
                />
              )}
              <rect x="-32" y="2" width="64" height="24" rx="10" fill={worldTheme.tableSide} />
              <rect x="-32" y="-3" width="64" height="22" rx="10" fill={worldTheme.tableTop} />
              <ellipse cx="0" cy="-4" rx="25" ry="10.5" fill="#D5C3A6" />
              <ellipse cx="0" cy="-7" rx="25" ry="10.5" fill="#FFFDF7" />
              <rect x="-4" y="-12" width="8" height="6" rx="2" fill="#D97706" />
              <ellipse cx="0" cy="-12" rx="18" ry="7.2" fill="#F7BA55" />
              <g className="animate-drink-pulse">
                <DessertPlateSVG x={0} y={-16} scale={1.12} />
              </g>
              <path d="M -18 -11 A 18 20 0 0 1 18 -11" fill="#E0F2FE" fillOpacity="0.32" />
              <circle cx="0" cy="-32" r="3.4" fill="#FACC15" />
            </ExtrudedStationPlinthSVG>
          </g>
        )}

        {/* Extruded Tapas Stand */}
        {showTapas && (
          <g
            transform={`translate(${tapasPt.x.toFixed(1)}, ${tapasPt.y.toFixed(1)}) scale(${tapasPt.scale.toFixed(3)})`}
            className={
              !isStartingPeriod && (startTapasPointerDown || onClickTapas || onSelectWalkTarget)
                ? startTapasPointerDown
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (startTapasPointerDown) {
                startTapasPointerDown(e);
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (isStartingPeriod || startTapasPointerDown) return;
              if (onClickTapas) {
                onClickTapas();
              } else if (onSelectWalkTarget) {
                onSelectWalkTarget(coords.tapasX - 85, coords.tapasY);
              }
            }}
          >
            <ExtrudedStationPlinthSVG
              width={66}
              height={30}
              rx={10}
              projectedX={tapasPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={12}
              blackoutBg={blackoutBg}
            >
              <TapasStandSVG
                x={0}
                y={0}
                worldTheme={worldTheme}
                hasTapas={true}
                isArmed={isTapasArmed}
                highlightUnlock={didTapasUnlock}
              />
            </ExtrudedStationPlinthSVG>
          </g>
        )}
      </g>

      {/* 4. DEPTH-SORTED PLANTERS, TABLES, GUESTS, EXTRUDED SERVER & FRONT STATIONS */}
      {depthItems.map((item) => item.node)}

      {/* 4b. PHONE CALLER PATIENCE HEARTS BAR */}
      {showPhone && activePhoneCall && (
        <g
          transform={`translate(${phoneHeartsPt.x.toFixed(1)}, ${phoneHeartsPt.y.toFixed(1)}) scale(${phoneHeartsPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <PatienceHeartsBarSVG x={0} y={0} hearts={activePhoneCall.hearts} compact />
        </g>
      )}

      {/* 4c. QUEUED SERVER TASK CHECKMARKS */}
      {allQueuedTasks.length > 0 && (
        <g pointerEvents="none">
          {allQueuedTasks.map((task, idx) => {
            const coord = getTaskTickCoord(task);
            const tp = projectFloor(coord.x, coord.y, roomSize);
            const isActive = idx === 0;
            return (
              <g
                key={`tick-${idx}`}
                transform={`translate(${tp.x.toFixed(1)}, ${tp.y.toFixed(1)}) scale(${tp.scale.toFixed(3)})`}
              >
                <circle cx="0" cy="2" r="12" fill={isActive ? '#166534' : '#B45309'} />
                <circle cx="0" cy="0" r="12" fill={isActive ? '#34D399' : '#F7BA55'} />
                <path
                  d="M -4.5 0 L -1.2 3.4 L 5 -3.6"
                  fill="none"
                  stroke={isActive ? '#FFFFFF' : '#2A1824'}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        </g>
      )}

      {/* 5. PROJECTED WAITING LINE PARTIES (Drag-to-seat + Hover Wave + Drink Drop Target) */}
      {waitingQueue.map((party, wIdx) => {
        const wy = waitingSlotY[wIdx] ?? waitingSlotY[waitingSlotY.length - 1] ?? 656;
        const wp = projectFloor(coords.waitingX, wy, roomSize);
        const isBeingDragged =
          dragState?.type === 'PARTY' && dragState.party.id === party.id;
        const isHoveredDrinkTarget =
          dragState?.type === 'DRINK' &&
          hoveredHit?.kind === 'WAITING' &&
          hoveredHit.party.id === party.id;
        const isSelected = selectedWaitingPartyId === party.id;
        const isAngry = party.hearts <= 1;
        const offsets = getWaitingClusterOffsets(party.customers.length);
        const hoveredIdxForParty =
          !dragState &&
          !isStartingPeriod &&
          hoveredWaitingMember?.partyId === party.id
            ? hoveredWaitingMember.memberIdx
            : null;

        return (
          <g
            key={party.id}
            transform={`translate(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)}) scale(${wp.scale.toFixed(3)})`}
            opacity={isBeingDragged ? 0 : 1}
            pointerEvents={isBeingDragged ? 'none' : undefined}
            className={
              startPartyPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : onSelectWaitingParty || onSelectWalkTarget
                ? 'cursor-pointer'
                : undefined
            }
            onPointerLeave={(e) => {
              if (setHoveredWaitingMember && e.pointerType !== 'touch') {
                setHoveredWaitingMember((prev) => (prev?.partyId === party.id ? null : prev));
              }
            }}
            onPointerDown={(e) => {
              if (startPartyPointerDown) {
                startPartyPointerDown(e, party);
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (startPartyPointerDown) return;
              if (onSelectWaitingParty) {
                onSelectWaitingParty(party);
              } else if (onSelectWalkTarget) {
                onSelectWalkTarget(coords.waitingX + 125, wy);
              }
            }}
          >
            {(isSelected || isDrinkArmed || isHoveredDrinkTarget) && (
              <ellipse
                cx="0"
                cy="16"
                rx={isHoveredDrinkTarget ? 74 : 52}
                ry={isHoveredDrinkTarget ? 22 : 24}
                fill={isDrinkArmed || isHoveredDrinkTarget ? '#38BDF8' : '#FDE047'}
                fillOpacity={isHoveredDrinkTarget ? 0.34 : 0.24}
                stroke={isDrinkArmed || isHoveredDrinkTarget ? '#38BDF8' : '#FACC15'}
                strokeWidth="3.5"
              />
            )}

            {party.isCritic && <CriticRosetteSVG x={0} y={-48} scale={0.9} />}

            <ExtrudedCharacterWrapperSVG
              projectedX={wp.x}
              shadowRadiusX={32}
              shadowY={24}
              blackoutBg={blackoutBg}
            >
              <WaitingPartyFrontClusterSVG
                party={party}
                isAngry={isAngry}
                hoveredMemberIdx={hoveredIdxForParty}
              />
            </ExtrudedCharacterWrapperSVG>

            <PatienceHeartsBarSVG
              x={0}
              y={35}
              hearts={party.hearts}
              compact
              calmFreezeSec={party.calmFreezeSec ?? 0}
            />

            {/* Expanded per-customer hit zones for smooth dragging & hover wave */}
            {startPartyPointerDown &&
              party.customers.map((cust, cIdx) => {
                const count = party.customers.length;
                const xStart =
                  cIdx === 0 ? -86 : (offsets[cIdx - 1].dx + offsets[cIdx].dx) / 2;
                const xEnd =
                  cIdx === count - 1 ? 86 : (offsets[cIdx].dx + offsets[cIdx + 1].dx) / 2;
                return (
                  <rect
                    key={`hit-${cust.id}`}
                    x={xStart}
                    y={-47}
                    width={Math.max(12, xEnd - xStart)}
                    height={93}
                    fill="transparent"
                    onPointerEnter={(e) => {
                      if (
                        setHoveredWaitingMember &&
                        e.pointerType !== 'touch' &&
                        !dragState &&
                        !isStartingPeriod
                      ) {
                        setHoveredWaitingMember({ partyId: party.id, memberIdx: cIdx });
                      }
                    }}
                    onPointerMove={(e) => {
                      if (
                        setHoveredWaitingMember &&
                        e.pointerType !== 'touch' &&
                        !dragState &&
                        !isStartingPeriod
                      ) {
                        setHoveredWaitingMember((prev) =>
                          prev?.partyId === party.id && prev.memberIdx === cIdx
                            ? prev
                            : { partyId: party.id, memberIdx: cIdx }
                        );
                      }
                    }}
                  />
                );
              })}
          </g>
        );
      })}

      {/* 6. PROJECTED EXTRUDED STYLIST NPC */}
      {stylistAvailable &&
        !(dragState?.type === 'STYLIST') &&
        (isBaseGameInteractive || showAllStations) && (
          <g
            transform={`translate(${stylistPt.x.toFixed(1)}, ${stylistPt.y.toFixed(1)}) scale(${stylistPt.scale.toFixed(3)})`}
            className={
              !isStartingPeriod && (startStylistPointerDown || onClickStylist)
                ? startStylistPointerDown
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (startStylistPointerDown) {
                startStylistPointerDown(e);
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (isStartingPeriod || startStylistPointerDown || !onClickStylist) return;
              onClickStylist();
            }}
          >
            {isStylistArmed && (
              <ellipse
                cx="0"
                cy="12"
                rx="38"
                ry="18"
                fill="#E879F9"
                fillOpacity="0.32"
                stroke="#F0ABFC"
                strokeWidth="3.5"
              />
            )}
            <ExtrudedCharacterWrapperSVG
              projectedX={stylistPt.x}
              shadowRadiusX={24}
              shadowY={28}
              blackoutBg={blackoutBg}
            >
              <BistroStylistSVG
                x={0}
                y={0}
                scale={1.24}
                facing="down"
                isWaving={!isStartingPeriod}
                isHovered={isStylistArmed}
                highlightUnlock={didStylistUnlock}
              />
            </ExtrudedCharacterWrapperSVG>
          </g>
        )}

      {/* 6b. ACTION CHAIN COMBO BADGE */}
      {actionChain && actionChain.type && actionChain.count >= 2 && actionChain.visibleSec > 0 && (
        <g
          transform={`translate(${chainBadgePt.x.toFixed(1)}, ${chainBadgePt.y.toFixed(1)})`}
          pointerEvents="none"
          style={{ opacity: Math.min(1, actionChain.visibleSec / 0.45) }}
        >
          <rect x="0" y="-18" width="166" height="44" rx="22" fill="#180D14" />
          <rect x="0" y="-22" width="166" height="44" rx="22" fill="#4B303D" />
          {actionChain.type === 'ORDER' && (
            <g transform="translate(24, 0)">
              <rect x="-7" y="-9" width="14" height="18" rx="2.5" fill="#FFFDF7" />
              <rect x="-4" y="-4" width="8" height="2" rx="1" fill="#8D4B28" />
              <rect x="-4" y="1" width="8" height="2" rx="1" fill="#8D4B28" />
            </g>
          )}
          {actionChain.type === 'SERVE' && (
            <g transform="translate(24, 3)">
              <path d="M -9 2 A 9 7.5 0 0 1 9 2 Z" fill="#34D399" />
              <circle cx="0" cy="-7" r="2" fill="#34D399" />
              <rect x="-11" y="3" width="22" height="2.4" rx="1.2" fill="#34D399" />
            </g>
          )}
          {actionChain.type === 'BUS' && (
            <g transform="translate(24, 0)">
              <rect x="-8" y="-5" width="16" height="10" rx="3" fill="#FACC15" />
              <rect x="-8" y="1" width="16" height="4" rx="1.5" fill="#16A34A" />
            </g>
          )}
          <text
            x="98"
            y="7"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="20"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            ×{actionChain.count} +${30 * actionChain.count}
          </text>
        </g>
      )}

      {/* 6c. DRAGGED ITEM GHOST LAYER (projected to perspective cursor position) */}
      {dragState && dragGhostPt && (
        <g
          transform={`translate(${dragGhostPt.x.toFixed(1)}, ${dragGhostPt.y.toFixed(1)}) scale(${dragGhostPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          {dragState.type === 'PARTY' && dragState.hoveredTableIdx === null && (
            <WaitingPartyFrontClusterSVG
              party={dragState.party}
              isAngry={dragState.party.hearts <= 1}
            />
          )}
          {dragState.type === 'DRINK' && <ChilledDrinkSVG x={0} y={0} scale={1.35} />}
          {dragState.type === 'DESSERT' && <DessertPlateSVG x={0} y={0} scale={1.45} />}
          {dragState.type === 'TAPAS' && <TapasPlateSVG x={0} y={0} scale={1.45} />}
          {dragState.type === 'STYLIST' && (
            <BistroStylistSVG x={0} y={0} scale={1.26} facing="down" isDragging />
          )}
          {dragState.type === 'TRAY' && (
            <g>
              <ellipse
                cx="0"
                cy="2.5"
                rx="22"
                ry="14"
                fill={
                  dragState.ticket.targetType === 'PACKAGING'
                    ? '#0F766E'
                    : BISTRO_COLOR_THEMES[dragState.ticket.colorId].trimHex
                }
              />
              <ellipse cx="0" cy="0" rx="22" ry="14" fill="#FFFDF7" />
              <text
                x="0"
                y="4.5"
                textAnchor="middle"
                fill="#2A1824"
                fontSize="13"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {dragState.ticket.targetType === 'PACKAGING' ||
                dragState.ticket.tableNumber === 0
                  ? 'TO'
                  : dragState.ticket.tableNumber}
              </text>
            </g>
          )}
        </g>
      )}

      {/* 6d. STYLIST 12-SECOND DECORATING TIMER RING BADGES */}
      {!showingPrevLayout &&
        slots.map((slot) => {
          const setupTimerSec = slot.decorSetupTimerSec ?? 0;
          if (setupTimerSec <= 0) return null;
          const progress = Math.max(0, Math.min(1, 1 - setupTimerSec / STYLIST_SETUP_SEC));
          const ringR = 17;
          const ringCirc = 2 * Math.PI * ringR;
          const tp = projectFloor(slot.x, slot.y - 16, roomSize);
          return (
            <g
              key={`stylist-timer-${slot.slotIndex}`}
              transform={`translate(${tp.x.toFixed(1)}, ${tp.y.toFixed(1)}) scale(${tp.scale.toFixed(3)})`}
              pointerEvents="none"
            >
              <circle cx="0" cy="2" r="21" fill="#0F0914" fillOpacity="0.45" />
              <circle
                cx="0"
                cy="0"
                r="20"
                fill="#2A1824"
                fillOpacity="0.94"
                stroke="#78350F"
                strokeWidth="1.6"
              />
              <circle cx="0" cy="0" r={ringR} fill="none" stroke="#451A03" strokeWidth="4" />
              <circle
                cx="0"
                cy="0"
                r={ringR}
                fill="none"
                stroke="#FACC15"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringCirc * (1 - progress)}
                transform="rotate(-90)"
              />
              <g transform="translate(0, 1)">
                <path
                  d="M -8 5 L 8 5 L 6 8.2 Q 0 10 -6 8.2 Z"
                  fill="#F43F5E"
                  stroke="#FDE68A"
                  strokeWidth="0.9"
                />
                <rect x="-2.4" y="-3.8" width="4.8" height="8.6" rx="1.4" fill="#FFFBEB" />
                <rect x="-2.4" y="-3.8" width="4.8" height="2.4" rx="1" fill="#FEF3C7" />
                <g className="animate-spark-flicker">
                  <path
                    d="M 0 -5.2 C -2.1 -5.2 -2.1 -9.2 0 -11.2 C 2.1 -9.2 2.1 -5.2 0 -5.2 Z"
                    fill="#F97316"
                  />
                  <circle cx="0" cy="-7.3" r="1.2" fill="#FEF9C3" />
                </g>
                <polygon
                  points="8.5,-9.5 9.3,-7.6 11.2,-7.3 9.7,-6 10.2,-4.1 8.5,-5.2 6.8,-4.1 7.3,-6 5.8,-7.3 7.7,-7.6"
                  fill="#FDE047"
                />
              </g>
            </g>
          );
        })}

      {/* 7. BASE-GAME & LEGACY SMOKE PUFFS + FLOATING POPUPS */}
      {!showingPrevLayout && projectedBasePuffs.length > 0 && (
        <SmokePuffLayerSVG puffs={projectedBasePuffs} />
      )}
      {!showingPrevLayout && projectedBasePopups.length > 0 && (
        <FloatingTipPopupLayerSVG popups={projectedBasePopups} />
      )}

      {smokePuffs.map((puff) => {
        const t = Math.min(1, puff.ageSec / Math.max(0.1, puff.durationSec));
        const pp = projectFloor(puff.x, puff.y, roomSize);
        const r = (14 + t * 22) * pp.scale;
        return (
          <g
            key={puff.id}
            transform={`translate(${pp.x.toFixed(1)}, ${(pp.y - t * 28).toFixed(1)})`}
            opacity={Math.max(0, 1 - t)}
            pointerEvents="none"
          >
            <circle cx={-r * 0.45} cy="0" r={r * 0.6} fill="#FFFDF7" />
            <circle cx={r * 0.45} cy={-r * 0.2} r={r * 0.55} fill="#FDE68A" />
            <circle cx="0" cy={-r * 0.4} r={r * 0.7} fill="#FFFFFF" />
          </g>
        );
      })}

      {floatingPopups.map((pop) => {
        const t = Math.min(1, pop.ageSec / Math.max(0.1, pop.durationSec));
        const pp = projectFloor(pop.x, pop.y, roomSize);
        const riseY = pp.y - 36 * pp.scale - t * 48;
        const opacity = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
        return (
          <g
            key={pop.id}
            transform={`translate(${pp.x.toFixed(1)}, ${riseY.toFixed(1)})`}
            opacity={opacity}
            pointerEvents="none"
          >
            <text
              x="0"
              y="2"
              textAnchor="middle"
              fill="#1E1118"
              fillOpacity="0.65"
              fontSize="20"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {pop.text}
            </text>
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill={pop.color}
              fontSize="20"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {pop.text}
            </text>
          </g>
        );
      })}

      {/* 8. ELECTRICITY OUTAGE TINT & BREAKER PANEL */}
      {electricityOutage && (
        <rect
          x="-1200"
          y="-800"
          width="3840"
          height="2450"
          fill="#070A18"
          fillOpacity={isBaseGameInteractive ? '0.18' : '0.52'}
          pointerEvents="none"
        />
      )}

      {showPanel && !blackoutBg && (
        <g
          transform={`translate(${panelPt.x.toFixed(1)}, ${panelPt.y.toFixed(1)}) scale(${panelPt.scale.toFixed(3)})`}
          className={!isStartingPeriod && onClickBreakerPanel ? 'cursor-pointer' : undefined}
          onClick={(e) => {
            if (!onClickBreakerPanel || isStartingPeriod) return;
            e.stopPropagation();
            onClickBreakerPanel();
          }}
        >
          <rect x="-48" y="-92" width="90" height="130" rx="14" fill="transparent" />
          {didPanelUnlock && (
            <rect
              x="-32"
              y="-56"
              width="56"
              height="76"
              rx="14"
              fill="#FDE047"
              fillOpacity="0.28"
              stroke="#FDE047"
              strokeWidth="3.2"
              pointerEvents="none"
            />
          )}
          {electricityOutage && (
            <circle
              cx="-4"
              cy="-20"
              r="46"
              fill="#EF4444"
              fillOpacity="0.34"
              className="animate-pulse"
              pointerEvents="none"
            />
          )}
          <rect x="-6" y="-82" width="6" height="40" rx="3" fill="#B45309" />
          <rect x="-5" y="-82" width="2.2" height="40" rx="1.1" fill="#FDE68A" fillOpacity="0.45" />
          <rect x="-6" y="6" width="6" height="28" rx="3" fill="#B45309" />
          <rect x="-25" y="-44" width="42" height="58" rx="8" fill="#1E293B" />
          <rect
            x="-25"
            y="-48"
            width="42"
            height="56"
            rx="8"
            fill={electricityOutage ? '#7F1D1D' : '#475569'}
          />
          <rect x="-19" y="-41" width="30" height="42" rx="5" fill="#334155" />
          <rect x="14" y="-36" width="4" height="10" rx="1.5" fill="#F7BA55" />
          <rect x="14" y="-16" width="4" height="10" rx="1.5" fill="#F7BA55" />
          <rect x="-23" y="-23" width="3.5" height="12" rx="1.5" fill="#FDE68A" />
          <circle cx="-4" cy="-31" r="5.4" fill="#1E141C" />
          <circle
            cx="-4"
            cy="-31.4"
            r="4"
            fill={electricityOutage ? '#F43F5E' : '#34D399'}
          />
          <circle cx="-5.2" cy="-32.6" r="1.4" fill="#FFFDF7" fillOpacity="0.7" />
          <path
            d="M -2 -22 L -10 -10 L -3 -10 L -6 1 L 4 -12 L -3 -12 Z"
            fill={electricityOutage ? '#FACC15' : '#94A3B8'}
          />
          {electricityOutage && (
            <g pointerEvents="none">
              <path
                d="M -30 -28 L -38 -20 L -31 -16 L -40 -6"
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-spark-flicker"
              />
              <g transform="translate(-14, -56)" className="animate-spark-flicker">
                <rect x="-15" y="-12" width="30" height="26" rx="11" fill="#991B1B" />
                <rect x="-15" y="-15" width="30" height="26" rx="11" fill="#FACC15" />
                <path
                  d="M 1 -10 L -5 -1 L 0 -1 L -2 7 L 6 -3 L 1 -3 Z"
                  fill="#991B1B"
                />
              </g>
            </g>
          )}
        </g>
      )}
    </g>
  );
};
