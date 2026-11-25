import type { ObstacleRect } from '../floorPathfinding';
import {
  FloorTierZone,
  FloorTopologyContext,
  isPointInsidePolygon,
  StairPortal,
} from './topologyTypesAndMeta';
import {
  FloorZoneGraph,
  FloorZoneNode,
  ZoneEdgeSide,
  ZonePortal,
} from './floorZoneGraphTypes';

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
): { zone: FloorZoneNode; portals: ZonePortal[] } {
  const left = tier.x - tier.w * 0.5;
  const right = tier.x + tier.w * 0.5;
  const top = tier.y - tier.d * 0.5;
  const bottom = tier.y + tier.d * 0.5;
  const floorLevel = tier.elevation > 22 ? 1 : tier.elevation < -8 ? -1 : 0;

  const zone: FloorZoneNode = {
    id: tier.id,
    label: tier.id,
    floorLevel,
    elevationY: tier.elevation,
    bounds: { left, right, top, bottom },
    contour: [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ],
    hasRailing: tier.hasRailing,
    hasSteps: tier.hasSteps,
  };

  const portals: ZonePortal[] = tier.stairPortals.map((sp) => {
    const pts = getStairOuterAndInnerPoints(sp);
    return {
      id: sp.id,
      kind: 'stair',
      fromZoneId: sp.fromZoneId ?? rootZoneId,
      toZoneId: tier.id,
      side: sp.side,
      fromPoint: pts.outer,
      toPoint: pts.inner,
      width: sp.width,
      runLength: sp.runLength,
    };
  });

  return { zone, portals };
}

/**
 * Builds a connected `FloorZoneGraph` losslessly from any `FloorTopologyContext`, merging
 * legacy ground/split-level tiers cleanly with custom multi-floor zones and portals.
 */
export function buildFloorZoneGraphFromTopology(
  topology: Pick<FloorTopologyContext, 'leftX' | 'rightX' | 'topY' | 'botY' | 'contour' | 'tiers'>,
  customZones: readonly FloorZoneNode[] = [],
  customPortals: readonly ZonePortal[] = []
): FloorZoneGraph {
  const rootZoneId = 'ground';
  const rootZone: FloorZoneNode = {
    id: rootZoneId,
    label: 'Ground Floor',
    floorLevel: 0,
    elevationY: 0,
    bounds: {
      left: topology.leftX,
      right: topology.rightX,
      top: topology.topY,
      bottom: topology.botY,
    },
    contour: topology.contour,
  };

  const zonesById = new Map<string, FloorZoneNode>([[rootZoneId, rootZone]]);
  const portals: ZonePortal[] = [];

  for (const tier of topology.tiers) {
    const converted = convertTierToZoneAndPortals(tier, rootZoneId);
    zonesById.set(converted.zone.id, converted.zone);
    for (const portal of converted.portals) {
      const clampedFrom = {
        x: Math.max(topology.leftX + 18, Math.min(topology.rightX - 18, portal.fromPoint.x)),
        y: Math.max(topology.topY + 18, Math.min(topology.botY - 18, portal.fromPoint.y)),
      };
      portals.push({ ...portal, fromPoint: clampedFrom });
    }
  }

  for (const cz of customZones) {
    zonesById.set(cz.id, cz);
  }
  const seenPortals = new Set(portals.map((p) => p.id));
  for (const cp of customPortals) {
    if (!seenPortals.has(cp.id)) {
      seenPortals.add(cp.id);
      portals.push(cp);
    }
  }

  return {
    zones: Array.from(zonesById.values()),
    portals,
    rootZoneId,
  };
}

/** Resolves which `FloorZoneNode` contains `(x, y)` (preferring higher-level elevated zones on overlap). */
export function findZoneAtPoint(
  x: number,
  y: number,
  graph: FloorZoneGraph,
  preferredFloorLevel?: number
): FloorZoneNode {
  const matches = graph.zones.filter((z) => {
    if (z.contour.length >= 3) {
      return isPointInsidePolygon(x, y, z.contour);
    }
    return x >= z.bounds.left && x <= z.bounds.right && y >= z.bounds.top && y <= z.bounds.bottom;
  });

  if (matches.length === 0) {
    return graph.zones.find((z) => z.id === graph.rootZoneId) ?? graph.zones[0];
  }

  if (preferredFloorLevel !== undefined) {
    const exactLevel = matches.find((z) => z.floorLevel === preferredFloorLevel);
    if (exactLevel) return exactLevel;
  }

  return matches.sort(
    (a, b) =>
      Math.abs(b.elevationY) - Math.abs(a.elevationY) || b.floorLevel - a.floorLevel
  )[0];
}

/** Evaluates continuous surface elevation across portals (ramps/stairs) and zone decks. */
export function getZoneGraphElevationAt(
  x: number,
  y: number,
  graph: FloorZoneGraph
): number {
  const zoneById = new Map(graph.zones.map((z) => [z.id, z]));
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
    const mid = side === 'front' || side === 'back' ? (p.fromPoint.x + p.toPoint.x) * 0.5 : (p.fromPoint.y + p.toPoint.y) * 0.5;
    return { a: mid - p.width * 0.5, b: mid + p.width * 0.5 };
  };

  for (const z of zones) {
    if (z.id === 'ground' || (!z.hasRailing && !z.hasSteps && Math.abs(z.elevationY) <= 10)) continue;
    const { left, right, top, bottom } = z.bounds;
    const linked = portals.filter((p) => p.fromZoneId === z.id || p.toZoneId === z.id);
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
