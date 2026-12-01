import { TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from './customRoomLayout';
import { getTableObstacleRect } from '../engine/floorPathfinding';
import {
  getBarGroupCenterX,
  isCounterBarSlot,
  isSameBarGroup,
} from '../engine/counterBarLogic';
import {
  ContourPolygon,
  getEditorStationObstacles,
  getEffectiveWalkBounds,
  isPointInsideRect,
  rectsOverlap,
} from './tableEditorBounds';
import type { FloorSlab, RoomCustomizationExtra } from './roomCustomizationTypes';
import { isPointInSlab, resolveCanonicalFloorSlabs } from './editor/floorSlabModel';
import { isPointInRing } from './editor/polygonBoolean2d';
import {
  getElevatedObstaclesForLevel,
  getExtraGroundObstacles,
  isElevatedTableReachable,
} from './tableValidationObstacles';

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

const ELEV_OVERLAP_THRESHOLD = 72;

/**
 * Validates every table against real floorPathfinding.ts hitboxes, station keep-out zones,
 * `FloorSlab` contours + interior `holes`, detached `1F` islands, interior walls/archways,
 * fences, staircases, tier railings, service anchor clearance, and 12px-grid BFS reachability.
 */
export function validateTableLayout(
  slots: TableSlot[],
  roomSize: FloorRoomSize,
  hasTakeoutStations = true,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null,
  customizationExtra?: RoomCustomizationExtra | null
): TableLayoutValidationSummary {
  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour, customizationExtra);
  const effectiveExtra: RoomCustomizationExtra | null =
    customizationExtra ??
    (customContour && customContour.length >= 4
      ? {
          roomShape: null,
          lighting: { preset: 'DEFAULT', enableShadows: true, keyIntensity: 1, ambientIntensity: 1, fixtureGlow: 1 },
          elevationZones: [],
          customProps: [],
          customContour: customContour.map(([x, y]) => [x, y] as [number, number]),
        }
      : null);

  const canonicalSlabs = resolveCanonicalFloorSlabs(effectiveExtra, {
    leftX: room.floorClickMinX,
    rightX: room.floorClickMaxX,
    topY: room.floorClickMinY,
    botY: room.floorClickMaxY,
  });
  const groundSlabs: FloorSlab[] = canonicalSlabs.filter((s) => s.kind === 'GROUND');
  const hasContourOrSlabs = Boolean(
    (customContour && customContour.length >= 4) ||
      (customizationExtra?.floorSlabs && customizationExtra.floorSlabs.length > 0) ||
      (customizationExtra?.customContour && customizationExtra.customContour.length >= 4) ||
      groundSlabs.some((s) => (s.holes?.length ?? 0) > 0)
  );

  const stationObstacles = getEditorStationObstacles(roomSize, hasTakeoutStations, customLayout);
  const tableRects = slots.map((sl) => getTableObstacleRect(sl));
  const extraObstacles = getExtraGroundObstacles(customizationExtra, walk, canonicalSlabs);
  const groundTableRects = tableRects.filter((_, i) => Math.abs(slots[i].surfaceElevationY ?? 0) <= 10);
  const allGroundObstacles = [...groundTableRects, ...stationObstacles, ...extraObstacles];

  const STEP = 12;
  const MIN_X = walk.walkMinX;
  const MAX_X = walk.walkMaxX;
  const MIN_Y = walk.walkMinY;
  const MAX_Y = walk.walkMaxY - 4;
  const COLS = Math.max(1, Math.floor((MAX_X - MIN_X) / STEP) + 1);
  const ROWS = Math.max(1, Math.floor((MAX_Y - MIN_Y) / STEP) + 1);

  const cellX = (c: number) => MIN_X + c * STEP;
  const cellY = (r: number) => MIN_Y + r * STEP;
  const clampCol = (x: number) => Math.max(0, Math.min(COLS - 1, Math.round((x - MIN_X) / STEP)));
  const clampRow = (y: number) => Math.max(0, Math.min(ROWS - 1, Math.round((y - MIN_Y) / STEP)));

  const blocked = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    const cy = cellY(r);
    for (let c = 0; c < COLS; c++) {
      const cx = cellX(c);
      if (hasContourOrSlabs && !groundSlabs.some((gs) => isPointInSlab(cx, cy, gs))) {
        blocked[r * COLS + c] = 1;
        continue;
      }
      for (let i = 0; i < allGroundObstacles.length; i++) {
        if (isPointInsideRect(cx, cy, allGroundObstacles[i])) {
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
      if (c + 1 < COLS && !blocked[cur + 1] && !visited[cur + 1]) {
        visited[cur + 1] = 1;
        queue[tail++] = cur + 1;
      }
      if (c - 1 >= 0 && !blocked[cur - 1] && !visited[cur - 1]) {
        visited[cur - 1] = 1;
        queue[tail++] = cur - 1;
      }
      if (r + 1 < ROWS && !blocked[cur + COLS] && !visited[cur + COLS]) {
        visited[cur + COLS] = 1;
        queue[tail++] = cur + COLS;
      }
      if (r - 1 >= 0 && !blocked[cur - COLS] && !visited[cur - COLS]) {
        visited[cur - COLS] = 1;
        queue[tail++] = cur - COLS;
      }
    }
  }

  const bySlotIndex: Record<number, TableSlotValidation> = {};
  let invalidCount = 0;
  let totalSeats = 0;

  for (let i = 0; i < slots.length; i++) {
    const sl = slots[i];
    const rect = tableRects[i];
    const slElev = sl.surfaceElevationY ?? 0;
    const isElevated = Math.abs(slElev) > 10;
    totalSeats += isCounterBarSlot(sl) ? 1 : sl.capacity;

    const matchingElevatedSlab = isElevated
      ? canonicalSlabs.find(
          (s) =>
            s.kind !== 'GROUND' &&
            Math.abs(s.elevationY - slElev) <= 24 &&
            !(s.holes?.some((h) => isPointInRing(sl.x, sl.y, h))) &&
            isPointInSlab(sl.x, sl.y, s, 16)
        ) ?? null
      : null;

    const outOfBounds = isElevated
      ? !matchingElevatedSlab
      : hasContourOrSlabs
      ? !groundSlabs.some((gs) => isPointInSlab(sl.x, sl.y, gs))
      : rect.left < walk.walkMinX - 2 ||
        rect.right > walk.walkMaxX + 2 ||
        rect.top < walk.walkMinY - 2 ||
        rect.bottom > walk.walkMaxY + 2;

    let overlapTable = false;
    for (let j = 0; j < slots.length; j++) {
      if (i === j || isSameBarGroup(sl, slots[j])) continue;
      const otherElev = slots[j].surfaceElevationY ?? 0;
      if (Math.abs(slElev - otherElev) >= ELEV_OVERLAP_THRESHOLD) continue;
      if (rectsOverlap(rect, tableRects[j], 2)) {
        overlapTable = true;
        break;
      }
    }

    let overlapStation = false;
    if (!isElevated) {
      for (const st of stationObstacles) {
        if (rectsOverlap(rect, st, 2)) {
          overlapStation = true;
          break;
        }
      }
    }

    let anchorBlocked = false;
    let unreachable = false;
    let elevatedReason: string | null = null;

    const anchorX = isCounterBarSlot(sl) ? getBarGroupCenterX(sl) : sl.x;
    const anchors = isCounterBarSlot(sl)
      ? [{ x: anchorX, y: rect.bottom + 8 }]
      : [
          { x: anchorX, y: rect.bottom + 8 },
          { x: anchorX, y: rect.top - 8 },
        ];

    if (isElevated) {
      if (!isElevatedTableReachable(sl, customizationExtra, canonicalSlabs)) {
        unreachable = true;
        elevatedReason = matchingElevatedSlab ? 'Needs stairs to reach' : 'Outside dining floor';
      } else if (matchingElevatedSlab) {
        const elevObs = getElevatedObstaclesForLevel(customizationExtra, slElev);
        const hasFreeElevAnchor = anchors.some(
          (pt) =>
            isPointInSlab(pt.x, pt.y, matchingElevatedSlab, 14) &&
            !elevObs.some((r) => isPointInsideRect(pt.x, pt.y, r))
        );
        anchorBlocked = !hasFreeElevAnchor;
      }
    } else {
      let hasFreeAnchor = false;
      let hasReachableAnchor = false;

      for (const pt of anchors) {
        if (
          pt.x < walk.walkMinX ||
          pt.x > walk.walkMaxX ||
          pt.y < walk.walkMinY ||
          pt.y > walk.walkMaxY ||
          (hasContourOrSlabs && !groundSlabs.some((gs) => isPointInSlab(pt.x, pt.y, gs)))
        ) {
          continue;
        }
        const ptBlocked = allGroundObstacles.some((obsRect) => isPointInsideRect(pt.x, pt.y, obsRect));
        if (!ptBlocked) {
          hasFreeAnchor = true;
          const ac = clampCol(pt.x);
          const ar = clampRow(pt.y);
          outer: for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = ar + dr;
              const nc = ac + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && visited[nr * COLS + nc]) {
                hasReachableAnchor = true;
                break outer;
              }
            }
          }
        }
      }

      anchorBlocked = !hasFreeAnchor;
      unreachable = hasFreeAnchor && !hasReachableAnchor;
    }

    const isValid =
      !outOfBounds && !overlapTable && !overlapStation && !anchorBlocked && !unreachable;

    let reason: string | null = null;
    if (overlapTable) reason = 'Overlaps table';
    else if (overlapStation) reason = 'Overlaps counter';
    else if (outOfBounds) reason = 'Outside dining floor';
    else if (anchorBlocked) reason = 'Service aisle blocked';
    else if (unreachable) reason = elevatedReason ?? 'Server path blocked';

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
