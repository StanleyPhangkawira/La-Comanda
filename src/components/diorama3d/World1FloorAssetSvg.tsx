import React from 'react';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize, getRoomBounds } from '../diorama2d/dioramaPerspective';
import { useRoomProjection } from '../diorama2d/perspective/RoomProjectionContext';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { DioramaProjectedFloorAndCarpetsSVG } from '../diorama2d/DioramaProjectedFloorAndCarpetsSVG';

export interface World1FloorSvgProps {
  theme?: Diorama2DThemeSpec;
  roomSize?: DioramaRoomSize;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  waitingSlotY?: readonly number[];
}

const DEFAULT_WAITING_SLOT_Y = [278, 372, 466, 560, 654] as const;

export interface SeamlessFloorTileSpec {
  tileW: number;
  tileH: number;
  nonRepeating?: boolean;
}

/**
 * Exact mathematical repeat period (2*pw x 2*ph) for every world's floor pattern
 * so Three.js RepeatWrapping tiles seamlessly with zero cut-off motifs across all 17 worlds.
 */
export function getSeamlessFloorTileSpec(
  theme: Diorama2DThemeSpec,
  isFloorUpgraded: boolean
): SeamlessFloorTileSpec {
  const w = theme.worldTheme.worldNumber;
  if (w === 0) {
    if (theme.id === 'streetside') return { tileW: 136, tileH: 76 };
    if (theme.id === 'rooftop') return { tileW: 220, tileH: 104 };
    if (theme.id === 'underwater' || theme.id === 'neon') return { tileW: 108, tileH: 96 };
    return { tileW: 216, tileH: 192, nonRepeating: true };
  }
  switch (w) {
    case 1:
      return isFloorUpgraded ? { tileW: 152, tileH: 112 } : { tileW: 108, tileH: 96 };
    case 2:
      return isFloorUpgraded ? { tileW: 168, tileH: 136 } : { tileW: 224, tileH: 120 };
    case 3:
      return isFloorUpgraded ? { tileW: 168, tileH: 128 } : { tileW: 320, tileH: 120 };
    case 4:
      return isFloorUpgraded ? { tileW: 144, tileH: 108 } : { tileW: 152, tileH: 132 };
    case 5:
      return isFloorUpgraded ? { tileW: 240, tileH: 104 } : { tileW: 240, tileH: 280 };
    case 6:
      return isFloorUpgraded ? { tileW: 304, tileH: 200 } : { tileW: 288, tileH: 192 };
    case 7:
      return isFloorUpgraded ? { tileW: 272, tileH: 208 } : { tileW: 216, tileH: 168 };
    case 8:
      return { tileW: 176, tileH: 136 };
    case 9:
      return { tileW: 168, tileH: 128 };
    case 10:
      return isFloorUpgraded ? { tileW: 160, tileH: 160 } : { tileW: 240, tileH: 96 };
    case 11:
      return isFloorUpgraded ? { tileW: 176, tileH: 176 } : { tileW: 152, tileH: 152 };
    case 12:
      return { tileW: 176, tileH: 136 };
    default:
      return { tileW: 216, tileH: 192 };
  }
}

/**
 * Seamless per-world floor tile cell rasterized once per (world, isFloorUpgraded)
 * with THREE.RepeatWrapping so room wall-pulling resizes at 60fps with zero stretching and zero re-bake.
 */
export const World1SeamlessFloorTileSvg: React.FC<World1FloorSvgProps> = ({
  theme = getDioramaThemeForWorld(1),
  roomSize = 'STANDARD',
  isFloorUpgraded,
  isCarpetUpgraded,
  waitingSlotY = DEFAULT_WAITING_SLOT_Y,
}) => {
  const { worldTheme, exterior } = theme;
  const { tileW, tileH } = getSeamlessFloorTileSpec(theme, isFloorUpgraded);
  // Crop inside the dining floor interior on an exact multiple of the pattern origin
  const tileX = 320;
  const tileY = 240;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${tileX} ${tileY} ${tileW} ${tileH}`}
      width="512"
      height="512"
      preserveAspectRatio="none"
    >
      <FloorSharedSvgDefs
        variant="DIORAMA"
        skyTop={worldTheme.skyTop}
        skyBottom={worldTheme.skyBottom}
        accentGlow={exterior.accentGlow}
      />
      <rect
        x={tileX}
        y={tileY}
        width={tileW}
        height={tileH}
        fill={worldTheme.floorBase}
      />
      <DioramaProjectedFloorAndCarpetsSVG
        theme={theme}
        roomSize={roomSize}
        waitingSlotY={waitingSlotY}
        isFloorUpgraded={isFloorUpgraded}
        isCarpetUpgraded={isCarpetUpgraded}
        tallWall={true}
        hide3DFloorZones={true}
      />
    </svg>
  );
};

/**
 * Un-warped flat floor SVG that renders the exact same DioramaProjectedFloorAndCarpetsSVG
 * component used in 2D SVG mode across STANDARD, EXPANDED (9-table), and custom Room Editor
 * dimensions. Must be rendered inside a scoped flat-identity projector so Three.js performs
 * 100% of the 3D perspective projection.
 */
export const World1FlatFloorSvg: React.FC<World1FloorSvgProps> = ({
  theme = getDioramaThemeForWorld(1),
  roomSize = 'STANDARD',
  isFloorUpgraded,
  isCarpetUpgraded,
  waitingSlotY = DEFAULT_WAITING_SLOT_Y,
}) => {
  const { worldTheme, exterior } = theme;
  const proj = useRoomProjection();
  const b = proj.hasProvider ? proj.getRoomBounds(roomSize) : getRoomBounds(roomSize);
  const spanW = b.canonRightX - b.canonLeftX;
  const spanH = b.canonBotY - b.canonTopY;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${b.canonLeftX} ${b.canonTopY} ${spanW} ${spanH}`}
      width="2048"
      height="1048"
      preserveAspectRatio="none"
    >
      <FloorSharedSvgDefs
        variant="DIORAMA"
        skyTop={worldTheme.skyTop}
        skyBottom={worldTheme.skyBottom}
        accentGlow={exterior.accentGlow}
      />

      {/* Base Floor Backing */}
      <rect
        x={b.canonLeftX}
        y={b.canonTopY}
        width={spanW}
        height={spanH}
        fill={worldTheme.floorBase}
      />

      {/* Base Dining Floor Pattern (Center Rug, Kitchen Floor & Waiting Carpet are independent 3D meshes) */}
      <DioramaProjectedFloorAndCarpetsSVG
        theme={theme}
        roomSize={roomSize}
        waitingSlotY={waitingSlotY}
        isFloorUpgraded={isFloorUpgraded}
        isCarpetUpgraded={isCarpetUpgraded}
        tallWall={true}
        hide3DFloorZones={true}
      />
    </svg>
  );
};
