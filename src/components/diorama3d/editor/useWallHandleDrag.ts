import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { RoomProjectionApi } from '../../diorama2d/perspective/RoomProjectionContext';
import type { RoomCustomizationExtra, RoomWallPanel } from '../../../utils/roomCustomizationTypes';
import {
  resizeWallPanelByHandle,
  resolveWallPanelEndpoints,
  seedDefaultWallPanels,
  WallResizeHandle,
} from '../../../utils/editor/wallFixtureAttachment';
import type { WallOpeningHandle } from '../../../utils/editor/wallOpeningSolver';
import { snapWallEndpointToNeighbors } from '../../../utils/editor/editorSmartSnap';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';
import { getActiveWallPanelBridge } from '../../diorama2d/viewer/editor/useWallPanelActions';

interface WallHandleSession {
  kind: 'WALL';
  pointerId: number;
  wallId: string;
  handle: WallResizeHandle;
  svgEl: SVGSVGElement | null;
  startClientY: number;
  startPanel: RoomWallPanel;
  lastAppliedDelta: number;
  didMutate: boolean;
}

interface WallOpeningEdgeSession {
  kind: 'OPENING';
  pointerId: number;
  wallId: string;
  openingId: string;
  handle: WallOpeningHandle;
  svgEl: SVGSVGElement | null;
  panel: RoomWallPanel;
  seedAlong: number;
  seedLocalY: number;
  moveOffset?: { dAlong: number; dLocalY: number };
  lastSig: string;
  didMutate: boolean;
}

type ActiveWallDragSession = WallHandleSession | WallOpeningEdgeSession;

export interface UseWallHandleDragParams {
  roomSize: DioramaRoomSize;
  extra: RoomCustomizationExtra | null;
  proj: RoomProjectionApi;
}

const WALL_WORKSPACE_MARGIN = 3600;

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
  const sessionRef = useRef<ActiveWallDragSession | null>(null);
  const lastSnapKeyRef = useRef<string>('');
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

  const unprojectClientToWallLocal = useCallback(
    (
      clientX: number,
      clientY: number,
      svgEl: SVGSVGElement | null,
      panel: RoomWallPanel,
      seedAlong: number,
      seedLocalY: number
    ): { along: number; localY: number } => {
      const { roomSize: rs, proj: p } = latestRef.current;
      let targetSvgX = clientX;
      let targetSvgY = clientY;
      if (svgEl) {
        const ctm = svgEl.getScreenCTM();
        if (ctm) {
          const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
          targetSvgX = pt.x;
          targetSvgY = pt.y;
        }
      }
      const { tx, ty } = resolveWallPanelEndpoints(panel);
      const evalPt = (a: number, ly: number) =>
        p.projectFloorAtHeight(panel.x + tx * a, panel.y + ty * a, panel.bottomY + ly, rs);

      let along = seedAlong;
      let localY = seedLocalY;
      for (let iter = 0; iter < 3; iter++) {
        const p0 = evalPt(along, localY);
        const errX = targetSvgX - p0.x;
        const errY = targetSvgY - p0.y;
        if (Math.abs(errX) < 0.08 && Math.abs(errY) < 0.08) break;

        const pA = evalPt(along + 4, localY);
        const pH = evalPt(along, localY + 4);
        const dAx = (pA.x - p0.x) * 0.25;
        const dAy = (pA.y - p0.y) * 0.25;
        const dHx = (pH.x - p0.x) * 0.25;
        const dHy = (pH.y - p0.y) * 0.25;
        const det = dAx * dHy - dAy * dHx;
        if (Math.abs(det) < 1e-5) break;
        along += (errX * dHy - errY * dHx) / det;
        localY += (dAx * errY - dAy * errX) / det;
      }
      return { along, localY };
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

      if (s.kind === 'OPENING') {
        const wallPt = unprojectClientToWallLocal(
          e.clientX,
          e.clientY,
          s.svgEl,
          s.panel,
          s.seedAlong,
          s.seedLocalY
        );
        s.seedAlong = wallPt.along;
        s.seedLocalY = wallPt.localY;
        const sig = `${Math.round(wallPt.along / 8)}:${Math.round(wallPt.localY / 8)}`;
        if (sig !== s.lastSig) {
          s.lastSig = sig;
          editorSoundFX.playSnapTick('GRID');
        }
        bridge.resizeWallOpening?.(
          s.wallId,
          s.openingId,
          s.handle,
          wallPt.along,
          wallPt.localY,
          {
            snapStep,
            coalesceUndo: s.didMutate,
            moveOffset: s.moveOffset,
          }
        );
        s.didMutate = true;
        return;
      }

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
      const curPanels = latestRef.current.extra?.wallPanels ?? [];
      const b = latestRef.current.proj.getRoomBounds(latestRef.current.roomSize);
      const targetPt =
        s.handle === 'left' || s.handle === 'right'
          ? snapWallEndpointToNeighbors({
              ignoreWallId: s.wallId,
              rawX: ptr.x,
              rawY: ptr.y,
              wallPanels: curPanels,
              roomBounds: {
                leftX: b.canonLeftX,
                rightX: b.canonRightX,
                topY: b.canonTopY,
                botY: b.canonBotY,
              },
              freeform: e.shiftKey,
              snapStep,
            })
          : { x: snap(ptr.x), y: snap(ptr.y), snappedKind: null };
      if (targetPt.snappedKind) {
        const snapKey = `${targetPt.snappedKind}:${targetPt.x},${targetPt.y}`;
        if (snapKey !== lastSnapKeyRef.current) {
          lastSnapKeyRef.current = snapKey;
          editorSoundFX.playSnapTick('JOIN');
        }
      } else {
        lastSnapKeyRef.current = '';
      }
      bridge.resizeWallPanel(
        s.wallId,
        s.handle,
        { x: targetPt.x, y: targetPt.y },
        { snapStep: 0, coalesceUndo: s.didMutate }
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
  }, [clientToCanonOnPlane, unprojectClientToWallLocal]);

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
        kind: 'WALL',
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

  const handleOpeningEdgeStart = useCallback(
    (
      e: React.PointerEvent,
      wallId: string,
      openingId: string,
      handle: WallOpeningHandle
    ) => {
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
      const opening = panel?.openings?.find((o) => o.id === openingId);
      if (!panel || !opening) return;
      e.stopPropagation();
      e.preventDefault();
      const svgEl = (e.currentTarget as SVGElement).ownerSVGElement;
      const initAlong =
        handle === 'left'
          ? opening.offsetAlong - opening.width * 0.5
          : handle === 'right'
          ? opening.offsetAlong + opening.width * 0.5
          : opening.offsetAlong;
      const initLocalY =
        handle === 'top'
          ? opening.sillY + opening.height
          : handle === 'bottom'
          ? opening.sillY
          : opening.sillY + opening.height * 0.5;
      const startPt = unprojectClientToWallLocal(
        e.clientX,
        e.clientY,
        svgEl,
        panel,
        initAlong,
        initLocalY
      );
      sessionRef.current = {
        kind: 'OPENING',
        pointerId: e.pointerId,
        wallId,
        openingId,
        handle,
        svgEl,
        panel: { ...panel },
        seedAlong: startPt.along,
        seedLocalY: startPt.localY,
        moveOffset:
          handle === 'move'
            ? {
                dAlong: startPt.along - opening.offsetAlong,
                dLocalY: startPt.localY - (opening.sillY + opening.height * 0.5),
              }
            : undefined,
        lastSig: '',
        didMutate: false,
      };
      getActiveWallPanelBridge()?.setDragUndoGroup?.(true);
      setDraggingWallId(wallId);
    },
    [unprojectClientToWallLocal]
  );

  const handleRemoveOpening = useCallback((wallId: string, openingId: string) => {
    getActiveWallPanelBridge()?.removeWallOpening?.(wallId, openingId);
  }, []);

  return {
    draggingWallId,
    handleWallHandleStart,
    handleOpeningEdgeStart,
    handleRemoveOpening,
  };
}
