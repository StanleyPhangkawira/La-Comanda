import type { TableSlot } from '../../types/game';
import type { FloorRoomSize } from '../../components/floor/floorCoords';
import { computeOrthogonalPath, type ObstacleRect } from '../floorPathfinding';
import type { FloorTopologyContext } from './topologyTypesAndMeta';
import {
  findZoneAtPoint,
  getZoneGraphElevationAt,
} from './floorZoneGraphBuilder';
import {
  FloorZoneGraph,
  FloorZoneNode,
  MultiLevelWaypoint,
  ZonePortal,
} from './floorZoneGraphTypes';

interface PortalStepEdge {
  portal: ZonePortal;
  entryPoint: { x: number; y: number };
  exitPoint: { x: number; y: number };
  entryZoneId: string;
  exitZoneId: string;
}

function resolvePortalEdgeCost(portal: ZonePortal, entryPt: { x: number; y: number }): number {
  const span = Math.hypot(
    portal.toPoint.x - portal.fromPoint.x,
    portal.toPoint.y - portal.fromPoint.y
  );
  const verticalPenalty = portal.kind === 'archway' ? 0 : portal.kind === 'ramp' ? 14 : 24;
  return (portal.cost ?? span + verticalPenalty) + Math.hypot(entryPt.x, entryPt.y) * 0.0001;
}

/**
 * Stage 1: Computes the shortest sequence of bidirectional `ZonePortal` hops between two zones
 * using Dijkstra over the connected `FloorZoneGraph`.
 */
export function findConnectedPortalPath(
  startZoneId: string,
  endZoneId: string,
  startPoint: { x: number; y: number },
  graph: FloorZoneGraph
): PortalStepEdge[] {
  if (startZoneId === endZoneId) return [];

  const zoneMap = new Map<string, FloorZoneNode>(graph.zones.map((z) => [z.id, z]));
  if (!zoneMap.has(startZoneId) || !zoneMap.has(endZoneId)) return [];

  const dist = new Map<string, number>([[startZoneId, 0]]);
  const prev = new Map<string, { prevZoneId: string; edge: PortalStepEdge }>();
  const visited = new Set<string>();
  const lastPosByZone = new Map<string, { x: number; y: number }>([[startZoneId, startPoint]]);

  while (true) {
    let bestZone: string | null = null;
    let bestDist = Infinity;
    for (const [zid, d] of dist.entries()) {
      if (!visited.has(zid) && d < bestDist) {
        bestDist = d;
        bestZone = zid;
      }
    }
    if (!bestZone || bestZone === endZoneId) break;
    visited.add(bestZone);

    const curPos = lastPosByZone.get(bestZone) ?? startPoint;

    for (const p of graph.portals) {
      let nextZoneId: string | null = null;
      let entryPoint: { x: number; y: number } | null = null;
      let exitPoint: { x: number; y: number } | null = null;
      if (p.fromZoneId === bestZone) {
        nextZoneId = p.toZoneId;
        entryPoint = p.fromPoint;
        exitPoint = p.toPoint;
      } else if (p.toZoneId === bestZone) {
        nextZoneId = p.fromZoneId;
        entryPoint = p.toPoint;
        exitPoint = p.fromPoint;
      }
      if (!nextZoneId || !entryPoint || !exitPoint || visited.has(nextZoneId)) continue;

      const approachDist = Math.hypot(entryPoint.x - curPos.x, entryPoint.y - curPos.y);
      const edgeCost = resolvePortalEdgeCost(p, entryPoint);
      const candDist = bestDist + approachDist + edgeCost;
      if (candDist < (dist.get(nextZoneId) ?? Infinity)) {
        dist.set(nextZoneId, candDist);
        lastPosByZone.set(nextZoneId, exitPoint);
        prev.set(nextZoneId, {
          prevZoneId: bestZone,
          edge: {
            portal: p,
            entryPoint,
            exitPoint,
            entryZoneId: bestZone,
            exitZoneId: nextZoneId,
          },
        });
      }
    }
  }

  const out: PortalStepEdge[] = [];
  let cursor = endZoneId;
  while (cursor !== startZoneId) {
    const step = prev.get(cursor);
    if (!step) return [];
    out.push(step.edge);
    cursor = step.prevZoneId;
  }
  return out.reverse();
}

function appendInterpolatedPortalCrossing(
  out: MultiLevelWaypoint[],
  edge: PortalStepEdge,
  graph: FloorZoneGraph
): void {
  const zoneById = new Map(graph.zones.map((z) => [z.id, z]));
  const startElev = zoneById.get(edge.entryZoneId)?.elevationY ?? 0;
  const endElev = zoneById.get(edge.exitZoneId)?.elevationY ?? 0;

  if (edge.portal.kind === 'archway' || Math.abs(endElev - startElev) < 2) {
    out.push({
      x: edge.exitPoint.x,
      y: edge.exitPoint.y,
      elevationY: endElev,
      zoneId: edge.exitZoneId,
      portalId: edge.portal.id,
    });
    return;
  }

  const samples = 4;
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    out.push({
      x: edge.entryPoint.x + (edge.exitPoint.x - edge.entryPoint.x) * t,
      y: edge.entryPoint.y + (edge.exitPoint.y - edge.entryPoint.y) * t,
      elevationY: startElev + (endElev - startElev) * t,
      zoneId: t < 0.5 ? edge.entryZoneId : edge.exitZoneId,
      portalId: edge.portal.id,
    });
  }
}

/**
 * 2-stage multi-level pathfinder:
 * 1) Finds the optimal portal route across zones in `FloorZoneGraph`.
 * 2) Runs `computeOrthogonalPath` per zone and smoothly interpolates `elevationY` along
 * stairs and ramps so characters never teleport heights or walk through railings.
 */
export function computeMultiLevelPath(params: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  graph: FloorZoneGraph;
  slots: TableSlot[];
  extraObstacles?: ObstacleRect[];
  roomSize?: FloorRoomSize;
  compactFront?: boolean;
  topology?: FloorTopologyContext;
  fromFloorLevel?: number;
  toFloorLevel?: number;
}): MultiLevelWaypoint[] {
  const {
    fromX,
    fromY,
    toX,
    toY,
    graph,
    slots,
    extraObstacles = [],
    roomSize = 'STANDARD',
    compactFront = false,
    topology,
    fromFloorLevel,
    toFloorLevel,
  } = params;

  const startZone = findZoneAtPoint(fromX, fromY, graph, fromFloorLevel);
  const endZone = findZoneAtPoint(toX, toY, graph, toFloorLevel);
  const portalHops = findConnectedPortalPath(
    startZone.id,
    endZone.id,
    { x: fromX, y: fromY },
    graph
  );

  const out: MultiLevelWaypoint[] = [];
  let curX = fromX;
  let curY = fromY;
  let curZoneId = startZone.id;

  const pushSegment = (tx: number, ty: number, zoneId: string) => {
    const ortho = computeOrthogonalPath(
      curX,
      curY,
      tx,
      ty,
      slots,
      extraObstacles,
      roomSize,
      compactFront,
      topology
    );
    for (const wp of ortho) {
      out.push({
        x: wp.x,
        y: wp.y,
        elevationY: getZoneGraphElevationAt(wp.x, wp.y, graph),
        zoneId,
      });
    }
    curX = tx;
    curY = ty;
  };

  for (const hop of portalHops) {
    pushSegment(hop.entryPoint.x, hop.entryPoint.y, curZoneId);
    appendInterpolatedPortalCrossing(out, hop, graph);
    curX = hop.exitPoint.x;
    curY = hop.exitPoint.y;
    curZoneId = hop.exitZoneId;
  }

  pushSegment(toX, toY, endZone.id);
  return out;
}
