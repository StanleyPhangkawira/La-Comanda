import type {
  FloorZoneNode,
  ZoneEdgeSide,
  ZonePortal,
  ZonePortalKind,
} from '../../../engine/topology/floorZoneGraphTypes';

export interface PaintZoneDragOptions {
  floorLevel?: number;
  elevationY?: number;
  floorMaterialId?: string;
  wallMaterialId?: string;
  portalKind?: ZonePortalKind;
  snapGrid?: boolean;
  label?: string;
}

/**
 * Converts a pointer drag rectangle between `startPt` and `endPt` into a grid-snapped connected
 * `FloorZoneNode` (minimum `120x96` footprint so stairs and tables have safe room).
 */
export function buildPaintedZoneFromDrag(
  startPt: { x: number; y: number },
  endPt: { x: number; y: number },
  options: PaintZoneDragOptions = {}
): FloorZoneNode {
  const step = options.snapGrid === false ? 1 : 16;
  const snap = (v: number) => Math.round(v / step) * step;

  let left = snap(Math.min(startPt.x, endPt.x));
  let right = snap(Math.max(startPt.x, endPt.x));
  let top = snap(Math.min(startPt.y, endPt.y));
  let bottom = snap(Math.max(startPt.y, endPt.y));

  if (right - left < 120) {
    const cx = (left + right) * 0.5;
    left = snap(cx - 64);
    right = snap(cx + 64);
  }
  if (bottom - top < 96) {
    const cy = (top + bottom) * 0.5;
    top = snap(cy - 48);
    bottom = snap(cy + 48);
  }

  const floorLevel = options.floorLevel ?? 1;
  const elevationY =
    options.elevationY ?? (floorLevel >= 1 ? 36 * floorLevel : floorLevel < 0 ? -16 : 0);

  return {
    id: `zone_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: options.label ?? (floorLevel >= 1 ? 'Mezzanine' : 'Patio Zone'),
    floorLevel,
    elevationY,
    bounds: { left, right, top, bottom },
    contour: [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ],
    floorMaterialId: options.floorMaterialId,
    wallMaterialId: options.wallMaterialId,
    hasRailing: elevationY > 8,
    hasSteps: elevationY > 8,
  };
}

/**
 * Automatically chooses the cleanest edge of `zone` facing `anchorTarget` (e.g. room center or
 * adjacent neighbor zone) and generates a connected `ZonePortal` (`stair`, `ramp`, or `archway`).
 */
export function autoJoinZonePortal(params: {
  zone: FloorZoneNode;
  neighborZoneId?: string;
  anchorTarget?: { x: number; y: number };
  portalKind?: ZonePortalKind;
  width?: number;
}): ZonePortal {
  const {
    zone,
    neighborZoneId = 'ground',
    anchorTarget = { x: 720, y: 460 },
    portalKind,
    width = 88,
  } = params;

  const cx = (zone.bounds.left + zone.bounds.right) * 0.5;
  const cy = (zone.bounds.top + zone.bounds.bottom) * 0.5;
  const dx = anchorTarget.x - cx;
  const dy = anchorTarget.y - cy;

  let side: ZoneEdgeSide = 'front';
  if (Math.abs(dy) >= Math.abs(dx) * 0.85) {
    side = dy >= 0 ? 'front' : 'back';
  } else {
    side = dx < 0 ? 'left' : 'right';
  }

  const resolvedKind: ZonePortalKind =
    portalKind ?? (Math.abs(zone.elevationY) <= 4 ? 'archway' : 'stair');
  const runLength = resolvedKind === 'archway' ? 24 : 52;
  const inset = 12;

  let fromPoint = { x: cx, y: zone.bounds.bottom + runLength };
  let toPoint = { x: cx, y: zone.bounds.bottom - inset };

  if (side === 'back') {
    fromPoint = { x: cx, y: zone.bounds.top - runLength };
    toPoint = { x: cx, y: zone.bounds.top + inset };
  } else if (side === 'left') {
    fromPoint = { x: zone.bounds.left - runLength, y: cy };
    toPoint = { x: zone.bounds.left + inset, y: cy };
  } else if (side === 'right') {
    fromPoint = { x: zone.bounds.right + runLength, y: cy };
    toPoint = { x: zone.bounds.right - inset, y: cy };
  }

  return {
    id: `portal_${zone.id}_${side}`,
    kind: resolvedKind,
    fromZoneId: neighborZoneId,
    toZoneId: zone.id,
    side,
    fromPoint,
    toPoint,
    width: Math.min(width, Math.max(48, (side === 'front' || side === 'back' ? zone.bounds.right - zone.bounds.left : zone.bounds.bottom - zone.bounds.top) - 16)),
    runLength,
  };
}
