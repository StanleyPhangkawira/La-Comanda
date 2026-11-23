import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection, RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget, WallItemTransform } from '../../../utils/customRoomLayout';
import {
  getWallSpecCanonPose,
  isFixtureSupportedByWallPanels,
} from '../../../utils/editor/wallFixtureAttachment';
import { WallItemSpec } from '../../diorama3d/world1DecorZoneSync';

function projectWallQuad(
  proj: RoomProjectionApi,
  spec: WallItemSpec,
  along: number,
  height: number,
  roomSize: DioramaRoomSize
): { pts: string; centerX: number; centerY: number } {
  const b = proj.getRoomBounds(roomSize);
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

  const projected = corners.map(([x, y, z]) => proj.projectFloorAtHeight(x, y, z, roomSize));
  const pts = projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const center =
    spec.wall === 'back'
      ? proj.projectFloorAtHeight(along, b.canonTopY, height, roomSize)
      : proj.projectFloorAtHeight(
          spec.wall === 'left' ? b.canonLeftX : b.canonRightX,
          along,
          height,
          roomSize
        );
  return { pts, centerX: center.x, centerY: center.y };
}

interface DioramaWallFixturesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  wallSpecs: WallItemSpec[];
  wallItemsMap?: Record<string, WallItemTransform>;
  overlappingWallIds: Set<string>;
  editorSelection: RoomEditorTarget | null;
  hoveredId: string | null;
  setHoveredId: React.Dispatch<React.SetStateAction<string | null>>;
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

/**
 * Zero-resting-outline hit handles for wall-mounted fixtures.
 * Highlights ONLY on hover, selection, or overlap conflict.
 */
export const DioramaWallFixturesOverlaySVG: React.FC<DioramaWallFixturesOverlaySVGProps> = ({
  roomSize,
  wallSpecs,
  wallItemsMap,
  overlappingWallIds,
  editorSelection,
  hoveredId,
  setHoveredId,
  onEditorHoverTarget,
  onEditorTargetPointerDown,
}) => {
  const proj = useRoomProjection();
  const wallPanels = proj.env.customizationExtra?.wallPanels;
  const bounds = proj.getRoomBounds(roomSize);

  return (
    <>
      {wallSpecs.map((spec) => {
        const override = wallItemsMap?.[spec.id];
        if (override?.hidden) return null;
        if (wallPanels !== undefined) {
          const pose = getWallSpecCanonPose(spec, bounds, wallItemsMap);
          if (!isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, wallPanels)) {
            return null;
          }
        }
        const along = override
          ? Math.max(spec.minAlong, Math.min(spec.maxAlong, override.along))
          : spec.defaultAlong;
        const height = override
          ? Math.max(spec.minHeight, Math.min(spec.maxHeight, override.height))
          : spec.defaultHeight;
        const target: RoomEditorTarget = {
          kind: 'WALL_ITEM',
          itemId: spec.id,
          wall: spec.wall,
        };
        const isSel =
          editorSelection?.kind === 'WALL_ITEM' && editorSelection.itemId === spec.id;
        const isHov = hoveredId === `wall_${spec.id}`;
        const isOverlapping = overlappingWallIds.has(spec.id);
        const show = isOverlapping || isSel || isHov;
        const { pts, centerX, centerY } = projectWallQuad(proj, spec, along, height, roomSize);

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
            onPointerEnter={(e) => {
              setHoveredId(`wall_${spec.id}`);
              onEditorHoverTarget?.(
                target,
                isOverlapping ? `${spec.label} (Overlapping)` : spec.label,
                e.clientX,
                e.clientY
              );
            }}
            onPointerLeave={() => {
              setHoveredId((prev) => (prev === `wall_${spec.id}` ? null : prev));
              onEditorHoverTarget?.(null, null);
            }}
            onPointerDown={(e) => onEditorTargetPointerDown?.(e, target, along, height)}
            onClick={(e) => e.stopPropagation()}
          >
            <polygon
              points={pts}
              fill={fillHex}
              fillOpacity={isOverlapping ? 0.3 : isSel ? 0.2 : isHov ? 0.12 : 0.001}
              stroke={show ? strokeHex : 'transparent'}
              strokeOpacity={isOverlapping || isSel ? 0.95 : 0.75}
              strokeWidth={isOverlapping || isSel ? 2.6 : 1.6}
            />
            {isOverlapping && (
              <g
                transform={`translate(${centerX.toFixed(1)}, ${centerY.toFixed(1)})`}
                pointerEvents="none"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="9"
                  fill="#4C0519"
                  fillOpacity="0.94"
                  stroke="#FDA4AF"
                  strokeWidth="1.5"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="#FECDD3"
                  fontSize="10"
                  fontWeight="900"
                >
                  !
                </text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
};
