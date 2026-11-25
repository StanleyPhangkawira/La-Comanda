import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { RoomProjectionApi } from '../../diorama2d/perspective/RoomProjectionContext';
import type { RoomCustomProp } from '../../../utils/roomCustomizationTypes';
import { editorSoundFX } from '../../../utils/editor/editorSoundFx';

export type PropHandleKind = 'rotate' | 'scale';

interface PropHandleSession {
  pointerId: number;
  propId: string;
  kind: PropHandleKind;
  svgEl: SVGSVGElement | null;
  propX: number;
  propY: number;
  elevY: number;
  startAngle: number;
  startRotation: number;
  startDist: number;
  startScale: number;
  didMutate: boolean;
}

export interface UsePropHandleDragParams {
  roomSize: DioramaRoomSize;
  proj: RoomProjectionApi;
}

const ROTATE_DETENT_RAD = Math.PI / 12; // 15° crisp magnetic detents (45° multiples feel exact)
const PROP_SCALE_MIN = 0.7;
const PROP_SCALE_MAX = 1.45;

/**
 * Self-contained 60fps pointer controller for in-world diegetic Prop handles:
 * - Curved brass Rotation Arc (15° magnetic detents; Shift = smooth freeform)
 * - Corner Scale dot (0.7x .. 1.45x)
 */
export function usePropHandleDrag({ roomSize, proj }: UsePropHandleDragParams) {
  const sessionRef = useRef<PropHandleSession | null>(null);
  const lastDetentRef = useRef<number | null>(null);
  const [draggingPropId, setDraggingPropId] = useState<string | null>(null);
  const latestRef = useRef({ roomSize, proj });
  latestRef.current = { roomSize, proj };

  const clientToCanonOnPlane = useCallback(
    (clientX: number, clientY: number, svgEl: SVGSVGElement | null, elevY: number) => {
      const { roomSize: rs, proj: p } = latestRef.current;
      const hit = p.raycastPlaneAtClient?.(clientX, clientY, elevY);
      if (hit) return hit;
      if (svgEl) {
        const ctm = svgEl.getScreenCTM();
        if (ctm) {
          const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
          return p.unprojectFloorAtHeight(pt.x, pt.y, elevY, rs);
        }
      }
      return p.unprojectFloorAtHeight(clientX, clientY, elevY, rs);
    },
    []
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      const onUpdate = latestRef.current.proj.env.onUpdatePropTransform;
      if (!onUpdate) return;

      const ptr = clientToCanonOnPlane(e.clientX, e.clientY, s.svgEl, s.elevY);
      const dx = ptr.x - s.propX;
      const dy = ptr.y - s.propY;

      if (s.kind === 'rotate') {
        const curAngle = Math.atan2(-dy, dx);
        const delta = curAngle - s.startAngle;
        const rawRot = s.startRotation + delta;
        const nextRot = e.shiftKey
          ? +rawRot.toFixed(3)
          : +(Math.round(rawRot / ROTATE_DETENT_RAD) * ROTATE_DETENT_RAD).toFixed(3);
        if (!e.shiftKey && nextRot !== lastDetentRef.current) {
          lastDetentRef.current = nextRot;
          editorSoundFX.playSnapTick('GRID');
        }
        onUpdate(s.propId, { rotation: nextRot }, s.didMutate);
        s.didMutate = true;
        return;
      }

      const curDist = Math.max(12, Math.hypot(dx, dy));
      const ratio = curDist / Math.max(16, s.startDist);
      const rawScale = s.startScale * ratio;
      const snappedScale = e.shiftKey
        ? Math.round(rawScale * 100) / 100
        : Math.round(rawScale * 20) / 20;
      const nextScale = Math.max(PROP_SCALE_MIN, Math.min(PROP_SCALE_MAX, snappedScale));
      onUpdate(s.propId, { scale: nextScale }, s.didMutate);
      s.didMutate = true;
    };

    const onEnd = (e: PointerEvent) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      sessionRef.current = null;
      latestRef.current.proj.env.onDragUndoGroupChange?.(false);
      setDraggingPropId(null);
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

  const handlePropHandleStart = useCallback(
    (e: React.PointerEvent, prop: RoomCustomProp, kind: PropHandleKind) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      const svgEl = (e.currentTarget as SVGElement).ownerSVGElement;
      const elevY = Math.max(0, prop.surfaceElevationY ?? 0);
      const ptr = clientToCanonOnPlane(e.clientX, e.clientY, svgEl, elevY);
      const dx = ptr.x - prop.x;
      const dy = ptr.y - prop.y;
      sessionRef.current = {
        pointerId: e.pointerId,
        propId: prop.id,
        kind,
        svgEl,
        propX: prop.x,
        propY: prop.y,
        elevY,
        startAngle: Math.atan2(-dy, dx),
        startRotation: prop.rotation,
        startDist: Math.max(16, Math.hypot(dx, dy)),
        startScale: prop.scale,
        didMutate: false,
      };
      latestRef.current.proj.env.onDragUndoGroupChange?.(true);
      setDraggingPropId(prop.id);
    },
    [clientToCanonOnPlane]
  );

  return { draggingPropId, handlePropHandleStart };
}
