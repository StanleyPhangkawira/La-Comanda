import * as THREE from 'three';
import type { TableSlot } from '../../../types/game';
import {
  getBarGroupBounds,
  getBarGroupId,
  isCounterBarSlot,
  resolveBarLeadSlotIndex,
} from '../../../engine/counterBarLogic';
import type { FloorTopologyContext } from '../../../engine/floorTopology';
import type {
  CustomRoomLayout,
  EditableStationId,
  RoomEditorTarget,
  WallSide,
} from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import { getRoomBounds } from '../../diorama2d/dioramaPerspective';
import type { ActiveStageHandles } from '../stage/stageTypes';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import { DECK_ELEVATION_MAX } from '../../../utils/roomCustomizationTypes';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import {
  EditorSurfaceSnapResult,
  raycastEditorSurfaceFromNdc,
} from './surfaceRaycastSnap';

export interface ThreeEditorWallHit {
  wall: WallSide;
  canonX: number;
  canonY: number;
  elevationY: number;
}

export interface ThreeEditorPickResult {
  target: RoomEditorTarget;
  label: string;
  originX: number;
  originY: number;
  distance: number;
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _planeHit = new THREE.Vector3();
const _horizPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function isObjectChainVisible(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

function isDuckedCutawayWall(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (
      (typeof cur.userData?.wallPanelId === 'string' ||
        cur.name.startsWith('wall_panel_3d_')) &&
      cur.scale.y < 0.35
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

function resolveWallSideFromItemName(name: string): WallSide | null {
  if (
    name.startsWith('window_3d_') ||
    name.startsWith('back_sconce_') ||
    name.startsWith('back_plate_') ||
    name.startsWith('back_plaque_')
  ) {
    return 'back';
  }
  if (name.startsWith('left_sconce_') || name.startsWith('left_plaque_')) {
    return 'left';
  }
  if (name.startsWith('right_sconce_') || name.startsWith('right_plaque_')) {
    return 'right';
  }
  return null;
}

function resolveTargetFromObject(
  hitObj: THREE.Object3D,
  slots: readonly TableSlot[],
  extra: RoomCustomizationExtra | null,
  roomSize: DioramaRoomSize,
  customLayout: CustomRoomLayout | null
): Omit<ThreeEditorPickResult, 'distance'> | null {
  let cur: THREE.Object3D | null = hitObj;
  while (cur) {
    const name = cur.name || '';
    const editorKey = typeof cur.userData?.editorKey === 'string' ? cur.userData.editorKey : '';

    if (name.startsWith('prop_3d_')) {
      const propId = name.slice('prop_3d_'.length);
      const prop = extra?.customProps.find((p) => p.id === propId);
      if (prop) {
        return {
          target: { kind: 'PROP', propId },
          label: prop.kind.replace(/_/g, ' '),
          originX: prop.x,
          originY: prop.y,
        };
      }
    }

    if (name.startsWith('elev_3d_')) {
      const zoneId = name.slice('elev_3d_'.length);
      const ez = extra?.elevationZones.find((z) => z.id === zoneId);
      if (ez) {
        return {
          target: { kind: 'ELEVATION', zoneId },
          label: ez.label || 'Raised Deck',
          originX: ez.x,
          originY: ez.y,
        };
      }
      const fz = extra?.floorZones?.find((z) => z.id === zoneId);
      if (fz) {
        return {
          target: { kind: 'ELEVATION', zoneId },
          label: fz.label || 'Floor Wing',
          originX: (fz.bounds.left + fz.bounds.right) * 0.5,
          originY: (fz.bounds.top + fz.bounds.bottom) * 0.5,
        };
      }
    }

    if (name.startsWith('table_3d_')) {
      const rawIdx = Number(name.slice('table_3d_'.length));
      if (Number.isFinite(rawIdx)) {
        const leadIdx = resolveBarLeadSlotIndex(slots as TableSlot[], rawIdx);
        const slot = slots[leadIdx];
        if (slot) {
          const isBar = isCounterBarSlot(slot);
          const barGid = isBar ? getBarGroupId(slot) : null;
          const barBounds = barGid ? getBarGroupBounds(slots as TableSlot[], barGid) : null;
          const seatCount = barBounds ? barBounds.seatCount : slot.capacity;
          return {
            target: { kind: 'TABLE', slotIndex: leadIdx },
            label: isBar
              ? `Counter Bar · ${seatCount}p`
              : `Table #${leadIdx + 1} · ${seatCount}p`,
            originX: barBounds ? barBounds.centerX : slot.x,
            originY: barBounds ? barBounds.centerY : slot.y,
          };
        }
      }
    }

    if (editorKey.startsWith('station:')) {
      const stationId = editorKey.slice('station:'.length) as EditableStationId;
      const stPt = customLayout?.stations?.[stationId];
      const b = getRoomBounds(roomSize, customLayout);
      return {
        target: { kind: 'STATION', stationId },
        label: stationId.replace(/_/g, ' '),
        originX: stPt?.x ?? (b.canonLeftX + b.canonRightX) * 0.5,
        originY: stPt?.y ?? (b.canonTopY + b.canonBotY) * 0.5,
      };
    }

    if (name === 'entrance_door_3d') {
      const stPt = customLayout?.stations?.door;
      const b = getRoomBounds(roomSize, customLayout);
      return {
        target: { kind: 'STATION', stationId: 'door' },
        label: 'Entrance Door',
        originX: stPt?.x ?? (b.canonLeftX + b.canonRightX) * 0.5,
        originY: stPt?.y ?? b.canonBotY - 12,
      };
    }

    const wallSide = resolveWallSideFromItemName(name);
    if (wallSide) {
      const wi = customLayout?.wallItems?.[name];
      const b = getRoomBounds(roomSize, customLayout);
      const fallbackAlong =
        wallSide === 'back'
          ? (b.canonLeftX + b.canonRightX) * 0.5
          : (b.canonTopY + b.canonBotY) * 0.5;
      return {
        target: { kind: 'WALL_ITEM', wall: wallSide, itemId: name },
        label: name.startsWith('window_')
          ? 'Window'
          : name.includes('sconce')
          ? 'Wall Sconce'
          : 'Wall Decor',
        originX: wi?.along ?? fallbackAlong,
        originY: wi?.height ?? 260,
      };
    }

    if (name === 'center_rug_3d') {
      const dz = customLayout?.decorZones?.middleCarpet;
      const b = getRoomBounds(roomSize, customLayout);
      return {
        target: { kind: 'DECOR_ZONE', decorId: 'middleCarpet' },
        label: 'Center Rug',
        originX: dz?.x ?? (b.canonLeftX + b.canonRightX) * 0.5,
        originY: dz?.y ?? (b.canonTopY + b.canonBotY) * 0.5,
      };
    }

    if (name === 'waiting_carpet_3d') {
      const w = customLayout?.waitingZone;
      const b = getRoomBounds(roomSize, customLayout);
      return {
        target: { kind: 'WAITING_LINE' },
        label: 'Waiting Line',
        originX: w?.x ?? b.canonLeftX + 112,
        originY: w?.topY ?? b.canonTopY + 110,
      };
    }

    if (name === 'kitchen_floor_3d') {
      const k = customLayout?.kitchenZone;
      const b = getRoomBounds(roomSize, customLayout);
      return {
        target: { kind: 'KITCHEN' },
        label: 'Chef & Pass',
        originX: k?.x ?? (b.kitchenLeftX + b.kitchenRightX) * 0.5,
        originY: k?.y ?? (b.canonTopY + b.canonBotY) * 0.5,
      };
    }

    const wallPanelId =
      typeof cur.userData?.wallPanelId === 'string'
        ? cur.userData.wallPanelId
        : name.startsWith('wall_panel_3d_')
        ? name.slice('wall_panel_3d_'.length)
        : '';
    if (wallPanelId) {
      const b = getRoomBounds(roomSize, customLayout);
      const panel =
        extra?.wallPanels?.find((w) => w.id === wallPanelId) ??
        seedDefaultWallPanels({
          leftX: b.canonLeftX,
          rightX: b.canonRightX,
          topY: b.canonTopY,
          botY: b.canonBotY,
        }).find((w) => w.id === wallPanelId);
      if (panel) {
        return {
          target: { kind: 'WALL_PANEL', wallId: wallPanelId },
          label: 'Wall Panel',
          originX: panel.x,
          originY: panel.y,
        };
      }
    }

    cur = cur.parent;
  }
  return null;
}

/**
 * Picks the front-most interactive 3D Room Editor entity directly from the Three.js scene graph
 * using NDC coordinates and the active camera (`orbitCam` or `lockedRenderCam`).
 */
export function pickEditorTarget3DFromNdc(params: {
  ndcX: number;
  ndcY: number;
  camera: THREE.Camera;
  handles: ActiveStageHandles;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
}): ThreeEditorPickResult | null {
  const { ndcX, ndcY, camera, handles, slots, extra, roomSize, customLayout } = params;
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);

  // Ordered groups: foreground props/tables/stations/wall fixtures first, then walls & floor zones
  const roots: THREE.Object3D[] = [];
  if (handles.customExtrasMgr?.group) roots.push(handles.customExtrasMgr.group);
  if (handles.tablesMgr?.group) roots.push(handles.tablesMgr.group);
  if (handles.stationsMgr?.group) roots.push(handles.stationsMgr.group);
  if (handles.archProps?.group) roots.push(handles.archProps.group);
  const wallPanelsRoot = handles.room?.group.getObjectByName('wall_panels_3d_root');
  if (wallPanelsRoot) roots.push(wallPanelsRoot);
  else if (handles.room?.group) roots.push(handles.room.group);
  if (handles.floorZones?.group) roots.push(handles.floorZones.group);
  if (roots.length === 0) return null;

  const hits = _raycaster.intersectObjects(roots, true);
  let fallbackDuckedWall: ThreeEditorPickResult | null = null;
  for (let i = 0; i < hits.length; i++) {
    const hit = hits[i];
    if (!isObjectChainVisible(hit.object)) continue;
    const resolved = resolveTargetFromObject(hit.object, slots, extra, roomSize, customLayout);
    if (!resolved) continue;
    if (resolved.target.kind === 'WALL_PANEL' && isDuckedCutawayWall(hit.object)) {
      if (!fallbackDuckedWall) {
        fallbackDuckedWall = { ...resolved, distance: hit.distance };
      }
      continue;
    }
    return { ...resolved, distance: hit.distance };
  }
  return fallbackDuckedWall;
}

/**
 * Converts client pointer coordinates to NDC relative to `rect` and raycasts the active 3D
 * surface (elevated decks & multi-floor zones first, then ground plane).
 */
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

/**
 * Raycasts NDC against the room's interior walls (`room_back_wall`, `room_left_wall`,
 * `room_right_wall`). When hitting above ground level (`y >= 28`), returns the wall side
 * and snapped loft elevation (32..560) so clicking on a wall spawns a loft at that height.
 */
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
    if (wy < 28 || wy > DECK_ELEVATION_MAX + 48) continue;
    const panelId = typeof hit.object.userData?.wallPanelId === 'string' ? hit.object.userData.wallPanelId : '';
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
      canonX: Math.round(hit.point.x + WORLD1_CANON_CX),
      canonY: Math.round(hit.point.z + WORLD1_CANON_CY),
      elevationY: snappedElev,
    };
  }
  return null;
}

/**
 * Intersects client cursor coordinates with a horizontal world plane at `elevationY`
 * so dragging a loft floor at any height tracks the pointer with zero parallax drift.
 */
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
  _horizPlane.constant = -elevationY;
  if (!_raycaster.ray.intersectPlane(_horizPlane, _planeHit)) return null;
  return {
    x: _planeHit.x + WORLD1_CANON_CX,
    y: _planeHit.z + WORLD1_CANON_CY,
  };
}
