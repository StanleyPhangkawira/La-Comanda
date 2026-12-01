import React, { useMemo } from 'react';
import { TableSlot } from '../../types/game';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import { RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import { DioramaDecorZonesOverlaySVG } from './DioramaDecorZonesOverlaySVG';
import { DioramaTableFootprintsOverlaySVG } from './DioramaTableFootprintsOverlaySVG';
import { buildEditorOverlayGeom } from './editorOverlay/buildEditorOverlayGeom';
import { DioramaEditorExtrasOverlaySVG } from './editorOverlay/DioramaEditorExtrasOverlaySVG';
import type { DeckResizeHandle } from '../diorama3d/editor/useDeckHandleDrag';
import {
  BuildBrushKind,
  RoomEditorToolMode,
} from './viewer/editor/editorToolTypes';
import { RoomEditorInteractionStore } from '../../state/roomEditorInteractionStore';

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
  onDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckResizeHandle) => void;
  onDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
}

/**
 * Purely visual SVG telemetry overlay for the 3D Room Editor:
 * - Subtle projected snap grid when Grid Snap is active
 * - Selected waiting-queue seat dots & kitchen pass direction indicator
 * - Blocked red table footprints & overlapping wall-fixture warning icons
 * - Compact corner `×` quick-remove button on selected carved wall openings
 *
 * All picking, center-vs-edge-vs-halo hover cursors, and dragging run natively in 3D space
 * via `evaluateUnifiedEditorHoverAtClient` + `useUnifiedObjectHandleDrag`.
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
  }) => {
    const proj = useRoomProjection();
    const geom = useMemo(
      () => buildEditorOverlayGeom(proj, roomSize),
      [proj, roomSize, roomLayoutRev]
    );

    const extra = useMemo(
      () => (proj.hasProvider ? proj.env.customizationExtra : null),
      [proj.hasProvider, proj.env.customizationExtra, customizationRev, roomLayoutRev]
    );

    const isWaitingSelected = editorSelection?.kind === 'WAITING_LINE';
    const isKitchenSelected = editorSelection?.kind === 'KITCHEN';
    const selectedTableIdx =
      editorSelection?.kind === 'TABLE' ? editorSelection.slotIndex : null;

    const passThroughItems =
      editorToolMode === 'TABLES' ||
      editorToolMode === 'PROPS' ||
      editorToolMode === 'BUILD';

    return (
      <g data-table-editor-overlay="true">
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

        {/* Overlapping Wall Fixture Warning Badges (pointerEvents=none) */}
        <DioramaDecorZonesOverlaySVG
          theme={theme}
          roomSize={roomSize}
          customShape={customShape}
          isFloorUpgraded={isFloorUpgraded}
          isDecorUpgraded={isDecorUpgraded}
          isExperimental={isExperimental}
          editorSelection={editorSelection}
          editorToolMode={editorToolMode}
        />

        {/* Selected Waiting Line Queue Position Dots (purely visual) */}
        {geom.waitingZone && !passThroughItems && isWaitingSelected && (
          <g pointerEvents="none">
            {geom.waitingZone.dots.map(({ idx, pt }) => (
              <circle
                key={`wq-dot-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={7.5 * pt.scale}
                fill="#18111C"
                fillOpacity="0.72"
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
            ))}
          </g>
        )}

        {/* Selected Kitchen Pass Walk Direction Indicator (purely visual) */}
        {geom.kitchenZone && !passThroughItems && isKitchenSelected && (
          <g
            transform={`translate(${geom.kitchenZone.passWalkPt.x.toFixed(1)}, ${geom.kitchenZone.passWalkPt.y.toFixed(1)})`}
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
              {geom.kitchenZone.passSide === 'left' ? '→' : '←'}
            </text>
          </g>
        )}

        {/* Carved Opening Quick-Remove Corner Button */}
        {(!passThroughItems || editorToolMode === 'BUILD') && (
          <DioramaEditorExtrasOverlaySVG
            roomSize={roomSize}
            extra={extra}
            editorSelection={editorSelection}
            editorToolMode={editorToolMode}
          />
        )}

        {/* Blocked / Invalid Table Validation Highlight (pointerEvents=none) */}
        {!passThroughItems && (
          <DioramaTableFootprintsOverlaySVG
            roomSize={roomSize}
            slots={slots}
            selectedTableIdx={selectedTableIdx}
            validationBySlot={validationBySlot}
            editorToolMode={editorToolMode}
            hoveredTargetKey={null}
            cursorClass=""
          />
        )}
      </g>
    );
  }
);

DioramaTableEditorOverlaySVG.displayName = 'DioramaTableEditorOverlaySVG';
