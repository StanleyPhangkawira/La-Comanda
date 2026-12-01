import * as THREE from 'three';
import {
  createDefaultCustomRoomLayout,
  type CustomRoomLayout,
  type RoomEditorTarget,
} from '../../../utils/customRoomLayout';
import { getFloorElevationAt, type FloorTopologyContext } from '../../../engine/floorTopology';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import {
  resolveWallPanelEndpoints,
  seedDefaultWallPanels,
} from '../../../utils/editor/wallFixtureAttachment';
import { resolveWallOpeningsForPanel } from '../../../utils/editor/wallOpeningSolver';
import { DioramaRoomSize, getRoomBounds } from '../../diorama2d/dioramaPerspective';
import {
  getDioramaThemeById,
  getDioramaThemeForWorld,
  type Diorama2DThemeId,
} from '../../diorama2d/diorama2dThemes';
import { getWorldWallItemSpecs } from '../world1DecorZoneSync';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import type {
  EditorHandleActionKind,
  EditorManipulatorBox,
  EditorManipulatorFace,
} from './editorObjectBoxResolver';

const X_POS = new THREE.Vector3(1, 0, 0);
const Y_POS = new THREE.Vector3(0, 1, 0);
const Z_POS = new THREE.Vector3(0, 0, 1);

export function canonVec3(canonX: number, elevY: number, canonY: number): THREE.Vector3 {
  return new THREE.Vector3(canonX - WORLD1_CANON_CX, elevY, canonY - WORLD1_CANON_CY);
}

export function makeSixManipulatorFaces(
  axisU: THREE.Vector3,
  axisV: THREE.Vector3,
  axisW: THREE.Vector3,
  halfU: number,
  halfV: number,
  halfW: number,
  specs: Partial<
    Record<
      'pu' | 'nu' | 'pv' | 'nv' | 'pw' | 'nw',
      {
        handleKind: EditorHandleActionKind;
        handleId: string;
        label: string;
        cursorMode?: 'arrow' | 'rotate';
      }
    >
  >
): EditorManipulatorFace[] {
  const mk = (
    id: 'pu' | 'nu' | 'pv' | 'nv' | 'pw' | 'nw',
    normal: THREE.Vector3,
    uAxis: THREE.Vector3,
    vAxis: THREE.Vector3,
    uHalf: number,
    vHalf: number,
    faceDist: number
  ): EditorManipulatorFace => {
    const cfg = specs[id];
    return {
      id,
      handleKind: cfg?.handleKind ?? 'DECK_EDGE',
      handleId: cfg?.handleId ?? id,
      label: cfg?.label ?? '',
      normal: normal.clone().normalize(),
      uAxis: uAxis.clone().normalize(),
      vAxis: vAxis.clone().normalize(),
      uHalf,
      vHalf,
      faceDist,
      resizable: Boolean(cfg),
      cursorMode: cfg?.cursorMode ?? 'arrow',
    };
  };

  return [
    mk('pu', axisU, axisW, axisV, halfW, halfV, halfU),
    mk('nu', axisU.clone().negate(), axisW, axisV, halfW, halfV, halfU),
    mk('pv', axisV, axisU, axisW, halfU, halfW, halfV),
    mk('nv', axisV.clone().negate(), axisU, axisW, halfU, halfW, halfV),
    mk('pw', axisW, axisU, axisV, halfU, halfV, halfW),
    mk('nw', axisW.clone().negate(), axisU, axisV, halfU, halfV, halfW),
  ];
}

export function buildManipulatorBox(
  target: RoomEditorTarget,
  centerWorld: THREE.Vector3,
  axisU: THREE.Vector3,
  axisV: THREE.Vector3,
  axisW: THREE.Vector3,
  halfU: number,
  halfV: number,
  halfW: number,
  faces: EditorManipulatorFace[],
  supportsShiftVerticalMove = false
): EditorManipulatorBox {
  return {
    target,
    centerWorld,
    axisU: axisU.clone().normalize(),
    axisV: axisV.clone().normalize(),
    axisW: axisW.clone().normalize(),
    halfU: Math.max(8, halfU),
    halfV: Math.max(6, halfV),
    halfW: Math.max(8, halfW),
    faces,
    hasResizableHandles: faces.some((f) => f.resizable),
    supportsShiftVerticalMove,
  };
}

/**
 * Resolves architectural wall/opening/fixture and floor-zone targets into 3D OBBs.
 */
export function resolveWallAndZoneManipulatorBox(params: {
  target: RoomEditorTarget;
  extra: RoomCustomizationExtra | null;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  topology: FloorTopologyContext;
  worldNumber: number;
  bonusThemeId: Diorama2DThemeId | null;
  isDecorUpgraded: boolean;
  isExperimental: boolean;
}): EditorManipulatorBox | null {
  const {
    target,
    extra,
    roomSize,
    customLayout,
    topology,
    worldNumber,
    bonusThemeId,
    isDecorUpgraded,
    isExperimental,
  } = params;
  const b = getRoomBounds(roomSize, customLayout);

  if (target.kind === 'WALL_PANEL') {
    const panels =
      extra?.wallPanels !== undefined
        ? extra.wallPanels
        : seedDefaultWallPanels({
            leftX: b.canonLeftX,
            rightX: b.canonRightX,
            topY: b.canonTopY,
            botY: b.canonBotY,
          });
    const panel = panels.find((w) => w.id === target.wallId);
    if (!panel) return null;
    const { tx, ty } = resolveWallPanelEndpoints(panel);
    const axisU = new THREE.Vector3(tx, 0, ty).normalize();
    const axisW = new THREE.Vector3(-ty, 0, tx).normalize();
    const halfU = Math.max(24, panel.length * 0.5);
    const halfV = Math.max(24, panel.height * 0.5);
    const halfW = Math.max(12, panel.thickness * 0.5);
    const faces = makeSixManipulatorFaces(axisU, Y_POS, axisW, halfU, halfV, halfW, {
      nu: { handleKind: 'WALL_EDGE', handleId: 'left', label: 'Length' },
      pu: { handleKind: 'WALL_EDGE', handleId: 'right', label: 'Length' },
      pv: { handleKind: 'WALL_EDGE', handleId: 'top', label: 'Height' },
      nv: { handleKind: 'WALL_EDGE', handleId: 'bottom', label: 'Lift' },
    });
    return buildManipulatorBox(
      target,
      canonVec3(panel.x, panel.bottomY + halfV, panel.y),
      axisU,
      Y_POS,
      axisW,
      halfU,
      halfV,
      halfW,
      faces,
      true
    );
  }

  if (target.kind === 'WALL_OPENING') {
    const panel = extra?.wallPanels?.find((w) => w.id === target.wallId);
    if (!panel) return null;
    const opening = resolveWallOpeningsForPanel(panel).find((o) => o.id === target.openingId);
    if (!opening) return null;
    const { tx, ty } = resolveWallPanelEndpoints(panel);
    const axisU = new THREE.Vector3(tx, 0, ty).normalize();
    const axisW = new THREE.Vector3(-ty, 0, tx).normalize();
    const halfU = Math.max(20, opening.width * 0.5);
    const halfV = Math.max(20, opening.height * 0.5);
    const halfW = Math.max(14, panel.thickness * 0.65);
    const cx = panel.x + tx * opening.offsetAlong;
    const cy = panel.y + ty * opening.offsetAlong;
    const midY = panel.bottomY + opening.sillY + halfV;
    const isFloorAnchored = opening.kind === 'ARCHWAY' || opening.kind === 'DOOR';
    const faces = makeSixManipulatorFaces(axisU, Y_POS, axisW, halfU, halfV, halfW, {
      nu: { handleKind: 'OPENING_EDGE', handleId: 'left', label: 'Width' },
      pu: { handleKind: 'OPENING_EDGE', handleId: 'right', label: 'Width' },
      pv: { handleKind: 'OPENING_EDGE', handleId: 'top', label: 'Height' },
      ...(!isFloorAnchored
        ? { nv: { handleKind: 'OPENING_EDGE' as const, handleId: 'bottom', label: 'Sill' } }
        : {}),
    });
    return buildManipulatorBox(
      target,
      canonVec3(cx, midY, cy),
      axisU,
      Y_POS,
      axisW,
      halfU,
      halfV,
      halfW,
      faces
    );
  }

  if (target.kind === 'WALL_ITEM') {
    const theme = bonusThemeId
      ? getDioramaThemeById(bonusThemeId)
      : getDioramaThemeForWorld(worldNumber);
    const spec = getWorldWallItemSpecs(
      theme,
      roomSize,
      extra?.roomShape ?? null,
      isDecorUpgraded,
      isExperimental,
      customLayout
    ).find((s) => s.id === target.itemId);
    if (!spec) return null;
    const ov = customLayout?.wallItems?.[spec.id];
    const along = ov?.along ?? spec.defaultAlong;
    const height = ov?.height ?? spec.defaultHeight;
    const halfU = Math.max(18, spec.halfW * (ov?.scaleX ?? 1));
    const halfV = Math.max(18, spec.halfH * (ov?.scaleY ?? 1));
    const isBack = spec.wall === 'back';
    const axisU = isBack ? X_POS.clone() : Z_POS.clone();
    const axisW = isBack
      ? Z_POS.clone()
      : spec.wall === 'left'
      ? X_POS.clone()
      : X_POS.clone().negate();
    const cx = isBack ? along : spec.wall === 'left' ? b.canonLeftX : b.canonRightX;
    const cy = isBack ? b.canonTopY : along;
    const isWindow = spec.id.startsWith('window_3d_');
    const faces = makeSixManipulatorFaces(
      axisU,
      Y_POS,
      axisW,
      halfU,
      halfV,
      14,
      isWindow
        ? {
            nu: { handleKind: 'WALL_ITEM_EDGE', handleId: 'left', label: 'Width' },
            pu: { handleKind: 'WALL_ITEM_EDGE', handleId: 'right', label: 'Width' },
            pv: { handleKind: 'WALL_ITEM_EDGE', handleId: 'top', label: 'Height' },
            nv: { handleKind: 'WALL_ITEM_EDGE', handleId: 'bottom', label: 'Height' },
          }
        : {}
    );
    return buildManipulatorBox(target, canonVec3(cx, height, cy), axisU, Y_POS, axisW, halfU, halfV, 14, faces);
  }

  const def = createDefaultCustomRoomLayout(roomSize);
  if (target.kind === 'STATION') {
    const pt = customLayout?.stations?.[target.stationId];
    const cx = pt?.x ?? (b.canonLeftX + b.canonRightX) * 0.5;
    const cy = pt?.y ?? (b.canonTopY + b.canonBotY) * 0.5;
    const elevY = getFloorElevationAt(cx, cy, topology, false);
    const halfU = target.stationId === 'door' ? 56 : 48;
    const halfW = target.stationId === 'door' ? 28 : 42;
    const halfV = target.stationId === 'door' ? 80 : 40;
    return buildManipulatorBox(
      target,
      canonVec3(cx, elevY + halfV, cy),
      X_POS,
      Y_POS,
      Z_POS,
      halfU,
      halfV,
      halfW,
      makeSixManipulatorFaces(X_POS, Y_POS, Z_POS, halfU, halfV, halfW, {})
    );
  }

  if (target.kind === 'WAITING_LINE') {
    const w = customLayout?.waitingZone;
    const cx = w?.x ?? b.canonLeftX + 112;
    const cy = (w?.topY ?? b.canonTopY + 110) + 170;
    const elevY = getFloorElevationAt(cx, cy, topology, false);
    return buildManipulatorBox(
      target,
      canonVec3(cx, elevY + 8, cy),
      X_POS,
      Y_POS,
      Z_POS,
      78,
      8,
      220,
      makeSixManipulatorFaces(X_POS, Y_POS, Z_POS, 78, 8, 220, {})
    );
  }

  if (target.kind === 'KITCHEN') {
    const k = customLayout?.kitchenZone;
    const cx = k?.x ?? (b.kitchenLeftX + b.kitchenRightX) * 0.5;
    const cy = k?.y ?? (b.canonTopY + b.canonBotY) * 0.5;
    const halfU = Math.max(70, (b.kitchenRightX - b.kitchenLeftX) * 0.5);
    const halfW = Math.max(120, ((b.kitchenBotY ?? b.canonBotY) - (b.kitchenTopY ?? b.canonTopY)) * 0.5);
    const elevY = getFloorElevationAt(cx, cy, topology, false);
    return buildManipulatorBox(
      target,
      canonVec3(cx, elevY + 14, cy),
      X_POS,
      Y_POS,
      Z_POS,
      halfU,
      14,
      halfW,
      makeSixManipulatorFaces(X_POS, Y_POS, Z_POS, halfU, 14, halfW, {})
    );
  }

  if (target.kind === 'DECOR_ZONE') {
    const dz = customLayout?.decorZones?.[target.decorId];
    const isRug = target.decorId === 'middleCarpet';
    const cx =
      dz?.x ??
      (isRug ? (roomSize === 'EXPANDED' ? 660 : 670) : def.kitchenZone.x + (customLayout?.offsetX ?? 0));
    const cy =
      dz?.y ??
      (isRug ? (roomSize === 'EXPANDED' ? 425 : 405) : def.kitchenZone.y + (customLayout?.offsetY ?? 0));
    const elevY = getFloorElevationAt(cx, cy, topology, false);
    const halfU = isRug ? 260 : Math.max(70, (b.kitchenRightX - b.kitchenLeftX) * 0.5);
    const halfW = isRug ? 190 : Math.max(120, ((b.kitchenBotY ?? b.canonBotY) - (b.kitchenTopY ?? b.canonTopY)) * 0.5);
    return buildManipulatorBox(
      target,
      canonVec3(cx, elevY + 6, cy),
      X_POS,
      Y_POS,
      Z_POS,
      halfU,
      6,
      halfW,
      makeSixManipulatorFaces(X_POS, Y_POS, Z_POS, halfU, 6, halfW, {})
    );
  }

  return null;
}
