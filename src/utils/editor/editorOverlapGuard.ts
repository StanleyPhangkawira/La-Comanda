import type { TableSlot } from '../../types/game';
import type { FloorRoomSize } from '../../components/floor/floorCoords';
import { getTableObstacleRect, type ObstacleRect } from '../../engine/floorPathfinding';
import {
  getBarGroupBounds,
  getBarGroupId,
  isCounterBarSlot,
  isSameBarGroup,
} from '../../engine/counterBarLogic';
import type { CustomRoomLayout, RoomEditorTarget } from '../customRoomLayout';
import {
  PLACEABLE_PROP_CATALOG,
  type PlaceablePropKind,
  type RoomCustomizationExtra,
  type RoomCustomProp,
  type RoomWallPanel,
} from '../roomCustomizationTypes';
import { getEditorStationObstacles, rectsOverlap } from '../tableEditorBounds';

const ELEV_OVERLAP_THRESHOLD = 48;

interface ElevatedObstacle {
  rect: ObstacleRect;
  minElev: number;
  maxElev: number;
}

function rectsOverlapWithElev(
  a: ObstacleRect,
  aMinElev: number,
  aMaxElev: number,
  b: ElevatedObstacle
): boolean {
  if (aMaxElev < b.minElev || aMinElev > b.maxElev) return false;
  return rectsOverlap(a, b.rect);
}

export function getPropHalfExtents(
  kind: PlaceablePropKind,
  scale: number,
  rotation: number
): { halfW: number; halfH: number } {
  const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === kind);
  const hw = (meta?.halfW ?? 28) * scale * 0.85;
  const hh = (meta?.halfH ?? 24) * scale * 0.85;
  const cos = Math.abs(Math.cos(rotation || 0));
  const sin = Math.abs(Math.sin(rotation || 0));
  return {
    halfW: hw * cos + hh * sin,
    halfH: hw * sin + hh * cos,
  };
}

export function getWallPanelHalfExtents(panel: RoomWallPanel): { halfW: number; halfH: number } {
  const cos = Math.abs(Math.cos(panel.rotationY || 0));
  const sin = Math.abs(Math.sin(panel.rotationY || 0));
  return {
    halfW: (panel.length * cos + panel.thickness * sin) * 0.5,
    halfH: (panel.length * sin + panel.thickness * cos) * 0.5,
  };
}

function isPerimeterShellWall(id: string): boolean {
  return id === 'wall_back' || id === 'wall_left' || id === 'wall_right';
}

export function collectEditorSolidObstacles(params: {
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null | undefined;
  roomSize: FloorRoomSize;
  customLayout: CustomRoomLayout | null | undefined;
  ignoreTarget?: RoomEditorTarget | null;
}): ElevatedObstacle[] {
  const { slots, extra, roomSize, customLayout, ignoreTarget } = params;
  const out: ElevatedObstacle[] = [];

  const ignoredSlotIndex = ignoreTarget?.kind === 'TABLE' ? ignoreTarget.slotIndex : -1;
  const ignoredSlot = ignoredSlotIndex >= 0 ? slots[ignoredSlotIndex] ?? null : null;
  const seenBarGroups = new Set<string>();

  for (let i = 0; i < slots.length; i++) {
    const sl = slots[i];
    if (ignoredSlot && (i === ignoredSlotIndex || isSameBarGroup(sl, ignoredSlot))) {
      continue;
    }
    const elev = sl.surfaceElevationY ?? 0;
    if (isCounterBarSlot(sl)) {
      const gid = getBarGroupId(sl);
      if (gid) {
        if (seenBarGroups.has(gid)) continue;
        seenBarGroups.add(gid);
        const bounds = getBarGroupBounds(slots as TableSlot[], gid);
        if (bounds) {
          out.push({
            rect: { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom },
            minElev: elev - ELEV_OVERLAP_THRESHOLD,
            maxElev: elev + ELEV_OVERLAP_THRESHOLD,
          });
          continue;
        }
      }
    }
    out.push({
      rect: getTableObstacleRect(sl),
      minElev: elev - ELEV_OVERLAP_THRESHOLD,
      maxElev: elev + ELEV_OVERLAP_THRESHOLD,
    });
  }

  for (const p of extra?.customProps ?? []) {
    if (p.kind === 'RUG') continue;
    if (ignoreTarget?.kind === 'PROP' && ignoreTarget.propId === p.id) continue;
    const { halfW, halfH } = getPropHalfExtents(p.kind, p.scale, p.rotation);
    const elev = p.surfaceElevationY ?? 0;
    out.push({
      rect: { left: p.x - halfW, right: p.x + halfW, top: p.y - halfH, bottom: p.y + halfH },
      minElev: elev - ELEV_OVERLAP_THRESHOLD,
      maxElev: elev + ELEV_OVERLAP_THRESHOLD,
    });
  }

  for (const w of extra?.wallPanels ?? []) {
    if (isPerimeterShellWall(w.id)) continue;
    if (ignoreTarget?.kind === 'WALL_PANEL' && ignoreTarget.wallId === w.id) continue;
    const { halfW, halfH } = getWallPanelHalfExtents(w);
    const bottomY = w.bottomY ?? 0;
    out.push({
      rect: { left: w.x - halfW, right: w.x + halfW, top: w.y - halfH, bottom: w.y + halfH },
      minElev: bottomY - 12,
      maxElev: bottomY + w.height,
    });
  }

  if (ignoreTarget?.kind !== 'STATION') {
    for (const stRect of getEditorStationObstacles(roomSize, true, customLayout)) {
      out.push({
        rect: stRect,
        minElev: -ELEV_OVERLAP_THRESHOLD,
        maxElev: ELEV_OVERLAP_THRESHOLD,
      });
    }
  }

  return out;
}

export function resolveNonOverlappingPosition(params: {
  desiredX: number;
  desiredY: number;
  currentX?: number;
  currentY?: number;
  halfW: number;
  halfH: number;
  elevationY: number;
  height?: number;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null | undefined;
  roomSize: FloorRoomSize;
  customLayout: CustomRoomLayout | null | undefined;
  ignoreTarget?: RoomEditorTarget | null;
  allowRadialNudge?: boolean;
}): { x: number; y: number } | null {
  const {
    desiredX,
    desiredY,
    currentX,
    currentY,
    halfW,
    halfH,
    elevationY,
    height,
    allowRadialNudge = false,
  } = params;
  const obstacles = collectEditorSolidObstacles(params);
  const minElev = height !== undefined ? elevationY - 12 : elevationY - ELEV_OVERLAP_THRESHOLD;
  const maxElev = height !== undefined ? elevationY + height : elevationY + ELEV_OVERLAP_THRESHOLD;

  const isFree = (cx: number, cy: number): boolean => {
    const rect: ObstacleRect = {
      left: cx - halfW,
      right: cx + halfW,
      top: cy - halfH,
      bottom: cy + halfH,
    };
    for (let i = 0; i < obstacles.length; i++) {
      if (rectsOverlapWithElev(rect, minElev, maxElev, obstacles[i])) {
        return false;
      }
    }
    return true;
  };

  if (isFree(desiredX, desiredY)) {
    return { x: desiredX, y: desiredY };
  }

  // Smooth edge-sliding when dragging along another object
  if (typeof currentX === 'number' && typeof currentY === 'number') {
    if (isFree(desiredX, currentY)) return { x: desiredX, y: currentY };
    if (isFree(currentX, desiredY)) return { x: currentX, y: desiredY };
  }

  if (allowRadialNudge) {
    const radii = [24, 48, 72, 96, 128];
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (const r of radii) {
      for (const [dx, dy] of dirs) {
        const nx = Math.round(desiredX + dx * r);
        const ny = Math.round(desiredY + dy * r);
        if (isFree(nx, ny)) return { x: nx, y: ny };
      }
    }
  }

  return null;
}

export function resolveEditorTargetFootprint(
  target: RoomEditorTarget,
  slots: readonly TableSlot[],
  extra: RoomCustomizationExtra | null | undefined
): {
  halfW: number;
  halfH: number;
  currentX: number;
  currentY: number;
  elevationY: number;
  height?: number;
} | null {
  if (target.kind === 'TABLE') {
    const sl = slots[target.slotIndex];
    if (!sl) return null;
    if (isCounterBarSlot(sl)) {
      const gid = getBarGroupId(sl);
      const bounds = gid ? getBarGroupBounds(slots as TableSlot[], gid) : null;
      if (bounds) {
        return {
          halfW: (bounds.right - bounds.left) * 0.5,
          halfH: (bounds.bottom - bounds.top) * 0.5,
          currentX: bounds.centerX,
          currentY: bounds.centerY,
          elevationY: sl.surfaceElevationY ?? 0,
        };
      }
    }
    const r = getTableObstacleRect(sl);
    return {
      halfW: (r.right - r.left) * 0.5,
      halfH: (r.bottom - r.top) * 0.5,
      currentX: sl.x,
      currentY: sl.y,
      elevationY: sl.surfaceElevationY ?? 0,
    };
  }
  if (target.kind === 'PROP') {
    const p: RoomCustomProp | undefined = extra?.customProps.find((x) => x.id === target.propId);
    if (!p || p.kind === 'RUG') return null;
    const { halfW, halfH } = getPropHalfExtents(p.kind, p.scale, p.rotation);
    return {
      halfW,
      halfH,
      currentX: p.x,
      currentY: p.y,
      elevationY: p.surfaceElevationY ?? 0,
    };
  }
  if (target.kind === 'WALL_PANEL') {
    const w = extra?.wallPanels?.find((x) => x.id === target.wallId);
    if (!w || isPerimeterShellWall(w.id)) return null;
    const { halfW, halfH } = getWallPanelHalfExtents(w);
    return {
      halfW,
      halfH,
      currentX: w.x,
      currentY: w.y,
      elevationY: w.bottomY ?? 0,
      height: w.height,
    };
  }
  return null;
}
