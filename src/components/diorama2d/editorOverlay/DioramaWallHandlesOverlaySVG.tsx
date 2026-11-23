import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import type { RoomWallPanel } from '../../../utils/roomCustomizationTypes';
import {
  resolveWallPanelEndpoints,
  WallResizeHandle,
} from '../../../utils/editor/wallFixtureAttachment';

export interface DioramaWallHandlesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  panel: RoomWallPanel;
  isSelected?: boolean;
  onWallHandleStart: (
    e: React.PointerEvent,
    wallId: string,
    handle: WallResizeHandle
  ) => void;
}

/**
 * Diegetic 3D-projected 4-way resize handles on a hovered or selected `RoomWallPanel`:
 * - Left / Right length pills (`↔`) anchoring the opposite end
 * - Top height pill (`▲▼`) adjusting `height`
 * - Bottom elevation pill (`▲▼`) adjusting `bottomY`
 */
export const DioramaWallHandlesOverlaySVG: React.FC<DioramaWallHandlesOverlaySVGProps> = ({
  roomSize,
  panel,
  isSelected = false,
  onWallHandleStart,
}) => {
  const proj = useRoomProjection();
  const { a, b } = resolveWallPanelEndpoints(panel);
  const topY = panel.bottomY + panel.height;
  const midY = panel.bottomY + Math.min(220, panel.height * 0.5);
  const visibleTopHandleY =
    panel.height > 360 ? panel.bottomY + 340 : topY + 18;

  const pA0 = proj.projectFloorAtHeight(a.x, a.y, panel.bottomY, roomSize);
  const pB0 = proj.projectFloorAtHeight(b.x, b.y, panel.bottomY, roomSize);
  const pB1 = proj.projectFloorAtHeight(b.x, b.y, topY, roomSize);
  const pA1 = proj.projectFloorAtHeight(a.x, a.y, topY, roomSize);
  const outlinePts = [pA0, pB0, pB1, pA1]
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');

  const leftPt = proj.projectFloorAtHeight(a.x, a.y, midY, roomSize);
  const rightPt = proj.projectFloorAtHeight(b.x, b.y, midY, roomSize);
  const topPt = proj.projectFloorAtHeight(panel.x, panel.y, visibleTopHandleY, roomSize);
  const botPt = proj.projectFloorAtHeight(panel.x, panel.y, Math.max(8, panel.bottomY), roomSize);

  const lengthHandles: Array<{
    handle: 'left' | 'right';
    pt: { x: number; y: number };
    title: string;
  }> = [
    { handle: 'left', pt: leftPt, title: 'Resize Wall Left End' },
    { handle: 'right', pt: rightPt, title: 'Resize Wall Right End' },
  ];

  const verticalHandles: Array<{
    handle: 'top' | 'bottom';
    pt: { x: number; y: number };
    label: string;
    title: string;
    stroke: string;
  }> = [
    {
      handle: 'top',
      pt: topPt,
      label: `H:${Math.round(panel.height)}`,
      title: 'Drag up/down to resize wall height',
      stroke: '#FDE68A',
    },
    {
      handle: 'bottom',
      pt: botPt,
      label: `Y:${Math.round(panel.bottomY)}`,
      title: 'Drag up/down to adjust wall bottom elevation',
      stroke: '#38BDF8',
    },
  ];

  return (
    <g data-wall-handles="true">
      <polygon
        points={outlinePts}
        fill="#F59E0B"
        fillOpacity={isSelected ? 0.1 : 0.05}
        stroke="#FDE68A"
        strokeOpacity={isSelected ? 0.92 : 0.65}
        strokeWidth={isSelected ? 2.4 : 1.6}
        strokeDasharray={isSelected ? undefined : '6 4'}
        pointerEvents="none"
      />

      {lengthHandles.map((h) => (
        <g
          key={`wall-len-${panel.id}-${h.handle}`}
          transform={`translate(${h.pt.x.toFixed(1)}, ${h.pt.y.toFixed(1)})`}
          className="cursor-ew-resize"
          data-diorama-interactive="true"
          onPointerDown={(e) => onWallHandleStart(e, panel.id, h.handle)}
          onClick={(e) => e.stopPropagation()}
        >
          <title>{h.title}</title>
          <circle
            cx="0"
            cy="0"
            r="11"
            fill="#18111C"
            fillOpacity="0.94"
            stroke="#FDE68A"
            strokeWidth="2"
          />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="10.5"
            fontWeight="900"
            pointerEvents="none"
          >
            ↔
          </text>
        </g>
      ))}

      {verticalHandles.map((h) => (
        <g
          key={`wall-vert-${panel.id}-${h.handle}`}
          transform={`translate(${h.pt.x.toFixed(1)}, ${h.pt.y.toFixed(1)})`}
          className="cursor-ns-resize"
          data-diorama-interactive="true"
          onPointerDown={(e) => onWallHandleStart(e, panel.id, h.handle)}
          onClick={(e) => e.stopPropagation()}
        >
          <title>{h.title}</title>
          <rect
            x="-28"
            y="-12"
            width="56"
            height="24"
            rx="12"
            fill="#18111C"
            fillOpacity="0.95"
            stroke={h.stroke}
            strokeWidth="1.9"
          />
          <text
            x="0"
            y="-1"
            textAnchor="middle"
            fill={h.stroke}
            fontSize="8"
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
            fontSize="8"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
            pointerEvents="none"
          >
            {h.label}
          </text>
        </g>
      ))}
    </g>
  );
};
