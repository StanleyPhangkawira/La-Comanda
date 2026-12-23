import {
  CustomRoomShape,
  getCustomRoomContour,
  PLACEABLE_PROP_CATALOG,
  RoomCustomizationExtra,
} from '../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { getRoomBounds, DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import type { ObstacleRect } from '../floorPathfinding';
import {
  ActiveTopologyMeta,
  DEFAULT_TOPOLOGY_META,
  ExperimentalWorldId,
  FloorTierZone,
  FloorTopologyContext,
} from './topologyTypesAndMeta';
import { getExperimentalWorldTopology } from './experimentalWorldTopologies';
import {
  buildWallPanelPierObstacles,
  resolveWallOpeningsForPanel,
  solveAutoWallArchways,
} from '../../utils/editor/wallOpeningSolver';
import { buildFenceObstacles } from '../../utils/editor/fencePathSolver';
import {
  floorSlabToElevationZone,
  queryFloorSurfaceAt,
  resolveCanonicalFloorSlabs,
} from '../../utils/editor/floorSlabModel';
import { rectToContour } from '../../utils/editor/polygonBoolean2d';
import {
  buildFloorZoneGraphFromTopology,
  getZoneGraphElevationAt,
} from './floorZoneGraphBuilder';
import {
  buildGroundVoidAndHoleObstacles,
  buildQuerySlabsFromTopology,
  buildTierFromSlab,
  buildTierRailingObstacles,
  computeBoundsAcrossContours,
} from './topologySlabSync';
import {
  getCachedQuerySlabsForTopology,
  getOrBuildMemoizedTopology,
} from '../cache/pathfindingCache';

const propObstaclesByTopo = new WeakMap<
  FloorTopologyContext,
  Array<{ rect: ObstacleRect; elevationY: number; topY?: number }>
>();

/** Returns custom prop & wall obstacle rects blocking `elevationY`. */
export function getElevatedPropObstacles(
  topology: FloorTopologyContext,
  elevationY: number
): ObstacleRect[] {
  const list = propObstaclesByTopo.get(topology);
  if (!list) return [];
  return list
    .filter((item) =>
      item.topY !== undefined
        ? item.elevationY < elevationY + 72 && item.topY > elevationY + 4
        : Math.abs(item.elevationY - elevationY) <= 20
    )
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
  const extraArg = overrideExtra ?? null;
  const expIdArg = overrideExpId ?? null;
  const shapeArg = overrideShape ?? null;
  const layoutArg = overrideCustomLayout ?? null;
  const metaArg = overrideMeta ?? null;

  return getOrBuildMemoizedTopology(
    roomSize,
    extraArg,
    expIdArg,
    shapeArg,
    layoutArg,
    metaArg,
    () =>
      buildFloorTopologyContextUncached(
        roomSize,
        overrideExtra,
        overrideExpId,
        overrideShape,
        overrideCustomLayout,
        overrideMeta
      )
  );
}

function buildFloorTopologyContextUncached(
  roomSize: DioramaRoomSize = 'STANDARD',
  overrideExtra?: RoomCustomizationExtra | null,
  overrideExpId?: ExperimentalWorldId | null,
  overrideShape?: CustomRoomShape | null,
  overrideCustomLayout?: CustomRoomLayout | null,
  overrideMeta?: ActiveTopologyMeta | null
): FloorTopologyContext {
  const b = getRoomBounds(roomSize, overrideCustomLayout);
  const extra = overrideExtra ?? null;
  const meta = overrideMeta ?? DEFAULT_TOPOLOGY_META;
  const expId = overrideExpId !== undefined ? overrideExpId : meta.experimentalWorldId;

  const tiers: FloorTierZone[] = [];
  const solidObstacles: ObstacleRect[] = [];
  const taggedPropObstacles: Array<{ rect: ObstacleRect; elevationY: number; topY?: number }> = [];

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

  const rb = {
    leftX: b.canonLeftX,
    rightX: b.canonRightX,
    topY: b.canonTopY,
    botY: b.canonBotY,
  };
  const canonicalSlabs = resolveCanonicalFloorSlabs(extra, rb, roomShape);
  const groundSlabs = canonicalSlabs.filter((s) => s.kind === 'GROUND');
  const nonGroundSlabs = canonicalSlabs.filter((s) => s.kind !== 'GROUND');
  const primaryGround = groundSlabs.find((s) => s.id === 'ground_main') ?? groundSlabs[0] ?? null;

  if (extra || nonGroundSlabs.length > 0) {
    const asZones = nonGroundSlabs.map(floorSlabToElevationZone);
    for (const slab of nonGroundSlabs) {
      tiers.push(buildTierFromSlab(slab, asZones, rb, extra?.wallPanels, extra?.staircases));
    }

    for (const p of extra?.customProps ?? []) {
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

    const autoOpeningsByWall = solveAutoWallArchways(
      extra?.wallPanels,
      asZones,
      tiers.flatMap((t) => t.stairPortals)
    );
    for (const panel of extra?.wallPanels ?? []) {
      if (panel.length <= 0 || panel.height <= 0) continue;
      const resolvedOpenings = resolveWallOpeningsForPanel(panel, autoOpeningsByWall[panel.id]);
      const pierRects = buildWallPanelPierObstacles(panel, resolvedOpenings);
      const bottomY = panel.bottomY ?? 0;
      const topY = bottomY + panel.height;
      for (const rect of pierRects) {
        taggedPropObstacles.push({ rect, elevationY: bottomY, topY });
        if (bottomY < 72 && topY > 4) {
          solidObstacles.push(rect);
        }
      }
    }

    for (const fObs of buildFenceObstacles(extra?.fences)) {
      taggedPropObstacles.push({ rect: fObs.rect, elevationY: fObs.elevationY });
      if (Math.abs(fObs.elevationY) <= 20) {
        solidObstacles.push(fObs.rect);
      }
    }
  }

  for (const tier of tiers) {
    solidObstacles.push(...buildTierRailingObstacles(tier));
  }

  const hasMultiGroundIslands = groundSlabs.length > 1;
  const hasGroundHoles = groundSlabs.some((s) => (s.holes?.length ?? 0) > 0);
  const hasSculptedGround = Boolean(
    extra?.floorSlabs?.length ||
      (extra?.customContour && extra.customContour.length >= 4) ||
      hasMultiGroundIslands ||
      hasGroundHoles
  );

  let effLeftX = b.canonLeftX;
  let effRightX = b.canonRightX;
  let effTopY = b.canonTopY;
  let effBotY = b.canonBotY;

  if (hasSculptedGround && groundSlabs.length > 0) {
    const unionBox = computeBoundsAcrossContours(groundSlabs.map((s) => s.contour));
    effLeftX = unionBox.leftX;
    effRightX = unionBox.rightX;
    effTopY = unionBox.topY;
    effBotY = unionBox.botY;
  }

  const contour = hasMultiGroundIslands
    ? rectToContour(effLeftX, effTopY, effRightX, effBotY)
    : primaryGround && primaryGround.contour.length >= 4
    ? primaryGround.contour
    : getCustomRoomContour(roomShape, b.canonLeftX, b.canonRightX, b.canonTopY, b.canonBotY);

  if (hasMultiGroundIslands || hasGroundHoles) {
    solidObstacles.push(
      ...buildGroundVoidAndHoleObstacles(groundSlabs, {
        leftX: effLeftX,
        rightX: effRightX,
        topY: effTopY,
        botY: effBotY,
      })
    );
  }

  const customZones = extra?.floorZones ?? [];
  const customPortals = extra?.zonePortals ?? [];
  const zoneGraph = buildFloorZoneGraphFromTopology(
    {
      leftX: effLeftX,
      rightX: effRightX,
      topY: effTopY,
      botY: effBotY,
      contour,
      holes: primaryGround?.holes,
      groundSlabs,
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
    ...(primaryGround?.holes?.length ? { holes: primaryGround.holes } : {}),
    hasSculptedGround,
    groundSlabs,
    allSlabs: canonicalSlabs,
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
    const unreachableElevated =
      tier.elevation > 4 && !tier.hasSteps && tier.stairPortals.length === 0;
    if ((tier.walkableUnderneath || unreachableElevated) && !includeUpperLofts) continue;
    for (const portal of tier.stairPortals) {
      const halfW = portal.width * 0.5 + 8;
      const baseElev = portal.fromElevation ?? 0;
      if (portal.side === 'front') {
        if (Math.abs(x - portal.x) <= halfW && y >= portal.y - 4 && y <= portal.y + portal.runLength) {
          const t = Math.max(0, Math.min(1, 1 - (y - portal.y) / Math.max(1, portal.runLength)));
          return baseElev + (portal.targetElevation - baseElev) * t;
        }
      } else if (portal.side === 'back') {
        if (Math.abs(x - portal.x) <= halfW && y <= portal.y + 4 && y >= portal.y - portal.runLength) {
          const t = Math.max(0, Math.min(1, 1 - (portal.y - y) / Math.max(1, portal.runLength)));
          return baseElev + (portal.targetElevation - baseElev) * t;
        }
      } else if (portal.side === 'left') {
        if (Math.abs(y - portal.y) <= halfW && x <= portal.x + 4 && x >= portal.x - portal.runLength) {
          const t = Math.max(0, Math.min(1, 1 - (portal.x - x) / Math.max(1, portal.runLength)));
          return baseElev + (portal.targetElevation - baseElev) * t;
        }
      } else if (portal.side === 'right') {
        if (Math.abs(y - portal.y) <= halfW && x >= portal.x - 4 && x <= portal.x + portal.runLength) {
          const t = Math.max(0, Math.min(1, 1 - (x - portal.x) / Math.max(1, portal.runLength)));
          return baseElev + (portal.targetElevation - baseElev) * t;
        }
      }
    }
  }

  const querySlabs = getCachedQuerySlabsForTopology(
    topo,
    includeUpperLofts,
    buildQuerySlabsFromTopology
  );
  const hit = queryFloorSurfaceAt(x, y, querySlabs, 'TOP');
  if (hit.slab) {
    return hit.elevationY;
  }
  const baseZoneCount = topo.tiers.length + Math.max(1, topo.groundSlabs?.length ?? 1);
  if (topo.zoneGraph && topo.zoneGraph.zones.length > baseZoneCount) {
    return getZoneGraphElevationAt(x, y, topo.zoneGraph);
  }
  return 0;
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
