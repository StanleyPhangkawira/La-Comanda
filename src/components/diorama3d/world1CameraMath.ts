import * as THREE from 'three';
import {
  clamp,
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  FloorProjectorDelegate,
  getDioramaRoomOuterBounds,
  getRoomBounds,
  lerp,
  ProjectedPoint,
  STANDARD_ROOM_BOUNDS,
} from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';

export const WORLD1_CANON_LEFT = STANDARD_ROOM_BOUNDS.canonLeftX; // 12
export const WORLD1_CANON_RIGHT = STANDARD_ROOM_BOUNDS.canonRightX; // 1428
export const WORLD1_CANON_TOP = STANDARD_ROOM_BOUNDS.canonTopY; // 74
export const WORLD1_CANON_BOT = STANDARD_ROOM_BOUNDS.canonBotY; // 798
export const WORLD1_CANON_CX = STANDARD_ROOM_BOUNDS.centerX; // 720
export const WORLD1_CANON_CY = (WORLD1_CANON_TOP + WORLD1_CANON_BOT) * 0.5; // 436

export const WORLD1_ROOM_W = WORLD1_CANON_RIGHT - WORLD1_CANON_LEFT; // 1416
export const WORLD1_ROOM_D = WORLD1_CANON_BOT - WORLD1_CANON_TOP; // 724
export const WORLD1_WALL_H = 1120;
export const WORLD1_PLINTH_H = 54;

// Exact analytical 1-point perspective calibration matching World 1 SVG Diorama
const BACK_RATIO = STANDARD_ROOM_BOUNDS.backScaleX / STANDARD_ROOM_BOUNDS.frontScaleX; // 0.68
const FLOOR_BACK_Y = STANDARD_ROOM_BOUNDS.backFloorY; // 164
const FLOOR_FRONT_Y = STANDARD_ROOM_BOUNDS.frontFloorY; // 816
const FLOOR_SPAN_Y = FLOOR_FRONT_Y - FLOOR_BACK_Y; // 652
const OPTICAL_CY = -400;

const SIN_THETA =
  ((1 / BACK_RATIO - 1) * OPTICAL_CY + FLOOR_FRONT_Y - FLOOR_BACK_Y / BACK_RATIO) /
  WORLD1_ROOM_D;
const COS_THETA = Math.sqrt(Math.max(0.01, 1 - SIN_THETA * SIN_THETA));

// Shared true 3D furniture & station surface elevations (grounded at canonical (wx, 0, wz) with ZERO fake Z-shift)
export const TABLE_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y;
export const TABLE_3D_SKIRT_BOTTOM_Y = DIORAMA_3D_ELEVATIONS.TABLE_SKIRT_BOTTOM_Y;
export const STATION_TABLE_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.STATION_TABLE_TOP_Y;
export const STATION_TABLE_3D_SKIRT_BOTTOM_Y = DIORAMA_3D_ELEVATIONS.STATION_TABLE_SKIRT_BOTTOM_Y;
export const CHAIR_3D_SEAT_Y = DIORAMA_3D_ELEVATIONS.CHAIR_SEAT_Y;
export const PASS_3D_DECK_Y = DIORAMA_3D_ELEVATIONS.PASS_DECK_Y;
export const COOLER_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.COOLER_TOP_Y;
export const DESSERT_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.DESSERT_TOP_Y;
export const TAPAS_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.TAPAS_TOP_Y;
export const STOVE_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.STOVE_TOP_Y;
export const PODIUM_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.PODIUM_TOP_Y;
export const VINYL_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.VINYL_TOP_Y;
export const PACKAGING_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.PACKAGING_TOP_Y;
export const PHONE_3D_TOP_Y = DIORAMA_3D_ELEVATIONS.PHONE_TOP_Y;

export const WORLD1_D_BACK = (WORLD1_ROOM_D / (1 - BACK_RATIO)) * COS_THETA;
export const WORLD1_D_FRONT = BACK_RATIO * WORLD1_D_BACK;
export const WORLD1_FOCAL_LEN = WORLD1_D_FRONT;

export const WORLD1_LOCKED_CAM_Y = (FLOOR_SPAN_Y / WORLD1_ROOM_D) * WORLD1_D_BACK;
const U_FRONT = OPTICAL_CY - FLOOR_FRONT_Y;
export const WORLD1_LOCKED_CAM_Z =
  WORLD1_ROOM_D * 0.5 + (WORLD1_D_FRONT * COS_THETA + U_FRONT * SIN_THETA);

export const VIRTUAL_FULL_W = 3200;
export const VIRTUAL_FULL_H = 3200;
export const VIRTUAL_ORIGIN_X = WORLD1_CANON_CX - VIRTUAL_FULL_W * 0.5;
export const VIRTUAL_ORIGIN_Y = OPTICAL_CY - VIRTUAL_FULL_H * 0.5;
export const LOCKED_FULL_FOV_DEG =
  2 * Math.atan((VIRTUAL_FULL_H * 0.5) / WORLD1_FOCAL_LEN) * (180 / Math.PI);

export const ORBIT_DEFAULT_FOV_DEG = 35;
export const ORBIT_DEFAULT_TARGET = new THREE.Vector3(0, 95, 0);
export const ORBIT_DEFAULT_POS = new THREE.Vector3(0, 1520, 1340);

const GAMEPLAY_DEFAULT_ZOOM = 1.22;

// Pre-allocated scratch objects for zero-GC per-frame projection & raycasting
const _projVec = new THREE.Vector3();
const _camSpaceVec = new THREE.Vector3();
const _hitVec = new THREE.Vector3();
const _ndcVec = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _heightPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export interface LockedCameraMetrics {
  vbW: number;
  vbH: number;
  minCamX: number;
  maxCamX: number;
  minCamY: number;
  maxCamY: number;
  baseCenterX: number;
  baseCenterY: number;
}

export interface Active3DRoomDims {
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
  width: number;
  depth: number;
  centerX: number;
  centerY: number;
  halfW: number;
  halfD: number;
}

export function getActive3DRoomDims(
  roomSize: DioramaRoomSize = 'STANDARD',
  customLayout?: CustomRoomLayout | null
): Active3DRoomDims {
  const b = getRoomBounds(roomSize, customLayout);
  const width = b.canonRightX - b.canonLeftX;
  const depth = b.canonBotY - b.canonTopY;
  return {
    leftX: b.canonLeftX,
    rightX: b.canonRightX,
    topY: b.canonTopY,
    botY: b.canonBotY,
    width,
    depth,
    centerX: (b.canonLeftX + b.canonRightX) * 0.5,
    centerY: (b.canonTopY + b.canonBotY) * 0.5,
    halfW: width * 0.5,
    halfD: depth * 0.5,
  };
}

export function canonToWorld3D(canonX: number, canonY: number, y = 0): [number, number, number] {
  return [canonX - WORLD1_CANON_CX, y, canonY - WORLD1_CANON_CY];
}

export function applyLockedPoseToCamera(camera: THREE.PerspectiveCamera): void {
  camera.fov = LOCKED_FULL_FOV_DEG;
  camera.aspect = VIRTUAL_FULL_W / VIRTUAL_FULL_H;
  camera.near = 20;
  camera.far = 36000;
  camera.position.set(0, WORLD1_LOCKED_CAM_Y, WORLD1_LOCKED_CAM_Z);
  camera.up.set(0, 1, 0);
  camera.lookAt(
    0,
    WORLD1_LOCKED_CAM_Y - 1200 * SIN_THETA,
    WORLD1_LOCKED_CAM_Z - 1200 * COS_THETA
  );
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
}

export function applyLockedViewBoxToCamera(
  camera: THREE.PerspectiveCamera,
  vx: number,
  vy: number,
  vbW: number,
  vbH: number
): void {
  camera.setViewOffset(
    VIRTUAL_FULL_W,
    VIRTUAL_FULL_H,
    vx - VIRTUAL_ORIGIN_X,
    vy - VIRTUAL_ORIGIN_Y,
    vbW,
    vbH
  );
  camera.updateProjectionMatrix();
}

export function applyOrbitPoseToCamera(
  camera: THREE.PerspectiveCamera,
  stageW: number,
  stageH: number
): void {
  camera.clearViewOffset();
  camera.fov = ORBIT_DEFAULT_FOV_DEG;
  camera.aspect = Math.max(0.2, stageW / Math.max(1, stageH));
  camera.near = 20;
  camera.far = 36000;
  camera.position.copy(ORBIT_DEFAULT_POS);
  camera.up.set(0, 1, 0);
  camera.lookAt(ORBIT_DEFAULT_TARGET);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
}

/**
 * Exact mirror of DioramaCafeFloor's computeDioramaCameraMetrics supporting STANDARD,
 * EXPANDED (9-table), and custom Room Editor dimensions.
 */
export function computeWorld1LockedCameraMetrics(
  stageSize: { width: number; height: number },
  followServerMode: boolean,
  roomSize: DioramaRoomSize = 'STANDARD',
  customLayout?: CustomRoomLayout | null
): LockedCameraMetrics {
  const outer = getDioramaRoomOuterBounds(
    roomSize,
    true,
    customLayout !== undefined ? { customLayout } : undefined
  );
  const dims = getActive3DRoomDims(roomSize, customLayout);
  const isLargeRoom = roomSize === 'EXPANDED' || dims.width > WORLD1_ROOM_W + 60 || dims.depth > WORLD1_ROOM_D + 40;
  const aspect = Math.max(0.2, stageSize.width / Math.max(1, stageSize.height));
  const isPortrait = aspect < 0.92;
  let baseVbH: number;
  if (followServerMode && isPortrait) {
    baseVbH = Math.min(outer.height * 0.88, isLargeRoom ? 960 : 880);
  } else {
    const fullW = Math.max(isLargeRoom ? 1920 : 1720, outer.width * 0.94);
    const fullH = Math.max(isLargeRoom ? 1160 : 1060, outer.height * 0.94);
    baseVbH = Math.max(fullH, fullW / Math.max(0.45, aspect));
  }
  const zoom = isLargeRoom ? 1.16 : GAMEPLAY_DEFAULT_ZOOM;
  const desiredVbH = baseVbH / zoom;
  const vbH = Math.min(desiredVbH, outer.height, outer.width / aspect);
  const vbW = vbH * aspect;

  const halfW = vbW * 0.5;
  const halfH = vbH * 0.5;
  const minCamX = Math.min(outer.centerX, outer.minX + halfW);
  const maxCamX = Math.max(outer.centerX, outer.maxX - halfW);
  const minCamY = Math.min(outer.centerY, outer.minY + halfH);
  const maxCamY = Math.max(outer.centerY, outer.maxY - halfH);

  return {
    vbW,
    vbH,
    minCamX,
    maxCamX,
    minCamY,
    maxCamY,
    baseCenterX: clamp(outer.centerX, minCamX, maxCamX),
    baseCenterY: clamp(outer.centerY, minCamY, maxCamY),
  };
}

/**
 * Builds the single-source-of-truth Three.js floor & elevated-3D projector + raycast unprojector.
 * - Locked mode: projects through the calibrated un-offset virtual camera into SVG space
 *   (so setViewOffset + imperative SVG viewBox stay sub-pixel locked with 0 React re-renders).
 * - Orbit mode: projects through the live orbiting PerspectiveCamera into stage pixel space.
 */
export function createThreeFloorProjector(
  lockedFullCamera: THREE.PerspectiveCamera,
  orbitCamera: THREE.PerspectiveCamera,
  getOrbitActive: () => boolean,
  getStageSize: () => { width: number; height: number },
  getCustomLayout?: () => CustomRoomLayout | null
): FloorProjectorDelegate {
  const projectPoint3D = (
    x: number,
    y: number,
    elevY: number,
    _roomSize: DioramaRoomSize = 'STANDARD'
  ): ProjectedPoint => {
    const wx = x - WORLD1_CANON_CX;
    const wz = y - WORLD1_CANON_CY;
    const t = clamp((y - WORLD1_CANON_TOP) / WORLD1_ROOM_D, -0.35, 1.35);

    if (!getOrbitActive()) {
      _projVec.set(wx, elevY, wz).project(lockedFullCamera);
      const dx = WORLD1_CANON_CX + _projVec.x * (VIRTUAL_FULL_W * 0.5);
      const dy = OPTICAL_CY - _projVec.y * (VIRTUAL_FULL_H * 0.5);

      _camSpaceVec.set(wx, elevY, wz).applyMatrix4(lockedFullCamera.matrixWorldInverse);
      const depth = Math.max(120, -_camSpaceVec.z);
      const rawRatio = WORLD1_FOCAL_LEN / depth;
      const p = (rawRatio - BACK_RATIO) / (1 - BACK_RATIO);
      const scale = lerp(
        STANDARD_ROOM_BOUNDS.backObjScale,
        STANDARD_ROOM_BOUNDS.frontObjScale,
        clamp(p, 0, 1.15)
      );
      return { x: dx, y: dy, scale, p, t };
    }

    const { width, height } = getStageSize();
    _projVec.set(wx, elevY, wz).project(orbitCamera);
    const dx = (_projVec.x * 0.5 + 0.5) * width;
    const dy = (0.5 - _projVec.y * 0.5) * height;

    _camSpaceVec.set(wx, elevY, wz).applyMatrix4(orbitCamera.matrixWorldInverse);
    const depth = Math.max(120, -_camSpaceVec.z);
    const halfTanFov = Math.tan(THREE.MathUtils.degToRad(orbitCamera.fov * 0.5));
    const pxPerCanonUnit = (height * 0.5) / (depth * halfTanFov);
    const p = clamp((y - WORLD1_CANON_TOP) / WORLD1_ROOM_D, 0, 1);
    const scale = clamp(pxPerCanonUnit * 1.03, 0.12, 3.2);
    return { x: dx, y: dy, scale, p, t };
  };

  const projectFloor = (
    x: number,
    y: number,
    roomSize: DioramaRoomSize = 'STANDARD'
  ): ProjectedPoint => projectPoint3D(x, y, 0, roomSize);

  const unprojectAtHeight = (
    svgX: number,
    svgY: number,
    elevY: number,
    roomSize: DioramaRoomSize,
    marginX: number,
    marginTop: number,
    marginBot: number
  ): { x: number; y: number } => {
    const cam = getOrbitActive() ? orbitCamera : lockedFullCamera;
    if (!getOrbitActive()) {
      _ndcVec.set(
        (svgX - WORLD1_CANON_CX) / (VIRTUAL_FULL_W * 0.5),
        (OPTICAL_CY - svgY) / (VIRTUAL_FULL_H * 0.5)
      );
    } else {
      const { width, height } = getStageSize();
      _ndcVec.set(
        (svgX / Math.max(1, width)) * 2 - 1,
        1 - (svgY / Math.max(1, height)) * 2
      );
    }
    _raycaster.setFromCamera(_ndcVec, cam);
    _heightPlane.constant = -elevY;
    const hit = _raycaster.ray.intersectPlane(_heightPlane, _hitVec);
    const dims = getActive3DRoomDims(roomSize, getCustomLayout?.());
    if (!hit) {
      return { x: dims.centerX, y: dims.centerY };
    }
    return {
      x: clamp(hit.x + WORLD1_CANON_CX, dims.leftX - marginX, dims.rightX + marginX),
      y: clamp(hit.z + WORLD1_CANON_CY, dims.topY - marginTop, dims.botY + marginBot),
    };
  };

  const unprojectFloor = (
    svgX: number,
    svgY: number,
    roomSize: DioramaRoomSize = 'STANDARD'
  ): { x: number; y: number } => unprojectAtHeight(svgX, svgY, 0, roomSize, 160, 120, 160);

  const unprojectFloorAtHeight = (
    svgX: number,
    svgY: number,
    elevY: number,
    roomSize: DioramaRoomSize = 'STANDARD'
  ): { x: number; y: number } => unprojectAtHeight(svgX, svgY, elevY, roomSize, 1200, 1200, 1200);

  return { projectFloor, projectPoint3D, unprojectFloor, unprojectFloorAtHeight };
}
