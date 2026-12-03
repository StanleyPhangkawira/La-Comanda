import React, { useMemo } from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  buildUnifiedFloorPaths,
  DioramaRoomSize,
  getRoomBounds,
} from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import {
  FloorPatternContext,
  projectQuadPathSubpath,
} from './floors/floorTileUtils';
import { renderExperimentalDiningFloorPattern } from './floors/floorPatternsExperimental';
import { renderWorlds1to6DiningFloorPattern } from './floors/floorPatternsWorlds1to6';
import { renderWorlds7to12DiningFloorPattern } from './floors/floorPatternsWorlds7to12';

interface DioramaProjectedFloorAndCarpetsSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomLayoutRev?: number;
  waitingSlotY?: readonly number[];
  isFloorUpgraded: boolean;
  isCarpetUpgraded?: boolean;
  tallWall?: boolean;
  hide3DFloorZones?: boolean;
}

/**
 * Flat dining floor pattern SVG baked into 3D floor textures for non-repeating bespoke worlds.
 * Center Rug, Kitchen Floor, and Waiting Carpet render as independent 3D meshes.
 */
export const DioramaProjectedFloorAndCarpetsSVG: React.FC<
  DioramaProjectedFloorAndCarpetsSVGProps
> = React.memo(({
  theme,
  roomSize,
  roomLayoutRev = 0,
  isFloorUpgraded,
}) => {
  const { id, worldTheme } = theme;
  const w = worldTheme.worldNumber;
  const proj = useRoomProjection();
  const projEnv = proj.hasProvider ? proj.overrides : undefined;
  const bounds = useMemo(
    () => (proj.hasProvider ? proj.getRoomBounds(roomSize) : getRoomBounds(roomSize)),
    [proj, roomSize, roomLayoutRev]
  );
  const floorPaths = useMemo(
    () =>
      proj.hasProvider
        ? proj.buildUnifiedFloorPaths(theme.roomShape, roomSize)
        : buildUnifiedFloorPaths(theme.roomShape, roomSize),
    [proj, theme.roomShape, roomSize, roomLayoutRev]
  );

  const baseTilePaths = useMemo(() => {
    const tileW = 54;
    const tileH = 48;
    const cStart = Math.floor(bounds.diningLeftX / tileW);
    const cEnd = Math.ceil(bounds.diningRightX / tileW);
    const rStart = Math.floor(bounds.canonTopY / tileH);
    const rEnd = Math.ceil(bounds.canonBotY / tileH);
    const mainParts: string[] = [];
    const altParts: string[] = [];
    for (let r = rStart; r < rEnd; r++) {
      const y0 = r * tileH;
      const y1 = (r + 1) * tileH;
      for (let c = cStart; c < cEnd; c++) {
        const x0 = c * tileW;
        const x1 = (c + 1) * tileW;
        const sub = projectQuadPathSubpath(
          [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
          roomSize,
          projEnv
        );
        if (Math.abs(r + c) % 2 === 1) altParts.push(sub);
        else mainParts.push(sub);
      }
    }
    return { mainD: mainParts.join(''), altD: altParts.join('') };
  }, [bounds, roomSize, roomLayoutRev, projEnv]);

  const diningPatternNode = useMemo(() => {
    const patternCtx: FloorPatternContext = {
      theme,
      roomSize,
      bounds,
      diningClipD: floorPaths.diningClipD,
      baseTilePaths,
      isFloorUpgraded,
      xStart: Math.floor(bounds.diningLeftX / 40) * 40 - 80,
      xEnd: bounds.diningRightX + 80,
      yStartFloor: Math.floor(bounds.canonTopY / 40) * 40 - 40,
      yEndFloor: bounds.canonBotY + 60,
      projEnv,
    };
    return w === 0
      ? renderExperimentalDiningFloorPattern(patternCtx)
      : w >= 1 && w <= 6
      ? renderWorlds1to6DiningFloorPattern(patternCtx)
      : renderWorlds7to12DiningFloorPattern(patternCtx);
  }, [theme, roomSize, bounds, floorPaths.diningClipD, baseTilePaths, isFloorUpgraded, w, projEnv]);

  return (
    <g>
      <defs>
        <clipPath id={`dioramaUnifiedFullClip-${id}-${roomSize}`}>
          <path d={floorPaths.fullClipD} />
        </clipPath>
        <clipPath id={`dioramaDiningClip-${id}-${roomSize}`}>
          <path d={floorPaths.diningClipD} />
        </clipPath>
      </defs>
      <g clipPath={`url(#dioramaUnifiedFullClip-${id}-${roomSize})`}>
        <g clipPath={`url(#dioramaDiningClip-${id}-${roomSize})`}>
          <path d={floorPaths.diningClipD} fill={worldTheme.floorBase} />
          {diningPatternNode}
        </g>
      </g>
    </g>
  );
});
DioramaProjectedFloorAndCarpetsSVG.displayName = 'DioramaProjectedFloorAndCarpetsSVG';
