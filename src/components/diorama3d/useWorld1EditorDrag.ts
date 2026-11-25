import React, { useCallback, useRef, useState } from 'react';
import { RoomEditorTarget } from '../../utils/customRoomLayout';
import { makeEditorTargetKey } from '../diorama2d/viewer/editor/editorToolTypes';
import {
  ActivePointerSession,
  UseWorld1EditorDragOptions,
} from './editor/editorDragSessionTypes';
import {
  buildEditorTargetSession,
  buildStretchTableSession,
  dispatchIdleEditorHover,
} from './editor/wallItemDragProjection';
import {
  isPropsSubBuildBrushMode,
  resolveTargetDragPlaneY,
  stepEditorTargetDragMove,
  stepSweepOrStretchPointerMove,
} from './editor/editorTargetDragStep';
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

  const resolveSurfaceHit = useCallback(
    (clientX: number, clientY: number): { x: number; y: number; elevationY?: number } => {
      const hit = raycastSurfaceAtClientRef?.current?.(clientX, clientY, false);
      if (hit) return { x: hit.canonX, y: hit.canonY, elevationY: hit.elevationY };
      return clientToCanonCoords(clientX, clientY);
    },
    [raycastSurfaceAtClientRef, clientToCanonCoords]
  );

  const buildBrushDrag = useBuildBrushDrag({
    tableEditorMode,
    roomSize,
    customLayout,
    activeBuildBrush,
    raycastWallAtClientRef,
    raycastPlaneAtClientRef,
    clientToCanonCoords,
    resolveSurfaceHit,
    onEditorPaintDeckUpdate,
    onEditorLiveDeckStart,
    onEditorLiveDeckResize,
    onEditorSculptRoomCell,
    onEditorDragUndoGroupChange,
  });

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

      if (editorToolMode === 'CLONE') {
        onEditorBrushTapTarget?.(target, originX, originY);
        return;
      }

      if (editorToolMode === 'PAINT') {
        onEditorSelectTarget?.(target);
        onEditorTargetTap?.(target, e.clientX, e.clientY);
        return;
      }

      if (editorToolMode === 'ERASE') {
        const key = makeEditorTargetKey(target);
        const visited = new Set<string>();
        if (key) visited.add(key);
        onEditorDragUndoGroupChange?.(true);
        onEditorBrushTapTarget?.(target, originX, originY);
        sessionRef.current = { kind: 'SWEEP_BRUSH', pointerId: e.pointerId, mode: 'ERASE', visitedKeys: visited };
        setIsDraggingEditorTarget(true);
        try { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); } catch {}
        return;
      }

      const dragPlaneY = resolveTargetDragPlaneY(target, slots, customizationExtra);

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

      const isPropsSubBuildBrush = isPropsSubBuildBrushMode(editorToolMode, activeBuildBrush);

      if (isPropsSubBuildBrush && buildBrushDrag.startBuildPointerDown(e)) {
        handledClickRef.current = true;
        setIsDraggingEditorTarget(true);
        return true;
      }

      if (
        editorToolMode === 'TABLES' ||
        (editorToolMode === 'PROPS' && !isPropsSubBuildBrush) ||
        (editorToolMode === 'BUILD' && activeBuildBrush === 'STAIR')
      ) {
        handledClickRef.current = true;
        const hit = resolveSurfaceHit(e.clientX, e.clientY);
        e.stopPropagation();
        const created = onEditorBrushTapFloor?.(hit.x, hit.y, hit.elevationY);
        if (created) {
          handleTargetPointerDown(e, created.target, created.originX, created.originY);
        }
        return true;
      }

      if (editorToolMode === 'BUILD' && activeBuildBrush === 'SELECT') {
        const picked = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
          allowWallPanels: true,
        });
        if (picked) {
          handledClickRef.current = true;
          handleTargetPointerDown(e, picked.target, picked.originX, picked.originY);
          return true;
        }
        return false;
      }

      if (editorToolMode === 'BUILD' && buildBrushDrag.startBuildPointerDown(e)) {
        handledClickRef.current = true;
        setIsDraggingEditorTarget(true);
        return true;
      }

      // True Three.js 3D silhouette picking (foreground items beat cutaway perimeter walls automatically)
      if (
        editorToolMode === 'MOVE' ||
        editorToolMode === 'PAINT' ||
        editorToolMode === 'CLONE' ||
        editorToolMode === 'ERASE'
      ) {
        const picked = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
          allowWallPanels: true,
        });
        if (picked) {
          handledClickRef.current = true;
          handleTargetPointerDown(e, picked.target, picked.originX, picked.originY);
          return true;
        }
        if (editorToolMode === 'PAINT') {
          handledClickRef.current = true;
          const surface = raycastSurfaceAtClientRef?.current?.(e.clientX, e.clientY, false);
          if (surface && surface.valid) {
            e.stopPropagation();
            onEditorBrushTapFloor?.(surface.canonX, surface.canonY, surface.elevationY, e.clientX, e.clientY);
          } else {
            // Clicked empty sky/background in Paint mode → cleanly close any open Paint swatch arc
            onEditorSelectTarget?.(null);
          }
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

      if (
        stepSweepOrStretchPointerMove({
          e,
          session,
          pickEditorTargetAtClientRef,
          onEditorBrushTapTarget,
          onEditorStretchTable,
        })
      ) {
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

      stepEditorTargetDragMove({
        e,
        session,
        isInitialDrag,
        roomSize,
        customLayout,
        slots,
        customizationExtra,
        projectorRef,
        raycastPlaneAtClientRef,
        resolveSurfaceHit,
        clientToCanonCoords,
        clientToSvgCoords,
        onEditorDragGuidesChange,
        onEditorMoveTarget,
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
