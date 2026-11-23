import {
  CustomRoomShape,
  getCustomRoomContour,
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { getActiveRoomCustomizationExtra } from '../../utils/roomPresetsStorage';
import { getRoomBounds, DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import type { ObstacleRect } from '../floorPathfinding';
import {
  ActiveTopologyMeta,
  ExperimentalWorldId,
  FloorTierZone,
  FloorTopologyContext,
  getActiveFloorTopologyMeta,
  StairPortal,
} from './topologyTypesAndMeta';
import { getExperimentalWorldTopology } from './experimentalWorldTopologies';
import {
  isDeckWalkableUnderneath,
  resolveSmartDeckContext,
} from '../../utils/editor/cozyContextRules';
import {
  buildFloorZoneGraphFromTopology,
  computeZonePortalObstacles,
  getZoneGraphElevationAt,
  splitEdgeInterval,
} from './floorZoneGraphBuilder';

function buildTierFromCustomZone(
  z: RoomElevationZone,
  allZones: readonly RoomElevationZone[],
  roomBounds: { leftX: number; rightX: number; topY: number; botY: number }
): FloorTierZone {
  const smartCtx = resolveSmartDeckContext(z, allZones, roomBounds);
  const walkableUnderneath = isDeckWalkableUnderneath(z);
  const side = smartCtx.stairSide ?? (z.hasSteps ? 'front' : null);
  const alongSpan = side === 'left' || side === 'right' ? z.d : z.w;
  const stepW = Math.max(76, Math.min(130, alongSpan * 0.45));
  const absElev = Math.abs(z.elevation);
  const steps = Math.max(2, Math.min(10, Math.round(absElev / 18)));
  const treadDepth = absElev > 120 ? 18 : 16;
  const runLength = z.elevation >= 0 ? steps * treadDepth : 48;
  const portals: StairPortal[] =
    side && (z.hasSteps || Math.abs(z.elevation) > 8)
      ? [
          {
            id: `${z.id}-${side}-stairs`,
            x:
              side === 'left'
                ? z.x - z.w * 0.5
                : side === 'right'
                ? z.x + z.w * 0.5
                : z.x,
            y:
              side === 'back'
                ? z.y - z.d * 0.5
                : side === 'front'
                ? z.y + z.d * 0.5
                : z.y,
            side,
            width: stepW,
            runLength,
            targetElevation: z.elevation,
          },
        ]
      : [];
  return {
    id: z.id,
    x: z.x,
    y: z.y,
    w: z.w,
    d: z.d,
    elevation: z.elevation,
    hasRailing: z.hasRailing,
    hasSteps: z.hasSteps,
    walkableUnderneath,
    stairPortals: portals,
  };
}

function buildTierRailingObstacles(tier: FloorTierZone): ObstacleRect[] {
  // High supported lofts/mezzanines stay open on the ground floor so 2D characters walk underneath
  if (tier.walkableUnderneath) {
    return [];
  }
  if (!tier.hasRailing && !tier.hasSteps && Math.abs(tier.elevation) <= 10) {
    return [];
  }
  const halfW = tier.w * 0.5;
  const halfD = tier.d * 0.5;
  const left = tier.x - halfW;
  const right = tier.x + halfW;
  const top = tier.y - halfD;
  const bottom = tier.y + halfD;
  const thick = 10;
  const out: ObstacleRect[] = [];

  const frontGaps = tier.stairPortals
    .filter((p) => p.side === 'front')
    .map((p) => ({ a: p.x - p.width * 0.5, b: p.x + p.width * 0.5 }));
  for (const [sx, ex] of splitEdgeInterval(left, right, frontGaps)) {
    out.push({ left: sx, right: ex, top: bottom - thick * 0.5, bottom: bottom + thick * 0.5 });
  }

  const backGaps = tier.stairPortals
    .filter((p) => p.side === 'back')
    .map((p) => ({ a: p.x - p.width * 0.5, b: p.x + p.width * 0.5 }));
  for (const [sx, ex] of splitEdgeInterval(left, right, backGaps)) {
    out.push({ left: sx, right: ex, top: top - thick * 0.5, bottom: top + thick * 0.5 });
  }

  const leftGaps = tier.stairPortals
    .filter((p) => p.side === 'left')
    .map((p) => ({ a: p.y - p.width * 0.5, b: p.y + p.width * 0.5 }));
  for (const [sy, ey] of splitEdgeInterval(top, bottom, leftGaps)) {
    out.push({ left: left - thick * 0.5, right: left + thick * 0.5, top: sy, bottom: ey });
  }

  const rightGaps = tier.stairPortals
    .filter((p) => p.side === 'right')
    .map((p) => ({ a: p.y - p.width * 0.5, b: p.y + p.width * 0.5 }));
  for (const [sy, ey] of splitEdgeInterval(top, bottom, rightGaps)) {
    out.push({ left: right - thick * 0.5, right: right + thick * 0.5, top: sy, bottom: ey });
  }

  return out;
}

const propObstaclesByTopo = new WeakMap<
  FloorTopologyContext,
  Array<{ rect: ObstacleRect; elevationY: number }>
>();

/**
 * Returns custom prop obstacle rects matching `elevationY` (within ±20 units).
 */
export function getElevatedPropObstacles(
  topology: FloorTopologyContext,
  elevationY: number
): ObstacleRect[] {
  const list = propObstaclesByTopo.get(topology);
  if (!list) return [];
  return list
    .filter((item) => Math.abs(item.elevationY - elevationY) <= 20)
    .map((item) => item.rect);
}

/**
 * Builds the complete FloorTopologyContext for pathfinding and 3D height queries.
 * Explicit override arguments take precedence over deprecated module globals.
 */
export function buildFloorTopologyContext(
  roomSize: DioramaRoomSize = 'STANDARD',
  overrideExtra?: RoomCustomizationExtra | null,
  overrideExpId?: ExperimentalWorldId | null,
  overrideShape?: CustomRoomShape | null,
  overrideCustomLayout?: CustomRoomLayout | null,
  overrideMeta?: ActiveTopologyMeta | null
): FloorTopologyContext {
  const b = getRoomBounds(roomSize, overrideCustomLayout);
  const extra = overrideExtra !== undefined ? overrideExtra : getActiveRoomCustomizationExtra();
  const meta = overrideMeta ?? getActiveFloorTopologyMeta();
  const expId = overrideExpId !== undefined ? overrideExpId : meta.experimentalWorldId;

  const tiers: FloorTierZone[] = [];
  const solidObstacles: ObstacleRect[] = [];
  const taggedPropObstacles: Array<{ rect: ObstacleRect; elevationY: number }> = [];

  let roomShape: CustomRoomShape = overrideShape ?? extra?.roomShape ?? meta.roomShape ?? 'RECT';

  if (expId) {
    const expTopo = getExperimentalWorldTopology(
      expId,
      b.canonLeftX,
      b.canonRightX,
      b.canonTopY,
      b.canonBotY
    );
    if (!overrideShape && !extra?.roomShape) {
      roomShape = expTopo.defaultShape;
    }
    tiers.push(...expTopo.tiers);
    solidObstacles.push(...expTopo.obstacles);
  }

  if (extra) {
    const rb = {
      leftX: b.canonLeftX,
      rightX: b.canonRightX,
      topY: b.canonTopY,
      botY: b.canonBotY,
    };
    for (const z of extra.elevationZones) {
      tiers.push(buildTierFromCustomZone(z, extra.elevationZones, rb));
    }
    for (const p of extra.customProps) {
      if (p.kind === 'RUG') continue;
      const spec = PLACEABLE_PROP_CATALOG.find((c) => c.kind === p.kind);
      const hw = (spec?.halfW ?? 32) * p.scale;
      const hh = (spec?.halfH ?? 32) * p.scale;
      const rect: ObstacleRect = {
        left: p.x - hw,
        right: p.x + hw,
        top: p.y - hh,
        bottom: p.y + hh,
      };
      const propElev = p.surfaceElevationY ?? 0;
      taggedPropObstacles.push({ rect, elevationY: propElev });
      if (Math.abs(propElev) <= 20) {
        solidObstacles.push(rect);
      }
    }
  }

  for (const tier of tiers) {
    solidObstacles.push(...buildTierRailingObstacles(tier));
  }

  const hasCustomContour = Boolean(extra?.customContour && extra.customContour.length >= 4);
  const contour = hasCustomContour
    ? extra!.customContour!
    : getCustomRoomContour(
        roomShape,
        b.canonLeftX,
        b.canonRightX,
        b.canonTopY,
        b.canonBotY
      );

  let effLeftX = b.canonLeftX;
  let effRightX = b.canonRightX;
  let effTopY = b.canonTopY;
  let effBotY = b.canonBotY;
  if (hasCustomContour) {
    effLeftX = Infinity;
    effRightX = -Infinity;
    effTopY = Infinity;
    effBotY = -Infinity;
    for (const [cx, cy] of contour) {
      if (cx < effLeftX) effLeftX = cx;
      if (cx > effRightX) effRightX = cx;
      if (cy < effTopY) effTopY = cy;
      if (cy > effBotY) effBotY = cy;
    }
  }

  const customZones = extra?.floorZones ?? [];
  const customPortals = extra?.zonePortals ?? [];
  if (customZones.length > 0 || customPortals.length > 0) {
    solidObstacles.push(...computeZonePortalObstacles(customZones, customPortals));
  }

  const zoneGraph = buildFloorZoneGraphFromTopology(
    {
      leftX: effLeftX,
      rightX: effRightX,
      topY: effTopY,
      botY: effBotY,
      contour,
      tiers,
    },
    customZones,
    customPortals
  );

  const ctx: FloorTopologyContext = {
    roomSize,
    customLayout: overrideCustomLayout ?? null,
    leftX: effLeftX,
    rightX: effRightX,
    topY: effTopY,
    botY: effBotY,
    roomShape,
    contour,
    tiers,
    solidObstacles,
    zoneGraph,
  };
  if (taggedPropObstacles.length > 0) {
    propObstaclesByTopo.set(ctx, taggedPropObstacles);
  }
  return ctx;
}

/**
 * Returns the exact 3D floor surface height (in canonical/Three.js Y units)
 * at canonical floor point `(x, y)`, smoothly interpolating along stair portals.
 */
export function getFloorElevationAt(
  x: number,
  y: number,
  ctx?: FloorTopologyContext,
  includeUpperLofts = false
): number {
  const topo = ctx ?? buildFloorTopologyContext('STANDARD');
  if (topo.tiers.length === 0) {
    return topo.zoneGraph && topo.zoneGraph.zones.length > 1
      ? getZoneGraphElevationAt(x, y, topo.zoneGraph)
      : 0;
  }

  for (const tier of topo.tiers) {
    if (tier.walkableUnderneath && !includeUpperLofts) continue;
    for (const portal of tier.stairPortals) {
      const halfW = portal.width * 0.5 + 8;
      if (portal.side === 'front') {
        if (
          Math.abs(x - portal.x) <= halfW &&
          y >= portal.y - 4 &&
          y <= portal.y + portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (y - portal.y) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      } else if (portal.side === 'back') {
        if (
          Math.abs(x - portal.x) <= halfW &&
          y <= portal.y + 4 &&
          y >= portal.y - portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (portal.y - y) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      } else if (portal.side === 'left') {
        if (
          Math.abs(y - portal.y) <= halfW &&
          x <= portal.x + 4 &&
          x >= portal.x - portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (portal.x - x) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      } else if (portal.side === 'right') {
        if (
          Math.abs(y - portal.y) <= halfW &&
          x >= portal.x - 4 &&
          x <= portal.x + portal.runLength
        ) {
          const t = Math.max(0, Math.min(1, 1 - (x - portal.x) / Math.max(1, portal.runLength)));
          return portal.targetElevation * t;
        }
      }
    }
  }

  let bestElev = 0;
  for (const tier of topo.tiers) {
    if (tier.walkableUnderneath && !includeUpperLofts) continue;
    if (Math.abs(x - tier.x) <= tier.w * 0.5 && Math.abs(y - tier.y) <= tier.d * 0.5) {
      if (Math.abs(tier.elevation) > Math.abs(bestElev)) {
        bestElev = tier.elevation;
      }
    }
  }
  if (bestElev === 0 && topo.zoneGraph && topo.zoneGraph.zones.length > topo.tiers.length + 1) {
    return getZoneGraphElevationAt(x, y, topo.zoneGraph);
  }
  return bestElev;
}

/** Resolves a table slot's 3D resting surface elevation (honoring explicit loft placement). */
export function resolveTableSurfaceElevationY(
  slot: { x: number; y: number; surfaceElevationY?: number },
  ctx?: FloorTopologyContext
): number {
  if (typeof slot.surfaceElevationY === 'number' && Number.isFinite(slot.surfaceElevationY)) {
    return slot.surfaceElevationY;
  }
  return ctx ? getFloorElevationAt(slot.x, slot.y, ctx) : 0;
}
