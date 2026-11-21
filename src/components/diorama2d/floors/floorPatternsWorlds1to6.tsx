import React from 'react';
import {
  projectFloor,
  projectRoundedRectPathD,
  projectSvgPathD,
} from '../dioramaPerspective';
import {
  FloorPatternContext,
  circlePathSubpath,
  linePathSubpath,
  makeDiamondPathSubpath,
  makeTransformedQuadPathSubpath,
  projectQuadPathSubpath,
} from './floorTileUtils';

export function renderWorlds1to6DiningFloorPattern(
  ctx: FloorPatternContext
): React.ReactNode {
  const {
    theme,
    roomSize,
    bounds,
    diningClipD,
    baseTilePaths,
    isFloorUpgraded,
    xStart,
    xEnd,
    yStartFloor,
    yEndFloor,
  } = ctx;
  const { worldTheme } = theme;
  const w = worldTheme.worldNumber;

  // WORLD 1: Terracotta Morning Café
  if (w === 1) {
    if (!isFloorUpgraded) {
      return (
        <g>
          <path d={baseTilePaths.mainD} fill={worldTheme.floorTileB} />
          <path d={baseTilePaths.altD} fill={worldTheme.floorTileA} />
        </g>
      );
    }
    const pw = 76;
    const ph = 56;
    const fillParts: string[] = [];
    const innerParts: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        fillParts.push(
          projectQuadPathSubpath(
            [
              [x + 38, y],
              [x + 76, y + 28],
              [x + 38, y + 56],
              [x, y + 28],
            ],
            roomSize
          )
        );
        innerParts.push(
          projectQuadPathSubpath(
            [
              [x + 38, y + 6],
              [x + 68, y + 28],
              [x + 38, y + 50],
              [x + 8, y + 28],
            ],
            roomSize
          )
        );
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#FBC04E" />
        <path d={fillParts.join('')} fill="#EE9A2E" />
        <path
          d={innerParts.join('')}
          fill="none"
          stroke="#FFF7D6"
          strokeOpacity="0.28"
          strokeWidth="1.3"
        />
      </g>
    );
  }

  // WORLD 2: Patio Andaluz Courtyard
  if (w === 2) {
    if (!isFloorUpgraded) {
      const pw = 112;
      const ph = 60;
      const clay72: string[] = [];
      const clay65: string[] = [];
      const sand88: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          clay72.push(projectRoundedRectPathD(x + 2, y + 2, 52, 26, 3, roomSize));
          sand88.push(projectRoundedRectPathD(x + 58, y + 2, 52, 26, 3, roomSize));
          sand88.push(projectRoundedRectPathD(x - 26, y + 32, 52, 26, 3, roomSize));
          clay65.push(projectRoundedRectPathD(x + 30, y + 32, 52, 26, 3, roomSize));
          clay72.push(projectRoundedRectPathD(x + 86, y + 32, 52, 26, 3, roomSize));
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#F3DCBE" />
          <path d={clay72.join('')} fill="#E59F71" fillOpacity="0.72" />
          <path d={clay65.join('')} fill="#E59F71" fillOpacity="0.65" />
          <path d={sand88.join('')} fill="#ECBC96" fillOpacity="0.88" />
        </g>
      );
    }
    const pw = 84;
    const ph = 68;
    const gridParts: string[] = [];
    const sqParts: string[] = [];
    const diamondParts: string[] = [];
    const outerDotParts: string[] = [];
    const innerDotParts: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const cx = x + 42;
        const cy = y + 34;
        const p = projectFloor(cx, cy, roomSize);
        gridParts.push(
          projectQuadPathSubpath(
            [
              [x, y],
              [x + pw, y],
              [x + pw, y + ph],
              [x, y + ph],
            ],
            roomSize
          )
        );
        sqParts.push(
          projectQuadPathSubpath(
            [
              [cx - 14, cy - 14],
              [cx + 14, cy - 14],
              [cx + 14, cy + 14],
              [cx - 14, cy + 14],
            ],
            roomSize
          )
        );
        diamondParts.push(makeDiamondPathSubpath(cx, cy, 19.8, 19.8, roomSize));
        outerDotParts.push(circlePathSubpath(p.x, p.y, 5.4 * p.scale));
        innerDotParts.push(circlePathSubpath(p.x, p.y, 2.3 * p.scale));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#F6E6D0" />
        <path
          d={gridParts.join('')}
          fill="none"
          stroke="#93C5FD"
          strokeOpacity="0.42"
          strokeWidth="1.4"
        />
        <path d={sqParts.join('')} fill="#2563EB" fillOpacity="0.45" />
        <path d={diamondParts.join('')} fill="#1D4ED8" fillOpacity="0.42" />
        <path d={outerDotParts.join('')} fill="#FEF3C7" />
        <path d={innerDotParts.join('')} fill="#F59E0B" />
      </g>
    );
  }

  // WORLD 3: Madrid Clockwork Brasserie
  if (w === 3) {
    if (!isFloorUpgraded) {
      const pw = 160;
      const ph = 60;
      const toneA: string[] = [];
      const toneB: string[] = [];
      const toneC: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          toneA.push(projectQuadPathSubpath([[x, y + 1], [x + 108, y + 1], [x + 108, y + 28], [x, y + 28]], roomSize));
          toneB.push(projectQuadPathSubpath([[x + 110, y + 1], [x + 158, y + 1], [x + 158, y + 28], [x + 110, y + 28]], roomSize));
          toneB.push(projectQuadPathSubpath([[x, y + 31], [x + 58, y + 31], [x + 58, y + 58], [x, y + 58]], roomSize));
          toneC.push(projectQuadPathSubpath([[x + 60, y + 31], [x + 158, y + 31], [x + 158, y + 58], [x + 60, y + 58]], roomSize));
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#854D27" />
          <path d={toneA.join('')} fill="#C88644" />
          <path d={toneB.join('')} fill="#DDA464" />
          <path d={toneC.join('')} fill="#BF7C3C" />
        </g>
      );
    }
    const pw = 84;
    const ph = 64;
    const c1: string[] = [];
    const c2: string[] = [];
    const c3: string[] = [];
    const c4: string[] = [];
    const seams: string[] = [];
    const studs: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const stud = projectFloor(x + 42, y + 20, roomSize);
        const seamA = projectFloor(x + 42, y, roomSize);
        const seamB = projectFloor(x + 42, y + ph, roomSize);
        c1.push(projectQuadPathSubpath([[x, y], [x + 42, y + 20], [x + 42, y + 40], [x, y + 20]], roomSize));
        c2.push(projectQuadPathSubpath([[x + 42, y + 20], [x + 84, y], [x + 84, y + 20], [x + 42, y + 40]], roomSize));
        c3.push(projectQuadPathSubpath([[x, y + 32], [x + 42, y + 52], [x + 42, y + 72], [x, y + 52]], roomSize));
        c4.push(projectQuadPathSubpath([[x + 42, y + 52], [x + 84, y + 32], [x + 84, y + 52], [x + 42, y + 72]], roomSize));
        seams.push(linePathSubpath(seamA.x, seamA.y, seamB.x, seamB.y));
        studs.push(circlePathSubpath(stud.x, stud.y, 1.8 * stud.scale));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#D99A58" />
        <path d={c1.join('')} fill="#C27D3A" />
        <path d={c2.join('')} fill="#E5AF72" />
        <path d={c3.join('')} fill="#B97535" />
        <path d={c4.join('')} fill="#DFAA6D" />
        <path d={seams.join('')} fill="none" stroke="#78350F" strokeOpacity="0.35" strokeWidth="1.4" />
        <path d={studs.join('')} fill="#FCD34D" fillOpacity="0.65" />
      </g>
    );
  }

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
