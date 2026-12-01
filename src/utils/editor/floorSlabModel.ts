import {
  CustomRoomShape,
  FloorSlab,
  FloorSlabKind,
  FloorSlabRailingMode,
  FloorSlabSupportStyle,
  getCustomRoomContour,
  RoomCustomizationExtra,
  RoomElevationZone,
  StoryId,
} from '../roomCustomizationTypes';
import {
  computePolygonBounds,
  isPointInPolygonRegion,
  PolygonRegion,
  rectToContour,
} from './polygonBoolean2d';

export const SCULPT_CELL_SIZE = 64;

export const STORY_ELEVATION_Y: Record<'1F' | '2F' | '3F', number> = {
  '1F': 0,
  '2F': 128,
  '3F': 256,
};

let activeFloorBuildLevelY = 0;

export function getActiveFloorBuildLevelY(): number {
  return activeFloorBuildLevelY;
}

export function setActiveFloorBuildLevelY(elevY: number): void {
  activeFloorBuildLevelY = Math.round(elevY);
}

export function getCustomContourKey(contour?: ReadonlyArray<readonly [number, number]> | null): string {
  if (!contour || contour.length < 4) return '';
  return contour.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(';');
}

export interface RoomSlabBaseBounds {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
}

export function storyFromElevation(elevY: number, kind?: FloorSlabKind): StoryId {
  if (kind === 'GROUND' || Math.abs(elevY) <= 4) return '1F';
  if (Math.abs(elevY - 128) <= 16) return '2F';
  if (Math.abs(elevY - 256) <= 16) return '3F';
  return 'CUSTOM';
}

export function snapPointToCell64(canonX: number, canonY: number): {
  col: number;
  row: number;
  left: number;
  top: number;
  right: number;
  bot: number;
  cx: number;
  cy: number;
  key: string;
} {
  const col = Math.floor(canonX / SCULPT_CELL_SIZE);
  const row = Math.floor(canonY / SCULPT_CELL_SIZE);
  const left = col * SCULPT_CELL_SIZE;
  const top = row * SCULPT_CELL_SIZE;
  const right = left + SCULPT_CELL_SIZE;
  const bot = top + SCULPT_CELL_SIZE;
  return {
    col,
    row,
    left,
    top,
    right,
    bot,
    cx: left + SCULPT_CELL_SIZE * 0.5,
    cy: top + SCULPT_CELL_SIZE * 0.5,
    key: `${col},${row}`,
  };
}

export function cloneFloorSlab(slab: FloorSlab): FloorSlab {
  return {
    ...slab,
    contour: slab.contour.map(([x, y]) => [x, y] as [number, number]),
    ...(slab.holes
      ? { holes: slab.holes.map((h) => h.map(([x, y]) => [x, y] as [number, number])) }
      : {}),
    ...(slab.cells ? { cells: [...slab.cells] } : {}),
  };
}

export function getSlabBounds(slab: Pick<FloorSlab, 'contour'>) {
  return computePolygonBounds(slab.contour);
}

export function isPointInSlab(
  x: number,
  y: number,
  slab: Pick<FloorSlab, 'contour' | 'holes'>,
  pad = 0
): boolean {
  const region: PolygonRegion = { contour: slab.contour, holes: slab.holes };
  if (isPointInPolygonRegion(x, y, region)) return true;
  if (pad <= 0) return false;
  return (
    isPointInPolygonRegion(x + pad, y, region) ||
    isPointInPolygonRegion(x - pad, y, region) ||
    isPointInPolygonRegion(x, y + pad, region) ||
    isPointInPolygonRegion(x, y - pad, region)
  );
}

function zoneToFloorSlab(ez: RoomElevationZone): FloorSlab {
  const elev = Math.round(ez.elevation);
  const kind: FloorSlabKind =
    elev < -4
      ? 'SUNKEN'
      : ez.isFreeFloor && Math.abs(elev) <= 4
      ? 'GROUND'
      : ez.isFreeFloor
      ? 'UPPER'
      : 'PLATFORM';
  const contour =
    ez.contour && ez.contour.length >= 4
      ? ez.contour.map(([x, y]) => [x, y] as [number, number])
      : rectToContour(
          Math.round(ez.x - ez.w * 0.5),
          Math.round(ez.y - ez.d * 0.5),
          Math.round(ez.x + ez.w * 0.5),
          Math.round(ez.y + ez.d * 0.5)
        );
  const supportStyle: FloorSlabSupportStyle =
    ez.supportStyle ?? (kind === 'UPPER' && elev >= 112 ? 'SUPPORTS' : 'AUTO');
  const railingMode: FloorSlabRailingMode = ez.hasRailing ? 'AUTO' : 'NONE';
  return {
    id: ez.id,
    label: ez.label,
    story: storyFromElevation(elev, kind),
    kind,
    elevationY: elev,
    contour,
    ...(ez.cells ? { cells: [...ez.cells] } : {}),
    supportStyle,
    railingMode,
    hasSteps: ez.hasSteps,
    materialStyle: ez.materialStyle,
    ...(ez.floorMaterialId ? { floorMaterialId: ez.floorMaterialId } : {}),
  };
}

/**
 * Resolves the single canonical `FloorSlab[]` list for a room, transparently hydrating from
 * `extra.floorSlabs` when present OR migrating legacy `customContour`, `roomShape`,
 * `elevationZones`, and `floorZones` cleanly.
 */
export function resolveCanonicalFloorSlabs(
  extra: RoomCustomizationExtra | null | undefined,
  baseBounds?: RoomSlabBaseBounds | null,
  fallbackShape: CustomRoomShape = 'RECT'
): FloorSlab[] {
  if (extra?.floorSlabs && extra.floorSlabs.length > 0) {
    return extra.floorSlabs.map(cloneFloorSlab);
  }

  const slabs: FloorSlab[] = [];
  const hasContour = Boolean(extra?.customContour && extra.customContour.length >= 4);
  const groundContour = hasContour
    ? extra!.customContour!.map(([x, y]) => [x, y] as [number, number])
    : baseBounds
    ? getCustomRoomContour(
        extra?.roomShape ?? fallbackShape,
        baseBounds.leftX,
        baseBounds.rightX,
        baseBounds.topY,
        baseBounds.botY
      )
    : rectToContour(12, 74, 1428, 798);

  slabs.push({
    id: 'ground_main',
    label: '1st Floor',
    story: '1F',
    kind: 'GROUND',
    elevationY: 0,
    contour: groundContour,
    ...(extra?.roomCells ? { cells: [...extra.roomCells] } : {}),
    supportStyle: 'SOLID',
    railingMode: 'NONE',
    floorMaterialId: extra?.activeMaterials?.floor,
    autoWalls: extra?.autoWrapContourWalls !== false,
  });

  for (const ez of extra?.elevationZones ?? []) {
    slabs.push(zoneToFloorSlab(ez));
  }

  for (const fz of extra?.floorZones ?? []) {
    if (fz.id === 'ground' || slabs.some((s) => s.id === fz.id)) continue;
    const contour =
      fz.contour && fz.contour.length >= 4
        ? fz.contour.map(([x, y]) => [x, y] as [number, number])
        : rectToContour(fz.bounds.left, fz.bounds.top, fz.bounds.right, fz.bounds.bottom);
    const kind: FloorSlabKind =
      fz.elevationY < -4 ? 'SUNKEN' : fz.elevationY === 0 ? 'GROUND' : 'PLATFORM';
    slabs.push({
      id: fz.id,
      label: fz.label,
      story: storyFromElevation(fz.elevationY, kind),
      kind,
      elevationY: Math.round(fz.elevationY),
      contour,
      supportStyle: 'AUTO',
      railingMode: fz.hasRailing ? 'AUTO' : 'NONE',
      hasSteps: fz.hasSteps,
      ...(fz.floorMaterialId ? { floorMaterialId: fz.floorMaterialId } : {}),
    });
  }

  return slabs;
}

/** Converts a non-ground `FloorSlab` back into legacy `RoomElevationZone` mirror format. */
export function floorSlabToElevationZone(slab: FloorSlab): RoomElevationZone {
  const b = computePolygonBounds(slab.contour);
  return {
    id: slab.id,
    label: slab.label,
    x: Math.round(b.centerX),
    y: Math.round(b.centerY),
    w: Math.max(64, Math.round(b.width)),
    d: Math.max(64, Math.round(b.height)),
    elevation: Math.round(slab.elevationY),
    hasSteps: Boolean(slab.hasSteps),
    hasRailing: slab.railingMode !== 'NONE',
    materialStyle: slab.materialStyle ?? (slab.kind === 'SUNKEN' ? 'STONE_TERRACE' : 'WOOD_DECK'),
    supportStyle: slab.supportStyle === 'FLOATING' ? 'SUPPORTS' : slab.supportStyle,
    ...(slab.floorMaterialId ? { floorMaterialId: slab.floorMaterialId } : {}),
    isFreeFloor: slab.kind === 'UPPER' || slab.kind === 'GROUND',
    ...(slab.cells ? { cells: [...slab.cells] } : {}),
    contour: slab.contour.map(([x, y]) => [x, y] as [number, number]),
  };
}

/**
 * Keeps canonical `floorSlabs` synced with legacy `customContour` / `elevationZones` mirrors
 * so existing rendering, validation, and presets remain backward-compatible during migration.
 */
export function syncExtraWithFloorSlabs(
  prev: RoomCustomizationExtra,
  slabs: readonly FloorSlab[]
): RoomCustomizationExtra {
  const clonedSlabs = slabs.map(cloneFloorSlab);
  const groundSlabs = clonedSlabs.filter((s) => s.kind === 'GROUND');
  const primaryGround =
    groundSlabs.find((s) => s.id === 'ground_main') ?? groundSlabs[0] ?? null;

  // Additional detached 1F islands and all non-ground slabs mirror into elevationZones
  const nonPrimaryZones: RoomElevationZone[] = clonedSlabs
    .filter((s) => s.id !== primaryGround?.id)
    .map(floorSlabToElevationZone);

  return {
    ...prev,
    floorSlabs: clonedSlabs,
    customContour: primaryGround ? primaryGround.contour.map(([x, y]) => [x, y]) : prev.customContour,
    roomCells: primaryGround?.cells ? [...primaryGround.cells] : undefined,
    elevationZones: nonPrimaryZones,
    floorZones: undefined,
    zonePortals: undefined,
  };
}

/**
 * Exact polygon-with-holes surface query replacing legacy `Math.abs(elev)` ties:
 * - When `preferredElevY` is specified (`number`), picks the slab closest to `preferredElevY` (±24) containing `(x, y)`
 * - When `'TOP'`, picks the highest slab containing `(x, y)` (checking `SUNKEN` pits before `GROUND` Y=0!)
 * - When `'WALKABLE_BASE'`, prefers `SUNKEN` pits inside `GROUND`, then `PLATFORM`/`GROUND` (skipping walk-under upper stories)
 */
export function queryFloorSurfaceAt(
  x: number,
  y: number,
  slabs: readonly FloorSlab[],
  mode: number | 'TOP' | 'WALKABLE_BASE' = 'WALKABLE_BASE'
): { slab: FloorSlab | null; elevationY: number } {
  const hits = slabs.filter((s) => isPointInSlab(x, y, s));
  if (hits.length === 0) return { slab: null, elevationY: 0 };

  if (typeof mode === 'number') {
    let best: FloorSlab | null = null;
    let bestDiff = 28;
    for (const s of hits) {
      const diff = Math.abs(s.elevationY - mode);
      if (diff <= bestDiff) {
        bestDiff = diff;
        best = s;
      }
    }
    return best ? { slab: best, elevationY: best.elevationY } : { slab: null, elevationY: mode };
  }

  // Sunken pit cuts cleanly through GROUND (Y=0) when standing inside it
  const sunkenHit = hits
    .filter((s) => s.kind === 'SUNKEN' || s.elevationY < -4)
    .sort((a, b) => a.elevationY - b.elevationY)[0];

  if (mode === 'TOP') {
    const elevated = hits
      .filter((s) => s.elevationY > 4)
      .sort((a, b) => b.elevationY - a.elevationY)[0];
    if (elevated) return { slab: elevated, elevationY: elevated.elevationY };
    if (sunkenHit) return { slab: sunkenHit, elevationY: sunkenHit.elevationY };
    const ground = hits.find((s) => s.kind === 'GROUND') ?? hits[0];
    return { slab: ground, elevationY: ground.elevationY };
  }

  // WALKABLE_BASE: Platforms (4..111) > Sunken Pit (<0) > Ground (0)
  const platform = hits
    .filter((s) => s.kind === 'PLATFORM' && s.elevationY > 4 && s.elevationY < 112)
    .sort((a, b) => b.elevationY - a.elevationY)[0];
  if (platform) return { slab: platform, elevationY: platform.elevationY };
  if (sunkenHit) return { slab: sunkenHit, elevationY: sunkenHit.elevationY };
  const ground = hits.find((s) => s.kind === 'GROUND') ?? hits[0];
  return { slab: ground, elevationY: ground.elevationY };
}
