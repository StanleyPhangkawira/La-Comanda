import React, { useMemo } from 'react';
import { TableSlot } from '../../types/game';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import { RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { getActiveRoomCustomizationExtra } from '../../utils/roomPresetsStorage';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import { DioramaDecorZonesOverlaySVG } from './DioramaDecorZonesOverlaySVG';
import { DioramaTableFootprintsOverlaySVG } from './DioramaTableFootprintsOverlaySVG';
import { buildEditorOverlayGeom } from './editorOverlay/buildEditorOverlayGeom';
import { DioramaEditorExtrasOverlaySVG } from './editorOverlay/DioramaEditorExtrasOverlaySVG';
import { DioramaDeckHandlesOverlaySVG } from './editorOverlay/DioramaDeckHandlesOverlaySVG';
import { DioramaWallHandlesOverlaySVG } from './editorOverlay/DioramaWallHandlesOverlaySVG';
import { useWallHandleDrag } from '../diorama3d/editor/useWallHandleDrag';
import { seedDefaultWallPanels } from '../../utils/editor/wallFixtureAttachment';
import type { DeckEdgeSide } from '../../utils/editor/cozyContextRules';
import {
  BuildBrushKind,
  makeEditorTargetKey,
  RoomEditorToolMode,
} from './viewer/editor/editorToolTypes';
import {
  RoomEditorInteractionStore,
  useEditorHoveredTargetKey,
} from '../../state/roomEditorInteractionStore';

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
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  editorInteractionStore?: RoomEditorInteractionStore;
  hoveredTargetKey?: string | null;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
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
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckEdgeSide) => void;
  onDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
}

/**
 * Tiny Glade-inspired zero-clutter 3D/2D Room Editor hit layer:
 * - Zero resting outlines or permanent text clutter on the diorama floor
 * - Crisp highlights reveal ONLY on hover, tap/selection, or blocked validation
 * - Hover-only table seat-stretch orb (2p <-> 4p <-> 6p) on dining tables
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
    editorToolMode = 'MOVE',
    activeBuildBrush = 'ADD_ROOM',
    editorInteractionStore,
    hoveredTargetKey: hoveredTargetKeyProp = null,
    onStepRoomEdge,
    onEditorHoverTarget,
    onEditorTargetPointerDown,
    onEditorStretchTableStart,
    onDeckEdgeStart,
    onDeckHeightStart,
  }) => {
    const hoveredTargetKey = useEditorHoveredTargetKey(
      editorInteractionStore,
      hoveredTargetKeyProp
    );
    const proj = useRoomProjection();
    const geom = useMemo(
      () => buildEditorOverlayGeom(proj, roomSize),
      [proj, roomSize, roomLayoutRev]
    );

    const extra = useMemo(
      () => (proj.hasProvider ? proj.env.customizationExtra : getActiveRoomCustomizationExtra()),
      [proj.hasProvider, proj.env.customizationExtra, customizationRev, roomLayoutRev]
    );
    const { handleWallHandleStart: handleBuildWallHandleStart } = useWallHandleDrag({
      roomSize,
      extra,
      proj,
    });

    const isWaitingSelected = editorSelection?.kind === 'WAITING_LINE';
    const isKitchenSelected = editorSelection?.kind === 'KITCHEN';
    const selectedTableIdx =
      editorSelection?.kind === 'TABLE' ? editorSelection.slotIndex : null;
    const selectedStationId =
      editorSelection?.kind === 'STATION' ? editorSelection.stationId : null;

    // When painting/stamping directly onto the floor, pass clicks through resting furniture
    const passThroughItems =
      editorToolMode === 'TABLES' ||
      editorToolMode === 'PROPS' ||
      editorToolMode === 'BUILD';

    const cursorClass =
      editorToolMode === 'ERASE'
        ? 'cursor-crosshair'
        : editorToolMode === 'PAINT' || editorToolMode === 'CLONE'
        ? 'cursor-pointer'
        : 'cursor-grab active:cursor-grabbing';

    return (
      <g data-table-editor-overlay="true">
        {/* Whisper-thin room boundary only in Build mode */}
        {editorToolMode === 'BUILD' && (
          <polygon
            points={
              extra?.customContour && extra.customContour.length >= 4
                ? proj.projectQuadPoints(extra.customContour, roomSize)
                : geom.diningBoundsPts
            }
            fill="none"
            stroke="#FFF8E7"
            strokeOpacity="0.28"
            strokeWidth="1.8"
            strokeDasharray="8 6"
            pointerEvents="none"
          />
        )}

        {/* Subtle Projected Alignment Grid when Snap is toggled on */}
        {snapGrid && (
          <g stroke="#FFFDF7" strokeOpacity="0.065" strokeWidth="1" pointerEvents="none">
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

        {/* Outer Room Pull Handles, Floor Decor Zones & Wall Fixtures */}
        <DioramaDecorZonesOverlaySVG
          theme={theme}
          roomSize={roomSize}
          customShape={customShape}
          isFloorUpgraded={isFloorUpgraded}
          isDecorUpgraded={isDecorUpgraded}
          isExperimental={isExperimental}
          editorSelection={editorSelection}
          editorToolMode={editorToolMode}
          activeBuildBrush={activeBuildBrush}
          hoveredTargetKey={hoveredTargetKey}
          onStepRoomEdge={onStepRoomEdge}
          onEditorHoverTarget={onEditorHoverTarget}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
        />

        {/* Draggable Customer Waiting Line Zone (zero resting outline) */}
        {geom.waitingZone && !passThroughItems && (
          <g
            data-diorama-interactive="true"
            className={cursorClass}
            onPointerEnter={(e) =>
              onEditorHoverTarget?.({ kind: 'WAITING_LINE' }, 'Waiting Line', e.clientX, e.clientY)
            }
            onPointerLeave={() => onEditorHoverTarget?.(null, null)}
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
            {(() => {
              const isHov = hoveredTargetKey === 'waiting_line';
              const show = isWaitingSelected || isHov;
              return (
                <>
                  <polygon
                    points={geom.waitingZone!.quadPts}
                    fill="#FACC15"
                    fillOpacity={isWaitingSelected ? 0.2 : isHov ? 0.11 : 0.001}
                    stroke={show ? '#FEF08A' : 'transparent'}
                    strokeOpacity={isWaitingSelected ? 0.95 : 0.72}
                    strokeWidth={isWaitingSelected ? 2.6 : 1.8}
                  />
                  {show &&
                    geom.waitingZone!.dots.map(({ idx, pt }) => (
                      <circle
                        key={`wq-dot-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={8 * pt.scale}
                        fill="#18111C"
                        fillOpacity="0.65"
                        stroke="#FACC15"
                        strokeWidth="1.4"
                        pointerEvents="none"
                      />
                    ))}
                </>
              );
            })()}
          </g>
        )}

        {/* Draggable Chef & Kitchen Area Zone (zero resting outline) */}
        {geom.kitchenZone && !passThroughItems && (
          <g
            data-diorama-interactive="true"
            className={cursorClass}
            onPointerEnter={(e) =>
              onEditorHoverTarget?.({ kind: 'KITCHEN' }, 'Chef & Pass', e.clientX, e.clientY)
            }
            onPointerLeave={() => onEditorHoverTarget?.(null, null)}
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
            {(() => {
              const isHov = hoveredTargetKey === 'kitchen';
              const show = isKitchenSelected || isHov;
              return (
                <>
                  <polygon
                    points={geom.kitchenZone!.quadPts}
                    fill="#F472B6"
                    fillOpacity={isKitchenSelected ? 0.2 : isHov ? 0.11 : 0.001}
                    stroke={show ? '#FBCFE8' : 'transparent'}
                    strokeOpacity={isKitchenSelected ? 0.95 : 0.72}
                    strokeWidth={isKitchenSelected ? 2.6 : 1.8}
                  />
                  {show && (
                    <g
                      transform={`translate(${geom.kitchenZone!.passWalkPt.x.toFixed(1)}, ${geom.kitchenZone!.passWalkPt.y.toFixed(1)})`}
                      pointerEvents="none"
                    >
                      <circle
                        cx="0"
                        cy="0"
                        r="11"
                        fill="#18111C"
                        fillOpacity="0.88"
                        stroke="#34D399"
                        strokeWidth="1.8"
                      />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#34D399"
                        fontSize="11"
                        fontWeight="900"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {geom.kitchenZone!.passSide === 'left' ? '→' : '←'}
                      </text>
                    </g>
                  )}
                </>
              );
            })()}
          </g>
        )}

        {/* Draggable Station Footprints (zero resting outline) */}
        {!passThroughItems &&
          geom.stations.map((st) => {
            const target: RoomEditorTarget = { kind: 'STATION', stationId: st.id };
            const key = makeEditorTargetKey(target);
            const isSel = selectedStationId === st.id;
            const isHov = hoveredTargetKey === key;
            const show = isSel || isHov;
            return (
              <g
                key={`st-ed-${st.id}`}
                data-diorama-interactive="true"
                className={cursorClass}
                onPointerEnter={(e) =>
                  onEditorHoverTarget?.(target, st.label, e.clientX, e.clientY)
                }
                onPointerLeave={() => onEditorHoverTarget?.(null, null)}
                onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, st.x, st.y)}
                onClick={(e) => e.stopPropagation()}
              >
                <polygon
                  points={st.quadPts}
                  fill="#F59E0B"
                  fillOpacity={isSel ? 0.22 : isHov ? 0.12 : 0.001}
                  stroke={show ? '#FDE047' : 'transparent'}
                  strokeOpacity={isSel ? 0.95 : 0.74}
                  strokeWidth={isSel ? 2.6 : 1.8}
                />
              </g>
            );
          })}

        {/* Draggable Elevation Zones & Custom Decorative Props */}
        {!passThroughItems && (
          <DioramaEditorExtrasOverlaySVG
            roomSize={roomSize}
            extra={extra}
            editorSelection={editorSelection}
            editorToolMode={editorToolMode}
            hoveredTargetKey={hoveredTargetKey}
            cursorClass={cursorClass}
            onEditorHoverTarget={onEditorHoverTarget}
            onEditorTargetPointerDown={onEditorTargetPointerDown}
            onDeckEdgeStart={onDeckEdgeStart}
            onDeckHeightStart={onDeckHeightStart}
          />
        )}

        {/* Selected Deck or Wall live handles remain accessible right after sculpting in Build mode */}
        {passThroughItems &&
          editorToolMode === 'BUILD' &&
          editorSelection?.kind === 'ELEVATION' &&
          (() => {
            const selZone = extra?.elevationZones.find(
              (z) => z.id === editorSelection.zoneId
            );
            return selZone ? (
              <DioramaDeckHandlesOverlaySVG
                roomSize={roomSize}
                zone={selZone}
                onDeckEdgeStart={onDeckEdgeStart}
                onDeckHeightStart={onDeckHeightStart}
              />
            ) : null;
          })()}

        {passThroughItems &&
          editorToolMode === 'BUILD' &&
          editorSelection?.kind === 'WALL_PANEL' &&
          (() => {
            const b = proj.getRoomBounds(roomSize);
            const panels =
              extra?.wallPanels !== undefined
                ? extra.wallPanels
                : seedDefaultWallPanels({
                    leftX: b.canonLeftX,
                    rightX: b.canonRightX,
                    topY: b.canonTopY,
                    botY: b.canonBotY,
                  });
            const selPanel = panels.find((w) => w.id === editorSelection.wallId);
            return selPanel ? (
              <DioramaWallHandlesOverlaySVG
                roomSize={roomSize}
                panel={selPanel}
                isSelected={true}
                onWallHandleStart={handleBuildWallHandleStart}
              />
            ) : null;
          })()}

        {/* Per-Table & Unified Counter Bar Interactive Footprints + Hover-Only Seat-Stretch Orb */}
        {!passThroughItems && (
          <DioramaTableFootprintsOverlaySVG
            roomSize={roomSize}
            slots={slots}
            selectedTableIdx={selectedTableIdx}
            validationBySlot={validationBySlot}
            editorToolMode={editorToolMode}
            hoveredTargetKey={hoveredTargetKey}
            cursorClass={cursorClass}
            onEditorHoverTarget={onEditorHoverTarget}
            onEditorTargetPointerDown={onEditorTargetPointerDown}
            onEditorStretchTableStart={onEditorStretchTableStart}
          />
        )}
      </g>
    );
  }
);

DioramaTableEditorOverlaySVG.displayName = 'DioramaTableEditorOverlaySVG';
