import { BistroColor, TableCapacity, TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import {
  ObstacleRect,
  getTableObstacleRect,
} from '../engine/floorPathfinding';
import { buildInitialTableSlots } from '../engine/tableProgression';

export type TableEditorPresetId = 'DEFAULT' | 'DENSE' | 'MAX_PACK';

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

export function getEditorStationObstacles(
  roomSize: FloorRoomSize,
  hasTakeoutStations = true
): ObstacleRect[] {
  const room = getFloorRoomLayoutCoords(roomSize);
  if (room.customObstacles && room.customObstacles.length > 0) {
    return room.customObstacles;
  }
  if (!hasTakeoutStations) return [];
  const vinylRect: ObstacleRect = {
    left: room.vinylX - 52,
    right: room.vinylX + 52,
    top: room.vinylY - 34,
    bottom: room.vinylY + 48,
  };
  return [room.takeoutObstacle, vinylRect];
}

export function getTablePlacementBounds(
  capacity: TableCapacity,
  roomSize: FloorRoomSize
): { minX: number; maxX: number; minY: number; maxY: number } {
  const room = getFloorRoomLayoutCoords(roomSize);
  const halfW = capacity === 6 ? 146 : capacity === 4 ? 143 : 134;
  const topH = capacity === 6 ? 80 : capacity === 4 ? 72 : 58;
  const bottomH = capacity === 6 ? 98 : capacity === 4 ? 90 : 74;
  return {
    minX: Math.round(room.walkMinX + halfW + 4),
    maxX: Math.round(room.walkMaxX - halfW - 4),
    minY: Math.round(room.walkMinY + topH + 12),
    maxY: Math.round(room.walkMaxY - bottomH - 12),
  };
}

export function clampTablePosition(
  x: number,
  y: number,
  capacity: TableCapacity,
  roomSize: FloorRoomSize,
  snapStep = 0
): { x: number; y: number } {
  const bounds = getTablePlacementBounds(capacity, roomSize);
  const snappedX = snapStep > 1 ? Math.round(x / snapStep) * snapStep : Math.round(x);
  const snappedY = snapStep > 1 ? Math.round(y / snapStep) * snapStep : Math.round(y);
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, snappedX)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, snappedY)),
  };
}

function rectsOverlap(a: ObstacleRect, b: ObstacleRect, margin = 0): boolean {
  return (
    a.left < b.right + margin &&
    a.right + margin > b.left &&
    a.top < b.bottom + margin &&
    a.bottom + margin > b.top
  );
}

function isPointInsideRect(x: number, y: number, r: ObstacleRect): boolean {
  return x > r.left && x < r.right && y > r.top && y < r.bottom;
}

/**
 * Validates every table against real floorPathfinding.ts hitboxes, station keep-out zones,
 * room bounds, service anchor clearance, and 12px-grid BFS reachability from server spawn.
 */
export function validateTableLayout(
  slots: TableSlot[],
  roomSize: FloorRoomSize,
  hasTakeoutStations = true
): TableLayoutValidationSummary {
  const room = getFloorRoomLayoutCoords(roomSize);
  const stationObstacles = getEditorStationObstacles(roomSize, hasTakeoutStations);
  const tableRects = slots.map((sl) => getTableObstacleRect(sl));
  const allObstacles = [...tableRects, ...stationObstacles];

  // Build 12px walkability grid matching floorPathfinding.ts and BFS from server spawn
  const STEP = 12;
  const MIN_X = room.walkMinX;
  const MAX_X = room.walkMaxX;
  const MIN_Y = room.walkMinY;
  const MAX_Y = room.walkMaxY - 4;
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
      for (let i = 0; i < allObstacles.length; i++) {
        if (isPointInsideRect(cx, cy, allObstacles[i])) {
          blocked[r * COLS + c] = 1;
          break;
        }
      }
    }
  }

  // BFS reachability from server spawn (or nearest unblocked cell to server spawn)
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
    totalSeats += sl.capacity;

    const outOfBounds =
      rect.left < room.walkMinX - 2 ||
      rect.right > room.walkMaxX + 2 ||
      rect.top < room.walkMinY - 2 ||
      rect.bottom > room.walkMaxY + 2;

    let overlapTable = false;
    for (let j = 0; j < slots.length; j++) {
      if (i === j) continue;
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

    // Check top & bottom service anchors (matching getTableServiceAnchor pad = 8)
    const anchors = [
      { x: sl.x, y: rect.bottom + 8 },
      { x: sl.x, y: rect.top - 8 },
    ];
    let hasFreeAnchor = false;
    let hasReachableAnchor = false;

    for (const pt of anchors) {
      if (
        pt.x < room.walkMinX ||
        pt.x > room.walkMaxX ||
        pt.y < room.walkMinY ||
        pt.y > room.walkMaxY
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
        // Check if anchor cell or immediate 1-cell neighborhood is reachable from server spawn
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

export function reindexTableSlots(slots: TableSlot[]): TableSlot[] {
  return slots.map((slot, idx) => ({
    ...slot,
    slotIndex: idx,
    tableNumber: idx + 1,
  }));
}

export function createBlankTableSlot(
  slotIndex: number,
  capacity: TableCapacity,
  x: number,
  y: number,
  options?: {
    isDecorated?: boolean;
    seatColors?: Array<BistroColor | null>;
  }
): TableSlot {
  const seatColors: Array<BistroColor | null> = Array.from(
    { length: capacity },
    (_, i) => options?.seatColors?.[i] ?? null
  );
  return {
    slotIndex,
    tableNumber: slotIndex + 1,
    capacity,
    seatColors,
    seatStreaks: Array.from({ length: capacity }, () => 0),
    isDecorated: options?.isDecorated ?? false,
    x: Math.round(x),
    y: Math.round(y),
    state: 'EMPTY',
    party: null,
  };
}

export function resizeTableSlot(
  slot: TableSlot,
  nextCapacity: TableCapacity,
  roomSize: FloorRoomSize
): TableSlot {
  const nextSeatColors: Array<BistroColor | null> = Array.from(
    { length: nextCapacity },
    (_, i) => slot.seatColors[i] ?? slot.seatColors[0] ?? null
  );
  const nextSeatStreaks: number[] = Array.from(
    { length: nextCapacity },
    (_, i) => slot.seatStreaks?.[i] ?? 0
  );
  const clamped = clampTablePosition(slot.x, slot.y, nextCapacity, roomSize, 0);

  // If the table currently has an occupied party larger than the new capacity, clear it cleanly
  const shouldClearParty =
    slot.party !== null && slot.party.customers.length > nextCapacity;

  let nextParty = shouldClearParty ? null : slot.party;
  if (nextParty && nextParty.seatedSlots) {
    const activeCustomers = nextParty.customers;
    nextParty = {
      ...nextParty,
      seatedSlots: Array.from(
        { length: nextCapacity },
        (_, i) => activeCustomers[i] ?? null
      ),
    };
  }

  return {
    ...slot,
    capacity: nextCapacity,
    seatColors: nextSeatColors,
    seatStreaks: nextSeatStreaks,
    x: clamped.x,
    y: clamped.y,
    state: shouldClearParty ? 'EMPTY' : slot.state,
    party: nextParty,
  };
}

/**
 * Scans the dining floor for a clean, non-overlapping, walkable position for a newly added table.
 */
export function findOpenSpotForNewTable(
  existingSlots: TableSlot[],
  capacity: TableCapacity,
  roomSize: FloorRoomSize,
  hasTakeoutStations = true
): { x: number; y: number } {
  const bounds = getTablePlacementBounds(capacity, roomSize);
  const stationObstacles = getEditorStationObstacles(roomSize, hasTakeoutStations);
  const existingRects = existingSlots.map((sl) => getTableObstacleRect(sl));

  const stepX = 32;
  const stepY = 24;

  let bestValid: { x: number; y: number; score: number } | null = null;
  let bestFallback: { x: number; y: number; overlapScore: number } | null = null;

  const centerX = (bounds.minX + bounds.maxX) * 0.5;

  for (let y = bounds.minY; y <= bounds.maxY; y += stepY) {
    for (let x = bounds.minX; x <= bounds.maxX; x += stepX) {
      const probe = createBlankTableSlot(existingSlots.length, capacity, x, y);
      const probeRect = getTableObstacleRect(probe);

      let overlapCount = 0;
      let minDistSq = Infinity;
      for (let i = 0; i < existingRects.length; i++) {
        if (rectsOverlap(probeRect, existingRects[i], 14)) {
          overlapCount += 1;
        }
        const dx = existingSlots[i].x - x;
        const dy = existingSlots[i].y - y;
        const dSq = dx * dx + dy * dy;
        if (dSq < minDistSq) minDistSq = dSq;
      }
      for (const st of stationObstacles) {
        if (rectsOverlap(probeRect, st, 12)) {
          overlapCount += 2;
        }
      }

      if (overlapCount === 0) {
        // Prefer nicely spaced spots towards top-left-to-center reading order
        const spacingBonus = Math.min(320, Math.sqrt(minDistSq));
        const score = spacingBonus - Math.abs(x - centerX) * 0.08 - y * 0.05;
        if (!bestValid || score > bestValid.score) {
          bestValid = { x, y, score };
        }
      } else {
        const overlapScore = overlapCount * 10000 - Math.sqrt(minDistSq);
        if (!bestFallback || overlapScore < bestFallback.overlapScore) {
          bestFallback = { x, y, overlapScore };
        }
      }
    }
  }

  if (bestValid) return { x: bestValid.x, y: bestValid.y };
  if (bestFallback) return { x: bestFallback.x, y: bestFallback.y };
  return {
    x: Math.round((bounds.minX + bounds.maxX) * 0.5),
    y: Math.round((bounds.minY + bounds.maxY) * 0.45),
  };
}

/**
 * Generates clean, walkable coordinates for arbitrary table counts (1..16) inside the
 * current room size without expanding world bounds.
 */
export function autoArrangeTables(
  slots: TableSlot[],
  roomSize: FloorRoomSize,
  hasTakeoutStations = true
): TableSlot[] {
  const count = slots.length;
  if (count === 0) return [];

  const room = getFloorRoomLayoutCoords(roomSize);

  // When a custom whole-room layout is active (e.g. island kitchen or shifted waiting line),
  // place each table iteratively in the cleanest non-overlapping walkable spot across the whole room.
  if (room.customObstacles && room.customObstacles.length > 0) {
    const placed: TableSlot[] = [];
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const spot = findOpenSpotForNewTable(placed, slot.capacity, roomSize, hasTakeoutStations);
      placed.push({
        ...slot,
        x: spot.x,
        y: spot.y,
      });
    }
    return reindexTableSlots(placed);
  }

  const maxCols = roomSize === 'EXPANDED' ? 4 : 3;
  const cols =
    count <= 2 ? count : count <= 4 ? 2 : count <= 9 ? Math.min(3, maxCols) : maxCols;

  // Compute safe X centers evenly spaced across dining floor
  const maxHalfW = Math.max(
    ...slots.map((s) => (s.capacity === 6 ? 146 : s.capacity === 4 ? 143 : 134))
  );
  const leftCenter = room.walkMinX + maxHalfW + 8;
  const rightCenter = room.walkMaxX - maxHalfW - 8;
  const colXs: number[] =
    cols === 1
      ? [Math.round((leftCenter + rightCenter) * 0.5)]
      : Array.from({ length: cols }, (_, c) =>
          Math.round(leftCenter + ((rightCenter - leftCenter) * c) / (cols - 1))
        );

  const rows = Math.ceil(count / cols);
  // Keep rows above takeout counter when possible
  const safeTopY = room.walkMinY + 76;
  const safeBotY = hasTakeoutStations
    ? room.takeoutObstacle.top - 96
    : room.walkMaxY - 104;

  // Special handling for 10 tables in STANDARD: 3x3 above takeout + 10th in open right-bottom column
  if (roomSize === 'STANDARD' && count === 10) {
    const std10Coords = [
      { x: 340, y: 152 },
      { x: 664, y: 152 },
      { x: 988, y: 152 },
      { x: 340, y: 316 },
      { x: 664, y: 316 },
      { x: 988, y: 316 },
      { x: 340, y: 480 },
      { x: 664, y: 480 },
      { x: 988, y: 480 },
      { x: 988, y: 650 },
    ];
    return reindexTableSlots(
      slots.map((slot, idx) => {
        const pt = std10Coords[idx];
        const clamped = clampTablePosition(pt.x, pt.y, slot.capacity, roomSize, 0);
        return { ...slot, x: clamped.x, y: clamped.y };
      })
    );
  }

  const rowYs: number[] =
    rows === 1
      ? [Math.round((safeTopY + safeBotY) * 0.5)]
      : Array.from({ length: rows }, (_, r) =>
          Math.round(safeTopY + ((safeBotY - safeTopY) * r) / (rows - 1))
        );

  return reindexTableSlots(
    slots.map((slot, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      // Center incomplete last row nicely
      const itemsInRow = r === rows - 1 ? count - r * cols : cols;
      let targetX = colXs[c];
      if (itemsInRow < cols && itemsInRow > 0) {
        const rowSpanStart = colXs[0];
        const rowSpanEnd = colXs[cols - 1];
        targetX =
          itemsInRow === 1
            ? Math.round((rowSpanStart + rowSpanEnd) * 0.5)
            : Math.round(
                rowSpanStart + ((rowSpanEnd - rowSpanStart) * c) / (itemsInRow - 1)
              );
      }
      const targetY = rowYs[Math.min(r, rowYs.length - 1)];
      const clamped = clampTablePosition(targetX, targetY, slot.capacity, roomSize, 0);
      return {
        ...slot,
        x: clamped.x,
        y: clamped.y,
      };
    })
  );
}

/**
 * Curated presets showcasing Standard & Expanded density without changing world size.
 */
export function buildTableEditorPreset(
  presetId: TableEditorPresetId,
  roomSize: FloorRoomSize,
  defaultCapacities: TableCapacity[],
  levelNumber: number
): TableSlot[] {
  if (presetId === 'DEFAULT') {
    return buildInitialTableSlots(defaultCapacities, { levelNumber, roomSize });
  }

  if (presetId === 'DENSE') {
    if (roomSize === 'EXPANDED') {
      // 12 mixed 2/4-seat tables (4x3 grid, 36 seats, 100% walkable)
      const specs: Array<{ x: number; y: number; cap: TableCapacity }> = [
        { x: 204, y: 148, cap: 2 },
        { x: 512, y: 148, cap: 4 },
        { x: 820, y: 148, cap: 2 },
        { x: 1126, y: 148, cap: 4 },
        { x: 204, y: 362, cap: 4 },
        { x: 512, y: 362, cap: 2 },
        { x: 820, y: 362, cap: 4 },
        { x: 1126, y: 362, cap: 2 },
        { x: 204, y: 576, cap: 2 },
        { x: 512, y: 576, cap: 4 },
        { x: 820, y: 576, cap: 2 },
        { x: 1126, y: 576, cap: 4 },
      ];
      return specs.map((s, idx) => createBlankTableSlot(idx, s.cap, s.x, s.y));
    }

    // STANDARD: 9 mixed 2/4-seat tables (3x3 grid, 26 seats, 100% walkable above takeout)
    const specs: Array<{ x: number; y: number; cap: TableCapacity }> = [
      { x: 344, y: 164, cap: 2 },
      { x: 664, y: 164, cap: 4 },
      { x: 984, y: 164, cap: 2 },
      { x: 344, y: 352, cap: 4 },
      { x: 664, y: 352, cap: 4 },
      { x: 984, y: 352, cap: 4 },
      { x: 344, y: 538, cap: 2 },
      { x: 664, y: 538, cap: 2 },
      { x: 984, y: 538, cap: 2 },
    ];
    return specs.map((s, idx) => createBlankTableSlot(idx, s.cap, s.x, s.y));
  }

  // MAX_PACK: Maximum walkable 2-seat density without changing world size
  if (roomSize === 'EXPANDED') {
    // 16 compact 2-seat tables (4x4 grid, 32 seats, 100% walkable!)
    const xs = [204, 512, 820, 1128];
    const ys = [114, 274, 434, 594];
    const out: TableSlot[] = [];
    let idx = 0;
    for (const y of ys) {
      for (const x of xs) {
        out.push(createBlankTableSlot(idx++, 2, x, y));
      }
    }
    return out;
  }

  // STANDARD: 10 compact 2-seat tables (3x3 + 1 right-bottom, 20 seats, 100% walkable!)
  const std10: Array<{ x: number; y: number }> = [
    { x: 340, y: 152 },
    { x: 664, y: 152 },
    { x: 988, y: 152 },
    { x: 340, y: 316 },
    { x: 664, y: 316 },
    { x: 988, y: 316 },
    { x: 340, y: 480 },
    { x: 664, y: 480 },
    { x: 988, y: 480 },
    { x: 988, y: 650 },
  ];
  return std10.map((pt, idx) => createBlankTableSlot(idx, 2, pt.x, pt.y));
}
