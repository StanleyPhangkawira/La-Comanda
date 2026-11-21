import React from 'react';
import {
  buildPerspectiveExtrusionFaces,
  LocalPerspectiveProjector,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from '../../diorama2d/dioramaPerspective';
import {
  WORLD_STYLIST_PALETTES,
  WorldTableCenterpieceSVG,
} from './TableCandleCenterpieces';

/**
 * Luxury Bistro Stylist Table Transformation (Lv. 47+)
 * Replaces bare tabletop with a full draped world-themed velvet/damask tablecloth,
 * scalloped gold-piped skirt overhang, fringed runner, and glowing centerpiece.
 */
export const TableCandleDecorSVG: React.FC<{
  x: number;
  y: number;
  tw: number;
  th: number;
  frontDepth?: number;
  isDirty?: boolean;
  isDecorated: boolean;
  setupTimerSec: number;
  setupTotalSec?: number;
  worldNumber?: number;
  isFurnitureUpgraded?: boolean;
  projectLocal?: LocalPerspectiveProjector;
}> = ({
  x,
  y,
  tw,
  th,
  frontDepth = 18,
  isDirty = false,
  isDecorated,
  setupTimerSec,
  worldNumber = 8,
  isFurnitureUpgraded = false,
  projectLocal,
}) => {
  if (!isDecorated && setupTimerSec <= 0) return null;

  const isSettingUp = setupTimerSec > 0;
  const w = Math.max(1, Math.min(12, worldNumber));
  const palette = WORLD_STYLIST_PALETTES[w] ?? WORLD_STYLIST_PALETTES[8];

  // Conform cloth silhouette smoothly to world table shapes on x4+
  const clothRx = isFurnitureUpgraded
    ? w === 6 || w === 11
      ? Math.round(th * 0.44)
      : w === 2 || w === 3 || w === 10
        ? 9
        : 18
    : 16;

  // Compute subtle scallop drape positions along front table skirt
  const scallopCount = Math.max(5, Math.round(tw / 24));
  const scallopStep = (tw - 14) / scallopCount;

  if (projectLocal) {
    if (isSettingUp) {
      const setupD = ptsToSvgPathD(
        sampleProjectedRoundedRectPts(-tw / 2 + 2, -th / 2 + 2, tw - 4, th - 4, clothRx, projectLocal, 3)
      );
      return (
        <g transform={`translate(${x}, ${y})`} pointerEvents="none">
          <path
            d={setupD}
            fill="#FDE68A"
            fillOpacity="0.1"
            stroke="#FBBF24"
            strokeWidth="2.4"
            strokeDasharray="7 5"
          />
        </g>
      );
    }

    const clothTopPts = sampleProjectedRoundedRectPts(
      -tw / 2 - 2,
      -th / 2 - 1,
      tw + 4,
      th + 2,
      clothRx,
      projectLocal,
      4
    );
    const clothTopD = ptsToSvgPathD(clothTopPts, true);
    const skirtExtrusion = buildPerspectiveExtrusionFaces(clothTopPts, frontDepth + 2);
    const innerTopD = ptsToSvgPathD(
      sampleProjectedRoundedRectPts(-tw / 2 + 2, -th / 2 + 2, tw - 4, th - 5, Math.max(6, clothRx - 3), projectLocal, 3)
    );
    const trimOuterD = ptsToSvgPathD(
      sampleProjectedRoundedRectPts(-tw / 2 + 5, -th / 2 + 4, tw - 10, th - 9, Math.max(5, clothRx - 5), projectLocal, 3)
    );
    const trimInnerD = ptsToSvgPathD(
      sampleProjectedRoundedRectPts(-tw / 2 + 9, -th / 2 + 7.5, tw - 18, th - 16, Math.max(4, clothRx - 7.5), projectLocal, 3)
    );

    const runnerTopPts = sampleProjectedRoundedRectPts(-17, -th / 2 - 1, 34, th + 2, 4, projectLocal, 2);
    const runnerTopD = ptsToSvgPathD(runnerTopPts, true);
    const runnerFrontLeft = projectLocal(-17, th / 2 + 1);
    const runnerFrontRight = projectLocal(17, th / 2 + 1);
    const runnerFrontMid = projectLocal(0, th / 2 + 1);
    const runnerBackLeftStripe = projectLocal(-13.5, -th / 2 + 2);
    const runnerFrontLeftStripe = projectLocal(-13.5, th / 2 + 1);
    const runnerBackRightStripe = projectLocal(13.5, -th / 2 + 2);
    const runnerFrontRightStripe = projectLocal(13.5, th / 2 + 1);
    const runnerDiamondPts = [
      projectLocal(0, -16),
      projectLocal(8, 0),
      projectLocal(0, 16),
      projectLocal(-8, 0),
    ];

    const leftTassel = projectLocal(-tw / 2 + 4, th / 2);
    const rightTassel = projectLocal(tw / 2 - 4, th / 2);
    const centerPt = projectLocal(0, 0);

    return (
      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
        {/* Draped Perspective Velvet/Damask Skirt */}
        <path
          d={skirtExtrusion.silhouetteD}
          fill={isDirty ? '#7F1D1D' : palette.skirtSide}
          stroke={isDirty ? '#7F1D1D' : palette.skirtSide}
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        {skirtExtrusion.sideWallFaces.map((face, idx) => (
          <path key={`sk-side-${idx}`} d={face.d} fill="#000000" fillOpacity="0.18" />
        ))}

        {/* Pleated Vertical Skirt Fold Highlights along Projected Front Edge */}
        {Array.from({ length: scallopCount }).map((_, idx) => {
          const lx0 = -tw / 2 + 9 + idx * scallopStep;
          const lx1 = lx0 + Math.max(4, scallopStep * 0.42);
          const p0 = projectLocal(lx0, th / 2 - 2);
          const p1 = projectLocal(lx1, th / 2 - 2);
          const pMid = projectLocal(lx0 + scallopStep * 0.4, th / 2);
          return (
            <g key={`p-pleat-${idx}`}>
              <polygon
                points={`${p0[0].toFixed(1)},${p0[1].toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p1[0].toFixed(1)},${(p1[1] + frontDepth + 1).toFixed(1)} ${p0[0].toFixed(1)},${(p0[1] + frontDepth + 1).toFixed(1)}`}
                fill={palette.pleatHex}
                fillOpacity="0.82"
              />
              <circle
                cx={pMid[0]}
                cy={pMid[1] + frontDepth - 1.5}
                r="4.2"
                fill={palette.trimGold}
                fillOpacity="0.92"
              />
              <circle
                cx={pMid[0]}
                cy={pMid[1] + frontDepth - 3}
                r="3.2"
                fill={palette.scallopFill}
              />
            </g>
          );
        })}

        {/* Sumptuous Perspective Cloth Top Surface */}
        <path d={clothTopD} fill={isDirty ? palette.skirtMain : palette.topMain} />
        <path
          d={innerTopD}
          fill={isDirty ? palette.topMain : palette.topInner}
          fillOpacity={isDirty ? 0.55 : 0.85}
        />

        {/* World Trim Perimeter Piping */}
        <path
          d={trimOuterD}
          fill="none"
          stroke={palette.trimGold}
          strokeWidth="2.1"
          strokeOpacity="0.9"
        />
        <path
          d={trimInnerD}
          fill="none"
          stroke={palette.trimAccent}
          strokeWidth="1.15"
          strokeOpacity="0.6"
          strokeDasharray="5 4"
        />

        {/* Corner Draped Tassels */}
        {[leftTassel, rightTassel].map((tassel, idx) => (
          <g
            key={`p-tassel-${idx}`}
            transform={`translate(${tassel[0].toFixed(1)}, ${(tassel[1] + frontDepth - 2).toFixed(1)})`}
          >
            <circle cx="0" cy="-3" r="2.6" fill={palette.trimAccent} />
            <path d="M -2.5 -1 L 2.5 -1 L 3.4 5.5 L -3.4 5.5 Z" fill={palette.tasselFill} />
          </g>
        ))}

        {/* Perspective Center Runner Overhanging Front Apron */}
        <polygon
          points={`${runnerFrontLeft[0].toFixed(1)},${(runnerFrontLeft[1] - 1).toFixed(1)} ${runnerFrontRight[0].toFixed(1)},${(runnerFrontRight[1] - 1).toFixed(1)} ${runnerFrontRight[0].toFixed(1)},${(runnerFrontRight[1] + frontDepth - 2).toFixed(1)} ${runnerFrontLeft[0].toFixed(1)},${(runnerFrontLeft[1] + frontDepth - 2).toFixed(1)}`}
          fill={palette.runnerShadow}
        />
        <path d={runnerTopD} fill={palette.runnerMain} />
        <polygon
          points={`${runnerFrontLeft[0].toFixed(1)},${(runnerFrontLeft[1] - 1).toFixed(1)} ${runnerFrontRight[0].toFixed(1)},${(runnerFrontRight[1] - 1).toFixed(1)} ${runnerFrontRight[0].toFixed(1)},${(runnerFrontRight[1] + frontDepth - 4).toFixed(1)} ${runnerFrontMid[0].toFixed(1)},${(runnerFrontMid[1] + frontDepth + 5).toFixed(1)} ${runnerFrontLeft[0].toFixed(1)},${(runnerFrontLeft[1] + frontDepth - 4).toFixed(1)}`}
          fill={palette.runnerMain}
        />
        <line
          x1={runnerBackLeftStripe[0]}
          y1={runnerBackLeftStripe[1]}
          x2={runnerFrontLeftStripe[0]}
          y2={runnerFrontLeftStripe[1]}
          stroke={palette.runnerStripe}
          strokeWidth="1.4"
          strokeOpacity="0.72"
        />
        <line
          x1={runnerFrontLeftStripe[0]}
          y1={runnerFrontLeftStripe[1]}
          x2={runnerFrontLeftStripe[0]}
          y2={runnerFrontLeftStripe[1] + frontDepth - 5}
          stroke={palette.runnerStripe}
          strokeWidth="1.4"
          strokeOpacity="0.72"
        />
        <line
          x1={runnerBackRightStripe[0]}
          y1={runnerBackRightStripe[1]}
          x2={runnerFrontRightStripe[0]}
          y2={runnerFrontRightStripe[1]}
          stroke={palette.runnerStripe}
          strokeWidth="1.4"
          strokeOpacity="0.72"
        />
        <line
          x1={runnerFrontRightStripe[0]}
          y1={runnerFrontRightStripe[1]}
          x2={runnerFrontRightStripe[0]}
          y2={runnerFrontRightStripe[1] + frontDepth - 5}
          stroke={palette.runnerStripe}
          strokeWidth="1.4"
          strokeOpacity="0.72"
        />
        <path
          d={ptsToSvgPathD(runnerDiamondPts, true)}
          fill="none"
          stroke={palette.runnerStripe}
          strokeWidth="1.15"
          strokeOpacity="0.5"
        />

        {/* World-Themed Glowing Centerpiece Upright at Table Center */}
        <g transform={`translate(${centerPt[0].toFixed(1)}, ${centerPt[1].toFixed(1)})`}>
          <WorldTableCenterpieceSVG worldNumber={w} />
        </g>
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {isSettingUp ? (
        <rect
          x={-tw / 2 + 2}
          y={-th / 2 + 2}
          width={tw - 4}
          height={th - 4}
          rx={clothRx}
          fill="#FDE68A"
          fillOpacity="0.1"
          stroke="#FBBF24"
          strokeWidth="2.4"
          strokeDasharray="7 5"
        />
      ) : (
        <g>
          {/* Draped World-Themed Velvet/Damask Skirt Hanging Over Table Apron */}
          <rect
            x={-tw / 2 - 2}
            y={-th / 2 + 2}
            width={tw + 4}
            height={th + frontDepth - 1}
            rx={clothRx}
            fill={isDirty ? '#7F1D1D' : palette.skirtSide}
          />

          {/* Pleated Vertical Skirt Fold Highlights */}
          {Array.from({ length: scallopCount }).map((_, idx) => {
            const fx = -tw / 2 + 9 + idx * scallopStep;
            return (
              <g key={`pleat-${idx}`}>
                <rect
                  x={fx}
                  y={th / 2 - 4}
                  width={Math.max(4, scallopStep * 0.42)}
                  height={frontDepth + 2}
                  rx="2.5"
                  fill={palette.pleatHex}
                  fillOpacity="0.82"
                />
                <circle
                  cx={fx + scallopStep * 0.4}
                  cy={th / 2 + frontDepth - 1.5}
                  r="4.2"
                  fill={palette.trimGold}
                  fillOpacity="0.92"
                />
                <circle
                  cx={fx + scallopStep * 0.4}
                  cy={th / 2 + frontDepth - 3}
                  r="3.2"
                  fill={palette.scallopFill}
                />
              </g>
            );
          })}

          {/* Sumptuous Cloth Top Surface */}
          <rect
            x={-tw / 2 - 2}
            y={-th / 2 - 1}
            width={tw + 4}
            height={th + 2}
            rx={clothRx}
            fill={isDirty ? palette.skirtMain : palette.topMain}
          />
          <rect
            x={-tw / 2 + 2}
            y={-th / 2 + 2}
            width={tw - 4}
            height={th - 5}
            rx={Math.max(6, clothRx - 3)}
            fill={isDirty ? palette.topMain : palette.topInner}
            fillOpacity={isDirty ? 0.55 : 0.85}
          />

          {/* World Trim Perimeter Piping */}
          <rect
            x={-tw / 2 + 5}
            y={-th / 2 + 4}
            width={tw - 10}
            height={th - 9}
            rx={Math.max(5, clothRx - 5)}
            fill="none"
            stroke={palette.trimGold}
            strokeWidth="2.1"
            strokeOpacity="0.9"
          />
          <rect
            x={-tw / 2 + 9}
            y={-th / 2 + 7.5}
            width={tw - 18}
            height={th - 16}
            rx={Math.max(4, clothRx - 7.5)}
            fill="none"
            stroke={palette.trimAccent}
            strokeWidth="1.15"
            strokeOpacity="0.6"
            strokeDasharray="5 4"
          />

          {/* Corner Draped Tassels */}
          {[
            { cx: -tw / 2 + 4, cy: th / 2 + frontDepth - 2 },
            { cx: tw / 2 - 4, cy: th / 2 + frontDepth - 2 },
          ].map((tassel, idx) => (
            <g key={`tassel-${idx}`} transform={`translate(${tassel.cx}, ${tassel.cy})`}>
              <circle cx="0" cy="-3" r="2.6" fill={palette.trimAccent} />
              <path d="M -2.5 -1 L 2.5 -1 L 3.4 5.5 L -3.4 5.5 Z" fill={palette.tasselFill} />
            </g>
          ))}

          {/* Signature Center Runner Overhanging Front Apron */}
          <rect
            x="-17"
            y={-th / 2 + 2}
            width="34"
            height={th + frontDepth - 2}
            rx="4"
            fill={palette.runnerShadow}
          />
          <rect
            x="-17"
            y={-th / 2 - 1}
            width="34"
            height={th + frontDepth - 3}
            rx="4"
            fill={palette.runnerMain}
          />
          <polygon
            points={`-17,${th / 2 + frontDepth - 4} 17,${th / 2 + frontDepth - 4} 0,${th / 2 + frontDepth + 5}`}
            fill={palette.runnerMain}
          />
          <line x1="-13.5" y1={-th / 2 + 2} x2="-13.5" y2={th / 2 + frontDepth - 5} stroke={palette.runnerStripe} strokeWidth="1.4" strokeOpacity="0.72" />
          <line x1="13.5" y1={-th / 2 + 2} x2="13.5" y2={th / 2 + frontDepth - 5} stroke={palette.runnerStripe} strokeWidth="1.4" strokeOpacity="0.72" />
          <polygon points="0,-16 8,0 0,16 -8,0" fill="none" stroke={palette.runnerStripe} strokeWidth="1.15" strokeOpacity="0.5" />

          {/* World-Themed Glowing Centerpiece */}
          <WorldTableCenterpieceSVG worldNumber={w} />
        </g>
      )}
    </g>
  );
};
