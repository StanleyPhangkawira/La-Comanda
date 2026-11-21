import React, { useCallback, useRef, useState } from 'react';
import { RoomEditorTarget } from '../../utils/customRoomLayout';

export interface UseWorld1EditorDragOptions {
  tableEditorMode: boolean;
  allowOrbitInspect: boolean;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorMoveTarget?: (target: RoomEditorTarget, nextX: number, nextY: number) => void;
}

interface EditorDragSession {
  pointerId: number;
  target: RoomEditorTarget;
  offsetX: number;
  offsetY: number;
}

/**
 * Extracted pointer-drag controller enabling direct drag-and-drop editing of
 * Tables, Stations, Waiting Line, Kitchen, Elevation Zones, and Custom Props
 * on the 3D WebGL Diorama floor.
 */
export function useWorld1EditorDrag({
  tableEditorMode,
  allowOrbitInspect,
  clientToCanonCoords,
  onEditorSelectTarget,
  onEditorMoveTarget,
}: UseWorld1EditorDragOptions) {
  const dragRef = useRef<EditorDragSession | null>(null);
  const [isDraggingEditorTarget, setIsDraggingEditorTarget] = useState(false);

  const handleTargetPointerDown = useCallback(
    (
      e: React.PointerEvent,
      target: RoomEditorTarget,
      originX: number,
      originY: number
    ) => {
      if (!tableEditorMode || allowOrbitInspect) return;
      e.stopPropagation();
      e.preventDefault();
      onEditorSelectTarget?.(target);
      const ptr = clientToCanonCoords(e.clientX, e.clientY);
      dragRef.current = {
        pointerId: e.pointerId,
        target,
        offsetX: originX - ptr.x,
        offsetY: originY - ptr.y,
      };
      setIsDraggingEditorTarget(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors on SVG nodes
      }
    },
    [tableEditorMode, allowOrbitInspect, clientToCanonCoords, onEditorSelectTarget]
  );

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent): boolean => {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return false;
      const ptr = clientToCanonCoords(e.clientX, e.clientY);
      onEditorMoveTarget?.(
        session.target,
        ptr.x + session.offsetX,
        ptr.y + session.offsetY
      );
      return true;
    },
    [clientToCanonCoords, onEditorMoveTarget]
  );

  const handleSvgPointerEnd = useCallback((e: React.PointerEvent): boolean => {
    const session = dragRef.current;
    if (!session || session.pointerId !== e.pointerId) return false;
    dragRef.current = null;
    setIsDraggingEditorTarget(false);
    return true;
  }, []);

  return {
    isDraggingEditorTarget,
    handleTargetPointerDown,
    handleSvgPointerMove,
    handleSvgPointerEnd,
  };
}
