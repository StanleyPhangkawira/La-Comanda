import React, { useMemo } from 'react';
import { TableSlot } from '../../types/game';
import { getTableObstacleRect } from '../../engine/floorPathfinding';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import { RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { getActiveRoomCustomizationExtra } from '../../utils/roomPresetsStorage';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import { DioramaDecorZonesOverlaySVG } from './DioramaDecorZonesOverlaySVG';
import { buildEditorOverlayGeom } from './editorOverlay/buildEditorOverlayGeom';
import { DioramaEditorExtrasOverlaySVG } from './editorOverlay/DioramaEditorExtrasOverlaySVG';

interface DioramaTableEditorOverlaySVGProps {
  theme?: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  isFloorUpgraded?: boolean;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  roomLayoutRev?: number;
  customizationRev?: number;
  slots: TableSlot[];
  editorSelection: RoomEditorTarget | null;
  validationBySlot?: Record<number, TableSlotValidation>;
  snapGrid: boolean;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

/**
 * Perspective-projected architectural guide & interactive drag-handle layer rendered
 * on the floor plane while the Playtest Whole Room Editor is active:
 * - Full-room walkable boundary & optional 64px alignment grid
 * - Interactive draggable Customer Waiting Line zone (gold)
 * - Interactive draggable Chef & Kitchen zone with pass-side indicator (magenta)
 * - Interactive draggable Station footprints for every floor/wall station (amber)
 * - Live per-table pathfinding obstacle footprints (emerald = walkable, rose = blocked)
 */
export const DioramaTableEditorOverlaySVG: React.FC<DioramaTableEditorOverlaySVGProps> = React.memo(
  ({
    theme,
    roomSize,
    customShape = null,
    isFloorUpgraded = false,
    isDecorUpgraded = false,
    isExperimental = false,
    roomLayoutRev = 0,
    customizationRev = 0,
    slots,
    editorSelection,
    validationBySlot,
    snapGrid,
    onStepRoomEdge,
    onEditorTargetPointerDown,
  }) => {
    const proj = useRoomProjection();
    const geom = useMemo(
      () => buildEditorOverlayGeom(proj, roomSize),
      [proj, roomSize, roomLayoutRev]
    );

    const extra = useMemo(
      () => (proj.hasProvider ? proj.env.customizationExtra : getActiveRoomCustomizationExtra()),
      [proj.hasProvider, proj.env.customizationExtra, customizationRev, roomLayoutRev]
    );
    const isWaitingSelected = editorSelection?.kind === 'WAITING_LINE';
    const isKitchenSelected = editorSelection?.kind === 'KITCHEN';
    const selectedTableIdx =
      editorSelection?.kind === 'TABLE' ? editorSelection.slotIndex : null;
    const selectedStationId =
      editorSelection?.kind === 'STATION' ? editorSelection.stationId : null;

    return (
      <g data-table-editor-overlay="true">
        {/* Full-Room Walkable Boundary */}
        <polygon
          points={geom.diningBoundsPts}
          fill="#22D3EE"
          fillOpacity="0.035"
          stroke="#22D3EE"
          strokeOpacity="0.48"
          strokeWidth="2.5"
          strokeDasharray="10 7"
          pointerEvents="none"
        />

        {/* Subtle Projected Alignment Grid */}
        {snapGrid && (
          <g stroke="#FFFDF7" strokeOpacity="0.1" strokeWidth="1.2" pointerEvents="none">
            {geom.gridLines.map((ln) => (
              <line
                key={ln.key}
                x1={ln.x1.toFixed(1)}
                y1={ln.y1.toFixed(1)}
                x2={ln.x2.toFixed(1)}
                y2={ln.y2.toFixed(1)}
              />
            ))}
          </g>
        )}

        {/* Floor Decor Zones & Individual Wall Fixtures (rendered below tables/stations for clean click priority) */}
        <DioramaDecorZonesOverlaySVG
          theme={theme}
          roomSize={roomSize}
          customShape={customShape}
          isFloorUpgraded={isFloorUpgraded}
          isDecorUpgraded={isDecorUpgraded}
          isExperimental={isExperimental}
          editorSelection={editorSelection}
          onStepRoomEdge={onStepRoomEdge}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
        />

        {/* Draggable Customer Waiting Line Zone */}
        {geom.waitingZone && (
          <g
            data-diorama-interactive="true"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) =>
              onEditorTargetPointerDown?.(
                e,
                { kind: 'WAITING_LINE' },
                geom.waitingZone!.originX,
                geom.waitingZone!.originY
              )
            }
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={geom.waitingZone.quadPts}
              fill="#FACC15"
              fillOpacity={isWaitingSelected ? 0.24 : 0.11}
              stroke={isWaitingSelected ? '#FEF08A' : '#FACC15'}
              strokeOpacity={isWaitingSelected ? 0.98 : 0.65}
              strokeWidth={isWaitingSelected ? 3.5 : 2.2}
              strokeDasharray={isWaitingSelected ? 'none' : '8 5'}
            />
            {geom.waitingZone.dots.map(({ idx, pt }) => (
              <g key={`wq-dot-${idx}`} pointerEvents="none">
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={11 * pt.scale}
                  fill="#120D14"
                  fillOpacity="0.55"
                  stroke="#FACC15"
                  strokeOpacity="0.7"
                  strokeWidth="1.6"
                />
                <text
                  x={pt.x}
                  y={pt.y + 4 * pt.scale}
                  textAnchor="middle"
                  fill="#FEF08A"
                  fontSize={10 * pt.scale}
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {idx}
                </text>
              </g>
            ))}
            <g
              transform={`translate(${geom.waitingZone.labelPt.x.toFixed(1)}, ${(geom.waitingZone.labelPt.y - 26).toFixed(1)})`}
              pointerEvents="none"
            >
              <rect
                x="-58"
                y="-12"
                width="116"
                height="22"
                rx="6"
                fill="#120D14"
                fillOpacity="0.88"
                stroke={isWaitingSelected ? '#FEF08A' : '#FACC15'}
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#FEF08A"
                fontSize="10.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                WAITING LINE
              </text>
            </g>
          </g>
        )}

        {/* Draggable Chef & Kitchen Area Zone */}
        {geom.kitchenZone && (
          <g
            data-diorama-interactive="true"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) =>
              onEditorTargetPointerDown?.(
                e,
                { kind: 'KITCHEN' },
                geom.kitchenZone!.originX,
                geom.kitchenZone!.originY
              )
            }
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={geom.kitchenZone.quadPts}
              fill="#F472B6"
              fillOpacity={isKitchenSelected ? 0.24 : 0.11}
              stroke={isKitchenSelected ? '#FBCFE8' : '#F472B6'}
              strokeOpacity={isKitchenSelected ? 0.98 : 0.68}
              strokeWidth={isKitchenSelected ? 3.5 : 2.2}
              strokeDasharray={isKitchenSelected ? 'none' : '8 5'}
            />
            {/* Server Pass Approach Marker */}
            <g
              transform={`translate(${geom.kitchenZone.passWalkPt.x.toFixed(1)}, ${geom.kitchenZone.passWalkPt.y.toFixed(1)})`}
              pointerEvents="none"
            >
              <circle
                cx="0"
                cy="0"
                r="13"
                fill="#120D14"
                fillOpacity="0.82"
                stroke="#34D399"
                strokeWidth="2"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill="#34D399"
                fontSize="12"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {geom.kitchenZone.passSide === 'left' ? '→' : '←'}
              </text>
            </g>
          </g>
        )}

        {/* Draggable Station Footprints */}
        {geom.stations.map((st) => {
          const isSel = selectedStationId === st.id;
          return (
            <g
              key={`st-ed-${st.id}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(
                  e,
                  { kind: 'STATION', stationId: st.id },
                  st.x,
                  st.y
                )
              }
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={st.quadPts}
                fill={isSel ? '#F7BA55' : '#F59E0B'}
                fillOpacity={isSel ? 0.26 : 0.12}
                stroke={isSel ? '#FDE047' : '#F59E0B'}
                strokeOpacity={isSel ? 0.98 : 0.58}
                strokeWidth={isSel ? 3.2 : 1.8}
                strokeDasharray={isSel ? 'none' : '5 4'}
              />
              {isSel && (
                <g
                  transform={`translate(${st.labelPt.x.toFixed(1)}, ${st.labelPt.y.toFixed(1)})`}
                  pointerEvents="none"
                >
                  <rect
                    x="-42"
                    y="-10"
                    width="84"
                    height="19"
                    rx="5"
                    fill="#120D14"
                    fillOpacity="0.92"
                    stroke="#FDE047"
                    strokeWidth="1.4"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#FDE047"
                    fontSize="10"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {st.label.toUpperCase()}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Draggable Elevation Zones & Custom Decorative Props */}
        <DioramaEditorExtrasOverlaySVG
          roomSize={roomSize}
          extra={extra}
          editorSelection={editorSelection}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
        />

        {/* Per-Table Real Pathfinding Obstacle Footprints (Interactive Drag Handles) */}
        {slots.map((slot) => {
          const rect = getTableObstacleRect(slot);
          const v = validationBySlot?.[slot.slotIndex];
          const isValid = v ? v.isValid : true;
          const isSelected = selectedTableIdx === slot.slotIndex;
          const points = proj.projectQuadPoints(
            [
              [rect.left, rect.top],
              [rect.right, rect.top],
              [rect.right, rect.bottom],
              [rect.left, rect.bottom],
            ],
            roomSize
          );
          const strokeColor = !isValid
            ? '#FB7185'
            : isSelected
            ? '#FDE047'
            : '#34D399';
          const fillColor = !isValid
            ? '#F43F5E'
            : isSelected
            ? '#F7BA55'
            : '#10B981';

          return (
            <polygon
              key={`fp-${slot.slotIndex}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              points={points}
              fill={fillColor}
              fillOpacity={isSelected ? 0.24 : isValid ? 0.11 : 0.24}
              stroke={strokeColor}
              strokeOpacity={isSelected ? 0.95 : isValid ? 0.65 : 0.92}
              strokeWidth={isSelected ? 3.2 : 2.2}
              strokeDasharray={isSelected ? 'none' : '7 5'}
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(
                  e,
                  { kind: 'TABLE', slotIndex: slot.slotIndex },
                  slot.x,
                  slot.y
                )
              }
              onClick={(e) => e.stopPropagation()}
            />
          );
        })}
      </g>
    );
  }
);

DioramaTableEditorOverlaySVG.displayName = 'DioramaTableEditorOverlaySVG';
