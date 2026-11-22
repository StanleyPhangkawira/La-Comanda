import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { DioramaRoomSize, ProjectionOverrides } from '../dioramaPerspective';
import { createBoundFloorProjectors } from './floorTileUtils';

export function renderWaitingCarpetWorlds7to12(params: {
  id: string;
  worldTheme: Diorama2DThemeSpec['worldTheme'];
  w: number;
  roomSize: DioramaRoomSize;
  waitingSlotY: readonly number[];
  isCarpetUpgraded: boolean;
  qX: number;
  txOff: number;
  tyOff: number;
  projEnv?: ProjectionOverrides;
}): React.ReactNode {
  const {
    id,
    worldTheme,
    w,
    roomSize,
    waitingSlotY,
    isCarpetUpgraded,
    qX,
    txOff,
    tyOff,
    projEnv,
  } = params;
  const xform = { tx: txOff, ty: tyOff };
  const {
    projectFloor,
    projectEllipsePathD,
    projectQuadPoints,
    projectRoundedRectPathD,
    projectSvgPathD,
    makeDiamondQuad,
  } = createBoundFloorProjectors(projEnv);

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
