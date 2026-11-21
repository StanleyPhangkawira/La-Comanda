import React from 'react';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { STANDARD_ROOM_BOUNDS } from '../diorama2d/dioramaPerspective';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { DioramaProjectedFloorAndCarpetsSVG } from '../diorama2d/DioramaProjectedFloorAndCarpetsSVG';

export interface World1FloorSvgProps {
  theme?: Diorama2DThemeSpec;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  waitingSlotY?: readonly number[];
}

const DEFAULT_WAITING_SLOT_Y = [278, 372, 466, 560, 654] as const;

/**
 * Un-warped flat floor SVG that renders the exact same DioramaProjectedFloorAndCarpetsSVG
 * component used in 2D SVG mode (including all 12 worlds + all 5 extra worlds' custom floor
 * tiles, cobblestones, portholes, cedar planks, circuit seams, upgraded center rugs, and
 * custom waiting runner carpets). Must be rendered inside a scoped flat-identity projector
 * so Three.js performs 100% of the 3D perspective projection.
 */
export const World1FlatFloorSvg: React.FC<World1FloorSvgProps> = ({
  theme = getDioramaThemeForWorld(1),
  isFloorUpgraded,
  isCarpetUpgraded,
  waitingSlotY = DEFAULT_WAITING_SLOT_Y,
}) => {
  const { worldTheme, exterior } = theme;
  const b = STANDARD_ROOM_BOUNDS;
  const spanW = b.canonRightX - b.canonLeftX;
  const spanH = b.canonBotY - b.canonTopY;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${b.canonLeftX} ${b.canonTopY} ${spanW} ${spanH}`}
      width="2048"
      height="1048"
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

      {/* Exact 2D SVG Floor Pattern, Upgraded Center Rug & Custom Waiting Carpet */}
      <DioramaProjectedFloorAndCarpetsSVG
        theme={theme}
        roomSize="STANDARD"
        waitingSlotY={waitingSlotY}
        isFloorUpgraded={isFloorUpgraded}
        isCarpetUpgraded={isCarpetUpgraded}
        tallWall={true}
      />
    </svg>
  );
};
