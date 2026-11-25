import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import {
  PLACEABLE_PROP_CATALOG,
  RoomCustomProp,
} from '../../../utils/roomCustomizationTypes';
import type { PropHandleKind } from '../../diorama3d/editor/usePropHandleDrag';

export interface DioramaPropHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  prop: RoomCustomProp;
  onPropHandleStart: (
    e: React.PointerEvent,
    prop: RoomCustomProp,
    kind: PropHandleKind
  ) => void;
}

/**
 * Diegetic in-world Prop manipulation handles revealed on hover or selection:
 * - Curved brass Rotation Arc + orb around the prop base (15° detents; Shift freeform)
 * - Front-right corner Scale diamond (`0.7x–1.45x`)
 */
export const DioramaPropHandlesOverlaySVG: React.FC<DioramaPropHandlesOverlaySVGProps> = ({
  roomSize,
  prop,
  onPropHandleStart,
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

  // Project a 120-degree brass rotation arc centered around the prop's current facing angle
  const arcSteps = 10;
  const baseAngle = prop.rotation;
  const arcPts: string[] = [];
  for (let i = 0; i <= arcSteps; i++) {
    const a = baseAngle - Math.PI / 3 + (i / arcSteps) * ((Math.PI * 2) / 3);
    const pt = projectPt(prop.x + Math.cos(a) * ringR, prop.y - Math.sin(a) * ringR);
    arcPts.push(`${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
  }
  const rotOrbPt = projectPt(
    prop.x + Math.cos(baseAngle) * ringR,
    prop.y - Math.sin(baseAngle) * ringR
  );
  const scaleCornerPt = projectPt(prop.x + hw + 10, prop.y + hh + 10);
  const degLabel = `${Math.round((((prop.rotation * 180) / Math.PI) % 360 + 360) % 360)}°`;

  return (
    <g data-prop-handles="true">
      <path
        d={arcPts.join(' ')}
        fill="none"
        stroke="#FBBF24"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeDasharray="4 3"
        pointerEvents="none"
      />

      {/* Brass Rotation Handle Orb */}
      <g
        transform={`translate(${rotOrbPt.x.toFixed(1)}, ${rotOrbPt.y.toFixed(1)})`}
        className="cursor-grab active:cursor-grabbing"
        data-diorama-interactive="true"
        onPointerDown={(e) => onPropHandleStart(e, prop, 'rotate')}
        onClick={(e) => e.stopPropagation()}
      >
        <title>{`Drag to rotate (${degLabel}) · Hold Shift for freeform`}</title>
        <circle
          cx="0"
          cy="0"
          r="11"
          fill="#18111C"
          fillOpacity="0.95"
          stroke="#FBBF24"
          strokeWidth="2"
        />
        <text
          x="0"
          y="3.5"
          textAnchor="middle"
          fill="#FEF08A"
          fontSize="10.5"
          fontWeight="900"
          pointerEvents="none"
        >
          ↻
        </text>
      </g>

      {/* Corner Scale Diamond */}
      <g
        transform={`translate(${scaleCornerPt.x.toFixed(1)}, ${scaleCornerPt.y.toFixed(1)})`}
        className="cursor-nwse-resize"
        data-diorama-interactive="true"
        onPointerDown={(e) => onPropHandleStart(e, prop, 'scale')}
        onClick={(e) => e.stopPropagation()}
      >
        <title>{`Drag to scale (${Math.round(prop.scale * 100)}%)`}</title>
        <polygon
          points="0,-9 9,0 0,9 -9,0"
          fill="#18111C"
          fillOpacity="0.95"
          stroke="#38BDF8"
          strokeWidth="1.9"
        />
        <circle cx="0" cy="0" r="2.2" fill="#BAE6FD" pointerEvents="none" />
      </g>
    </g>
  );
};
