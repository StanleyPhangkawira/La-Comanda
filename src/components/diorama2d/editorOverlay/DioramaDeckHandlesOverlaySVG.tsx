import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import type { RoomElevationZone } from '../../../utils/roomCustomizationTypes';
import type { DeckEdgeSide } from '../../../utils/editor/cozyContextRules';

export interface DioramaDeckHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  zone: RoomElevationZone;
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckEdgeSide) => void;
  onDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
}

/**
 * Diegetic 3D-projected post-placement handles on a hovered or selected Raised Deck / Loft / Sunken Bay:
 * - 4 rim edge pull pills (left / right / back / front) for live 60fps resizing
 * - 1 vertical Height Pull orb (▲▼) on the front-right corner to drag elevation from -64 to +560
 */
export const DioramaDeckHandlesOverlaySVG: React.FC<DioramaDeckHandlesOverlaySVGProps> = ({
  roomSize,
  zone,
  onDeckEdgeStart,
  onDeckHeightStart,
}) => {
  const proj = useRoomProjection();
  const elevY = Math.max(0, zone.elevation);
  const hw = zone.w * 0.5;
  const hd = zone.d * 0.5;

  const projectRim = (cx: number, cy: number, extraY = 0) =>
    elevY + extraY !== 0
      ? proj.projectFloorAtHeight(cx, cy, elevY + extraY, roomSize)
      : proj.projectFloor(cx, cy, roomSize);

  const edgeHandles: Array<{
    edge: DeckEdgeSide;
    pt: { x: number; y: number };
    cursor: string;
    glyph: string;
    title: string;
  }> = [
    {
      edge: 'left',
      pt: projectRim(zone.x - hw, zone.y, 4),
      cursor: 'cursor-ew-resize',
      glyph: '↔',
      title: 'Resize Left Edge',
    },
    {
      edge: 'right',
      pt: projectRim(zone.x + hw, zone.y, 4),
      cursor: 'cursor-ew-resize',
      glyph: '↔',
      title: 'Resize Right Edge',
    },
    {
      edge: 'back',
      pt: projectRim(zone.x, zone.y - hd, 4),
      cursor: 'cursor-ns-resize',
      glyph: '↕',
      title: 'Resize Back Edge',
    },
    {
      edge: 'front',
      pt: projectRim(zone.x, zone.y + hd, 4),
      cursor: 'cursor-ns-resize',
      glyph: '↕',
      title: 'Resize Front Edge',
    },
  ];

  const heightOrbPt = projectRim(zone.x + hw + 10, zone.y + hd + 6, 18);
  const elevLabel =
    zone.elevation < 0
      ? `${zone.elevation}`
      : zone.elevation > 112
      ? `Loft +${zone.elevation}`
      : `+${zone.elevation}`;

  return (
    <g data-deck-handles="true">
      {onDeckEdgeStart &&
        edgeHandles.map((h) => (
          <g
            key={`deck-edge-${zone.id}-${h.edge}`}
            transform={`translate(${h.pt.x.toFixed(1)}, ${h.pt.y.toFixed(1)})`}
            className={h.cursor}
            data-diorama-interactive="true"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              onDeckEdgeStart(e, zone.id, h.edge);
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <title>{h.title}</title>
            <circle
              cx="0"
              cy="0"
              r="10.5"
              fill="#18111C"
              fillOpacity="0.92"
              stroke="#E9D5FF"
              strokeWidth="1.9"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#FDE68A"
              fontSize="10"
              fontWeight="900"
              pointerEvents="none"
            >
              {h.glyph}
            </text>
          </g>
        ))}

      {onDeckHeightStart && (
        <g
          transform={`translate(${heightOrbPt.x.toFixed(1)}, ${heightOrbPt.y.toFixed(1)})`}
          className="cursor-ns-resize"
          data-diorama-interactive="true"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            e.preventDefault();
            onDeckHeightStart(e, zone.id);
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <title>Drag up/down to raise loft (up to +560) or sink bay (-64)</title>
          <rect
            x="-30"
            y="-13"
            width="60"
            height="26"
            rx="13"
            fill="#18111C"
            fillOpacity="0.95"
            stroke="#34D399"
            strokeWidth="2"
          />
          <text
            x="0"
            y="-1.5"
            textAnchor="middle"
            fill="#A7F3D0"
            fontSize="8.5"
            fontWeight="900"
            pointerEvents="none"
          >
            ▲▼
          </text>
          <text
            x="0"
            y="8.5"
            textAnchor="middle"
            fill="#FFF8E7"
            fontSize="8.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
            pointerEvents="none"
          >
            {elevLabel}
          </text>
        </g>
      )}
    </g>
  );
};
