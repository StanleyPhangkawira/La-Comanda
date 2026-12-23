import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
  getRoomExtraObstacles,
} from '../../components/floor/floorCoords';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { FloorSimState } from '../floorSimHelpers';
import { buildFloorTopologyContext, type FloorTopologyContext } from '../floorTopology';
import type { ObstacleRect } from '../tableProgression';
import {
  getWorldCenterFountainObstacles,
  getWorldPatioDividerObstacles,
} from '../worldMechanics';

// ── Static Floor Geometry & Topology Memoization ─────────────────────────────

interface CachedStaticFloorGeom {
  customLayout: CustomRoomLayout | null;
  roomCoords: ReturnType<typeof getFloorRoomLayoutCoords>;
  extraObstacles: ObstacleRect[];
}

let cachedStaticFloorGeomKey = '';
let cachedStaticFloorGeom: CachedStaticFloorGeom | null = null;

export function getCachedStaticFloorGeom(
  roomSize: FloorRoomSize,
  isMobileViewportNow: boolean,
  customLayout: CustomRoomLayout | null,
  hasPhoneOrders: boolean,
  hasVinylPlayer: boolean,
  hasIndoorPatio: boolean,
  hasWorld4Fountain: boolean
): CachedStaticFloorGeom {
  const key = `${roomSize}|${isMobileViewportNow ? 1 : 0}|${hasPhoneOrders ? 1 : 0}|${hasVinylPlayer ? 1 : 0}|${hasIndoorPatio ? 1 : 0}|${hasWorld4Fountain ? 1 : 0}`;
  if (
    cachedStaticFloorGeom &&
    cachedStaticFloorGeomKey === key &&
    cachedStaticFloorGeom.customLayout === customLayout
  ) {
    return cachedStaticFloorGeom;
  }
  const roomCoords = getFloorRoomLayoutCoords(roomSize, isMobileViewportNow, customLayout);
  const extraObstacles: ObstacleRect[] = [
    ...getRoomExtraObstacles(roomCoords, hasPhoneOrders, hasVinylPlayer),
    ...getWorldPatioDividerObstacles(hasIndoorPatio),
    ...getWorldCenterFountainObstacles(hasWorld4Fountain),
  ];
  cachedStaticFloorGeomKey = key;
  cachedStaticFloorGeom = { customLayout, roomCoords, extraObstacles };
  return cachedStaticFloorGeom;
}

let cachedCustomTopoRoomSize: FloorRoomSize | null = null;
let cachedCustomTopoLayout: CustomRoomLayout | null = null;
let cachedCustomTopoCtx: FloorTopologyContext | undefined;

/**
 * Memoizes fallback topology construction inside `stepFloorTick` when a caller passes
 * `customLayout` without `topologyOverride` (preventing per-frame topology rebuilds).
 */
export function resolveTickTopology(
  roomSize: FloorRoomSize,
  customLayout: CustomRoomLayout | null,
  topologyOverride?: FloorTopologyContext
): FloorTopologyContext | undefined {
  if (topologyOverride) return topologyOverride;
  if (!customLayout) return undefined;
  if (cachedCustomTopoRoomSize === roomSize && cachedCustomTopoLayout === customLayout) {
    return cachedCustomTopoCtx;
  }
  cachedCustomTopoRoomSize = roomSize;
  cachedCustomTopoLayout = customLayout;
  cachedCustomTopoCtx = buildFloorTopologyContext(roomSize, null, null, null, customLayout);
  return cachedCustomTopoCtx;
}

// ── O(1) Discrete-Dirty Tracking Chain for FloorSimStore ─────────────────────

interface TickDiscreteHint {
  /** The nearest discrete-clean ancestor state (or previous state if dirty). */
  cleanAncestor: FloorSimState;
  /** True if this tick or any collapsed sub-step since `cleanAncestor` had a discrete UI change. */
  discreteDirty: boolean;
}

const tickDiscreteHints = new WeakMap<FloorSimState, TickDiscreteHint>();

/**
 * Records whether `next` introduced any discrete UI change relative to `prev`.
 * Chains across multi-slice sub-steps so `FloorSimStore.setState` can decide in O(1)
 * without scanning every table slot, seated guest, waiting party, and pass slot 60×/sec.
 */
export function recordTickDiscreteHint(
  prev: FloorSimState,
  next: FloorSimState,
  thisTickDirty: boolean
): void {
  if (prev === next) return;
  const prevHint = tickDiscreteHints.get(prev);
  if (thisTickDirty) {
    tickDiscreteHints.set(next, { cleanAncestor: prev, discreteDirty: true });
    return;
  }
  if (prevHint && !prevHint.discreteDirty) {
    tickDiscreteHints.set(next, {
      cleanAncestor: prevHint.cleanAncestor,
      discreteDirty: false,
    });
    return;
  }
  tickDiscreteHints.set(next, { cleanAncestor: prev, discreteDirty: false });
}

/**
 * Queries the O(1) discrete hint for `next` relative to the store's current `discreteState`.
 * Returns:
 * - `false` if guaranteed zero discrete UI changes since `discreteState`
 * - `true` if guaranteed a discrete UI change occurred
 * - `undefined` if `next` was not produced by `stepFloorTick` (caller should run full comparator)
 */
export function queryTickDiscreteHint(
  discreteState: FloorSimState,
  next: FloorSimState
): boolean | undefined {
  const hint = tickDiscreteHints.get(next);
  if (!hint) return undefined;
  if (hint.discreteDirty) return true;
  if (hint.cleanAncestor === discreteState) return false;
  return undefined;
}

import type { FloorTickContext } from './tickContext';

/**
 * Computes the half-second step bucket of the 3s starting period overlay so discrete
 * UI updates fire only on 0.5s boundaries and transition to 0.
 */
export function getStartingPeriodHalfStep(sec: number): number {
  if (sec <= 0) return -1;
  return Math.min(5, Math.floor((3.0 - Math.min(3.0, sec)) / 0.5));
}

/**
 * O(1) scalar guard ensuring `discreteDirty` catches every discrete station, worker,
 * phone, packaging, and weather transition emitted during `stepFloorTick`.
 */
export function hasTickScalarDiscreteChange(
  prev: FloorSimState,
  ctx: FloorTickContext
): boolean {
  return (
    ctx.discreteDirty ||
    ctx.scoreDelta !== 0 ||
    ctx.angryDepartures !== prev.angryDepartures ||
    ctx.pendingParties.length !== prev.pendingParties.length ||
    ctx.pendingPhoneCalls !== prev.pendingPhoneCalls ||
    ctx.coolerReady !== prev.coolerReady ||
    ctx.podiumReady !== prev.podiumReady ||
    (ctx.podiumActiveSec > 0) !== (prev.podiumActiveSec > 0) ||
    ctx.vinylUsesRemaining !== prev.vinylUsesRemaining ||
    (ctx.vinylActiveSec > 0) !== (prev.vinylActiveSec > 0) ||
    (ctx.vinylCooldownSec > 0) !== (prev.vinylCooldownSec > 0) ||
    ctx.stylistAvailable !== prev.stylistAvailable ||
    ctx.stylistUsedCount !== prev.stylistUsedCount ||
    ctx.patioWeather !== prev.patioWeather ||
    (ctx.awningExtendedSec > 0) !== (prev.awningExtendedSec > 0) ||
    (ctx.awningCooldownSec > 0) !== (prev.awningCooldownSec > 0) ||
    ctx.chef.state !== prev.chef.state ||
    (ctx.chef.activeOrder?.id ?? null) !== (prev.chef.activeOrder?.id ?? null) ||
    (ctx.chef.carryingOrder?.id ?? null) !== (prev.chef.carryingOrder?.id ?? null) ||
    ctx.chef.orderQueue.length !== prev.chef.orderQueue.length ||
    ctx.chef.targetPassSlot !== prev.chef.targetPassSlot ||
    ctx.server.carryingDrink !== prev.server.carryingDrink ||
    ctx.server.carryingDessert !== prev.server.carryingDessert ||
    ctx.server.carryingTapas !== prev.server.carryingTapas ||
    ctx.server.heldTrays.length !== prev.server.heldTrays.length ||
    (ctx.server.activeTask?.type ?? null) !== (prev.server.activeTask?.type ?? null) ||
    ctx.server.taskQueue.length !== prev.server.taskQueue.length ||
    (ctx.server.cameraFlashSec > 0) !== (prev.server.cameraFlashSec > 0) ||
    (ctx.activePhoneCall?.id ?? null) !== (prev.activePhoneCall?.id ?? null) ||
    (ctx.activePhoneCall?.stage ?? null) !== (prev.activePhoneCall?.stage ?? null) ||
    (ctx.activePhoneCall?.hearts ?? -1) !== (prev.activePhoneCall?.hearts ?? -1) ||
    (ctx.packagingSlot?.id ?? null) !== (prev.packagingSlot?.id ?? null)
  );
}
