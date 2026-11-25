import type { TableSlot } from '../../types/game';
import { getBarGroupId } from '../../engine/counterBarLogic';
import { isPointInsidePolygon } from '../../engine/floorTopology';
import {
  CustomRoomLayout,
  getCustomRoomCanonicalExtents,
} from '../customRoomCore';
import type {
  RoomCustomProp,
  RoomCustomizationExtra,
  RoomElevationZone,
  RoomWallPanel,
} from '../roomCustomizationTypes';

export interface DeckRectLike {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
  elevation: number;
  contour?: Array<[number, number]>;
}

const RIDER_FOOTPRINT_PAD = 14;
const RIDER_ELEV_TOL = 18;

export function isPointInsideDeckRect(
  x: number,
  y: number,
  rect: Pick<DeckRectLike, 'x' | 'y' | 'w' | 'd' | 'contour'>,
  pad = 0
): boolean {
  if (rect.contour && rect.contour.length >= 4) {
    if (isPointInsidePolygon(x, y, rect.contour)) return true;
    if (pad <= 0) return false;
    return (
      isPointInsidePolygon(x + pad, y, rect.contour) ||
      isPointInsidePolygon(x - pad, y, rect.contour) ||
      isPointInsidePolygon(x, y + pad, rect.contour) ||
      isPointInsidePolygon(x, y - pad, rect.contour)
    );
  }
  return (
    Math.abs(x - rect.x) <= rect.w * 0.5 + pad &&
    Math.abs(y - rect.y) <= rect.d * 0.5 + pad
  );
}

/**
 * Returns true if `(x, y)` lies inside any custom elevation deck or mezzanine/archway floor zone.
 */
export function isPointInsideAnyZone(
  x: number,
  y: number,
  extra: RoomCustomizationExtra | null | undefined,
  pad = 0
): boolean {
  if (!extra) return false;
  for (const ez of extra.elevationZones) {
    if (isPointInsideDeckRect(x, y, ez, pad)) return true;
  }
  for (const fz of extra.floorZones ?? []) {
    if (
      x >= fz.bounds.left - pad &&
      x <= fz.bounds.right + pad &&
      y >= fz.bounds.top - pad &&
      y <= fz.bounds.bottom + pad
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Computes the remaining resting surface elevation under `(x, y)` after excluding `excludeZoneId`.
 */
export function computeRemainingSurfaceElevationAt(
  x: number,
  y: number,
  excludeZoneId: string,
  extra: RoomCustomizationExtra
): number {
  let best = 0;
  for (const ez of extra.elevationZones) {
    if (ez.id === excludeZoneId) continue;
    if (isPointInsideDeckRect(x, y, ez, 4)) {
      if (Math.abs(ez.elevation) > Math.abs(best)) best = ez.elevation;
    }
  }
  for (const fz of extra.floorZones ?? []) {
    if (fz.id === excludeZoneId) continue;
    if (
      x >= fz.bounds.left &&
      x <= fz.bounds.right &&
      y >= fz.bounds.top &&
      y <= fz.bounds.bottom
    ) {
      if (Math.abs(fz.elevationY) > Math.abs(best)) best = fz.elevationY;
    }
  }
  return best;
}

function isRidingOnDeck(
  x: number,
  y: number,
  elev: number | undefined,
  deck: DeckRectLike
): boolean {
  if (deck.elevation === 0) return false;
  const curElev = elev ?? 0;
  return (
    Math.abs(curElev - deck.elevation) <= RIDER_ELEV_TOL &&
    isPointInsideDeckRect(x, y, deck, RIDER_FOOTPRINT_PAD)
  );
}

/**
 * Drops tables (including linked Counter Bar groups) and custom props that were resting
 * on a deleted elevation deck or floor zone back onto the remaining surface below.
 */
export function syncRidersOnDeckDeleted(
  slots: TableSlot[],
  extra: RoomCustomizationExtra,
  deletedDeck: DeckRectLike
): { nextSlots: TableSlot[] | null; nextProps: RoomCustomProp[] | null } {
  const affectedBarGroups = new Set<string>();
  for (const s of slots) {
    if (isRidingOnDeck(s.x, s.y, s.surfaceElevationY, deletedDeck)) {
      const gid = getBarGroupId(s);
      if (gid) affectedBarGroups.add(gid);
    }
  }

  let slotsChanged = false;
  const nextSlots = slots.map((s) => {
    const gid = getBarGroupId(s);
    const riding =
      isRidingOnDeck(s.x, s.y, s.surfaceElevationY, deletedDeck) ||
      (gid !== null && affectedBarGroups.has(gid));
    if (!riding) return s;
    const dropY = computeRemainingSurfaceElevationAt(s.x, s.y, deletedDeck.id, extra);
    if ((s.surfaceElevationY ?? 0) === dropY) return s;
    slotsChanged = true;
    return { ...s, surfaceElevationY: dropY === 0 ? undefined : dropY };
  });

  let propsChanged = false;
  const nextProps = extra.customProps.map((p) => {
    if (!isRidingOnDeck(p.x, p.y, p.surfaceElevationY, deletedDeck)) return p;
    const dropY = computeRemainingSurfaceElevationAt(p.x, p.y, deletedDeck.id, extra);
    if ((p.surfaceElevationY ?? 0) === dropY) return p;
    propsChanged = true;
    return { ...p, surfaceElevationY: dropY === 0 ? undefined : dropY };
  });

  return {
    nextSlots: slotsChanged ? nextSlots : null,
    nextProps: propsChanged ? nextProps : null,
  };
}

/**
 * Translates riding tables and custom props horizontally in lockstep when a deck/zone moves.
 */
export function syncRidersOnDeckMoved(
  slots: TableSlot[],
  props: RoomCustomProp[],
  prevDeck: DeckRectLike,
  dx: number,
  dy: number
): { nextSlots: TableSlot[] | null; nextProps: RoomCustomProp[] | null } {
  if (dx === 0 && dy === 0) return { nextSlots: null, nextProps: null };

  const affectedBarGroups = new Set<string>();
  for (const s of slots) {
    if (isRidingOnDeck(s.x, s.y, s.surfaceElevationY, prevDeck)) {
      const gid = getBarGroupId(s);
      if (gid) affectedBarGroups.add(gid);
    }
  }

  let slotsChanged = false;
  const nextSlots = slots.map((s) => {
    const gid = getBarGroupId(s);
    const riding =
      isRidingOnDeck(s.x, s.y, s.surfaceElevationY, prevDeck) ||
      (gid !== null && affectedBarGroups.has(gid));
    if (!riding) return s;
    slotsChanged = true;
    return { ...s, x: Math.round(s.x + dx), y: Math.round(s.y + dy) };
  });

  let propsChanged = false;
  const nextProps = props.map((p) => {
    if (!isRidingOnDeck(p.x, p.y, p.surfaceElevationY, prevDeck)) return p;
    propsChanged = true;
    return { ...p, x: Math.round(p.x + dx), y: Math.round(p.y + dy) };
  });

  return {
    nextSlots: slotsChanged ? nextSlots : null,
    nextProps: propsChanged ? nextProps : null,
  };
}

/**
 * Syncs riders when a deck is resized/reshaped or changes height: items still inside track
 * the new elevation, while items left overhanging outside drop cleanly to the surface below.
 */
export function syncRidersOnDeckResized(
  slots: TableSlot[],
  extra: RoomCustomizationExtra,
  prevDeck: RoomElevationZone,
  nextDeck: RoomElevationZone
): { nextSlots: TableSlot[] | null; nextProps: RoomCustomProp[] | null } {
  const ridingBarGroups = new Map<string, TableSlot[]>();
  for (const s of slots) {
    const gid = getBarGroupId(s);
    if (!gid) continue;
    const list = ridingBarGroups.get(gid) ?? [];
    list.push(s);
    ridingBarGroups.set(gid, list);
  }

  const barGroupTargetElev = new Map<string, number>();
  for (const [gid, members] of ridingBarGroups.entries()) {
    const wasRiding = members.some((m) =>
      isRidingOnDeck(m.x, m.y, m.surfaceElevationY, prevDeck)
    );
    if (!wasRiding) continue;
    const avgX = members.reduce((sum, m) => sum + m.x, 0) / members.length;
    const avgY = members.reduce((sum, m) => sum + m.y, 0) / members.length;
    const centerInside = isPointInsideDeckRect(avgX, avgY, nextDeck, RIDER_FOOTPRINT_PAD);
    const anyInside =
      centerInside ||
      members.some((m) => isPointInsideDeckRect(m.x, m.y, nextDeck, RIDER_FOOTPRINT_PAD));
    const targetElev = anyInside
      ? nextDeck.elevation
      : computeRemainingSurfaceElevationAt(avgX, avgY, nextDeck.id, extra);
    barGroupTargetElev.set(gid, targetElev);
  }

  let slotsChanged = false;
  const nextSlots = slots.map((s) => {
    const gid = getBarGroupId(s);
    if (gid && barGroupTargetElev.has(gid)) {
      const targetElev = barGroupTargetElev.get(gid)!;
      if ((s.surfaceElevationY ?? 0) === targetElev) return s;
      slotsChanged = true;
      return { ...s, surfaceElevationY: targetElev === 0 ? undefined : targetElev };
    }
    if (!isRidingOnDeck(s.x, s.y, s.surfaceElevationY, prevDeck)) return s;
    const stillInside = isPointInsideDeckRect(s.x, s.y, nextDeck, RIDER_FOOTPRINT_PAD);
    const targetElev = stillInside
      ? nextDeck.elevation
      : computeRemainingSurfaceElevationAt(s.x, s.y, nextDeck.id, extra);
    if ((s.surfaceElevationY ?? 0) === targetElev) return s;
    slotsChanged = true;
    return { ...s, surfaceElevationY: targetElev === 0 ? undefined : targetElev };
  });

  let propsChanged = false;
  const nextProps = extra.customProps.map((p) => {
    if (!isRidingOnDeck(p.x, p.y, p.surfaceElevationY, prevDeck)) return p;
    const stillInside = isPointInsideDeckRect(p.x, p.y, nextDeck, RIDER_FOOTPRINT_PAD);
    const targetElev = stillInside
      ? nextDeck.elevation
      : computeRemainingSurfaceElevationAt(p.x, p.y, nextDeck.id, extra);
    if ((p.surfaceElevationY ?? 0) === targetElev) return p;
    propsChanged = true;
    return { ...p, surfaceElevationY: targetElev === 0 ? undefined : targetElev };
  });

  return {
    nextSlots: slotsChanged ? nextSlots : null,
    nextProps: propsChanged ? nextProps : null,
  };
}

/**
 * Keeps seeded perimeter walls (`wall_back`, `wall_left`, `wall_right`) aligned to the
 * room edges when the user resizes the room, while leaving custom user-built walls untouched.
 */
export function syncDefaultPerimeterWallPanels(
  prevLayout: CustomRoomLayout,
  nextLayout: CustomRoomLayout,
  wallPanels: RoomWallPanel[] | undefined
): RoomWallPanel[] | null {
  if (!wallPanels || wallPanels.length === 0) return null;
  const prevExt = getCustomRoomCanonicalExtents(prevLayout);
  const nextExt = getCustomRoomCanonicalExtents(nextLayout);
  if (
    prevExt.canonLeftX === nextExt.canonLeftX &&
    prevExt.canonRightX === nextExt.canonRightX &&
    prevExt.canonTopY === nextExt.canonTopY &&
    prevExt.canonBotY === nextExt.canonBotY
  ) {
    return null;
  }

  const nextCenterX = Math.round((nextExt.canonLeftX + nextExt.canonRightX) * 0.5);
  const nextCenterY = Math.round((nextExt.canonTopY + nextExt.canonBotY) * 0.5);
  const ALIGN_TOL = 28;
  let changed = false;

  const updated = wallPanels.map((w) => {
    const halfT = w.thickness * 0.5;
    if (
      w.id === 'wall_back' &&
      Math.abs(w.y - (prevExt.canonTopY - halfT)) <= ALIGN_TOL
    ) {
      changed = true;
      return {
        ...w,
        x: nextCenterX,
        y: Math.round(nextExt.canonTopY - halfT),
        length: Math.round(nextExt.roomWidth + w.thickness * 2),
      };
    }
    if (
      w.id === 'wall_left' &&
      Math.abs(w.x - (prevExt.canonLeftX - halfT)) <= ALIGN_TOL
    ) {
      changed = true;
      return {
        ...w,
        x: Math.round(nextExt.canonLeftX - halfT),
        y: nextCenterY,
        length: Math.round(nextExt.roomHeight + w.thickness * 2),
      };
    }
    if (
      w.id === 'wall_right' &&
      Math.abs(w.x - (prevExt.canonRightX + halfT)) <= ALIGN_TOL
    ) {
      changed = true;
      return {
        ...w,
        x: Math.round(nextExt.canonRightX + halfT),
        y: nextCenterY,
        length: Math.round(nextExt.roomHeight + w.thickness * 2),
      };
    }
    return w;
  });

  return changed ? updated : null;
}
