import type { WallItemTransform } from '../customRoomLayout';
import type { RoomWallPanel } from '../roomCustomizationTypes';
import type { WallItemSpec } from '../../components/diorama3d/world1DecorZoneSync';

export const DEFAULT_WALL_THICKNESS = 24;
export const DEFAULT_WALL_HEIGHT = 1120;
export const MIN_WALL_LENGTH = 64;
export const MIN_WALL_THICKNESS = 16;
export const MAX_WALL_THICKNESS = 480;
export const MIN_WALL_HEIGHT = 64;
export const MIN_WALL_BOTTOM_Y = -128;
export const MAX_WALL_TOP_Y = 3600;

export interface RoomWallSeedBounds {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
}

export type WallResizeHandle = 'left' | 'right' | 'top' | 'bottom' | 'front' | 'back';

export interface WallPanelEndpoints {
  a: { x: number; y: number };
  b: { x: number; y: number };
  tx: number;
  ty: number;
  nx: number;
  ny: number;
}

/**
 * Seeds the 3 default independent thick 3D walls (`wall_back`, `wall_left`, `wall_right`)
 * from canonical room bounds so their inner faces align flush with `leftX / rightX / topY`.
 */
export function seedDefaultWallPanels(
  bounds: RoomWallSeedBounds,
  wallMaterialId?: string
): RoomWallPanel[] {
  const thickness = DEFAULT_WALL_THICKNESS;
  const height = DEFAULT_WALL_HEIGHT;
  const width = Math.max(MIN_WALL_LENGTH, bounds.rightX - bounds.leftX);
  const depth = Math.max(MIN_WALL_LENGTH, bounds.botY - bounds.topY);
  const centerX = (bounds.leftX + bounds.rightX) * 0.5;
  const centerY = (bounds.topY + bounds.botY) * 0.5;
  const matField = wallMaterialId ? { wallMaterialId } : {};

  return [
    {
      id: 'wall_back',
      x: Math.round(centerX),
      y: Math.round(bounds.topY - thickness * 0.5),
      length: Math.round(width + thickness * 2),
      bottomY: 0,
      height,
      thickness,
      rotationY: 0,
      ...matField,
    },
    {
      id: 'wall_left',
      x: Math.round(bounds.leftX - thickness * 0.5),
      y: Math.round(centerY),
      length: Math.round(depth),
      bottomY: 0,
      height,
      thickness,
      rotationY: Math.PI / 2,
      ...matField,
    },
    {
      id: 'wall_right',
      x: Math.round(bounds.rightX + thickness * 0.5),
      y: Math.round(centerY),
      length: Math.round(depth),
      bottomY: 0,
      height,
      thickness,
      rotationY: -Math.PI / 2,
      ...matField,
    },
  ];
}

/**
 * Resolves the canonical 2D endpoints `a` (-X) and `b` (+X), unit tangent `(tx, ty)`,
 * and unit inward normal `(nx, ny)` for a `RoomWallPanel`.
 */
export function resolveWallPanelEndpoints(panel: RoomWallPanel): WallPanelEndpoints {
  const tx = Math.cos(panel.rotationY);
  const ty = -Math.sin(panel.rotationY);
  const nx = Math.sin(panel.rotationY);
  const ny = Math.cos(panel.rotationY);
  const halfLen = panel.length * 0.5;
  return {
    a: { x: panel.x - tx * halfLen, y: panel.y - ty * halfLen },
    b: { x: panel.x + tx * halfLen, y: panel.y + ty * halfLen },
    tx,
    ty,
    nx,
    ny,
  };
}

/**
 * Resizes a `RoomWallPanel` along one of its 4 directional handles (`left`, `right`, `top`, `bottom`):
 * - `left` / `right`: anchors the opposite endpoint and accepts either a target canonical `{ x, y }`
 *   point or a scalar length delta (`+` lengthens outward, `-` shortens inward).
 * - `top`: adjusts `height` while keeping `bottomY` anchored.
 * - `bottom`: adjusts `bottomY` while keeping `bottomY + height` anchored.
 */
export function resizeWallPanelByHandle(
  panel: RoomWallPanel,
  handle: WallResizeHandle,
  deltaOrPoint: { x: number; y: number } | number,
  snapStep = 0
): RoomWallPanel {
  const snap = (v: number) =>
    snapStep > 1 ? Math.round(v / snapStep) * snapStep : Math.round(v);

  if (handle === 'top') {
    const rawDelta = typeof deltaOrPoint === 'number' ? deltaOrPoint : 0;
    const nextH = Math.max(
      MIN_WALL_HEIGHT,
      Math.min(MAX_WALL_TOP_Y - panel.bottomY, snap(panel.height + rawDelta))
    );
    return { ...panel, height: nextH };
  }

  if (handle === 'bottom') {
    const rawDelta = typeof deltaOrPoint === 'number' ? deltaOrPoint : 0;
    const topY = panel.bottomY + panel.height;
    const nextBottom = Math.max(
      MIN_WALL_BOTTOM_Y,
      Math.min(topY - MIN_WALL_HEIGHT, snap(panel.bottomY + rawDelta))
    );
    return {
      ...panel,
      bottomY: nextBottom,
      height: Math.max(MIN_WALL_HEIGHT, Math.round(topY - nextBottom)),
    };
  }

  const { a, b, tx, ty, nx, ny } = resolveWallPanelEndpoints(panel);
  if (handle === 'front' || handle === 'back') {
    const halfT = panel.thickness * 0.5;
    if (handle === 'front') {
      const anchorX = panel.x - nx * halfT;
      const anchorY = panel.y - ny * halfT;
      const rawThick =
        typeof deltaOrPoint === 'number'
          ? panel.thickness + deltaOrPoint
          : (deltaOrPoint.x - anchorX) * nx + (deltaOrPoint.y - anchorY) * ny;
      const nextThick = Math.max(MIN_WALL_THICKNESS, Math.min(MAX_WALL_THICKNESS, snap(rawThick)));
      return {
        ...panel,
        x: Math.round(anchorX + nx * nextThick * 0.5),
        y: Math.round(anchorY + ny * nextThick * 0.5),
        thickness: nextThick,
      };
    }
    const anchorX = panel.x + nx * halfT;
    const anchorY = panel.y + ny * halfT;
    const rawThick =
      typeof deltaOrPoint === 'number'
        ? panel.thickness + deltaOrPoint
        : -((deltaOrPoint.x - anchorX) * nx + (deltaOrPoint.y - anchorY) * ny);
    const nextThick = Math.max(MIN_WALL_THICKNESS, Math.min(MAX_WALL_THICKNESS, snap(rawThick)));
    return {
      ...panel,
      x: Math.round(anchorX - nx * nextThick * 0.5),
      y: Math.round(anchorY - ny * nextThick * 0.5),
      thickness: nextThick,
    };
  }
  if (handle === 'left') {
    const rawLen =
      typeof deltaOrPoint === 'number'
        ? panel.length + deltaOrPoint
        : -((deltaOrPoint.x - b.x) * tx + (deltaOrPoint.y - b.y) * ty);
    const nextLen = Math.max(MIN_WALL_LENGTH, snap(rawLen));
    const nextAx = b.x - tx * nextLen;
    const nextAy = b.y - ty * nextLen;
    return {
      ...panel,
      x: Math.round((nextAx + b.x) * 0.5),
      y: Math.round((nextAy + b.y) * 0.5),
      length: nextLen,
    };
  }

  const rawLen =
    typeof deltaOrPoint === 'number'
      ? panel.length + deltaOrPoint
      : (deltaOrPoint.x - a.x) * tx + (deltaOrPoint.y - a.y) * ty;
  const nextLen = Math.max(MIN_WALL_LENGTH, snap(rawLen));
  const nextBx = a.x + tx * nextLen;
  const nextBy = a.y + ty * nextLen;
  return {
    ...panel,
    x: Math.round((a.x + nextBx) * 0.5),
    y: Math.round((a.y + nextBy) * 0.5),
    length: nextLen,
  };
}

/**
 * Returns `true` iff at least one `RoomWallPanel` physically supports a wall fixture
 * centered at `pos` with horizontal half-width `halfW` and vertical half-height `halfH`.
 * Returns `false` when `wallPanels` is empty (`[]`).
 */
export function isFixtureSupportedByWallPanels(
  pos: { x: number; y: number; elevationY: number },
  halfW: number,
  halfH: number,
  wallPanels: readonly RoomWallPanel[]
): boolean {
  for (let i = 0; i < wallPanels.length; i++) {
    const panel = wallPanels[i];
    const dx = pos.x - panel.x;
    const dy = pos.y - panel.y;
    const tx = Math.cos(panel.rotationY);
    const ty = -Math.sin(panel.rotationY);
    const nx = Math.sin(panel.rotationY);
    const ny = Math.cos(panel.rotationY);

    const along = dx * tx + dy * ty;
    const perp = Math.abs(dx * nx + dy * ny);
    if (perp > panel.thickness * 0.5 + 18) continue;
    if (Math.abs(along) + halfW > panel.length * 0.5 + 12) continue;
    if (
      pos.elevationY - halfH < panel.bottomY - 8 ||
      pos.elevationY + halfH > panel.bottomY + panel.height + 8
    ) {
      continue;
    }
    if (panel.openings && panel.openings.length > 0) {
      const localY = pos.elevationY - panel.bottomY;
      const overlapsOpening = panel.openings.some(
        (op) =>
          Math.abs(along - op.offsetAlong) < op.width * 0.5 + halfW - 10 &&
          localY + halfH > op.sillY + 8 &&
          localY - halfH < op.sillY + op.height - 8
      );
      if (overlapsOpening) continue;
    }
    return true;
  }
  return false;
}

/** Resolves the canonical 3D pose `{ x, y, elevationY }` of a `WallItemSpec`. */
export function getWallSpecCanonPose(
  spec: WallItemSpec,
  bounds: { canonLeftX: number; canonRightX: number; canonTopY: number; canonBotY: number },
  wallItems?: Record<string, WallItemTransform>
): { x: number; y: number; elevationY: number } {
  const override = wallItems?.[spec.id];
  const rawAlong = override?.along ?? spec.defaultAlong;
  const rawHeight = override?.height ?? spec.defaultHeight;
  const along = Math.max(spec.minAlong, Math.min(spec.maxAlong, rawAlong));
  const elevationY = Math.max(spec.minHeight, Math.min(spec.maxHeight, rawHeight));
  if (spec.wall === 'back') {
    return { x: along, y: bounds.canonTopY, elevationY };
  }
  return {
    x: spec.wall === 'left' ? bounds.canonLeftX : bounds.canonRightX,
    y: along,
    elevationY,
  };
}

/** Resolves the canonical 3D pose `{ x, y, elevationY }` and half-extents of the `COCINA` range hood. */
export function getCocinaHoodCanonPose(bounds: {
  canonLeftX: number;
  canonRightX: number;
  canonTopY: number;
}): { x: number; y: number; elevationY: number; halfW: number; halfH: number } {
  const x = Math.max(
    bounds.canonLeftX + 180,
    Math.min(bounds.canonRightX - 140, bounds.canonRightX - 154)
  );
  return {
    x,
    y: bounds.canonTopY,
    elevationY: 310,
    halfW: 90,
    halfH: 165,
  };
}
