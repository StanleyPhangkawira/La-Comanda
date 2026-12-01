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
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import {
  isDuckedCutawayWall,
  isObjectChainVisible,
  raycastEditorSurfaceFromClient,
  raycastHorizontalPlaneFromClient,
  raycastRoomWallFromNdc,
  ThreeEditorWallHit,
} from './surfaceRaycastSnap';

export type { ThreeEditorWallHit };
export {
  raycastEditorSurfaceFromClient,
  raycastHorizontalPlaneFromClient,
  raycastRoomWallFromNdc,
};

export interface ThreeEditorPickResult {
  target: RoomEditorTarget;
  label: string;
  originX: number;
  originY: number;
  distance: number;
  hitPointWorld?: [number, number, number];
  hitNormalWorld?: [number, number, number];
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _normalMat = new THREE.Matrix3();
const _worldNormal = new THREE.Vector3();

function computeHitWorldNormal(
  hit: THREE.Intersection,
  rayDirection: THREE.Vector3
): [number, number, number] {
  if (hit.face?.normal) {
    _normalMat.getNormalMatrix(hit.object.matrixWorld);
    _worldNormal.copy(hit.face.normal).applyMatrix3(_normalMat).normalize();
    if (_worldNormal.dot(rayDirection) > 0) {
      _worldNormal.negate();
    }
    if (_worldNormal.lengthSq() > 0.25) {
      return [_worldNormal.x, _worldNormal.y, _worldNormal.z];
    }
  }
  return [0, 1, 0];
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

    if (name.startsWith('fence_3d_')) {
      const fenceId = name.slice('fence_3d_'.length);
      const fc = extra?.fences?.find((f) => f.id === fenceId);
      if (fc && fc.points.length > 0) {
        const cx = fc.points.reduce((s, p) => s + p.x, 0) / fc.points.length;
        const cy = fc.points.reduce((s, p) => s + p.y, 0) / fc.points.length;
        return {
          target: { kind: 'FENCE', fenceId },
          label: 'Fence',
          originX: cx,
          originY: cy,
        };
      }
    }

    if (name.startsWith('stair_3d_')) {
      const stairId = name.slice('stair_3d_'.length);
      const st = extra?.staircases?.find((s) => s.id === stairId);
      if (st) {
        return {
          target: { kind: 'STAIR', stairId },
          label: 'Staircase',
          originX: st.x,
          originY: st.y,
        };
      }
    }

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
      const liveAlong =
        wallSide === 'back'
          ? Math.round(cur.position.x + WORLD1_CANON_CX)
          : Math.round(cur.position.z + WORLD1_CANON_CY);
      const liveHeight = Math.round(cur.position.y);
      return {
        target: { kind: 'WALL_ITEM', wall: wallSide, itemId: name },
        label: name.startsWith('window_')
          ? 'Scenic Window'
          : name.includes('sconce')
          ? 'Wall Sconce'
          : 'Wall Decor',
        originX: wi?.along ?? liveAlong,
        originY: wi?.height ?? (liveHeight > 20 ? liveHeight : 260),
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

    // Check carved Wall Windows & Archways BEFORE the parent Wall Panel so clicking an opening selects IT!
    const wallOpeningId =
      typeof cur.userData?.wallOpeningId === 'string' ? cur.userData.wallOpeningId : '';
    if (wallOpeningId) {
      const parentWallId =
        typeof cur.userData?.wallPanelId === 'string' ? cur.userData.wallPanelId : '';
      const opKind = cur.userData?.wallOpeningKind;
      const panel = extra?.wallPanels?.find((w) => w.id === parentWallId);
      const op = panel?.openings?.find((o) => o.id === wallOpeningId);
      if (parentWallId && (!op || !op.autoGenerated)) {
        return {
          target: { kind: 'WALL_OPENING', wallId: parentWallId, openingId: wallOpeningId },
          label: opKind === 'ARCHWAY' ? 'Archway' : 'Wall Window',
          originX: panel?.x ?? 720,
          originY: panel?.y ?? 436,
        };
      }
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
  allowWallPanels?: boolean;
}): ThreeEditorPickResult | null {
  const {
    ndcX,
    ndcY,
    camera,
    handles,
    slots,
    extra,
    roomSize,
    customLayout,
    allowWallPanels = true,
  } = params;
  _ndc.set(ndcX, ndcY);
  _raycaster.setFromCamera(_ndc, camera);

  // Ordered groups: foreground props/tables/stations/wall fixtures first, then walls & floor zones
  const roots: THREE.Object3D[] = [];
  if (handles.fencesMgr?.group) roots.push(handles.fencesMgr.group);
  if (handles.stairsMgr?.group) roots.push(handles.stairsMgr.group);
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
    if (resolved.target.kind === 'WALL_PANEL' && !allowWallPanels) {
      continue;
    }
    const hitPointWorld: [number, number, number] = [hit.point.x, hit.point.y, hit.point.z];
    const hitNormalWorld = computeHitWorldNormal(hit, _raycaster.ray.direction);
    if (resolved.target.kind === 'WALL_PANEL' && isDuckedCutawayWall(hit.object)) {
      if (!fallbackDuckedWall) {
        fallbackDuckedWall = {
          ...resolved,
          distance: hit.distance,
          hitPointWorld,
          hitNormalWorld,
        };
      }
      continue;
    }
    return {
      ...resolved,
      distance: hit.distance,
      hitPointWorld,
      hitNormalWorld,
    };
  }
  return fallbackDuckedWall;
}
