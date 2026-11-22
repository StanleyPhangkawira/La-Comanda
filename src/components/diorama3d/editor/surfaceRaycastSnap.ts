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

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();
const _elevPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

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
}): EditorSurfaceSnapResult {
  const {
    rawCanonX,
    rawCanonY,
    topology,
    snapGrid,
    footprintHalfW = 24,
    footprintHalfD = 20,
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

  // Wall proximity snap along back / left / right interior walls
  if (cy <= topology.topY + 26) {
    return {
      kind: 'wall',
      canonX: cx,
      canonY: topology.topY + 12,
      elevationY: getFloorElevationAt(cx, topology.topY + 16, topology),
      wallSide: 'back',
      valid: true,
    };
  }
  if (cx <= topology.leftX + 24) {
    return {
      kind: 'wall',
      canonX: topology.leftX + 12,
      canonY: cy,
      elevationY: getFloorElevationAt(topology.leftX + 16, cy, topology),
      wallSide: 'left',
      valid: true,
    };
  }
  if (cx >= topology.rightX - 24) {
    return {
      kind: 'wall',
      canonX: topology.rightX - 12,
      canonY: cy,
      elevationY: getFloorElevationAt(topology.rightX - 16, cy, topology),
      wallSide: 'right',
      valid: true,
    };
  }

  const elevY = getFloorElevationAt(cx, cy, topology);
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
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);

  // Check elevated zones highest-first so decks occlude ground plane underneath
  const elevatedZones = [...(topology.zoneGraph?.zones ?? [])]
    .filter((z) => z.id !== 'ground' && z.elevationY > 4)
    .sort((a, b) => b.elevationY - a.elevationY);

  for (const z of elevatedZones) {
    _elevPlane.constant = -z.elevationY;
    if (_raycaster.ray.intersectPlane(_elevPlane, _hit)) {
      const cx = _hit.x + WORLD1_CANON_CX;
      const cy = _hit.z + WORLD1_CANON_CY;
      if (cx >= z.bounds.left && cx <= z.bounds.right && cy >= z.bounds.top && cy <= z.bounds.bottom) {
        return snapCanonPointToEditorSurface({
          rawCanonX: cx,
          rawCanonY: cy,
          topology,
          snapGrid,
          footprintHalfW,
          footprintHalfD,
        });
      }
    }
  }

  _elevPlane.constant = 0;
  if (!_raycaster.ray.intersectPlane(_elevPlane, _hit)) return null;
  return snapCanonPointToEditorSurface({
    rawCanonX: _hit.x + WORLD1_CANON_CX,
    rawCanonY: _hit.z + WORLD1_CANON_CY,
    topology,
    snapGrid,
    footprintHalfW,
    footprintHalfD,
  });
}
