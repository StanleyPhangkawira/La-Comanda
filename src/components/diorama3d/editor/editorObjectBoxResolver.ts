import * as THREE from 'three';
import type { TableSlot } from '../../../types/game';
import {
  getBarGroupBounds,
  getBarGroupId,
  isCounterBarSlot,
} from '../../../engine/counterBarLogic';
import { getTableObstacleRect } from '../../../engine/floorPathfinding';
import {
  buildFloorTopologyContext,
  resolveTableSurfaceElevationY,
} from '../../../engine/floorTopology';
import type { CustomRoomLayout, RoomEditorTarget } from '../../../utils/customRoomLayout';
import {
  PLACEABLE_PROP_CATALOG,
  type RoomCustomizationExtra,
} from '../../../utils/roomCustomizationTypes';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import {
  buildManipulatorBox,
  canonVec3,
  makeSixManipulatorFaces,
  resolveWallAndZoneManipulatorBox,
} from './editorWallAndZoneBoxes';

export type EditorHandleActionKind =
  | 'WALL_EDGE'
  | 'OPENING_EDGE'
  | 'WALL_ITEM_EDGE'
  | 'DECK_EDGE'
  | 'DECK_HEIGHT'
  | 'TABLE_STRETCH'
  | 'PROP_SCALE'
  | 'PROP_ROTATE'
  | 'STAIR_EDGE'
  | 'FENCE_END';

export interface EditorManipulatorFace {
  id: string;
  handleKind: EditorHandleActionKind;
  handleId: string;
  label: string;
  normal: THREE.Vector3;
  uAxis: THREE.Vector3;
  vAxis: THREE.Vector3;
  uHalf: number;
  vHalf: number;
  faceDist: number;
  resizable: boolean;
  cursorMode: 'arrow' | 'rotate';
  /** Optional custom world center for non-box endpoints (e.g. Fence start/end posts) */
  customWorldCenter?: THREE.Vector3;
}

export interface EditorManipulatorBox {
  target: RoomEditorTarget;
  centerWorld: THREE.Vector3;
  axisU: THREE.Vector3;
  axisV: THREE.Vector3;
  axisW: THREE.Vector3;
  halfU: number;
  halfV: number;
  halfW: number;
  faces: EditorManipulatorFace[];
  hasResizableHandles: boolean;
  supportsShiftVerticalMove: boolean;
}

export interface ResolveManipulatorBoxParams {
  target: RoomEditorTarget;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  worldNumber?: number;
  bonusThemeId?: Diorama2DThemeId | null;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
}

const X_POS = new THREE.Vector3(1, 0, 0);
const Y_POS = new THREE.Vector3(0, 1, 0);
const Z_POS = new THREE.Vector3(0, 0, 1);

/**
 * Resolves ANY Room Editor target into its exact 3D Oriented Bounding Box and resizable/rotatable
 * face descriptors so the unified hover & silhouette-halo manipulator works identically on every object.
 */
export function resolveEditorTargetManipulatorBox(
  params: ResolveManipulatorBoxParams
): EditorManipulatorBox | null {
  const {
    target,
    slots,
    extra,
    roomSize,
    customLayout,
    worldNumber = 1,
    bonusThemeId = null,
    isDecorUpgraded = false,
    isExperimental = false,
  } = params;

  const topology = buildFloorTopologyContext(roomSize, extra, null, null, customLayout);

  // Wall panels, carved openings, scenic wall fixtures, stations, and floor zones
  const archOrZone = resolveWallAndZoneManipulatorBox({
    target,
    extra,
    roomSize,
    customLayout,
    topology,
    worldNumber,
    bonusThemeId,
    isDecorUpgraded,
    isExperimental,
  });
  if (archOrZone) return archOrZone;

  // RAISED DECK / LOFT / SUNKEN BAY
  if (target.kind === 'ELEVATION') {
    const zone = extra?.elevationZones.find((z) => z.id === target.zoneId);
    if (!zone) return null;
    const halfU = Math.max(36, zone.w * 0.5);
    const halfW = Math.max(36, zone.d * 0.5);
    const elev = zone.elevation;
    const topY = elev >= 0 ? Math.max(14, elev) : 4;
    const botY = elev >= 0 ? 0 : elev;
    const halfV = Math.max(8, (topY - botY) * 0.5);
    const centerY = (topY + botY) * 0.5;
    const isCustom = Boolean(zone.cells?.length || (zone.contour && zone.contour.length > 4));
    const faces = makeSixManipulatorFaces(X_POS, Y_POS, Z_POS, halfU, halfV, halfW, {
      ...(!isCustom
        ? {
            nu: { handleKind: 'DECK_EDGE' as const, handleId: 'left', label: 'Width' },
            pu: { handleKind: 'DECK_EDGE' as const, handleId: 'right', label: 'Width' },
            nw: { handleKind: 'DECK_EDGE' as const, handleId: 'back', label: 'Depth' },
            pw: { handleKind: 'DECK_EDGE' as const, handleId: 'front', label: 'Depth' },
          }
        : {}),
      pv: { handleKind: 'DECK_HEIGHT', handleId: 'top', label: 'Elevation' },
    });
    return buildManipulatorBox(
      target,
      canonVec3(zone.x, centerY, zone.y),
      X_POS,
      Y_POS,
      Z_POS,
      halfU,
      halfV,
      halfW,
      faces,
      true
    );
  }

  // DINING TABLE / COUNTER BAR
  if (target.kind === 'TABLE') {
    const slot = slots[target.slotIndex];
    if (!slot) return null;
    const isBar = isCounterBarSlot(slot);
    const barGid = isBar ? getBarGroupId(slot) : null;
    const barBounds = barGid ? getBarGroupBounds(slots as TableSlot[], barGid) : null;
    const rect = barBounds
      ? { left: barBounds.left, right: barBounds.right, top: barBounds.top, bottom: barBounds.bottom }
      : getTableObstacleRect(slot);
    const cx = barBounds ? barBounds.centerX : slot.x;
    const cy = barBounds ? barBounds.centerY : slot.y;
    const elevY = resolveTableSurfaceElevationY(slot, topology);
    const halfU = Math.max(36, (rect.right - rect.left) * 0.5);
    const halfW = Math.max(32, (rect.bottom - rect.top) * 0.5);
    const halfV = 30;
    const faces = makeSixManipulatorFaces(X_POS, Y_POS, Z_POS, halfU, halfV, halfW, {
      nu: { handleKind: 'TABLE_STRETCH', handleId: 'left', label: 'Seats' },
      pu: { handleKind: 'TABLE_STRETCH', handleId: 'right', label: 'Seats' },
    });
    return buildManipulatorBox(target, canonVec3(cx, elevY + halfV, cy), X_POS, Y_POS, Z_POS, halfU, halfV, halfW, faces);
  }

  // CUSTOM PROP (Left/Right Scale Arrows + Front/Back 3D Rotate Arc)
  if (target.kind === 'PROP') {
    const prop = extra?.customProps.find((p) => p.id === target.propId);
    if (!prop) return null;
    const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === prop.kind);
    const halfU = Math.max(24, (meta?.halfW ?? 34) * prop.scale);
    const halfW = Math.max(24, (meta?.halfH ?? 28) * prop.scale);
    const halfV = prop.kind === 'RUG' ? 7 : Math.max(22, 34 * prop.scale);
    const elevY = Math.max(0, prop.surfaceElevationY ?? 0);
    const cos = Math.cos(-prop.rotation);
    const sin = Math.sin(-prop.rotation);
    const axisU = new THREE.Vector3(cos, 0, sin).normalize();
    const axisW = new THREE.Vector3(-sin, 0, cos).normalize();
    const faces = makeSixManipulatorFaces(axisU, Y_POS, axisW, halfU, halfV, halfW, {
      nu: { handleKind: 'PROP_SCALE', handleId: 'scale_l', label: 'Scale' },
      pu: { handleKind: 'PROP_SCALE', handleId: 'scale_r', label: 'Scale' },
      pw: { handleKind: 'PROP_ROTATE', handleId: 'rotate_f', label: 'Rotate', cursorMode: 'rotate' },
      nw: { handleKind: 'PROP_ROTATE', handleId: 'rotate_b', label: 'Rotate', cursorMode: 'rotate' },
    });
    return buildManipulatorBox(target, canonVec3(prop.x, elevY + halfV, prop.y), axisU, Y_POS, axisW, halfU, halfV, halfW, faces);
  }

  // STAIRCASE
  if (target.kind === 'STAIR') {
    const st = extra?.staircases?.find((s) => s.id === target.stairId);
    if (!st) return null;
    const cos = Math.cos(st.rotationY);
    const sin = Math.sin(st.rotationY);
    const axisU = new THREE.Vector3(cos, 0, sin).normalize();
    const axisW = new THREE.Vector3(-sin, 0, cos).normalize();
    const halfU = Math.max(24, st.width * 0.5);
    const halfW = Math.max(32, st.run * 0.5);
    const halfV = Math.max(24, (st.topY - st.bottomY) * 0.5);
    const midY = (st.bottomY + st.topY) * 0.5;
    const faces = makeSixManipulatorFaces(axisU, Y_POS, axisW, halfU, halfV, halfW, {
      nu: { handleKind: 'STAIR_EDGE', handleId: 'widthL', label: 'Width' },
      pu: { handleKind: 'STAIR_EDGE', handleId: 'widthR', label: 'Width' },
      pw: { handleKind: 'STAIR_EDGE', handleId: 'runF', label: 'Run' },
      nw: { handleKind: 'STAIR_EDGE', handleId: 'runB', label: 'Run' },
      pv: { handleKind: 'STAIR_EDGE', handleId: 'top', label: 'Top Y' },
      nv: { handleKind: 'STAIR_EDGE', handleId: 'bottom', label: 'Base Y' },
    });
    return buildManipulatorBox(target, canonVec3(st.x, midY, st.y), axisU, Y_POS, axisW, halfU, halfV, halfW, faces);
  }

  // FENCE RUN
  if (target.kind === 'FENCE') {
    const fc = extra?.fences?.find((f) => f.id === target.fenceId);
    if (!fc || fc.points.length < 2) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const pt of fc.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const elevY = fc.elevationY ?? 0;
    const first = fc.points[0];
    const second = fc.points[1];
    const last = fc.points[fc.points.length - 1];
    const prevLast = fc.points[fc.points.length - 2];
    const startDir = new THREE.Vector3(first.x - second.x, 0, first.y - second.y);
    if (startDir.lengthSq() < 1e-4) startDir.set(-1, 0, 0);
    else startDir.normalize();
    const endDir = new THREE.Vector3(last.x - prevLast.x, 0, last.y - prevLast.y);
    if (endDir.lengthSq() < 1e-4) endDir.set(1, 0, 0);
    else endDir.normalize();

    const startSide = new THREE.Vector3(-startDir.z, 0, startDir.x).normalize();
    const endSide = new THREE.Vector3(-endDir.z, 0, endDir.x).normalize();
    const faces: EditorManipulatorFace[] = [
      {
        id: 'start',
        handleKind: 'FENCE_END',
        handleId: 'start',
        label: 'Extend',
        normal: startDir,
        uAxis: startSide,
        vAxis: Y_POS.clone(),
        uHalf: 14,
        vHalf: 24,
        faceDist: 0,
        resizable: true,
        cursorMode: 'arrow',
        customWorldCenter: canonVec3(first.x, elevY + 24, first.y),
      },
      {
        id: 'end',
        handleKind: 'FENCE_END',
        handleId: 'end',
        label: 'Extend',
        normal: endDir,
        uAxis: endSide,
        vAxis: Y_POS.clone(),
        uHalf: 14,
        vHalf: 24,
        faceDist: 0,
        resizable: true,
        cursorMode: 'arrow',
        customWorldCenter: canonVec3(last.x, elevY + 24, last.y),
      },
    ];
    return buildManipulatorBox(
      target,
      canonVec3((minX + maxX) * 0.5, elevY + 24, (minY + maxY) * 0.5),
      X_POS,
      Y_POS,
      Z_POS,
      Math.max(24, (maxX - minX) * 0.5),
      24,
      Math.max(24, (maxY - minY) * 0.5),
      faces
    );
  }

  return null;
}
