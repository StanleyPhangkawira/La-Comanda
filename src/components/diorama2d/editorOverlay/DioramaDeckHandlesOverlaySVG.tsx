import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import type { RoomElevationZone } from '../../../utils/roomCustomizationTypes';
import type { DeckResizeHandle } from '../../diorama3d/editor/useDeckHandleDrag';
import { Editor3DCursorKind, getEditor3DCursor } from '../../../utils/editor/editorCursors3D';
import type { EditorHoverArrow3DSpec } from '../../diorama3d/editor/editorHoverArrows3D';
import { buildHoverTrapezoidZones } from './hoverZoneTrapezoids';

export interface DioramaDeckHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  zone: RoomElevationZone;
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckResizeHandle) => void;
  onDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
  onSetHoverArrow3D?: (spec: EditorHoverArrow3DSpec | null) => void;
}

/**
 * Hover-only diegetic edge & elevation zones on a selected Floor Slab / Raised Deck / Sunken Bay:
 * - Zero resting pill bars; reveals stylized 3D directional arrow + custom cursor only on hover.
 */
export const DioramaDeckHandlesOverlaySVG: React.FC<DioramaDeckHandlesOverlaySVGProps> = ({
  roomSize,
  zone,
  onDeckEdgeStart,
  onDeckHeightStart,
  onSetHoverArrow3D,
}) => {
  const proj = useRoomProjection();
  const elevY = zone.elevation;
  const hw = zone.w * 0.5;
  const hd = zone.d * 0.5;

  const projectRim = (cx: number, cy: number, extraY = 0) =>
    elevY + extraY !== 0
      ? proj.projectFloorAtHeight(cx, cy, elevY + extraY, roomSize)
      : proj.projectFloor(cx, cy, roomSize);

  const dBL = projectRim(zone.x - hw, zone.y + hd, 4);
  const dBR = projectRim(zone.x + hw, zone.y + hd, 4);
  const dTR = projectRim(zone.x + hw, zone.y - hd, 4);
  const dTL = projectRim(zone.x - hw, zone.y - hd, 4);
  const deckZones = buildHoverTrapezoidZones(dBL, dBR, dTR, dTL, 16, 22);

  const edgeHandles: Array<{
    edge: DeckResizeHandle;
    pts: string;
    cursorKind: Editor3DCursorKind;
    arrowSpec: EditorHoverArrow3DSpec;
    title: string;
  }> = [
    {
      edge: 'left',
      pts: deckZones.leftPts,
      cursorKind: 'arrow-left',
      arrowSpec: { kind: 'arrow', canonX: zone.x - hw - 14, canonY: zone.y, elevY, dirX: -1, dirY: 0, dirZ: 0 },
      title: 'Drag to resize left edge',
    },
    {
      edge: 'right',
      pts: deckZones.rightPts,
      cursorKind: 'arrow-right',
      arrowSpec: { kind: 'arrow', canonX: zone.x + hw + 14, canonY: zone.y, elevY, dirX: 1, dirY: 0, dirZ: 0 },
      title: 'Drag to resize right edge',
    },
    {
      edge: 'back',
      pts: deckZones.topPts,
      cursorKind: 'arrow-up',
      arrowSpec: { kind: 'arrow', canonX: zone.x, canonY: zone.y - hd - 14, elevY, dirX: 0, dirY: 0, dirZ: -1 },
      title: 'Drag to resize back edge',
    },
    {
      edge: 'front',
      pts: deckZones.bottomPts,
      cursorKind: 'arrow-down',
      arrowSpec: { kind: 'arrow', canonX: zone.x, canonY: zone.y + hd + 14, elevY, dirX: 0, dirY: 0, dirZ: 1 },
      title: 'Drag to resize front edge',
    },
  ];

  const heightOrbPt = projectRim(zone.x + hw + 14, zone.y + hd + 6, 14);
  const isCustomShaped = Boolean(zone.cells?.length || (zone.contour && zone.contour.length > 4));

  return (
    <g data-deck-handles="true">
      {!isCustomShaped &&
        onDeckEdgeStart &&
        edgeHandles.map((h) => (
          <polygon
            key={`deck-edge-${zone.id}-${h.edge}`}
            points={h.pts}
            fill="#FFFFFF"
            fillOpacity={0.001}
            stroke="transparent"
            style={{ cursor: 'none' }}
            data-diorama-interactive="true"
            onPointerEnter={() => onSetHoverArrow3D?.(h.arrowSpec)}
            onPointerLeave={() => onSetHoverArrow3D?.(null)}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              onDeckEdgeStart(e, zone.id, h.edge);
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <title>{h.title}</title>
          </polygon>
        ))}

      {onDeckHeightStart && (
        <g
          transform={`translate(${heightOrbPt.x.toFixed(1)}, ${heightOrbPt.y.toFixed(1)})`}
          style={{ cursor: 'none' }}
          data-diorama-interactive="true"
          onPointerEnter={() =>
            onSetHoverArrow3D?.({
              kind: 'arrow',
              canonX: zone.x + hw + 14,
              canonY: zone.y + hd + 6,
              elevY: elevY + 14,
              dirX: 0,
              dirY: 1,
              dirZ: 0,
            })
          }
          onPointerLeave={() => onSetHoverArrow3D?.(null)}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            e.preventDefault();
            onDeckHeightStart(e, zone.id);
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <title>Drag up or down to change floor height</title>
          <circle cx="0" cy="0" r="18" fill="transparent" />
        </g>
      )}
    </g>
  );
};
