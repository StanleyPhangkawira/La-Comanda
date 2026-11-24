import React, { useCallback, useRef, useState } from 'react';
import { RoomEditorTarget } from '../../utils/customRoomLayout';
import { evaluateEditorDragGuides } from './editor/editorDragSnapMath';
import {
  ActivePointerSession,
  UseWorld1EditorDragOptions,
} from './editor/editorDragSessionTypes';
import {
  buildEditorTargetSession,
  buildStretchTableSession,
  dispatchIdleEditorHover,
  stepWallItemDragProjection,
} from './editor/wallItemDragProjection';
import { useBuildBrushDrag } from './editor/useBuildBrushDrag';

export type { UseWorld1EditorDragOptions };

/**
 * Unified Tiny Glade-inspired 3D direct-manipulation controller for the Room Editor:
 * - Left-click/drag edits directly via Three.js 3D raycasting + surface snapping (decks first, then floor)
 * - Right-drag / middle-drag / wheel pass straight through to OrbitControls without fighting edits
 * - Tap (<6px travel) opens the diegetic radial petal menu; drag moves smoothly at 60fps
 * - Hold Shift during drag for freeform placement (disables grid & alignment snap)
 * - Drag any prop, deck, or non-final table past the perimeter to toss-delete
 */
export function useWorld1EditorDrag({
  tableEditorMode,
  roomSize = 'STANDARD',
  customLayout = null,
  slots = [],
  customizationExtra = null,
  editorToolMode = 'MOVE',
  activeBuildBrush = 'ADD_ROOM',
  projectorRef,
  pickEditorTargetAtClientRef,
  raycastSurfaceAtClientRef,
  raycastWallAtClientRef,
  raycastPlaneAtClientRef,
  clientToCanonCoords,
  clientToSvgCoords,
  onEditorSelectTarget,
  onEditorTargetTap,
  onEditorHoverTarget,
  onEditorMoveTarget,
  onEditorTossTarget,
  onEditorStretchTable,
  onEditorFloorHover,
  onEditorFloorLeave,
  onEditorBrushTapFloor,
  onEditorBrushTapTarget,
  onEditorPaintDeckUpdate,
  onEditorLiveDeckStart,
  onEditorLiveDeckResize,
  onEditorSculptRoomCell,
  onEditorDragGuidesChange,
  onEditorDragUndoGroupChange,
}: UseWorld1EditorDragOptions) {
  const sessionRef = useRef<ActivePointerSession | null>(null);
  const raycastHoverOwnedRef = useRef<boolean>(false);
  const handledClickRef = useRef<boolean>(false);
  const [isDraggingEditorTarget, setIsDraggingEditorTarget] = useState(false);

  const consumeHandledClick = useCallback((): boolean => {
    const was = handledClickRef.current;
    handledClickRef.current = false;
    return was;
  }, []);

  const buildBrushDrag = useBuildBrushDrag({
    tableEditorMode,
    roomSize,
    customLayout,
    activeBuildBrush,
    raycastWallAtClientRef,
    raycastPlaneAtClientRef,
    clientToCanonCoords,
    onEditorPaintDeckUpdate,
    onEditorLiveDeckStart,
    onEditorLiveDeckResize,
    onEditorSculptRoomCell,
    onEditorDragUndoGroupChange,
  });

  const resolveSurfaceHit = useCallback(
    (clientX: number, clientY: number): { x: number; y: number; elevationY?: number } => {
      const hit = raycastSurfaceAtClientRef?.current?.(clientX, clientY, false);
      if (hit) return { x: hit.canonX, y: hit.canonY, elevationY: hit.elevationY };
      return clientToCanonCoords(clientX, clientY);
    },
    [raycastSurfaceAtClientRef, clientToCanonCoords]
  );

  const resolveSurfaceCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const hit = resolveSurfaceHit(clientX, clientY);
      return { x: hit.x, y: hit.y };
    },
    [resolveSurfaceHit]
  );

  const handleTargetPointerDown = useCallback(
    (
      e: React.PointerEvent,
      target: RoomEditorTarget,
      originX: number,
      originY: number
    ) => {
      // Allow right-drag / middle-drag to bubble cleanly to OrbitControls
      if (!tableEditorMode || e.button !== 0) return;
      handledClickRef.current = true;
      e.stopPropagation();
      e.preventDefault();

      if (
        editorToolMode === 'PAINT' ||
        editorToolMode === 'CLONE' ||
        editorToolMode === 'ERASE'
      ) {
        onEditorBrushTapTarget?.(target, originX, originY);
        return;
      }

      let dragPlaneY = 0;
      if (target.kind === 'TABLE') {
        dragPlaneY = slots[target.slotIndex]?.surfaceElevationY ?? 0;
      } else if (target.kind === 'PROP') {
        dragPlaneY =
          customizationExtra?.customProps.find((p) => p.id === target.propId)
            ?.surfaceElevationY ?? 0;
      } else if (target.kind === 'ELEVATION') {
        const ez = customizationExtra?.elevationZones.find((z) => z.id === target.zoneId);
        const fz = customizationExtra?.floorZones?.find((z) => z.id === target.zoneId);
        dragPlaneY = Math.max(0, ez?.elevation ?? fz?.elevationY ?? 0);
      } else if (target.kind === 'WALL_PANEL') {
        const panel = customizationExtra?.wallPanels?.find((w) => w.id === target.wallId);
        dragPlaneY = Math.max(0, panel?.bottomY ?? 0);
      }

      const ptr =
        dragPlaneY !== 0
          ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, dragPlaneY) ??
            resolveSurfaceCoords(e.clientX, e.clientY)
          : target.kind === 'PROP'
          ? resolveSurfaceCoords(e.clientX, e.clientY)
          : clientToCanonCoords(e.clientX, e.clientY);
      const svgPt = clientToSvgCoords
        ? clientToSvgCoords(e.clientX, e.clientY)
        : { x: e.clientX, y: e.clientY };

      sessionRef.current = buildEditorTargetSession({
        pointerId: e.pointerId,
        target,
        originX,
        originY,
        ptr,
        svgPt,
        clientX: e.clientX,
        clientY: e.clientY,
        roomSize,
        customLayout,
        projector: projectorRef?.current,
        dragPlaneY,
      });
      setIsDraggingEditorTarget(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors on SVG nodes
      }
    },
    [
      tableEditorMode,
      editorToolMode,
      activeBuildBrush,
      roomSize,
      customLayout,
      slots,
      customizationExtra,
      projectorRef,
      raycastPlaneAtClientRef,
      resolveSurfaceCoords,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorBrushTapTarget,
    ]
  );

  const handleStretchTableStart = useCallback(
    (
      e: React.PointerEvent,
      slotIndex: number,
      _originX: number,
      _originY: number,
      currentCapacity: number
    ) => {
      if (!tableEditorMode || e.button !== 0) return;
      handledClickRef.current = true;
      e.stopPropagation();
      e.preventDefault();
      sessionRef.current = buildStretchTableSession(
        e.pointerId,
        e.clientX,
        slotIndex,
        slots[slotIndex],
        currentCapacity
      );
      setIsDraggingEditorTarget(true);
      onEditorDragUndoGroupChange?.(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    },
    [tableEditorMode, slots, onEditorDragUndoGroupChange]
  );

  const handleFloorPointerDown = useCallback(
    (e: React.PointerEvent): boolean => {
      if (!tableEditorMode || e.button !== 0) return false;
      handledClickRef.current = false;

      if (editorToolMode === 'TABLES' || editorToolMode === 'PROPS') {
        handledClickRef.current = true;
        const hit = resolveSurfaceHit(e.clientX, e.clientY);
        e.stopPropagation();
        onEditorBrushTapFloor?.(hit.x, hit.y, hit.elevationY);
        return true;
      }

      if (editorToolMode === 'BUILD' && buildBrushDrag.startBuildPointerDown(e)) {
        handledClickRef.current = true;
        setIsDraggingEditorTarget(true);
        return true;
      }

      // True Three.js 3D silhouette picking (catches tall props, lamps, wall items, decks & angled meshes)
      if (
        editorToolMode === 'MOVE' ||
        editorToolMode === 'PAINT' ||
        editorToolMode === 'CLONE' ||
        editorToolMode === 'ERASE'
      ) {
        const picked = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY);
        if (picked) {
          handledClickRef.current = true;
          handleTargetPointerDown(e, picked.target, picked.originX, picked.originY);
          return true;
        }
        if (editorToolMode === 'PAINT') {
          handledClickRef.current = true;
          const ptr = resolveSurfaceCoords(e.clientX, e.clientY);
          e.stopPropagation();
          onEditorBrushTapFloor?.(ptr.x, ptr.y);
          return true;
        }
      }

      return false;
    },
    [
      tableEditorMode,
      editorToolMode,
      buildBrushDrag.startBuildPointerDown,
      resolveSurfaceHit,
      resolveSurfaceCoords,
      pickEditorTargetAtClientRef,
      handleTargetPointerDown,
      onEditorBrushTapFloor,
    ]
  );

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent): boolean => {
      if (buildBrushDrag.handleBuildPointerMove(e)) {
        if (!buildBrushDrag.isActiveBuildDrag()) {
          setIsDraggingEditorTarget(false);
        }
        return true;
      }

      const session = sessionRef.current;

      if (!session) {
        if (tableEditorMode) {
          dispatchIdleEditorHover({
            e,
            editorToolMode,
            activeBuildBrush,
            raycastHoverOwnedRef,
            pickEditorTargetAtClientRef,
            clientToCanonCoords,
            resolveSurfaceHit,
            onEditorFloorHover,
            onEditorHoverTarget,
          });
        }
        return false;
      }

      if (session.pointerId !== e.pointerId) return false;

      // Failsafe: if the primary mouse button was released outside the window, finalize cleanly
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        sessionRef.current = null;
        setIsDraggingEditorTarget(false);
        onEditorDragGuidesChange?.(null);
        onEditorDragUndoGroupChange?.(false);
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

      if (session.kind !== 'TARGET') return true;

      const travel = Math.hypot(
        e.clientX - session.startClientX,
        e.clientY - session.startClientY
      );
      if (!session.didDrag && travel < 6) {
        return true;
      }
      const isInitialDrag = !session.didDrag;
      if (isInitialDrag) {
        session.didDrag = true;
        onEditorDragUndoGroupChange?.(true);
        onEditorSelectTarget?.(null);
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
        return true;
      }

      const surfaceHit: { x: number; y: number; elevationY?: number } =
        session.target.kind === 'PROP' || session.target.kind === 'TABLE'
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
      });
      session.isTossReady = evalRes.isTossReady;
      onEditorDragGuidesChange?.(evalRes.guides);

      onEditorMoveTarget?.(session.target, evalRes.snappedX, evalRes.snappedY, {
        freeform: e.shiftKey,
        isInitialDrag,
        surfaceElevationY:
          session.target.kind === 'TABLE' || session.target.kind === 'PROP'
            ? surfaceHit.elevationY
            : undefined,
      });
      return true;
    },
    [
      tableEditorMode,
      editorToolMode,
      activeBuildBrush,
      roomSize,
      customLayout,
      slots,
      customizationExtra,
      projectorRef,
      pickEditorTargetAtClientRef,
      raycastPlaneAtClientRef,
      buildBrushDrag.handleBuildPointerMove,
      buildBrushDrag.isActiveBuildDrag,
      resolveSurfaceHit,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorFloorHover,
      onEditorHoverTarget,
      onEditorStretchTable,
      onEditorSelectTarget,
      onEditorDragGuidesChange,
      onEditorDragUndoGroupChange,
      onEditorMoveTarget,
    ]
  );

  const handleSvgPointerEnd = useCallback(
    (e: React.PointerEvent): boolean => {
      if (buildBrushDrag.handleBuildPointerEnd(e)) {
        setIsDraggingEditorTarget(false);
        return true;
      }
      const session = sessionRef.current;
      if (!session || session.pointerId !== e.pointerId) return false;
      sessionRef.current = null;
      setIsDraggingEditorTarget(false);
      onEditorDragGuidesChange?.(null);
      onEditorDragUndoGroupChange?.(false);

      if (session.kind === 'TARGET') {
        if (!session.didDrag) {
          onEditorSelectTarget?.(session.target);
          onEditorTargetTap?.(session.target, e.clientX, e.clientY);
        } else if (session.isTossReady) {
          onEditorTossTarget?.(session.target, session.lastRawX, session.lastRawY);
        }
        return true;
      }

      return true;
    },
    [
      buildBrushDrag.handleBuildPointerEnd,
      onEditorDragGuidesChange,
      onEditorDragUndoGroupChange,
      onEditorSelectTarget,
      onEditorTargetTap,
      onEditorTossTarget,
    ]
  );

  const handleSvgPointerLeave = useCallback(() => {
    raycastHoverOwnedRef.current = false;
    if (!sessionRef.current) {
      onEditorFloorLeave?.();
    }
  }, [onEditorFloorLeave]);

  return {
    isDraggingEditorTarget,
    consumeHandledClick,
    handleTargetPointerDown,
    handleStretchTableStart,
    handleFloorPointerDown,
    handleSvgPointerMove,
    handleSvgPointerEnd,
    handleSvgPointerLeave,
  };
}
