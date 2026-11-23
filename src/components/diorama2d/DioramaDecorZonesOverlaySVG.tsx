import React, { useState } from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import { DioramaRoomSize } from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import {
  createDefaultCustomRoomLayout,
  EditableDecorId,
  getActiveCustomRoomLayout,
  RoomEdge,
  RoomEditorTarget,
} from '../../utils/customRoomLayout';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  computeWallItemOverlaps,
  getWorldWallItemSpecs,
} from '../diorama3d/world1DecorZoneSync';
import { DioramaWallFixturesOverlaySVG } from './editorOverlay/DioramaWallFixturesOverlaySVG';
import {
  BuildBrushKind,
  makeEditorTargetKey,
  RoomEditorToolMode,
} from './viewer/editor/editorToolTypes';

interface DioramaDecorZonesOverlaySVGProps {
  theme?: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  isFloorUpgraded?: boolean;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  editorSelection: RoomEditorTarget | null;
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  hoveredTargetKey?: string | null;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent<SVGElement>,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

export const DioramaDecorZonesOverlaySVG: React.FC<DioramaDecorZonesOverlaySVGProps> = ({
  theme,
  roomSize,
  customShape = null,
  isFloorUpgraded = false,
  isDecorUpgraded = false,
  isExperimental = false,
  editorSelection,
  editorToolMode = 'MOVE',
  activeBuildBrush = 'WALL_PULL',
  hoveredTargetKey = null,
  onEditorHoverTarget,
  onEditorTargetPointerDown,
}) => {
  const [hoveredEdge, setHoveredEdge] = useState<RoomEdge | null>(null);
  const [hoveredWallId, setHoveredWallId] = useState<string | null>(null);
  const proj = useRoomProjection();
  const customLayout = proj.hasProvider ? proj.env.customLayout : getActiveCustomRoomLayout();
  const dzMap = customLayout?.decorZones;
  const wallItemsMap = customLayout?.wallItems;
  const b = proj.getRoomBounds(roomSize);

  const showWallPullHandles =
    editorToolMode === 'MOVE' ||
    (editorToolMode === 'BUILD' && activeBuildBrush === 'WALL_PULL');
  const alwaysRevealWallPills =
    editorToolMode === 'BUILD' && activeBuildBrush === 'WALL_PULL';
  const passThroughZones =
    editorToolMode === 'TABLES' ||
    editorToolMode === 'PROPS' ||
    editorToolMode === 'BUILD';

  // 0. Four Smooth Continuous 60fps Draggable Outer Wall Pull Handles
  const edgeBand = 28;
  const midX = (b.canonLeftX + b.canonRightX) * 0.5;
  const midY = (b.canonTopY + b.canonBotY) * 0.5;
  const edgeSpecs: Array<{
    edge: RoomEdge;
    label: string;
    glyph: string;
    cursor: string;
    originX: number;
    originY: number;
    quad: [[number, number], [number, number], [number, number], [number, number]];
  }> = [
    {
      edge: 'left',
      label: 'Pull Left Wall',
      glyph: '◄ ►',
      cursor: 'cursor-ew-resize',
      originX: b.canonLeftX,
      originY: midY,
      quad: [
        [b.canonLeftX - edgeBand, b.canonTopY + 34],
        [b.canonLeftX + edgeBand, b.canonTopY + 34],
        [b.canonLeftX + edgeBand, b.canonBotY - 34],
        [b.canonLeftX - edgeBand, b.canonBotY - 34],
      ],
    },
    {
      edge: 'right',
      label: 'Pull Right Wall',
      glyph: '◄ ►',
      cursor: 'cursor-ew-resize',
      originX: b.canonRightX,
      originY: midY,
      quad: [
        [b.canonRightX - edgeBand, b.canonTopY + 34],
        [b.canonRightX + edgeBand, b.canonTopY + 34],
        [b.canonRightX + edgeBand, b.canonBotY - 34],
        [b.canonRightX - edgeBand, b.canonBotY - 34],
      ],
    },
    {
      edge: 'back',
      label: 'Pull Back Wall',
      glyph: '▲ ▼',
      cursor: 'cursor-ns-resize',
      originX: midX,
      originY: b.canonTopY,
      quad: [
        [b.canonLeftX + 52, b.canonTopY - edgeBand],
        [b.canonRightX - 52, b.canonTopY - edgeBand],
        [b.canonRightX - 52, b.canonTopY + edgeBand],
        [b.canonLeftX + 52, b.canonTopY + edgeBand],
      ],
    },
    {
      edge: 'front',
      label: 'Pull Front Edge',
      glyph: '▲ ▼',
      cursor: 'cursor-ns-resize',
      originX: midX,
      originY: b.canonBotY,
      quad: [
        [b.canonLeftX + 52, b.canonBotY - edgeBand],
        [b.canonRightX - 52, b.canonBotY - edgeBand],
        [b.canonRightX - 52, b.canonBotY + edgeBand],
        [b.canonLeftX + 52, b.canonBotY + edgeBand],
      ],
    },
  ];

  // 1. Floor Decor Zones (zero resting outlines)
  const defLayout = createDefaultCustomRoomLayout(roomSize);
  const kTop = b.kitchenTopY ?? b.canonTopY;
  const kBot = b.kitchenBotY ?? b.canonBotY;
  const kfX = dzMap?.kitchenFloor?.x ?? defLayout.kitchenZone.x + (customLayout?.offsetX ?? 0);
  const kfY = dzMap?.kitchenFloor?.y ?? defLayout.kitchenZone.y + (customLayout?.offsetY ?? 0);

  const floorDecorSpecs: Array<{
    id: EditableDecorId;
    label: string;
    x: number;
    y: number;
    quadPts: string;
  }> = [
    {
      id: 'kitchenFloor',
      label: 'Kitchen Floor',
      x: kfX,
      y: kfY,
      quadPts: proj.projectQuadPoints(
        [
          [b.kitchenLeftX, kTop],
          [b.kitchenRightX, kTop],
          [b.kitchenRightX, kBot],
          [b.kitchenLeftX, kBot],
        ],
        roomSize
      ),
    },
  ];

  if (isFloorUpgraded) {
    const cx = dzMap?.middleCarpet?.x ?? (roomSize === 'EXPANDED' ? 660 : 670);
    const cy = dzMap?.middleCarpet?.y ?? (roomSize === 'EXPANDED' ? 425 : 405);
    floorDecorSpecs.push({
      id: 'middleCarpet',
      label: 'Center Rug',
      x: cx,
      y: cy,
      quadPts: proj.projectQuadPoints(
        [
          [cx - 185, cy - 120],
          [cx + 185, cy - 120],
          [cx + 185, cy + 120],
          [cx - 185, cy + 120],
        ],
        roomSize
      ),
    });
  }

  // 2. Per-world individual wall fixtures + overlap detection
  const wallSpecs = theme
    ? getWorldWallItemSpecs(
        theme,
        roomSize,
        customShape,
        isDecorUpgraded,
        isExperimental,
        proj.overrides?.customLayout
      )
    : [];
  const overlappingWallIds = computeWallItemOverlaps(wallSpecs, wallItemsMap);

  return (
    <>
      {/* 4 Smooth Continuous Drag Outer Wall Pull Handles */}
      {showWallPullHandles &&
        edgeSpecs.map((es) => {
          const target: RoomEditorTarget = { kind: 'ROOM_EDGE', edge: es.edge };
          const isHov = hoveredEdge === es.edge;
          const showPill = isHov || alwaysRevealWallPills;
          const pts = proj.projectQuadPoints(es.quad, roomSize);
          const handlePt = proj.projectFloor(es.originX, es.originY, roomSize);

          return (
            <g
              key={`room-edge-${es.edge}`}
              data-diorama-interactive="true"
              className={es.cursor}
              onPointerEnter={(e) => {
                setHoveredEdge(es.edge);
                onEditorHoverTarget?.(target, es.label, e.clientX, e.clientY);
              }}
              onPointerLeave={() => {
                setHoveredEdge((prev) => (prev === es.edge ? null : prev));
                onEditorHoverTarget?.(null, null);
              }}
              onPointerDown={(e) =>
                onEditorTargetPointerDown?.(e, target, es.originX, es.originY)
              }
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={pts}
                fill="#FBBF24"
                fillOpacity={isHov ? 0.14 : 0.001}
                stroke={isHov ? '#FDE68A' : alwaysRevealWallPills ? '#FBBF24' : 'transparent'}
                strokeOpacity={isHov ? 0.9 : 0.45}
                strokeWidth={isHov ? 2.2 : 1.4}
              />
              {showPill && (
                <g
                  transform={`translate(${handlePt.x.toFixed(1)}, ${handlePt.y.toFixed(1)})`}
                  pointerEvents="none"
                >
                  <rect
                    x="-22"
                    y="-12"
                    width="44"
                    height="24"
                    rx="12"
                    fill="#18111C"
                    fillOpacity="0.94"
                    stroke={isHov ? '#FEF08A' : '#F59E0B'}
                    strokeWidth={isHov ? 2 : 1.5}
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#FEF08A"
                    fontSize="10"
                    fontWeight="900"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {es.glyph}
                  </text>
                </g>
              )}
            </g>
          );
        })}

      {/* Floor Decor Zones (zero resting outline) */}
      {!passThroughZones &&
        floorDecorSpecs.map((spec) => {
          const target: RoomEditorTarget = { kind: 'DECOR_ZONE', decorId: spec.id };
          const key = makeEditorTargetKey(target);
          const isSel =
            editorSelection?.kind === 'DECOR_ZONE' && editorSelection.decorId === spec.id;
          const isHov = hoveredTargetKey === key;

          return (
            <g
              key={`decor-zone-${spec.id}`}
              data-diorama-interactive="true"
              className="cursor-grab active:cursor-grabbing"
              onPointerEnter={(e) =>
                onEditorHoverTarget?.(target, spec.label, e.clientX, e.clientY)
              }
              onPointerLeave={() => onEditorHoverTarget?.(null, null)}
              onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, spec.x, spec.y)}
              onClick={(e) => e.stopPropagation()}
            >
              <polygon
                points={spec.quadPts}
                fill="#F59E0B"
                fillOpacity={isSel ? 0.18 : isHov ? 0.1 : 0.001}
                stroke={isSel || isHov ? '#FDE68A' : 'transparent'}
                strokeOpacity={isSel ? 0.92 : 0.7}
                strokeWidth={isSel ? 2.4 : 1.6}
              />
            </g>
          );
        })}

      {/* Individual Wall Fixtures (zero resting outline; coral on overlap) */}
      {!passThroughZones && (
        <DioramaWallFixturesOverlaySVG
          roomSize={roomSize}
          wallSpecs={wallSpecs}
          wallItemsMap={wallItemsMap}
          overlappingWallIds={overlappingWallIds}
          editorSelection={editorSelection}
          hoveredId={hoveredWallId}
          setHoveredId={setHoveredWallId}
          onEditorHoverTarget={onEditorHoverTarget}
          onEditorTargetPointerDown={onEditorTargetPointerDown}
        />
      )}
    </>
  );
};
