import React, { useMemo } from 'react';
import { Diorama2DThemeSpec } from './diorama2dThemes';
import {
  buildUnifiedFloorPaths,
  DioramaRoomSize,
  getRoomBounds,
  lerp,
  projectQuadPoints,
} from './dioramaPerspective';
import { useRoomProjection } from './perspective/RoomProjectionContext';
import {
  FloorPatternContext,
  projectQuadPathSubpath,
} from './floors/floorTileUtils';
import { renderExperimentalDiningFloorPattern } from './floors/floorPatternsExperimental';
import { renderWorlds1to6DiningFloorPattern } from './floors/floorPatternsWorlds1to6';
import { renderWorlds7to12DiningFloorPattern } from './floors/floorPatternsWorlds7to12';
import { renderCenterRugByWorld } from './floors/centerRugsByWorld';
import { renderProjectedWaitingCarpetByWorld } from './floors/waitingCarpetsByWorld';
import { getActiveCustomRoomLayout } from '../../utils/customRoomLayout';

interface DioramaProjectedFloorAndCarpetsSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomLayoutRev?: number;
  waitingSlotY: readonly number[];
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  tallWall?: boolean;
  blackoutBg?: boolean;
  customBgUrl?: string | null;
  /** When true (3D Hybrid mode), Center Rug, Kitchen Floor, and Waiting Carpet are rendered as independent 3D meshes. */
  hide3DFloorZones?: boolean;
}

export const DioramaProjectedFloorAndCarpetsSVG: React.FC<
  DioramaProjectedFloorAndCarpetsSVGProps
> = React.memo(({
  theme,
  roomSize,
  roomLayoutRev = 0,
  waitingSlotY,
  isFloorUpgraded,
  isCarpetUpgraded,
  tallWall = true,
  blackoutBg = false,
  customBgUrl = null,
  hide3DFloorZones = false,
}) => {
  const { id, kind, worldTheme } = theme;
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

  // Base checker tiles batched into 2 compound paths on a fixed 54x48 world-space grid (never stretches on resize)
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
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ],
          roomSize,
          projEnv
        );
        if (Math.abs(r + c) % 2 === 1) {
          altParts.push(sub);
        } else {
          mainParts.push(sub);
        }
      }
    }
    return { mainD: mainParts.join(''), altD: altParts.join('') };
  }, [bounds, roomSize, roomLayoutRev, projEnv]);

  const customLayout = proj.hasProvider ? proj.env.customLayout : getActiveCustomRoomLayout();
  const kitchenFloorOverride = customLayout?.decorZones?.kitchenFloor;
  const kLeft = bounds.kitchenLeftX;
  const kRight = bounds.kitchenRightX;
  const kTop = bounds.kitchenTopY ?? bounds.canonTopY;
  const kBot = bounds.kitchenBotY ?? bounds.canonBotY;
  const effectiveKitchenClipD = floorPaths.kitchenClipD;

  // Kitchen checker floor tiles batched into 2 compound paths
  const kitchenTilePaths = useMemo(() => {
    const cols = 5;
    const rows = Math.max(8, Math.min(18, Math.round((kBot - kTop) / 48)));
    const mainParts: string[] = [];
    const altParts: string[] = [];
    for (let r = 0; r < rows; r++) {
      const y0 = lerp(kTop, kBot, r / rows);
      const y1 = lerp(kTop, kBot, (r + 1) / rows);
      for (let c = 0; c < cols; c++) {
        const x0 = lerp(kLeft, kRight, c / cols);
        const x1 = lerp(kLeft, kRight, (c + 1) / cols);
        const sub = projectQuadPathSubpath(
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ],
          roomSize,
          projEnv
        );
        if ((r + c) % 2 === 1) {
          altParts.push(sub);
        } else {
          mainParts.push(sub);
        }
      }
    }
    return { mainD: mainParts.join(''), altD: altParts.join('') };
  }, [kLeft, kRight, kTop, kBot, roomSize, roomLayoutRev, projEnv]);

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

  const middleCarpetOverride = customLayout?.decorZones?.middleCarpet;
  const rugCX = middleCarpetOverride?.x ?? (roomSize === 'EXPANDED' ? 660 : 670);
  const rugCY = middleCarpetOverride?.y ?? (roomSize === 'EXPANDED' ? 425 : 405);

  const centerRugNode = useMemo(
    () => (isFloorUpgraded ? renderCenterRugByWorld(theme, roomSize, rugCX, rugCY, projEnv) : null),
    [isFloorUpgraded, theme, roomSize, rugCX, rugCY, roomLayoutRev, projEnv]
  );

  const waitingCarpetNode = useMemo(
    () =>
      renderProjectedWaitingCarpetByWorld(
        theme,
        roomSize,
        waitingSlotY,
        isCarpetUpgraded,
        projEnv,
        proj.hasProvider ? proj.env.customLayout : undefined
      ),
    [theme, roomSize, waitingSlotY, isCarpetUpgraded, roomLayoutRev, projEnv, proj]
  );

  if (customBgUrl) {
    return null;
  }

  if (blackoutBg) {
    return (
      <g pointerEvents="none">
        <path d={floorPaths.fullClipD} fill="#000000" />
      </g>
    );
  }

  const hasBackWallWindows =
    theme.layoutMode === 'INDOOR' &&
    (kind === 'WORLD' ||
      id === 'futuristic' ||
      (id !== 'neon' && !tallWall));

  return (
    <g>
      <defs>
        <clipPath id={`dioramaUnifiedFullClip-${id}-${roomSize}`}>
          <path d={floorPaths.fullClipD} />
        </clipPath>
        <clipPath id={`dioramaDiningClip-${id}-${roomSize}`}>
          <path d={floorPaths.diningClipD} />
        </clipPath>
        <clipPath id={`dioramaKitchenClip-${id}-${roomSize}`}>
          <path d={effectiveKitchenClipD} />
        </clipPath>
      </defs>

      <g clipPath={`url(#dioramaUnifiedFullClip-${id}-${roomSize})`}>
        {/* Dining Floor Area */}
        <g clipPath={`url(#dioramaDiningClip-${id}-${roomSize})`}>
          <path d={floorPaths.diningClipD} fill={worldTheme.floorBase} />
          {diningPatternNode}
          {!hide3DFloorZones && centerRugNode}

          {!hide3DFloorZones && (
            <>
              <path d={floorPaths.diningClipD} fill="url(#diningAmbientLight)" pointerEvents="none" />
              {theme.layoutMode === 'INDOOR' && (
                <>
                  <polygon
                    points={projectQuadPoints(
                      [
                        [bounds.diningLeftX, bounds.canonTopY],
                        [bounds.diningRightX, bounds.canonTopY],
                        [bounds.diningRightX, bounds.canonTopY + 34],
                        [bounds.diningLeftX, bounds.canonTopY + 34],
                      ],
                      roomSize,
                      projEnv
                    )}
                    fill="url(#wallTopShadowGrad)"
                  />
                  <polygon
                    points={projectQuadPoints(
                      [
                        [bounds.diningLeftX, bounds.canonTopY],
                        [bounds.diningLeftX + 32, bounds.canonTopY],
                        [bounds.diningLeftX + 32, bounds.canonBotY],
                        [bounds.diningLeftX, bounds.canonBotY],
                      ],
                      roomSize,
                      projEnv
                    )}
                    fill="url(#wallLeftShadowGrad)"
                  />
                  {hasBackWallWindows &&
                    [285, 580, 875].map((wx, idx) => (
                      <polygon
                        key={`d-beam-${idx}`}
                        points={projectQuadPoints(
                          [
                            [wx, bounds.canonTopY],
                            [wx + 170, bounds.canonTopY],
                            [wx + 420, 410],
                            [wx + 200, 410],
                          ],
                          roomSize,
                          projEnv
                        )}
                        fill="url(#windowSunbeamGrad)"
                        pointerEvents="none"
                      />
                    ))}
                </>
              )}
            </>
          )}
        </g>

        {/* Kitchen Floor Area */}
        {!hide3DFloorZones && (
          <>
            <g clipPath={`url(#dioramaKitchenClip-${id}-${roomSize})`}>
              <path d={effectiveKitchenClipD} fill={worldTheme.kitchenBg} />
              <path d={kitchenTilePaths.mainD} fill={worldTheme.kitchenTileB} />
              <path d={kitchenTilePaths.altD} fill={worldTheme.kitchenTileA} />
            </g>

            {/* Kitchen Divider Curb */}
            {bounds.isCustomLayout || kitchenFloorOverride ? (
              <path
                d={effectiveKitchenClipD}
                fill="none"
                stroke={worldTheme.kitchenBorder}
                strokeWidth="7"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ) : (
              <polygon
                points={projectQuadPoints(
                  [
                    [bounds.kitchenLeftX - 6, bounds.canonTopY],
                    [bounds.kitchenLeftX + 3, bounds.canonTopY],
                    [bounds.kitchenLeftX + 3, bounds.canonBotY],
                    [bounds.kitchenLeftX - 6, bounds.canonBotY],
                  ],
                  roomSize,
                  projEnv
                )}
                fill={worldTheme.kitchenBorder}
              />
            )}

            {/* Projected Custom Waiting Queue Carpet */}
            {waitingCarpetNode}
          </>
        )}
      </g>
    </g>
  );
});
DioramaProjectedFloorAndCarpetsSVG.displayName = 'DioramaProjectedFloorAndCarpetsSVG';
