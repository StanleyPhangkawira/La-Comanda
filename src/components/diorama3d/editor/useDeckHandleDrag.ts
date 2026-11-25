import React, { useCallback, useRef } from 'react';
import {
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../../utils/roomCustomizationTypes';
import type { DeckEdgeSide } from '../../../utils/editor/cozyContextRules';
import {
  snapDeckEdgeToNeighbors,
  snapDeckElevationTier,
} from '../../../utils/editor/editorSmartSnap';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export type DeckResizeHandle = DeckEdgeSide | 'nw' | 'ne' | 'sw' | 'se';

interface DeckEdgeResizeSession {
  kind: 'EDGE';
  pointerId: number;
  zoneId: string;
  handle: DeckResizeHandle;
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
 * edge & corner bi-axial resizing (with neighbor edge magnet snap) and vertical height
 * dragging with magnetic story detents (-24, 0, +28, +64, +128, +224).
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
  const lastEdgeSnapSigRef = useRef<string>('');

  const handleDeckEdgeStart = useCallback(
    (e: React.PointerEvent, zoneId: string, handle: DeckResizeHandle) => {
      if (!tableEditorMode || e.button !== 0) return;
      const zone = customizationExtra?.elevationZones.find((z) => z.id === zoneId);
      if (!zone) return;
      e.stopPropagation();
      e.preventDefault();
      sessionRef.current = {
        kind: 'EDGE',
        pointerId: e.pointerId,
        zoneId,
        handle,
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

      const freeform = e.shiftKey;

      if (s.kind === 'HEIGHT') {
        const dyPx = s.startClientY - e.clientY;
        const rawElev = s.startElevation + dyPx * 2.2;
        const { elevation: nextElev, snappedTier } = snapDeckElevationTier(rawElev, freeform, 16);
        if (nextElev !== lastElevRef.current) {
          const prevElev = lastElevRef.current;
          lastElevRef.current = nextElev;
          editorSoundFX.playSnapTick(snappedTier ? 'JOIN' : 'GRID');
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

      const zones = customizationExtra?.elevationZones ?? [];
      let snappedNeighbor = false;
      const snapX = (v: number) => {
        const res = snapDeckEdgeToNeighbors({
          zoneId: s.zoneId,
          axis: 'x',
          rawCoord: v,
          zones,
          freeform,
          snapStep: 16,
        });
        if (res.snapped) snappedNeighbor = true;
        return res.coord;
      };
      const snapY = (v: number) => {
        const res = snapDeckEdgeToNeighbors({
          zoneId: s.zoneId,
          axis: 'y',
          rawCoord: v,
          zones,
          freeform,
          snapStep: 16,
        });
        if (res.snapped) snappedNeighbor = true;
        return res.coord;
      };

      let left = s.origLeft;
      let right = s.origRight;
      let top = s.origTop;
      let bot = s.origBot;

      if (s.handle === 'left' || s.handle === 'nw' || s.handle === 'sw') {
        left = Math.min(right - MIN_DECK_W, snapX(ptr.x));
      }
      if (s.handle === 'right' || s.handle === 'ne' || s.handle === 'se') {
        right = Math.max(left + MIN_DECK_W, snapX(ptr.x));
      }
      if (s.handle === 'back' || s.handle === 'nw' || s.handle === 'ne') {
        top = Math.min(bot - MIN_DECK_D, snapY(ptr.y));
      }
      if (s.handle === 'front' || s.handle === 'sw' || s.handle === 'se') {
        bot = Math.max(top + MIN_DECK_D, snapY(ptr.y));
      }

      const sig = `${left},${right},${top},${bot}`;
      if (snappedNeighbor && sig !== lastEdgeSnapSigRef.current) {
        lastEdgeSnapSigRef.current = sig;
        editorSoundFX.playSnapTick('JOIN');
      }

      const w = Math.round(right - left);
      const d = Math.round(bot - top);
      const x = Math.round((left + right) * 0.5);
      const y = Math.round((top + bot) * 0.5);

      const coalesceUndo = s.didMutate;
      s.didMutate = true;
      onEditorUpdateDeckGeom?.(s.zoneId, { x, y, w, d }, { coalesceUndo });
      return true;
    },
    [
      customizationExtra?.elevationZones,
      raycastPlaneAtClientRef,
      clientToCanonCoords,
      onEditorUpdateDeckGeom,
      onEditorDragUndoGroupChange,
    ]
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
