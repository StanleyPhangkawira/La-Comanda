import type { ObstacleRect } from '../floorPathfinding';
import { computePolygonBounds, isPointInPolygonRegion } from '../../utils/editor/polygonBoolean2d';
import {
  FloorTierZone,
  FloorTopologyContext,
  StairPortal,
} from './topologyTypesAndMeta';
import {
  FloorZoneGraph,
  FloorZoneNode,
  ZoneEdgeSide,
  ZonePortal,
} from './floorZoneGraphTypes';
import { getTopologyZoneMap } from '../cache/pathfindingCache';

const zoneHolesByNode = new WeakMap<FloorZoneNode, Array<Array<[number, number]>>>();

export function getFloorZoneHoles(
  zone: FloorZoneNode
): Array<Array<[number, number]>> | undefined {
  return zoneHolesByNode.get(zone);
}

export function isPointInsideZone(x: number, y: number, zone: FloorZoneNode): boolean {
  const holes = zoneHolesByNode.get(zone);
  if (zone.contour.length >= 3) {
    return isPointInPolygonRegion(x, y, { contour: zone.contour, holes });
  }
  return (
    x >= zone.bounds.left &&
    x <= zone.bounds.right &&
    y >= zone.bounds.top &&
    y <= zone.bounds.bottom
  );
}

/**
 * Splits `[start, end]` around portal gap segments so walls/railings automatically leave
 * open doorways, stair entries, and ramp openings.
 */
export function splitEdgeInterval(
  start: number,
  end: number,
  gaps: Array<{ a: number; b: number }>
): Array<[number, number]> {
  const sorted = gaps
    .map((g) => [Math.max(start, g.a), Math.min(end, g.b)] as [number, number])
    .filter(([a, b]) => b > a)
    .sort((u, v) => u[0] - v[0]);
  const segs: Array<[number, number]> = [];
  let cursor = start;
  for (const [ga, gb] of sorted) {
    if (ga > cursor + 4) segs.push([cursor, ga]);
    cursor = Math.max(cursor, gb);
  }
  if (end > cursor + 4) segs.push([cursor, end]);
  return segs;
}

function getStairOuterAndInnerPoints(portal: StairPortal): {
  outer: { x: number; y: number };
  inner: { x: number; y: number };
} {
  const lead = Math.max(8, portal.runLength + 6);
  const inset = 12;
  if (portal.side === 'front') {
    return {
      outer: { x: portal.x, y: portal.y + lead },
      inner: { x: portal.x, y: portal.y - inset },
    };
  }
  if (portal.side === 'back') {
    return {
      outer: { x: portal.x, y: portal.y - lead },
      inner: { x: portal.x, y: portal.y + inset },
    };
  }
  if (portal.side === 'left') {
    return {
      outer: { x: portal.x - lead, y: portal.y },
      inner: { x: portal.x + inset, y: portal.y },
    };
  }
  return {
    outer: { x: portal.x + lead, y: portal.y },
    inner: { x: portal.x - inset, y: portal.y },
  };
}

function convertTierToZoneAndPortals(
  tier: FloorTierZone,
  rootZoneId: string
): {
  zone: FloorZoneNode;
  rawPortals: Array<{ portal: ZonePortal; fromElevation?: number }>;
} {
  const left = tier.x - tier.w * 0.5;
  const right = tier.x + tier.w * 0.5;
  const top = tier.y - tier.d * 0.5;
  const bottom = tier.y + tier.d * 0.5;
  const floorLevel = tier.elevation >= 200 ? 2 : tier.elevation > 22 ? 1 : tier.elevation < -8 ? -1 : 0;

  const contour =
    tier.contour && tier.contour.length >= 4
      ? tier.contour.map(([x, y]) => [x, y] as [number, number])
      : [
          [left, top] as [number, number],
          [right, top] as [number, number],
          [right, bottom] as [number, number],
          [left, bottom] as [number, number],
        ];
  const polyBounds = computePolygonBounds(contour);

  const zone: FloorZoneNode = {
    id: tier.id,
    label: tier.id,
    floorLevel,
    elevationY: tier.elevation,
    bounds:
      tier.contour && tier.contour.length >= 4
        ? {
            left: polyBounds.left,
            right: polyBounds.right,
            top: polyBounds.top,
            bottom: polyBounds.bottom,
          }
        : { left, right, top, bottom },
    contour,
    hasRailing: tier.hasRailing,
    hasSteps: tier.hasSteps,
  };
  if (tier.holes?.length) {
    zoneHolesByNode.set(
      zone,
      tier.holes.map((h) => h.map(([x, y]) => [x, y] as [number, number]))
    );
  }

  const rawPortals = tier.stairPortals.map((sp) => {
    const pts = getStairOuterAndInnerPoints(sp);
    return {
      portal: {
        id: sp.id,
        kind: 'stair' as const,
        fromZoneId: sp.fromZoneId ?? rootZoneId,
        toZoneId: tier.id,
        side: sp.side,
        fromPoint: pts.outer,
        toPoint: pts.inner,
        width: sp.width,
        runLength: sp.runLength,
      },
      fromElevation: sp.fromElevation,
    };
  });

  return { zone, rawPortals };
}

function resolvePortalSourceZoneId(
  portal: ZonePortal,
  fromElevation: number | undefined,
  zones: readonly FloorZoneNode[],
  rootZoneId: string,
  hasExplicitFrom: boolean
): string {
  if (hasExplicitFrom && zones.some((z) => z.id === portal.fromZoneId)) {
    return portal.fromZoneId;
  }
  const targetElev = fromElevation ?? 0;
  const candidates = zones.filter(
    (z) => z.id !== portal.toZoneId && Math.abs(z.elevationY - targetElev) <= 28
  );
  if (candidates.length === 0) return rootZoneId;

  const inside = candidates.find((z) => isPointInsideZone(portal.fromPoint.x, portal.fromPoint.y, z));
  if (inside) return inside.id;

  let best = candidates[0];
  let bestDist = Infinity;
  for (const z of candidates) {
    const cx = Math.max(z.bounds.left, Math.min(z.bounds.right, portal.fromPoint.x));
    const cy = Math.max(z.bounds.top, Math.min(z.bounds.bottom, portal.fromPoint.y));
    const d = Math.hypot(portal.fromPoint.x - cx, portal.fromPoint.y - cy);
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best.id;
}

/**
 * Builds a connected `FloorZoneGraph` losslessly from any `FloorTopologyContext`, preserving
 * polygon `contour` + `holes`, detached `1F` islands, and multi-story `2F -> 3F` portal links.
 */
export function buildFloorZoneGraphFromTopology(
  topology: Pick<
    FloorTopologyContext,
    'leftX' | 'rightX' | 'topY' | 'botY' | 'contour' | 'tiers' | 'holes' | 'groundSlabs'
  >,
  customZones: readonly FloorZoneNode[] = [],
  customPortals: readonly ZonePortal[] = []
): FloorZoneGraph {
  const rootZoneId = 'ground';
  const primaryGround = topology.groundSlabs?.[0] ?? null;
  const rootContour = primaryGround?.contour?.length ? primaryGround.contour : topology.contour;
  const rootBounds = primaryGround
    ? computePolygonBounds(rootContour)
    : {
        left: topology.leftX,
        right: topology.rightX,
        top: topology.topY,
        bottom: topology.botY,
      };

  const rootZone: FloorZoneNode = {
    id: rootZoneId,
    label: 'Ground Floor',
    floorLevel: 0,
    elevationY: 0,
    bounds: {
      left: rootBounds.left,
      right: rootBounds.right,
      top: rootBounds.top,
      bottom: rootBounds.bottom,
    },
    contour: rootContour,
  };
  const rootHoles = primaryGround?.holes ?? topology.holes;
  if (rootHoles?.length) {
    zoneHolesByNode.set(
      rootZone,
      rootHoles.map((h) => h.map(([x, y]) => [x, y] as [number, number]))
    );
  }

  const zonesById = new Map<string, FloorZoneNode>([[rootZoneId, rootZone]]);
  if (topology.groundSlabs && topology.groundSlabs.length > 1) {
    for (const gs of topology.groundSlabs) {
      if (gs === primaryGround || gs.id === rootZoneId) continue;
      const gb = computePolygonBounds(gs.contour);
      const gz: FloorZoneNode = {
        id: gs.id,
        label: gs.label,
        floorLevel: 0,
        elevationY: 0,
        bounds: { left: gb.left, right: gb.right, top: gb.top, bottom: gb.bottom },
        contour: gs.contour.map(([x, y]) => [x, y] as [number, number]),
      };
      if (gs.holes?.length) {
        zoneHolesByNode.set(
          gz,
          gs.holes.map((h) => h.map(([x, y]) => [x, y] as [number, number]))
        );
      }
      zonesById.set(gz.id, gz);
    }
  }

  const pendingPortals: Array<{
    portal: ZonePortal;
    fromElevation?: number;
    hasExplicitFrom: boolean;
  }> = [];

  for (const tier of topology.tiers) {
    const converted = convertTierToZoneAndPortals(tier, rootZoneId);
    zonesById.set(converted.zone.id, converted.zone);
    tier.stairPortals.forEach((sp, idx) => {
      const rp = converted.rawPortals[idx];
      pendingPortals.push({
        portal: rp.portal,
        fromElevation: rp.fromElevation,
        hasExplicitFrom: Boolean(sp.fromZoneId),
      });
    });
  }

  for (const cz of customZones) {
    zonesById.set(cz.id, cz);
  }

  const allZones = Array.from(zonesById.values());
  const portals: ZonePortal[] = pendingPortals.map((item) => ({
    ...item.portal,
    fromZoneId: resolvePortalSourceZoneId(
      item.portal,
      item.fromElevation,
      allZones,
      rootZoneId,
      item.hasExplicitFrom
    ),
  }));

  const seenPortals = new Set(portals.map((p) => p.id));
  for (const cp of customPortals) {
    if (!seenPortals.has(cp.id)) {
      seenPortals.add(cp.id);
      portals.push(cp);
    }
  }

  return {
    zones: allZones,
    portals,
    rootZoneId,
  };
}

function zoneElevationRank(z: FloorZoneNode): number {
  if (z.elevationY > 4) return 10000 + z.elevationY;
  if (z.elevationY < -4) return 5000 - z.elevationY;
  return 0;
}

/** Resolves which `FloorZoneNode` contains `(x, y)` (preferring higher-level elevated zones on overlap). */
export function findZoneAtPoint(
  x: number,
  y: number,
  graph: FloorZoneGraph,
  preferredFloorLevel?: number
): FloorZoneNode {
  const matches = graph.zones.filter((z) => isPointInsideZone(x, y, z));

  if (matches.length === 0) {
    return graph.zones.find((z) => z.id === graph.rootZoneId) ?? graph.zones[0];
  }

  if (preferredFloorLevel !== undefined) {
    const exactLevel = matches.find((z) => z.floorLevel === preferredFloorLevel);
    if (exactLevel) return exactLevel;
  }

  return matches.sort(
    (a, b) => zoneElevationRank(b) - zoneElevationRank(a) || b.floorLevel - a.floorLevel
  )[0];
}

/** Evaluates continuous surface elevation across portals (ramps/stairs) and zone decks. */
export function getZoneGraphElevationAt(
  x: number,
  y: number,
  graph: FloorZoneGraph
): number {
  const zoneById = getTopologyZoneMap(graph);
  for (const p of graph.portals) {
    if (p.kind === 'archway') continue;
    const fromZ = zoneById.get(p.fromZoneId);
    const toZ = zoneById.get(p.toZoneId);
    if (!fromZ || !toZ) continue;
    const dx = p.toPoint.x - p.fromPoint.x;
    const dy = p.toPoint.y - p.fromPoint.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) continue;
    const len = Math.sqrt(lenSq);
    const ux = dx / len;
    const uy = dy / len;
    const rx = x - p.fromPoint.x;
    const ry = y - p.fromPoint.y;
    const along = rx * ux + ry * uy;
    const perp = Math.abs(rx * -uy + ry * ux);
    if (along >= 0 && along <= len && perp <= p.width * 0.5 + 8) {
      const t = Math.max(0, Math.min(1, along / len));
      return fromZ.elevationY + (toZ.elevationY - fromZ.elevationY) * t;
    }
  }
  return findZoneAtPoint(x, y, graph).elevationY;
}

/** Generates perimeter railing obstacles with gaps carved at connected portal edges. */
export function computeZonePortalObstacles(
  zones: readonly FloorZoneNode[],
  portals: readonly ZonePortal[]
): ObstacleRect[] {
  const thick = 10;
  const out: ObstacleRect[] = [];
  const gapForPortal = (p: ZonePortal, side: ZoneEdgeSide): { a: number; b: number } => {
    const mid =
      side === 'front' || side === 'back'
        ? (p.fromPoint.x + p.toPoint.x) * 0.5
        : (p.fromPoint.y + p.toPoint.y) * 0.5;
    return { a: mid - p.width * 0.5, b: mid + p.width * 0.5 };
  };

  for (const z of zones) {
    if (z.id === 'ground' || !z.hasRailing) continue;
    const linked = portals.filter((p) => p.fromZoneId === z.id || p.toZoneId === z.id);
    if (z.contour.length > 4) {
      for (let i = 0; i < z.contour.length; i++) {
        const [ax, ay] = z.contour[i];
        const [bx, by] = z.contour[(i + 1) % z.contour.length];
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        const nearPortal = linked.some((p) => {
          const px = (p.fromPoint.x + p.toPoint.x) * 0.5;
          const py = (p.fromPoint.y + p.toPoint.y) * 0.5;
          return Math.hypot(mx - px, my - py) <= p.width * 0.5 + 14;
        });
        if (nearPortal) continue;
        out.push({
          left: Math.min(ax, bx) - thick * 0.5,
          right: Math.max(ax, bx) + thick * 0.5,
          top: Math.min(ay, by) - thick * 0.5,
          bottom: Math.max(ay, by) + thick * 0.5,
        });
      }
      continue;
    }

    const { left, right, top, bottom } = z.bounds;
    const sides: ZoneEdgeSide[] = ['front', 'back', 'left', 'right'];
    for (const side of sides) {
      const gaps = linked.filter((p) => p.side === side).map((p) => gapForPortal(p, side));
      if (side === 'front' || side === 'back') {
        const yPos = side === 'front' ? bottom : top;
        for (const [sx, ex] of splitEdgeInterval(left, right, gaps)) {
          out.push({ left: sx, right: ex, top: yPos - thick * 0.5, bottom: yPos + thick * 0.5 });
        }
      } else {
        const xPos = side === 'left' ? left : right;
        for (const [sy, ey] of splitEdgeInterval(top, bottom, gaps)) {
          out.push({ left: xPos - thick * 0.5, right: xPos + thick * 0.5, top: sy, bottom: ey });
        }
      }
    }
  }
  return out;
}
