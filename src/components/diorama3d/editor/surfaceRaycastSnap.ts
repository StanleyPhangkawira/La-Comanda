import * as THREE from 'three';
import {
  FloorTopologyContext,
  getFloorElevationAt,
  isPointInsidePolygon,
} from '../../../engine/floorTopology';
import {
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from '../world1CameraMath';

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
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();
const _elevPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function collectDeckCandidates(topology: FloorTopologyContext): {
  aboveDecks: DeckCandidate[];
  sunkenBays: DeckCandidate[];
} {
  const aboveDecks: DeckCandidate[] = [];
  const sunkenBays: DeckCandidate[] = [];
  const push = (elevationY: number, left: number, right: number, top: number, bottom: number) => {
    if (elevationY > 4) {
      aboveDecks.push({ elevationY, left, right, top, bottom });
    } else if (elevationY < -4) {
      sunkenBays.push({ elevationY, left, right, top, bottom });
    }
  };

  for (const z of topology.zoneGraph?.zones ?? []) {
    if (z.id !== 'ground') {
      push(z.elevationY, z.bounds.left, z.bounds.right, z.bounds.top, z.bounds.bottom);
    }
  }
  for (const ez of topology.tiers ?? []) {
    push(ez.elevation, ez.x - ez.w * 0.5, ez.x + ez.w * 0.5, ez.y - ez.d * 0.5, ez.y + ez.d * 0.5);
  }
  aboveDecks.sort((a, b) => b.elevationY - a.elevationY);
  sunkenBays.sort((a, b) => a.elevationY - b.elevationY);
  return { aboveDecks, sunkenBays };
}

function raycastSurfacePlanes(
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  topology: FloorTopologyContext
): { canonX: number; canonY: number; elevationY: number; hitElevated: boolean } | null {
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);

  const { aboveDecks, sunkenBays } = collectDeckCandidates(topology);
  for (const z of aboveDecks) {
    _elevPlane.constant = -z.elevationY;
    if (_raycaster.ray.intersectPlane(_elevPlane, _hit)) {
      const cx = _hit.x + WORLD1_CANON_CX;
      const cy = _hit.z + WORLD1_CANON_CY;
      if (cx >= z.left && cx <= z.right && cy >= z.top && cy <= z.bottom) {
        return { canonX: cx, canonY: cy, elevationY: z.elevationY, hitElevated: true };
      }
    }
  }

  _elevPlane.constant = 0;
  if (!_raycaster.ray.intersectPlane(_elevPlane, _hit)) return null;
  const cx0 = _hit.x + WORLD1_CANON_CX;
  const cy0 = _hit.z + WORLD1_CANON_CY;

  for (const bay of sunkenBays) {
    if (cx0 >= bay.left && cx0 <= bay.right && cy0 >= bay.top && cy0 <= bay.bottom) {
      _elevPlane.constant = -bay.elevationY;
      if (_raycaster.ray.intersectPlane(_elevPlane, _hit)) {
        const cx = _hit.x + WORLD1_CANON_CX;
        const cy = _hit.z + WORLD1_CANON_CY;
        if (cx >= bay.left && cx <= bay.right && cy >= bay.top && cy <= bay.bottom) {
          return { canonX: cx, canonY: cy, elevationY: bay.elevationY, hitElevated: true };
        }
      }
    }
  }

  return {
    canonX: cx0,
    canonY: cy0,
    elevationY: getFloorElevationAt(cx0, cy0, topology, false),
    hitElevated: false,
  };
}

/**
 * Snaps canonical coordinates `(rawCanonX, rawCanonY)` onto the active `FloorTopologyContext`
 * (`floor`, `elevated`, or `wall`), applying optional `16px` grid snap and clearance validation.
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
  const {
    rawCanonX,
    rawCanonY,
    topology,
    snapGrid,
    footprintHalfW = 24,
    footprintHalfD = 20,
    elevationOverride,
  } = params;

  const step = snapGrid ? 16 : 1;
  const cx = Math.max(
    topology.leftX + 16,
    Math.min(topology.rightX - 16, Math.round(rawCanonX / step) * step)
  );
  const cy = Math.max(
    topology.topY + 14,
    Math.min(topology.botY - 14, Math.round(rawCanonY / step) * step)
  );

  const hasContour = topology.contour.length >= 3;
  const wallInContour = (wx: number, wy: number) =>
    !hasContour || isPointInsidePolygon(wx, wy, topology.contour);

  // Wall proximity snap along back / left / right interior walls (only where contour floor exists)
  if (cy <= topology.topY + 26 && wallInContour(cx, topology.topY + 18)) {
    return {
      kind: 'wall',
      canonX: cx,
      canonY: topology.topY + 12,
      elevationY: elevationOverride ?? getFloorElevationAt(cx, topology.topY + 16, topology, false),
      wallSide: 'back',
      valid: true,
    };
  }
  if (cx <= topology.leftX + 24 && wallInContour(topology.leftX + 18, cy)) {
    return {
      kind: 'wall',
      canonX: topology.leftX + 12,
      canonY: cy,
      elevationY: elevationOverride ?? getFloorElevationAt(topology.leftX + 16, cy, topology, false),
      wallSide: 'left',
      valid: true,
    };
  }
  if (cx >= topology.rightX - 24 && wallInContour(topology.rightX - 18, cy)) {
    return {
      kind: 'wall',
      canonX: topology.rightX - 12,
      canonY: cy,
      elevationY: elevationOverride ?? getFloorElevationAt(topology.rightX - 16, cy, topology, false),
      wallSide: 'right',
      valid: true,
    };
  }

  const elevY = elevationOverride ?? getFloorElevationAt(cx, cy, topology, false);
  const insideContour =
    topology.contour.length < 3 || isPointInsidePolygon(cx, cy, topology.contour);
  const withinMargin =
    cx - footprintHalfW >= topology.leftX &&
    cx + footprintHalfW <= topology.rightX &&
    cy - footprintHalfD >= topology.topY &&
    cy + footprintHalfD <= topology.botY;

  return {
    kind: Math.abs(elevY) > 6 ? 'elevated' : 'floor',
    canonX: cx,
    canonY: cy,
    elevationY: elevY,
    valid: insideContour && withinMargin,
  };
}

/**
 * Raycasts normalized device coordinates `(ndcX, ndcY)` against elevated zone decks first and
 * the ground plane second, returning snapped surface metadata in canonical coordinates.
 */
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

/**
 * Gameplay surface raycast: intersects highest elevated decks/lofts first, then sunken bays
 * and ground `Y = 0` (using `includeUpperLofts = false` on ground fallback so clicks underneath
 * a loft overhang stay on ground `Y = 0`), with NO editor wall-snapping.
 */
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

/**
 * Client-coordinate wrapper for `raycastGameplaySurfaceFromNdc`.
 */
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
