import React, { useCallback } from 'react';
import type { CustomRoomLayout, RoomEditorTarget } from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import type { TableSlot } from '../../../types/game';
import type { FloorProjectorDelegate, DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import {
  BuildBrushKind,
  makeEditorTargetKey,
  RoomEditorToolMode,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { ThreeEditorPickResult } from './threeEditorRaycaster';
import type { EditorSurfaceSnapResult } from './surfaceRaycastSnap';
import type { ActivePointerSession } from './editorDragSessionTypes';
import { buildEditorTargetSession } from './wallItemDragProjection';
import { resolveTargetDragPlaneY } from './editorTargetDragStep';
import type { ResolvedHandleTarget, UnifiedHoverResult } from './editorManipulatorHoverSolver';

export interface UseEditorPointerDownParams {
  tableEditorMode: boolean;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  slots: TableSlot[];
  customizationExtra: RoomCustomizationExtra | null;
  editorToolMode: RoomEditorToolMode;
  activeBuildBrush: BuildBrushKind;
  projectorRef?: React.RefObject<FloorProjectorDelegate | null>;
  evaluateUnifiedHoverAtClient?: (clientX: number, clientY: number) => UnifiedHoverResult;
  onStartUnifiedHandleDrag?: (e: React.PointerEvent, handle: ResolvedHandleTarget) => boolean;
  pickEditorTargetAtClientRef?: React.RefObject<
    ((
      clientX: number,
      clientY: number,
      opts?: { allowWallPanels?: boolean }
    ) => ThreeEditorPickResult | null) | null
  >;
  raycastSurfaceAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, isDragging: boolean) => EditorSurfaceSnapResult | null) | null
  >;
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  clientToSvgCoords?: (clientX: number, clientY: number) => { x: number; y: number };
  resolveSurfaceHit: (clientX: number, clientY: number) => { x: number; y: number; elevationY?: number };
  resolveSurfaceCoords: (clientX: number, clientY: number) => { x: number; y: number };
  startBuildPointerDown: (e: React.PointerEvent) => boolean;
  sessionRef: React.MutableRefObject<ActivePointerSession | null>;
  handledClickRef: React.MutableRefObject<boolean>;
  setIsDraggingEditorTarget: React.Dispatch<React.SetStateAction<boolean>>;
  editorSelection?: RoomEditorTarget | null;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorTargetTap?: (target: RoomEditorTarget, clientX: number, clientY: number) => void;
  onEditorBrushTapFloor?: (
    canonX: number,
    canonY: number,
    surfaceElevY?: number,
    clientX?: number,
    clientY?: number
  ) => { target: RoomEditorTarget; originX: number; originY: number } | void;
  onEditorBrushTapTarget?: (target: RoomEditorTarget, canonX: number, canonY: number) => void;
  onEditorDragUndoGroupChange?: (active: boolean) => void;
}

/**
 * Extracted pointer-down dispatch for `useWorld1EditorDrag` (`>450L`) covering
 * 3D target tap/drag/clone/paint/erase, upper-slab 64px erase, and tool-mode floor taps.
 */
export function useEditorPointerDownDispatch(params: UseEditorPointerDownParams) {
  const {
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
    startBuildPointerDown,
    sessionRef,
    handledClickRef,
    setIsDraggingEditorTarget,
    editorSelection,
    onEditorSelectTarget,
    onEditorTargetTap,
    onEditorBrushTapFloor,
    onEditorBrushTapTarget,
    onEditorDragUndoGroupChange,
  } = params;

  const handleTargetPointerDown = useCallback(
    (e: React.PointerEvent, rawTarget: RoomEditorTarget, rawOriginX: number, rawOriginY: number) => {
      if (!tableEditorMode || e.button !== 0) return;

      // Always prioritize a selected object's 3D edge/halo handle if hovering one
      if (evaluateUnifiedHoverAtClient && onStartUnifiedHandleDrag) {
        const hover = evaluateUnifiedHoverAtClient(e.clientX, e.clientY);
        if (hover.action.kind === 'HANDLE_DRAG') {
          if (onStartUnifiedHandleDrag(e, hover.action.handle)) {
            handledClickRef.current = true;
            return;
          }
        }
      }

      // Always prioritize the camera-nearest 3D object (matching hover behavior)
      const nearestPick = pickEditorTargetAtClientRef?.current?.(e.clientX, e.clientY, {
        allowWallPanels: true,
      });
      const target = nearestPick ? nearestPick.target : rawTarget;
      const originX = nearestPick ? nearestPick.originX : rawOriginX;
      const originY = nearestPick ? nearestPick.originY : rawOriginY;

      if (editorToolMode === 'CLONE') {
        handledClickRef.current = true;
        e.stopPropagation();
        e.preventDefault();
        onEditorBrushTapTarget?.(target, originX, originY);
        return;
      }

      if (editorToolMode === 'PAINT') {
        handledClickRef.current = true;
        e.stopPropagation();
        e.preventDefault();
        if (target.kind === 'TABLE') {
          const isAlreadySelected =
            editorSelection?.kind === 'TABLE' && editorSelection.slotIndex === target.slotIndex;
          if (!isAlreadySelected) {
            onEditorSelectTarget?.(target);
            return;
          }
        } else {
          onEditorSelectTarget?.(target);
        }
        onEditorTargetTap?.(target, e.clientX, e.clientY);
        return;
      }

      if (editorToolMode === 'ERASE') {
        handledClickRef.current = true;
        e.stopPropagation();
        e.preventDefault();
        const visited = new Set<string>();
        const key = makeEditorTargetKey(target);
        let tapX = originX;
        let tapY = originY;

        if (target.kind === 'ELEVATION') {
          const slab = customizationExtra?.floorSlabs?.find((s) => s.id === target.zoneId);
          if (slab && (slab.kind === 'UPPER' || slab.story === '2F' || slab.story === '3F')) {
            const hit =
              raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, slab.elevationY) ??
              resolveSurfaceHit(e.clientX, e.clientY);
            tapX = hit.x;
            tapY = hit.y;
            visited.add(`elev_cell:${target.zoneId}:${Math.floor(hit.x / 64)},${Math.floor(hit.y / 64)}`);
          } else if (key) {
            visited.add(key);
          }
        } else if (key) {
          visited.add(key);
        }

        onEditorDragUndoGroupChange?.(true);
        onEditorBrushTapTarget?.(target, tapX, tapY);
        sessionRef.current = {
          kind: 'SWEEP_BRUSH',
          pointerId: e.pointerId,
          mode: 'ERASE',
          visitedKeys: visited,
        };
        setIsDraggingEditorTarget(true);
        try {
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        return;
      }

      handledClickRef.current = true;
      e.stopPropagation();
      e.preventDefault();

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
      roomSize,
      customLayout,
      slots,
      customizationExtra,
      projectorRef,
      raycastPlaneAtClientRef,
      resolveSurfaceHit,
      resolveSurfaceCoords,
      clientToCanonCoords,
      clientToSvgCoords,
      onEditorBrushTapTarget,
      onEditorSelectTarget,
      onEditorTargetTap,
      onEditorDragUndoGroupChange,
      sessionRef,
      handledClickRef,
      setIsDraggingEditorTarget,
    ]
  );

  const handleFloorPointerDown = useCallback(
    (e: React.PointerEvent): boolean => {
      if (!tableEditorMode || e.button !== 0) return false;
      handledClickRef.current = false;

      // 0. Check unified 3D selected-object edge/halo handle FIRST (works from any orbit angle!)
      if (evaluateUnifiedHoverAtClient && onStartUnifiedHandleDrag) {
        const hover = evaluateUnifiedHoverAtClient(e.clientX, e.clientY);
        if (hover.action.kind === 'HANDLE_DRAG') {
          if (onStartUnifiedHandleDrag(e, hover.action.handle)) {
            handledClickRef.current = true;
            return true;
          }
        }
      }

      if (
        editorToolMode === 'TABLES' ||
        editorToolMode === 'PROPS' ||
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

      if (editorToolMode === 'BUILD' && startBuildPointerDown(e)) {
        handledClickRef.current = true;
        setIsDraggingEditorTarget(true);
        return true;
      }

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
            onEditorBrushTapFloor?.(
              surface.canonX,
              surface.canonY,
              surface.elevationY,
              e.clientX,
              e.clientY
            );
          } else {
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
      activeBuildBrush,
      evaluateUnifiedHoverAtClient,
      onStartUnifiedHandleDrag,
      startBuildPointerDown,
      resolveSurfaceHit,
      pickEditorTargetAtClientRef,
      raycastSurfaceAtClientRef,
      handleTargetPointerDown,
      onEditorBrushTapFloor,
      onEditorSelectTarget,
      handledClickRef,
      setIsDraggingEditorTarget,
    ]
  );

  return { handleTargetPointerDown, handleFloorPointerDown };
}
