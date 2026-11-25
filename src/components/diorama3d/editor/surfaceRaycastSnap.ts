import * as THREE from 'three';
import {
  FloorTopologyContext,
  getFloorElevationAt,
  isPointInsidePolygon,
} from '../../../engine/floorTopology';
import { WORKSPACE_BUILD_BOUNDS } from '../../../utils/customRoomCore';
import type { WallSide } from '../../../utils/customRoomLayout';
import { DECK_ELEVATION_MAX } from '../../../utils/roomCustomizationTypes';
import {
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from '../world1CameraMath';

export interface ThreeEditorWallHit {
  wall: WallSide;
  wallPanelId?: string;
  canonX: number;
  canonY: number;
  elevationY: number;
  rawElevationY?: number;
}

export type EditorSurfaceHitKind = 'floor' | 'elevated' | 'wall';

export interface EditorSurfaceSnapResult {
  kind: EditorSurfaceHitKind;
  canonX: number;
  canonY: number;
  elevationY: number;
  wallSide?: 'back' | 'left' | 'right';
  valid: boolean;
}

interface DeckCandidate {
  elevationY: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  contour?: Array<[number, number]>;
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();
const _elevPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function isInsideCandidate(cx: number, cy: number, c: DeckCandidate): boolean {
  if (c.contour && c.contour.length >= 4) {
    return isPointInsidePolygon(cx, cy, c.contour);
  }
  return cx >= c.left && cx <= c.right && cy >= c.top && cy <= c.bottom;
}

function collectDeckCandidates(topology: FloorTopologyContext): {
  aboveDecks: DeckCandidate[];
  sunkenBays: DeckCandidate[];
} {
  const aboveDecks: DeckCandidate[] = [];
  const sunkenBays: DeckCandidate[] = [];
  const push = (
    elevationY: number,
    left: number,
    right: number,
    top: number,
    bottom: number,
    contour?: Array<[number, number]>
  ) => {
    if (elevationY > 4) {
      aboveDecks.push({ elevationY, left, right, top, bottom, contour });
    } else if (elevationY < -4) {
      sunkenBays.push({ elevationY, left, right, top, bottom, contour });
    }
  };

  for (const ez of topology.tiers ?? []) {
    push(
      ez.elevation,
      ez.x - ez.w * 0.5,
      ez.x + ez.w * 0.5,
      ez.y - ez.d * 0.5,
      ez.y + ez.d * 0.5,
      ez.contour
    );
  }
  for (const z of topology.zoneGraph?.zones ?? []) {
    if (z.id !== 'ground' && !topology.tiers.some((t) => t.id === z.id)) {
      push(z.elevationY, z.bounds.left, z.bounds.right, z.bounds.top, z.bounds.bottom);
    }
  }
  aboveDecks.sort((a, b) => b.elevationY - a.elevationY);
  sunkenBays.sort((a, b) => a.elevationY - b.elevationY);
  return { aboveDecks, sunkenBays };
}

/**
 * True 3D cursor-driven surface raycast:
 * Tests every upper floor top face (skipping hits from underneath) AND the ground floor
 * and returns the valid surface hit closest to the camera along the 3D cursor ray.
 * Point at a 2nd floor → places on 2nd floor; point underneath onto ground → places on ground!
 */
function raycastSurfacePlanes(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  topology: FloorTopologyContext
): { canonX: number; canonY: number; elevationY: number; hitElevated: boolean; hitGround: boolean } | null {
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);
  const ray = _raycaster.ray;
  const lookingFromBelow = ray.direction.y > 0.01;

  const { aboveDecks, sunkenBays } = collectDeckCandidates(topology);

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

  // Only hit upper-floor top surfaces when viewing from above them (never snag from underneath!)
  if (!lookingFromBelow) {
    for (const z of aboveDecks) {
      if (ray.origin.y < z.elevationY - 2) continue;
      _elevPlane.constant = -z.elevationY;
      if (ray.intersectPlane(_elevPlane, _hit)) {
        const cx = _hit.x + WORLD1_CANON_CX;
        const cy = _hit.z + WORLD1_CANON_CY;
        if (isInsideCandidate(cx, cy, z)) {
          bestHit = pickCloser(bestHit, cx, cy, z.elevationY, true, false, _hit);
        }
      }
    }
  }

  // Test sunken bays
  for (const bay of sunkenBays) {
    _elevPlane.constant = -bay.elevationY;
    if (ray.intersectPlane(_elevPlane, _hit)) {
      const cx = _hit.x + WORLD1_CANON_CX;
      const cy = _hit.z + WORLD1_CANON_CY;
      if (isInsideCandidate(cx, cy, bay)) {
        bestHit = pickCloser(bestHit, cx, cy, bay.elevationY, true, false, _hit);
      }
    }
  }

  // Test ground plane Y = 0
  _elevPlane.constant = 0;
  if (ray.intersectPlane(_elevPlane, _hit)) {
    const cx0 = _hit.x + WORLD1_CANON_CX;
    const cy0 = _hit.z + WORLD1_CANON_CY;
    const groundInside =
      topology.contour.length >= 3
        ? isPointInsidePolygon(cx0, cy0, topology.contour)
        : cx0 >= topology.leftX &&
          cx0 <= topology.rightX &&
          cy0 >= topology.topY &&
          cy0 <= topology.botY;
    if (!bestHit || (groundInside && ray.origin.distanceToSquared(_hit) < bestHit.distSq)) {
      const resolvedGroundY = getFloorElevationAt(cx0, cy0, topology, false);
      bestHit = pickCloser(bestHit, cx0, cy0, resolvedGroundY, false, groundInside, _hit);
    }
  }

  return bestHit;
}

/**
 * Snaps canonical coordinates `(rawCanonX, rawCanonY)` across the full 300% expanded yard
 * (ground contour + all custom upper floors/decks), never clamping to the small starting room box.
 */
export function snapCanonPointToEditorSurface(params: {
  rawCanonX: number;
  rawCanonY: number;
  topology: FloorTopologyContext;
  snapGrid: boolean;
  footprintHalfW?: number;
  footprintHalfD?: number;
  elevationOverride?: number;
}): EditorSurfaceSnapResult {
  const { rawCanonX, rawCanonY, topology, snapGrid, elevationOverride } = params;

  const step = snapGrid ? 16 : 1;
  const cx = Math.max(
    WORKSPACE_BUILD_BOUNDS.minX,
    Math.min(WORKSPACE_BUILD_BOUNDS.maxX, Math.round(rawCanonX / step) * step)
  );
  const cy = Math.max(
    WORKSPACE_BUILD_BOUNDS.minY,
    Math.min(WORKSPACE_BUILD_BOUNDS.maxY, Math.round(rawCanonY / step) * step)
  );

  const elevY = elevationOverride ?? getFloorElevationAt(cx, cy, topology, false);
  const isElevatedHit = Math.abs(elevY) > 6;

  // Check whether point lies on any elevated tier/zone OR inside the ground room contour
  const onAnyTier = topology.tiers.some((t) =>
    t.contour && t.contour.length >= 4
      ? isPointInsidePolygon(cx, cy, t.contour)
      : Math.abs(cx - t.x) <= t.w * 0.5 + 8 && Math.abs(cy - t.y) <= t.d * 0.5 + 8
  );
  const onAnyZone = (topology.zoneGraph?.zones ?? []).some(
    (z) =>
      z.id !== 'ground' &&
      cx >= z.bounds.left - 8 &&
      cx <= z.bounds.right + 8 &&
      cy >= z.bounds.top - 8 &&
      cy <= z.bounds.bottom + 8
  );
  const insideGround =
    topology.contour.length >= 3
      ? isPointInsidePolygon(cx, cy, topology.contour)
      : cx >= topology.leftX &&
        cx <= topology.rightX &&
        cy >= topology.topY &&
        cy <= topology.botY;

  return {
    kind: isElevatedHit ? 'elevated' : 'floor',
    canonX: cx,
    canonY: cy,
    elevationY: elevY,
    valid: insideGround || onAnyTier || onAnyZone,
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
}): EditorSurfaceSnapResult | null {
  const { ndcX, ndcY, camera, topology, snapGrid, footprintHalfW, footprintHalfD } = params;
  const hit = raycastSurfacePlanes(ndcX, ndcY, camera, topology);
  if (!hit) return null;

  return snapCanonPointToEditorSurface({
    rawCanonX: hit.canonX,
    rawCanonY: hit.canonY,
    topology,
    snapGrid,
    footprintHalfW,
    footprintHalfD,
    elevationOverride: hit.elevationY,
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

  const insideContour =
    hit.hitElevated ||
    hit.hitGround ||
    topology.contour.length < 3 ||
    isPointInsidePolygon(hit.canonX, hit.canonY, topology.contour);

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

export function isObjectChainVisible(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

export function isDuckedCutawayWall(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (
      (typeof cur.userData?.wallPanelId === 'string' || cur.name.startsWith('wall_panel_3d_')) &&
      cur.scale.y < 0.35
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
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

export function raycastRoomWallFromNdc(params: {
  ndcX: number;
  ndcY: number;
  camera: THREE.Camera;
  roomGroup: THREE.Group | null | undefined;
  snapStep?: number;
}): ThreeEditorWallHit | null {
  const { ndcX, ndcY, camera, roomGroup, snapStep = 16 } = params;
  if (!roomGroup) return null;

  const wallMeshes: THREE.Object3D[] = [];
  roomGroup.traverse((obj) => {
    if (
      isObjectChainVisible(obj) &&
      !isDuckedCutawayWall(obj) &&
      (obj.userData?.isWallPanelBody === true ||
        obj.name === 'room_back_wall' ||
        obj.name === 'room_left_wall' ||
        obj.name === 'room_right_wall')
    ) {
      wallMeshes.push(obj);
    }
  });
  if (wallMeshes.length === 0) return null;

  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);
  const hits = _raycaster.intersectObjects(wallMeshes, false);
  for (let i = 0; i < hits.length; i++) {
    const hit = hits[i];
    const wy = hit.point.y;
    if (wy < 20 || wy > DECK_ELEVATION_MAX + 48) continue;
    const panelId =
      typeof hit.object.userData?.wallPanelId === 'string' && hit.object.userData.wallPanelId
        ? (hit.object.userData.wallPanelId as string)
        : hit.object.name === 'room_back_wall'
        ? 'wall_back'
        : hit.object.name === 'room_left_wall'
        ? 'wall_left'
        : hit.object.name === 'room_right_wall'
        ? 'wall_right'
        : '';
    const parentRotY = hit.object.parent?.rotation.y ?? 0;
    const wall: WallSide =
      hit.object.name === 'room_left_wall' || panelId === 'wall_left'
        ? 'left'
        : hit.object.name === 'room_right_wall' || panelId === 'wall_right'
        ? 'right'
        : Math.abs(Math.sin(parentRotY)) > 0.5
        ? Math.sin(parentRotY) > 0
          ? 'left'
          : 'right'
        : 'back';
    const snappedElev = Math.max(
      32,
      Math.min(DECK_ELEVATION_MAX, Math.round(wy / snapStep) * snapStep)
    );
    return {
      wall,
      ...(panelId ? { wallPanelId: panelId } : {}),
      canonX: Math.round(hit.point.x + WORLD1_CANON_CX),
      canonY: Math.round(hit.point.z + WORLD1_CANON_CY),
      elevationY: snappedElev,
      rawElevationY: Math.round(wy),
    };
  }
  return null;
}

export function raycastHorizontalPlaneFromClient(params: {
  clientX: number;
  clientY: number;
  rect: DOMRect;
  camera: THREE.Camera;
  elevationY: number;
}): { x: number; y: number } | null {
  const { clientX, clientY, rect, camera, elevationY } = params;
  if (rect.width <= 0 || rect.height <= 0) return null;
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);
  _elevPlane.constant = -elevationY;
  if (!_raycaster.ray.intersectPlane(_elevPlane, _hit)) return null;
  return {
    x: _hit.x + WORLD1_CANON_CX,
    y: _hit.z + WORLD1_CANON_CY,
  };
}
