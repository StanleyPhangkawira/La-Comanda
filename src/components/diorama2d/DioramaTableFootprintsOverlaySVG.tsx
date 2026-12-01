import React from 'react';
import { TableSlot } from '../../types/game';
import { getTableObstacleRect } from '../../engine/floorPathfinding';
import {
  getBarGroupBounds,
  getBarGroupId,
  isCounterBarSlot,
} from '../../engine/counterBarLogic';
import { resolveTableSurfaceElevationY } from '../../engine/floorTopology';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { RoomEditorToolMode } from './viewer/editor/editorToolTypes';

interface DioramaTableFootprintsOverlaySVGProps {
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  selectedTableIdx: number | null;
  validationBySlot?: Record<number, TableSlotValidation>;
  editorToolMode: RoomEditorToolMode;
  hoveredTargetKey: string | null;
  cursorClass: string;
}

/**
 * Purely visual blocked-table validation highlight (`pointerEvents="none"`).
 * All table selection, 4-way center move, and left/right seat-stretch arrows run natively in 3D.
 */
export const DioramaTableFootprintsOverlaySVG: React.FC<DioramaTableFootprintsOverlaySVGProps> = ({
  roomSize,
  slots,
  validationBySlot,
}) => {
  const proj = useRoomProjection();
  const topology = proj.hasProvider ? proj.buildTopologyContext(roomSize) : undefined;

  return (
    <g pointerEvents="none">
      {slots.map((slot) => {
        const isBar = isCounterBarSlot(slot);
        if (isBar && (slot.barSeatIndex ?? 0) !== 0) return null;
        const barGid = isBar ? getBarGroupId(slot) : null;
        const barBounds = barGid ? getBarGroupBounds(slots, barGid) : null;
        const isValid = barBounds
          ? barBounds.stools.every((s) => validationBySlot?.[s.slotIndex]?.isValid ?? true)
          : validationBySlot?.[slot.slotIndex]?.isValid ?? true;
        if (isValid) return null;

        const rect = barBounds
          ? {
              left: barBounds.left,
              right: barBounds.right,
              top: barBounds.top,
              bottom: barBounds.bottom,
            }
          : getTableObstacleRect(slot);
        const tableElevY = resolveTableSurfaceElevationY(slot, topology);
        const points =
          tableElevY !== 0
            ? (
                [
                  [rect.left, rect.top],
                  [rect.right, rect.top],
                  [rect.right, rect.bottom],
                  [rect.left, rect.bottom],
                ] as const
              )
                .map(([x, y]) => {
                  const pt = proj.projectFloorAtHeight(x, y, tableElevY, roomSize);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(' ')
            : proj.projectQuadPoints(
                [
                  [rect.left, rect.top],
                  [rect.right, rect.top],
                  [rect.right, rect.bottom],
                  [rect.left, rect.bottom],
                ],
                roomSize
              );

        return (
          <polygon
            key={`fp-invalid-${slot.slotIndex}`}
            points={points}
            fill="#F43F5E"
            fillOpacity={0.24}
            stroke="#FB7185"
            strokeOpacity={0.95}
            strokeWidth={2.4}
          />
        );
      })}
    </g>
  );
};
