import React from 'react';
import { DioramaRoomSize } from '../dioramaPerspective';
import { useRoomProjection, RoomProjectionApi } from '../perspective/RoomProjectionContext';
import { WallItemTransform } from '../../../utils/customRoomLayout';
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
  scaleX: number,
  scaleY: number,
  roomSize: DioramaRoomSize
) {
  const b = proj.getRoomBounds(roomSize);
  const hw = spec.halfW * scaleX;
  const hh = spec.halfH * scaleY;
  const at = (a: number, h: number) =>
    spec.wall === 'back'
      ? proj.projectFloorAtHeight(a, b.canonTopY, h, roomSize)
      : proj.projectFloorAtHeight(
          spec.wall === 'left' ? b.canonLeftX : b.canonRightX,
          a,
          h,
          roomSize
        );

  const cTL = at(along - hw, height + hh);
  const cTR = at(along + hw, height + hh);
  const cBR = at(along + hw, height - hh);
  const cBL = at(along - hw, height - hh);
  const p0 = spec.wall === 'left' ? cTR : cTL;
  const p1 = spec.wall === 'left' ? cTL : cTR;
  const p2 = spec.wall === 'left' ? cBR : cBL;
  const isFrontFacing = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x) > 0;
  const pts = [cTL, cTR, cBR, cBL].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const center = at(along, height);
  return { pts, isFrontFacing, centerX: center.x, centerY: center.y };
}

interface DioramaWallFixturesOverlaySVGProps {
  roomSize: DioramaRoomSize;
  wallSpecs: WallItemSpec[];
  wallItemsMap?: Record<string, WallItemTransform>;
  overlappingWallIds: Set<string>;
}

/**
 * Purely visual warning badges for overlapping wall-mounted fixtures (`pointerEvents="none"`).
 * All fixture hover cursors, wall-sliding, and window edge resizing run natively in 3D.
 */
export const DioramaWallFixturesOverlaySVG: React.FC<DioramaWallFixturesOverlaySVGProps> = ({
  roomSize,
  wallSpecs,
  wallItemsMap,
  overlappingWallIds,
}) => {
  const proj = useRoomProjection();
  const wallPanels = proj.env.customizationExtra?.wallPanels;
  const bounds = proj.getRoomBounds(roomSize);

  return (
    <g pointerEvents="none">
      {wallSpecs.map((spec) => {
        if (!overlappingWallIds.has(spec.id)) return null;
        const override = wallItemsMap?.[spec.id];
        if (override?.hidden) return null;
        if (wallPanels !== undefined) {
          const pose = getWallSpecCanonPose(spec, bounds, wallItemsMap);
          if (!isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, wallPanels)) {
            return null;
          }
        }
        const along =
          override?.along !== undefined
            ? Math.max(spec.minAlong, Math.min(spec.maxAlong, override.along))
            : spec.defaultAlong;
        const height =
          override?.height !== undefined
            ? Math.max(spec.minHeight, Math.min(spec.maxHeight, override.height))
            : spec.defaultHeight;
        const quad = projectWallQuad(
          proj,
          spec,
          along,
          height,
          override?.scaleX ?? 1,
          override?.scaleY ?? 1,
          roomSize
        );
        if (!quad.isFrontFacing) return null;

        return (
          <g key={`wall-overlap-${spec.id}`}>
            <polygon
              points={quad.pts}
              fill="#F43F5E"
              fillOpacity={0.26}
              stroke="#FDA4AF"
              strokeOpacity={0.95}
              strokeWidth={2.2}
            />
            <g transform={`translate(${quad.centerX.toFixed(1)}, ${quad.centerY.toFixed(1)})`}>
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
          </g>
        );
      })}
    </g>
  );
};
