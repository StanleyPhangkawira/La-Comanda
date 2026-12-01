import React, { useRef } from 'react';
import type { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import type { RoomStaircase } from '../../../utils/roomCustomizationTypes';
import { Editor3DCursorKind, getEditor3DCursor } from '../../../utils/editor/editorCursors3D';
import type { EditorHoverArrow3DSpec } from '../../diorama3d/editor/editorHoverArrows3D';
import { buildHoverTrapezoidZones } from './hoverZoneTrapezoids';

export type StairResizeHandle = 'widthL' | 'widthR' | 'runF' | 'runB' | 'top' | 'bottom';

export interface DioramaStairHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  stair: RoomStaircase;
  onUpdateStaircase: (
    stairId: string,
    patch: Partial<RoomStaircase>,
    coalesceUndo?: boolean
  ) => void;
  onSetHoverArrow3D?: (spec: EditorHoverArrow3DSpec | null) => void;
}

/**
 * Edge-drag resize & vertical elevation handles for a selected `RoomStaircase`:
 * - Drag left/right edges to expand width
 * - Drag front/back edges to expand runLength
 * - Drag top/bottom edges to move topY / bottomY up & down like a wall
 * - Renders zero resting pills; shows directional arrow hover cursors only on hover.
 */
export const DioramaStairHandlesOverlaySVG: React.FC<DioramaStairHandlesOverlaySVGProps> = ({
  roomSize,
  stair,
  onUpdateStaircase,
  onSetHoverArrow3D,
}) => {
  const proj = useRoomProjection();
  const dragRef = useRef<{
    handle: StairResizeHandle;
    startClientX: number;
    startClientY: number;
    startStair: RoomStaircase;
    didMutate: boolean;
  } | null>(null);

  const cos = Math.cos(stair.rotationY);
  const sin = Math.sin(stair.rotationY);
  const halfW = stair.width * 0.5;
  const halfR = stair.run * 0.5;
  const midY = (stair.bottomY + stair.topY) * 0.5;

  // Local axes in canonical floor space
  const rightX = cos;
  const rightY = sin;
  const fwdX = -sin;
  const fwdY = cos;

  const sBL = proj.projectFloorAtHeight(
    stair.x - rightX * halfW + fwdX * halfR,
    stair.y - rightY * halfW + fwdY * halfR,
    stair.bottomY + 8,
    roomSize
  );
  const sBR = proj.projectFloorAtHeight(
    stair.x + rightX * halfW + fwdX * halfR,
    stair.y + rightY * halfW + fwdY * halfR,
    stair.bottomY + 8,
    roomSize
  );
  const sTR = proj.projectFloorAtHeight(
    stair.x + rightX * halfW - fwdX * halfR,
    stair.y + rightY * halfW - fwdY * halfR,
    stair.topY,
    roomSize
  );
  const sTL = proj.projectFloorAtHeight(
    stair.x - rightX * halfW - fwdX * halfR,
    stair.y - rightY * halfW - fwdY * halfR,
    stair.topY,
    roomSize
  );
  const stairZones = buildHoverTrapezoidZones(sBL, sBR, sTR, sTL, 16, 20);
  const ptTop = proj.projectFloorAtHeight(stair.x, stair.y, stair.topY + 14, roomSize);
  const ptBot = proj.projectFloorAtHeight(stair.x, stair.y, Math.max(6, stair.bottomY), roomSize);

  const startHandleDrag = (e: React.PointerEvent, handle: StairResizeHandle) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    proj.env.onDragUndoGroupChange?.(true);
    dragRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startStair: { ...stair },
      didMutate: false,
    };

    const onMove = (mv: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dxPx = mv.clientX - cur.startClientX;
      const dyPx = mv.clientY - cur.startClientY;
      const s = cur.startStair;
      const patch: Partial<RoomStaircase> = {};

      if (cur.handle === 'widthL' || cur.handle === 'widthR') {
        const sign = cur.handle === 'widthR' ? 1 : -1;
        const delta = Math.round((dxPx * sign * 1.4) / 8) * 8;
        patch.width = Math.max(48, Math.min(260, s.width + delta));
      } else if (cur.handle === 'runF' || cur.handle === 'runB') {
        const sign = cur.handle === 'runF' ? 1 : -1;
        const delta = Math.round((dyPx * sign * 1.4) / 8) * 8;
        patch.run = Math.max(64, Math.min(340, s.run + delta));
      } else if (cur.handle === 'top') {
        const delta = Math.round((-dyPx * 1.3) / 16) * 16;
        patch.topY = Math.max(s.bottomY + 48, Math.min(448, s.topY + delta));
      } else if (cur.handle === 'bottom') {
        const delta = Math.round((-dyPx * 1.3) / 16) * 16;
        const nextBot = Math.max(0, Math.min(s.topY - 48, s.bottomY + delta));
        patch.bottomY = nextBot;
      }

      onUpdateStaircase(s.id, patch, cur.didMutate);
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

  const edgeZones: Array<{
    id: StairResizeHandle;
    pts: string;
    arrowSpec: EditorHoverArrow3DSpec;
    title: string;
  }> = [
    {
      id: 'widthL',
      pts: stairZones.leftPts,
      arrowSpec: { kind: 'arrow', canonX: stair.x - rightX * (halfW + 12), canonY: stair.y - rightY * (halfW + 12), elevY: midY, dirX: -rightX, dirY: 0, dirZ: -rightY },
      title: 'Drag to expand stair width',
    },
    {
      id: 'widthR',
      pts: stairZones.rightPts,
      arrowSpec: { kind: 'arrow', canonX: stair.x + rightX * (halfW + 12), canonY: stair.y + rightY * (halfW + 12), elevY: midY, dirX: rightX, dirY: 0, dirZ: rightY },
      title: 'Drag to expand stair width',
    },
    {
      id: 'runF',
      pts: stairZones.bottomPts,
      arrowSpec: { kind: 'arrow', canonX: stair.x + fwdX * (halfR + 12), canonY: stair.y + fwdY * (halfR + 12), elevY: stair.bottomY + 12, dirX: fwdX, dirY: 0, dirZ: fwdY },
      title: 'Drag to expand stair length',
    },
    {
      id: 'runB',
      pts: stairZones.topPts,
      arrowSpec: { kind: 'arrow', canonX: stair.x - fwdX * (halfR + 12), canonY: stair.y - fwdY * (halfR + 12), elevY: stair.topY, dirX: -fwdX, dirY: 0, dirZ: -fwdY },
      title: 'Drag to expand stair length',
    },
  ];

  const elevHandles: Array<{
    id: StairResizeHandle;
    pt: { x: number; y: number };
    arrowSpec: EditorHoverArrow3DSpec;
    title: string;
  }> = [
    {
      id: 'top',
      pt: ptTop,
      arrowSpec: { kind: 'arrow', canonX: stair.x, canonY: stair.y, elevY: stair.topY + 14, dirX: 0, dirY: 1, dirZ: 0 },
      title: 'Drag up/down to adjust top height',
    },
    {
      id: 'bottom',
      pt: ptBot,
      arrowSpec: { kind: 'arrow', canonX: stair.x, canonY: stair.y, elevY: Math.max(6, stair.bottomY), dirX: 0, dirY: -1, dirZ: 0 },
      title: 'Drag up/down to adjust base elevation',
    },
  ];

  return (
    <g data-stair-handles="true">
      {edgeZones.map((h) => (
        <polygon
          key={`stair-h-${stair.id}-${h.id}`}
          points={h.pts}
          fill="#FFFFFF"
          fillOpacity={0.001}
          stroke="transparent"
          style={{ cursor: 'none' }}
          data-diorama-interactive="true"
          onPointerEnter={() => onSetHoverArrow3D?.(h.arrowSpec)}
          onPointerLeave={() => onSetHoverArrow3D?.(null)}
          onPointerDown={(e) => startHandleDrag(e, h.id)}
          onClick={(e) => e.stopPropagation()}
        >
          <title>{h.title}</title>
        </polygon>
      ))}
      {elevHandles.map((h) => (
        <g
          key={`stair-h-${stair.id}-${h.id}`}
          style={{ cursor: 'none' }}
          data-diorama-interactive="true"
          onPointerEnter={() => onSetHoverArrow3D?.(h.arrowSpec)}
          onPointerLeave={() => onSetHoverArrow3D?.(null)}
          onPointerDown={(e) => startHandleDrag(e, h.id)}
          onClick={(e) => e.stopPropagation()}
        >
          <title>{h.title}</title>
          <circle cx={h.pt.x} cy={h.pt.y} r="16" fill="transparent" />
        </g>
      ))}
    </g>
  );
};
