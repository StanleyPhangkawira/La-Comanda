import React, { useCallback, useRef } from 'react';
import type {
  FenceStyleId,
  RoomCustomizationExtra,
  RoomFenceRun,
} from '../../../utils/roomCustomizationTypes';
import {
  getFenceStyleSpec,
  snapFenceVertexToNeighbors,
  updatePaintedFenceStroke,
} from '../../../utils/editor/fencePathSolver';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

interface ActiveFencePaintSession {
  pointerId: number;
  fenceId: string;
  styleId: FenceStyleId;
  elevationY: number;
  committedPoints: Array<{ x: number; y: number }>;
  lastSig: string;
}

export interface FenceBrushBridge {
  startFenceRun: (styleId: FenceStyleId, startPt: { x: number; y: number }, elevationY: number) => RoomFenceRun;
  updateFenceRunPoints: (fenceId: string, points: Array<{ x: number; y: number }>, coalesceUndo: boolean) => void;
  deleteFenceRun: (fenceId: string) => void;
  getExtra: () => RoomCustomizationExtra;
  getActiveFenceStyle: () => FenceStyleId;
  onPostPopped?: (x: number, y: number, elevY: number, colorHex: string, fenceId: string) => void;
  onSelectFence?: (fenceId: string) => void;
}

let activeFenceBridge: FenceBrushBridge | null = null;

export function setActiveFenceBrushBridge(bridge: FenceBrushBridge | null): void {
  activeFenceBridge = bridge;
}

export function getActiveFenceBrushBridge(): FenceBrushBridge | null {
  return activeFenceBridge;
}

/**
 * Paint-to-draw 60fps pointer controller for the 12 restaurant fence designs:
 * press and drag across the floor/patio/elevated slab to paint repeating fence bays live
 * with automatic corner/post/wall snapping and acoustic post-pop feedback!
 */
export function useFenceBrushDrag(params: {
  tableEditorMode: boolean;
  resolveSurfaceHit: (clientX: number, clientY: number) => { x: number; y: number; elevationY?: number };
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  onEditorDragUndoGroupChange?: (active: boolean) => void;
}) {
  const { tableEditorMode, resolveSurfaceHit, raycastPlaneAtClientRef, onEditorDragUndoGroupChange } = params;
  const sessionRef = useRef<ActiveFencePaintSession | null>(null);

  const startFencePointerDown = useCallback(
    (e: React.PointerEvent): boolean => {
      const bridge = activeFenceBridge;
      if (!tableEditorMode || e.button !== 0 || !bridge) return false;
      e.stopPropagation();
      e.preventDefault();

      const hit = resolveSurfaceHit(e.clientX, e.clientY);
      const elevY = hit.elevationY ?? 0;
      const extra = bridge.getExtra();
      const styleId = bridge.getActiveFenceStyle();
      const spec = getFenceStyleSpec(styleId);
      const snappedStart = snapFenceVertexToNeighbors({
        rawX: hit.x,
        rawY: hit.y,
        existingFences: extra.fences,
        wallPanels: extra.wallPanels,
        freeform: e.shiftKey,
        snapGrid: true,
      });

      onEditorDragUndoGroupChange?.(true);
      const startPt = { x: snappedStart.x, y: snappedStart.y };
      const created = bridge.startFenceRun(styleId, startPt, elevY);
      editorSoundFX.playPlace('WOOD', 0.85);
      bridge.onPostPopped?.(startPt.x, startPt.y, elevY, spec.accentHex, created.id);

      sessionRef.current = {
        pointerId: e.pointerId,
        fenceId: created.id,
        styleId,
        elevationY: elevY,
        committedPoints: [startPt],
        lastSig: `${startPt.x},${startPt.y}`,
      };
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore SVG capture error
      }
      return true;
    },
    [tableEditorMode, resolveSurfaceHit, onEditorDragUndoGroupChange]
  );

  const moveFencePointer = useCallback(
    (e: React.PointerEvent): boolean => {
      const s = sessionRef.current;
      const bridge = activeFenceBridge;
      if (!s || s.pointerId !== e.pointerId || !bridge) return false;
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        sessionRef.current = null;
        onEditorDragUndoGroupChange?.(false);
        return true;
      }

      const ptr =
        raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, s.elevationY) ??
        resolveSurfaceHit(e.clientX, e.clientY);
      const extra = bridge.getExtra();
      const spec = getFenceStyleSpec(s.styleId);
      const res = updatePaintedFenceStroke({
        committedPoints: s.committedPoints,
        rawX: ptr.x,
        rawY: ptr.y,
        bayWidth: spec.bayWidth,
        ignoreFenceId: s.fenceId,
        existingFences: extra.fences,
        wallPanels: extra.wallPanels,
        freeform: e.shiftKey,
      });

      s.committedPoints = res.nextCommitted;
      const sig = res.livePoints.map((p) => `${p.x},${p.y}`).join(';');
      if (sig !== s.lastSig) {
        s.lastSig = sig;
        bridge.updateFenceRunPoints(s.fenceId, res.livePoints, true);
        if (res.addedPost) {
          const tip = res.livePoints[res.livePoints.length - 1];
          editorSoundFX.playBrushStep('ADD');
          bridge.onPostPopped?.(tip.x, tip.y, s.elevationY, spec.accentHex, s.fenceId);
        }
      }
      return true;
    },
    [raycastPlaneAtClientRef, resolveSurfaceHit, onEditorDragUndoGroupChange]
  );

  const endFencePointer = useCallback(
    (e: React.PointerEvent): boolean => {
      const s = sessionRef.current;
      const bridge = activeFenceBridge;
      if (!s || s.pointerId !== e.pointerId) return false;
      sessionRef.current = null;
      onEditorDragUndoGroupChange?.(false);

      if (bridge) {
        const cur = bridge.getExtra().fences?.find((f) => f.id === s.fenceId);
        // If user merely single-clicked without dragging, give them a clean 1-bay segment automatically!
        if (cur && cur.points.length < 2) {
          const p0 = cur.points[0];
          const spec = getFenceStyleSpec(s.styleId);
          bridge.updateFenceRunPoints(
            s.fenceId,
            [p0, { x: p0.x + spec.bayWidth, y: p0.y }],
            true
          );
        }
        bridge.onSelectFence?.(s.fenceId);
      }
      return true;
    },
    [onEditorDragUndoGroupChange]
  );

  return {
    isPaintingFence: () => sessionRef.current !== null,
    startFencePointerDown,
    moveFencePointer,
    endFencePointer,
  };
}
