import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { RoomProjectionApi } from '../../diorama2d/perspective/RoomProjectionContext';
import type { RoomCustomizationExtra, RoomWallPanel } from '../../../utils/roomCustomizationTypes';
import {
  resizeWallPanelByHandle,
  seedDefaultWallPanels,
  WallResizeHandle,
} from '../../../utils/editor/wallFixtureAttachment';
import { getActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';

interface WallHandleSession {
  pointerId: number;
  wallId: string;
  handle: WallResizeHandle;
  svgEl: SVGSVGElement | null;
  startClientY: number;
  startPanel: RoomWallPanel;
  lastAppliedDelta: number;
  didMutate: boolean;
}

export interface UseWallHandleDragParams {
  roomSize: DioramaRoomSize;
  extra: RoomCustomizationExtra | null;
  proj: RoomProjectionApi;
}

const WALL_WORKSPACE_MARGIN = 1200;

function clampWallCanonPoint(
  pt: { x: number; y: number },
  b: { canonLeftX: number; canonRightX: number; canonTopY: number; canonBotY: number }
): { x: number; y: number } {
  return {
    x: Math.max(b.canonLeftX - WALL_WORKSPACE_MARGIN, Math.min(b.canonRightX + WALL_WORKSPACE_MARGIN, pt.x)),
    y: Math.max(b.canonTopY - WALL_WORKSPACE_MARGIN, Math.min(b.canonBotY + WALL_WORKSPACE_MARGIN, pt.y)),
  };
}

/**
 * Self-contained 60fps pointer drag controller for 4-way `WALL_PANEL` resize pills
 * (`left` / `right` endpoint length, `top` height, `bottom` elevation).
 */
export function useWallHandleDrag({ roomSize, extra, proj }: UseWallHandleDragParams) {
  const sessionRef = useRef<WallHandleSession | null>(null);
  const [draggingWallId, setDraggingWallId] = useState<string | null>(null);

  const latestRef = useRef({ roomSize, extra, proj });
  latestRef.current = { roomSize, extra, proj };

  const clientToCanonOnPlane = useCallback(
    (clientX: number, clientY: number, svgEl: SVGSVGElement | null, planeY: number) => {
      const { roomSize: rs, proj: p } = latestRef.current;
      const b = p.getRoomBounds(rs);
      const planeHit = p.raycastPlaneAtClient?.(clientX, clientY, planeY);
      if (planeHit) return clampWallCanonPoint(planeHit, b);
      if (svgEl) {
        const ctm = svgEl.getScreenCTM();
        if (ctm) {
          const inv = ctm.inverse();
          const pt = new DOMPoint(clientX, clientY).matrixTransform(inv);
          return clampWallCanonPoint(p.unprojectFloorAtHeight(pt.x, pt.y, planeY, rs), b);
        }
      }
      return clampWallCanonPoint(p.unprojectFloorAtHeight(clientX, clientY, planeY, rs), b);
    },
    []
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      const bridge = getActiveWallPanelBridge();
      if (!bridge) return;

      const snapStep = e.shiftKey ? 0 : 16;
      const snap = (v: number) =>
        snapStep > 1 ? Math.round(v / snapStep) * snapStep : Math.round(v);

      if (s.handle === 'top' || s.handle === 'bottom') {
        const dyPx = s.startClientY - e.clientY;
        const targetDelta = snap(dyPx * 2.4);
        const stepDelta = targetDelta - s.lastAppliedDelta;
        if (stepDelta !== 0) {
          s.lastAppliedDelta = targetDelta;
          const curPanels = latestRef.current.extra?.wallPanels;
          const curPanel = curPanels?.find((w) => w.id === s.wallId) ?? s.startPanel;
          const desired = resizeWallPanelByHandle(s.startPanel, s.handle, targetDelta, snapStep);
          const actualDelta =
            s.handle === 'top'
              ? desired.height - curPanel.height
              : desired.bottomY - curPanel.bottomY;
          if (actualDelta !== 0) {
            bridge.resizeWallPanel(s.wallId, s.handle, actualDelta, {
              snapStep: 0,
              coalesceUndo: s.didMutate,
            });
            s.didMutate = true;
          }
        }
        return;
      }

      const midY = s.startPanel.bottomY + Math.min(220, s.startPanel.height * 0.5);
      const ptr = clientToCanonOnPlane(e.clientX, e.clientY, s.svgEl, midY);
      bridge.resizeWallPanel(
        s.wallId,
        s.handle,
        { x: snap(ptr.x), y: snap(ptr.y) },
        { snapStep, coalesceUndo: s.didMutate }
      );
      s.didMutate = true;
    };

    const onEnd = (e: PointerEvent) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      sessionRef.current = null;
      getActiveWallPanelBridge()?.setDragUndoGroup?.(false);
      setDraggingWallId(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [clientToCanonOnPlane]);

  const handleWallHandleStart = useCallback(
    (e: React.PointerEvent, wallId: string, handle: WallResizeHandle) => {
      if (e.button !== 0) return;
      const { roomSize: rs, extra: ex, proj: p } = latestRef.current;
      const b = p.getRoomBounds(rs);
      const panels =
        ex?.wallPanels !== undefined
          ? ex.wallPanels
          : seedDefaultWallPanels({
              leftX: b.canonLeftX,
              rightX: b.canonRightX,
              topY: b.canonTopY,
              botY: b.canonBotY,
            });
      const panel = panels.find((w) => w.id === wallId);
      if (!panel) return;
      e.stopPropagation();
      e.preventDefault();
      sessionRef.current = {
        pointerId: e.pointerId,
        wallId,
        handle,
        svgEl: (e.currentTarget as SVGElement).ownerSVGElement,
        startClientY: e.clientY,
        startPanel: { ...panel },
        lastAppliedDelta: 0,
        didMutate: false,
      };
      getActiveWallPanelBridge()?.setDragUndoGroup?.(true);
      setDraggingWallId(wallId);
    },
    []
  );

  return { draggingWallId, handleWallHandleStart };
}
