import React, { useCallback, useRef } from 'react';
import { CustomRoomLayout } from '../../../utils/customRoomLayout';
import {
  DioramaRoomSize,
  getRoomBounds,
} from '../../diorama2d/dioramaPerspective';
import type {
  BuildBrushKind,
  EditorPaintDeckRect,
} from '../../diorama2d/viewer/editor/editorToolTypes';
import type { ThreeEditorWallHit } from './threeEditorRaycaster';
import {
  computeLiveDeckDragRect,
  LiveDeckResizePayload,
  LiveDeckStartPayload,
  PaintDeckSession,
} from './editorDragSessionTypes';
import { getActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';
import { MIN_WALL_LENGTH } from '../../../utils/editor/wallFixtureAttachment';
import { getActiveFloorBuildLevelY } from '../../../utils/editor/upperFloorSculpt';
import { useFenceBrushDrag } from './useFenceBrushDrag';

interface SculptRoomSession {
  kind: 'SCULPT_ROOM';
  pointerId: number;
  mode: 'ADD' | 'CARVE';
  elevationY: number;
  didMutate: boolean;
}

interface PaintWallSession {
  kind: 'PAINT_WALL';
  pointerId: number;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
  bottomY: number;
  liveWallId: string | null;
}

type BuildBrushSession = PaintDeckSession | SculptRoomSession | PaintWallSession;

export interface UseBuildBrushDragParams {
  tableEditorMode: boolean;
  roomSize: DioramaRoomSize;
  customLayout: CustomRoomLayout | null;
  activeBuildBrush: BuildBrushKind;
  raycastWallAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number) => ThreeEditorWallHit | null) | null
  >;
  raycastPlaneAtClientRef?: React.RefObject<
    ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null
  >;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  resolveSurfaceHit?: (clientX: number, clientY: number) => { x: number; y: number; elevationY?: number };
  onEditorPaintDeckUpdate?: (rect: EditorPaintDeckRect | null, commit: boolean) => void;
  onEditorLiveDeckStart?: (payload: LiveDeckStartPayload) => string | null;
  onEditorLiveDeckResize?: (payload: LiveDeckResizePayload) => void;
  onEditorSculptRoomCell?: (
    canonX: number,
    canonY: number,
    mode: 'ADD' | 'CARVE',
    coalesceUndo: boolean,
    elevationY?: number
  ) => boolean;
  onEditorDragUndoGroupChange?: (active: boolean) => void;
}

/**
 * Dedicated pointer controller for BUILD mode brushes:
 * - Zero-hologram live press-drag sculpting for RAISED_DECK & SUNKEN_BAY (plus wall-click lofts)
 * - Press-drag wing painting for MEZZ_WING & ARCH_WING
 * - Smooth press-drag tile painting for ADD_ROOM & CARVE_ROOM freeform room shaping
 */
export function useBuildBrushDrag({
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
}: UseBuildBrushDragParams) {
  const sessionRef = useRef<BuildBrushSession | null>(null);
  const fenceDrag = useFenceBrushDrag({
    tableEditorMode,
    resolveSurfaceHit: resolveSurfaceHit ?? clientToCanonCoords,
    raycastPlaneAtClientRef,
    onEditorDragUndoGroupChange,
  });

  const startBuildPointerDown = useCallback(
    (e: React.PointerEvent): boolean => {
      if (!tableEditorMode || e.button !== 0) {
        return false;
      }
      if (activeBuildBrush === 'FENCE') {
        return fenceDrag.startFencePointerDown(e);
      }
      e.stopPropagation();
      e.preventDefault();

      if (
        activeBuildBrush === 'ADD_ROOM' ||
        activeBuildBrush === 'CARVE_ROOM' ||
        activeBuildBrush === 'FREE_FLOOR'
      ) {
        const mode: 'ADD' | 'CARVE' = activeBuildBrush === 'CARVE_ROOM' ? 'CARVE' : 'ADD';
        let sculptElevY = getActiveFloorBuildLevelY();

        if (mode === 'ADD') {
          // Clicking directly on a wall starts painting a custom-shaped upper floor at that exact wall height
          const wallHit = raycastWallAtClientRef?.current?.(e.clientX, e.clientY) ?? null;
          if (wallHit && wallHit.elevationY >= 32) {
            sculptElevY = wallHit.elevationY;
          }
        } else {
          // In Carve mode, automatically target whichever floor level the cursor is pointing at!
          const surfHit = resolveSurfaceHit?.(e.clientX, e.clientY);
          if (surfHit && typeof surfHit.elevationY === 'number' && surfHit.elevationY > 16) {
            sculptElevY = surfHit.elevationY;
          }
        }

        const ptr =
          sculptElevY !== 0
            ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, sculptElevY) ??
              clientToCanonCoords(e.clientX, e.clientY)
            : clientToCanonCoords(e.clientX, e.clientY);
        onEditorDragUndoGroupChange?.(true);
        const changed = Boolean(onEditorSculptRoomCell?.(ptr.x, ptr.y, mode, false, sculptElevY));
        sessionRef.current = {
          kind: 'SCULPT_ROOM',
          pointerId: e.pointerId,
          mode,
          elevationY: sculptElevY,
          didMutate: changed,
        };
        try {
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore capture errors on SVG nodes
        }
        return true;
      }

      if (activeBuildBrush === 'WINDOW' || activeBuildBrush === 'ARCHWAY') {
        const wallHit = raycastWallAtClientRef?.current?.(e.clientX, e.clientY) ?? null;
        const bridge = getActiveWallPanelBridge();
        if (wallHit?.wallPanelId && bridge?.carveWallOpeningAt) {
          bridge.carveWallOpeningAt(
            wallHit.wallPanelId,
            wallHit.canonX,
            wallHit.canonY,
            wallHit.rawElevationY ?? wallHit.elevationY,
            activeBuildBrush
          );
          return true;
        }
        return false;
      }

      if (activeBuildBrush === 'WALL') {
        // Build walls right onto whichever floor surface the cursor points at (1F, 2F, 3F...)
        const surfHit = resolveSurfaceHit?.(e.clientX, e.clientY);
        const bottomY = Math.max(0, Math.round(surfHit?.elevationY ?? 0));
        const ptr = surfHit
          ? { x: surfHit.x, y: surfHit.y }
          : clientToCanonCoords(e.clientX, e.clientY);
        const snap = (v: number) => (e.shiftKey ? Math.round(v) : Math.round(v / 16) * 16);
        const sx = snap(ptr.x);
        const sy = snap(ptr.y);
        const bridge = getActiveWallPanelBridge();
        let liveWallId: string | null = null;
        if (bridge?.addWallPanel) {
          onEditorDragUndoGroupChange?.(true);
          const created = bridge.addWallPanel({
            x: sx,
            y: sy,
            length: MIN_WALL_LENGTH,
            rotationY: 0,
            bottomY,
          });
          liveWallId = created.id;
        }
        sessionRef.current = {
          kind: 'PAINT_WALL',
          pointerId: e.pointerId,
          startX: sx,
          startY: sy,
          currX: sx,
          currY: sy,
          bottomY,
          liveWallId,
        };
        try {
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore capture errors on SVG nodes
        }
        if (!liveWallId) {
          onEditorPaintDeckUpdate?.(
            { startX: sx, startY: sy, currX: sx, currY: sy, brush: 'WALL' },
            false
          );
        }
        return true;
      }

      const b = getRoomBounds(roomSize, customLayout);
      const isLiveSculptBrush =
        activeBuildBrush === 'RAISED_DECK' || activeBuildBrush === 'SUNKEN_BAY';
      const wallHit =
        activeBuildBrush === 'RAISED_DECK'
          ? raycastWallAtClientRef?.current?.(e.clientX, e.clientY) ?? null
          : null;
      const ptr = wallHit
        ? { x: wallHit.canonX, y: wallHit.canonY }
        : clientToCanonCoords(e.clientX, e.clientY);
      const elevY = wallHit
        ? wallHit.elevationY
        : activeBuildBrush === 'SUNKEN_BAY'
        ? -24
        : 28;

      const initSession: PaintDeckSession = {
        kind: 'PAINT_DECK',
        pointerId: e.pointerId,
        startX: ptr.x,
        startY: ptr.y,
        currX: ptr.x,
        currY: ptr.y,
        liveZoneId: null,
        anchorWall: wallHit?.wall ?? null,
        elevationY: wallHit ? wallHit.elevationY : 0,
        roomLeftX: b.canonLeftX,
        roomRightX: b.canonRightX,
        roomTopY: b.canonTopY,
        roomBotY: b.canonBotY,
      };

      if (isLiveSculptBrush && onEditorLiveDeckStart) {
        onEditorDragUndoGroupChange?.(true);
        const initRect = computeLiveDeckDragRect(initSession);
        initSession.liveZoneId = onEditorLiveDeckStart({
          x: initRect.x,
          y: initRect.y,
          w: initRect.w,
          d: initRect.d,
          elevationOverride: elevY,
          anchorWall: wallHit?.wall ?? null,
        });
      }

      sessionRef.current = initSession;
      try {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors on SVG nodes
      }
      if (!initSession.liveZoneId) {
        onEditorPaintDeckUpdate?.(
          { startX: ptr.x, startY: ptr.y, currX: ptr.x, currY: ptr.y },
          false
        );
      }
      return true;
    },
    [
      tableEditorMode,
      activeBuildBrush,
      roomSize,
      customLayout,
      clientToCanonCoords,
      raycastWallAtClientRef,
      onEditorSculptRoomCell,
      onEditorLiveDeckStart,
      onEditorPaintDeckUpdate,
      onEditorDragUndoGroupChange,
      fenceDrag.startFencePointerDown,
    ]
  );

  const finalizeBuildSession = useCallback(
    (s: BuildBrushSession) => {
      onEditorDragUndoGroupChange?.(false);
      if (s.kind === 'SCULPT_ROOM') return;
      if (s.kind === 'PAINT_WALL') {
        if (!s.liveWallId) {
          onEditorPaintDeckUpdate?.(
            { startX: s.startX, startY: s.startY, currX: s.currX, currY: s.currY, brush: 'WALL' },
            true
          );
        }
        return;
      }
      if (s.liveZoneId && onEditorLiveDeckResize) {
        const rect = computeLiveDeckDragRect(s);
        onEditorLiveDeckResize({ zoneId: s.liveZoneId, ...rect, commit: true });
      } else {
        onEditorPaintDeckUpdate?.(
          { startX: s.startX, startY: s.startY, currX: s.currX, currY: s.currY },
          true
        );
      }
    },
    [onEditorLiveDeckResize, onEditorPaintDeckUpdate, onEditorDragUndoGroupChange]
  );

  const handleBuildPointerMove = useCallback(
    (e: React.PointerEvent): boolean => {
      if (fenceDrag.moveFencePointer(e)) return true;
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return false;

      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        sessionRef.current = null;
        finalizeBuildSession(s);
        return true;
      }

      if (s.kind === 'SCULPT_ROOM') {
        const ptr =
          s.elevationY !== 0
            ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, s.elevationY) ??
              clientToCanonCoords(e.clientX, e.clientY)
            : clientToCanonCoords(e.clientX, e.clientY);
        const changed = Boolean(
          onEditorSculptRoomCell?.(ptr.x, ptr.y, s.mode, s.didMutate, s.elevationY)
        );
        if (changed) s.didMutate = true;
        return true;
      }

      if (s.kind === 'PAINT_WALL') {
        const ptr =
          s.bottomY > 0
            ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, s.bottomY) ??
              clientToCanonCoords(e.clientX, e.clientY)
            : clientToCanonCoords(e.clientX, e.clientY);
        const snap = (v: number) => (e.shiftKey ? Math.round(v) : Math.round(v / 16) * 16);
        const cx = snap(ptr.x);
        const cy = snap(ptr.y);
        s.currX = cx;
        s.currY = cy;
        const bridge = getActiveWallPanelBridge();
        if (s.liveWallId && bridge?.updateWallPanel) {
          const dx = cx - s.startX;
          const dy = cy - s.startY;
          const dist = Math.hypot(dx, dy);
          if (dist >= 12) {
            const rawAngle = Math.atan2(-dy, dx);
            const rotY = e.shiftKey
              ? rawAngle
              : Math.round(rawAngle / (Math.PI / 4)) * (Math.PI / 4);
            const tx = Math.cos(rotY);
            const ty = -Math.sin(rotY);
            const len = Math.max(MIN_WALL_LENGTH, Math.round(dist));
            bridge.updateWallPanel(
              s.liveWallId,
              {
                x: Math.round(s.startX + tx * len * 0.5),
                y: Math.round(s.startY + ty * len * 0.5),
                length: len,
                rotationY: rotY,
              },
              true
            );
          }
          return true;
        }
        onEditorPaintDeckUpdate?.(
          { startX: s.startX, startY: s.startY, currX: cx, currY: cy, brush: 'WALL' },
          false
        );
        return true;
      }

      const ptr =
        s.elevationY > 0
          ? raycastPlaneAtClientRef?.current?.(e.clientX, e.clientY, s.elevationY) ??
            clientToCanonCoords(e.clientX, e.clientY)
          : clientToCanonCoords(e.clientX, e.clientY);
      s.currX = ptr.x;
      s.currY = ptr.y;
      if (s.liveZoneId && onEditorLiveDeckResize) {
        const rect = computeLiveDeckDragRect(s);
        onEditorLiveDeckResize({ zoneId: s.liveZoneId, ...rect, commit: false });
      } else {
        onEditorPaintDeckUpdate?.(
          { startX: s.startX, startY: s.startY, currX: ptr.x, currY: ptr.y },
          false
        );
      }
      return true;
    },
    [
      clientToCanonCoords,
      raycastPlaneAtClientRef,
      onEditorSculptRoomCell,
      onEditorLiveDeckResize,
      onEditorPaintDeckUpdate,
      finalizeBuildSession,
      fenceDrag.moveFencePointer,
    ]
  );

  const handleBuildPointerEnd = useCallback(
    (e: React.PointerEvent): boolean => {
      if (fenceDrag.endFencePointer(e)) return true;
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return false;
      sessionRef.current = null;
      finalizeBuildSession(s);
      return true;
    },
    [finalizeBuildSession, fenceDrag.endFencePointer]
  );

  return {
    isActiveBuildDrag: () => sessionRef.current !== null || fenceDrag.isPaintingFence(),
    startBuildPointerDown,
    handleBuildPointerMove,
    handleBuildPointerEnd,
  };
}
