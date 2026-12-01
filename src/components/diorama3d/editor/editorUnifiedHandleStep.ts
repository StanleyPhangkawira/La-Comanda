import * as THREE from 'three';
import type { TableSlot } from '../../../types/game';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type {
  RoomCustomizationExtra,
  RoomElevationZone,
  RoomStaircase,
  RoomWallPanel,
} from '../../../utils/roomCustomizationTypes';
import type { TableStretchTarget } from '../../../utils/editor/counterBarEditorOps';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';
import { getActiveFenceBrushBridge } from './useFenceBrushDrag';
import {
  formatDragBadgeText,
  formatUnitsMeters,
  intersectClientRayWithPlane,
} from './editorAxisDragMath';
import type { EditorCursor3DSpec } from './editorCursor3D';
import type { ResolvedHandleTarget } from './editorManipulatorHoverSolver';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { WallItemSpec } from '../world1DecorZoneSync';
import { stepWallAndDeckHandleDrag } from './editorWallAndDeckHandleSteps';

export interface UnifiedHandleSession {
  pointerId: number;
  handle: ResolvedHandleTarget;
  dragPlane: THREE.Plane;
  grabWorld: THREE.Vector3;
  axisDir: THREE.Vector3;
  didMutate: boolean;
  lastSnapSig: string;
  startPanel?: RoomWallPanel;
  lastWallDelta?: number;
  startDeck?: { left: number; right: number; top: number; bot: number; elevation: number };
  lastDeckElev?: number;
  startTable?: {
    slotIndex: number;
    ladder: readonly TableStretchTarget[];
    startStep: number;
    lastStep: number;
  };
  startProp?: {
    propId: string;
    x: number;
    y: number;
    elevY: number;
    startAngle: number;
    startRotation: number;
    startDist: number;
    startScale: number;
  };
  startStair?: RoomStaircase;
  startFencePoints?: Array<{ x: number; y: number }>;
  startWallItem?: {
    spec: WallItemSpec;
    wallCenter: THREE.Vector3;
    along: number;
    height: number;
    scaleX: number;
    scaleY: number;
  };
}

export interface UnifiedHandleCallbacks {
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null;
  snapGrid: boolean;
  onEditorUpdateDeckGeom?: (
    zoneId: string,
    patch: Partial<Pick<RoomElevationZone, 'x' | 'y' | 'w' | 'd' | 'elevation'>>,
    opts?: { coalesceUndo?: boolean; prevElevation?: number }
  ) => void;
  onEditorStretchTable?: (slotIndex: number, target: TableStretchTarget) => number | void;
  onEditorUpdatePropTransform?: (
    propId: string,
    patch: { rotation?: number; scale?: number; surfaceElevationY?: number },
    coalesceUndo?: boolean
  ) => void;
  onEditorUpdateStaircase?: (
    stairId: string,
    patch: Partial<RoomStaircase>,
    coalesceUndo?: boolean
  ) => void;
}

export interface UnifiedHandleStepOutput {
  cursor3D: EditorCursor3DSpec;
  badgeText: string;
}

const ROTATE_DETENT_RAD = Math.PI / 12; // 15°
const _hit = new THREE.Vector3();

function canonToWorldVec(cx: number, ey: number, cy: number): [number, number, number] {
  return [cx - WORLD1_CANON_CX, ey, cy - WORLD1_CANON_CY];
}

/**
 * Pure per-frame step evaluator for ANY active unified 3D handle drag.
 * Delegates wall/opening/window/deck steps to `editorWallAndDeckHandleSteps.ts` and executes
 * table stretch, prop scale/rotate, staircase resize, and fence endpoint extension cleanly.
 */
export function stepUnifiedHandleDrag(params: {
  session: UnifiedHandleSession;
  clientX: number;
  clientY: number;
  shiftKey: boolean;
  camera: THREE.Camera;
  rect: DOMRect;
  cb: UnifiedHandleCallbacks;
}): UnifiedHandleStepOutput | null {
  const { session: s, clientX, clientY, shiftKey, camera, rect, cb } = params;
  const hitPt = intersectClientRayWithPlane(clientX, clientY, rect, camera, s.dragPlane, _hit);
  if (!hitPt) return null;

  const { face, target, box, faceHighlight } = s.handle;
  const freeform = shiftKey || !cb.snapGrid;
  const snapStep = freeform ? 0 : 16;
  const snapVal = (v: number, step = 16) => (freeform ? Math.round(v) : Math.round(v / step) * step);
  const deltaAlong = hitPt.clone().sub(s.grabWorld).dot(s.axisDir);

  const wallOrDeck = stepWallAndDeckHandleDrag({
    session: s,
    hitPt,
    deltaAlong,
    freeform,
    snapStep,
    cb,
  });
  if (wallOrDeck) return wallOrDeck;

  // TABLE / COUNTER BAR STRETCH (both left & right edges!)
  if (face.handleKind === 'TABLE_STRETCH' && target.kind === 'TABLE' && s.startTable) {
    const deltaSteps = Math.round(deltaAlong / 44);
    const nextStep = Math.max(0, Math.min(s.startTable.ladder.length - 1, s.startTable.startStep + deltaSteps));
    if (nextStep !== s.startTable.lastStep) {
      s.startTable.lastStep = nextStep;
      const nextLead = cb.onEditorStretchTable?.(s.startTable.slotIndex, s.startTable.ladder[nextStep]);
      if (typeof nextLead === 'number') s.startTable.slotIndex = nextLead;
      editorSoundFX.playSnapTick('JOIN');
      s.didMutate = true;
    }
    const stepSpec = s.startTable.ladder[s.startTable.lastStep];
    const seatLabel =
      stepSpec.variant === 'COUNTER_BAR' ? `Bar · ${stepSpec.seats}p` : `${stepSpec.capacity}p`;
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: [hitPt.x, box.centerWorld.y, box.centerWorld.z],
        normal: [face.normal.x, 0, 0],
        isDragging: true,
        faceHighlight,
        axisGuide: {
          worldCenter: [box.centerWorld.x, box.centerWorld.y, box.centerWorld.z],
          dir: [1, 0, 0],
          halfLen: box.halfU + 110,
        },
      },
      badgeText: `Seats ${seatLabel}`,
    };
  }

  // PROP SCALE & ROTATE
  if ((face.handleKind === 'PROP_SCALE' || face.handleKind === 'PROP_ROTATE') && s.startProp) {
    const p = s.startProp;
    const dx = hitPt.x + WORLD1_CANON_CX - p.x;
    const dy = hitPt.z + WORLD1_CANON_CY - p.y;
    if (face.handleKind === 'PROP_ROTATE') {
      const curAngle = Math.atan2(-dy, dx);
      const rawRot = p.startRotation + (curAngle - p.startAngle);
      const nextRot = freeform
        ? +rawRot.toFixed(3)
        : +(Math.round(rawRot / ROTATE_DETENT_RAD) * ROTATE_DETENT_RAD).toFixed(3);
      const deg = Math.round((((nextRot * 180) / Math.PI) % 360 + 360) % 360);
      const sig = `rot:${deg}`;
      if (!freeform && sig !== s.lastSnapSig) {
        s.lastSnapSig = sig;
        editorSoundFX.playSnapTick('GRID');
      }
      cb.onEditorUpdatePropTransform?.(p.propId, { rotation: nextRot }, s.didMutate);
      s.didMutate = true;
      return {
        cursor3D: {
          mode: 'rotate',
          worldPos: [hitPt.x, p.elevY + 12, hitPt.z],
          normal: [0, 1, 0],
          isDragging: true,
          axisGuide: null,
        },
        badgeText: `${deg}°${!freeform ? ' · Snap' : ''}`,
      };
    }

    const curDist = Math.max(12, Math.hypot(dx, dy));
    const rawScale = p.startScale * (curDist / Math.max(18, p.startDist));
    const snapped = freeform ? Math.round(rawScale * 100) / 100 : Math.round(rawScale * 20) / 20;
    const nextScale = Math.max(0.7, Math.min(1.45, snapped));
    cb.onEditorUpdatePropTransform?.(p.propId, { scale: nextScale }, s.didMutate);
    s.didMutate = true;
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: [hitPt.x, p.elevY + 20, hitPt.z],
        normal: [face.normal.x, 0, face.normal.z],
        isDragging: true,
        axisGuide: {
          worldCenter: canonToWorldVec(p.x, p.elevY + 20, p.y),
          dir: [face.normal.x, 0, face.normal.z],
          halfLen: curDist + 60,
        },
      },
      badgeText: `${Math.round(nextScale * 100)}%`,
    };
  }

  // STAIRCASE RESIZE
  if (face.handleKind === 'STAIR_EDGE' && target.kind === 'STAIR' && s.startStair) {
    const st = s.startStair;
    const patch: Partial<RoomStaircase> = {};
    let label = 'Width';
    let displayUnits = st.width;
    const stepD = snapVal(deltaAlong, face.handleId === 'top' || face.handleId === 'bottom' ? 16 : 8);

    if (face.handleId === 'widthL' || face.handleId === 'widthR') {
      const nextW = Math.max(48, Math.min(260, st.width + stepD));
      patch.width = nextW;
      displayUnits = nextW;
      label = 'W';
    } else if (face.handleId === 'runF' || face.handleId === 'runB') {
      const nextR = Math.max(64, Math.min(340, st.run + stepD));
      patch.run = nextR;
      displayUnits = nextR;
      label = 'Run';
    } else if (face.handleId === 'top') {
      const nextTop = Math.max(st.bottomY + 48, Math.min(448, st.topY + stepD));
      patch.topY = nextTop;
      displayUnits = nextTop;
      label = 'Top';
    } else if (face.handleId === 'bottom') {
      const nextBot = Math.max(0, Math.min(st.topY - 48, st.bottomY - stepD));
      patch.bottomY = nextBot;
      displayUnits = nextBot;
      label = 'Base';
    }

    cb.onEditorUpdateStaircase?.(st.id, patch, s.didMutate);
    s.didMutate = true;
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: [hitPt.x, hitPt.y, hitPt.z],
        normal: [face.normal.x, face.normal.y, face.normal.z],
        isDragging: true,
        faceHighlight,
        axisGuide: {
          worldCenter: [box.centerWorld.x, box.centerWorld.y, box.centerWorld.z],
          dir: [face.normal.x, face.normal.y, face.normal.z],
          halfLen: 150,
        },
      },
      badgeText: formatDragBadgeText(
        label,
        face.handleId === 'top' || face.handleId === 'bottom'
          ? `+${Math.round(displayUnits)}`
          : formatUnitsMeters(displayUnits),
        !freeform
      ),
    };
  }

  // FENCE ENDPOINT EXTEND / SHORTEN
  if (face.handleKind === 'FENCE_END' && target.kind === 'FENCE' && s.startFencePoints) {
    const bridge = getActiveFenceBrushBridge();
    if (!bridge) return null;
    const endIdx = face.handleId === 'start' ? 0 : s.startFencePoints.length - 1;
    const neighborIdx = endIdx === 0 ? 1 : s.startFencePoints.length - 2;
    const nx = snapVal(hitPt.x + WORLD1_CANON_CX, 16);
    const ny = snapVal(hitPt.z + WORLD1_CANON_CY, 16);
    const nextPts = s.startFencePoints.map((pt, i) => (i === endIdx ? { x: nx, y: ny } : pt));
    bridge.updateFenceRunPoints(target.fenceId, nextPts, s.didMutate);
    s.didMutate = true;
    const nbr = s.startFencePoints[neighborIdx];
    const dir = new THREE.Vector3(nx - nbr.x, 0, ny - nbr.y);
    const len = dir.length();
    if (len > 1) dir.divideScalar(len);
    else dir.copy(face.normal);
    return {
      cursor3D: {
        mode: 'arrow',
        worldPos: [nx - WORLD1_CANON_CX, hitPt.y, ny - WORLD1_CANON_CY],
        normal: [dir.x, 0, dir.z],
        isDragging: true,
        axisGuide: {
          worldCenter: [(nx + nbr.x) * 0.5 - WORLD1_CANON_CX, hitPt.y, (ny + nbr.y) * 0.5 - WORLD1_CANON_CY],
          dir: [dir.x, 0, dir.z],
          halfLen: len * 0.5 + 80,
        },
      },
      badgeText: formatDragBadgeText('Len', formatUnitsMeters(len), !freeform),
    };
  }

  return null;
}
