import React, { useState } from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import type { RoomElevationZone } from '../../../utils/roomCustomizationTypes';
import type { DeckResizeHandle } from '../../diorama3d/editor/useDeckHandleDrag';
import { getDeckElevationTierLabel } from '../../../utils/editor/editorSmartSnap';

export interface DioramaDeckHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  zone: RoomElevationZone;
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckResizeHandle) => void;
  onDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
}

/**
 * Clean, minimal diegetic grips on a selected Floor Slab / Raised Deck / Sunken Bay:
 * - 4 sleek rounded pill bars (matching Wall resize bars) for live 60fps resizing
 * - 1 clean Height handle pill (▲▼) to drag floor elevation freely
 */
export const DioramaDeckHandlesOverlaySVG: React.FC<DioramaDeckHandlesOverlaySVGProps> = ({
  roomSize,
  zone,
  onDeckEdgeStart,
  onDeckHeightStart,
}) => {
  const proj = useRoomProjection();
  const [hovered, setHovered] = useState<string | null>(null);
  const elevY = Math.max(0, zone.elevation);
  const hw = zone.w * 0.5;
  const hd = zone.d * 0.5;

  const projectRim = (cx: number, cy: number, extraY = 0) =>
    elevY + extraY !== 0
      ? proj.projectFloorAtHeight(cx, cy, elevY + extraY, roomSize)
      : proj.projectFloor(cx, cy, roomSize);

  const edgeHandles: Array<{
    edge: DeckResizeHandle;
    pt: { x: number; y: number };
    cursor: string;
    vertical: boolean;
    title: string;
  }> = [
    { edge: 'left', pt: projectRim(zone.x - hw, zone.y, 4), cursor: 'cursor-ew-resize', vertical: true, title: 'Drag to resize left edge' },
    { edge: 'right', pt: projectRim(zone.x + hw, zone.y, 4), cursor: 'cursor-ew-resize', vertical: true, title: 'Drag to resize right edge' },
    { edge: 'back', pt: projectRim(zone.x, zone.y - hd, 4), cursor: 'cursor-ns-resize', vertical: false, title: 'Drag to resize back edge' },
    { edge: 'front', pt: projectRim(zone.x, zone.y + hd, 4), cursor: 'cursor-ns-resize', vertical: false, title: 'Drag to resize front edge' },
  ];

  const heightOrbPt = projectRim(zone.x + hw + 18, zone.y + hd + 8, 16);
  const elevLabel = getDeckElevationTierLabel(zone.elevation);
  const isCustomShaped = Boolean(zone.cells && zone.cells.length > 0);

  return (
    <g data-deck-handles="true">
      {!isCustomShaped &&
        onDeckEdgeStart &&
        edgeHandles.map((h) => {
          const isHov = hovered === h.edge;
          return (
            <g
              key={`deck-edge-${zone.id}-${h.edge}`}
              transform={`translate(${h.pt.x.toFixed(1)}, ${h.pt.y.toFixed(1)})`}
              className={h.cursor}
              data-diorama-interactive="true"
              onPointerEnter={() => setHovered(h.edge)}
              onPointerLeave={() => setHovered((p) => (p === h.edge ? null : p))}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                e.preventDefault();
                onDeckEdgeStart(e, zone.id, h.edge);
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <title>{h.title}</title>
              <rect x="-14" y="-14" width="28" height="28" fill="transparent" />
              {h.vertical ? (
                <rect
                  x={isHov ? -5 : -4}
                  y={isHov ? -13 : -11}
                  width={isHov ? 10 : 8}
                  height={isHov ? 26 : 22}
                  rx="4"
                  fill={isHov ? '#FBBF24' : '#18111C'}
                  fillOpacity="0.95"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                />
              ) : (
                <rect
                  x={isHov ? -15 : -13}
                  y={isHov ? -5 : -4}
                  width={isHov ? 30 : 26}
                  height={isHov ? 10 : 8}
                  rx="4"
                  fill={isHov ? '#FBBF24' : '#18111C'}
                  fillOpacity="0.95"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                />
              )}
            </g>
          );
        })}

      {onDeckHeightStart && (
        <g
          transform={`translate(${heightOrbPt.x.toFixed(1)}, ${heightOrbPt.y.toFixed(1)})`}
          className="cursor-ns-resize"
          data-diorama-interactive="true"
          onPointerEnter={() => setHovered('height')}
          onPointerLeave={() => setHovered((p) => (p === 'height' ? null : p))}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            e.preventDefault();
            onDeckHeightStart(e, zone.id);
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <title>Drag up or down to change floor height</title>
          <rect
            x="-28"
            y="-12"
            width="56"
            height="24"
            rx="12"
            fill={hovered === 'height' ? '#065F46' : '#18111C'}
            fillOpacity="0.95"
            stroke="#FFFFFF"
            strokeWidth="1.9"
          />
          <text
            x="0"
            y="-1.5"
            textAnchor="middle"
            fill="#A7F3D0"
            fontSize="8"
            fontWeight="900"
            pointerEvents="none"
          >
            ▲▼
          </text>
          <text
            x="0"
            y="8"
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
