import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { TableSlot } from '../../../types/game';
import { isCounterBarSlot, getBarGroupBounds, getBarGroupId } from '../../../engine/counterBarLogic';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type {
  RoomCustomizationExtra,
  RoomElevationZone,
  RoomStaircase,
} from '../../../utils/roomCustomizationTypes';
import type { TableStretchTarget } from '../../../utils/editor/counterBarEditorOps';
import { seedDefaultWallPanels } from '../../../utils/editor/wallFixtureAttachment';
import { DioramaRoomSize, getRoomBounds } from '../../diorama2d/dioramaPerspective';
import { getDioramaThemeById, getDioramaThemeForWorld, type Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import { getWorldWallItemSpecs } from '../world1DecorZoneSync';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import {
  COUNTER_BAR_STRETCH_LADDER,
  STANDARD_STRETCH_LADDER,
} from './editorDragSessionTypes';
import { buildCameraFacingAxisPlane } from './editorAxisDragMath';
import type { ResolvedHandleTarget } from './editorManipulatorHoverSolver';
import {
  stepUnifiedHandleDrag,
  UnifiedHandleCallbacks,
  UnifiedHandleSession,
} from './editorUnifiedHandleStep';
import { WORLD1_CANON_CX, WORLD1_CANON_CY } from '../world1CameraMath';

export interface UseUnifiedObjectHandleDragParams {
  tableEditorMode: boolean;
  roomSize: DioramaRoomSize;
  worldNumber?: number;
  bonusThemeId?: Diorama2DThemeId | null;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  customLayout: CustomRoomLayout | null;
  slots: readonly TableSlot[];
  extra: RoomCustomizationExtra | null;
  snapGrid: boolean;
  interactionStore?: RoomEditorInteractionStore;
  getActiveCameraAndRectRef: React.RefObject<
    (() => { camera: THREE.Camera; rect: DOMRect } | null) | null
  >;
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
  onEditorDragUndoGroupChange?: (active: boolean) => void;
}

/**
 * Single unified 60fps handle drag hook for ALL editable 3D objects in La Comanda's Room Editor.
 * Executes true camera-facing 3D axis/plane drags, locks the 3D cursor + face highlight +
 * dashed axis guide + floating drag badge at 60fps, and guarantees single-step atomic Undo.
 */
export function useUnifiedObjectHandleDrag(params: UseUnifiedObjectHandleDragParams) {
  const sessionRef = useRef<UnifiedHandleSession | null>(null);
  const latestRef = useRef(params);
  latestRef.current = params;

  const endSession = useCallback(() => {
    if (!sessionRef.current) return;
    sessionRef.current = null;
    latestRef.current.onEditorDragUndoGroupChange?.(false);
    latestRef.current.interactionStore?.setDragBadge(null);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        endSession();
        return;
      }
      const p = latestRef.current;
      const camRect = p.getActiveCameraAndRectRef.current?.();
      if (!camRect) return;

      const cb: UnifiedHandleCallbacks = {
        roomSize: p.roomSize,
        customLayout: p.customLayout,
        slots: p.slots,
        extra: p.extra,
        snapGrid: p.snapGrid,
        onEditorUpdateDeckGeom: p.onEditorUpdateDeckGeom,
        onEditorStretchTable: p.onEditorStretchTable,
        onEditorUpdatePropTransform: p.onEditorUpdatePropTransform,
        onEditorUpdateStaircase: p.onEditorUpdateStaircase,
      };
      const out = stepUnifiedHandleDrag({
        session: s,
        clientX: e.clientX,
        clientY: e.clientY,
        shiftKey: e.shiftKey,
        camera: camRect.camera,
        rect: camRect.rect,
        cb,
      });
      if (out) {
        p.interactionStore?.setCursor3D(out.cursor3D);
        p.interactionStore?.setDragBadge({
          visible: true,
          text: out.badgeText,
          clientX: e.clientX,
          clientY: e.clientY,
        });
      }
    };

    const onUp = (e: PointerEvent) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      endSession();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [endSession]);

  const startHandleDrag = useCallback(
    (e: React.PointerEvent, handle: ResolvedHandleTarget): boolean => {
      const p = latestRef.current;
      if (!p.tableEditorMode || e.button !== 0) return false;
      const camRect = p.getActiveCameraAndRectRef.current?.();
      if (!camRect) return false;

      const { face, target, box, anchorWorld } = handle;
      const axisDir = face.normal.clone().normalize();
      const grabWorld = anchorWorld.clone();
      const dragPlane = new THREE.Plane();

      const session: UnifiedHandleSession = {
        pointerId: e.pointerId,
        handle,
        dragPlane,
        grabWorld,
        axisDir,
        didMutate: false,
        lastSnapSig: '',
      };

      const b = getRoomBounds(p.roomSize, p.customLayout);

      if (face.handleKind === 'WALL_EDGE' && target.kind === 'WALL_PANEL') {
        const panels =
          p.extra?.wallPanels !== undefined
            ? p.extra.wallPanels
            : seedDefaultWallPanels({
                leftX: b.canonLeftX,
                rightX: b.canonRightX,
                topY: b.canonTopY,
                botY: b.canonBotY,
              });
        const panel = panels.find((w) => w.id === target.wallId);
        if (!panel) return false;
        session.startPanel = { ...panel };
        session.lastWallDelta = 0;
        if (face.handleId === 'top' || face.handleId === 'bottom') {
          buildCameraFacingAxisPlane(camRect.camera, axisDir, grabWorld, dragPlane);
        } else {
          const midY = panel.bottomY + panel.height * 0.5;
          dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(grabWorld.x, midY, grabWorld.z));
        }
      } else if (face.handleKind === 'OPENING_EDGE' && target.kind === 'WALL_OPENING') {
        const panel = p.extra?.wallPanels?.find((w) => w.id === target.wallId);
        if (!panel) return false;
        session.startPanel = { ...panel };
        dragPlane.setFromNormalAndCoplanarPoint(box.axisW, box.centerWorld);
      } else if (face.handleKind === 'WALL_ITEM_EDGE' && target.kind === 'WALL_ITEM') {
        const theme = p.bonusThemeId
          ? getDioramaThemeById(p.bonusThemeId)
          : getDioramaThemeForWorld(p.worldNumber ?? 1);
        const spec = getWorldWallItemSpecs(
          theme,
          p.roomSize,
          p.extra?.roomShape ?? null,
          Boolean(p.isDecorUpgraded),
          Boolean(p.isExperimental),
          p.customLayout
        ).find((it) => it.id === target.itemId);
        if (!spec) return false;
        const ov = p.customLayout?.wallItems?.[spec.id];
        session.startWallItem = {
          spec,
          wallCenter: box.centerWorld.clone(),
          along: ov?.along ?? spec.defaultAlong,
          height: ov?.height ?? spec.defaultHeight,
          scaleX: ov?.scaleX ?? 1,
          scaleY: ov?.scaleY ?? 1,
        };
        dragPlane.setFromNormalAndCoplanarPoint(box.axisW, box.centerWorld);
      } else if (
        (face.handleKind === 'DECK_EDGE' || face.handleKind === 'DECK_HEIGHT') &&
        target.kind === 'ELEVATION'
      ) {
        const zone = p.extra?.elevationZones.find((z) => z.id === target.zoneId);
        if (!zone) return false;
        session.startDeck = {
          left: zone.x - zone.w * 0.5,
          right: zone.x + zone.w * 0.5,
          top: zone.y - zone.d * 0.5,
          bot: zone.y + zone.d * 0.5,
          elevation: zone.elevation,
        };
        session.lastDeckElev = zone.elevation;
        if (face.handleKind === 'DECK_HEIGHT') {
          buildCameraFacingAxisPlane(camRect.camera, new THREE.Vector3(0, 1, 0), grabWorld, dragPlane);
        } else {
          dragPlane.setFromNormalAndCoplanarPoint(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(grabWorld.x, Math.max(0, zone.elevation), grabWorld.z)
          );
        }
      } else if (face.handleKind === 'TABLE_STRETCH' && target.kind === 'TABLE') {
        const slot = p.slots[target.slotIndex];
        if (!slot) return false;
        const isBar = isCounterBarSlot(slot);
        const barGid = isBar ? getBarGroupId(slot) : null;
        const barBounds = barGid ? getBarGroupBounds(p.slots as TableSlot[], barGid) : null;
        const cap = barBounds ? barBounds.seatCount : slot.capacity;
        const ladder = isBar ? COUNTER_BAR_STRETCH_LADDER : STANDARD_STRETCH_LADDER;
        const startStep = isBar
          ? Math.max(2, Math.min(ladder.length - 1, 2 + (cap - 4)))
          : cap >= 6
          ? 2
          : cap >= 4
          ? 1
          : 0;
        session.startTable = { slotIndex: target.slotIndex, ladder, startStep, lastStep: startStep };
        buildCameraFacingAxisPlane(camRect.camera, axisDir, grabWorld, dragPlane);
      } else if (
        (face.handleKind === 'PROP_SCALE' || face.handleKind === 'PROP_ROTATE') &&
        target.kind === 'PROP'
      ) {
        const prop = p.extra?.customProps.find((pr) => pr.id === target.propId);
        if (!prop) return false;
        const elevY = Math.max(0, prop.surfaceElevationY ?? 0);
        dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, elevY, 0));
        const dx = grabWorld.x + WORLD1_CANON_CX - prop.x;
        const dy = grabWorld.z + WORLD1_CANON_CY - prop.y;
        session.startProp = {
          propId: prop.id,
          x: prop.x,
          y: prop.y,
          elevY,
          startAngle: Math.atan2(-dy, dx),
          startRotation: prop.rotation,
          startDist: Math.max(18, Math.hypot(dx, dy)),
          startScale: prop.scale,
        };
      } else if (face.handleKind === 'STAIR_EDGE' && target.kind === 'STAIR') {
        const st = p.extra?.staircases?.find((s) => s.id === target.stairId);
        if (!st) return false;
        session.startStair = { ...st };
        buildCameraFacingAxisPlane(camRect.camera, axisDir, grabWorld, dragPlane);
      } else if (face.handleKind === 'FENCE_END' && target.kind === 'FENCE') {
        const fc = p.extra?.fences?.find((f) => f.id === target.fenceId);
        if (!fc || fc.points.length < 2) return false;
        session.startFencePoints = fc.points.map((pt) => ({ ...pt }));
        dragPlane.setFromNormalAndCoplanarPoint(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(0, fc.elevationY ?? 0, 0)
        );
      } else {
        return false;
      }

      sessionRef.current = session;
      p.onEditorDragUndoGroupChange?.(true);
      p.interactionStore?.setCursor3D({
        mode: face.cursorMode === 'rotate' ? 'rotate' : 'arrow',
        worldPos: [grabWorld.x, grabWorld.y, grabWorld.z],
        normal: face.cursorMode === 'rotate' ? [0, 1, 0] : [axisDir.x, axisDir.y, axisDir.z],
        isDragging: true,
        faceHighlight: handle.faceHighlight,
        axisGuide: {
          worldCenter: [box.centerWorld.x, box.centerWorld.y, box.centerWorld.z],
          dir: [axisDir.x, axisDir.y, axisDir.z],
          halfLen: 140,
        },
      });
      e.stopPropagation();
      e.preventDefault();
      return true;
    },
    []
  );

  return {
    isDraggingHandle: () => sessionRef.current !== null,
    startHandleDrag,
  };
}
