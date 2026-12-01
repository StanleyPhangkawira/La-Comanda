import * as THREE from 'three';
import type { RoomEditorTarget } from '../../../utils/customRoomLayout';
import type {
  EditorActiveFaceHighlightSpec,
  EditorCursor3DSpec,
} from './editorCursor3D';
import type {
  EditorManipulatorBox,
  EditorManipulatorFace,
} from './editorObjectBoxResolver';

export const CENTER_MOVE_RADIUS = 0.48;
export const SILHOUETTE_HALO_PX = 56;
export const FENCE_ENDPOINT_HALO_PX = 42;

export interface ResolvedHandleTarget {
  target: RoomEditorTarget;
  box: EditorManipulatorBox;
  face: EditorManipulatorFace;
  anchorWorld: THREE.Vector3;
  faceHighlight: EditorActiveFaceHighlightSpec;
}

export type EditorHoverAction =
  | { kind: 'HANDLE_DRAG'; handle: ResolvedHandleTarget }
  | { kind: 'MOVE_SELECTED'; target: RoomEditorTarget; surfaceWorld: THREE.Vector3; surfaceNormal: THREE.Vector3; supportsShiftVerticalMove: boolean }
  | { kind: 'PICK_UNSELECTED'; target: RoomEditorTarget; label: string; originX: number; originY: number }
  | { kind: 'FLOOR_EMPTY' }
  | { kind: 'NONE' };

export interface UnifiedHoverResult {
  cursor3D: EditorCursor3DSpec | null;
  action: EditorHoverAction;
  hoveredTarget: RoomEditorTarget | null;
  hoveredLabel: string | null;
}

export interface RayObbHit {
  point: THREE.Vector3;
  distance: number;
  face: EditorManipulatorFace;
  uNorm: number;
  vNorm: number;
  faceRadius: number;
  surfacePoint: THREE.Vector3;
}

function projectToScreenPx(
  worldVec: THREE.Vector3,
  camera: THREE.Camera,
  rect: { width: number; height: number }
): { x: number; y: number } {
  const v = worldVec.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * rect.width,
    y: (-v.y * 0.5 + 0.5) * rect.height,
  };
}

function distToSegment2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; t: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) return { dist: Math.hypot(px - ax, py - ay), t: 0 };
  const t = THREE.MathUtils.clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return { dist: Math.hypot(px - (ax + t * abx), py - (ay + t * aby)), t };
}

export function buildFaceHighlightSpec(
  box: EditorManipulatorBox,
  face: EditorManipulatorFace
): EditorActiveFaceHighlightSpec {
  const faceCenter = face.customWorldCenter
    ? face.customWorldCenter.clone()
    : box.centerWorld.clone().addScaledVector(face.normal, face.faceDist);
  return {
    worldCenter: [faceCenter.x, faceCenter.y, faceCenter.z],
    normal: [face.normal.x, face.normal.y, face.normal.z],
    uAxis: [face.uAxis.x, face.uAxis.y, face.uAxis.z],
    vAxis: [face.vAxis.x, face.vAxis.y, face.vAxis.z],
    width: Math.max(14, face.uHalf * 2 - 4),
    height: Math.max(14, face.vHalf * 2 - 4),
  };
}

/**
 * Analytic slab-method Ray vs Oriented Bounding Box intersection.
 * Returns exact hit face, flush surface point, and normalized `(uNorm, vNorm)` face coords.
 */
export function raycastManipulatorBox(
  ray: THREE.Ray,
  box: EditorManipulatorBox
): RayObbHit | null {
  const relOrigin = ray.origin.clone().sub(box.centerWorld);
  const oU = relOrigin.dot(box.axisU);
  const oV = relOrigin.dot(box.axisV);
  const oW = relOrigin.dot(box.axisW);
  const dU = ray.direction.dot(box.axisU);
  const dV = ray.direction.dot(box.axisV);
  const dW = ray.direction.dot(box.axisW);

  const origins = [oU, oV, oW];
  const dirs = [dU, dV, dW];
  const halves = [box.halfU, box.halfV, box.halfW];

  let tMin = -Infinity;
  let tMax = Infinity;
  let hitAxis = -1;
  let hitSign = 1;

  for (let i = 0; i < 3; i++) {
    const o = origins[i];
    const d = dirs[i];
    const h = halves[i];
    if (Math.abs(d) < 1e-6) {
      if (o < -h || o > h) return null;
    } else {
      let t1 = (-h - o) / d;
      let t2 = (h - o) / d;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        hitAxis = i;
        hitSign = sign;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax || tMax < 0) return null;
    }
  }

  const t = tMin >= 0 ? tMin : tMax;
  if (t < 0 || hitAxis < 0) return null;

  const hitPt = ray.origin.clone().addScaledVector(ray.direction, t);
  const local = hitPt.clone().sub(box.centerWorld);
  const lu = local.dot(box.axisU) / box.halfU;
  const lv = local.dot(box.axisV) / box.halfV;
  const lw = local.dot(box.axisW) / box.halfW;

  const faceId =
    hitAxis === 0
      ? hitSign > 0
        ? 'pu'
        : 'nu'
      : hitAxis === 1
      ? hitSign > 0
        ? 'pv'
        : 'nv'
      : hitSign > 0
      ? 'pw'
      : 'nw';

  const face =
    box.faces.find((f) => f.id === faceId) ??
    box.faces[0];
  if (!face) return null;

  const uNorm = hitAxis === 0 ? lw : hitAxis === 1 ? lu : lu;
  const vNorm = hitAxis === 0 ? lv : hitAxis === 1 ? lw : lv;

  const surfacePoint = hitPt.clone();
  const faceDistNow = local.dot(face.normal);
  surfacePoint.addScaledVector(face.normal, face.faceDist - faceDistNow + 1.5);

  return {
    point: hitPt,
    distance: t,
    face,
    uNorm: THREE.MathUtils.clamp(uNorm, -1, 1),
    vNorm: THREE.MathUtils.clamp(vNorm, -1, 1),
    faceRadius: Math.hypot(uNorm, vNorm),
    surfacePoint,
  };
}

/**
 * When hovering near the outer edge of a non-resizable face (e.g. outer edge of a Table top,
 * Wall front face, or Deck top), resolves the adjacent resizable edge face cleanly!
 */
function resolveRimEdgeFace(
  box: EditorManipulatorBox,
  hit: RayObbHit
): EditorManipulatorFace | null {
  if (hit.face.resizable && hit.face.id !== 'pv') {
    return hit.face;
  }

  // On top face ('pv') or front/back face ('pw'/'nw'), pick the closest resizable neighbor edge!
  const candidates: Array<{ faceId: string; closeness: number }> = [];
  if (hit.face.id === 'pv' || hit.face.id === 'nv') {
    candidates.push({ faceId: hit.uNorm >= 0 ? 'pu' : 'nu', closeness: Math.abs(hit.uNorm) });
    candidates.push({ faceId: hit.vNorm >= 0 ? 'pw' : 'nw', closeness: Math.abs(hit.vNorm) });
    if (hit.face.resizable && Math.max(Math.abs(hit.uNorm), Math.abs(hit.vNorm)) < 0.72) {
      return hit.face;
    }
  } else if (hit.face.id === 'pw' || hit.face.id === 'nw') {
    candidates.push({ faceId: hit.uNorm >= 0 ? 'pu' : 'nu', closeness: Math.abs(hit.uNorm) });
    candidates.push({ faceId: hit.vNorm >= 0 ? 'pv' : 'nv', closeness: Math.abs(hit.vNorm) });
  } else {
    candidates.push({ faceId: hit.uNorm >= 0 ? 'pw' : 'nw', closeness: Math.abs(hit.uNorm) });
    candidates.push({ faceId: hit.vNorm >= 0 ? 'pv' : 'nv', closeness: Math.abs(hit.vNorm) });
  }

  candidates.sort((a, b) => b.closeness - a.closeness);
  for (const c of candidates) {
    if (c.closeness < CENTER_MOVE_RADIUS) continue;
    const f = box.faces.find((item) => item.id === c.faceId && item.resizable);
    if (f) return f;
  }
  return hit.face.resizable ? hit.face : null;
}

/**
 * Evaluates the ~56px 2D screen-space silhouette halo around a selected 3D object's OBB
 * to pick directional arrows for back, side, top, or bottom faces without orbiting the camera.
 */
export function detectSilhouetteHaloHandle(params: {
  pointerPx: { x: number; y: number };
  camera: THREE.Camera;
  rect: { width: number; height: number };
  box: EditorManipulatorBox;
  haloPx?: number;
}): ResolvedHandleTarget | null {
  const { pointerPx, camera, rect, box, haloPx = SILHOUETTE_HALO_PX } = params;
  if (!box.hasResizableHandles || rect.width <= 0 || rect.height <= 0) return null;

  // Special case: Fences use projected endpoint post distance
  if (box.target.kind === 'FENCE') {
    let best: ResolvedHandleTarget | null = null;
    let bestDist = FENCE_ENDPOINT_HALO_PX;
    for (const face of box.faces) {
      if (!face.resizable || !face.customWorldCenter) continue;
      const pt2D = projectToScreenPx(face.customWorldCenter, camera, rect);
      const dist = Math.hypot(pointerPx.x - pt2D.x, pointerPx.y - pt2D.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          target: box.target,
          box,
          face,
          anchorWorld: face.customWorldCenter.clone().addScaledVector(face.normal, 8),
          faceHighlight: buildFaceHighlightSpec(box, face),
        };
      }
    }
    return best;
  }

  const center2D = projectToScreenPx(box.centerWorld, camera, rect);
  const pDirX = pointerPx.x - center2D.x;
  const pDirY = pointerPx.y - center2D.y;
  const pDirLen = Math.hypot(pDirX, pDirY);
  if (pDirLen < 1e-3) return null;
  const pnX = pDirX / pDirLen;
  const pnY = pDirY / pDirLen;

  let bestMatch: ResolvedHandleTarget | null = null;
  let bestScore = Infinity;

  for (const face of box.faces) {
    if (!face.resizable) continue;
    const faceCenter3D = face.customWorldCenter
      ? face.customWorldCenter.clone()
      : box.centerWorld.clone().addScaledVector(face.normal, face.faceDist);
    const faceCenter2D = projectToScreenPx(faceCenter3D, camera, rect);

    const outX = faceCenter2D.x - center2D.x;
    const outY = faceCenter2D.y - center2D.y;
    const outLen = Math.hypot(outX, outY);
    if (outLen < 1e-3) continue;
    const onX = outX / outLen;
    const onY = outY / outLen;

    const corners3D = [
      faceCenter3D.clone().addScaledVector(face.uAxis, -face.uHalf).addScaledVector(face.vAxis, -face.vHalf),
      faceCenter3D.clone().addScaledVector(face.uAxis, face.uHalf).addScaledVector(face.vAxis, -face.vHalf),
      faceCenter3D.clone().addScaledVector(face.uAxis, face.uHalf).addScaledVector(face.vAxis, face.vHalf),
      faceCenter3D.clone().addScaledVector(face.uAxis, -face.uHalf).addScaledVector(face.vAxis, face.vHalf),
    ];
    const corners2D = corners3D.map((c) => projectToScreenPx(c, camera, rect));

    let minEdgeDist = Infinity;
    let closestWorldPt = faceCenter3D.clone();

    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const res = distToSegment2D(
        pointerPx.x,
        pointerPx.y,
        corners2D[i].x,
        corners2D[i].y,
        corners2D[j].x,
        corners2D[j].y
      );
      if (res.dist < minEdgeDist) {
        minEdgeDist = res.dist;
        closestWorldPt = corners3D[i].clone().lerp(corners3D[j], res.t);
      }
    }

    if (minEdgeDist > haloPx) continue;

    const alignment = pnX * onX + pnY * onY;
    if (alignment < 0.18) continue;

    const score = minEdgeDist - alignment * 22;
    if (score < bestScore) {
      bestScore = score;
      bestMatch = {
        target: box.target,
        box,
        face,
        anchorWorld: closestWorldPt.addScaledVector(face.normal, 4),
        faceHighlight: buildFaceHighlightSpec(box, face),
      };
    }
  }

  return bestMatch;
}

export interface EvaluateSelectedObjectHoverParams {
  ray: THREE.Ray;
  pointerPx: { x: number; y: number };
  camera: THREE.Camera;
  rect: { width: number; height: number };
  box: EditorManipulatorBox;
}

/**
 * Evaluates hover against a currently selected object's 3D OBB and ~56px outer silhouette halo:
 * - Center (`faceRadius < 0.48`) or move-only objects -> 4-Way Move Sign flush on surface
 * - Outer rim or 56px silhouette halo -> Floating 3D Arrow (or 3D Rotate Arc) + Active Face Highlight
 */
export function evaluateSelectedObjectHover(
  params: EvaluateSelectedObjectHoverParams
): { cursor3D: EditorCursor3DSpec; action: EditorHoverAction } | null {
  const { ray, pointerPx, camera, rect, box } = params;

  // Fence endpoint halos take priority right over endpoints so ends are effortless to grab
  if (box.target.kind === 'FENCE') {
    const endMatch = detectSilhouetteHaloHandle({ pointerPx, camera, rect, box });
    if (endMatch) {
      return {
        cursor3D: {
          mode: 'arrow',
          worldPos: [endMatch.anchorWorld.x, endMatch.anchorWorld.y, endMatch.anchorWorld.z],
          normal: [endMatch.face.normal.x, endMatch.face.normal.y, endMatch.face.normal.z],
          faceHighlight: endMatch.faceHighlight,
        },
        action: { kind: 'HANDLE_DRAG', handle: endMatch },
      };
    }
  }

  const obbHit = raycastManipulatorBox(ray, box);
  if (obbHit) {
    // Move-only target OR inner center zone -> 4-Way Move Sign flush on hovered face
    if (!box.hasResizableHandles || obbHit.faceRadius < CENTER_MOVE_RADIUS) {
      const tangentVec = obbHit.face.uAxis;
      return {
        cursor3D: {
          mode: 'move',
          worldPos: [obbHit.surfacePoint.x, obbHit.surfacePoint.y, obbHit.surfacePoint.z],
          normal: [obbHit.face.normal.x, obbHit.face.normal.y, obbHit.face.normal.z],
          tangent: [tangentVec.x, tangentVec.y, tangentVec.z],
          faceHighlight: null,
        },
        action: {
          kind: 'MOVE_SELECTED',
          target: box.target,
          surfaceWorld: obbHit.surfacePoint,
          surfaceNormal: obbHit.face.normal,
          supportsShiftVerticalMove: box.supportsShiftVerticalMove,
        },
      };
    }

    // Outer rim of a resizable face -> resolve edge arrow or rotate arc
    const rimFace = resolveRimEdgeFace(box, obbHit);
    if (rimFace) {
      const anchorWorld =
        rimFace === obbHit.face
          ? obbHit.surfacePoint.clone().addScaledVector(rimFace.normal, 2)
          : obbHit.point
              .clone()
              .addScaledVector(
                rimFace.normal,
                rimFace.faceDist - obbHit.point.clone().sub(box.centerWorld).dot(rimFace.normal) + 3
              );
      const faceHighlight = buildFaceHighlightSpec(box, rimFace);
      const isRotate = rimFace.cursorMode === 'rotate';
      return {
        cursor3D: {
          mode: isRotate ? 'rotate' : 'arrow',
          worldPos: [anchorWorld.x, anchorWorld.y, anchorWorld.z],
          normal: isRotate ? [0, 1, 0] : [rimFace.normal.x, rimFace.normal.y, rimFace.normal.z],
          faceHighlight,
        },
        action: {
          kind: 'HANDLE_DRAG',
          handle: {
            target: box.target,
            box,
            face: rimFace,
            anchorWorld,
            faceHighlight,
          },
        },
      };
    }
  }

  // Outside OBB -> evaluate ~56px 2D silhouette halo (covers hidden back/side/top/bottom faces!)
  const haloMatch = detectSilhouetteHaloHandle({ pointerPx, camera, rect, box });
  if (haloMatch) {
    const isRotate = haloMatch.face.cursorMode === 'rotate';
    return {
      cursor3D: {
        mode: isRotate ? 'rotate' : 'arrow',
        worldPos: [haloMatch.anchorWorld.x, haloMatch.anchorWorld.y, haloMatch.anchorWorld.z],
        normal: isRotate
          ? [0, 1, 0]
          : [haloMatch.face.normal.x, haloMatch.face.normal.y, haloMatch.face.normal.z],
        faceHighlight: haloMatch.faceHighlight,
      },
      action: { kind: 'HANDLE_DRAG', handle: haloMatch },
    };
  }

  return null;
}
