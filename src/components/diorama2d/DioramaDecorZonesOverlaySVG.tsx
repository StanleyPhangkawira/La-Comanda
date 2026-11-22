import React, { useState } from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  DioramaRoomSize,
  getRoomBounds,
  projectFloor,
  projectFloorAtHeight,
  projectQuadPoints,
} from './dioramaPerspective';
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
  WallItemSpec,
} from '../diorama3d/world1DecorZoneSync';

interface DioramaDecorZonesOverlaySVGProps {
  theme?: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  isFloorUpgraded?: boolean;
  isDecorUpgraded?: boolean;
  isExperimental?: boolean;
  editorSelection: RoomEditorTarget | null;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent<SVGElement>,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

function projectWallQuad(
  spec: WallItemSpec,
  along: number,
  height: number,
  roomSize: DioramaRoomSize
): { pts: string; centerX: number; centerY: number } {
  const b = getRoomBounds(roomSize);
  const loA = along - spec.halfW;
  const hiA = along + spec.halfW;
  const loH = height - spec.halfH;
  const hiH = height + spec.halfH;

  let corners: Array<[number, number, number]>;
  if (spec.wall === 'back') {
    corners = [
      [loA, b.canonTopY, hiH],
      [hiA, b.canonTopY, hiH],
      [hiA, b.canonTopY, loH],
      [loA, b.canonTopY, loH],
    ];
  } else {
    const wallX = spec.wall === 'left' ? b.canonLeftX : b.canonRightX;
    corners = [
      [wallX, loA, hiH],
      [wallX, hiA, hiH],
      [wallX, hiA, loH],
      [wallX, loA, loH],
    ];
  }

  const projected = corners.map(([x, y, z]) => projectFloorAtHeight(x, y, z, roomSize));
  const pts = projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const center =
    spec.wall === 'back'
      ? projectFloorAtHeight(along, b.canonTopY, height, roomSize)
      : projectFloorAtHeight(
          spec.wall === 'left' ? b.canonLeftX : b.canonRightX,
          along,
          height,
          roomSize
        );
  return { pts, centerX: center.x, centerY: center.y };
}

export const DioramaDecorZonesOverlaySVG: React.FC<DioramaDecorZonesOverlaySVGProps> = ({
  theme,
  roomSize,
  customShape = null,
  isFloorUpgraded = false,
  isDecorUpgraded = false,
  isExperimental = false,
  editorSelection,
  onStepRoomEdge,
  onEditorTargetPointerDown,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const customLayout = getActiveCustomRoomLayout();
  const dzMap = customLayout?.decorZones;
  const wallItemsMap = customLayout?.wallItems;
  const b = getRoomBounds(roomSize);

  // 0. Four Interactive Room Edge Handles (hover & drag to expand/shrink from any side)
  const edgeBand = 24;
  const midX = (b.canonLeftX + b.canonRightX) * 0.5;
  const midY = (b.canonTopY + b.canonBotY) * 0.5;
  const edgeSpecs: Array<{
    edge: RoomEdge;
    label: string;
    cursor: string;
    originX: number;
    originY: number;
    quad: [[number, number], [number, number], [number, number], [number, number]];
  }> = [
    {
      edge: 'left',
      label: '◄ DRAG LEFT EDGE',
      cursor: 'cursor-ew-resize',
      originX: b.canonLeftX,
      originY: midY,
      quad: [
        [b.canonLeftX - edgeBand, b.canonTopY + 30],
        [b.canonLeftX + edgeBand, b.canonTopY + 30],
        [b.canonLeftX + edgeBand, b.canonBotY - 30],
        [b.canonLeftX - edgeBand, b.canonBotY - 30],
      ],
    },
    {
      edge: 'right',
      label: 'DRAG RIGHT EDGE ►',
      cursor: 'cursor-ew-resize',
      originX: b.canonRightX,
      originY: midY,
      quad: [
        [b.canonRightX - edgeBand, b.canonTopY + 30],
        [b.canonRightX + edgeBand, b.canonTopY + 30],
        [b.canonRightX + edgeBand, b.canonBotY - 30],
        [b.canonRightX - edgeBand, b.canonBotY - 30],
      ],
    },
    {
      edge: 'back',
      label: '▲ DRAG TOP EDGE',
      cursor: 'cursor-ns-resize',
      originX: midX,
      originY: b.canonTopY,
      quad: [
        [b.canonLeftX + 50, b.canonTopY - edgeBand],
        [b.canonRightX - 50, b.canonTopY - edgeBand],
        [b.canonRightX - 50, b.canonTopY + edgeBand],
        [b.canonLeftX + 50, b.canonTopY + edgeBand],
      ],
    },
    {
      edge: 'front',
      label: '▼ DRAG BOTTOM EDGE',
      cursor: 'cursor-ns-resize',
      originX: midX,
      originY: b.canonBotY,
      quad: [
        [b.canonLeftX + 50, b.canonBotY - edgeBand],
        [b.canonRightX - 50, b.canonBotY - edgeBand],
        [b.canonRightX - 50, b.canonBotY + edgeBand],
        [b.canonLeftX + 50, b.canonBotY + edgeBand],
      ],
    },
  ];

  // 1. Floor Decor Zones (decoupled from Chef's Table; carpet only when floor upgraded)
  const defLayout = createDefaultCustomRoomLayout(roomSize);
  const kTop = b.kitchenTopY ?? b.canonTopY;
  const kBot = b.kitchenBotY ?? b.canonBotY;
  const kHalfW = Math.max(48, (b.kitchenRightX - b.kitchenLeftX) * 0.5);
  const kHalfH = Math.max(48, (kBot - kTop) * 0.5);
  const kfX = dzMap?.kitchenFloor?.x ?? defLayout.kitchenZone.x + (customLayout?.offsetX ?? 0);
  const kfY = dzMap?.kitchenFloor?.y ?? defLayout.kitchenZone.y + (customLayout?.offsetY ?? 0);

  const floorDecorSpecs: Array<{
    id: EditableDecorId;
    label: string;
    x: number;
    y: number;
    hw: number;
    hh: number;
    quadPts: string;
  }> = [
    {
      id: 'kitchenFloor',
      label: 'KITCHEN FLOOR',
      x: kfX,
      y: kfY,
      hw: kHalfW,
      hh: kHalfH,
      quadPts: projectQuadPoints(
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
      label: 'CENTER RUG',
      x: cx,
      y: cy,
      hw: 185,
      hh: 120,
      quadPts: projectQuadPoints(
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

  // 2. Per-world individual wall fixtures + overlap detection (red highlight on overlap)
  const wallSpecs = theme
    ? getWorldWallItemSpecs(theme, roomSize, customShape, isDecorUpgraded, isExperimental)
    : [];
  const overlappingWallIds = computeWallItemOverlaps(wallSpecs, wallItemsMap);

  return (
    <>
      {/* 4 Hover-Revealed Tap-to-Expand / Shrink Room Edge Controls */}
      {edgeSpecs.map((es) => {
        const isHov = hoveredId === `edge_${es.edge}`;
        const pts = projectQuadPoints(es.quad, roomSize);
        const labelPt = projectFloor(es.originX, es.originY, roomSize);
        const step = es.edge === 'left' || es.edge === 'right' ? 80 : 60;
        const expandArrow =
          es.edge === 'left' ? '◄ +' : es.edge === 'right' ? '+ ►' : es.edge === 'back' ? '▲ +' : '+ ▼';
        const shrinkArrow =
          es.edge === 'left' ? '► -' : es.edge === 'right' ? '- ◄' : es.edge === 'back' ? '▼ -' : '- ▲';

        return (
          <g
            key={`room-edge-${es.edge}`}
            data-diorama-interactive="true"
            onPointerEnter={() => setHoveredId(`edge_${es.edge}`)}
            onPointerLeave={() =>
              setHoveredId((prev) => (prev === `edge_${es.edge}` ? null : prev))
            }
          >
            <polygon
              points={pts}
              fill="#22D3EE"
              fillOpacity={isHov ? 0.14 : 0.005}
              stroke={isHov ? '#67E8F9' : 'transparent'}
              strokeWidth={1.8}
              strokeDasharray="6 4"
            />
            {isHov && onStepRoomEdge && (
              <g transform={`translate(${labelPt.x.toFixed(1)}, ${labelPt.y.toFixed(1)})`}>
                <g
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onStepRoomEdge(es.edge, step);
                  }}
                >
                  <rect
                    x="-44"
                    y="-13"
                    width="42"
                    height="26"
                    rx="7"
                    fill="#0284C7"
                    stroke="#7DD3FC"
                    strokeWidth="1.5"
                  />
                  <text
                    x="-23"
                    y="4"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="900"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {expandArrow}
                  </text>
                </g>
                <g
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onStepRoomEdge(es.edge, -step);
                  }}
                >
                  <rect
                    x="2"
                    y="-13"
                    width="42"
                    height="26"
                    rx="7"
                    fill="#1E1B2E"
                    stroke="#94A3B8"
                    strokeWidth="1.4"
                  />
                  <text
                    x="23"
                    y="4"
                    textAnchor="middle"
                    fill="#E2E8F0"
                    fontSize="11"
                    fontWeight="900"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {shrinkArrow}
                  </text>
                </g>
              </g>
            )}
          </g>
        );
      })}

      {/* Floor Decor Zones */}
      {floorDecorSpecs.map((spec) => {
        const isSel =
          editorSelection?.kind === 'DECOR_ZONE' && editorSelection.decorId === spec.id;
        const isHov = hoveredId === `floor_${spec.id}`;
        const labelPt = projectFloor(spec.x, spec.y, roomSize);

        return (
          <g
            key={`decor-zone-${spec.id}`}
            data-diorama-interactive="true"
            className="cursor-grab active:cursor-grabbing"
            onPointerEnter={() => setHoveredId(`floor_${spec.id}`)}
            onPointerLeave={() =>
              setHoveredId((prev) => (prev === `floor_${spec.id}` ? null : prev))
            }
            onPointerDown={(e) =>
              onEditorTargetPointerDown?.(
                e,
                { kind: 'DECOR_ZONE', decorId: spec.id },
                spec.x,
                spec.y
              )
            }
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={spec.quadPts}
              fill="#F59E0B"
              fillOpacity={isSel ? 0.22 : isHov ? 0.14 : 0.04}
              stroke={isSel ? '#FDE68A' : '#F59E0B'}
              strokeOpacity={isSel || isHov ? 0.95 : 0.45}
              strokeWidth={isSel ? 3 : 1.6}
              strokeDasharray={isSel ? 'none' : '8 5'}
            />
            {(isSel || isHov) && (
              <g
                transform={`translate(${labelPt.x.toFixed(1)}, ${labelPt.y.toFixed(1)})`}
                pointerEvents="none"
              >
                <rect
                  x="-46"
                  y="-9"
                  width="92"
                  height="18"
                  rx="5"
                  fill="#120D14"
                  fillOpacity="0.9"
                  stroke="#F59E0B"
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="#FDE68A"
                  fontSize="8.8"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {spec.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Individual Wall Fixtures (red when overlapping!) */}
      {wallSpecs.map((spec) => {
        const override = wallItemsMap?.[spec.id];
        if (override?.hidden) return null;
        const along = override ? override.along : spec.defaultAlong;
        const height = override ? override.height : spec.defaultHeight;
        const isSel =
          editorSelection?.kind === 'WALL_ITEM' && editorSelection.itemId === spec.id;
        const isHov = hoveredId === `wall_${spec.id}`;
        const isOverlapping = overlappingWallIds.has(spec.id);
        const { pts, centerX, centerY } = projectWallQuad(spec, along, height, roomSize);

        const fillHex = isOverlapping ? '#F43F5E' : '#A855F7';
        const strokeHex = isOverlapping
          ? '#FDA4AF'
          : isSel
          ? '#E9D5FF'
          : '#C084FC';

        return (
          <g
            key={`wall-item-${spec.id}`}
            data-diorama-interactive="true"
            className="cursor-grab active:cursor-grabbing"
            onPointerEnter={() => setHoveredId(`wall_${spec.id}`)}
            onPointerLeave={() =>
              setHoveredId((prev) => (prev === `wall_${spec.id}` ? null : prev))
            }
            onPointerDown={(e) =>
              onEditorTargetPointerDown?.(
                e,
                { kind: 'WALL_ITEM', itemId: spec.id, wall: spec.wall },
                along,
                height
              )
            }
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={pts}
              fill={fillHex}
              fillOpacity={isOverlapping ? 0.36 : isSel ? 0.28 : isHov ? 0.18 : 0.05}
              stroke={strokeHex}
              strokeOpacity={isOverlapping || isSel || isHov ? 0.98 : 0.5}
              strokeWidth={isOverlapping || isSel ? 3.2 : 1.6}
              strokeDasharray={isOverlapping || isSel ? 'none' : '5 4'}
            />
            {(isSel || isHov || isOverlapping) && (
              <g
                transform={`translate(${centerX.toFixed(1)}, ${centerY.toFixed(1)})`}
                pointerEvents="none"
              >
                <rect
                  x="-48"
                  y="-9"
                  width="96"
                  height="18"
                  rx="5"
                  fill={isOverlapping ? '#4C0519' : '#120D14'}
                  fillOpacity="0.94"
                  stroke={strokeHex}
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill={isOverlapping ? '#FECDD3' : '#F3E8FF'}
                  fontSize="8.5"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {isOverlapping ? `${spec.label.toUpperCase()} !` : spec.label.toUpperCase()}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
};
