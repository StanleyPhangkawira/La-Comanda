import {
  CustomRoomShape,
  DECK_ELEVATION_MAX,
  DECK_ELEVATION_MIN,
  FloorSlab,
  FloorSlabKind,
  getCustomRoomContour,
  StoryId,
} from '../roomCustomizationTypes';
import {
  computePolygonBounds,
  polygonSignedArea,
  PolygonRegion,
  rectToContour,
  subtractRegionFromList,
  unionRegionIntoList,
} from './polygonBoolean2d';
import {
  cloneFloorSlab,
  RoomSlabBaseBounds,
  SCULPT_CELL_SIZE,
  snapPointToCell64,
  STORY_ELEVATION_Y,
  storyFromElevation,
} from './floorSlabModel';

export interface FloorSlabSculptResult {
  slabs: FloorSlab[];
  changed: boolean;
  affectedSlabId: string | null;
  removedSlabs: FloorSlab[];
}

const SAME_ELEV_TOL = 12;

function newSlabId(prefix = 'slab'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
}

function slabLabelForStory(story: StoryId, kind: FloorSlabKind, elevY: number): string {
  if (kind === 'SUNKEN') return `Sunken Pit (${elevY})`;
  if (kind === 'PLATFORM') return elevY >= 56 ? `Mezzanine +${elevY}` : `Platform +${elevY}`;
  if (story === '1F') return '1st Floor';
  if (story === '2F') return '2nd Floor';
  if (story === '3F') return '3rd Floor';
  return `Floor +${elevY}`;
}

function regionsFromSlabs(slabs: readonly FloorSlab[]): PolygonRegion[] {
  return slabs.map((s) => ({
    contour: s.contour.map(([x, y]) => [x, y] as [number, number]),
    ...(s.holes?.length ? { holes: s.holes.map((h) => h.map(([x, y]) => [x, y] as [number, number])) } : {}),
  }));
}

function rebuildSlabsFromRegions(params: {
  nextRegions: PolygonRegion[];
  matchingSlabs: readonly FloorSlab[];
  story: StoryId;
  kind: FloorSlabKind;
  elevationY: number;
  defaultFloorMaterialId?: string;
}): { rebuilt: FloorSlab[]; primaryId: string | null } {
  const { nextRegions, matchingSlabs, story, kind, elevationY, defaultFloorMaterialId } = params;
  const primaryTemplate = matchingSlabs[0];
  let primaryId: string | null = null;
  const rebuilt: FloorSlab[] = [];

  nextRegions.forEach((reg, idx) => {
    const area = Math.abs(polygonSignedArea(reg.contour));
    if (area < SCULPT_CELL_SIZE * SCULPT_CELL_SIZE * 0.25) return;

    // Match closest prior slab to preserve id, materials, railing, and autoWalls settings
    const rb = computePolygonBounds(reg.contour);
    let template = idx === 0 ? primaryTemplate : undefined;
    let bestDist = Infinity;
    for (const prev of matchingSlabs) {
      if (rebuilt.some((r) => r.id === prev.id)) continue;
      const pb = computePolygonBounds(prev.contour);
      const d = Math.hypot(rb.centerX - pb.centerX, rb.centerY - pb.centerY);
      if (d < bestDist) {
        bestDist = d;
        template = prev;
      }
    }

    const id = template && !rebuilt.some((r) => r.id === template.id)
      ? template.id
      : newSlabId(story === '1F' ? 'ground' : 'slab');
    if (idx === 0) primaryId = id;

    rebuilt.push({
      id,
      label: template?.label ?? slabLabelForStory(story, kind, elevationY),
      story,
      kind,
      elevationY: Math.round(elevationY),
      contour: reg.contour,
      ...(reg.holes?.length ? { holes: reg.holes } : {}),
      supportStyle:
        template?.supportStyle ??
        (kind === 'UPPER' && elevationY >= 112 ? 'SUPPORTS' : 'AUTO'),
      railingMode: template?.railingMode ?? (kind === 'UPPER' ? 'NONE' : 'NONE'),
      ...(template?.railingStyleId ? { railingStyleId: template.railingStyleId } : {}),
      ...(template?.hasSteps !== undefined ? { hasSteps: template.hasSteps } : {}),
      ...(template?.materialStyle ? { materialStyle: template.materialStyle } : {}),
      ...(template?.floorMaterialId ?? defaultFloorMaterialId
        ? { floorMaterialId: template?.floorMaterialId ?? defaultFloorMaterialId }
        : {}),
      ...(template?.fasciaHex ? { fasciaHex: template.fasciaHex } : {}),
      ...(template?.trimHex ? { trimHex: template.trimHex } : {}),
      ...(typeof template?.autoWalls === 'boolean'
        ? { autoWalls: template.autoWalls }
        : story === '1F'
        ? { autoWalls: true }
        : {}),
    });
  });

  return { rebuilt, primaryId };
}

/**
 * Unified 64×64 grid floor sculptor for ALL stories (`1F`, `2F`, `3F`, or custom height):
 * - Preserves starter room contours with ZERO wall jump on the first sculpt click
 * - Supports detached islands (`1F` garden patios, `2F` twin balconies) & merges touching islands
 * - Supports carving interior holes (`slab.holes[]` atriums/stairwells) and splitting bridges
 * - Protects the final `1F` slab so the ground restaurant cannot be erased down to zero
 */
export function sculptFloorSlabsAtPoint(params: {
  slabs: readonly FloorSlab[];
  canonX: number;
  canonY: number;
  story?: StoryId;
  elevationY: number;
  mode: 'ADD' | 'CARVE';
  defaultFloorMaterialId?: string;
}): FloorSlabSculptResult {
  const { slabs, canonX, canonY, elevationY, mode, defaultFloorMaterialId } = params;
  const targetElev = Math.round(elevationY);
  const story: StoryId = params.story ?? storyFromElevation(targetElev);
  const targetKind: FloorSlabKind =
    targetElev < -4 ? 'SUNKEN' : Math.abs(targetElev) <= 4 ? 'GROUND' : 'UPPER';

  const cell = snapPointToCell64(canonX, canonY);
  const tileRect: PolygonRegion = {
    contour: rectToContour(cell.left, cell.top, cell.right, cell.bot),
  };

  const isMatchingSlab = (s: FloorSlab) =>
    Math.abs(s.elevationY - targetElev) <= SAME_ELEV_TOL &&
    (targetKind === 'GROUND' ? s.kind === 'GROUND' : s.kind !== 'PLATFORM' || s.elevationY >= 112);

  const matching = slabs.filter(isMatchingSlab);
  const others = slabs.filter((s) => !isMatchingSlab(s)).map(cloneFloorSlab);

  if (mode === 'ADD') {
    const prevRegions = regionsFromSlabs(matching);
    // Check if tile is already 100% covered
    const afterRegions = unionRegionIntoList(prevRegions, tileRect);
    const prevArea = prevRegions.reduce((acc, r) => acc + Math.abs(polygonSignedArea(r.contour)) - (r.holes?.reduce((ha, h) => ha + Math.abs(polygonSignedArea(h)), 0) ?? 0), 0);
    const nextArea = afterRegions.reduce((acc, r) => acc + Math.abs(polygonSignedArea(r.contour)) - (r.holes?.reduce((ha, h) => ha + Math.abs(polygonSignedArea(h)), 0) ?? 0), 0);
    if (Math.abs(nextArea - prevArea) < 4) {
      return { slabs: slabs.map(cloneFloorSlab), changed: false, affectedSlabId: null, removedSlabs: [] };
    }
    const { rebuilt, primaryId } = rebuildSlabsFromRegions({
      nextRegions: afterRegions,
      matchingSlabs: matching,
      story,
      kind: targetKind,
      elevationY: targetElev,
      defaultFloorMaterialId,
    });
    return {
      slabs: [...others, ...rebuilt],
      changed: true,
      affectedSlabId: primaryId,
      removedSlabs: [],
    };
  }

  // CARVE mode
  if (matching.length === 0) {
    return { slabs: slabs.map(cloneFloorSlab), changed: false, affectedSlabId: null, removedSlabs: [] };
  }
  const prevRegions = regionsFromSlabs(matching);
  const afterRegions = subtractRegionFromList(prevRegions, tileRect);

  // Never erase the very last Ground 1F floor tile
  if (targetKind === 'GROUND' && afterRegions.length === 0) {
    return { slabs: slabs.map(cloneFloorSlab), changed: false, affectedSlabId: null, removedSlabs: [] };
  }

  const prevArea = prevRegions.reduce((acc, r) => acc + Math.abs(polygonSignedArea(r.contour)) - (r.holes?.reduce((ha, h) => ha + Math.abs(polygonSignedArea(h)), 0) ?? 0), 0);
  const nextArea = afterRegions.reduce((acc, r) => acc + Math.abs(polygonSignedArea(r.contour)) - (r.holes?.reduce((ha, h) => ha + Math.abs(polygonSignedArea(h)), 0) ?? 0), 0);
  if (Math.abs(nextArea - prevArea) < 4) {
    return { slabs: slabs.map(cloneFloorSlab), changed: false, affectedSlabId: null, removedSlabs: [] };
  }

  const { rebuilt, primaryId } = rebuildSlabsFromRegions({
    nextRegions: afterRegions,
    matchingSlabs: matching,
    story,
    kind: targetKind,
    elevationY: targetElev,
    defaultFloorMaterialId,
  });
  const keptIds = new Set(rebuilt.map((s) => s.id));
  const removedSlabs = matching.filter((s) => !keptIds.has(s.id)).map(cloneFloorSlab);
  return {
    slabs: [...others, ...rebuilt],
    changed: true,
    affectedSlabId: primaryId,
    removedSlabs,
  };
}

/**
 * Stamps or replaces the active story's footprint using a clean Room Shape silhouette
 * (`RECT`, `L_LOUNGE`, `OCTAGON`, `TERRACE`, `COURTYARD`) without wiping other stories.
 */
export function applyShapeToStorySlabs(params: {
  slabs: readonly FloorSlab[];
  shape: CustomRoomShape;
  bounds: RoomSlabBaseBounds;
  story: '1F' | '2F' | '3F';
  mode?: 'REPLACE_STORY' | 'ADD_STAMP';
  defaultFloorMaterialId?: string;
}): FloorSlab[] {
  const { slabs, shape, bounds, story, mode = 'REPLACE_STORY', defaultFloorMaterialId } = params;
  const elevY = STORY_ELEVATION_Y[story];
  const kind: FloorSlabKind = story === '1F' ? 'GROUND' : 'UPPER';
  const shapeContour = getCustomRoomContour(
    shape,
    bounds.leftX,
    bounds.rightX,
    bounds.topY,
    bounds.botY
  );

  const isTargetStory = (s: FloorSlab) =>
    Math.abs(s.elevationY - elevY) <= SAME_ELEV_TOL &&
    (kind === 'GROUND' ? s.kind === 'GROUND' : s.kind === 'UPPER');

  const others = slabs.filter((s) => !isTargetStory(s)).map(cloneFloorSlab);
  const existing = slabs.filter(isTargetStory);

  if (mode === 'ADD_STAMP' && existing.length > 0) {
    const merged = unionRegionIntoList(regionsFromSlabs(existing), { contour: shapeContour });
    return [
      ...others,
      ...rebuildSlabsFromRegions({
        nextRegions: merged,
        matchingSlabs: existing,
        story,
        kind,
        elevationY: elevY,
        defaultFloorMaterialId,
      }).rebuilt,
    ];
  }

  const template = existing[0];
  const fresh: FloorSlab = {
    id: template?.id ?? (story === '1F' ? 'ground_main' : newSlabId('story')),
    label: slabLabelForStory(story, kind, elevY),
    story,
    kind,
    elevationY: elevY,
    contour: shapeContour,
    supportStyle: template?.supportStyle ?? (story === '1F' ? 'SOLID' : 'SUPPORTS'),
    railingMode: template?.railingMode ?? 'NONE',
    ...(template?.railingStyleId ? { railingStyleId: template.railingStyleId } : {}),
    ...(template?.floorMaterialId ?? defaultFloorMaterialId
      ? { floorMaterialId: template?.floorMaterialId ?? defaultFloorMaterialId }
      : {}),
    ...(story === '1F' ? { autoWalls: template?.autoWalls ?? true } : {}),
  };
  return story === '1F' ? [fresh, ...others] : [...others, fresh];
}

/** Translates a `FloorSlab` (outer contour, all interior holes, and cell keys) uniformly. */
export function translateFloorSlab(slab: FloorSlab, dx: number, dy: number): FloorSlab {
  const rx = Math.round(dx);
  const ry = Math.round(dy);
  if (rx === 0 && ry === 0) return cloneFloorSlab(slab);
  return {
    ...cloneFloorSlab(slab),
    contour: slab.contour.map(([x, y]) => [x + rx, y + ry] as [number, number]),
    ...(slab.holes?.length
      ? { holes: slab.holes.map((h) => h.map(([x, y]) => [x + rx, y + ry] as [number, number])) }
      : {}),
    cells: undefined,
  };
}

/** Resizes a `FloorSlab` proportionally or by rect bounds while preserving non-convex ratios. */
export function resizeFloorSlabToBounds(
  slab: FloorSlab,
  nextBounds: { x: number; y: number; w: number; d: number }
): FloorSlab {
  const cur = computePolygonBounds(slab.contour);
  const nextW = Math.max(64, Math.round(nextBounds.w));
  const nextD = Math.max(64, Math.round(nextBounds.d));
  const nLeft = Math.round(nextBounds.x - nextW * 0.5);
  const nTop = Math.round(nextBounds.y - nextD * 0.5);

  if (slab.contour.length <= 4 && (!slab.holes || slab.holes.length === 0)) {
    return {
      ...cloneFloorSlab(slab),
      contour: rectToContour(nLeft, nTop, nLeft + nextW, nTop + nextD),
      cells: undefined,
    };
  }

  const sx = cur.width > 1 ? nextW / cur.width : 1;
  const sz = cur.height > 1 ? nextD / cur.height : 1;
  const mapPt = ([px, py]: readonly [number, number]): [number, number] => [
    Math.round(nLeft + (px - cur.left) * sx),
    Math.round(nTop + (py - cur.top) * sz),
  ];

  return {
    ...cloneFloorSlab(slab),
    contour: slab.contour.map(mapPt),
    ...(slab.holes?.length ? { holes: slab.holes.map((h) => h.map(mapPt)) } : {}),
    cells: undefined,
  };
}

/** Clamps a slab elevation cleanly within the 3-story build envelope. */
export function clampSlabElevation(elevY: number): number {
  return Math.max(DECK_ELEVATION_MIN, Math.min(DECK_ELEVATION_MAX, Math.round(elevY)));
}
