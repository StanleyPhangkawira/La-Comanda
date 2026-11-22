import React from 'react';
import {
  FloorPatternContext,
  circlePathSubpath,
  createBoundFloorProjectors,
  linePathSubpath,
} from './floorTileUtils';

export function renderWorlds7to12DiningFloorPattern(
  ctx: FloorPatternContext
): React.ReactNode {
  const {
    theme,
    roomSize,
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
    projectEllipsePathD,
    projectFloor,
    projectRoundedRectPathD,
    projectQuadPathSubpath,
  } = createBoundFloorProjectors(projEnv);

  // WORLD 7: Botanical Invernadero
  if (w === 7) {
    if (!isFloorUpgraded) {
      const pw = 108;
      const ph = 84;
      const lightStones: string[] = [];
      const midStones: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          lightStones.push(projectRoundedRectPathD(x + 2, y + 2, 50, 38, 3, roomSize));
          midStones.push(projectRoundedRectPathD(x + 56, y + 2, 50, 38, 3, roomSize));
          midStones.push(projectRoundedRectPathD(x - 25, y + 44, 50, 38, 3, roomSize));
          lightStones.push(projectRoundedRectPathD(x + 29, y + 44, 50, 38, 3, roomSize));
          midStones.push(projectRoundedRectPathD(x + 83, y + 44, 50, 38, 3, roomSize));
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#B5C39A" />
          <path d={lightStones.join('')} fill="#E7ECD6" />
          <path d={midStones.join('')} fill="#DDE4CA" />
        </g>
      );
    }
    const pw = 136;
    const ph = 104;
    const flagA: string[] = [];
    const flagB: string[] = [];
    const flagC: string[] = [];
    const mossA: string[] = [];
    const mossB: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        flagA.push(projectQuadPathSubpath([[x + 5, y + 9], [x + 60, y + 5], [x + 66, y + 47], [x + 8, y + 52]], roomSize));
        flagB.push(projectQuadPathSubpath([[x + 71, y + 6], [x + 131, y + 12], [x + 126, y + 56], [x + 72, y + 47]], roomSize));
        flagC.push(projectQuadPathSubpath([[x + 10, y + 58], [x + 80, y + 54], [x + 84, y + 97], [x + 6, y + 94]], roomSize));
        flagA.push(projectQuadPathSubpath([[x + 90, y + 61], [x + 132, y + 64], [x + 129, y + 99], [x + 91, y + 96]], roomSize));
        mossA.push(projectEllipsePathD(x + 68, y + 51, 5.2, 3, roomSize, 12));
        mossB.push(projectEllipsePathD(x + 86, y + 59, 4.2, 2.4, roomSize, 12));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#8FA46D" />
        <path d={flagA.join('')} fill="#F4F5E5" />
        <path d={flagB.join('')} fill="#DDE4CA" />
        <path d={flagC.join('')} fill="#E4E9D4" />
        <path d={mossA.join('')} fill="#4D7C0F" fillOpacity="0.62" />
        <path d={mossB.join('')} fill="#65A30D" fillOpacity="0.52" />
      </g>
    );
  }

  // WORLD 9: Amber Night-Market Plaza
  if (w === 9) {
    if (!isFloorUpgraded) {
      const pw = 84;
      const ph = 64;
      const lightCob: string[] = [];
      const darkCob: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          lightCob.push(projectRoundedRectPathD(x + 2, y + 2, 38, 28, 6, roomSize));
          darkCob.push(projectRoundedRectPathD(x + 44, y + 2, 38, 28, 6, roomSize));
          lightCob.push(projectRoundedRectPathD(x + 20, y + 34, 42, 28, 6, roomSize));
          darkCob.push(projectRoundedRectPathD(x - 18, y + 34, 34, 28, 6, roomSize));
          darkCob.push(projectRoundedRectPathD(x + 66, y + 34, 34, 28, 6, roomSize));
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#B5844E" />
          <path d={lightCob.join('')} fill="#F2D8B3" />
          <path d={darkCob.join('')} fill="#C79B63" />
        </g>
      );
    }
    const pw = 84;
    const ph = 64;
    const diamonds: string[] = [];
    const glows: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const p = projectFloor(x + 42, y + 32, roomSize);
        diamonds.push(
          projectQuadPathSubpath(
            [[x + 42, y + 2], [x + 82, y + 32], [x + 42, y + 62], [x + 2, y + 32]],
            roomSize
          )
        );
        glows.push(circlePathSubpath(p.x, p.y, 6.5 * p.scale));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#A6743D" />
        <path d={diamonds.join('')} fill="#F2D8B3" />
        <path d={glows.join('')} fill="#EA580C" fillOpacity="0.24" />
      </g>
    );
  }

  // WORLD 10: Sierra Timber Chalet
  if (w === 10) {
    if (!isFloorUpgraded) {
      const pw = 120;
      const ph = 48;
      const lightTimber: string[] = [];
      const darkTimber: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          lightTimber.push(projectRoundedRectPathD(x + 1, y + 1, 118, 22, 2, roomSize));
          darkTimber.push(projectRoundedRectPathD(x + 1, y + 25, 58, 22, 2, roomSize));
          lightTimber.push(projectRoundedRectPathD(x + 61, y + 25, 58, 22, 2, roomSize));
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#9A6C42" />
          <path d={lightTimber.join('')} fill="#DFB992" />
          <path d={darkTimber.join('')} fill="#C89D72" />
        </g>
      );
    }
    const pw = 80;
    const ph = 80;
    const squares: string[] = [];
    const grains: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const l1a = projectFloor(x + 4, y + 20, roomSize);
        const l1b = projectFloor(x + 36, y + 20, roomSize);
        const l2a = projectFloor(x + 44, y + 60, roomSize);
        const l2b = projectFloor(x + 76, y + 60, roomSize);
        squares.push(projectQuadPathSubpath([[x + 2, y + 2], [x + 38, y + 2], [x + 38, y + 38], [x + 2, y + 38]], roomSize));
        squares.push(projectQuadPathSubpath([[x + 42, y + 42], [x + 78, y + 42], [x + 78, y + 78], [x + 42, y + 78]], roomSize));
        grains.push(linePathSubpath(l1a.x, l1a.y, l1b.x, l1b.y));
        grains.push(linePathSubpath(l2a.x, l2a.y, l2b.x, l2b.y));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#B08256" />
        <path d={squares.join('')} fill="#DFB992" />
        <path d={grains.join('')} fill="none" stroke="#785535" strokeOpacity="0.22" strokeWidth="1.3" />
      </g>
    );
  }

  // WORLD 11: San Sebastián Harbor Terrace
  if (w === 11) {
    if (!isFloorUpgraded) {
      const pw = 76;
      const ph = 76;
      const tiles: string[] = [];
      const diamonds: string[] = [];
      for (let y = yStartFloor; y < yEndFloor; y += ph) {
        for (let x = xStart; x < xEnd; x += pw) {
          tiles.push(projectRoundedRectPathD(x + 2, y + 2, 72, 72, 6, roomSize));
          diamonds.push(
            projectQuadPathSubpath(
              [[x + 38, y + 14], [x + 62, y + 38], [x + 38, y + 62], [x + 14, y + 38]],
              roomSize
            )
          );
        }
      }
      return (
        <g>
          <path d={diningClipD} fill="#BCCCD8" />
          <path d={tiles.join('')} fill="#F1F6FA" />
          <path d={diamonds.join('')} fill="#D9E4EC" />
        </g>
      );
    }
    const pw = 88;
    const ph = 88;
    const diamonds: string[] = [];
    const dots: string[] = [];
    for (let y = yStartFloor; y < yEndFloor; y += ph) {
      for (let x = xStart; x < xEnd; x += pw) {
        const p = projectFloor(x + 44, y + 44, roomSize);
        diamonds.push(
          projectQuadPathSubpath(
            [[x + 44, y + 4], [x + 84, y + 44], [x + 44, y + 84], [x + 4, y + 44]],
            roomSize
          )
        );
        dots.push(circlePathSubpath(p.x, p.y, 4.2 * p.scale));
      }
    }
    return (
      <g>
        <path d={diningClipD} fill="#D9E4EC" />
        <path d={diamonds.join('')} fill="#F1F6FA" stroke="#93C5FD" strokeWidth="1.2" />
        <path d={dots.join('')} fill="#3B82F6" fillOpacity="0.25" />
      </g>
    );
  }

  // WORLD 8 & WORLD 12: Marble Diamonds + 4-pt Star Inlays
  const isW12 = w === 12;
  const pw = 88;
  const ph = 68;
  const bgFill = isW12 ? '#FFF8EB' : '#F7EBD5';
  const diamondFill = isW12 ? '#DAC6A4' : isFloorUpgraded ? '#D4B88C' : '#DBC39B';
  const starColor = isW12 ? '#A21CAF' : '#F59E0B';
  const diamonds: string[] = [];
  const stars: string[] = [];
  const dots: string[] = [];
  for (let y = yStartFloor; y < yEndFloor; y += ph) {
    for (let x = xStart; x < xEnd; x += pw) {
      const p = projectFloor(x + 44, y + 34, roomSize);
      diamonds.push(
        projectQuadPathSubpath(
          isFloorUpgraded
            ? [[x + 44, y + 2], [x + 86, y + 34], [x + 44, y + 66], [x + 2, y + 34]]
            : [[x + 44, y], [x + 88, y + 34], [x + 44, y + 68], [x, y + 34]],
          roomSize
        )
      );
      if (isFloorUpgraded) {
        stars.push(
          projectQuadPathSubpath(
            [
              [x + 44, y + 21],
              [x + 47, y + 31],
              [x + 57, y + 34],
              [x + 47, y + 37],
              [x + 44, y + 47],
              [x + 41, y + 37],
              [x + 31, y + 34],
              [x + 41, y + 31],
            ],
            roomSize
          )
        );
        if (!isW12) {
          dots.push(circlePathSubpath(p.x, p.y, 2.2 * p.scale));
        }
      } else if (isW12) {
        dots.push(circlePathSubpath(p.x, p.y, 3.6 * p.scale));
      }
    }
  }
  return (
    <g>
      <path d={diningClipD} fill={bgFill} />
      <path
        d={diamonds.join('')}
        fill={diamondFill}
        stroke={isFloorUpgraded ? '#FACC15' : 'none'}
        strokeOpacity={isW12 ? 0.55 : 0.48}
        strokeWidth="1.4"
      />
      {isFloorUpgraded && (
        <path d={stars.join('')} fill={starColor} fillOpacity={isW12 ? 0.35 : 0.52} />
      )}
      {isFloorUpgraded && !isW12 && <path d={dots.join('')} fill="#FEF08A" />}
      {!isFloorUpgraded && isW12 && (
        <path d={dots.join('')} fill="#C026D3" fillOpacity="0.18" />
      )}
    </g>
  );
}
