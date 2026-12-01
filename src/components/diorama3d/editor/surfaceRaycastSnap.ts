import * as THREE from 'three';
import { FloorTopologyContext } from '../../../engine/floorTopology';
import { WORKSPACE_BUILD_BOUNDS } from '../../../utils/customRoomCore';
import type {
  FloorSlab,
  RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';
import {
  isPointInSlab,
  queryFloorSurfaceAt,
  resolveCanonicalFloorSlabs,
  storyFromElevation,
} from '../../../utils/editor/floorSlabModel';
import { rectToContour } from '../../../utils/editor/polygonBoolean2d';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import {
  isDuckedCutawayWall,
  isObjectChainVisible,
  raycastHorizontalPlaneFromClient,
  raycastRoomWallFromNdc,
  ThreeEditorWallHit,
} from './wallSurfaceRaycast';

export type { ThreeEditorWallHit };
export {
  isDuckedCutawayWall,
  isObjectChainVisible,
  raycastHorizontalPlaneFromClient,
  raycastRoomWallFromNdc,
};

export type EditorSurfaceHitKind = 'floor' | 'elevated' | 'wall';

export interface EditorSurfaceSnapResult {
  kind: EditorSurfaceHitKind;
  canonX: number;
  canonY: number;
  elevationY: number;
  wallSide?: 'back' | 'left' | 'right';
  valid: boolean;
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();
const _elevPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function resolveSlabsFromTopology(
  topology: FloorTopologyContext,
  extra?: RoomCustomizationExtra | null
): FloorSlab[] {
  if (extra) {
    return resolveCanonicalFloorSlabs(
      extra,
      {
        leftX: topology.leftX,
        rightX: topology.rightX,
        topY: topology.topY,
        botY: topology.botY,
      },
      topology.roomShape
    );
  }
  const attached = (topology as { floorSlabs?: FloorSlab[] }).floorSlabs;
  if (attached && attached.length > 0) return attached;

  const groundHoles = (topology as { groundHoles?: Array<Array<[number, number]>> }).groundHoles;
  const slabs: FloorSlab[] = [
    {
      id: 'ground_main',
      label: '1st Floor',
      story: '1F',
      kind: 'GROUND',
      elevationY: 0,
      contour:
        topology.contour.length >= 3
          ? topology.contour
          : rectToContour(topology.leftX, topology.topY, topology.rightX, topology.botY),
      ...(groundHoles?.length ? { holes: groundHoles } : {}),
      supportStyle: 'SOLID',
      railingMode: 'NONE',
    },
  ];
  for (const t of topology.tiers ?? []) {
    const holes = (t as { holes?: Array<Array<[number, number]>> }).holes;
    const kind = t.elevation < -4 ? 'SUNKEN' : Math.abs(t.elevation) <= 4 ? 'GROUND' : t.elevation >= 112 ? 'UPPER' : 'PLATFORM';
    slabs.push({
      id: t.id,
      label: t.id,
      story: storyFromElevation(t.elevation, kind),
      kind,
      elevationY: t.elevation,
      contour:
        t.contour && t.contour.length >= 4
          ? t.contour
          : rectToContour(t.x - t.w * 0.5, t.y - t.d * 0.5, t.x + t.w * 0.5, t.y + t.d * 0.5),
      ...(holes?.length ? { holes } : {}),
      supportStyle: t.walkableUnderneath ? 'SUPPORTS' : 'AUTO',
      railingMode: t.hasRailing ? 'AUTO' : 'NONE',
      hasSteps: t.hasSteps,
    });
  }
  for (const z of topology.zoneGraph?.zones ?? []) {
    if (z.id === 'ground' || slabs.some((s) => s.id === z.id)) continue;
    const kind = z.elevationY < -4 ? 'SUNKEN' : z.elevationY === 0 ? 'GROUND' : 'PLATFORM';
    slabs.push({
      id: z.id,
      label: z.label,
      story: storyFromElevation(z.elevationY, kind),
      kind,
      elevationY: z.elevationY,
      contour:
        z.contour && z.contour.length >= 4
          ? z.contour
          : rectToContour(z.bounds.left, z.bounds.top, z.bounds.right, z.bounds.bottom),
      supportStyle: 'AUTO',
      railingMode: 'NONE',
    });
  }
  return slabs;
}

/**
 * True 3D cursor-driven surface raycast using canonical `FloorSlab[]`:
 * - Tests upper slabs (top-down, skipping underside hits)
 * - Tests sunken bays (`Y < 0`)
 * - Tests `Y = 0` ground while ensuring `Y = 0` NEVER overwrites sunken pit hits inside pit footprints
 */
function raycastSurfacePlanes(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  topology: FloorTopologyContext,
  extra?: RoomCustomizationExtra | null
): { canonX: number; canonY: number; elevationY: number; hitElevated: boolean; hitGround: boolean } | null {
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);
  const ray = _raycaster.ray;
  const lookingFromBelow = ray.direction.y > 0.01;

  const slabs = resolveSlabsFromTopology(topology, extra);
  const aboveSlabs = slabs
    .filter((s) => s.elevationY > 4)
    .sort((a, b) => b.elevationY - a.elevationY);
  const sunkenSlabs = slabs
    .filter((s) => s.kind === 'SUNKEN' || s.elevationY < -4)
    .sort((a, b) => a.elevationY - b.elevationY);
  const groundSlabs = slabs.filter((s) => Math.abs(s.elevationY) <= 4);

  interface PlaneHit {
    distSq: number;
    canonX: number;
    canonY: number;
    elevationY: number;
    hitElevated: boolean;
    hitGround: boolean;
  }
  let bestHit: PlaneHit | null = null;

  const pickCloser = (
    cur: PlaneHit | null,
    canonX: number,
    canonY: number,
    elevationY: number,
    hitElevated: boolean,
    hitGround: boolean,
    hitVec: THREE.Vector3
  ): PlaneHit => {
    const distSq = ray.origin.distanceToSquared(hitVec);
    if (!cur || distSq < cur.distSq) {
      return { distSq, canonX, canonY, elevationY, hitElevated, hitGround };
    }
    return cur;
  };

  if (!lookingFromBelow) {
    for (const s of aboveSlabs) {
      if (ray.origin.y < s.elevationY - 2) continue;
      _elevPlane.constant = -s.elevationY;
      if (ray.intersectPlane(_elevPlane, _hit)) {
        const cx = _hit.x + WORLD1_CANON_CX;
        const cy = _hit.z + WORLD1_CANON_CY;
        if (isPointInSlab(cx, cy, s)) {
          bestHit = pickCloser(bestHit, cx, cy, s.elevationY, true, false, _hit);
        }
      }
    }
  }

  for (const bay of sunkenSlabs) {
    _elevPlane.constant = -bay.elevationY;
    if (ray.intersectPlane(_elevPlane, _hit)) {
      const cx = _hit.x + WORLD1_CANON_CX;
      const cy = _hit.z + WORLD1_CANON_CY;
      if (isPointInSlab(cx, cy, bay)) {
        bestHit = pickCloser(bestHit, cx, cy, bay.elevationY, true, false, _hit);
      }
    }
  }

  _elevPlane.constant = 0;
  if (ray.intersectPlane(_elevPlane, _hit)) {
    const cx0 = _hit.x + WORLD1_CANON_CX;
    const cy0 = _hit.z + WORLD1_CANON_CY;
    const inSunkenCutout = sunkenSlabs.some((bay) => isPointInSlab(cx0, cy0, bay));
    const groundInside =
      !inSunkenCutout && groundSlabs.some((g) => isPointInSlab(cx0, cy0, g));
    if (!bestHit || (groundInside && ray.origin.distanceToSquared(_hit) < bestHit.distSq)) {
      const baseSurf = inSunkenCutout
        ? queryFloorSurfaceAt(cx0, cy0, slabs, 'WALKABLE_BASE')
        : { elevationY: 0 };
      bestHit = pickCloser(bestHit, cx0, cy0, baseSurf.elevationY, inSunkenCutout, groundInside, _hit);
    }
  }

  return bestHit;
}

/**
 * Snaps canonical coordinates `(rawCanonX, rawCanonY)` across the full 300% expanded yard
 * using `resolveCanonicalFloorSlabs` + `queryFloorSurfaceAt`.
 * Validates grid-snapped elevated points so snapping off a deck edge drops cleanly to the real underlying elevation.
 */
export function snapCanonPointToEditorSurface(params: {
  rawCanonX: number;
  rawCanonY: number;
  topology: FloorTopologyContext;
  snapGrid: boolean;
  footprintHalfW?: number;
  footprintHalfD?: number;
  elevationOverride?: number;
  extra?: RoomCustomizationExtra | null;
}): EditorSurfaceSnapResult {
  const { rawCanonX, rawCanonY, topology, snapGrid, elevationOverride, extra } = params;

  const step = snapGrid ? 16 : 1;
  const cx = Math.max(
    WORKSPACE_BUILD_BOUNDS.minX,
    Math.min(WORKSPACE_BUILD_BOUNDS.maxX, Math.round(rawCanonX / step) * step)
  );
  const cy = Math.max(
    WORKSPACE_BUILD_BOUNDS.minY,
    Math.min(WORKSPACE_BUILD_BOUNDS.maxY, Math.round(rawCanonY / step) * step)
  );

  const slabs = resolveSlabsFromTopology(topology, extra);
  let elevY = 0;

  if (typeof elevationOverride === 'number') {
    if (Math.abs(elevationOverride) <= 4) {
      const base = queryFloorSurfaceAt(cx, cy, slabs, 'WALKABLE_BASE');
      elevY = base.slab && base.elevationY < -4 ? base.elevationY : elevationOverride;
    } else {
      const rawMatched = queryFloorSurfaceAt(rawCanonX, rawCanonY, slabs, elevationOverride);
      const snappedMatched = queryFloorSurfaceAt(cx, cy, slabs, elevationOverride);
      if (snappedMatched.slab) {
        elevY = snappedMatched.elevationY;
      } else if (rawMatched.slab) {
        // Grid snapping pushed the cursor off the deck/pit edge -> drop to underlying slab!
        elevY = queryFloorSurfaceAt(cx, cy, slabs, 'WALKABLE_BASE').elevationY;
      } else {
        elevY = elevationOverride;
      }
    }
  } else {
    elevY = queryFloorSurfaceAt(cx, cy, slabs, 'WALKABLE_BASE').elevationY;
  }

  const isElevatedHit = Math.abs(elevY) > 6;
  const valid = slabs.some((s) => isPointInSlab(cx, cy, s, 8));

  return {
    kind: isElevatedHit ? 'elevated' : 'floor',
    canonX: cx,
    canonY: cy,
    elevationY: elevY,
    valid,
  };
}

export function raycastEditorSurfaceFromNdc(params: {
  ndcX: number;
  ndcY: number;
  camera: THREE.Camera;
  topology: FloorTopologyContext;
  snapGrid: boolean;
  footprintHalfW?: number;
  footprintHalfD?: number;
  extra?: RoomCustomizationExtra | null;
}): EditorSurfaceSnapResult | null {
  const { ndcX, ndcY, camera, topology, snapGrid, footprintHalfW, footprintHalfD, extra } = params;
  const hit = raycastSurfacePlanes(ndcX, ndcY, camera, topology, extra);
  if (!hit) return null;

  return snapCanonPointToEditorSurface({
    rawCanonX: hit.canonX,
    rawCanonY: hit.canonY,
    topology,
    snapGrid,
    footprintHalfW,
    footprintHalfD,
    elevationOverride: hit.elevationY,
    extra,
  });
}

export function raycastGameplaySurfaceFromNdc(params: {
  ndcX: number;
  ndcY: number;
  camera: THREE.Camera;
  topology: FloorTopologyContext;
}): EditorSurfaceSnapResult | null {
  const { ndcX, ndcY, camera, topology } = params;
  const hit = raycastSurfacePlanes(ndcX, ndcY, camera, topology);
  if (!hit) return null;

  const slabs = resolveSlabsFromTopology(topology);
  const insideContour =
    hit.hitElevated ||
    hit.hitGround ||
    slabs.some((s) => isPointInSlab(hit.canonX, hit.canonY, s));

  return {
    kind: Math.abs(hit.elevationY) > 6 ? 'elevated' : 'floor',
    canonX: hit.canonX,
    canonY: hit.canonY,
    elevationY: hit.elevationY,
    valid: insideContour,
  };
}

export function raycastGameplaySurfaceFromClient(params: {
  clientX: number;
  clientY: number;
  rect: DOMRect;
  camera: THREE.Camera;
  topology: FloorTopologyContext;
}): EditorSurfaceSnapResult | null {
  const { clientX, clientY, rect, camera, topology } = params;
  if (rect.width <= 0 || rect.height <= 0) return null;
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
  return raycastGameplaySurfaceFromNdc({ ndcX, ndcY, camera, topology });
}

export function raycastEditorSurfaceFromClient(params: {
  clientX: number;
  clientY: number;
  rect: DOMRect;
  camera: THREE.Camera;
  topology: FloorTopologyContext;
  snapGrid: boolean;
  footprintHalfW?: number;
  footprintHalfD?: number;
}): EditorSurfaceSnapResult | null {
  const { clientX, clientY, rect, camera, topology, snapGrid, footprintHalfW, footprintHalfD } =
    params;
  if (rect.width <= 0 || rect.height <= 0) return null;
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
  return raycastEditorSurfaceFromNdc({
    ndcX,
    ndcY,
    camera,
    topology,
    snapGrid,
    footprintHalfW,
    footprintHalfD,
  });
}
