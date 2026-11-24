import React, { useCallback, useRef } from 'react';
import {
  DECK_ELEVATION_MAX,
  DECK_ELEVATION_MIN,
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../utils/roomCustomizationTypes';
import type { DeckEdgeSide } from '../../../utils/editor/cozyContextRules';

interface DeckEdgeResizeSession {
  kind: 'EDGE';
  pointerId: number;
  zoneId: string;
  edge: DeckEdgeSide;
  origLeft: number;
  origRight: number;
  origTop: number;
  origBot: number;
  elevationY: number;
  didMutate: boolean;
}

interface DeckHeightDragSession {
  kind: 'HEIGHT';
  pointerId: number;
  zoneId: string;
  startClientY: number;
  startElevation: number;
  didMutate: boolean;
}

type DeckHandleSession = DeckEdgeResizeSession | DeckHeightDragSession;

export interface UseDeckHandleDragParams {
  tableEditorMode: boolean;
  customizationExtra?: RoomCustomizationExtra | null;
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  onEditorUpdateDeckGeom?: (
    zoneId: string,
    patch: Partial<Pick<RoomElevationZone, 'x' | 'y' | 'w' | 'd' | 'elevation'>>,
    opts?: { coalesceUndo?: boolean; prevElevation?: number }
  ) => void;
  onEditorDragUndoGroupChange?: (active: boolean) => void;
}

const MIN_DECK_W = 96;
const MIN_DECK_D = 84;

/**
 * Dedicated 60fps pointer controller for post-placement Raised Deck / Loft / Sunken Bay
 * rim edge resizing and vertical height dragging (-64 .. +560).
 */
export function useDeckHandleDrag({
  tableEditorMode,
  customizationExtra,
  raycastPlaneAtClientRef,
  clientToCanonCoords,
  onEditorUpdateDeckGeom,
  onEditorDragUndoGroupChange,
}: UseDeckHandleDragParams) {
  const sessionRef = useRef<DeckHandleSession | null>(null);
  const lastElevRef = useRef<number>(0);

  const handleDeckEdgeStart = useCallback(
    (e: React.PointerEvent, zoneId: string, edge: DeckEdgeSide) => {
      if (!tableEditorMode || e.button !== 0) return;
      const zone = customizationExtra?.elevationZones.find((z) => z.id === zoneId);
      if (!zone) return;
      e.stopPropagation();
      e.preventDefault();
      sessionRef.current = {
        kind: 'EDGE',
        pointerId: e.pointerId,
        zoneId,
        edge,
        origLeft: zone.x - zone.w * 0.5,
        origRight: zone.x + zone.w * 0.5,
        origTop: zone.y - zone.d * 0.5,
        origBot: zone.y + zone.d * 0.5,
        elevationY: Math.max(0, zone.elevation),
        didMutate: false,
      };
      onEditorDragUndoGroupChange?.(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore SVG capture error
      }
    },
    [tableEditorMode, customizationExtra, onEditorDragUndoGroupChange]
  );

  const handleDeckHeightStart = useCallback(
    (e: React.PointerEvent, zoneId: string) => {
      if (!tableEditorMode || e.button !== 0) return;
      const zone = customizationExtra?.elevationZones.find((z) => z.id === zoneId);
      if (!zone) return;
      e.stopPropagation();
      e.preventDefault();
      lastElevRef.current = zone.elevation;
      sessionRef.current = {
        kind: 'HEIGHT',
        pointerId: e.pointerId,
        zoneId,
        startClientY: e.clientY,
        startElevation: zone.elevation,
        didMutate: false,
      };
      onEditorDragUndoGroupChange?.(true);
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore SVG capture error
      }
    },
    [tableEditorMode, customizationExtra, onEditorDragUndoGroupChange]
  );

  const handleDeckHandleMove = useCallback(
    (e: React.PointerEvent): boolean => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return false;
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        sessionRef.current = null;
        onEditorDragUndoGroupChange?.(false);
        return true;
      }

      const snap = (v: number) => (e.shiftKey ? Math.round(v) : Math.round(v / 16) * 16);

      if (s.kind === 'HEIGHT') {
        const dyPx = s.startClientY - e.clientY;
        const rawElev = s.startElevation + dyPx * 2.2;
        const nextElev = Math.max(
          DECK_ELEVATION_MIN,
          Math.min(DECK_ELEVATION_MAX, snap(rawElev))
        );
        if (nextElev !== lastElevRef.current) {
          const prevElev = lastElevRef.current;
          lastElevRef.current = nextElev;
          const coalesceUndo = s.didMutate;
          s.didMutate = true;
          onEditorUpdateDeckGeom?.(
            s.zoneId,
            { elevation: nextElev },
            { coalesceUndo, prevElevation: prevElev }
          );
        }
        return true;
      }

      const ptr =
        s.elevationY > 0
          ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, s.elevationY) ??
            clientToCanonCoords(e.clientX, e.clientY)
          : clientToCanonCoords(e.clientX, e.clientY);

      let left = s.origLeft;
      let right = s.origRight;
      let top = s.origTop;
      let bot = s.origBot;

      if (s.edge === 'left') left = Math.min(right - MIN_DECK_W, snap(ptr.x));
      else if (s.edge === 'right') right = Math.max(left + MIN_DECK_W, snap(ptr.x));
      else if (s.edge === 'back') top = Math.min(bot - MIN_DECK_D, snap(ptr.y));
      else if (s.edge === 'front') bot = Math.max(top + MIN_DECK_D, snap(ptr.y));

      const w = Math.round(right - left);
      const d = Math.round(bot - top);
      const x = Math.round((left + right) * 0.5);
      const y = Math.round((top + bot) * 0.5);

      const coalesceUndo = s.didMutate;
      s.didMutate = true;
      onEditorUpdateDeckGeom?.(s.zoneId, { x, y, w, d }, { coalesceUndo });
      return true;
    },
    [raycastPlaneAtClientRef, clientToCanonCoords, onEditorUpdateDeckGeom, onEditorDragUndoGroupChange]
  );

  const handleDeckHandleEnd = useCallback(
    (e: React.PointerEvent): boolean => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return false;
      sessionRef.current = null;
      onEditorDragUndoGroupChange?.(false);
      return true;
    },
    [onEditorDragUndoGroupChange]
  );

  return {
    isDraggingDeckHandle: () => sessionRef.current !== null,
    handleDeckEdgeStart,
    handleDeckHeightStart,
    handleDeckHandleMove,
    handleDeckHandleEnd,
  };
}
