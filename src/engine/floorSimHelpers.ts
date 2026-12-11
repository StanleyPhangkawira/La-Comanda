import {
  FLOOR_COORDS,
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { FloorTopologyContext } from './floorTopology';
import {
  computeMultiLevelPath,
  getFloorElevationAt,
} from './floorTopology';
import {
  filterSlotsForElevation,
  getTableServiceAnchorAtElevation,
} from './topology/stairPortalRouting';
import { FloatingTipPopup, SmokePuffParticle } from './floatingPopups';
import {
  ObstacleRect,
  computeOrthogonalPath,
} from './tableProgression';
import {
  ActivePhoneCall,
  BistroColor,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  CustomerWeightTier,
  FloorTapRing,
  InLevelUpgradesState,
  PackagingOrderState,
  PatioWeatherState,
  ServerDirection,
  ServerTask,
  ServerWaypoint,
  ServerWorkerState,
  StationWalkKind,
  TableSlot,
} from '../types/game';
import { createInitialInLevelUpgrades } from './inLevelUpgrades';
import { WORLD11_AWNING_CRANK_COORDS } from './worldMechanics';

export interface PendingPartySpec {
  size: number;
  weightTier: CustomerWeightTier;
  isCritic?: boolean;
}

export interface FloorSimState {
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  pendingParties: PendingPartySpec[];
  spawnTimerSec: number;
  startingPeriodSec: number;
  angryDepartures: number;
  coolerReady: boolean;
  coolerCooldownSec: number;
  podiumReady: boolean;
  podiumCooldownSec: number;
  podiumActiveSec: number;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  stylistAvailable: boolean;
  stylistUsedCount: number;
  stylistMaxPerShift: number;
  stylistRespawnSec: number;
  stylistTargetFinishSec: number;
  elapsedShiftSec: number;
  electricityOutage: boolean;
  electricityTriggered: boolean;
  electricityTriggerParty: number;
  electricityTriggerDelaySec: number;
  totalTableParties: number;
  pendingPhoneCalls: number;
  phoneTriggerMilestones: Array<{ afterParty: number; delaySec: number }>;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  floatingPopups: FloatingTipPopup[];
  smokePuffs: SmokePuffParticle[];
  floorTapRing: FloorTapRing | null;
  passSlots: Array<CookingTicket | null>;
  server: ServerWorkerState;
  chef: ChefWorkerState;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  lastSeatColor: BistroColor | null;
  colorChainCount: number;
  hasIndoorPatio: boolean;
  hasWorld4Fountain?: boolean;
  patioWeather: PatioWeatherState;
  patioWeatherTimerSec: number;
  awningExtendedSec: number;
  awningCooldownSec: number;
  inLevelUpgrades?: InLevelUpgradesState;
  shiftCash?: number;
}

export const READ_MENU_SECONDS = 5.7;
export const STARTING_PERIOD_SECONDS = 3.0;
export const CELEBRATING_PAYMENT_SECONDS = 1.0;
export const DESSERT_EATING_SECONDS = 2.6;
export const TAPAS_EATING_SECONDS = 2.2;
export const DRINK_CALM_FREEZE_SEC = 10.0;
export const VINYL_ACTIVE_SEC = 12.0;
export const VINYL_COOLDOWN_SEC = 28.0;
export const VINYL_MAX_USES = 2;
export const VINYL_MAX_USES_PER_SHIFT = VINYL_MAX_USES;
export const STYLIST_SETUP_SEC = 12.0;
export const STYLIST_FINISH_SEC = 0.85;
export const STYLIST_RESPAWN_SEC = 12.0;
export const PODIUM_RECHARGE_SEC = 28.0;
export const PODIUM_USE_SEC = 7.0;
export const SERVICE_BONUS_SECONDS = 28;
export const MAX_WAITING_QUEUE = 6;
export const SERVER_SPEED_PX_PER_SEC = 720;
export const CHEF_SPEED_PX_PER_SEC = 380;
export const CHEF_STOVE_X = FLOOR_COORDS.CHEF_X;
export const CHEF_STOVE_Y = FLOOR_COORDS.CHEF_Y;
export const CHEF_AISLE_X = 1304;
export const CHEF_PLACE_X = 1278;
export const PASS_DROP_Y = [290, 358, 426, 494] as const;
export const PHOTO_SNAP_WAIT_SEC = 1.0;
export const BUS_CLEAN_SECONDS = 1.5;
export const PACKAGING_WRAP_SECONDS = 1.6;
export const PHONE_RING_ANNOYANCE_INTERVAL_SEC = 10.0;
export const PHONE_RING_SOUND_INTERVAL_SEC = 3.2;
export const ANNOYED_FACE_DURATION_SEC = 1.8;

export function createInitialPassSlots(): Array<CookingTicket | null> {
  return [null, null, null, null];
}

export function createInitialChef(
  roomSize: FloorRoomSize = 'STANDARD',
  customLayout?: CustomRoomLayout | null
): ChefWorkerState {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  return {
    state: 'IDLE',
    x: room.chefStoveX,
    y: room.chefStoveY,
    direction: 'down',
    dishName: null,
    bellGlowSec: 0,
    activeOrder: null,
    carryingOrder: null,
    targetPassSlot: null,
    orderQueue: [],
  };
}

export { createInitialInLevelUpgrades };

export function createInitialServer(
  roomSize: FloorRoomSize = 'STANDARD',
  customLayout?: CustomRoomLayout | null
): ServerWorkerState {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  return {
    x: room.serverSpawnX,
    y: room.serverSpawnY,
    elevationY: 0,
    facing: 'left',
    direction: 'left',
    heldTrays: [],
    carryingDrink: false,
    carryingDessert: false,
    carryingTapas: false,
    activeTask: null,
    waypoints: [],
    taskWaitSec: 0,
    taskQueue: [],
    cameraFlashSec: 0,
  };
}

export function isSameServerTask(a: ServerTask, b: ServerTask): boolean {
  if (a.type !== b.type) return false;
  switch (a.type) {
    case 'ORDER':
    case 'PHOTO':
    case 'SERVE_TRAY':
    case 'BUS':
    case 'DRINK_TABLE':
    case 'SERVE_DESSERT':
    case 'SERVE_TAPAS':
      return 'slotIndex' in b && a.slotIndex === b.slotIndex;
    case 'PICKUP_TRAY':
      return b.type === 'PICKUP_TRAY' && a.ticketId === b.ticketId;
    case 'DRINK_WAITING':
      return b.type === 'DRINK_WAITING' && a.partyId === b.partyId;
    case 'USE_PODIUM':
    case 'USE_VINYL':
    case 'USE_AWNING':
    case 'FIX_ELECTRICITY':
    case 'SERVE_PACKAGING':
      return true;
    case 'ANSWER_PHONE':
      return b.type === 'ANSWER_PHONE' && a.phoneOrderId === b.phoneOrderId;
    case 'MOVE_TO':
      return (
        b.type === 'MOVE_TO' &&
        a.x === b.x &&
        a.y === b.y &&
        (a.targetElevationY ?? 0) === (b.targetElevationY ?? 0)
      );
    case 'WALK_STATION':
      return (
        b.type === 'WALK_STATION' &&
        a.stationKind === b.stationKind &&
        a.slotIndex === b.slotIndex &&
        a.passSlotIndex === b.passSlotIndex
      );
  }
}

export function resolveStationWalkDestination(
  stationKind: StationWalkKind,
  fromX: number,
  fromY: number,
  slots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  slotIndex?: number,
  passSlotIndex?: number,
  isMobile = false,
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topologyOverride?: FloorTopologyContext
): { x: number; y: number } {
  const room = getFloorRoomLayoutCoords(roomSize, isMobile, topologyOverride?.customLayout);
  switch (stationKind) {
    case 'PASS': {
      const idx =
        typeof passSlotIndex === 'number'
          ? Math.max(0, Math.min(room.passDropY.length - 1, passSlotIndex))
          : 1;
      return {
        x: room.passWalkX,
        y: room.passDropY[idx] ?? room.passWalkY,
      };
    }
    case 'PODIUM':
      return {
        x: room.podiumWalkX,
        y: room.podiumWalkY,
      };
    case 'COOLER':
      return { x: room.coolerWalkX, y: room.coolerWalkY };
    case 'DESSERT':
      return { x: room.dessertWalkX, y: room.dessertWalkY };
    case 'TAPAS':
      return { x: room.tapasWalkX, y: room.tapasWalkY };
    case 'VINYL':
      return { x: room.vinylWalkX, y: room.vinylWalkY };
    case 'PHONE':
      return { x: room.phoneWalkX, y: room.phoneWalkY };
    case 'PACKAGING':
      return { x: room.packagingWalkX, y: room.packagingWalkY };
    case 'PANEL':
      return { x: room.panelWalkX, y: room.panelWalkY };
    case 'AWNING':
      return { x: WORLD11_AWNING_CRANK_COORDS.walkX, y: WORLD11_AWNING_CRANK_COORDS.walkY };
    case 'TABLE': {
      const targetSlot = typeof slotIndex === 'number' ? slots[slotIndex] : undefined;
      if (!targetSlot) return { x: fromX, y: fromY };
      return getTableServiceAnchorAtElevation(
        fromX,
        fromY,
        targetSlot,
        slots,
        extraObstacles,
        roomSize,
        compactFront,
        topologyOverride
      );
    }
  }
}

export function resolveStationArrivalFacing(
  stationKind: StationWalkKind,
  serverY: number,
  slots: TableSlot[],
  slotIndex?: number
): { direction: ServerDirection; facing?: 'left' | 'right' } {
  switch (stationKind) {
    case 'PASS':
    case 'COOLER':
    case 'DESSERT':
    case 'TAPAS':
    case 'PANEL':
      return { direction: 'right', facing: 'right' };
    case 'PODIUM':
      return { direction: 'left', facing: 'left' };
    case 'AWNING':
      return { direction: 'up' };
    case 'VINYL':
    case 'PHONE':
    case 'PACKAGING':
      return { direction: 'down' };
    case 'TABLE': {
      const targetSlot = typeof slotIndex === 'number' ? slots[slotIndex] : undefined;
      if (targetSlot) {
        return { direction: targetSlot.y >= serverY ? 'down' : 'up' };
      }
      return { direction: 'down' };
    }
  }
}

export function computeServerWaypoints(
  fromX: number,
  fromY: number,
  destX: number,
  destY: number,
  slots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topologyOverride?: FloorTopologyContext,
  fromElevationY = 0,
  destElevationY = 0
): ServerWaypoint[] {
  const room = getFloorRoomLayoutCoords(roomSize, false, topologyOverride?.customLayout);
  const prefix: ServerWaypoint[] = [];
  let startX = fromX;
  const startY = fromY;
  if (fromX > room.walkMaxX && Math.abs(fromElevationY) <= 4) {
    startX = room.passWalkX;
    prefix.push({ x: startX, y: startY, elevationY: fromElevationY });
  }

  const effectiveDestX = destX > room.walkMaxX ? room.passWalkX : destX;
  const hasMultiZones = Boolean(
    topologyOverride?.zoneGraph && topologyOverride.zoneGraph.zones.length > 1
  );
  const needsMultiLevel =
    hasMultiZones &&
    (Math.abs(fromElevationY - destElevationY) > 2 ||
      Math.abs(fromElevationY) > 2 ||
      Math.abs(destElevationY) > 2);

  let core: ServerWaypoint[];
  if (needsMultiLevel && topologyOverride?.zoneGraph) {
    core = computeMultiLevelPath({
      fromX: startX,
      fromY: startY,
      toX: effectiveDestX,
      toY: destY,
      graph: topologyOverride.zoneGraph,
      slots,
      extraObstacles,
      roomSize,
      compactFront,
      topology: topologyOverride,
      fromElevationY,
      toElevationY: destElevationY,
    }).map((wp) => ({ x: wp.x, y: wp.y, elevationY: wp.elevationY }));
  } else {
    const groundSlots = filterSlotsForElevation(slots, 0, topologyOverride);
    core = computeOrthogonalPath(
      startX,
      startY,
      effectiveDestX,
      destY,
      groundSlots,
      extraObstacles,
      roomSize,
      compactFront,
      topologyOverride
    ).map((wp) => ({
      x: wp.x,
      y: wp.y,
      elevationY: topologyOverride ? getFloorElevationAt(wp.x, wp.y, topologyOverride, false) : 0,
    }));
  }

  if (destX > room.walkMaxX) {
    return [...prefix, ...core, { x: destX, y: destY, elevationY: destElevationY }];
  }
  return [...prefix, ...core];
}
