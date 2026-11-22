import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection, RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { RoomEditorTarget, WallItemTransform } from '../../../utils/customRoomLayout';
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
  onEditorTargetPointerDown?: (
    e: React.PointerEvent<SVGElement>,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
}

/**
 * Interactive drag handles for wall-mounted fixtures (windows, sconces, porcelain plates, signage)
 * with overlap warning highlighting.
 */
export const DioramaWallFixturesOverlaySVG: React.FC<DioramaWallFixturesOverlaySVGProps> = ({
  roomSize,
  wallSpecs,
  wallItemsMap,
  overlappingWallIds,
  editorSelection,
  hoveredId,
  setHoveredId,
  onEditorTargetPointerDown,
}) => {
  const proj = useRoomProjection();

  return (
    <>
      {wallSpecs.map((spec) => {
        const override = wallItemsMap?.[spec.id];
        if (override?.hidden) return null;
        const along = override ? override.along : spec.defaultAlong;
        const height = override ? override.height : spec.defaultHeight;
        const isSel =
          editorSelection?.kind === 'WALL_ITEM' && editorSelection.itemId === spec.id;
        const isHov = hoveredId === `wall_${spec.id}`;
        const isOverlapping = overlappingWallIds.has(spec.id);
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
