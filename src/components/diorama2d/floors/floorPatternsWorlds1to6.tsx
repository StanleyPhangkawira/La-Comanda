import React from 'react';
import {
  FloorPatternContext,
  circlePathSubpath,
  createBoundFloorProjectors,
  linePathSubpath,
} from './floorTileUtils';
import { renderWorlds4to6DiningFloorPattern } from './floorPatternsWorlds4to6';

export function renderWorlds1to6DiningFloorPattern(
  ctx: FloorPatternContext
): React.ReactNode {
  const {
    theme,
    roomSize,
    diningClipD,
    baseTilePaths,
    isFloorUpgraded,
    xStart,
    xEnd,
    yStartFloor,
    yEndFloor,
    projEnv,
  } = ctx;
  const { worldTheme } = theme;
  const w = worldTheme.worldNumber;
  if (w >= 4) {
    return renderWorlds4to6DiningFloorPattern(ctx);
  }
  const {
    projectFloor,
    projectRoundedRectPathD,
    projectQuadPathSubpath,
    makeDiamondPathSubpath,
  } = createBoundFloorProjectors(projEnv);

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

  return null;
}
