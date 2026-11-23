import React from 'react';
import { TableSlot } from '../../types/game';
import { getTableObstacleRect } from '../../engine/floorPathfinding';
import {
  getBarGroupBounds,
  getBarGroupId,
  isCounterBarSlot,
} from '../../engine/counterBarLogic';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import { RoomEditorTarget } from '../../utils/customRoomLayout';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import {
  makeEditorTargetKey,
  RoomEditorToolMode,
} from './viewer/editor/editorToolTypes';

interface DioramaTableFootprintsOverlaySVGProps {
  roomSize: DioramaRoomSize;
  slots: TableSlot[];
  selectedTableIdx: number | null;
  validationBySlot?: Record<number, TableSlotValidation>;
  editorToolMode: RoomEditorToolMode;
  hoveredTargetKey: string | null;
  cursorClass: string;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  onEditorStretchTableStart?: (
    e: React.PointerEvent,
    slotIndex: number,
    originX: number,
    originY: number,
    currentCapacity: number
  ) => void;
}

export const DioramaTableFootprintsOverlaySVG: React.FC<DioramaTableFootprintsOverlaySVGProps> = ({
  roomSize,
  slots,
  selectedTableIdx,
  validationBySlot,
  editorToolMode,
  hoveredTargetKey,
  cursorClass,
  onEditorHoverTarget,
  onEditorTargetPointerDown,
  onEditorStretchTableStart,
}) => {
  const proj = useRoomProjection();

  return (
    <>
      {slots.map((slot) => {
        const isBar = isCounterBarSlot(slot);
        if (isBar && (slot.barSeatIndex ?? 0) !== 0) {
          return null;
        }
        const barGid = isBar ? getBarGroupId(slot) : null;
        const barBounds = barGid ? getBarGroupBounds(slots, barGid) : null;

        const rect = barBounds
          ? {
              left: barBounds.left,
              right: barBounds.right,
              top: barBounds.top,
              bottom: barBounds.bottom,
            }
          : getTableObstacleRect(slot);
        const originX = barBounds ? barBounds.centerX : slot.x;
        const originY = barBounds ? barBounds.centerY : slot.y;
        const seatCount = barBounds ? barBounds.seatCount : slot.capacity;

        const isValid = barBounds
          ? barBounds.stools.every((s) => validationBySlot?.[s.slotIndex]?.isValid ?? true)
          : validationBySlot?.[slot.slotIndex]?.isValid ?? true;
        const target: RoomEditorTarget = { kind: 'TABLE', slotIndex: slot.slotIndex };
        const key = makeEditorTargetKey(target);
        const isSelected = barBounds
          ? barBounds.stools.some((s) => s.slotIndex === selectedTableIdx)
          : selectedTableIdx === slot.slotIndex;
        const isHov = hoveredTargetKey === key;
        const showHighlight = !isValid || isSelected || isHov;

        const tableElevY = slot.surfaceElevationY ?? 0;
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

        const strokeColor = !isValid ? '#FB7185' : isSelected ? '#FDE047' : '#FFF8E7';
        const fillColor = !isValid ? '#F43F5E' : isSelected ? '#F7BA55' : '#FDE68A';

        const showStretchOrb =
          editorToolMode === 'MOVE' &&
          (isSelected || isHov) &&
          Boolean(onEditorStretchTableStart);
        const orbPt = showStretchOrb
          ? tableElevY !== 0
            ? proj.projectFloorAtHeight(rect.right + 14, originY, tableElevY, roomSize)
            : proj.projectFloor(rect.right + 14, originY, roomSize)
          : null;

        const hoverLabel = isBar
          ? `Counter Bar · ${seatCount}p`
          : `Table #${slot.slotIndex + 1} · ${seatCount}p`;

        return (
          <g
            key={`fp-${slot.slotIndex}`}
            data-diorama-interactive="true"
            onPointerEnter={(e) =>
              onEditorHoverTarget?.(target, hoverLabel, e.clientX, e.clientY)
            }
            onPointerLeave={() => onEditorHoverTarget?.(null, null)}
          >
            <polygon
              className={cursorClass}
              points={points}
              fill={fillColor}
              fillOpacity={!isValid ? 0.24 : isSelected ? 0.18 : isHov ? 0.1 : 0.001}
              stroke={showHighlight ? strokeColor : 'transparent'}
              strokeOpacity={!isValid ? 0.95 : isSelected ? 0.95 : 0.72}
              strokeWidth={!isValid || isSelected ? 2.6 : 1.7}
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(e, target, originX, originY)
              }
              onClick={(e) => e.stopPropagation()}
            />
            {showStretchOrb && orbPt && (
              <g
                transform={`translate(${orbPt.x.toFixed(1)}, ${orbPt.y.toFixed(1)})`}
                className="cursor-ew-resize"
                data-diorama-interactive="true"
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  e.preventDefault();
                  onEditorStretchTableStart?.(
                    e,
                    slot.slotIndex,
                    originX,
                    originY,
                    seatCount
                  );
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <circle
                  cx="0"
                  cy="0"
                  r="11"
                  fill="#18111C"
                  fillOpacity="0.94"
                  stroke="#FBBF24"
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="#FEF08A"
                  fontSize="10"
                  fontWeight="900"
                  pointerEvents="none"
                >
                  ↔
                </text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
};
