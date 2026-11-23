import { TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from './customRoomLayout';
import { getTableObstacleRect } from '../engine/floorPathfinding';
import { isCounterBarSlot, isSameBarGroup } from '../engine/counterBarLogic';
import {
  ContourPolygon,
  getEditorStationObstacles,
  getEffectiveWalkBounds,
  isPointInsideRect,
  rectsOverlap,
} from './tableEditorBounds';
import { isPointInsidePolygon } from '../engine/floorTopology';

export interface TableSlotValidation {
  slotIndex: number;
  isValid: boolean;
  overlapTable: boolean;
  overlapStation: boolean;
  outOfBounds: boolean;
  anchorBlocked: boolean;
  unreachable: boolean;
  reason: string | null;
}

export interface TableLayoutValidationSummary {
  bySlotIndex: Record<number, TableSlotValidation>;
  totalTables: number;
  totalSeats: number;
  invalidCount: number;
  allWalkable: boolean;
  suggestedMaxTables: number;
}

/**
 * Validates every table against real floorPathfinding.ts hitboxes, station keep-out zones,
 * room bounds, service anchor clearance, and 12px-grid BFS reachability from server spawn.
 */
export function validateTableLayout(
  slots: TableSlot[],
  roomSize: FloorRoomSize,
  hasTakeoutStations = true,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null
): TableLayoutValidationSummary {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour);
  const hasContour = Boolean(customContour && customContour.length >= 4);
  const stationObstacles = getEditorStationObstacles(roomSize, hasTakeoutStations, customLayout);
  const tableRects = slots.map((sl) => getTableObstacleRect(sl));
  const allObstacles = [...tableRects, ...stationObstacles];

  const STEP = 12;
  const MIN_X = walk.walkMinX;
  const MAX_X = walk.walkMaxX;
  const MIN_Y = walk.walkMinY;
  const MAX_Y = walk.walkMaxY - 4;
  const COLS = Math.floor((MAX_X - MIN_X) / STEP) + 1;
  const ROWS = Math.floor((MAX_Y - MIN_Y) / STEP) + 1;

  const cellX = (c: number) => MIN_X + c * STEP;
  const cellY = (r: number) => MIN_Y + r * STEP;
  const clampCol = (x: number) =>
    Math.max(0, Math.min(COLS - 1, Math.round((x - MIN_X) / STEP)));
  const clampRow = (y: number) =>
    Math.max(0, Math.min(ROWS - 1, Math.round((y - MIN_Y) / STEP)));

  const blocked = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    const cy = cellY(r);
    for (let c = 0; c < COLS; c++) {
      const cx = cellX(c);
      if (hasContour && !isPointInsidePolygon(cx, cy, customContour!)) {
        blocked[r * COLS + c] = 1;
        continue;
      }
      for (let i = 0; i < allObstacles.length; i++) {
        if (isPointInsideRect(cx, cy, allObstacles[i])) {
          blocked[r * COLS + c] = 1;
          break;
        }
      }
    }
  }

  const visited = new Uint8Array(COLS * ROWS);
  let startC = clampCol(room.serverSpawnX);
  let startR = clampRow(room.serverSpawnY);
  if (blocked[startR * COLS + startC]) {
    let bestD = Infinity;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (blocked[r * COLS + c]) continue;
        const d = Math.abs(cellX(c) - room.serverSpawnX) + Math.abs(cellY(r) - room.serverSpawnY);
        if (d < bestD) {
          bestD = d;
          startC = c;
          startR = r;
        }
      }
    }
  }

  if (!blocked[startR * COLS + startC]) {
    const queue = new Int32Array(COLS * ROWS);
    let head = 0;
    let tail = 0;
    const startIdx = startR * COLS + startC;
    visited[startIdx] = 1;
    queue[tail++] = startIdx;

    while (head < tail) {
      const cur = queue[head++];
      const r = Math.floor(cur / COLS);
      const c = cur - r * COLS;
      if (c + 1 < COLS) {
        const n = cur + 1;
        if (!blocked[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (c - 1 >= 0) {
        const n = cur - 1;
        if (!blocked[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (r + 1 < ROWS) {
        const n = cur + COLS;
        if (!blocked[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (r - 1 >= 0) {
        const n = cur - COLS;
        if (!blocked[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  const bySlotIndex: Record<number, TableSlotValidation> = {};
  let invalidCount = 0;
  let totalSeats = 0;

  for (let i = 0; i < slots.length; i++) {
    const sl = slots[i];
    const rect = tableRects[i];
    totalSeats += isCounterBarSlot(sl) ? 1 : sl.capacity;

    const outOfBounds = hasContour
      ? !isPointInsidePolygon(sl.x, sl.y, customContour!)
      : rect.left < walk.walkMinX - 2 ||
        rect.right > walk.walkMaxX + 2 ||
        rect.top < walk.walkMinY - 2 ||
        rect.bottom > walk.walkMaxY + 2;

    let overlapTable = false;
    for (let j = 0; j < slots.length; j++) {
      if (i === j) continue;
      if (isSameBarGroup(sl, slots[j])) continue;
      if (rectsOverlap(rect, tableRects[j], 2)) {
        overlapTable = true;
        break;
      }
    }

    let overlapStation = false;
    for (const st of stationObstacles) {
      if (rectsOverlap(rect, st, 2)) {
        overlapStation = true;
        break;
      }
    }

    const anchors = [
      { x: sl.x, y: rect.bottom + 8 },
      { x: sl.x, y: rect.top - 8 },
    ];
    let hasFreeAnchor = false;
    let hasReachableAnchor = false;

    for (const pt of anchors) {
      if (
        pt.x < walk.walkMinX ||
        pt.x > walk.walkMaxX ||
        pt.y < walk.walkMinY ||
        pt.y > walk.walkMaxY ||
        (hasContour && !isPointInsidePolygon(pt.x, pt.y, customContour!))
      ) {
        continue;
      }
      let ptBlocked = false;
      for (let k = 0; k < allObstacles.length; k++) {
        if (isPointInsideRect(pt.x, pt.y, allObstacles[k])) {
          ptBlocked = true;
          break;
        }
      }
      if (!ptBlocked) {
        hasFreeAnchor = true;
        const ac = clampCol(pt.x);
        const ar = clampRow(pt.y);
        outer: for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = ar + dr;
            const nc = ac + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
              if (visited[nr * COLS + nc]) {
                hasReachableAnchor = true;
                break outer;
              }
            }
          }
        }
      }
    }

    const anchorBlocked = !hasFreeAnchor;
    const unreachable = hasFreeAnchor && !hasReachableAnchor;
    const isValid =
      !outOfBounds && !overlapTable && !overlapStation && !anchorBlocked && !unreachable;

    let reason: string | null = null;
    if (overlapTable) reason = 'Overlaps table';
    else if (overlapStation) reason = 'Overlaps counter';
    else if (outOfBounds) reason = 'Outside dining floor';
    else if (anchorBlocked) reason = 'Service aisle blocked';
    else if (unreachable) reason = 'Server path blocked';

    if (!isValid) invalidCount += 1;

    bySlotIndex[sl.slotIndex] = {
      slotIndex: sl.slotIndex,
      isValid,
      overlapTable,
      overlapStation,
      outOfBounds,
      anchorBlocked,
      unreachable,
      reason,
    };
  }

  return {
    bySlotIndex,
    totalTables: slots.length,
    totalSeats,
    invalidCount,
    allWalkable: invalidCount === 0,
    suggestedMaxTables: roomSize === 'EXPANDED' ? 16 : 10,
  };
}
