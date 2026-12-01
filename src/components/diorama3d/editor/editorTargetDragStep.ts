import React from 'react';
import * as THREE from 'three';
import type { TableSlot } from '../../../types/game';
import type {
  CustomRoomLayout,
  RoomEditorTarget,
} from '../../../utils/customRoomLayout';
import type {
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../utils/roomCustomizationTypes';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import {
  resolveEditorTargetFootprint,
  resolveNonOverlappingPosition,
} from '../../../utils/editor/editorOverlapGuard';
import { snapDeckElevationTier } from '../../../utils/editor/editorSmartSnap';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';
import { getActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';
import {
  buildMoveDragPlane,
  formatDragBadgeText,
  formatUnitsMeters,
  intersectClientRayWithPlane,
} from './editorAxisDragMath';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';
import type {
  DioramaRoomSize,
  FloorProjectorDelegate,
} from '../../diorama2d/dioramaPerspective';
import {
  BuildBrushKind,
  EditorDragGuides,
  RoomEditorToolMode,
  makeEditorTargetKey,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import { evaluateEditorDragGuides } from './editorDragSnapMath';
import type {
  ActivePointerSession,
  EditorDragSession,
  UseWorld1EditorDragOptions,
} from './editorDragSessionTypes';
import { stepWallItemDragProjection } from './wallItemDragProjection';

/** True when the Props tool is currently using a drag-to-place/paint architectural sub-brush. */
export function isPropsSubBuildBrushMode(
  editorToolMode: RoomEditorToolMode,
  activeBuildBrush: BuildBrushKind
): boolean {
  return (
    editorToolMode === 'PROPS' &&
    (activeBuildBrush === 'FENCE' ||
      activeBuildBrush === 'WINDOW' ||
      activeBuildBrush === 'ARCHWAY' ||
      activeBuildBrush === 'RAISED_DECK' ||
      activeBuildBrush === 'SUNKEN_BAY' ||
      activeBuildBrush === 'MEZZ_WING' ||
      activeBuildBrush === 'ARCH_WING')
  );
}

/** Handles SWEEP_BRUSH (erase drag) and STRETCH_TABLE pointer moves cleanly outside the hook. */
export function stepSweepOrStretchPointerMove(params: {
  e: React.PointerEvent;
  session: ActivePointerSession;
  pickEditorTargetAtClientRef?: UseWorld1EditorDragOptions['pickEditorTargetAtClientRef'];
  onEditorBrushTapTarget?: UseWorld1EditorDragOptions['onEditorBrushTapTarget'];
  onEditorStretchTable?: UseWorld1EditorDragOptions['onEditorStretchTable'];
}): boolean {
  const { e, session, pickEditorTargetAtClientRef, onEditorBrushTapTarget, onEditorStretchTable } =
    params;
  if (session.kind === 'SWEEP_BRUSH') {
    const picked = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
      allowWallPanels: true,
    });
    if (picked) {
      const key = makeEditorTargetKey(picked.target);
      if (key && !session.visitedKeys.has(key)) {
        session.visitedKeys.add(key);
        onEditorBrushTapTarget?.(picked.target, picked.originX, picked.originY);
      }
    }
    return true;
  }
  if (session.kind === 'STRETCH_TABLE') {
    const dx = e.clientX - session.startClientX;
    const deltaSteps = Math.round(dx / 30);
    const nextStep = Math.max(
      0,
      Math.min(session.ladder.length - 1, session.startStep + deltaSteps)
    );
    if (nextStep !== session.lastStep) {
      session.lastStep = nextStep;
      const nextLead = onEditorStretchTable?.(session.slotIndex, session.ladder[nextStep]);
      if (typeof nextLead === 'number') {
        session.slotIndex = nextLead;
      }
    }
    return true;
  }
  return false;
}

/** Resolves the resting horizontal plane elevation for a dragged editor target. */
export function resolveTargetDragPlaneY(
  target: RoomEditorTarget,
  slots: readonly TableSlot[],
  extra: RoomCustomizationExtra | null | undefined
): number {
  if (target.kind === 'TABLE') {
    return slots[target.slotIndex]?.surfaceElevationY ?? 0;
  }
  if (target.kind === 'PROP') {
    return (
      extra?.customProps.find((p) => p.id === target.propId)?.surfaceElevationY ?? 0
    );
  }
  if (target.kind === 'ELEVATION') {
    const ez = extra?.elevationZones.find((z) => z.id === target.zoneId);
    const fz = extra?.floorZones?.find((z) => z.id === target.zoneId);
    return Math.max(0, ez?.elevation ?? fz?.elevationY ?? 0);
  }
  if (target.kind === 'WALL_PANEL') {
    const panel = extra?.wallPanels?.find((w) => w.id === target.wallId);
    return Math.max(0, panel?.bottomY ?? 0);
  }
  if (target.kind === 'STAIR') {
    const st = extra?.staircases?.find((s) => s.id === target.stairId);
    return Math.max(0, st?.bottomY ?? 0);
  }
  if (target.kind === 'FENCE') {
    const fc = extra?.fences?.find((f) => f.id === target.fenceId);
    return Math.max(0, fc?.elevationY ?? 0);
  }
  return 0;
}

export interface StepTargetDragMoveParams {
  e: React.PointerEvent;
  session: EditorDragSession;
  isInitialDrag: boolean;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  slots: TableSlot[];
  customizationExtra: RoomCustomizationExtra | null;
  editorSnapGrid?: boolean;
  editorInteractionStore?: RoomEditorInteractionStore;
  getActiveCameraAndRectRef?: React.RefObject<
    (() => { camera: THREE.Camera; rect: DOMRect } | null) | null
  >;
  projectorRef?: React.RefObject<FloorProjectorDelegate | null>;
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  resolveSurfaceHit: (clientX: number, clientY: number) => {
    x: number;
    y: number;
    elevationY?: number;
  };
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  clientToSvgCoords?: (clientX: number, clientY: number) => { x: number; y: number };
  onEditorDragGuidesChange?: (guides: EditorDragGuides | null) => void;
  onEditorUpdateDeckGeom?: (
    zoneId: string,
    patch: Partial<Pick<RoomElevationZone, 'x' | 'y' | 'w' | 'd' | 'elevation'>>,
    opts?: { coalesceUndo?: boolean; prevElevation?: number }
  ) => void;
  onEditorMoveTarget?: (
    target: RoomEditorTarget,
    nextX: number,
    nextY: number,
    opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
  ) => void;
}

const _vertHit = new THREE.Vector3();

/**
 * Evaluates one 60fps pointer-move step for an active `TARGET` drag session:
 * handles wall-item unprojection, Shift-vertical elevation lift for decks/walls,
 * elevated-surface snapping, locked 3D move cursor, magnetic guide lines,
 * non-overlapping slide resolution, and target move dispatch.
 */
export function stepEditorTargetDragMove(params: StepTargetDragMoveParams): void {
  const {
    e,
    session,
    isInitialDrag,
    roomSize,
    customLayout,
    slots,
    customizationExtra,
    editorSnapGrid = true,
    editorInteractionStore,
    getActiveCameraAndRectRef,
    projectorRef,
    raycastPlaneAtClientRef,
    resolveSurfaceHit,
    clientToCanonCoords,
    clientToSvgCoords,
    onEditorDragGuidesChange,
    onEditorUpdateDeckGeom,
    onEditorMoveTarget,
  } = params;

  // Shift-for-Height vertical elevation drag on Raised Decks / Lofts and Wall Panels
  const supportsVerticalShift =
    session.target.kind === 'ELEVATION' || session.target.kind === 'WALL_PANEL';
  if (supportsVerticalShift && e.shiftKey) {
    const camRect = getActiveCameraAndRectRef?.current?.();
    if (camRect) {
      if (!session.shiftVerticalActive) {
        session.shiftVerticalActive = true;
        const tgt = session.target;
        const curElev =
          tgt.kind === 'ELEVATION'
            ? customizationExtra?.elevationZones.find((z) => z.id === tgt.zoneId)?.elevation ?? 0
            : tgt.kind === 'WALL_PANEL'
            ? customizationExtra?.wallPanels?.find((w) => w.id === tgt.wallId)?.bottomY ?? 0
            : 0;
        const originWorld = new THREE.Vector3(
          session.lastRawX - WORLD1_CANON_CX,
          Math.max(0, curElev),
          session.lastRawY - WORLD1_CANON_CY
        );
        const plane = buildMoveDragPlane(camRect.camera, true, originWorld);
        const grab = intersectClientRayWithPlane(e.clientX, e.clientY, camRect.rect, camRect.camera, plane, new THREE.Vector3());
        session.verticalPlane = plane;
        session.verticalGrabWorld = grab ?? originWorld;
        session.verticalStartElev = curElev;
        session.verticalLastElev = curElev;
      }
      if (session.verticalPlane && session.verticalGrabWorld) {
        const hit = intersectClientRayWithPlane(e.clientX, e.clientY, camRect.rect, camRect.camera, session.verticalPlane, _vertHit);
        if (hit) {
          const dy = hit.y - session.verticalGrabWorld.y;
          const rawElev = (session.verticalStartElev ?? 0) + dy;
          if (session.target.kind === 'ELEVATION') {
            const { elevation: nextElev, snappedTier } = snapDeckElevationTier(rawElev, !editorSnapGrid, 16);
            if (nextElev !== session.verticalLastElev) {
              const prev = session.verticalLastElev ?? 0;
              session.verticalLastElev = nextElev;
              editorSoundFX.playSnapTick(snappedTier ? 'JOIN' : 'GRID');
              onEditorUpdateDeckGeom?.(session.target.zoneId, { elevation: nextElev }, { coalesceUndo: !isInitialDrag, prevElevation: prev });
            }
            const wx = session.lastRawX - WORLD1_CANON_CX;
            const wz = session.lastRawY - WORLD1_CANON_CY;
            editorInteractionStore?.setCursor3D({
              mode: 'move',
              worldPos: [wx, Math.max(4, nextElev) + 4, wz],
              normal: [0, 1, 0],
              isDragging: true,
              axisGuide: { worldCenter: [wx, nextElev, wz], dir: [0, 1, 0], halfLen: 150 },
            });
            editorInteractionStore?.setDragBadge({
              visible: true,
              text: formatDragBadgeText('Elev', `${nextElev >= 0 ? '+' : ''}${nextElev}`, Boolean(snappedTier) || editorSnapGrid),
              clientX: e.clientX,
              clientY: e.clientY,
            });
            return;
          }
          if (session.target.kind === 'WALL_PANEL') {
            const nextBot = Math.max(0, Math.min(360, editorSnapGrid ? Math.round(rawElev / 16) * 16 : Math.round(rawElev)));
            if (nextBot !== session.verticalLastElev) {
              session.verticalLastElev = nextBot;
              editorSoundFX.playSnapTick('GRID');
              getActiveWallPanelBridge()?.updateWallPanel?.(session.target.wallId, { bottomY: nextBot }, !isInitialDrag);
            }
            const wx = session.lastRawX - WORLD1_CANON_CX;
            const wz = session.lastRawY - WORLD1_CANON_CY;
            editorInteractionStore?.setCursor3D({
              mode: 'move',
              worldPos: [wx, nextBot + 60, wz],
              normal: [0, 1, 0],
              isDragging: true,
              axisGuide: { worldCenter: [wx, nextBot + 60, wz], dir: [0, 1, 0], halfLen: 150 },
            });
            editorInteractionStore?.setDragBadge({
              visible: true,
              text: formatDragBadgeText('Lift', formatUnitsMeters(nextBot), editorSnapGrid),
              clientX: e.clientX,
              clientY: e.clientY,
            });
            return;
          }
        }
      }
    }
  } else if (session.shiftVerticalActive) {
    // Smoothly re-anchor XZ offset when releasing Shift mid-drag
    session.shiftVerticalActive = false;
    editorInteractionStore?.setDragBadge(null);
    const curPt = clientToCanonCoords(e.clientX, e.clientY);
    session.offsetX = session.lastRawX - curPt.x;
    session.offsetY = session.lastRawY - curPt.y;
  }

  if (session.target.kind === 'WALL_ITEM') {
    const { along, height } = stepWallItemDragProjection({
      wall: session.target.wall,
      clientX: e.clientX,
      clientY: e.clientY,
      startSvgX: session.startSvgX,
      startSvgY: session.startSvgY,
      originWallSvgX: session.originWallSvgX,
      originWallSvgY: session.originWallSvgY,
      lastAlong: session.lastAlong,
      lastHeight: session.lastHeight,
      roomSize,
      customLayout,
      projector: projectorRef?.current,
      clientToSvgCoords,
    });
    session.lastAlong = along;
    session.lastHeight = height;
    onEditorMoveTarget?.(session.target, along, height, {
      freeform: e.shiftKey,
      isInitialDrag,
    });
    return;
  }

  const followsSurfaceElevation =
    session.target.kind === 'PROP' ||
    session.target.kind === 'TABLE' ||
    session.target.kind === 'FENCE' ||
    session.target.kind === 'STAIR';

  const surfaceHit: { x: number; y: number; elevationY?: number } = followsSurfaceElevation
    ? resolveSurfaceHit(e.clientX, e.clientY)
    : session.dragPlaneY && session.dragPlaneY > 0
    ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, session.dragPlaneY) ??
      clientToCanonCoords(e.clientX, e.clientY)
    : clientToCanonCoords(e.clientX, e.clientY);

  const rawX = surfaceHit.x + session.offsetX;
  const rawY = surfaceHit.y + session.offsetY;
  session.lastRawX = rawX;
  session.lastRawY = rawY;

  const evalRes = evaluateEditorDragGuides({
    target: session.target,
    rawX,
    rawY,
    slots,
    extra: customizationExtra,
    roomSize,
    customLayout,
    freeform: e.shiftKey,
    activeElevationY:
      followsSurfaceElevation && typeof surfaceHit.elevationY === 'number'
        ? surfaceHit.elevationY
        : session.dragPlaneY,
  });
  session.isTossReady = evalRes.isTossReady;
  onEditorDragGuidesChange?.(evalRes.guides);

  let moveX = evalRes.snappedX;
  let moveY = evalRes.snappedY;
  if (!e.shiftKey && !evalRes.isTossReady) {
    const fp = resolveEditorTargetFootprint(session.target, slots, customizationExtra);
    if (fp) {
      const safe = resolveNonOverlappingPosition({
        desiredX: moveX,
        desiredY: moveY,
        currentX: fp.currentX,
        currentY: fp.currentY,
        halfW: fp.halfW,
        halfH: fp.halfH,
        elevationY:
          followsSurfaceElevation && typeof surfaceHit.elevationY === 'number'
            ? surfaceHit.elevationY
            : fp.elevationY,
        height: fp.height,
        slots,
        extra: customizationExtra,
        roomSize,
        customLayout,
        ignoreTarget: session.target,
      });
      if (!safe) return;
      moveX = safe.x;
      moveY = safe.y;
    }
  }

  onEditorMoveTarget?.(session.target, moveX, moveY, {
    freeform: e.shiftKey,
    isInitialDrag,
    surfaceElevationY: followsSurfaceElevation ? surfaceHit.elevationY : undefined,
  });

  // Lock 4-way 3D move cursor cleanly onto the moving object during active drag
  const moveElevY =
    followsSurfaceElevation && typeof surfaceHit.elevationY === 'number'
      ? surfaceHit.elevationY
      : session.dragPlaneY ?? 0;
  editorInteractionStore?.setCursor3D({
    mode: 'move',
    worldPos: [moveX - WORLD1_CANON_CX, moveElevY + 12, moveY - WORLD1_CANON_CY],
    normal: [0, 1, 0],
    isDragging: true,
    axisGuide:
      evalRes.guides.snapX != null
        ? {
            worldCenter: [moveX - WORLD1_CANON_CX, moveElevY + 4, moveY - WORLD1_CANON_CY],
            dir: [0, 0, 1],
            halfLen: 260,
          }
        : evalRes.guides.snapY != null
        ? {
            worldCenter: [moveX - WORLD1_CANON_CX, moveElevY + 4, moveY - WORLD1_CANON_CY],
            dir: [1, 0, 0],
            halfLen: 260,
          }
        : null,
  });
}
