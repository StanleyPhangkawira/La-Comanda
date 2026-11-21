import React, { useMemo } from 'react';
import { WorldThemePalette } from '../../data/worldThemes';
import {
  buildPerspectiveExtrusionFaces,
  createTableLocalProjector,
  DioramaRoomSize,
  getFloorProjectorVersion,
  getPerspectiveSideBias,
  projectFloor,
  ptsToSvgPathD,
  sampleProjectedOctagonPts,
  sampleProjectedRoundedRectPts,
} from './dioramaPerspective';

/**
 * 2.5D Perspective-Extruded Table Shell:
 * - Preserves 100% of La Comanda's lineless SVG colors & upgraded motifs
 * - When tablePerspective is enabled, projects tabletops, aprons, receding inner side walls,
 *   legs, borders, and tablecloths with exact 1-point room perspective matching the floor tiles.
 */
export const ExtrudedDioramaTableSVG: React.FC<{
  worldTheme: WorldThemePalette;
  tw: number;
  th: number;
  frontDepth: number;
  projectedX: number;
  isFurnitureUpgraded: boolean;
  blackoutBg?: boolean;
  slotX?: number;
  slotY?: number;
  roomSize?: DioramaRoomSize;
  tablePerspective?: boolean;
}> = React.memo(({
  worldTheme,
  tw,
  th,
  frontDepth,
  projectedX,
  isFurnitureUpgraded,
  blackoutBg = false,
  slotX,
  slotY,
  roomSize = 'STANDARD',
  tablePerspective = true,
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

  const projVer = getFloorProjectorVersion();
  const perspGeom = useMemo(() => {
    if (!tablePerspective || slotX === undefined || slotY === undefined) return null;
    const anchor = projectFloor(slotX, slotY, roomSize);
    const projectLocal = createTableLocalProjector(slotX, slotY, anchor, roomSize);

    const topPts = isOctagon
      ? sampleProjectedOctagonPts(-tw / 2, -th / 2, tw, th, 12, projectLocal)
      : sampleProjectedRoundedRectPts(-tw / 2, -th / 2, tw, th, tableRx, projectLocal, 4);
    const topD = ptsToSvgPathD(topPts, true);
    const extrusion = buildPerspectiveExtrusionFaces(topPts, fullDepth);

    const shadowPts = isOctagon
      ? sampleProjectedOctagonPts(-tw / 2 + 6, -th / 2 + 8, tw + 6, th + 6, 13, projectLocal)
      : sampleProjectedRoundedRectPts(-tw / 2 + 6, -th / 2 + 8, tw + 6, th + 6, tableRx + 3, projectLocal, 3);
    const shadowShiftedD = ptsToSvgPathD(
      shadowPts.map(([sx, sy]): [number, number] => [sx + sideExtrude * 0.35, sy + fullDepth + 5]),
      true
    );

    const legInsetX = Math.min(20, tw * 0.18);
    const legInsetY = Math.min(14, th * 0.14);
    const backLeftLeg = projectLocal(-tw / 2 + legInsetX, -th / 2 + legInsetY);
    const backRightLeg = projectLocal(tw / 2 - legInsetX, -th / 2 + legInsetY);
    const frontLeftLeg = projectLocal(-tw / 2 + legInsetX, th / 2 - legInsetY * 0.45);
    const frontRightLeg = projectLocal(tw / 2 - legInsetX, th / 2 - legInsetY * 0.45);

    const clothTopPts = sampleProjectedRoundedRectPts(
      -tw / 2 + 10,
      -th / 2 + 8,
      tw - 20,
      th - 20,
      clothRx,
      projectLocal,
      4
    );
    const clothTopD = ptsToSvgPathD(clothTopPts, true);
    const clothExtrusion = buildPerspectiveExtrusionFaces(clothTopPts, 5.5);
    const clothInnerD = ptsToSvgPathD(
      sampleProjectedRoundedRectPts(
        -tw / 2 + 17,
        -th / 2 + 13,
        tw - 34,
        th - 30,
        Math.max(4, clothRx - 4),
        projectLocal,
        3
      ),
      true
    );

    let upgradedBorderD: string | null = null;
    if (isFurnitureUpgraded) {
      if (wNum === 1 || wNum === 0 || wNum === 4) {
        upgradedBorderD = ptsToSvgPathD(
          sampleProjectedRoundedRectPts(-tw / 2 + 4, -th / 2 + 4, tw - 8, th - 8, Math.max(2, tableRx - 4), projectLocal, 3)
        );
      } else if (wNum === 2) {
        upgradedBorderD = ptsToSvgPathD(
          sampleProjectedOctagonPts(-tw / 2 + 6, -th / 2 + 6, tw - 12, th - 12, 8, projectLocal)
        );
      } else if (wNum === 3) {
        upgradedBorderD = ptsToSvgPathD(
          sampleProjectedRoundedRectPts(-tw / 2 + 6, -th / 2 + 5, tw - 12, th - 10, 4, projectLocal, 2)
        );
      } else if (wNum === 6 || wNum === 11) {
        upgradedBorderD = ptsToSvgPathD(
          sampleProjectedRoundedRectPts(-tw / 2 + 3, -th / 2 + 3, tw - 6, th - 6, Math.max(6, tableRx - 3), projectLocal, 4)
        );
      } else if (wNum === 8 || wNum === 12) {
        upgradedBorderD = ptsToSvgPathD(
          sampleProjectedRoundedRectPts(-tw / 2 + 4, -th / 2 + 4, tw - 8, th - 8, 9, projectLocal, 3)
        );
      }
    }

    return {
      topD,
      extrusion,
      shadowShiftedD,
      backLeftLeg,
      backRightLeg,
      frontLeftLeg,
      frontRightLeg,
      clothTopD,
      clothExtrusion,
      clothInnerD,
      upgradedBorderD,
    };
  }, [tablePerspective, slotX, slotY, roomSize, isOctagon, tw, th, tableRx, fullDepth, sideExtrude, clothRx, isFurnitureUpgraded, wNum, projVer]);

  if (perspGeom) {
    const {
      topD,
      extrusion,
      shadowShiftedD,
      backLeftLeg,
      backRightLeg,
      frontLeftLeg,
      frontRightLeg,
      clothTopD,
      clothExtrusion,
      clothInnerD,
      upgradedBorderD,
    } = perspGeom;

    const renderUpgradedBorder = () => {
      if (!isFurnitureUpgraded || !upgradedBorderD) return null;
      if (wNum === 1 || wNum === 0) {
        return <path d={upgradedBorderD} fill="none" stroke={worldTheme.passAccent} strokeOpacity="0.48" strokeWidth="1.6" />;
      }
      if (wNum === 2) {
        return <path d={upgradedBorderD} fill="none" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="2" />;
      }
      if (wNum === 3) {
        return <path d={upgradedBorderD} fill="none" stroke="#F59E0B" strokeOpacity="0.72" strokeWidth="1.8" />;
      }
      if (wNum === 4) {
        return <path d={upgradedBorderD} fill="none" stroke="#F472B6" strokeOpacity="0.55" strokeWidth="2" />;
      }
      if (wNum === 6 || wNum === 11) {
        return <path d={upgradedBorderD} fill="none" stroke={wNum === 6 ? '#FACC15' : '#E2E8F0'} strokeOpacity="0.72" strokeWidth="2" />;
      }
      if (wNum === 8 || wNum === 12) {
        return <path d={upgradedBorderD} fill="none" stroke="#FDE047" strokeOpacity="0.85" strokeWidth="2.2" />;
      }
      return null;
    };

    return (
      <g>
        {/* Perspective Ground Cast Shadow */}
        {!blackoutBg && (
          <path d={shadowShiftedD} fill="url(#amberCastShadowGrad)" />
        )}

        {/* Back Perspective Legs (visible along exposed inner side when off-center) */}
        <rect
          x={backLeftLeg[0] - 5}
          y={backLeftLeg[1] + fullDepth - 6}
          width="10"
          height="11"
          rx="3.5"
          fill={worldTheme.chairLeg}
          fillOpacity="0.88"
        />
        <rect
          x={backRightLeg[0] - 5}
          y={backRightLeg[1] + fullDepth - 6}
          width="10"
          height="11"
          rx="3.5"
          fill={worldTheme.chairLeg}
          fillOpacity="0.88"
        />

        {/* Front Perspective Legs */}
        <rect
          x={frontLeftLeg[0] - 6}
          y={frontLeftLeg[1] + fullDepth - 6}
          width="12"
          height="13"
          rx="4"
          fill={worldTheme.chairLeg}
        />
        <rect
          x={frontRightLeg[0] - 6}
          y={frontRightLeg[1] + fullDepth - 6}
          width="12"
          height="13"
          rx="4"
          fill={worldTheme.chairLeg}
        />

        {/* Extruded 3D Front Apron + Perspective Inner Side Skirt */}
        <path
          d={extrusion.silhouetteD}
          fill={worldTheme.tableSide}
          stroke={worldTheme.tableSide}
          strokeWidth="0.6"
          strokeLinejoin="round"
        />

        {/* Shaded Perspective Inner Side Wall (darker tone for crisp 3D volume) */}
        {extrusion.sideWallFaces.map((face, idx) => (
          <path
            key={`tw-side-${idx}`}
            d={face.d}
            fill={worldTheme.chairLeg}
            fillOpacity="0.46"
          />
        ))}

        {/* Lower Apron Bevel Shadow Lip */}
        {!isOctagon && (
          <path
            d={extrusion.bottomLipD}
            fill={worldTheme.chairLeg}
            fillOpacity="0.48"
          />
        )}

        {/* Perspective Top Table Surface */}
        <path d={topD} fill={worldTheme.tableTop} />

        {/* World-Specific Upgraded Tabletop Borders */}
        {isFurnitureUpgraded && <g pointerEvents="none">{renderUpgradedBorder()}</g>}

        {/* Extruded Perspective Tablecloth Drop & Top Surface */}
        <path
          d={clothExtrusion.silhouetteD}
          fill={worldTheme.clothShadow}
          stroke={worldTheme.clothShadow}
          strokeWidth="0.4"
          strokeLinejoin="round"
        />
        <path d={clothTopD} fill={worldTheme.clothTop} />
        <path d={clothInnerD} fill={worldTheme.clothInner} fillOpacity="0.72" />
      </g>
    );
  }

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
});
ExtrudedDioramaTableSVG.displayName = 'ExtrudedDioramaTableSVG';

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
}> = React.memo(({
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
});
ExtrudedStationPlinthSVG.displayName = 'ExtrudedStationPlinthSVG';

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
}> = React.memo(({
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
});
ExtrudedCharacterWrapperSVG.displayName = 'ExtrudedCharacterWrapperSVG';
