import React from 'react';
import {
  FloorPatternContext,
  circlePathSubpath,
  createBoundFloorProjectors,
} from './floorTileUtils';

export function renderWorlds4to6DiningFloorPattern(
  ctx: FloorPatternContext
): React.ReactNode {
  const {
    theme,
    roomSize,
    bounds,
    diningClipD,
    isFloorUpgraded,
    xStart,
    xEnd,
    yStartFloor,
    yEndFloor,
    projEnv,
  } = ctx;
  const w = theme.worldTheme.worldNumber;
  const {
    projectFloor,
    projectRoundedRectPathD,
    projectSvgPathD,
    projectQuadPathSubpath,
    makeTransformedQuadPathSubpath,
  } = createBoundFloorProjectors(projEnv);

  // WORLD 4: Barcelona Market Velvet
  if (w === 4) {
    if (!isFloorUpgraded) {
      const pw = 76;
      const ph = 66;
      const hexA: string[] = [];
      const hexB: string[] = [];
      const hexC: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          hexA.push(
            projectQuadPathSubpath(
              [[x + 19, y + 2], [x + 36, y + 12], [x + 36, y + 30], [x + 19, y + 40], [x + 2, y + 30], [x + 2, y + 12]],
              roomSize
            )
          );
          hexB.push(
            projectQuadPathSubpath(
              [[x + 57, y + 2], [x + 74, y + 12], [x + 74, y + 30], [x + 57, y + 40], [x + 40, y + 30], [x + 40, y + 12]],
              roomSize
            )
          );
          hexC.push(
            projectQuadPathSubpath(
              [[x + 38, y + 35], [x + 55, y + 45], [x + 55, y + 63], [x + 38, y + 73], [x + 21, y + 63], [x + 21, y + 45]],
              roomSize
            )
          );
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#FCE4D8" />
          <g stroke="#FFF9FB" strokeOpacity="0.65" strokeWidth="1.6">
            <path d={hexA.join('')} fill="#F2B8B5" />
            <path d={hexB.join('')} fill="#E89B9E" fillOpacity="0.72" />
            <path d={hexC.join('')} fill="#F7CBC7" />
          </g>
        </g>
      );
    }
    const pw = 72;
    const ph = 54;
    const topFans: string[] = [];
    const frontFans: string[] = [];
    const innerFans: string[] = [];
    const dots: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const dot = projectFloor(x + 36, y + 40, roomSize);
        topFans.push(projectSvgPathD(`M ${x - 36} ${y + 27} A 36 27 0 0 1 ${x + 36} ${y + 27} Z`, roomSize));
        topFans.push(projectSvgPathD(`M ${x + 36} ${y + 27} A 36 27 0 0 1 ${x + 108} ${y + 27} Z`, roomSize));
        frontFans.push(projectSvgPathD(`M ${x} ${y + 54} A 36 27 0 0 1 ${x + 72} ${y + 54} Z`, roomSize));
        innerFans.push(projectSvgPathD(`M ${x + 10} ${y + 54} A 26 19 0 0 1 ${x + 62} ${y + 54} Z`, roomSize));
        dots.push(circlePathSubpath(dot.x, dot.y, 2.5 * dot.scale));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#FCE4D8" />
        <path d={topFans.join('')} fill="#F7CBC7" stroke="#FFF9FB" strokeWidth="1.8" />
        <path d={frontFans.join('')} fill="#F2B8B5" stroke="#FFF9FB" strokeWidth="1.8" />
        <path d={innerFans.join('')} fill="#E89B9E" fillOpacity="0.55" />
        <path d={dots.join('')} fill="#FDE047" fillOpacity="0.72" />
      </g>
    );
  }

  // WORLD 5: Coastal Cantina Express
  if (w === 5) {
    if (!isFloorUpgraded) {
      const pw = 120;
      const ph = 140;
      const pA: string[] = [];
      const pB: string[] = [];
      const pC: string[] = [];
      const pD: string[] = [];
      const nails: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          const n1 = projectFloor(x + 8, y + 14, roomSize);
          const n2 = projectFloor(x + 32, y + 14, roomSize);
          pA.push(projectQuadPathSubpath([[x + 1, y], [x + 39, y], [x + 39, y + 92], [x + 1, y + 92]], roomSize));
          pB.push(projectQuadPathSubpath([[x + 41, y], [x + 79, y], [x + 79, y + 58], [x + 41, y + 58]], roomSize));
          pC.push(projectQuadPathSubpath([[x + 81, y], [x + 119, y], [x + 119, y + 118], [x + 81, y + 118]], roomSize));
          pD.push(projectQuadPathSubpath([[x + 1, y + 94], [x + 39, y + 94], [x + 39, y + 140], [x + 1, y + 140]], roomSize));
          pA.push(projectQuadPathSubpath([[x + 41, y + 60], [x + 79, y + 60], [x + 79, y + 140], [x + 41, y + 140]], roomSize));
          nails.push(circlePathSubpath(n1.x, n1.y, 1.5 * n1.scale));
          nails.push(circlePathSubpath(n2.x, n2.y, 1.5 * n2.scale));
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#9A7D56" fillOpacity="0.65" />
          <path d={pA.join('')} fill="#EAD6B4" />
          <path d={pB.join('')} fill="#D9BF96" />
          <path d={pC.join('')} fill="#F0DFC2" />
          <path d={pD.join('')} fill="#DEC49A" />
          <path d={nails.join('')} fill="#7C5E3C" fillOpacity="0.45" />
        </g>
      );
    }
    const pw = 120;
    const ph = 52;
    const cullBounds = {
      minX: bounds.diningLeftX - 36,
      maxX: bounds.diningRightX + 36,
      minY: bounds.canonTopY - 36,
      maxY: bounds.canonBotY + 36,
    };
    const lightPlanks: string[] = [];
    const darkPlanks: string[] = [];
    for (let y = yStartFloor - 220; y < yEndFloor + 260; y += ph) {
      for (let x = xStart - 220; x < xEnd + 220; x += pw) {
        const subA = makeTransformedQuadPathSubpath(
          [[0, 2], [120, 2], [120, 24], [0, 24]],
          x,
          y,
          -14,
          roomSize,
          cullBounds
        );
        if (subA) lightPlanks.push(subA);
        const subB = makeTransformedQuadPathSubpath(
          [[0, 28], [120, 28], [120, 50], [0, 50]],
          x,
          y,
          -14,
          roomSize,
          cullBounds
        );
        if (subB) darkPlanks.push(subB);
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#E5CFAA" />
        <path
          d={lightPlanks.join('')}
          fill="#F3E4CA"
          stroke="#9A7D56"
          strokeOpacity="0.48"
          strokeWidth="1.2"
        />
        <path
          d={darkPlanks.join('')}
          fill="#D8BE95"
          stroke="#9A7D56"
          strokeOpacity="0.48"
          strokeWidth="1.2"
        />
      </g>
    );
  }

  // WORLD 6: Downtown Studio & Tapas
  if (!isFloorUpgraded) {
    const pw = 144;
    const ph = 96;
    const gridParts: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        gridParts.push(
          projectQuadPathSubpath(
            [[x, y], [x + pw, y], [x + pw, y + ph], [x, y + ph]],
            roomSize
          )
        );
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#D5C4B4" />
        <path
          d={gridParts.join('')}
          fill="none"
          stroke="#A69382"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />
      </g>
    );
  }
  const pw = 152;
  const ph = 100;
  const sA: string[] = [];
  const sB: string[] = [];
  const sC: string[] = [];
  const sD: string[] = [];
  const brassStrips: string[] = [];
  const flecksTealA: string[] = [];
  const flecksTealB: string[] = [];
  const flecksSlate: string[] = [];
  for (let y = yStartFloor; y < yEndFloor; y += ph) {
    for (let x = xStart; x < xEnd; x += pw) {
      const f1 = projectFloor(x + 24, y + 20, roomSize);
      const f2 = projectFloor(x + 114, y + 28, roomSize);
      const f3 = projectFloor(x + 78, y + 76, roomSize);
      sA.push(projectRoundedRectPathD(x + 2, y + 2, 72, 46, 2, roomSize));
      sB.push(projectRoundedRectPathD(x + 78, y + 2, 72, 46, 2, roomSize));
      sB.push(projectRoundedRectPathD(x - 34, y + 52, 72, 46, 2, roomSize));
      sC.push(projectRoundedRectPathD(x + 42, y + 52, 72, 46, 2, roomSize));
      sD.push(projectRoundedRectPathD(x + 118, y + 52, 72, 46, 2, roomSize));
      brassStrips.push(
        projectQuadPathSubpath(
          [[x, y + 49], [x + pw, y + 49], [x + pw, y + 51], [x, y + 51]],
          roomSize
        )
      );
      flecksTealA.push(circlePathSubpath(f1.x, f1.y, 1.8 * f1.scale));
      flecksSlate.push(circlePathSubpath(f2.x, f2.y, 2.0 * f2.scale));
      flecksTealB.push(circlePathSubpath(f3.x, f3.y, 1.8 * f3.scale));
    }
  }
  return (
    <g>
      <path d={diningClipD} fill="#CEB9A6" />
      <path d={sA.join('')} fill="#E4D5C5" />
      <path d={sB.join('')} fill="#D4C0AE" />
      <path d={sC.join('')} fill="#E7D8C9" />
      <path d={sD.join('')} fill="#DBC8B6" />
      <path d={brassStrips.join('')} fill="#D97706" fillOpacity="0.45" />
      <path d={flecksTealA.join('')} fill="#0F766E" fillOpacity="0.35" />
      <path d={flecksSlate.join('')} fill="#3F3F46" fillOpacity="0.28" />
      <path d={flecksTealB.join('')} fill="#0F766E" fillOpacity="0.32" />
    </g>
  );
}
