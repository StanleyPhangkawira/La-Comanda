import {
  CustomRoomShape,
  DeckSupportStyle,
  ElevationMaterialStyle,
  FloorSlab,
  FloorSlabKind,
  FloorSlabRailingMode,
  FloorSlabSupportStyle,
  getCustomRoomContour,
  RoomCustomizationExtra,
  RoomCustomProp,
  RoomElevationZone,
  RoomWallPanel,
} from '../../../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../../../utils/customRoomLayout';
import { DioramaRoomSize, getRoomBounds } from '../../dioramaPerspective';
import {
  resolveCanonicalFloorSlabs,
  RoomSlabBaseBounds,
  storyFromElevation,
  syncExtraWithFloorSlabs,
} from '../../../../utils/editor/floorSlabModel';
import {
  clampSlabElevation,
  resizeFloorSlabToBounds,
  translateFloorSlab,
} from '../../../../utils/editor/floorSlabSculpt';
import { computePolygonBounds, rectToContour } from '../../../../utils/editor/polygonBoolean2d';
import { seedDefaultWallPanels } from '../../../../utils/editor/wallFixtureAttachment';
import { deriveContourPerimeterWallPanels } from '../../../../utils/editor/wallGraphSolver';

export interface AddPlatformOrPitParams {
  kind: 'PLATFORM' | 'SUNKEN';
  rect: { x: number; y: number; w: number; d: number };
  elevationY: number;
  label?: string;
  materialStyle?: ElevationMaterialStyle;
  supportStyle?: FloorSlabSupportStyle;
  railingMode?: FloorSlabRailingMode;
  hasSteps?: boolean;
  floorMaterialId?: string;
}

function makeRectFloorSlab(params: {
  rect: { x: number; y: number; w: number; d: number };
  minW: number;
  minD: number;
  elevationY: number;
  kind: FloorSlabKind;
  label: string;
  supportStyle: FloorSlabSupportStyle;
  railingMode: FloorSlabRailingMode;
  hasSteps: boolean;
  materialStyle: ElevationMaterialStyle;
  floorMaterialId?: string;
}): FloorSlab {
  const elev = clampSlabElevation(params.elevationY);
  const cx = Math.round(params.rect.x);
  const cy = Math.round(params.rect.y);
  const hw = Math.round(Math.max(params.minW, Math.round(params.rect.w)) * 0.5);
  const hd = Math.round(Math.max(params.minD, Math.round(params.rect.d)) * 0.5);
  return {
    id: `elev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    label: params.label,
    story: storyFromElevation(elev, params.kind),
    kind: params.kind,
    elevationY: elev,
    contour: rectToContour(cx - hw, cy - hd, cx + hw, cy + hd),
    supportStyle: params.supportStyle,
    railingMode: params.railingMode,
    hasSteps: params.hasSteps,
    materialStyle: params.materialStyle,
    ...(params.floorMaterialId ? { floorMaterialId: params.floorMaterialId } : {}),
  };
}

/**
 * Re-derives auto-contour perimeter walls across ALL `1F` ground islands while preserving
 * existing carved `openings` (`WINDOW` / `ARCHWAY`) and per-wall materials.
 */
export function deriveGroundWallsIfAutoWrapped(
  prevExtra: RoomCustomizationExtra,
  slabs: readonly FloorSlab[]
): RoomWallPanel[] | undefined {
  if (prevExtra.autoWrapContourWalls === false) return prevExtra.wallPanels;
  const groundSlabs = slabs.filter((s) => s.kind === 'GROUND' && s.contour.length >= 4);
  if (groundSlabs.length === 0) return prevExtra.wallPanels;
  return deriveContourPerimeterWallPanels(
    groundSlabs[0].contour,
    prevExtra.wallPanels,
    prevExtra.activeMaterials?.wall,
    groundSlabs.map((g) => ({ contour: g.contour, bottomY: 0 }))
  );
}

/** Builds a clean rectangular `PLATFORM` or `SUNKEN` `FloorSlab` with normalized defaults. */
export function buildPlatformOrPitSlab(params: AddPlatformOrPitParams): FloorSlab {
  const elev = clampSlabElevation(params.elevationY);
  const kind: FloorSlabKind = params.kind === 'SUNKEN' || elev < -4 ? 'SUNKEN' : 'PLATFORM';
  return makeRectFloorSlab({
    rect: params.rect,
    minW: 64,
    minD: 64,
    elevationY: elev,
    kind,
    label:
      params.label ??
      (kind === 'SUNKEN' ? 'Sunken Pit' : elev >= 56 ? 'Mezz Loft' : 'Raised Platform'),
    supportStyle: params.supportStyle ?? (elev >= 112 ? 'SUPPORTS' : 'AUTO'),
    railingMode: params.railingMode ?? (kind === 'SUNKEN' ? 'NONE' : 'AUTO'),
    hasSteps: params.hasSteps ?? (kind === 'PLATFORM' && elev > 0),
    materialStyle: params.materialStyle ?? (kind === 'SUNKEN' ? 'STONE_TERRACE' : 'WOOD_DECK'),
    floorMaterialId: params.floorMaterialId,
  });
}

/** Builds a `FloorSlab` from legacy `handleAddElevationZoneAt` parameters. */
export function buildElevationZoneSlab(
  kind: 'RAISED' | 'SUNKEN',
  rect: { x: number; y: number; w: number; d: number },
  opts: {
    materialStyle?: ElevationMaterialStyle;
    elevation?: number;
    supportStyle?: DeckSupportStyle;
    floorMaterialId?: string;
    label?: string;
    hasSteps?: boolean;
    hasRailing?: boolean;
    isFreeFloor?: boolean;
  }
): FloorSlab {
  const elev = clampSlabElevation(opts.elevation ?? (opts.isFreeFloor ? 0 : kind === 'RAISED' ? 28 : -24));
  const slabKind: FloorSlabKind =
    elev < -4
      ? 'SUNKEN'
      : opts.isFreeFloor && Math.abs(elev) <= 4
      ? 'GROUND'
      : opts.isFreeFloor
      ? 'UPPER'
      : 'PLATFORM';
  return makeRectFloorSlab({
    rect,
    minW: 96,
    minD: 84,
    elevationY: elev,
    kind: slabKind,
    label:
      opts.label ??
      (opts.isFreeFloor ? 'Floor Slab' : elev < 0 ? 'Sunken Bay' : elev > 112 ? 'Loft Floor' : 'Raised Deck'),
    supportStyle: opts.supportStyle ?? (opts.isFreeFloor ? 'SOLID' : 'AUTO'),
    railingMode: (opts.hasRailing ?? !opts.isFreeFloor) ? 'AUTO' : 'NONE',
    hasSteps: opts.hasSteps ?? (!opts.isFreeFloor && elev > 0),
    materialStyle: opts.materialStyle ?? (kind === 'RAISED' ? 'WOOD_DECK' : 'BRASS_MEZZANINE'),
    floorMaterialId: opts.floorMaterialId,
  });
}

/** Applies a legacy `RoomElevationZone` patch onto a canonical `FloorSlab` without breaking contours/holes. */
export function applyZonePatchToFloorSlab(
  slab: FloorSlab,
  patch: Partial<RoomElevationZone>
): FloorSlab {
  const curB = computePolygonBounds(slab.contour);
  const curX = Math.round(curB.centerX);
  const curY = Math.round(curB.centerY);
  const curW = Math.max(64, Math.round(curB.width));
  const curD = Math.max(64, Math.round(curB.height));

  let next = slab;
  if (patch.contour && patch.contour.length >= 4) {
    next = { ...slab, contour: patch.contour.map(([px, py]) => [px, py] as [number, number]) };
  } else if (typeof patch.w === 'number' || typeof patch.d === 'number') {
    next = resizeFloorSlabToBounds(slab, {
      x: patch.x ?? curX,
      y: patch.y ?? curY,
      w: patch.w ?? curW,
      d: patch.d ?? curD,
    });
  } else if (typeof patch.x === 'number' || typeof patch.y === 'number') {
    next = translateFloorSlab(slab, Math.round((patch.x ?? curX) - curX), Math.round((patch.y ?? curY) - curY));
  }

  const elev = typeof patch.elevation === 'number' ? clampSlabElevation(patch.elevation) : next.elevationY;
  const kind: FloorSlabKind =
    elev < -4
      ? 'SUNKEN'
      : next.kind === 'GROUND'
      ? 'GROUND'
      : patch.isFreeFloor
      ? 'UPPER'
      : next.kind === 'SUNKEN'
      ? 'PLATFORM'
      : next.kind;

  return {
    ...next,
    elevationY: elev,
    kind,
    story: storyFromElevation(elev, kind),
    ...(patch.label !== undefined ? { label: patch.label } : {}),
    ...(patch.hasSteps !== undefined ? { hasSteps: patch.hasSteps } : {}),
    ...(patch.hasRailing !== undefined ? { railingMode: patch.hasRailing ? 'AUTO' : 'NONE' } : {}),
    ...(patch.materialStyle !== undefined ? { materialStyle: patch.materialStyle } : {}),
    ...(patch.supportStyle !== undefined ? { supportStyle: patch.supportStyle } : {}),
    ...(patch.floorMaterialId !== undefined ? { floorMaterialId: patch.floorMaterialId } : {}),
    ...(patch.cells !== undefined ? { cells: [...patch.cells] } : {}),
  };
}

/** Updates a single `FloorSlab` in `extra` and syncs legacy `elevationZones`/`customContour` mirrors. */
export function patchFloorSlabInExtra(
  prev: RoomCustomizationExtra,
  slabId: string,
  updater: (slab: FloorSlab) => FloorSlab,
  baseBounds?: RoomSlabBaseBounds | null,
  fallbackShape: CustomRoomShape = 'RECT'
): RoomCustomizationExtra {
  const baseSlabs = resolveCanonicalFloorSlabs(prev, baseBounds, prev.roomShape ?? fallbackShape);
  let matched = false;
  let groundContourChanged = false;
  const nextSlabs = baseSlabs.map((s) => {
    if (s.id !== slabId) return s;
    matched = true;
    const updated = updater(s);
    if (s.kind === 'GROUND' && updated.contour !== s.contour) groundContourChanged = true;
    return updated;
  });
  if (!matched) return prev;
  const synced = syncExtraWithFloorSlabs(prev, nextSlabs);
  if (groundContourChanged) {
    const nextWalls = deriveGroundWallsIfAutoWrapped(prev, nextSlabs);
    if (nextWalls !== undefined) return { ...synced, wallPanels: nextWalls };
  }
  return synced;
}

/** Seeds default perimeter `RoomWallPanel`s respecting `floorSlabs`, `customContour`, and `roomShape`. */
export function resolveSeededWallPanels(
  prev: RoomCustomizationExtra,
  roomSize: DioramaRoomSize,
  customLayout: CustomRoomLayout | null
): RoomWallPanel[] {
  if (prev.wallPanels !== undefined) return prev.wallPanels;
  const groundSlabs = (prev.floorSlabs ?? []).filter((s) => s.kind === 'GROUND' && s.contour.length >= 4);
  if (groundSlabs.length > 0) {
    return deriveContourPerimeterWallPanels(
      groundSlabs[0].contour,
      undefined,
      prev.activeMaterials?.wall,
      groundSlabs.map((g) => ({ contour: g.contour, bottomY: 0 }))
    );
  }
  if (prev.customContour && prev.customContour.length >= 4) {
    return deriveContourPerimeterWallPanels(prev.customContour, undefined, prev.activeMaterials?.wall);
  }
  const b = getRoomBounds(roomSize, customLayout);
  if (prev.roomShape && prev.roomShape !== 'RECT') {
    const shapeContour = getCustomRoomContour(prev.roomShape, b.canonLeftX, b.canonRightX, b.canonTopY, b.canonBotY);
    return deriveContourPerimeterWallPanels(shapeContour, undefined, prev.activeMaterials?.wall);
  }
  return seedDefaultWallPanels(
    { leftX: b.canonLeftX, rightX: b.canonRightX, topY: b.canonTopY, botY: b.canonBotY },
    prev.activeMaterials?.wall
  );
}

/** Lifts custom props resting on a deck/slab when its elevation changes. */
export function liftZoneCustomProps(
  props: readonly RoomCustomProp[],
  targetZone: RoomElevationZone,
  prevElev: number,
  nextElev: number | undefined
): RoomCustomProp[] {
  if (typeof nextElev !== 'number' || prevElev === 0 || nextElev === prevElev) return [...props];
  const halfW = targetZone.w * 0.5 + 12;
  const halfD = targetZone.d * 0.5 + 12;
  return props.map((p) => {
    const inside = Math.abs(p.x - targetZone.x) <= halfW && Math.abs(p.y - targetZone.y) <= halfD;
    const onSurface = Math.abs((p.surfaceElevationY ?? 0) - prevElev) <= 14;
    return inside && onSurface ? { ...p, surfaceElevationY: nextElev } : p;
  });
}
