import * as THREE from 'three';
import type { WallSide } from '../../../utils/customRoomLayout';
import { DECK_ELEVATION_MAX } from '../../../utils/roomCustomizationTypes';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';

export interface ThreeEditorWallHit {
  wall: WallSide;
  wallPanelId?: string;
  canonX: number;
  canonY: number;
  elevationY: number;
  rawElevationY?: number;
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();
const _elevPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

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
