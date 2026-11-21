import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import {
  DioramaRoomSize,
  projectEllipsePathD,
  projectFloor,
  projectQuadPoints,
  projectRoundedRectPathD,
  projectSvgPathD,
} from '../dioramaPerspective';
import { getActiveCustomRoomLayout } from '../../../utils/customRoomLayout';
import { makeDiamondQuad } from './floorTileUtils';

export function renderProjectedWaitingCarpetByWorld(
  theme: Diorama2DThemeSpec,
  roomSize: DioramaRoomSize,
  waitingSlotY: readonly number[],
  isCarpetUpgraded: boolean
): React.ReactNode {
  const { id, worldTheme } = theme;
  const w = worldTheme.worldNumber;
  const customLayout = getActiveCustomRoomLayout();
  const qX = customLayout
    ? customLayout.waitingZone.x
    : roomSize === 'EXPANDED'
    ? -24
    : 112;
  const txOff = qX - 112;
  const tyOff = customLayout
    ? customLayout.waitingZone.topY - 184
    : roomSize === 'EXPANDED'
    ? -36
    : 0;
  const xform = { tx: txOff, ty: tyOff };

  // Experimental (w === 0): Theme-specific waiting runners
  if (w === 0) {
    if (id === 'futuristic') {
      const starNodes: Array<[number, number]> = [
        [qX - 38, 142 + tyOff],
        [qX + 26, 185 + tyOff],
        [qX - 18, 255 + tyOff],
        [qX + 34, 322 + tyOff],
        [qX - 42, 396 + tyOff],
        [qX + 18, 464 + tyOff],
        [qX - 28, 536 + tyOff],
        [qX + 36, 605 + tyOff],
        [qX - 14, 678 + tyOff],
      ];
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(qX - 88, 88 + tyOff, 176, 642, 22, roomSize)} fill="#1B1954" />
          <path d={projectRoundedRectPathD(qX - 82, 94 + tyOff, 164, 630, 18, roomSize)} fill="#2E2984" stroke="#7DD3FC" strokeOpacity="0.72" strokeWidth="2.4" />
          <path
            d={starNodes
              .map(([sx, sy], i) => {
                const p = projectFloor(sx, sy, roomSize);
                return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
              })
              .join(' ')}
            fill="none"
            stroke="#BAE6FD"
            strokeOpacity="0.65"
            strokeWidth="1.8"
          />
          {starNodes.map(([sx, sy], i) => {
            const p = projectFloor(sx, sy, roomSize);
            return (
              <g key={`cstar-${i}`}>
                <circle cx={p.x} cy={p.y} r={5.2 * p.scale} fill="#38BDF8" fillOpacity="0.35" />
                <circle cx={p.x} cy={p.y} r={2.4 * p.scale} fill="#FFFFFF" />
              </g>
            );
          })}
        </g>
      );
    }

    if (id === 'neon') {
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(qX - 86, 88 + tyOff, 172, 642, 18, roomSize)} fill="#27144D" stroke="#EC4899" strokeWidth="3.2" />
          <path d={projectRoundedRectPathD(qX - 76, 98 + tyOff, 152, 622, 14, roomSize)} fill="#3B1E70" stroke="#22D3EE" strokeOpacity="0.65" strokeWidth="1.8" />
          {waitingSlotY.map((cy, i) => {
            const p = projectFloor(qX + 86, cy, roomSize);
            return (
              <g key={`n-st-${i}`}>
                <circle cx={p.x} cy={p.y} r={5 * p.scale} fill="#1E1B4B" stroke="#22D3EE" strokeWidth="1.8" />
              </g>
            );
          })}
        </g>
      );
    }

    if (id === 'rooftop') {
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(qX - 88, 88 + tyOff, 176, 642, 12, roomSize)} fill="#7F1D1D" />
          <path d={projectRoundedRectPathD(qX - 80, 96 + tyOff, 160, 626, 8, roomSize)} fill="#B93535" stroke="#FDE047" strokeOpacity="0.72" strokeWidth="2.4" />
          {[155, 290, 425, 560, 695].map((sy, idx) => {
            const p = projectFloor(qX + 86, sy + tyOff, roomSize);
            const nextP = idx < 4 ? projectFloor(qX + 86, sy + 135 + tyOff, roomSize) : null;
            return (
              <g key={`rt-st-${idx}`}>
                {nextP && (
                  <path
                    d={`M ${p.x.toFixed(1)} ${(p.y - 18 * p.scale).toFixed(1)} Q ${((p.x + nextP.x) / 2).toFixed(1)} ${((p.y + nextP.y) / 2 - 4 * p.scale).toFixed(1)} ${nextP.x.toFixed(1)} ${(nextP.y - 18 * nextP.scale).toFixed(1)}`}
                    fill="none"
                    stroke="#991B1B"
                    strokeWidth="3.5"
                  />
                )}
                <ellipse cx={p.x} cy={p.y} rx={7 * p.scale} ry={3.2 * p.scale} fill="#92400E" />
                <rect x={p.x - 2.4 * p.scale} y={p.y - 22 * p.scale} width={4.8 * p.scale} height={22 * p.scale} rx="2" fill="#D97706" />
                <circle cx={p.x} cy={p.y - 23 * p.scale} r={4.2 * p.scale} fill="#FDE047" />
              </g>
            );
          })}
        </g>
      );
    }

    if (id === 'underwater') {
      return (
        <g pointerEvents="none">
          <path d={projectRoundedRectPathD(qX - 84, 88 + tyOff, 168, 642, 42, roomSize)} fill="#0E5A73" fillOpacity="0.78" stroke="#67E8F9" strokeOpacity="0.58" strokeWidth="2.4" />
          <path d={projectRoundedRectPathD(qX - 74, 98 + tyOff, 148, 622, 34, roomSize)} fill="#157A96" fillOpacity="0.62" />
        </g>
      );
    }

    // Streetside: Sandstone sidewalk promenade
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(qX - 92, 86 + tyOff, 184, 648, 12, roomSize)} fill="#D6BE9E" stroke="#AD9070" strokeWidth="2.4" />
        <path d={projectRoundedRectPathD(qX - 84, 94 + tyOff, 168, 632, 8, roomSize)} fill="#E2CCB0" fillOpacity="0.7" />
      </g>
    );
  }

  // W1: Stadium-pill kilim runner with pinched waist notches & corner tassels
  if (w === 1) {
    const outerPath =
      'M 64 88 L 160 88 Q 204 88 206 132 L 204 242 Q 192 256 204 270 L 202 370 Q 190 384 202 398 L 200 498 Q 188 512 200 526 L 198 688 Q 196 728 154 728 L 58 728 Q 16 728 16 688 L 20 526 Q 32 512 20 498 L 22 398 Q 34 384 22 370 L 24 270 Q 36 256 24 242 L 22 132 Q 24 88 64 88 Z';
    const innerClipId = `diorama-hc1-${id}-${roomSize}`;
    return (
      <g pointerEvents="none">
        <defs>
          <clipPath id={innerClipId}>
            <path d={projectSvgPathD(outerPath, roomSize, xform)} />
          </clipPath>
        </defs>
        <path d={projectSvgPathD(outerPath, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#2B1106" fillOpacity="0.22" />
        <path d={projectSvgPathD(outerPath, roomSize, xform)} fill={worldTheme.carpetBorder} />
        <g clipPath={`url(#${innerClipId})`}>
          <path d={projectRoundedRectPathD(qX - 86, 96 + tyOff, 172, 624, 34, roomSize)} fill={worldTheme.carpetOuter} />
          <path d={projectRoundedRectPathD(qX - 78, 104 + tyOff, 156, 608, 28, roomSize)} fill={worldTheme.carpetInner} />
          {Array.from({ length: 24 }, (_, i) => {
            const pA = projectFloor(qX - 84, 114 + tyOff + i * 25, roomSize);
            const pB = projectFloor(qX + 84, 122 + tyOff + i * 25, roomSize);
            return (
              <line
                key={`weft-${i}`}
                x1={pA.x}
                y1={pA.y}
                x2={pB.x}
                y2={pB.y}
                stroke="#FFFDF7"
                strokeOpacity="0.06"
                strokeWidth="1.8"
              />
            );
          })}
          {isCarpetUpgraded && (
            <>
              <path
                d={projectRoundedRectPathD(qX - 72, 110 + tyOff, 144, 596, 24, roomSize)}
                fill="none"
                stroke="#FDE68A"
                strokeOpacity="0.48"
                strokeWidth="2.6"
                strokeDasharray="10 5"
              />
              {waitingSlotY.map((cy, i) => (
                <g key={`w1c-${i}`}>
                  <polygon points={makeDiamondQuad(qX, cy, 28, 24, roomSize)} fill="#F7BA55" fillOpacity="0.22" />
                  <polygon points={makeDiamondQuad(qX, cy, 14, 12, roomSize)} fill="#FDE68A" fillOpacity="0.28" />
                </g>
              ))}
            </>
          )}
        </g>
        {[
          [34, 94],
          [192, 94],
          [28, 722],
          [186, 722],
        ].map(([tx, ty], idx) => {
          const tp = projectFloor(tx + txOff, ty + tyOff, roomSize);
          return (
            <g key={`tas-${idx}`}>
              <circle cx={tp.x} cy={tp.y} r={5 * tp.scale} fill={worldTheme.carpetFringe} />
              <circle cx={tp.x} cy={tp.y} r={2.2 * tp.scale} fill={worldTheme.carpetBorder} />
            </g>
          );
        })}
      </g>
    );
  }

  // W2: Scalloped Moorish Arch-Lobe Runner
  if (w === 2) {
    const lobePath =
      'M 112 80 Q 170 86 196 122 Q 214 164 202 204 Q 214 252 198 292 Q 214 342 198 386 Q 214 436 198 480 Q 214 530 198 574 Q 210 624 192 674 Q 168 722 112 730 Q 56 722 32 674 Q 14 624 26 574 Q 10 530 26 480 Q 10 436 26 386 Q 10 342 26 292 Q 10 252 22 204 Q 10 164 28 122 Q 54 86 112 80 Z';
    return (
      <g pointerEvents="none">
        <path d={projectSvgPathD(lobePath, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#0F172A" fillOpacity="0.24" />
        <path d={projectSvgPathD(lobePath, roomSize, xform)} fill={worldTheme.carpetBorder} />
        <path
          d={projectSvgPathD(lobePath, roomSize, { ...xform, cx: 112, cy: 405, sx: 0.92, sy: 0.96 })}
          fill={worldTheme.carpetOuter}
        />
        <path
          d={projectSvgPathD(lobePath, roomSize, { ...xform, cx: 112, cy: 405, sx: 0.84, sy: 0.92 })}
          fill={worldTheme.carpetInner}
        />
        {isCarpetUpgraded && (
          <>
            <path
              d={projectSvgPathD(lobePath, roomSize, { ...xform, cx: 112, cy: 405, sx: 0.86, sy: 0.93 })}
              fill="none"
              stroke="#FEF3C7"
              strokeOpacity="0.58"
              strokeWidth="2.8"
            />
            {waitingSlotY.map((cy, i) => {
              const p = projectFloor(qX, cy, roomSize);
              return (
                <g key={`w2m-${i}`}>
                  <polygon
                    points={projectQuadPoints([[qX - 15, cy - 15], [qX + 15, cy - 15], [qX + 15, cy + 15], [qX - 15, cy + 15]], roomSize)}
                    fill="#FEF3C7"
                    fillOpacity="0.26"
                  />
                  <polygon points={makeDiamondQuad(qX, cy, 21, 21, roomSize)} fill="#FEF3C7" fillOpacity="0.26" />
                  <circle cx={p.x} cy={p.y} r={5.4 * p.scale} fill="#F59E0B" fillOpacity="0.45" />
                </g>
              );
            })}
          </>
        )}
      </g>
    );
  }

  // W3: Stepped Art-Deco Octagonal Velvet Runner + Brass Stair Rods
  if (w === 3) {
    const octPath =
      'M 48 86 L 176 86 L 204 114 L 204 236 L 194 246 L 194 268 L 204 278 L 204 366 L 194 376 L 194 398 L 204 408 L 204 496 L 194 506 L 194 528 L 204 538 L 200 698 L 172 728 L 44 728 L 16 698 L 18 538 L 28 528 L 28 506 L 18 496 L 18 408 L 28 398 L 28 376 L 18 366 L 18 278 L 28 268 L 28 246 L 18 236 L 20 114 Z';
    const innerClipId = `diorama-hc3-${id}-${roomSize}`;
    return (
      <g pointerEvents="none">
        <defs>
          <clipPath id={innerClipId}>
            <path d={projectSvgPathD(octPath, roomSize, xform)} />
          </clipPath>
        </defs>
        <path d={projectSvgPathD(octPath, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#140A05" fillOpacity="0.26" />
        <path d={projectSvgPathD(octPath, roomSize, xform)} fill={worldTheme.carpetBorder} />
        <g clipPath={`url(#${innerClipId})`}>
          <polygon points={projectQuadPoints([[qX - 87, 94 + tyOff], [qX + 87, 94 + tyOff], [qX + 87, 720 + tyOff], [qX - 87, 720 + tyOff]], roomSize)} fill={worldTheme.carpetOuter} />
          <polygon points={projectQuadPoints([[qX - 79, 102 + tyOff], [qX + 79, 102 + tyOff], [qX + 79, 712 + tyOff], [qX - 79, 712 + tyOff]], roomSize)} fill={worldTheme.carpetInner} />
          <polygon points={projectQuadPoints([[qX - 60, 100 + tyOff], [qX - 38, 100 + tyOff], [qX - 38, 716 + tyOff], [qX - 60, 716 + tyOff]], roomSize)} fill="#FFFFFF" fillOpacity="0.06" />
          <polygon points={projectQuadPoints([[qX + 36, 100 + tyOff], [qX + 54, 100 + tyOff], [qX + 54, 716 + tyOff], [qX + 36, 716 + tyOff]], roomSize)} fill="#000000" fillOpacity="0.08" />
          {isCarpetUpgraded && (
            <>
              <polygon
                points={projectQuadPoints([[qX - 73, 108 + tyOff], [qX + 73, 108 + tyOff], [qX + 73, 706 + tyOff], [qX - 73, 706 + tyOff]], roomSize)}
                fill="none"
                stroke="#FCD34D"
                strokeOpacity="0.54"
                strokeWidth="2.2"
              />
              {waitingSlotY.map((cy, i) => (
                <path
                  key={`w3m-${i}`}
                  d={projectEllipsePathD(qX, cy, 18, 15, roomSize)}
                  fill="none"
                  stroke="#FCD34D"
                  strokeOpacity="0.4"
                  strokeWidth="1.6"
                />
              ))}
            </>
          )}
        </g>
        {waitingSlotY.slice(0, -1).map((wy) => {
          const ry = wy + 48;
          const pL = projectFloor(qX - 86, ry, roomSize);
          const pR = projectFloor(qX + 86, ry, roomSize);
          return (
            <g key={`rod-${ry}`}>
              <polygon points={projectQuadPoints([[qX - 86, ry - 2.5], [qX + 86, ry - 2.5], [qX + 86, ry + 2.5], [qX - 86, ry + 2.5]], roomSize)} fill="#B45309" />
              <polygon points={projectQuadPoints([[qX - 86, ry - 3.5], [qX + 86, ry - 3.5], [qX + 86, ry + 0.1], [qX - 86, ry + 0.1]], roomSize)} fill="#FDE047" />
              <circle cx={pL.x} cy={pL.y} r={3.8 * pL.scale} fill="#FCD34D" />
              <circle cx={pR.x} cy={pR.y} r={3.8 * pR.scale} fill="#FCD34D" />
            </g>
          );
        })}
      </g>
    );
  }

  // W4: Linked Petal-Cloud Organic Curvy Velvet Runner
  if (w === 4) {
    const cloudPath =
      'M 112 84 C 175 84 206 112 204 166 C 202 214 186 238 186 258 C 186 278 206 300 204 334 C 202 368 186 382 186 398 C 186 414 206 436 204 470 C 202 504 186 518 186 534 C 186 550 206 574 202 622 C 198 686 172 728 112 728 C 52 728 24 686 20 622 C 16 574 36 550 36 534 C 36 518 20 504 18 470 C 16 436 36 414 36 398 C 36 382 20 368 18 334 C 16 300 36 278 36 258 C 36 238 20 214 18 166 C 16 112 49 84 112 84 Z';
    return (
      <g pointerEvents="none">
        <path d={projectSvgPathD(cloudPath, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#271226" fillOpacity="0.24" />
        <path d={projectSvgPathD(cloudPath, roomSize, xform)} fill={worldTheme.carpetBorder} />
        <path d={projectSvgPathD(cloudPath, roomSize, { ...xform, cx: 112, cy: 406, sx: 0.92, sy: 0.96 })} fill={worldTheme.carpetOuter} />
        <path d={projectSvgPathD(cloudPath, roomSize, { ...xform, cx: 112, cy: 406, sx: 0.84, sy: 0.92 })} fill={worldTheme.carpetInner} />
        {isCarpetUpgraded && (
          <>
            <path
              d={projectSvgPathD(cloudPath, roomSize, { ...xform, cx: 112, cy: 406, sx: 0.85, sy: 0.93 })}
              fill="none"
              stroke="#FEF9C3"
              strokeOpacity="0.52"
              strokeWidth="2.6"
              strokeDasharray="6 6"
            />
            {waitingSlotY.map((cy, i) => {
              const c = projectFloor(qX, cy, roomSize);
              return (
                <g key={`w4f-${i}`}>
                  <path d={projectEllipsePathD(qX, cy - 10, 7, 6, roomSize, 12)} fill="#FFF9FB" fillOpacity="0.28" />
                  <path d={projectEllipsePathD(qX + 10, cy, 7, 6, roomSize, 12)} fill="#FFF9FB" fillOpacity="0.28" />
                  <path d={projectEllipsePathD(qX, cy + 10, 7, 6, roomSize, 12)} fill="#FFF9FB" fillOpacity="0.28" />
                  <path d={projectEllipsePathD(qX - 10, cy, 7, 6, roomSize, 12)} fill="#FFF9FB" fillOpacity="0.28" />
                  <circle cx={c.x} cy={c.y} r={4.2 * c.scale} fill="#FDE047" fillOpacity="0.52" />
                </g>
              );
            })}
          </>
        )}
      </g>
    );
  }

  // W5: Coiled Hemp-Rope Oval Coastal Mat
  if (w === 5) {
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(qX - 92, 90 + tyOff, 192, 644, 94, roomSize)} fill="#0F1E2E" fillOpacity="0.22" />
        <path d={projectRoundedRectPathD(qX - 98, 84 + tyOff, 196, 646, 96, roomSize)} fill="#D5BA90" />
        <path
          d={projectRoundedRectPathD(qX - 95, 87 + tyOff, 190, 640, 93, roomSize)}
          fill="none"
          stroke="#9A7D56"
          strokeWidth="5"
          strokeDasharray="9 5"
        />
        <path d={projectRoundedRectPathD(qX - 90, 92 + tyOff, 180, 630, 88, roomSize)} fill={worldTheme.carpetOuter} />
        <path d={projectRoundedRectPathD(qX - 82, 100 + tyOff, 164, 614, 80, roomSize)} fill={worldTheme.carpetInner} />
        {isCarpetUpgraded &&
          waitingSlotY.map((cy, i) => (
            <g key={`w5m-${i}`}>
              <polygon points={projectQuadPoints([[qX - 82, cy - 12], [qX + 82, cy - 12], [qX + 82, cy - 6], [qX - 82, cy - 6]], roomSize)} fill="#FFFBEB" fillOpacity="0.32" />
              <polygon points={projectQuadPoints([[qX - 82, cy + 6], [qX + 82, cy + 6], [qX + 82, cy + 12], [qX - 82, cy + 12]], roomSize)} fill="#FFFBEB" fillOpacity="0.32" />
            </g>
          ))}
      </g>
    );
  }

  // W6: Asymmetric Chamfered Modernist Bouclé Runner
  if (w === 6) {
    const modPath = 'M 24 88 L 166 88 L 204 126 L 204 726 L 56 726 L 18 688 L 18 94 Z';
    const innerClipId = `diorama-hc6-${id}-${roomSize}`;
    return (
      <g pointerEvents="none">
        <defs>
          <clipPath id={innerClipId}>
            <path d={projectSvgPathD(modPath, roomSize, xform)} />
          </clipPath>
        </defs>
        <path d={projectSvgPathD(modPath, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#19161D" fillOpacity="0.24" />
        <path d={projectSvgPathD(modPath, roomSize, xform)} fill={worldTheme.carpetBorder} />
        <g clipPath={`url(#${innerClipId})`}>
          <polygon points={projectQuadPoints([[qX - 94, 88 + tyOff], [qX + 92, 88 + tyOff], [qX + 92, 726 + tyOff], [qX - 94, 726 + tyOff]], roomSize)} fill={worldTheme.carpetOuter} />
          <polygon points={projectQuadPoints([[qX - 86, 96 + tyOff], [qX + 66, 96 + tyOff], [qX + 66, 718 + tyOff], [qX - 86, 718 + tyOff]], roomSize)} fill={worldTheme.carpetInner} />
          <polygon points={projectQuadPoints([[qX + 66, 88 + tyOff], [qX + 82, 88 + tyOff], [qX + 82, 726 + tyOff], [qX + 66, 726 + tyOff]], roomSize)} fill="#99F6E4" fillOpacity="0.48" />
          {isCarpetUpgraded &&
            waitingSlotY.map((cy, i) => (
              <g key={`w6m-${i}`}>
                <path d={projectEllipsePathD(qX - 24, cy, 14, 11, roomSize)} fill="#FDE68A" fillOpacity="0.24" />
                <path d={projectRoundedRectPathD(qX - 2, cy - 8, 44, 16, 8, roomSize)} fill="#115E59" fillOpacity="0.45" />
              </g>
            ))}
        </g>
      </g>
    );
  }

  // W7: Overlapping Botanical Stepping-Medallion Carpet
  if (w === 7) {
    const discs = [118 + tyOff, ...waitingSlotY];
    return (
      <g pointerEvents="none">
        <g fill="#132018" fillOpacity="0.22">
          <path d={projectRoundedRectPathD(qX - 26 + 4, 114 + tyOff + 5, 56, 556, 28, roomSize)} />
          {discs.map((cy, i) => (
            <path key={`w7sh-${i}`} d={projectEllipsePathD(qX + 4, cy + 5, i === 0 ? 74 : 90, i === 0 ? 40 : 48, roomSize)} />
          ))}
        </g>
        <g fill={worldTheme.carpetBorder}>
          <path d={projectRoundedRectPathD(qX - 24, 114 + tyOff, 48, 554, 24, roomSize)} />
          {discs.map((cy, i) => (
            <path key={`w7bd-${i}`} d={projectEllipsePathD(qX, cy, i === 0 ? 74 : 90, i === 0 ? 40 : 48, roomSize)} />
          ))}
        </g>
        <g fill={worldTheme.carpetOuter}>
          <path d={projectRoundedRectPathD(qX - 18, 120 + tyOff, 36, 542, 18, roomSize)} />
          {discs.map((cy, i) => (
            <path key={`w7out-${i}`} d={projectEllipsePathD(qX, cy, i === 0 ? 66 : 82, i === 0 ? 34 : 42, roomSize)} />
          ))}
        </g>
        <g fill={worldTheme.carpetInner}>
          {discs.map((cy, i) => (
            <path key={`w7in-${i}`} d={projectEllipsePathD(qX, cy, i === 0 ? 56 : 72, i === 0 ? 27 : 35, roomSize)} />
          ))}
        </g>
        {isCarpetUpgraded &&
          discs.map((cy, i) => (
            <g key={`w7mot-${i}`}>
              <path
                d={projectEllipsePathD(qX, cy, i === 0 ? 50 : 66, i === 0 ? 23 : 31, roomSize)}
                fill="none"
                stroke="#FCE7F3"
                strokeOpacity="0.54"
                strokeWidth="2.2"
                strokeDasharray="7 5"
              />
            </g>
          ))}
      </g>
    );
  }

  // W9: Lantern-Arch Terracotta Runner
  if (w === 9) {
    const w9Path =
      'M 36 86 L 188 86 Q 208 130 198 190 Q 210 260 198 330 Q 210 405 198 480 Q 210 555 198 625 Q 208 690 186 728 L 38 728 Q 16 690 26 625 Q 14 555 26 480 Q 14 405 26 330 Q 14 260 26 190 Q 16 130 36 86 Z';
    return (
      <g pointerEvents="none">
        <path d={projectSvgPathD(w9Path, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#19130D" fillOpacity="0.24" />
        <path d={projectSvgPathD(w9Path, roomSize, xform)} fill={worldTheme.carpetBorder} />
        <path d={projectSvgPathD(w9Path, roomSize, { ...xform, cx: 112, cy: 407, sx: 0.92, sy: 0.97 })} fill={worldTheme.carpetOuter} />
        <path d={projectSvgPathD(w9Path, roomSize, { ...xform, cx: 112, cy: 407, sx: 0.84, sy: 0.94 })} fill={worldTheme.carpetInner} />
        {isCarpetUpgraded &&
          waitingSlotY.map((cy, i) => (
            <path key={`w9m-${i}`} d={projectEllipsePathD(qX, cy, 14, 12, roomSize)} fill="none" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="2.2" />
          ))}
      </g>
    );
  }

  // W10: Sierra Pine Chevron Runner
  if (w === 10) {
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(qX - 92 + 4, 88 + tyOff + 5, 184, 638, 18, roomSize)} fill="#121B1A" fillOpacity="0.24" />
        <path d={projectRoundedRectPathD(qX - 92, 88 + tyOff, 184, 638, 18, roomSize)} fill={worldTheme.carpetBorder} />
        <path d={projectRoundedRectPathD(qX - 84, 96 + tyOff, 168, 622, 14, roomSize)} fill={worldTheme.carpetOuter} />
        <path d={projectRoundedRectPathD(qX - 76, 104 + tyOff, 152, 606, 10, roomSize)} fill={worldTheme.carpetInner} />
        {isCarpetUpgraded &&
          waitingSlotY.map((cy, i) => (
            <polygon key={`w10m-${i}`} points={makeDiamondQuad(qX, cy, 24, 18, roomSize)} fill="#FEF3C7" fillOpacity="0.26" />
          ))}
      </g>
    );
  }

  // W11: Harbor Wave Runner
  if (w === 11) {
    return (
      <g pointerEvents="none">
        <path d={projectRoundedRectPathD(qX - 92 + 4, 88 + tyOff + 5, 184, 638, 88, roomSize)} fill="#0D1726" fillOpacity="0.24" />
        <path d={projectRoundedRectPathD(qX - 92, 88 + tyOff, 184, 638, 88, roomSize)} fill={worldTheme.carpetBorder} />
        <path d={projectRoundedRectPathD(qX - 84, 96 + tyOff, 168, 622, 80, roomSize)} fill={worldTheme.carpetOuter} />
        <path d={projectRoundedRectPathD(qX - 76, 104 + tyOff, 152, 606, 72, roomSize)} fill={worldTheme.carpetInner} />
        {isCarpetUpgraded &&
          waitingSlotY.map((cy, i) => (
            <path
              key={`w11m-${i}`}
              d={projectSvgPathD(`M ${qX - 58} ${cy} Q ${qX - 29} ${cy - 10} ${qX} ${cy} T ${qX + 58} ${cy}`, roomSize)}
              fill="none"
              stroke="#E0E7FF"
              strokeOpacity="0.55"
              strokeWidth="2.6"
            />
          ))}
      </g>
    );
  }

  // W8 & W12: Baroque Royal Gala Scroll Carpet + Brass Corner Stanchion Orbs
  const galaPath =
    'M 12 82 Q 112 96 212 82 Q 198 124 202 220 L 200 598 Q 198 692 210 732 Q 112 716 12 732 Q 24 692 24 598 L 24 220 Q 26 124 12 82 Z';
  const innerClipId = `diorama-hc8-${id}-${roomSize}`;
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={innerClipId}>
          <path d={projectSvgPathD(galaPath, roomSize, xform)} />
        </clipPath>
      </defs>
      <path d={projectSvgPathD(galaPath, roomSize, { tx: txOff + 4, ty: tyOff + 5 })} fill="#120C1C" fillOpacity="0.26" />
      <path d={projectSvgPathD(galaPath, roomSize, xform)} fill={worldTheme.carpetBorder} />
      <g clipPath={`url(#${innerClipId})`}>
        <path d={projectSvgPathD(galaPath, roomSize, { ...xform, cx: 112, cy: 407, sx: 0.92, sy: 0.97 })} fill={worldTheme.carpetOuter} />
        <path d={projectSvgPathD(galaPath, roomSize, { ...xform, cx: 112, cy: 407, sx: 0.84, sy: 0.94 })} fill={worldTheme.carpetInner} />
        <polygon points={projectQuadPoints([[qX - 64, 90 + tyOff], [qX - 36, 90 + tyOff], [qX - 36, 724 + tyOff], [qX - 64, 724 + tyOff]], roomSize)} fill="#FFFFFF" fillOpacity="0.06" />
        <polygon points={projectQuadPoints([[qX + 36, 90 + tyOff], [qX + 56, 90 + tyOff], [qX + 56, 724 + tyOff], [qX + 36, 724 + tyOff]], roomSize)} fill="#000000" fillOpacity="0.08" />
        {isCarpetUpgraded && (
          <>
            <path
              d={projectSvgPathD(galaPath, roomSize, { ...xform, cx: 112, cy: 407, sx: 0.85, sy: 0.945 })}
              fill="none"
              stroke="#FDE047"
              strokeOpacity="0.68"
              strokeWidth="2.8"
            />
            {waitingSlotY.map((cy, i) => (
              <polygon
                key={`w8m-${i}`}
                points={projectQuadPoints(
                  [
                    [qX, cy - 18],
                    [qX + 4.5, cy - 4.5],
                    [qX + 18, cy],
                    [qX + 4.5, cy + 4.5],
                    [qX, cy + 18],
                    [qX - 4.5, cy + 4.5],
                    [qX - 18, cy],
                    [qX - 4.5, cy - 4.5],
                  ],
                  roomSize
                )}
                fill="#FDE047"
                fillOpacity="0.4"
              />
            ))}
          </>
        )}
      </g>
      {[
        [14, 84],
        [210, 84],
        [14, 730],
        [208, 730],
      ].map(([gx, gy], idx) => {
        const gp = projectFloor(gx + txOff, gy + tyOff, roomSize);
        return (
          <g key={`orb-${idx}`}>
            <circle cx={gp.x} cy={gp.y} r={5.8 * gp.scale} fill="#B45309" />
            <circle cx={gp.x - 0.6} cy={gp.y - 0.8} r={4.8 * gp.scale} fill="#FACC15" />
          </g>
        );
      })}
    </g>
  );
}
