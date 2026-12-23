import type { TableSlot } from '../../types/game';
import type { FloorRoomSize } from '../../components/floor/floorCoords';
import {
  getTableObstacleRect,
  getTableServiceAnchor,
  resolveWalkableFloorPoint,
  type ObstacleRect,
} from '../floorPathfinding';
import { getBarGroupCenterX } from '../counterBarLogic';
import { isPointInPolygonRegion } from '../../utils/editor/polygonBoolean2d';
import type { FloorTopologyContext } from './topologyTypesAndMeta';
import {
  getElevatedPropObstacles,
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from './topologyElevationAndBuild';
import { findZoneAtPoint, getFloorZoneHoles } from './floorZoneGraphBuilder';
import type {
  FloorZoneGraph,
  FloorZoneNode,
  MultiLevelWaypoint,
  ZonePortal,
} from './floorZoneGraphTypes';
import { getTopologyZoneMap } from '../cache/pathfindingCache';

export interface MidClimbStairMatch {
  portal: ZonePortal;
  lowerZone: FloorZoneNode;
  upperZone: FloorZoneNode;
  lowerPoint: { x: number; y: number };
  upperPoint: { x: number; y: number };
}

export function filterSlotsForElevation(
  slots: TableSlot[],
  elevationY: number,
  topology?: FloorTopologyContext
): TableSlot[] {
  return slots.filter((sl) => Math.abs(resolveTableSurfaceElevationY(sl, topology) - elevationY) <= 20);
}

export function filterObstaclesForElevation(
  extraObstacles: ObstacleRect[],
  topology: FloorTopologyContext | undefined,
  elevationY: number
): ObstacleRect[] {
  return Math.abs(elevationY) <= 20
    ? [...extraObstacles, ...(topology?.solidObstacles ?? [])]
    : topology
    ? getElevatedPropObstacles(topology, elevationY)
    : [];
}

function zoneContainsPoint(x: number, y: number, z: FloorZoneNode): boolean {
  const holes = getFloorZoneHoles(z);
  if (z.contour.length >= 3) {
    return isPointInPolygonRegion(x, y, { contour: z.contour, holes });
  }
  return (
    x >= z.bounds.left &&
    x <= z.bounds.right &&
    y >= z.bounds.top &&
    y <= z.bounds.bottom
  );
}

export function findZoneByPointAndElevation(
  x: number,
  y: number,
  graph: FloorZoneGraph,
  targetElevationY?: number,
  preferredFloorLevel?: number
): FloorZoneNode {
  if (targetElevationY === undefined) return findZoneAtPoint(x, y, graph, preferredFloorLevel);
  const matches = graph.zones.filter((z) => zoneContainsPoint(x, y, z));
  if (matches.length > 0) {
    matches.sort(
      (a, b) =>
        Math.abs(a.elevationY - targetElevationY) - Math.abs(b.elevationY - targetElevationY)
    );
    if (Math.abs(matches[0].elevationY - targetElevationY) <= 24) return matches[0];
  }
  const cands = graph.zones.filter((z) => Math.abs(z.elevationY - targetElevationY) <= 24);
  if (cands.length > 0) {
    cands.sort(
      (a, b) =>
        Math.hypot(
          x - Math.max(a.bounds.left, Math.min(a.bounds.right, x)),
          y - Math.max(a.bounds.top, Math.min(a.bounds.bottom, y))
        ) -
        Math.hypot(
          x - Math.max(b.bounds.left, Math.min(b.bounds.right, x)),
          y - Math.max(b.bounds.top, Math.min(b.bounds.bottom, y))
        )
    );
    return cands[0];
  }
  return graph.zones.find((z) => z.id === graph.rootZoneId) ?? findZoneAtPoint(x, y, graph, preferredFloorLevel);
}

export function detectMidClimbStairPortal(
  x: number,
  y: number,
  elevationY: number,
  graph: FloorZoneGraph
): MidClimbStairMatch | null {
  if (Math.abs(elevationY) <= 4) return null;
  const zoneById = getTopologyZoneMap(graph);
  let best: { match: MidClimbStairMatch; perp: number } | null = null;
  for (const p of graph.portals) {
    if (p.kind === 'archway') continue;
    const fromZ = zoneById.get(p.fromZoneId);
    const toZ = zoneById.get(p.toZoneId);
    if (!fromZ || !toZ) continue;
    if (
      elevationY <= Math.min(fromZ.elevationY, toZ.elevationY) + 4 ||
      elevationY >= Math.max(fromZ.elevationY, toZ.elevationY) - 4
    ) {
      continue;
    }
    const dx = p.toPoint.x - p.fromPoint.x;
    const dy = p.toPoint.y - p.fromPoint.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) continue;
    const t = ((x - p.fromPoint.x) * dx + (y - p.fromPoint.y) * dy) / lenSq;
    const perp = Math.abs((x - p.fromPoint.x) * -dy + (y - p.fromPoint.y) * dx) / Math.sqrt(lenSq);
    if (t >= -0.25 && t <= 1.25 && perp <= Math.max(36, p.width * 0.5 + 24)) {
      const fromIsLower = fromZ.elevationY <= toZ.elevationY;
      const match: MidClimbStairMatch = {
        portal: p,
        lowerZone: fromIsLower ? fromZ : toZ,
        upperZone: fromIsLower ? toZ : fromZ,
        lowerPoint: fromIsLower ? p.fromPoint : p.toPoint,
        upperPoint: fromIsLower ? p.toPoint : p.fromPoint,
      };
      if (!best || perp < best.perp) best = { match, perp };
    }
  }
  return best?.match ?? null;
}

function zoneSegClear(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obs: ObstacleRect[],
  zone?: FloorZoneNode
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  if (zone && (zone.contour.length > 4 || getFloorZoneHoles(zone)?.length)) {
    const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 24));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!zoneContainsPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, zone)) return false;
    }
  }
  for (const r of obs) {
    if (Math.abs(y1 - y2) <= 1.5) {
      if (y1 > r.top && y1 < r.bottom && maxX > r.left && minX < r.right) return false;
    } else if (Math.abs(x1 - x2) <= 1.5) {
      if (x1 > r.left && x1 < r.right && maxY > r.top && minY < r.bottom) return false;
    } else {
      return false;
    }
  }
  return true;
}

export function computeElevatedZoneOrthogonalPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  zone: FloorZoneNode,
  levelSlots: TableSlot[],
  levelObstacles: ObstacleRect[],
  compactFront: boolean
): MultiLevelWaypoint[] {
  const padX = Math.min(8, Math.max(2, (zone.bounds.right - zone.bounds.left) * 0.12));
  const padY = Math.min(8, Math.max(2, (zone.bounds.bottom - zone.bounds.top) * 0.12));
  const minX = zone.bounds.left + padX;
  const maxX = zone.bounds.right - padX;
  const minY = zone.bounds.top + padY;
  const maxY = zone.bounds.bottom - padY;
  const sx = Math.max(minX, Math.min(maxX, fromX));
  const sy = Math.max(minY, Math.min(maxY, fromY));
  const tx = Math.max(minX, Math.min(maxX, toX));
  const ty = Math.max(minY, Math.min(maxY, toY));
  const wp = (x: number, y: number): MultiLevelWaypoint => ({
    x,
    y,
    elevationY: zone.elevationY,
    zoneId: zone.id,
  });
  if (Math.abs(tx - sx) + Math.abs(ty - sy) < 2) {
    return Math.abs(tx - fromX) + Math.abs(ty - fromY) >= 2 ? [wp(tx, ty)] : [];
  }

  const obs = [...levelSlots.map((sl) => getTableObstacleRect(sl, compactFront)), ...levelObstacles];
  if ((Math.abs(sx - tx) <= 1.5 || Math.abs(sy - ty) <= 1.5) && zoneSegClear(sx, sy, tx, ty, obs, zone)) {
    return [wp(tx, ty)];
  }
  if (zoneSegClear(sx, sy, tx, sy, obs, zone) && zoneSegClear(tx, sy, tx, ty, obs, zone)) {
    return [wp(tx, sy), wp(tx, ty)];
  }
  if (zoneSegClear(sx, sy, sx, ty, obs, zone) && zoneSegClear(sx, ty, tx, ty, obs, zone)) {
    return [wp(sx, ty), wp(tx, ty)];
  }

  const STEP = 12;
  const cols = Math.max(1, Math.floor((maxX - minX) / STEP) + 1);
  const rows = Math.max(1, Math.floor((maxY - minY) / STEP) + 1);
  const cx = (c: number) => Math.min(maxX, minX + c * STEP);
  const cy = (r: number) => Math.min(maxY, minY + r * STEP);
  const blocked = (x: number, y: number) =>
    !zoneContainsPoint(x, y, zone) ||
    obs.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom);
  const sc = Math.max(0, Math.min(cols - 1, Math.round((sx - minX) / STEP)));
  const sr = Math.max(0, Math.min(rows - 1, Math.round((sy - minY) / STEP)));
  const gc = Math.max(0, Math.min(cols - 1, Math.round((tx - minX) / STEP)));
  const gr = Math.max(0, Math.min(rows - 1, Math.round((ty - minY) / STEP)));
  const startIdx = sr * cols + sc;
  const goalIdx = gr * cols + gc;
  const parent = new Int32Array(cols * rows).fill(-1);
  const seen = new Uint8Array(cols * rows);
  const queue = [startIdx];
  seen[startIdx] = 1;
  let found = false;

  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi];
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const cr = Math.floor(cur / cols);
    const cc = cur % cols;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nc = cc + dc;
      const nr = cr + dr;
      const ni = nr * cols + nc;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || seen[ni] || (ni !== goalIdx && blocked(cx(nc), cy(nr)))) {
        continue;
      }
      seen[ni] = 1;
      parent[ni] = cur;
      queue.push(ni);
    }
  }
  if (!found) return [wp(tx, sy), wp(tx, ty)];
  const cells: MultiLevelWaypoint[] = [];
  for (let pIdx = goalIdx; pIdx !== -1 && pIdx !== startIdx; pIdx = parent[pIdx]) {
    cells.push(wp(cx(pIdx % cols), cy(Math.floor(pIdx / cols))));
  }
  cells.reverse();
  if (cells.length > 0 && Math.abs(cells[0].x - sx) > 0.5 && Math.abs(cells[0].y - sy) > 0.5) {
    cells.unshift(wp(cells[0].x, sy));
  }
  cells.push(wp(tx, ty));
  return cells;
}

export function getTableServiceAnchorAtElevation(
  fromX: number,
  fromY: number,
  targetSlot: TableSlot,
  allSlots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topology?: FloorTopologyContext
): { x: number; y: number } {
  const targetElev = resolveTableSurfaceElevationY(targetSlot, topology);
  const levelSlots = filterSlotsForElevation(allSlots, targetElev, topology);
  if (Math.abs(targetElev) > 20 && topology?.zoneGraph) {
    const zone = findZoneByPointAndElevation(targetSlot.x, targetSlot.y, topology.zoneGraph, targetElev);
    const rect = getTableObstacleRect(targetSlot, compactFront);
    const anchorX = targetSlot.tableVariant === 'COUNTER_BAR' ? getBarGroupCenterX(targetSlot) : targetSlot.x;
    const rawCands =
      targetSlot.tableVariant === 'COUNTER_BAR'
        ? [{ x: anchorX, y: rect.bottom + 8 }]
        : [
            { x: anchorX, y: rect.bottom + 8 },
            { x: anchorX, y: rect.top - 8 },
          ];
    const levelObs = [
      ...levelSlots.map((sl) => getTableObstacleRect(sl, compactFront)),
      ...filterObstaclesForElevation(extraObstacles, topology, targetElev),
    ];
    const valid = rawCands.filter(
      (pt) =>
        zoneContainsPoint(pt.x, pt.y, zone) &&
        !levelObs.some((r) => pt.x > r.left && pt.x < r.right && pt.y > r.top && pt.y < r.bottom)
    );
    const chosen = (valid.length > 0 ? valid : rawCands).sort(
      (a, b) =>
        Math.abs(a.x - fromX) + Math.abs(a.y - fromY) - (Math.abs(b.x - fromX) + Math.abs(b.y - fromY))
    )[0];
    if (zoneContainsPoint(chosen.x, chosen.y, zone)) return chosen;
    return {
      x: Math.max(zone.bounds.left + 8, Math.min(zone.bounds.right - 8, chosen.x)),
      y: Math.max(zone.bounds.top + 8, Math.min(zone.bounds.bottom - 8, chosen.y)),
    };
  }
  return getTableServiceAnchor(fromX, fromY, targetSlot, levelSlots, extraObstacles, roomSize, compactFront, topology);
}

export function resolveWalkableFloorPointAtElevation(
  x: number,
  y: number,
  allSlots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topology: FloorTopologyContext | undefined,
  targetElevationY: number
): { x: number; y: number; elevationY: number } | null {
  if (Math.abs(targetElevationY) <= 10 || !topology?.zoneGraph) {
    const pt = resolveWalkableFloorPoint(
      x,
      y,
      filterSlotsForElevation(allSlots, 0, topology),
      extraObstacles,
      roomSize,
      compactFront,
      topology
    );
    return pt ? { ...pt, elevationY: topology ? getFloorElevationAt(pt.x, pt.y, topology, false) : 0 } : null;
  }
  const zone = findZoneByPointAndElevation(x, y, topology.zoneGraph, targetElevationY);
  const cx = Math.max(zone.bounds.left + 10, Math.min(zone.bounds.right - 10, Math.round(x)));
  const cy = Math.max(zone.bounds.top + 10, Math.min(zone.bounds.bottom - 10, Math.round(y)));
  const levelObs = [
    ...filterSlotsForElevation(allSlots, zone.elevationY, topology).map((sl) => getTableObstacleRect(sl, compactFront)),
    ...filterObstaclesForElevation(extraObstacles, topology, zone.elevationY),
  ];
  const isFree = (px: number, py: number) =>
    zoneContainsPoint(px, py, zone) &&
    !levelObs.some((r) => px > r.left && px < r.right && py > r.top && py < r.bottom);
  if (isFree(cx, cy)) return { x: cx, y: cy, elevationY: zone.elevationY };
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (let gy = zone.bounds.top + 10; gy <= zone.bounds.bottom - 10; gy += 12) {
    for (let gx = zone.bounds.left + 10; gx <= zone.bounds.right - 10; gx += 12) {
      if (!isFree(gx, gy)) continue;
      const d = Math.hypot(gx - cx, gy - cy);
      if (d < bestD) {
        bestD = d;
        best = { x: gx, y: gy };
      }
    }
  }
  return best ? { ...best, elevationY: zone.elevationY } : null;
}
