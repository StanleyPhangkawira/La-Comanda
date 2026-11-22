import React, { useMemo } from 'react';
import { TableSlot } from '../../types/game';
import { getFloorRoomLayoutCoords } from '../floor/floorCoords';
import { getTableObstacleRect } from '../../engine/floorPathfinding';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import {
  ALL_EDITABLE_STATIONS,
  EditableStationId,
  RoomEditorTarget,
  STATION_META,
  deriveKitchenGeometry,
  deriveWaitingSlotYs,
  deriveWaitingZoneRect,
  getActiveCustomRoomLayout,
} from '../../utils/customRoomLayout';
import {
  DioramaRoomSize,
  projectFloor,
  projectQuadPoints,
} from './dioramaPerspective';
import { PLACEABLE_PROP_CATALOG } from '../../utils/roomCustomizationTypes';
import { getActiveRoomCustomizationExtra } from '../../utils/roomPresetsStorage';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import { DioramaDecorZonesOverlaySVG } from './DioramaDecorZonesOverlaySVG';
import { RoomEdge } from '../../utils/customRoomLayout';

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
    const geom = useMemo(() => {
      const room = getFloorRoomLayoutCoords(roomSize);
      const custom = getActiveCustomRoomLayout();

      const diningBoundsPts = projectQuadPoints(
        [
          [room.walkMinX, room.walkMinY],
          [room.walkMaxX, room.walkMinY],
          [room.walkMaxX, room.walkMaxY],
          [room.walkMinX, room.walkMaxY],
        ],
        roomSize
      );

      // Subtle 64px canonical alignment grid lines
      const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> = [];
      const STEP = 64;
      const startX = Math.ceil(room.walkMinX / STEP) * STEP;
      for (let gx = startX; gx < room.walkMaxX; gx += STEP) {
        const top = projectFloor(gx, room.walkMinY, roomSize);
        const bot = projectFloor(gx, room.walkMaxY, roomSize);
        gridLines.push({
          key: `vx-${gx}`,
          x1: top.x,
          y1: top.y,
          x2: bot.x,
          y2: bot.y,
        });
      }
      const startY = Math.ceil(room.walkMinY / STEP) * STEP;
      for (let gy = startY; gy < room.walkMaxY; gy += STEP) {
        const left = projectFloor(room.walkMinX, gy, roomSize);
        const right = projectFloor(room.walkMaxX, gy, roomSize);
        gridLines.push({
          key: `hy-${gy}`,
          x1: left.x,
          y1: left.y,
          x2: right.x,
          y2: right.y,
        });
      }

      if (!custom) {
        return {
          diningBoundsPts,
          gridLines,
          waitingZone: null,
          kitchenZone: null,
          stations: [] as Array<{
            id: EditableStationId;
            label: string;
            x: number;
            y: number;
            quadPts: string;
            labelPt: { x: number; y: number; scale: number };
          }>,
        };
      }

      // Customer Waiting Line zone
      const waitRect = deriveWaitingZoneRect(custom);
      const waitSlotYs = deriveWaitingSlotYs(custom);
      const waitingQuadPts = projectQuadPoints(
        [
          [waitRect.left, waitRect.top],
          [waitRect.right, waitRect.top],
          [waitRect.right, waitRect.bottom],
          [waitRect.left, waitRect.bottom],
        ],
        roomSize
      );
      const waitingLabelPt = projectFloor(
        custom.waitingZone.x,
        (waitSlotYs[0] + waitSlotYs[waitSlotYs.length - 1]) * 0.5,
        roomSize
      );
      const waitingDots = waitSlotYs.map((wy, idx) => ({
        idx: idx + 1,
        pt: projectFloor(custom.waitingZone.x, wy, roomSize),
      }));

      // Kitchen / Chef workspace zone
      const k = deriveKitchenGeometry(custom);
      const kObs = k.kitchenObstacle;
      const kitchenQuadPts = projectQuadPoints(
        [
          [kObs.left, kObs.top],
          [kObs.right, kObs.top],
          [kObs.right, kObs.bottom],
          [kObs.left, kObs.bottom],
        ],
        roomSize
      );
      const kitchenLabelPt = projectFloor(
        (kObs.left + kObs.right) * 0.5,
        custom.kitchenZone.y,
        roomSize
      );
      const passWalkPt = projectFloor(k.passWalkX, k.passWalkY, roomSize);

      // Individual draggable stations
      const stations = ALL_EDITABLE_STATIONS.map((id) => {
        const pt = custom.stations[id];
        const meta = STATION_META[id];
        const quadPts = projectQuadPoints(
          [
            [pt.x - meta.halfW, pt.y - meta.halfH],
            [pt.x + meta.halfW, pt.y - meta.halfH],
            [pt.x + meta.halfW, pt.y + meta.halfH],
            [pt.x - meta.halfW, pt.y + meta.halfH],
          ],
          roomSize
        );
        const labelPt = projectFloor(pt.x, pt.y + meta.halfH + 14, roomSize);
        return {
          id,
          label: meta.shortLabel,
          x: pt.x,
          y: pt.y,
          quadPts,
          labelPt,
        };
      });

      return {
        diningBoundsPts,
        gridLines,
        waitingZone: {
          originX: custom.waitingZone.x,
          originY: custom.waitingZone.topY,
          quadPts: waitingQuadPts,
          labelPt: waitingLabelPt,
          dots: waitingDots,
        },
        kitchenZone: {
          originX: custom.kitchenZone.x,
          originY: custom.kitchenZone.y,
          passSide: custom.kitchenZone.passSide,
          quadPts: kitchenQuadPts,
          labelPt: kitchenLabelPt,
          passWalkPt,
        },
        stations,
      };
    }, [roomSize, roomLayoutRev]);

    const extra = useMemo(() => getActiveRoomCustomizationExtra(), [customizationRev, roomLayoutRev]);
    const isWaitingSelected = editorSelection?.kind === 'WAITING_LINE';
    const isKitchenSelected = editorSelection?.kind === 'KITCHEN';
    const selectedTableIdx =
      editorSelection?.kind === 'TABLE' ? editorSelection.slotIndex : null;
    const selectedStationId =
      editorSelection?.kind === 'STATION' ? editorSelection.stationId : null;
    const selectedPropId =
      editorSelection?.kind === 'PROP' ? editorSelection.propId : null;
    const selectedZoneId =
      editorSelection?.kind === 'ELEVATION' ? editorSelection.zoneId : null;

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

        {/* Draggable Elevation Zones */}
        {extra?.elevationZones.map((zone) => {
          const isSel = selectedZoneId === zone.id;
          const pts = projectQuadPoints(
            [
              [zone.x - zone.w * 0.5, zone.y - zone.d * 0.5],
              [zone.x + zone.w * 0.5, zone.y - zone.d * 0.5],
              [zone.x + zone.w * 0.5, zone.y + zone.d * 0.5],
              [zone.x - zone.w * 0.5, zone.y + zone.d * 0.5],
            ],
            roomSize
          );
          const centerPt = projectFloor(zone.x, zone.y, roomSize);
          return (
            <g
              key={`ez-ed-${zone.id}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(
                  e,
                  { kind: 'ELEVATION', zoneId: zone.id },
                  zone.x,
                  zone.y
                )
              }
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={pts}
                fill="#A855F7"
                fillOpacity={isSel ? 0.24 : 0.1}
                stroke={isSel ? '#E9D5FF' : '#C084FC'}
                strokeWidth={isSel ? 3.2 : 2}
                strokeDasharray={isSel ? 'none' : '7 4'}
              />
              <g transform={`translate(${centerPt.x.toFixed(1)}, ${centerPt.y.toFixed(1)})`} pointerEvents="none">
                <rect x="-46" y="-10" width="92" height="19" rx="5" fill="#120D14" fillOpacity="0.88" stroke="#C084FC" strokeWidth="1.3" />
                <text x="0" y="3" textAnchor="middle" fill="#E9D5FF" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {zone.elevation >= 0 ? `DECK +${zone.elevation}` : `PIT ${zone.elevation}`}
                </text>
              </g>
            </g>
          );
        })}

        {/* Draggable Custom Decorative Props */}
        {extra?.customProps.map((prop) => {
          const isSel = selectedPropId === prop.id;
          const meta = PLACEABLE_PROP_CATALOG.find((c) => c.kind === prop.kind);
          const hw = (meta?.halfW ?? 38) * prop.scale;
          const hh = (meta?.halfH ?? 30) * prop.scale;
          const pts = projectQuadPoints(
            [
              [prop.x - hw, prop.y - hh],
              [prop.x + hw, prop.y - hh],
              [prop.x + hw, prop.y + hh],
              [prop.x - hw, prop.y + hh],
            ],
            roomSize
          );
          const labelPt = projectFloor(prop.x, prop.y, roomSize);
          return (
            <g
              key={`prop-ed-${prop.id}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(
                  e,
                  { kind: 'PROP', propId: prop.id },
                  prop.x,
                  prop.y
                )
              }
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={pts}
                fill="#22D3EE"
                fillOpacity={isSel ? 0.28 : 0.14}
                stroke={isSel ? '#A5F3FC' : '#22D3EE'}
                strokeWidth={isSel ? 3.2 : 1.8}
                strokeDasharray={isSel ? 'none' : '5 3'}
              />
              <g transform={`translate(${labelPt.x.toFixed(1)}, ${labelPt.y.toFixed(1)})`} pointerEvents="none">
                <rect x="-34" y="-9" width="68" height="17" rx="5" fill="#120D14" fillOpacity="0.88" stroke="#22D3EE" strokeWidth="1.2" />
                <text x="0" y="3" textAnchor="middle" fill="#A5F3FC" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {(meta?.label ?? prop.kind).toUpperCase()}
                </text>
              </g>
            </g>
          );
        })}

        {/* Per-Table Real Pathfinding Obstacle Footprints (Interactive Drag Handles) */}
        {slots.map((slot) => {
          const rect = getTableObstacleRect(slot);
          const v = validationBySlot?.[slot.slotIndex];
          const isValid = v ? v.isValid : true;
          const isSelected = selectedTableIdx === slot.slotIndex;
          const points = projectQuadPoints(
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
