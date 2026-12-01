import React, { useRef } from 'react';
import type { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import type { RoomFenceRun } from '../../../utils/roomCustomizationTypes';
import type { EditorHoverArrow3DSpec } from '../../diorama3d/editor/editorHoverArrows3D';
import { getActiveFenceBrushBridge } from '../../diorama3d/editor/useFenceBrushDrag';

export interface DioramaFenceHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  fence: RoomFenceRun;
  onSetHoverArrow3D?: (spec: EditorHoverArrow3DSpec | null) => void;
}

/**
 * Hover-only endpoint extend/shorten drag zones for a selected `RoomFenceRun`:
 * - Hovering either end of the fence hides the OS cursor and shows a cursor-following 3D arrow
 *   pointing outward along the fence run.
 * - Dragging extends or shortens the fence endpoint live at 60fps.
 */
export const DioramaFenceHandlesOverlaySVG: React.FC<DioramaFenceHandlesOverlaySVGProps> = ({
  roomSize,
  fence,
  onSetHoverArrow3D,
}) => {
  const proj = useRoomProjection();
  const dragRef = useRef<{
    endIdx: number;
    startPoints: Array<{ x: number; y: number }>;
    didMutate: boolean;
  } | null>(null);

  if (fence.points.length < 2) return null;

  const first = fence.points[0];
  const second = fence.points[1];
  const last = fence.points[fence.points.length - 1];
  const prevLast = fence.points[fence.points.length - 2];
  const elevY = fence.elevationY ?? 0;

  const startDx = first.x - second.x;
  const startDy = first.y - second.y;
  const startLen = Math.hypot(startDx, startDy) || 1;

  const endDx = last.x - prevLast.x;
  const endDy = last.y - prevLast.y;
  const endLen = Math.hypot(endDx, endDy) || 1;

  const ptStart = proj.projectFloorAtHeight(first.x, first.y, elevY + 22, roomSize);
  const ptEnd = proj.projectFloorAtHeight(last.x, last.y, elevY + 22, roomSize);

  const startEndDrag = (e: React.PointerEvent, endIdx: number) => {
    if (e.button !== 0) return;
    const bridge = getActiveFenceBrushBridge();
    if (!bridge) return;
    e.stopPropagation();
    e.preventDefault();
    proj.env.onDragUndoGroupChange?.(true);
    dragRef.current = {
      endIdx,
      startPoints: fence.points.map((p) => ({ ...p })),
      didMutate: false,
    };

    const onMove = (mv: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const hit = proj.env.raycastPlaneAtClient?.(mv.clientX, mv.clientY, elevY);
      if (!hit) return;
      const snappedX = mv.shiftKey ? Math.round(hit.x) : Math.round(hit.x / 16) * 16;
      const snappedY = mv.shiftKey ? Math.round(hit.y) : Math.round(hit.y / 16) * 16;
      const nextPts = cur.startPoints.map((p, i) =>
        i === cur.endIdx ? { x: snappedX, y: snappedY } : p
      );
      bridge.updateFenceRunPoints(fence.id, nextPts, cur.didMutate);
      cur.didMutate = true;
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dragRef.current = null;
      proj.env.onDragUndoGroupChange?.(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const ends = [
    {
      key: 'start',
      idx: 0,
      pt: ptStart,
      arrowSpec: {
        kind: 'arrow' as const,
        canonX: first.x + (startDx / startLen) * 14,
        canonY: first.y + (startDy / startLen) * 14,
        elevY: elevY + 22,
        dirX: startDx / startLen,
        dirY: 0,
        dirZ: startDy / startLen,
      },
    },
    {
      key: 'end',
      idx: fence.points.length - 1,
      pt: ptEnd,
      arrowSpec: {
        kind: 'arrow' as const,
        canonX: last.x + (endDx / endLen) * 14,
        canonY: last.y + (endDy / endLen) * 14,
        elevY: elevY + 22,
        dirX: endDx / endLen,
        dirY: 0,
        dirZ: endDy / endLen,
      },
    },
  ];

  return (
    <g data-fence-handles="true">
      {ends.map((h) => (
        <g
          key={`fence-end-${fence.id}-${h.key}`}
          style={{ cursor: 'none' }}
          data-diorama-interactive="true"
          onPointerEnter={() => onSetHoverArrow3D?.(h.arrowSpec)}
          onPointerLeave={() => onSetHoverArrow3D?.(null)}
          onPointerDown={(e) => startEndDrag(e, h.idx)}
          onClick={(e) => e.stopPropagation()}
        >
          <title>Drag to extend or shorten fence</title>
          <circle cx={h.pt.x} cy={h.pt.y} r="22" fill="transparent" />
        </g>
      ))}
    </g>
  );
};
