import { FloorRoomSize } from '../components/floor/floorCoords';
import { ServerWaypoint, TableSlot } from '../types/game';
import {
  buildFloorTopologyContext,
  FloorTopologyContext,
  isPointInsidePolygon,
} from './floorTopology';
import { getEffectiveFloorWalkBounds } from './topology/topologyTypesAndMeta';
import { getTableSlotObstacleRect } from './worldMechanics';
import { getBarGroupCenterX } from './counterBarLogic';
import {
  acquireDijkstraScratch,
  buildNavGridSignature,
  getCachedRoute,
  getOrBakeNavGrid,
  setCachedRoute,
} from './cache/pathfindingCache';

export interface ObstacleRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const TAKEOUT_STATIONS_OBSTACLE: ObstacleRect = {
  left: 520,
  right: 850,
  top: 640,
  bottom: 726,
};

export function getTableObstacleRect(sl: TableSlot, compactFront = false): ObstacleRect {
  return getTableSlotObstacleRect(sl, compactFront);
}

function isPointBlocked(
  x: number,
  y: number,
  obstacles: ObstacleRect[],
  roomSize: FloorRoomSize = 'STANDARD',
  topology?: FloorTopologyContext
): boolean {
  const wb = getEffectiveFloorWalkBounds(roomSize, topology);
  if (x < wb.walkMinX || x > wb.walkMaxX || y < wb.walkMinY || y > wb.walkMaxY) {
    return true;
  }
  if (topology && wb.enforcePolygon && !isPointInsidePolygon(x, y, topology.contour)) {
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
  obstacles: ObstacleRect[],
  topology?: FloorTopologyContext
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const EPS = 1.5;

  if (topology && (topology.roomShape !== 'RECT' || topology.contour.length > 4)) {
    const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 36));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (!isPointInsidePolygon(px, py, topology.contour)) return false;
    }
  }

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

/**
 * Picks the closest unblocked spot directly above or directly below a target table's
 * horizontal center (outside its full chair+customer+table hitbox) so the server
 * never stops at the left/right sides or diagonal corners.
 */
export function getTableServiceAnchor(
  fromX: number,
  fromY: number,
  targetSlot: TableSlot,
  allSlots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topologyOverride?: FloorTopologyContext
): { x: number; y: number } {
  const topology = topologyOverride ?? buildFloorTopologyContext(roomSize);
  const obstacles = [
    ...allSlots.map((sl) => getTableObstacleRect(sl, compactFront)),
    ...extraObstacles,
    ...topology.solidObstacles,
  ];
  const rect = getTableObstacleRect(targetSlot, compactFront);
  const pad = 8;

  const anchorX =
    targetSlot.tableVariant === 'COUNTER_BAR'
      ? getBarGroupCenterX(targetSlot)
      : targetSlot.x;
  const rawCandidates =
    targetSlot.tableVariant === 'COUNTER_BAR'
      ? [{ x: anchorX, y: rect.bottom + pad }]
      : [
          { x: anchorX, y: rect.bottom + pad },
          { x: anchorX, y: rect.top - pad },
        ];
  const candidates = rawCandidates.filter(
    (pt) => !isPointBlocked(pt.x, pt.y, obstacles, roomSize, topology)
  );

  if (candidates.length === 0) {
    return { x: anchorX, y: rect.bottom + pad };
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
 * Resolves a free dining-floor click into a valid obstacle-free destination inside the
 * server's walkable bounds, returning null for clicks outside the open dining floor.
 */
export function resolveWalkableFloorPoint(
  x: number,
  y: number,
  allSlots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topologyOverride?: FloorTopologyContext
): { x: number; y: number } | null {
  const topology = topologyOverride ?? buildFloorTopologyContext(roomSize);
  const wb = getEffectiveFloorWalkBounds(roomSize, topology);
  if (
    x < wb.clickMinX ||
    x > wb.clickMaxX ||
    y < wb.clickMinY ||
    y > wb.clickMaxY
  ) {
    return null;
  }

  const MIN_X = wb.walkMinX;
  const MAX_X = wb.walkMaxX;
  const MIN_Y = wb.walkMinY;
  const MAX_Y = wb.walkMaxY - 4;
  const cx = Math.max(MIN_X, Math.min(MAX_X, Math.round(x)));
  const cy = Math.max(MIN_Y, Math.min(MAX_Y, Math.round(y)));

  const obstacles = [
    ...allSlots.map((sl) => getTableObstacleRect(sl, compactFront)),
    ...extraObstacles,
    ...topology.solidObstacles,
  ];
  if (!isPointBlocked(cx, cy, obstacles, roomSize, topology)) {
    return { x: cx, y: cy };
  }

  const STEP = 12;
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (let gy = MIN_Y; gy <= MAX_Y; gy += STEP) {
    for (let gx = MIN_X; gx <= MAX_X; gx += STEP) {
      if (isPointBlocked(gx, gy, obstacles, roomSize, topology)) continue;
      const dist = Math.hypot(gx - cx, gy - cy);
      if (dist <= 160 && dist < bestDist) {
        bestDist = dist;
        best = { x: gx, y: gy };
      }
    }
  }
  return best;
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
 * Full-hitbox orthogonal pathfinder (strictly vertical/horizontal, zero table/chair/customer overlaps).
 * Routes around ALL table+chair+customer bounding boxes using direct clear L-bends when unblocked
 * and a 12px-grid turn-penalized Dijkstra pathfinder otherwise.
 */
export function computeOrthogonalPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  slots: TableSlot[],
  extraObstacles: ObstacleRect[] = [],
  roomSize: FloorRoomSize = 'STANDARD',
  compactFront = false,
  topologyOverride?: FloorTopologyContext
): ServerWaypoint[] {
  const EPS = 2;
  if (Math.abs(toX - fromX) + Math.abs(toY - fromY) < EPS) return [];

  const topology = topologyOverride ?? buildFloorTopologyContext(roomSize);
  const wb = getEffectiveFloorWalkBounds(roomSize, topology);
  const obstacles = [
    ...slots.map((sl) => getTableObstacleRect(sl, compactFront)),
    ...extraObstacles,
    ...topology.solidObstacles,
  ];

  // 1. Direct straight line
  if (
    (Math.abs(fromX - toX) <= EPS || Math.abs(fromY - toY) <= EPS) &&
    isOrthogonalSegmentClear(fromX, fromY, toX, toY, obstacles, topology)
  ) {
    return [{ x: toX, y: toY }];
  }

  // 2. Clean 1-bend L-paths
  const hvClear =
    isOrthogonalSegmentClear(fromX, fromY, toX, fromY, obstacles, topology) &&
    isOrthogonalSegmentClear(toX, fromY, toX, toY, obstacles, topology);
  const vhClear =
    isOrthogonalSegmentClear(fromX, fromY, fromX, toY, obstacles, topology) &&
    isOrthogonalSegmentClear(fromX, toY, toX, toY, obstacles, topology);

  if (hvClear && vhClear) {
    return simplifyOrthogonalWaypoints(fromX, fromY, [
      { x: toX, y: fromY },
      { x: toX, y: toY },
    ]);
  }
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

  // 3. Cached Baked NavGrid + O(1)-Cleared Dijkstra Scratch Pool + Route LRU
  const STEP = 12;
  const MIN_X = wb.walkMinX;
  const MAX_X = wb.walkMaxX;
  const MIN_Y = wb.walkMinY;
  const MAX_Y = wb.walkMaxY - 4;

  const navSig = buildNavGridSignature(roomSize, compactFront, slots, extraObstacles, topology);
  const grid = getOrBakeNavGrid(
    navSig,
    MIN_X,
    MAX_X,
    MIN_Y,
    MAX_Y,
    STEP,
    (px, py) => isPointBlocked(px, py, obstacles, roomSize, topology),
    (x1, y1, x2, y2) => isOrthogonalSegmentClear(x1, y1, x2, y2, obstacles, topology)
  );
  const { cols: COLS, rows: ROWS, blocked, edgeMask } = grid;

  const cellX = (c: number) => MIN_X + c * STEP;
  const cellY = (r: number) => MIN_Y + r * STEP;
  const clampCol = (x: number) =>
    Math.max(0, Math.min(COLS - 1, Math.round((x - MIN_X) / STEP)));
  const clampRow = (y: number) =>
    Math.max(0, Math.min(ROWS - 1, Math.round((y - MIN_Y) / STEP)));

  const findNearestFreeCell = (targetX: number, targetY: number) => {
    const baseC = clampCol(targetX);
    const baseR = clampRow(targetY);
    if (!blocked[baseR * COLS + baseC]) return { c: baseC, r: baseR };
    let bestC = baseC;
    let bestR = baseR;
    let bestD = Infinity;
    for (let r = 0; r < ROWS; r++) {
      const dy = Math.abs(cellY(r) - targetY);
      if (dy >= bestD) continue;
      const rowOff = r * COLS;
      for (let c = 0; c < COLS; c++) {
        if (blocked[rowOff + c]) continue;
        const d = Math.abs(cellX(c) - targetX) + dy;
        if (d < bestD) {
          bestD = d;
          bestC = c;
          bestR = r;
        }
      }
    }
    return { c: bestC, r: bestR };
  };

  const startCell = findNearestFreeCell(fromX, fromY);
  const goalCell = findNearestFreeCell(toX, toY);

  const routeKey = `${navSig}#${Math.round(fromX)},${Math.round(fromY)}>${Math.round(toX)},${Math.round(toY)}`;
  const cachedRoute = getCachedRoute(routeKey);
  if (cachedRoute) return cachedRoute;

  // State index = (r * COLS + c) * 4 + dir (0=R, 1=L, 2=D, 3=U)
  const totalStates = COLS * ROWS * 4;
  const pool = acquireDijkstraScratch(totalStates);
  const { gScore, parent, seenStamp, closedStamp, heapStates, heapF, stamp } = pool;
  let heapSize = 0;

  const heapPush = (state: number, fVal: number) => {
    let i = heapSize++;
    heapStates[i] = state;
    heapF[i] = fVal;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapF[p] <= heapF[i]) break;
      const ts = heapStates[p];
      const tf = heapF[p];
      heapStates[p] = heapStates[i];
      heapF[p] = heapF[i];
      heapStates[i] = ts;
      heapF[i] = tf;
      i = p;
    }
  };

  const heapPop = (): number => {
    const top = heapStates[0];
    heapSize -= 1;
    if (heapSize > 0) {
      heapStates[0] = heapStates[heapSize];
      heapF[0] = heapF[heapSize];
      let i = 0;
      while (true) {
        const left = (i << 1) + 1;
        const right = left + 1;
        let smallest = i;
        if (left < heapSize && heapF[left] < heapF[smallest]) smallest = left;
        if (right < heapSize && heapF[right] < heapF[smallest]) smallest = right;
        if (smallest === i) break;
        const ts = heapStates[i];
        const tf = heapF[i];
        heapStates[i] = heapStates[smallest];
        heapF[i] = heapF[smallest];
        heapStates[smallest] = ts;
        heapF[smallest] = tf;
        i = smallest;
      }
    }
    return top;
  };

  const startH =
    Math.abs(goalCell.c - startCell.c) + Math.abs(goalCell.r - startCell.r);
  const startCellIdx = startCell.r * COLS + startCell.c;
  for (let d = 0; d < 4; d++) {
    const sIdx = (startCellIdx << 2) | d;
    seenStamp[sIdx] = stamp;
    gScore[sIdx] = 0;
    parent[sIdx] = -1;
    heapPush(sIdx, startH);
  }

  const dcArr = [1, -1, 0, 0];
  const drArr = [0, 0, 1, -1];
  const goalCellIdx = goalCell.r * COLS + goalCell.c;

  let goalState = -1;
  while (heapSize > 0) {
    const currState = heapPop();
    if (closedStamp[currState] === stamp) continue;
    closedStamp[currState] = stamp;

    const currCell = currState >> 2;
    if (currCell === goalCellIdx) {
      goalState = currState;
      break;
    }

    const mask = edgeMask[currCell];
    if (mask === 0) continue;

    const currDir = currState & 3;
    const r = Math.floor(currCell / COLS);
    const c = currCell - r * COLS;
    const currCost = gScore[currState];

    for (let nd = 0; nd < 4; nd++) {
      if ((mask & (1 << nd)) === 0) continue;
      const nc = c + dcArr[nd];
      const nr = r + drArr[nd];
      const nextState = ((nr * COLS + nc) << 2) | nd;
      if (closedStamp[nextState] === stamp) continue;

      const turnPenalty = nd === currDir ? 0 : 0.45;
      const nextCost = currCost + 1 + turnPenalty;
      if (seenStamp[nextState] !== stamp || nextCost < gScore[nextState]) {
        seenStamp[nextState] = stamp;
        gScore[nextState] = nextCost;
        parent[nextState] = currState;
        const h = Math.abs(goalCell.c - nc) + Math.abs(goalCell.r - nr);
        heapPush(nextState, nextCost + h);
      }
    }
  }

  const rawPoints: ServerWaypoint[] = [];
  if (goalState !== -1) {
    const cellCoords: ServerWaypoint[] = [];
    let s = goalState;
    while (s !== -1) {
      const cell = s >> 2;
      const r = Math.floor(cell / COLS);
      const c = cell - r * COLS;
      cellCoords.push({ x: cellX(c), y: cellY(r) });
      s = parent[s];
    }
    cellCoords.reverse();

    const first = cellCoords[0];
    if (first && Math.abs(first.x - fromX) > 0.5 && Math.abs(first.y - fromY) > 0.5) {
      if (isOrthogonalSegmentClear(fromX, fromY, first.x, fromY, obstacles, topology)) {
        rawPoints.push({ x: first.x, y: fromY });
      } else {
        rawPoints.push({ x: fromX, y: first.y });
      }
    }
    rawPoints.push(...cellCoords);
    const last = cellCoords[cellCoords.length - 1];
    if (last && Math.abs(last.x - toX) > 0.5 && Math.abs(last.y - toY) > 0.5) {
      if (isOrthogonalSegmentClear(last.x, last.y, toX, last.y, obstacles, topology)) {
        rawPoints.push({ x: toX, y: last.y });
      } else {
        rawPoints.push({ x: last.x, y: toY });
      }
    }
    rawPoints.push({ x: toX, y: toY });
  } else {
    const safeTopY = wb.walkMinY + 20;
    rawPoints.push({ x: fromX, y: safeTopY }, { x: toX, y: safeTopY }, { x: toX, y: toY });
  }

  const result = simplifyOrthogonalWaypoints(fromX, fromY, rawPoints);
  setCachedRoute(routeKey, result);
  return result;
}
