import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';
import { getPerspectiveSideBias } from './dioramaPerspective';

/**
 * 2.5D Perspective-Extruded Table Shell:
 * - Preserves 100% of La Comanda's lineless SVG colors & upgraded motifs
 * - Adds visible table legs/pedestal, front apron + perspective-angled side depth face
 *   whose direction converges naturally toward the horizon vanishing center.
 */
export const ExtrudedDioramaTableSVG: React.FC<{
  worldTheme: WorldThemePalette;
  tw: number;
  th: number;
  frontDepth: number;
  projectedX: number;
  isFurnitureUpgraded: boolean;
  blackoutBg?: boolean;
}> = ({
  worldTheme,
  tw,
  th,
  frontDepth,
  projectedX,
  isFurnitureUpgraded,
  blackoutBg = false,
}) => {
  const wNum = worldTheme.worldNumber;
  const sideBias = getPerspectiveSideBias(projectedX);
  const sideExtrude = sideBias * 9;
  const tableRx = isFurnitureUpgraded
    ? wNum === 6 || wNum === 11
      ? Math.round(th * 0.48)
      : wNum === 2 || wNum === 3 || wNum === 10
      ? 9
      : wNum === 8 || wNum === 12
      ? 12
      : 18
    : 18;
  const clothRx = isFurnitureUpgraded
    ? wNum === 6 || wNum === 11
      ? Math.round((th - 18) * 0.45)
      : wNum === 2 || wNum === 3 || wNum === 10
      ? 6
      : 12
    : 12;

  const isOctagon = isFurnitureUpgraded && (wNum === 2 || wNum === 3 || wNum === 9);
  const fullDepth = frontDepth + 4;

  return (
    <g>
      {/* Ground Cast Shadow */}
      {!blackoutBg && (
        <rect
          x={-tw / 2 + 8 + sideExtrude * 0.4}
          y={-th / 2 + 12}
          width={tw + 8}
          height={th + fullDepth + 7}
          rx={tableRx + 3}
          fill="url(#amberCastShadowGrad)"
        />
      )}

      {/* Visible 2.5D Legs / Pedestal Support Under Apron */}
      <rect
        x={-tw / 2 + 14}
        y={th / 2 + fullDepth - 8}
        width="12"
        height="13"
        rx="4"
        fill={worldTheme.chairLeg}
      />
      <rect
        x={tw / 2 - 26}
        y={th / 2 + fullDepth - 8}
        width="12"
        height="13"
        rx="4"
        fill={worldTheme.chairLeg}
      />

      {/* Subtle Perspective Side-Wall Extrusion Slab */}
      {Math.abs(sideExtrude) > 1.2 && (
        <rect
          x={-tw / 2 + sideExtrude}
          y={-th / 2 + 4}
          width={tw}
          height={th + fullDepth - 2}
          rx={tableRx}
          fill={worldTheme.chairLeg}
          fillOpacity="0.92"
        />
      )}

      {isOctagon ? (
        <>
          <polygon
            points={`${-tw / 2 + 12},${-th / 2 + 2} ${tw / 2 - 12},${-th / 2 + 2} ${tw / 2},${-th / 2 + 14} ${tw / 2},${th / 2 + fullDepth - 12} ${tw / 2 - 12},${th / 2 + fullDepth} ${-tw / 2 + 12},${th / 2 + fullDepth} ${-tw / 2},${th / 2 + fullDepth - 12} ${-tw / 2},${-th / 2 + 14}`}
            fill={worldTheme.tableSide}
          />
          <polygon
            points={`${-tw / 2 + 12},${-th / 2} ${tw / 2 - 12},${-th / 2} ${tw / 2},${-th / 2 + 12} ${tw / 2},${th / 2 - 12} ${tw / 2 - 12},${th / 2} ${-tw / 2 + 12},${th / 2} ${-tw / 2},${th / 2 - 12} ${-tw / 2},${-th / 2 + 12}`}
            fill={worldTheme.tableTop}
          />
        </>
      ) : (
        <>
          {/* Extruded Front Apron Skirt */}
          <rect
            x={-tw / 2}
            y={-th / 2 + 2}
            width={tw}
            height={th + fullDepth - 2}
            rx={tableRx}
            fill={worldTheme.tableSide}
          />
          {/* Subtle Lower Apron Shadow Lip */}
          <rect
            x={-tw / 2 + 4}
            y={th / 2 + fullDepth - 7}
            width={tw - 8}
            height="5"
            rx="2.5"
            fill={worldTheme.chairLeg}
            fillOpacity="0.55"
          />
          {/* Top Table Surface */}
          <rect
            x={-tw / 2}
            y={-th / 2}
            width={tw}
            height={th}
            rx={tableRx}
            fill={worldTheme.tableTop}
          />
        </>
      )}

      {/* World-Specific Upgraded Tabletop Borders */}
      {isFurnitureUpgraded && (
        <g pointerEvents="none">
          {(wNum === 1 || wNum === 0) && (
            <rect
              x={-tw / 2 + 4}
              y={-th / 2 + 4}
              width={tw - 8}
              height={th - 8}
              rx={tableRx - 4}
              fill="none"
              stroke={worldTheme.passAccent}
              strokeOpacity="0.48"
              strokeWidth="1.6"
            />
          )}
          {wNum === 2 && (
            <polygon
              points={`${-tw / 2 + 14},${-th / 2 + 6} ${tw / 2 - 14},${-th / 2 + 6} ${tw / 2 - 6},${-th / 2 + 14} ${tw / 2 - 6},${th / 2 - 14} ${tw / 2 - 14},${th / 2 - 6} ${-tw / 2 + 14},${th / 2 - 6} ${-tw / 2 + 6},${th / 2 - 14} ${-tw / 2 + 6},${-th / 2 + 14}`}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          )}
          {wNum === 3 && (
            <rect
              x={-tw / 2 + 6}
              y={-th / 2 + 5}
              width={tw - 12}
              height={th - 10}
              rx="4"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.72"
              strokeWidth="1.8"
            />
          )}
          {wNum === 4 && (
            <rect
              x={-tw / 2 + 4}
              y={-th / 2 + 4}
              width={tw - 8}
              height={th - 8}
              rx={tableRx - 4}
              fill="none"
              stroke="#F472B6"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          )}
          {(wNum === 6 || wNum === 11) && (
            <rect
              x={-tw / 2 + 3}
              y={-th / 2 + 3}
              width={tw - 6}
              height={th - 6}
              rx={Math.max(6, tableRx - 3)}
              fill="none"
              stroke={wNum === 6 ? '#FACC15' : '#E2E8F0'}
              strokeOpacity="0.72"
              strokeWidth="2"
            />
          )}
          {(wNum === 8 || wNum === 12) && (
            <rect
              x={-tw / 2 + 4}
              y={-th / 2 + 4}
              width={tw - 8}
              height={th - 8}
              rx="9"
              fill="none"
              stroke="#FDE047"
              strokeOpacity="0.85"
              strokeWidth="2.2"
            />
          )}
        </g>
      )}

      {/* Extruded Draped Tablecloth Drop & Top Surface */}
      <rect
        x={-tw / 2 + 10}
        y={-th / 2 + 13}
        width={tw - 20}
        height={th - 15}
        rx={clothRx + 1}
        fill={worldTheme.clothShadow}
      />
      <rect
        x={-tw / 2 + 10}
        y={-th / 2 + 8}
        width={tw - 20}
        height={th - 20}
        rx={clothRx}
        fill={worldTheme.clothTop}
      />
      <rect
        x={-tw / 2 + 17}
        y={-th / 2 + 13}
        width={tw - 34}
        height={th - 30}
        rx={Math.max(4, clothRx - 4)}
        fill={worldTheme.clothInner}
        fillOpacity="0.72"
      />
    </g>
  );
};

/**
 * Adds a 2.5D perspective extruded chassis plinth & floor contact shadow beneath stations.
 */
export const ExtrudedStationPlinthSVG: React.FC<{
  width: number;
  height: number;
  rx?: number;
  projectedX: number;
  sideColor: string;
  shadowColor?: string;
  offsetY?: number;
  blackoutBg?: boolean;
  children: React.ReactNode;
}> = ({
  width,
  height,
  rx = 14,
  projectedX,
  sideColor,
  shadowColor = 'url(#softFloorEllipseShadow)',
  offsetY = 6,
  blackoutBg = false,
  children,
}) => {
  const sideBias = getPerspectiveSideBias(projectedX);
  const sideX = sideBias * 6.5;

  return (
    <g>
      {!blackoutBg && (
        <ellipse
          cx={sideX * 0.4 + 3}
          cy={height / 2 + offsetY + 5}
          rx={width * 0.56}
          ry={Math.max(12, height * 0.24)}
          fill={shadowColor}
        />
      )}
      <rect
        x={-width / 2 + sideX}
        y={-height / 2 + offsetY}
        width={width}
        height={height}
        rx={rx}
        fill={sideColor}
      />
      {children}
    </g>
  );
};

/**
 * Adds grounded 2.5D volume beneath voxel characters (contact shadow + subtle depth rim)
 * without altering La Comanda's exact character silhouette or animation layers.
 */
export const ExtrudedCharacterWrapperSVG: React.FC<{
  projectedX: number;
  shadowRadiusX?: number;
  shadowY?: number;
  blackoutBg?: boolean;
  children: React.ReactNode;
}> = ({
  projectedX,
  shadowRadiusX = 24,
  shadowY = 25,
  blackoutBg = false,
  children,
}) => {
  const sideBias = getPerspectiveSideBias(projectedX);
  return (
    <g>
      {!blackoutBg && (
        <ellipse
          cx={sideBias * 3.2}
          cy={shadowY}
          rx={shadowRadiusX}
          ry={9.5}
          fill="url(#softFloorEllipseShadow)"
        />
      )}
      <g transform={`translate(${(sideBias * 1.4).toFixed(1)}, -2) scale(1.06)`}>
        {children}
      </g>
    </g>
  );
};
