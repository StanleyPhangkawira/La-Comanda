import React from 'react';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import {
  DioramaRoomSize,
  FloorProjectorDelegate,
  getRoomBounds,
  RoomBoundsSpec,
  STANDARD_ROOM_BOUNDS,
} from '../diorama2d/dioramaPerspective';
import { RoomProjectionProvider, useRoomProjection } from '../diorama2d/perspective/RoomProjectionContext';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { DioramaProjectedFloorAndCarpetsSVG } from '../diorama2d/DioramaProjectedFloorAndCarpetsSVG';
import {
  FloorPatternContext,
  projectQuadPathSubpath,
} from '../diorama2d/floors/floorTileUtils';
import { renderExperimentalDiningFloorPattern } from '../diorama2d/floors/floorPatternsExperimental';
import { renderWorlds1to6DiningFloorPattern } from '../diorama2d/floors/floorPatternsWorlds1to6';
import { renderWorlds7to12DiningFloorPattern } from '../diorama2d/floors/floorPatternsWorlds7to12';

export interface World1FloorSvgProps {
  theme?: Diorama2DThemeSpec;
  roomSize?: DioramaRoomSize;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  waitingSlotY?: readonly number[];
}

const DEFAULT_WAITING_SLOT_Y = [278, 372, 466, 560, 654] as const;

const TILE_FLAT_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};

const TILE_FLAT_PROJ_ENV = {
  projector: TILE_FLAT_PROJECTOR,
  customLayout: null,
};

export interface SeamlessFloorTileSpec {
  tileW: number;
  tileH: number;
  nonRepeating?: boolean;
}

/**
 * Exact mathematical repeat period for every world's floor pattern so Three.js RepeatWrapping
 * tiles seamlessly with zero cut-off motifs across all 17 worlds.
 */
export function getSeamlessFloorTileSpec(
  theme: Diorama2DThemeSpec,
  isFloorUpgraded: boolean
): SeamlessFloorTileSpec {
  const w = theme.worldTheme.worldNumber;
  if (w === 0) {
    if (theme.id === 'streetside') return { tileW: 340, tileH: 380 };
    if (theme.id === 'rooftop') return { tileW: 1100, tileH: 390 };
    if (theme.id === 'underwater' || theme.id === 'neon') {
      return { tileW: 108, tileH: 96, nonRepeating: true };
    }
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
      return isFloorUpgraded ? { tileW: 216, tileH: 108 } : { tileW: 240, tileH: 280 };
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

function buildTileBaseCheckerPaths(tileW: number, tileH: number) {
  const cStart = -2;
  const cEnd = Math.ceil(tileW / 54) + 2;
  const rStart = -2;
  const rEnd = Math.ceil(tileH / 48) + 2;
  const mainParts: string[] = [];
  const altParts: string[] = [];
  for (let r = rStart; r < rEnd; r++) {
    const y0 = r * 48;
    const y1 = y0 + 48;
    for (let c = cStart; c < cEnd; c++) {
      const x0 = c * 54;
      const x1 = x0 + 54;
      const sub = projectQuadPathSubpath(
        [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
        'STANDARD',
        TILE_FLAT_PROJ_ENV
      );
      if (Math.abs(r + c) % 2 === 1) altParts.push(sub);
      else mainParts.push(sub);
    }
  }
  return { mainD: mainParts.join(''), altD: altParts.join('') };
}

/** Exact rational-slope (-1/4 = -14.036°) coastal planks periodic on (216, 108). */
function renderW5UpgradedSeamlessPlanks(): React.ReactNode {
  const bands = [-108, -54, 0, 54, 108, 162, 216];
  const lightD: string[] = [];
  const darkD: string[] = [];
  const seamsD: string[] = [];
  for (const by of bands) {
    lightD.push(`M 0 ${by + 2} L 216 ${by - 52} L 216 ${by - 29} L 0 ${by + 25} Z`);
    darkD.push(`M 0 ${by + 29} L 216 ${by - 25} L 216 ${by - 2} L 0 ${by + 52} Z`);
    seamsD.push(`M 108 ${by - 25} L 108 ${by - 2}`);
    seamsD.push(`M 54 ${by + 15.5} L 54 ${by + 38.5}`);
    seamsD.push(`M 162 ${by - 11.5} L 162 ${by + 11.5}`);
  }
  return (
    <g>
      <rect x="0" y="0" width="216" height="108" fill="#E5CFAA" />
      <path d={lightD.join('')} fill="#F3E4CA" stroke="#9A7D56" strokeOpacity="0.48" strokeWidth="1.2" />
      <path d={darkD.join('')} fill="#D8BE95" stroke="#9A7D56" strokeOpacity="0.48" strokeWidth="1.2" />
      <path d={seamsD.join('')} fill="none" stroke="#9A7D56" strokeOpacity="0.48" strokeWidth="1.2" />
    </g>
  );
}

/**
 * Unclipped seamless per-world floor tile cell rasterized once per (world, isFloorUpgraded)
 * with THREE.RepeatWrapping so room wall-pulling & sculpting never clip or stretch tiles.
 */
export const World1SeamlessFloorTileSvg: React.FC<World1FloorSvgProps> = ({
  theme = getDioramaThemeForWorld(1),
  isFloorUpgraded,
}) => {
  const { worldTheme, exterior } = theme;
  const w = worldTheme.worldNumber;
  const { tileW, tileH } = getSeamlessFloorTileSpec(theme, isFloorUpgraded);

  const unclippedBounds: RoomBoundsSpec = {
    ...STANDARD_ROOM_BOUNDS,
    canonLeftX: -tileW,
    canonRightX: tileW * 2,
    canonTopY: -tileH,
    canonBotY: tileH * 2,
    diningLeftX: -tileW,
    diningRightX: tileW * 2,
    isCustomLayout: false,
  };
  const unclippedClipD = `M ${-tileW} ${-tileH} H ${tileW * 2} V ${tileH * 2} H ${-tileW} Z`;
  const baseTilePaths = buildTileBaseCheckerPaths(tileW, tileH);

  const patternCtx: FloorPatternContext = {
    theme,
    roomSize: 'STANDARD',
    bounds: unclippedBounds,
    diningClipD: unclippedClipD,
    baseTilePaths,
    isFloorUpgraded,
    xStart: -tileW,
    xEnd: tileW * 2,
    yStartFloor: -tileH,
    yEndFloor: tileH * 2,
    projEnv: TILE_FLAT_PROJ_ENV,
  };

  let patternNode: React.ReactNode;
  if (w === 5 && isFloorUpgraded) {
    patternNode = renderW5UpgradedSeamlessPlanks();
  } else if (w === 0 && (theme.id === 'underwater' || theme.id === 'neon')) {
    const mainFill = theme.id === 'neon' ? '#17182B' : worldTheme.floorTileB;
    const altFill = theme.id === 'neon' ? '#1F2036' : worldTheme.floorTileA;
    const strokeHex = theme.id === 'neon' ? '#2B2E4D' : '#09364E';
    patternNode = (
      <g>
        <path d={baseTilePaths.mainD} fill={mainFill} stroke={strokeHex} strokeOpacity="0.4" strokeWidth="1.2" />
        <path d={baseTilePaths.altD} fill={altFill} stroke={strokeHex} strokeOpacity="0.4" strokeWidth="1.2" />
      </g>
    );
  } else if (w === 0) {
    patternNode = renderExperimentalDiningFloorPattern(patternCtx);
  } else if (w >= 1 && w <= 6) {
    patternNode = renderWorlds1to6DiningFloorPattern(patternCtx);
  } else {
    patternNode = renderWorlds7to12DiningFloorPattern(patternCtx);
  }

  return (
    <RoomProjectionProvider env={TILE_FLAT_PROJ_ENV}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${tileW} ${tileH}`}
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
        <rect x="0" y="0" width={tileW} height={tileH} fill={worldTheme.floorBase} />
        {patternNode}
      </svg>
    </RoomProjectionProvider>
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
      <rect x={b.canonLeftX} y={b.canonTopY} width={spanW} height={spanH} fill={worldTheme.floorBase} />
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
