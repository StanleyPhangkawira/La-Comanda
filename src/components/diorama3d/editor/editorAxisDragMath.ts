import * as THREE from 'three';

const _camDir = new THREE.Vector3();
const _side = new THREE.Vector3();
const _planeNormal = new THREE.Vector3();
const _fallback = new THREE.Vector3();
const _hitPt = new THREE.Vector3();
const _deltaVec = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

/**
 * Builds a camera-facing 3D drag plane containing `axisDir` through `grabPoint`.
 * Ensures 1:1 cursor-locked movement along any horizontal, vertical, or angled axis
 * regardless of orbit angle or zoom level.
 */
export function buildCameraFacingAxisPlane(
  camera: THREE.Camera,
  axisDir: THREE.Vector3,
  grabPoint: THREE.Vector3,
  outPlane = new THREE.Plane()
): THREE.Plane {
  const unitAxis = axisDir.clone().normalize();
  camera.getWorldDirection(_camDir);
  _side.crossVectors(_camDir, unitAxis);
  if (_side.lengthSq() < 1e-5) {
    if (Math.abs(unitAxis.y) < 0.9) _fallback.set(0, 1, 0);
    else _fallback.set(1, 0, 0);
    _side.crossVectors(_fallback, unitAxis);
  }
  _planeNormal.crossVectors(unitAxis, _side).normalize();
  return outPlane.setFromNormalAndCoplanarPoint(_planeNormal, grabPoint);
}

/**
 * Builds a horizontal XZ plane (`isVertical=false`) or camera-facing vertical Y plane
 * (`isVertical=true`, when Shift is held) through `originPoint`.
 */
export function buildMoveDragPlane(
  camera: THREE.Camera,
  isVertical: boolean,
  originPoint: THREE.Vector3,
  outPlane = new THREE.Plane()
): THREE.Plane {
  if (isVertical) {
    camera.getWorldDirection(_camDir);
    _planeNormal.set(_camDir.x, 0, _camDir.z);
    if (_planeNormal.lengthSq() < 1e-5) _planeNormal.set(0, 0, 1);
    _planeNormal.normalize();
  } else {
    _planeNormal.set(0, 1, 0);
  }
  return outPlane.setFromNormalAndCoplanarPoint(_planeNormal, originPoint);
}

/**
 * Intersects a client-space pointer ray with `dragPlane` and returns the hit point in 3D world space.
 */
export function intersectClientRayWithPlane(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  camera: THREE.Camera,
  dragPlane: THREE.Plane,
  out = new THREE.Vector3()
): THREE.Vector3 | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  _ndc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  _raycaster.setFromCamera(_ndc, camera);
  return _raycaster.ray.intersectPlane(dragPlane, out);
}

/**
 * Projects a 3D ray onto `dragPlane` and computes the signed scalar displacement
 * along unit `axisDir` relative to `grabPoint`.
 */
export function projectRayOntoAxisDelta(
  ray: THREE.Ray,
  dragPlane: THREE.Plane,
  grabPoint: THREE.Vector3,
  axisDir: THREE.Vector3
): number | null {
  if (!ray.intersectPlane(dragPlane, _hitPt)) return null;
  return _deltaVec.subVectors(_hitPt, grabPoint).dot(axisDir);
}

/**
 * Converts La Comanda canonical units (64 units = 1.0 tile / ~1.0m) into compact visual badge strings.
 */
export function formatUnitsMeters(units: number): string {
  return `${(units / 64).toFixed(1)}m`;
}

export function formatDragBadgeText(
  label: string,
  valueText: string,
  snapped = false
): string {
  return snapped ? `${label} ${valueText} · Snap` : `${label} ${valueText}`;
}
