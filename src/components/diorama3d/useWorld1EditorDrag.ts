import React, { useCallback, useRef, useState } from 'react';
import {
  ActivePointerSession,
  UseWorld1EditorDragOptions,
} from './editor/editorDragSessionTypes';
import {
  buildStretchTableSession,
  dispatchIdleEditorHover,
} from './editor/wallItemDragProjection';
import {
  stepEditorTargetDragMove,
  stepSweepOrStretchPointerMove,
} from './editor/editorTargetDragStep';
import { useBuildBrushDrag } from './editor/useBuildBrushDrag';
import { useEditorPointerDownDispatch } from './editor/editorPointerDownDispatch';
import { evaluateUnifiedEditorHoverAtClient } from './editor/editorUnifiedHoverEvaluator';
import type { UnifiedHoverResult } from './editor/editorManipulatorHoverSolver';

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
  worldNumber = 1,
  bonusThemeId = null,
  isDecorUpgraded = false,
  isExperimental = false,
  roomSize = 'STANDARD',
  customLayout = null,
  slots = [],
  customizationExtra = null,
  editorSnapGrid = true,
  editorToolMode = 'MOVE',
  activeBuildBrush = 'ADD_ROOM',
  editorInteractionStore,
  projectorRef,
  getActiveCameraAndRectRef,
  pickEditorTargetAtClientRef,
  raycastSurfaceAtClientRef,
  raycastWallAtClientRef,
  raycastPlaneAtClientRef,
  clientToCanonCoords,
  clientToSvgCoords,
  onStartUnifiedHandleDrag,
  onEditorUpdateDeckGeom,
  onEditorSelectTarget,
  onEditorTargetTap,
  onEditorTargetContextMenu,
  editorSelection,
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

  const evaluateUnifiedHoverAtClient = useCallback(
    (clientX: number, clientY: number): UnifiedHoverResult =>
      evaluateUnifiedEditorHoverAtClient({
        clientX,
        clientY,
        overHud: Boolean(editorInteractionStore?.getState().overHud),
        editorToolMode,
        activeBuildBrush,
        editorSelection: editorSelection ?? null,
        slots,
        extra: customizationExtra,
        roomSize,
        customLayout,
        worldNumber,
        bonusThemeId,
        isDecorUpgraded,
        isExperimental,
        cameraAndRect: getActiveCameraAndRectRef?.current?.() ?? null,
        pickTargetAtClient: (cx, cy, opts) =>
          pickEditorTargetAtClientRef?.current?.(cx, cy, opts) ?? null,
        raycastSurfaceAtClient: (cx, cy, snap) =>
          raycastSurfaceAtClientRef?.current?.(cx, cy, snap) ?? null,
        raycastWallAtClient: (cx, cy) => raycastWallAtClientRef?.current?.(cx, cy) ?? null,
      }),
    [
      editorInteractionStore,
      editorToolMode,
      activeBuildBrush,
      editorSelection,
      slots,
      customizationExtra,
      roomSize,
      customLayout,
      worldNumber,
      bonusThemeId,
      isDecorUpgraded,
      isExperimental,
      getActiveCameraAndRectRef,
      pickEditorTargetAtClientRef,
      raycastSurfaceAtClientRef,
      raycastWallAtClientRef,
    ]
  );

  const { handleTargetPointerDown, handleFloorPointerDown } = useEditorPointerDownDispatch({
    tableEditorMode,
    roomSize,
    customLayout,
    slots,
    customizationExtra,
    editorToolMode,
    activeBuildBrush,
    projectorRef,
    evaluateUnifiedHoverAtClient,
    onStartUnifiedHandleDrag,
    pickEditorTargetAtClientRef,
    raycastSurfaceAtClientRef,
    raycastPlaneAtClientRef,
    clientToCanonCoords,
    clientToSvgCoords,
    resolveSurfaceHit,
    resolveSurfaceCoords,
    startBuildPointerDown: buildBrushDrag.startBuildPointerDown,
    sessionRef,
    handledClickRef,
    setIsDraggingEditorTarget,
    editorSelection,
    onEditorSelectTarget,
    onEditorTargetTap,
    onEditorBrushTapFloor,
    onEditorBrushTapTarget,
    onEditorDragUndoGroupChange,
  });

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
          const unified = evaluateUnifiedHoverAtClient(e.clientX, e.clientY);
          editorInteractionStore?.setCursor3D(unified.cursor3D);
          if (unified.hoveredTarget) {
            raycastHoverOwnedRef.current = true;
            onEditorHoverTarget?.(
              unified.hoveredTarget,
              unified.hoveredLabel,
              e.clientX,
              e.clientY
            );
          } else if (raycastHoverOwnedRef.current) {
            raycastHoverOwnedRef.current = false;
            onEditorHoverTarget?.(null, null);
          }
          if (
            editorToolMode === 'TABLES' ||
            editorToolMode === 'PROPS' ||
            editorToolMode === 'BUILD'
          ) {
            dispatchIdleEditorHover({
              e,
              editorToolMode,
              activeBuildBrush,
              raycastHoverOwnedRef,
              pickEditorTargetAtClientRef,
              clientToCanonCoords,
              resolveSurfaceHit,
              raycastWallAtClientRef,
              raycastPlaneAtClientRef,
              onEditorFloorHover,
              onEditorHoverTarget,
            });
          }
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

      // Sweep single 64px tiles across 2F/3F upper slabs when dragging in ERASE mode
      if (session.kind === 'SWEEP_BRUSH' && session.mode === 'ERASE') {
        const picked = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
          allowWallPanels: true,
        });
        if (picked?.target.kind === 'ELEVATION') {
          const zoneId = picked.target.zoneId;
          const slab = customizationExtra?.floorSlabs?.find((s) => s.id === zoneId);
          if (slab && (slab.kind === 'UPPER' || slab.story === '2F' || slab.story === '3F')) {
            const hit =
              raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, slab.elevationY) ??
              resolveSurfaceCoords(e.clientX, e.clientY);
            const cellKey = `elev_cell:${zoneId}:${Math.floor(hit.x / 64)},${Math.floor(hit.y / 64)}`;
            if (!session.visitedKeys.has(cellKey)) {
              session.visitedKeys.add(cellKey);
              onEditorBrushTapTarget?.(picked.target, hit.x, hit.y);
            }
            return true;
          }
        }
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
        // Keep selection alive (or select immediately) so white glow & ground aura stay active during and after drag!
        onEditorSelectTarget?.(session.target);
      }

      stepEditorTargetDragMove({
        e,
        session,
        isInitialDrag,
        roomSize,
        customLayout,
        slots,
        customizationExtra,
        editorSnapGrid,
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
      raycastWallAtClientRef,
      raycastPlaneAtClientRef,
      buildBrushDrag.handleBuildPointerMove,
      buildBrushDrag.isActiveBuildDrag,
      resolveSurfaceHit,
      resolveSurfaceCoords,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorBrushTapTarget,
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
      editorInteractionStore?.setDragBadge(null);

      if (session.kind === 'TARGET') {
        if (!session.didDrag) {
          onEditorSelectTarget?.(session.target);
          onEditorTargetTap?.(session.target, e.clientX, e.clientY);
        } else if (session.isTossReady) {
          onEditorTossTarget?.(session.target, session.lastRawX, session.lastRawY);
        } else {
          // Refresh cursor smoothly on drop so the 4-way move / halo cursor stays responsive
          const post = evaluateUnifiedHoverAtClient(e.clientX, e.clientY);
          editorInteractionStore?.setCursor3D(post.cursor3D);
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

  const handleContextMenu = useCallback(
    (e: React.MouseEvent): boolean => {
      if (!tableEditorMode) return false;
      const picked = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
        allowWallPanels: true,
      });
      if (picked && onEditorTargetContextMenu) {
        e.preventDefault();
        e.stopPropagation();
        onEditorTargetContextMenu(picked.target, e.clientX, e.clientY);
        return true;
      }
      return false;
    },
    [tableEditorMode, pickEditorTargetAtClientRef, onEditorTargetContextMenu]
  );

  const handleSvgPointerLeave = useCallback(() => {
    raycastHoverOwnedRef.current = false;
    if (!sessionRef.current) {
      editorInteractionStore?.setCursor3D(null);
      editorInteractionStore?.setDragBadge(null);
      onEditorFloorLeave?.();
    }
  }, [editorInteractionStore, onEditorFloorLeave]);

  return {
    isDraggingEditorTarget,
    consumeHandledClick,
    handleTargetPointerDown,
    handleStretchTableStart,
    handleFloorPointerDown,
    handleContextMenu,
    handleSvgPointerMove,
    handleSvgPointerEnd,
    handleSvgPointerLeave,
  };
}
