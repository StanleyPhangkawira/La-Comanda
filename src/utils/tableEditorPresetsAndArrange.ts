import { TableCapacity, TableSlot } from '../types/game';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../components/floor/floorCoords';
import type { CustomRoomLayout } from './customRoomLayout';
import { getTableObstacleRect, type ObstacleRect } from '../engine/floorPathfinding';
import { buildInitialTableSlots } from '../engine/tableProgression';
import {
  clampTablePosition,
  ContourPolygon,
  createBlankTableSlot,
  getEditorStationObstacles,
  getEffectiveWalkBounds,
  getTablePlacementBounds,
  rectsOverlap,
  reindexTableSlots,
} from './tableEditorBounds';
import { isPointInsidePolygon } from '../engine/floorTopology';
import type { FloorSlab, RoomCustomizationExtra } from './roomCustomizationTypes';
import { isPointInSlab, resolveCanonicalFloorSlabs } from './editor/floorSlabModel';
import { buildFenceObstacles } from './editor/fencePathSolver';
import {
  buildWallPanelPierObstacles,
  resolveWallOpeningsForPanel,
  solveAutoWallArchways,
} from './editor/wallOpeningSolver';
import { computePolygonBounds } from './editor/polygonBoolean2d';

export type TableEditorPresetId = 'DEFAULT' | 'DENSE' | 'MAX_PACK';

function collectExtraObstaclesForPlacement(
  extra: RoomCustomizationExtra | null | undefined,
  targetElev: number
): ObstacleRect[] {
  if (!extra) return [];
  const obs: ObstacleRect[] = [];
  for (const fObs of buildFenceObstacles(extra.fences)) {
    if (Math.abs(fObs.elevationY - targetElev) <= 24) obs.push(fObs.rect);
  }
  const autoOpenings = solveAutoWallArchways(extra.wallPanels, extra.elevationZones, []);
  for (const w of extra.wallPanels ?? []) {
    if (w.id === 'wall_back' || w.id === 'wall_left' || w.id === 'wall_right') continue;
    if (w.bottomY > targetElev + 48 || w.bottomY + w.height < targetElev + 8) continue;
    obs.push(...buildWallPanelPierObstacles(w, resolveWallOpeningsForPanel(w, autoOpenings[w.id])));
  }
  for (const st of extra.staircases ?? []) {
    if (st.topY < targetElev - 8 || st.bottomY > targetElev + 48) continue;
    const cos = Math.abs(Math.cos(st.rotationY));
    const sin = Math.abs(Math.sin(st.rotationY));
    const hw = (st.width * cos + st.run * sin) * 0.5;
    const hh = (st.width * sin + st.run * cos) * 0.5;
    obs.push({ left: st.x - hw, right: st.x + hw, top: st.y - hh, bottom: st.y + hh });
  }
  return obs;
}

/**
 * Scans the dining floor (or a specific upper `FloorSlab`) for a clean, non-overlapping,
 * walkable position for a newly added table.
 */
export function findOpenSpotForNewTable(
  existingSlots: TableSlot[],
  capacity: TableCapacity,
  roomSize: FloorRoomSize,
  hasTakeoutStations = true,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null,
  customizationExtra?: RoomCustomizationExtra | null,
  targetElevationY = 0
): { x: number; y: number } {
  const slabs = customizationExtra ? resolveCanonicalFloorSlabs(customizationExtra) : null;
  const matchingUpper =
    Math.abs(targetElevationY) > 10 && slabs
      ? slabs.filter((s) => Math.abs(s.elevationY - targetElevationY) <= 20)
      : [];
  const groundSlabs: FloorSlab[] =
    Math.abs(targetElevationY) <= 10 && slabs
      ? slabs.filter((s) => s.kind === 'GROUND')
      : [];

  let minX: number;
  let maxX: number;
  let minY: number;
  let maxY: number;
  if (matchingUpper.length > 0) {
    const b = computePolygonBounds(matchingUpper[0].contour);
    minX = Math.round(b.left + 48);
    maxX = Math.round(b.right - 48);
    minY = Math.round(b.top + 48);
    maxY = Math.round(b.bottom - 48);
  } else {
    const bounds = getTablePlacementBounds(
      capacity,
      roomSize,
      customLayout,
      customContour,
      customizationExtra
    );
    minX = bounds.minX;
    maxX = bounds.maxX;
    minY = bounds.minY;
    maxY = bounds.maxY;
  }

  const stationObstacles =
    Math.abs(targetElevationY) <= 10
      ? getEditorStationObstacles(roomSize, hasTakeoutStations, customLayout)
      : [];
  const extraObstacles = collectExtraObstaclesForPlacement(customizationExtra, targetElevationY);
  const sameLevelSlots = existingSlots.filter(
    (sl) => Math.abs((sl.surfaceElevationY ?? 0) - targetElevationY) <= 48
  );
  const existingRects = sameLevelSlots.map((sl) => getTableObstacleRect(sl));
  const hasContour = Boolean(customContour && customContour.length >= 4);

  const stepX = 32;
  const stepY = 24;

  let bestValid: { x: number; y: number; score: number } | null = null;
  let bestFallback: { x: number; y: number; overlapScore: number } | null = null;
  const centerX = (minX + maxX) * 0.5;

  for (let y = minY; y <= maxY; y += stepY) {
    for (let x = minX; x <= maxX; x += stepX) {
      if (matchingUpper.length > 0) {
        if (!matchingUpper.some((s) => isPointInSlab(x, y, s))) continue;
      } else if (groundSlabs.length > 0) {
        if (!groundSlabs.some((gs) => isPointInSlab(x, y, gs))) continue;
      } else if (hasContour && !isPointInsidePolygon(x, y, customContour!)) {
        continue;
      }
      const probe = createBlankTableSlot(existingSlots.length, capacity, x, y);
      const probeRect = getTableObstacleRect(probe);

      let overlapCount = 0;
      let minDistSq = Infinity;
      for (let i = 0; i < existingRects.length; i++) {
        if (rectsOverlap(probeRect, existingRects[i], 14)) overlapCount += 1;
        const dx = sameLevelSlots[i].x - x;
        const dy = sameLevelSlots[i].y - y;
        const dSq = dx * dx + dy * dy;
        if (dSq < minDistSq) minDistSq = dSq;
      }
      for (const st of stationObstacles) {
        if (rectsOverlap(probeRect, st, 12)) overlapCount += 2;
      }
      for (const ex of extraObstacles) {
        if (rectsOverlap(probeRect, ex, 8)) overlapCount += 2;
      }

      if (overlapCount === 0) {
        const spacingBonus = Math.min(320, Math.sqrt(minDistSq));
        const score = spacingBonus - Math.abs(x - centerX) * 0.08 - y * 0.05;
        if (!bestValid || score > bestValid.score) bestValid = { x, y, score };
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
    x: Math.round((minX + maxX) * 0.5),
    y: Math.round((minY + maxY) * 0.45),
  };
}

/**
 * Generates clean, walkable coordinates for arbitrary table counts (1..16) inside the
 * current room size, honoring `customContour`, `holes`, `fences`, `staircases`, and upper slabs.
 */
export function autoArrangeTables(
  slots: TableSlot[],
  roomSize: FloorRoomSize,
  hasTakeoutStations = true,
  customLayout?: CustomRoomLayout | null,
  customContour?: ContourPolygon | null,
  customizationExtra?: RoomCustomizationExtra | null
): TableSlot[] {
  const count = slots.length;
  if (count === 0) return [];

  const room = getFloorRoomLayoutCoords(roomSize, false, customLayout);
  const walk = getEffectiveWalkBounds(roomSize, customLayout, customContour, customizationExtra);
  const hasSpecialFloor = Boolean(
    (room.customObstacles && room.customObstacles.length > 0) ||
      (customContour && customContour.length >= 4) ||
      (customizationExtra?.floorSlabs?.length ?? 0) > 0 ||
      (customizationExtra?.fences?.length ?? 0) > 0 ||
      (customizationExtra?.staircases?.length ?? 0) > 0 ||
      slots.some((s) => Math.abs(s.surfaceElevationY ?? 0) > 10)
  );

  if (hasSpecialFloor) {
    const placed: TableSlot[] = [];
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const spot = findOpenSpotForNewTable(
        placed,
        slot.capacity,
        roomSize,
        hasTakeoutStations,
        customLayout,
        customContour,
        customizationExtra,
        slot.surfaceElevationY ?? 0
      );
      placed.push({ ...slot, x: spot.x, y: spot.y });
    }
    return reindexTableSlots(placed);
  }

  const maxCols = roomSize === 'EXPANDED' ? 4 : 3;
  const cols =
    count <= 2 ? count : count <= 4 ? 2 : count <= 9 ? Math.min(3, maxCols) : maxCols;

  const maxHalfW = Math.max(
    ...slots.map((s) => (s.capacity === 6 ? 146 : s.capacity === 4 ? 143 : 134))
  );
  const leftCenter = walk.walkMinX + maxHalfW + 8;
  const rightCenter = walk.walkMaxX - maxHalfW - 8;
  const colXs: number[] =
    cols === 1
      ? [Math.round((leftCenter + rightCenter) * 0.5)]
      : Array.from({ length: cols }, (_, c) =>
          Math.round(leftCenter + ((rightCenter - leftCenter) * c) / (cols - 1))
        );

  const rows = Math.ceil(count / cols);
  const safeTopY = room.walkMinY + 76;
  const safeBotY = hasTakeoutStations
    ? room.takeoutObstacle.top - 96
    : room.walkMaxY - 104;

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
        const clamped = clampTablePosition(pt.x, pt.y, slot.capacity, roomSize, 0, customLayout);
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
      const clamped = clampTablePosition(targetX, targetY, slot.capacity, roomSize, 0, customLayout);
      return { ...slot, x: clamped.x, y: clamped.y };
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

  if (roomSize === 'EXPANDED') {
    const xs = [204, 512, 820, 1128];
    const ys = [114, 274, 434, 594];
    const out: TableSlot[] = [];
    let idx = 0;
    for (const y of ys) {
      for (const x of xs) out.push(createBlankTableSlot(idx++, 2, x, y));
    }
    return out;
  }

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
