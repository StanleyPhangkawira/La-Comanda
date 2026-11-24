import { TableSlot } from '../../../types/game';
import {
  getBarGroupBounds,
  getBarGroupId,
  isCounterBarSlot,
  isSameBarGroup,
} from '../../../engine/counterBarLogic';
import { countDistinctTableUnits } from '../../../utils/editor/counterBarEditorOps';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { isPointInsideAnyZone } from '../../../utils/editor/deckRiderSync';
import { isPointInsidePolygon } from '../../../engine/floorTopology';
import { getContourBoundingBox } from '../../../utils/tableEditorBounds';
import {
  CustomRoomLayout,
  RoomEditorTarget,
} from '../../../utils/customRoomLayout';
import { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import {
  DioramaRoomSize,
  getRoomBounds,
} from '../../diorama2d/dioramaPerspective';
import {
  EditorDragGuides,
  makeEditorTargetKey,
} from '../../diorama2d/viewer/editor/editorToolTypes';

export interface DragGuideEvaluation {
  snappedX: number;
  snappedY: number;
  isTossReady: boolean;
  guides: EditorDragGuides;
}

const ALIGN_THRESHOLD = 14;
const TOSS_MARGIN = 46;
const PINCH_DIST = 114;

function isWithinExpandedFloor(
  x: number,
  y: number,
  b: { canonLeftX: number; canonRightX: number; canonTopY: number; canonBotY: number },
  contour?: ReadonlyArray<readonly [number, number]> | null,
  extra?: RoomCustomizationExtra | null
): boolean {
  if (extra && isPointInsideAnyZone(x, y, extra, TOSS_MARGIN)) {
    return true;
  }
  if (!contour || contour.length < 4) {
    return (
      x >= b.canonLeftX - TOSS_MARGIN &&
      x <= b.canonRightX + TOSS_MARGIN &&
      y >= b.canonTopY - TOSS_MARGIN &&
      y <= b.canonBotY + TOSS_MARGIN
    );
  }
  if (isPointInsidePolygon(x, y, contour)) return true;
  const box = getContourBoundingBox(contour);
  if (
    x < box.leftX - TOSS_MARGIN ||
    x > box.rightX + TOSS_MARGIN ||
    y < box.topY - TOSS_MARGIN ||
    y > box.botY + TOSS_MARGIN
  ) {
    return false;
  }
  // Check distance to any polygon edge so expanded non-rectangular rooms still have a clean 46px perimeter margin
  const maxDistSq = TOSS_MARGIN * TOSS_MARGIN;
  for (let i = 0; i < contour.length; i++) {
    const [ax, ay] = contour[i];
    const [bx, by] = contour[(i + 1) % contour.length];
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / lenSq)) : 0;
    const dx = x - (ax + abx * t);
    const dy = y - (ay + aby * t);
    if (dx * dx + dy * dy <= maxDistSq) return true;
  }
  return false;
}

/**
 * Evaluates soft magnetic X/Z chalk alignment lines, walkway pinch warning ring,
 * and toss-off-floor deletion zone while dragging a room editor target.
 */
export function evaluateEditorDragGuides(params: {
  target: RoomEditorTarget;
  rawX: number;
  rawY: number;
  slots: TableSlot[];
  extra: RoomCustomizationExtra | null;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  freeform: boolean;
}): DragGuideEvaluation {
  const { target, rawX, rawY, slots, extra, roomSize, customLayout, freeform } = params;
  const b = getRoomBounds(roomSize, customLayout);
  const draggingTargetKey = makeEditorTargetKey(target);

  const canToss =
    target.kind === 'PROP' ||
    target.kind === 'ELEVATION' ||
    target.kind === 'WALL_PANEL' ||
    (target.kind === 'TABLE' && countDistinctTableUnits(slots) > 1);

  const isTossReady =
    canToss && !isWithinExpandedFloor(rawX, rawY, b, extra?.customContour, extra);

  let snappedX = rawX;
  let snappedY = rawY;
  let snapX: number | null = null;
  let snapY: number | null = null;
  let pinchX: number | null = null;
  let pinchY: number | null = null;

  if (!isTossReady && !freeform && (target.kind === 'TABLE' || target.kind === 'PROP')) {
    const draggedSlot = target.kind === 'TABLE' ? slots[target.slotIndex] : null;
    const peerPoints: Array<{ x: number; y: number; isTable: boolean }> = [];
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (target.kind === 'TABLE' && s.slotIndex === target.slotIndex) continue;
      if (draggedSlot && isSameBarGroup(draggedSlot, s)) continue;
      if (isCounterBarSlot(s) && (s.barSeatIndex ?? 0) !== 0) continue;
      const peerGid = getBarGroupId(s);
      if (peerGid) {
        const pb = getBarGroupBounds(slots, peerGid);
        if (pb) peerPoints.push({ x: pb.centerX, y: pb.centerY, isTable: true });
      } else {
        peerPoints.push({ x: s.x, y: s.y, isTable: true });
      }
    }
    if (extra) {
      for (let i = 0; i < extra.customProps.length; i++) {
        const p = extra.customProps[i];
        if (target.kind === 'PROP' && p.id === target.propId) continue;
        peerPoints.push({ x: p.x, y: p.y, isTable: false });
      }
    }

    let bestDx = ALIGN_THRESHOLD + 1;
    let bestDy = ALIGN_THRESHOLD + 1;
    for (let i = 0; i < peerPoints.length; i++) {
      const pt = peerPoints[i];
      const dx = Math.abs(rawX - pt.x);
      const dy = Math.abs(rawY - pt.y);
      if (dx < bestDx) {
        bestDx = dx;
        snapX = pt.x;
      }
      if (dy < bestDy) {
        bestDy = dy;
        snapY = pt.y;
      }
      if (target.kind === 'TABLE' && pt.isTable) {
        const dist = Math.hypot(rawX - pt.x, rawY - pt.y);
        if (dist < PINCH_DIST) {
          pinchX = (rawX + pt.x) * 0.5;
          pinchY = (rawY + pt.y) * 0.5;
        }
      }
    }
    if (snapX !== null) snappedX = snapX;
    if (snapY !== null) snappedY = snapY;
  }

  return {
    snappedX,
    snappedY,
    isTossReady,
    guides: {
      snapX,
      snapY,
      pinchX,
      pinchY,
      hoveredTargetKey: null,
      draggingTargetKey,
      isTossReady,
    },
  };
}

/**
 * Resolves the canonical 3D anchor position of any selected RoomEditorTarget so
 * the screen-space Radial Petal Menu tracks the object cleanly even while orbiting.
 */
export function resolveEditorTargetAnchor3D(
  target: RoomEditorTarget,
  slots: TableSlot[],
  extra: RoomCustomizationExtra | null,
  roomSize: DioramaRoomSize,
  customLayout: CustomRoomLayout | null
): { canonX: number; canonY: number; height: number } | null {
  const b = getRoomBounds(roomSize, customLayout);
  if (target.kind === 'TABLE') {
    const slot = slots[target.slotIndex];
    if (!slot) return null;
    const baseH = (slot.surfaceElevationY ?? 0) + 48;
    const gid = getBarGroupId(slot);
    if (gid) {
      const bounds = getBarGroupBounds(slots, gid);
      if (bounds) return { canonX: bounds.centerX, canonY: bounds.centerY, height: baseH };
    }
    return { canonX: slot.x, canonY: slot.y, height: baseH };
  }
  if (target.kind === 'PROP') {
    const prop = extra?.customProps.find((p) => p.id === target.propId);
    if (!prop) return null;
    return { canonX: prop.x, canonY: prop.y, height: (prop.surfaceElevationY ?? 0) + 46 };
  }
  if (target.kind === 'ELEVATION') {
    const ez = extra?.elevationZones.find((z) => z.id === target.zoneId);
    if (ez) return { canonX: ez.x, canonY: ez.y, height: Math.max(0, ez.elevation) + 34 };
    const fz = extra?.floorZones?.find((z) => z.id === target.zoneId);
    if (fz) {
      return {
        canonX: (fz.bounds.left + fz.bounds.right) * 0.5,
        canonY: (fz.bounds.top + fz.bounds.bottom) * 0.5,
        height: Math.max(0, fz.elevationY) + 36,
      };
    }
    return null;
  }
  if (target.kind === 'KITCHEN') {
    const k = customLayout?.kitchenZone;
    return {
      canonX: k?.x ?? (b.kitchenLeftX + b.kitchenRightX) * 0.5,
      canonY: k?.y ?? (b.canonTopY + b.canonBotY) * 0.5,
      height: 54,
    };
  }
  if (target.kind === 'WAITING_LINE') {
    const w = customLayout?.waitingZone;
    return {
      canonX: w?.x ?? b.canonLeftX + 60,
      canonY: w?.topY ?? b.canonTopY + 110,
      height: 44,
    };
  }
  if (target.kind === 'STATION') {
    const st = customLayout?.stations?.[target.stationId];
    if (st) return { canonX: st.x, canonY: st.y, height: 48 };
    return {
      canonX: (b.canonLeftX + b.canonRightX) * 0.5,
      canonY: (b.canonTopY + b.canonBotY) * 0.5,
      height: 48,
    };
  }
  if (target.kind === 'DECOR_ZONE') {
    const dz = customLayout?.decorZones?.[target.decorId];
    return {
      canonX: dz?.x ?? (b.canonLeftX + b.canonRightX) * 0.5,
      canonY: dz?.y ?? (b.canonTopY + b.canonBotY) * 0.5,
      height: 24,
    };
  }
  if (target.kind === 'WALL_ITEM') {
    const wi = customLayout?.wallItems?.[target.itemId];
    const along = wi?.along ?? 640;
    const h = wi?.height ?? 110;
    if (target.wall === 'back') return { canonX: along, canonY: b.canonTopY, height: h };
    return {
      canonX: target.wall === 'left' ? b.canonLeftX : b.canonRightX,
      canonY: along,
      height: h,
    };
  }
  if (target.kind === 'WALL_PANEL') {
    const panel =
      extra?.wallPanels?.find((w) => w.id === target.wallId) ??
      seedDefaultWallPanels({
        leftX: b.canonLeftX,
        rightX: b.canonRightX,
        topY: b.canonTopY,
        botY: b.canonBotY,
      }).find((w) => w.id === target.wallId);
    if (!panel) return null;
    return {
      canonX: panel.x,
      canonY: panel.y,
      height: panel.bottomY + Math.min(220, panel.height * 0.5),
    };
  }
  return null;
}
