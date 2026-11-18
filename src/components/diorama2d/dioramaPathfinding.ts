import { ServerWaypoint, TableSlot } from '../../types/game';
import {
  computeOrthogonalPath,
  getTableServiceAnchor,
  ObstacleRect,
  resolveWalkableFloorPoint,
  TAKEOUT_STATIONS_OBSTACLE,
} from '../../engine/floorPathfinding';
import { DioramaRoomSize } from './dioramaPerspective';

const STANDARD_EXTRA_OBSTACLES: ObstacleRect[] = [
  TAKEOUT_STATIONS_OBSTACLE,
  { left: 394, right: 482, top: 638, bottom: 718 }, // Vinyl station
];

const EXPANDED_EXTRA_OBSTACLES: ObstacleRect[] = [
  { left: 342, right: 898, top: 706, bottom: 802 }, // Vinyl, Packaging, Phone stations
  { left: 168, right: 254, top: 768, bottom: 846 }, // Stylist zone
];

function getTableObstacleRect(sl: TableSlot): ObstacleRect {
  const halfW = sl.capacity === 6 ? 142 : sl.capacity === 4 ? 140 : 132;
  const topH = sl.capacity === 6 ? 70 : sl.capacity === 4 ? 64 : 52;
  const bottomH = sl.capacity === 6 ? 84 : sl.capacity === 4 ? 80 : 68;
  return {
    left: sl.x - halfW,
    right: sl.x + halfW,
    top: sl.y - topH,
    bottom: sl.y + bottomH,
  };
}

function getBoundsForSize(roomSize: DioramaRoomSize) {
  if (roomSize === 'EXPANDED') {
    return { MIN_X: 76, MAX_X: 1260, MIN_Y: 26, MAX_Y: 824 };
  }
  return { MIN_X: 192, MAX_X: 1136, MIN_Y: 82, MAX_Y: 770 };
}

function isPointBlocked(
  x: number,
  y: number,
  obstacles: ObstacleRect[],
  bounds: { MIN_X: number; MAX_X: number; MIN_Y: number; MAX_Y: number }
): boolean {
  if (x < bounds.MIN_X || x > bounds.MAX_X || y < bounds.MIN_Y || y > bounds.MAX_Y) {
    return true;
  }
  for (const r of obstacles) {
    if (x > r.left && x < r.right && y > r.top && y < r.bottom) {
      return true;
    }
  }
  return false;
}

function isOrthogonalSegmentClear(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: ObstacleRect[]
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const EPS = 1.5;

  for (const r of obstacles) {
    if (Math.abs(y1 - y2) <= EPS) {
      if (y1 > r.top && y1 < r.bottom && maxX > r.left && minX < r.right) return false;
    } else if (Math.abs(x1 - x2) <= EPS) {
      if (x1 > r.left && x1 < r.right && maxY > r.top && minY < r.bottom) return false;
    } else {
      return false;
    }
  }
  return true;
}

function simplifyOrthogonalWaypoints(
  fromX: number,
  fromY: number,
  raw: ServerWaypoint[]
): ServerWaypoint[] {
  const EPS = 1.5;
  const pts = [{ x: fromX, y: fromY }, ...raw];
  const deduped: ServerWaypoint[] = [];
  for (const p of pts) {
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.abs(p.x - prev.x) > EPS || Math.abs(p.y - prev.y) > EPS) {
      deduped.push({ x: p.x, y: p.y });
    }
  }

  const simplified: ServerWaypoint[] = [];
  for (let i = 0; i < deduped.length; i++) {
    const curr = deduped[i];
    if (simplified.length >= 2) {
      const a = simplified[simplified.length - 2];
      const b = simplified[simplified.length - 1];
      const sameX = Math.abs(a.x - b.x) <= EPS && Math.abs(b.x - curr.x) <= EPS;
      const sameY = Math.abs(a.y - b.y) <= EPS && Math.abs(b.y - curr.y) <= EPS;
      if (sameX || sameY) {
        simplified[simplified.length - 1] = curr;
        continue;
      }
    }
    simplified.push(curr);
  }

  return simplified.slice(1);
}

/**
 * Resolves a table click in Diorama mode to the exact obstacle-free table service anchor
 * (directly above or below table center) matching gameplay rules.
 */
export function resolveDioramaTableAnchor(
  fromX: number,
  fromY: number,
  targetSlot: TableSlot,
  allSlots: TableSlot[],
  roomSize: DioramaRoomSize
): { x: number; y: number } {
  if (roomSize === 'STANDARD') {
    return getTableServiceAnchor(
      fromX,
      fromY,
      targetSlot,
      allSlots,
      STANDARD_EXTRA_OBSTACLES
    );
  }

  const bounds = getBoundsForSize('EXPANDED');
  const obstacles = [...allSlots.map(getTableObstacleRect), ...EXPANDED_EXTRA_OBSTACLES];
  const rect = getTableObstacleRect(targetSlot);
  const pad = 14;
  const candidates = [
    { x: targetSlot.x, y: rect.bottom + pad },
    { x: targetSlot.x, y: rect.top - pad },
  ].filter((pt) => !isPointBlocked(pt.x, pt.y, obstacles, bounds));

  if (candidates.length === 0) {
    return { x: targetSlot.x, y: rect.bottom + pad };
  }
  candidates.sort(
    (a, b) =>
      Math.abs(a.x - fromX) +
      Math.abs(a.y - fromY) -
      (Math.abs(b.x - fromX) + Math.abs(b.y - fromY))
  );
  return candidates[0];
}

/**
 * Resolves a free floor click in Diorama mode to an obstacle-free walkable coordinate,
 * snapping outside table/chair/station hitboxes or returning null if outside the dining floor.
 */
export function resolveDioramaFloorPoint(
  x: number,
  y: number,
  allSlots: TableSlot[],
  roomSize: DioramaRoomSize
): { x: number; y: number } | null {
  if (roomSize === 'STANDARD') {
    return resolveWalkableFloorPoint(x, y, allSlots, STANDARD_EXTRA_OBSTACLES);
  }

  if (x < 50 || x > 1280 || y < 16 || y > 848) return null;
  const bounds = getBoundsForSize('EXPANDED');
  const cx = Math.max(bounds.MIN_X, Math.min(bounds.MAX_X, Math.round(x)));
  const cy = Math.max(bounds.MIN_Y, Math.min(bounds.MAX_Y, Math.round(y)));
  const obstacles = [...allSlots.map(getTableObstacleRect), ...EXPANDED_EXTRA_OBSTACLES];

  if (!isPointBlocked(cx, cy, obstacles, bounds)) {
    return { x: cx, y: cy };
  }

  const STEP = 18;
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (let gy = bounds.MIN_Y; gy <= bounds.MAX_Y; gy += STEP) {
    for (let gx = bounds.MIN_X; gx <= bounds.MAX_X; gx += STEP) {
      if (isPointBlocked(gx, gy, obstacles, bounds)) continue;
      const dist = Math.hypot(gx - cx, gy - cy);
      if (dist <= 165 && dist < bestDist) {
        bestDist = dist;
        best = { x: gx, y: gy };
      }
    }
  }
  return best;
}

/**
 * Computes a strictly orthogonal, obstacle-free waypoint path around all tables, chairs,
 * customers, and floor stations. Uses the live campaign pathfinder in STANDARD mode and
 * mirrors the exact same turn-penalized orthogonal Dijkstra in EXPANDED mode.
 */
export function computeDioramaServerPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  slots: TableSlot[],
  roomSize: DioramaRoomSize
): ServerWaypoint[] {
  if (roomSize === 'STANDARD') {
    return computeOrthogonalPath(
      fromX,
      fromY,
      toX,
      toY,
      slots,
      STANDARD_EXTRA_OBSTACLES
    );
  }

  const EPS = 2;
  if (Math.abs(toX - fromX) + Math.abs(toY - fromY) < EPS) return [];

  const bounds = getBoundsForSize('EXPANDED');
  const obstacles = [...slots.map(getTableObstacleRect), ...EXPANDED_EXTRA_OBSTACLES];

  if (
    (Math.abs(fromX - toX) <= EPS || Math.abs(fromY - toY) <= EPS) &&
    isOrthogonalSegmentClear(fromX, fromY, toX, toY, obstacles)
  ) {
    return [{ x: toX, y: toY }];
  }

  const hvClear =
    isOrthogonalSegmentClear(fromX, fromY, toX, fromY, obstacles) &&
    isOrthogonalSegmentClear(toX, fromY, toX, toY, obstacles);
  const vhClear =
    isOrthogonalSegmentClear(fromX, fromY, fromX, toY, obstacles) &&
    isOrthogonalSegmentClear(fromX, toY, toX, toY, obstacles);

  if (hvClear) {
    return simplifyOrthogonalWaypoints(fromX, fromY, [
      { x: toX, y: fromY },
      { x: toX, y: toY },
    ]);
  }
  if (vhClear) {
    return simplifyOrthogonalWaypoints(fromX, fromY, [
      { x: fromX, y: toY },
      { x: toX, y: toY },
    ]);
  }

  const STEP = 18;
  const COLS = Math.floor((bounds.MAX_X - bounds.MIN_X) / STEP) + 1;
  const ROWS = Math.floor((bounds.MAX_Y - bounds.MIN_Y) / STEP) + 1;

  const cellX = (c: number) => bounds.MIN_X + c * STEP;
  const cellY = (r: number) => bounds.MIN_Y + r * STEP;
  const clampCol = (x: number) =>
    Math.max(0, Math.min(COLS - 1, Math.round((x - bounds.MIN_X) / STEP)));
  const clampRow = (y: number) =>
    Math.max(0, Math.min(ROWS - 1, Math.round((y - bounds.MIN_Y) / STEP)));

  const blocked = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isPointBlocked(cellX(c), cellY(r), obstacles, bounds)) {
        blocked[r * COLS + c] = 1;
      }
    }
  }

  const findNearestFreeCell = (targetX: number, targetY: number) => {
    const baseC = clampCol(targetX);
    const baseR = clampRow(targetY);
    if (!blocked[baseR * COLS + baseC]) return { c: baseC, r: baseR };
    let best = { c: baseC, r: baseR };
    let bestD = Infinity;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (blocked[r * COLS + c]) continue;
        const d = Math.abs(cellX(c) - targetX) + Math.abs(cellY(r) - targetY);
        if (d < bestD) {
          bestD = d;
          best = { c, r };
        }
      }
    }
    return best;
  };

  const startCell = findNearestFreeCell(fromX, fromY);
  const goalCell = findNearestFreeCell(toX, toY);

  const totalStates = COLS * ROWS * 4;
  const dist = new Float64Array(totalStates).fill(Infinity);
  const parent = new Int32Array(totalStates).fill(-1);
  const queue: number[] = [];

  for (let d = 0; d < 4; d++) {
    const sIdx = (startCell.r * COLS + startCell.c) * 4 + d;
    dist[sIdx] = 0;
    queue.push(sIdx);
  }

  const dirs = [
    { dc: 1, dr: 0 },
    { dc: -1, dr: 0 },
    { dc: 0, dr: 1 },
    { dc: 0, dr: -1 },
  ];

  let goalState = -1;
  while (queue.length > 0) {
    let bestPos = 0;
    for (let i = 1; i < queue.length; i++) {
      if (dist[queue[i]] < dist[queue[bestPos]]) bestPos = i;
    }
    const currState = queue.splice(bestPos, 1)[0];
    const currCell = Math.floor(currState / 4);
    const currDir = currState % 4;
    const r = Math.floor(currCell / COLS);
    const c = currCell % COLS;

    if (c === goalCell.c && r === goalCell.r) {
      goalState = currState;
      break;
    }

    const currCost = dist[currState];
    for (let nd = 0; nd < 4; nd++) {
      const nc = c + dirs[nd].dc;
      const nr = r + dirs[nd].dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (blocked[nr * COLS + nc]) continue;
      if (
        !isOrthogonalSegmentClear(cellX(c), cellY(r), cellX(nc), cellY(nr), obstacles)
      ) {
        continue;
      }

      const turnPenalty = nd === currDir ? 0 : 0.45;
      const nextCost = currCost + 1 + turnPenalty;
      const nextState = (nr * COLS + nc) * 4 + nd;
      if (nextCost < dist[nextState]) {
        dist[nextState] = nextCost;
        parent[nextState] = currState;
        queue.push(nextState);
      }
    }
  }

  const rawPoints: ServerWaypoint[] = [];
  if (goalState !== -1) {
    const cellCoords: ServerWaypoint[] = [];
    let s = goalState;
    while (s !== -1) {
      const cell = Math.floor(s / 4);
      const r = Math.floor(cell / COLS);
      const c = cell % COLS;
      cellCoords.push({ x: cellX(c), y: cellY(r) });
      s = parent[s];
    }
    cellCoords.reverse();

    const first = cellCoords[0];
    if (first && Math.abs(first.x - fromX) > 0.5 && Math.abs(first.y - fromY) > 0.5) {
      if (isOrthogonalSegmentClear(fromX, fromY, first.x, fromY, obstacles)) {
        rawPoints.push({ x: first.x, y: fromY });
      } else {
        rawPoints.push({ x: fromX, y: first.y });
      }
    }
    rawPoints.push(...cellCoords);
    const last = cellCoords[cellCoords.length - 1];
    if (last && Math.abs(last.x - toX) > 0.5 && Math.abs(last.y - toY) > 0.5) {
      if (isOrthogonalSegmentClear(last.x, last.y, toX, last.y, obstacles)) {
        rawPoints.push({ x: toX, y: last.y });
      } else {
        rawPoints.push({ x: last.x, y: toY });
      }
    }
    rawPoints.push({ x: toX, y: toY });
  } else {
    rawPoints.push({ x: fromX, y: 45 }, { x: toX, y: 45 }, { x: toX, y: toY });
  }

  return simplifyOrthogonalWaypoints(fromX, fromY, rawPoints);
}
