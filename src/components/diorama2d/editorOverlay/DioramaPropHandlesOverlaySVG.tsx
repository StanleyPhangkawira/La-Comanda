import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import {
  PLACEABLE_PROP_CATALOG,
  RoomCustomProp,
} from '../../../utils/roomCustomizationTypes';
import type { PropHandleKind } from '../../diorama3d/editor/usePropHandleDrag';
import { getEditor3DCursor } from '../../../utils/editor/editorCursors3D';
import type { EditorHoverArrow3DSpec } from '../../diorama3d/editor/editorHoverArrows3D';

export interface DioramaPropHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  prop: RoomCustomProp;
  onPropHandleStart: (
    e: React.PointerEvent,
    prop: RoomCustomProp,
    kind: PropHandleKind
  ) => void;
  onSetHoverArrow3D?: (spec: EditorHoverArrow3DSpec | null) => void;
}

/**
 * Hover-only in-world Prop manipulation zones (zero resting CAD arcs or diamonds):
 * - Outer rotate zone with curved 3D rotate cursor
 * - Corner scale zone with directional 3D arrow indicator + cursor
 */
export const DioramaPropHandlesOverlaySVG: React.FC<DioramaPropHandlesOverlaySVGProps> = ({
  roomSize,
  prop,
  onPropHandleStart,
  onSetHoverArrow3D,
}) => {
  const proj = useRoomProjection();
  if (!proj.env.onUpdatePropTransform) return null;

  const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === prop.kind);
  const hw = (meta?.halfW ?? 34) * prop.scale;
  const hh = (meta?.halfH ?? 28) * prop.scale;
  const elevY = Math.max(0, prop.surfaceElevationY ?? 0);
  const ringR = Math.max(hw, hh) + 22;

  const projectPt = (cx: number, cy: number) =>
    elevY !== 0
      ? proj.projectFloorAtHeight(cx, cy, elevY + 3, roomSize)
      : proj.projectFloor(cx, cy, roomSize);

  const baseAngle = prop.rotation;
  const rotOrbPt = projectPt(
    prop.x + Math.cos(baseAngle) * ringR,
    prop.y - Math.sin(baseAngle) * ringR
  );
  const scaleCornerPt = projectPt(prop.x + hw + 10, prop.y + hh + 10);
  const degLabel = `${Math.round((((prop.rotation * 180) / Math.PI) % 360 + 360) % 360)}°`;

  return (
    <g data-prop-handles="true">
      {/* Hover-only rotation zone (zero resting CAD arc) */}
      <g
        transform={`translate(${rotOrbPt.x.toFixed(1)}, ${rotOrbPt.y.toFixed(1)})`}
        style={{ cursor: getEditor3DCursor('rotate') }}
        data-diorama-interactive="true"
        onPointerLeave={() => onSetHoverArrow3D?.(null)}
        onPointerDown={(e) => onPropHandleStart(e, prop, 'rotate')}
        onClick={(e) => e.stopPropagation()}
      >
        <title>{`Drag to rotate (${degLabel}) · Hold Shift for freeform`}</title>
        <circle cx="0" cy="0" r="16" fill="transparent" />
      </g>

      {/* Hover-only corner scale zone (zero resting diamond) */}
      <g
        transform={`translate(${scaleCornerPt.x.toFixed(1)}, ${scaleCornerPt.y.toFixed(1)})`}
        style={{ cursor: 'none' }}
        data-diorama-interactive="true"
        onPointerEnter={() =>
          onSetHoverArrow3D?.({
            kind: 'arrow',
            canonX: prop.x + hw + 14,
            canonY: prop.y + hh + 14,
            elevY,
            dirX: 0.707,
            dirY: 0,
            dirZ: 0.707,
          })
        }
        onPointerLeave={() => onSetHoverArrow3D?.(null)}
        onPointerDown={(e) => onPropHandleStart(e, prop, 'scale')}
        onClick={(e) => e.stopPropagation()}
      >
        <title>{`Drag to scale (${Math.round(prop.scale * 100)}%)`}</title>
        <circle cx="0" cy="0" r="16" fill="transparent" />
      </g>
    </g>
  );
};
