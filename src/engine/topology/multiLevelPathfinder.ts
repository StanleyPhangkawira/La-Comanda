import type { TableSlot } from '../../types/game';
import type { FloorRoomSize } from '../../components/floor/floorCoords';
import { computeOrthogonalPath, type ObstacleRect } from '../floorPathfinding';
import type { FloorTopologyContext } from './topologyTypesAndMeta';
import {
  FloorZoneGraph,
  FloorZoneNode,
  MultiLevelWaypoint,
  ZonePortal,
} from './floorZoneGraphTypes';
import { getTopologyZoneMap } from '../cache/pathfindingCache';
import {
  computeElevatedZoneOrthogonalPath,
  detectMidClimbStairPortal,
  filterObstaclesForElevation,
  filterSlotsForElevation,
  findZoneByPointAndElevation,
} from './stairPortalRouting';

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

  const zoneMap = getTopologyZoneMap(graph);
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
  zoneById: Map<string, FloorZoneNode>
): void {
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

function appendMidClimbFinish(
  out: MultiLevelWaypoint[],
  fromX: number,
  fromY: number,
  fromElev: number,
  targetPt: { x: number; y: number },
  targetZone: FloorZoneNode,
  portalId: string
): void {
  const samples = 2;
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    out.push({
      x: fromX + (targetPt.x - fromX) * t,
      y: fromY + (targetPt.y - fromY) * t,
      elevationY: fromElev + (targetZone.elevationY - fromElev) * t,
      zoneId: targetZone.id,
      portalId,
    });
  }
}

/**
 * 2-stage multi-level pathfinder:
 * 1) Resolves mid-climb stair interruption or finds the optimal portal route in `FloorZoneGraph`.
 * 2) Filters tables/props per elevation level, constrains elevated zone walks inside zone bounds,
 *    and linearly interpolates `elevationY` along stairs/ramps with zero vertical jumps.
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
  fromElevationY?: number;
  toElevationY?: number;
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
    fromElevationY,
    toElevationY,
  } = params;

  const zoneById = getTopologyZoneMap(graph);
  const endZone = findZoneByPointAndElevation(toX, toY, graph, toElevationY, toFloorLevel);

  const out: MultiLevelWaypoint[] = [];
  let curX = fromX;
  let curY = fromY;
  let curZone: FloorZoneNode;

  const midClimb =
    fromElevationY !== undefined
      ? detectMidClimbStairPortal(fromX, fromY, fromElevationY, graph)
      : null;

  if (midClimb) {
    if (endZone.id === midClimb.upperZone.id) {
      appendMidClimbFinish(
        out,
        fromX,
        fromY,
        fromElevationY!,
        midClimb.upperPoint,
        midClimb.upperZone,
        midClimb.portal.id
      );
      curX = midClimb.upperPoint.x;
      curY = midClimb.upperPoint.y;
      curZone = midClimb.upperZone;
    } else {
      appendMidClimbFinish(
        out,
        fromX,
        fromY,
        fromElevationY!,
        midClimb.lowerPoint,
        midClimb.lowerZone,
        midClimb.portal.id
      );
      curX = midClimb.lowerPoint.x;
      curY = midClimb.lowerPoint.y;
      curZone = midClimb.lowerZone;
    }
  } else {
    curZone = findZoneByPointAndElevation(fromX, fromY, graph, fromElevationY, fromFloorLevel);
  }

  const pushSegment = (tx: number, ty: number, zoneId: string) => {
    const zone = zoneById.get(zoneId);
    const zoneElev = zone?.elevationY ?? 0;
    const levelSlots = filterSlotsForElevation(slots, zoneElev, topology);
    const levelObs = filterObstaclesForElevation(extraObstacles, topology, zoneElev);

    if (zone && zone.id !== graph.rootZoneId) {
      out.push(
        ...computeElevatedZoneOrthogonalPath(
          curX,
          curY,
          tx,
          ty,
          zone,
          levelSlots,
          levelObs,
          compactFront
        )
      );
    } else {
      const ortho = computeOrthogonalPath(
        curX,
        curY,
        tx,
        ty,
        levelSlots,
        levelObs,
        roomSize,
        compactFront,
        topology
      );
      for (const wp of ortho) {
        out.push({
          x: wp.x,
          y: wp.y,
          elevationY: zoneElev,
          zoneId,
        });
      }
    }
    curX = tx;
    curY = ty;
  };

  const portalHops = findConnectedPortalPath(
    curZone.id,
    endZone.id,
    { x: curX, y: curY },
    graph
  );
  let activeZoneId = curZone.id;
  for (const hop of portalHops) {
    pushSegment(hop.entryPoint.x, hop.entryPoint.y, activeZoneId);
    appendInterpolatedPortalCrossing(out, hop, zoneById);
    curX = hop.exitPoint.x;
    curY = hop.exitPoint.y;
    activeZoneId = hop.exitZoneId;
  }

  pushSegment(toX, toY, endZone.id);
  return out;
}
