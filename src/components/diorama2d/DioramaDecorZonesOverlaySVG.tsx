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
  hoveredTargetKey = null,
  onEditorHoverTarget,
  onEditorTargetPointerDown,
}) => {
  const [hoveredWallId, setHoveredWallId] = useState<string | null>(null);
  const proj = useRoomProjection();
  const customLayout = proj.hasProvider ? proj.env.customLayout : getActiveCustomRoomLayout();
  const dzMap = customLayout?.decorZones;
  const wallItemsMap = customLayout?.wallItems;
  const b = proj.getRoomBounds(roomSize);

  const passThroughZones =
    editorToolMode === 'TABLES' ||
    editorToolMode === 'PROPS' ||
    editorToolMode === 'BUILD';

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
    // Exact 32-segment projected oval matching the oval Center Rug shape (never a rectangle!)
    const ovalPts: string[] = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const pt = proj.projectFloor(cx + Math.cos(a) * 282, cy + Math.sin(a) * 204, roomSize);
      ovalPts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
    }
    floorDecorSpecs.push({
      id: 'middleCarpet',
      label: 'Center Rug',
      x: cx,
      y: cy,
      quadPts: ovalPts.join(' '),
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
                fill="#FFFFFF"
                fillOpacity={0.001}
                stroke="transparent"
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
